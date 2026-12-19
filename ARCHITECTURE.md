# Architecture — local prototype

## System boundary
Static browser application. No account system, cloud storage, database, server-side application logic, analytics, telemetry or external AI API. The static server only serves source assets; selected creator files are not uploaded.

```text
Manifest JSON -> validator -> editable slots
Local FileList -> browser metadata inspector -> inventory
Inventory -> filename suggestions (never assignments)
Human-confirmed mappings -> deterministic audit engine
Audit findings -> local CSV / HTML download
```

## Modules
- `index.html`: page structure.
- `src/styles.css`: responsive layout, focus and reduced-motion styles.
- `src/app.js`: UI state, event handling, manual mapping and exports.
- `src/manifest.js`: validation/normalization of untrusted manifest JSON.
- `src/inspect.js`: browser-native metadata inspection.
- `src/audit.js`: pure filename suggestion and deterministic audit rules.
- `tests/`: Node built-in tests.
- `examples/`: synthetic manifest.

## Data and privacy
File bytes are accessed through the browser File API and temporary object URLs. URLs are revoked after inspection. File metadata and mappings remain in memory for the current page session. A manifest is saved only when the user downloads JSON. The app code contains no fetch/XHR upload or telemetry request.

Exports contain campaign names, filenames, measured values, findings and slot names. They may be confidential; the user decides where to store/share them.

## Trust boundaries
- Imported JSON, filenames, MIME hints and media bytes are untrusted.
- UI values are rendered with `textContent`; report HTML escapes user-controlled values.
- Unsupported metadata is **unverified**, never passed.
- Filename matching proposes a candidate only; users must confirm every mapping.
- Duplicate candidates are based on normalized base filename and size, not byte equality.
- The browser media decoder is not a malware scanner.

## Known limits
Browser-native media metadata depends on browser/container/codec support. The package limit is 500 files; processing is sequential. This version has no shared campaign history, collaboration or synchronized state. Matching quality has not been validated on real agency packages. It does not judge creative quality, claims, product presence, rights, disclosures or music licensing.

## Future boundaries — not implemented
MediaInfo.js may be evaluated for codec/container metadata in WebAssembly, with attention to bundle size, worker isolation, file-size limits and license. No such dependency is currently included. Hosting, database and payment integrations remain deferred by owner instruction.
