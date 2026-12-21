import type { AssetRecord, DeepQualityResult, DeliverableSlot } from "../../domain/types";
import type { MatchSuggestion } from "../../domain/matching";

interface AssetTableProps {
  readonly assets: readonly AssetRecord[];
  readonly slots: readonly DeliverableSlot[];
  readonly assignments: Readonly<Record<string, string>>;
  readonly suggestions: readonly MatchSuggestion[];
  readonly onAssign: (assetId: string, slotId: string) => void;
  readonly onRemove: (assetId: string) => void;
  readonly onDeepScan: (assetId: string) => void;
  readonly deepScanningAssetId: string | null;
}

function formatDuration(value: number | null): string {
  return value === null ? "Unverified" : value.toFixed(2) + " s";
}
function formatBitRate(value: number | null): string {
  if (value === null) return "Bit rate unverified";
  return value >= 1_000_000 ? (value / 1_000_000).toFixed(1) + " Mbps" : Math.round(value / 1000) + " kbps";
}
function formatFrameRate(value: number | null): string {
  return value === null ? "Frame rate unverified" : value.toFixed(2) + " fps";
}
function formatSize(value: number): string {
  if (value < 1024 * 1024) return (value / 1024).toFixed(1) + " KB";
  if (value < 1024 * 1024 * 1024) return (value / (1024 * 1024)).toFixed(1) + " MB";
  return (value / (1024 * 1024 * 1024)).toFixed(2) + " GB";
}
function inspectionLabel(asset: AssetRecord): string {
  if (asset.kind === "caption") return "Accepted · no media metadata";
  if (asset.kind === "other") return "Unsupported file type";
  switch (asset.inspectionState) {
    case "ready": return "Inspected";
    case "partial": return "Partially inspected";
    case "unsupported": return "Unsupported";
    case "error": return "Inspection failed";
  }
}

function formatTimecode(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remaining = seconds - minutes * 60;
  return String(minutes).padStart(2, "0") + ":" + remaining.toFixed(2).padStart(5, "0");
}

function deepQualitySummary(result: DeepQualityResult): string[] {
  if (result.kind === "audio") {
    const measurements = [
      result.samplePeakDbfs === null ? "Sample peak unverified" : result.samplePeakDbfs.toFixed(2) + " dBFS sample peak",
      result.clippedSampleCount + " clipped/near-full-scale samples",
      result.silentDurationSeconds.toFixed(1) + " s below -60 dBFS",
    ];
    if (result.status !== "complete") return [...measurements, result.message ?? "Integrated loudness not checked."];
    return [
      result.integratedLufs === null ? "Integrated loudness unverified" : result.integratedLufs.toFixed(1) + " LUFS (integrated)",
      result.maxMomentaryLufs === null ? "Momentary loudness unavailable" : result.maxMomentaryLufs.toFixed(1) + " LUFS (max 400 ms)",
      result.maxShortTermLufs === null ? "Short-term loudness unavailable" : result.maxShortTermLufs.toFixed(1) + " LUFS (max 3 s)",
      ...measurements,
      result.message ?? "",
    ].filter(Boolean);
  }
  if (result.status !== "complete") return [result.message ?? "Deep quality scan was not completed."];
  const black = result.blackRanges.length === 0
    ? "No sampled black interval detected"
    : result.blackRanges.map((range) => formatTimecode(range.startSeconds) + "–" + formatTimecode(range.endSeconds) + " possible black").join("; ");
  const repeated = result.repeatedRanges.length === 0
    ? "No prolonged near-identical frame run detected"
    : result.repeatedRanges.map((range) => formatTimecode(range.startSeconds) + "–" + formatTimecode(range.endSeconds) + " possible freeze/static shot").join("; ");
  return [
    result.sampledFrames + " sampled frames" + (result.sampleIntervalSeconds === null ? "" : " · every " + result.sampleIntervalSeconds.toFixed(2) + " s"),
    black,
    repeated,
    result.message ?? "",
  ].filter(Boolean);
}

export function AssetTable(props: AssetTableProps) {
  const suggestionsByAssetId = new Map(
    props.suggestions.map((suggestion) => [suggestion.assetId, suggestion]),
  );
  if (props.assets.length === 0) {
    return <div className="inventory-empty"><span className="empty-number">—</span><span>No files in this package yet.</span></div>;
  }

  return (
    <div className="asset-table-wrap">
      <table className="asset-table">
        <thead><tr>
          <th scope="col">FILE / TYPE</th>
          <th scope="col">TECHNICAL METADATA</th>
          <th scope="col">SIZE</th>
          <th scope="col">DELIVERABLE SLOT</th>
          <th scope="col"><span className="visually-hidden">Remove</span></th>
        </tr></thead>
        <tbody>
          {props.assets.map((asset) => {
            const metadata = asset.metadata;
            const suggestion = suggestionsByAssetId.get(asset.id);
            const dimensions = metadata.width !== null && metadata.height !== null
              ? metadata.width + " × " + metadata.height : "Dimensions unverified";
            const codec = metadata.videoCodec ?? metadata.audioCodec ?? metadata.containerFormat ?? "Format unverified";
            const audioDetails = [
              formatDuration(metadata.durationSeconds),
              metadata.audioChannels === null ? "Channels unverified" : metadata.audioChannels + " ch",
              metadata.sampleRateHz === null ? "Sample rate unverified" : Math.round(metadata.sampleRateHz) + " Hz",
            ].join(" · ");
            const detail = asset.kind === "video"
              ? [codec, formatDuration(metadata.durationSeconds), formatFrameRate(metadata.frameRate), formatBitRate(metadata.bitRateBps)].join(" · ")
              : asset.kind === "audio" ? audioDetails : codec;

            return (
              <tr key={asset.id}>
                <td>
                  <div className="asset-name">{asset.name}</div>
                  <span className="asset-subline">{asset.kind} · {asset.mimeType}</span>
                  <span className={"inspection-label " + (asset.kind === "caption" ? "not-applicable" : asset.inspectionState)}>{inspectionLabel(asset)}</span>
                </td>
                <td>
                  <span className="metadata-primary">{asset.kind === "video" || asset.kind === "image" ? dimensions : codec}</span>
                  <span className="asset-subline">{asset.kind === "video" || asset.kind === "audio" ? detail : formatDuration(metadata.durationSeconds)}</span>
                  {asset.inspectionMessage && <span className="asset-warning">{asset.inspectionMessage}</span>}
                  {(asset.kind === "audio" || asset.kind === "video") && (
                    <div className="deep-quality-control">
                      <button
                        className="button button-subtle deep-scan-button"
                        type="button"
                        disabled={props.deepScanningAssetId !== null}
                        onClick={() => props.onDeepScan(asset.id)}
                      >
                        {props.deepScanningAssetId === asset.id ? "Running deep QC…" : asset.deepQuality ? "Run deep QC again" : "Run deep QC"}
                      </button>
                      {asset.deepQuality && (
                        <div className={"deep-quality-result " + asset.deepQuality.status} role="status">
                          <strong>{asset.deepQuality.status === "complete" ? "Deep QC sample complete" : asset.deepQuality.status === "error" ? "Deep QC failed" : "Deep QC not checked"}</strong>
                          {deepQualitySummary(asset.deepQuality).map((line, index) => <span key={index}>{line}</span>)}
                        </div>
                      )}
                    </div>
                  )}
                </td>
                <td className="mono-cell">{formatSize(asset.size)}</td>
                <td>
                  <select
                    className="assignment-select"
                    value={props.assignments[asset.id] ?? ""}
                    aria-label={"Assign " + asset.name + " to a deliverable slot"}
                    onChange={(event) => props.onAssign(asset.id, event.currentTarget.value)}
                  >
                    <option value="">Unassigned — review</option>
                    {props.slots.map((slot) => <option value={slot.id} key={slot.id}>{slot.name}</option>)}
                  </select>
                  {!props.assignments[asset.id] && suggestion && (
                    <div className="assignment-suggestion">
                      <span title={suggestion.reason}>
                        {suggestion.confidence === "high" ? "Strong match" : "Possible match"} · {suggestion.slotName}
                      </span>
                      <button
                        className="suggestion-accept"
                        type="button"
                        aria-label={"Accept suggested " + suggestion.slotName + " for " + asset.name}
                        onClick={() => props.onAssign(asset.id, suggestion.slotId)}
                      >Accept</button>
                    </div>
                  )}
                </td>
                <td><button className="icon-button" type="button" aria-label={"Remove " + asset.name} onClick={() => props.onRemove(asset.id)}>×</button></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
