import { useEffect, useState } from "react";
import { AssetTable } from "./components/AssetTable";
import { CloudWorkspace } from "./components/CloudWorkspace";
import { AuditReport } from "./components/AuditReport";
import { DropZone } from "./components/DropZone";
import { CloudFileConnectors } from "./components/CloudFileConnectors";
import { ManifestEditor } from "./components/ManifestEditor";
import { useProject } from "./hooks/useProject";
import { createAspectRatioTemplate, createEmptyManifest, serializeManifest, type AdAspectRatio } from "../domain/manifest";
import { createTrialMeasurementCsv, downloadTextFile, safeFilename } from "../domain/report";

export default function App() {
  const project = useProject();
  const [showAudit, setShowAudit] = useState(false);
  const [trialStartedAt, setTrialStartedAt] = useState<number | null>(null);
  const [trialCompletedAt, setTrialCompletedAt] = useState<number | null>(null);
  const [trialNow, setTrialNow] = useState(Date.now());
  const [trialCode, setTrialCode] = useState("trial-01");
  const [manualMinutes, setManualMinutes] = useState("");

  useEffect(() => {
    if (trialStartedAt === null || trialCompletedAt !== null) return;
    const interval = window.setInterval(() => setTrialNow(Date.now()), 500);
    return () => window.clearInterval(interval);
  }, [trialStartedAt, trialCompletedAt]);

  const trialEndedAt = trialCompletedAt ?? trialNow;
  const trialElapsedSeconds = trialStartedAt === null
    ? 0
    : Math.max(0, Math.floor((trialEndedAt - trialStartedAt) / 1000));
  const trialIsComplete = trialStartedAt !== null && trialCompletedAt !== null;

  function handleTrialStart() {
    if (project.manifest.slots.length !== 0 || project.assets.length !== 0 || trialStartedAt !== null) return;
    const now = Date.now();
    setTrialStartedAt(now);
    setTrialNow(now);
  }

  function handleReportExport() {
    if (trialStartedAt !== null) setTrialCompletedAt((current) => current ?? Date.now());
  }

  function handleTrialMeasurementExport() {
    if (trialStartedAt === null || trialCompletedAt === null) return;
    const baseline = manualMinutes.trim() === "" ? null : Number(manualMinutes);
    const csv = createTrialMeasurementCsv({
      trialCode,
      startedAt: new Date(trialStartedAt).toISOString(),
      reportExportedAt: new Date(trialCompletedAt).toISOString(),
      toolMinutes: (trialCompletedAt - trialStartedAt) / 60_000,
      manualMinutes: baseline !== null && Number.isFinite(baseline) && baseline >= 0 ? baseline : null,
    });
    downloadTextFile("reelmanifest-trial-measurement.csv", csv, "text/csv;charset=utf-8");
  }

  function formatElapsed(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const remainder = seconds % 60;
    return String(minutes).padStart(2, "0") + ":" + String(remainder).padStart(2, "0");
  }

  function handleManifestExport() {
    downloadTextFile(
      safeFilename(project.manifest.name) + "-manifest.json",
      serializeManifest(project.manifest),
      "application/json;charset=utf-8",
    );
  }

  async function handleImport(file: File): Promise<boolean> {
    const imported = await project.importManifest(file);
    if (imported) setShowAudit(false);
    return imported;
  }

  async function handleFiles(files: FileList | readonly File[]): Promise<void> {
    setShowAudit(false);
    await project.addFiles(files);
  }

  function handleClearFiles() {
    project.clearFiles();
    setShowAudit(false);
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="ReelManifest home">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 28 28" fill="none">
              <path d="M4 5h20v18H4zM9 5V3h4v2m3 0V3h4v2M8 15l4 4 8-9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" />
            </svg>
          </span>
          <span>Reel<span>Manifest</span></span>
        </a>
        <div className="topbar-right">
          <span className="local-indicator"><i /> FILES STAY LOCAL</span>
          <span className="topbar-divider" />
          <span className="version-label">RM / 0.2</span>
        </div>
      </header>

      <main className="page-content">
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-line" /> CAMPAIGN DELIVERY CONTROL</div>
            <h1>Every file has<br /><em>a place in the brief.</em></h1>
            <p>Reconcile the work that was promised with the assets that arrived. Catch missing cuts and technical mismatches before the client handoff.</p>
          </div>
          <aside className="hero-note">
            <span>THE HANDOFF CHECK</span>
            <strong>Not another campaign manager.</strong>
            <p>A focused audit that works alongside the tools your team already uses.</p>
            <p className="price-hypothesis"><strong>Pilot price test: $29 / one campaign</strong><br />Proposed repeat-use pricing: $29 / operator / month · $79 / studio / month. All prices are hypotheses, not validated market rates.</p>
          </aside>
        </section>



        <section className="overview-strip" aria-label="Campaign summary">
          <div className="overview-campaign">
            <span>ACTIVE CAMPAIGN</span>
            <strong>{project.manifest.name || "Untitled campaign"}</strong>
          </div>
          <div className="overview-metric">
            <span>DELIVERABLES</span>
            <strong>{project.manifest.slots.length}</strong>
          </div>
          <div className="overview-metric">
            <span>FILES RECEIVED</span>
            <strong>{project.assets.length}</strong>
          </div>
          <div className="overview-metric">
            <span>OPEN FINDINGS</span>
            <strong>{showAudit ? project.audit.findings.length : "—"}</strong>
          </div>
        </section>
        {project.error && (
          <div className="error-banner" role="alert">
            <span>{project.error}</span>
            <button type="button" className="icon-button" aria-label="Dismiss error" onClick={project.clearError}>×</button>
          </div>
        )}

        <ManifestEditor
          manifest={project.manifest}
          onCampaignNameChange={(name) => { project.setCampaignName(name); setShowAudit(false); }}
          onAddSlot={() => { project.addSlot(); setShowAudit(false); }}
          onUpdateSlot={(slotId, patch) => { project.updateSlot(slotId, patch); setShowAudit(false); }}
          onRemoveSlot={(slotId) => { project.removeSlot(slotId); setShowAudit(false); }}
          onImport={handleImport}
          onExport={handleManifestExport}
          onLoadSample={() => { project.loadSample(); setShowAudit(false); }}
          onLoadTemplate={(ratio: AdAspectRatio) => {
            const loaded = project.loadManifest(createAspectRatioTemplate(ratio));
            if (loaded) setShowAudit(false);
          }}
        />

        <section className="trial-measurement" aria-labelledby="trial-title">
          <div className="trial-copy">
            <span className="section-index">VALIDATION / SETUP-TIME MEASUREMENT</span>
            <h2 id="trial-title">Measure the handoff, not opinions.</h2>
            <p>Start from a blank brief. The timer stops on the first audit report export. This measurement stays in this browser; it is not analytics or uploaded telemetry.</p>
            <a className="offer-link" href="/offer.html">View the one-page offer ↗</a>
          </div>
          <div className="trial-controls">
            <label className="cloud-field">
              <span>Anonymous trial code</span>
              <input aria-label="Anonymous trial code" maxLength={40} value={trialCode} onChange={(event) => setTrialCode(event.target.value)} />
            </label>
            <label className="cloud-field">
              <span>Manual baseline (minutes)</span>
              <input aria-label="Manual baseline minutes" type="number" min="0" step="0.1" value={manualMinutes} onChange={(event) => setManualMinutes(event.target.value)} placeholder="Measured separately" />
            </label>
            <div className="trial-timer" role="timer" aria-live="off">{formatElapsed(trialElapsedSeconds)}</div>
            {trialStartedAt === null ? (
              <button className="button button-accent" type="button"
                disabled={project.manifest.slots.length > 0 || project.assets.length > 0 || project.progress.active}
                onClick={handleTrialStart}>Start blank-to-report timer</button>
            ) : trialIsComplete ? (
              <button className="button button-accent" type="button" onClick={handleTrialMeasurementExport}>Download measurement CSV</button>
            ) : (
              <span className="trial-running" role="status">Running · export the first audit report to stop</span>
            )}
          </div>
          {trialStartedAt === null && (project.manifest.slots.length > 0 || project.assets.length > 0) && (
            <p className="trial-hint">Reload to begin a clean measured trial from an empty brief.</p>
          )}
          {trialIsComplete && <p className="trial-hint">Recorded locally: {(trialElapsedSeconds / 60).toFixed(2)} minutes to first report export.</p>}
        </section>

        <DropZone
          assetCount={project.assets.length}
          progress={project.progress}
          onFiles={handleFiles}
          onClear={handleClearFiles}
          onCancel={project.cancelInspection}
        />
        <CloudFileConnectors disabled={project.progress.active} onFiles={handleFiles} />

        <section className="work-section" aria-labelledby="inventory-title">
          <div className="section-heading inventory-heading">
            <div>
              <span className="section-index">03 / PACKAGE INVENTORY</span>
              <h2 id="inventory-title">Received assets</h2>
            </div>
            <span className="inventory-count">{project.assets.length} {project.assets.length === 1 ? "file" : "files"}</span>
          </div>
          <div className="inventory-panel">
            <AssetTable
              assets={project.assets}
              slots={project.manifest.slots}
              assignments={project.assignments}
              suggestions={project.matchSuggestions}
              onAssign={(assetId, slotId) => { project.assignAsset(assetId, slotId); setShowAudit(false); }}
              onRemove={(assetId) => { project.removeAsset(assetId); setShowAudit(false); }}
              onDeepScan={(assetId) => { void project.runDeepQuality(assetId); setShowAudit(false); }}
              deepScanningAssetId={project.deepScanningAssetId}
            />
            <div className="inventory-footer">
              <span>Suggestions use filename terms and media type only. Nothing is assigned until you accept it.</span>
              <span>{project.assets.length} / 500 files</span>
            </div>
          </div>
        </section>

        <section className="audit-cta" aria-label="Run campaign audit">
          <div>
            <span className="section-index">04 / RECONCILE</span>
            <strong>Check this campaign against the brief.</strong>
            <p>All supported checks run locally. Unknown metadata stays unverified.</p>
          </div>
          <button
            className="button button-accent"
            type="button"
            disabled={project.manifest.slots.length === 0 || project.progress.active}
            onClick={() => setShowAudit(true)}
          >
            Run package audit <span aria-hidden="true">↗</span>
          </button>
        </section>

        {showAudit && <AuditReport manifest={project.manifest} result={project.audit} onReportExport={handleReportExport} />}


        <CloudWorkspace
          manifest={project.manifest}
          hasLocalAssets={project.assets.length > 0}
          inspectionActive={project.progress.active}
          onLoadManifest={(input) => {
            const loaded = project.loadManifest(input);
            if (loaded) setShowAudit(false);
            return loaded;
          }}
          onSignOut={() => {
            if (project.progress.active) project.cancelInspection();
            project.clearFiles();
            project.loadManifest(createEmptyManifest());
            setShowAudit(false);
          }}
        />

        <footer className="privacy-footer">
          <div><span className="privacy-dot" /> FILES STAY ON THIS DEVICE</div>
          <p>ReelManifest inspects selected files locally. It does not upload media or certify creative quality, claims, rights or legal compliance.</p>
          <nav className="legal-links" aria-label="Pricing and legal">
            <a href="/pricing.html">Pricing</a>
            <a href="/terms.html">Terms</a>
            <a href="/privacy.html">Privacy</a>
            <a href="/refunds.html">Refunds</a>
          </nav>
        </footer>
      </main>
    </div>
  );
}