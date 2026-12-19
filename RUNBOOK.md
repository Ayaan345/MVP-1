# Runbook — local prototype

## Start

From the repository root:

```bash
python -m http.server 4173
```

Open `http://localhost:4173` in a modern browser. No package installation is required. The page is a self-contained static `index.html`.

## Manual smoke test

1. Load the built-in sample brief.
2. Add a small PNG/JPEG, one common MP4/MOV and one SRT/VTT sidecar.
3. Confirm image dimensions appear where the browser can read them.
4. Confirm unsupported video metadata is marked unverified, not passed.
5. Confirm files are not assigned automatically; select a slot manually for each file.
6. Confirm unassigned files appear in findings.
7. Run the audit and inspect missing, mismatched and duplicate-candidate rows.
8. Export CSV and HTML; inspect the exported content.
9. Import `examples/sample-campaign.json`.
10. Check a 390px viewport and keyboard focus.

## Troubleshooting

- **Blank page:** serve the repository over localhost rather than opening a `file://` URL.
- **Unverified metadata:** the browser may not expose the property for the current container/codec. This is expected; do not treat it as a pass.
- **Slow large packages:** split the package into smaller batches. Browser memory and decoder support depend on the device and browser.
- **Manifest import fails:** check JSON syntax, version 1, unique slot IDs, supported media kinds, aspect ratios and numeric bounds.
- **Some files appear as other:** file-kind detection uses MIME hints and common filename extensions. Unsupported formats remain unverified.

## Data handling

The app has no remote API, account, database or upload. Reloading clears files and mappings unless the user explicitly downloads a manifest JSON. Original files are never moved, renamed, modified or deleted.

## Deferred operations

Production deployment, credentials, payments, database operations, account recovery, key rotation and incident response are outside this local prototype. Hosting, payments and database decisions are deferred by the owner.
