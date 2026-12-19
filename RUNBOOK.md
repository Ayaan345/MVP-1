# Runbook — local prototype

## Start
From the repository root:

```bash
python -m http.server 4173
```

Open `http://localhost:4173`. Use a modern desktop browser for large media packages. The app is static and does not need `npm install` to run.

## Verify after changes

```bash
npm test
npm run check
```

The test command uses Node's built-in runner. The type-check command requires TypeScript installed locally or globally.

## Manual smoke test
1. Load the sample brief.
2. Add a small PNG, one common MP4/MOV and one SRT/VTT file.
3. Confirm image dimensions appear where the browser exposes them.
4. Confirm unsupported video metadata is marked unverified, not passed.
5. Confirm filename suggestions do not assign slots.
6. Confirm unassigned files appear in findings.
7. Export CSV and HTML and inspect the contents.
8. Check a 390px viewport and keyboard focus.

## Troubleshooting
- **Blank page:** serve the repository over localhost; direct `file://` opening may block ES modules.
- **Unverified metadata:** the browser may not expose the property for the current container/codec. This is expected; do not treat it as a pass.
- **Slow large packages:** split into smaller batches. Memory and decoder behavior depend on the device/browser.
- **Manifest import fails:** check JSON syntax, version 1, unique IDs, supported media kinds, aspect ratio and numeric bounds.
- **File seems missing:** same File object references are ignored if submitted repeatedly in the same page session. Clear and re-select the package.

## Data handling
The app has no remote API, account, database or upload. Reloading clears file metadata/assignments unless the user explicitly downloads a manifest JSON. Original files are never moved, renamed, modified or deleted.

Production deployment, credentials, payment processing, database operations, account recovery, key rotation and incident response are outside this local prototype. Hosting, payments and database decisions are deferred by the owner.
