import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EMPTY_METADATA, type MediaMetadata } from "../../src/domain/types";
import { MediaInspector } from "../../src/infrastructure/media/MediaInspector";
import type { InspectMediaRequest, MediaWorkerResponse } from "../../src/infrastructure/media/protocol";

class StubWorker {
  static instances: StubWorker[] = [];

  onmessage: ((event: MessageEvent<MediaWorkerResponse>) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  onmessageerror: ((event: MessageEvent) => void) | null = null;
  readonly postedMessages: unknown[] = [];
  terminated = false;

  constructor() {
    StubWorker.instances.push(this);
  }

  postMessage(message: unknown): void {
    this.postedMessages.push(message);
  }

  terminate(): void {
    this.terminated = true;
  }

  send(message: MediaWorkerResponse): void {
    this.onmessage?.({ data: message } as MessageEvent<MediaWorkerResponse>);
  }
}

function createVideoFile(): File {
  return new File(["fixture"], "clip.mp4", { type: "video/mp4" });
}

const MEASURED_METADATA: MediaMetadata = {
  ...EMPTY_METADATA,
  containerFormat: "MPEG-4",
  videoCodec: "avc1",
  width: 160,
  height: 90,
  durationSeconds: 1,
  frameRate: 24,
};

beforeEach(() => {
  StubWorker.instances = [];
  vi.stubGlobal("Worker", StubWorker as unknown as typeof Worker);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("MediaInspector worker lifecycle", () => {
  it("reports chunk progress and resolves parsed metadata", async () => {
    const inspector = new MediaInspector();
    const progress: Array<{ loadedBytes: number; totalBytes: number }> = [];
    const pending = inspector.inspect(createVideoFile(), "video", (loadedBytes, totalBytes) => {
      progress.push({ loadedBytes, totalBytes });
    });

    const worker = StubWorker.instances[0];
    if (!worker) throw new Error("Expected a MediaInfo worker instance.");
    const request = worker.postedMessages[0] as InspectMediaRequest;
    expect(request.type).toBe("INSPECT");

    worker.send({
      type: "PROGRESS",
      requestId: request.requestId,
      loadedBytes: 4,
      totalBytes: 8,
    });
    expect(progress).toEqual([{ loadedBytes: 4, totalBytes: 8 }]);

    worker.send({
      type: "SUCCESS",
      requestId: request.requestId,
      metadata: MEASURED_METADATA,
    });
    await expect(pending).resolves.toEqual(MEASURED_METADATA);
    inspector.dispose();
  });

  it("rejects pending work with AbortError and terminates the worker on disposal", async () => {
    const inspector = new MediaInspector();
    const pending = inspector.inspect(createVideoFile(), "video");
    const worker = StubWorker.instances[0];
    if (!worker) throw new Error("Expected a MediaInfo worker instance.");

    inspector.dispose("Cancelled in test.");
    await expect(pending).rejects.toMatchObject({ name: "AbortError" });
    expect(worker.terminated).toBe(true);
  });

  it("times out stalled inspection, terminates the worker and can recover on the next file", async () => {
    vi.useFakeTimers();
    const inspector = new MediaInspector();
    const first = inspector.inspect(createVideoFile(), "video");
    const firstWorker = StubWorker.instances[0];
    if (!firstWorker) throw new Error("Expected the first MediaInfo worker instance.");

    const timeoutAssertion = expect(first).rejects.toThrow("exceeded 5 minutes");
    await vi.advanceTimersByTimeAsync(5 * 60 * 1000);
    await timeoutAssertion;
    expect(firstWorker.terminated).toBe(true);

    const second = inspector.inspect(createVideoFile(), "video");
    const secondWorker = StubWorker.instances[1];
    if (!secondWorker) throw new Error("Expected a replacement MediaInfo worker instance.");
    const secondRequest = secondWorker.postedMessages[0] as InspectMediaRequest;
    secondWorker.send({
      type: "SUCCESS",
      requestId: secondRequest.requestId,
      metadata: MEASURED_METADATA,
    });

    await expect(second).resolves.toEqual(MEASURED_METADATA);
    inspector.dispose();
  });

  it("rejects parser errors without leaving a pending request", async () => {
    const inspector = new MediaInspector();
    const pending = inspector.inspect(createVideoFile(), "video");
    const worker = StubWorker.instances[0];
    if (!worker) throw new Error("Expected a MediaInfo worker instance.");
    const request = worker.postedMessages[0] as InspectMediaRequest;

    worker.send({
      type: "ERROR",
      requestId: request.requestId,
      message: "Unsupported container metadata.",
    });
    await expect(pending).rejects.toThrow("Unsupported container metadata.");
    inspector.dispose();
  });
});
