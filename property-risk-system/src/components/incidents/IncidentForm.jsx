import { useState } from "react";
import { supabase } from "../../lib/supabaseClient";
import { useAuth } from "../../context/AuthContext";

const TYPES = ["Fire", "Flood", "Structural", "Security", "Electrical/Plumbing", "Other"];
const SEVERITIES = ["Low", "Medium", "High", "Critical"];

export default function IncidentForm({ property, onCreated, onClose }) {
  const { session } = useAuth();
  const [incidentType, setIncidentType] = useState(TYPES[0]);
  const [severity, setSeverity] = useState("Medium");
  const [locationDetail, setLocationDetail] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");

    const { data: incident, error: incidentError } = await supabase
      .from("incidents")
      .insert({
        property_id: property.id,
        reported_by: session.user.id,
        incident_type: incidentType,
        severity,
        location_detail: locationDetail,
        description,
      })
      .select()
      .single();

    if (incidentError) {
      setBusy(false);
      setError(incidentError.message);
      return;
    }

    if (file) {
      const path = `${property.id}/${incident.id}/${Date.now()}-${file.name}`;
      const { error: uploadError } = await supabase.storage
        .from("incident-evidence")
        .upload(path, file);

      if (!uploadError) {
        const { data: publicUrl } = supabase.storage.from("incident-evidence").getPublicUrl(path);
        await supabase.from("evidence").insert({
          incident_id: incident.id,
          file_url: publicUrl.publicUrl,
          file_type: file.type,
          uploaded_by: session.user.id,
        });
      }
    }

    setBusy(false);
    setLocationDetail("");
    setDescription("");
    setFile(null);
    onCreated?.(incident);
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-xl border border-line bg-card p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-display font-semibold text-ink">Report an incident — {property.name}</h3>
        {onClose && (
          <button type="button" onClick={onClose} className="text-xs text-ink/40 hover:text-ink">
            Cancel
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-ink/60 mb-1">Incident type</label>
          <select
            value={incidentType}
            onChange={(e) => setIncidentType(e.target.value)}
            className="w-full rounded-lg border border-line px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
          >
            {TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-ink/60 mb-1">Severity</label>
          <select
            value={severity}
            onChange={(e) => setSeverity(e.target.value)}
            className="w-full rounded-lg border border-line px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
          >
            {SEVERITIES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-ink/60 mb-1">Location within property</label>
          <input
            value={locationDetail}
            onChange={(e) => setLocationDetail(e.target.value)}
            className="w-full rounded-lg border border-line px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
            placeholder="Block B, 2nd floor corridor"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-ink/60 mb-1">Description</label>
          <textarea
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-lg border border-line px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
            placeholder="What happened, and what's the current state?"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-ink/60 mb-1">Photo evidence (optional)</label>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="w-full text-sm"
          />
        </div>
      </div>

      {error && <p className="text-xs text-risk-critical">{error}</p>}

      <button
        type="submit"
        disabled={busy}
        className="rounded-lg bg-brand text-white text-sm font-medium px-4 py-2 hover:bg-brand-dark disabled:opacity-60"
      >
        {busy ? "Submitting…" : "Submit report"}
      </button>
    </form>
  );
}
