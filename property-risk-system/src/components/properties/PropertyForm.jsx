import { useState } from "react";
import { supabase } from "../../lib/supabaseClient";
import { useAuth } from "../../context/AuthContext";

const EMPTY = {
  name: "",
  location: "",
  property_type: "residential",
  construction_year: "",
  floor_area: "",
  occupancy_status: "occupied",
};

export default function PropertyForm({ onCreated, onClose }) {
  const { session } = useAuth();
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const update = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { data, error } = await supabase
      .from("properties")
      .insert({
        owner_id: session.user.id,
        name: form.name,
        location: form.location,
        property_type: form.property_type,
        construction_year: form.construction_year ? Number(form.construction_year) : null,
        floor_area: form.floor_area ? Number(form.floor_area) : null,
        occupancy_status: form.occupancy_status,
      })
      .select()
      .single();
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    setForm(EMPTY);
    onCreated?.(data);
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-xl border border-line bg-card p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-display font-semibold text-ink">Register a property</h3>
        {onClose && (
          <button type="button" onClick={onClose} className="text-xs text-ink/40 hover:text-ink">
            Cancel
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-ink/60 mb-1">Property name</label>
          <input
            required
            value={form.name}
            onChange={update("name")}
            className="w-full rounded-lg border border-line px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
            placeholder="Milimani Court Apartments"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-ink/60 mb-1">Location</label>
          <input
            required
            value={form.location}
            onChange={update("location")}
            className="w-full rounded-lg border border-line px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
            placeholder="Milimani, Nakuru"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-ink/60 mb-1">Property type</label>
          <select
            value={form.property_type}
            onChange={update("property_type")}
            className="w-full rounded-lg border border-line px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
          >
            <option value="residential">Residential</option>
            <option value="commercial">Commercial</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-ink/60 mb-1">Occupancy</label>
          <select
            value={form.occupancy_status}
            onChange={update("occupancy_status")}
            className="w-full rounded-lg border border-line px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
          >
            <option value="occupied">Occupied</option>
            <option value="partially_occupied">Partially occupied</option>
            <option value="vacant">Vacant</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-ink/60 mb-1">Construction year</label>
          <input
            type="number"
            value={form.construction_year}
            onChange={update("construction_year")}
            className="w-full rounded-lg border border-line px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
            placeholder="2015"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-ink/60 mb-1">Floor area (m²)</label>
          <input
            type="number"
            value={form.floor_area}
            onChange={update("floor_area")}
            className="w-full rounded-lg border border-line px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
            placeholder="450"
          />
        </div>
      </div>

      {error && <p className="text-xs text-risk-critical">{error}</p>}

      <button
        type="submit"
        disabled={busy}
        className="rounded-lg bg-brand text-white text-sm font-medium px-4 py-2 hover:bg-brand-dark transition-colors disabled:opacity-60"
      >
        {busy ? "Saving…" : "Save property"}
      </button>
    </form>
  );
}
