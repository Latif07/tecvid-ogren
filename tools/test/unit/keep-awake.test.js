// The screen stays on in the reading and memorising screens only, and is given back when nobody uses the phone.
const { run, openPage, profile, check, assert } = require('./harness');

const fakeLock = () => {
  window.__lock = { held: 0, asked: 0 };
  const now = Date.now.bind(Date); window.__skip = 0; Date.now = () => now() + window.__skip;
  const every = window.setInterval; window.__ticks = [];
  window.setInterval = (fn, ms, ...a) => { if (ms === 30000) window.__ticks.push(fn); return every(fn, ms, ...a); };
  Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: async () => {
    window.__lock.asked++; if (window.__refuse) throw new DOMException('no', 'NotAllowedError');
    window.__lock.held++; const l = new EventTarget(); let on = true;
    l.release = window.__drop = async () => { if (!on) return; on = false; window.__lock.held--; l.dispatchEvent(new Event('release')); };
    return l;
  } } });
};
const STATE = { ayar: { tur: 1, seviye: 'okur' }, gecmis: [], ilerleme: {} };
const open = async (init = fakeLock) => {
  const p = await openPage({ init, storage: Object.assign({ 'tecvid-ogren.v1': STATE }, profile('buyuk')) });
  p.go = (n, ...a) => p.page.evaluate(([x, y]) => window.__TECVID.git(x, ...y), [n, a]);
  p.held = n => p.page.waitForFunction(x => window.__lock.held === x, n, { timeout: 5000 });
  p.tick = () => p.page.evaluate(() => window.__ticks.forEach(f => f()));
  return p;
};

run(async () => {
  await check('the lock is taken on the page reader and released on the other screens', async () => {
    const { page, context, go, held, errors } = await open();
    assert.equal(await page.evaluate(() => window.__lock.asked), 0);
    await go('sayfa', 1); await held(1);
    await go('testler'); await held(0);
    for (const s of [['sure', 112], ['ezberCalis', 112], ['tekrarla', 112]]) { await go(...s); await held(1); await go('testler'); await held(0); }
    assert.deepEqual(errors, []); await context.close();
  });
  await check('ten idle minutes give the lock back, a touch takes it again', async () => {
    const { page, context, go, held, tick } = await open();
    await go('sayfa', 1); await held(1);
    await page.evaluate(() => { window.__skip += 9 * 60000; }); await tick(); await held(1);
    await page.evaluate(() => { window.__skip += 2 * 60000; }); await tick(); await held(0);
    await page.evaluate(() => document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))); await held(1);
    await context.close();
  });
  await check('a playing sound keeps the screen on without touches', async () => {
    const { page, context, go, held, tick } = await open();
    await go('sayfa', 1); await held(1);
    await page.evaluate(() => { ses = { paused: false, pause() { this.paused = true; } }; window.__skip += 20 * 60000; }); await tick();
    assert.equal(await page.evaluate(() => window.__lock.held), 1);
    await page.evaluate(() => { ses.pause(); window.__skip += 11 * 60000; }); await tick(); await held(0);
    await context.close();
  });
  await check('a lock dropped by the system is asked for again', async () => {
    const { page, context, go, held, tick } = await open();
    await go('sayfa', 1); await held(1); await page.evaluate(() => window.__drop()); await held(0);
    await tick(); await held(1); await context.close();
  });
  await check('a refused or missing wake lock causes no error', async () => {
    for (const init of [() => { Object.defineProperty(navigator, 'wakeLock', { value: undefined }); }, () => { Object.defineProperty(navigator, 'wakeLock', { value: { request: () => Promise.reject(new Error('no')) } }); }]) {
      const { page, context, go, errors } = await open(init);
      await go('sayfa', 1); await page.waitForTimeout(300); assert.deepEqual(errors, []); await context.close();
    }
  });
});
