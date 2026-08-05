import { Router } from "express";
import { supabaseAdmin } from "../lib/supabaseAdmin.js";
import { scopeFilter } from "../middleware/auth.js";

const router = Router();

// GET /api/alerts — alerts for properties the caller can see.
router.get("/", async (req, res) => {
  let propertyIds = null;
  if (req.user.role !== "admin") {
    const { data: props } = await supabaseAdmin
      .from("properties")
      .select("id")
      .or(scopeFilter(req.user));
    propertyIds = (props || []).map((p) => p.id);
    if (propertyIds.length === 0) return res.json([]);
  }

  let query = supabaseAdmin
    .from("alerts")
    .select("*, properties(name)")
    .order("created_at", { ascending: false });
  if (propertyIds) query = query.in("property_id", propertyIds);

  const { data, error } = await query;
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// PATCH /api/alerts/:alertId/read
router.patch("/:alertId/read", async (req, res) => {
  const { data: alert } = await supabaseAdmin.from("alerts").select("*, properties(*)").eq("id", req.params.alertId).single();
  if (!alert) return res.status(404).json({ error: "Alert not found" });

  const prop = alert.properties;
  const allowed = req.user.role === "admin" || prop?.owner_id === req.user.id || prop?.manager_id === req.user.id;
  if (!allowed) return res.status(403).json({ error: "Forbidden" });

  const { data, error } = await supabaseAdmin
    .from("alerts")
    .update({ is_read: true })
    .eq("id", req.params.alertId)
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

export default router;
