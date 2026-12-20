# Launch checklist — not approved for launch

**Current state:** release hardening in progress. Do not call it a multi-user account SaaS or claim a verified public production URL until the Vercel deployment is created and smoke-tested.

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
- [x] GitHub Actions typecheck, 37 domain/infrastructure tests, optimized production build and security/license checks green on a clean install (run 50628819593).
- [x] Playwright browser journeys green in Chromium, Firefox and WebKit (14 journeys × 3 engines = 42 executions, run 50628819593).
- [x] Commit the generated package lockfile and use `npm ci` in CI.
- [x] Generate H.264 MP4/MOV, VP9 WebM and 48 kHz mono MP3 fixtures with FFmpeg; validate the fixtures with ffprobe and parse them through MediaInfo in Chromium, Firefox and WebKit (run 50628819593).
- [ ] Verify metadata against labeled, real creator-export MP4, MOV, HEVC, WebM and audio files; generated fixtures are not a substitute for field coverage.
- [ ] Verify MediaInfo metadata extraction against labeled MP4, MOV, WebM, image and audio fixtures from common creator export paths.
- [x] Add browser coverage for no third-party HTTP(S) requests during media parsing, unsupported formats requiring review, and malformed manifest imports preserving the active campaign (run 50628819593).
- [ ] Measure cold-start WASM cost and 95th-percentile per-file parse time on representative low- and mid-tier devices.
- [ ] Test corrupted media, extremely large files, worker termination, and repeated cancellation/retry on low/mid-tier devices.
- [ ] Run a sustained 500-file media-processing stress test on low/mid-memory devices without tab crashes or uncontrolled memory growth. The 501-file intake rejection is covered, but this does not test 500-file throughput.
- [ ] Complete manual keyboard-only navigation, screen-reader and color-contrast audits. CI covers only the initial keyboard smoke journey.
- [x] Test responsive layouts at 320px, 390px, 768px, 1024px and 1440px in Chromium, Firefox and WebKit; assert no page overflow or overlapping deliverable controls (run 50628819593).
- [x] Render 500 small caption files in the inventory and show all 500 rows across Chromium, Firefox and WebKit (run 50628819593). This verifies the inventory ceiling only; it is not a media-memory stress test.
- [x] Reject an incoming batch of 501 files atomically without adding partial assets (run 50628819593).
- [x] Add keyboard smoke coverage for Tab focus and Enter activation of the sample brief (run 50628819593).
- [x] Unit-test Worker progress, parser errors, cancellation, watchdog timeout and recovery after Worker replacement (run 50628819593).
- [ ] Independently verify no file bytes or filenames are sent to any network endpoint.
- [ ] Complete an independent security review of imported manifests, browser parsing and reports.
- [ ] Validate mapping accuracy on real/anonymized agency packages.
- [ ] Obtain at least three agency workflow tests and meet product-spec kill criteria.
- [ ] Confirm name/trademark/app-store/domain/social-handle clearance.
- [ ] Validate willingness to pay and acquisition channels.
- [ ] Review product-specific privacy, terms, refund and support requirements before any launch.

## Deployment and product boundary

- Vercel static deployment is configured in `vercel.json`, including CSP and browser security headers.
- [ ] Connect the Vercel integration, import `Ayaan345/MVP-1`, and verify the first production deployment and hosted MediaInfo worker/WASM.
- [ ] Run the hosted production smoke suite and verify response headers, WASM loading, CSP and no third-party media requests.
- [ ] Confirm the public URL and production deployment commit.
- This release remains a local-first browser utility: selected media and project state are not uploaded or cloud-saved. Multi-user accounts, shared team workspaces, server-side persistence and billing are separate product scope and must not be implied by this deployment.
