// Back (header arrow, browser/phone Back), windows that Back closes first, scroll position, tappable card edges.
const { run, openPage, profile, check, assert } = require('./harness');
const fakeMedia = require('./fake-media');

const STATE = { ayar: { tur: 1, seviye: 'okur' }, gecmis: [], ilerleme: {} };
const open = async (yas = 'buyuk', opts = {}) => {
  const p = await openPage(Object.assign({ storage: Object.assign({ 'tecvid-ogren.v1': STATE }, profile(yas)) }, opts));
  p.go = (...a) => p.page.evaluate(x => window.__TECVID.git(...x), a);
  p.title = () => p.page.evaluate(() => document.querySelector('.ust h1').textContent);
  p.at = async re => { await p.page.waitForFunction(s => new RegExp(s).test((document.querySelector('.ust h1') || {}).textContent), re.source); };
  p.tab = async name => { await p.page.click(`.alt-menu [data-sekme-git="${name}"]`); };
  p.back = async () => { await p.page.waitForTimeout(150); await p.page.evaluate(() => history.back()); await p.page.waitForTimeout(250); };
  return p;
};

run(async () => {
  await check('phone Back: from a tab to home, one screen at a time, and out of the app from home', async () => {
    const { page, context, tab, at, back, title, errors } = await open();
    const home = await title();
    await tab('ezber'); await at(/Ezber/); await back(); assert.strictEqual(await title(), home);
    await tab('profil'); await page.click('[data-git="gizlilik"]'); await at(/Gizlilik/);
    await back(); await at(/^Ben$/); await back(); assert.strictEqual(await title(), home);
    assert.strictEqual(await page.evaluate(() => (history.state && history.state.depth) || 0), 0);
    assert.deepStrictEqual(errors, []);
    await page.goBack().catch(() => { }); assert.strictEqual(page.url(), 'about:blank'); await context.close();
  });

  await check('header Back and phone Back can be mixed without getting out of step', async () => {
    const { page, context, tab, at, back, go, title } = await open();
    const home = await title();
    await tab('profil'); await page.click('[data-git="gizlilik"]'); await at(/Gizlilik/);
    await page.click('.ust .geri'); await at(/^Ben$/); await page.waitForTimeout(150);
    await go('ayarlar'); await at(/Ayarlar/); await go('kariSec'); await page.waitForTimeout(150);
    await page.click('.ust .geri'); await page.click('.ust .geri'); await at(/^Ben$/);
    await back(); assert.strictEqual(await title(), home); await context.close();
  });

  await check('after a reload Back does not walk through the screens of the previous visit', async () => {
    const { page, context, go, title } = await open();
    const home = await title(); await go('ayarlar'); await go('kariSec'); await page.waitForTimeout(150);
    await page.reload(); await page.waitForFunction(() => window.__TECVID); await page.waitForTimeout(800);
    assert.strictEqual(await title(), home); assert.strictEqual(await page.evaluate(() => (history.state && history.state.depth) || 0), 0);
    await context.close();
  });

  await check('phone Back closes an open window first and stays on the screen', async () => {
    const { page, context, go, back } = await open();
    await go('sayfa', 1); await page.waitForSelector('.ko-sayfa .kelime');
    await page.click('.ko-sayfa .kelime'); await page.waitForSelector('.ko-sheet-arka'); await back();
    assert.deepStrictEqual(await page.evaluate(() => [!!document.querySelector('.ko-sheet-arka'), !!document.querySelector('.ko-sayfa')]), [false, true]);
    await page.click('#koAyar'); await page.waitForSelector('.ko-menu'); await back();
    assert.deepStrictEqual(await page.evaluate(() => [!!document.querySelector('.ko-menu'), !!document.querySelector('.ko-sayfa')]), [false, true]);
    await context.close();
  });

  // Every screen that records: Back while recording closes the microphone, and the button works on the first tap after coming back
  const MIC = { scripts: [fakeMedia] };
  const fakeReading = () => { prepareReading = async () => ({ modelAc: async () => { }, hazir: () => true }); };
  const RECORDING_SCREENS = [
    ['letter card', () => navigateTo('harfKarti', TC.HARFLER[0][0]), '[data-hk-oku]'],
    ['find my reciter', () => navigateTo('hocamiBul'), '#hbOku'],
    ['level reading', () => navigateTo('seviyeOkuma'), '#svOku'],
    ['practice a rule', () => navigateTo('pekistir', TC.U.find(u => !u.ara && (u.ornek || []).length && !u.elifba && u.id !== TC.U[0].id).id, 0), '#pkOku'],
    ['muezzin text', () => { const id = MUEZZIN.M.find(x => x.satir).id; S.mzAdim = { [id]: 1 }; navigateTo('muezzinMetin', id); }, '[data-mzoku]'],
    ['child reads to me', async () => { navigateTo('cocukDurak', __cocukTest.DURAK.find(d => d.tur === 'sure' && d.n === 112).id); await new Promise(r => setTimeout(r, 300)); const b = document.querySelector('#cIleri'); if (b && !document.querySelector('[data-bana]')) b.click(); }, '[data-bana]', 'cocuk'],
    ['surah page', () => navigateTo('sure', 1), '[data-oku]'],
    ['repeat with the teacher', () => navigateTo('mesk', 1, 1), '#meskOku'],
  ];
  for (const [name, openScreen, button, age = 'buyuk'] of RECORDING_SCREENS) await check('recording and Back: ' + name, async () => {
    const { page, context, back, errors } = await open(age, MIC); await page.evaluate(fakeReading);
    const tap = () => page.evaluate(s => document.querySelector(s).click(), button), count = () => page.evaluate(() => window.__media.recorders.filter(r => r.state === 'recording').length);
    await page.evaluate(openScreen); await page.waitForSelector(button, { state: 'attached' }); await tap(); await page.waitForTimeout(100); assert.strictEqual(await count(), 1, 'recording started');
    await back(); assert.strictEqual(await count(), 0, 'microphone closed on leaving');
    await page.evaluate(openScreen); await page.waitForSelector(button, { state: 'attached' }); await tap(); await page.waitForTimeout(100); assert.strictEqual(await count(), 1, 'first tap records again');
    // leaving while the phone still asks for permission
    await back(); await page.evaluate(() => { const ask = navigator.mediaDevices.getUserMedia; navigator.mediaDevices.getUserMedia = async c => { await new Promise(r => setTimeout(r, 400)); return ask(c); }; });
    const before = await page.evaluate(() => window.__media.recorders.length);
    await page.evaluate(openScreen); await page.waitForSelector(button, { state: 'attached' }); await tap(); await back(); await page.waitForTimeout(400);
    assert.strictEqual(await page.evaluate(() => window.__media.recorders.length), before, 'no recording after leaving'); assert.deepStrictEqual(errors, []); await context.close();
  });

  await check('a message at the bottom does not block the button under it; only the newest one shows', async () => {
    const { page, context } = await open(); await page.evaluate(() => { toast('bir'); toast('iki'); });
    assert.deepStrictEqual(await page.evaluate(() => [...document.querySelectorAll('.toast')].map(x => x.textContent + getComputedStyle(x).pointerEvents)), ['ikinone']);
    await page.evaluate(() => undoToast('silindi', () => { window.__undone = true; }, () => { })); await page.click('.toast.geri-al button');
    assert.strictEqual(await page.evaluate(() => window.__undone), true); await context.close();
  });

  await check('Back returns to the same place in a long list', async () => {
    const { page, context, go, at } = await open();
    await go('sureler'); await page.waitForSelector('.cuz-grup'); await page.evaluate(() => window.scrollTo(0, 1200));
    const y = await page.evaluate(() => window.scrollY); assert.ok(y > 600, 'list is long enough: ' + y);
    await go('ayarlar'); await at(/Ayarlar/); await page.click('.ust .geri'); await at(/Kur'an/);
    await page.waitForFunction(v => Math.abs(window.scrollY - v) < 5, y); await context.close();
  });

  await check('leaving a running test still asks first; "no" keeps the question and Back keeps working', async () => {
    const { page, context, go, back } = await open(); let answer = false, asked = 0;
    page.on('dialog', d => { asked++; return answer ? d.accept() : d.dismiss(); });
    await go('testler'); await page.click('#hizli'); await page.waitForSelector('.secenek, .soru');
    await back(); assert.strictEqual(asked, 1); assert.ok(await page.$('.secenek, .soru'));
    answer = true; await back(); assert.strictEqual(asked, 2); await page.waitForSelector('#hizli'); await context.close();
  });

  await check('Android Back button: steps back, then home, then leaves the app', async () => {
    const { page, context, tab, at, title } = await open('buyuk', { init: () => {
      const App = { addListener: (n, f) => { window.__native = f; }, exitApp: () => { window.__exit = 1; } };
      Object.defineProperty(window, 'capEklenti', { get: () => name => name === 'App' ? App : null, set: () => { } });
    } });
    if (!await page.evaluate(() => !!window.__native)) assert.fail('the back listener is not registered');
    const home = await title(), press = async () => { await page.evaluate(() => window.__native()); await page.waitForTimeout(200); };
    await tab('profil'); await page.click('[data-git="gizlilik"]'); await at(/Gizlilik/);
    await press(); await at(/^Ben$/); await press(); assert.strictEqual(await title(), home); assert.ok(!await page.evaluate(() => window.__exit));
    await press(); assert.strictEqual(await page.evaluate(() => window.__exit), 1); await context.close();
  });

  await check('closed cards open when their edge is tapped', async () => {
    const { page, context, go } = await open();
    for (const [screen, sel] of [['ayarlar', '.ayar-bolum'], ['sureler', '.cuz-grup'], ['sureler', '.ko-git'], ['kariSec', '.kari-grup:not([open])']]) {
      await go(screen); const card = await page.waitForSelector(sel); await card.scrollIntoViewIfNeeded(); await page.waitForTimeout(250);
      const b = await card.boundingBox(); await page.mouse.click(b.x + 5, b.y + 8);
      assert.strictEqual(await card.evaluate(d => d.open), true, sel);
    }
    await context.close();
  });

  await check('letter card: the middle opens the letter, the speaker only plays it', async () => {
    const { page, context, go, title } = await open(); await go('harfKartlari');
    await page.locator('.hkt-hop').first().click(); assert.match(await title(), /Harf kartları/);
    await page.locator('.hkt-harf').first().click(); await page.waitForFunction(() => !/Harf kartları/.test(document.querySelector('.ust h1').textContent));
    await context.close();
  });

  await check('child look window: the last button can be reached on a small phone', async () => {
    const { page, context } = await open('cocuk', { context: { viewport: { width: 360, height: 640 } } });
    await page.locator('.ust button', { hasText: '🎨' }).click(); await page.click('#cGorKapat', { timeout: 3000 });
    assert.strictEqual(await page.$('#cGorKapat'), null); await context.close();
  });
});
