import { describe, expect, it } from "vitest";
import { auditPackage } from "../../src/domain/audit";
import { EMPTY_METADATA, type AssetRecord } from "../../src/domain/types";
import { createSampleManifest } from "../../src/domain/manifest";
import { createCsvReport, createHtmlReport, createTrialMeasurementCsv, safeFilename } from "../../src/domain/report";

describe("report exports", () => {
  it("escapes HTML content from campaign names and filenames", () => {
    const manifest = { ...createSampleManifest(), name: "<img src=x onerror=alert(1)>" };
    const result = auditPackage(manifest, [], {});
    const html = createHtmlReport(manifest, result);
    expect(html).not.toContain("<img src=x");
    expect(html).toContain("&lt;img");
  });

  it("prefixes spreadsheet formula values in CSV cells", () => {
    const manifest = { ...createSampleManifest(), name: "=HYPERLINK(\"https://invalid\")" };
    const result = auditPackage(manifest, [], {});
    expect(createCsvReport(manifest, result)).toContain("'=HYPERLINK");
  });

  it("protects formulas preceded by spaces or control whitespace", () => {
    const manifest = { ...createSampleManifest(), name: "  =HYPERLINK(\"https://invalid\")" };
    const result = auditPackage(manifest, [], {});
    expect(createCsvReport(manifest, result)).toContain("'  =HYPERLINK");
  });

  it("creates safe portable filenames", () => {
    expect(safeFilename("Northstar / Spring Launch")).toBe("Northstar-Spring-Launch");
    expect(safeFilename("")).toBe("campaign");
  });

  it("includes slot readiness in CSV even when that slot has technical findings", () => {
    const manifest = createSampleManifest();
    const slot = manifest.slots[0];
    if (!slot) throw new Error("Sample manifest is missing its first slot.");
    const asset: AssetRecord = {
      id: "bad-dimensions",
      file: new File(["fixture"], "hook-01-clean-vertical.mp4", { type: "video/mp4" }),
      name: "hook-01-clean-vertical.mp4",
      size: 7,
      mimeType: "video/mp4",
      kind: "video",
      metadata: { ...EMPTY_METADATA, width: 720, height: 1280, durationSeconds: 15, frameRate: 30 },
      inspectionState: "ready",
      inspectionMessage: null,
    };
    const result = auditPackage(manifest, [asset], { [asset.id]: slot.id });
    const csv = createCsvReport(manifest, result);
    expect(csv).toContain('"SLOT_STATUS"');
    expect(csv).toContain('"Slot blocked');
    expect(csv).toContain("1 / 1 files received.");
  });

  it("includes a per-slot readiness table in the HTML export", () => {
    const manifest = createSampleManifest();
    const slot = manifest.slots[0];
    if (!slot) throw new Error("Sample manifest is missing its first slot.");
    const asset: AssetRecord = {
      id: "bad-dimensions",
      file: new File(["fixture"], "hook-01-clean-vertical.mp4", { type: "video/mp4" }),
      name: "hook-01-clean-vertical.mp4",
      size: 7,
      mimeType: "video/mp4",
      kind: "video",
      metadata: { ...EMPTY_METADATA, width: 720, height: 1280, durationSeconds: 15, frameRate: 30 },
      inspectionState: "ready",
      inspectionMessage: null,
    };
    const result = auditPackage(manifest, [asset], { [asset.id]: slot.id });
    const html = createHtmlReport(manifest, result);
    expect(html).toContain("Deliverable readiness");
    expect(html).toContain("Hook 01 · clean vertical");
    expect(html).toContain(">Blocked</td>");
    expect(html).toContain("<td>1</td><td>1</td>");
  });
  it("exports a local trial measurement and protects CSV formula values", () => {
    const csv = createTrialMeasurementCsv({
      trialCode: "=external-formula",
      startedAt: "2026-12-21T10:00:00.000Z",
      reportExportedAt: "2026-12-21T10:04:30.000Z",
      toolMinutes: 4.5,
      manualMinutes: 12,
    });
    expect(csv).toContain("'=external-formula");
    expect(csv).toContain('"4.50"');
    expect(csv).toContain('"12.00"');
    expect(csv).toContain("report_exported_at");
  });

  it("keeps an unmeasured manual baseline empty", () => {
    const csv = createTrialMeasurementCsv({
      trialCode: "agency-03",
      startedAt: "2026-12-21T10:00:00.000Z",
      reportExportedAt: "2026-12-21T10:04:30.000Z",
      toolMinutes: 4.5,
      manualMinutes: null,
    });
    expect(csv.split("\r\n")[1]).toContain('"4.50",""');
  });

});