import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { auditPackage } from "../../domain/audit";
import { suggestAssetMatches, type MatchSuggestion } from "../../domain/matching";
import { validateFileBatch } from "../../domain/intake";
import { inferMediaKind, hasInspectableMetadata } from "../../domain/media";
import { createEmptyManifest, createSampleManifest, createSlot, readManifestFile, validateManifest } from "../../domain/manifest";
import {
  EMPTY_METADATA,
  createId,
  type AssetRecord,
  type CampaignManifest,
  type DeliverableSlot,
  type MediaKind,
} from "../../domain/types";
import { MediaInspector } from "../../infrastructure/media/MediaInspector";
import { scanAudioDeep, scanVideoDeep } from "../../infrastructure/media/deep-quality";


export interface InspectionProgress {
  readonly active: boolean;
  readonly processed: number;
  readonly total: number;
  readonly currentFile: string | null;
  readonly loadedBytes: number;
  readonly totalBytes: number;
}

export interface ProjectController {
  readonly manifest: CampaignManifest;
  readonly assets: readonly AssetRecord[];
  readonly assignments: Readonly<Record<string, string>>;
  readonly progress: InspectionProgress;
  readonly error: string | null;
  readonly audit: ReturnType<typeof auditPackage>;
  readonly matchSuggestions: readonly MatchSuggestion[];
  readonly deepScanningAssetId: string | null;
  readonly runDeepQuality: (assetId: string) => Promise<void>;
  readonly addFiles: (files: FileList | readonly File[]) => Promise<void>;
  readonly clearFiles: () => void;
  readonly cancelInspection: () => void;
  readonly removeAsset: (assetId: string) => void;
  readonly assignAsset: (assetId: string, slotId: string) => void;
  readonly setCampaignName: (name: string) => void;
  readonly updateSlot: (slotId: string, patch: Partial<DeliverableSlot>) => void;
  readonly addSlot: (kind?: MediaKind) => void;
  readonly removeSlot: (slotId: string) => void;
  readonly importManifest: (file: File) => Promise<boolean>;
  readonly loadManifest: (input: unknown) => boolean;
  readonly clearError: () => void;
  readonly loadSample: () => void;
}

const IDLE_PROGRESS: InspectionProgress = {
  active: false,
  processed: 0,
  total: 0,
  currentFile: null,
  loadedBytes: 0,
  totalBytes: 0,
};

export function useProject(): ProjectController {
  const [manifest, setManifest] = useState<CampaignManifest>(() => createEmptyManifest());
  const [assets, setAssets] = useState<readonly AssetRecord[]>([]);
  const [assignments, setAssignments] = useState<Readonly<Record<string, string>>>({});
  const [progress, setProgress] = useState<InspectionProgress>(IDLE_PROGRESS);
  const [error, setError] = useState<string | null>(null);
  const [deepScanningAssetId, setDeepScanningAssetId] = useState<string | null>(null);
  const inspectorRef = useRef<MediaInspector | null>(null);
  const deepScanAbortRef = useRef<AbortController | null>(null);
  const deepScanBusyRef = useRef(false);
  const generationRef = useRef(0);
  const busyRef = useRef(false);

  useEffect(() => {
    const inspector = new MediaInspector();
    inspectorRef.current = inspector;
    return () => {
      generationRef.current += 1;
      deepScanAbortRef.current?.abort();
      inspector.dispose("Project view unmounted.");
      inspectorRef.current = null;
    };
  }, []);

  const audit = useMemo(
    () => auditPackage(manifest, assets, assignments),
    [manifest, assets, assignments],
  );
  const matchSuggestions = useMemo(
    () => suggestAssetMatches(assets, manifest.slots, assignments),
    [assets, manifest.slots, assignments],
  );

  const addFiles = useCallback(async (fileList: FileList | readonly File[]) => {
    if (busyRef.current) {
      setError("Wait for the current inspection batch to finish before adding another package.");
      return;
    }

    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;
    const existingBytes = assets.reduce((total, asset) => total + asset.size, 0);
    const intakeError = validateFileBatch(
      { assetCount: assets.length, totalBytes: existingBytes },
      incoming,
    );
    if (intakeError) {
      setError(intakeError);
      return;
    }

    const inspector = inspectorRef.current;
    if (!inspector) {
      setError("The media inspection service is not ready. Reload the page and try again.");
      return;
    }

    busyRef.current = true;
    const generation = generationRef.current;
    setError(null);
    setProgress({
      active: true,
      processed: 0,
      total: incoming.length,
      currentFile: incoming[0]?.name ?? null,
      loadedBytes: 0,
      totalBytes: incoming[0]?.size ?? 0,
    });

    try {
      for (let index = 0; index < incoming.length; index += 1) {
        if (generation !== generationRef.current) return;
        const file = incoming[index];
        if (!file) continue;

        const kind = inferMediaKind(file);
        const assetId = createId();
        let metadata = EMPTY_METADATA;
        let inspectionState: AssetRecord["inspectionState"] = "ready";
        let inspectionMessage: string | null = null;

        try {
          metadata = await inspector.inspect(file, kind, (loadedBytes, totalBytes) => {
            if (generation !== generationRef.current) return;
            setProgress({
              active: true,
              processed: index,
              total: incoming.length,
              currentFile: file.name,
              loadedBytes,
              totalBytes,
            });
          });

          if (kind === "other") {
            inspectionState = "unsupported";
            inspectionMessage = "This file type is outside the supported media inspection formats.";
          } else if (kind !== "caption" && !hasInspectableMetadata(metadata)) {
            inspectionState = "partial";
            inspectionMessage = "The media parser did not return readable technical metadata for this file.";
          }
        } catch (inspectionError) {
          if (inspectionError instanceof DOMException && inspectionError.name === "AbortError") return;
          inspectionState = "error";
          inspectionMessage = inspectionError instanceof Error
            ? inspectionError.message
            : "Media inspection failed.";
        }

        if (generation !== generationRef.current) return;
        const asset: AssetRecord = {
          id: assetId,
          file,
          name: file.name,
          size: file.size,
          mimeType: file.type || "unknown",
          kind,
          metadata,
          inspectionState,
          inspectionMessage,
          deepQuality: null,
        };
        setAssets((current) => [...current, asset]);
        setProgress({
          active: true,
          processed: index + 1,
          total: incoming.length,
          currentFile: incoming[index + 1]?.name ?? null,
          loadedBytes: 0,
          totalBytes: incoming[index + 1]?.size ?? 0,
        });
      }
    } finally {
      if (generation === generationRef.current) {
        busyRef.current = false;
        setProgress(IDLE_PROGRESS);
      }
    }
  }, [assets.length]);

  const runDeepQuality = useCallback(async (assetId: string): Promise<void> => {
    if (deepScanBusyRef.current || busyRef.current) {
      setError("Finish the current inspection before starting another deep media scan.");
      return;
    }
    const asset = assets.find((candidate) => candidate.id === assetId);
    if (!asset || (asset.kind !== "audio" && asset.kind !== "video")) return;

    const controller = new AbortController();
    deepScanAbortRef.current = controller;
    deepScanBusyRef.current = true;
    setDeepScanningAssetId(assetId);
    setError(null);

    try {
      const result = asset.kind === "audio"
        ? await scanAudioDeep(asset.file, controller.signal, asset.metadata.durationSeconds, asset.metadata.sampleRateHz, asset.metadata.audioChannels)
        : await scanVideoDeep(asset.file, controller.signal);
      setAssets((current) => current.map((candidate) =>
        candidate.id === assetId ? { ...candidate, deepQuality: result } : candidate,
      ));
    } catch (scanError) {
      if (!(scanError instanceof DOMException && scanError.name === "AbortError")) {
        const message = scanError instanceof Error ? scanError.message : "Deep media scan failed.";
        const errorResult = asset.kind === "audio"
          ? {
              kind: "audio" as const,
              status: "error" as const,
              method: "BS.1770-style K-weighted gated estimate (browser implementation)" as const,
              integratedLufs: null,
              maxMomentaryLufs: null,
              maxShortTermLufs: null,
              samplePeakDbfs: null,
              clippedSampleCount: 0,
              clippedSampleFraction: 0,
              silentDurationSeconds: 0,
              analysedDurationSeconds: 0,
              sampleRateHz: null,
              channels: null,
              message,
            }
          : {
              kind: "video" as const,
              status: "error" as const,
              method: "Browser-decoded sampled-frame analysis" as const,
              sampledFrames: 0,
              sampleIntervalSeconds: null,
              blackRanges: [],
              repeatedRanges: [],
              analysedDurationSeconds: null,
              message,
            };
        setAssets((current) => current.map((candidate) =>
          candidate.id === assetId ? { ...candidate, deepQuality: errorResult } : candidate,
        ));
      }
    } finally {
      if (deepScanAbortRef.current === controller) deepScanAbortRef.current = null;
      deepScanBusyRef.current = false;
      setDeepScanningAssetId(null);
    }
  }, [assets]);

  const clearFiles = useCallback(() => {
    deepScanAbortRef.current?.abort();
    deepScanAbortRef.current = null;
    deepScanBusyRef.current = false;
    setDeepScanningAssetId(null);
    generationRef.current += 1;
    busyRef.current = false;
    inspectorRef.current?.dispose();
    inspectorRef.current = new MediaInspector();
    setAssets([]);
    setAssignments({});
    setProgress(IDLE_PROGRESS);
    setError(null);
  }, []);

  const cancelInspection = useCallback(() => {
    if (!busyRef.current) return;

    generationRef.current += 1;
    busyRef.current = false;
    inspectorRef.current?.dispose("Inspection cancelled by the user.");
    inspectorRef.current = new MediaInspector();
    setProgress(IDLE_PROGRESS);
    setError("Inspection cancelled. Files inspected before cancellation remain in the package.");
  }, []);

  const removeAsset = useCallback((assetId: string) => {
    if (deepScanningAssetId === assetId) {
      deepScanAbortRef.current?.abort();
      deepScanAbortRef.current = null;
      deepScanBusyRef.current = false;
      setDeepScanningAssetId(null);
    }
    setAssets((current) => current.filter((asset) => asset.id !== assetId));
    setAssignments((current) => {
      const next = { ...current };
      delete next[assetId];
      return next;
    });
  }, [deepScanningAssetId]);

  const assignAsset = useCallback((assetId: string, slotId: string) => {
    setAssignments((current) => {
      const next = { ...current };
      if (slotId) next[assetId] = slotId;
      else delete next[assetId];
      return next;
    });
  }, []);

  const setCampaignName = useCallback((name: string) => {
    setManifest((current) => ({ ...current, name: name.slice(0, 140) }));
  }, []);

  const updateSlot = useCallback((slotId: string, patch: Partial<DeliverableSlot>) => {
    setManifest((current) => ({
      ...current,
      slots: current.slots.map((slot) => slot.id === slotId ? { ...slot, ...patch } : slot),
    }));
  }, []);

  const addSlot = useCallback((kind: MediaKind = "video") => {
    setManifest((current) => {
      if (current.slots.length >= 100) {
        setError("A campaign can contain at most 100 deliverable slots.");
        return current;
      }
      return { ...current, slots: [...current.slots, createSlot(kind)] };
    });
  }, []);

  const removeSlot = useCallback((slotId: string) => {
    setManifest((current) => ({
      ...current,
      slots: current.slots.filter((slot) => slot.id !== slotId),
    }));
    setAssignments((current) => {
      const next = { ...current };
      for (const [assetId, assignedSlotId] of Object.entries(next)) {
        if (assignedSlotId === slotId) delete next[assetId];
      }
      return next;
    });
  }, []);

  const importManifest = useCallback(async (file: File): Promise<boolean> => {
    const result = await readManifestFile(file);
    if (!result.ok) {
      setError(result.issues.map((issue) => issue.path + ": " + issue.message).join("\n"));
      return false;
    }

    setManifest(result.value);
    setAssignments({});
    setError(null);
    return true;
  }, []);

  const loadManifest = useCallback((input: unknown): boolean => {
    if (busyRef.current) {
      setError("Finish or cancel media inspection before loading another campaign brief.");
      return false;
    }

    const result = validateManifest(input);
    if (!result.ok) {
      setError(result.issues.map((issue) => issue.path + ": " + issue.message).join("\n"));
      return false;
    }

    generationRef.current += 1;
    setAssets([]);
    setAssignments({});
    setProgress(IDLE_PROGRESS);
    setManifest(result.value);
    setError(null);
    return true;
  }, []);

  const clearError = useCallback(() => setError(null), []);
  const loadSample = useCallback(() => {
    setManifest(createSampleManifest());
    setAssignments({});
    setError(null);
  }, []);

  return {
    manifest,
    assets,
    assignments,
    progress,
    error,
    audit,
    matchSuggestions,
    deepScanningAssetId,
    runDeepQuality,
    addFiles,
    clearFiles,
    cancelInspection,
    removeAsset,
    assignAsset,
    setCampaignName,
    updateSlot,
    addSlot,
    removeSlot,
    importManifest,
    loadManifest,
    clearError,
    loadSample,
  };
}