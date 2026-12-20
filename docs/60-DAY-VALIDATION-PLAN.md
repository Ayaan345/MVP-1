# ReelManifest — 60-day market validation plan

**Window:** 21 December 2026 – 19 February 2027  
**Purpose:** decide whether brief-to-package reconciliation is a painful, repeated, paid job — not whether people say the demo looks useful.

## Product boundary

ReelManifest stays a local-first, vendor-neutral utility. It translates an approved delivery brief into slots, inspects files in the browser, asks a person to confirm mapping suggestions, and exports a report of missing, extra, mismatched and unverified items.

Do not turn it into a creator CRM, campaign manager, approval portal, asset storage layer or general media-QC suite. Team workspaces, Stripe, billing, Drive/Dropbox integrations, creator portals, rights tracking, loudness/audio/frame-level checks and new AI features are explicitly deferred.

## Hypothesis

A producer or creative-operations lead at a UGC/performance-creative agency spends enough time reconciling multi-file creator packages against briefs that a portable report saves meaningful time or catches a meaningful handoff miss — and the value survives a second campaign.

## Execution

| Window | Work | Evidence |
|---|---|---|
| 21 Dec–3 Jan | Make the product testable: production app, password recovery, 9:16 / 1:1 / 16:9 editable templates, visible offer and blank-to-report stopwatch. | Hosted WASM works; Auth reset is tested; one timing record can be exported. |
| 4–17 Jan | Contact 30 qualified agencies individually. Target UGC/performance producers and operations leads using public business contact channels. | 30 dated contacts, response and meeting outcomes. No bulk scraping or spam. |
| 18–31 Jan | Run 3–5 real trials with anonymized package structures. Compare each audit with the current checklist. | Setup time, manual baseline, findings caught/missed, mapping edits and unsupported formats. |
| 1–19 Feb | Offer a visible-price paid pilot to agencies that found the report useful. Check for a second campaign without founder help. | Paid acceptance, repeat use and founder-assistance time. |

Late-December replies may be slow. Keep the 30 qualified-target count; do not compensate with spam.

## Discovery script

Ask about the *last completed package*, not opinions about a hypothetical product:

1. Walk me through the last creator package you received. What did you compare it against?
2. Which checks were manual? Who did them, in what order, and how long did they take?
3. What was missing, mislabeled, technically wrong or discovered late? What happened next?
4. Which platform or checklist already handles this? What does it still leave to a person?
5. Could you share an anonymized brief and matching package structure for a timed comparison?
6. Who owns this handoff and who can approve a paid one-campaign pilot?

Do not lead with the product. Do not ask “Would you use this?” or “Do you like the idea?”

## Trial protocol

Use one package and its approved brief. Request redaction/anonymization and explicit permission before any file is shared. Never upload customer footage — parsing stays in the agency's browser.

Record:
- Anonymous trial code, agency type, role and date.
- Manual checklist time measured by the agency for the same task.
- Time from blank brief to first report export (the local stopwatch).
- Time spent writing slots, confirming suggestions and correcting mappings.
- Expected/received file counts; mapping suggestions accepted, changed or rejected.
- Findings the team says it would have caught manually, findings it missed, and false alarms.
- Unsupported media or rules that remained unverified.
- Whether they would run the next package without founder help.

Compare the same package and scope. Do not infer time saved from different package sizes. Similarity scores are not calibrated probabilities.

## Price test

Offer **$29 for one campaign** as an explicit paid-pilot price test after the agency has reviewed its own report. This is a one-off test, not an active checkout or subscription. Proposed **$29/operator/month** and **$79/studio/month** are future hypotheses only. No billing integration or recurring charge exists.

## Day-60 decision gates

| Evidence by 19 February 2027 | Decision |
|---|---|
| At least 3 agencies share package structures, at least 2 reuse the tool on a second campaign without founder help, and at least 2 accept a paid pilot. | Continue. Build only the reuse surfaces required by observed workflows, then decide if billing is justified. |
| Agencies value the report but brief setup/mapping takes too long. | Fix setup only (brief/spreadsheet import or better templates), then rerun timed trials before charging. |
| Existing tools already cover the job, misses are rare/low-impact, or agencies mainly request creator management. | Do not add features to chase them. Test a paid manual-audit service or a different buyer; otherwise stop. |

A positive interview is not a paid pilot. A downloaded report is not repeat use. A single founder-assisted trial is not retention.

## Competitive guardrails

- TakeCheck is free and covers broad technical video-QC checks; do not clone it.
- MediaLab and adjacent QC products already check many technical media properties.
- Creator Offload and AgencyUGC are closer to full UGC operating suites; do not rebuild their campaign, creator and approval surfaces.
- The intended wedge is the explainable relationship **expected brief slot → received file → measured property → finding**. It is not a moat until real repeat usage and payment demonstrate it.

Recheck public competitor claims before publishing comparisons. Do not create synthetic testimonials, case studies, savings claims or demand metrics.

## Data integrity

Keep trial codes anonymous. The timer and CSV export stay local. Do not send trial data, client names, filenames, media metadata or reports to analytics. Aggregate results manually only when the agency permits you to retain them.
