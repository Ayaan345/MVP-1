# Implementation stack — local prototype only

Updated 20 December 2026.

The owner explicitly asked to defer hosting, payment and database decisions. This file does not compare or select those services.

## Local stack

| Layer | Choice | Reason |
|---|---|---|
| UI | Self-contained static `index.html` with inline CSS and browser JavaScript | No framework lock-in, build step or runtime dependency |
| File inspection | Browser File API, HTMLImageElement and HTMLMediaElement | Inspect only user-selected local files; no upload |
| Manifest | Versioned JSON import/export | Portable campaign brief; no background persistence |
| Reporting | Browser-generated HTML and CSV downloads | Report is produced locally; user decides where to share it |
| Local server | Python's built-in HTTP server | Serves the static file without package installation |

## Dependency policy

The committed prototype has no runtime dependencies. Browser-native metadata support is limited by codecs and containers. If a required property cannot be read reliably, evaluate an appropriate local parser such as MediaInfo.js (BSD-2-Clause) or ZIP reader such as fflate (MIT) only after documenting the need, license, bundle size, security implications and test coverage. Neither is currently included.

## Verification status

The first committed single-file prototype does not yet have an automated test suite in the repository. A manual QA pass against the current `index.html` is still required. Do not treat test results from a separate scratch implementation as evidence for this committed version.

## Explicitly deferred

- Hosting provider and free-tier terms.
- Payment provider, payout and tax handling.
- Database and authentication.
- Email delivery, analytics and error monitoring.
- CI service and external deployment.

Do not add secrets or environment variables for these services in the prototype.
