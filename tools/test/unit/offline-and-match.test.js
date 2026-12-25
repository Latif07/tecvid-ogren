// Service worker caching rules, the "find my reciter" measurement and screen, and the new-version banner of the web build.
const { run, serve, openPage, profile, check, assert } = require('./harness');
const fakeMedia = require('./fake-media');

// The worker runs in a plain page: its event listeners are captured and called with stand-in events; the cache storage is the real one.
const loadWorker = async () => {
  const p = await openPage({ routes: [['**/sw-host.html', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><title>sw</title>' })]], path: 'sw-host.html', bare: true });
  await p.page.evaluate(() => new Promise((ok, no) => {
    const listeners = {}; window.addEventListener = (n, f) => { listeners[n] = f; };
    window.__skip = 0; window.__claim = 0; window.skipWaiting = async () => { window.__skip++; }; window.clients = { claim: async () => { window.__claim++; } };
    window.__net = []; window.__offline = false; window.__status = 200;
    window.fetch = async (req) => { const url = typeof req === 'string' ? req : req.url; window.__net.push(url); if (window.__offline) throw new TypeError('offline'); return new Response('net:' + url, { status: window.__status }); };
    const add = Cache.prototype.add; Cache.prototype.add = async function (u) { if (/sureler/.test(u)) throw new Error('missing'); return this.put(u, new Response('pre:' + u)); };
    window.__fire = async (name, request) => {
      const waits = []; let response;
      listeners[name]({ request, waitUntil: p => waits.push(p), respondWith: p => { response = p; } });
      await Promise.all(waits);
      if (response === undefined) return null;
      try { return await (await response).text(); } catch (e) { return 'error:' + e.message; }
    };
    const s = document.createElement('script'); s.src = 'sw.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s);
  }));
  return p;
};

run(async () => {
  await check('service worker: caches the app shell, drops old caches, keeps the data caches', async () => {
    const { page, context, errors } = await loadWorker();
    const r = await page.evaluate(async () => {
      await caches.open('tecvid-old'); await window.__fire('install'); await window.__fire('activate');
      const keys = (await caches.keys()).sort();
      const count = async k => (await (await caches.open(k)).keys()).length;
      return { keys, skip: window.__skip, claim: window.__claim, shell: await count('tecvid-SURUM_YER'), data: await count('tecvid-kuran-KURAN_YER'), font: await count('tecvid-font-1'), where: ['/kuran/x.json', '/model/m.onnx', '/js/ort/a.js', '/js/app.js'].map(cacheFor) };
    });
    assert.deepStrictEqual(r.keys, ['tecvid-SURUM_YER', 'tecvid-font-1', 'tecvid-kuran-KURAN_YER']);
    assert.ok(r.shell > 30 && r.data === 2, JSON.stringify(r));
    assert.deepStrictEqual([r.skip, r.claim, r.font], [1, 1, 1]);
    assert.deepStrictEqual(r.where, ['tecvid-kuran-KURAN_YER', 'tecvid-model-MODEL_YER', 'tecvid-model-MODEL_YER', 'tecvid-SURUM_YER']);
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('service worker: network first for app files, cache first for data, cached copy when offline', async () => {
    const { page, context } = await loadWorker();
    const r = await page.evaluate(async () => {
      const get = (path, extra) => window.__fire('fetch', Object.assign(new Request(new URL(path, location.href)), extra));
      const out = {};
      out.fresh = await get('js/app.js'); await new Promise(r => setTimeout(r, 100));
      out.data = await get('kuran/1.json'); await new Promise(r => setTimeout(r, 100));
      const before = window.__net.length; out.dataAgain = await get('kuran/1.json'); out.dataFetched = window.__net.length - before;
      window.__status = 404; out.missing = await get('js/none.js'); window.__status = 200;
      await (await caches.open('tecvid-SURUM_YER')).put('index.html', new Response('shell'));
      window.__offline = true;
      out.offline = await get('js/app.js?v=2'); out.navigate = await window.__fire('fetch', { url: location.origin + '/somewhere', method: 'GET', mode: 'navigate' }).catch(e => e.message);
      out.fail = await get('js/unknown.js');
      out.post = await window.__fire('fetch', new Request(new URL('x', location.href), { method: 'POST' }));
      out.other = await window.__fire('fetch', new Request('https://example.invalid/a.mp3'));
      window.__offline = false;
      out.font = await window.__fire('fetch', new Request('https://webdosya.diyanet.gov.tr/kuran/kuranikerim/dosyalar/font/KuranKerimFontHamdullah.ttf'));
      return out;
    });
    assert.match(r.fresh, /^net:.*js\/app\.js/); assert.match(r.data, /^net:/);
    assert.strictEqual(r.dataAgain, r.data); assert.strictEqual(r.dataFetched, 0, 'data is served from the cache');
    assert.match(r.missing, /none\.js/);
    assert.match(r.offline, /app\.js$/); assert.strictEqual(r.navigate, 'shell'); assert.match(r.fail, /^error:offline/);
    assert.deepStrictEqual([r.post, r.other], [null, null]);
    assert.match(r.font, /^net:/);
    await context.close();
  });

  await check('offline Quran: after the download unopened surahs read without a network; removing frees the files', async () => {
    const { page, context, errors } = await openPage({ storage: profile('buyuk'), context: { serviceWorkers: 'allow' } });
    // Own server, so it can really be shut down: setOffline does not reach the worker's own requests in every Chromium.
    let own = await serve(); const port = Number(new URL(own.url).port);
    await page.goto(own.url); await page.waitForFunction(() => window.__TECVID);
    // index.html registers the worker on https only, so the test does it on localhost
    await page.evaluate(async () => { await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; });
    await page.reload(); await page.waitForFunction(() => window.__TECVID && navigator.serviceWorker.controller);
    const settings = () => page.evaluate(() => { window.__TECVID.git('ayarlar'); document.querySelector('[data-bol="i"]').open = true; });
    await settings();
    await page.click('#offlineStart');
    await page.waitForFunction(() => !offlineJob && document.querySelector('#offlineQuran .yesil'), null, { timeout: 60000 });
    await context.setOffline(true); await own.stop();
    await page.reload(); await page.waitForFunction(() => window.__TECVID);
    assert.strictEqual(await page.evaluate(() => fetch('manifest-not-cached.json').then(() => 'network', () => 'offline')), 'offline');
    const read = await page.evaluate(async () => { const x = await loadSurah(2); await loadMeal(2); return x.ayet.length; });
    assert.strictEqual(read, 286);
    await page.evaluate(() => window.__TECVID.git('sayfa', 300));
    await page.waitForFunction(() => !/Yükleniyor/.test(document.querySelector('main').textContent) && /[\u0621-\u064A]{3}/.test(document.querySelector('main').textContent));
    await context.setOffline(false); own = await serve(port);
    await settings();
    await page.click('#offlineRemove'); await page.click('[data-c="0"]');   // cancel keeps everything
    assert.strictEqual(await page.evaluate(async () => (await offlineMissing(await offlineCache())).length), 0);
    await page.click('#offlineRemove'); await page.click('[data-c="1"]');
    await page.waitForSelector('#offlineStart');
    const after = await page.evaluate(async () => ({ saved: (await offlineSaved()).length, shell: !!(await (await offlineCache()).match('kuran/index.json')), wanted: offlineFlag(OFFLINE_WANTED), link: !!document.querySelector('#offlineRemove') }));
    assert.deepStrictEqual(after, { saved: 0, shell: true, wanted: false, link: false });
    assert.deepStrictEqual(errors, []);
    await context.close(); await own.stop();
  });

  await check('offline Quran: a full device stops the download with a message and keeps the button', async () => {
    const { page, context, errors } = await openPage({ storage: profile('buyuk') });
    await page.evaluate(async () => {
      await caches.open('tecvid-kuran-test');
      Cache.prototype.put = async () => { throw new DOMException('full', 'QuotaExceededError'); };
      window.__TECVID.git('ayarlar'); document.querySelector('[data-bol="i"]').open = true; await showOfflineQuran();
    });
    await page.click('#offlineStart');
    await page.waitForFunction(() => /yer kalmadı/.test(document.body.textContent) && !offlineJob && document.querySelector('#offlineStart'));
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('reciter match: pitch, range and speed are measured and compared independently of the octave', async () => {
    const { page, context } = await openPage({ storage: profile('buyuk') });
    const r = await page.evaluate(async () => {
      await new Promise(ok => { const s = document.createElement('script'); s.src = 'js/hocabul.js'; s.onload = ok; document.head.appendChild(s); });
      const H = window.HocaBul, tone = (hz, sec) => { const x = new Float32Array(H.SR * sec); for (let i = 0; i < x.length; i++) x[i] = i < x.length / 3 ? 0 : 0.5 * Math.sin(2 * Math.PI * hz * i / H.SR); return x; };
      const low = H.ozellik(tone(110, 3)), high = H.ozellik(tone(220, 3)), quiet = H.ozellik(new Float32Array(H.SR * 2)), short = H.ozellik(new Float32Array(1000));
      const noise = H.ozellik(tone(110, 0.55));
      const cmp = H.karsilastir(high, low), near = H.enYakin(low, [{ perde: null }, { id: 'a', perde: high.perde + 5, aralik: 3, sure: low.sure * 2 }, { id: 'b', perde: high.perde, aralik: low.aralik, sure: low.sure }], 2);
      return { low, high, quiet, short, noise, cmp, near: near.map(x => x.kari.id) };
    });
    assert.ok(Math.abs(r.low.hz - 110) <= 1 && Math.abs(r.high.hz - 220) <= 2, `${r.low.hz} ${r.high.hz}`);
    assert.ok(Math.abs(r.high.perde - r.low.perde - 12) < 0.2 && r.low.aralik < 0.5);
    assert.deepStrictEqual([r.quiet, r.short, r.noise], [null, null, null]);
    assert.strictEqual(r.cmp.oktav, 1); assert.ok(Math.abs(r.cmp.perdeFark) < 0.2);
    assert.deepStrictEqual(r.near, ['b', 'a']);
    await context.close();
  });

  await check('reciter match screen: record Al-Fatiha, see three reciters, listen and choose one', async () => {
    const reciters = {};   // filled once the app's reciter list is known
    const { page, context, errors } = await openPage({ storage: Object.assign({ 'tecvid-ogren.v1': { ayar: { tur: 1 } } }, profile('buyuk')), scripts: [fakeMedia],
      routes: [['**/data/kari-ses.json', r => r.fulfill({ json: { kariler: reciters } })]] });
    const ids = await page.evaluate(() => RECITERS.map(k => k.id));
    ids.forEach((id, i) => { reciters[id] = { perde: 12 + (i % 7), aralik: 4 + (i % 3), sure: 20 + i }; });
    const measure = o => page.evaluate(o => { window.__measure = o; }, o);
    await page.evaluate(async () => {
      await loadTeacherMatchData();
      window.HocaBul.ozellik = () => window.__measure;
      window.AudioContext = class { decodeAudioData(b, ok) { ok({ duration: 1 }); } close() { } };
      window.OfflineAudioContext = class { createBufferSource() { return { connect() { }, start() { } }; } async startRendering() { return { getChannelData: () => new Float32Array(16000) }; } };
      window.__now = 0; const now = Date.now; Date.now = () => now() + window.__now;
      window.__TECVID.git('kariSec', 'bul');
    });
    await page.waitForSelector('#hbOku');
    const record = async (seconds, result) => {
      await measure(result);
      await page.click('#hbOku'); await page.waitForSelector('#hbOku.kaydediyor');
      await page.evaluate(s => { window.__now += s * 1000; }, seconds);
      await page.click('#hbOku');
      await page.waitForFunction(() => !/Sesin ölçülüyor|Dinliyorum/.test(document.querySelector('#hbDurum').textContent));
      return page.textContent('#hbDurum');
    };
    assert.match(await record(2, null), /Çok kısa/);
    assert.match(await record(20, null), /net duyulamadı/);
    assert.match(await record(20, { perde: 14, aralik: 5, sure: 3, hz: 120 }), /tamamını okumamışsın/);
    await record(20, { perde: 26, aralik: 9, sure: 30, hz: 250 });
    await page.waitForSelector('.hb-kari');
    assert.strictEqual(await page.locator('.hb-kari').count(), 3);
    assert.match(await page.textContent('#hbSonuc'), /oktav tiz/);
    await page.check('#hbMuc'); await page.waitForSelector('.hb-kari');
    await page.click('[data-hb-dinle] >> nth=0');
    const chosen = await page.getAttribute('[data-hb-sec] >> nth=0', 'data-hb-sec');
    await page.click('[data-hb-sec] >> nth=0');
    await page.waitForFunction(id => window.__TECVID.S().ayar.kari === id, chosen);
    await page.evaluate(() => { window.__media.deny = true; }); await page.click('#hbOku'); await page.waitForFunction(() => /Mikrofon izni/.test(document.body.innerText));
    assert.deepStrictEqual(errors, []);
    await context.close();
  });
});
