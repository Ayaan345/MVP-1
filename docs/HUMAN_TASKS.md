# Human tasks

Repository implementation and local research do not require owner input. These external steps cannot be completed safely through the connected repository/project APIs.

## Supabase production Auth configuration

Project: `pivbzqbuukhgiujydyul` (eu-west-2).

- [ ] In Supabase Dashboard → Authentication → URL Configuration, set Site URL to `https://mvp-1-ashen-seven.vercel.app`.
- [ ] Add `https://mvp-1-ashen-seven.vercel.app/**` to Redirect URLs. Add a custom production domain only after attaching it to Vercel. Do not allow every Vercel preview with a broad wildcard.
- [ ] In Authentication → SMTP Settings, configure a dedicated production SMTP sender.
- [ ] Verify sender-domain SPF, DKIM and DMARC records with the selected SMTP provider. Use a dedicated sending subdomain where possible.
- [ ] Confirm email/password signup and email confirmation are enabled. Review confirmation and recovery email templates and sender identity.
- [ ] Send controlled signup-confirmation and recovery tests. Verify inbox/spam delivery, redirects to the production origin and successful password update.
- [ ] Monitor SMTP delivery and Auth rate limits before inviting agencies. Do not use Supabase's default test email sender for production.

These settings are **not changed or verified** by this work: the connected Supabase tools expose database/project checks but no hosted Auth URL or SMTP mutation controls. Never paste SMTP credentials or a service-role key into this repository or chat.

## Founder-led validation

- [ ] Contact 30 qualified UGC/performance-creative agencies individually using public business contact channels.
- [ ] Run 3–5 timed trials on anonymized packages after permission is granted.
- [ ] Record real manual baselines, setup time, findings caught/missed, repeats and paid-pilot outcomes as defined in `docs/60-DAY-VALIDATION-PLAN.md`.
- [ ] Offer the $29 one-campaign paid pilot only after report value is confirmed. Do not imply billing or recurring subscriptions are available.
- [ ] Publish any founder-authored community post personally and follow its rules. No bulk spam, contact scraping, fabricated testimonials or unsupported savings claims.

## Explicitly deferred

Shared agency/team workspaces, Stripe/billing, subscription enforcement, creator management, approval workflows, rights tracking, cloud-drive integrations and additional media-QC features are out of scope until repeat usage and paid pilots justify them.


## Legal and pricing launch blockers

See [LEGAL-LAUNCH-REVIEW.md](LEGAL-LAUNCH-REVIEW.md). Before accepting any payment or opening broad paid onboarding:
- [ ] Publish the real seller/operator legal name, address, country and monitored legal/privacy contact on all policy pages.
- [ ] Obtain qualified legal review for Pakistan/Sindh, the seller's actual establishment and every actively targeted customer jurisdiction.
- [ ] Confirm provider DPAs, subprocessors, international transfer mechanism and actual hosting/log-retention details for Vercel and Supabase.
- [ ] Implement and test a verified account-deletion request path and a documented retention schedule.
- [ ] Ensure every paid pilot has a written order with seller identity, final total including applicable taxes/fees, scope, delivery, payment method and refund contact.
- [ ] Verify that the refund policy can actually be honoured through the chosen payment route.
- [ ] Do not switch on subscription billing until cancellation, refunds/proration and server-side entitlement enforcement are implemented and tested.


## Google Drive and Dropbox source connectors

The source-picker UI is implemented but remains disabled until you add provider credentials to the Vercel Production and Preview environments.

### Google Drive

- [ ] Create a Google Cloud project and note its numeric project number (used as Picker App ID).
- [ ] Enable Google Picker API and Google Drive API.
- [ ] Create a browser API key; restrict it to the production site origin and the Google Picker/Drive APIs.
- [ ] Create an OAuth 2.0 Web client ID; add the production origin under Authorized JavaScript origins.
- [ ] Configure the OAuth consent screen, app name, support email and allowed test users / publish status.
- [ ] Add VITE_GOOGLE_PICKER_API_KEY, VITE_GOOGLE_OAUTH_CLIENT_ID, and VITE_GOOGLE_APP_ID to Vercel Production and Preview.
- [ ] Test selecting MP4, MOV, image and audio files through Picker; verify only drive.file scope is requested and bytes are fetched into the browser.

Official setup: https://developers.google.com/workspace/drive/picker/guides/web-picker

### Dropbox

- [ ] Create a Dropbox Chooser app in the Dropbox Developer Console.
- [ ] Add the production hostname to the Chooser app's allowed domains.
- [ ] Add its app key as VITE_DROPBOX_APP_KEY to Vercel Production and Preview.
- [ ] Test selecting MP4, MOV, audio, image and caption files. Direct download links expire after four hours, so ReelManifest downloads selected files immediately.

Official setup: https://docs.dropboxapi.com/dropbox-api/docs/pre-built-components/chooser

Keep Vercel VITE_ values to provider-approved browser keys / client IDs only. Never place OAuth client secrets, Dropbox API secrets or Supabase service-role keys in browser environment variables. Provider access is optional; local file selection remains the fallback.


## Creator portal deployment notes

- The public Edge Function `creator-portal` is deployed with JWT verification disabled because creators use high-entropy invitation tokens, not ReelManifest accounts. The function hashes and verifies each token itself, checks expiry/revocation, enforces a 16 KiB request cap, scopes reads to one manifest slot, and applies a per-invite submission cooldown.
- The allowlisted browser origin is currently `https://mvp-1-ashen-seven.vercel.app` plus local Vite development. Update the `ALLOWED_ORIGINS` set inside `supabase/functions/creator-portal/index.ts` and redeploy if the production domain changes.
- Invite raw tokens are 256-bit random values, displayed only once in the signed-in owner UI, and only SHA-256 hashes are persisted. The public link stores the token in the URL fragment; the page removes it from browser history before making a POST request.
- Creators submit a cloud file URL. The application does not fetch that URL server-side or upload creator media. Owner review and rights records are stored in the private database. The public acknowledgement is not a contract or legal rights verification.
- The approval RPC is an intentionally exposed SECURITY DEFINER routine for authenticated owners only. It checks `auth.uid()`, locks an owner's submission, validates status transitions, and atomically writes the event. Direct client writes to submission statuses and approval events are denied. Supabase's security advisor may continue to report the generic SECURITY DEFINER warning; this reviewed owner-scoped RPC is required to keep the event ledger append-only.
