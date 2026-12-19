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


## 2026-12-20 — Local prototype scope
- **Decision:** build a static, browser-local manifest reconciliation tool before connecting any external service.
- **Options considered:** server upload workflow; client-side static app; add AI judgment for creative review.
- **Evidence:** the owner deferred hosting, payments and database; browser file APIs cover basic metadata inspection without upload; adjacent tools make generic file QA an unattractive wedge.
- **Why:** local-first processing is cheaper, reduces exposure of unpublished campaign footage, and allows a useful test without accounts or paid APIs.
- **Trade-offs:** browser codec/container support varies; metadata can remain unverified; local memory and CPU constrain large packages.
- **Reverse if:** local browser processing cannot reliably inspect the metadata agencies actually need or if real users require shared history/collaboration before they get value.

## 2026-12-20 — Human confirmation for every file match
- **Decision:** filename matches are suggestions only; a human must select the deliverable slot.
- **Options considered:** auto-assign high-confidence matches vs. require explicit selection.
- **Evidence:** incorrect mapping could falsely mark a missing client deliverable as present.
- **Why:** false completeness is more costly than one manual confirmation. Unassigned files now become report findings.
- **Reverse if:** labeled agency data demonstrates a substantially lower false-match rate and users explicitly request an assisted one-click confirmation mode.

## 2026-12-20 — Manifest validation boundary
- **Decision:** validate imported JSON before copying it into application state; cap manifests at 100 slots and numeric fields to bounded ranges.
- **Options considered:** permissive JSON parsing vs. schema validation.
- **Evidence:** user-supplied files are untrusted input; malformed dimensions, aspect ratios, or duplicated IDs can corrupt audit output.
- **Why:** invalid specifications should be rejected before the audit rather than converted into misleading failures.
- **Reverse if:** a versioned manifest format is introduced with a deliberate migration path.


## 2026-12-20 — Replace inline page with typed application architecture
- **Decision:** use React 19, strict TypeScript and Vite 8 with domain/UI/infrastructure separation; keep the root HTML file only as the application mount point.
- **Options considered:** continue a single-file HTML/JavaScript tool; adopt a component framework with a build pipeline; build a native desktop application.
- **Evidence:** the user explicitly required a fast, reliable, production-oriented application rather than an HTML project. Vite provides a fast dev/build pipeline; TypeScript gives checked boundaries; React supports reusable UI and state composition.
- **Why:** the manifest rules, media inspection and UI interactions now have separate modules and independent tests. This reduces coupling and makes browser-level regressions easier to catch.
- **Trade-offs:** a larger install/build dependency tree, Node 22.12+ requirement and a more complex local setup than one HTML file.
- **Reverse if:** a measured use case proves the framework overhead materially hurts load time or device compatibility; do not revert merely to reduce file count.

## 2026-12-20 — MediaInfo WebAssembly in a Web Worker
- **Decision:** inspect media with MediaInfo.js 0.3.9 inside a dedicated Web Worker, using asynchronous `File.slice` chunk reads and one retained parser instance.
- **Options considered:** browser-native media elements; server-side FFmpeg; WebAssembly parser on the main thread; WebAssembly parser in a Worker.
- **Evidence:** MediaInfo documents browser/WebAssembly support, chunked `analyzeData`, custom `locateFile` and the recommendation to retain the instance while in use. The worker isolates parsing from the UI thread and files remain local.
- **Why:** metadata such as codec, frame rate and bit rate is important for delivery requirements but is not consistently exposed through browser media elements. Server-side parsing would require uploads and infrastructure the owner has deferred.
- **Trade-offs:** WASM adds cold-start payload; parser CPU/memory still consumes user-device resources; unsupported formats may remain unverified.
- **Safeguards:** a single worker queue, per-request progress, five-minute watchdog and worker termination on cancellation/error.
- **Reverse if:** labeled fixture tests or low-memory device profiling show unacceptable performance or security risk.

## 2026-12-20 — Strict CI verification
- **Decision:** run strict TypeScript checks, Vitest unit tests, production build and Playwright browser tests in GitHub Actions on pushes and pull requests.
- **Options considered:** rely on agent/manual verification; test locally only; continuous clean-run verification on GitHub Actions.
- **Evidence:** the initial CI run caught type errors that source review had missed, demonstrating the need for a reproducible gate.
- **Why:** success claims must be supported by fresh test/build evidence; the pipeline now exercises Chromium, Firefox and WebKit, including a real PNG metadata parse.
- **Reverse if:** Actions limits make the full cross-browser matrix prohibitively slow; keep unit/type/build gates and run a smaller browser matrix on every push.
