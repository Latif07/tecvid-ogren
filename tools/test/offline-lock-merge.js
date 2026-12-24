// Focused tests for what smoke.js does not cover: service worker offline behaviour, the real parent lock dialog
// (smoke stubs it) and the birlestir rules beyond the fields smoke checks. No real network, no Firebase.
// Run: npm run test:guard
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../../www');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.png': 'image/png' };

const serve = async () => {
  const server = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise(c => server.listen(0, c));
  return { url: `http://localhost:${server.address().port}/`, stop: () => new Promise(c => { server.close(c); server.closeAllConnections(); }) };
};

let failed = 0;
const check = async (name, fn) => {
  try { await fn(); console.log('OK   ' + name); }
  catch (e) { failed++; console.log('HATA ' + name + ' — ' + e.message.replace(/\s+/g, ' ').slice(0, 400)); }
};

async function openPage(browser, url, options = {}) {
  const context = await browser.newContext(Object.assign({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }, options));
  await context.route(u => u.hostname !== 'localhost', r => r.abort());
  const page = await context.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem('hk.test', '1'));
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__TECVID, null, { timeout: 15000 });
  return { context, page, errors };
}

async function offlineTests(browser) {
  const server = await serve();
  const { context, page, errors } = await openPage(browser, server.url, { serviceWorkers: 'allow' });
  const source = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const shell = new Function('return ' + source.match(/const KABUK = (\[[\s\S]*?\]);/)[1])();
  // the body is read too: a reload that cancels a half-downloaded answer would show up as a failed request
  const fetchStatus = file => page.evaluate(f => fetch(f).then(async r => { await r.arrayBuffer(); return r.status; }, () => 'offline'), file);

  await check('sw: kurulum kabuktaki her dosyayı önbelleğe alır, eski sürüm önbelleği silinir, sûre verisi korunur', async () => {
    await page.evaluate(async () => {
      await (await caches.open('tecvid-old-version')).put('x', new Response('x'));
      await (await caches.open('tecvid-kuran-KURAN_YER')).put('kept', new Response('kept'));
      await navigator.serviceWorker.register('sw.js');
      await navigator.serviceWorker.ready;
    });
    await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 30000 });
    await page.waitForFunction(async () => !(await caches.keys()).includes('tecvid-old-version'), null, { timeout: 15000 });
    const missing = await page.evaluate(async list => { const out = []; for (const u of list) if (!(await caches.match(new URL(u, location.href).href))) out.push(u); return out; }, shell);
    assert.deepStrictEqual(missing, []);
    assert.ok(await page.evaluate(async () => !!(await caches.match(new URL('kept', location.href).href))));
  });
  await check('sw: index.html içindeki her betik ve stil kabuk listesinde', async () => {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const used = [...html.matchAll(/<(?:script[^>]*\ssrc|link[^>]*rel="stylesheet"[^>]*\shref)="([^":?]+)/g)].map(m => m[1]);
    assert.ok(used.length > 20);
    assert.deepStrictEqual(used.filter(u => !shell.includes(u)), []);
  });
  assert.strictEqual(await fetchStatus('kuran/050.json'), 200);
  await server.stop();   // from here on there is no network at all

  const lost = [];
  await check('sw: internetsiz yeniden açılışta uygulama hatasız yüklenir', async () => {
    page.on('requestfailed', r => { if (r.url().startsWith(server.url)) lost.push(r.url().slice(server.url.length)); });
    errors.length = 0;
    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction(() => window.__TECVID, null, { timeout: 15000 });
    await page.evaluate(() => window.__TECVID.git('tecvid'));
    assert.deepStrictEqual(errors, []);
  });
  await check('sw: internetsiz açılışta uygulamanın istediği her dosya gelir', async () => assert.deepStrictEqual(lost, []));
  await check('sw: daha önce açılan sûre internetsiz gelir, açılmayan gelmez', async () => {
    assert.strictEqual(await fetchStatus('kuran/050.json'), 200);
    assert.strictEqual(await fetchStatus('kuran/051.json'), 'offline');
  });
  await check('sw: internetsiz sorgulu ve bilinmeyen adres ana sayfaya düşer', async () => {
    for (const address of ['?from=home', 'no-such-page']) {
      await page.goto(server.url + address, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => window.__TECVID, null, { timeout: 15000 });
    }
  });
  await context.close();
}

async function lockTests(browser, url) {
  const { context, page, errors } = await openPage(browser, url);
  await page.evaluate(() => localStorage.setItem('tecvid-ogren.profiller', JSON.stringify({ aktif: 'p1', liste: [{ id: 'p1', ad: 'Test', yas: 'cocuk' }] })));
  const restart = async () => { await page.reload(); await page.waitForFunction(() => window.__TECVID); await page.evaluate(() => window.__TECVID.git('profil')); await page.waitForSelector('.parent-gate'); };
  const gated = () => page.evaluate(() => !!document.querySelector('.parent-gate') && !document.querySelector('.child-limit'));
  // Math.random = 0 makes the written question 100 + 100
  const openLock = async () => { await page.evaluate(() => { Math.random = () => 0; }); await page.click('#pgOpen'); await page.waitForSelector('.modal.kilit'); };
  const answer = async value => { await page.fill('#kilitCevap', value); if (await page.$('.kilit-soru')) await page.click('#kilitTamam'); };   // PIN fields submit on the 4th digit
  const errorShown = () => page.isVisible('#kilitHata');

  await check('kilit: ilk kurulumda yanlış toplam ya da vazgeçme açmaz', async () => {
    await restart(); await openLock();
    assert.ok(await page.isVisible('.kilit-soru'));
    await answer('201'); assert.ok(await errorShown());
    await page.click('#kilitVazgec'); assert.ok(await gated());
    assert.strictEqual(await page.evaluate(() => localStorage.getItem('tecvid-ogren.pin')), null);
  });
  await check('kilit: doğru toplam PIN kurdurur; uyuşmayan PIN reddedilir; PIN düz metin saklanmaz', async () => {
    await openLock(); await answer('200');
    await answer('1234'); await answer('9999'); assert.ok(await errorShown()); assert.ok(await gated());
    await answer('1234'); await answer('1234');
    await page.waitForSelector('.child-limit');
    const stored = await page.evaluate(() => localStorage.getItem('tecvid-ogren.pin'));
    assert.ok(stored && stored !== '1234');
  });
  await check('kilit: 5 dakika sonra yeniden kilitlenir', async () => {
    await page.evaluate(() => { const real = Date.now; Date.now = () => real() + 5 * 60000 + 1000; window.__TECVID.git('profil'); });
    await page.waitForSelector('.parent-gate'); assert.ok(await gated());
  });
  await check('kilit: yeniden açılışta PIN sorulur; yanlış PIN açmaz, doğrusu açar', async () => {
    await restart(); await openLock();
    assert.strictEqual(await page.$('.kilit-soru'), null);
    await answer('0000'); assert.ok(await errorShown()); assert.ok(await gated());
    await answer('1234'); await page.waitForSelector('.child-limit');
  });
  await check('kilit: "PIN\'i unuttum" soruyu sorar, doğru cevap bile yeni PIN kurmadan açmaz', async () => {
    await restart(); await openLock(); await page.click('#pinUnuttum');
    await answer('200');
    assert.ok(await page.isVisible('.modal.kilit') && await gated());
    await answer('5678'); await answer('5678'); await page.waitForSelector('.child-limit');
    await restart(); await openLock();
    await answer('1234'); assert.ok(await errorShown());
    await answer('5678'); await page.waitForSelector('.child-limit');
    assert.deepStrictEqual(errors, []);
  });
  await context.close();
}

async function mergeTests(browser, url) {
  const { context, page } = await openPage(browser, url);
  // Merges both ways: the result must not depend on which phone is "a" for these fields
  const both = (a, b) => page.evaluate(([x, y]) => [birlestir(x, y), birlestir(y, x)], [a, b]);
  const same = async (a, b, pick, expected) => { for (const m of await both(a, b)) assert.deepStrictEqual(pick(m), expected); };

  await check('birlestir: ders ilerlemesi, okunanlar ve tekrar kutuları', () => same(
    { ilerleme: { u: { en: 90, deneme: 1, son: 1, dz: 2 } }, okunan: { d: 5 }, srs: { k: { kutu: 3, son: 9 } } },
    { ilerleme: { u: { en: 40, deneme: 3, gecti: true, son: 2, dz: 1 }, v: { atla: true } }, okunan: { d: 7, e: 1 }, srs: { k: { kutu: 1, son: 4 }, l: { kutu: 2, son: 1 } } },
    m => [m.ilerleme.u, m.ilerleme.v.atla, m.okunan, m.srs.k.kutu, m.srs.l.kutu],
    [{ en: 90, deneme: 3, gecti: true, son: 2, dz: 1 }, true, { d: 7, e: 1 }, 3, 2]));
  await check('birlestir: sınav geçmişi (tekrarsız, sıralı) ve gün serisi', () => same(
    { gecmis: [{ id: 2, tarih: 2 }, { id: 1, tarih: 1 }], seri: { son: '2026-01-02', gun: 2, en: 9 } },
    { gecmis: [{ id: 2, tarih: 2 }, { id: 3, tarih: 3 }], seri: { son: '2026-01-01', gun: 5 } },
    m => [m.gecmis.map(h => h.id), m.seri], [[1, 2, 3], { son: '2026-01-02', gun: 2, en: 9 }]));
  await check('birlestir: ezber, hatim ve sûre sonuçları', () => same(
    { ezber: { 112: { a: 2, son: 5, eklendi: 3 }, 113: { a: 1 } }, hatim: { bas: '2026-01-01', sayfa: 40 }, sure: { 1: { en: 50 } } },
    { ezber: { 112: { a: 4, son: 1, eklendi: 2, tam: true } }, hatim: { bas: '2026-01-01', sayfa: 12 }, sure: { 1: { en: 80, dinlendi: 4 } } },
    m => [m.ezber[112], !!m.ezber[113], m.hatim.sayfa, m.sure[1]],
    [{ a: 4, son: 5, eklendi: 2, tam: true, bitti: undefined }, true, 40, { en: 80, dinlendi: 4 }]));
  await check('birlestir: Kur\'an sayfaları, yer imleri, notlar, meşk ve müezzinlik', () => same(
    { kuran: { gun: { d: [1, 2] }, ay: { d: ['1:1'] }, imler: [{ n: 1, a: 1, t: 1 }], son: { t: 5, s: 9 } }, notlar: [{ id: 'n', g: 2, m: 'new' }], mesk: { '1:1': { p: 40, t: 2 } }, muezzin: { x: { son: 2, v: 'new' } } },
    { kuran: { gun: { d: [2, 3] }, ay: { d: ['1:2'] }, imler: [{ n: 1, a: 1, t: 3 }, { n: 2, a: 1, t: 1 }], son: { t: 3, s: 4 } }, notlar: [{ id: 'n', g: 1, m: 'old' }, { id: 'o', g: 1 }], mesk: { '1:1': { p: 70, tamam: true, t: 1 } }, muezzin: { x: { son: 1, v: 'old' }, y: { son: 1 } } },
    m => [m.kuran.gun.d.sort(), m.kuran.ay.d.sort(), m.kuran.imler.map(i => [i.n, i.t]).sort(), m.kuran.son.s, m.notlar.map(n => n.id).sort(), m.notlar.find(n => n.id === 'n').m, m.mesk['1:1'], m.muezzin.x.v, !!m.muezzin.y],
    [[1, 2, 3], ['1:1', '1:2'], [[1, 3], [2, 1]], 9, ['n', 'o'], 'new', { p: 70, tamam: true, t: 2 }, 'new', true]));
  await check('birlestir: çocuk yıldızları, yoklama, süre sayaçları ve değişme zamanı', () => same(
    { cocuk: { gun: { d: 3 }, yk: { h: 2 }, gec: { harf: 1 } }, cocukSn: { d: 60 }, cocukEk: { d: 10 }, degisti: 5 },
    { cocuk: { gun: { d: 7, e: 1 }, yk: { h: 1, k: 4 }, gec: { okuma: 2 } }, cocukSn: { d: 600, e: 5 }, cocukEk: { d: 20 }, degisti: 8 },
    m => [m.cocuk.gun, m.cocuk.yk, Object.keys(m.cocuk.gec).sort(), m.cocukSn, m.cocukEk, m.degisti],
    [{ d: 7, e: 1 }, { h: 2, k: 4 }, ['harf', 'okuma'], { d: 600, e: 5 }, { d: 20 }, 8]));
  await check('birlestir: ayarda bu telefon öncelikli; girdiler değişmez', async () => {
    const [theme, speed, untouched] = await page.evaluate(() => {
      const a = { ayar: { tema: 'koyu' }, cocuk: { gun: { d: 1 } }, ezber: {} }, b = { ayar: { tema: 'acik', hiz: 2 }, cocuk: { gun: { d: 2 } } };
      const before = JSON.stringify([a, b]), m = birlestir(a, Object.assign({}, b));
      return [m.ayar.tema, m.ayar.hiz, JSON.stringify([a, b]) === before];
    });
    assert.deepStrictEqual([theme, speed, untouched], ['koyu', 2, true]);
  });
  await check('birlestir: profil silme kaydı eski kopyadaki profili geri getirmez', async () => {
    const r = await page.evaluate(() => mergeProfiles(
      { aktif: 'p1', liste: [{ id: 'p1', d: 1 }, { id: 'pa', d: 1 }] },
      { liste: [{ id: 'pa', d: 2, silindi: true }, { id: 'pb', d: 1 }] }));
    assert.deepStrictEqual([r.liste.map(p => p.id), r.silinen.map(p => p.id)], [['p1', 'pb'], ['pa']]);
  });
  await context.close();
}

(async () => {
  // Every host but localhost is unresolvable, also for the service worker's own requests
  const browser = await chromium.launch({ args: ['--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost'] });
  try {
    await offlineTests(browser);
    const server = await serve();
    await lockTests(browser, server.url);
    await mergeTests(browser, server.url);
    await server.stop();
  } finally { await browser.close(); }
  console.log(failed ? `${failed} test başarısız` : 'Tümü geçti');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
