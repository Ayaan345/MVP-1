# Runbook

## Requirements

- Node.js 22.12 or later.
- npm.
- A modern browser (Chromium, Firefox or WebKit-based Safari). FFmpeg with libx264 and ffprobe are required to generate the deterministic H.264 fixture used by the Playwright suite.

## Install and start

```bash
npm install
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

The E2E suite generates its own fixture before running. The explicit command above is useful when checking the MP4 with ffprobe manually. FFmpeg with libx264 and ffprobe must be on PATH; this is a test-only requirement and is not used by the running application.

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
11. Test at 320px, 390px, 768px, 1024px and 1440px viewport widths. The Playwright suite checks horizontal overflow and overlapping deliverable controls at these sizes across Chromium, Firefox and WebKit. Also complete a separate keyboard-only navigation review.

## Media inspection troubleshooting

- **WASM not found:** run `npm install`; restart with `npm run dev`. The copy script reads `node_modules/mediainfo.js/dist/MediaInfoModule.wasm`.
- **File marked partial or failed:** this browser's MediaInfo build may not parse the container/codec, or the file may be damaged. Do not treat missing metadata as a pass.
- **Large file appears slow:** inspect one package at a time. The current service reads chunks in a Worker but serializes jobs to limit memory pressure.
- **Progress appears stalled:** do not keep adding files. Capture browser console/worker errors and reproduce with the smallest failing file.
- **Wrong media kind:** kind inference uses MIME type and common extensions. Unsupported extensions are assigned to `other` and need manual review.

## Privacy

Selected media is sent only to the in-browser Worker. No file upload or external API exists. File references and metadata are kept in memory for the open page. Reloading the page clears the package. The user chooses where an exported manifest/report is saved and shared.

## Deferred operations

Production deployment, hosting configuration, payments, database, auth, email, telemetry, key management, and incident response are intentionally out of scope until the owner requests those decisions.
