import { describe, expect, it } from "vitest";
import { fileExtension, hasInspectableMetadata, inferMediaKind } from "../../src/domain/media";
import { EMPTY_METADATA } from "../../src/domain/types";
import { readFrameRate, readTrackNumber } from "../../src/infrastructure/media/track-fields";

describe("media kind inference", () => {
  it("uses MIME type before file extension", () => {
    expect(inferMediaKind({ name: "clip.bin", type: "video/mp4" })).toBe("video");
    expect(inferMediaKind({ name: "image.jpg", type: "application/octet-stream" })).toBe("image");
  });

  it("recognizes common creator formats", () => {
    expect(inferMediaKind({ name: "creator.mov", type: "" })).toBe("video");
    expect(inferMediaKind({ name: "photo.avif", type: "" })).toBe("image");
    expect(inferMediaKind({ name: "voice.aiff", type: "" })).toBe("audio");
    expect(inferMediaKind({ name: "captions.srt", type: "" })).toBe("caption");
    expect(inferMediaKind({ name: "notes.txt", type: "" })).toBe("other");
  });

  it("normalizes extensions without relying on the platform locale", () => {
    expect(fileExtension("FINAL.CAPTION.VTT")).toBe("vtt");
    expect(fileExtension("README")).toBe("");
  });

  it("reads direct and rational MediaInfo frame-rate fields", () => {
    expect(readFrameRate({ FrameRate: 24 }, undefined)).toBe(24);
    expect(readFrameRate({ FrameRate_Nominal: 30 }, undefined)).toBe(30);
    expect(readFrameRate({ FrameRate_Num: 24, FrameRate_Den: 1 }, undefined)).toBe(24);
    expect(readFrameRate({ FrameRate_Num: 30000, FrameRate_Den: 1001 }, undefined)).toBeCloseTo(29.97003, 4);
    expect(readFrameRate(undefined, { FrameRate: 25 })).toBe(25);
  });

  it("parses rational and decorated numeric fields without accepting invalid values", () => {
    expect(readTrackNumber({ Duration: "24000/1000" }, "Duration")).toBe(24);
    expect(readTrackNumber({ FrameRate: "29.970 (30000/1001)" }, "FrameRate")).toBe(29.97);
    expect(readTrackNumber({ FrameRate: "unknown" }, "FrameRate")).toBeNull();
    expect(readTrackNumber({ FrameRate: "24/0" }, "FrameRate")).toBeNull();
  });

  it("distinguishes an all-empty metadata result from any measured property", () => {
    expect(hasInspectableMetadata(EMPTY_METADATA)).toBe(false);
    expect(hasInspectableMetadata({ ...EMPTY_METADATA, width: 1920 })).toBe(true);
  });
});