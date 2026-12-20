# Runbook

## Requirements

- Node.js 22.12 or later.
- npm.
- A modern browser (Chromium, Firefox or WebKit-based Safari).
- FFmpeg with `libx264`, `libvpx-vp9`, `libmp3lame`, and `ffprobe` are required for the deterministic MP4, MOV, WebM and MP3 test fixtures. These tools are not needed to run the app.

## Install and start

```bash
npm ci
npm run dev
```

The dev script prepares the MediaInfo WebAssembly file from the installed package and then starts Vite. Open the local URL printed in the terminal.

## Verification

Run these commands before committing application changes:

```bash
npm run typecheck
npm test
npm run build
npm run test:e2e
```

The Playwright suite is configured to run in Chromium, Firefox and WebKit. Install browsers for a fresh machine with:

```bash
npx playwright install --with-deps
npm run fixtures:generate
```

The E2E suite generates and validates its own H.264 MP4, MOV remux, VP9 WebM and 48 kHz mono MP3 fixtures. The explicit command above is useful when inspecting them manually with ffprobe. FFmpeg and its encoders are test-only requirements and are not used by the running application.

## Current workflow smoke test

1. Open the app and load the example brief.
2. Add a small MP4/MOV, image and SRT/VTT file.
3. Confirm the metadata row updates as files finish inspection.
4. Verify a technical property that is available (dimensions, codec, duration, frame rate or bit rate).
5. Start a multi-file inspection and cancel it while a file is being parsed. Confirm the in-flight file is not added, while files completed before cancellation remain in the package.
6. Verify unavailable properties are shown as unverified, never passed.
7. Assign every file to a slot manually.
8. Run the audit and check missing, mismatched, unassigned and duplicate-candidate findings.
9. Export CSV and HTML. Inspect spreadsheet formula values and HTML-escaped campaign/file names.
10. Import a malformed manifest and confirm validation fails without replacing the current project.
11. Test at 320px, 390px, 768px, 1024px and 1440px viewport widths. The Playwright suite checks horizontal overflow and overlapping deliverable controls at these sizes across Chromium, Firefox and WebKit.
12. Run the keyboard smoke test in CI, then complete the separate manual keyboard-only, screen-reader and contrast reviews.
13. Verify the 500-file intake ceiling with lightweight caption sidecars. This checks the UI inventory count, not large-video throughput or memory consumption.
14. Create a test account, save a brief, reload it, then test deletion and sign-out. Use a second account to verify that another user's saved brief is never visible.

## Media inspection troubleshooting

- **WASM not found:** run `npm install`; restart with `npm run dev`. The copy script reads `node_modules/mediainfo.js/dist/MediaInfoModule.wasm`.
- **File marked partial or failed:** this browser's MediaInfo build may not parse the container/codec, or the file may be damaged. Do not treat missing metadata as a pass.
- **Large file appears slow:** inspect one package at a time. The current service reads chunks in a Worker but serializes jobs to limit memory pressure. Files above 2 GiB or campaigns above 10 GiB are rejected before parsing begins.
- **Progress appears stalled:** do not keep adding files. Capture browser console/worker errors and reproduce with the smallest failing file.
- **Wrong media kind:** kind inference uses MIME type and common extensions. Unsupported extensions are assigned to `other` and need manual review.

## Privacy

Selected media is sent only to the in-browser Worker. No file upload or object-storage path exists. Filenames, extracted metadata, assignments and audit results stay in memory for the open page. When a user explicitly saves a brief, only its campaign name and manifest are sent to Supabase; RLS scopes each row to its authenticated owner. Reloading clears the received-file package. Exported reports remain local downloads controlled by the user.

## Deferred operations

Vercel production deployment and hosted smoke tests are still pending. Subscription billing, team workspaces, production SMTP, support and incident response are not implemented.
