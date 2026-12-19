# Taste standards

These standards apply to product decisions, interface design, documentation, code and marketing.

## Product taste
- Solve one repeated, expensive or frustrating job for a named buyer.
- Prefer a workflow that removes repeated coordination or prevents costly rework over a generic AI feature.
- The core result must be useful in the first session, before account creation or setup.
- The product must be measurably better on one important dimension. “AI-powered”, “all-in-one” and “easy to use” are not differentiation.
- Reject features that cannot be tied to a buyer action, measurable result or necessary trust boundary.
- Do not pretend a machine can approve creative quality, product claims, music rights or legal disclosures when it can only inspect file metadata.

## Visual design
- Design around the work being done. For a file-audit tool, the primary surface is a clear brief-to-files comparison, not a marketing dashboard.
- Use a restrained neutral canvas and a compact accent palette. Reserve red, amber and green for actual audit states, never decoration.
- Make hierarchy from typography, spacing and alignment. Do not solve every section with a card.
- Use a readable type scale, short line lengths and enough density for professional review.
- Show filenames, measured values, required values and the exact reason for every finding together.
- Use motion only to communicate a state change: file accepted, scan running, result updated, export complete.
- Respect keyboard access, visible focus, reduced motion, contrast and mobile layouts.

## Copywriting
- Name the user's task and the observable outcome.
- Prefer specific verbs and nouns over adjectives.
- Every claim must be falsifiable and supported by the product or evidence.
- Do not claim “guaranteed approval”, “perfect”, “AI-powered” or “instant” without proof.
- Errors must say what failed, which file caused it, and what the user can do next.
- Keep creative and legal judgments explicitly human-reviewed.

## Code
- TypeScript strict mode; small modules; explicit types at boundaries.
- Parse untrusted files as untrusted input. Validate lengths, names, MIME hints and metadata.
- Keep file processing local. Never send file bytes, filenames or project names over the network.
- Test core rules with synthetic fixtures. Tests must fail before the implementation is added.
- Prefer a small dependency surface. Verify every dependency's license and security status.
- No secrets, telemetry, tracking pixels or silent network requests.

## Planning and research
- Separate facts, estimates, assumptions and hypotheses.
- Date sources and link to primary evidence where possible.
- Record disconfirming evidence; do not turn competitor presence into proof that we can win.
- Use concise decision memos. Every decision states what would make it wrong.

## Never do this
- Stock gradient hero sections or generic AI visual motifs.
- Emoji used as interface icons.
- Identical three-card feature grids.
- Vague slogans, filler copy or unsupported performance claims.
- Lorem ipsum or fake customer logos, reviews, usage counts and testimonials.
- A dashboard full of charts when the buyer needs a file-level issue report.
- Decorative badges on every component.
- Hiding uncertainty, failed checks or unsupported file types.
