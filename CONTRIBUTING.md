# Contributing

## Setup

Requires Node 22 or later. The collector has no dependencies, so there is
nothing to install.

## Run the collector locally

```bash
node scripts/collect.mjs        # collect all sources and write data/
node scripts/verify.mjs         # validate the emitted API
node scripts/check-no-lfs.mjs   # make sure git LFS is not in use
```

## Project structure

- `scripts/collect.mjs`: runs every source adapter in `scripts/sources/` and merges the results into `data/series/*.json` and `data/latest.json`.
- `scripts/registry.mjs`: the list of declared series.
- `scripts/verify.mjs`: checks ranges, dates, index consistency and freshness.
- `scripts/build-readme.mjs` and `scripts/build-site.mjs`: regenerate the README data block and the GitHub Pages site in `_site/`.
- `data/`: committed output, served from GitHub Pages and raw.githubusercontent.com.
- `.github/workflows/scrape.yml` (`collect`): hourly cron that collects, verifies and commits data.
- `.github/workflows/deploy.yml` (`deploy`): builds and deploys the Pages site after a push or a successful collect run.

## Conventions

- Commit direct to `main`.
- Conventional commits: `fix:`, `feat:`, `chore:`, `docs:`.
- `scripts/verify.mjs` is the test. Run it before every push.
- No new runtime dependencies without discussion.
