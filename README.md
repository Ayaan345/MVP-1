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

The product remains a high-risk market hypothesis and has no validated paying users. Supabase email/password authentication and per-user campaign-brief persistence are implemented. Password recovery is included in the deployed application, but email delivery still requires Supabase production Site URL/redirect allow-list and SMTP configuration plus live inbox tests. The 60-day validation release is merged and deployed to Vercel production at commit `a09565e`; shared team workspaces, subscriptions/billing and payment enforcement remain deferred. Shared team workspaces, subscription billing and payment enforcement are deliberately deferred.


## Validation and market testing

This is a narrow, local-first campaign handoff utility. The interview script, trial timing protocol, visible one-campaign pilot price and go/pivot/kill thresholds are in [the 60-day validation plan](docs/60-DAY-VALIDATION-PLAN.md). A transparent one-page pilot offer is at [`/offer.html`](public/offer.html). Shared workspaces, billing, creator management and broad media-QC expansion are deliberately deferred until repeat usage and paid pilots justify them.


## Public pages

- [Pricing](public/pricing.html) — one-campaign pilot price test and future plan status.
- [Terms of Service](public/terms.html)
- [Privacy Policy](public/privacy.html)
- [Refund Policy](public/refunds.html)
- [Legal launch review](docs/LEGAL-LAUNCH-REVIEW.md) — required provider identity/contact, data-retention and counsel-review blockers before accepting payment.


## Optional Drive and Dropbox file sources

Google Drive Picker and Dropbox Chooser are supported as optional browser-side source connectors. They require app credentials configured as `VITE_GOOGLE_PICKER_API_KEY`, `VITE_GOOGLE_OAUTH_CLIENT_ID`, `VITE_GOOGLE_APP_ID`, and `VITE_DROPBOX_APP_KEY`. These are public browser identifiers/keys, not secrets; restrict them to the production origin and the intended APIs in each provider console. Google access uses the narrow `drive.file` scope. Selected bytes are fetched directly into the browser and processed with the same local inspection code. No media is proxied through ReelManifest. See the provider setup notes in `docs/HUMAN_TASKS.md`.
