type NumericTrack = Readonly<Record<string, unknown>>;

function asMediaNumber(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) && value >= 0 ? value : null;
  }
  if (typeof value !== "string") return null;

  const normalized = value.trim();
  if (!normalized) return null;

  const rational = normalized.match(/^([+-]?\d+(?:\.\d+)?)\s*\/\s*([+-]?\d+(?:\.\d+)?)$/);
  if (rational) {
    const numerator = Number(rational[1]);
    const denominator = Number(rational[2]);
    const result = numerator / denominator;
    return Number.isFinite(result) && denominator !== 0 && result >= 0 ? result : null;
  }

  const numericPrefix = normalized.match(/^[+-]?\d+(?:\.\d+)?/);
  if (!numericPrefix) return null;
  const result = Number(numericPrefix[0]);
  return Number.isFinite(result) && result >= 0 ? result : null;
}

export function readTrackNumber(track: NumericTrack | undefined, key: string): number | null {
  return asMediaNumber(track?.[key]);
}

export function readFrameRate(video: NumericTrack | undefined, general: NumericTrack | undefined): number | null {
  const direct =
    readTrackNumber(video, "FrameRate") ??
    readTrackNumber(video, "FrameRate_Nominal") ??
    readTrackNumber(video, "FrameRate_Original") ??
    readTrackNumber(general, "FrameRate");

  if (direct !== null && direct > 0) return direct;

  const numerator =
    readTrackNumber(video, "FrameRate_Num") ??
    readTrackNumber(video, "FrameRate_Original_Num");
  const denominator =
    readTrackNumber(video, "FrameRate_Den") ??
    readTrackNumber(video, "FrameRate_Original_Den");

  if (numerator === null || denominator === null || denominator === 0) return null;
  const result = numerator / denominator;
  return Number.isFinite(result) && result > 0 ? result : null;
}