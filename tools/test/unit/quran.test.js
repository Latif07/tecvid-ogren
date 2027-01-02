// Qur'an tab: page reader (follow reading, mistakes, sheet, mini player, settings), ayah screen, notes, bookmarks, surah and reciter screens.
const { run, openPage, profile, check, assert } = require('./harness');
const fakeMedia = require('./fake-media');
const fakeRecitation = require('./fake-recitation');

const STATE = { ayar: { tur: 1, seviye: 'okur' }, gecmis: [], ilerleme: {} };
const open = async (state = {}, opts = {}) => {
  const p = await openPage(Object.assign({ scripts: [fakeMedia, fakeRecitation] }, opts, { storage: Object.assign({ 'tecvid-ogren.v1': Object.assign({}, STATE, state) }, profile('buyuk'), opts.storage) }));
  p.page.on('dialog', d => d.accept());
  await p.page.evaluate(() => { window.QURAN_WORDS = n => SURAH(n).ayet.map(a => a.split(' ')); window.__loadSurah = loadSurah; });
  p.go = (name, ...a) => p.page.evaluate(([n, x]) => window.__TECVID.git(n, ...x), [name, a]);
  p.S = fn => p.page.evaluate(`(${fn})(window.__TECVID.S())`);
  // overlays and the bottom bar cover many buttons: dispatch the click on the element itself
  p.click = async sel => { await p.page.waitForSelector(sel, { state: 'attached' }); await p.page.evaluate(s => document.querySelector(s).click(), sel); };
  p.screen = () => p.page.evaluate(() => screenStack[screenStack.length - 1][0] + ':' + screenStack[screenStack.length - 1][1].join(','));
  return p;
};
const toast = (page, re) => page.waitForFunction(s => new RegExp(s).test(document.body.innerText), re.source);
const reading = async (go, page, n, target = '') => { await go('sayfa', n, target); await page.waitForSelector('#koDinle'); };
// plays the whole surah the tracker is currently on into the microphone until the condition holds
const recite = async (page, condition, tries = 25) => {
  for (let i = 0; i < tries; i++) {
    if (await page.evaluate(condition)) return;
    await page.evaluate(async () => {
      if (!LIVE || !window.__rec.processors.length) return;
      const read = LIVE.W.map(w => w.a).filter(a => a > 0); // only the ayahs this run listens for
      window.__rec.heard = await window.__rec.text(LIVE.n, Math.min(...read), Math.max(...read));
      window.__mic(16000, LIVE.acilan >= LIVE.W.length - 1 ? 0.001 : 0.2); // silence after the last word ends the run
    });
    await page.waitForTimeout(700);
  }
  assert.fail('condition not reached: ' + condition);
};

run(async () => {
  await check('page reader follow reading: all surahs of a page are tracked, mistakes are listed and can be practised', async () => {
    const { page, context, go, S, click, screen, errors } = await open();
    await reading(go, page, 604);
    await page.evaluate(() => { window.__rec.notes = (n, a, i) => n === 112 && a === 1 && i === 0 ? [{ severity: 'jali', rule: 'letter', message: 'yanlış harf' }] : []; });
    await click('#koTakip');
    await page.waitForFunction(() => window.__rec.processors.length && /Sen oku/.test(document.querySelector('#koTakip').textContent) && LIVE);
    await recite(page, () => /Hatmi bitirdin/.test(document.body.innerText), 60);
    assert.ok(await S('s => JSON.stringify(s).includes("112:4")'), 'finished ayahs are marked as read');
    assert.strictEqual(await page.evaluate(() => TAKIP_HATA.size), 1);
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('page reader follow reading: stop, step with the arrows, report panel, practise one ayah', async () => {
    const { page, context, go, click, errors } = await open();
    await reading(go, page, 604);
    await page.evaluate(() => { window.__rec.notes = (n, a, i) => i === 0 && a === 1 ? [{ severity: 'jali', rule: 'letter', message: 'yanlış harf' }] : []; });
    await click('#koTakip'); await page.waitForFunction(() => LIVE && window.__rec.processors.length);
    await recite(page, () => TAKIP_HATA.size > 0);
    await click('#koTakip'); await page.waitForSelector('#koTakipDevam'); // stopped by the reader
    await page.evaluate(() => { navigator.share = undefined; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async t => { window.__copied = t; } } }); });
    await click('#koTani'); await page.waitForFunction(() => window.__copied);
    await click('#koHatalarBar'); await page.waitForSelector('.ko-hatalar');
    assert.ok(await page.locator('.ko-hatalar details.ko-hata').count() >= 1);
    if (await page.locator('.ko-hatalar [data-c="hepsi"]').count()) { await click('.ko-hatalar [data-c="hepsi"]'); assert.ok(await page.evaluate(() => [...document.querySelectorAll('details.ko-hata')].every(d => d.open))); }
    await click('.ko-hatalar [data-tekrar]'); await page.waitForFunction(() => LIVE && !document.querySelector('.ko-hatalar'));
    await recite(page, () => !!document.querySelector('#koTekYine'));
    await click('#koTekYine'); await page.waitForFunction(() => LIVE); await recite(page, () => !!document.querySelector('#koTekSonraki'));
    await click('#koTekSonraki'); await page.waitForFunction(() => LIVE);
    await click('#canliDur'); await page.waitForSelector('#koOkIleri');
    await page.waitForTimeout(850); await click('#koOkIleri'); await page.waitForTimeout(1200); await page.waitForFunction(() => LIVE);
    await page.waitForTimeout(850); await click('#koOkGeri'); await page.waitForTimeout(1200); await page.waitForFunction(() => LIVE);
    await click('#canliDur'); await page.waitForSelector('#canliKapat'); await click('#canliKapat');
    assert.ok(await page.locator('#canliBar').isHidden());
    await page.evaluate(() => renderScreen()); await click('#koHatalar'); await click('.ko-hatalar [data-c="temizle"]');
    assert.strictEqual(await page.evaluate(() => TAKIP_HATA.size), 0);
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('page reader mini player: controls, repeat, speed, reciter change, echo with voice detection, page turn', async () => {
    const { page, context, go, S, click, screen, errors } = await open();
    await reading(go, page, 603);
    await click('#koDinle'); await page.waitForSelector('#koMini');
    await click('#koMiniTam'); assert.ok(await page.evaluate(() => document.querySelector('#koMini').classList.contains('tam')));
    await click('#koMiniKucult'); await click('#koMiniOyna'); assert.ok(await page.evaluate(() => window.__media.last.paused));
    await click('#koMiniOyna'); assert.ok(await page.evaluate(() => !window.__media.last.paused));
    await click('#koMiniIleri'); await page.waitForFunction(() => /· 2\./.test(document.querySelector('#koMiniYer').textContent));
    await click('#koMiniGeri'); await page.waitForFunction(() => /· 1\./.test(document.querySelector('#koMiniYer').textContent));
    await click('#koMiniArti'); await click('#koMiniArti'); await click('#koMiniEksi');
    assert.strictEqual(await S('s => s.ayar.hiz'), 1.25);
    await click('#koMiniRepeat'); assert.strictEqual(await S('s => s.ayar.ayahRepeat'), 3);
    await page.evaluate(() => window.__media.last.finish()); await page.waitForFunction(() => /2\/3/.test(document.querySelector('#koMiniRepeat').textContent));
    await click('#koMiniReciter'); await page.waitForSelector('.reciter-sheet'); await click('.reciter-sheet [data-close]');
    await click('#koMiniReciter'); await click('.reciter-sheet [data-reciter]:not(.aktif)');
    assert.strictEqual(await S('s => s.ayar.recentReciters.length'), 1);
    await click('#koMiniReciter'); await page.waitForSelector('.reciter-sheet'); await page.keyboard.press('Escape'); await page.waitForSelector('.reciter-sheet', { state: 'detached' });
    await click('#koMiniEko'); await page.waitForSelector('#koMiniMik:not([hidden])');
    await click('#koMiniEko'); await click('#koMiniMik'); await page.waitForFunction(() => window.__TECVID.S().ayar.ekoMik);
    await page.evaluate(() => window.__media.last.finish()); await page.waitForFunction(() => /Şimdi sen oku/.test(document.querySelector('#koMiniKari').textContent));
    await page.waitForTimeout(3500); // the silent turn ends by itself
    await click('#koMiniMik'); assert.strictEqual(await S('s => s.ayar.ekoMik'), false);
    await click('#koMiniEko'); assert.strictEqual(await page.getAttribute('#koMiniEko', 'aria-pressed'), 'false');
    await click('#koMiniKapat'); assert.strictEqual(await page.locator('#koMini').count(), 0);
    await click('#koDinle'); await page.waitForSelector('#koMini');
    for (let i = 0; i < 4; i++) await click('#koMiniRepeat');
    await page.evaluate(() => { window.__media.autoEnd = true; });
    await click('#koMiniIleri');
    await page.waitForFunction(() => +screenStack[screenStack.length - 1][1][0] === 604, null, { timeout: 30000 });
    await page.evaluate(() => { window.__media.autoEnd = false; });
    await page.waitForSelector('#koMini'); await click('#koDinle');
    await click('#koDinle'); await page.waitForSelector('#koMini');
    await page.evaluate(() => window.__media.last.onerror()); await toast(page, /Ses çalınamadı/);
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('page reader sheet: word card, moving between ayahs, bookmarks, read, note, listen from here', async () => {
    const { page, context, go, S, click, screen, errors } = await open();
    await reading(go, page, 604);
    await click('.ko-a[data-ayet="112:2"] .kelime'); await page.waitForSelector('.ko-sheet .rs-kelime');
    await click('[data-rs="kelimeCal"]'); await click('[data-rs="ayetCal"]');
    await click('[data-rs="sonraki"]'); await page.waitForFunction(() => /3\. ayet/.test(document.querySelector('.rs-bas').textContent));
    await click('[data-rs="onceki"]'); await click('[data-rs-w="2"]'); await page.waitForSelector('.rs-kelime');
    await click('[data-km-renk]'); await page.waitForSelector('[data-km="imsil"]');
    assert.strictEqual(await S('s => JSON.stringify(s).includes("renk")'), true);
    await click('[data-km="imsil"]'); await page.waitForSelector('[data-km="imsil"]', { state: 'detached' });
    await page.keyboard.press('Escape'); assert.strictEqual(await page.locator('.ko-sheet').count(), 0);
    const sheet = async () => { await click('.ko-a[data-ayet="112:2"] + .ko-no, [data-ayet="112:2"] .ko-no'); await page.waitForSelector('.ko-sheet'); };
    await sheet(); await click('[data-km="okudum"]');
    await sheet(); await click('[data-km="not"]'); await page.waitForSelector('#notMetin'); await click('#notKapat');
    await sheet(); await click('[data-km="bdinle"]'); await page.waitForSelector('#koMini');
    assert.match(await page.textContent('#koMiniYer'), /2\. ayet/); await click('#koMiniKapat');
    await sheet(); await click('[data-km="beko"]'); await page.waitForSelector('#koMiniMik:not([hidden])'); await click('#koMiniKapat');
    await sheet(); await click('[data-km="takip"]'); await page.waitForFunction(() => LIVE); await click('#canliDur');
    await sheet(); await click('[data-km="ayet"]'); await page.waitForSelector('.ayet-ekran, .ayet-ekran-kapat, .ak-ekran'); await page.keyboard.press('Escape');
    await reading(go, page, 604);
    await sheet(); await click('[data-km="tecvid"]'); assert.match(await screen(), /^sureTecvid:112/);
    await reading(go, page, 604);
    await click('.ko-a[data-ayet="112:1"] .kelime'); await click('[data-rs="ara"]'); assert.match(await screen(), /^ayetAra/);
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('page reader settings: views, themes, goals, go to page, repeat, auto scroll, paging buttons', async () => {
    const { page, context, go, S, click, screen, errors } = await open();
    await reading(go, page, 2);
    const menu = async () => { await click('#koAyar'); await page.waitForSelector('.ko-menu'); };
    const pick = async (group, value) => { await menu(); await page.evaluate(([g, v]) => document.querySelector(`.ko-menu [data-grup="${g}"] [data-ka="${v}"]`).click(), [group, value]); };
    for (const v of ['mushaf', 'meal', 'sadecemeal', 'modern']) { await pick('gorunum', v); await page.waitForSelector(`.oku-ekran.gor-${v}`); }
    for (const [g, v] of [['renkli', '0'], ['renkli', '1'], ['durak', '1'], ['durakisik', '0'], ['ar', '1.2'], ['otokaydir', '3']]) await pick(g, v);
    assert.deepStrictEqual(await S('s => [s.ayar.arYazi, s.ayar.durakGrup, s.ayar.otoKaydir]'), [1.2, true, 3]);
    const goal = 's => [s.kuran.goalKind, s.kuran.ayetHedef, s.kuran.hedef, s.kuran.rukuHedef]';
    await menu(); await click('.ko-menu [data-goal-open]'); await page.waitForSelector('.goal-dialog');
    await click('[data-goal-kind="sayfa"]'); await click('[data-goal-size="5"]'); assert.deepStrictEqual(await S(goal), ['sayfa', 0, 5, 0]);
    await click('[data-goal-kind="ruku"]'); await click('[data-goal-size="2"]'); assert.deepStrictEqual(await S(goal), ['ruku', 0, 0, 2], 'only one goal at a time');
    await click('.goal-ok'); assert.match(await page.textContent('.ko-serit'), /Bugün \d+\/2 rükû/);
    await page.waitForSelector('#koOto'); await click('#koOto'); await page.waitForFunction(() => scrollY > 10); await click('#koOto');
    assert.match(await page.textContent('#koOto'), /Kaydır/);
    await menu(); await page.evaluate(() => { document.querySelector('#koSayfaGit').value = '50'; }); await click('#koSayfaTamam'); assert.match(await screen(), /^sayfa:50/);
    await click('#koIleri'); assert.match(await screen(), /^sayfa:51/);
    await click('[data-ko-git]'); await click('#koOkudum');
    await click('#koGitBtn'); await page.waitForSelector('.git-arka'); await click('#gpKapat');
    await menu(); await click('#koTekrarSayfa'); assert.match(await screen(), /^tekrarla:/);
    await reading(go, page, 2); await menu(); await click('#koTekrarSure'); assert.match(await screen(), /^tekrarla:2/);
    await reading(go, page, 604); await click('#koOkudum'); assert.match(await screen(), /^sayfa:604/);
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('ayah screen: previous and next across surahs, listen with repeat, speed, mark as read', async () => {
    const { page, context, go, S, click, screen, errors } = await open();
    await go('ayetKart', 112, 4); await page.waitForSelector('#akOku');
    await click('#akIleri'); await page.waitForFunction(() => screenStack[screenStack.length - 1][1][0] === 113);
    await page.waitForSelector('#akGeri'); await click('#akGeri'); await page.waitForFunction(() => screenStack[screenStack.length - 1][1][0] === 112);
    await click('#akTekrar'); await click('#akOku'); await page.evaluate(() => window.__media.last.finish());
    await page.waitForFunction(() => window.__media.played.length >= 2);
    await click('#akTekrar'); await click('#akHiz'); assert.strictEqual(await S('s => s.ayar.hiz'), 1.25);
    await click('#akOkudum'); await page.waitForFunction(() => screenStack[screenStack.length - 1][1][0] === 113);
    await click('#akGeri'); await click('#akSayfa'); assert.match(await screen(), /^sayfa:604/);
    await go('ayetKart', 114, 6); await page.waitForSelector('#akIleri'); await click('#akIleri'); await toast(page, /Hatmi bitirdin/);
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('notes and bookmarks: write, record a voice note, search, filter, edit, play, delete', async () => {
    const { page, context, go, S, click, screen, errors } = await open();
    await go('notlar'); await page.waitForSelector('.not-ara'); assert.match(await page.textContent('main'), /Henüz not/);
    await page.evaluate(() => noteDialog('ayet', '112:1'));
    await click('#notKaydet'); await toast(page, /Boş not/);
    await page.fill('#notMetin', 'tevhid notu');
    await page.evaluate(() => { window.__media.deny = true; }); await click('#notKayit'); await toast(page, /Mikrofon izni verilmedi/);
    await page.evaluate(() => { window.__media.deny = false; });
    await click('#notKayit'); await page.waitForFunction(() => /sn/.test(document.querySelector('#notSure').textContent)); await click('#notKayit');
    await page.waitForSelector('#notCal:not([hidden])'); await click('#notCal'); await click('#notKaydet'); await toast(page, /Not kaydedildi/);
    await page.waitForSelector('[data-not-duzenle]');
    await click('[data-not-cal]'); await page.waitForFunction(() => window.__media.played.some(u => u.startsWith('blob:')));
    await page.evaluate(() => { S.quran = S.quran; quranState().imler.push({ n: 113, a: 1, renk: READER_COLORS[0], t: 1 }); saveState(); noteDialog('ders', 'x'); document.querySelector('.not-pencere').remove(); renderScreen(); });
    await click('[data-not-suz="imler"]'); await page.waitForSelector('[data-not-im]'); assert.strictEqual(await page.locator('[data-not-git]').count(), 0);
    await click('[data-not-suz="notlar"]'); assert.strictEqual(await page.locator('[data-not-git]').count(), 1);
    await click('[data-not-suz="ders"]'); assert.strictEqual(await page.locator('[data-not-git]').count(), 0);
    await click('[data-not-suz="hepsi"]'); await page.fill('#notAra', 'tevhid'); await page.waitForFunction(() => !document.querySelector('[data-not-im]') && document.querySelector('[data-not-git]'));
    await page.fill('#notAra', '');
    await click('[data-not-duzenle]'); await click('#notSesSil'); await click('#notKaydet'); await page.waitForSelector('[data-not-cal]', { state: 'detached' });
    await click('[data-not-git]'); await page.waitForFunction(() => screenStack[screenStack.length - 1][0] === 'sayfa');
    await go('notlar'); await click('[data-not-im]'); await page.waitForFunction(() => screenStack[screenStack.length - 1][0] === 'sayfa');
    await go('yerImleri'); await page.waitForSelector('[data-im-sil]'); await click('[data-im-sil]'); await page.waitForSelector('[data-im-sil]', { state: 'detached' });
    assert.match(await page.textContent('main'), /Henüz yer imin yok/);
    await go('notlar'); await click('[data-not-duzenle]'); await click('#notSil'); await page.waitForSelector('[data-not-duzenle]', { state: 'detached' });
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('surah screen: listen, rule filter, repeat count, hidden words, memorise buttons and reciter choice', async () => {
    const { page, context, go, S, click, screen, errors } = await open({ ayar: Object.assign({}, STATE.ayar, { meal: true }) });
    await go('sure', 112); await page.waitForSelector('#hepsi');
    await page.evaluate(() => { window.__media.autoEnd = true; }); await click('#hepsi'); await page.waitForFunction(() => window.__media.played.length >= 4);
    await click('[data-ayet-cal="2"]'); await page.evaluate(() => { window.__media.autoEnd = false; });
    await click('#sureAyar'); await click('[data-tekrar="3"]'); assert.strictEqual(await S('s => s.ayar.tekrar'), 3);
    await page.waitForSelector('#lejantAc'); await click('#lejantAc'); assert.ok(await page.locator('#lejant').isVisible());
    await click('.kural-ara summary'); await click('.kural-ara [data-filtre]'); await page.waitForFunction(() => /ayette geçiyor/.test(document.body.innerText));
    await click('[data-filtre=""]');
    if (await page.locator('#okunusAc').count()) await click('#okunusAc');
    await click('#mealAc'); await page.waitForSelector('#sureAyar');
    await page.evaluate(() => { window.Okuma.hazir = () => true; }); await click('[data-oku="1"]');
    await reading(go, page, 604);
    await go('kariSec'); await page.waitForSelector('#kariAra');
    await page.fill('#kariAra', 'zzzz'); await page.fill('#kariAra', '');
    const other = await page.evaluate(() => { const b = document.querySelector('[data-kari]:not(.aktif)'); b.click(); return b.dataset.kari; });
    assert.strictEqual(await S('s => s.ayar.kari'), other);
    assert.deepStrictEqual(errors, []);
    await context.close();
  });
});
