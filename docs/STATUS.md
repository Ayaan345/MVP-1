# Project status — 21 December 2026

1. **Product:** ReelManifest, a local-first UGC campaign delivery reconciler; still a high-risk, unvalidated business hypothesis.
2. **Architecture:** React 19 + strict TypeScript + Vite 8; root HTML is only a mount shell.
3. **Domain:** typed manifest validation, media classification, deterministic package audit, and safe CSV/HTML exports.
4. **Media:** MediaInfo.js 0.3.9 in a dedicated Web Worker, using asynchronous chunked file reads, structured progress, and a five-minute watchdog.
5. **UX:** editable brief, deterministic filename/media-kind match suggestions with explicit human acceptance, local inspection progress, cancellation that preserves completed assets, and evidence-linked findings.
6. **Quality:** strict TypeScript, 48 domain/infrastructure tests, 16 Playwright journeys (48 executions across Chromium, Firefox and WebKit), responsive checks at five viewport widths, optimized build, npm audit, transitive-license policy and locked install.
7. **Verification:** PR #1 (assisted matching) merged as `944d22e` after CI run `50675657455` passed every gate. The slot-readiness correction is in a separate feature branch; its CI is pending.
8. **Dependency health:** npm audit reported 0 vulnerabilities; all 91 resolved package entries passed the repository's reviewed license allowlist.
9. **Owner constraints:** $0 budget, global product; hosting, payments and database decisions remain deferred.
10. **Market baseline:** 0 agencies tested, 0 users, 0 paid pilots, $0 revenue; market demand is not validated.

## Current engineering state
- FFmpeg/ffprobe generate and validate H.264 MP4, H.264 MOV, VP9 WebM and 48 kHz mono MP3 fixtures. MediaInfo is exercised in-browser against H.264 video, MOV, VP9 video, MP3 audio and PNG.
- Browser tests report no third-party HTTP(S) requests during local media inspection; malformed manifest imports preserve the active campaign, and unsupported formats remain review-required rather than accepted as inspected.
- Responsive tests check page overflow and overlapping deliverable controls at 320, 390, 768, 1024 and 1440 CSS pixels in Chromium, Firefox and WebKit. Keyboard smoke coverage reaches the sample brief using Tab and Enter.
- Real synthetic PNG, H.264 MP4/MOV, VP9 WebM and MP3 fixtures are parsed through MediaInfo in the browser Worker.
- H.264 tests confirm 160×90, 24 fps, 1.00 seconds and AVC metadata; audio tests confirm MP3 codec, mono channel count and 48 kHz sample rate.
- Worker lifecycle unit tests cover progress, parser errors, cancellation, five-minute timeout and replacement-worker recovery. The UI preserves assets completed before cancellation.
- File intake rejects a 501-file batch atomically and renders 500 small caption sidecars in the inventory. This does not establish sustained media-processing performance; the 500-file mixed-media memory stress gate remains open.
- Width checks are independent of height availability; measurable failures remain blocking even if another dimension is unavailable.
- Manifest validation scopes slot paths precisely and rejects malformed constraints.
- CI installs with the committed lockfile using `npm ci`, runs `npm audit --audit-level=high`, enforces the transitive license allowlist, typechecks, tests, builds, and runs the browser matrix.

## Product direction
- 0.3 adds deterministic filename-term and media-kind suggestions with conservative thresholding, ambiguity rejection and slot-capacity guards. A suggestion is never an assignment; the user must accept it.
- Match scores are similarity scores, not calibrated probabilities. No ML/LLM matching is used.
- The current positioning is a vendor-neutral handoff verification layer, not a UGC campaign manager. See `docs/PRODUCT_DIRECTION.md` for the competitive boundary, price hypotheses, release plan and kill criteria.

## Latest reliability change
- Slot readiness is derived from delivery count plus blocking/review findings, using stable slot IDs. A filled slot can be Blocked or Review required; file count alone does not imply readiness.
- Dashboard, CSV and HTML export share the same readiness state: Missing, Blocked, Review required, or Ready.
- The slot-readiness change adds four unit tests and one Playwright workflow; CI is pending before merge.

## Remaining launch blockers
- No real agency has tested the workflow; product-market fit is unknown.
- Media parsing coverage and performance have not been measured against a broad labeled set of real creator exports on lower-memory devices.
- Synthetic tests cover PNG, H.264 MP4/MOV, VP9 WebM and MP3. HEVC, variable-frame-rate media, uncommon creator-export variants, corruption cases and a broad labeled real-file corpus remain unverified.
- A real privacy/network audit, independent security review, accessibility review and 500-file memory stress test remain required.
- The provisional name is not trademark-cleared.
- Hosting, payment and database decisions remain deferred by owner instruction.

## Next development priorities
1. Expand fixture coverage for MOV, HEVC, WebM, audio, variable-frame-rate media and corrupt files.
2. Measure cold-start time, per-file latency and memory on low/mid-tier devices; stress-test 500 mixed media files and set per-file size limits from evidence.
3. Add import/export round-trip and malformed-manifest browser journeys.
4. Run anonymized package trials with 3–5 agencies before building assisted matching or integrations.
5. Keep AI, cloud processing and automated assignment out of scope until the audit workflow proves useful.

## Next development priorities
1. Validate suggestion precision and coverage against anonymized, human-labeled agency packages.
2. Benchmark real mixed-media package latency and peak memory on low/mid-tier machines.
3. Add reusable manifest templates and batch-level audit summaries only after validating the intake workflow.
4. Test at least three real agency workflows before adding integrations, accounts, hosted history or AI.

## Session log
- 2026-12-20: replaced the inline prototype with the React + strict TypeScript + Vite module architecture.
- 2026-12-20: isolated MediaInfo WebAssembly in a Web Worker and implemented chunked reads and timeout handling.
- 2026-12-20: added typed manifest validation, deterministic audit rules, CSV/HTML export and safe output escaping.
- 2026-12-20: added browser tests using real PNG and FFmpeg-generated H.264 MP4 fixtures.
- 2026-12-20: diagnosed and fixed a live FileList reset bug and frame-rate fixture issue.
- 2026-12-20: added independent dimension checks, exact validation path matching, and cancellable media inspection.
- 2026-12-20: latest CI run 50628819593 passed with 37 domain/infrastructure tests, 14 browser journeys across three engines, responsive checks at five widths, and the expanded synthetic media fixture set; it also verified the 500-item inventory ceiling and atomic 501-item rejection.

- 2026-12-21: feature branch adds deterministic filename/media-kind suggestions, human confirmation UI, regression tests and product-direction documentation; branch CI pending.
