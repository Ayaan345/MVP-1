# Product spec — ReelManifest (working name)

**Date:** 20 December 2026  
**Status:** prototype scope, not a validated business  
**Build constraint:** $0; local-first; no hosting, payment or database decisions in this phase.

## Exact problem

A UGC agency producer receives a creator's delivery folder or download containing multiple assets. The brief may call for several hooks, concepts, edited variants, raw footage, aspect ratios, captions and exact duration ranges. The producer must reconcile what was promised with what actually arrived before the package reaches the client or paid-media team.

The product tests whether that reconciliation is sufficiently frequent and painful to support a focused utility.

### Buyer

First target: a producer or account/operations lead at a small-to-mid-sized UGC/performance creative agency managing multiple brand campaigns. This person is closer to the handoff and can decide to try a local tool without enterprise procurement.

### Jobs to be done

- **Functional:** compare an agreed list of deliverable slots with files received, identify missing or mismatched items, and produce a clear report.
- **Emotional:** avoid last-minute surprises and the awkwardness of telling a client a package was complete when it was not.
- **Social:** appear reliable, systematic and prepared to the client and internal creative team.

### Current workaround

Spreadsheets, file names, shared-drive folders, creator portals, project-management tools and manual QA checklists. Existing UGC workflow software is the alternative, not a straw man:
- Creator Offload offers briefs, deliverables, checklists, approvals and rights tracking.
- AgencyUGC offers brief, deliverable and revision tracking.
- Insense offers a full agency workflow and creator marketplace.
- Generic local tools already scan folders/ZIPs for missing files and duplicates.
- TakeCheck already provides local, open-source technical video QA.

The first product must complement existing systems rather than replace them.

## Why it may win

The testable wedge is a **brief-shaped manifest**, not another generic file scanner. The user declares the slots expected from one campaign—such as 3 hooks × 2 aspect ratios, clean and captioned cuts, raw clips and a transcript—then maps files to those slots. Every finding is traceable to a slot and a measured file property.

The report must distinguish:
- Missing: required slots with no matched file.
- Unassigned: a received file has not been mapped by the user.
- Mismatch: known property differs from the requested value.
- Unverified: MediaInfo cannot read a property for the current file/container/codec or the parser reports incomplete inspection.
- Complete: the slot has enough matched files and all supported checks pass.

Never collapse "unknown" into "pass".

## MVP scope — first local prototype

### Included
1. Create or load a campaign manifest from an editable form.
2. Add deliverable slots with required count, media kind, aspect ratio, min dimensions and optional duration bounds.
3. Add a batch of files using the local file picker / drag-and-drop.
4. Inspect local media with MediaInfo.js WebAssembly inside a Web Worker. Read container, codec, dimensions, duration, frame rate, bit rate and audio fields where exposed by the parser. Read file chunks asynchronously rather than loading an entire video into one main-thread buffer.
5. Generate deterministic, confidence-gated file-to-slot suggestions from normalized filename terms and media kind. A person must explicitly accept every suggestion; ambiguous or generic matches remain unassigned.
6. Allow manual mapping/unmapping.
7. Evaluate required counts and supported metadata rules; explain every finding.
8. Flag duplicate-name/size candidates for human review (not assert content equality).
9. Export a local HTML and CSV report.
10. Save the manifest as JSON and reload it locally.
11. Provide an explicit privacy statement: selected files stay in the browser; the prototype has no upload endpoint, telemetry or account system.

### Not now
- Advanced technical checks not currently modeled: codec profile/level, chroma subsampling, color space/HDR, audio loudness/true peak, channel layout and timecode.
- Semantic visual QA: whether the product appears, the creator says the required words, claims are substantiated, logos or safe zones are correct.
- AI-generated recommendations or subjective creative scores.
- Automated rights/licence/legal approval.
- Creator CRM, campaign management, chat, client portals, storage and file sharing.
- Integrations with Google Drive, Dropbox, Frame.io, Meta, TikTok or creator marketplaces.
- Hosted accounts, collaboration, team roles, billing and public deployment.
- Database or persistence beyond files the user explicitly downloads. Hosting, payment and database decisions are deferred by owner instruction.

## User journey

1. Open the tool; no login and no upload step.
2. Create a campaign name and enter deliverable slots, or load a sample manifest.
3. Select the campaign files from the local device.
4. Wait for local metadata inspection.
5. Review the inspected metadata and explicitly map every file to a deliverable slot.
6. Read the audit: missing slots, wrong media type, dimensions, aspect ratio, duration and duplicate candidates.
7. Fix the source package outside the tool, rerun the check and export a report.
8. Share the report through the agency's existing process.

Time-to-first-value target: under five minutes for a small package. This is a design target, not yet measured.

## Matching and validation semantics

- Deterministic filename-term and media-kind suggestions are allowed, but no mapping is automatic. A person confirms every file-to-slot assignment.
- Assisted matching remains explainable, requires explicit confirmation, and must be measured against labeled agency packages before its threshold changes. Its similarity score is not a calibrated probability.
- Never use the file's directory path as campaign data beyond the local selection session.
- The manifest must have stable IDs so reordering does not change slot identity.
- User-specified duration values are seconds; report the exact measured value and tolerance.
- Aspect ratio checks use a configurable tolerance, not string equality.
- Metadata properties not exposed by MediaInfo or unsupported for the current container/codec are "unverified", never passed.
- A false positive is more damaging than an unresolved match. The current version leaves every mapping under explicit human control.
- Do not silently rename, move, delete, rewrite or upload user files.

## Success metrics and kill criteria

### Prototype quality gates
- At least 95% of known required slots correctly categorized in a labeled, synthetic package test.
- Less than 5% false missing/mismatch findings in the same test.
- All unsupported metadata fields visibly marked unverified.
- Files remain local; verify there are no outbound requests carrying file bytes or filenames.
- A full campaign can be audited and exported without console errors.

### Customer validation gates
- At least 3 qualified agencies provide anonymized sample package structures and verify that the report finds issues they currently check manually.
- If fewer than 3 qualified agencies from 30 targeted conversations will run a test, kill or pivot.
- After a human-approved public offer, 2 paid pilots from 100 qualified visits is the pre-registered paid-validation target. These are targets, not forecasts.

### Kill / pivot
Kill if agencies say this is already covered by their existing platform, if their manifests cannot be expressed without extensive bespoke setup, or if reliable matching requires manual work comparable to the current checklist. Do not solve weak demand by adding AI.

## Unit economics and operational risks

Local processing has near-zero direct compute cost to the operator, but it shifts CPU and memory costs to the user's device. It will be unsuitable for huge packages on low-memory devices until processing is streamed and bounded.

### Technical debt
- React/TypeScript/Vite add build tooling and an npm dependency graph; a lockfile must be committed before a release candidate.
- MediaInfo parsing runs off the main thread, but its WebAssembly heap and parser still consume client CPU and memory.
- Container and codec metadata output must be validated against actual creator files; missing fields remain unverified.
- The parser queue is serial by design; throughput for 500-file campaigns is not yet measured.
- File-to-slot mapping is manual in the first version; later assisted matching needs a labeled test set and confirmation UI.

### Security and privacy
- Treat filenames, manifest text, MIME types and media bytes as untrusted.
- Do not inject user-controlled text with `innerHTML`; use text nodes / DOM APIs.
- The current MediaInfo path reads through File.slice and does not create persistent object URLs.
- Do not upload or persist files, filenames, campaign names or folder paths.
- No third-party analytics, remote fonts or telemetry in the local prototype.
- A malicious media file may exploit browser decoder bugs; keep processing inside the browser sandbox and state that this is not a malware scanner.
- MediaInfo reads in chunks, but damaged or unusually large files can still cause high parser memory/CPU use; the worker has a five-minute watchdog and can be terminated.
- Exported reports may contain client campaign names and filenames; user is responsible for handling them.

### Scaling limits
This local-first MVP scales with the user's machine and browser, not a central service. Package sizes, memory, mobile CPU and browser decoder support are the primary limits. Multi-user collaboration and centralized audit history are explicitly excluded.

### Most likely failure mode
The agency producer already checks the manifest in their existing UGC platform or spreadsheet, and the new tool adds another step without enough time saved. The mitigation is to test against real packages before broad implementation and make export/report useful inside their existing workflow.

## Pricing hypothesis (not validated)

Initial hypotheses only: Solo $29/month; Agency $79/month. Benchmark context: Creator Offload $29/$239 monthly-equivalent annual plans; AgencyUGC $49 monthly Starter and higher agency tiers; Insense $800/month Agency plan. These prices are for broader products, not direct apples-to-apples substitutes. No price is committed until a paid pilot validates value. No payment services are being evaluated in this phase.
