import { describe, expect, it } from "vitest";
import { createAspectRatioTemplate, createSampleManifest, readManifestFile, serializeManifest, validateManifest } from "../../src/domain/manifest";

describe("validateManifest", () => {
  it("accepts the sample campaign manifest", () => {
    const result = validateManifest(createSampleManifest());
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.slots).toHaveLength(5);
      expect(result.value.name).toContain("Northstar");
    }
  });

  it("accepts legacy title and creates a campaign ID", () => {
    const result = validateManifest({
      version: 1,
      title: "Legacy campaign",
      slots: [{ id: "caption", name: "Caption file", kind: "caption", requiredCount: 1 }],
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.name).toBe("Legacy campaign");
      expect(result.value.id.length).toBeGreaterThan(0);
    }
  });

  it("rejects malformed roots", () => {
    expect(validateManifest([]).ok).toBe(false);
  });

  it("rejects duplicated slot IDs", () => {
    const result = validateManifest({
      version: 1,
      name: "Duplicate IDs",
      slots: [
        { id: "same", name: "First", kind: "video", requiredCount: 1 },
        { id: "same", name: "Second", kind: "video", requiredCount: 1 },
      ],
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues.some((issue) => issue.message.includes("unique"))).toBe(true);
  });

  it("rejects overlong campaign and slot identifiers", () => {
    const longId = "x".repeat(129);
    const result = validateManifest({
      version: 1,
      id: longId,
      name: "Bounded IDs",
      slots: [{ id: longId, name: "Video", kind: "video", requiredCount: 1 }],
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.issues.some((issue) => issue.path === "id")).toBe(true);
      expect(result.issues.some((issue) => issue.path === "slots[0].id")).toBe(true);
    }
  });

  it("rejects extremely long aspect-ratio strings", () => {
    const result = validateManifest({
      version: 1,
      name: "Bounded ratio",
      slots: [{ id: "video", name: "Video", kind: "video", requiredCount: 1, aspectRatio: "1".repeat(33) }],
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues.some((issue) => issue.path === "slots[0].aspectRatio")).toBe(true);
  });

  it("rejects impossible duration ranges", () => {
    const result = validateManifest({
      version: 1,
      name: "Bad range",
      slots: [{
        id: "video", name: "Video", kind: "video", requiredCount: 1,
        minDurationSeconds: 30, maxDurationSeconds: 10,
      }],
    });
    expect(result.ok).toBe(false);
  });

  it("rejects unsupported kinds and more than one hundred slots", () => {
    const invalidKind = validateManifest({
      version: 1,
      name: "Invalid kind",
      slots: [{ id: "x", name: "X", kind: "archive", requiredCount: 1 }],
    });
    const oversized = validateManifest({
      version: 1,
      name: "Too many",
      slots: Array.from({ length: 101 }, (_, index) => ({
        id: "slot-" + index, name: "Slot " + index, kind: "video", requiredCount: 1,
      })),
    });
    expect(invalidKind.ok).toBe(false);
    expect(oversized.ok).toBe(false);
  });

  it("round-trips the complete sample manifest without losing slot constraints", () => {
    const original = createSampleManifest();
    const serialized = serializeManifest(original);
    const result = validateManifest(JSON.parse(serialized) as unknown);

    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value).toEqual(original);
  });

  it("reads valid JSON files and rejects malformed or oversized manifests", async () => {
    const valid = new File([serializeManifest(createSampleManifest())], "campaign.json", {
      type: "application/json",
    });
    const malformed = new File(["{invalid"], "malformed.json", {
      type: "application/json",
    });
    const oversized = new File([" ".repeat(1024 * 1024 + 1)], "oversized.json", {
      type: "application/json",
    });

    const validResult = await readManifestFile(valid);
    const malformedResult = await readManifestFile(malformed);
    const oversizedResult = await readManifestFile(oversized);

    expect(validResult.ok).toBe(true);
    expect(malformedResult.ok).toBe(false);
    expect(oversizedResult.ok).toBe(false);
    if (!oversizedResult.ok) {
      expect(oversizedResult.issues[0]?.message).toContain("1 MB or smaller");
    }
  });

  it("accepts optional audio loudness and sample-peak constraints", () => {
    const result = validateManifest({
      version: 1,
      id: "audio-campaign",
      name: "Audio test",
      createdAt: "2026-12-20T00:00:00.000Z",
      slots: [{
        id: "audio-slot",
        name: "Voiceover",
        kind: "audio",
        requiredCount: 1,
        targetIntegratedLufs: -14,
        loudnessToleranceLufs: 1.5,
        maxSamplePeakDbfs: -1,
      }],
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.slots[0]?.targetIntegratedLufs).toBe(-14);
      expect(result.value.slots[0]?.loudnessToleranceLufs).toBe(1.5);
      expect(result.value.slots[0]?.maxSamplePeakDbfs).toBe(-1);
    }
  });

  it("defaults loudness tolerance to 1 LU when a target is provided", () => {
    const result = validateManifest({
      version: 1,
      name: "Audio target",
      slots: [{ id: "audio-slot", name: "Audio", kind: "audio", requiredCount: 1, targetIntegratedLufs: -14 }],
    });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.slots[0]?.loudnessToleranceLufs).toBe(1);
  });

  it("rejects out-of-range audio loudness limits", () => {
    const result = validateManifest({
      version: 1,
      name: "Audio target",
      slots: [{ id: "audio-slot", name: "Audio", kind: "audio", requiredCount: 1, targetIntegratedLufs: 4 }],
    });
    expect(result.ok).toBe(false);
  });

  it("creates editable starter manifests for common ad aspect ratios", () => {
    const specs = [
      { ratio: "9:16" as const, width: 1080, height: 1920 },
      { ratio: "1:1" as const, width: 1080, height: 1080 },
      { ratio: "16:9" as const, width: 1920, height: 1080 },
    ];
    for (const spec of specs) {
      const manifest = createAspectRatioTemplate(spec.ratio);
      expect(manifest.slots).toHaveLength(1);
      expect(manifest.slots[0]).toMatchObject({
        kind: "video", requiredCount: 1, aspectRatio: spec.ratio,
        minWidth: spec.width, minHeight: spec.height,
      });
      expect(validateManifest(manifest).ok).toBe(true);
    }
  });

});