# Architecture

## Application shape

ReelManifest is a React + TypeScript application built and served with Vite. The root HTML file contains only the mount point and the module entry. Product behavior is split into pure domain modules, UI components, and an isolated media-inspection service.

```text
React App
  ├─ ManifestEditor ── typed CampaignManifest
  ├─ DropZone ──────── local FileList
  ├─ AssetTable ────── user-confirmed asset → slot assignments
  ├─ CloudWorkspace ── Supabase Auth + owner-scoped campaign manifests
  └─ AuditReport ───── pure audit result → CSV / HTML
                         ▲
              domain/audit.ts
                         ▲
           CampaignManifest + AssetRecord[]
                         ▲
              MediaInspector client
                         │ structured messages
             Web Worker (MediaInfo WASM)
                         │ asynchronous File.slice chunks
                  user-selected File
```

## Layers

- `src/domain/`: stable types, manifest validation, media-kind inference, deterministic rules and report serialization. These modules do not depend on React.
- `src/app/`: React components and project state. User edits never mutate domain objects in place.
- `src/infrastructure/media/`: Web Worker protocol, long-lived MediaInfo instance and worker client. Media decoding/parsing does not run on the UI thread.
- `src/infrastructure/supabase/`: typed Supabase browser client and schema types. Only the publishable key is included in the client bundle; ownership is enforced by Postgres RLS.
- `src/styles/`: design tokens and responsive layout.
- `tests/domain/`: deterministic tests for manifest, audit and report logic.
- `tests/e2e/`: browser-level journeys.
- `scripts/`: prepare the MediaInfo WebAssembly asset for local dev and builds.

## Media inspection and responsiveness

The browser transfers a selected File object to a dedicated Web Worker. The worker creates one MediaInfo WebAssembly instance and keeps it for subsequent inspection jobs. It calls `analyzeData` with asynchronous `File.slice(offset, offset + chunkSize).arrayBuffer()` reads, returning `Uint8Array` chunks. A single queue prevents concurrent MediaInfo calls against one worker instance. Progress messages are request-scoped and the React UI remains responsive.

The main thread stores metadata and the original File reference in memory only. It does not read the entire video into one ArrayBuffer or upload file bytes. Worker failure rejects pending requests. Users can cancel an active batch: the worker is terminated, the in-flight file and remaining batch are discarded, completed assets and assignments remain, and the progress state is reset. Clearing the package separately removes all assets and assignments.

## Data model

- `CampaignManifest`: versioned campaign name, ID, creation timestamp and bounded set of slots.
- `DeliverableSlot`: expected media kind/count and optional ratio, dimensions, duration, codec, bit-rate and frame-rate constraints.
- `AssetRecord`: local File reference, inferred media kind, technical metadata and inspection state.
- `AuditResult`: deterministic findings grouped by deliverable slot with blocked/review/ready status.
- `campaign_manifests`: optional cloud record containing only a campaign name and validated `CampaignManifest`, owned by one authenticated user.

Every assignment is explicit. No filename heuristic silently marks a required deliverable complete.

## Trust and privacy boundaries

- JSON manifests, user-supplied filenames, MIME hints and media bytes are untrusted.
- The manifest validator bounds file size, slot count, string lengths and numeric constraints before state changes.
- UI text is rendered through React's escaped text rendering, never as raw HTML.
- CSV cells that begin with spreadsheet formula characters are prefixed to reduce formula execution on open.
- Exported HTML escapes every user-controlled text value.
- Media inspection runs in a browser Worker/WebAssembly sandbox; it is not malware scanning.
- Selected media bytes, filenames, extracted media metadata, assignments and audit reports remain in browser memory; no media upload/storage path exists.
- When users explicitly sign in and save, only the campaign name and versioned manifest are sent to Supabase. RLS select/insert/update/delete policies enforce `auth.uid() = owner_id`; the table denies `anon` access and uses a publishable browser key.
- This is individual account ownership, not organization/team tenancy. No subscription billing, Stripe integration, telemetry, third-party analytics or remote AI endpoint is implemented.
- Exported reports contain customer project names and filenames; the user controls storage and sharing.

## Performance characteristics and limits

- Media file reads are chunked and happen off the main thread.
- MediaInfo is retained and reused rather than re-instantiated for every file.
- Inspection is sequential in the current UI, intentionally limiting memory pressure and avoiding concurrent use of one parser instance.
- Intake is atomic and bounded to 500 files, 2 GiB per file and 10 GiB per campaign. These are hard browser-side guardrails, not a claim that every device can comfortably process the maximum.
- WebAssembly loading adds a separate binary download. Cold-start time, supported codecs, malformed-file behavior and very large-file memory ceilings require measured browser tests.
- Worker parsing does not guarantee that every container/codec exposes every field. Missing metadata remains unverified.

## Build and verification

Vite builds the client bundle. TypeScript is checked separately because Vite transpiles TypeScript but does not perform complete type checking. Vitest covers domain rules; Playwright is configured for Chromium, Firefox and WebKit. GitHub Actions runs the checks on pushes and pull requests.

## Deployment boundary

- `vercel.json` defines the production Vite build, static output directory, and same-origin security headers.
- A Vercel Git connection is required to create and retain the public deployment; project import and production URL have not yet been verified.
- The current application remains local-first for all media processing. Optional account authentication and owner-scoped campaign-manifest storage are implemented; team workspaces, subscription billing, production email/SMTP setup and analytics are not.
