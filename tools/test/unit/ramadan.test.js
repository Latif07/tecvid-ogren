// Ramadan: the child's lantern path (dates, locked and missed days, parent confirmation, pearls once per day, parent settings,
// device-only data) and the adult Ramadan khatm (card, never replacing a khatm without asking, last-day maths).
const { run, openPage, profile, check, assert } = require('./harness');

const pinHash = p => { let h = 5381; for (const c of 'hk:' + p) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0; return h.toString(36); };
const KEY = 'tecvid-ogren.ramadan.p1', PEARLS = 'tecvid-ogren.pearls.p1';
const open = async (date, { yas = 'cocuk', state = {}, storage = {} } = {}) => {
  const p = await openPage({ bare: true, context: { timezoneId: 'Europe/Istanbul' }, storage: Object.assign({ 'tecvid-ogren.pin': pinHash('1234'), 'tecvid-ogren.v1': Object.assign({ ayar: { sesKontrol: 'var', turGoruldu: true }, cocuk: { d: {}, gun: {} }, gecmis: [], ilerleme: {}, ezber: {} }, state) }, profile(yas), storage) });
  await p.page.clock.setFixedTime(new Date(date + 'T12:00:00+03:00'));
  await p.page.reload(); await p.page.waitForFunction(() => window.__TECVID);
  p.go = name => p.page.evaluate(n => n === 'home' ? window.__TECVID.ana() : window.__TECVID.git(n), name);
  p.read = key => p.page.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), key);
  p.pin = async () => { await p.page.fill('.modal.kilit #kilitCevap', '1234').catch(() => { }); await p.page.waitForSelector('.modal.kilit', { state: 'detached' }); };
  p.tick = async () => { for (const i of [0, 1, 2]) await p.page.click(`[data-rm-task="${i}"]`); };
  p.confirm = async () => { await p.page.click('#rmConfirm'); await p.page.waitForSelector('.modal.kilit'); await p.pin(); await p.page.waitForSelector('.rm-lit'); };
  p.locked = () => p.page.$$eval('[data-rm-day]:disabled', l => l.length);
  return p;
};
const close = async p => { assert.deepStrictEqual(p.errors, []); await p.context.close(); };

run(async () => {
  await check('dates come from the special days: 29 days from 8 Feb 2027, card from 30 days before to 3 days after Eid', async () => {
    const p = await open('2027-02-08');
    const at = d => p.page.evaluate(x => { const s = ramadanSeason(x); return s && [s.start, s.days, s.eidStart, s.day]; }, d);
    assert.deepStrictEqual(await at('2027-02-08'), ['2027-02-08', 29, '2027-03-09', 1]);
    assert.strictEqual(await at('2027-01-08'), null);
    assert.strictEqual((await at('2027-01-09'))[3], -29);
    assert.ok(await at('2027-03-14'));
    assert.strictEqual(await at('2027-03-15'), null);
    await close(p);
  });

  await check('before the window there is no card; in the lead time it counts down and every day is locked', async () => {
    let p = await open('2027-01-01');
    await p.go('home');
    assert.strictEqual(await p.page.$('#rmEntry'), null);
    await p.go('ramadanPath');
    assert.strictEqual(await p.page.$('[data-rm-day]'), null, 'the path is closed outside the window');
    await close(p);
    p = await open('2027-01-20');
    await p.go('home');
    assert.match(await p.page.textContent('#rmEntry'), /Ramazan’a 19 gün/);
    await p.page.click('#rmEntry');
    assert.strictEqual(await p.locked(), 29);
    assert.strictEqual(await p.page.$('#rmConfirm'), null);
    await close(p);
  });

  await check('during: ticks, parent lock, 3 pearls once per day; missed days stay open, future days are locked', async () => {
    const p = await open('2027-02-10');
    await p.go('home'); await p.page.click('#rmEntry');
    assert.strictEqual(await p.locked(), 26);
    assert.strictEqual(await p.page.isDisabled('#rmConfirm'), true);
    await p.page.click('#rmSurahOpen');
    assert.ok((await p.page.textContent('.rm-surah .ayet')).length > 10);
    await p.tick();
    const before = await p.page.evaluate(() => JSON.stringify(window.__TECVID.S()));
    await p.page.click('#rmConfirm'); await p.page.waitForSelector('.modal.kilit'); await p.page.click('#kilitVazgec');
    assert.strictEqual(await p.read(PEARLS), null, 'cancel gives nothing');
    await p.confirm();
    assert.strictEqual((await p.read(PEARLS)).total, 3);
    assert.strictEqual(await p.page.$('#rmConfirm'), null);
    assert.strictEqual(await p.page.isDisabled('[data-rm-task="0"]'), true);
    assert.strictEqual(await p.page.evaluate(() => window.__TECVID.PARENT_GATE.until), 0);
    // confirming again, even after the path data is lost, gives no second pearls
    assert.strictEqual(await p.page.evaluate(() => finishRamadanDay('2027', 3)), 0);
    await p.page.evaluate(k => localStorage.removeItem(k), KEY);
    assert.strictEqual(await p.page.evaluate(() => finishRamadanDay('2027', 3)), 0);
    // a missed day
    await p.page.click('[data-rm-day="1"]');
    assert.match(await p.page.textContent('.rm-sheet h2'), /1\. günün/);
    await p.tick(); await p.confirm();
    assert.strictEqual((await p.read(PEARLS)).total, 6);
    assert.deepStrictEqual(Object.keys((await p.read(KEY)).years[2027].done), ['1', '3']);
    assert.strictEqual(await p.page.evaluate(() => JSON.stringify(window.__TECVID.S())), before, 'nothing goes into the synced state');
    await close(p);
  });

  await check('last day and after Eid: the last chest is celebratory, late days can still be done', async () => {
    let p = await open('2027-03-08');
    await p.go('ramadanPath');
    assert.strictEqual(await p.locked(), 0);
    await p.tick(); await p.confirm();
    assert.match(await p.page.textContent('.rm-party h2'), /Son gün sandığı/);
    assert.strictEqual((await p.read(PEARLS)).total, 3, 'no extra pearls for a chest');
    await p.page.click('.rm-party button');
    await close(p);
    p = await open('2027-03-12');
    await p.go('ramadanPath');
    assert.match(await p.page.textContent('.rm-moon'), /İyi bayramlar/);
    await p.page.click('[data-rm-day="10"]'); await p.tick(); await p.confirm();
    assert.match(await p.page.textContent('.rm-party h2'), /10\. gün sandığı/);
    await close(p);
  });

  await check('parent: start shift of one day and own deed text, both behind the lock', async () => {
    const p = await open('2027-02-08');
    await p.go('ramadanPath');
    await p.page.click('#rmParent'); await p.page.waitForSelector('.modal.kilit'); await p.page.click('#kilitVazgec');
    assert.strictEqual(await p.page.$('#rmSave'), null);
    await p.page.click('#rmParent'); await p.pin(); await p.page.waitForSelector('#rmSave');
    await p.page.click('[data-rm-shift="1"]');
    assert.strictEqual(await p.locked(), 29, 'starts tomorrow now');
    await p.page.click('[data-rm-shift="-1"]');
    assert.strictEqual(await p.locked(), 27);
    await p.page.click('#rmClose'); await p.page.click('#rmParent'); await p.pin();   // the panel now shows the new day's deeds
    await p.page.fill('[data-rm-deed] >> nth=0', '  Dedeni <b>ara</b>  '); await p.page.click('#rmSave');
    await p.page.waitForSelector('[data-rm-task]');
    assert.strictEqual(await p.page.textContent('.rm-task >> nth=1 >> p'), 'Dedeni <b>ara</b>Anne-baba onaylar', 'shown as text');
    await p.page.click('#rmParent'); await p.pin(); await p.page.fill('[data-rm-deed] >> nth=0', ''); await p.page.click('#rmSave');
    assert.deepStrictEqual((await p.read(KEY)).custom, {});
    assert.strictEqual((await p.read(KEY)).years[2027].shift, -1);
    await close(p);
  });

  await check('a shift never closes the path, and typed deed text survives it', async () => {
    const p = await open('2027-01-09');
    await p.go('ramadanPath');
    await p.page.click('#rmParent'); await p.pin(); await p.page.click('[data-rm-shift="1"]');
    assert.ok(await p.page.$('[data-rm-shift="1"][aria-pressed="true"]'), 'still on the path, panel open');
    assert.match(await p.page.textContent('.rm-moon'), /Ramazan’a 31 gün/);
    await close(p);
    const q = await open('2027-02-08');
    await q.go('ramadanPath');
    await q.page.click('#rmParent'); await q.pin();
    await q.page.fill('[data-rm-deed] >> nth=0', 'Halana yardım et');
    await q.page.click('[data-rm-shift="-1"]');
    assert.strictEqual(await q.page.inputValue('[data-rm-deed] >> nth=0'), 'Halana yardım et');
    await q.page.click('#rmSave');
    assert.deepStrictEqual(Object.values((await q.read(KEY)).custom), ['Halana yardım et']);
    await close(q);
  });

  await check('late in Ramadan no new khatm is offered; one day before it, English says "1 day"', async () => {
    let p = await open('2027-02-26', { yas: 'buyuk' });   // 11 days left: 55 pages a day
    await p.go('home');
    assert.match(await p.page.textContent('.rm-khatm'), /11 günde, günde 55 sayfa/);
    await close(p);
    p = await open('2027-02-27', { yas: 'buyuk' });       // 10 days left: 61 pages a day
    await p.go('home');
    assert.strictEqual(await p.page.$('.rm-khatm'), null);
    await p.go('hatim');
    assert.strictEqual(await p.page.$('#rmKhatmStart'), null);
    await close(p);
    p = await open('2027-02-07', { yas: 'buyuk', storage: { 'tecvid-ogren.dil': 'en' } });
    await p.go('home');
    assert.match(await p.page.textContent('.rm-khatm'), /1 day to Ramadan\. For one khatm in 29 days/);
    await close(p);
  });

  await check('cloud merge: a khatm begun later the same day is not undone by the older one', async () => {
    const p = await open('2027-02-08', { yas: 'buyuk' });
    const merged = (a, b) => p.page.evaluate(([x, y]) => [birlestir(Object.assign(bos(), { hatim: x }), Object.assign(bos(), { hatim: y })).hatim, birlestir(Object.assign(bos(), { hatim: y }), Object.assign(bos(), { hatim: x })).hatim], [a, b]);
    const old = { bas: '2027-02-08', gun: 30, sayfa: 200, t: 1000 }, fresh = { bas: '2027-02-08', gun: 29, sayfa: 0, ramadan: '2027', t: 2000 };
    assert.deepStrictEqual(await merged(old, fresh), [fresh, fresh]);
    assert.deepStrictEqual(await merged({ bas: '2027-02-08', gun: 30, sayfa: 200 }, fresh), [fresh, fresh], 'older data has no t');
    const read = Object.assign({}, fresh, { sayfa: 21 });
    assert.deepStrictEqual(await merged(fresh, read), [read, read], 'same khatm: the higher page');
    const a = { bas: '2027-01-01', sayfa: 90 }, b = { bas: '2027-02-01', sayfa: 3 };
    assert.deepStrictEqual(await merged(a, b), [b, b], 'without t: the later start');
    await close(p);
  });

  await check('device data goes with the profile data', async () => {
    const p = await open('2027-02-10', { storage: { [KEY]: { custom: {}, years: {} } } });
    await p.page.evaluate(() => removePearls('p1'));
    assert.strictEqual(await p.read(KEY), null);
    await close(p);
  });

  await check('adult: preparation card, start on the first day, ends on the last day, can be hidden', async () => {
    let p = await open('2027-01-20', { yas: 'buyuk' });
    await p.go('home');
    assert.match(await p.page.textContent('.rm-khatm'), /19 gün.*günde 21 sayfa/);
    assert.strictEqual(await p.page.$('#rmKhatmStart'), null);
    await p.page.click('#rmKhatmHide');
    assert.strictEqual(await p.page.$('.rm-khatm'), null);
    await p.go('hatim');
    assert.ok(await p.page.$('.rm-khatm'), 'still offered on the khatm screen');
    await close(p);
    p = await open('2027-02-08', { yas: 'buyuk' });
    await p.go('home'); await p.page.click('#rmKhatmStart');
    const { t: made, ...first } = await p.page.evaluate(() => window.__TECVID.S().hatim);
    assert.deepStrictEqual(first, { bas: '2027-02-08', gun: 29, sayfa: 0, ramadan: '2027' });
    assert.strictEqual(made > 0, true, 'creation time');
    assert.match(await p.page.textContent('.rm-khatm'), /Bugün 0\/21 sayfa/);
    // reading the day's share every day finishes exactly on day 29
    const pages = [];
    for (let d = 0; d < 29; d++) {
      await p.page.clock.setFixedTime(new Date(Date.UTC(2027, 1, 8 + d, 9)));
      pages.push(await p.page.evaluate(() => { const k = khatmStatus(), to = Math.min(604, k.h.sayfa + k.gunluk); advanceKhatm(to); return to; }));
    }
    assert.strictEqual(pages[27] < 604 && pages[28] === 604, true, pages.join());
    await close(p);
    p = await open('2027-03-08', { yas: 'buyuk', state: { hatim: { bas: '2027-02-08', gun: 29, sayfa: 590, ramadan: '2027' } } });
    await p.go('home');
    assert.match(await p.page.textContent('.rm-khatm'), /Bugün 0\/14 sayfa/, 'everything left falls on the last day');
    await close(p);
    p = await open('2027-03-09', { yas: 'buyuk' });
    await p.go('home');
    assert.strictEqual(await p.page.$('.rm-khatm'), null);
    await close(p);
  });

  await check('adult: an existing khatm is replaced only after asking', async () => {
    const hatim = { bas: '2027-01-01', gun: 90, sayfa: 120 };
    const p = await open('2027-02-18', { yas: 'buyuk', state: { hatim } });
    await p.go('hatim');
    await p.page.click('#rmKhatmStart'); await p.page.click('.modal-arka [data-c="0"]');
    assert.deepStrictEqual(await p.page.evaluate(() => window.__TECVID.S().hatim), hatim);
    await p.page.click('#rmKhatmStart'); await p.page.click('.modal-arka [data-c="1"]');
    const { t: made, ...next } = await p.page.evaluate(() => window.__TECVID.S().hatim);
    assert.deepStrictEqual(next, { bas: '2027-02-18', gun: 19, sayfa: 0, ramadan: '2027' });
    assert.strictEqual(made > 0, true, 'creation time');
    assert.strictEqual(await p.page.$('.rm-khatm'), null, 'the khatm screen itself shows the running one');
    await close(p);
  });
});
