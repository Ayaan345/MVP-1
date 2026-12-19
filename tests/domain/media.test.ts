import { describe, expect, it } from "vitest";
import { fileExtension, hasInspectableMetadata, inferMediaKind } from "../../src/domain/media";
import { EMPTY_METADATA } from "../../src/domain/types";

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

  it("distinguishes an all-empty metadata result from any measured property", () => {
    expect(hasInspectableMetadata(EMPTY_METADATA)).toBe(false);
    expect(hasInspectableMetadata({ ...EMPTY_METADATA, width: 1920 })).toBe(true);
  });
});