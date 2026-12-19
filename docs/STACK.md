# Implementation stack — local prototype only

Updated 20 December 2026.

The owner explicitly asked to defer hosting, payment and database decisions. This file does not compare or select those services.

## Local stack

| Layer | Choice | Reason |
|---|---|---|
| UI | Static HTML + CSS + browser ES modules | No framework lock-in, no build step and works locally |
| Language discipline | JavaScript with `// @ts-check`, JSDoc types and strict `jsconfig.json` | Keeps the zero-dependency prototype type-checked without an external compiler |
| Tests | Node.js built-in `node:test` | No test framework or service required |
| File inspection | Browser File API, HTMLImageElement and HTMLMediaElement | Read only user-selected local files; no upload |
| Persistence | Explicit JSON manifest export/import only | No background persistence, remote storage or database |
| Reporting | Browser-generated HTML and CSV downloads | Report is produced locally; user decides where to share it |

## Dependency policy

The first slice has no runtime dependencies. Add a library only when a required property cannot be read reliably through browser-native APIs. A possible next step is MediaInfo.js (BSD-2-Clause) for codec/container metadata and fflate (MIT) for ZIP reading; neither is included until a tested integration is needed. Sources: https://www.npmjs.com/package/mediainfo.js ; https://mediainfo.js.org/ ; https://www.npmjs.com/package/fflate (checked 2026-12-20).

## Explicitly deferred

- Hosting provider and free-tier terms.
- Payment provider, payout and tax handling.
- Database and authentication.
- Email delivery, analytics and error monitoring.
- CI service and external deployment.

Do not add secrets or environment variables for these services in the prototype.
