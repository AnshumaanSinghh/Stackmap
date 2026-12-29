import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { main, openCommand, parseArgs } from '../src/cli.js';
import { exportRef } from '../src/git.js';
import { createMcpHandler } from '../src/mcp.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const fx = (name) => path.join(here, 'fixtures', name);
const BIN = path.join(here, '..', 'bin', 'stackmap.js');

function capture() {
  let out = '';
  let err = '';
  return {
    io: { out: { write: (s) => (out += s), isTTY: false }, err: { write: (s) => (err += s) }, env: { CI: '1' } },
    get out() {
      return out;
    },
    get err() {
      return err;
    },
  };
}

test('parseArgs', () => {
  assert.deepEqual(parseArgs(['why', 'stripe', '-f', 'json', '--libraries', '--out=x.md']), { _: ['why', 'stripe'], format: 'json', libraries: true, out: 'x.md' });
  assert.throws(() => parseArgs(['--format']), /needs a value/);
  assert.throws(() => parseArgs(['readme', '--chekc', '.']), /Unknown option --chekc/);
});

test('cli: mermaid to stdout', async () => {
  const c = capture();
  assert.equal(await main([fx('saas'), '-f', 'mermaid', '-q'], c.io), 0);
  assert.match(c.out, /^flowchart LR/);
});

test('cli: html to a file, no browser in CI', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stackmap-cli-'));
  const out = path.join(dir, 'map.html');
  const c = capture();
  assert.equal(await main([fx('saas'), '-o', out], c.io), 0);
  assert.match(fs.readFileSync(out, 'utf8'), /<!doctype html>/);
  assert.match(c.err, /Stackmap/);
  assert.match(c.err, /api\s+→/);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('cli: why explains with file:line', async () => {
  const c = capture();
  assert.equal(await main(['why', 'stripe', fx('saas')], c.io), 0);
  assert.match(c.out, /Stripe/);
  assert.match(c.out, /apps\/api\/src\/server\.ts:\d+/);
  assert.match(c.out, /If Stripe is down/);
  const miss = capture();
  assert.equal(await main(['why', 'nope-not-here', fx('saas')], miss.io), 1);
});

test('cli: check exits 1 on violations and annotates in GitHub Actions', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stackmap-cli-'));
  fs.cpSync(fx('saas'), dir, { recursive: true });
  fs.writeFileSync(path.join(dir, '.stackmap.json'), JSON.stringify({ rules: [{ deny: 'kind:app -> category:database', message: 'Frontends go through the API' }] }));
  const c = capture();
  c.io.env.GITHUB_ACTIONS = 'true';
  assert.equal(await main(['check', dir], c.io), 1);
  assert.match(c.out, /::error file=apps\/web\/src\/app\/page\.tsx,line=4,title=Stackmap rule::Frontends go through the API/);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('cli: bad input', async () => {
  const c = capture();
  assert.equal(await main([fx('saas'), '-f', 'pdf'], c.io), 2);
  assert.equal(await main(['/definitely/not/here'], c.io), 2);
  assert.equal(await main(['--version'], c.io), 0);
});

test('cli: diff against a git ref in a real repo', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stackmap-git-'));
  fs.cpSync(fx('saas'), dir, { recursive: true });
  const git = (...a) => execFileSync('git', a, { cwd: dir, stdio: 'pipe' });
  git('init', '-q');
  git('-c', 'user.name=t', '-c', 'user.email=t@t', 'add', '-A');
  git('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'base');
  fs.writeFileSync(path.join(dir, 'apps/api/src/search.ts'), "import { MeiliSearch } from 'meilisearch';\nexport const m = new MeiliSearch({ host: process.env.MEILI_HOST });\n");
  const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'apps/api/package.json'), 'utf8'));
  pkg.dependencies.meilisearch = '^0.45.0';
  fs.writeFileSync(path.join(dir, 'apps/api/package.json'), JSON.stringify(pkg, null, 2));
  const out = execFileSync(process.execPath, [BIN, 'diff', 'HEAD', dir, '--no-color'], { encoding: 'utf8', env: { ...process.env, CI: '1' } });
  assert.match(out, /\+ Meilisearch/);
  assert.match(out, /\+ api → Meilisearch/);
  const md = execFileSync(process.execPath, [BIN, 'diff', 'HEAD', dir, '-f', 'md'], { encoding: 'utf8' });
  assert.match(md, /New data stores[\s\S]*Meilisearch/);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('exportRef: symlinks, export-ignore and new folders, without touching the repository', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'stackmap-export-'));
  try {
    const git = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: tmp, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], input: '../outside' }).trim();
    git('init', '-q');
    fs.writeFileSync(path.join(tmp, '.gitattributes'), 'docker-compose.yml export-ignore\n');
    fs.writeFileSync(path.join(tmp, 'docker-compose.yml'), 'services:\n  db:\n    image: postgres:16\n');
    fs.mkdirSync(path.join(tmp, 'app'));
    fs.writeFileSync(path.join(tmp, 'app', 'go.mod'), 'module app\n');
    git('add', '-A');
    // Commit a symlink without creating one on disk (Windows needs a privilege for that).
    git('update-index', '--add', '--cacheinfo', `120000,${git('hash-object', '-w', '--stdin')},link`);
    git('commit', '-qm', 'base');
    fs.mkdirSync(path.join(tmp, 'later'));
    fs.writeFileSync(path.join(tmp, 'later', 'new.txt'), 'x\n');
    git('add', 'later');
    const before = git('status', '--porcelain');

    const all = exportRef(tmp, 'HEAD');
    assert.ok(fs.existsSync(path.join(all.dir, 'docker-compose.yml')), 'export-ignore does not hide files from a diff');
    assert.ok(fs.existsSync(path.join(all.dir, 'app', 'go.mod')));
    assert.ok(!fs.existsSync(path.join(all.dir, 'later')), 'only what the ref holds');
    all.cleanup();
    assert.ok(!fs.existsSync(all.dir));

    const sub = exportRef(path.join(tmp, 'app'), 'HEAD');
    assert.deepEqual(fs.readdirSync(sub.dir), ['go.mod'], 'a subfolder is exported on its own');
    sub.cleanup();
    const fresh = exportRef(path.join(tmp, 'later'), 'HEAD');
    assert.deepEqual(fs.readdirSync(fresh.dir), [], 'a folder that is new since the ref compares with nothing');
    fresh.cleanup();
    assert.equal(git('status', '--porcelain'), before, 'the index and working tree are untouched');
    assert.throws(() => exportRef(tmp, 'no-such-ref'), /git ref not found: no-such-ref/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('cli: a broken config fails the check instead of passing it', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stackmap-cli-'));
  try {
    const run = async (...args) => {
      const c = capture();
      return [await main(['check', dir, ...args], c.io), c.err];
    };
    fs.writeFileSync(path.join(dir, '.stackmap.json'), '{ "rules": [ { "deny": "a -> b" }, ] }');
    let [code, err] = await run();
    assert.equal(code, 1);
    assert.match(err, /config error: \.stackmap\.json/);
    const mcp = createMcpHandler({ root: dir })({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'stackmap_check' } });
    assert.equal(mcp.result.isError, true);
    fs.writeFileSync(path.join(dir, '.stackmap.json'), '{ "rules": { "deny": "a -> b" } }');
    [code, err] = await run();
    assert.equal(code, 1);
    assert.match(err, /"rules" must be an array/);
    [code, err] = await run('--config', 'missing.json');
    assert.equal(code, 1);
    assert.match(err, /Config file not found/);
    // No config at all is fine, and so is one saved with a byte order mark (Windows PowerShell).
    fs.rmSync(path.join(dir, '.stackmap.json'));
    assert.equal((await run())[0], 0);
    fs.writeFileSync(path.join(dir, 'bom.json'), '\uFEFF{ "rules": [ { "deny": "kind:app -> category:database" } ] }');
    assert.equal((await run('--config', 'bom.json'))[0], 0);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('cli: opens paths with spaces and shell characters on every platform', () => {
  assert.deepEqual(openCommand('/tmp/a b&c.html', 'darwin').slice(0, 2), ['open', ['/tmp/a b&c.html']]);
  assert.deepEqual(openCommand('/tmp/a b&c.html', 'linux').slice(0, 2), ['xdg-open', ['/tmp/a b&c.html']]);
  assert.deepEqual(openCommand('C:\\R&D\\a b.html', 'win32'), ['cmd.exe', ['/d', '/s', '/c', '"start "" "C:\\R&D\\a b.html""'], { windowsVerbatimArguments: true }]);
});

test('mcp: initialize, list, call', () => {
  const handle = createMcpHandler({ root: fx('saas') });
  const init = handle({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } });
  assert.equal(init.result.protocolVersion, '2025-06-18');
  assert.equal(init.result.serverInfo.name, 'stackmap');
  assert.equal(handle({ jsonrpc: '2.0', method: 'notifications/initialized' }), null);
  const list = handle({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
  assert.deepEqual(list.result.tools.map((t) => t.name), ['stackmap_overview', 'stackmap_lookup', 'stackmap_impact', 'stackmap_diff', 'stackmap_check']);
  const overview = handle({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'stackmap_overview', arguments: {} } });
  assert.match(overview.result.content[0].text, /## Apps and services/);
  const lookup = handle({ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'stackmap_lookup', arguments: { name: 'postgresql' } } });
  assert.match(lookup.result.content[0].text, /Used by:[\s\S]*db/);
  const impact = handle({ jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'stackmap_impact', arguments: { name: 'PostgreSQL' } } });
  assert.match(impact.result.content[0].text, /web[\s\S]*through db/);
  const bad = handle({ jsonrpc: '2.0', id: 6, method: 'tools/call', params: { name: 'nope' } });
  assert.equal(bad.error.code, -32602);
  assert.equal(handle({ jsonrpc: '2.0', id: 7, method: 'what' }).error.code, -32601);
});

test('mcp: stdio round trip through the real binary', async () => {
  const child = spawn(process.execPath, [BIN, 'mcp', fx('go-orders')], { stdio: ['pipe', 'pipe', 'pipe'] });
  const lines = [];
  let buf = '';
  child.stdout.on('data', (d) => {
    buf += d;
    let i;
    while ((i = buf.indexOf('\n')) !== -1) {
      lines.push(JSON.parse(buf.slice(0, i)));
      buf = buf.slice(i + 1);
    }
  });
  child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-11-25' } })}\n`);
  child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'stackmap_lookup', arguments: { name: 'orders' } } })}\n`);
  child.stdin.end();
  await new Promise((r) => child.on('close', r));
  assert.equal(lines.length, 2);
  assert.match(lines[1].result.content[0].text, /# orders[\s\S]*Gin/);
});
