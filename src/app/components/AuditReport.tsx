import { getSlotReadiness } from "../../domain/audit";
import type { AuditResult, CampaignManifest } from "../../domain/types";
import { createCsvReport, createHtmlReport, downloadTextFile, safeFilename } from "../../domain/report";

interface AuditReportProps {
  readonly manifest: CampaignManifest;
  readonly result: AuditResult;
  readonly onReportExport: () => void;
}

const STATUS_COPY = {
  blocked: "Blocking issues found",
  review: "Review required",
  ready: "Supported checks passed",
} as const;

export function AuditReport({ manifest, result, onReportExport }: AuditReportProps) {
  const fileBase = safeFilename(manifest.name);

  function exportCsv() {
    downloadTextFile(fileBase + "-audit.csv", createCsvReport(manifest, result), "text/csv;charset=utf-8");
    onReportExport();
  }

  function exportHtml() {
    downloadTextFile(fileBase + "-audit.html", createHtmlReport(manifest, result), "text/html;charset=utf-8");
    onReportExport();
  }

  return (
    <section className="report-section" aria-labelledby="report-title">
      <div className="section-heading">
        <div>
          <span className="section-index">04 / THE HANDOFF REPORT</span>
          <h2 id="report-title">Audit findings</h2>
        </div>
        <div className="toolbar">
          <button className="button button-subtle" type="button" onClick={exportCsv}>Export CSV</button>
          <button className="button button-subtle" type="button" onClick={exportHtml}>Export HTML report</button>
        </div>
      </div>

      <div className="report-summary">
        <div className={"report-status " + result.status}>
          <span className="status-symbol" aria-hidden="true">{result.status === "ready" ? "✓" : result.status === "blocked" ? "!" : "•"}</span>
          <div>
            <strong>{STATUS_COPY[result.status]}</strong>
            <span>Generated {new Date(result.checkedAt).toLocaleString()}</span>
          </div>
        </div>
        <div className="report-stat error-stat"><strong>{result.errorCount}</strong><span>Blocking issues</span></div>
        <div className="report-stat warning-stat"><strong>{result.warningCount}</strong><span>Needs review</span></div>
        <div className="report-stat"><strong>{result.slots.length}</strong><span>Slots evaluated</span></div>
      </div>

      {result.findings.length === 0 ? (
        <div className="report-empty">
          <strong>No findings in supported checks.</strong>
          <span>This does not certify creative quality, legal compliance or properties the parser could not read.</span>
        </div>
      ) : (
        <div className="finding-list">
          {result.findings.map((finding) => (
            <article className={"finding-row " + finding.severity} key={finding.id}>
              <span className="finding-severity">{finding.severity}</span>
              <div className="finding-context">
                <strong>{finding.slotName ?? "Package"}{finding.assetName ? " / " + finding.assetName : ""}</strong>
                <span>{finding.message}</span>
              </div>
              <code>{finding.code}</code>
            </article>
          ))}
        </div>
      )}

      <div className="slot-results">
        <div className="slot-results-heading">
          <span>DELIVERABLE COMPLETENESS</span>
          <span>{result.slots.length} slots</span>
        </div>
        {result.slots.map((slotResult) => {
          const readiness = getSlotReadiness(slotResult, result.findings);
          const statusCopy = {
            missing: "Missing",
            blocked: "Blocked",
            review: "Review required",
            ready: "Ready",
          }[readiness];
          return (
            <div className="slot-result" key={slotResult.slot.id}>
              <span className="slot-result-name">{slotResult.slot.name}</span>
              <div className="slot-result-outcome">
                <span className="slot-result-count">
                  {slotResult.actualCount} / {slotResult.expectedCount}
                </span>
                <span className={"slot-result-status " + readiness}>{statusCopy}</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}