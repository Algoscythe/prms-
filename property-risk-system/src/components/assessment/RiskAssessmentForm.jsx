import { useMemo, useState } from "react";
import { supabase } from "../../lib/supabaseClient";
import { useAuth } from "../../context/AuthContext";
import { RISK_CATEGORIES, computeCompositeScore, riskLevelFromScore } from "../../lib/riskScoring";
import RiskGauge from "../ui/RiskGauge";

const INITIAL = RISK_CATEGORIES.reduce((acc, c) => ({ ...acc, [c.key]: 20 }), {});

export default function RiskAssessmentForm({ property, onSaved }) {
  const { session } = useAuth();
  const [values, setValues] = useState(INITIAL);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const score = useMemo(() => computeCompositeScore(values), [values]);
  const level = riskLevelFromScore(score);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setSaved(false);
    const { data, error } = await supabase
      .from("risk_assessments")
      .insert({
        property_id: property.id,
        assessed_by: session.user.id,
        notes,
        ...values,
      })
      .select()
      .single();
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    setSaved(true);
    onSaved?.(data);
  };

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6">
      <div className="rounded-xl border border-line bg-card p-5 space-y-5">
        <div>
          <h3 className="font-display font-semibold text-ink">{property.name}</h3>
          <p className="text-xs text-ink/50">
            Rate each category 0 (no vulnerability) – 100 (severe vulnerability). Weighted per ISO 31000-based scoring.
          </p>
        </div>

        {RISK_CATEGORIES.map((cat) => (
          <div key={cat.key}>
            <div className="flex items-center justify-between mb-1">
              <label className="text-sm font-medium text-ink">{cat.label}</label>
              <span className="text-xs font-mono text-ink/50">
                {values[cat.key]} · weight {Math.round(cat.weight * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={values[cat.key]}
              onChange={(e) => setValues({ ...values, [cat.key]: Number(e.target.value) })}
              className="w-full accent-brand"
            />
          </div>
        ))}

        <div>
          <label className="block text-xs font-medium text-ink/60 mb-1">Notes (optional)</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            className="w-full rounded-lg border border-line px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
            placeholder="Anything an inspector should flag for the next visit…"
          />
        </div>

        {error && <p className="text-xs text-risk-critical">{error}</p>}
        {saved && <p className="text-xs text-brand-dark">Assessment saved. Property risk score updated.</p>}

        <button
          type="submit"
          disabled={busy}
          className="rounded-lg bg-brand text-white text-sm font-medium px-4 py-2 hover:bg-brand-dark disabled:opacity-60"
        >
          {busy ? "Saving…" : "Save assessment"}
        </button>
      </div>

      <div className="rounded-xl border border-line bg-card p-5 flex flex-col items-center justify-center gap-2 h-fit">
        <RiskGauge score={score} label="Live composite score" size={240} />
        <p className="text-xs text-ink/40 text-center">
          Updates instantly as you move the sliders — nothing is saved until you submit.
        </p>
      </div>
    </form>
  );
}
