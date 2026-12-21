import type {
  AudioDeepQualityResult,
  DeepQualityRange,
  VideoDeepQualityResult,
} from "../../domain/types";

const MAX_AUDIO_FILE_BYTES = 64 * 1024 * 1024;
const MAX_AUDIO_DURATION_SECONDS = 120;
const MAX_AUDIO_SAMPLE_RATE_HZ = 48_000;
const MAX_VIDEO_FILE_BYTES = 512 * 1024 * 1024;
const MAX_VIDEO_DURATION_SECONDS = 600;
const MAX_VIDEO_SAMPLES = 600;
const MAX_CANVAS_WIDTH = 96;
const MAX_CANVAS_HEIGHT = 54;

export interface RawAudioMetrics {
  readonly samplePeakDbfs: number | null;
  readonly clippedSampleCount: number;
  readonly clippedSampleFraction: number;
  readonly silentDurationSeconds: number;
}

/** Computes sample-domain diagnostics; it does not claim to measure true peak. */
export function calculateRawAudioMetrics(
  channels: readonly Float32Array[],
  sampleRateHz: number,
): RawAudioMetrics {
  if (channels.length === 0 || channels.some((channel) => channel.length !== channels[0]?.length) ||
      !Number.isFinite(sampleRateHz) || sampleRateHz <= 0) {
    throw new Error("Audio channel buffers or sample rate are invalid.");
  }

  const frameCount = channels[0]?.length ?? 0;
  if (frameCount === 0) {
    return { samplePeakDbfs: null, clippedSampleCount: 0, clippedSampleFraction: 0, silentDurationSeconds: 0 };
  }

  let peak = 0;
  let clippedSampleCount = 0;
  let totalSamples = 0;
  let silentDurationSeconds = 0;
  const windowFrames = Math.max(1, Math.floor(sampleRateHz * 0.1));

  for (let windowStart = 0; windowStart < frameCount; windowStart += windowFrames) {
    const windowEnd = Math.min(frameCount, windowStart + windowFrames);
    let windowEnergy = 0;
    let windowCount = 0;

    for (let channelIndex = 0; channelIndex < channels.length; channelIndex += 1) {
      const channel = channels[channelIndex];
      if (!channel) continue;
      for (let frame = windowStart; frame < windowEnd; frame += 1) {
        const value = channel[frame] ?? 0;
        const magnitude = Math.abs(value);
        if (magnitude > peak) peak = magnitude;
        if (magnitude >= 0.999) clippedSampleCount += 1;
        windowEnergy += value * value;
        windowCount += 1;
      }
    }

    totalSamples += windowCount;
    const rms = windowCount > 0 ? Math.sqrt(windowEnergy / windowCount) : 0;
    if (rms < 0.001) silentDurationSeconds += (windowEnd - windowStart) / sampleRateHz;
  }

  return {
    samplePeakDbfs: peak > 0 ? 20 * Math.log10(peak) : null,
    clippedSampleCount,
    clippedSampleFraction: totalSamples > 0 ? clippedSampleCount / totalSamples : 0,
    silentDurationSeconds,
  };
}

export interface FrameSampleStats {
  readonly averageLuma: number;
  readonly darkPixelFraction: number;
}

export function calculateFrameSampleStats(data: Uint8ClampedArray): FrameSampleStats {
  if (data.length === 0 || data.length % 4 !== 0) throw new Error("Canvas frame data is invalid.");

  let lumaTotal = 0;
  let darkPixels = 0;
  const pixelCount = data.length / 4;
  for (let offset = 0; offset < data.length; offset += 4) {
    const red = data[offset] ?? 0;
    const green = data[offset + 1] ?? 0;
    const blue = data[offset + 2] ?? 0;
    const luma = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
    lumaTotal += luma;
    if (luma < 16) darkPixels += 1;
  }
  return {
    averageLuma: lumaTotal / pixelCount,
    darkPixelFraction: darkPixels / pixelCount,
  };
}

export function framesAreNearIdentical(
  previous: Uint8ClampedArray,
  current: Uint8ClampedArray,
): boolean {
  if (previous.length === 0 || previous.length !== current.length || previous.length % 4 !== 0) return false;

  let differenceTotal = 0;
  let similarPixels = 0;
  const pixelCount = previous.length / 4;
  for (let offset = 0; offset < previous.length; offset += 4) {
    const previousLuma =
      0.2126 * (previous[offset] ?? 0) +
      0.7152 * (previous[offset + 1] ?? 0) +
      0.0722 * (previous[offset + 2] ?? 0);
    const currentLuma =
      0.2126 * (current[offset] ?? 0) +
      0.7152 * (current[offset + 1] ?? 0) +
      0.0722 * (current[offset + 2] ?? 0);
    const difference = Math.abs(currentLuma - previousLuma);
    differenceTotal += difference;
    if (difference <= 0.75) similarPixels += 1;
  }
  return differenceTotal / pixelCount <= 0.4 && similarPixels / pixelCount >= 0.995;
}

interface LoudnessMetrics {
  readonly integratedLufs: number | null;
  readonly maxMomentaryLufs: number | null;
  readonly maxShortTermLufs: number | null;
}

function audioNotChecked(
  message: string,
  analysedDurationSeconds = 0,
  sampleRateHz: number | null = null,
  channels: number | null = null,
  raw?: RawAudioMetrics,
): AudioDeepQualityResult {
  return {
    kind: "audio",
    status: "not-checked",
    method: "BS.1770-style K-weighted gated estimate (browser implementation)",
    integratedLufs: null,
    maxMomentaryLufs: null,
    maxShortTermLufs: null,
    samplePeakDbfs: raw?.samplePeakDbfs ?? null,
    clippedSampleCount: raw?.clippedSampleCount ?? 0,
    clippedSampleFraction: raw?.clippedSampleFraction ?? 0,
    silentDurationSeconds: raw?.silentDurationSeconds ?? 0,
    analysedDurationSeconds,
    sampleRateHz,
    channels,
    message,
  };
}

function abortIfNeeded(signal?: AbortSignal): void {
  if (signal?.aborted) throw new DOMException("Deep inspection cancelled.", "AbortError");
}

function energyToLufs(energy: number): number | null {
  return energy > 0 ? -0.691 + 10 * Math.log10(energy) : null;
}

async function calculateLoudnessMetrics(buffer: AudioBuffer): Promise<LoudnessMetrics> {
  const channelCount = buffer.numberOfChannels;
  if (channelCount < 1 || channelCount > 2) {
    return { integratedLufs: null, maxMomentaryLufs: null, maxShortTermLufs: null };
  }

  const offline = new OfflineAudioContext(channelCount, buffer.length, buffer.sampleRate);
  const source = offline.createBufferSource();
  const shelf = offline.createBiquadFilter();
  shelf.type = "highshelf";
  shelf.frequency.value = 1681.974;
  shelf.gain.value = 3.99984;
  shelf.Q.value = 0.707175;

  const highPass = offline.createBiquadFilter();
  highPass.type = "highpass";
  highPass.frequency.value = 38.135;
  highPass.Q.value = 0.500327;

  source.buffer = buffer;
  source.connect(shelf);
  shelf.connect(highPass);
  highPass.connect(offline.destination);
  source.start(0);

  // Browser-local K-weighting. Momentary is the maximum 400 ms window;
  // short-term is the maximum 3 s window. Integrated applies absolute and
  // relative gating. This implementation is an estimate, not a certified meter.
  const filtered = await offline.startRendering();
  const filteredChannels = Array.from({ length: filtered.numberOfChannels }, (_, index) =>
    filtered.getChannelData(index),
  );

  const momentaryFrames = Math.floor(filtered.sampleRate * 0.4);
  const momentaryHop = Math.max(1, Math.floor(filtered.sampleRate * 0.1));
  if (filtered.length < momentaryFrames) {
    return { integratedLufs: null, maxMomentaryLufs: null, maxShortTermLufs: null };
  }

  const momentaryBlocks: Array<{ energy: number; lufs: number }> = [];
  for (let start = 0; start + momentaryFrames <= filtered.length; start += momentaryHop) {
    let summedEnergy = 0;
    for (const channel of filteredChannels) {
      let channelEnergy = 0;
      for (let frame = start; frame < start + momentaryFrames; frame += 1) {
        const sample = channel[frame] ?? 0;
        channelEnergy += sample * sample;
      }
      summedEnergy += channelEnergy / momentaryFrames;
    }
    const lufs = energyToLufs(summedEnergy);
    if (lufs !== null) momentaryBlocks.push({ energy: summedEnergy, lufs });
  }

  const maxMomentaryLufs = momentaryBlocks.length > 0
    ? Math.max(...momentaryBlocks.map((block) => block.lufs))
    : null;

  const shortTermFrames = Math.floor(filtered.sampleRate * 3);
  const shortTermHop = Math.max(1, filtered.sampleRate);
  let maxShortTermLufs: number | null = null;
  for (let start = 0; start + shortTermFrames <= filtered.length; start += shortTermHop) {
    let summedEnergy = 0;
    for (const channel of filteredChannels) {
      let channelEnergy = 0;
      for (let frame = start; frame < start + shortTermFrames; frame += 1) {
        const sample = channel[frame] ?? 0;
        channelEnergy += sample * sample;
      }
      summedEnergy += channelEnergy / shortTermFrames;
    }
    const lufs = energyToLufs(summedEnergy);
    if (lufs !== null && (maxShortTermLufs === null || lufs > maxShortTermLufs)) {
      maxShortTermLufs = lufs;
    }
  }

  const absoluteGated = momentaryBlocks.filter((block) => block.lufs >= -70);
  if (absoluteGated.length === 0) {
    return { integratedLufs: null, maxMomentaryLufs, maxShortTermLufs };
  }
  const preliminaryEnergy =
    absoluteGated.reduce((sum, block) => sum + block.energy, 0) / absoluteGated.length;
  const preliminaryLufs = energyToLufs(preliminaryEnergy);
  if (preliminaryLufs === null) {
    return { integratedLufs: null, maxMomentaryLufs, maxShortTermLufs };
  }
  const relativeGate = preliminaryLufs - 10;
  const gated = absoluteGated.filter((block) => block.lufs >= relativeGate);
  if (gated.length === 0) {
    return { integratedLufs: null, maxMomentaryLufs, maxShortTermLufs };
  }
  const integratedEnergy = gated.reduce((sum, block) => sum + block.energy, 0) / gated.length;
  return {
    integratedLufs: energyToLufs(integratedEnergy),
    maxMomentaryLufs,
    maxShortTermLufs,
  };
}

export async function scanAudioDeep(
  file: File,
  signal?: AbortSignal,
  declaredDurationSeconds: number | null = null,
  declaredSampleRateHz: number | null = null,
  declaredChannels: number | null = null,
): Promise<AudioDeepQualityResult> {
  if (file.size > MAX_AUDIO_FILE_BYTES) return audioNotChecked("Deep audio scan is limited to files of 64 MiB or less.");
  if (declaredDurationSeconds === null || !Number.isFinite(declaredDurationSeconds) || declaredDurationSeconds <= 0) {
    return audioNotChecked("Deep audio scan requires a reliable duration from the metadata inspection.");
  }
  if (declaredDurationSeconds > MAX_AUDIO_DURATION_SECONDS) {
    return audioNotChecked("Deep loudness analysis is limited to 120 seconds to protect browser memory.");
  }
  if (declaredSampleRateHz === null || declaredSampleRateHz <= 0 || declaredSampleRateHz > MAX_AUDIO_SAMPLE_RATE_HZ) {
    return audioNotChecked("Deep audio scan requires a known sample rate of 48 kHz or less.");
  }
  if (declaredChannels === null || declaredChannels < 1 || declaredChannels > 2) {
    return audioNotChecked("Deep loudness analysis currently supports known mono or stereo layouts only.");
  }
  if (typeof AudioContext === "undefined" || typeof OfflineAudioContext === "undefined") {
    return audioNotChecked("This browser does not expose the Web Audio APIs needed for deep audio analysis.");
  }

  let decodeContext: AudioContext | null = null;
  try {
    abortIfNeeded(signal);
    decodeContext = new AudioContext();
    const bytes = await file.arrayBuffer();
    abortIfNeeded(signal);
    const decoded = await decodeContext.decodeAudioData(bytes);
    abortIfNeeded(signal);

    const duration = decoded.duration;
    const rawChannels = Array.from({ length: decoded.numberOfChannels }, (_, index) => decoded.getChannelData(index));
    const raw = calculateRawAudioMetrics(rawChannels, decoded.sampleRate);
    if (duration > MAX_AUDIO_DURATION_SECONDS || decoded.sampleRate > MAX_AUDIO_SAMPLE_RATE_HZ || decoded.numberOfChannels > 2) {
      return audioNotChecked(
        "Deep loudness analysis is limited to 180 seconds to protect browser memory. Basic metadata inspection remains available.",
        duration,
        decoded.sampleRate,
        decoded.numberOfChannels,
        raw,
      );
    }
    if (decoded.numberOfChannels > 2) {
      return audioNotChecked(
        "Sample peak, clipping and silence were measured, but integrated loudness is not reported for multichannel audio until its channel layout is verified.",
        duration,
        decoded.sampleRate,
        decoded.numberOfChannels,
        raw,
      );
    }

    const loudness = await calculateLoudnessMetrics(decoded);
    abortIfNeeded(signal);
    return {
      kind: "audio",
      status: "complete",
      method: "BS.1770-style K-weighted gated estimate (browser implementation)",
      integratedLufs: loudness.integratedLufs,
      maxMomentaryLufs: loudness.maxMomentaryLufs,
      maxShortTermLufs: loudness.maxShortTermLufs,
      samplePeakDbfs: raw.samplePeakDbfs,
      clippedSampleCount: raw.clippedSampleCount,
      clippedSampleFraction: raw.clippedSampleFraction,
      silentDurationSeconds: raw.silentDurationSeconds,
      analysedDurationSeconds: duration,
      sampleRateHz: decoded.sampleRate,
      channels: decoded.numberOfChannels,
      message: loudness.integratedLufs === null
        ? "Integrated loudness could not be calculated for this sample. Review the source manually."
        : "Browser-decoded estimate. Sample peak is not true peak; this is not a certified broadcast meter.",
    };
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    return {
      ...audioNotChecked(error instanceof Error ? error.message : "The browser could not decode this audio file."),
      status: "error",
    };
  } finally {
    if (decodeContext && decodeContext.state !== "closed") {
      await decodeContext.close().catch(() => undefined);
    }
  }
}

function groupRanges(
  flags: readonly boolean[],
  sampleIntervalSeconds: number,
  minimumDurationSeconds: number,
): readonly DeepQualityRange[] {
  const ranges: DeepQualityRange[] = [];
  let start = -1;

  for (let index = 0; index <= flags.length; index += 1) {
    const active = flags[index] ?? false;
    if (active && start < 0) start = index;
    if (!active && start >= 0) {
      const end = index - 1;
      const startSeconds = start * sampleIntervalSeconds;
      const endSeconds = (end + 1) * sampleIntervalSeconds;
      if (endSeconds - startSeconds >= minimumDurationSeconds) {
        ranges.push({ startSeconds, endSeconds });
      }
      start = -1;
    }
  }
  return ranges;
}

function waitForVideoEvent(
  video: HTMLVideoElement,
  eventName: "loadedmetadata" | "seeked",
  signal?: AbortSignal,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const timeout = window.setTimeout(() => {
      cleanup();
      reject(new Error("The browser timed out while decoding a video frame."));
    }, 8_000);
    const onAbort = () => {
      cleanup();
      reject(new DOMException("Deep inspection cancelled.", "AbortError"));
    };
    const onSuccess = () => {
      cleanup();
      resolve();
    };
    const cleanup = () => {
      window.clearTimeout(timeout);
      video.removeEventListener(eventName, onSuccess);
      signal?.removeEventListener("abort", onAbort);
    };

    video.addEventListener(eventName, onSuccess, { once: true });
    signal?.addEventListener("abort", onAbort, { once: true });
    if (signal?.aborted) onAbort();
  });
}

function videoNotChecked(message: string, duration: number | null = null): VideoDeepQualityResult {
  return {
    kind: "video",
    status: "not-checked",
    method: "Browser-decoded sampled-frame analysis",
    sampledFrames: 0,
    sampleIntervalSeconds: null,
    blackRanges: [],
    repeatedRanges: [],
    analysedDurationSeconds: duration,
    message,
  };
}

export async function scanVideoDeep(
  file: File,
  signal?: AbortSignal,
): Promise<VideoDeepQualityResult> {
  if (file.size > MAX_VIDEO_FILE_BYTES) return videoNotChecked("Deep frame sampling is limited to files of 512 MiB or less.");
  if (typeof document === "undefined") return videoNotChecked("A browser document is required for frame sampling.");

  const objectUrl = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "metadata";
  video.src = objectUrl;

  try {
    abortIfNeeded(signal);
    await waitForVideoEvent(video, "loadedmetadata", signal);
    const duration = video.duration;
    if (!Number.isFinite(duration) || duration <= 0) {
      return videoNotChecked("The browser could not determine a finite video duration.");
    }
    if (duration > MAX_VIDEO_DURATION_SECONDS) {
      return videoNotChecked("Deep frame sampling is limited to 10 minutes. Longer files remain eligible for metadata checks.", duration);
    }

    const canvas = document.createElement("canvas");
    canvas.width = MAX_CANVAS_WIDTH;
    canvas.height = MAX_CANVAS_HEIGHT;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return videoNotChecked("Canvas pixel inspection is unavailable in this browser.", duration);

    const sampleIntervalSeconds = Math.max(0.25, duration / (MAX_VIDEO_SAMPLES - 1));
    const sampleCount = Math.min(MAX_VIDEO_SAMPLES, Math.max(2, Math.ceil(duration / sampleIntervalSeconds) + 1));
    const blackFlags: boolean[] = [];
    const repeatedFlags: boolean[] = [];
    let previousFrame: Uint8ClampedArray | null = null;
    let sampledFrames = 0;

    for (let index = 0; index < sampleCount; index += 1) {
      abortIfNeeded(signal);
      const timestamp = Math.min(duration - 0.01, index * sampleIntervalSeconds);
      if (index > 0) {
        const seeked = waitForVideoEvent(video, "seeked", signal);
        video.currentTime = Math.max(0, timestamp);
        await seeked;
      }

      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const frame = context.getImageData(0, 0, canvas.width, canvas.height).data;
      const stats = calculateFrameSampleStats(frame);
      const isBlack = stats.averageLuma < 8 && stats.darkPixelFraction >= 0.985;
      const isRepeated = previousFrame !== null && !isBlack && framesAreNearIdentical(previousFrame, frame);

      blackFlags.push(isBlack);
      repeatedFlags.push(isRepeated);
      previousFrame = new Uint8ClampedArray(frame);
      sampledFrames += 1;
    }

    const blackRanges = groupRanges(blackFlags, sampleIntervalSeconds, 0.5);
    const repeatedRanges = groupRanges(repeatedFlags, sampleIntervalSeconds, 2);
    return {
      kind: "video",
      status: "complete",
      method: "Browser-decoded sampled-frame analysis",
      sampledFrames,
      sampleIntervalSeconds,
      blackRanges,
      repeatedRanges,
      analysedDurationSeconds: duration,
      message: "Heuristic sample, not a frame-by-frame certification. Black scenes and static shots may be intentional; review the reported timecodes.",
    };
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    return {
      ...videoNotChecked(error instanceof Error ? error.message : "The browser could not decode the selected video."),
      status: "error",
    };
  } finally {
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(objectUrl);
  }
}
