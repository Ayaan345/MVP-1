# Project status — 20 December 2026

1. **Product:** ReelManifest, a local-first UGC campaign delivery reconciler; still a high-risk, unvalidated business hypothesis.
2. **Architecture:** React 19 + strict TypeScript + Vite 8; root HTML is only a mount shell.
3. **Domain:** typed manifest validation, media classification, deterministic package audit, and safe CSV/HTML exports.
4. **Media:** MediaInfo.js 0.3.9 in a dedicated Web Worker, using asynchronous chunked file reads, structured progress, and a five-minute watchdog.
5. **UX:** editable brief, manual file-to-slot assignment, local inspection progress, cancellation that preserves completed assets, and evidence-linked findings.
6. **Quality:** strict TypeScript, 28 domain tests, 15 Playwright browser tests across Chromium/Firefox/WebKit, optimized build, npm audit, transitive-license policy and locked install.
7. **Latest verification:** GitHub Actions run `50617737097` passed every stage on 20 December 2026.
8. **Dependency health:** npm audit reported 0 vulnerabilities; all 91 resolved package entries passed the repository's reviewed license allowlist.
9. **Owner constraints:** $0 budget, global product; hosting, payments and database decisions remain deferred.
10. **Market baseline:** 0 agencies tested, 0 users, 0 paid pilots, $0 revenue; market demand is not validated.

## Current engineering state
- Real PNG and H.264 MP4 fixtures are parsed through MediaInfo in the browser Worker.
- The MP4 test confirms 160×90, 24 fps, 1.00 seconds, and H.264/AVC metadata.
- A stalled inspection can be cancelled; already inspected assets remain in the package.
- Width checks are independent of height availability; measurable failures remain blocking even if another dimension is unavailable.
- Manifest validation scopes slot paths precisely and rejects malformed constraints.
- CI installs with the committed lockfile using `npm ci`, runs `npm audit --audit-level=high`, enforces the transitive license allowlist, typechecks, tests, builds, and runs the browser matrix.

## Remaining launch blockers
- No real agency has tested the workflow; product-market fit is unknown.
- Media parsing coverage and performance have not been measured against a broad labeled set of real creator exports on lower-memory devices.
- Test fixtures cover one PNG and one MP4, not the full range of MOV, HEVC, WebM, audio, captions, malformed and variable-frame-rate files.
- A real privacy/network audit, independent security review, accessibility review and 500-file memory stress test remain required.
- The provisional name is not trademark-cleared.
- Hosting, payment and database decisions remain deferred by owner instruction.

## Next development priorities
1. Expand fixture coverage for MOV, HEVC, WebM, audio, variable-frame-rate media and corrupt files.
2. Measure cold-start time, per-file latency and memory on low/mid-tier devices; set package/file limits from evidence.
3. Add import/export round-trip and malformed-manifest browser journeys.
4. Run anonymized package trials with 3–5 agencies before building assisted matching or integrations.
5. Keep AI, cloud processing and automated assignment out of scope until the audit workflow proves useful.

## Session log
- 2026-12-20: replaced the inline prototype with the React + strict TypeScript + Vite module architecture.
- 2026-12-20: isolated MediaInfo WebAssembly in a Web Worker and implemented chunked reads and timeout handling.
- 2026-12-20: added typed manifest validation, deterministic audit rules, CSV/HTML export and safe output escaping.
- 2026-12-20: added browser tests using real PNG and FFmpeg-generated H.264 MP4 fixtures.
- 2026-12-20: diagnosed and fixed a live FileList reset bug and frame-rate fixture issue.
- 2026-12-20: added independent dimension checks, exact validation path matching, and cancellable media inspection.
- 2026-12-20: latest CI run 50617737097 passed with 28 unit tests and 15 cross-browser E2E tests.
