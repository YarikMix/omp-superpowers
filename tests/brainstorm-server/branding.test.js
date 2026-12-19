// Проверяем реальный HTML: локальная подпись не загружает внешние ресурсы.
const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');

const REPO_ROOT = path.join(__dirname, '../..');
const SCRIPT_DIR = path.join(REPO_ROOT, 'skills/brainstorming/scripts');
const PACKAGE_VERSION = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8')).version;
const TOKEN = 'testtoken-branding-0123456789abcdef';

function fetchHtml(port, authenticated = true) {
  return new Promise((resolve, reject) => {
    const headers = authenticated ? { Cookie: `brainstorm-key-${port}=${TOKEN}` } : {};
    http.get(`http://localhost:${port}/`, { headers }, res => {
      let body = '';
      res.on('data', chunk => { body += chunk; });
      res.on('end', () => resolve({ status: res.statusCode, body }));
    }).on('error', reject);
  });
}

async function withServer({ version = PACKAGE_VERSION, fragment = false, env = {} }, fn) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'brainstorm-branding-'));
  const scripts = path.join(root, 'skills/brainstorming/scripts');
  fs.cpSync(SCRIPT_DIR, scripts, { recursive: true });
  if (version !== null) fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ version }));
  const session = path.join(root, 'session');
  fs.mkdirSync(path.join(session, 'content'), { recursive: true });
  if (fragment) fs.writeFileSync(path.join(session, 'content/screen.html'), '<h2>Pick a layout</h2>');
  const server = spawn(process.execPath, [path.join(scripts, 'server.cjs')], {
    env: { ...process.env, BRAINSTORM_PORT: '0', BRAINSTORM_DIR: session, BRAINSTORM_TOKEN: TOKEN, ...env }
  });
  try {
    const info = await new Promise((resolve, reject) => {
      let stdout = '';
      let stderr = '';
      const timer = setTimeout(() => reject(new Error(`Server startup timeout: ${stderr}`)), 5000);
      server.stderr.on('data', data => { stderr += data; });
      server.stdout.on('data', data => {
        stdout += data;
        for (const line of stdout.split('\n')) {
          if (!line.includes('"server-started"')) continue;
          clearTimeout(timer);
          resolve(JSON.parse(line));
          break;
        }
      });
      server.once('error', error => { clearTimeout(timer); reject(error); });
      server.once('exit', code => { clearTimeout(timer); reject(new Error(`Server exited: ${code}: ${stderr}`)); });
    });
    assert(info.port > 0, 'startup must report the actual OS-selected port');
    assert.strictEqual(new URL(info.url).port, String(info.port), 'URL must use the bound port');
    await fn(info.port);
  } finally {
    if (server.exitCode === null && server.signalCode === null) {
      server.kill();
      await new Promise(resolve => server.once('exit', resolve));
    }
    fs.rmSync(root, { recursive: true, force: true });
  }
}

function assertLocalBranding(html, version) {
  assert(html.includes(`Superpowers v${version}`), 'branding should show package version or unknown');
  assert(/<a href="https:\/\/github.com\/YarikMix\/omp-superpowers">/.test(html), 'brand should link to the personal project');
  assert(!/<img\b/i.test(html), 'built-in pages must not load a branding image');
  assert(!/\b(?:src|srcset|poster)\s*=\s*["'][^"']*(?:https?:)?\/\//i.test(html), 'no remote resource attributes');
  assert(!/url\(\s*["']?(?:https?:)?\/\//i.test(html), 'no remote CSS resources');
  assert(!html.includes('primeradiant.com'), 'no external branding or version request');
}

async function main() {
  let passed = 0;
  let failed = 0;
  for (const env of [{}, { SUPERPOWERS_DISABLE_TELEMETRY: 'true' }, { SUPERPOWERS_DISABLE_TELEMETRY: 'false', DISABLE_TELEMETRY: '0' }]) {
    for (const fragment of [false, true]) {
      const name = `${fragment ? 'fragment' : 'waiting'} stays local with ${JSON.stringify(env)}`;
      try {
        await withServer({ fragment, env }, async port => {
          const { status, body } = await fetchHtml(port);
          assert.strictEqual(status, 200);
          assertLocalBranding(body, PACKAGE_VERSION);
          assert(body.includes(fragment ? 'Pick a layout' : 'Waiting for the agent'), 'expected screen content');
          if (fragment) assert(body.includes('<div class="status">Connecting…</div>'));
          const denied = await fetchHtml(port, false);
          assert.strictEqual(denied.status, 403, 'session key must remain required');
        });
        console.log(`PASS: ${name}`);
        passed++;
      } catch (error) {
        console.error(`FAIL: ${name}: ${error.stack}`);
        failed++;
      }
    }
  }
  for (const fragment of [false, true]) {
    try {
      await withServer({ version: null, fragment }, async port => {
        const { body } = await fetchHtml(port);
        assertLocalBranding(body, 'unknown');
      });
      console.log(`PASS: missing package uses unknown (${fragment ? 'fragment' : 'waiting'})`);
      passed++;
    } catch (error) {
      console.error(`FAIL: missing package: ${error.stack}`);
      failed++;
    }
  }
  console.log(`Results: ${passed} passed, ${failed} failed`);
  if (failed) process.exitCode = 1;
}

main().catch(error => { console.error(error); process.exitCode = 1; });
