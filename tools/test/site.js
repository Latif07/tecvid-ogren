// Prototype site test: node tools/test/site.js
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const root = path.join(__dirname, '..', '..', 'site');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  const f = path.join(root, req.url.split('?')[0] === '/' ? 'index.html' : req.url.split('?')[0]);
  fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[path.extname(f)] || 'text/plain' }); res.end(d); });
});
const check = (ok, msg) => { console.log((ok ? 'OK   ' : 'FAIL ') + msg); if (!ok) process.exitCode = 1; };
// 0.1 s silent mono 8 kHz WAV
function silentWav() {
  const n = 800, b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(16000, 28);
  b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  return b;
}
const solveGate = async page => {
  const q = (await page.textContent('#gate-q')).split('×').map(Number);
  await page.fill('#gate-a', String(q[0] * q[1])); await page.click('#gate-form button:not(.alt)');
};
(async () => {
  await new Promise(r => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ permissions: ['microphone'], acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

  // Parent gate (opt-in with ?gate=1)
  await page.goto(base + '?demo=1&gate=1');
  check(await page.locator('.card').count() === 7 && await page.locator('.group').count() === 2, '7 story cards in 2 groups drawn');
  const n = await page.evaluate(() => STORIES[0].paragraphs.length), first = await page.evaluate(() => STORIES[0].id);
  await page.locator('.card .play').first().click();
  check(await page.locator('#gate').isVisible(), 'parent gate opens');
  await page.fill('#gate-a', '1'); await page.click('#gate-form button:not(.alt)');
  check(await page.locator('#gate-err').isVisible() && await page.locator('#player').isHidden(), 'wrong answer is rejected');
  await solveGate(page);
  check(await page.locator('#player').isVisible(), 'player opens after correct answer');
  await page.waitForSelector('#p-end:not([hidden])', { timeout: 5000 });
  check(/Bugün öğrendik/.test(await page.textContent('#p-lesson')), 'episode ends on its own with lesson');
  await page.waitForTimeout(800);
  check(await page.locator('#p-text').innerText() === '', 'no next episode starts automatically');
  // Replay button
  await page.click('#p-again');
  check(await page.locator('#p-end').isHidden() && await page.locator('#p-dots i').count() === n, 'replay restarts the story');
  await page.click('#p-home');
  // Sleep timer
  await page.locator('.card .play').nth(2).click(); await solveGate(page);
  await page.click('#p-timers [data-min="5"]');
  await page.waitForFunction(() => /zamanlayıcı/.test(document.getElementById('p-text').textContent), null, { timeout: 3000 });
  check(true, 'sleep timer stops playback');

  // Default: no gate
  await page.goto(base + '?demo=1');
  await page.locator('.card .play').first().click();
  check(await page.locator('#gate').isHidden() && await page.locator('#player').isVisible(), 'no gate by default: play starts directly');

  // Recorded narration is used when available
  const asked = [];
  await page.route('**/audio/**', r => { asked.push(r.request().url()); r.fulfill({ status: 200, contentType: 'audio/wav', body: silentWav() }); });
  await page.goto(base + '?demo=1&audio=1');
  await page.locator('.card .play').first().click();
  await page.waitForSelector('#p-end:not([hidden])', { timeout: 8000 });
  check(asked.length === n && asked[0].endsWith(first + '/1.wav'), 'recorded files requested, one per paragraph (' + asked.length + ')');

  // Calm Turkish voice: the best Turkish voice is chosen, spoken slowly; no Turkish voice -> no foreign voice
  const vp = await ctx.newPage();
  await vp.addInitScript(() => {
    window.__spoken = [];
    const voices = [{ name: 'Basic Turkish', lang: 'tr-TR' }, { name: 'Microsoft Emel Online (Natural)', lang: 'tr-TR' }, { name: 'English Voice', lang: 'en-US' }];
    window.speechSynthesis.getVoices = () => voices;
    window.speechSynthesis.speak = u => { window.__spoken.push({ v: u.voice && u.voice.name, rate: u.rate, lang: u.lang }); setTimeout(() => u.onend && u.onend(), 20); };
    window.speechSynthesis.cancel = () => {};
    window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };   // accepts plain fake voices
  });
  await vp.goto(base);
  await vp.locator('.card .play').first().click();
  await vp.waitForSelector('#p-end:not([hidden])', { timeout: 5000 });
  const sp = await vp.evaluate(() => window.__spoken);
  check(sp.length === n && sp.every(x => /Natural/.test(x.v) && x.rate <= 0.85 && x.lang === 'tr-TR'), 'best Turkish voice, slow rate used for every paragraph');
  await vp.close();

  // Recording studio: record 2 paragraphs with a fake mic, download zip, verify it
  await page.goto(base + 'record.html');
  for (const i of [0, 1]) {
    await page.locator('li').nth(i).locator('.rec-btn').click();
    await page.waitForTimeout(900);
    await page.locator('li').nth(i).locator('.rec-btn').click();
    await page.waitForSelector(`li:nth-child(${i + 1}).done`, { timeout: 5000 });
  }
  check(/2 \/ \d+/.test(await page.textContent('#count')), 'studio saved 2 of 6 takes');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#zip')]);
  const zipPath = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'zip-')), 'out.zip');
  await dl.saveAs(zipPath);
  const out = execFileSync('python3', ['-I', '-c',
    'import sys,zipfile;z=zipfile.ZipFile(sys.argv[1]);print(z.testzip());print(",".join(z.namelist()));' +
    'd=z.read(z.namelist()[0]);print(d[:4].decode(),len(d)>1000)', zipPath]).toString().trim().split('\n');
  check(out[0] === 'None' && out[1] === `audio/${first}/1.wav,audio/${first}/2.wav` && out[2] === 'RIFF True', 'zip is valid with audio/<id>/<n>.wav entries');

  check(errors.length === 0, 'no console errors' + (errors.length ? ': ' + errors[0] : ''));
  await browser.close(); server.close();
})();
