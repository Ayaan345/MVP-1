# Agency delivery evidence platform — implementation plan

## Product contract

ReelManifest remains local-first for media bytes. The cloud stores optional campaign briefs, portal metadata, approval events and rights-register records. Creator media is not uploaded. A Drive/Dropbox selection is fetched into the browser and inspected locally.

The audit result must be an evidence-based state machine:

- **Pass**: a supported measurement was completed and met a configured threshold.
- **Fail**: a supported measurement was completed and breached a configured threshold.
- **Review required**: a human decision is needed, the sample/decoder is incomplete, or a heuristic is ambiguous.
- **Not checked**: the capability or format was not supported, or the user did not run the opt-in deep scan.
- **Waived**: a named reviewer explicitly accepts a specific finding with a non-empty reason. A waiver never changes the underlying measurement.

## Workstreams

### 1. Deep QC engine — first

- Metadata: keep current MediaInfo worker as the fast first pass.
- Audio: add streaming measurements for integrated loudness, short-term / momentary peaks where reliable, sample peak, clipping and silence. Multi-channel layouts that cannot be mapped reliably stay Not checked.
- Video: use browser decode to sample presented frames and detect likely black intervals, freezes and repeated frames. Report timecodes and the number of examined frames.
- Build a fixture suite with good controls plus independently generated defect clips; validate in Chromium, Firefox and WebKit.
- Keep deep QC opt-in because browser decode and audio worklet support varies. Never force long-running decode during basic file intake.

### 2. External file sources

- Add Google Picker via the Google Identity Services token model and `drive.file` scope.
- Add Dropbox Chooser with direct-download links; fetch immediately because direct links expire.
- Convert selected files into `File` objects and reuse the same intake path.
- Store provider + provider file ID + selected file name/size for provenance; do not store access tokens.
- Keep manual local file selection as a permanent fallback.

### 3. Creator portal

- Owner creates a submission request from a campaign slot.
- Generate a high-entropy, expiring, revocable token; store only a hash.
- A public Edge Function validates the token and reads only the allowed brief/slot details.
- Creator provides an external file link, optional note and a required rights/permission acknowledgement.
- Never allow the public token to read owner records, other slots, other creators or campaign billing data.
- Public endpoints require rate limiting, payload size limits, origin validation and replay-safe writes.

### 4. Approval workflow

- Keep workflow status separate from technical QC status.
- Append every status transition/comment as a history event.
- Creator may respond to a revision request via the same scoped invite.
- Owner retains final decision authority. Add multi-role approval permissions only after actual agency trials demand it.

### 5. Rights register

- One rights grant per asset/deliverable, with permitted platforms, organic/paid, territory, start/end, exclusivity and creator confirmation timestamp.
- Show expiry warnings and disallow a "rights active" badge when required scope fields are missing.
- Rights fields are recordkeeping only; they do not constitute legal advice, contract verification or legal clearance.

## Security / technical design

- Every private table has RLS and owner predicates; every update constrains both the old and new owner.
- Public creator portal uses a short-lived random token. Only a hashed token is persisted. The public Edge Function uses a server-side secret; no service-role key ships to the browser.
- Never use user-editable Auth metadata for authorization.
- No public arbitrary-URL fetcher. Drive/Dropbox access comes only from official user-authorized pickers.
- Portal links can be revoked; tokens are single-purpose and expire. Rate-limit and log rejected attempts without logging raw bearer tokens.
- Keep creator PII minimal. No creator marketplace or payout processing in this product line.
- Maintain a separate immutable review event history. A normal mutable status field is not an audit trail.

## Main failure modes and mitigations

| Failure mode | Mitigation |
|---|---|
| Browser decoder can't handle a codec | Explicit Not checked state; MediaInfo metadata remains separate; no false pass |
| Heuristic detects a creative pause as a freeze | Report timestamps + confidence/reason; configurable thresholds; warning by default pending calibration |
| Loudness values differ from broadcast tooling | Validate against EBU/ITU test material; record algorithm/version/sample rate/channel support |
| Provider picker/OAuth config is missing | Feature remains disabled with setup status; local input remains available |
| Creator token leaks | Hash at rest, expire, revoke, least-data public function, avoid analytics/referrer leakage |
| Rights checklist is mistaken for legal clearance | Use "recorded grant" language and show exact scope/expiry; explicit disclaimer |
| Too many features delay product validation | Ship a thin vertical slice from brief → creator submission → local QC → human approval → rights state → report; defer creator marketplace, chat, payouts and general project management |

## Release gates

1. Deep QC synthetic positive/negative fixtures are stable across browser engines.
2. Every unmeasured/unsupported condition stays Not checked or Review required.
3. Owner A cannot see or modify owner B's records; public invite tokens only access their own slot.
4. Tokens expire and revoke; repeated submission cannot create duplicate events.
5. Drive/Dropbox reads are user-authorized, browser-local and not proxied to ReelManifest storage.
6. Reports show measurement version, timecode, actor, rights scope and unresolved exceptions.
7. Pilot on real anonymized agency packages before selling "automated QC" as a quality guarantee.
