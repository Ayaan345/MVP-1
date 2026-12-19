import type { MediaKind } from "./types";

const VIDEO_EXTENSIONS = new Set(["mp4", "mov", "m4v", "webm", "mkv", "avi", "mxf"]);
const IMAGE_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp", "gif", "tif", "tiff", "bmp", "heic", "avif"]);
const AUDIO_EXTENSIONS = new Set(["mp3", "wav", "m4a", "aac", "flac", "ogg", "aiff"]);
const CAPTION_EXTENSIONS = new Set(["srt", "vtt", "ass", "ssa"]);

export function fileExtension(filename: string): string {
  const index = filename.lastIndexOf(".");
  return index >= 0 ? filename.slice(index + 1).toLowerCase() : "";
}

export function inferMediaKind(file: Pick<File, "name" | "type">): MediaKind {
  const mime = file.type.toLowerCase();
  const extension = fileExtension(file.name);

  if (mime.startsWith("video/") || VIDEO_EXTENSIONS.has(extension)) return "video";
  if (mime.startsWith("image/") || IMAGE_EXTENSIONS.has(extension)) return "image";
  if (mime.startsWith("audio/") || AUDIO_EXTENSIONS.has(extension)) return "audio";
  if (CAPTION_EXTENSIONS.has(extension)) return "caption";
  return "other";
}

export function hasInspectableMetadata(metadata: {
  readonly containerFormat: string | null;
  readonly videoCodec: string | null;
  readonly audioCodec: string | null;
  readonly width: number | null;
  readonly height: number | null;
  readonly durationSeconds: number | null;
  readonly frameRate: number | null;
  readonly bitRateBps: number | null;
  readonly audioBitRateBps: number | null;
  readonly audioChannels: number | null;
  readonly sampleRateHz: number | null;
}): boolean {
  return Object.values(metadata).some((value) => value !== null);
}