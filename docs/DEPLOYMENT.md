# Production deployment — Vercel

## Release model

ReelManifest is deployed as a static Vite application. Media files stay in the user's browser and are inspected in a dedicated Web Worker. The host serves the application bundle and MediaInfo WebAssembly asset; it does not receive campaign media, file names, or manifests.

This release does **not** provide user accounts, shared team workspaces, cloud project persistence, billing, or subscription enforcement. Do not advertise those capabilities until they exist and have been independently tested.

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
| Environment variables | none required |

`vercel.json` contains the build configuration and security headers. Do not configure a media-upload endpoint or add secrets to the static frontend.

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
6. Confirm no media bytes, file names, campaign names or manifests are sent in network requests. The WASM and JavaScript asset requests are expected.

### 3. Export safety

Test campaign and filename values containing `<script>`, quotes, commas, newlines and spreadsheet formula prefixes. Confirm the HTML report escapes text and CSV prefixes formulas. Treat exported reports as confidential because they contain filenames and campaign details.

### 4. Resource limits

Confirm the browser rejects the whole selection before parsing if any of the following is exceeded:
- 500 files per campaign.
- 2 GiB per file.
- 10 GiB total per campaign.

The byte limits are intake guardrails, not a promise that every device can process the maximum comfortably.

### 5. Browser smoke matrix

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

A public static deployment can validate the core workflow without collecting media. It is not, by itself, a multi-user SaaS. Before subscription sales, implement and test:
- Authentication and tenant isolation.
- Server-side plan/subscription entitlements with webhook signature verification.
- Per-tenant saved client specifications and campaign metadata, with a deletion/export path.
- Audit logs and account recovery.
- Privacy policy, terms, support and billing/refund handling.

Keep media bytes local unless customers explicitly demand a cloud workflow and its separate security, retention and data-processing design is approved.
