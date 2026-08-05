export const RISK_WEIGHTS = {
  fire_safety: 0.25,
  flood_vulnerability: 0.2,
  structural_integrity: 0.25,
  security_systems: 0.15,
  electrical_plumbing: 0.15,
};

export function computeCompositeScore(values) {
  const score = Object.entries(RISK_WEIGHTS).reduce(
    (sum, [key, weight]) => sum + (Number(values[key]) || 0) * weight,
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
