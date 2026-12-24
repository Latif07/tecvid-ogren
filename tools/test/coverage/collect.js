// Preload (node -r): records V8 JS coverage of every Chromium page a test file opens, without changing the test.
// Output: one JSON file per page in COVERAGE_DIR, restricted to own scripts served from localhost.
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');

const OUT = process.env.COVERAGE_DIR;
const VENDOR = /\/js\/(firebase\/|ort\/|capacitor\.js|jspdf\.umd\.min\.js)/;
let seq = 0;

function dump(entries) {
  const own = entries.filter(e => /^http:\/\/(localhost|127\.0\.0\.1)/.test(e.url) && !VENDOR.test(e.url) && e.source);
  fs.writeFileSync(path.join(OUT, `${process.pid}-${++seq}.json`), JSON.stringify(own.map(e => ({ url: new URL(e.url).pathname, source: e.source, functions: e.functions }))));
}

async function watch(page) {
  if (page.__covered) return page;
  page.__covered = true;
  await page.coverage.startJSCoverage({ resetOnNavigation: false });
  let done = false;
  const flush = async () => { if (done) return; done = true; try { dump(await page.coverage.stopJSCoverage()); } catch (e) { } };
  page.__flush = flush;
  const close = page.close.bind(page);
  page.close = async (...a) => { await flush(); return close(...a); };
  return page;
}

function wrapContext(context) {
  const newPage = context.newPage.bind(context), close = context.close.bind(context), pages = [];
  context.newPage = async () => { const p = await watch(await newPage()); pages.push(p); return p; };
  context.__flush = async () => { for (const p of pages) if (p.__flush) await p.__flush(); };
  context.close = async (...a) => { await context.__flush(); return close(...a); };
  return context;
}

if (OUT) {
  fs.mkdirSync(OUT, { recursive: true });
  const launch = chromium.launch.bind(chromium);
  chromium.launch = async options => {
    // no test may reach a real service: nothing but localhost resolves (routes set by a test still answer first)
    const offline = ['--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost'];
    const browser = await launch(Object.assign({}, options, { args: [...((options && options.args) || []), ...offline] }));
    const newContext = browser.newContext.bind(browser), close = browser.close.bind(browser), contexts = [];
    browser.newContext = async o => { const c = wrapContext(await newContext(o)); contexts.push(c); return c; };
    browser.newPage = async o => (await browser.newContext(o)).newPage();
    browser.close = async (...a) => { for (const c of contexts) await c.__flush(); return close(...a); };
    return browser;
  };
}
