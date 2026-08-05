import { Router } from "express";
import multer from "multer";
import { supabaseAdmin } from "../lib/supabaseAdmin.js";
import { requireProperty } from "../middleware/auth.js";

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024 } });

const STATUS_FLOW = ["Reported", "Assigned", "In Progress", "Resolved"];

// GET /api/properties/:propertyId/incidents
router.get("/:propertyId/incidents", requireProperty("propertyId"), async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from("incidents")
    .select("*, evidence(*)")
    .eq("property_id", req.property.id)
    .order("created_at", { ascending: false });

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// POST /api/properties/:propertyId/incidents — multipart form with optional "photo" file.
router.post("/:propertyId/incidents", requireProperty("propertyId"), upload.single("photo"), async (req, res) => {
  const { incident_type, severity, location_detail, description } = req.body;
  if (!incident_type || !severity) {
    return res.status(400).json({ error: "incident_type and severity are required" });
  }

  const { data: incident, error } = await supabaseAdmin
    .from("incidents")
    .insert({
      property_id: req.property.id,
      reported_by: req.user.id,
      incident_type,
      severity,
      location_detail: location_detail || null,
      description: description || null,
    })
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });

  if (req.file) {
    const path = `${req.property.id}/${incident.id}/${Date.now()}-${req.file.originalname}`;
    const { error: uploadError } = await supabaseAdmin.storage
      .from("incident-evidence")
      .upload(path, req.file.buffer, { contentType: req.file.mimetype });

    if (!uploadError) {
      const { data: publicUrl } = supabaseAdmin.storage.from("incident-evidence").getPublicUrl(path);
      await supabaseAdmin.from("evidence").insert({
        incident_id: incident.id,
        file_url: publicUrl.publicUrl,
        file_type: req.file.mimetype,
        uploaded_by: req.user.id,
      });
    }
  }

  res.status(201).json(incident);
});

// PATCH /api/properties/:propertyId/incidents/:incidentId — advance workflow status.
router.patch("/:propertyId/incidents/:incidentId", requireProperty("propertyId"), async (req, res) => {
  const { status, assigned_to } = req.body;

  if (status && !STATUS_FLOW.includes(status)) {
    return res.status(400).json({ error: `status must be one of ${STATUS_FLOW.join(", ")}` });
  }

  const patch = {};
  if (status) {
    patch.status = status;
    if (status === "Resolved") patch.resolved_at = new Date().toISOString();
  }
  if (assigned_to !== undefined) patch.assigned_to = assigned_to;

  const { data, error } = await supabaseAdmin
    .from("incidents")
    .update(patch)
    .eq("id", req.params.incidentId)
    .eq("property_id", req.property.id)
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  if (!data) return res.status(404).json({ error: "Incident not found" });
  res.json(data);
});

// POST /api/properties/:propertyId/incidents/:incidentId/tasks — add a mitigation task.
router.post("/:propertyId/incidents/:incidentId/tasks", requireProperty("propertyId"), async (req, res) => {
  const { description, due_date, assigned_to } = req.body;
  if (!description) return res.status(400).json({ error: "description is required" });

  const { data, error } = await supabaseAdmin
    .from("mitigation_tasks")
    .insert({
      incident_id: req.params.incidentId,
      description,
      due_date: due_date || null,
      assigned_to: assigned_to || null,
    })
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json(data);
});

export default router;
