import { useState } from "react";
import { AssetTable } from "./components/AssetTable";
import { CloudWorkspace } from "./components/CloudWorkspace";
import { AuditReport } from "./components/AuditReport";
import { DropZone } from "./components/DropZone";
import { ManifestEditor } from "./components/ManifestEditor";
import { useProject } from "./hooks/useProject";
import { createEmptyManifest, serializeManifest } from "../domain/manifest";
import { downloadTextFile, safeFilename } from "../domain/report";

export default function App() {
  const project = useProject();
  const [showAudit, setShowAudit] = useState(false);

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
        />

        <DropZone
          assetCount={project.assets.length}
          progress={project.progress}
          onFiles={handleFiles}
          onClear={handleClearFiles}
          onCancel={project.cancelInspection}
        />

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

        {showAudit && <AuditReport manifest={project.manifest} result={project.audit} />}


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
        </footer>
      </main>
    </div>
  );
}