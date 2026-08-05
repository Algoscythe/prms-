import { Router } from "express";
import { supabaseAdmin } from "../lib/supabaseAdmin.js";
import { scopeFilter } from "../middleware/auth.js";
import { computeMTTR, computeRecurrenceRate, computeDocCompleteness } from "../services/kpi.js";

const router = Router();

// GET /api/analytics/kpis?propertyId=optional&windowMonths=6
// Powers the "Avg. response time" / "Repeat incidents" dashboard cards that
// were left as placeholders on the frontend — see its README.
router.get("/kpis", async (req, res) => {
  const { propertyId, windowMonths } = req.query;

  let propertyIds = [propertyId].filter(Boolean);
  if (!propertyId) {
    let query = supabaseAdmin.from("properties").select("id");
    const filter = scopeFilter(req.user);
    if (filter) query = query.or(filter);
    const { data: props } = await query;
    propertyIds = (props || []).map((p) => p.id);
  }

  if (propertyIds.length === 0) {
    return res.json({ mttrHours: null, recurrenceRatePct: null, docCompletenessPct: null, incidentCount: 0 });
  }

  const { data: incidents, error } = await supabaseAdmin
    .from("incidents")
    .select("*")
    .in("property_id", propertyIds);

  if (error) return res.status(500).json({ error: error.message });

  res.json({
    mttrHours: computeMTTR(incidents),
    recurrenceRatePct: computeRecurrenceRate(incidents, windowMonths ? Number(windowMonths) : 6),
    docCompletenessPct: computeDocCompleteness(incidents),
    incidentCount: incidents.length,
  });
});

export default router;
