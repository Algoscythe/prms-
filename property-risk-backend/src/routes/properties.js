import { Router } from "express";
import { supabaseAdmin } from "../lib/supabaseAdmin.js";
import { requireProperty, scopeFilter } from "../middleware/auth.js";

const router = Router();

// GET /api/properties — properties the caller owns, manages, or (if admin) all.
router.get("/", async (req, res) => {
  let query = supabaseAdmin.from("properties").select("*").order("created_at", { ascending: false });
  const filter = scopeFilter(req.user);
  if (filter) query = query.or(filter);

  const { data, error } = await query;
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// POST /api/properties — register a new property, owned by the caller.
router.post("/", async (req, res) => {
  const { name, location, property_type, construction_year, floor_area, occupancy_status } = req.body;

  if (!name || !location || !property_type) {
    return res.status(400).json({ error: "name, location, and property_type are required" });
  }

  const { data, error } = await supabaseAdmin
    .from("properties")
    .insert({
      owner_id: req.user.id,
      name,
      location,
      property_type,
      construction_year: construction_year ? Number(construction_year) : null,
      floor_area: floor_area ? Number(floor_area) : null,
      occupancy_status: occupancy_status || "occupied",
    })
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json(data);
});

// GET /api/properties/:propertyId
router.get("/:propertyId", requireProperty("propertyId"), (req, res) => {
  res.json(req.property);
});

// PATCH /api/properties/:propertyId
router.patch("/:propertyId", requireProperty("propertyId"), async (req, res) => {
  const allowed = ["name", "location", "property_type", "construction_year", "floor_area", "occupancy_status", "manager_id"];
  const patch = Object.fromEntries(Object.entries(req.body).filter(([k]) => allowed.includes(k)));

  const { data, error } = await supabaseAdmin
    .from("properties")
    .update(patch)
    .eq("id", req.property.id)
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// DELETE /api/properties/:propertyId — owner or admin only.
router.delete("/:propertyId", requireProperty("propertyId"), async (req, res) => {
  const isOwner = req.property.owner_id === req.user.id;
  if (!isOwner && req.user.role !== "admin") {
    return res.status(403).json({ error: "Only the owner or an admin can delete a property" });
  }
  const { error } = await supabaseAdmin.from("properties").delete().eq("id", req.property.id);
  if (error) return res.status(500).json({ error: error.message });
  res.status(204).end();
});

export default router;
