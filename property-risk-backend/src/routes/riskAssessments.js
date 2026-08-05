import { Router } from "express";
import { supabaseAdmin } from "../lib/supabaseAdmin.js";
import { requireProperty } from "../middleware/auth.js";
import { computeCompositeScore, riskLevelFromScore } from "../services/riskScoring.js";

const router = Router();

const CATEGORY_FIELDS = [
  "fire_safety",
  "flood_vulnerability",
  "structural_integrity",
  "security_systems",
  "electrical_plumbing",
];

// GET /api/properties/:propertyId/assessments — assessment history for one property.
router.get("/:propertyId/assessments", requireProperty("propertyId"), async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from("risk_assessments")
    .select("*")
    .eq("property_id", req.property.id)
    .order("created_at", { ascending: false });

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// POST /api/properties/:propertyId/assessments — submit a new assessment.
// Composite score/level is computed here for the immediate response, and
// again by the `calculate_risk_level` Postgres trigger as the source of
// truth (keeps a rogue client from forging a score).
router.post("/:propertyId/assessments", requireProperty("propertyId"), async (req, res) => {
  const values = {};
  for (const field of CATEGORY_FIELDS) {
    const v = Number(req.body[field]);
    if (Number.isNaN(v) || v < 0 || v > 100) {
      return res.status(400).json({ error: `${field} must be a number between 0 and 100` });
    }
    values[field] = v;
  }

  const { data, error } = await supabaseAdmin
    .from("risk_assessments")
    .insert({
      property_id: req.property.id,
      assessed_by: req.user.id,
      notes: req.body.notes || null,
      ...values,
    })
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });

  res.status(201).json({
    ...data,
    // Echoed for convenience — matches what the DB trigger stored on `data`.
    preview_composite_score: computeCompositeScore(values),
    preview_risk_level: riskLevelFromScore(computeCompositeScore(values)),
  });
});

export default router;
