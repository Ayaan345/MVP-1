import { mkdir } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { dirname, resolve } from "node:path";

const execFileAsync = promisify(execFile);
const outputPath = resolve("tests/fixtures/reelmanifest-24fps-h264.mp4");

async function main() {
  await mkdir(dirname(outputPath), { recursive: true });

  try {
    await execFileAsync("ffmpeg", [
      "-hide_banner",
      "-loglevel", "error",
      "-y",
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
      outputPath,
    ], { windowsHide: true, maxBuffer: 1024 * 1024 });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "unknown process error";
    throw new Error(
      "Could not generate the media test fixture. Install FFmpeg with libx264 and ensure ffmpeg is on PATH. " + detail,
    );
  }

  let probe;
  try {
    const result = await execFileAsync("ffprobe", [
      "-v", "error",
      "-count_frames",
      "-select_streams", "v:0",
      "-show_entries", "stream=codec_name,width,height,r_frame_rate,avg_frame_rate,nb_read_frames",
      "-of", "json",
      outputPath,
    ], { windowsHide: true, maxBuffer: 1024 * 1024 });
    probe = JSON.parse(result.stdout);
  } catch (error) {
    const detail = error instanceof Error ? error.message : "unknown probe error";
    throw new Error("Could not validate the generated MP4 with ffprobe. " + detail);
  }

  const stream = probe.streams?.[0];
  if (
    stream?.codec_name !== "h264" ||
    stream?.width !== 160 ||
    stream?.height !== 90 ||
    stream?.r_frame_rate !== "24/1" ||
    stream?.avg_frame_rate !== "24/1" ||
    Number(stream?.nb_read_frames) !== 24
  ) {
    throw new Error("FFmpeg generated an unexpected test video: " + JSON.stringify(stream ?? null));
  }

  process.stdout.write(
    "Generated and verified H.264 fixture: 160x90, 24 fps, 24 frames, 1 second.\n",
  );
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : "Media fixture generation failed.";
  process.stderr.write(message + "\n");
  process.exitCode = 1;
});
