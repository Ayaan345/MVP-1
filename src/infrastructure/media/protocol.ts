import type { MediaKind, MediaMetadata } from "../../domain/types";

export interface InspectMediaRequest {
  readonly type: "INSPECT";
  readonly requestId: string;
  readonly file: File;
  readonly kind: MediaKind;
}

export type MediaWorkerResponse =
  | {
      readonly type: "PROGRESS";
      readonly requestId: string;
      readonly loadedBytes: number;
      readonly totalBytes: number;
    }
  | {
      readonly type: "SUCCESS";
      readonly requestId: string;
      readonly metadata: MediaMetadata;
    }
  | {
      readonly type: "ERROR";
      readonly requestId: string;
      readonly message: string;
    };