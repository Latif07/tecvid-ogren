// Child mode: every kind of station played to the end, placement quiz, journey map, surahs, stars, parental lock and voice recording.
const { run, openPage, profile, check, assert } = require('./harness');
const fakeMedia = require('./fake-media');

// short waits (feedback pauses between questions) are shortened so whole stations can be played
const fast = () => { const st = window.setTimeout; window.__sleep = ms => new Promise(r => st(r, ms)); window.setTimeout = (fn, ms, ...a) => st(fn, ms > 150 && ms < 5000 ? ms / 10 : ms, ...a); };

const open = async (yas = 'cocuk', state = {}, opts = {}) => {
  const p = await openPage(Object.assign({ scripts: [fakeMedia, fast] }, opts, { storage: Object.assign({ 'tecvid-ogren.v1': Object.assign({ ayar: { sesKontrol: 'var' }, cocuk: { seviye: 'yeni', d: {}, gun: {} }, gecmis: [], ilerleme: {} }, state) }, profile(yas), opts.storage) }));
  p.page.on('dialog', d => d.accept());
  p.go = (name, ...a) => p.page.evaluate(([n, x]) => window.__TECVID.git(n, ...x), [name, a]);
  p.S = fn => p.page.evaluate(`(${fn})(window.__TECVID.S())`);
  p.click = sel => p.page.evaluate(s => document.querySelector(s).click(), sel);
  return p;
};

// Plays the open station by reading the saved session and tapping the right (and once a wrong) answer. Returns the tapped kinds.
const play = (page, id) => page.evaluate(async id => {
  const kinds = [], key = Object.keys(localStorage).find(k => k.startsWith('tecvid-ogren.durak.')) || '';
  const sleep = window.__sleep, $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)];
  const session = () => JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => k.startsWith('tecvid-ogren.durak.'))) || 'null');
  let mistaken = false;
  for (let step = 0; step < 200; step++) {
    if ($('.c-bitti')) return kinds;
    if ($('#cIleri')) { $('#cIleri').click(); continue; }
    if ($('#cAtla')) { $('#cAtla').click(); continue; }
    if ($('#cOyuna')) { $('[data-tekrar]').click(); $('[data-tekrar]').click(); $('[data-tekrar]').click(); $('#cOyuna').click(); continue; }
    const s = session(); if (!s || s.id !== id) throw new Error('no session for ' + id);
    const q = s.sorular[s.i], before = s.i; kinds.push(q.tip);
    const done = () => $('.c-bitti') || (session() && session().i !== before);
    if (q.tip === 'sec') {
      const b = all('.c-secenek');
      if (!mistaken) { mistaken = true; b.find(x => q.secenek[+x.dataset.i] !== q.dogru).click(); await sleep(1000); }
      b.find(x => q.secenek[+x.dataset.i] === q.dogru).click();
    } else if (q.tip === 'dizi') {
      const wrong = all('.c-kutu').find(x => x.dataset.h !== q.dizi[0]); if (wrong) { wrong.click(); await sleep(1000); }
      for (const h of q.dizi) all('.c-kutu').find(x => x.dataset.h === h && !x.disabled).click();
    } else if (q.tip === 'eslestir') {
      all('[data-ea]')[0].click(); await sleep(50);
      const first = q.harfler[0]; $(`[data-eh="${first}"]`).click(); all('[data-ea]').find(x => x.dataset.ea !== first).click(); await sleep(1000);
      for (const h of q.harfler) { $(`[data-eh="${h}"]`).click(); $(`[data-ea="${h}"]`).click(); }
    } else if (q.tip === 'hafiza') {
      const k = q.kartlar, a = 0, wrong = k.findIndex(h => h !== k[0]);
      $(`[data-hk="${a}"]`).click(); $(`[data-hk="${wrong}"]`).click(); await sleep(1000);
      for (const h of new Set(k)) k.forEach((x, i) => { if (x === h) $(`[data-hk="${i}"]`).click(); });
    } else if (q.tip === 'yagmur' || q.tip === 'sepet') {
      const wrong = all('.c-kutu').find(x => x.dataset.h !== q.harf); if (wrong) { wrong.click(); await sleep(1000); }
      for (let n = 0, guard = 0; n < 3 && guard < 100; guard++) {
        const b = all('.c-kutu').find(x => x.dataset.h === q.harf && !x.disabled && !x.classList.contains('patla'));
        if (b) { b.click(); n++; await sleep(350); continue; }
        all('.c-damla').forEach(x => x.dispatchEvent(new Event('animationiteration'))); const any = $('.c-damla'); if (any && $('.c-yagmur.durgun')) { any.click(); await sleep(1000); } else await sleep(50);
      }
    }
    for (let w = 0; w < 100 && !done(); w++) await sleep(50);
    if (!done()) throw new Error('stuck on ' + q.tip + ' ' + JSON.stringify(q).slice(0, 200));
  }
  throw new Error('station did not finish');
}, id);

run(async () => {
  for (const yas of ['cocuk', 'kucuk']) {
    await check(`stations (${yas}): every kind of station can be played to the end and earns stars`, async () => {
      const { page, context, go, S, errors } = await open(yas);
      const stations = await page.evaluate(() => {
        const seen = {}, out = [];
        for (const d of window.__cocukTest.DURAK) { const tips = d.tur === 'sure' ? ['sec'] : window.__cocukTest.sorularHazirla(d).map(q => q.tip); const k = [d.tur, d.k, d.book && d.book.kind, [...new Set(tips)].sort()].join(); if (!seen[k]) { seen[k] = 1; out.push(d.id); } }
        return out;
      });
      assert.ok(stations.length >= 10, stations.join());
      const kinds = new Set();
      for (const id of stations) {
        await page.evaluate(() => document.querySelectorAll('.modal-arka').forEach(m => m.remove()));
        await go('cocukDurak', id);
        await page.waitForFunction(() => document.querySelector('#cIleri,#cOyuna,.c-soru'));
        for (const k of await play(page, id).catch(e => { throw new Error(id + ': ' + e.message); })) kinds.add(k);
        const r = await S(`s => s.cocuk.d[${JSON.stringify(id)}]`);
        assert.ok(r && r.n === 1 && r.y >= 1 && r.y <= 3, id + ' ' + JSON.stringify(r));
      }
      for (const k of ['sec', yas === 'cocuk' ? 'eslestir' : 'hafiza']) assert.ok(kinds.has(k), k + ' in ' + [...kinds]);
      await page.click('[data-git="ana"]'); await page.waitForSelector('.c-harita');
      assert.ok(await page.locator('.c-durak.tamam').count() > 0);
      assert.deepStrictEqual(errors, []);
      await context.close();
    });
  }

  // The single-letter and review station types are not part of the current journey (DURAK), but their games are still in the engine.
  for (const [yas, reduced] of [['cocuk', false], ['cocuk', true], ['kucuk', false]]) {
    await check(`letter games (${yas}${reduced ? ', reduced motion' : ''}): train, basket, letter rain and matching can be won`, async () => {
      const { page, context, go, S, errors } = await open(yas);
      if (reduced) await page.emulateMedia({ reducedMotion: 'reduce' });
      const ids = await page.evaluate(() => {
        const D = window.__cocukTest.DURAK, L = 'ا ب ت ث ج ح خ د ذ ر ز س ش'.split(' ');
        const extra = [2, 3, 5, 8].map(i => ({ id: 'x' + i, ada: 'harf', tur: 'harf', harf: L[i], ad: 'x', ikon: L[i] })).concat({ id: 'xr', ada: 'harf', tur: 'tekrar', son: 12, ad: 'x', ikon: 'x' });
        D.push(...extra); return extra.map(d => d.id);
      });
      const kinds = new Set();
      for (const id of ids) {
        await go('cocukDurak', id); await page.waitForFunction(() => document.querySelector('#cIleri,.c-soru'));
        for (const k of await play(page, id).catch(e => { throw new Error(id + ': ' + e.message); })) kinds.add(k);
        assert.ok(await S(`s => s.cocuk.d.${id}.y >= 1`));
      }
      for (const k of yas === 'cocuk' ? ['sec', 'dizi', 'eslestir', 'yagmur', 'sepet'] : ['sec', 'hafiza', 'yagmur', 'sepet']) assert.ok(kinds.has(k), k + ' in ' + [...kinds]);
      assert.deepStrictEqual(errors, []);
      await context.close();
    });
  }

  await check('lesson screens: listening buttons, hidden readings, tracing the letter and resuming a half-played station', async () => {
    const { page, context, go, errors } = await open('cocuk');
    const letter = await page.evaluate(() => window.__cocukTest.DURAK.find(d => d.tur === 'aile' && d.harfler.includes('ب')).id);
    await go('cocukDurak', letter); await page.waitForSelector('#cIleri');
    await page.click('.c-hoparlor'); await page.click('.c-dinle >> nth=0');
    await page.evaluate(() => window.__cocukTest.DURAK.push({ id: 'x1', ada: 'harf', tur: 'harf', harf: 'ب', ad: 'Be', ikon: 'ب' }));
    await go('cocukDurak', 'x1'); await page.click('#cIleri'); await page.waitForSelector('canvas.c-cizim');
    const box = await page.locator('canvas.c-cizim').boundingBox();
    for (let y = 0.15; y < 0.9; y += 0.07) { await page.mouse.move(box.x + box.width * 0.05, box.y + box.height * y); await page.mouse.down(); await page.mouse.move(box.x + box.width * 0.95, box.y + box.height * y, { steps: 6 }); await page.mouse.up(); if (await page.locator('.c-soru').count()) break; }
    assert.ok(+(await page.evaluate(() => (document.querySelector('#cizimKap') || {}).dataset?.tasma || 1)) > 0, 'scribbling everywhere spills out of the letter');
    await page.click('#cTemizle'); await page.click('#cAtla'); await page.waitForSelector('.c-soru');
    await go('cocuk'); await page.waitForSelector('.c-harita');
    assert.match(await page.textContent('main'), /Kaldığın yerden devam/);
    await page.click('main > button.c-btn'); await page.waitForSelector('.c-soru');
    const hidden = await page.evaluate(() => window.__cocukTest.DURAK.find(d => d.k === 'med').id);
    await go('cocukDurak', hidden); await page.waitForSelector('.oku-goster'); await page.click('.oku-goster >> nth=0'); assert.ok(await page.locator('.oku-acik').count() > 0);
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('letter lessons: a listen button only where there is a recording; no Arabic ever reaches the speech engine', async () => {
    const { page, context, go, errors } = await open('cocuk');
    await page.evaluate(() => window.__cocukTest.DURAK.push({ id: 'x2', ada: 'harf', tur: 'harf', harf: 'لا', ad: 'Lamelif', ikon: 'لا' }, { id: 'x3', ada: 'harf', tur: 'harf', harf: 'ب', ad: 'Be', ikon: 'ب' }));
    await go('cocukDurak', 'x2'); await page.waitForSelector('#cIleri');
    assert.strictEqual(await page.$('[data-hses], [data-hadi]'), null, 'no recording of lam-alif: no button');
    await go('cocukDurak', 'x3'); await page.click('[data-hses="h:ب"]');
    await page.waitForFunction(() => window.__media.played.includes('harf/h-0628.mp3'));
    await page.click('.c-hoparlor');   // the spoken guidance stays, in Turkish, without the Arabic basmala
    await page.waitForTimeout(600);
    const spoken = await page.evaluate(() => window.__media.spoken);
    assert.ok(spoken.every(s => !/[\u0600-\u06FF]|Bismill/.test(s)), spoken.join(' | '));
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('surah station: read-to-me praises a clean reading, lists missed words, reports silence and errors', async () => {
    const { page, context, go, errors } = await open('cocuk');
    await page.evaluate(() => { window.__answers = []; window.Okuma = { modelAc: async () => { }, ayetRaporu: async () => { const a = window.__answers.shift(); if (!a) throw new Error('offline'); return a; } }; });
    const id = await page.evaluate(() => window.__cocukTest.DURAK.find(d => d.tur === 'sure' && d.n === 112).id);
    await go('cocukDurak', id); await page.click('#cIleri'); await page.waitForSelector('[data-bana="0"]');
    await page.click('[data-ayet] >> nth=0');
    const read = async (i, answer) => {
      await page.evaluate(a => { if (a) window.__answers.push(a); }, answer);
      await page.click(`[data-bana="${i}"]`); await page.waitForSelector(`[data-bana="${i}"].kayitta`);
      await page.click(`[data-bana="${i}"]`); await page.waitForFunction(i => { const k = document.querySelector('#cOkuSonuc' + i); return k && !/Dinliyorum|bakıyorum/.test(k.textContent); }, i);
      return page.textContent('#cOkuSonuc' + i);
    };
    const word = jali => ({ notes: jali ? [{ severity: 'jali', rule: 'x' }] : [] });
    assert.match(await read(0, { heard: 'abcdef', kelimeler: [word(false)] }), /Çok güzel okudun/);
    assert.strictEqual(await page.locator('[data-tekrar="0"].tamam').count(), 1);
    assert.match(await read(1, { heard: 'abcdef', kelimeler: [word(true), word(false)] }), /bir daha dinleyelim/);
    await page.click('[data-okk] >> nth=0');
    assert.match(await read(2, { heard: 'abcdef', kelimeler: [word(true), word(true), word(true)] }), /Hadi önce/);
    await page.click('[data-okayet]');
    assert.match(await read(3, { heard: '', kelimeler: [] }), /duyamadım/);
    assert.match(await read(3, null), /bakamadım/);
    await page.evaluate(() => { window.__media.deny = true; }); await page.click('[data-bana="0"]'); await page.waitForFunction(() => /Mikrofon izni/.test(document.body.innerText));
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('placement: choosing a level leads to a quiz; passing opens the islands, failing offers to learn them', async () => {
    const { page, context, go, S, errors } = await open('cocuk', { cocuk: { d: {}, gun: {} } });
    await go('cocukSeviye'); await page.click('[data-cseviye="hareke"]'); await page.waitForSelector('.c-secenek');
    const answer = async right => {
      for (let i = 0; i < 8; i++) {
        await page.waitForSelector('.c-secenek:not([disabled])');
        await page.evaluate(ok => { const y = window.__cocukY(), q = y.sorular[y.i]; [...document.querySelectorAll('.c-secenek')].find(b => (q.secenek[+b.dataset.i] === q.dogru) === ok).click(); }, right);
        await page.waitForFunction(i => window.__cocukY().i > i || window.__cocukY().bitti, i);
      }
      await page.waitForSelector('.c-yoklama-sonuc');
    };
    await answer(true);
    assert.match(await page.textContent('main'), /açıldı/);
    assert.deepStrictEqual(await S('s => [Object.keys(s.cocuk.gec).sort(), s.cocuk.yk.hareke]'), [['harf', 'hareke'].sort(), 8]);
    await page.click('[data-git="ana"]'); await page.waitForSelector('[data-yoklama="okuma"]', { state: 'attached' });
    await page.evaluate(() => document.querySelectorAll('.modal-arka').forEach(m => m.remove()));
    await page.evaluate(() => document.querySelector('[data-yoklama="okuma"]').click()); await page.waitForSelector('.c-secenek');
    await answer(false);
    assert.match(await page.textContent('main'), /0 tanesini bildin/);
    await page.click('[data-git-durak] >> nth=0'); await page.waitForSelector('.c-maskot-satir');
    await go('cocukSeviye'); await page.click('[data-cseviye="yeni"]'); await page.waitForSelector('.c-harita');
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('journey map: sound check with missing voice, homework card, daily celebration', async () => {
    const { page, context, go, S, errors } = await open('cocuk', { ayar: {} });
    await page.evaluate(() => { window.__tts = []; window.capEklenti = n => n === 'TextToSpeech' ? { isLanguageSupported: async () => ({ supported: false }), openInstall: async () => { throw new Error('no'); }, speak: async o => { window.__tts.push(o.text); }, stop: async () => { } } : null; });
    await S('s => { s.ayar.sesIlk = 0; }'); await go('cocuk'); await page.click('#sesDene'); assert.match((await page.evaluate(() => window.__tts)).join(), /Selam/);
    await page.click('#sesYok'); await page.click('#sesYukle'); await page.waitForFunction(() => /Ayarlar açılamadı/.test(document.body.innerText));
    await page.click('#sesKapat'); await page.waitForSelector('.c-harita');
    assert.deepStrictEqual(await S('s => [s.ayar.sesKontrol, s.ayar.sesliYonerge]'), ['yok', false]);
    await page.evaluate(() => { const s = window.__TECVID.S(); s.cocuk.gun[new Date().toISOString().slice(0, 10)] = 2; window.__TECVID.git('cocuk'); });
    await page.click('#cKutlaTamam');
    assert.strictEqual(await page.locator('.c-kutlama').count(), 0);
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('surahs and stars screens: list, today\'s review, adding, mascot colour and sticker album', async () => {
    const d = {}; for (let i = 0; i < 28; i++) d['h' + i] = { y: 3, n: 1 };
    const { page, context, go, S, errors } = await open('cocuk', { cocuk: { seviye: 'yeni', d, gun: {} }, ezber: { 112: { a: 4, tam: true, eklendi: 1, bitti: 1, vade: 1, son: 1 }, 113: { a: 1, tam: false, eklendi: 2 } } });
    await go('cocukSure'); assert.strictEqual(await page.locator('[data-c-sure]').count(), 2);
    await page.click('#cSureBasla'); await page.waitForSelector('#ezKart');
    await go('cocukSure'); await page.click('[data-c-sure="113"]'); await page.waitForSelector('#ezKart');
    await go('cocukSure'); await page.click('#cSureEkle'); await page.waitForSelector('#ekleListe');
    await go('cocukIlerleme'); await page.click('[data-mrenk="mavi"]'); assert.strictEqual(await S('s => s.cocuk.renk'), 'mavi');
    await page.click('[data-cik] >> nth=0'); await page.waitForSelector('.c-cik-buyuk'); await page.evaluate(() => document.querySelector('.c-cik-buyuk').click()); await page.waitForSelector('.c-cik-buyuk', { state: 'detached' });
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('parental lock: sum in words creates a PIN, wrong entries are refused, forgotten PIN can be reset', async () => {
    const { page, context } = await open('cocuk');
    // random numbers are fixed so the sum is 140 + 140
    const ask = () => page.evaluate(() => { Math.random = () => 0.1; window.ebeveynPin.kilitle(); window.__lock = window.ebeveynKilidi(); });
    const type = async v => { await page.fill('#kilitCevap', v); await page.press('#kilitCevap', 'Enter'); };
    const hint = re => page.waitForFunction(s => new RegExp(s).test((document.querySelector('#kilitHata') || {}).textContent || ''), re.source);
    await ask(); assert.match(await page.textContent('.kilit-soru'), /yüz kırk artı yüz kırk/);
    await type('1'); await hint(/tekrar dene/);
    await type('280'); await page.waitForSelector('.pin-gir');
    await type('12'); await hint(/4 rakam/);
    await page.fill('#kilitCevap', '1234'); await page.waitForFunction(() => /bir kez daha/.test(document.querySelector('.modal.kilit').textContent));
    await page.fill('#kilitCevap', '9999'); await hint(/aynı değil/);
    await page.fill('#kilitCevap', '1234'); await page.waitForFunction(() => /bir kez daha/.test(document.querySelector('.modal.kilit').textContent)); await page.fill('#kilitCevap', '1234');
    assert.strictEqual(await page.evaluate(() => window.__lock), true);
    assert.ok(await page.evaluate(() => window.ebeveynPin.var()));
    await ask(); await page.fill('#kilitCevap', '0000'); await hint(/yanlış/); await page.fill('#kilitCevap', '1234'); assert.strictEqual(await page.evaluate(() => window.__lock), true);
    await ask(); await page.click('#pinUnuttum'); await type('280'); await page.waitForSelector('.pin-gir'); await page.click('#kilitVazgec'); assert.strictEqual(await page.evaluate(() => window.__lock), false);
    await page.evaluate(() => { window.ebeveynPin.kilitle(); window.__lock = window.ebeveynPin.degistir(); });
    await page.fill('#kilitCevap', '1234'); await page.waitForFunction(() => /bilmeyeceği/.test((document.querySelector('.modal.kilit') || {}).textContent || ''));
    await page.click('#kilitVazgec'); assert.strictEqual(await page.evaluate(() => window.__lock), false);
    await context.close();
  });

  await check('teacher records letter sounds: record, play, delete, and the lesson offers the recording', async () => {
    const { page, context, go, errors } = await open('cocuk');
    await go('harfSesleri'); await page.waitForSelector('[data-skayit="h:ب"]');
    await page.click('[data-skayit="h:ب"]'); await page.waitForSelector('.ses-hucre.kayitta'); await page.click('[data-skayit="h:ب"]');
    await page.waitForSelector('[data-ssil="h:ب"]');
    await page.click('[data-hses="h:ب"]'); await page.waitForFunction(() => window.__media.played.some(u => u.startsWith('blob:')));
    await page.click('[data-ssekme="hareke"]'); await page.waitForSelector('[data-skayit="hr:ب:0"]');
    await page.click('[data-skayit="hr:ب:0"]'); await page.waitForSelector('.ses-hucre.kayitta'); await page.click('[data-skayit="hr:ب:0"]'); await page.waitForSelector('[data-ssil="hr:ب:0"]');
    const types = await page.evaluate(() => { const d = window.__cocukTest.DURAK.find(x => x.tur === 'aile' && x.harfler.includes('ب')); return window.__cocukTest.sorularHazirla(d).map(q => q.ses).filter(Boolean); });
    assert.ok(types.includes('h:ب'), types.join());
    await go('harfSesleri'); await page.click('[data-ssil="h:ب"]'); await page.waitForSelector('[data-ssil="h:ب"]', { state: 'detached' });
    await page.evaluate(() => { window.__media.deny = true; }); await page.click('[data-skayit="h:ت"]'); await page.waitForFunction(() => /Mikrofon izni/.test(document.body.innerText));
    assert.deepStrictEqual(errors, []);
    await context.close();
  });
});
