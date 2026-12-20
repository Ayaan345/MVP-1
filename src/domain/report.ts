import { getSlotReadiness } from "./audit";
import type { AuditResult, CampaignManifest } from "./types";

function csvCell(value: string): string {
  const formulaAfterPadding = /^[\s\u0000-\u001f\u00a0\ufeff]*[=+\-@]/u.test(value);
  const safeValue = formulaAfterPadding ? "'" + value : value;
  return '"' + safeValue.replace(/"/g, '""') + '"';
}

export interface TrialMeasurement {
  readonly trialCode: string;
  readonly startedAt: string;
  readonly reportExportedAt: string;
  readonly toolMinutes: number;
  readonly manualMinutes: number | null;
}

export function createTrialMeasurementCsv(measurement: TrialMeasurement): string {
  const rows = [
    ["trial_code", "started_at", "report_exported_at", "tool_minutes", "manual_minutes"],
    [
      measurement.trialCode.trim() || "unlabelled-trial",
      measurement.startedAt,
      measurement.reportExportedAt,
      measurement.toolMinutes.toFixed(2),
      measurement.manualMinutes === null ? "" : measurement.manualMinutes.toFixed(2),
    ],
  ];
  return rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
}

export function createCsvReport(manifest: CampaignManifest, result: AuditResult): string {
  const rows: string[][] = [["campaign", "slot", "file", "severity", "code", "finding"]];

  for (const finding of result.findings) {
    rows.push([
      manifest.name,
      finding.slotName ?? "",
      finding.assetName ?? "",
      finding.severity,
      finding.code,
      finding.message,
    ]);
  }

  for (const slot of result.slots) {
    const readiness = getSlotReadiness(slot, result.findings);
    const severity = readiness === "ready" ? "info" : readiness === "review" ? "warning" : "error";
    const statusText = readiness === "review" ? "review required" : readiness;
    rows.push([
      manifest.name,
      slot.slot.name,
      "",
      severity,
      "SLOT_STATUS",
      "Slot " + statusText + " · " + slot.actualCount + " / " + slot.expectedCount + " files received.",
    ]);
  }

  return rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    switch (character) {
      case "&": return "&amp;";
      case "<": return "&lt;";
      case ">": return "&gt;";
      case '"': return "&quot;";
      case "'": return "&#39;";
      default: return character;
    }
  });
}

export function createHtmlReport(manifest: CampaignManifest, result: AuditResult): string {
  const rows = result.findings.map((finding) =>
    "<tr><td>" + escapeHtml(finding.severity) + "</td><td>" +
    escapeHtml(finding.slotName ?? "") + "</td><td>" +
    escapeHtml(finding.assetName ?? "") + "</td><td>" +
    escapeHtml(finding.message) + "</td></tr>",
  ).join("");

  const body = rows || '<tr><td colspan="4">No findings in supported checks.</td></tr>';
  const slotRows = result.slots.map((slot) => {
    const readiness = getSlotReadiness(slot, result.findings);
    const statusText = {
      missing: "Missing",
      blocked: "Blocked",
      review: "Review required",
      ready: "Ready",
    }[readiness];
    return "<tr><td>" + escapeHtml(slot.slot.name) + "</td><td>" +
      slot.actualCount + "</td><td>" + slot.expectedCount + "</td><td>" +
      escapeHtml(statusText) + "</td></tr>";
  }).join("");
  const slotBody = slotRows || '<tr><td colspan="4">No deliverables were defined.</td></tr>';
  return [
    "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\">",
    "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">",
    "<title>ReelManifest audit — " + escapeHtml(manifest.name) + "</title>",
    "<style>body{font:14px/1.5 system-ui,sans-serif;max-width:1100px;margin:40px auto;padding:0 20px;color:#182126}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:11px;border-bottom:1px solid #ddd}th{font-size:11px;text-transform:uppercase;color:#586469}.meta{color:#586469}</style>",
    "</head><body><h1>ReelManifest — campaign audit</h1>",
    "<p>" + escapeHtml(manifest.name) + "</p>",
    "<p class=\"meta\">Generated " + escapeHtml(result.checkedAt) + ". This report contains local file names and may be confidential.</p>",
    "<p><strong>Status:</strong> " + escapeHtml(result.status) + " · " + result.errorCount + " blocking issues · " + result.warningCount + " warnings</p>",
    "<h2>Deliverable readiness</h2><table><thead><tr><th>Deliverable</th><th>Received</th><th>Expected</th><th>Status</th></tr></thead><tbody>",
    slotBody,
    "</tbody></table><h2>Audit findings</h2>",
    "<table><thead><tr><th>Severity</th><th>Deliverable</th><th>File</th><th>Finding</th></tr></thead><tbody>",
    body,
    "</tbody></table><p class=\"meta\">Unsupported media properties are unverified, not passed.</p></body></html>",
  ].join("");
}

export function downloadTextFile(filename: string, contents: string, mimeType: string): void {
  const blob = new Blob([contents], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function safeFilename(value: string): string {
  const normalized = value.normalize("NFKC").trim().replace(/[^\p{L}\p{N}._-]+/gu, "-").replace(/^-+|-+$/g, "");
  return normalized.slice(0, 80) || "campaign";
}