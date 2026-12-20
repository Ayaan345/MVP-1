import { describe, expect, it } from "vitest";
import { auditPackage, getSlotReadiness } from "../../src/domain/audit";
import { createSampleManifest } from "../../src/domain/manifest";
import { EMPTY_METADATA, type AssetRecord, type CampaignManifest, type DeliverableSlot } from "../../src/domain/types";

function makeAsset(overrides: Partial<AssetRecord> = {}): AssetRecord {
  return {
    id: "asset-1",
    file: new File(["x"], "hook.mp4", { type: "video/mp4" }),
    name: "hook.mp4",
    size: 1,
    mimeType: "video/mp4",
    kind: "video",
    metadata: {
      ...EMPTY_METADATA,
      containerFormat: "MPEG-4",
      videoCodec: "avc1",
      width: 1080,
      height: 1920,
      durationSeconds: 15,
      frameRate: 30,
      bitRateBps: 8_000_000,
    },
    inspectionState: "ready",
    inspectionMessage: null,
    ...overrides,
  };
}

function manifestWithSlot(slot: DeliverableSlot): CampaignManifest {
  return {
    version: 1,
    id: "campaign-1",
    name: "Test campaign",
    createdAt: "2026-12-20T00:00:00.000Z",
    slots: [slot],
  };
}

const videoSlot: DeliverableSlot = {
  id: "slot-1",
  name: "Vertical video",
  kind: "video",
  requiredCount: 1,
  aspectRatio: "9:16",
  minWidth: 1080,
  minHeight: 1920,
  minDurationSeconds: 10,
  maxDurationSeconds: 30,
  videoCodec: "avc1",
  minBitRateBps: 4_000_000,
  minFrameRate: 24,
};

describe("auditPackage", () => {
  it("reports missing files as blocking findings", () => {
    const result = auditPackage(manifestWithSlot(videoSlot), [], {});
    expect(result.status).toBe("blocked");
    expect(result.findings.some((finding) => finding.code === "MISSING")).toBe(true);
  });

  it("passes a file which meets every configured constraint", () => {
    const media = makeAsset();
    const result = auditPackage(manifestWithSlot(videoSlot), [media], { [media.id]: videoSlot.id });
    expect(result.status).toBe("ready");
    expect(result.findings).toHaveLength(0);
  });

  it("catches a wrong media kind even when explicitly assigned", () => {
    const media = makeAsset({ kind: "image", name: "still.png" });
    const result = auditPackage(manifestWithSlot(videoSlot), [media], { [media.id]: videoSlot.id });
    expect(result.findings.some((finding) => finding.code === "KIND_MISMATCH")).toBe(true);
  });

  it("checks a measurable width even when height metadata is missing", () => {
    const media = makeAsset({
      metadata: { ...EMPTY_METADATA, width: 720 },
      inspectionState: "partial",
    });
    const result = auditPackage(manifestWithSlot(videoSlot), [media], { [media.id]: videoSlot.id });
    expect(result.findings.some((finding) => finding.code === "MIN_WIDTH")).toBe(true);
    expect(result.findings.some((finding) => finding.code === "UNVERIFIED_DIMENSIONS")).toBe(true);
    expect(result.status).toBe("blocked");
  });

  it("does not treat unavailable metadata as a pass", () => {
    const media = makeAsset({ metadata: EMPTY_METADATA, inspectionState: "partial" });
    const result = auditPackage(manifestWithSlot(videoSlot), [media], { [media.id]: videoSlot.id });
    expect(result.status).toBe("review");
    expect(result.findings.some((finding) => finding.code === "UNVERIFIED_ASPECT_RATIO")).toBe(true);
    expect(result.findings.some((finding) => finding.code === "UNVERIFIED_DURATION")).toBe(true);
  });

  it("blocks a file below the configured minimum frame rate", () => {
    const media = makeAsset({ metadata: { ...makeAsset().metadata, frameRate: 23.976 } });
    const slot = { ...videoSlot, minFrameRate: 24 };
    const result = auditPackage(manifestWithSlot(slot), [media], { [media.id]: slot.id });
    expect(result.status).toBe("blocked");
    expect(result.findings.some((finding) => finding.code === "MIN_FRAME_RATE")).toBe(true);
  });

  it("flags unsupported file types even when the slot has no technical constraints", () => {
    const media = makeAsset({
      kind: "other",
      name: "unknown.archive",
      metadata: EMPTY_METADATA,
      inspectionState: "unsupported",
      inspectionMessage: "Unsupported file type.",
    });
    const slot = {
      ...videoSlot,
      kind: "other" as const,
      aspectRatio: null,
      minWidth: null,
      minHeight: null,
      minDurationSeconds: null,
      maxDurationSeconds: null,
      videoCodec: null,
      minBitRateBps: null,
      minFrameRate: null,
    };
    const result = auditPackage(manifestWithSlot(slot), [media], { [media.id]: slot.id });
    expect(result.status).toBe("review");
    expect(result.findings.some((finding) => finding.code === "INSPECTION_ERROR")).toBe(true);
  });

  it("reports dimensions, duration and codec mismatches", () => {
    const media = makeAsset({
      metadata: { ...EMPTY_METADATA, width: 720, height: 1280, durationSeconds: 4, videoCodec: "hevc" },
    });
    const result = auditPackage(manifestWithSlot(videoSlot), [media], { [media.id]: videoSlot.id });
    const codes = result.findings.map((finding) => finding.code);
    expect(codes).toContain("MIN_WIDTH");
    expect(codes).toContain("MIN_DURATION");
    expect(codes).toContain("VIDEO_CODEC");
  });

  it("flags a fully unreadable media file even when its slot has no technical limits", () => {
    const media = makeAsset({ metadata: EMPTY_METADATA, inspectionState: "partial" });
    const slot = { ...videoSlot, aspectRatio: null, minWidth: null, minHeight: null,
      minDurationSeconds: null, maxDurationSeconds: null, videoCodec: null,
      minBitRateBps: null, minFrameRate: null };
    const result = auditPackage(manifestWithSlot(slot), [media], { [media.id]: slot.id });
    expect(result.status).toBe("review");
    expect(result.findings.some((finding) => finding.code === "INSPECTION_INCOMPLETE")).toBe(true);
  });

  it("flags files that are not assigned", () => {
    const media = makeAsset();
    const result = auditPackage(manifestWithSlot(videoSlot), [media], {});
    expect(result.findings.some((finding) => finding.code === "UNASSIGNED")).toBe(true);
  });

  it("flags filename and size duplicate candidates without claiming byte equality", () => {
    const first = makeAsset({ id: "a", name: "Hook_Final.mp4", size: 100 });
    const second = makeAsset({ id: "b", name: "hook_final.mov", size: 100 });
    const slot = { ...videoSlot, requiredCount: 2 };
    const result = auditPackage(manifestWithSlot(slot), [first, second], { a: slot.id, b: slot.id });
    expect(result.findings.some((finding) => finding.code === "POSSIBLE_DUPLICATE")).toBe(true);
  });

  it("reports extra files assigned to a slot", () => {
    const first = makeAsset({ id: "a", name: "one.mp4" });
    const second = makeAsset({ id: "b", name: "two.mp4" });
    const result = auditPackage(manifestWithSlot(videoSlot), [first, second], { a: videoSlot.id, b: videoSlot.id });
    expect(result.findings.some((finding) => finding.code === "EXTRA")).toBe(true);
  });

  it("blocks invalid aspect ratios even when no media file is mapped", () => {
    const invalidSlot = { ...videoSlot, aspectRatio: "9:0" };
    const result = auditPackage(manifestWithSlot(invalidSlot), [], {});
    expect(result.findings.some((finding) => finding.code === "INVALID_ASPECT_RATIO")).toBe(true);
  });

  it("blocks inverted duration ranges even when no media file is mapped", () => {
    const invalidSlot = { ...videoSlot, minDurationSeconds: 30, maxDurationSeconds: 10 };
    const result = auditPackage(manifestWithSlot(invalidSlot), [], {});
    expect(result.findings.some((finding) => finding.code === "INVALID_DURATION_RANGE")).toBe(true);
  });

  it("marks a filled slot blocked when measured metadata violates its brief", () => {
    const media = makeAsset({
      metadata: { ...makeAsset().metadata, width: 720, height: 1280 },
    });
    const result = auditPackage(manifestWithSlot(videoSlot), [media], { [media.id]: videoSlot.id });
    const slot = result.slots[0];
    expect(slot?.actualCount).toBe(1);
    expect(slot?.expectedCount).toBe(1);
    if (slot) expect(getSlotReadiness(slot, result.findings)).toBe("blocked");
  });

  it("marks a filled slot for review when required metadata is unverified", () => {
    const media = makeAsset({ metadata: EMPTY_METADATA, inspectionState: "partial" });
    const result = auditPackage(manifestWithSlot(videoSlot), [media], { [media.id]: videoSlot.id });
    const slot = result.slots[0];
    expect(slot?.actualCount).toBe(1);
    if (slot) expect(getSlotReadiness(slot, result.findings)).toBe("review");
  });

  it("marks a slot missing when its required file count is not met", () => {
    const result = auditPackage(manifestWithSlot(videoSlot), [], {});
    const slot = result.slots[0];
    if (slot) expect(getSlotReadiness(slot, result.findings)).toBe("missing");
  });

  it("marks a slot ready only when count and supported checks pass", () => {
    const media = makeAsset();
    const result = auditPackage(manifestWithSlot(videoSlot), [media], { [media.id]: videoSlot.id });
    const slot = result.slots[0];
    if (slot) expect(getSlotReadiness(slot, result.findings)).toBe("ready");
  });

  it("uses the current sample brief's required slot counts", () => {
    const result = auditPackage(createSampleManifest(), [], {});
    expect(result.slots).toHaveLength(5);
    expect(result.errorCount).toBe(5);
  });
});