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
