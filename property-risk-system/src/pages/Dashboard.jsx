import { useEffect, useMemo, useState } from "react";
import { BarChart, Bar, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { supabase } from "../lib/supabaseClient";
import RiskGauge from "../components/ui/RiskGauge";
import StatCard from "../components/ui/StatCard";
import RiskBadge from "../components/ui/RiskBadge";
import { RISK_COLORS } from "../lib/riskScoring";

export default function Dashboard() {
  const [properties, setProperties] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      supabase.from("properties").select("*"),
      supabase.from("incidents").select("*, properties(name)").order("created_at", { ascending: false }).limit(6),
    ]).then(([propRes, incRes]) => {
      setProperties(propRes.data || []);
      setIncidents(incRes.data || []);
      setLoading(false);
    });
  }, []);

  const portfolioScore = useMemo(() => {
    if (!properties.length) return 0;
    return properties.reduce((sum, p) => sum + (p.current_risk_score || 0), 0) / properties.length;
  }, [properties]);

  const distribution = useMemo(() => {
    const counts = { Low: 0, Medium: 0, High: 0, Critical: 0 };
    properties.forEach((p) => {
      counts[p.current_risk_level || "Low"] = (counts[p.current_risk_level || "Low"] || 0) + 1;
    });
    return Object.entries(counts).map(([level, count]) => ({ level, count }));
  }, [properties]);

  const resolvedCount = incidents.filter((i) => i.status === "Resolved").length;
  const docCompleteness = incidents.length
    ? Math.round((incidents.filter((i) => i.description && i.location_detail).length / incidents.length) * 100)
    : 0;

  if (loading) return <p className="text-sm text-ink/40">Loading dashboard…</p>;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">Portfolio overview</h1>
        <p className="text-sm text-ink/50">{properties.length} propert{properties.length === 1 ? "y" : "ies"} under management</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6">
        <div className="rounded-xl border border-line bg-card p-5 flex items-center justify-center">
          <RiskGauge score={portfolioScore} label="Portfolio risk score" size={230} />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 content-start">
          <StatCard label="Properties" value={properties.length} />
          <StatCard label="Open incidents" value={incidents.length - resolvedCount} sub={`${resolvedCount} resolved`} />
          <StatCard label="Avg. response time" value="—" sub="baseline 72h" target="< 24h" />
          <StatCard label="Repeat incidents" value="—" sub="6-month tracking" target="↓ 20%" />
          <StatCard label="Doc. completeness" value={`${docCompleteness}%`} target="> 95%" />
          <StatCard label="Critical properties" value={properties.filter((p) => p.current_risk_level === "Critical").length} />
        </div>
      </div>

      <div className="rounded-xl border border-line bg-card p-5">
        <h2 className="font-display font-semibold text-ink mb-4">Risk distribution across portfolio</h2>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={distribution}>
            <CartesianGrid strokeDasharray="3 3" stroke="#D8DCE2" vertical={false} />
            <XAxis dataKey="level" tick={{ fontSize: 12, fontFamily: "IBM Plex Mono" }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 12, fontFamily: "IBM Plex Mono" }} />
            <Tooltip />
            <Bar dataKey="count" radius={[4, 4, 0, 0]}>
              {distribution.map((d) => (
                <Cell key={d.level} fill={RISK_COLORS[d.level].solid} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="rounded-xl border border-line bg-card p-5">
        <h2 className="font-display font-semibold text-ink mb-4">Recent incidents</h2>
        {incidents.length === 0 ? (
          <p className="text-sm text-ink/50">No incidents reported yet.</p>
        ) : (
          <div className="divide-y divide-line">
            {incidents.map((i) => (
              <div key={i.id} className="flex items-center justify-between py-2.5 text-sm">
                <div>
                  <p className="text-ink">
                    {i.incident_type} · {i.properties?.name}
                  </p>
                  <p className="text-xs text-ink/40 font-mono">{new Date(i.created_at).toLocaleString()}</p>
                </div>
                <RiskBadge level={i.severity} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
