# ReelManifest — product direction and build plan

**Decision date:** 21 December 2026  
**Status:** Product strategy and implementation plan. The private campaign vault is being added; no validated revenue or paying customers.

## Product definition

ReelManifest is a **local-first, vendor-neutral campaign delivery verification utility**. It compares a declared delivery brief with the actual files received, helps map files to required deliverable slots, inspects supported media properties, and exports an evidence-based discrepancy report.

**Promise:** Know what arrived, what is missing, and what fails the brief before client handoff.

It is not a creator CRM, marketplace, campaign tracker, approval portal, video editor, social scheduler, or AI creative judge. It works alongside a customer's existing brief, Drive/Dropbox/Frame.io folder, creator portal, review process and handoff.

## Target buyer

Start with UGC / performance-creative agency producers, account operations leads, and post-production / creative-operations leads.

A qualified buyer:
- Receives recurring multi-file packages with variants, raw footage, captions, images, audio or multiple aspect ratios.
- Manually compares the brief with received files before client/media-team handoff.
- Encounters missing, mislabeled, extra or technically invalid files that cause rework or late approvals.
- Does not already have equivalent file-by-file brief-to-package verification in existing software.

Brand-side creative operations is a second ICP. Individual creators are not the initial target.

## Competitive boundary — checked 21 December 2026

| Competitor | Existing capability | Implication |
|---|---|---|
| Creator Offload | Campaigns, briefs, creator CRM/submission portal, content QA checklist, approvals, rights management, asset library, REST API and webhooks. Public pricing currently lists $29/month Solo and $239/month Agency with annual billing. | Do not rebuild a full UGC operating system, creator portal, approvals or rights workflow. |
| AgencyUGC | Client workspaces, briefs, creator sourcing, deliverable/revision tracking, rights logs, reporting and client-facing exports/portals. Public monthly billing currently lists $49, $149, $499 and $998 tiers. | Do not build another agency dashboard, creator marketplace or brief tracker. |
| MediaLab | Automated QC against delivery specs including extension, size, duration, frame rate, bitrate, resolution, channels, aspect ratio, metadata, filename rules and duplicates. | Technical QC alone is not defensible. This is a direct adjacent competitor. |
| TakeCheck (open source) | Local video QC CLI and ComfyUI node; documented checks cover media specs, frozen/duplicate/blank/flicker frames, motion, subtitles and audio. | Do not clone general video QC. Evaluate interoperability only after workflow demand is proven. |
| Folders, spreadsheets and checklists | Free, familiar and embedded in many agency workflows. | We must save measurable time without forcing a new campaign-management surface. |

Sources:
- Creator Offload: https://www.creatoroffload.com/ (checked 2026-12-21).
- AgencyUGC: https://agencyugc.com/pricing and https://agencyugc.com/ugc-software-for-agencies (checked 2026-12-21).
- MediaLab: https://www.medialab.co/support/core/transcoding/automated-quality-control/ (checked 2026-12-21).
- TakeCheck: https://github.com/yqyq-ai/takecheck (checked 2026-12-21).

Competitor features and pricing change; recheck before public comparisons or sales claims.

## Our wedge

**Manifest-to-package reconciliation with portable evidence.**

1. Declare which slots and variants should be delivered.
2. Select the actual files locally.
3. Inspect supported media properties.
4. Suggest obvious filename + media-kind mappings without silently assigning anything.
5. Require a human to confirm each mapping.
6. Report missing, extra, unassigned, ambiguous, incompatible, mismatched and unverified items.
7. Export evidence for the existing client handoff workflow.

The differentiating relationship is:

**Expected deliverable slot → actual received file → measured property → explainable finding.**

This is a hypothesis, not a moat, until repeat usage and paid demand prove it.

## Product principles

- Local-first: media bytes stay on the user's device in the current browser implementation.
- Vendor-neutral: no customer migration or integration is required for first value.
- Deterministic first: use code for technical checks; do not use an LLM to decide whether numeric constraints pass.
- Unknown is not pass: unsupported values remain unverified.
- Human-confirmed mapping: suggestions never mutate assignments until accepted.
- Explainable: every finding names the slot/file and observed vs expected value where available.
- Safe exports: escape HTML, guard CSV formulas, and omit full local paths.
- Optional cloud persistence: sync only the campaign name and validated brief after an explicit save; never sync media bytes, filenames, inspection metadata, assignments or reports.
- No destructive actions on customer media.
- This is not malware scanning, creative-quality approval, legal review or rights clearance.

## Roadmap

### 0.2 — deterministic audit foundation (existing)
- Campaign manifest editor, import/export and sample brief.
- Local file intake and MediaInfo WebAssembly inspection in a dedicated Worker.
- Media kind, aspect ratio, width/height, duration, codec, bitrate and frame-rate checks where supported.
- Manual mapping, missing/extra/unassigned findings and possible duplicate candidates.
- CSV/HTML reports.
- No account system, media upload API, database, telemetry or remote AI.

### 0.3 — assisted reconciliation (current implementation)
- Filename normalization and token matching.
- Media-kind compatibility gate.
- Conservative similarity threshold and ambiguity margin.
- Remaining required slot capacity respected.
- Suggestions explained and require explicit human acceptance.
- Regression tests for strong match, ambiguity, incompatible kind, generic names, capacity, prior assignments and captions.
- Browser test confirms the file remains unassigned until accepted.

The match score is a deterministic similarity score, **not a calibrated probability**. Never display it as a percentage confidence.

### 0.4 — package intake and audit usability
- Directory intake only where browser support and privacy tests are solid.
- Manifest templates for common vertical/square/wide ad delivery specs; templates are starting points, not universal platform rules.
- Explicit caption/transcript sidecar pairing only when the brief declares the relationship.
- Batch summary: expected slots, filled slots, missing count, blocking findings and review findings.
- Audit filters by severity, slot and finding type.
- Real-package benchmark for cold start, per-file latency and peak memory on low/mid-range machines.
- Derive file-size guardrails from measurement, not guesses.

### 0.5 — repeat-use utility
- Persist manifests and named client specification profiles locally with IndexedDB or the optional private cloud vault; never persist media bytes.
- Duplicate campaign and reuse client spec.
- Schema migration and local-data recovery tests.
- Branded reports with safe escaping and audit timestamps.
- Portable JSON audit snapshot for reproducible evidence.

### 0.6 — evidence and reliability
- Optional exact duplicate detection using streaming/incremental hashing in a Worker with explicit consent and cancellation.
- Labeled corpus of real anonymized formats and metadata cases, with customer permission.
- Expand HEVC, variable-frame-rate, corrupt-file, audio and caption handling from evidence.
- Accessibility review, malformed-input fuzzing, browser security review and 500-file mixed-media stress test.
- Consider a desktop shell/watch-folder mode only if measured browser limits block actual workflows.


### 0.7 — private campaign vault (current development branch)
- Email/password account creation, sign-in, session restoration and sign-out through Supabase Auth.
- Save as new, update, load and delete campaign briefs from an authenticated user's private vault.
- Store only the campaign name and validated manifest; keep received media, filenames, technical metadata, assignments and reports local.
- Enforce row ownership in Postgres RLS for SELECT, INSERT, UPDATE and DELETE; deny anonymous table access.
- Validate manifests again when loading cloud data and clear the previous local file package with a confirmation step.
- This release is individual-account storage, not shared agency/team tenancy. No Stripe billing or subscription enforcement is included.

### Later, only after repeat use and paid validation
- Read-only Drive/Dropbox/Frame.io ingestion.
- Team review or signed report links only if requested by buyers.
- Batch CLI/API for operations teams.
- Semantic visual inspection only for a repeated manual check metadata cannot solve and with an acceptable false-positive cost.
- Do not add creator marketplace, creator CRM, rights management, chat, payments, social scheduling or general campaign tracking to the core product.

## Monetization hypotheses

Use a B2B utility subscription, not ads or data monetization.

Initial price tests:
- Solo/operator: **$29 per month**.
- Studio/agency: **$79 per month**.

Do not charge recurring fees merely because a single audit can run. Paid value must come from repeat use: saved client specs, reusable manifests, local campaign history, reproducible exports, batch workflows and reduced handoff time. Most repeat-use surfaces are not implemented yet.

Offer a one-campaign paid pilot only after a team tests its own package and confirms that the report is useful. Show the price before requesting signup or a waitlist.

## Distribution

1. Founder-led one-to-one outreach to 30 qualified UGC/performance agencies; ask how they reconciled their last package.
2. Publish a free manifest template and practical handoff checklist as search-led utility content.
3. Participate in agency communities within their rules; no unsolicited product drops.
4. Publish an anonymized case study only after actual customer use, permission and measured outcomes.
5. Avoid paid ads until buyer, message and channel are repeatable. No bulk spam, private-contact scraping, fake testimonials or fabricated savings.

## Validation gates

Continue only when:
- 3 qualified agencies share anonymized package structures and verify that the audit catches checks done manually.
- 2 teams use the utility again on a second campaign without founder assistance.
- 2 buyers accept a real paid pilot offer.
- Suggested-match precision and coverage are measured against customer-labeled files.

Kill or reposition if existing platforms already cover the audit, mapping takes as long as the manual checklist, briefs cannot be represented with reusable slots, reports are not useful in current workflows, or buyers mainly demand creator-management features.

## Risk register

| Risk | Current mitigation | Next action |
|---|---|---|
| Incorrect mapping | Explainable filename/kind suggestions; ambiguous candidates suppressed; human acceptance required. | Measure precision and coverage on labeled real packages. |
| Unsupported media | Unknown remains unverified. | Build a real-file compatibility matrix. |
| Malicious media | Browser Worker/WASM isolation; not marketed as malware scanning. | Fuzz malformed files and patch parser dependencies. |
| Large files/packages | Chunked reads and sequential parsing; 500-file intake ceiling. | Measure memory, latency and file-size limits on actual customer hardware. |
| Privacy exposure | No remote upload or analytics in prototype. | Omit file paths and review privacy before backend integrations. |
| Low willingness to pay | No customer or revenue claims. | Require repeat workflow and paid pilot evidence. |
| Incumbents bundle the feature | Stay narrow, local and workflow-agnostic. | Confirm existing platforms do not already solve the exact handoff job. |

## North-star metrics

North-star: **campaign packages reconciled and handed off without unresolved blocking mismatches.**

Track time from selection to export, share of assets mapped with one human confirmation, match precision/coverage, false missing/mismatch rate, repeat audits per account, reports exported/reused, paid-pilot conversion and month-two retention.

Do not optimize for raw file count, AI usage, dashboard size or feature count.


## 60-day validation freeze — 21 Dec 2026 to 19 Feb 2027

The implementation priorities for this validation window are deliberately limited to account recovery, editable 9:16 / 1:1 / 16:9 starter manifests, local blank-to-report timing and a transparent one-campaign offer. Do not add team workspaces, subscriptions, media-QC breadth, drive integrations, creator tools, approvals or rights tracking during this experiment.

- Target 30 qualified agency conversations.
- Run 3–5 anonymized, timed package trials against the agency's existing checklist.
- Test a visible $29 one-campaign paid pilot only after the report has shown value.
- Require 3 package-sharing agencies, 2 independent repeat users and 2 accepted paid pilots to continue into reuse features.
- If setup is the bottleneck, fix brief/template setup only and retest. If incumbents cover the need or agencies require creator management, reposition or stop.

See [the dated operating protocol](60-DAY-VALIDATION-PLAN.md) for the discovery script, measurement fields and decision rules.
