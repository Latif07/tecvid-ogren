// Shared helpers for the behaviour tests: static server for www/, a page with all external traffic blocked, checks.
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../../../www');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.wasm': 'application/wasm', '.mjs': 'text/javascript' };

function serve(port = 0) {
  const server = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  return new Promise((ok, no) => { server.once('error', no); server.listen(port, () => ok({ url: `http://localhost:${server.address().port}/`, stop: () => new Promise(c => { server.close(c); server.closeAllConnections(); }) })); });
}

let server, browser, failed = 0;

async function start() {
  server = await serve();
  browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
}

// options: lang, storage (localStorage entries, objects are JSON-encoded), routes ([pattern, handler]), init (function), initArg, context, path, scripts, bare (do not wait for the app)
async function openPage(options = {}) {
  const context = await browser.newContext(Object.assign({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }, options.context));
  await context.route(u => u.hostname !== 'localhost', r => r.abort());
  for (const [pattern, handler] of options.routes || []) await context.route(pattern, handler);
  const page = await context.newPage(), errors = [];
  page.setDefaultTimeout(8000);
  page.on('pageerror', e => errors.push(e.message));
  const storage = Object.assign({ 'hk.test': '1' }, options.lang ? { 'tecvid-ogren.dil': options.lang } : {}, options.storage);
  await page.addInitScript(entries => {
    if (sessionStorage.getItem('seeded')) return; // a reload keeps what the app saved
    sessionStorage.setItem('seeded', '1');
    for (const [k, v] of Object.entries(entries)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  }, storage);
  for (const f of options.scripts || []) await page.addInitScript(f);
  if (options.init) await page.addInitScript(options.init, options.initArg);
  await page.goto(server.url + (options.path || ''), { waitUntil: 'domcontentloaded' });
  if (!options.bare) await page.waitForFunction(() => window.__TECVID, null, { timeout: 20000 });
  return { context, page, errors, url: server.url };
}

const profile = (yas, extra = {}) => ({ 'tecvid-ogren.profiller': { aktif: 'p1', liste: [Object.assign({ id: 'p1', ad: 'Test', yas }, extra)] } });

async function check(name, fn) {
  if (process.env.ONLY && !name.includes(process.env.ONLY)) return;
  try { await fn(); console.log('OK   ' + name); }
  catch (e) { if (process.env.STACK) console.log(e.stack); failed++; const at = (String(e.stack).match(/[\w-]+\.test\.js:\d+/) || [''])[0]; console.log('HATA ' + name + ' — ' + (at && at + ' ') + e.message.replace(/\s+/g, ' ').slice(0, 500)); }
}

// A real bug in the app: the assertion describes the CORRECT behaviour. It is expected to fail; if it starts passing, the run fails so the marker gets removed.
async function knownBug(name, fn) {
  if (process.env.ONLY && !name.includes(process.env.ONLY)) return;
  try { await fn(); failed++; console.log('HATA KNOWN BUG no longer reproduces, turn it into a normal check: ' + name); }
  catch (e) { if (e.name !== 'AssertionError') { failed++; console.log('HATA ' + name + ' — ' + e.message.slice(0, 300)); } else console.log('KNOWN-FAILING ' + name + ' — ' + e.message.replace(/\s+/g, ' ').slice(0, 200)); }
}

async function finish() {
  await browser.close(); await server.stop();
  console.log(failed ? `\n${failed} checks failed` : '\nAll checks passed');
  process.exit(failed ? 1 : 0);
}

const run = fn => (async () => { await start(); await fn(); await finish(); })().catch(e => { console.error(e); process.exit(1); });

module.exports = { ROOT, assert, serve, run, openPage, profile, check, knownBug };
