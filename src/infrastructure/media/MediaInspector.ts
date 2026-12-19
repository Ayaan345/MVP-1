import { EMPTY_METADATA, createId, type MediaKind, type MediaMetadata } from "../../domain/types";
import type { InspectMediaRequest, MediaWorkerResponse } from "./protocol";

interface PendingRequest {
  readonly resolve: (metadata: MediaMetadata) => void;
  readonly reject: (error: Error) => void;
  readonly onProgress?: (loadedBytes: number, totalBytes: number) => void;
  readonly timer: ReturnType<typeof setTimeout>;
}

export class MediaInspector {
  private worker: Worker | null = null;
  private readonly pending = new Map<string, PendingRequest>();

  inspect(
    file: File,
    kind: MediaKind,
    onProgress?: (loadedBytes: number, totalBytes: number) => void,
  ): Promise<MediaMetadata> {
    if (kind === "caption" || kind === "other") return Promise.resolve(EMPTY_METADATA);

    return new Promise((resolve, reject) => {
      const worker = this.getWorker();
      const requestId = createId();
      const timer = setTimeout(() => {
        this.failAll(new Error("Media inspection exceeded 5 minutes. The file may be damaged or unsupported."));
      }, 5 * 60 * 1000);
      const request: PendingRequest = onProgress
        ? { resolve, reject, onProgress, timer }
        : { resolve, reject, timer };

      this.pending.set(requestId, request);
      const message: InspectMediaRequest = { type: "INSPECT", requestId, file, kind };

      try {
        worker.postMessage(message);
      } catch (error) {
        this.pending.delete(requestId);
        clearTimeout(timer);
        reject(error instanceof Error ? error : new Error("Could not send file to the metadata worker."));
      }
    });
  }

  dispose(reason = "Media inspection cancelled."): void {
    this.worker?.terminate();
    this.worker = null;
    for (const request of this.pending.values()) {
      clearTimeout(request.timer);
      request.reject(new DOMException(reason, "AbortError"));
    }
    this.pending.clear();
  }

  private getWorker(): Worker {
    if (this.worker) return this.worker;

    const worker = new Worker(
      new URL("./media.worker.ts", import.meta.url),
      { type: "module", name: "reelmanifest-media-inspector" },
    );

    worker.onmessage = (event: MessageEvent<MediaWorkerResponse>) => {
      const message = event.data;
      const request = this.pending.get(message.requestId);
      if (!request) return;

      if (message.type === "PROGRESS") {
        request.onProgress?.(message.loadedBytes, message.totalBytes);
        return;
      }

      this.pending.delete(message.requestId);
      clearTimeout(request.timer);
      if (message.type === "SUCCESS") request.resolve(message.metadata);
      else request.reject(new Error(message.message));
    };

    worker.onerror = (event) => {
      event.preventDefault();
      this.failAll(new Error(event.message || "Media inspection worker crashed."));
    };

    worker.onmessageerror = () => {
      this.failAll(new Error("Could not deserialize a media worker response."));
    };

    this.worker = worker;
    return worker;
  }

  private failAll(error: Error): void {
    for (const request of this.pending.values()) {
      clearTimeout(request.timer);
      request.reject(error);
    }
    this.pending.clear();
    this.worker?.terminate();
    this.worker = null;
  }
}