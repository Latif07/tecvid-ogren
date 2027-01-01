// Child mode: "Büyüğüme Okuyorum" (steps, parent approval, pearl rule, chest, reward), its device-only data, and the İnci Dalgıcı game.
const { run, openPage, profile, check, assert } = require('./harness');
const fakeMedia = require('./fake-media');

const fast = () => { const st = window.setTimeout; window.setTimeout = (fn, ms, ...a) => st(fn, ms > 150 && ms < 5000 ? ms / 10 : ms, ...a); };
const pinHash = p => { let h = 5381; for (const c of 'hk:' + p) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0; return h.toString(36); };
const KEY = 'tecvid-ogren.pearls.p1';
const surah = () => ({ a: 0, tam: false, eklendi: 1, son: 0, kutu: 0, vade: 0 });

const open = async (state = {}, opts = {}) => {
  const p = await openPage(Object.assign({ scripts: [fakeMedia, fast] }, opts, { storage: Object.assign({ 'tecvid-ogren.pin': pinHash('1234'), 'tecvid-ogren.v1': Object.assign({ ayar: { sesKontrol: 'var' }, cocuk: { seviye: 'yeni', d: {}, gun: {} }, gecmis: [], ilerleme: {}, ezber: { 108: surah() } }, state) }, profile('cocuk'), opts.storage) }));
  p.go = (name, ...a) => p.page.evaluate(([n, x]) => window.__TECVID.git(n, ...x), [name, a]);
  p.pearls = () => p.page.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), KEY);
  p.pin = async () => { await p.page.fill('.modal.kilit #kilitCevap', '1234').catch(() => { }); await p.page.waitForSelector('.modal.kilit', { state: 'detached' }); };
  p.toRecite = async () => { await p.go('reciteToElder', 108); await p.page.click('[data-bo-step="3"]'); await p.page.waitForSelector('#boApprove'); };
  p.approve = async () => { await p.page.click('#boApprove'); await p.page.waitForSelector('.modal.kilit'); await p.pin(); };
  return p;
};
const have = (p) => p.page.textContent('#pearlChest .bo-chest-text b');

run(async () => {
  await check('tabs and entry: the child has an Oyunlar tab; the recite entry appears only with a short surah', async () => {
    const p = await open({ ezber: { 2: surah() } });
    await p.page.click('.alt-menu [data-sekme-git="cocukSure"]');
    assert.deepStrictEqual(await p.page.$$eval('.alt-menu button', l => l.map(b => b.dataset.sekmeGit)), ['cocuk', 'cocukSure', 'cocukOyun', 'cocukIlerleme']);
    assert.strictEqual(await p.page.$('#boEntry'), null, 'Bakara is not a short surah');
    assert.strictEqual(await p.page.$('#pearlChest'), null);
    await p.go('reciteToElder');
    assert.strictEqual(await p.page.$('[data-bo-surah]'), null);
    assert.deepStrictEqual(p.errors, []);
    await p.context.close();
  });

  await check('steps: listen, repeat, hide half, recite all hidden with a hint; no pearls on the way', async () => {
    const p = await open({ ezber: { 108: surah(), 112: surah() } });
    await p.go('cocukSure'); await p.page.click('#boEntry'); await p.page.click('[data-bo-surah="108"]');
    await p.page.waitForSelector('.bo-ayah');
    assert.strictEqual(await p.page.$$eval('.bo-ayah', l => l.length), 3);
    assert.strictEqual(await p.page.$$eval('.bo-words .gizli', l => l.length), 0);
    await p.page.click('#boPlayAll');
    assert.strictEqual(await p.page.getAttribute('#boPlayAll', 'aria-pressed'), 'true');
    await p.page.click('#boNext'); await p.page.click('.bo-play >> nth=0');
    await p.page.click('#boNext');
    const half = await p.page.$$eval('.bo-words .gizli', l => l.length);
    assert.ok(half > 0);
    await p.page.click('.bo-words .gizli >> nth=0');
    assert.strictEqual(await p.page.$$eval('.bo-words .gizli', l => l.length), half - 1);
    await p.page.click('#boNext');
    const all = await p.page.$$eval('.bo-words .kelime', l => l.length);
    assert.strictEqual(await p.page.$$eval('.bo-words .gizli', l => l.length), all);
    assert.strictEqual(await p.page.$('.bo-play'), null, 'no listening while reciting');
    await p.page.click('.bo-words .gizli >> nth=0');
    assert.strictEqual(await p.page.$$eval('.bo-words .gizli', l => l.length), all, 'tapping does not reveal while reciting');
    for (let i = 0; i < all; i++) await p.page.click('#boHint');
    assert.strictEqual(await p.page.$$eval('.bo-words .gizli', l => l.length), 0);
    assert.strictEqual(await p.page.isDisabled('#boHint'), true);
    assert.strictEqual(await p.pearls(), null);
    assert.deepStrictEqual(p.errors, []);
    await p.context.close();
  });

  await check('repeat: 3 (default) or 5 times for one ayah and for all, with a counter and a stop, on the listen and repeat steps only', async () => {
    const p = await open();
    await p.go('reciteToElder', 108); await p.page.waitForSelector('.bo-ayah');
    const files = () => p.page.evaluate(() => window.__media.played.map(u => u.split('/').pop()));
    const playAll = async selector => {
      await p.page.evaluate(() => { window.__media.played.length = 0; window.__media.autoEnd = true; });
      await p.page.click(selector); await p.page.waitForSelector('#boNow', { state: 'visible' });
      await p.page.waitForSelector('#boNow', { state: 'hidden', timeout: 30000 });
      return files();
    };
    const times = (n, a) => Array(n).fill(`10800${a}.mp3`);
    assert.strictEqual(await p.page.getAttribute('[data-bo-times="3"]', 'aria-pressed'), 'true');
    assert.deepStrictEqual(await playAll('.bo-play >> nth=1'), times(3, 2));
    assert.deepStrictEqual(await playAll('#boPlayAll'), ['001001.mp3', ...times(3, 1), ...times(3, 2), ...times(3, 3)]);
    await p.page.click('[data-bo-times="5"]');
    assert.deepStrictEqual(await playAll('#boPlayAll'), ['001001.mp3', ...times(5, 1), ...times(5, 2), ...times(5, 3)]);
    await p.page.click('#boNext');   // repeat step
    assert.deepStrictEqual(await playAll('.bo-play >> nth=0'), times(5, 1));
    // counter and stop
    await p.page.evaluate(() => { window.__media.autoEnd = false; window.__media.played.length = 0; });
    await p.page.click('.bo-play >> nth=0');
    assert.match(await p.page.textContent('#boCount'), /1\. ayet · 1\/5/);
    await p.page.evaluate(() => window.__media.last.finish());
    await p.page.waitForFunction(() => /2\/5/.test(document.querySelector('#boCount').textContent));
    await p.page.click('#boStop');
    assert.strictEqual(await p.page.isVisible('#boNow'), false);
    await p.page.waitForTimeout(200);
    assert.strictEqual((await files()).length, 2, 'nothing more plays after stop');
    // a redraw while playing (cloud sync) stops the audio instead of leaving it without a counter and Stop
    await p.page.evaluate(() => { window.__media.played.length = 0; });
    await p.page.click('.bo-play >> nth=0'); await p.page.evaluate(() => renderScreen());
    assert.strictEqual(await p.page.evaluate(() => window.__media.last.paused), true);
    assert.strictEqual(await p.page.isVisible('#boNow'), false);
    // the playing ayah is never behind the sticky counter, also on a small phone
    await p.page.setViewportSize({ width: 320, height: 480 });
    await p.page.click('.bo-play >> nth=2');
    await p.page.waitForFunction(() => { const row = document.querySelector('.bo-ayah.playing'), bar = document.querySelector('#boNow'); return row.getBoundingClientRect().bottom <= bar.getBoundingClientRect().top + 1; });
    await p.page.click('#boStop');
    await p.page.click('#boNext');
    assert.strictEqual(await p.page.$('[data-bo-times]'), null, 'no repeat choice while words are hidden');
    assert.deepStrictEqual(p.errors, []);
    await p.context.close();
  });

  await check('approval: behind the parent lock every time; one pearl per ayah per day; the synced state is untouched', async () => {
    const p = await open();
    await p.toRecite();
    await p.page.click('#boApprove'); await p.page.waitForSelector('.modal.kilit'); await p.page.click('#kilitVazgec');
    assert.strictEqual(await p.pearls(), null, 'cancel gives nothing');
    await p.page.click('#boApprove'); await p.page.fill('.modal.kilit #kilitCevap', '9999');
    await p.page.waitForSelector('#kilitHata:not([hidden])');
    assert.strictEqual(await p.pearls(), null, 'wrong PIN gives nothing');
    await p.page.click('#kilitVazgec');
    const before = await p.page.evaluate(() => JSON.stringify(window.__TECVID.S()));
    await p.approve();
    assert.strictEqual((await p.pearls()).total, 3);
    assert.strictEqual((await have(p)).trim(), '3');
    assert.strictEqual(await p.page.evaluate(() => JSON.stringify(window.__TECVID.S())), before, 'pearls stay out of S');
    assert.strictEqual(await p.page.evaluate(() => window.__TECVID.PARENT_GATE.until), 0, 'the adult area stays closed');
    await p.approve();   // asks for the PIN again (approve() waits for the dialog)
    assert.strictEqual((await p.pearls()).total, 3, 'same day: no second pearl');
    await p.page.evaluate(k => { const v = JSON.parse(localStorage.getItem(k)); for (const d in v.days) v.days[d] = '2000-01-01'; localStorage.setItem(k, JSON.stringify(v)); }, KEY);
    await p.approve();
    assert.strictEqual((await p.pearls()).total, 6, 'a new day gives pearls again');
    await p.page.click('#boAgain'); await p.page.waitForSelector('.modal.kilit'); await p.pin();
    await p.page.waitForSelector('#boPlayAll');
    assert.strictEqual((await p.pearls()).total, 6);
    assert.deepStrictEqual(p.errors, []);
    await p.context.close();
  });

  await check('chest: parent sets the reward, a full chest is marked given behind the lock and extra pearls carry over', async () => {
    const p = await open({}, { storage: { [KEY]: { total: 29, given: 0, reward: '', days: {} } } });
    await p.go('profil'); await p.page.waitForSelector('#pgOpen'); await p.page.click('#pgOpen'); await p.pin();
    await p.page.fill('#pearlReward', '  Park <b>turu</b>  ');
    await p.page.evaluate(() => renderScreen());   // a late font or account redraw must not lose what was typed
    await p.page.click('#pearlSave');
    assert.strictEqual((await p.pearls()).reward, 'Park <b>turu</b>');
    await p.toRecite();
    assert.strictEqual(await p.page.textContent('.bo-reward b'), 'Park <b>turu</b>', 'shown as text');
    assert.strictEqual(await p.page.$('#pearlGiven'), null);
    await p.approve();
    assert.strictEqual((await have(p)).trim(), '30');
    await p.page.click('#pearlGiven'); await p.page.waitForSelector('.modal.kilit'); await p.page.click('#kilitVazgec');
    assert.strictEqual((await p.pearls()).given, 0);
    await p.page.click('#pearlGiven'); await p.pin();
    const v = await p.pearls();
    assert.deepStrictEqual([v.total, v.given], [32, 1]);
    assert.strictEqual((await have(p)).trim(), '2');
    assert.deepStrictEqual(p.errors, []);
    await p.context.close();
  });

  await check('device data: removed with a deleted profile, a reset and a profile deleted elsewhere', async () => {
    const list = { aktif: 'p1', liste: [{ id: 'p1', ad: 'Anne', yas: 'buyuk' }, { id: 'p2', ad: 'Ali', yas: 'cocuk' }], silinen: [{ id: 'p9', silindi: true, d: 1 }] };
    const data = { total: 3, given: 0, reward: 'x', days: {} };
    const p = await openPage({ storage: { 'tecvid-ogren.profiller': list, 'hk.test': '1', 'tecvid-ogren.pearls.p2': data, 'tecvid-ogren.pearls.p9': data, 'tecvid-ogren.pearls.p1': data, 'tecvid-ogren.v1': { ayar: {}, gecmis: [], ilerleme: {} } }, init: () => { sessionStorage.setItem('hk.secildi', '1'); } });
    const has = id => p.page.evaluate(i => localStorage.getItem('tecvid-ogren.pearls.' + i) !== null, id);
    assert.strictEqual(await has('p9'), false, 'tombstoned profile');
    await p.page.evaluate(() => window.__TECVID.git('profiller'));
    await p.page.click('[data-sil="p2"]'); await p.page.click('.modal-arka .btn:not(.ikincil)');
    await p.page.waitForSelector('.geri-al, .undo-toast, .toast', { timeout: 3000 }).catch(() => { });
    await p.page.waitForFunction(() => localStorage.getItem('tecvid-ogren.pearls.p2') === null, null, { timeout: 15000 });
    p.page.on('dialog', d => d.accept());
    await p.page.evaluate(() => { window.__TECVID.git('ayarlar'); document.querySelector('#sifirla').click(); });
    await p.page.waitForFunction(() => localStorage.getItem('tecvid-ogren.pearls.p1') === null);
    assert.deepStrictEqual(p.errors, []);
    await p.context.close();
  });

  await check('pearl diver: five questions, wrong bubbles only fade, best stars are kept, no pearls', async () => {
    const p = await open();
    await p.page.click('.alt-menu [data-sekme-git="cocukOyun"]');
    await p.page.click('#dvStart');
    const total = () => p.page.evaluate(() => window.__TECVID.COCUK.toplamYildiz());
    const play = async (mistakes) => {
      for (let i = 0; i < 5; i++) {
        await p.page.waitForFunction(n => (document.querySelector('.dv-count') || {}).textContent === `Soru ${n} / 5` && !document.querySelector('.dv-bubble.right'), i + 1);
        assert.strictEqual(await p.page.$$eval('.dv-bubble', l => l.length), 3);
        const target = await p.page.evaluate(() => diverState.list[diverState.i].target);
        await p.page.click('#dvListen');
        if (i < mistakes) {
          await p.page.click(`.dv-bubble:not([data-dv="${target}"]) >> nth=0`, { force: true });
          assert.strictEqual(await p.page.$$eval('.dv-bubble.wrong .ar', l => l.length), 1, 'the letter stays');
        }
        await p.page.click(`.dv-bubble[data-dv="${target}"]`, { force: true });
      }
      await p.page.waitForSelector('#dvAgain');
      return p.page.$$eval('.c-yildizlar .dolu', l => l.length);
    };
    const start = await total();
    assert.strictEqual(await play(3), 1);
    assert.strictEqual(await total(), start + 1);
    await p.page.click('#dvAgain');
    assert.strictEqual(await play(0), 3);
    assert.strictEqual(await total(), start + 3);
    await p.page.click('#dvAgain');
    assert.strictEqual(await play(0), 3);
    assert.strictEqual(await total(), start + 3, 'replaying does not add stars');
    await p.page.click('[data-git="geri"] >> nth=-1');
    assert.strictEqual((await p.page.textContent('.dv-best')).trim(), '★★★');
    assert.strictEqual(await p.pearls(), null);
    assert.deepStrictEqual(p.errors, []);
    await p.context.close();
  });
});
