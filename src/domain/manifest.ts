import {
  createId,
  type CampaignManifest,
  type DeliverableSlot,
  type MediaKind,
  type ValidationIssue,
  type ValidationResult,
} from "./types";

const MAX_MANIFEST_BYTES = 1024 * 1024;
const MAX_SLOTS = 100;
const MAX_SLOT_NAME = 120;
const MAX_CAMPAIGN_NAME = 140;
const MAX_IDENTIFIER_LENGTH = 128;
const MAX_ASPECT_RATIO_LENGTH = 32;
const MAX_NUMERIC_LIMIT = 1_000_000;
const MEDIA_KINDS = new Set<MediaKind>(["video", "image", "audio", "caption", "other"]);
type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseBoundedNumber(
  value: unknown,
  path: string,
  issues: ValidationIssue[],
  minimum = 0,
  maximum = MAX_NUMERIC_LIMIT,
): number | null {
  if (value === null || value === undefined || value === "") return null;
  const result = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(result) || result < minimum || result > maximum) {
    issues.push({ path, message: "Value must be a finite number between " + minimum + " and " + maximum + "." });
    return null;
  }
  return result;
}

function normalizeRatio(value: unknown, path: string, issues: ValidationIssue[]): string | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "string" || value.length > MAX_ASPECT_RATIO_LENGTH) {
    issues.push({ path, message: "Aspect ratio must be text of at most " + MAX_ASPECT_RATIO_LENGTH + " characters in the form width:height." });
    return null;
  }

  const parts = value.split(":");
  const width = Number(parts[0]);
  const height = Number(parts[1]);
  if (parts.length !== 2 || !Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    issues.push({ path, message: "Aspect ratio must use positive values in the form width:height." });
    return null;
  }
  return width + ":" + height;
}

function normalizeSlot(value: unknown, index: number, issues: ValidationIssue[]): DeliverableSlot | null {
  const path = "slots[" + index + "]";
  if (!isRecord(value)) {
    issues.push({ path, message: "Slot must be an object." });
    return null;
  }

  const id = typeof value.id === "string" ? value.id.trim() : "";
  if (id.length > MAX_IDENTIFIER_LENGTH) {
    issues.push({ path: path + ".id", message: "Slot ID must be " + MAX_IDENTIFIER_LENGTH + " characters or fewer." });
  }
  const name = typeof value.name === "string" ? value.name.trim() : "";
  const kind = value.kind;
  if (!id) issues.push({ path: path + ".id", message: "A stable slot ID is required." });
  if (!name || name.length > MAX_SLOT_NAME) {
    issues.push({ path: path + ".name", message: "Name must contain 1 to " + MAX_SLOT_NAME + " characters." });
  }
  if (typeof kind !== "string" || !MEDIA_KINDS.has(kind as MediaKind)) {
    issues.push({ path: path + ".kind", message: "Unsupported media kind." });
  }

  const requiredCount = parseBoundedNumber(value.requiredCount, path + ".requiredCount", issues, 1, 100);
  if (requiredCount !== null && !Number.isInteger(requiredCount)) {
    issues.push({ path: path + ".requiredCount", message: "Required count must be an integer." });
  }

  const aspectRatio = normalizeRatio(value.aspectRatio, path + ".aspectRatio", issues);
  const minWidth = parseBoundedNumber(value.minWidth, path + ".minWidth", issues, 1);
  const minHeight = parseBoundedNumber(value.minHeight, path + ".minHeight", issues, 1);
  const minDurationSeconds = parseBoundedNumber(
    value.minDurationSeconds ?? value.minDuration,
    path + ".minDurationSeconds",
    issues,
  );
  const maxDurationSeconds = parseBoundedNumber(
    value.maxDurationSeconds ?? value.maxDuration,
    path + ".maxDurationSeconds",
    issues,
  );
  const minBitRateBps = parseBoundedNumber(value.minBitRateBps, path + ".minBitRateBps", issues, 1);
  const minFrameRate = parseBoundedNumber(value.minFrameRate, path + ".minFrameRate", issues, 0.1, 240);
  const targetIntegratedLufs = parseBoundedNumber(value.targetIntegratedLufs, path + ".targetIntegratedLufs", issues, -60, 0);
  const parsedLoudnessTolerance = parseBoundedNumber(value.loudnessToleranceLufs, path + ".loudnessToleranceLufs", issues, 0, 12);
  const loudnessToleranceLufs = targetIntegratedLufs === null ? null : parsedLoudnessTolerance ?? 1;
  const maxSamplePeakDbfs = parseBoundedNumber(value.maxSamplePeakDbfs, path + ".maxSamplePeakDbfs", issues, -60, 0);
  let videoCodec: string | null = null;

  if (value.videoCodec !== null && value.videoCodec !== undefined && value.videoCodec !== "") {
    if (typeof value.videoCodec !== "string") {
      issues.push({ path: path + ".videoCodec", message: "Video codec must be text." });
    } else {
      videoCodec = value.videoCodec.trim().slice(0, 80) || null;
    }
  }

  if (kind !== "audio" && (targetIntegratedLufs !== null || maxSamplePeakDbfs !== null)) {
    issues.push({ path, message: "Audio loudness and sample-peak limits can only be configured on audio slots." });
  }

  if (minDurationSeconds !== null && maxDurationSeconds !== null && minDurationSeconds > maxDurationSeconds) {
    issues.push({ path, message: "Minimum duration cannot exceed maximum duration." });
  }

  if (
    !id ||
    id.length > MAX_IDENTIFIER_LENGTH ||
    !name ||
    name.length > MAX_SLOT_NAME ||
    typeof kind !== "string" ||
    !MEDIA_KINDS.has(kind as MediaKind) ||
    requiredCount === null ||
    !Number.isInteger(requiredCount) ||
    issues.some((issue) => issue.path === path || issue.path.startsWith(path + "."))
  ) {
    return null;
  }

  return {
    id,
    name,
    kind: kind as MediaKind,
    requiredCount,
    aspectRatio,
    minWidth,
    minHeight,
    minDurationSeconds,
    maxDurationSeconds,
    videoCodec,
    minBitRateBps,
    minFrameRate,
    targetIntegratedLufs,
    loudnessToleranceLufs,
    maxSamplePeakDbfs,
  };
}

export function createEmptyManifest(): CampaignManifest {
  return {
    version: 1,
    id: createId(),
    name: "",
    createdAt: new Date().toISOString(),
    slots: [],
  };
}

export type AdAspectRatio = "9:16" | "1:1" | "16:9";

const AD_TEMPLATE_SPECS: Record<AdAspectRatio, {
  readonly label: string;
  readonly width: number;
  readonly height: number;
}> = {
  "9:16": { label: "Vertical ad", width: 1080, height: 1920 },
  "1:1": { label: "Square ad", width: 1080, height: 1080 },
  "16:9": { label: "Landscape ad", width: 1920, height: 1080 },
};

/** Editable starting points only; the approved client brief remains authoritative. */
export function createAspectRatioTemplate(ratio: AdAspectRatio): CampaignManifest {
  const spec = AD_TEMPLATE_SPECS[ratio];
  return {
    version: 1,
    id: createId(),
    name: "New campaign · " + ratio,
    createdAt: new Date().toISOString(),
    slots: [{
      id: createId(),
      name: spec.label + " · " + ratio,
      kind: "video",
      requiredCount: 1,
      aspectRatio: ratio,
      minWidth: spec.width,
      minHeight: spec.height,
      minDurationSeconds: null,
      maxDurationSeconds: null,
      videoCodec: null,
      minBitRateBps: null,
      minFrameRate: null,
      targetIntegratedLufs: null,
      loudnessToleranceLufs: null,
      maxSamplePeakDbfs: null,
    }],
  };
}

export function createSampleManifest(): CampaignManifest {
  const commonVideo = {
    kind: "video" as const,
    requiredCount: 1,
    aspectRatio: "9:16",
    minWidth: 1080,
    minHeight: 1920,
    minDurationSeconds: 8,
    maxDurationSeconds: 30,
    videoCodec: null,
    minBitRateBps: null,
    minFrameRate: null,
    targetIntegratedLufs: null,
    loudnessToleranceLufs: null,
    maxSamplePeakDbfs: null,
  };

  return {
    version: 1,
    id: "sample-northstar",
    name: "Northstar — spring UGC drop",
    createdAt: "2026-12-20T00:00:00.000Z",
    slots: [
      { id: "hook-01", name: "Hook 01 · clean vertical", ...commonVideo },
      { id: "hook-02", name: "Hook 02 · clean vertical", ...commonVideo },
      {
        id: "master-captioned",
        name: "Master edit · captioned",
        ...commonVideo,
        minDurationSeconds: 15,
        maxDurationSeconds: 45,
      },
      {
        id: "raw-footage",
        name: "Raw footage clips",
        kind: "video",
        requiredCount: 3,
        aspectRatio: null,
        minWidth: null,
        minHeight: null,
        minDurationSeconds: null,
        maxDurationSeconds: null,
        videoCodec: null,
        minBitRateBps: null,
        minFrameRate: null,
        targetIntegratedLufs: null,
        loudnessToleranceLufs: null,
        maxSamplePeakDbfs: null,
      },
      {
        id: "captions",
        name: "Caption file",
        kind: "caption",
        requiredCount: 1,
        aspectRatio: null,
        minWidth: null,
        minHeight: null,
        minDurationSeconds: null,
        maxDurationSeconds: null,
        videoCodec: null,
        minBitRateBps: null,
        minFrameRate: null,
        targetIntegratedLufs: null,
        loudnessToleranceLufs: null,
        maxSamplePeakDbfs: null,
      },
    ],
  };
}

export function validateManifest(input: unknown): ValidationResult {
  const issues: ValidationIssue[] = [];
  if (!isRecord(input)) {
    return { ok: false, issues: [{ path: "$", message: "Manifest must be a JSON object." }] };
  }
  if (input.version !== 1) {
    issues.push({ path: "version", message: "Only manifest version 1 is supported." });
  }

  const rawName = input.name ?? input.title;
  const name = typeof rawName === "string" ? rawName.trim() : "";
  if (name.length > MAX_CAMPAIGN_NAME) {
    issues.push({ path: "name", message: "Campaign name must be 140 characters or fewer." });
  }

  if (!Array.isArray(input.slots) || input.slots.length > MAX_SLOTS) {
    issues.push({ path: "slots", message: "Manifest must contain between 0 and " + MAX_SLOTS + " slots." });
    return { ok: false, issues };
  }

  if (typeof input.id === "string" && input.id.trim().length > MAX_IDENTIFIER_LENGTH) {
    issues.push({ path: "id", message: "Campaign ID must be " + MAX_IDENTIFIER_LENGTH + " characters or fewer." });
  }

  const slots: DeliverableSlot[] = [];
  const ids = new Set<string>();
  input.slots.forEach((rawSlot, index) => {
    const slot = normalizeSlot(rawSlot, index, issues);
    if (!slot) return;
    if (ids.has(slot.id)) {
      issues.push({ path: "slots[" + index + "].id", message: "Slot IDs must be unique." });
    } else {
      ids.add(slot.id);
      slots.push(slot);
    }
  });

  if (issues.length > 0) return { ok: false, issues };

  const createdAt =
    typeof input.createdAt === "string" && !Number.isNaN(Date.parse(input.createdAt))
      ? new Date(input.createdAt).toISOString()
      : new Date().toISOString();

  return {
    ok: true,
    value: {
      version: 1,
      id: typeof input.id === "string" && input.id.trim() ? input.id.trim() : createId(),
      name,
      createdAt,
      slots,
    },
  };
}

export async function readManifestFile(file: File): Promise<ValidationResult> {
  if (file.size > MAX_MANIFEST_BYTES) {
    return {
      ok: false,
      issues: [{ path: "$", message: "Manifest files must be 1 MB or smaller." }],
    };
  }

  try {
    const parsed: unknown = JSON.parse(await file.text());
    return validateManifest(parsed);
  } catch {
    return {
      ok: false,
      issues: [{ path: "$", message: "The selected file is not valid JSON." }],
    };
  }
}

export function serializeManifest(manifest: CampaignManifest): string {
  return JSON.stringify(manifest, null, 2);
}

export function createSlot(kind: MediaKind = "video"): DeliverableSlot {
  return {
    id: createId(),
    name: "New deliverable",
    kind,
    requiredCount: 1,
    aspectRatio: null,
    minWidth: null,
    minHeight: null,
    minDurationSeconds: null,
    maxDurationSeconds: null,
    videoCodec: null,
    minBitRateBps: null,
    minFrameRate: null,
  };
}