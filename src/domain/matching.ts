import type { AssetRecord, DeliverableSlot } from "./types";

export interface MatchSuggestion {
  readonly assetId: string;
  readonly slotId: string;
  readonly slotName: string;
  readonly confidence: "high" | "likely";
  readonly score: number;
  readonly reason: string;
}

const MINIMUM_SCORE = 0.8;
const MINIMUM_MARGIN = 0.12;
const FILE_NOISE = new Set([
  "asset", "audio", "clip", "clips", "copy", "deliverable", "draft",
  "export", "file", "final", "image", "render", "video", "version",
]);

function tokens(value: string, filename: boolean): readonly string[] {
  const withoutExtension = filename ? value.replace(/\.[^.]+$/, "") : value;
  const normalized = withoutExtension
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/([a-z])([0-9])/gi, "$1 $2")
    .replace(/([0-9])([a-z])/gi, "$1 $2")
    .toLowerCase();

  return [...new Set(
    normalized.split(/[^a-z0-9]+/).filter((token) =>
      token.length > 1 && !FILE_NOISE.has(token) && !/^v[0-9]+$/.test(token),
    ),
  )];
}

interface NameMatch {
  readonly score: number;
  readonly overlap: number;
  readonly slotTokenCount: number;
}

function compareNames(filename: string, slotName: string): NameMatch | null {
  const fileTokens = tokens(filename, true);
  const slotTokens = tokens(slotName, false);
  if (fileTokens.length === 0 || slotTokens.length === 0) return null;

  const fileSet = new Set(fileTokens);
  const overlap = slotTokens.filter((token) => fileSet.has(token)).length;
  if (overlap === 0) return null;

  const precision = overlap / fileTokens.length;
  const recall = overlap / slotTokens.length;
  const f1 = (2 * precision * recall) / (precision + recall);
  return { score: 0.18 + 0.82 * f1, overlap, slotTokenCount: slotTokens.length };
}

/**
 * Suggests mappings from filename terms and media kind only.
 * The score is a deterministic similarity score, not a calibrated probability.
 * Suggestions never become assignments without an explicit user action.
 */
export function suggestAssetMatches(
  assets: readonly AssetRecord[],
  slots: readonly DeliverableSlot[],
  assignments: Readonly<Record<string, string>>,
): readonly MatchSuggestion[] {
  const slotsById = new Map(slots.map((slot) => [slot.id, slot]));
  const validAssetIds = new Set(assets.map((asset) => asset.id));
  const assignedCounts = new Map<string, number>();

  for (const [assetId, slotId] of Object.entries(assignments)) {
    if (!validAssetIds.has(assetId) || !slotsById.has(slotId)) continue;
    assignedCounts.set(slotId, (assignedCounts.get(slotId) ?? 0) + 1);
  }

  const available = new Map<string, number>();
  for (const slot of slots) {
    available.set(slot.id, Math.max(0, slot.requiredCount - (assignedCounts.get(slot.id) ?? 0)));
  }

  const candidates: MatchSuggestion[] = [];

  for (const asset of assets) {
    if (assignments[asset.id]) continue;

    const ranked: Array<{ slot: DeliverableSlot; match: NameMatch }> = [];
    for (const slot of slots) {
      if (slot.kind === "other" || slot.kind !== asset.kind || (available.get(slot.id) ?? 0) <= 0) {
        continue;
      }
      const match = compareNames(asset.name, slot.name);
      if (match) ranked.push({ slot, match });
    }
    ranked.sort((left, right) => right.match.score - left.match.score);

    const best = ranked[0];
    const second = ranked[1];
    if (!best || best.match.score < MINIMUM_SCORE) continue;
    if (second && best.match.score - second.match.score < MINIMUM_MARGIN) continue;

    candidates.push({
      assetId: asset.id,
      slotId: best.slot.id,
      slotName: best.slot.name,
      confidence: best.match.score >= 0.9 ? "high" : "likely",
      score: best.match.score,
      reason:
        "Filename terms match " + best.match.overlap + " of " +
        best.match.slotTokenCount + " brief terms; media type matches.",
    });
  }

  candidates.sort((left, right) => right.score - left.score);
  const accepted: MatchSuggestion[] = [];

  for (const candidate of candidates) {
    const remaining = available.get(candidate.slotId) ?? 0;
    if (remaining <= 0) continue;
    accepted.push(candidate);
    available.set(candidate.slotId, remaining - 1);
  }

  return accepted;
}
