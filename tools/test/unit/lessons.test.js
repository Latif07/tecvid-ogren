// Lesson material: every lesson page and story card, sounds behind Arabic text, letter cards, articulation videos and practice,
// surah by surah tajweed, and the question of the day.
const { run, openPage, profile, check, assert } = require('./harness');
const fakeMedia = require('./fake-media');

const open = async (state = {}, opts = {}) => {
  const p = await openPage(Object.assign({ scripts: [fakeMedia], context: { hasTouch: true } }, opts, { storage: Object.assign({ 'tecvid-ogren.v1': Object.assign({ ayar: { tur: 1, seviye: 'okur' }, gecmis: [], ilerleme: {} }, state) }, profile('buyuk'), opts.storage), routes: [['**/*.ytimg.com/**', r => r.abort()], ['**/youtube-nocookie.com/**', r => r.abort()]] }));
  p.page.on('dialog', d => d.accept());
  p.go = (name, ...a) => p.page.evaluate(([n, x]) => window.__TECVID.git(n, ...x), [name, a]);
  p.S = fn => p.page.evaluate(`(${fn})(window.__TECVID.S())`);
  p.real = () => p.errors.filter(e => !/ERR_FAILED|ytimg|youtube|'sessionStorage' property/.test(e));   // blocked video frames
  return p;
};
const toast = (page, re) => page.waitForFunction(s => new RegExp(s).test(document.body.innerText), re.source);

run(async () => {
  await check('every lesson: all pages render, Arabic words can be tapped to hear them, and the last page marks it read', async () => {
    const { page, context, S, real } = await open();
    const r = await page.evaluate(async () => {
      window.__media.autoEnd = true;
      const out = { lessons: 0, pages: 0, sounds: 0, empty: [] };
      for (const u of U) {
        out.lessons++;
        for (let p = 0; p < (u.sayfalar || []).length; p++) {
          EKRAN.ders._sayfa = { [u.id]: p }; window.__TECVID.git('ders', u.id, 'ders'); out.pages++;
          const main = document.querySelector('main'); if (!main || main.textContent.trim().length < 20) out.empty.push(u.id + ':' + p);
          const s = main && main.querySelector('.ar-ses'); if (s) { s.click(); s.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); out.sounds++; }
          document.querySelectorAll('main [data-ses], main [data-ardisik]').forEach((b, i) => { if (!i) b.click(); });
        }
        if ((u.ornek || []).length) window.__TECVID.git('ders', u.id, 'ornek');
        if ((u.sorular || []).length) window.__TECVID.git('ders', u.id, 'alistirma');
      }
      return out;
    });
    assert.ok(r.lessons > 10 && r.pages > r.lessons && r.sounds > 10, JSON.stringify(r));
    assert.deepStrictEqual(r.empty, []);
    assert.deepStrictEqual(real(), []);
    await context.close();
  });

  await check('articulation lesson: chaptered video, listen to a letter from the Qur\'an, then read it and be checked', async () => {
    const { page, context, go, real } = await open();
    const target = await page.evaluate(() => {
      const M = window.MAHREC, id = Object.keys(M.SAYFA)[0], u = unitById(id);
      for (let p = 0; p < u.sayfalar.length; p++) { EKRAN.ders._sayfa = { [id]: p }; window.__TECVID.git('ders', id, 'ders'); if (document.querySelector('#mvBaslat') && document.querySelector('[data-mh]')) return { id, p }; }
    });
    assert.ok(target);
    await page.click('#mvBaslat'); await page.waitForSelector('#mvOynat iframe');
    await page.click('[data-mv-git="1"] >> nth=0'); await page.waitForSelector('#mvOynat iframe');
    await page.click('[data-mh] >> nth=0'); await page.waitForSelector('#mhSenOku');
    await page.evaluate(() => {
      window.__duy = 'ok';
      window.Okuma = { modelAc: async () => { }, sesCoz: async () => new Float32Array(16000), fonetik: async n => (await (await fetch(`kuran/fonetik/${String(n).padStart(3, '0')}.json`)).json()),
        opcodes: (a, b) => window.__duy === 'other' ? [['replace', 0, a.length, 0, b.length]] : [['equal', 0, a.length, 0, b.length]],
        dinle: async () => { if (window.__duy === 'fail') throw new Error('model error'); const h = document.querySelector('.mh-harf.secili').dataset.mh; return { heard: window.__duy === 'silent' ? '' : h + 'ءۦۥ' }; } };
    });
    const read = async mode => {
      await page.evaluate(m => { window.__duy = m; }, mode);
      await page.click('#mhSenOku'); await page.waitForSelector('#mhSenOku.kaydediyor'); await page.click('#mhSenOku');
      await page.waitForFunction(() => !/Dinliyorum|Kontrol ediliyor/.test(document.querySelector('#mhSonuc').textContent));
      return page.textContent('#mhSonuc');
    };
    assert.match(await read('ok'), /Maşallah/);
    assert.match(await read('other'), /Tekrar dene/);
    assert.match(await read('silent'), /duyamadım/);
    assert.match(await read('fail'), /model error/);
    await page.evaluate(() => { window.__media.deny = true; }); await page.click('#mhSenOku'); await toast(page, /Mikrofon izni/);
    assert.deepStrictEqual(real(), []);
    await context.close();
  });

  await check('letter cards: articulation diagram, every letter has a card with video, comparisons and lesson links', async () => {
    const { page, context, go, real } = await open();
    await go('harfKartlari'); await page.waitForSelector('[data-mno]');
    const spot = await page.evaluate(() => { const c = document.querySelector('[data-mno="12"] .ms-hit'); c.scrollIntoView({ block: 'center' }); const r = c.getBoundingClientRect(); return [r.left + r.width / 2, r.top - 4]; });
    await page.mouse.click(...spot); assert.strictEqual(await page.evaluate(() => screenStack[screenStack.length - 1][1][0]), 12, 'a tap beside a number picks it');
    await go('harfKartlari'); await page.waitForSelector('[data-mno]');
    await page.evaluate(() => document.querySelector('[data-mno="2"]').dispatchEvent(new MouseEvent('click', { bubbles: true })));
    await page.waitForSelector('#hkSecili');
    await page.evaluate(() => document.querySelector('[data-mno="3"]').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })));
    await page.waitForFunction(() => /3/.test(document.querySelector('#hkSecili .hkt-no').textContent));
    const n = await page.evaluate(() => { const l = letterCardOrder(); for (const h of l) { window.__TECVID.git('harfKarti', h); if (!document.querySelector('.hkt-bas')) throw new Error('no card for ' + h); } return l.length; });
    assert.ok(n >= 28);
    await page.evaluate(() => HarfSes.kaydet('hr:ب:0', new Blob([new Uint8Array(8)], { type: 'audio/webm' })));
    await go('harfKarti', 'ب'); await page.waitForSelector('#hkHarfSes');
    await page.click('#hkHarfSes'); await page.click('[data-hhal="0"]');
    await page.click('.hkt-bas + section [data-git]'); await page.waitForSelector('#hkSecili');
    await go('harfKarti', 'ص'); await page.click('#hkVideo [data-hkv]'); await page.waitForSelector('#hkVideo iframe');
    await page.evaluate(() => { window.__media.deny = true; }); await page.click('[data-hk-oku] >> nth=0'); await page.waitForFunction(() => /Mikrofon izni|yüklenemedi/.test(document.body.innerText));
    await page.click('[data-hk-ders] >> nth=0'); await page.waitForFunction(() => screenStack[screenStack.length - 1][0] === 'ders');
    await go('harfKarti', 'zz'); await page.waitForSelector('[data-mno]');
    assert.deepStrictEqual(real(), []);
    await context.close();
  });

  await check('letter sounds are recordings only: nothing is read by the device voice, and no button without a recording', async () => {
    const { page, context, go } = await open();
    const r = await page.evaluate(async () => {
      const spoken = []; window.capEklenti = n => n === 'TextToSpeech' ? { speak: async o => { spoken.push(o.text); }, stop: async () => { }, isLanguageSupported: async () => ({ supported: true }) } : null;
      const b = document.createElement('button'); document.body.appendChild(b);
      const clips = [], real = HarfSes.playClip; HarfSes.playClip = async url => { clips.push(url); return true; };
      const shipped = await playLetterSound('ب', b);
      const none = [await playLetterSound('ء', b), await playLetterSound('لا', b), await playLetterSound('zz', b), await HarfSes.playKey('hr:ب:1', b)];
      HarfSes.playClip = async () => false;   // the shipped recording cannot play: nothing else takes over
      const failed = await playLetterSound('ب', b);
      HarfSes.playClip = real;
      return { shipped, none, failed, clips, spoken: spoken.concat(window.__media.spoken), gone: [typeof window.speakArabicLetter, typeof window.muezzinTtsSpeak] };
    });
    assert.deepStrictEqual(r, { shipped: 'kayit', none: ['', '', '', ''], failed: '', clips: ['harf/h-0628.mp3'], spoken: [], gone: ['undefined', 'undefined'] });
    // Letter cards: syllables are only buttons once a teacher has recorded them
    await go('harfKarti', 'ب'); await page.waitForSelector('.hkt-haller');
    assert.deepStrictEqual(await page.$$eval('.hkt-haller > *', l => l.map(e => e.tagName)), ['SPAN', 'SPAN', 'SPAN']);
    await page.evaluate(() => HarfSes.kaydet('hr:ب:0', new Blob([new Uint8Array(8)], { type: 'audio/webm' })));
    await go('harfKarti', 'ت'); await go('harfKarti', 'ب'); await page.click('button[data-hhal="0"]');
    await page.waitForFunction(() => window.__media.played.some(u => u.startsWith('blob:')));
    assert.strictEqual(await page.$$eval('.hkt-haller button', l => l.length), 1);
    // A letter without a recording shows no speaker, on its card or in the grid
    await page.evaluate(() => { const real = HarfSes.hasSound; HarfSes.hasSound = function (k) { return k !== 'h:ب' && real.call(this, k); }; });
    await go('harfKarti', 'ت'); await go('harfKarti', 'ب'); await page.waitForSelector('.hkt-buyuk');
    assert.strictEqual(await page.$('#hkHarfSes'), null);
    await go('harfKartlari'); await page.waitForSelector('[data-hkses]');
    assert.strictEqual(await page.$('[data-hkses="ب"]'), null);
    await context.close();
  });

  await check('letter listening drill: asks only letters that have a recording, and is not offered without any', async () => {
    const { page, context, go } = await open();
    await page.evaluate(() => { HarfSes.hasSound = k => ['h:ب', 'h:ت'].includes(k); });
    await go('ebAlistirma', 'ses'); await page.waitForSelector('#ebDinle');
    assert.deepStrictEqual(await page.evaluate(() => EBA.sorular.map(q => q.h).sort()), ['ب', 'ت']);
    await page.click('#ebDinle'); await page.waitForFunction(() => window.__media.played.length > 0);
    assert.ok(await page.evaluate(() => window.__media.played.every(u => /harf\/h-062[8a]\.mp3$/.test(u)) && !window.__media.spoken.length));
    await page.evaluate(() => { HarfSes.hasSound = () => false; });
    await go('ebAlistirma'); await page.waitForSelector('.eb-harf-izgara');
    assert.strictEqual(await page.$('[data-git="ebAlistirma|ses"]'), null);
    await context.close();
  });

  await check('story lessons: every card of every lesson, the quick question, swiping and the choices at the end', async () => {
    const { page, context, go, S, real } = await open();
    const r = await page.evaluate(() => {
      let cards = 0; const unread = [];
      for (const u of U.filter(u => (u.sayfalar || []).length)) {
        window.__TECVID.git('hikaye', u.id, 0);
        for (let i = 0; i < 60; i++) {
          cards++;
          const q = document.querySelector('[data-hks]'); if (q) { q.click(); if (!document.querySelector('.geribildirim')) throw new Error('no feedback ' + u.id); }
          const next = document.querySelector('.hk-alt [data-hk]:last-child'); if (!next || next.disabled) break; next.click();
        }
        if ((window.__TECVID.S().okunan[u.id] || 0) < u.sayfalar.length) unread.push(u.id);
      }
      return { cards, unread };
    });
    assert.ok(r.cards > 100, r.cards);
    assert.deepStrictEqual(r.unread, []);
    const id = await page.evaluate(() => U.find(u => (u.sayfalar || []).length && (u.sorular || []).length).id);
    await go('hikaye', id, 1);
    // swiping left goes to the next card, right to the previous one
    const swipe = dx => page.evaluate(dx => { const k = document.querySelector('.hk-kart'), ev = (type, x) => { const t = new Touch({ identifier: 1, target: k, clientX: x, clientY: 10 }); k.dispatchEvent(new TouchEvent(type, { bubbles: true, touches: type === 'touchstart' ? [t] : [], changedTouches: [t] })); }; ev('touchstart', 200); ev('touchend', 200 + dx); return document.querySelector('.hk-alt span').textContent.split(' ')[0]; }, dx);
    assert.strictEqual(await swipe(-100), '3'); assert.strictEqual(await swipe(100), '2');
    await go('hikaye', id, 999); await page.click('[data-hk="0"]'); await page.waitForSelector('.hk-kapak');
    await page.click('.hk-kart h2'); await page.waitForFunction(() => document.querySelector('.hk-alt span').textContent.startsWith('2 '));
    await go('hikaye', id, 999); await page.click('[data-hkgit="ders"]'); await page.waitForFunction(() => screenStack[screenStack.length - 1][0] === 'ders');
    await go('hikaye', 'no-such-lesson'); await page.waitForFunction(() => !document.querySelector('.hk-kart'));
    assert.deepStrictEqual(real(), []);
    await context.close();
  });

  await check('surah by surah tajweed: every ayah explained, self test, reading help and progress', async () => {
    const { page, context, go, S, real } = await open();
    await go('sureTecvidSec'); await page.waitForSelector('#sikOkunan [data-git]');
    await page.click('[data-git="sureTecvid|112|1"]'); await page.waitForSelector('[data-stc]');
    await page.evaluate(() => { window.__media.autoEnd = true; });
    await page.click('#stcDene'); await page.waitForSelector('main');
    let answered = 0;
    for (let a = 1; a <= 4; a++) {
      if (await page.locator('[data-cs]').count()) { if (a % 2) await page.click('[data-cs="0"]'); else await page.click('#csAtla'); answered++; }
      if (await page.locator('[data-ardisik]').count()) await page.click('[data-ardisik] >> nth=0');
      if (await page.locator('#stcOkunus').count()) await page.click('#stcOkunus');
      if (a < 4) { await page.click(`[data-stc="${a + 1}"]`); await page.waitForFunction(a => document.querySelector(`[data-stc="${a}"]`), a); }
    }
    assert.ok(answered >= 2, answered);
    assert.strictEqual(await S('s => s.sureTecvid[112]'), 4);
    await page.click('[data-git="sureTecvidSec"]'); await page.waitForSelector('#sikOkunan');
    await go('sureTecvid', 36, 1); await page.waitForSelector('[data-stc]');
    assert.deepStrictEqual(real(), []);
    await context.close();
  });

  await check('question of the day: answered once, explained, up to three extra questions, then closed', async () => {
    const { page, context, go, S, real } = await open({ ayar: { tur: 1, seviye: 'okur' } });
    await page.evaluate(() => { const s = window.__TECVID.S(); s.ana = Object.assign({}, s.ana, { gizli: [] }); const d = document.createElement('div'); d.id = 'gsHost'; document.body.appendChild(d); });
    const draw = () => page.evaluate(() => { document.querySelector('#gsHost').innerHTML = ''; document.querySelectorAll('#gununSorusu').forEach(x => x.remove()); document.querySelector('#gsHost').innerHTML = dailyQuestionCard(); bindDailyQuestion(); });
    await page.evaluate(() => { window.renderScreen = () => { document.querySelectorAll('#gununSorusu').forEach(x => x.remove()); document.querySelector('#gsHost').innerHTML = dailyQuestionCard(); bindDailyQuestion(); }; });
    const tap = sel => page.evaluate(s => document.querySelector(s).click(), sel);
    await draw(); await tap('#gununSorusu summary'); await tap('#gununSorusu [data-gs="0"]');
    await page.waitForFunction(() => window.__TECVID.S().gununSorusu);
    assert.strictEqual(await S('s => s.gs.gun'), 1);
    for (let i = 1; i <= 3; i++) {
      await draw(); await tap('#gsEk'); await page.waitForFunction(i => window.__TECVID.S().gununSorusu.ek === i, i);
      await draw(); await tap('#gununSorusu [data-gse="0"]'); await page.waitForFunction(() => window.__TECVID.S().gununSorusu.ekSec === 0);
    }
    await draw(); await tap('#gsTamam'); await draw();
    assert.strictEqual(await page.locator('#gsEk').count(), 0);
    await draw(); await tap('#gsKapat'); await draw();
    assert.strictEqual(await page.locator('#gununSorusu').count(), 0);
    assert.deepStrictEqual(real(), []);
    await context.close();
  });
});
