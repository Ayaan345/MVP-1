# Project status — 21 December 2026

1. **Product:** ReelManifest, a local-first UGC campaign delivery reconciler; still a high-risk, unvalidated business hypothesis.
2. **Architecture:** React 19 + strict TypeScript + Vite 8; root HTML is only a mount shell. Optional Supabase Auth and per-user campaign-manifest storage are being integrated.
3. **Domain:** typed manifest validation, media classification, deterministic package audit, and safe CSV/HTML exports.
4. **Media:** MediaInfo.js 0.3.9 in a dedicated Web Worker, using asynchronous chunked file reads, structured progress, and a five-minute watchdog.
5. **UX:** editable brief, deterministic filename/media-kind suggestions with explicit human acceptance, local inspection progress, cancellation that preserves completed assets, evidence-linked findings, and four-state per-slot readiness.
6. **Quality:** strict TypeScript, 50 domain/infrastructure tests, 16 Playwright journeys (48 executions across Chromium, Firefox and WebKit), responsive checks at five viewport widths, optimized build, npm audit, transitive-license policy and locked install.
7. **Verification:** PR #1 (assisted matching) and PR #2 (per-slot readiness) are merged. CI runs `50675657455` and `50676585914` both passed every gate.
8. **Dependency health:** npm audit reported 0 vulnerabilities; all 91 resolved package entries passed the repository's reviewed license allowlist.
9. **Deployment:** Supabase project is active in eu-west-2 with campaign-manifest table and owner RLS applied. Vercel project `mvp-1` is Git-linked; production commit `a09565e` (PR #6) is READY at `https://mvp-1-ashen-seven.vercel.app`. The 60-day validation release is deployed. Billing is not implemented.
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
- The Supabase `campaign_manifests` table stores only the campaign name and versioned manifest. SQL verification confirms RLS policies exist for SELECT/INSERT/UPDATE/DELETE, `anon` lacks SELECT privilege, and `authenticated` has CRUD privileges subject to RLS. Security advisor reports no security lints.

## Product direction
- 0.3 adds deterministic filename-term and media-kind suggestions with conservative thresholding, ambiguity rejection and slot-capacity guards. A suggestion is never an assignment; the user must accept it.
- Match scores are similarity scores, not calibrated probabilities. No ML/LLM matching is used.
- The current positioning is a vendor-neutral handoff verification layer, not a UGC campaign manager. See `docs/PRODUCT_DIRECTION.md` for the competitive boundary, price hypotheses, release plan and kill criteria.

## Latest reliability change
- Slot readiness is derived from delivery count plus blocking/review findings, using stable slot IDs. A filled slot can be Blocked or Review required; file count alone does not imply readiness.
- Dashboard, CSV and HTML export share the same readiness state: Missing, Blocked, Review required, or Ready.
- The slot-readiness change adds six unit tests and one Playwright journey; CI run `50676585914` passed all checks before PR #2 was merged.

## Remaining launch blockers
- No real agency has tested the workflow; product-market fit is unknown.
- Cloud-vault sign-up, sign-in, two-account isolation and deletion need browser-level end-to-end verification against production Auth settings.
- Supabase Auth Site URL/redirect allow-list and production SMTP still require dashboard configuration and controlled inbox testing. The validation release is deployed; hosted security-header, WASM and privacy smoke tests remain to be recorded.
- Team workspaces, Stripe subscriptions and server-side entitlement enforcement are not implemented.
- Media parsing coverage and performance have not been measured against a broad labeled set of real creator exports on lower-memory devices.
- Synthetic tests cover PNG, H.264 MP4/MOV, VP9 WebM and MP3. HEVC, variable-frame-rate media, uncommon creator-export variants, corruption cases and a broad labeled real-file corpus remain unverified.
- A real privacy/network audit, independent security review, accessibility review and 500-file memory stress test remain required.
- The provisional name is not trademark-cleared.
- Hosting, payment and database decisions remain deferred by owner instruction.

## Next development priorities
1. Complete CI and two-account cloud-vault isolation tests; deploy the static application and run the hosted auth/WASM/CSP/privacy smoke tests.
2. Run anonymized package trials with 3–5 qualified agencies and compare the report with their current manual handoff checklist.
3. Measure suggestion precision, coverage and false-match rate on human-labeled real filenames before relaxing matching thresholds.
4. Benchmark cold-start time, per-file latency and peak memory on lower/mid-range devices using representative mixed-media packages.
5. Expand HEVC, variable-frame-rate, corruption and caption coverage only where agency trials demonstrate a real need.
6. Keep creator CRM, campaign management, rights workflows, AI scoring, shared team features and integrations out of scope until repeat use and paid pilots justify them.

## Session log
- 2026-12-20: replaced the inline prototype with the React + strict TypeScript + Vite module architecture.
- 2026-12-20: isolated MediaInfo WebAssembly in a Web Worker and implemented chunked reads and timeout handling.
- 2026-12-20: added typed manifest validation, deterministic audit rules, CSV/HTML export and safe output escaping.
- 2026-12-20: added browser tests using real PNG and FFmpeg-generated H.264 MP4 fixtures.
- 2026-12-20: diagnosed and fixed a live FileList reset bug and frame-rate fixture issue.
- 2026-12-20: added independent dimension checks, exact validation path matching, and cancellable media inspection.
- 2026-12-20: baseline CI run `50628819593` passed with 37 domain/infrastructure tests and 14 Playwright journeys across three engines; it also verified the 500-item intake ceiling and atomic 501-item rejection.

- 2026-12-21: PR #1 merged deterministic filename/media-kind suggestions, human confirmation UI, regression tests and the focused product-direction plan; CI run `50675657455` passed.\n- 2026-12-21: PR #2 added stable slot IDs to audit findings and shared Missing/Blocked/Review required/Ready status across the dashboard, CSV and HTML reports; CI run `50676585914` passed 50 tests and 48 browser executions before merge as `0ffbe29`.

- 2026-12-21: connected the active Supabase project, created `campaign_manifests` with owner-scoped RLS, verified anonymous table denial and authenticated CRUD grants, and added the private brief vault. PR #6 merged after all 66 Playwright browser tests passed; password recovery, manifest templates, local timer and offer page are deployed to the READY Vercel production alias.
