import { describe, expect, it } from "vitest";
import { auditPackage } from "../../src/domain/audit";
import { createSampleManifest } from "../../src/domain/manifest";
import { createCsvReport, createHtmlReport, safeFilename } from "../../src/domain/report";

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
});