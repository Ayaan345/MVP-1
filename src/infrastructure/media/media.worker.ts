import mediaInfoFactory from "mediainfo.js";
import type { MediaInfo } from "mediainfo.js";
import { EMPTY_METADATA, type MediaMetadata } from "../../domain/types";
import type { InspectMediaRequest, MediaWorkerResponse } from "./protocol";
import { readFrameRate, readTrackNumber } from "./track-fields";

type MediaTrack = Record<string, unknown>;
type MediaInfoResult = { media?: { track?: unknown[] } };
type MediaWorkerScope = {
  onmessage: ((event: MessageEvent<InspectMediaRequest>) => void) | null;
  postMessage: (message: MediaWorkerResponse) => void;
};

const worker = self as unknown as MediaWorkerScope;
let mediaInfoPromise: Promise<MediaInfo> | null = null;
let jobQueue = Promise.resolve();

function trackValue(track: MediaTrack | undefined, key: string): string | null {
  const value = track?.[key];
  if (typeof value === "string" || typeof value === "number") {
    const normalized = String(value).trim();
    return normalized.length > 0 ? normalized : null;
  }
  return null;
}

function findTrack(tracks: readonly MediaTrack[], type: string): MediaTrack | undefined {
  return tracks.find((track) => track["@type"] === type);
}

function getFactory(): Promise<MediaInfo> {
  if (!mediaInfoPromise) {
    mediaInfoPromise = mediaInfoFactory({
      format: "object",
      locateFile: (path: string) => path.endsWith(".wasm") ? "/vendor/MediaInfoModule.wasm" : path,
    }).catch((error: unknown) => {
      mediaInfoPromise = null;
      throw error;
    });
  }
  return mediaInfoPromise;
}

function extractMetadata(result: MediaInfoResult): MediaMetadata {
  const tracks = (result.media?.track ?? []).filter(
    (track): track is MediaTrack => typeof track === "object" && track !== null,
  );
  const general = findTrack(tracks, "General");
  const video = findTrack(tracks, "Video");
  const audio = findTrack(tracks, "Audio");
  const image = findTrack(tracks, "Image");
  const durationValue = readTrackNumber(video, "Duration") ?? readTrackNumber(audio, "Duration") ?? readTrackNumber(general, "Duration");
  const videoTrack = tracks.find((track) => track["@type"] === "Video");
  const generalTrack = tracks.find((track) => track["@type"] === "General");
  if (videoTrack) {
    console.info("[ReelManifest MediaInfo frame-rate diagnostics] " + JSON.stringify({
      videoKeys: Object.keys(videoTrack),
      frameRate: videoTrack.FrameRate,
      frameRateString: videoTrack.FrameRate_String,
      frameRateNominal: videoTrack.FrameRate_Nominal,
      frameRateOriginal: videoTrack.FrameRate_Original,
      frameRateNum: videoTrack.FrameRate_Num,
      frameRateDen: videoTrack.FrameRate_Den,
      frameCount: videoTrack.FrameCount,
      duration: videoTrack.Duration,
      generalFrameRate: generalTrack && (generalTrack as MediaTrack).FrameRate,
    }));
  }

  return {
    containerFormat: trackValue(general, "Format"),
    videoCodec: trackValue(video, "CodecID") ?? trackValue(video, "Format"),
    audioCodec: trackValue(audio, "CodecID") ?? trackValue(audio, "Format"),
    width: readTrackNumber(video, "Width") ?? readTrackNumber(image, "Width"),
    height: readTrackNumber(video, "Height") ?? readTrackNumber(image, "Height"),
    durationSeconds: durationValue,
    frameRate: readFrameRate(video, general),
    bitRateBps: readTrackNumber(general, "OverallBitRate") ?? readTrackNumber(video, "BitRate"),
    audioBitRateBps: readTrackNumber(audio, "BitRate"),
    audioChannels: readTrackNumber(audio, "Channels"),
    sampleRateHz: readTrackNumber(audio, "SamplingRate"),
  };
}

async function inspect(request: InspectMediaRequest): Promise<void> {
  const { requestId, file, kind } = request;
  if (kind === "caption" || kind === "other") {
    worker.postMessage({ type: "SUCCESS", requestId, metadata: EMPTY_METADATA });
    return;
  }

  try {
    const mediaInfo = await getFactory();
    let bytesRead = 0;
    const rawResult = await mediaInfo.analyzeData(file.size, async (chunkSize: number, offset: number) => {
      const chunk = await file.slice(offset, offset + chunkSize).arrayBuffer();
      bytesRead += chunk.byteLength;
      worker.postMessage({
        type: "PROGRESS",
        requestId,
        loadedBytes: Math.min(bytesRead, file.size),
        totalBytes: file.size,
      });
      return new Uint8Array(chunk);
    });

    const metadata = extractMetadata(rawResult as MediaInfoResult);
    worker.postMessage({ type: "SUCCESS", requestId, metadata });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Media metadata parser failed.";
    worker.postMessage({ type: "ERROR", requestId, message: message.slice(0, 500) });
  }
}

worker.onmessage = (event) => {
  jobQueue = jobQueue.then(() => inspect(event.data)).catch((error: unknown) => {
    const message = error instanceof Error ? error.message : "Media worker failed.";
    worker.postMessage({
      type: "ERROR",
      requestId: event.data.requestId,
      message: message.slice(0, 500),
    });
  });
};