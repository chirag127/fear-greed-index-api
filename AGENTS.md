# AGENTS.md

## What this repo is

`fear-greed-index-api` is a free static JSON API for market sentiment:
Tickertape MMI, CNN Fear and Greed, crypto Fear and Greed, India VIX, NSE
valuation and breadth, and FII/DII flows. GitHub Actions collects the data
every hour and GitHub Pages serves it at
<https://chirag127.github.io/fear-greed-index-api/>. There is no custom domain.

## Layout

- `scripts/collect.mjs`: the collector. Source adapters live in `scripts/sources/`.
- `scripts/registry.mjs`: declared series.
- `scripts/verify.mjs`: the test. It validates `data/` and data freshness.
- `scripts/build-readme.mjs`, `scripts/build-site.mjs`: README data block and Pages site (`_site/`).
- `data/`: committed API output. The collect bot rewrites it every run.
- `.github/workflows/`: `scrape.yml` (collect), `deploy.yml` (Pages), `ci.yml`, `megalinter.yml`.
- `okf/`: OKF v0.3 knowledge bundle. Start at `okf/index.md`.

## Commands

Build (README block and site):

```sh
node scripts/build-readme.mjs && node scripts/build-site.mjs
```

Healthy output ends with `built _site/index.html from 4 headline indices`.

Test:

```sh
node scripts/verify.mjs
```

Healthy output ends with `all checks passed`. It fails when the newest point
is more than 5 days old.

Lint:

```sh
node scripts/check-no-lfs.mjs
```

Healthy output starts with `no git LFS in use`. MegaLinter also runs in CI
and is advisory.

## Constraints

- The repo is public. Keep private details, local paths, work emails and
  secrets out of every commit.
- Default branch is `main`; keep its history linear. Short-lived PR-topic
  branches may prepare a PR before it is open. This permission does not authorize
  automatic commits, pushes, worktrees, PR publication, or deployments. Do not
  switch a shared checkout with unrelated work or another active owner.
- Commit with the GitHub noreply address. Pull with rebase first: the hourly
  bot pushes data commits.
- Do not edit `data/` by hand, and do not edit inside the README
  `DATA:BEGIN`/`DATA:END` block. Scripts generate both.
- Do not rename the repo or move the Pages URL. Outside consumers use it.
- Keep knowledge in `okf/`. Do not create `CLAUDE.md` or `log.md`.

## Knowledge

Read `okf/index.md` first.
