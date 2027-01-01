// Lock screen and headset buttons: every player that reads ayahs one after another can be paused, resumed and moved from there.
const { run, openPage, profile, check, assert } = require('./harness');
const fakeMedia = require('./fake-media');

const fakeSession = () => {
  window.__ms = { handlers: {}, metadata: null, playbackState: 'none', setActionHandler(n, f) { if (n === 'nexttrack' && window.__old) throw new TypeError('unknown action'); this.handlers[n] = f; } };
  Object.defineProperty(navigator, 'mediaSession', { configurable: true, value: window.__ms });
};
const STATE = { ayar: { tur: 1, seviye: 'okur' }, gecmis: [], ilerleme: {} };
async function open(init = fakeSession) {
  const p = await openPage({ scripts: [fakeMedia], init, storage: Object.assign({ 'tecvid-ogren.v1': STATE }, profile('buyuk')) }), { page } = p;
  p.go = (n, ...a) => page.evaluate(([x, y]) => window.__TECVID.git(x, ...y), [n, a]);
  p.press = n => page.evaluate(x => window.__ms.handlers[x](), n);
  p.title = re => page.waitForFunction(x => new RegExp(x).test((window.__ms.metadata || {}).title || ''), re);
  p.paused = () => page.evaluate(() => window.__media.last.paused);
  p.state = () => page.evaluate(() => window.__ms.playbackState);
  p.finish = () => page.evaluate(() => window.__media.last.finish());
  p.text = s => page.textContent(s);
  p.cleared = () => page.waitForFunction(() => !window.__ms.metadata && !window.__ms.handlers.play && window.__ms.playbackState === 'none');
  return p;
}

run(async () => {
  await check('page reader: pause, play, next and previous from the lock screen, cleared at the end', async () => {
    const { page, context, go, press, title, paused, state, text, cleared, errors } = await open();
    await go('sayfa', 603); await page.click('#koDinle'); await title('1\\. ayet'); assert.equal(await state(), 'playing');
    await press('pause'); assert.ok(await paused()); assert.equal(await state(), 'paused'); assert.equal(await text('#koMiniOyna'), '▶');
    await press('play'); assert.ok(!await paused()); assert.equal(await text('#koMiniOyna'), '⏸');
    await press('nexttrack'); await title(' 2\\. ayet'); await press('previoustrack'); await title(' 1\\. ayet');
    await page.click('#koMiniOyna'); assert.equal(await state(), 'paused');
    await page.click('#koMiniKapat'); await cleared();
    assert.deepEqual(errors, []); await context.close();
  });
  await check('a pause by the system (a call, unplugged headphones) shows on the screen', async () => {
    const { page, context, go, title, state, text } = await open();
    await go('sayfa', 603); await page.click('#koDinle'); await title('1\\. ayet');
    await page.evaluate(() => { const a = window.__media.last; a.pause(); a.onpause(); });
    assert.equal(await text('#koMiniOyna'), '▶'); assert.equal(await state(), 'paused');
    await page.evaluate(() => { const a = window.__media.last; a.play(); a.onplay(); });
    assert.equal(await text('#koMiniOyna'), '⏸'); assert.equal(await state(), 'playing');
    await context.close();
  });
  await check('whole surah: pause between two ayahs holds the next one, the button goes on, next and previous skip repeats', async () => {
    const { page, context, go, press, title, paused, finish, text, cleared, errors } = await open();
    await page.evaluate(() => { window.__TECVID.S().ayar.tekrar = 3; });
    await go('sure', 112); await page.click('#hepsi'); await title('1\\. ayet');
    await press('nexttrack'); await title('2\\. ayet'); await press('nexttrack'); await title('3\\. ayet'); await press('previoustrack'); await title('2\\. ayet');
    await press('pause'); assert.ok(await paused()); assert.match(await text('#hepsi'), /Devam et/);
    await page.click('#hepsi'); assert.ok(!await paused()); assert.match(await text('#hepsi'), /Durdur/);
    const played = () => page.evaluate(() => window.__media.played.length), before = await played();
    await finish(); await press('pause'); await page.waitForTimeout(800); assert.equal(await played(), before);
    await press('play'); await page.waitForFunction(n => window.__media.played.length === n + 1, before);
    await press('nexttrack'); await press('nexttrack'); await title('4\\. ayet'); await press('nexttrack'); await cleared();
    assert.match(await text('#hepsi'), /Tamamını dinle/); assert.deepEqual(errors, []); await context.close();
  });
  await check('repeat screen: pause keeps the place, the big button goes on, leaving the screen clears the controls', async () => {
    const { page, context, go, press, title, paused, text, cleared, errors } = await open();
    await go('tekrarla', 112); await page.click('#tkBasla'); await title('1\\. ayet');
    await press('pause'); assert.ok(await paused()); assert.match(await text('#tkBasla'), /Devam et/);
    await page.click('#tkBasla'); assert.ok(!await paused()); assert.match(await text('#tkBasla'), /DURDUR/);
    await page.click('#tkBasla'); await cleared(); assert.match(await text('#tkBasla'), /BAŞLA/);
    await page.click('#tkBasla'); await title('1\\. ayet'); await go('testler'); await cleared();
    assert.deepEqual(errors, []); await context.close();
  });
  await check('an old browser without next, or without any media session, still plays', async () => {
    for (const init of [() => { window.__old = true; window.__ms = { handlers: {}, setActionHandler(n) { if (n === 'nexttrack') throw new TypeError('x'); } }; Object.defineProperty(navigator, 'mediaSession', { configurable: true, value: window.__ms }); },
      () => Object.defineProperty(navigator, 'mediaSession', { configurable: true, value: undefined })]) {
      const { page, context, go, paused, errors } = await open(init);
      await go('sayfa', 603); await page.click('#koDinle'); await page.waitForSelector('#koMini'); assert.ok(!await paused());
      await page.click('#koMiniKapat'); assert.deepEqual(errors, []); await context.close();
    }
  });
  await check('Android app: the plugin shows the notification, is stopped late, and is never started in the background', async () => {
    const { page, context, go, errors } = await open(() => {
      Object.defineProperty(navigator, 'mediaSession', { configurable: true, value: undefined });
      const P = window.__plugin = { calls: [], on: {} };
      P.setActionHandler = ({ action }, fn) => { P.on[action] = fn; return Promise.resolve('1'); };
      P.setMetadata = async m => { P.calls.push(m.title); }; P.setPlaybackState = async s => { P.calls.push(s.playbackState); };
      let real; Object.defineProperty(window, 'capEklenti', { configurable: true, get: () => n => n === 'MediaSession' ? P : real ? real(n) : null, set: f => { real = f; } });
    });
    const calls = () => page.evaluate(() => window.__plugin.calls.splice(0)), act = a => page.evaluate(x => window.__plugin.on[x](), a);
    await go('sayfa', 603); await page.click('#koDinle'); await page.waitForSelector('#koMini');
    let c = await calls(); assert.match(c[0], /1\. ayet/); assert.equal(c[1], 'playing');
    await act('pause'); assert.equal(await page.textContent('#koMiniOyna'), '▶'); assert.ok((await calls()).includes('paused'));
    await act('play'); await calls(); await act('nexttrack'); c = await calls(); assert.match(c[0], /2\. ayet/); assert.ok(!c.includes('none'));
    await page.click('#koMiniKapat'); assert.deepEqual(await calls(), []);   // a quick start after this must not meet a half-started service
    await page.waitForFunction(() => window.__plugin.calls.includes('none'), null, { timeout: 7000 }); await calls();
    await page.evaluate(() => Object.defineProperty(document, 'hidden', { configurable: true, value: true }));
    await page.click('#koDinle'); await page.waitForSelector('#koMini'); assert.deepEqual(await calls(), []);
    await page.click('#koMiniKapat'); await page.evaluate(() => Object.defineProperty(document, 'hidden', { configurable: true, value: false }));
    await go('tekrarla', 112); await page.click('#tkBasla'); await page.waitForFunction(() => window.__plugin.calls.includes('playing'));
    assert.ok(await page.evaluate(() => !window.__plugin.on.nexttrack && !!window.__plugin.on.pause));
    assert.deepEqual(errors, []); await context.close();
  });
});
