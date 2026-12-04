// Prototype site test: node tools/test/site.js
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..', 'site');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  const f = path.join(root, req.url.split('?')[0] === '/' ? 'index.html' : req.url.split('?')[0]);
  fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[path.extname(f)] || 'text/plain' }); res.end(d); });
});
const check = (ok, msg) => { console.log((ok ? 'OK   ' : 'FAIL ') + msg); if (!ok) process.exitCode = 1; };
(async () => {
  await new Promise(r => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/`;
  const url = base + '?demo=1&gate=1';
  const browser = await chromium.launch(); const page = await browser.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(url);
  check(await page.locator('.card').count() === 3, '3 story cards drawn');
  // Gate: wrong answer blocked
  await page.locator('.card .play').first().click();
  check(await page.locator('#gate').isVisible(), 'parent gate opens');
  await page.fill('#gate-a', '1'); await page.click('#gate-form button:not(.ghost)');
  check(await page.locator('#gate-err').isVisible() && await page.locator('#player').isHidden(), 'wrong answer is rejected');
  // Right answer
  const q = (await page.textContent('#gate-q')).split('×').map(Number);
  await page.fill('#gate-a', String(q[0] * q[1])); await page.click('#gate-form button:not(.ghost)');
  check(await page.locator('#player').isVisible(), 'player opens after correct answer');
  // Ends by itself, no autoplay
  await page.waitForSelector('#p-end:not([hidden])', { timeout: 5000 });
  check(/Kazanım/.test(await page.textContent('#p-lesson')), 'episode ends on its own with lesson');
  await page.waitForTimeout(800);
  check(await page.locator('#p-text').innerText() === '', 'no next episode starts automatically');
  // Sleep timer
  await page.click('#p-close');
  await page.locator('.card .play').nth(2).click();
  const q2 = (await page.textContent('#gate-q')).split('×').map(Number);
  await page.fill('#gate-a', String(q2[0] * q2[1])); await page.click('#gate-form button:not(.ghost)');
  await page.selectOption('#p-timer', '1');
  await page.waitForFunction(() => /zamanlayıcı/.test(document.getElementById('p-text').textContent), null, { timeout: 3000 });
  check(true, 'sleep timer stops playback');
  // Default: no parent gate, play starts directly
  await page.goto(base + '?demo=1');
  await page.locator('.card .play').first().click();
  check(await page.locator('#gate').isHidden() && await page.locator('#player').isVisible(), 'no gate by default: play starts directly');
  check(errors.length === 0, 'no console errors' + (errors.length ? ': ' + errors[0] : ''));
  await browser.close(); server.close();
})();
