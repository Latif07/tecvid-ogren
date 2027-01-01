// App shell: home cards, first run, profiles, tests and review sessions, history, weak topics, progress and reminders.
const { run, openPage, profile, check, assert } = require('./harness');
const fakeMedia = require('./fake-media');

const DAY = 86400000;
const STATE = { ayar: { tur: 1, seviye: 'okur' }, gecmis: [], ilerleme: {} };
const open = async (state = {}, opts = {}) => {
  const p = await openPage(Object.assign({ scripts: [fakeMedia] }, opts, { storage: Object.assign({ 'tecvid-ogren.v1': Object.assign({}, STATE, state) }, profile('buyuk'), opts.storage) }));
  p.page.on('dialog', d => d.accept());
  p.go = (name, ...a) => p.page.evaluate(([n, x]) => window.__TECVID.git(n, ...x), [name, a]);
  p.S = fn => p.page.evaluate(`(${fn})(window.__TECVID.S())`);
  p.click = async sel => { await p.page.waitForSelector(sel, { state: 'attached' }); await p.page.evaluate(s => document.querySelector(s).click(), sel); };
  p.screen = () => p.page.evaluate(() => screenStack[screenStack.length - 1][0]);
  return p;
};
const toast = (page, re) => page.waitForFunction(s => new RegExp(s).test(document.body.innerText), re.source);
const fakeNotifications = (page, granted = true) => page.evaluate(ok => {
  window.__scheduled = [];
  const LN = { checkPermissions: async () => ({ display: ok ? 'granted' : 'denied' }), requestPermissions: async () => ({ display: ok ? 'granted' : 'denied' }), schedule: async o => { window.__scheduled.push(...o.notifications); }, cancel: async () => { }, getPending: async () => ({ notifications: [] }), createChannel: async () => { }, addListener: () => { } };
  window.capEklenti = n => n === 'LocalNotifications' ? LN : null;
}, granted);
// answers every question of the running session (right or wrong) and returns at the result screen
const solve = async (page, right = () => true) => {
  for (let i = 0; i < 60; i++) {
    const done = await page.evaluate(ok => {
      if (screenStack[screenStack.length - 1][0] !== 'soru' || !practiceSession) return true;
      const o = practiceSession, q = o.sorular[o.i], b = [...document.querySelectorAll('.secenek')];
      if (!o.cevaplar[o.i]) b.find(x => (q.secenek[+x.dataset.i] === q.dogru) === ok).click();
      (document.querySelector('#ileri') || document.querySelector('#ustalikBitir')).click();
      return false;
    }, right(i));
    if (done) return;
  }
  assert.fail('session did not end');
};

run(async () => {
  await check('tests screen: quick test, mixed test, weak-topics review, daily review, results and history with chart', async () => {
    const { page, context, go, S, click, screen, errors } = await open({ ilerleme: { giris: { gecti: true, en: 90, deneme: 1 } } });
    await go('testler'); await page.waitForSelector('#hizli');
    await page.click('.test-more summary'); await click('#zayifT'); await toast(page, /Henüz yanlış yaptığın soru yok/);
    await click('#hizli'); await page.waitForSelector('.secenek'); await solve(page, i => i % 2 === 0);
    assert.strictEqual(await screen(), 'sonuc'); assert.match(await page.textContent('main'), /ilk kez/);
    await go('testler'); await page.click('.test-more summary'); await page.evaluate(() => document.querySelectorAll('.secimler input').forEach(x => { x.checked = false; })); await click('#karma'); await toast(page, /En az bir bölüm seç/);
    await page.evaluate(() => { document.querySelector('.secimler input').checked = true; document.querySelector('#adet').value = '10'; });
    await click('#karma'); await page.waitForSelector('.secenek'); await solve(page, () => false); assert.strictEqual(await screen(), 'sonuc');
    await go('testler'); await click('#hizli'); await page.waitForSelector('.secenek'); await solve(page);
    assert.strictEqual(await S('s => s.gecmis.length'), 3);
    await go('testler'); await page.click('.test-more summary'); await click('#zayifT'); await page.waitForSelector('.secenek'); await solve(page);
    await page.evaluate(() => { Object.values(S.srs).forEach(v => { v.vade = 1; v.due = 1; v.sonraki = 1; }); });
    await go('tekrarBasla'); await page.waitForSelector('main');
    if (await page.locator('.secenek').count()) await solve(page);
    await go('gecmis'); await page.waitForSelector('svg.grafik');
    assert.ok(await page.locator('.tablo .kayit').count() >= 4);
    await click('[data-f="hizli"]'); assert.ok(await page.locator('.tablo .kayit').count() >= 2);
    await click('[data-gsekme="zayifKonu"]'); await page.waitForSelector('.cubuk');
    await go('ilerleme'); await page.waitForSelector('[data-hhedef]');
    await click('[data-hhedef]'); assert.ok(await S('s => s.ayar.haftaHedef > 0'));
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('unit test: passing opens the next unit with a celebration; single question review helpers', async () => {
    const { page, context, go, S, click, screen, errors } = await open();
    const id = await page.evaluate(() => U[0].id);
    await go('testBasla', 'bolum', id); await page.waitForSelector('.secenek'); await solve(page);
    assert.strictEqual(await screen(), 'sonuc');
    assert.strictEqual(await page.evaluate(i => S.ilerleme[i].gecti, id), true);
    await go('testBasla', 'bolum', id); await page.waitForSelector('.secenek'); await solve(page, () => false);
    assert.strictEqual(await S('s => s.gecmis.length'), 2);
    // practice never ends by itself: answer a handful, wrong ones included
    await go('alistirmaBasla', id); await page.waitForSelector('.secenek');
    for (let i = 0; i < 8; i++) {
      if (await page.evaluate(wrong => { const o = practiceSession, q = o.sorular[o.i], b = [...document.querySelectorAll('.secenek')]; if (!o.cevaplar[o.i]) b.find(x => (q.secenek[+x.dataset.i] === q.dogru) !== wrong).click(); if (document.querySelector('#ustalikBitir')) return true; document.querySelector('#ileri').click(); return false; }, i % 3 === 0)) break;
    }
    const titles = await page.evaluate(() => ['tekrar', 'sure', 'hizli', 'ezber', 'sayfa', 'zayif', 'karma'].map(tur => findTitle({ tur, kimlik: tur + '|112|2|5', baslik: 'x' })));
    assert.ok(titles.every(x => x && x !== 'x'), titles.join());
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('first run: welcome, age and level choice lead to the right home', async () => {
    const run1 = async (age, level, then) => {
      const p = await openPage({ storage: {} });
      await p.page.waitForSelector('[data-yas]');
      await p.page.fill('#pAd', 'Ali'); await p.page.click(`[data-yas="${age}"]`);
      if (level) { await p.page.waitForSelector(`[data-sv="${level}"]`); await p.page.click(`[data-sv="${level}"]`); }
      if (then) await then(p.page);
      assert.strictEqual(await p.page.evaluate(() => AKTIF().yas), age);
      assert.deepStrictEqual(p.errors, []);
      await p.context.close();
    };
    await run1('buyuk', 'okur');
    await run1('buyuk', 'sifir', page => page.waitForFunction(() => screenStack[screenStack.length - 1][0] === 'elifba'));
    await run1('buyuk', 'harf', async page => { await page.click('#svKendim'); await page.waitForFunction(() => S.ayar.seviye === 'harf'); });
    await run1('buyuk', 'harf', async page => { await page.click('#svTest'); await page.waitForFunction(() => screenStack[screenStack.length - 1][0] === 'seviyeTespit'); });
    await run1('kucuk', null, page => page.waitForFunction(() => S.ayar.seviye === 'cocuk'));
  });

  await check('home cards: reminder offer, install banners, weekly summary and glossary', async () => {
    const { page, context, go, S, click, screen, errors } = await open();
    await fakeNotifications(page);
    await go('ana'); await page.waitForSelector('#hatirEvet'); await click('#hatirEvet');
    await page.waitForFunction(() => window.__scheduled.length > 0);
    assert.strictEqual(await S('s => s.ayar.hatirlat.acik'), true);
    await page.evaluate(() => { S.ayar.hatirSoruldu = false; S.ayar.hatirlat = { acik: false, saat: '20:00' }; }); await fakeNotifications(page, false);
    await go('ana'); await click('#hatirEvet'); await toast(page, /Bildirim izni verilmedi/);
    await page.evaluate(() => { S.ayar.hatirSoruldu = false; }); await go('ana'); await click('#hatirHayir'); await toast(page, /Günlük hatırlatma/);
    await page.evaluate(() => { S.ayar.hatirSoruldu = false; }); await go('ana'); await click('#hatirSaatSec'); assert.strictEqual(await screen(), 'ayarlar');
    await page.evaluate(() => { window.__yukleIstegi = { prompt: async () => { window.__prompted = true; }, userChoice: Promise.resolve({ outcome: 'accepted' }) }; window.dispatchEvent(new Event('yuklenebilir')); });
    await go('ana'); await click('#pwaYukle'); await page.waitForFunction(() => window.__prompted && !window.__yukleIstegi);
    await page.evaluate(() => { window.__yukleIstegi = { prompt: async () => { }, userChoice: Promise.resolve({}) }; }); await go('ana'); await click('#pwaSonra'); await toast(page, /Uygulama olarak yükle/);
    await page.evaluate(() => { Object.defineProperty(navigator, 'userAgent', { configurable: true, get: () => 'iPhone' }); });
    await go('ana'); await click('#iosKapat'); assert.strictEqual(await page.locator('#iosKapat').count(), 0);
    await page.evaluate(() => { const b = document.createElement('button'); b.className = 'terim'; b.dataset.terim = '0'; b.textContent = 'x'; const d = document.createElement('div'); d.id = 'gl'; d.appendChild(b); document.body.appendChild(d); glossaryBind(d); b.click(); });
    await page.waitForSelector('.sozluk-pencere'); await page.click('.sozluk-pencere button'); assert.strictEqual(await page.locator('.sozluk-pencere').count(), 0);
    await click('#gl button'); await page.waitForSelector('.sozluk-pencere'); await page.waitForTimeout(50); await page.evaluate(() => document.body.click()); assert.strictEqual(await page.locator('.sozluk-pencere').count(), 0);
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('profiles: add, validate, edit, switch, delete with undo, spoken guidance and who is studying', async () => {
    const { page, context, go, S, click, screen, errors } = await open({}, { storage: { 'tecvid-ogren.profiller': { aktif: 'p1', liste: [{ id: 'p1', ad: 'Anne', yas: 'buyuk' }, { id: 'p2', ad: 'Baba', yas: 'buyuk' }, { id: 'c1', ad: 'Elif', yas: 'cocuk' }] } } });
    await go('profiller', 'yeni'); await page.waitForSelector('[data-kaydet="yeni"]');
    await click('[data-kaydet="yeni"]'); await toast(page, /Yaş grubunu seç/);
    await page.fill('[data-form="yeni"] .fAd', 'Dede'); await click('[data-form="yeni"] [data-fy="buyuk"]'); await click('[data-kaydet="yeni"]'); await toast(page, /Profil eklendi/);
    assert.strictEqual(await page.evaluate(() => PR.liste.length), 4);
    await click('[data-duz="p2"]'); await page.fill('[data-form="p2"] .fAd', 'Amca'); await click('[data-kaydet="p2"]');
    assert.strictEqual(await page.evaluate(() => PR.liste[1].ad), 'Amca');
    await click('[data-sesli="0"]'); assert.strictEqual(await S('s => s.ayar.sesliYonerge'), false);
    await click('[data-sil="p2"]'); await click('.modal [data-ok], .onay [data-ok], #onayEvet').catch(async () => { await page.evaluate(() => [...document.querySelectorAll('button')].reverse().find(b => b.textContent.trim() === 'Sil').click()); });
    await page.waitForFunction(() => PR.liste.length === 3);
    await page.evaluate(() => [...document.querySelectorAll('button')].reverse().find(b => /Geri al/.test(b.textContent)).click());
    await page.waitForFunction(() => PR.liste.length === 4);
    await go('kimCalisiyor'); await page.waitForSelector('[data-p="p2"]');
    // switching reloads the app: wait for the new page, the old one already says p2
    const reloaded = page.waitForEvent('load'); await click('[data-p="p2"]'); await reloaded;
    await page.waitForFunction(() => window.__TECVID && PR.aktif === 'p2');
    await go('kimCalisiyor'); await click('#yonet'); await page.waitForSelector('.modal.kilit'); // a child is in the list: grown-ups only
    assert.strictEqual(await screen(), 'kimCalisiyor');
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('startup splash shows the daily saying once long, then short, and closes on tap', async () => {
    const context = await open();
    const { page } = context;
    await page.evaluate(() => { Object.defineProperty(navigator, 'webdriver', { configurable: true, get: () => false }); showOpening(); });
    await page.waitForSelector('.acilis .acilis-ar'); await page.click('.acilis'); await page.waitForSelector('.acilis', { state: 'detached' });
    await page.evaluate(() => showOpening()); await page.waitForSelector('.acilis', { state: 'detached', timeout: 4000 });
    await page.evaluate(() => { sessionStorage.setItem('hk.acilisYok', '1'); showOpening(); }); assert.strictEqual(await page.locator('.acilis').count(), 0);
    await context.context.close();
  });
});
