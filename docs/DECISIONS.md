# Decisions

## 2026-12-20 — Repository baseline
- **Decision:** start from the current README and an empty project structure; do not import unrelated code.
- **Options considered:** copy an existing personal project, fork a template, initialize cleanly.
- **Evidence:** `Ayaan345/MVP-1` contained only README.md on the main branch when inspected.
- **Why:** this project has no existing implementation or dependencies to preserve.
- **Reverse if:** a relevant artifact is later found in this repository.

## 2026-12-20 — Global product constraint
- **Decision:** treat global usability as a hard pass/fail gate. English first; locale-ready text; no country-specific workflow or data dependency.
- **Options considered:** local-only product vs. a globally portable workflow.
- **Evidence:** the updated owner prompt requires demand evidence across multiple countries and an internationally usable product.
- **Why:** the product should be portable across agency teams and creators regardless of their country.
- **Reverse if:** the owner explicitly changes the global requirement.

## 2026-12-20 — Hosting, payments and database deferred
- **Decision:** do not compare, choose, configure or implement hosting, payment, or database services in this project stage.
- **Options considered:** follow the master prompt's full stack evaluation now vs. defer the whole category.
- **Evidence:** the owner explicitly instructed: “dont think about hosting .payments,database”.
- **Why:** the immediate objective is to choose, define and build a locally runnable product without creating external-service dependencies.
- **Reverse if:** the owner asks to resume those decisions.

## 2026-12-20 — Initial market candidate: UGC delivery package preflight
- **Decision:** proceed to a tightly scoped local prototype that validates a creator's delivered files against a campaign brief. This is a **testable hypothesis**, not a validated business.
- **Options considered:** generic CSV cleanup; generic MCP testing; KDP/PDF preflight; marketplace payout reconciliation; DMARC analysis; Google product-feed validation; UGC campaign asset preflight.
- **Evidence:** UGC workflow products sell at monthly prices and expose manual content-QA checklists; an operations article describes manual file, duration, aspect-ratio and asset-count checks; a creator thread shows scope confusion around large deliverable bundles. Research links and limitations are recorded in `docs/01-market-research.md`.
- **Why:** a narrow package-level checker could complement rather than replace campaign-management software. Its job is deterministic: map expected deliverables to actual files and report missing or technically invalid assets.
- **Required differentiation:** check the *whole campaign package* (required variants, sidecars, raw files, naming, duplicates and technical metadata), not just one video file's QC. The adjacent TakeCheck project makes generic media-QC positioning unacceptable.
- **What would reverse it:** agencies say they already get reliable package validation from their existing workflow; fewer than 3 qualified pilot requests from 100 targeted visits; or the tool cannot map real briefs to files with low setup friction.

## 2026-12-20 — Local-first processing
- **Decision:** process media in the browser on the user's device. No media uploads, accounts, external AI APIs or server-side file processing in the MVP.
- **Options considered:** cloud upload processing vs. local browser processing.
- **Evidence:** creator footage can contain unpublished campaign assets and personal information; browser-compatible MediaInfo exists under BSD-2-Clause, and fflate is MIT licensed.
- **Why:** local processing fits the $0 constraint, reduces privacy exposure and avoids per-file inference costs.
- **Risks:** large video files can consume substantial browser memory and CPU; MediaInfo WebAssembly loading adds bundle weight.
- **Reverse if:** browser performance or supported formats cannot meet a tested, documented limit; preserve the local-first default unless evidence justifies another architecture.
