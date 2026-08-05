import { supabase } from "../../lib/supabaseClient";

const STATUS_FLOW = ["Reported", "Assigned", "In Progress", "Resolved"];

const STATUS_STYLES = {
  Reported: "bg-ink/10 text-ink",
  Assigned: "bg-risk-mediumSoft text-risk-medium",
  "In Progress": "bg-brand-light text-brand-dark",
  Resolved: "bg-risk-lowSoft text-risk-low",
};

const SEVERITY_STYLES = {
  Low: "text-risk-low",
  Medium: "text-risk-medium",
  High: "text-risk-high",
  Critical: "text-risk-critical",
};

export default function IncidentCard({ incident, onUpdated }) {
  const currentIndex = STATUS_FLOW.indexOf(incident.status);
  const nextStatus = STATUS_FLOW[currentIndex + 1];

  const advance = async () => {
    if (!nextStatus) return;
    const patch = { status: nextStatus };
    if (nextStatus === "Resolved") patch.resolved_at = new Date().toISOString();
    const { data } = await supabase.from("incidents").update(patch).eq("id", incident.id).select().single();
    if (data) onUpdated?.(data);
  };

  return (
    <div className="rounded-xl border border-line bg-card p-4 space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-display font-medium text-ink">{incident.incident_type}</p>
          <p className="text-xs text-ink/50">{incident.location_detail}</p>
        </div>
        <span className={`text-xs font-mono font-medium ${SEVERITY_STYLES[incident.severity]}`}>
          {incident.severity}
        </span>
      </div>

      {incident.description && <p className="text-sm text-ink/70">{incident.description}</p>}

      <div className="flex items-center justify-between pt-1">
        <span className={`text-xs font-mono rounded-full px-2 py-1 ${STATUS_STYLES[incident.status]}`}>
          {incident.status}
        </span>
        <span className="text-xs font-mono text-ink/40">
          {new Date(incident.created_at).toLocaleString()}
        </span>
      </div>

      {nextStatus && (
        <button
          onClick={advance}
          className="text-xs font-medium rounded-lg border border-line px-3 py-1.5 hover:bg-paper"
        >
          Mark as {nextStatus}
        </button>
      )}
    </div>
  );
}
