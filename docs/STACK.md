# Application stack — local build only

Updated 20 December 2026. Hosting, payments and database are intentionally deferred by the owner and are not evaluated in this document.

## Selected implementation stack

| Layer | Selection | Purpose |
|---|---|---|
| UI | React 19.3.1 | Componentized user experience and explicit state |
| Language | TypeScript 5.9.3, strict mode | Typed domain and infrastructure boundaries |
| Dev/build | Vite 8.4.4 + @vitejs/plugin-react 6.3.1 | Fast module serving/HMR and optimized production bundle |
| Media metadata | MediaInfo.js 0.3.9 (BSD-2-Clause) | Browser WebAssembly parser for container, codec, dimensions, duration, bit rate and frame rate where available |
| Isolation | Native Web Worker | Keeps media parsing off the main thread |
| Unit tests | Vitest 5.1.2 | Pure domain and report tests |
| Browser tests | Playwright 1.66.1 | Chromium, Firefox and WebKit journeys |
| Local file handling | File API + chunked `File.slice` reads | Files stay local; no server upload |

## Version and compatibility notes

- Vite 8 requires Node 20.19+ or 22.12+; this project targets Node 22.12+.
- Vite transpiles TypeScript but does not replace a strict typecheck. `npm run build` runs `tsc --noEmit` before Vite.
- MediaInfo.js is retained as one Worker instance and receives asynchronous chunks rather than a single full-file buffer.
- The direct dependency versions are pinned in `package.json`, and `package-lock.json` now pins the resolved transitive tree. CI installs with `npm ci` so clean runs use the committed lockfile.

## Direct dependency licenses

See `THIRD_PARTY_NOTICES.md` for direct dependency license notes and source links. CI enforces a reviewed transitive-license allowlist; run 50624566577 passed all 91 resolved package entries. MPL-2.0 packages are permitted for commercial use subject to file-level source obligations for modified MPL-covered files.

## Known costs and risks

- MediaInfo WASM increases first-load transfer and cold-start time.
- Codec/container coverage varies; users must see unverified state when the parser cannot measure a constraint.
- Parsing still consumes CPU and WebAssembly memory on the client device, even though the UI thread is isolated.
- Serial processing improves memory stability but can increase elapsed time for large packages.
- Large media decoder/parser vulnerabilities remain a browser-side risk; this app is not a malware scanner.

## Explicitly deferred

- Hosting provider and free-tier/commercial-use terms.
- Payment provider, payout and international tax.
- Database, authentication and synchronization.
- Email, analytics and monitoring services.
- Production deployment and service credentials.

No API keys, credentials or environment variables are required for the local prototype.
