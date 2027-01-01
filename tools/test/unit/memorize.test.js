// Memorisation: overview screen, study screen (listen, read, connect), live recitation tracking, repeat player, quizzes and khatm.
const { run, openPage, profile, check, assert } = require('./harness');
const fakeMedia = require('./fake-media');
const fakeRecitation = require('./fake-recitation');

const DAY = 86400000;
const STATE = { ayar: { tur: 1, seviye: 'okur' }, gecmis: [], ilerleme: {} };
const open = async (state = {}, opts = {}) => {
  const p = await openPage(Object.assign({ scripts: [fakeMedia, fakeRecitation] }, opts, { storage: Object.assign({ 'tecvid-ogren.v1': Object.assign({}, STATE, state) }, profile('buyuk'), opts.storage) }));
  p.page.on('dialog', d => d.accept());
  await p.page.evaluate(() => { window.QURAN_WORDS = n => SURAH(n).ayet.map(a => a.split(' ')); window.__loadSurah = loadSurah; });
  p.go = (name, ...a) => p.page.evaluate(([n, x]) => window.__TECVID.git(n, ...x), [name, a]);
  p.S = fn => p.page.evaluate(`(${fn})(window.__TECVID.S())`);
  p.click = sel => p.page.evaluate(s => document.querySelector(s).click(), sel);
  p.wait = (fn, arg) => p.page.waitForFunction(fn, arg);
  return p;
};
const toast = (page, re) => page.waitForFunction(s => new RegExp(s).test(document.body.innerText), re.source);
// feeds microphone audio until the condition holds (the tracker looks at the audio once a second)
const recite = async (page, condition, level = 0.2, tries = 14) => {
  for (let i = 0; i < tries; i++) {
    if (await page.evaluate(condition)) return;
    await page.evaluate(l => window.__mic && window.__rec.processors.length && window.__mic(16000, l), level);
    await page.waitForTimeout(700);
  }
  assert.fail('condition not reached: ' + condition);
};

run(async () => {
  const now = Date.now();
  const memo = () => ({ 112: { a: 2, tam: false, eklendi: now - DAY, son: now - 2 * DAY }, 108: { a: 3, tam: true, eklendi: now - 40 * DAY, bitti: now - 30 * DAY, son: now - 9 * DAY, vade: now - DAY, kutu: 2 }, 103: { a: 3, tam: true, eklendi: now - 9 * DAY, bitti: now - 3 * DAY, son: now - 2 * DAY, vade: now - DAY, zayif: [2] } });

  await check('overview: plan for today, tabs, task limit, daily goal, search suggestions, teacher report', async () => {
    const { page, context, go, S, click, errors } = await open({ ezber: memo(), muezzin: { 'd-subhaneke': { tam: true, vade: 1, son: 1, ilk: 1 } } });
    await go('ezber'); await page.waitForSelector('#ezBasla');
    assert.strictEqual(await page.locator('.ez-liste .ez-satir').count(), 4, 'three surahs and one started dua');
    assert.match(await page.textContent('.ez-bugun'), /Yeni ders[\s\S]*İhlâs|İhlâs/);
    await page.click('[data-ez-sekme="sure"]'); assert.strictEqual(await page.locator('.ez-liste .ez-satir').count(), 3);
    await page.click('[data-ez-sekme="dua"]'); assert.ok(await page.locator('.ez-liste .ez-satir').count() > 5);
    await page.click('[data-ez-sekme="hepsi"]');
    await click('.ez-ayar summary'); await click('[data-sinir="3"]'); await page.waitForSelector('[data-hedef="5"]', { state: 'attached' }); await click('[data-hedef="5"]');
    assert.deepStrictEqual(await S('s => [s.ayar.ezGorevSinir, s.ayar.ezberHedef]'), [3, 5]);
    await page.fill('#ezAra', 'kevser'); await page.waitForFunction(() => [...document.querySelectorAll('.ez-liste [data-ez-key]')].filter(b => !b.hidden).length === 1);
    await page.fill('#ezAra', 'fil'); await page.waitForSelector('[data-ez-add="s105"]');
    await page.fill('#ezAra', '');
    await page.evaluate(() => { navigator.share = undefined; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async () => { } } }); });
    await page.click('#ezRapor'); await toast(page, /Kopyalandı/);
    assert.match(await page.evaluate(() => window.__ezberRapor), /Ezber: 3 sûre \(2 tamam\)/);
    await page.click('[data-ez-sure="103"]'); await page.waitForSelector('#ezKart');
    await go('ezber'); await page.waitForSelector('[data-ez-gun]'); await page.click('[data-ez-gun]'); await page.waitForSelector('#ezKart');
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('overview: empty state offers the first surah; adding one from the list opens the lesson', async () => {
    const { page, context, go, S } = await open();
    await go('ezber'); await page.waitForSelector('main');
    await go('ezberEkle'); await page.waitForSelector('[data-ekle="s114"]');
    await page.fill('#sureAra', 'zzzz'); await page.waitForFunction(() => /Sonuç yok/.test(document.querySelector('#ekleListe').textContent));
    await page.fill('#sureAra', 'nas'); await page.click('[data-ekle="s114"]'); await page.waitForSelector('#ezKart');
    assert.ok(await S('s => !!s.ezber[114]'));
    await context.close();
  });

  await check('first surah: one tap on a suggested surah adds it and opens its lesson', async () => {
    const { page, context, go, S } = await open({ ezber: {} });
    await go('ezber'); await page.click('[data-starter="108"]'); await page.waitForSelector('#ezKart');
    assert.ok(await S('s => !!s.ezber[108]')); await context.close();
  });

  await check('lesson: listen step repeats each ayah, read step hides words, peek, range panel and settings', async () => {
    const { page, context, go, S, errors } = await open({ ayar: Object.assign({}, STATE.ayar, { ezPay: false, ezTekrar: 1 }) });
    await go('ezberCalis', 112, 'yeni'); await page.waitForSelector('#ezKart .ez-ayet');
    assert.strictEqual(await page.locator('#ezKart .kelime.gizli').count(), 0, 'listening step shows everything');
    assert.ok(!await page.isVisible('#canliBar [data-ez-tekrar="10"]')); await page.click('#ezRepeatOpen');
    assert.ok(await page.isVisible('#canliBar [data-ez-tekrar="10"]'), 'one button under Listen opens the repeat choice, without opening the settings');
    await page.click('#canliBar [data-ez-tekrar="3"]'); assert.match(await page.textContent('#ezRepeatOpen'), /3×/); await page.click('#ezRepeatOpen');
    await page.evaluate(() => window.__TECVID.canliTest.kur({}));   // while a reading is being followed the choice does nothing
    await page.click('#canliBar [data-ez-tekrar="5"]');
    assert.strictEqual(await S('s => s.ayar.ezTekrar'), 3);
    await page.evaluate(() => window.__TECVID.canliTest.kur(null));
    await page.evaluate(() => { window.__media.autoEnd = true; });
    await page.click('button.ez-mik');
    await page.waitForFunction(() => window.__media.played.filter(u => /112001|112_1\./.test(u)).length === 3 && window.__media.played.filter(u => /112002|112_2\./.test(u)).length >= 1, null, { timeout: 30000 });
    await page.click('#canliBar [data-ez-tekrar="1"]', { timeout: 5000 });   // changing the choice stops the playback
    assert.strictEqual(await page.locator('button.ez-mik.caliyor').count(), 0);
    await page.evaluate(() => { window.__media.played.length = 0; });
    await page.click('button.ez-mik');
    await page.waitForFunction(() => window.__media.played.filter(u => /11200[1-9]|112_\d/.test(u)).length >= 3 && /sonraki adıma/.test(document.querySelector('.canli-durum').textContent));
    await page.click('#ezIleriAlt'); await page.waitForSelector('[data-ez-giz="2"]');
    await page.click('[data-ez-giz="1"]'); const half = await page.locator('#ezKart .kelime.gizli').count();
    await page.click('[data-ez-giz="2"]'); const all = await page.locator('#ezKart .kelime.gizli').count();
    assert.ok(half > 0 && all > half, `${half} ${all}`);
    await page.click('#ezIlk'); assert.ok(await page.locator('#ezKart .kelime.gizli').count() < all, 'first word stays visible');
    await page.click('#ezKart .kelime.gizli >> nth=0'); assert.ok(await page.locator('#ezKart .kelime.acik, #ezKart .kelime:not(.gizli)').count() > 0);
    await page.dispatchEvent('#ezGoz', 'pointerdown'); assert.ok(await page.evaluate(() => document.querySelector('#ezKart').classList.contains('goz-at')));
    await page.dispatchEvent('#ezGoz', 'pointerup'); assert.ok(!await page.evaluate(() => document.querySelector('#ezKart').classList.contains('goz-at')));
    await page.click('.ez-ayarlar summary'); await page.click('#ezAa'); await page.click('.ko-ayar [data-aa-ar="1.4"]'); await page.click('.ko-ayar [data-aa-tema]:not([data-aa-tema=""]) >> nth=0'); await page.click('#aaKapat');
    assert.strictEqual(await S('s => s.ayar.arYazi'), 1.4); assert.ok(await S('s => s.ayar.ezTema'));
    await page.click('[data-ez-tekrar="3"]'); await page.click('#ezMeal'); await page.waitForSelector('#ezKart');
    assert.deepStrictEqual(await S('s => [s.ayar.ezTekrar, s.ayar.ezMeal]'), [3, true]);
    await page.click('#ezNereden'); await page.fill('#ezNereNo', '2'); await page.click('#ezNereGit'); await page.waitForFunction(() => /· 2/.test(document.querySelector('.ust').textContent));
    await page.click('#ezNereden'); await page.fill('#ezNereNo', '1'); await page.fill('#ezNereBit', '3'); await page.click('#ezAralik'); await page.waitForFunction(() => /1–3/.test(document.querySelector('.ust').textContent));
    await page.click('#ezSonraki'); await page.waitForFunction(() => /· 4/.test(document.querySelector('.ust').textContent));
    await page.click('#ezOnceki'); await page.waitForFunction(() => /· 3/.test(document.querySelector('.ust').textContent));
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('lesson: echo listening waits for the learner and moves on; microphone option needs permission', async () => {
    const { page, context, go, S } = await open({ ayar: Object.assign({}, STATE.ayar, { ezTekrar: 1, ekoBekle: 1 }) });
    await go('ezberCalis', 112, 'yeni'); await page.waitForSelector('#ezKart'); await page.click('.ez-ayarlar summary');
    await page.evaluate(() => { window.__media.autoEnd = true; window.__media.deny = true; });
    await page.click('#ezMik'); await toast(page, /Mikrofon izni/);
    await page.evaluate(() => { window.__media.deny = false; window.__rec.level = 0; });
    await page.click('#ezMik'); await page.waitForFunction(() => window.__TECVID.S().ayar.ekoMik === true);
    await page.click('button.ez-mik');
    await page.waitForFunction(() => document.querySelector('.ez-ayet.sira-sende'));
    await page.waitForTimeout(500); await page.evaluate(() => { window.__rec.level = 0.5; });
    await page.waitForTimeout(500); await page.evaluate(() => { window.__rec.level = 0; });
    await page.waitForFunction(() => window.__media.played.filter(u => /112002|112_2/.test(u)).length >= 1);
    await page.click('button.ez-mik');
    await page.click('#ezPay'); assert.strictEqual(await S('s => s.ayar.ezPay'), false);
    await context.close();
  });

  const startReading = async (page, go, n, ayah) => {
    await go('ezberCalis', n, 'yeni', ayah || ''); await page.waitForSelector('[data-ez-adim="1"]');
    await page.click('[data-ez-adim="1"]'); await page.click('[data-ez-giz="2"]');
    await page.click('#canliDur'); await page.waitForFunction(() => window.__rec.processors.length && /Durdur/.test(document.querySelector('#ezMikYazi').textContent));
  };
  await check('reading aloud: words open as they are heard, each finished ayah is graded and saved, result marks it memorised', async () => {
    const { page, context, go, S, errors } = await open({ ayar: Object.assign({}, STATE.ayar, { ezberHedef: 5 }) });
    await startReading(page, go, 112, 1);
    await page.evaluate(async () => { window.__rec.heard = await window.__rec.text(112, 1, 1); });
    await recite(page, () => !document.querySelector('#ayet-1 .kelime.gizli'));
    assert.ok(await page.locator('#ayet-3 .kelime.gizli').count() > 0, 'later ayahs stay hidden');
    await page.evaluate(async () => { window.__rec.heard = await window.__rec.text(112, 2, 4); });
    await recite(page, () => !!document.querySelector('#ezSonuc .ez-sonuc'));
    assert.match(await page.textContent('#ezSonuc'), /Maşallah/);
    assert.deepStrictEqual(await S('s => [...new Set(s.okuma.map(o => o.a))].sort()'), [1, 2, 3, 4]);
    await page.click('#ezIleri');
    await page.waitForSelector('.ez-bitti');
    assert.deepStrictEqual(await S('s => [s.ezber[112].a, s.ezber[112].tam]'), [4, true]);
    await page.click('#ezDon');
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('reading aloud with mistakes: red words, retry one ayah, weak ayahs are remembered', async () => {
    const { page, context, go, S } = await open({ ayar: Object.assign({}, STATE.ayar, { ezberHedef: 5 }) });
    await page.evaluate(() => { window.__rec.notes = (n, a, i) => a === 2 && i === 0 ? [{ severity: 'jali', rule: 'letter', message: 'yanlış harf' }] : a === 3 && i === 0 ? [{ severity: 'khafi', rule: 'ghunnah', message: 'ğunne' }] : []; });
    await startReading(page, go, 112, 1);
    await page.evaluate(async () => { window.__rec.heard = await window.__rec.text(112, 1, 4); });
    await recite(page, () => !!document.querySelector('#ezSonuc .ez-sonuc'));
    assert.ok(await page.locator('#ayet-2 .kelime.r-kotu').count() === 1 && await page.locator('#ayet-3 .kelime.r-orta').count() === 1);
    await page.click('#ayet-2 .ez-ayrinti'); assert.ok(await page.evaluate(() => !document.querySelector('#rapor-2').hidden));
    await page.click('#ayet-2 .ez-ayrinti'); assert.ok(await page.evaluate(() => document.querySelector('#rapor-2').hidden));
    await page.evaluate(() => { window.__rec.notes = () => []; });
    await page.evaluate(() => { window.__rec.heard = ''; });
    await page.click('#ayet-2 .ez-yeniden'); await page.waitForFunction(() => /Durdur/.test(document.querySelector('#ezMikYazi').textContent));
    await page.evaluate(async () => { window.__rec.heard = await window.__rec.text(112, 2, 2); });
    await recite(page, () => !document.querySelector('#ayet-2 .kelime.gizli'));
    await page.evaluate(() => { window.__rec.heard = ''; });
    await recite(page, () => /Maşallah/.test(document.querySelector('#ezSonuc').textContent));
    await page.click('#ezTekrarOku'); await page.waitForFunction(() => /Durdur/.test(document.querySelector('#ezMikYazi').textContent));
    await page.click('#canliDur'); await page.waitForSelector('#ezSonuc .ez-sonuc');
    await page.click('#ezIleri'); await page.waitForSelector('.ez-bitti');
    await context.close();
  });

  await check('lesson: finishing the last ayahs of a surah opened without an ayah number shows the completion card', async () => {
    const { page, context, go } = await open({ ayar: Object.assign({}, STATE.ayar, { ezberHedef: 5 }) });
    await go('ezberCalis', 112, 'yeni'); await page.click('[data-ez-adim="1"]'); await page.click('#ezAtla');
    await page.waitForTimeout(500);
    const done = await page.locator('.ez-bitti').count();
    await context.close();
    assert.strictEqual(done, 1, 'the review screen replaced the completion card');
  });

  await check('review mode: hidden text, a mistake makes the ayah weak and due tomorrow; a clean run raises the box', async () => {
    for (const clean of [false, true]) {
      const { page, context, go, S } = await open({ ezber: { 112: { a: 4, tam: true, eklendi: now - 40 * DAY, bitti: now - 30 * DAY, son: now - 9 * DAY, vade: now - DAY, kutu: 3 } } });
      await page.evaluate(ok => { window.__rec.notes = (n, a, i) => !ok && a === 1 && i === 0 ? [{ severity: 'jali', rule: 'vowel', message: 'hareke' }] : []; }, clean);
      await go('ezberCalis', 112, 'tekrar'); await page.waitForSelector('#canliDur');
      assert.ok(await page.locator('#ezKart .kelime.gizli').count() > 5);
      await page.click('#canliDur'); await page.waitForFunction(() => window.__rec.processors.length && /Durdur/.test(document.querySelector('#ezMikYazi').textContent));
      await page.evaluate(async () => { window.__rec.heard = await window.__rec.text(112, 1, 4); });
      await recite(page, () => !!document.querySelector('#ezSonuc .ez-sonuc'));
      await page.click('#ezIleri'); await page.waitForSelector('.ez-bitti');
      const e = await S('s => s.ezber[112]');
      if (clean) { assert.strictEqual(e.kutu, 4); assert.match(await page.textContent('.ez-bitti'), /Hiç takılmadan/); }
      else { assert.deepStrictEqual(e.zayif, [1]); assert.strictEqual(e.kutu, 2); await page.click('[data-ez-calis="1"]'); await page.waitForSelector('#ezKart'); }
      await context.close();
    }
  });

  await check('review finished without the microphone says well done, not that nothing was missed', async () => {
    const { page, context, go, S } = await open({ ezber: { 112: { a: 4, tam: true, eklendi: now - 40 * DAY, bitti: now - 30 * DAY, son: now - 9 * DAY, vade: now - DAY, kutu: 3 } } });
    await go('ezberCalis', 112, 'tekrar'); await page.click('#ezAtla'); await page.waitForSelector('.ez-bitti');
    const text = await page.textContent('.ez-bitti');
    assert.match(text, /Tekrar tamam[\s\S]*Maşallah!/); assert.doesNotMatch(text, /Hiç takılmadan/);
    assert.strictEqual(await S('s => s.ezber[112].kutu'), 4);   // counted as before
    await context.close();
  });

  await check('every step has a large Dinle in the bottom bar; it is locked while the microphone listens and playback stops first', async () => {
    const { page, context, go } = await open({ ayar: Object.assign({}, STATE.ayar, { ezberHedef: 2 }), ezber: { 112: { a: 2, tam: false, eklendi: now - DAY, bitti: 0, son: now - DAY, vade: now + DAY, kutu: 0 }, 113: { a: 5, tam: true, eklendi: now - 40 * DAY, bitti: now - 30 * DAY, son: now - 9 * DAY, vade: now - DAY, kutu: 3 } } });
    const large = async () => { const b = await page.locator('#canliBar #ezDinle').boundingBox(); assert.ok(b && b.height >= 48 && b.y + b.height <= 844, JSON.stringify(b)); assert.match(await page.textContent('#ezDinle'), /▶ Dinle/); };
    await go('ezberCalis', 112, 'yeni', 3); await page.waitForSelector('#ezDinle');
    const steps = await page.locator('[data-ez-adim]').count(); assert.strictEqual(steps, 3);
    for (let i = 0; i < steps; i++) { await page.click(`[data-ez-adim="${i}"]`); await large(); await page.mouse.wheel(0, 600); await large(); }
    await page.click('[data-ez-adim="1"]'); await page.click('#ezDinle'); assert.match(await page.textContent('#ezDinle'), /Durdur/);
    await page.click('#canliDur'); await page.waitForFunction(() => /Durdur/.test(document.querySelector('#ezMikYazi').textContent));
    assert.ok(await page.isDisabled('#ezDinle'));
    assert.match(await page.textContent('#ezDinle'), /▶ Dinle/);
    assert.strictEqual(await page.locator('.ez-ayet.calan').count(), 0);
    await go('ezberCalis', 113, 'tekrar'); await page.waitForSelector('#ezDinle'); await large();
    await context.close();
  });

  await check('live tracking: skip a stuck word, unreliable speech does not advance, long result uses "at the end" colouring', async () => {
    const { page, context, go } = await open({ ayar: Object.assign({}, STATE.ayar, { ezberHedef: 5, canliSonuc: 'son' }) });
    await startReading(page, go, 112, 1);
    await page.evaluate(() => { window.__rec.heard = 'qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq'; });
    for (let i = 0; i < 3; i++) { await page.evaluate(() => window.__mic(16000)); await page.waitForTimeout(1100); }
    assert.strictEqual(await page.locator('#ayet-1 .kelime.canli-acik').count(), 0);
    const before = await page.locator('#ezKart .kelime.gizli').count();
    await page.evaluate(() => liveSkipWord());
    assert.strictEqual(await page.locator('#ezKart .kelime.canli-atlandi').count(), 1);
    assert.strictEqual(await page.locator('#ezKart .kelime.gizli').count(), before - 1);
    await page.evaluate(async () => { window.__rec.heard = (await window.__rec.text(112, 1, 1)).slice(6); });
    await recite(page, () => !document.querySelector('#ayet-1 .kelime.gizli'));
    await page.click('#canliDur'); await page.waitForSelector('#ezSonuc .ez-sonuc');
    await context.close();
  });

  await check('live tracking: denied microphone and missing model are reported', async () => {
    const { page, context, go } = await open();
    await go('ezberCalis', 112, 'yeni'); await page.click('[data-ez-adim="1"]');
    await page.evaluate(() => { window.__media.deny = true; }); await page.click('#canliDur'); await toast(page, /Mikrofon izni verilmedi/);
    await page.evaluate(() => { window.__media.deny = false; window.Okuma.modelAc = async () => { throw new Error('fetch failed'); }; });
    await page.click('#canliDur'); await toast(page, /Yapay zekâ modeli yüklenemedi/);
    await context.close();
  });

  await check('pure tracking helpers: alignment, fuzzy match, tolerance, speed and room check', async () => {
    const { page, context } = await open();
    const r = await page.evaluate(() => {
      const a = alignPrefix('abc', 'abcdef'), f = fuzzyMatch('xxhellxoyy', 'hello'), t = window.__TECVID;
      return { k: a.k, d: a.mesafe, f: f.ok, f2: fuzzyMatch('zzzz', 'hello').ok, f3: fuzzyMatch('a', 'ab').ok, t: [liveTolerance(20, 0, true), liveTolerance(20, 4000, true), liveTolerance(20, 6000, true), liveTolerance(20, 9000, true), liveTolerance(2, 0, false)],
        h: [liveSpeedFactor(null), liveSpeedFactor({ ilkIlerleme: Date.now() - 1000, c: 100 }), liveSpeedFactor({ ilkIlerleme: Date.now() - 10000, c: 1000 })],
        env: [liveEnvironmentCheck([]).durum, liveEnvironmentCheck(Array(20).fill(0.001)).durum, liveEnvironmentCheck(Array(20).fill(0.1)).durum, liveEnvironmentCheck([...Array(10).fill(0.01), ...Array(10).fill(0.2)]).durum] };
    });
    assert.deepStrictEqual([r.k, r.d, r.f, r.f2, r.f3], [3, 0, true, false, false]);
    assert.deepStrictEqual(r.t.map(x => Math.round(x * 10) / 10), [7, 8.4, 10, 12, 3]);
    assert.deepStrictEqual(r.h, [1, 1, 1.4]);
    assert.deepStrictEqual(r.env, ['ok', 'sessiz', 'gurultulu', 'ok']);
    await context.close();
  });

  await check('repeat player: list, range, ladder method, counts, speed and playing through', async () => {
    const { page, context, go, S, errors } = await open({ ezber: { 112: { a: 4, tam: true } } });
    await go('tekrarla'); await page.waitForSelector('.tk-sure-satir');
    await page.fill('#tkAra', 'kevser'); await page.waitForFunction(() => [...document.querySelectorAll('.tk-sure-satir')].filter(b => !b.hidden).length === 1);
    await page.click('[data-tk-sure="108"]'); await page.waitForSelector('#tkBasla');
    await page.evaluate(() => { window.__TECVID_HIZLI = true; window.__media.autoEnd = true; });
    await page.click('#tkAyarKutu summary');
    await page.fill('#tkBas', '2'); await page.dispatchEvent('#tkBas', 'change'); await page.waitForSelector('#ayet-1.tk-disari', { state: 'attached' });
    await page.click('#tkAyarKutu summary'); await page.click('#tkHepsi'); await page.click('#tkAyarKutu summary');
    await page.click('[data-tk-hiz="1.5"]'); await page.click('[data-tk-pay="2"]'); await page.click('[data-tk-gizle="yari"]'); await page.check('#tkBasamak'); await page.check('#tkGeri'); await page.click('#tkKucult'); await page.click('#tkBuyut'); await page.click('#tkBuyut');
    await page.click('#tkLatinCip'); await page.click('#tkMealCip'); await page.waitForSelector('#tkBasla');
    await page.click('#tkAa'); await page.click('#aaKapat');
    const n = await S('s => s.ayar.tk.tekrar || 5');
    for (let i = 0; i < 8; i++) await page.click('[data-tk-say="tekrar-"]');
    await page.click('[data-tk-say="bekle+"]'); await page.click('[data-tk-say="bekle-"]'); await page.click('[data-tk-say="bekle-"]');
    const tk = await S('s => s.ayar.tk');
    assert.ok(n === 5 && tk.tekrar === 1 && tk.hiz === 1.5 && tk.pay === 2 && tk.gizle === 'yari' && tk.basamak && tk.yon === 'geri' && tk.boy === 1.1 && tk.bekle === 0, JSON.stringify(tk));
    await page.click('#tkBasla'); await page.waitForFunction(() => /Bitti/.test(document.querySelector('#tkDurum').textContent), null, { timeout: 30000 });
    const played = await page.evaluate(() => window.__media.played.filter(u => /everyayah|diyanet/.test(u)).map(u => +u.match(/(\d)\.mp3/)[1]));
    assert.deepStrictEqual(played.slice(-6), [3, 2, 3, 1, 2, 3], 'backwards ladder: 3, then 2-3, then 1-2-3');
    await page.evaluate(() => { window.__media.autoEnd = false; }); await page.click('#tkBasla'); await page.click('#tkBasla');
    assert.strictEqual(await page.textContent('#tkDurum'), 'Durdu');
    await page.evaluate(() => { window.__media.fail = true; }); await page.click('#tkBasla'); await toast(page, /Ses çalınamadı/);
    await page.check('#tkEzber').catch(() => { }); 
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('repeat player: hide-and-read listens and reveals words', async () => {
    const { page, context, go } = await open();
    await go('tekrarla', 112); await page.waitForSelector('#tkGizleOku');
    await page.click('#tkGizleOku'); await page.waitForFunction(() => window.__rec.processors.length && document.querySelector('#canliBar').classList.contains('dinliyor'));
    await page.evaluate(async () => { window.__rec.heard = await window.__rec.text(112, 1, 4); });
    await recite(page, () => !!document.querySelector('.canli-sonuc'));
    assert.match(await page.textContent('.canli-sonuc'), /hepsini doğru/);
    await page.click('#canliKapat').catch(() => { });
    await context.close();
  });

  await check('tests from memory: struggles list, test builder and every question type', async () => {
    const zayif = { 112: { a: 4, tam: true, zayif: [2], eklendi: 1, bitti: 1 }, 113: { a: 5, tam: true, eklendi: 1, bitti: 1 }, 114: { a: 6, tam: true, eklendi: 1, bitti: 1 }, 1: { a: 7, tam: true, eklendi: 1, bitti: 1 } };
    const { page, context, go, errors } = await open({ ezber: zayif, okuma: [{ t: now, n: 113, a: 1, w: 3, j: 1, k: 0, notlar: [] }] });
    await go('ezberTakildi'); assert.strictEqual(await page.locator('[data-ez-sure]').count(), 2);
    await go('ezberTest'); await page.click('[data-ez-mod="karma"]'); await page.click('[data-ez-adet="30"]'); await page.click('#ezTestBasla');
    await page.waitForSelector('.secenek');
    const kinds = await page.evaluate(() => window.__test.oturum().sorular.map(q => q.anahtar.split(':')[1]));
    for (const k of ['s', 't', 'h']) assert.ok(kinds.includes(k), k + ' in ' + kinds);
    const q = await page.evaluate(() => window.__test.oturum().sorular.every(q => q.secenek.includes(q.dogru) && new Set(q.secenek).size === q.secenek.length));
    assert.ok(q, 'every question has exactly one right option and no duplicates');
    const other = await page.evaluate(async () => { await loadSimilar(); const keys = Object.keys(await (await fetch('kuran/benzer.json')).json()); const k = keys[0].split(':'); await loadSurah(+k[0]); for (const x of (await (await fetch('kuran/benzer.json')).json())[keys[0]]) await loadSurah(x[0]);
      return [!!memorizationQuestion('e:m:' + keys[0]), !!memorizationQuestion('e:o:113:2'), memorizationQuestion('e:o:113:1'), memorizationQuestion('e:zz:113:1')]; });
    assert.deepStrictEqual(other, [true, true, null, null]);
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('page quiz and khatm plan', async () => {
    const { page, context, go, S } = await open({ ezber: { 1: { a: 7, tam: true }, 2: { a: 5, tam: false } } });
    await go('hatim'); await page.click('[data-hatim="30"]');
    assert.deepStrictEqual(await S('s => [s.hatim.gun, s.hatim.sayfa]'), [30, 0]);
    await page.click('#hatimYeni'); await page.click('.modal button >> text=Başlat'); await page.waitForSelector('[data-hatim]');
    await page.click('#sayfaYoklama'); await page.waitForSelector('.secenek');
    assert.match(await page.textContent('.kart.soru h2'), /sayfa hangi ayetle/);
    await context.close();
  });
  await check('page quiz needs a fully memorised page', async () => {
    const { page, context, go } = await open();
    await go('hatim'); await page.click('#sayfaYoklama'); await toast(page, /Tamamını ezberlediğin bir sayfa yok/);
    await context.close();
  });
});
