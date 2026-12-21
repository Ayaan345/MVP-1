# Competitive research and product positioning — 21 December 2026

This is a focused review of direct and adjacent alternatives, not a claim that every product has been exhaustively tested. Feature claims below are based on the vendors' public product pages and documentation retrieved on 21 December 2026. Treat marketing claims as vendor claims until independently evaluated.

## Competitive landscape

| Product | Publicly described strengths | Gap ReelManifest can target |
|---|---|---|
| QC Tool by Soba Labs | Browser-local processing; 89 delivery specs; 80+ checks including codecs, frame rate, dimensions, integrated/short-term/momentary loudness, true peak, black/frozen/duplicate frames and per-platform verdicts. | It is primarily a technical QC and platform-spec checker. ReelManifest should retain the brief-slot-to-received-file mapping and connect measured findings to the agency's exact delivery obligation, review decision and usage-rights state. |
| TakeCheck | MIT-licensed local CLI / CI gate for spec compliance, freezes, duplicate frames, blank frames, flicker, motion, subtitle residue and basic audio checks. Reports JSON/HTML; uses FFmpeg and NumPy. | CLI/engineering workflow, not a multi-party agency handoff ledger. We should not claim detector superiority without a benchmark; compete on evidence linkage and collaboration. |
| MediaLab | Media asset management, delivery-spec QC, codec/frame-rate/loudness checks, comments pinned to timecodes, review/approval and sharing workflows. | Broader media-library/production platform. ReelManifest should stay light and focused on incoming UGC campaign handoffs rather than replace an MAM. |
| Creator Offload | Creator rosters, briefs, tokenized creator submission links, QA checklist, timestamped multi-role approvals, rights management, searchable asset library, public API and webhooks. | Full UGC-operations suite. ReelManifest can offer a narrower evidence-first handoff without creator sourcing or complex campaign finance. |
| AgencyUGC | Multi-client workspaces, creator marketplace and invitations, per-deliverable rights, review/revision/approval, client status link/portal, exports and subscription tiers. | Wider creator and agency workflow. Do not build a marketplace or become a campaign manager just to match its feature count. |

## Positioning

**ReelManifest = the evidence ledger between an approved brief and the assets an agency actually hands to a client.**

The core record should connect:

1. A brief requirement / slot.
2. The exact delivered file (or an authenticated Drive/Dropbox source reference).
3. Measured metadata and deep-QC measurements, with timestamped evidence.
4. An explicit human decision: accept, request revision, reject, or waive with a reason.
5. The rights scope recorded for that exact deliverable, including whether it is approved for paid use and when it expires.
6. A client-ready report that distinguishes measured, reviewed, waived and unverified items.

This is a different promise from "we have the most checks" or "we manage the entire creator campaign."

## Feature direction and build order

### A. Deep local inspection

- Preserve MediaInfo's fast metadata pass.
- Add opt-in, local deep inspection for audio loudness / sample peak / silence and decoded video frame anomalies (black, freeze, repeated frames).
- Run in an isolated worker/worklet path where supported.
- Display sample counts, timecodes, measurement method and limitations.
- Unsupported codec, unsupported browser decode, missing track, timeout or truncated analysis must be **Not checked / Review required**, never Pass.
- Build synthetic defect fixtures and real-file calibration before promoting any detector to a blocking rule.

### B. Cloud-source intake

- Google Drive Picker and Dropbox Chooser.
- Request the smallest possible scopes; allow the user to select exact files.
- Read selected file bytes into the existing local inspection pipeline. Do not proxy files through ReelManifest or persist provider refresh tokens.
- Expiring direct links must be fetched immediately and converted to browser File objects.
- Do not accept arbitrary URL fetching on the server; it creates SSRF and credential-leak risks.

### C. Creator submission portal

- Invite links with cryptographically random, expiring, single-purpose tokens.
- Creators submit a Drive/Dropbox link and optional notes; no mandatory creator account and no server-side media upload.
- Portal shows only its brief, due date, deliverable requirement and rights terms, never unrelated campaign data.
- Revoke links and record every submission/revision.

### D. Approval ledger

- States: Submitted → In review → Revision requested → Approved / Rejected.
- Distinguish technical QC result from human creative/legal approval.
- Append-only event history with actor, time, action and comment.
- Multi-role approvals can be added after the single-owner pilot; don't create arbitrary team roles without a real customer workflow.

### E. Rights register

- Record grant per deliverable, not campaign-wide: media owner/creator, permitted use, organic vs paid, channels, geography, start/end date, exclusivity, whitelisting/handle authorization, evidence reference and expiry.
- Show "expired", "not granted", "pending confirmation" and "active" distinctly.
- Never call a record "legally cleared" merely because a user ticked a box. The system records evidence and reminders; users remain responsible for the underlying contract and local legal review.

## Success criterion

A stronger product is not a longer feature checklist. It must reliably answer, with traceable evidence:

- What did the brief require?
- Which exact file was delivered for that requirement?
- What did the file measurably contain?
- What remains unverified?
- Who accepted or rejected it, and why?
- Is there recorded permission for the intended usage today?

## Sources

- QC Tool product and capabilities: https://qc-tool.sobalabs.ai/ (retrieved 2026-12-21)
- QC Tool pricing/trial: https://qc-tool.sobalabs.ai/pricing
- TakeCheck 0.1.0 specification and limitations: https://pypi.org/project/takecheck/0.1.0/ (released 2026-10-21)
- TakeCheck source: https://github.com/yqyq-ai/takecheck
- MediaLab QC help: https://www.medialab.co/support/core/transcoding/automated-quality-control/
- MediaLab features: https://www.medialab.co/features/
- Creator Offload: https://www.creatoroffload.com/
- Creator Offload changelog: https://www.creatoroffload.com/changelog
- AgencyUGC: https://agencyugc.com/
- AgencyUGC creator portal: https://agencyugc.com/ugc-creator-portal-for-agencies

## Evidence limitations

- This is desk research from public pages, not hands-on testing, customer interviews or an independent accuracy benchmark.
- Vendor pages can change. Competitor feature claims and pricing must be rechecked before being used in sales material.
- Do not claim "better than QC Tool" or "more accurate than TakeCheck" until ReelManifest is benchmarked against a reproducible labeled set.
