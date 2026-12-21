import { useRef } from "react";
import type { ChangeEvent } from "react";
import type { CampaignManifest, DeliverableSlot, MediaKind } from "../../domain/types";
import type { AdAspectRatio } from "../../domain/manifest";

interface ManifestEditorProps {
  readonly manifest: CampaignManifest;
  readonly onCampaignNameChange: (name: string) => void;
  readonly onAddSlot: () => void;
  readonly onUpdateSlot: (slotId: string, patch: Partial<DeliverableSlot>) => void;
  readonly onRemoveSlot: (slotId: string) => void;
  readonly onImport: (file: File) => Promise<boolean>;
  readonly onExport: () => void;
  readonly onLoadSample: () => void;
  readonly onLoadTemplate: (ratio: AdAspectRatio) => void;
}

const MEDIA_KINDS: readonly MediaKind[] = ["video", "image", "audio", "caption", "other"];

function NumberField(props: {
  readonly label: string;
  readonly value: number | null;
  readonly min?: number;
  readonly max?: number;
  readonly step?: number;
  readonly onChange: (value: number | null) => void;
}) {
  return (
    <label className="field">
      <span>{props.label}</span>
      <input
        type="number"
        min={props.min ?? 0}
        max={props.max ?? 1_000_000}
        step={props.step ?? 1}
        value={props.value ?? ""}
        onChange={(event) => {
          const raw = event.currentTarget.value;
          if (raw === "") {
            props.onChange(null);
            return;
          }
          const parsed = Number(raw);
          if (!Number.isFinite(parsed)) return;
          const minimum = props.min ?? 0;
          const maximum = props.max ?? 1_000_000;
          props.onChange(Math.max(minimum, Math.min(maximum, parsed)));
        }}
      />
    </label>
  );
}

export function ManifestEditor(props: ManifestEditorProps) {
  const importRef = useRef<HTMLInputElement>(null);

  function handleImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (file) void props.onImport(file);
  }

  return (
    <section className="work-section" aria-labelledby="brief-title">
      <div className="section-heading">
        <div>
          <span className="section-index">01 / WHAT WAS AGREED</span>
          <h2 id="brief-title">The brief</h2>
        </div>
        <div className="toolbar">
          <button className="button button-subtle" type="button" onClick={props.onLoadSample}>Load example brief</button>
          <button className="button button-subtle" type="button" onClick={props.onExport} disabled={props.manifest.slots.length === 0}>Export JSON</button>
          <button className="button button-subtle" type="button" onClick={() => importRef.current?.click()}>Import brief</button>
          <input
            ref={importRef}
            className="visually-hidden"
            type="file"
            accept=".json,application/json"
            onChange={handleImport}
            aria-label="Import campaign manifest"
          />
        </div>
      </div>

      <div className="brief-panel">
        <div className="campaign-name-row">
          <label htmlFor="campaign-name" className="eyebrow-label">CAMPAIGN / CLIENT</label>
          <input
            id="campaign-name"
            className="campaign-name-input"
            maxLength={140}
            placeholder="e.g. Northstar spring launch"
            value={props.manifest.name}
            onChange={(event) => props.onCampaignNameChange(event.currentTarget.value)}
          />
          <button className="button button-dark" type="button" onClick={props.onAddSlot} disabled={props.manifest.slots.length >= 100}>
            <span aria-hidden="true">+</span> Add deliverable
          </button>
        </div>

        {props.manifest.slots.length === 0 ? (
          <div className="empty-state compact-empty">
            <strong>No deliverables defined.</strong>
            <span>Start with a common ad shape, then edit it to match the real client brief.</span>
            <div className="template-options" aria-label="Starter ad manifest templates">
              <button className="button button-dark" type="button" onClick={() => props.onLoadTemplate("9:16")}>Start 9:16 vertical</button>
              <button className="button button-dark" type="button" onClick={() => props.onLoadTemplate("1:1")}>Start 1:1 square</button>
              <button className="button button-dark" type="button" onClick={() => props.onLoadTemplate("16:9")}>Start 16:9 landscape</button>
            </div>
            <span className="template-disclaimer">Starter dimensions only. Platform and client specifications vary; verify every rule against the approved brief.</span>
          </div>
        ) : (
          <div className="slot-list">
            {props.manifest.slots.map((slot, index) => (
              <article className="slot-editor" key={slot.id}>
                <div className="slot-number">{String(index + 1).padStart(2, "0")}</div>
                <div className="slot-fields">
                  <label className="field slot-title-field">
                    <span>DELIVERABLE</span>
                    <input
                      value={slot.name}
                      maxLength={120}
                      aria-label={"Deliverable name " + (index + 1)}
                      onChange={(event) => props.onUpdateSlot(slot.id, { name: event.currentTarget.value })}
                    />
                  </label>
                  <label className="field">
                    <span>MEDIA KIND</span>
                    <select
                      value={slot.kind}
                      aria-label={"Media kind " + (index + 1)}
                      onChange={(event) => props.onUpdateSlot(slot.id, { kind: event.currentTarget.value as MediaKind })}
                    >
                      {MEDIA_KINDS.map((kind) => <option value={kind} key={kind}>{kind}</option>)}
                    </select>
                  </label>
                  <NumberField label="COUNT" value={slot.requiredCount} min={1} max={100} onChange={(value) => props.onUpdateSlot(slot.id, { requiredCount: value === null ? 1 : Math.max(1, Math.floor(value)) })} />
                  <label className="field">
                    <span>ASPECT RATIO</span>
                    <input
                      value={slot.aspectRatio ?? ""}
                      placeholder="9:16"
                      aria-label={"Aspect ratio " + (index + 1)}
                      onChange={(event) => props.onUpdateSlot(slot.id, { aspectRatio: event.currentTarget.value || null })}
                    />
                  </label>
                  <NumberField label="MIN WIDTH" value={slot.minWidth} min={1} onChange={(value) => props.onUpdateSlot(slot.id, { minWidth: value })} />
                  <NumberField label="MIN HEIGHT" value={slot.minHeight} min={1} onChange={(value) => props.onUpdateSlot(slot.id, { minHeight: value })} />
                  <NumberField label="MIN SEC" value={slot.minDurationSeconds} min={0} step={0.1} onChange={(value) => props.onUpdateSlot(slot.id, { minDurationSeconds: value })} />
                  <NumberField label="MAX SEC" value={slot.maxDurationSeconds} min={0} step={0.1} onChange={(value) => props.onUpdateSlot(slot.id, { maxDurationSeconds: value })} />
                  <button
                    className="icon-button remove-slot"
                    type="button"
                    aria-label={"Remove " + slot.name}
                    title="Remove deliverable"
                    onClick={() => props.onRemoveSlot(slot.id)}
                  >×</button>
                </div>
                <details className="slot-advanced">
                  <summary>Advanced technical limits</summary>
                  <div className="advanced-fields">
                    <label className="field">
                      <span>VIDEO CODEC</span>
                      <input
                        value={slot.videoCodec ?? ""}
                        placeholder="avc1"
                        onChange={(event) => props.onUpdateSlot(slot.id, { videoCodec: event.currentTarget.value.trim() || null })}
                      />
                    </label>
                    <NumberField label="MIN BIT RATE (BPS)" value={slot.minBitRateBps} min={1} onChange={(value) => props.onUpdateSlot(slot.id, { minBitRateBps: value })} />
                    <NumberField label="MIN FRAME RATE" value={slot.minFrameRate} min={0.1} max={240} step={0.1} onChange={(value) => props.onUpdateSlot(slot.id, { minFrameRate: value })} />
                    <NumberField label="TARGET INTEGRATED LUFS" value={slot.targetIntegratedLufs ?? null} min={-60} max={0} step={0.1} onChange={(value) => props.onUpdateSlot(slot.id, { targetIntegratedLufs: value, loudnessToleranceLufs: value === null ? null : slot.loudnessToleranceLufs ?? 1 })} />
                    <NumberField label="LOUDNESS TOLERANCE (LU)" value={slot.loudnessToleranceLufs ?? (slot.targetIntegratedLufs !== null && slot.targetIntegratedLufs !== undefined ? 1 : null)} min={0} max={12} step={0.1} onChange={(value) => props.onUpdateSlot(slot.id, { loudnessToleranceLufs: value })} />
                    <NumberField label="MAX SAMPLE PEAK (dBFS)" value={slot.maxSamplePeakDbfs ?? null} min={-60} max={0} step={0.1} onChange={(value) => props.onUpdateSlot(slot.id, { maxSamplePeakDbfs: value })} />
                  </div>
                </details>
              </article>
            ))}
          </div>
        )}

        <div className="panel-footer">
          <span>{props.manifest.slots.length} deliverable slots · maximum 100</span>
          <span>Rules inspect measurable properties only. Creative and legal review stays human.</span>
        </div>
      </div>
    </section>
  );
}