// Computes the operational KPIs named in the abstract's evaluation plan
// (Chapter 3.9): Mean Time to Resolve, risk recurrence rate, and incident
// documentation completeness. These need cross-row aggregation that's
// awkward to express safely from the browser under RLS, so they live here.

const HOURS = 1000 * 60 * 60;

/** Mean Time to Resolve, in hours, across resolved incidents. */
export function computeMTTR(incidents) {
  const resolved = incidents.filter((i) => i.status === "Resolved" && i.resolved_at);
  if (resolved.length === 0) return null;
  const totalHours = resolved.reduce((sum, i) => {
    return sum + (new Date(i.resolved_at) - new Date(i.created_at)) / HOURS;
  }, 0);
  return Math.round((totalHours / resolved.length) * 10) / 10;
}

/**
 * Percentage of properties that had 2+ incidents of the SAME category
 * within the given window (default 6 months) — the abstract's target is
 * a >=20% reduction in this figure after the system is adopted.
 */
export function computeRecurrenceRate(incidents, windowMonths = 6) {
  const cutoff = new Date();
  cutoff.setMonth(cutoff.getMonth() - windowMonths);

  const recent = incidents.filter((i) => new Date(i.created_at) >= cutoff);
  const propertiesInWindow = new Set(recent.map((i) => i.property_id));
  if (propertiesInWindow.size === 0) return null;

  const byPropertyAndType = new Map();
  recent.forEach((i) => {
    const key = `${i.property_id}::${i.incident_type}`;
    byPropertyAndType.set(key, (byPropertyAndType.get(key) || 0) + 1);
  });

  const recurringProperties = new Set();
  byPropertyAndType.forEach((count, key) => {
    if (count >= 2) recurringProperties.add(key.split("::")[0]);
  });

  return Math.round((recurringProperties.size / propertiesInWindow.size) * 1000) / 10;
}

/** % of incidents with the fields insurers typically require, filled in. */
export function computeDocCompleteness(incidents) {
  if (incidents.length === 0) return null;
  const REQUIRED = ["incident_type", "severity", "description", "location_detail", "created_at"];
  const complete = incidents.filter((i) => REQUIRED.every((field) => Boolean(i[field]))).length;
  return Math.round((complete / incidents.length) * 1000) / 10;
}
