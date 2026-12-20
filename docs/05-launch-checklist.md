# Launch checklist — not approved for launch

**Current state:** development prototype. Do not call the product production-ready or publicly launch it.

## Repository and architecture
- [x] React + TypeScript component architecture replaced the former inline page.
- [x] Domain rules are separated from UI components.
- [x] MediaInfo runs in a Web Worker using chunked file reads.
- [x] Active inspection can be cancelled without discarding completed assets.
- [x] Local-only media-processing boundary is documented.
- [x] Manifest input is bounded and validated.
- [x] HTML report output escapes user text.
- [x] CSV report output prefixes spreadsheet-formula cell values.
- [x] Direct dependency versions are pinned.
- [x] Unit and Playwright test suites are committed.
- [x] GitHub Actions CI workflow is configured.

## Must pass before launch
- [x] GitHub Actions typecheck, 31 domain tests, optimized production build and security/license checks green on a clean install (run 50624566577).
- [x] Playwright browser journeys green in Chromium, Firefox and WebKit (7 journeys × 3 engines = 21 executions, run 50624566577).
- [x] Commit the generated package lockfile and use `npm ci` in CI.
- [x] Generate an actual H.264 MP4 with FFmpeg, verify 24 fps and 24 frames with ffprobe, then assert MediaInfo returns frame rate, duration, codec and dimensions in Chromium, Firefox and WebKit (run 50624566577).
- [ ] Verify MediaInfo metadata extraction against labeled MP4, MOV, WebM, image and audio fixtures from common creator export paths.
- [x] Add browser coverage for no third-party HTTP(S) requests during media parsing, unsupported formats requiring review, and malformed manifest imports preserving the active campaign (run 50624566577).
- [ ] Measure cold-start WASM cost and 95th-percentile per-file parse time on representative low- and mid-tier devices.
- [ ] Test corrupted media, extremely large files, worker termination, and repeated cancellation/retry on low/mid-tier devices.
- [ ] Test 500-file packages without tab crashes or uncontrolled memory growth.
- [ ] Run keyboard, screen-reader and color-contrast audits.
- [x] Test responsive layouts at 320px, 390px, 768px, 1024px and 1440px in Chromium, Firefox and WebKit; assert no page overflow or overlapping deliverable controls (run 50624566577).
- [ ] Independently verify no file bytes or filenames are sent to any network endpoint.
- [ ] Complete an independent security review of imported manifests, browser parsing and reports.
- [ ] Validate mapping accuracy on real/anonymized agency packages.
- [ ] Obtain at least three agency workflow tests and meet product-spec kill criteria.
- [ ] Confirm name/trademark/app-store/domain/social-handle clearance.
- [ ] Validate willingness to pay and acquisition channels.
- [ ] Review product-specific privacy, terms, refund and support requirements before any launch.

## Not launch-ready

Hosting, payments and database decisions remain deferred by owner instruction. Those items must not be marked complete until the owner asks to resume them and the relevant services are tested end-to-end.
