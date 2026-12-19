import { describe, expect, it } from "vitest";
import { createSampleManifest, validateManifest } from "../../src/domain/manifest";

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
});