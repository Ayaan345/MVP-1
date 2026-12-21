import { describe, expect, it } from "vitest";
import {
  calculateFrameSampleStats,
  calculateRawAudioMetrics,
  framesAreNearIdentical,
} from "../../src/infrastructure/media/deep-quality";

describe("deep media quality primitives", () => {
  it("measures sample peak, clipped samples and silent windows", () => {
    const left = new Float32Array(9600);
    const right = new Float32Array(9600);
    left.fill(0.5, 0, 4800);
    left[100] = 1;
    right.fill(0.5, 0, 4800);
    const result = calculateRawAudioMetrics([left, right], 48_000);

    expect(result.samplePeakDbfs).toBe(0);
    expect(result.clippedSampleCount).toBe(1);
    expect(result.clippedSampleFraction).toBeCloseTo(1 / 19200);
    expect(result.silentDurationSeconds).toBeGreaterThanOrEqual(0.09);
  });

  it("rejects malformed channel buffers", () => {
    expect(() => calculateRawAudioMetrics([new Float32Array(10), new Float32Array(9)], 48_000)).toThrow();
  });

  it("recognises dark frames from sampled pixel data", () => {
    const pixels = new Uint8ClampedArray(8 * 4);
    const stats = calculateFrameSampleStats(pixels);
    expect(stats.averageLuma).toBe(0);
    expect(stats.darkPixelFraction).toBe(1);
  });

  it("does not mark visibly different frames as repeated", () => {
    const first = new Uint8ClampedArray(16);
    const second = new Uint8ClampedArray(16);
    second.fill(255);
    expect(framesAreNearIdentical(first, second)).toBe(false);
    expect(framesAreNearIdentical(first, new Uint8ClampedArray(first))).toBe(true);
  });
});
