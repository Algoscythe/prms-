import { RISK_COLORS } from "../../lib/riskScoring";

export default function RiskBadge({ level, score }) {
  const colors = RISK_COLORS[level] || RISK_COLORS.Low;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium font-mono ${colors.bg} ${colors.text}`}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: colors.solid }} />
      {level}
      {typeof score === "number" && <span className="opacity-70">· {score}</span>}
    </span>
  );
}
