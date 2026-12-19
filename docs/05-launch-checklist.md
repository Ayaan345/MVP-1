# Launch checklist — not approved for launch

**Status as of 20 December 2026: prototype only.** Passing local tests does not satisfy the full launch gate.

## Verified locally
- [x] 11 audit-domain tests pass.
- [x] 6 imported-manifest validation tests pass.
- [x] Strict TypeScript check for JSDoc-annotated JavaScript passes.
- [x] Browser smoke test with synthetic image, video and caption fixtures.
- [x] Every file-to-slot mapping requires human confirmation.
- [x] Unassigned files and possible duplicates appear in findings.
- [x] CSV and HTML exports work.
- [x] Report HTML escapes untrusted campaign text.
- [x] No browser page/console errors in the smoke test.
- [x] No horizontal overflow at 390px viewport width.

## Not verified / not launch-ready
- [ ] Three or more qualified agencies test real or anonymized packages.
- [ ] Matching precision and false-positive rate measured on a labeled, real-world manifest set.
- [ ] Cross-browser behavior on current Chrome, Firefox and Safari, plus mobile media behavior.
- [ ] Codec/container parsing coverage for MP4, MOV, WebM and common creator exports.
- [ ] Performance and memory behavior on large files and lower-memory devices.
- [ ] Accessibility audit with keyboard and assistive technology.
- [ ] Independent privacy/security review of media parsing and exported reports.
- [ ] Trademark, domain and social-handle clearance for the provisional name.
- [ ] Pricing and paid demand validated.
- [ ] Public support and legal materials reviewed.
- [ ] Deferred operational integrations are only assessed after the owner asks to resume hosting/payments/database work.

## Gate
Do not publicly launch or call this production-ready until validation thresholds in the product spec pass and blockers above are addressed with fresh evidence. Do not mark deferred items complete by assumption.
