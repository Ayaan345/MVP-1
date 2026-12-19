# ReelManifest — local prototype

ReelManifest is a local-first prototype for reconciling a creator-delivered UGC package against the deliverables agreed in a campaign brief.

**This is an unvalidated prototype, not a production service.** The name is provisional and not trademark-cleared. No customer, usage, conversion or revenue claims are made.

## Run locally

Requirements: Python 3 and a modern browser.

```bash
python -m http.server 4173
```

Open http://localhost:4173. Stop the server with Ctrl+C.

The app is a self-contained `index.html` with inline CSS and JavaScript. It requires no package installation, API keys, account, database or internet service. Serving it over localhost avoids browser restrictions on ES modules and file access.

## Use it

1. Select **Load sample brief**, or use **Open manifest** to import `examples/sample-campaign.json`.
2. Edit the campaign name and expected deliverable slots.
3. Choose creator files or a folder. The prototype is capped at 500 files.
4. Confirm each file-to-slot assignment yourself. Filename suggestions never auto-assign files.
5. Run the audit and review missing, mismatched, unassigned, duplicate-candidate and unverified findings.
6. Export CSV or HTML. The original media files are never modified.

## Supported checks and limits

The prototype checks media kind, browser-readable image/video dimensions, browser-readable audio/video duration, required file counts and aspect ratio. A possible duplicate is based on normalized filename and size; it is not proof of byte-identical content.

Browser codec support varies. Codec, bitrate, frame rate, captions, semantic content, rights, music licensing and legal disclosures are not verified. Unsupported metadata is reported as **unverified**, never passed.

The tool processes selected files inside the browser. It has no upload endpoint, account system, analytics, telemetry or external AI API. Exported reports include campaign and file names; treat them as potentially confidential.

## Project records

- [`docs/STATUS.md`](docs/STATUS.md) — current progress and blockers.
- [`docs/01-market-research.md`](docs/01-market-research.md) — opportunity screen and evidence.
- [`docs/02-product-spec.md`](docs/02-product-spec.md) — buyer, MVP and kill criteria.
- [`docs/DECISIONS.md`](docs/DECISIONS.md) — decisions and reversal conditions.
- [`ARCHITECTURE.md`](ARCHITECTURE.md) — current single-file implementation boundary.
- [`RUNBOOK.md`](RUNBOOK.md) — local usage and manual verification.

Hosting, payments and database decisions are intentionally deferred by the owner.
