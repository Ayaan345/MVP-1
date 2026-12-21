import { useState } from "react";
import { MAX_ASSET_FILE_BYTES } from "../../domain/intake";

interface CloudFileConnectorsProps {
  readonly disabled: boolean;
  readonly onFiles: (files: readonly File[]) => Promise<void>;
}

interface GooglePickerDocument {
  readonly id: string;
  readonly name: string;
  readonly mimeType?: string;
  readonly sizeBytes?: string;
}

interface GooglePickerResponse {
  readonly action: string;
  readonly docs?: readonly GooglePickerDocument[];
}

interface GoogleTokenResponse {
  readonly access_token?: string;
  readonly error?: string;
}

interface GoogleTokenClient {
  callback: (response: GoogleTokenResponse) => void;
  requestAccessToken: (options?: { prompt?: string; scope?: string }) => void;
}

interface GooglePickerBuilder {
  addView: (view: unknown) => GooglePickerBuilder;
  enableFeature: (feature: unknown) => GooglePickerBuilder;
  setOAuthToken: (token: string) => GooglePickerBuilder;
  setDeveloperKey: (key: string) => GooglePickerBuilder;
  setAppId: (appId: string) => GooglePickerBuilder;
  setMimeTypes: (mimeTypes: string) => GooglePickerBuilder;
  setCallback: (callback: (response: GooglePickerResponse) => void) => GooglePickerBuilder;
  build: () => { setVisible: (visible: boolean) => void };
}

interface GoogleGlobal {
  readonly picker: {
    readonly PickerBuilder: new () => GooglePickerBuilder;
    readonly ViewId: { readonly DOCS: unknown };
    readonly Action: { readonly PICKED: string; readonly CANCEL: string };
    readonly Feature: { readonly MULTISELECT_ENABLED: unknown };
  };
  readonly accounts: {
    readonly oauth2: {
      initTokenClient: (config: {
        client_id: string;
        scope: string;
        callback: (response: GoogleTokenResponse) => void;
      }) => GoogleTokenClient;
    };
  };
}

interface GapiGlobal {
  load: (api: string, options: { callback: () => void; onerror?: () => void; timeout?: number }) => void;
}

interface DropboxFile {
  readonly name: string;
  readonly link: string;
  readonly bytes?: number;
}

interface DropboxChooserOptions {
  readonly success: (files: readonly DropboxFile[]) => void;
  readonly cancel?: () => void;
  readonly linkType: "direct" | "preview";
  readonly multiselect: boolean;
  readonly extensions: readonly string[];
  readonly sizeLimit?: number;
}

interface DropboxGlobal {
  choose: (options: DropboxChooserOptions) => void;
}

declare global {
  interface Window {
    google?: GoogleGlobal;
    gapi?: GapiGlobal;
    Dropbox?: DropboxGlobal;
  }

  interface ImportMetaEnv {
    readonly VITE_GOOGLE_PICKER_API_KEY?: string;
    readonly VITE_GOOGLE_OAUTH_CLIENT_ID?: string;
    readonly VITE_GOOGLE_APP_ID?: string;
    readonly VITE_DROPBOX_APP_KEY?: string;
  }
}

const GOOGLE_API_KEY = import.meta.env.VITE_GOOGLE_PICKER_API_KEY?.trim() ?? "";
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_OAUTH_CLIENT_ID?.trim() ?? "";
const GOOGLE_APP_ID = import.meta.env.VITE_GOOGLE_APP_ID?.trim() ?? "";
const DROPBOX_APP_KEY = import.meta.env.VITE_DROPBOX_APP_KEY?.trim() ?? "";

const MAX_REMOTE_IMPORT_BYTES = Math.min(MAX_ASSET_FILE_BYTES, 512 * 1024 * 1024);
const MEDIA_EXTENSIONS = [
  ".mp4", ".mov", ".m4v", ".webm", ".mkv", ".avi", ".mp3", ".wav", ".m4a",
  ".aac", ".flac", ".ogg", ".opus", ".png", ".jpg", ".jpeg", ".webp", ".gif",
  ".srt", ".vtt", ".txt",
] as const;

let googleApiScript: Promise<void> | null = null;
let googlePickerScript: Promise<void> | null = null;
let dropboxScript: Promise<void> | null = null;

function loadScript(id: string, src: string): Promise<void> {
  const existing = document.getElementById(id) as HTMLScriptElement | null;
  if (existing?.dataset.loaded === "true") return Promise.resolve();

  if (existing) {
    return new Promise((resolve, reject) => {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("Could not load the cloud file picker.")), { once: true });
    });
  }

  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.id = id;
    script.src = src;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      script.dataset.loaded = "true";
      resolve();
    };
    script.onerror = () => {
      script.remove();
      reject(new Error("Could not load the cloud file picker. Check the browser connection and content-security policy."));
    };
    document.head.append(script);
  });
}

async function loadGooglePicker(): Promise<void> {
  googleApiScript ??= loadScript("reelmanifest-google-api", "https://apis.google.com/js/api.js");
  googlePickerScript ??= loadScript("reelmanifest-google-identity", "https://accounts.google.com/gsi/client");
  await Promise.all([googleApiScript, googlePickerScript]);

  if (!window.gapi) throw new Error("Google API loader did not initialise.");
  await new Promise<void>((resolve, reject) => {
    window.gapi?.load("picker", {
      callback: resolve,
      onerror: () => reject(new Error("Google Picker could not initialise.")),
      timeout: 15_000,
    });
  });

  if (!window.google?.picker || !window.google.accounts?.oauth2) {
    throw new Error("Google Picker or Google Identity Services is unavailable.");
  }
}

function requestGoogleAccessToken(): Promise<string> {
  const oauth = window.google?.accounts.oauth2;
  if (!oauth) return Promise.reject(new Error("Google Identity Services is unavailable."));

  return new Promise((resolve, reject) => {
    const tokenClient = oauth.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: "https://www.googleapis.com/auth/drive.file",
      callback: (response) => {
        if (response.error || !response.access_token) {
          reject(new Error("Google Drive access was not authorised."));
          return;
        }
        resolve(response.access_token);
      },
    });
    tokenClient.requestAccessToken({ prompt: "consent" });
  });
}

async function fetchGoogleDriveFile(document: GooglePickerDocument, accessToken: string): Promise<File> {
  const declaredSize = Number(document.sizeBytes ?? 0);
  if (Number.isFinite(declaredSize) && declaredSize > MAX_REMOTE_IMPORT_BYTES) {
    throw new Error(document.name + " is larger than the 512 MiB cloud-import safety limit.");
  }

  const response = await fetch(
    "https://www.googleapis.com/drive/v3/files/" + encodeURIComponent(document.id) + "?alt=media",
    { headers: { Authorization: "Bearer " + accessToken } },
  );
  if (!response.ok) {
    throw new Error("Google Drive could not download " + document.name + " (HTTP " + response.status + ").");
  }

  const contentLength = Number(response.headers.get("content-length") ?? declaredSize);
  if (Number.isFinite(contentLength) && contentLength > MAX_REMOTE_IMPORT_BYTES) {
    throw new Error(document.name + " is larger than the 512 MiB cloud-import safety limit.");
  }

  const blob = await response.blob();
  if (blob.size > MAX_REMOTE_IMPORT_BYTES) {
    throw new Error(document.name + " is larger than the 512 MiB cloud-import safety limit.");
  }
  return new File([blob], document.name, { type: document.mimeType || blob.type || "application/octet-stream", lastModified: Date.now() });
}

async function selectGoogleDriveFiles(): Promise<File[]> {
  if (!GOOGLE_API_KEY || !GOOGLE_CLIENT_ID || !GOOGLE_APP_ID) {
    throw new Error("Google Drive is not configured yet. Add the Google Picker API key, OAuth client ID and Google Cloud project number to the Vercel environment.");
  }

  await loadGooglePicker();
  const token = await requestGoogleAccessToken();
  const picker = window.google?.picker;
  if (!picker) throw new Error("Google Picker is unavailable.");

  const documents = await new Promise<readonly GooglePickerDocument[]>((resolve, reject) => {
    const builder = new picker.PickerBuilder()
      .addView(picker.ViewId.DOCS)
      .enableFeature(picker.Feature.MULTISELECT_ENABLED)
      .setOAuthToken(token)
      .setDeveloperKey(GOOGLE_API_KEY)
      .setAppId(GOOGLE_APP_ID)
      .setMimeTypes("video/*,image/*,audio/*,text/plain")
      .setCallback((response) => {
        if (response.action === picker.Action.CANCEL) {
          resolve([]);
        } else if (response.action === picker.Action.PICKED) {
          resolve(response.docs ?? []);
        }
      });
    builder.build().setVisible(true);
  });

  const files: File[] = [];
  const errors: string[] = [];
  for (const document of documents) {
    try {
      files.push(await fetchGoogleDriveFile(document, token));
    } catch (error) {
      errors.push(error instanceof Error ? error.message : "Google Drive import failed.");
    }
  }

  if (files.length === 0 && errors.length > 0) throw new Error(errors.join(" "));
  if (errors.length > 0) throw new Error(files.length + " file(s) imported; " + errors.join(" "));
  return files;
}

async function loadDropboxChooser(): Promise<void> {
  if (!DROPBOX_APP_KEY) throw new Error("Dropbox is not configured yet. Add VITE_DROPBOX_APP_KEY to the Vercel environment.");
  dropboxScript ??= loadScript(
    "reelmanifest-dropbox-chooser",
    "https://www.dropbox.com/static/api/2/dropins.js?no_redirect=1",
  );
  await dropboxScript;
  if (!window.Dropbox) throw new Error("Dropbox Chooser did not initialise.");
}

async function fetchDropboxFile(file: DropboxFile): Promise<File> {
  const url = new URL(file.link);
  if (url.protocol !== "https:" || !(url.hostname === "dropboxusercontent.com" || url.hostname.endsWith(".dropboxusercontent.com"))) {
    throw new Error("Dropbox returned an unexpected file host.");
  }
  if (typeof file.bytes === "number" && file.bytes > MAX_REMOTE_IMPORT_BYTES) {
    throw new Error(file.name + " is larger than the 512 MiB cloud-import safety limit.");
  }

  const response = await fetch(file.link);
  if (!response.ok) throw new Error("Dropbox could not download " + file.name + " (HTTP " + response.status + ").");
  const contentLength = Number(response.headers.get("content-length") ?? file.bytes ?? 0);
  if (Number.isFinite(contentLength) && contentLength > MAX_REMOTE_IMPORT_BYTES) {
    throw new Error(file.name + " is larger than the 512 MiB cloud-import safety limit.");
  }

  const blob = await response.blob();
  if (blob.size > MAX_REMOTE_IMPORT_BYTES) {
    throw new Error(file.name + " is larger than the 512 MiB cloud-import safety limit.");
  }
  return new File([blob], file.name, { type: blob.type || "application/octet-stream", lastModified: Date.now() });
}

async function selectDropboxFiles(): Promise<File[]> {
  await loadDropboxChooser();
  return new Promise((resolve, reject) => {
    window.Dropbox?.choose({
      linkType: "direct",
      multiselect: true,
      extensions: [...MEDIA_EXTENSIONS],
      sizeLimit: MAX_REMOTE_IMPORT_BYTES,
      success: (selected) => {
        void Promise.all(selected.map(fetchDropboxFile))
          .then(resolve)
          .catch((error: unknown) => reject(error instanceof Error ? error : new Error("Dropbox import failed.")));
      },
      cancel: () => resolve([]),
    });
  });
}

export function CloudFileConnectors(props: CloudFileConnectorsProps) {
  const [busy, setBusy] = useState<"drive" | "dropbox" | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function importFrom(source: "drive" | "dropbox"): Promise<void> {
    if (props.disabled || busy) return;
    setBusy(source);
    setNotice(null);
    setError(null);
    try {
      const files = source === "drive" ? await selectGoogleDriveFiles() : await selectDropboxFiles();
      if (files.length === 0) {
        setNotice("No files selected.");
        return;
      }
      await props.onFiles(files);
      setNotice(files.length + " file(s) added to the local inspection queue.");
    } catch (importError) {
      setError(importError instanceof Error ? importError.message : "Cloud file import failed.");
    } finally {
      setBusy(null);
    }
  }

  const googleConfigured = GOOGLE_API_KEY.length > 0 && GOOGLE_CLIENT_ID.length > 0 && GOOGLE_APP_ID.length > 0;
  const dropboxConfigured = DROPBOX_APP_KEY.length > 0;

  return (
    <section className="cloud-file-connectors" aria-labelledby="cloud-connectors-title">
      <div>
        <span className="section-index">OPTIONAL / SOURCE CONNECTORS</span>
        <h3 id="cloud-connectors-title">Bring files from a cloud drive</h3>
        <p>Choose exact files from your own Drive or Dropbox. The browser fetches them directly into the local inspection queue; ReelManifest does not proxy or store your media.</p>
      </div>
      <div className="cloud-file-actions">
        <button className="button button-subtle" type="button" disabled={props.disabled || busy !== null || !googleConfigured}
          onClick={() => void importFrom("drive")}>
          {busy === "drive" ? "Opening Google Drive…" : "Choose from Google Drive"}
        </button>
        <button className="button button-subtle" type="button" disabled={props.disabled || busy !== null || !dropboxConfigured}
          onClick={() => void importFrom("dropbox")}>
          {busy === "dropbox" ? "Opening Dropbox…" : "Choose from Dropbox"}
        </button>
      </div>
      {(!googleConfigured || !dropboxConfigured) && (
        <p className="cloud-connector-hint">
          {!googleConfigured && "Google Drive needs its Picker API key, OAuth client ID and project number. "}
          {!dropboxConfigured && "Dropbox needs a Chooser app key. "}
          Local file selection remains available.
        </p>
      )}
      {notice && <p className="cloud-connector-feedback" role="status">{notice}</p>}
      {error && <p className="cloud-connector-feedback is-error" role="alert">{error}</p>}
    </section>
  );
}
