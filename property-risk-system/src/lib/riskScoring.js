// Composite risk scoring used by both the Risk Assessment form and the
// Supabase trigger (kept in sync with supabase/schema.sql -> calculate_risk_level()).
// Each category is scored 0-100 by the assessor (0 = no vulnerability, 100 = severe).

export const RISK_WEIGHTS = {
  fire_safety: 0.25,
  flood_vulnerability: 0.2,
  structural_integrity: 0.25,
  security_systems: 0.15,
  electrical_plumbing: 0.15,
};

export const RISK_CATEGORIES = [
  { key: "fire_safety", label: "Fire Safety", weight: RISK_WEIGHTS.fire_safety },
  { key: "flood_vulnerability", label: "Flood Vulnerability", weight: RISK_WEIGHTS.flood_vulnerability },
  { key: "structural_integrity", label: "Structural Integrity", weight: RISK_WEIGHTS.structural_integrity },
  { key: "security_systems", label: "Security Systems", weight: RISK_WEIGHTS.security_systems },
  { key: "electrical_plumbing", label: "Electrical / Plumbing Condition", weight: RISK_WEIGHTS.electrical_plumbing },
];

export function computeCompositeScore(values) {
  const score = RISK_CATEGORIES.reduce(
    (sum, cat) => sum + (Number(values[cat.key]) || 0) * cat.weight,
    0
  );
  return Math.round(score * 10) / 10;
}

export function riskLevelFromScore(score) {
  if (score < 25) return "Low";
  if (score < 50) return "Medium";
  if (score < 75) return "High";
  return "Critical";
}

export const RISK_COLORS = {
  Low: { text: "text-risk-low", bg: "bg-risk-lowSoft", solid: "#2E7D32" },
  Medium: { text: "text-risk-medium", bg: "bg-risk-mediumSoft", solid: "#B98A00" },
  High: { text: "text-risk-high", bg: "bg-risk-highSoft", solid: "#C1560E" },
  Critical: { text: "text-risk-critical", bg: "bg-risk-criticalSoft", solid: "#C81E3A" },
};
