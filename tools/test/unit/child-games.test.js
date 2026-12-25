// Child mode games "Ayet Treni" and "Harf Gökyüzü": order, identical ayahs, audio failure, leaving the screen, mute, narrow layout.
const { run, openPage, profile, check, assert } = require('./harness');
const fakeMedia = require('./fake-media');

const surah = () => ({ a: 0, tam: false, eklendi: 1, son: 0, kutu: 0, vade: 0 });
const open = async (state = {}, opts = {}) => {
  const p = await openPage(Object.assign({ scripts: [fakeMedia] }, opts, { storage: Object.assign({ 'tecvid-ogren.v1': Object.assign({ ayar: { sesKontrol: 'var' }, cocuk: { seviye: 'yeni', d: {}, gun: {} }, gecmis: [], ilerleme: {}, ezber: { 109: surah() } }, state) }, profile('cocuk'), opts.storage) }));
  p.tab = () => p.page.click('.alt-menu [data-sekme-git="cocukOyun"]');
  p.stars = id => p.page.evaluate(i => ((window.__TECVID.S().cocuk.d || {})[i] || {}).y || 0, id);
  p.played = () => p.page.evaluate(() => window.__media.played.length);
  return p;
};
// The wagon whose ayah reads like the wanted place; `other` picks the last such wagon instead of the first
const rightWagon = (p, other) => p.page.evaluate(o => {
  const x = SURAH(trainState.n), list = trainState.order.filter(i => !trainState.placed.includes(i) && x.ayet[i] === x.ayet[trainState.next]);
  return o ? Math.max(...list) : Math.min(...list);
}, other);
const wrongWagon = p => p.page.evaluate(() => {
  const x = SURAH(trainState.n);
  return trainState.order.find(i => !trainState.placed.includes(i) && x.ayet[i] !== x.ayet[trainState.next]);
});
const hitch = async (p, i) => { await p.page.waitForTimeout(520); await p.page.click(`.trn-wagon[data-w="${i}"] .trn-put`); };
const placedCount = p => p.page.evaluate(() => trainState.next);

run(async () => {
  await check('train: the child’s surah, wrong wagons only bounce, identical ayahs fit either place, stars are kept, no pearls', async () => {
    const p = await open();
    await p.tab(); await p.page.click('#trainStart');
    await p.page.waitForSelector('.trn-wagon');
    assert.strictEqual(await p.page.$$eval('.trn-wagon', l => l.length), 6);
    assert.strictEqual(await p.played(), 0, 'nothing plays by itself');
    assert.strictEqual(await p.page.evaluate(() => trainState.order.every((a, k) => a === k)), false, 'never starts solved');
    const texts = await p.page.evaluate(() => trainState.order.map(i => SURAH(109).ayet[i]));
    const shown = await p.page.$$eval('.trn-wagon .trn-ar', l => l.map(e => e.textContent.replace(/\s/g, '').length));
    assert.strictEqual(shown.length, texts.length);
    await p.page.click('.trn-listen >> nth=0');
    assert.strictEqual(await p.played(), 1);
    await hitch(p, await wrongWagon(p)); await hitch(p, await wrongWagon(p));
    assert.strictEqual(await placedCount(p), 0);
    assert.strictEqual(await p.page.evaluate(() => trainState.mistakes), 1, 'one mistake per place');
    assert.strictEqual(await p.page.$$eval('.trn-wagon:not(.gone)', l => l.length), 6, 'the wagon stays');
    // ayahs 3 and 5 of Al-Kafirun read the same: the fifth one goes to the third place
    await hitch(p, 0); await hitch(p, 1); await hitch(p, 4);
    assert.strictEqual(await placedCount(p), 3);
    await p.page.click('.trn-slot.full >> nth=2');
    assert.ok((await p.page.evaluate(() => window.__media.played.at(-1))).endsWith('109005.mp3'));
    for (const i of [3, 2, 5]) await hitch(p, i);
    await p.page.waitForSelector('#trnPlayAll');
    assert.strictEqual(await p.stars('train'), 2, 'one mistake is two stars from age seven');
    assert.strictEqual(await p.page.$$eval('.trn-done p', l => l.length), 6);
    await p.page.click('#trnPlayAll');
    assert.strictEqual(await p.page.getAttribute('#trnPlayAll', 'aria-pressed'), 'true');
    await p.page.click('#gameAgain'); await p.page.waitForSelector('.trn-wagon');
    assert.strictEqual(await p.page.evaluate(() => window.__media.last.paused), true, 'the played train stops');
    assert.strictEqual(await p.page.evaluate(() => localStorage.getItem('tecvid-ogren.pearls.p1')), null);
    assert.deepStrictEqual(p.errors, []);
    await p.context.close();
  });

  await check('train: a double tap hitches one wagon only; leaving stops the sound and loses no result', async () => {
    const p = await open({ ezber: { 108: surah(), 2: surah() } });
    await p.tab(); await p.page.click('#trainStart');
    assert.strictEqual(await p.page.evaluate(() => trainState.n), 108, 'a long surah is never a train');
    const first = await rightWagon(p);
    await p.page.dblclick(`.trn-wagon[data-w="${first}"] .trn-put`);
    assert.strictEqual(await placedCount(p), 1);
    assert.strictEqual(await p.page.evaluate(() => trainState.mistakes), 0);
    await p.page.click('.trn-wagon:not(.gone) .trn-listen >> nth=0');
    await p.page.click('.ust .geri');
    assert.strictEqual(await p.page.evaluate(() => window.__media.last.paused), true);
    await p.page.click('#trainStart');
    for (let k = 0; k < 3; k++) await hitch(p, await rightWagon(p));
    await p.page.click('.ust .geri');   // before the celebration is drawn
    await p.page.waitForTimeout(1200);
    assert.strictEqual(await p.page.$('#gameAgain'), null);
    assert.strictEqual(await p.stars('train'), 3);
    assert.strictEqual((await p.page.textContent('.dv-game.train .dv-best')).trim(), '★★★');
    assert.deepStrictEqual(p.errors, []);
    await p.context.close();
  });

  await check('train: without a surah of their own a built-in one is used; a sound that cannot load says so and offers a way on', async () => {
    const p = await open({ ezber: {} });
    await p.tab(); await p.page.click('#trainStart');
    assert.ok([108, 112, 110, 113].includes(await p.page.evaluate(() => trainState.n)));
    await p.page.evaluate(() => { window.__media.fail = true; });
    await p.page.click('.trn-listen >> nth=0');
    await p.page.waitForSelector('.trn-offline:not([hidden])');
    await p.page.evaluate(() => { window.__media.fail = false; });
    const before = await p.played();
    await p.page.click('#trnRetry');
    assert.strictEqual(await p.played(), before + 1);
    assert.strictEqual(await p.page.isVisible('.trn-offline'), false);
    await p.page.evaluate(() => { window.__media.fail = true; });
    await p.page.click('.trn-listen >> nth=1');
    await p.page.click('.trn-offline [data-git="geri"]');
    await p.page.waitForSelector('#trainStart');
    assert.deepStrictEqual(p.errors, []);
    await p.context.close();
  });

  await check('train: a child’s surah that cannot be downloaded is replaced by a built-in one', async () => {
    const p = await open({ ezber: { 103: surah() } }, { routes: [['**/kuran/103.json', r => r.abort()]] });
    await p.tab(); await p.page.click('#trainStart');
    await p.page.waitForSelector('.trn-wagon');
    assert.ok([108, 112, 110, 113].includes(await p.page.evaluate(() => trainState.n)));
    assert.deepStrictEqual(p.errors, []);
    await p.context.close();
  });

  await check('sky: four rounds cover the alphabet in order, a wrong letter stays, a hint follows, stars are kept', async () => {
    const p = await open({ ayar: { sesKontrol: 'var' } });
    await p.tab(); await p.page.click('#skyStart');
    const seen = [];
    for (let round = 0; round < 4; round++) {
      const letters = await p.page.evaluate(r => skyLetters(r), round);
      assert.strictEqual(letters.length, 7);
      seen.push(...letters);
      if (!round) {
        await p.page.click('#skyListen');
        for (let n = 0; n < 2; n++) await p.page.click(`[data-sky="${letters[3]}"]`, { force: true });
        assert.strictEqual(await p.page.$$eval('.sky-letter.hint', l => l.map(b => b.dataset.sky).join()), letters[0]);
        assert.strictEqual(await p.page.$$eval('.sky-letter:not(.gone)', l => l.length), 7, 'the letter stays');
      }
      for (const h of letters) await p.page.click(`[data-sky="${h}"]`, { force: true });
      assert.strictEqual(await p.page.$$eval('.sky-lit', l => l.length), 7);
      await p.page.click('#skyNext');
    }
    assert.strictEqual(seen.join(''), 'ابتثجحخدذرزسشصضطظعغفقكلمنوهي');
    await p.page.waitForSelector('#gameAgain');
    assert.strictEqual(await p.stars('sky'), 3);
    assert.strictEqual(await p.page.evaluate(() => localStorage.getItem('tecvid-ogren.pearls.p1')), null);
    await p.page.click('#gameAgain');
    assert.strictEqual(await p.page.textContent('.dv-count'), 'Tur 1 / 4');
    assert.deepStrictEqual(p.errors, []);
    await p.context.close();
  });

  await check('sky: muted, a tapped letter is silent', async () => {
    const p = await open({ ayar: { sessiz: true, sesKontrol: 'var' } });
    await p.tab(); await p.page.click('#skyStart');
    await p.page.click('[data-sky="ا"]');
    await p.page.waitForTimeout(400);
    assert.strictEqual(await p.page.evaluate(() => window.__media.played.length + window.__media.spoken.length), 0);
    assert.deepStrictEqual(p.errors, []);
    await p.context.close();
  });

  await check('sound: a hitch stops what plays, the whole train uses the fallback reciter, a new letter cuts the spoken name', async () => {
    const p = await open({ ayar: { sesKontrol: 'var', kari: 'alafasy' }, ezber: { 108: surah() } });
    await p.tab(); await p.page.click('#trainStart');
    const first = await rightWagon(p);
    await p.page.click(`.trn-wagon[data-w="${first}"] .trn-listen`);
    await hitch(p, first);
    assert.strictEqual(await p.page.evaluate(() => window.__media.last.paused), true);
    assert.strictEqual(await p.page.$$eval('.caliyor', l => l.length), 0);
    for (let k = 1; k < 3; k++) await hitch(p, await rightWagon(p));
    await p.page.waitForSelector('#trnPlayAll');
    await p.page.evaluate(() => {
      const play = window.Audio.prototype.play;
      window.Audio.prototype.play = function () { window.__media.fail = this.src.includes('Alafasy'); return play.call(this); };
    });
    await p.page.click('#trnPlayAll');
    await p.page.waitForFunction(() => window.__media.played.at(-1).includes('Husary_Muallim_128kbps/108001'));
    await p.page.waitForTimeout(100);
    assert.strictEqual(await p.page.getAttribute('#trnPlayAll', 'aria-pressed'), 'true', 'still playing');
    await p.page.evaluate(() => window.__media.last.finish());
    await p.page.waitForFunction(() => window.__media.played.at(-1).includes('Husary_Muallim_128kbps/108002'));
    // Sky without a recording that can play or an Arabic voice: the Turkish name is spoken and must not swallow the next one
    await p.page.click('.ust .geri'); await p.page.click('#skyStart');
    await p.page.evaluate(() => {
      window.HarfSes.var = () => false; window.HarfSes.playClip = async () => false; window.muezzinTtsAvailable = () => false;
      window.speechSynthesis.speak = u => window.__media.spoken.push(u.text);   // never ends
      window.__media.spoken.length = 0;
    });
    await p.page.click('[data-sky="ا"]'); await p.page.click('[data-sky="ب"]');
    await p.page.waitForFunction(() => window.__media.spoken.length === 2);
    assert.deepStrictEqual(p.errors, []);
    await p.context.close();
  });

  await check('layout: 320px, large text and dark theme keep every target at 44px without sideways scrolling', async () => {
    const p = await open({ ayar: { sesKontrol: 'var', yazi: 1.3, arYazi: 1.3, tema: 'koyu' }, ezber: { 1: surah() } }, { context: { viewport: { width: 320, height: 640 } } });
    const measure = sel => p.page.evaluate(s => ({
      wide: document.documentElement.scrollWidth - window.innerWidth,
      small: [...document.querySelectorAll(s)].filter(e => e.offsetParent).filter(e => { const r = e.getBoundingClientRect(); return r.width < 44 || r.height < 44; }).map(e => e.className)
    }), sel);
    await p.tab();
    assert.deepStrictEqual(await measure('.dv-play'), { wide: 0, small: [] });
    await p.page.click('#trainStart');
    assert.strictEqual(await p.page.$$eval('.trn-wagon', l => l.length), 7);
    assert.deepStrictEqual(await measure('main button'), { wide: 0, small: [] });
    await p.page.evaluate(() => window.scrollTo(0, 400));
    assert.ok(await p.page.evaluate(() => document.querySelector('.trn-top').getBoundingClientRect().top >= document.querySelector('.ust').getBoundingClientRect().bottom - .5), 'the train stays below the header');
    await p.page.click('.ust .geri'); await p.page.click('#skyStart');
    assert.deepStrictEqual(await measure('main button'), { wide: 0, small: [] });
    assert.deepStrictEqual(p.errors, []);
    await p.context.close();
  });
});
