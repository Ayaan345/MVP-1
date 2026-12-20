import { describe, expect, it } from "vitest";
import {
  MAX_ASSET_COUNT,
  MAX_ASSET_FILE_BYTES,
  MAX_PACKAGE_BYTES,
  validateFileBatch,
} from "../../src/domain/intake";

describe("validateFileBatch", () => {
  it("allows a batch within count and byte budgets", () => {
    expect(validateFileBatch(
      { assetCount: 2, totalBytes: 100 },
      [{ name: "clip.mp4", size: 1024 }, { name: "captions.srt", size: 200 }],
    )).toBeNull();
  });

  it("rejects the whole batch when the 500-file ceiling would be exceeded", () => {
    expect(validateFileBatch(
      { assetCount: MAX_ASSET_COUNT, totalBytes: 0 },
      [{ name: "extra.srt", size: 1 }],
    )).toContain("up to 500 files");
  });

  it("rejects an individual file larger than 2 GiB before inspection", () => {
    expect(validateFileBatch(
      { assetCount: 0, totalBytes: 0 },
      [{ name: "huge.mov", size: MAX_ASSET_FILE_BYTES + 1 }],
    )).toContain("huge.mov exceeds the 2 GiB");
  });

  it("rejects a package that would exceed 10 GiB even when every file is under the per-file limit", () => {
    expect(validateFileBatch(
      { assetCount: 2, totalBytes: MAX_PACKAGE_BYTES - 100 },
      [{ name: "clip.mov", size: 101 }],
    )).toContain("10 GiB total package limit");
  });

  it("accepts a file exactly at the individual size limit", () => {
    expect(validateFileBatch(
      { assetCount: 0, totalBytes: 0 },
      [{ name: "limit.mp4", size: MAX_ASSET_FILE_BYTES }],
    )).toBeNull();
  });

  it("rejects unsafe numeric sizes without throwing", () => {
    expect(validateFileBatch(
      { assetCount: 0, totalBytes: 0 },
      [{ name: "bad.bin", size: Number.POSITIVE_INFINITY }],
    )).toContain("invalid size");
  });

  it("preserves filename letters and strips control characters from rejection messages", () => {
    const message = validateFileBatch(
      { assetCount: 0, totalBytes: 0 },
      [{ name: "h\\u0000uge.mov", size: MAX_ASSET_FILE_BYTES + 1 }],
    );
    expect(message).toContain("huge.mov exceeds the 2 GiB");
  });

  it("rejects corrupted existing package accounting", () => {
    expect(validateFileBatch(
      { assetCount: -1, totalBytes: 0 },
      [{ name: "clip.mp4", size: 1 }],
    )).toContain("invalid size metadata");
  });

  it("does not mutate or inspect any file while rejecting a batch", () => {
    const incoming = [
      { name: "small.mp4", size: 10 },
      { name: "too-large.mp4", size: MAX_ASSET_FILE_BYTES + 1 },
    ];
    const before = structuredClone(incoming);
    expect(validateFileBatch({ assetCount: 0, totalBytes: 0 }, incoming)).not.toBeNull();
    expect(incoming).toEqual(before);
  });
});
