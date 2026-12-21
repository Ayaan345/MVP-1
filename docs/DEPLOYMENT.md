# Production deployment — Vercel

## Release model

ReelManifest is a static Vite application. Media bytes stay in the user's browser and are inspected in a dedicated Web Worker. The host never receives media bytes, filenames, extracted media metadata, assignments or audit reports. When a user explicitly signs in and saves a brief, only the campaign name and validated delivery manifest are stored in the user's Supabase account.

The current backend provides individual email/password accounts and owner-scoped campaign-manifest storage. It does not provide organization/team workspaces, subscription billing, Stripe payment enforcement or production support workflows.

## Import the repository

The repository is already linked to Vercel project `mvp-1` (team `ayaans-projects-aa2a329d`). The verified READY production deployment is `https://mvp-1-ashen-seven.vercel.app`, built from `main` commit `a09565e2a231071bd48f53e1aac5b420528a4c6f` (PR #6). Do not create a duplicate project.

| Setting | Value |
|---|---|
| Framework preset | Vite |
| Production branch | `main` |
| Install command | `npm ci --no-audit --no-fund` |
| Build command | `npm run build` |
| Output directory | `dist` |
| Root directory | repository root |
| Environment variables | optional overrides: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` |

`vercel.json` contains the build configuration and security headers. A non-secret Supabase project URL and publishable key are provided as browser configuration defaults; Vite environment variables can override them for staging. Never put a Supabase secret/service-role key in frontend code or Vercel `VITE_` variables. Do not configure a media-upload endpoint.


## Supabase setup

The current Supabase project is `pivbzqbuukhgiujydyul` in `eu-west-2`. The `campaign_manifests` table has been created and verified:
- RLS is enabled.
- Select, insert, update and delete policies require `auth.uid() = owner_id`.
- `anon` has no table read privilege; `authenticated` has only the table operations covered by owner policies.
- The database enforces a 1 MiB manifest cap and a bounded campaign-name/manifest shape.
- No Storage bucket or media-upload policy exists.

Before allowing production account signups, configure Supabase Auth URL settings:
1. Set the Site URL to `https://mvp-1-ashen-seven.vercel.app`.
2. Add `https://mvp-1-ashen-seven.vercel.app/**` to Redirect URLs. Add a custom production domain only after attaching it to this Vercel project. Avoid broad wildcards admitting arbitrary previews. Signup confirmation and password recovery redirect to the current browser origin.
3. Confirm email/password signups are enabled.
4. Configure production SMTP with a verified sender domain, SPF, DKIM and DMARC. Test confirmation and recovery messages in controlled inboxes and monitor delivery/rate limits. The default test sender is not suitable for customers.

The connected project tools do not expose hosted Auth URL or SMTP settings. They remain **unverified** until the dashboard actions and inbox tests in `docs/HUMAN_TASKS.md` are completed.

Only the publishable key is used in the browser. RLS is the authorization boundary. Never use a service-role or secret key in the static application.

## Checks after the first production deployment

Use the assigned `*.vercel.app` URL before attaching a custom domain.

### 1. HTTP security headers

Run:

```bash
curl -sSI https://YOUR-DEPLOYMENT.vercel.app/
```

Verify:
- `strict-transport-security` is present.
- `x-content-type-options: nosniff`.
- `x-frame-options: DENY`.
- `referrer-policy: no-referrer`.
- `content-security-policy` contains same-origin defaults, blocks objects and frames, and does not allow unrestricted `unsafe-eval` or inline styles.
- `cross-origin-opener-policy: same-origin` and `cross-origin-resource-policy: same-origin`.

### 2. MediaInfo WebAssembly and Worker

Open DevTools on the production URL:
1. Load the sample brief.
2. Select the committed/generated H.264 test fixture or a small, non-confidential test MP4.
3. Confirm the MediaInfo WebAssembly request to `/vendor/MediaInfoModule.wasm` returns HTTP 200 with a valid binary content type.
4. Confirm the module Worker loads without CSP or MIME errors.
5. Confirm the app extracts metadata and renders the audit.
6. Confirm no media bytes, filenames, extracted metadata, assignments or audit reports are sent in network requests. Supabase Auth requests may occur during account actions; a campaign-manifest request is expected only after the user explicitly saves, loads or deletes a brief. The WASM and JavaScript asset requests are expected.


### 3. Account and cloud-vault isolation

1. Create account A and confirm the email flow returns to the production origin.
2. Save a campaign brief, reload the page and confirm it appears in the private vault.
3. Load the brief and confirm the manifest is validated before replacing the editor state.
4. Select local test media, then load a different saved brief; verify the UI requires a second confirmation and clears the local package.
5. Sign out, then sign in as a separate account B. Confirm account A's brief is not listed and cannot be accessed by guessing its record ID.
6. Confirm saves contain only the campaign name and manifest. No filenames, file bytes, measured metadata, assignments or audit report content should be present in the database.

### 4. Export safety

Test campaign and filename values containing `<script>`, quotes, commas, newlines and spreadsheet formula prefixes. Confirm the HTML report escapes text and CSV prefixes formulas. Treat exported reports as confidential because they contain filenames and campaign details.

### 5. Resource limits

Confirm the browser rejects the whole selection before parsing if any of the following is exceeded:
- 500 files per campaign.
- 2 GiB per file.
- 10 GiB total per campaign.

The byte limits are intake guardrails, not a promise that every device can process the maximum comfortably.

### 6. Browser smoke matrix

At minimum smoke-test current Chromium, Firefox and Safari/WebKit:
- Load sample campaign.
- Import/export a manifest.
- Inspect a small MP4, image and caption.
- Confirm an oversized file and an over-budget multi-file package are rejected with zero partial intake.
- Confirm assignment suggestions require explicit acceptance.
- Confirm Missing, Blocked, Review required and Ready outcomes are consistent in the UI, CSV and HTML.
- Check mobile and desktop layouts.

## Release and rollback

- Deploy production only from the protected `main` branch after the GitHub Actions workflow passes.
- Keep deployment previews separate from Production.
- Use Vercel's previous successful deployment as rollback target if CSP, WASM, Worker or routing checks fail.
- Never disable CSP or HSTS as a workaround without a documented review.
- Re-run hosted smoke tests after changing MediaInfo, Vite, React, Worker code, `vercel.json`, or asset paths.

## Remaining launch gates

- [x] Supabase campaign-manifest schema deployed with owner RLS; security advisor reports no security lints.
- [ ] Supabase Auth Site URL/redirect allow-list and production SMTP configured.
- [x] Existing Vercel project `mvp-1` is Git-linked and has a READY production deployment for main commit `a09565e2a231071bd48f53e1aac5b420528a4c6f` (PR #6).
- [x] Production URL confirmed: `https://mvp-1-ashen-seven.vercel.app`; this release includes password recovery, editable brief templates, local trial timing and the public pilot offer.
- [ ] HTTP headers verified on that live URL.
- [ ] Hosted MediaInfo WASM/Worker verified without CSP errors.
- [ ] Network capture confirms media and names remain local.
- [ ] Real creator-export files tested (HEVC, variable frame rate, common phone/camera MOV and MP4, WebM, audio and image).
- [ ] Large/corrupt media, repeated cancellation and sustained package stress tested on lower-memory devices.
- [ ] Manual keyboard, screen-reader and contrast audit completed.
- [ ] At least three agency workflows tested and two paid pilots validated.

## Paid product is explicitly deferred

The app has individual accounts and owner-isolated brief storage; it is not a paid or team SaaS. Shared teams, Stripe, recurring billing and subscription enforcement are deliberately deferred until repeat use and paid pilots meet the gates in `docs/60-DAY-VALIDATION-PLAN.md`. Password recovery is implemented and deployed in the app. Production SMTP and redirect configuration remain unverified until controlled signup-confirmation and password-recovery inbox tests pass. Privacy policy, terms, support, refunds, incident response and data export/deletion policy need review before a paid launch.

Keep media bytes local unless customers explicitly demand a cloud workflow and its separate security, retention and data-processing design is approved.


## Public pricing and legal pages

The application now publishes `/pricing.html`, `/terms.html`, `/privacy.html` and `/refunds.html`. The $29 USD one-campaign pilot remains a price test, not an online purchase flow. There is no checkout, recurring billing or automatic renewal. The page wording reflects the deployed local-media / optional Supabase brief-vault architecture. These policy pages remain drafts pending the required operator identity/contact details and qualified legal review. See `docs/LEGAL-LAUNCH-REVIEW.md`; do not accept money until every blocking item is resolved.
