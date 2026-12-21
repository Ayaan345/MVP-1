# Implementation status — 21 December 2026

This describes the product branch `product/agency-delivery-evidence-v1` and the live Supabase schema. The work is in PR #8 and is **not yet in the production app**. The legal/pricing pages from PR #7 are already in production.

## Feature status

| Area | Implemented on product branch | Current limitation / release gate |
|---|---|---|
| Audio technical inspection | Existing codec, channels, sample-rate metadata remains. Opt-in local deep scan now estimates integrated LUFS, maximum 400 ms momentary LUFS, maximum 3 s short-term LUFS, sample peak, near-full-scale clipping count/fraction and low-level silence duration. Per-slot target LUFS/tolerance and max sample-peak limits produce audit findings. | Mono/stereo; requires metadata-known duration up to 120 s, sample rate up to 48 kHz and file up to 64 MiB. Browser K-weighted estimate, not a calibrated broadcast meter. Sample peak is not true peak. Multichannel and unsupported formats are Not checked. Benchmark against EBU/ITU reference material before broadcast-critical use. |
| Video visual checks | Opt-in browser decode samples at most 600 low-resolution frames over at most 10 minutes. Reports possible black intervals and prolonged near-identical sampled frames with timecodes. | It is sampled-frame analysis, not exhaustive per-frame inspection. A static shot or black end-card may be intentional. Findings are advisory and require review. |
| Google Drive | Official Picker + Google Identity Services client code, narrow `drive.file` OAuth scope, browser-side download of selected file bytes into the same local intake pipeline. | Disabled until the owner supplies a restricted API key, OAuth client ID and Google Cloud project number and tests consent/origin configuration. Google Workspace-native document export is not part of this media intake. |
| Dropbox | Chooser SDK, immediate browser-side fetch of selected direct links into local intake. URL host and redirect are checked. | Disabled until the owner creates a Chooser app and configures its app key and allowed hostname. Direct link expiry and CORS behavior require real account testing. |
| Creator portal | Public `/creator.html` page; 256-bit random slot-specific invite; SHA-256 token hash at rest; expiry 1/7/14/30 days; revocation; token stripped from URL history; public Edge Function verifies token and reveals only one slot; creator submits an HTTPS cloud link, not media bytes. | Requires a production domain matching the Edge Function's explicit CORS allowlist. No creator email, automated reminders, file upload or creator accounts. The external link's provider permissions/expiry are controlled outside ReelManifest. |
| Approval workflow | Owner can mark in-review, request revision, approve or reject, with comments and a timestamped event history. SQL state transitions are checked under row lock; status and events cannot be rewritten directly by the browser. | Single owner/reviewer only. No client/team multi-role approvals or notification delivery. Approved means the owner accepted the submission for the campaign workflow; it does not grant usage rights. |
| Rights tracking | One rights record per submission: organic/paid/both/none, allowed platforms, territories, date window, exclusivity, whitelisting, evidence reference and pending/recorded/not-granted state. Expired/pending/not-granted warnings are visible. | Owner-entered recordkeeping only. ReelManifest does not parse contracts, identify rights holders, confirm signatures, provide legal clearance or guarantee that evidence is valid. |
| Competitive research | Added a new vendor-page desk review of QC Tool, TakeCheck, MediaLab, Creator Offload and AgencyUGC with product positioning and a staged roadmap. | Not hands-on product testing, customer interviews, feature benchmarking or an exhaustive competitor scan. Verify price/claims directly before sales use. |

## Exact product promise

**ReelManifest is an evidence-led UGC delivery handoff tool:** it connects an agreed brief slot to the exact submitted asset, shows supported technical measurements and unresolved checks, records a human review decision, and keeps the intended usage scope attached to that deliverable.

It does not attempt to replace a media asset management system, creator marketplace, contract platform or full agency project-management suite.

## Competitive reality

- QC Tool is materially broader on technical QC and delivery-spec breadth, including vendor-advertised true-peak and extensive delivery checks. Do not claim ReelManifest's detectors are more accurate.
- TakeCheck offers scriptable local/CI checks and open-source extensibility.
- MediaLab adds broader asset management and collaborative timecode review.
- Creator Offload and AgencyUGC provide wider creator operations and portal/workflow features.
- ReelManifest's intended wedge is the unified brief → asset → measured evidence → human decision → rights-scope record, not raw check count.

## Release gates

1. Full GitHub CI passes on the final PR head: dependency audit, license policy, strict TypeScript, unit/schema tests, production build and Chromium/Firefox/WebKit end-to-end tests.
2. Vercel preview is Ready and the production deployment is verified after merge.
3. Test creator invite expiry, revocation, repeated submission, revision-request resubmission, owner isolation and approval event integrity against the live Supabase project.
4. Run audio measurements against reference WAV/FLAC files with known LUFS values and compare across Chromium, Firefox and WebKit. Do not present this as certified mastering/broadcast QC until variance is measured.
5. Test video samples with known black/frozen/intentional static scenes and document false-positive rates.
6. Configure and manually test Google and Dropbox keys on the final production hostname. Leave buttons disabled until keys are restricted and provider behavior verified.
7. Have a qualified lawyer review the updated Terms and Privacy pages, operator disclosure, rights wording and applicable consumer/privacy law before paid onboarding.

## Known technical debt and risks

- Native browser decoders vary by OS/browser. The scanner records its method and resource caps; unsupported formats do not pass.
- Video sampling can miss short defects between sample points. Full frame analysis needs a separate performance/accuracy benchmark.
- No global IP-based rate limiter or notification system is implemented for creator invites. Tokens are 256-bit, hashed at rest, revocable and rate-limited per invite; this is not a substitute for broader abuse monitoring at scale.
- Creator file links may be revoked or expire. ReelManifest stores a reference, not a durable copy.
- The review event routine is SECURITY DEFINER because direct submission status updates and event inserts are revoked. It checks the authenticated owner, locks the row, validates transitions, uses an empty search path and writes status+event atomically. Supabase's generic security advisor may still flag this reviewed function; keep it reviewed whenever the SQL changes.
- One owner account controls each campaign. Multi-tenant teams/roles, external-client signoff, and audit export signatures are later work, not silently implied by the present feature set.
- Rights tracking is not a legal determination. Users remain responsible for obtaining, keeping and honouring valid licences/releases.

## Setup required before enabling cloud source buttons

See [HUMAN_TASKS.md](HUMAN_TASKS.md) for Google Cloud Picker/OAuth and Dropbox Chooser setup. Browser keys/client IDs are public identifiers and must be origin/API restricted; never put provider client secrets or Supabase service-role keys in `VITE_` variables.
