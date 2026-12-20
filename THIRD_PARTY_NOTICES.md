# Third-party notices

Direct dependencies declared by ReelManifest as of 21 December 2026. This is a direct-dependency inventory, not a completed scan of the full transitive dependency tree.

| Package | Version | License | Source |
|---|---:|---|---|
| @supabase/supabase-js | 2.120.1 | MIT | https://www.npmjs.com/package/@supabase/supabase-js |
| React | 19.3.1 | MIT | https://www.npmjs.com/package/react |
| React DOM | 19.3.1 | MIT | https://www.npmjs.com/package/react-dom |
| MediaInfo.js | 0.3.9 | BSD-2-Clause | https://www.npmjs.com/package/mediainfo.js |
| Vite | 8.4.4 | MIT | https://www.npmjs.com/package/vite |
| @vitejs/plugin-react | 6.3.1 | MIT | https://www.npmjs.com/package/@vitejs/plugin-react |
| TypeScript | 5.9.3 | Apache-2.0 | https://www.npmjs.com/package/typescript |
| @types/react | 19.3.4 | MIT | https://www.npmjs.com/package/@types/react |
| @types/react-dom | 19.3.0 | MIT | https://www.npmjs.com/package/@types/react-dom |
| @types/node | 22.20.8 | MIT | https://www.npmjs.com/package/@types/node |
| Vitest | 5.1.2 | MIT | https://www.npmjs.com/package/vitest |
| Playwright | 1.66.1 | Apache-2.0 | https://www.npmjs.com/package/@playwright/test |

MediaInfo.js bundles MediaInfoLib, Copyright (c) 2002–2023 MediaArea.net SARL, under BSD-2-Clause terms. The package identifies its license as BSD-2-Clause.

## Resolved transitive dependency inventory

The Supabase-enabled lockfile resolved 99 package entries in the first CI dependency-resolution attempt. The recorded license metadata was:

| License | Package entries |
|---|---:|
| MIT | 74 |
| MPL-2.0 | 12 |
| Apache-2.0 | 6 |
| ISC | 5 |
| BSD-2-Clause | 1 |
| BSD-3-Clause | 1 |
| 0BSD | 1 |

All resolved license identifiers are on the repository's commercial-use allowlist. The added `tslib` runtime helper is published under 0BSD, which permits use, copying, modification and distribution for any purpose, with or without fee; the license disclaims warranties and liability. See https://github.com/Microsoft/tslib. MPL-2.0 is a weak/file-level copyleft license: it permits commercial use, but modifications to MPL-covered files have source-availability obligations. The current project does not modify MediaInfoLib or Lightning CSS source files.

CI runs `scripts/check-licenses.mjs` against the committed lockfile so new dependencies with missing or unreviewed license identifiers fail the check. It also runs `npm audit --audit-level=high` for known vulnerability advisories. These checks do not replace legal review or guarantee that a dependency has no undisclosed restrictions.
