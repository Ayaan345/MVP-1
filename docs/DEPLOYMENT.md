# Production deployment — Vercel

## Release model

ReelManifest is a static Vite application. Media bytes stay in the user's browser and are inspected in a dedicated Web Worker. The host never receives media bytes, filenames, extracted media metadata, assignments or audit reports. When a user explicitly signs in and saves a brief, only the campaign name and validated delivery manifest are stored in the user's Supabase account.

The current backend provides individual email/password accounts and owner-scoped campaign-manifest storage. It does not provide organization/team workspaces, subscription billing, Stripe payment enforcement or production support workflows.

## Import the repository

Import the public GitHub repository `Ayaan345/MVP-1` into the Vercel account.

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
1. Set the Site URL to the actual production Vercel URL.
2. Add the production URL and any explicitly used preview/custom-domain URLs to the Redirect URLs allow-list. Signup confirmation redirects to the current browser origin.
3. Confirm email/password signups are enabled.
4. Configure a dedicated SMTP provider before inviting real customers; do not rely on the default test email sender for launch.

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
- [ ] Vercel project imported and a production deployment exists.
- [ ] Public production URL confirmed.
- [ ] HTTP headers verified on that live URL.
- [ ] Hosted MediaInfo WASM/Worker verified without CSP errors.
- [ ] Network capture confirms media and names remain local.
- [ ] Real creator-export files tested (HEVC, variable frame rate, common phone/camera MOV and MP4, WebM, audio and image).
- [ ] Large/corrupt media, repeated cancellation and sustained package stress tested on lower-memory devices.
- [ ] Manual keyboard, screen-reader and contrast audit completed.
- [ ] At least three agency workflows tested and two paid pilots validated.

## Moving from public utility to paid SaaS

The app now has individual accounts and owner-isolated campaign-manifest storage, but it is not yet a paid or team SaaS. Before subscription sales, implement and test:
- Organization/team membership and role-based authorization if agency collaboration is required.
- Server-side plan/subscription entitlements with signed payment-webhook verification.
- Account recovery, audit events and a documented data export/deletion path.
- Privacy policy, terms, support, refunds and incident response.
- SMTP delivery and auth abuse/rate-limit monitoring.

Keep media bytes local unless customers explicitly demand a cloud workflow and its separate security, retention and data-processing design is approved.
