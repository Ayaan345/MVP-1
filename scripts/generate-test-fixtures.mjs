import { mkdir } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { dirname, resolve } from "node:path";

const execFileAsync = promisify(execFile);
const fixtureDirectory = resolve("tests/fixtures");
const h264Path = resolve(fixtureDirectory, "reelmanifest-24fps-h264.mp4");
const movPath = resolve(fixtureDirectory, "reelmanifest-24fps-h264.mov");
const webmPath = resolve(fixtureDirectory, "reelmanifest-24fps-vp9.webm");
const mp3Path = resolve(fixtureDirectory, "reelmanifest-48khz-mono.mp3");

async function runFfmpeg(args, context) {
  try {
    await execFileAsync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...args], {
      windowsHide: true,
      maxBuffer: 1024 * 1024,
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "unknown process error";
    throw new Error(context + ". Install FFmpeg with the required encoders and ensure ffmpeg is on PATH. " + detail);
  }
}

async function probe(path, streamSelector, entries) {
  try {
    const result = await execFileAsync("ffprobe", [
      "-v", "error",
      "-count_frames",
      "-select_streams", streamSelector,
      "-show_entries", "stream=" + entries,
      "-of", "json",
      path,
    ], { windowsHide: true, maxBuffer: 1024 * 1024 });
    const parsed = JSON.parse(result.stdout);
    return parsed.streams?.[0] ?? null;
  } catch (error) {
    const detail = error instanceof Error ? error.message : "unknown probe error";
    throw new Error("Could not validate generated fixture " + path + " with ffprobe. " + detail);
  }
}

function requireFixture(condition, label, actual) {
  if (!condition) {
    throw new Error(label + " fixture validation failed: " + JSON.stringify(actual));
  }
}

async function main() {
  await mkdir(dirname(h264Path), { recursive: true });

  await runFfmpeg([
    "-f", "lavfi",
    "-i", "color=c=black:s=160x90:r=24:d=1",
    "-frames:v", "24",
    "-an",
    "-c:v", "libx264",
    "-preset", "ultrafast",
    "-profile:v", "baseline",
    "-pix_fmt", "yuv420p",
    "-movflags", "+faststart",
    "-video_track_timescale", "24000",
    h264Path,
  ], "Could not generate the deterministic H.264 MP4 fixture");

  const h264 = await probe(
    h264Path,
    "v:0",
    "codec_name,width,height,r_frame_rate,avg_frame_rate,nb_read_frames",
  );
  requireFixture(
    h264?.codec_name === "h264" &&
    h264?.width === 160 &&
    h264?.height === 90 &&
    h264?.r_frame_rate === "24/1" &&
    h264?.avg_frame_rate === "24/1" &&
    Number(h264?.nb_read_frames) === 24,
    "H.264 MP4",
    h264,
  );

  await runFfmpeg([
    "-i", h264Path,
    "-map", "0:v:0",
    "-c:v", "copy",
    "-an",
    "-movflags", "+faststart",
    movPath,
  ], "Could not remux the H.264 MOV container fixture");

  const mov = await probe(
    movPath,
    "v:0",
    "codec_name,width,height,r_frame_rate,avg_frame_rate,nb_read_frames",
  );
  requireFixture(
    mov?.codec_name === "h264" &&
    mov?.width === 160 &&
    mov?.height === 90 &&
    mov?.r_frame_rate === "24/1" &&
    Number(mov?.nb_read_frames) === 24,
    "H.264 MOV",
    mov,
  );

  await runFfmpeg([
    "-f", "lavfi",
    "-i", "color=c=blue:s=160x90:r=24:d=1",
    "-frames:v", "24",
    "-an",
    "-c:v", "libvpx-vp9",
    "-deadline", "realtime",
    "-cpu-used", "8",
    "-b:v", "120k",
    "-pix_fmt", "yuv420p",
    "-f", "webm",
    webmPath,
  ], "Could not generate the VP9 WebM fixture");

  const webm = await probe(
    webmPath,
    "v:0",
    "codec_name,width,height,r_frame_rate,avg_frame_rate,nb_read_frames",
  );
  requireFixture(
    webm?.codec_name === "vp9" &&
    webm?.width === 160 &&
    webm?.height === 90 &&
    Number(webm?.nb_read_frames) === 24,
    "VP9 WebM",
    webm,
  );

  await runFfmpeg([
    "-f", "lavfi",
    "-i", "sine=frequency=1000:sample_rate=48000:duration=1",
    "-vn",
    "-c:a", "libmp3lame",
    "-b:a", "128k",
    "-ar", "48000",
    "-ac", "1",
    mp3Path,
  ], "Could not generate the mono MP3 audio fixture");

  const mp3 = await probe(mp3Path, "a:0", "codec_name,sample_rate,channels,bit_rate");
  requireFixture(
    mp3?.codec_name === "mp3" &&
    Number(mp3?.sample_rate) === 48000 &&
    Number(mp3?.channels) === 1,
    "48 kHz mono MP3",
    mp3,
  );

  process.stdout.write(
    "Generated and verified media fixtures: H.264 MP4, H.264 MOV, VP9 WebM, and 48 kHz mono MP3.\n",
  );
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : "Media fixture generation failed.";
  process.stderr.write(message + "\n");
  process.exitCode = 1;
});
