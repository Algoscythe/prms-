import { Router } from "express";
import { supabaseAdmin } from "../lib/supabaseAdmin.js";
import { streamIncidentReportPDF } from "../services/pdfReport.js";

const router = Router();

// GET /api/reports/incidents/:incidentId/pdf — Module 6's "one-click report generation".
router.get("/incidents/:incidentId/pdf", async (req, res) => {
  const { data: incident, error } = await supabaseAdmin
    .from("incidents")
    .select("*, properties(*)")
    .eq("id", req.params.incidentId)
    .single();

  if (error || !incident) return res.status(404).json({ error: "Incident not found" });

  const property = incident.properties;
  const allowed =
    req.user.role === "admin" || property.owner_id === req.user.id || property.manager_id === req.user.id;
  if (!allowed) return res.status(403).json({ error: "Forbidden" });

  const [{ data: evidence }, { data: tasks }] = await Promise.all([
    supabaseAdmin.from("evidence").select("*").eq("incident_id", incident.id).order("created_at"),
    supabaseAdmin.from("mitigation_tasks").select("*").eq("incident_id", incident.id).order("created_at"),
  ]);

  await streamIncidentReportPDF(res, {
    property,
    incident,
    evidence: evidence || [],
    tasks: tasks || [],
    generatedBy: req.user.fullName || req.user.email,
  });
});

export default router;
