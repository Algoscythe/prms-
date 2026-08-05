import PDFDocument from "pdfkit";

/**
 * Streams a one-click insurance claim PDF directly to `res`: incident
 * details, timeline, mitigation actions, and evidence photos. This is the
 * "exportable with digital signatures" report described in Module 6 —
 * digital signing itself is left to whatever e-signature provider you
 * integrate (DocuSign, etc.); this produces the source document.
 */
export async function streamIncidentReportPDF(res, { property, incident, evidence, tasks, generatedBy }) {
  const doc = new PDFDocument({ margin: 50, size: "A4" });

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="incident-${incident.id.slice(0, 8)}-report.pdf"`
  );
  doc.pipe(res);

  // Header
  doc.font("Helvetica-Bold").fontSize(18).text("Tazama — Incident Report", { align: "left" });
  doc.font("Helvetica").fontSize(9).fillColor("#666").text("Property Risk Management System", { align: "left" });
  doc.moveDown(1.2);
  doc.strokeColor("#D8DCE2").moveTo(50, doc.y).lineTo(545, doc.y).stroke();
  doc.moveDown(1);

  // Property + incident summary
  doc.fillColor("#1B2430").font("Helvetica-Bold").fontSize(13).text(property.name);
  doc.font("Helvetica").fontSize(10).fillColor("#444").text(property.location);
  doc.moveDown(0.8);

  const row = (label, value) => {
    doc.font("Helvetica-Bold").fontSize(10).fillColor("#1B2430").text(label, { continued: true });
    doc.font("Helvetica").fillColor("#333").text(`  ${value ?? "—"}`);
  };

  row("Incident type:", incident.incident_type);
  row("Severity:", incident.severity);
  row("Status:", incident.status);
  row("Location within property:", incident.location_detail);
  row("Reported:", new Date(incident.created_at).toLocaleString());
  row("Resolved:", incident.resolved_at ? new Date(incident.resolved_at).toLocaleString() : "Not yet resolved");
  doc.moveDown(0.6);

  doc.font("Helvetica-Bold").fontSize(10).text("Description");
  doc.font("Helvetica").fontSize(10).fillColor("#333").text(incident.description || "—", { width: 495 });
  doc.moveDown(1);

  // Mitigation actions
  if (tasks?.length) {
    doc.font("Helvetica-Bold").fontSize(12).fillColor("#1B2430").text("Mitigation actions");
    doc.moveDown(0.3);
    tasks.forEach((t) => {
      doc
        .font("Helvetica")
        .fontSize(9.5)
        .fillColor("#333")
        .text(`• [${t.status}] ${t.description}${t.due_date ? ` (due ${t.due_date})` : ""}`);
    });
    doc.moveDown(1);
  }

  // Evidence
  if (evidence?.length) {
    doc.font("Helvetica-Bold").fontSize(12).fillColor("#1B2430").text("Photo evidence");
    doc.moveDown(0.4);

    for (const item of evidence) {
      if (!item.file_type?.startsWith("image/")) continue;
      try {
        const response = await fetch(item.file_url);
        const buffer = Buffer.from(await response.arrayBuffer());
        if (doc.y > 620) doc.addPage();
        doc.image(buffer, { width: 220 });
        doc.font("Helvetica").fontSize(8).fillColor("#666").text(new Date(item.created_at).toLocaleString());
        doc.moveDown(0.6);
      } catch {
        doc.font("Helvetica").fontSize(9).fillColor("#999").text(`(could not embed ${item.file_url})`);
      }
    }
  }

  // Footer
  doc.moveDown(1);
  doc.font("Helvetica").fontSize(8).fillColor("#999").text(
    `Generated ${new Date().toLocaleString()}${generatedBy ? ` by ${generatedBy}` : ""} — Tazama Property Risk Management System`,
    { align: "left" }
  );

  doc.end();
}
