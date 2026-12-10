---
type: Policy
description: Dated decisions for fear-greed-index-api.
tags: [decisions]
generated: { by: claude-code, at: 2026-12-10 }
---

# Decisions

- 2026-12-10: Dropped the custom domain `market-mood-index.api.oriz.in`.
  It never resolved in DNS (NXDOMAIN). The `CNAME` file was removed and the
  README now gives the GitHub Pages URL as the API base.
- 2026-12-10: `deploy` also runs after each successful `collect` run, so the
  Pages copy no longer stays at the last human push.
- 2026-12-10: Removed the legacy `scripts/scrape.mjs`. It imported
  `cheerio`, which is no longer a dependency, and nothing called it.
  Regenerated `pnpm-lock.yaml`, which still listed `cheerio` and broke
  Dependabot security updates.
- 2026-12-10: Kept as its own repo (live public API, outside consumers).
  The archived `chirag127/oriz-mmi` and `chirag127/fear-greed-index` are
  older duplicates and stay archived.
