# ReelManifest

**A local-first UGC campaign delivery audit.** Reconcile creator-delivered files against a campaign brief, inspect technical media properties, and produce a clear handoff report.

The application is a React + TypeScript product, not a single-page HTML prototype. The root `index.html` is only the Vite entry shell; application code is split across domain, UI, and media-inspection modules.

## Run locally

Requirements: Node.js 22.12 or later and npm. Browser tests additionally require FFmpeg with `libx264`, `libvpx-vp9` and `libmp3lame`, plus `ffprobe`, on PATH. FFmpeg is test-only; the app does not invoke it at runtime.

```bash
npm ci
npm run dev
```

Open the local URL printed by Vite. The dev command copies MediaInfo's WebAssembly binary into the local public asset directory before starting the server.

## Development checks

```bash
npm run typecheck
npm test
npm run build
npm run test:e2e
```

- **Typecheck:** strict TypeScript, including exact optional-property and unchecked-index checks.
- **Unit tests:** manifest validation and round trips, deterministic audit, filename-matching and slot-readiness rules, report escaping and spreadsheet-formula safety, plus MediaInfo Worker progress, cancellation, timeout and recovery.
- **Build:** typecheck first, then an optimized Vite production build.
- **E2E:** 16 Playwright journeys in Chromium, Firefox and WebKit, including human-confirmed filename suggestions, H.264 MP4/MOV, VP9 WebM, MP3 audio, privacy/network checks, manifest export/import, a 500-file inventory, 501-file rejection, keyboard navigation and five responsive viewport widths.

## What the product does

1. Create a campaign brief or import a versioned JSON manifest.
2. Define required variants and measurable media constraints.
3. Select creator files locally.
4. Inspect supported files with MediaInfo compiled to WebAssembly inside a Web Worker. The worker reads file slices asynchronously; it does not send media bytes to a server.
5. Review deterministic file-to-slot suggestions based on filename terms and media kind. Suggestions are confidence-gated, ambiguous matches are suppressed, and each assignment requires explicit human acceptance; manual mapping remains available. Cancel an inspection batch without losing files that finished earlier. Intake is rejected atomically above 500 files, 2 GiB per file or 10 GiB for the campaign. The limits protect browser memory and parser time; they do not guarantee that a low-memory device can process the maximum package.
6. Compare measured metadata with the constraints, distinguish missing/blocked/review/ready slots, and export CSV/HTML findings with the same per-slot status.
7. Optionally create an account to save, update, reuse and delete campaign briefs in a private cloud vault. Loading a saved brief validates it and clears any current local file package.

Checks include media kind, container, video/audio codec, dimensions, duration, frame rate and bit rate where the parser exposes them. Match suggestions use only normalized filename terms and media kind; their score is a similarity score, not a probability. Unsupported or unreadable values are **unverified**, never passed. Duplicate candidates use normalized file name plus size and are not proof of identical content.

## Privacy boundary

Selected media files are passed to a local Web Worker for metadata inspection. Media bytes, filenames, extracted metadata, asset assignments and audit reports are never uploaded or saved to Supabase. When a user explicitly signs in and saves a brief, only the campaign name and validated delivery manifest are stored in Supabase; Postgres Row Level Security restricts each record to its owner. The browser uses a publishable key only, never a service-role key. There is no analytics, telemetry or remote AI API. Exported reports still contain filenames and campaign details, so treat them as confidential.

Browser-side parsing is not a malware scanner. Do not use this tool as a file-safety gateway. Creative quality, product claims, music licensing, usage rights and legal disclosures remain human reviews.


## Optional cloud vault

The cloud vault is optional; the local audit workflow still works without an account.

1. Create an account with an email address and password, then confirm the email if Supabase Auth requests it.
2. Sign in and define at least one deliverable slot.
3. Choose **Save as new brief** to store the campaign name and delivery specification.
4. Load a saved brief to reuse the specification, or update/delete it from the private list.

Loading a saved brief clears the current local file package after confirmation. Signing out clears the current local workspace so another account using the same browser tab cannot see it. Media bytes, filenames, extracted metadata, assignments and audit reports are never included in cloud saves.

For local development, add `http://localhost:5173` to the Supabase Auth redirect allow-list. Production Site URL and redirects must use the deployed Vercel origin. Configure production SMTP before enabling real customer signups.

## Project records

- [`docs/STATUS.md`](docs/STATUS.md) — progress and current blockers.
- [`docs/01-market-research.md`](docs/01-market-research.md) — evidence, alternatives and market risks.
- [`docs/02-product-spec.md`](docs/02-product-spec.md) — buyer, scope and validation criteria.
- [`docs/PRODUCT_DIRECTION.md`](docs/PRODUCT_DIRECTION.md) — positioning, competition, monetization hypotheses, roadmap and validation gates.
- [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) — Vercel import settings, production security/WASM smoke tests, rollback and remaining launch gates.
- [`docs/DECISIONS.md`](docs/DECISIONS.md) — decision history and reversal conditions.
- [`ARCHITECTURE.md`](ARCHITECTURE.md) — technical boundaries.
- [`RUNBOOK.md`](RUNBOOK.md) — local development and troubleshooting.
- [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) — direct dependency licensing.

## Scope boundaries

The product remains a high-risk market hypothesis and has no validated paying users. Supabase authentication and per-user campaign-brief persistence are implemented in the current development branch. A verified Vercel production deployment, team workspaces, subscription billing and payment enforcement are not yet available.
