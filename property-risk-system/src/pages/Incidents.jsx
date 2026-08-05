import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Plus } from "lucide-react";
import { supabase } from "../lib/supabaseClient";
import IncidentForm from "../components/incidents/IncidentForm";
import IncidentCard from "../components/incidents/IncidentCard";

export default function Incidents() {
  const [params, setParams] = useSearchParams();
  const [properties, setProperties] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);

  const selectedId = params.get("property") || "";
  const selected = properties.find((p) => p.id === selectedId);

  useEffect(() => {
    supabase
      .from("properties")
      .select("*")
      .order("name")
      .then(({ data }) => setProperties(data || []));
  }, []);

  useEffect(() => {
    setLoading(true);
    let query = supabase.from("incidents").select("*").order("created_at", { ascending: false });
    if (selectedId) query = query.eq("property_id", selectedId);
    query.then(({ data }) => {
      setIncidents(data || []);
      setLoading(false);
    });
  }, [selectedId]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Incidents</h1>
          <p className="text-sm text-ink/50">Report, track, and resolve — Reported → Assigned → In Progress → Resolved</p>
        </div>
        {selected && (
          <button
            onClick={() => setShowForm((v) => !v)}
            className="flex items-center gap-1.5 rounded-lg bg-brand text-white text-sm font-medium px-3 py-2 hover:bg-brand-dark"
          >
            <Plus size={16} /> Report incident
          </button>
        )}
      </div>

      <div>
        <label className="block text-xs font-medium text-ink/60 mb-1">Property</label>
        <select
          value={selectedId}
          onChange={(e) => setParams(e.target.value ? { property: e.target.value } : {})}
          className="w-full sm:w-80 rounded-lg border border-line bg-card px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
        >
          <option value="">All properties</option>
          {properties.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      {showForm && selected && (
        <IncidentForm
          property={selected}
          onClose={() => setShowForm(false)}
          onCreated={(i) => {
            setIncidents([i, ...incidents]);
            setShowForm(false);
          }}
        />
      )}

      {loading ? (
        <p className="text-sm text-ink/40">Loading incidents…</p>
      ) : incidents.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line p-10 text-center">
          <p className="text-sm text-ink/50">No incidents logged yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {incidents.map((i) => (
            <IncidentCard
              key={i.id}
              incident={i}
              onUpdated={(updated) =>
                setIncidents(incidents.map((x) => (x.id === updated.id ? updated : x)))
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
