import { useEffect, useState } from "react";
import { AlertTriangle, Flame, Bell } from "lucide-react";
import { supabase } from "../lib/supabaseClient";

const ICONS = {
  risk_threshold: AlertTriangle,
  new_incident: Flame,
  overdue_maintenance: Bell,
};

const LABELS = {
  risk_threshold: "Risk threshold exceeded",
  new_incident: "New incident",
  overdue_maintenance: "Maintenance overdue",
};

export default function Alerts() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from("alerts")
      .select("*, properties(name)")
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        setAlerts(data || []);
        setLoading(false);
      });

    // Live updates via Supabase Realtime — matches Module 5 in the abstract.
    const channel = supabase
      .channel("alerts-feed")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "alerts" }, (payload) => {
        setAlerts((prev) => [payload.new, ...prev]);
      })
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, []);

  const markRead = async (id) => {
    await supabase.from("alerts").update({ is_read: true }).eq("id", id);
    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, is_read: true } : a)));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">Alerts</h1>
        <p className="text-sm text-ink/50">
          Automated notifications when risk thresholds are exceeded, maintenance lapses, or incidents are reported
        </p>
      </div>

      {loading ? (
        <p className="text-sm text-ink/40">Loading alerts…</p>
      ) : alerts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line p-10 text-center">
          <p className="text-sm text-ink/50">No alerts. You'll see them here the moment something needs attention.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {alerts.map((a) => {
            const Icon = ICONS[a.alert_type] || Bell;
            return (
              <div
                key={a.id}
                className={`flex items-start gap-3 rounded-xl border border-line p-4 ${
                  a.is_read ? "bg-card" : "bg-brand-light/40"
                }`}
              >
                <Icon size={18} className="mt-0.5 text-brand-dark shrink-0" />
                <div className="flex-1">
                  <p className="text-xs uppercase tracking-wide text-ink/40 font-mono">
                    {LABELS[a.alert_type] || a.alert_type} · {a.properties?.name || "Property"}
                  </p>
                  <p className="text-sm text-ink">{a.message}</p>
                  <p className="text-xs text-ink/40 font-mono mt-1">
                    {new Date(a.created_at).toLocaleString()}
                  </p>
                </div>
                {!a.is_read && (
                  <button
                    onClick={() => markRead(a.id)}
                    className="text-xs text-brand-dark font-medium hover:underline shrink-0"
                  >
                    Mark read
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
