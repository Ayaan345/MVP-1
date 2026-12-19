# ReelManifest — local prototype

ReelManifest tests one narrow workflow: reconcile a creator-delivered UGC package against the campaign deliverables that were agreed. It inspects files locally, requires a person to confirm every file-to-slot mapping, and exports a discrepancy report.

**This is a prototype, not a validated business or launch-ready service.** The name is provisional. No customer data, testimonials, usage counts or revenue are claimed.

## Run locally

Requirements: a modern browser and Python 3 (to serve static files). Node.js is required only for tests and type checking.

```bash
python -m http.server 4173
```

Open http://localhost:4173 in a browser. Stop the server with Ctrl+C.

No account, API key, package installation, database or internet service is required by the prototype. Files are read in the browser and are not uploaded. Serve it from localhost rather than opening a `file://` URL because it uses ES modules.

## Use the prototype

1. Load the built-in sample brief or import `examples/sample-campaign.json`.
2. Enter a campaign name and edit the expected deliverable slots.
3. Select the creator's files or a folder. The prototype supports up to 500 files per package.
4. Review filename suggestions. Suggestions are not assignments; confirm every mapping in the selector.
5. Run the audit and inspect missing slots, mismatches, warnings and unverified metadata.
6. Export a CSV or HTML report. The original files are never changed.

## What it checks

The current version checks media kind, browser-readable image/video dimensions, browser-readable audio/video duration, required counts, aspect ratio, and possible duplicate candidates based on normalized filename and file size. A duplicate candidate is not proof that bytes are identical.

Browser codec support varies. Codec, bitrate, frame rate, color profile, audio loudness, semantic content, captions, rights and legal disclosures are **not** verified in this version. Unsupported or unreadable metadata is reported as unverified, never as a pass.

## Development checks

```bash
npm test
npm run check
```

`npm run check` uses the TypeScript compiler to type-check the JSDoc-annotated JavaScript against `jsconfig.json`. Install TypeScript locally or globally before running that command. Runtime dependencies: none.

## Project records

- [`docs/STATUS.md`](docs/STATUS.md) — current state and blockers.
- [`docs/01-market-research.md`](docs/01-market-research.md) — opportunity screen and evidence.
- [`docs/02-product-spec.md`](docs/02-product-spec.md) — product scope and kill criteria.
- [`docs/DECISIONS.md`](docs/DECISIONS.md) — recorded decisions.
- [`ARCHITECTURE.md`](ARCHITECTURE.md) — local implementation boundaries.
- [`RUNBOOK.md`](RUNBOOK.md) — local test and troubleshooting steps.

Hosting, payments and database selection are intentionally deferred by the owner.
