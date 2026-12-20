import { describe, expect, it } from "vitest";
import { suggestAssetMatches } from "../../src/domain/matching";
import { EMPTY_METADATA, type AssetRecord, type DeliverableSlot } from "../../src/domain/types";

function makeAsset(id: string, name: string, kind: AssetRecord["kind"] = "video"): AssetRecord {
  return {
    id,
    file: new File(["fixture"], name, { type: kind === "video" ? "video/mp4" : "text/plain" }),
    name,
    size: 7,
    mimeType: kind === "video" ? "video/mp4" : "text/plain",
    kind,
    metadata: EMPTY_METADATA,
    inspectionState: "ready",
    inspectionMessage: null,
  };
}

function makeSlot(
  id: string,
  name: string,
  kind: DeliverableSlot["kind"] = "video",
  requiredCount = 1,
): DeliverableSlot {
  return {
    id, name, kind, requiredCount, aspectRatio: null, minWidth: null, minHeight: null,
    minDurationSeconds: null, maxDurationSeconds: null, videoCodec: null,
    minBitRateBps: null, minFrameRate: null,
  };
}

describe("suggestAssetMatches", () => {
  it("suggests a unique filename-and-kind match without assigning it", () => {
    const asset = makeAsset("asset-1", "hook-01-clean-vertical.mp4");
    const slot = makeSlot("slot-1", "Hook 01 · clean vertical");
    const suggestions = suggestAssetMatches([asset], [slot], {});

    expect(suggestions).toHaveLength(1);
    expect(suggestions[0]).toMatchObject({
      assetId: "asset-1", slotId: "slot-1", confidence: "high",
    });
    expect(suggestions[0]?.reason).toContain("media type matches");
  });

  it("rejects ambiguous candidates with the same filename evidence", () => {
    const asset = makeAsset("asset-1", "launch-hero.mp4");
    const slots = [
      makeSlot("vertical", "Launch hero vertical"),
      makeSlot("square", "Launch hero square"),
    ];
    expect(suggestAssetMatches([asset], slots, {})).toEqual([]);
  });

  it("does not suggest a slot with an incompatible media kind", () => {
    const asset = makeAsset("asset-1", "campaign-caption.srt", "caption");
    const slot = makeSlot("slot-1", "Campaign caption", "video");
    expect(suggestAssetMatches([asset], [slot], {})).toEqual([]);
  });

  it("respects required slot capacity across candidate assets", () => {
    const assets = [
      makeAsset("asset-1", "hook-01-clean-vertical.mp4"),
      makeAsset("asset-2", "hook-01-clean-vertical-v2.mp4"),
      makeAsset("asset-3", "hook-01-clean-vertical-v3.mp4"),
    ];
    const slot = makeSlot("slot-1", "Hook 01 · clean vertical", "video", 2);
    const suggestions = suggestAssetMatches(assets, [slot], {});

    expect(suggestions).toHaveLength(2);
    expect(suggestions.map((suggestion) => suggestion.assetId)).toEqual(["asset-1", "asset-2"]);
  });

  it("excludes confirmed assets and accounts for already-filled slots", () => {
    const assets = [
      makeAsset("asset-1", "hook-01-clean-vertical.mp4"),
      makeAsset("asset-2", "hook-01-clean-vertical-v2.mp4"),
    ];
    const slot = makeSlot("slot-1", "Hook 01 · clean vertical", "video", 1);
    expect(suggestAssetMatches(assets, [slot], { "asset-1": "slot-1" })).toEqual([]);
  });

  it("ignores generic filenames instead of producing false confidence", () => {
    const asset = makeAsset("asset-1", "final-export-v2.mp4");
    const slot = makeSlot("slot-1", "Hook 03 · product demonstration");
    expect(suggestAssetMatches([asset], [slot], {})).toEqual([]);
  });

  it("supports a clear single-token caption identity", () => {
    const asset = makeAsset("asset-1", "caption.srt", "caption");
    const slot = makeSlot("slot-1", "Caption file", "caption");
    expect(suggestAssetMatches([asset], [slot], {})).toMatchObject([
      { assetId: "asset-1", slotId: "slot-1", confidence: "high" },
    ]);
  });
});
