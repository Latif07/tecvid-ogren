// Child mode games "Ayet Treni", "Harf Gökyüzü", "Harf Bahçesi", "İkiz Harfler", "Kelime Köprüsü" and "Âyet Avcısı": order, identical ayahs, audio failure, leaving the screen, mute, narrow layout.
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
// The children's voice is fetched first, so a sound starts a moment after the tap
const playedAtLeast = (p, n) => p.page.waitForFunction(x => window.__media.played.length >= x, n);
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
    await p.page.click('.trn-listen >> nth=0'); await playedAtLeast(p, 1);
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
    await p.page.click('#trnRetry'); await playedAtLeast(p, before + 1);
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

  await check('garden: a young child matches three pairs; a wrong pair turns back, each pair opens a flower, stars are kept', async () => {
    const p = await open({ cocuk: { seviye: 'yeni', d: {}, gun: {} } }, { storage: profile('kucuk') });
    await p.tab(); await p.page.click('#gardenStart');
    assert.strictEqual(await p.page.$$eval('.gb-card', l => l.length), 6);
    assert.strictEqual(await p.page.$$eval('.gb-card .ar', l => l.length), 0, 'all face down');
    assert.strictEqual(await p.played(), 0, 'nothing plays by itself');
    const cards = await p.page.evaluate(() => gardenState.cards.map(c => c.h));
    const card = i => p.page.click(`[data-card="${i}"]`);
    await card(0);
    assert.strictEqual(await p.page.textContent('[data-card="0"] .ar'), cards[0]);
    await p.page.waitForFunction(() => window.__media.played.length === 1);
    const other = cards.findIndex(h => h !== cards[0]);
    await card(other);
    await card(cards.findIndex((h, i) => i && i !== other));   // a third card waits
    assert.strictEqual(await p.page.$$eval('.gb-card.up', l => l.length), 2);
    await p.page.waitForFunction(() => !document.querySelector('.gb-card.up'));
    for (const h of new Set(cards)) for (const i of cards.flatMap((c, i) => c === h ? [i] : [])) await card(i);
    assert.strictEqual(await p.page.$$eval('.gb-bed svg.bloom', l => l.length), 3);
    await p.page.waitForSelector('#gameAgain');
    assert.strictEqual(await p.stars('garden'), 3);
    assert.strictEqual(await p.page.evaluate(() => localStorage.getItem('tecvid-ogren.pearls.p1')), null);
    await p.page.click('#gameAgain');
    assert.strictEqual(await p.page.$$eval('.gb-card.up', l => l.length), 0);
    assert.deepStrictEqual(p.errors, []);
    await p.context.close();
  });

  await check('garden: an older child pairs initial and medial forms; muted is silent; leaving keeps the board', async () => {
    const p = await open({ ayar: { sessiz: true, sesKontrol: 'var' } });
    await p.tab(); await p.page.click('#gardenStart');
    const cards = await p.page.evaluate(() => gardenState.cards);
    assert.strictEqual(cards.length, 12);
    assert.strictEqual(new Set(cards.map(c => c.h)).size, 6);
    assert.ok(cards.every(c => !'ادذرزو'.includes(c.h)), 'only letters that join on both sides');
    const at = (h, form) => cards.findIndex(c => c.h === h && c.form === form), h = cards[0].h;
    await p.page.click(`[data-card="${at(h, 'initial')}"]`);
    assert.strictEqual(await p.page.textContent(`[data-card="${at(h, 'initial')}"] .ar`), h + '\u0640');
    await p.page.click(`[data-card="${at(h, 'medial')}"]`);
    assert.strictEqual(await p.page.textContent(`[data-card="${at(h, 'medial')}"] .ar`), '\u0640' + h + '\u0640');
    await p.page.waitForTimeout(400);
    assert.strictEqual(await p.played() + await p.page.evaluate(() => window.__media.spoken.length), 0);
    const rest = [...new Set(cards.map(c => c.h))].filter(x => x !== h);
    await p.page.click(`[data-card="${at(rest[0], 'initial')}"]`); await p.page.click(`[data-card="${at(rest[1], 'initial')}"]`);
    await p.page.click('.ust .geri'); await p.page.evaluate(() => navigateTo('letterGarden'));
    assert.strictEqual(await p.page.$$eval('.gb-card.up', l => l.length), 2, 'the found pair stays, the wrong one is turned back');
    for (const x of rest) for (const form of ['initial', 'medial']) await p.page.click(`[data-card="${at(x, form)}"]`);
    await p.page.click('.ust .geri');   // before the celebration is drawn
    await p.page.waitForTimeout(1300);
    assert.strictEqual(await p.page.$('#gameAgain'), null);
    assert.strictEqual(await p.stars('garden'), 3);
    assert.deepStrictEqual(p.errors, []);
    await p.context.close();
  });

  await check('twins: every family once, a wrong twin only fades, the right one rises, stars are kept', async () => {
    const p = await open();
    await p.tab(); await p.page.click('#twinStart');
    const list = await p.page.evaluate(() => twinState.list);
    assert.strictEqual(list.length, 9);
    assert.deepStrictEqual(list.map(q => q.options.join('')).sort(), ['بتث', 'جحخ', 'دذ', 'رز', 'سش', 'صض', 'طظ', 'عغ', 'فق'].sort());
    assert.ok(list.every(q => q.options.includes(q.target)));
    await p.page.waitForFunction(() => window.__media.played.length === 1);
    assert.ok((await p.page.evaluate(() => window.__media.played[0])).endsWith('harf/h-' + list[0].target.codePointAt(0).toString(16).padStart(4, '0') + '.mp3'));
    const wrong = list[0].options.find(h => h !== list[0].target);
    await p.page.click(`[data-twin="${wrong}"]`);
    assert.strictEqual(await p.page.$$eval('.tw-pick', l => l.length), list[0].options.length, 'the letter stays');
    assert.ok(await p.page.isDisabled(`[data-twin="${wrong}"]`));
    for (let k = 0; k < list.length; k++) {
      await p.page.waitForFunction(n => twinState.done || (twinState.i === n && !document.querySelector('.tw-pick.right')), k);
      await p.page.click(`[data-twin="${list[k].target}"]`);
    }
    await p.page.waitForSelector('#gameAgain');
    assert.strictEqual(await p.stars('twins'), 2);
    assert.strictEqual(await p.page.evaluate(() => localStorage.getItem('tecvid-ogren.pearls.p1')), null);
    await p.page.click('#gameAgain');
    assert.strictEqual(await p.page.textContent('.dv-count'), 'Soru 1 / 9');
    assert.deepStrictEqual(p.errors, []);
    await p.context.close();
  });

  await check('twins: a young child gets five rounds; muted is silent until asked; leaving does not move on', async () => {
    const p = await open({ ayar: { sessiz: true, sesKontrol: 'var' } }, { storage: profile('kucuk') });
    await p.tab(); await p.page.click('#twinStart');
    assert.strictEqual(await p.page.evaluate(() => twinState.list.length), 5);
    await p.page.waitForTimeout(500);
    assert.strictEqual(await p.played(), 0);
    await p.page.click('#twinListen');
    await p.page.waitForFunction(() => window.__media.played.length === 1);
    await p.page.click(`[data-twin="${await p.page.evaluate(() => twinState.list[0].target)}"]`);
    await p.page.click('.ust .geri');
    await p.page.waitForTimeout(1300);
    assert.strictEqual(await p.page.evaluate(() => twinState.i), 0);
    assert.ok(await p.page.$('#twinStart'));
    assert.deepStrictEqual(p.errors, []);
    await p.context.close();
  });

  await check('bridge: letters laid in order make the word, which is then shown unchanged and said by the reciter', async () => {
    const p = await open({ ezber: { 105: surah() } });
    await p.tab(); await p.page.click('#bridgeStart');
    const list = await p.page.evaluate(() => bridgeState.list);
    assert.strictEqual(list.length, 5);
    assert.ok(list.every(w => w.n === 105 && w.pool.join('') !== w.letters && [...w.pool].sort().join('') === [...w.letters].sort().join('')), 'own surah first, never starts solved');
    assert.strictEqual(await p.played(), 0);
    const tile = async h => p.page.click(`.br-tile:not(.gone)[aria-label="${await p.page.evaluate(x => CHILD_MODE.ui.letterName(x), h)}"] >> nth=0`);
    for (let k = 0; k < list.length; k++) {
      const w = list[k], letters = [...w.letters];
      if (!k) {
        const wrong = letters.find(h => h !== letters[0]);
        await tile(wrong); await tile(wrong);
        assert.strictEqual(await p.page.$$eval('.br-plank.laid', l => l.length), 0);
        assert.strictEqual(await p.page.$$eval('.br-tile.hint', l => l.length), 1);
        assert.strictEqual(await p.page.evaluate(() => bridgeState.mistakes), 1);
      }
      assert.strictEqual(await p.page.isVisible('.br-word'), false);
      for (const h of letters) await tile(h);
      const expected = await p.page.evaluate(x => { const a = SURAH(x.n).ayet[x.ai].split(' '), o = a.slice(0, x.wi).join(' ').length + (x.wi ? 1 : 0), d = document.createElement('p'); d.innerHTML = wordHTML(x.n + ':' + (x.ai + 1), a[x.wi], o); return d.textContent; }, w);
      assert.strictEqual(await p.page.textContent('.br-word p'), expected);
      const url = await p.page.evaluate(x => wordUrl(x.n + ':' + (x.ai + 1), x.wi + 1), w);
      await p.page.waitForFunction(u => window.__media.played.at(-1) === u, url);
      await p.page.click('#brNext');
    }
    await p.page.waitForSelector('#gameAgain');
    assert.strictEqual(await p.stars('bridge'), 2);
    assert.strictEqual(await p.page.$$eval('.br-again', l => l.length), 5);
    assert.strictEqual(await p.page.evaluate(() => localStorage.getItem('tecvid-ogren.pearls.p1')), null);
    assert.deepStrictEqual(p.errors, []);
    await p.context.close();
  });

  await check('bridge: a young child gets three short words; no sound offers a retry; a surah that cannot load is replaced', async () => {
    const p = await open({ ayar: { sessiz: true, sesKontrol: 'var' }, ezber: { 103: surah() } }, { storage: profile('kucuk'), routes: [['**/kuran/103.json', r => r.abort()]] });
    await p.tab(); await p.page.click('#bridgeStart');
    await p.page.waitForSelector('.br-tile');
    const list = await p.page.evaluate(() => bridgeState.list);
    assert.ok([108, 112, 110, 113].includes(await p.page.evaluate(() => bridgeState.n)));
    assert.strictEqual(list.length, 3);
    assert.ok(list.every(w => w.letters.length <= 4));
    for (let k = 0; k < [...list[0].letters].length; k++) await p.page.click(`[data-tile="${await p.page.evaluate(() => { const w = bridgeState.list[0]; return w.pool.findIndex((h, i) => h === [...w.letters][bridgeState.next] && !document.querySelector(`[data-tile="${i}"]`).classList.contains('gone')); })}"]`);
    await p.page.waitForTimeout(300);
    assert.strictEqual(await p.played(), 0, 'muted: nothing plays by itself');
    await p.page.evaluate(() => { window.__media.fail = true; });
    await p.page.click('#brListen');
    await p.page.waitForSelector('.trn-offline:not([hidden])');
    assert.ok(await p.page.isVisible('#brNext'), 'the game goes on without sound');
    await p.page.evaluate(() => { window.__media.fail = false; });
    await p.page.click('#brRetry');
    assert.strictEqual(await p.played(), 2);
    assert.strictEqual(await p.page.isVisible('.trn-offline'), false);
    assert.deepStrictEqual(p.errors, []);
    await p.context.close();
  });

  await check('hunt: the reciter’s word is found in the child’s surah, the text is unchanged, a hint follows, stars are kept', async () => {
    const p = await open({ ezber: { 109: surah() } });
    await p.tab(); await p.page.click('#huntStart');
    const list = await p.page.evaluate(() => huntState.list);
    assert.strictEqual(list.length, 5);
    assert.strictEqual(new Set(list.map(q => q.key)).size, 5);
    const [shown, expected] = await p.page.evaluate(() => [
      [...document.querySelectorAll('.ah-word')].map(b => b.textContent),
      SURAH(109).ayet.flatMap((a, ai) => a.split(' ').map((w, wi) => { const d = document.createElement('p'); d.innerHTML = ayahWordHTML(109, ai, wi); return d.textContent; }))]);
    assert.deepStrictEqual(shown, expected);
    assert.ok(await p.page.$eval('.ah-word .trn-ar', e => getComputedStyle(e).fontFamily.includes('Mushaf')), 'the Qur’an font, so no sign is missing');
    for (let k = 0; k < list.length; k++) {
      const q = list[k], url = await p.page.evaluate(x => wordUrl('109:' + (x.ai + 1), x.wi + 1), q);
      await p.page.waitForFunction(n => huntState.i === n && !document.querySelector('.ah-word.right'), k);
      await p.page.waitForFunction(u => window.__media.played.at(-1) === u, url);
      if (!k) {
        const wrong = `.ah-word:not([data-key="${q.key}"]) >> nth=0`;
        await p.page.click(wrong); await p.page.click(wrong);
        assert.strictEqual(await p.page.getAttribute('.ah-word.hint', 'data-hunt'), q.ai + ':' + q.wi);
        assert.strictEqual(await p.page.evaluate(() => huntState.mistakes), 1);
      }
      await p.page.click(`.ah-word[data-key="${q.key}"] >> nth=0`);
    }
    await p.page.click('.ust .geri');   // before the celebration is drawn
    await p.page.waitForTimeout(1400);
    assert.strictEqual(await p.page.$('#gameAgain'), null);
    assert.strictEqual(await p.stars('hunt'), 2);
    assert.strictEqual(await p.page.evaluate(() => localStorage.getItem('tecvid-ogren.pearls.p1')), null);
    assert.deepStrictEqual(p.errors, []);
    await p.context.close();
  });

  await check('hunt: a young child gets three words; no sound offers a retry; a surah that cannot load is replaced', async () => {
    const p = await open({ ayar: { sessiz: true, sesKontrol: 'var' }, ezber: { 103: surah() } }, { storage: profile('kucuk'), routes: [['**/kuran/103.json', r => r.abort()]] });
    await p.tab(); await p.page.click('#huntStart');
    await p.page.waitForSelector('.ah-word');
    assert.ok([108, 112, 110, 113].includes(await p.page.evaluate(() => huntState.n)));
    assert.strictEqual(await p.page.evaluate(() => huntState.list.length), 3);
    await p.page.waitForTimeout(500);
    assert.strictEqual(await p.played(), 0, 'muted: nothing plays by itself');
    await p.page.evaluate(() => { window.__media.fail = true; });
    await p.page.click('#huntListen');
    await p.page.waitForSelector('.trn-offline:not([hidden])');
    await p.page.evaluate(() => { window.__media.fail = false; });
    await p.page.click('#huntRetry');
    assert.strictEqual(await p.played(), 2);
    assert.strictEqual(await p.page.isVisible('.trn-offline'), false);
    await p.page.click('.ust .geri');
    assert.strictEqual(await p.page.evaluate(() => window.__media.last.paused), true);
    assert.deepStrictEqual(p.errors, []);
    await p.context.close();
  });

  await check('hunt: a word written differently next to its neighbours is one word, and is asked once', async () => {
    const p = await open({ ezber: { 112: surah() } });
    const keys = await p.page.evaluate(async () => {
      for (const n of [106, 109, 112, 114]) await loadSurah(n);
      const word = (n, a, w) => { const l = SURAH(n).ayet[a - 1].split(' '); return l[w < 0 ? l.length + w : w]; };
      const bare = s => s.replace(/\p{M}/gu, '');
      const all = (n, like) => [...new Set(SURAH(n).ayet.join(' ').split(' ').filter(w => bare(w) === bare(like)))];
      return {
        ahad: [word(112, 1, -1), word(112, 4, -1)], min: all(106, word(106, 4, 2)),
        ma: all(109, word(109, 2, 2)), mina: all(114, word(114, 6, 0))
      };
    });
    const same = l => p.page.evaluate(x => [new Set(x).size, new Set(x.map(huntKey)).size], l);
    assert.deepStrictEqual(await same(keys.ahad), [2, 1]);
    assert.deepStrictEqual(await same(keys.min), [2, 1]);
    assert.deepStrictEqual(await same(keys.ma), [3, 1]);
    assert.deepStrictEqual(await same(keys.mina), [2, 2], 'a vowel the word is read with keeps it apart');
    await p.tab(); await p.page.click('#huntStart');
    assert.ok(await p.page.evaluate(() => { for (let k = 0; k < 40; k++) { const l = huntRounds(112).map(q => q.key); if (new Set(l).size !== l.length) return false; } return true; }));
    // Ask for the word of the first ayah and tap its other spelling in the last one
    const [a, b] = await p.page.evaluate(() => [0, 3].map(ai => ai + ':' + (SURAH(112).ayet[ai].split(' ').length - 1)));
    await p.page.evaluate(x => { const [ai, wi] = x.split(':').map(Number); huntState.list[0] = { ai, wi, key: huntKey(SURAH(112).ayet[ai].split(' ')[wi]) }; renderScreen(); }, a);
    assert.strictEqual(await p.page.textContent(`[data-hunt="${b}"]`), await p.page.evaluate(x => { const [ai, wi] = x.split(':').map(Number), d = document.createElement('p'); d.innerHTML = ayahWordHTML(112, ai, wi); return d.textContent; }, b), 'shown unchanged');
    await p.page.click(`[data-hunt="${b}"]`);
    assert.strictEqual(await p.page.$$eval('.ah-word.right', l => l.length), 1);
    assert.strictEqual(await p.page.evaluate(() => huntState.mistakes), 0);
    assert.deepStrictEqual(p.errors, []);
    await p.context.close();
  });

  await check('diver and twins: the last right tap keeps the stars even when the child leaves at once', async () => {
    const p = await open();
    await p.tab();
    for (const [start, state, attr, id] of [['#dvStart', 'diverState', 'dv', 'diver'], ['#twinStart', 'twinState', 'twin', 'twins']]) {
      await p.page.click(start);
      await p.page.evaluate(s => { eval(s).i = eval(s).list.length - 1; renderScreen(); }, state);
      await p.page.click(`[data-${attr}="${await p.page.evaluate(s => eval(s).list.at(-1).target, state)}"]`, { force: true });   // the bubbles float
      assert.strictEqual(await p.page.evaluate(s => eval(s).done, state), true);
      assert.strictEqual(await p.stars(id), 3);
      await p.page.click('.ust .geri');
      await p.page.waitForTimeout(1500);
      assert.ok(await p.page.$(start));
      assert.strictEqual(await p.stars(id), 3);
    }
    assert.deepStrictEqual(p.errors, []);
    await p.context.close();
  });

  await check('sound: a letter recording cut off by another sound counts as played and is not started again', async () => {
    const p = await open();
    const result = await p.page.evaluate(async () => {
      await HarfSes.kaydet('h:ب', new Blob([new Uint8Array([1, 2, 3])], { type: 'audio/webm' }));
      const play = window.Audio.prototype.play;
      window.Audio.prototype.play = function () { play.call(this); return Promise.reject(new DOMException('cut', 'AbortError')); };
      const cal = await HarfSes.cal('h:ب');
      const before = window.__media.played.length, how = await playLetterSound('ب', null, true);
      return { cal, how, plays: window.__media.played.length - before, spoken: window.__media.spoken.length };
    });
    assert.deepStrictEqual(result, { cal: true, how: 'hoca', plays: 1, spoken: 0 });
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
    // Sky: a letter is its recording; when that cannot play nothing is spoken and the next letter still plays
    await p.page.click('.ust .geri'); await p.page.click('#skyStart');
    await p.page.evaluate(() => {
      window.__clips = []; window.HarfSes.var = () => false; window.HarfSes.playClip = async url => { window.__clips.push(url); return false; };
      window.__media.spoken.length = 0;
    });
    await p.page.click('[data-sky="ا"]'); await p.page.click('[data-sky="ب"]');
    await p.page.waitForFunction(() => window.__clips.length === 2);
    await p.page.waitForTimeout(300);
    assert.deepStrictEqual(await p.page.evaluate(() => [window.__clips, window.__media.spoken]), [['harf/h-0627.mp3', 'harf/h-0628.mp3'], []]);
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
    await p.page.click('.ust .geri'); await p.page.click('#gardenStart');
    assert.deepStrictEqual(await measure('main button'), { wide: 0, small: [] });
    await p.page.click('.ust .geri'); await p.page.click('#twinStart');
    assert.deepStrictEqual(await measure('main button'), { wide: 0, small: [] });
    await p.page.click('.ust .geri'); await p.page.click('#bridgeStart');
    assert.deepStrictEqual(await measure('main button'), { wide: 0, small: [] });
    await p.page.click('.ust .geri'); await p.page.click('#huntStart');
    assert.deepStrictEqual(await measure('main button'), { wide: 0, small: [] });
    assert.deepStrictEqual(p.errors, []);
    await p.context.close();
  });
});
