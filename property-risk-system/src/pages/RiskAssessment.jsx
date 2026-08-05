import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import RiskAssessmentForm from "../components/assessment/RiskAssessmentForm";

export default function RiskAssessment() {
  const [params, setParams] = useSearchParams();
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);

  const selectedId = params.get("property") || "";
  const selected = properties.find((p) => p.id === selectedId);

  useEffect(() => {
    supabase
      .from("properties")
      .select("*")
      .order("name")
      .then(({ data }) => {
        setProperties(data || []);
        setLoading(false);
      });
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">Risk Assessment</h1>
        <p className="text-sm text-ink/50">Guided ISO 31000-based scoring across five hazard categories</p>
      </div>

      <div>
        <label className="block text-xs font-medium text-ink/60 mb-1">Property</label>
        <select
          value={selectedId}
          onChange={(e) => setParams(e.target.value ? { property: e.target.value } : {})}
          className="w-full sm:w-80 rounded-lg border border-line bg-card px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
        >
          <option value="">Select a property…</option>
          {properties.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <p className="text-sm text-ink/40">Loading properties…</p>
      ) : !selected ? (
        <div className="rounded-xl border border-dashed border-line p-10 text-center">
          <p className="text-sm text-ink/50">Choose a property above to begin its risk assessment.</p>
        </div>
      ) : (
        <RiskAssessmentForm key={selected.id} property={selected} />
      )}
    </div>
  );
}
