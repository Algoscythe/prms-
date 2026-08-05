import "dotenv/config";
import express from "express";
import cors from "cors";
import { requireAuth } from "./middleware/auth.js";
import propertiesRoutes from "./routes/properties.js";
import riskAssessmentRoutes from "./routes/riskAssessments.js";
import incidentRoutes from "./routes/incidents.js";
import alertRoutes from "./routes/alerts.js";
import reportRoutes from "./routes/reports.js";
import analyticsRoutes from "./routes/analytics.js";

const app = express();

const allowedOrigins = (process.env.CORS_ORIGINS || "http://localhost:5173").split(",");
app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json());

app.get("/health", (_req, res) => res.json({ status: "ok" }));

// Every route below expects `Authorization: Bearer <supabase access_token>`
// (the frontend's `session.access_token` after sign-in).
app.use("/api/properties", requireAuth, propertiesRoutes);
app.use("/api/properties", requireAuth, riskAssessmentRoutes); // adds /:propertyId/assessments
app.use("/api/properties", requireAuth, incidentRoutes); // adds /:propertyId/incidents
app.use("/api/alerts", requireAuth, alertRoutes);
app.use("/api/reports", requireAuth, reportRoutes);
app.use("/api/analytics", requireAuth, analyticsRoutes);

app.use((err, _req, res, _next) => {
  // eslint-disable-next-line no-console
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

const port = process.env.PORT || 8787;
app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`Tazama backend listening on http://localhost:${port}`);
});
