#!/usr/bin/env node
/**
 * Builds the Fear & Greed site into _site/ from data/latest.json.
 *
 * Self-contained: vendored Oriz CSS, inline site styles and a system-theme
 * controller, with no CDN or template repo. Links work at any mount path.
 */
import { readFileSync, writeFileSync, mkdirSync, cpSync, existsSync, lstatSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyticsSnippet } from './lib/analytics.mjs';
import { SERIES } from './registry.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, '_site');
const d = JSON.parse(readFileSync(join(root, 'data', 'latest.json'), 'utf8'));

const head = d.headline ?? {};
const order = ['mmi', 'cnn-fng', 'crypto-fng', 'india-vix'];
const items = order.filter((k) => head[k]).map((k) => ({ key: k, ...head[k] }));
const num = (n, dp = 2) => (typeof n === 'number' ? n.toFixed(dp) : '—');
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const pct = (v) => Math.max(0, Math.min(100, Number(v) || 0));

const gaugeRows = items.filter((i) => i.key !== 'india-vix').map((i) => {
  const v = pct(i.value);
  const delta = typeof i.value === 'number' && typeof i.previous === 'number' ? i.value - i.previous : null;
  return `<div class="g">
    <div class="gl"><span class="gn">${esc(i.title || i.short)}</span><span class="gv">${num(i.value)}</span></div>
    <div class="track" aria-hidden="true"><i style="width:${v.toFixed(1)}%"></i></div>
    <div class="gm"><span class="zone">${esc(i.zone?.label ?? '—')}</span>
      <span>as of ${esc(i.date)} · prev ${num(i.previous)}${delta === null ? '' : ` · <b class="${delta >= 0 ? 'up' : 'down'}">${delta >= 0 ? '+' : ''}${delta.toFixed(2)}</b>`}</span></div>
  </div>`;
}).join('');

const tableRows = items.map((i) => {
  const delta = typeof i.value === 'number' && typeof i.previous === 'number' ? i.value - i.previous : null;
  return `<tr><td>${esc(i.title || i.key)}</td><td class="n">${num(i.value)}</td>
    <td>${esc(i.zone?.label ?? '—')}</td><td>${esc(i.date ?? '—')}</td>
    <td class="n ${delta === null ? '' : delta >= 0 ? 'up' : 'down'}">${delta === null ? '—' : (delta >= 0 ? '+' : '') + delta.toFixed(2)}</td></tr>`;
}).join('');

const sources = Object.entries(d.sources ?? {});
const healthy = sources.filter(([, status]) => status.ok === true).map(([name]) => name);
const failed = sources.filter(([, status]) => status.ok === false).map(([name]) => name);
const unavailable = Array.isArray(d.unavailable) ? d.unavailable : [];
const chips = (arr) => arr.map((s) => `<span class="chip">${esc(typeof s === 'string' ? s : s.name ?? s)}</span>`).join('');

// Rebuild only generated output, never merge stale local files into a release.
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
mkdirSync(join(out, 'assets'), { recursive: true });
cpSync(join(root, 'scripts', 'assets', 'oriz-design.css'), join(out, 'assets', 'oriz-design.css'));

writeFileSync(join(out, 'index.html'), `<!DOCTYPE html>
<html lang="en" class="oriz-static"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Fear &amp; Greed Index API — market sentiment, four sources</title>
<meta name="description" content="Free static JSON API for market fear and greed: Tickertape MMI, CNN Fear &amp; Greed, Crypto Fear &amp; Greed and India VIX, collected hourly.">
<link rel="stylesheet" href="assets/oriz-design.css">
<script>
(() => {
  const preference = matchMedia('(prefers-color-scheme: dark)');
  const syncTheme = () => document.documentElement.classList.toggle('dark', preference.matches);
  syncTheme();
  preference.addEventListener('change', syncTheme);
})();
</script>
<style>
body{margin:0;font-size:15px;line-height:1.6;-webkit-font-smoothing:antialiased}
.wrap{max-width:1100px;margin:0 auto;padding:0 max(24px,env(safe-area-inset-right)) 0 max(24px,env(safe-area-inset-left))}
main,.card,.gl,.gm,.meta,.links{min-width:0}
.brand{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:18px 0;border-bottom:1px solid var(--border);font-weight:700;letter-spacing:.04em}
.brand .tag{margin-left:auto;font:12px/1.5 var(--font-mono);letter-spacing:.12em;text-transform:uppercase;color:var(--muted-foreground)}
header{padding:48px 0 10px;border:0}
h1{max-width:22ch;margin:0;font-size:clamp(30px,4.6vw,48px);line-height:1.15;letter-spacing:-.035em;text-wrap:balance}
h1,h2{scroll-margin-top:24px;overflow-wrap:anywhere}
p{overflow-wrap:anywhere;text-wrap:pretty}
h1 em{font-style:normal}
.sub{color:var(--muted-foreground);max-width:66ch;margin:16px 0 0;font-size:18px;line-height:1.75}
.meta{display:flex;gap:12px 18px;flex-wrap:wrap;margin-top:20px;font:13px/1.6 var(--font-mono);color:var(--muted-foreground)}
.meta>span,.gm>span{min-width:0;overflow-wrap:anywhere}
section{margin:26px 0}
.card{padding:24px}
.card h2{margin:0 0 16px;font-size:18px;line-height:1.4;font-weight:600;letter-spacing:.01em;text-wrap:balance}
.g{padding:16px 0;border-bottom:1px solid var(--border)}.g:last-child{border:0}
.gl{display:flex;justify-content:space-between;align-items:baseline;gap:12px}
.gn{min-width:0;font-weight:600;overflow-wrap:anywhere}.gv{flex-shrink:0;font:600 24px/1.4 var(--font-mono);font-variant-numeric:tabular-nums}
.track{height:8px;border-radius:var(--radius-sm);background:var(--muted);margin:12px 0 10px;overflow:hidden}
.track i{display:block;height:100%;background:var(--primary)}
.gm{display:flex;gap:8px 12px;flex-wrap:wrap;font:13px/1.6 var(--font-mono);color:var(--muted-foreground)}
.zone{color:var(--foreground);font-weight:700;letter-spacing:.04em}
.table-scroll{max-width:100%;overflow-x:auto;overscroll-behavior-x:contain}
table{width:100%;min-width:560px;border-collapse:collapse;font-variant-numeric:tabular-nums}
th,td{padding:12px 10px;border-bottom:1px solid var(--border);text-align:left;font-size:14px;overflow-wrap:anywhere}
th{color:var(--muted-foreground);font:12px/1.5 var(--font-mono);letter-spacing:.08em;text-transform:uppercase}
td.n{text-align:right;font-family:var(--font-mono)}
tbody tr:hover{background:var(--accent)}
.up{color:var(--foreground)}.down{color:var(--destructive)}
.chip{display:inline-block;max-width:100%;padding:4px 10px;margin:0 6px 6px 0;border:1px solid var(--border);border-radius:var(--radius-sm);font:13px/1.6 var(--font-mono);color:var(--muted-foreground);overflow-wrap:anywhere}
pre{max-width:100%;background:var(--muted);border:1px solid var(--border);border-radius:var(--radius);padding:16px;overflow:auto;overscroll-behavior-x:contain;font:13px/1.6 var(--font-mono);margin:0}
.links{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;font-size:14px}
.links a{display:inline-flex;align-items:center;min-height:44px;max-width:100%;padding:8px 12px;color:var(--foreground);border-radius:var(--radius-sm);text-decoration:underline;text-underline-offset:.2em;overflow-wrap:anywhere;touch-action:manipulation}
.links a:hover{background:var(--accent)}
:focus-visible{outline:2px solid var(--foreground);outline-offset:4px}
.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}
footer{border-top:1px solid var(--border);margin-top:40px;padding:20px 0 max(44px,env(safe-area-inset-bottom));color:var(--muted-foreground);font-size:14px;overflow-wrap:anywhere}
@media(max-width:480px){.wrap{padding-left:max(16px,env(safe-area-inset-left));padding-right:max(16px,env(safe-area-inset-right))}.brand .tag{flex-basis:100%;margin-left:0}header{padding-top:32px}.card{padding:16px}}
@media(forced-colors:active){:focus-visible{outline-color:Highlight}}
</style>${analyticsSnippet()}</head><body><a class="oriz-skip" href="#main">Skip to content</a><div class="wrap">
<div class="brand">FEAR<span>&amp;</span>GREED<span class="tag">Sentiment API</span></div>
<main id="main" tabindex="-1">
<header><h1>Market sentiment, <em>four sources</em>, one JSON.</h1>
<p class="sub">Tickertape Market Mood Index, CNN Fear &amp; Greed, Crypto Fear &amp; Greed and India VIX —
collected hourly by GitHub Actions and served as a free static JSON API.</p>
<div class="meta"><span>updated <b>${esc(d.updated)}</b></span><span>as of <b>${esc(d.asOf)}</b></span><span><b>${esc(d.seriesCount ?? items.length)}</b> series</span></div>
</header>

<section><div class="card oriz-card"><h2>Current readings</h2>${gaugeRows}</div></section>

<section><div class="card oriz-card"><h2 id="indices-heading">All indices</h2>
<div class="table-scroll" role="region" aria-labelledby="indices-heading" tabindex="0">
<table><caption class="sr-only">Current market sentiment readings and changes from the previous reading</caption><thead><tr><th scope="col">Index</th><th scope="col" style="text-align:right">Value</th><th scope="col">Zone</th><th scope="col">As of</th><th scope="col" style="text-align:right">Change</th></tr></thead>
<tbody>${tableRows}</tbody></table></div></div></section>

<section><div class="card oriz-card"><h2>Sources</h2>
<div><span class="chip">healthy</span>${healthy.length ? chips(healthy) : '<span class="chip">none</span>'}</div>
<div><span class="chip">failed</span>${failed.length ? chips(failed) : '<span class="chip">none</span>'}</div>
<div><span class="chip">unavailable</span>${unavailable.length ? chips(unavailable) : '<span class="chip">none</span>'}</div>
</div></section>

<section><div class="card oriz-card"><h2 id="api-heading">API</h2>
<pre tabindex="0" role="region" aria-labelledby="api-heading">GET data/latest.json        # headline snapshot
GET data/series/index.json  # series manifest
GET data/series/&lt;id&gt;.json   # one series' history</pre>
<div class="links"><a href="data/latest.json">data/latest.json</a><a href="data/series/index.json">series catalogue</a><a href="https://github.com/chirag127/fear-greed-index-api">source</a></div>
</div></section>
</main>

<footer>Proprietary indices belong to their publishers; this project only republishes public readings.
Not investment advice.</footer>
</div></body></html>`);

// Public API allowlist: local settings, logs, archives and undeclared data are
// deliberately not release inputs. Symlinked files are not public inputs either.
const publicFiles = ['data/latest.json', 'data/series/index.json',
  ...SERIES.map(({ id }) => `data/series/${id}.json`), 'logo.svg'];
for (const rel of publicFiles) {
  const source = join(root, rel);
  if (!existsSync(source) || !lstatSync(source).isFile()) continue;
  const destination = join(out, rel);
  mkdirSync(dirname(destination), { recursive: true });
  cpSync(source, destination);
}

console.log(`built _site/index.html from ${items.length} headline indices`);
