# Security Policy

## Supported versions

Only the latest commit on `main` is supported.

## Scope

This repo collects public market readings and serves static JSON. It holds no user data, no secrets and no authentication. The collector (`scripts/collect.mjs`) reads public URLs over HTTP with Node's native `fetch` and writes JSON files that are committed to the repo. It has no runtime dependencies.

Relevant attack surfaces: GitHub Actions workflow injection, or a compromised source poisoning the served data. `scripts/verify.mjs` range-checks every series before data is committed or deployed.

## Reporting a vulnerability

Use [GitHub Security Advisories](https://github.com/chirag127/fear-greed-index-api/security/advisories/new) to report privately. Alternatively open an issue or contact chirag127 via [github.com/chirag127](https://github.com/chirag127).

Please include what you found, reproduction steps and potential impact. Expect a response within 7 days.
