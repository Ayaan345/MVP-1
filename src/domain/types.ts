export type MediaKind = "video" | "image" | "audio" | "caption" | "other";
export type InspectionState = "ready" | "partial" | "unsupported" | "error";
export type AuditSeverity = "error" | "warning" | "info";
export type AuditStatus = "blocked" | "review" | "ready";

export interface MediaMetadata {
  readonly containerFormat: string | null;
  readonly videoCodec: string | null;
  readonly audioCodec: string | null;
  readonly width: number | null;
  readonly height: number | null;
  readonly durationSeconds: number | null;
  readonly frameRate: number | null;
  readonly bitRateBps: number | null;
  readonly audioBitRateBps: number | null;
  readonly audioChannels: number | null;
  readonly sampleRateHz: number | null;
}

export interface DeepQualityRange {
  readonly startSeconds: number;
  readonly endSeconds: number;
}

export interface AudioDeepQualityResult {
  readonly kind: "audio";
  readonly status: "complete" | "not-checked" | "error";
  readonly method: "BS.1770-style K-weighted gated estimate (browser implementation)";
  readonly integratedLufs: number | null;
  readonly maxMomentaryLufs: number | null;
  readonly maxShortTermLufs: number | null;
  readonly samplePeakDbfs: number | null;
  readonly clippedSampleCount: number;
  readonly clippedSampleFraction: number;
  readonly silentDurationSeconds: number;
  readonly analysedDurationSeconds: number;
  readonly sampleRateHz: number | null;
  readonly channels: number | null;
  readonly message: string | null;
}

export interface VideoDeepQualityResult {
  readonly kind: "video";
  readonly status: "complete" | "not-checked" | "error";
  readonly method: "Browser-decoded sampled-frame analysis";
  readonly sampledFrames: number;
  readonly sampleIntervalSeconds: number | null;
  readonly blackRanges: readonly DeepQualityRange[];
  readonly repeatedRanges: readonly DeepQualityRange[];
  readonly analysedDurationSeconds: number | null;
  readonly message: string | null;
}

export type DeepQualityResult = AudioDeepQualityResult | VideoDeepQualityResult;

export interface AssetRecord {
  readonly id: string;
  readonly file: File;
  readonly name: string;
  readonly size: number;
  readonly mimeType: string;
  readonly kind: MediaKind;
  readonly metadata: MediaMetadata;
  readonly inspectionState: InspectionState;
  readonly inspectionMessage: string | null;
  readonly deepQuality?: DeepQualityResult | null;
}

export interface DeliverableSlot {
  readonly id: string;
  readonly name: string;
  readonly kind: MediaKind;
  readonly requiredCount: number;
  readonly aspectRatio: string | null;
  readonly minWidth: number | null;
  readonly minHeight: number | null;
  readonly minDurationSeconds: number | null;
  readonly maxDurationSeconds: number | null;
  readonly videoCodec: string | null;
  readonly minBitRateBps: number | null;
  readonly minFrameRate: number | null;
  readonly targetIntegratedLufs?: number | null;
  readonly loudnessToleranceLufs?: number | null;
  readonly maxSamplePeakDbfs?: number | null;
}

export interface CampaignManifest {
  readonly version: 1;
  readonly id: string;
  readonly name: string;
  readonly createdAt: string;
  readonly slots: readonly DeliverableSlot[];
}

export type AuditCode =
  | "MISSING" | "EXTRA" | "KIND_MISMATCH" | "ASPECT_RATIO"
  | "UNVERIFIED_ASPECT_RATIO" | "MIN_WIDTH" | "MIN_HEIGHT"
  | "UNVERIFIED_DIMENSIONS" | "MIN_DURATION" | "MAX_DURATION"
  | "UNVERIFIED_DURATION" | "VIDEO_CODEC" | "UNVERIFIED_VIDEO_CODEC"
  | "MIN_BIT_RATE" | "UNVERIFIED_BIT_RATE" | "MIN_FRAME_RATE"
  | "UNVERIFIED_FRAME_RATE" | "INVALID_ASPECT_RATIO" | "INVALID_DURATION_RANGE" | "UNASSIGNED" | "POSSIBLE_DUPLICATE"
  | "INSPECTION_ERROR" | "INSPECTION_INCOMPLETE"
  | "DEEP_QC_NOT_CHECKED" | "AUDIO_SAMPLE_CLIPPING" | "AUDIO_SILENCE"
  | "VIDEO_POSSIBLE_BLACK_FRAMES" | "VIDEO_POSSIBLE_FREEZE"
  | "UNVERIFIED_AUDIO_LOUDNESS" | "AUDIO_LOUDNESS_OUT_OF_RANGE"
  | "UNVERIFIED_SAMPLE_PEAK" | "SAMPLE_PEAK_LIMIT"
  | "AUDIO_LOUDNESS_MEASURED" | "VIDEO_FRAME_SAMPLE_COMPLETE";

export interface AuditFinding {
  readonly id: string;
  readonly severity: AuditSeverity;
  readonly code: AuditCode;
  readonly slotId: string | null;
  readonly slotName: string | null;
  readonly assetName: string | null;
  readonly message: string;
}

export interface SlotAudit {
  readonly slot: DeliverableSlot;
  readonly matchedAssets: readonly AssetRecord[];
  readonly expectedCount: number;
  readonly actualCount: number;
}

export interface AuditResult {
  readonly status: AuditStatus;
  readonly findings: readonly AuditFinding[];
  readonly slots: readonly SlotAudit[];
  readonly errorCount: number;
  readonly warningCount: number;
  readonly checkedAt: string;
}

export interface ValidationIssue {
  readonly path: string;
  readonly message: string;
}

export type ValidationResult =
  | { readonly ok: true; readonly value: CampaignManifest }
  | { readonly ok: false; readonly issues: readonly ValidationIssue[] };

export const EMPTY_METADATA: MediaMetadata = {
  containerFormat: null,
  videoCodec: null,
  audioCodec: null,
  width: null,
  height: null,
  durationSeconds: null,
  frameRate: null,
  bitRateBps: null,
  audioBitRateBps: null,
  audioChannels: null,
  sampleRateHz: null,
};

export function createId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return "rm-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
}