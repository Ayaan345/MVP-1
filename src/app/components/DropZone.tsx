import { useRef, useState } from "react";
import type { DragEvent, ChangeEvent } from "react";
import type { InspectionProgress } from "../hooks/useProject";
import { MAX_ASSET_COUNT, MAX_ASSET_FILE_BYTES, MAX_PACKAGE_BYTES } from "../../domain/intake";

interface DropZoneProps {
  readonly assetCount: number;
  readonly progress: InspectionProgress;
  readonly onFiles: (files: FileList | readonly File[]) => Promise<void>;
  readonly onClear: () => void;
  readonly onCancel: () => void;
}

function formatBytes(value: number): string {
  if (value < 1024) return value.toFixed(0) + " B";
  if (value < 1024 * 1024) return (value / 1024).toFixed(1) + " KiB";
  if (value < 1024 * 1024 * 1024) return (value / (1024 * 1024)).toFixed(1) + " MiB";
  return (value / (1024 * 1024 * 1024)).toFixed(2) + " GiB";
}

export function DropZone(props: DropZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const progressPercent = props.progress.totalBytes > 0
    ? Math.min(100, Math.round(props.progress.loadedBytes / props.progress.totalBytes * 100))
    : 0;

  function handleFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (files.length > 0) void props.onFiles(files);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    if (event.dataTransfer.files.length > 0) void props.onFiles(event.dataTransfer.files);
  }

  return (
    <section className="work-section" aria-labelledby="package-title">
      <div className="section-heading">
        <div>
          <span className="section-index">02 / WHAT ACTUALLY ARRIVED</span>
          <h2 id="package-title">The package</h2>
        </div>
        <p className="section-note">Select the creator's files. They are inspected locally and never uploaded.</p>
      </div>

      <div
        className={"drop-zone" + (dragging ? " is-dragging" : "") + (props.progress.active ? " is-busy" : "")}
        onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
        onDragLeave={(event) => { event.preventDefault(); setDragging(false); }}
        onDrop={handleDrop}
        aria-label="Campaign file drop area"
      >
        <input
          ref={inputRef}
          className="visually-hidden"
          data-testid="asset-file-input"
          type="file"
          multiple
          onChange={handleFiles}
          aria-label="Choose campaign media files"
          disabled={props.progress.active}
        />
        <div className="drop-icon" aria-hidden="true">
          <svg viewBox="0 0 32 32" fill="none">
            <path d="M16 22V5m0 0-6 6m6-6 6 6M5 20v7h22v-7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" strokeLinejoin="miter" />
          </svg>
        </div>
        {props.progress.active ? (
          <>
            <div className="inspection-progress" role="status" aria-live="polite">
              <strong>Inspecting {props.progress.currentFile ?? "files"} locally</strong>
              <span>{props.progress.processed} of {props.progress.total} files processed</span>
              <progress className="inspection-progress-bar" value={progressPercent} max={100} aria-label="Current file inspection progress">{progressPercent}%</progress>
              {props.progress.totalBytes > 0 && <small>{formatBytes(props.progress.loadedBytes)} / {formatBytes(props.progress.totalBytes)} read for current file</small>}
            </div>
            <button className="button button-subtle" type="button" onClick={props.onCancel}>Cancel inspection</button>
          </>
        ) : (
          <>
            <strong>Drop a campaign package here</strong>
            <span>or choose multiple files from your device</span>
            <div className="drop-actions">
              <button className="button button-dark" type="button" onClick={() => inputRef.current?.click()}>
                Choose files
              </button>
              <button className="button button-subtle" type="button" onClick={props.onClear} disabled={props.assetCount === 0}>
                Clear package
              </button>
            </div>
            <small>Up to {MAX_ASSET_COUNT} files · {formatBytes(MAX_ASSET_FILE_BYTES)} per file · {formatBytes(MAX_PACKAGE_BYTES)} per campaign · Files stay local</small>
          </>
        )}
      </div>
    </section>
  );
}