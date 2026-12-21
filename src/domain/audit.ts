import {
  type AssetRecord,
  type AuditCode,
  type AuditFinding,
  type AuditResult,
  type AuditSeverity,
  type CampaignManifest,
  type DeliverableSlot,
  type MediaMetadata,
  type SlotAudit,
} from "./types";

const ASPECT_RATIO_TOLERANCE = 0.025;

function numericRatio(value: string): number | null {
  const parts = value.split(":");
  if (parts.length !== 2) return null;
  const width = Number(parts[0]);
  const height = Number(parts[1]);
  return Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0
    ? width / height
    : null;
}

function addFinding(
  findings: AuditFinding[],
  severity: AuditSeverity,
  code: AuditCode,
  slot: DeliverableSlot | null,
  asset: AssetRecord | null,
  message: string,
): void {
  findings.push({
    id: code + "-" + findings.length,
    severity,
    code,
    slotId: slot?.id ?? null,
    slotName: slot?.name ?? null,
    assetName: asset?.name ?? null,
    message,
  });
}

function checkMetadata(
  findings: AuditFinding[],
  slot: DeliverableSlot,
  asset: AssetRecord,
): void {
  const metadata: MediaMetadata = asset.metadata;

  if (slot.aspectRatio !== null) {
    const expected = numericRatio(slot.aspectRatio);
    if (expected !== null && metadata.width !== null && metadata.height !== null) {
      const actual = metadata.width / metadata.height;
      if (Math.abs(actual - expected) > ASPECT_RATIO_TOLERANCE) {
        addFinding(
          findings,
          "error",
          "ASPECT_RATIO",
          slot,
          asset,
          "Expected " + slot.aspectRatio + "; measured " + metadata.width + ":" + metadata.height + ".",
        );
      }
    } else if (expected !== null) {
      addFinding(findings, "warning", "UNVERIFIED_ASPECT_RATIO", slot, asset, "Aspect ratio could not be measured.");
    }
  }

  const widthUnavailable = slot.minWidth !== null && metadata.width === null;
  const heightUnavailable = slot.minHeight !== null && metadata.height === null;

  if (slot.minWidth !== null && metadata.width !== null && metadata.width < slot.minWidth) {
    addFinding(
      findings,
      "error",
      "MIN_WIDTH",
      slot,
      asset,
      "Width is " + metadata.width + " px; minimum is " + slot.minWidth + " px.",
    );
  }

  if (slot.minHeight !== null && metadata.height !== null && metadata.height < slot.minHeight) {
    addFinding(
      findings,
      "error",
      "MIN_HEIGHT",
      slot,
      asset,
      "Height is " + metadata.height + " px; minimum is " + slot.minHeight + " px.",
    );
  }

  if (widthUnavailable || heightUnavailable) {
    addFinding(
      findings,
      "warning",
      "UNVERIFIED_DIMENSIONS",
      slot,
      asset,
      "One or more required image/video dimensions could not be inspected.",
    );
  }

  if (
    (slot.minDurationSeconds !== null || slot.maxDurationSeconds !== null) &&
    !(slot.minDurationSeconds !== null && slot.maxDurationSeconds !== null && slot.minDurationSeconds > slot.maxDurationSeconds)
  ) {
    if (metadata.durationSeconds === null) {
      addFinding(findings, "warning", "UNVERIFIED_DURATION", slot, asset, "Duration could not be inspected.");
    } else {
      if (slot.minDurationSeconds !== null && metadata.durationSeconds < slot.minDurationSeconds) {
        addFinding(findings, "error", "MIN_DURATION", slot, asset, "Duration is " + metadata.durationSeconds.toFixed(2) + " s; minimum is " + slot.minDurationSeconds + " s.");
      }
      if (slot.maxDurationSeconds !== null && metadata.durationSeconds > slot.maxDurationSeconds) {
        addFinding(findings, "error", "MAX_DURATION", slot, asset, "Duration is " + metadata.durationSeconds.toFixed(2) + " s; maximum is " + slot.maxDurationSeconds + " s.");
      }
    }
  }

  if (slot.videoCodec !== null) {
    if (metadata.videoCodec === null) {
      addFinding(findings, "warning", "UNVERIFIED_VIDEO_CODEC", slot, asset, "Video codec is unavailable.");
    } else if (metadata.videoCodec.toLowerCase() !== slot.videoCodec.toLowerCase()) {
      addFinding(findings, "error", "VIDEO_CODEC", slot, asset, "Expected codec " + slot.videoCodec + "; found " + metadata.videoCodec + ".");
    }
  }

  if (slot.minBitRateBps !== null) {
    if (metadata.bitRateBps === null) {
      addFinding(findings, "warning", "UNVERIFIED_BIT_RATE", slot, asset, "Overall bit rate is unavailable.");
    } else if (metadata.bitRateBps < slot.minBitRateBps) {
      addFinding(findings, "error", "MIN_BIT_RATE", slot, asset, "Bit rate is below the required " + slot.minBitRateBps + " bps.");
    }
  }

  if (slot.minFrameRate !== null) {
    if (metadata.frameRate === null) {
      addFinding(findings, "warning", "UNVERIFIED_FRAME_RATE", slot, asset, "Frame rate is unavailable.");
    } else if (metadata.frameRate < slot.minFrameRate) {
      addFinding(findings, "error", "MIN_FRAME_RATE", slot, asset, "Frame rate is below the required " + slot.minFrameRate + " fps.");
    }
  }

  if (asset.inspectionState === "partial") {
    addFinding(
      findings,
      "warning",
      "INSPECTION_INCOMPLETE",
      slot,
      asset,
      asset.inspectionMessage ?? "No usable technical metadata was returned for this file.",
    );
  } else if (asset.inspectionState === "error" || asset.inspectionState === "unsupported") {
    addFinding(
      findings,
      "warning",
      "INSPECTION_ERROR",
      slot,
      asset,
      asset.inspectionMessage ?? "Media metadata inspection failed or is unsupported.",
    );
  }
}

function duplicateKey(asset: AssetRecord): string {
  const normalizedName = asset.name.toLowerCase().replace(/\.[^.]+$/, "").normalize("NFKC");
  return normalizedName + "|" + asset.size;
}

export function auditPackage(
  manifest: CampaignManifest,
  assets: readonly AssetRecord[],
  assignments: Readonly<Record<string, string>>,
): AuditResult {
  const findings: AuditFinding[] = [];

  const slots = manifest.slots.map((slot) => {
    if (slot.aspectRatio !== null && numericRatio(slot.aspectRatio) === null) {
      addFinding(findings, "error", "INVALID_ASPECT_RATIO", slot, null, "The brief contains an invalid aspect ratio: " + slot.aspectRatio + ".");
    }
    if (
      slot.minDurationSeconds !== null &&
      slot.maxDurationSeconds !== null &&
      slot.minDurationSeconds > slot.maxDurationSeconds
    ) {
      addFinding(findings, "error", "INVALID_DURATION_RANGE", slot, null, "The brief minimum duration exceeds its maximum duration.");
    }

    const matchedAssets = assets.filter((asset) => assignments[asset.id] === slot.id);
    const expectedCount = slot.requiredCount;

    if (matchedAssets.length < expectedCount) {
      addFinding(
        findings,
        "error",
        "MISSING",
        slot,
        null,
        "Expected " + expectedCount + " file(s), but " + matchedAssets.length + " were assigned.",
      );
    } else if (matchedAssets.length > expectedCount) {
      addFinding(
        findings,
        "warning",
        "EXTRA",
        slot,
        null,
        "Expected " + expectedCount + " file(s), but " + matchedAssets.length + " were assigned.",
      );
    }

    for (const asset of matchedAssets) {
      if (slot.kind !== "other" && asset.kind !== slot.kind) {
        addFinding(
          findings,
          "error",
          "KIND_MISMATCH",
          slot,
          asset,
          "Expected " + slot.kind + "; received " + asset.kind + ".",
        );
      }
      checkMetadata(findings, slot, asset);
    }

    return { slot, matchedAssets, expectedCount, actualCount: matchedAssets.length };
  });

  for (const asset of assets) {
    const deep = asset.deepQuality;
    const assignedSlot = manifest.slots.find((slot) => assignments[asset.id] === slot.id) ?? null;
    if (deep && deep.status !== "complete") {
      addFinding(
        findings,
        "warning",
        "DEEP_QC_NOT_CHECKED",
        assignedSlot,
        asset,
        deep.message ?? "Deep quality inspection did not complete. Do not treat this asset as deeply checked.",
      );
    } else if (deep?.kind === "audio" && deep.status === "complete") {
      if (deep.integratedLufs !== null) {
        addFinding(findings, "info", "AUDIO_LOUDNESS_MEASURED", assignedSlot, asset,
          "Integrated loudness estimate: " + deep.integratedLufs.toFixed(1) + " LUFS; max momentary: " +
            (deep.maxMomentaryLufs === null ? "unavailable" : deep.maxMomentaryLufs.toFixed(1) + " LUFS") +
            "; max short-term: " + (deep.maxShortTermLufs === null ? "unavailable" : deep.maxShortTermLufs.toFixed(1) + " LUFS") +
            "; sample peak: " + (deep.samplePeakDbfs === null ? "unavailable" : deep.samplePeakDbfs.toFixed(2) + " dBFS") +
            ". Sample peak is not true peak; inspect the original file before broadcast-critical delivery.");
      }
      const audioSlot = assignedSlot?.kind === "audio" ? assignedSlot : null;
      if (audioSlot?.targetIntegratedLufs !== null && audioSlot?.targetIntegratedLufs !== undefined) {
        if (deep.integratedLufs === null) {
          addFinding(findings, "warning", "UNVERIFIED_AUDIO_LOUDNESS", audioSlot, asset,
            "The brief specifies " + audioSlot.targetIntegratedLufs.toFixed(1) + " LUFS, but integrated loudness was not measurable for this file.");
        } else {
          const tolerance = audioSlot.loudnessToleranceLufs ?? 1;
          if (Math.abs(deep.integratedLufs - audioSlot.targetIntegratedLufs) > tolerance) {
            addFinding(findings, "error", "AUDIO_LOUDNESS_OUT_OF_RANGE", audioSlot, asset,
              "Measured " + deep.integratedLufs.toFixed(1) + " LUFS; brief target is " +
                audioSlot.targetIntegratedLufs.toFixed(1) + " ± " + tolerance.toFixed(1) + " LU.");
          }
        }
      }
      if (audioSlot?.maxSamplePeakDbfs !== null && audioSlot?.maxSamplePeakDbfs !== undefined) {
        if (deep.samplePeakDbfs === null) {
          addFinding(findings, "warning", "UNVERIFIED_SAMPLE_PEAK", audioSlot, asset,
            "The brief specifies a maximum sample peak of " + audioSlot.maxSamplePeakDbfs.toFixed(1) + " dBFS, but sample peak was unavailable.");
        } else if (deep.samplePeakDbfs > audioSlot.maxSamplePeakDbfs) {
          addFinding(findings, "error", "SAMPLE_PEAK_LIMIT", audioSlot, asset,
            "Measured sample peak " + deep.samplePeakDbfs.toFixed(2) + " dBFS exceeds the brief maximum of " +
              audioSlot.maxSamplePeakDbfs.toFixed(1) + " dBFS.");
        }
      }
      if (deep.clippedSampleFraction >= 0.001) {
        addFinding(
          findings,
          "warning",
          "AUDIO_SAMPLE_CLIPPING",
          assignedSlot,
          asset,
          deep.clippedSampleCount + " samples reached or exceeded -0.009 dBFS (" +
            (deep.clippedSampleFraction * 100).toFixed(3) +
            "%). This is a review signal, not proof of audible distortion.",
        );
      }
      if (deep.silentDurationSeconds >= 1) {
        addFinding(
          findings,
          "warning",
          "AUDIO_SILENCE",
          assignedSlot,
          asset,
          deep.silentDurationSeconds.toFixed(1) + " seconds were below the -60 dBFS silence heuristic. Confirm intentional pauses and dead air.",
        );
      }
    } else if (deep?.kind === "video" && deep.status === "complete") {
      addFinding(findings, "info", "VIDEO_FRAME_SAMPLE_COMPLETE", assignedSlot, asset,
        "Sampled " + deep.sampledFrames + " frames at approximately " +
          (deep.sampleIntervalSeconds === null ? "an unknown interval" : deep.sampleIntervalSeconds.toFixed(2) + " s") +
          ". This is a heuristic sample, not exhaustive frame-by-frame certification.");
      for (const range of deep.blackRanges) {
        addFinding(
          findings,
          "warning",
          "VIDEO_POSSIBLE_BLACK_FRAMES",
          assignedSlot,
          asset,
          "Possible black interval " + range.startSeconds.toFixed(2) + "–" + range.endSeconds.toFixed(2) +
            " s. Confirm whether it is an intentional transition or end card.",
        );
      }
      for (const range of deep.repeatedRanges) {
        addFinding(
          findings,
          "warning",
          "VIDEO_POSSIBLE_FREEZE",
          assignedSlot,
          asset,
          "Near-identical sampled frames from " + range.startSeconds.toFixed(2) + "–" + range.endSeconds.toFixed(2) +
            " s. A static shot can be intentional; review the timecode.",
        );
      }
    }
  }

  const seenDuplicates = new Map<string, AssetRecord>();
  for (const asset of assets) {
    if (!assignments[asset.id]) {
      addFinding(findings, "warning", "UNASSIGNED", null, asset, "This file has not been assigned to a deliverable slot.");
    }

    const key = duplicateKey(asset);
    const previous = seenDuplicates.get(key);
    if (previous) {
      addFinding(
        findings,
        "warning",
        "POSSIBLE_DUPLICATE",
        null,
        asset,
        "Filename and size match " + previous.name + "; confirm whether these files are duplicates.",
      );
    } else {
      seenDuplicates.set(key, asset);
    }
  }

  const errorCount = findings.filter((finding) => finding.severity === "error").length;
  const warningCount = findings.filter((finding) => finding.severity === "warning").length;
  const status = errorCount > 0 ? "blocked" : warningCount > 0 ? "review" : "ready";

  return {
    status,
    findings,
    slots,
    errorCount,
    warningCount,
    checkedAt: new Date().toISOString(),
  };
}

export type SlotReadiness = "missing" | "blocked" | "review" | "ready";

/**
 * Derives slot readiness from both delivery count and technical findings.
 * A filled slot is not ready if any supported check blocks or needs review.
 */
export function getSlotReadiness(
  slot: SlotAudit,
  findings: readonly AuditFinding[],
): SlotReadiness {
  if (slot.actualCount < slot.expectedCount) return "missing";

  const slotFindings = findings.filter((finding) => finding.slotId === slot.slot.id);
  if (slotFindings.some((finding) => finding.severity === "error")) return "blocked";
  if (slotFindings.some((finding) => finding.severity === "warning")) return "review";
  return "ready";
}
