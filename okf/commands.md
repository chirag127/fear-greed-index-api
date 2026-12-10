---
type: Reference
description: Build, test and lint commands for fear-greed-index-api, with healthy output.
tags: [commands]
generated: { by: claude-code, at: 2026-12-10 }
---

# Commands

Run from the repo root with Node 22 or later. Nothing needs installing.

| Job | Command | Healthy output |
| --- | --- | --- |
| Collect | `node scripts/collect.mjs` | writes `data/`; exits 0 unless every critical source fails |
| Build | `node scripts/build-readme.mjs && node scripts/build-site.mjs` | ends with `built _site/index.html from 4 headline indices` |
| Test | `node scripts/verify.mjs` | ends with `all checks passed` |
| Lint | `node scripts/check-no-lfs.mjs` | starts with `no git LFS in use` |

`verify.mjs` fails when the newest data point is more than 5 days old, so
the `deploy` workflow fails if `collect` has stopped running.
