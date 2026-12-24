import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

const repo = fileURLToPath(new URL('../../', import.meta.url));
function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'fgi-repair-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  cpSync(join(repo, 'scripts'), join(root, 'scripts'), { recursive: true });
  put(root, 'data/series/mmi.json', JSON.stringify({ id: 'mmi', points: [['2026-12-22', 40]] }));
  put(root, 'data/series/index.json', JSON.stringify({ count: 1, series: [{ id: 'mmi' }] }));
  put(root, 'data/latest.json', JSON.stringify({
    updated: '2026-12-24T00:00:00Z', asOf: '2026-12-24', seriesCount: 1,
    headline: { mmi: { title: 'Synthetic MMI', value: 42, previous: 40, date: '2026-12-24', zone: { label: 'Fear', color: '#e67e22' } } },
    sources: { tickertape: { ok: true }, cnn: { ok: false, error: 'synthetic failure' } }, unavailable: ['india-vix'],
  }));
  put(root, 'README.md', '# Fixture\n\n<!-- DATA:BEGIN -->\n<!-- DATA:END -->\n');
  put(root, 'deny-network.mjs', "globalThis.fetch = () => { throw new Error('Network forbidden in fixture'); };\n");
  return root;
}
function put(root, path, text) {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
}
function run(root, ...args) {
  const result = spawnSync(process.execPath, ['--import', pathToFileURL(join(root, 'deny-network.mjs')).href, ...args], {
    cwd: root, encoding: 'utf8', timeout: 10000,
    env: { ...process.env, PUBLIC_GA4_ID: '', PUBLIC_GA_HOSTS: '' },
  });
  assert.equal(result.status, 0, result.stderr || result.stdout || String(result.error));
  return result.stdout;
}
function tree(root, path = 'data') {
  return readdirSync(join(root, path), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? tree(root, `${path}/${e.name}`) : [[`${path}/${e.name}`, readFileSync(join(root, path, e.name), 'utf8')]]);
}
function sources(root) {
  for (const name of ['yahoo', 'tickertape', 'nse', 'cnn', 'crypto']) {
    put(root, `scripts/sources/${name}.mjs`, `export async function collect() { return ${JSON.stringify(name === 'tickertape' ? { series: { mmi: [['2026-12-24', 42]] }, snapshot: { date: '2026-12-24' } } : { series: {} })}; }\nexport function deriveFlowCumulatives() { return {}; }\n`);
  }
}

test('collector dry-run leaves every stored byte unchanged', (t) => {
  const root = fixture(t);
  sources(root);
  const before = tree(root);
  run(root, 'scripts/collect.mjs', '--dry-run');
  assert.deepEqual(tree(root), before);
});

test('normal collector merges history and persists matching catalogue and snapshot', (t) => {
  const root = fixture(t);
  sources(root);
  run(root, 'scripts/collect.mjs');
  const series = JSON.parse(readFileSync(join(root, 'data/series/mmi.json')));
  const index = JSON.parse(readFileSync(join(root, 'data/series/index.json')));
  const latest = JSON.parse(readFileSync(join(root, 'data/latest.json')));
  assert.deepEqual(series.points, [['2026-12-22', 40], ['2026-12-24', 42]]);
  assert.equal(index.series.find((s) => s.id === 'mmi').points, 2);
  assert.equal(latest.headline.mmi.previous, 40);
  assert.equal(latest.headline.mmi.value, 42);
});

test('corrupt stored history aborts instead of silently discarding old points', (t) => {
  const root = fixture(t);
  put(root, 'data/series/mmi.json', '{broken history');
  run(root, '--input-type=module', '-e', "import assert from 'node:assert/strict'; import {readSeries} from './scripts/lib/util.mjs'; assert.throws(() => readSeries('mmi'), /JSON|Unexpected|property/i);");
  assert.equal(readFileSync(join(root, 'data/series/mmi.json'), 'utf8'), '{broken history');
});

for (const kind of ['series', 'snapshot']) test(`${kind} write failure preserves last-known-good bytes and cleans staging files`, (t) => {
  const root = fixture(t);
  const path = kind === 'series' ? 'data/series/mmi.json' : 'data/latest.json';
  run(root, '--input-type=module', '-e', `
    import assert from 'node:assert/strict';
    import fs from 'node:fs';
    import { syncBuiltinESMExports } from 'node:module';
    const target = ${JSON.stringify(path)};
    const before = fs.readFileSync(target, 'utf8');
    const original = fs.writeFileSync;
    fs.writeFileSync = (file, ...args) => { original(file, '{partial', ...args.slice(1)); throw new Error('synthetic disk full'); };
    syncBuiltinESMExports();
    const util = await import('./scripts/lib/util.mjs');
    assert.throws(() => ${kind === 'series' ? "util.writeSeries('mmi', [['2026-12-24',42]])" : "util.writeJson('latest.json', {updated: 'new'})"}, /synthetic disk full/);
    assert.equal(fs.readFileSync(target, 'utf8'), before);
  `);
  assert.deepEqual(tree(root).map(([name]) => name).sort(), ['data/latest.json', 'data/series/index.json', 'data/series/mmi.json']);
});

test('site build publishes only API allowlist, not local files or stale output', (t) => {
  const root = fixture(t);
  put(root, 'data/.env.local', 'SYNTHETIC_SECRET=not-real');
  put(root, 'data/debug.log', 'synthetic log');
  put(root, 'data/customer.json', '{"synthetic":true}');
  put(root, '_site/stale.log', 'synthetic stale output');
  run(root, 'scripts/build-site.mjs');
  assert.deepEqual(tree(root, '_site').map(([name]) => name).sort(), ['_site/data/latest.json', '_site/data/series/index.json', '_site/data/series/mmi.json', '_site/index.html']);
});

test('site and README show real source health and working catalogue navigation', (t) => {
  const root = fixture(t);
  run(root, 'scripts/build-site.mjs');
  run(root, 'scripts/build-readme.mjs');
  const html = readFileSync(join(root, '_site/index.html'), 'utf8');
  const readme = readFileSync(join(root, 'README.md'), 'utf8');
  assert.match(html, /healthy<\/span>.*tickertape/);
  assert.match(html, /failed<\/span>.*cnn/);
  assert.match(html, /href="data\/series\/index\.json"/);
  assert.doesNotMatch(html, /GET data\/index\.json/);
  assert.match(readme, /Healthy: `tickertape`/);
  assert.match(readme, /Failed: `cnn`/);
});
