# Launch checklist — not approved for launch

**Status:** prototype only. The committed single-file browser version has not yet passed an independent QA run. Do not call it production-ready.

## Repository / scope checks
- [x] Current product scope and disconfirming evidence documented.
- [x] Local-first boundary documented.
- [x] Hosting, payment and database decisions explicitly deferred by owner instruction.
- [x] Prototype source committed in `index.html`.
- [x] No runtime dependency or external API is required.
- [x] Embedded JavaScript parses successfully under V8 (syntax-only verification).

## QA still required against the committed version
- [ ] Run the manual smoke test in `RUNBOOK.md` on the exact committed `index.html`.
- [ ] Add an automated unit-test suite for manifest validation and audit rules.
- [ ] Add browser tests for import, file inspection, manual mapping, audit, CSV/HTML export and XSS handling.
- [ ] Test current Chrome, Firefox and Safari.
- [ ] Test mobile viewport, keyboard-only access and assistive technology.
- [ ] Test large files and lower-memory devices.
- [ ] Measure false missing/mismatch findings on a labeled real-world package set.
- [ ] Test the app with at least three qualified agencies and anonymized campaign packages.
- [ ] Complete independent privacy/security review of media parsing and exported reports.
- [ ] Clear the provisional product name with trademark, app-store, social-handle and domain searches.
- [ ] Validate pricing and paid demand.

## Launch gate

Do not publicly launch or call the tool production-ready until the product-spec validation thresholds pass and every blocker above is addressed with fresh evidence. Deferred hosting/payment/database checks remain out of scope until the owner asks to resume them.
