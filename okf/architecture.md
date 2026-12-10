---
type: Architecture
description: How the collector, committed data, workflows and GitHub Pages fit together.
tags: [architecture, github-actions, github-pages, data]
generated: { by: claude-code, at: 2026-12-10 }
---

# Architecture

- The repo is a git-as-database static API. `scripts/collect.mjs` runs the
  source adapters in `scripts/sources/` (tickertape, nse, cnn, crypto,
  yahoo) and merges into `data/series/<id>.json`, `data/series/index.json`
  and `data/latest.json`. It uses Node's native `fetch` and has no
  dependencies.
- `scripts/registry.mjs` declares 82 series (2026-12-10).
- Workflow `collect` (`.github/workflows/scrape.yml`) runs hourly. It
  resets onto `origin/main`, collects, verifies, regenerates the README
  data block and pushes with `GITHUB_TOKEN`.
- Workflow `deploy` builds `_site/` with `scripts/build-site.mjs` and
  deploys it to GitHub Pages. Pushes made with `GITHUB_TOKEN` do not trigger
  push workflows, so `deploy` also runs on `workflow_run` after a successful
  `collect` run.
- Workflow `ci` calls the shared
  `chirag127/workflows/.github/workflows/ci-data-scrape-api.yml@main`
  (pnpm install, advisory lint, JSON parse check).
- Hosting: GitHub Pages at <https://chirag127.github.io/fear-greed-index-api/>
  plus raw.githubusercontent.com. There is no custom domain.
- The root `index.html` and `manifest.webmanifest` are legacy files. The
  Pages site comes from `scripts/build-site.mjs`, not from them.
- Workspace placement: a nested submodule of the `chirag127/data` umbrella.
