export default function StatCard({ label, value, sub, target }) {
  return (
    <div className="rounded-xl border border-line bg-card p-4">
      <p className="text-xs uppercase tracking-wide text-ink/50 font-mono">{label}</p>
      <p className="mt-1 font-display text-2xl font-semibold text-ink">{value}</p>
      {sub && <p className="mt-1 text-xs text-ink/50">{sub}</p>}
      {target && (
        <p className="mt-2 text-xs font-mono text-brand-dark bg-brand-light inline-block rounded px-1.5 py-0.5">
          target {target}
        </p>
      )}
    </div>
  );
}
