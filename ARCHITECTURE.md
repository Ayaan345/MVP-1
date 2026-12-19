# Architecture — local prototype

## System boundary

The committed prototype is a single static `index.html` containing semantic HTML, CSS and browser JavaScript. It has no server-side application logic, account system, cloud storage, database, analytics, telemetry or external AI API. A local static server only serves this file and the example manifest; user-selected media is not uploaded.

## In-browser flow

```text
Manifest JSON -> validate -> editable deliverable slots
Local FileList -> browser metadata inspection -> file inventory
Inventory -> human-confirmed slot mapping
Confirmed mappings -> deterministic audit checks
Findings -> local CSV / HTML report downloads
```

## Main responsibilities

- **Manifest editor:** creates/edits deliverable slots and imports/exports version 1 JSON manifests.
- **File inspector:** reads file names, types and sizes; browser image/media elements expose dimensions and duration when supported.
- **Mapping UI:** the user assigns each file to a slot; there is no automatic slot assignment.
- **Audit:** required counts, media kind, aspect ratio, minimum dimensions, duration bounds, unassigned files and possible duplicates.
- **Report:** renders findings and creates local CSV/HTML downloads.

## Data and privacy

File bytes are accessed through the browser File API and temporary object URLs. Object URLs are revoked after inspection. File metadata and assignments remain in memory for the current page session. A manifest is saved only when the user explicitly downloads JSON. The committed page contains no upload or telemetry request.

Exports include campaign names, filenames, measured metadata and findings. They may contain client-confidential information. The user decides where to save or share them.

## Trust boundaries

- Imported JSON, file names, MIME hints and media bytes are untrusted.
- User-controlled strings are added to the DOM as text, not parsed as markup.
- Exported HTML escapes user-controlled values.
- Unsupported metadata is **unverified**, never passed.
- A filename suggestion is not an assignment; all mappings are user-confirmed.
- Duplicate candidates use normalized filename and size only; this does not prove identical content.
- Browser media decoding is not a malware scanner.

## Known limits

- Media metadata availability varies by browser, container and codec.
- The current file cap is 500 and inspection is sequential.
- The prototype has no shared campaign history, collaboration, synchronization or hosted storage.
- Matching quality is not validated on real agency packages.
- It does not judge creative quality, claims, product presence, rights, disclosures or music licensing.
- The committed first version is a single-file prototype. Automated tests and a modular typed codebase have not yet been committed.

## Future boundaries — not implemented

A later refactor may extract the audit rules into separately tested modules and add broader automated browser coverage. Codec/container inspection libraries may be evaluated only after a required use case is confirmed. Hosting, payments and database integrations are deferred by owner instruction.
