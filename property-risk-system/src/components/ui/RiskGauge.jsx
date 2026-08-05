import { riskLevelFromScore, RISK_COLORS } from "../../lib/riskScoring";

const CX = 150;
const CY = 150;
const R = 110;

function pointOnArc(angleDeg) {
  const rad = (Math.PI / 180) * angleDeg;
  return { x: CX + R * Math.cos(rad), y: CY - R * Math.sin(rad) };
}

function describeArc(startAngle, endAngle) {
  const start = pointOnArc(startAngle);
  const end = pointOnArc(endAngle);
  return `M ${start.x} ${start.y} A ${R} ${R} 0 0 1 ${end.x} ${end.y}`;
}

const SEGMENTS = [
  { from: 180, to: 135, color: RISK_COLORS.Low.solid },
  { from: 135, to: 90, color: RISK_COLORS.Medium.solid },
  { from: 90, to: 45, color: RISK_COLORS.High.solid },
  { from: 45, to: 0, color: RISK_COLORS.Critical.solid },
];

export default function RiskGauge({ score = 0, label = "Portfolio risk score", size = 300 }) {
  const clamped = Math.max(0, Math.min(100, score));
  const level = riskLevelFromScore(clamped);
  const needleAngle = 180 - (clamped / 100) * 180;
  const needleTip = pointOnArc(needleAngle);

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 300 175" width={size} height={size * 0.58}>
        {SEGMENTS.map((seg) => (
          <path
            key={seg.from}
            d={describeArc(seg.from, seg.to)}
            fill="none"
            stroke={seg.color}
            strokeWidth={22}
            strokeLinecap="butt"
            opacity={0.9}
          />
        ))}
        <line
          x1={CX}
          y1={CY}
          x2={needleTip.x}
          y2={needleTip.y}
          stroke="#1B2430"
          strokeWidth={3}
          strokeLinecap="round"
        />
        <circle cx={CX} cy={CY} r={7} fill="#1B2430" />
        <text
          x={CX}
          y={CY - 26}
          textAnchor="middle"
          className="font-display"
          fontSize="34"
          fontWeight="700"
          fill="#1B2430"
        >
          {Math.round(clamped)}
        </text>
      </svg>
      <div className="-mt-2 text-center">
        <p className="text-xs uppercase tracking-wide text-ink-soft/70 font-mono">{label}</p>
        <p className="font-display font-semibold" style={{ color: RISK_COLORS[level].solid }}>
          {level} risk
        </p>
      </div>
    </div>
  );
}
