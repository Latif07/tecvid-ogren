// Recitation feedback levels: normal shows clear mistakes only, hafiz also the fine points; children stay on normal.
const { run, openPage, profile, check, assert } = require('./harness');

const STATE = { ayar: { tur: 1, seviye: 'okur' }, gecmis: [], ilerleme: {} };
const open = async (yas = 'buyuk', ayar = {}) => {
  const p = await openPage({ storage: Object.assign({}, profile(yas), { 'tecvid-ogren.v1': Object.assign({}, STATE, { ayar: Object.assign({}, STATE.ayar, ayar) }) }) });
  await p.page.addScriptTag({ url: 'js/okuma.js' }); // the engine is otherwise loaded on first use
  return p;
};

// A short reference with one qalqalah (a fine point), recited with a long alif where there is no madd and without the bounce
const recite = (page, heard, opt = {}) => page.evaluate(([h, o]) => {
  const p = 'قُلْهُوَ', ref = { p, sp: [[0, p.length]], words: 1, u: [[0, 3, 'qalqalah', 0, 1, [1], 'Qalqalah', 'ڇ']] };
  const words = window.Okuma.listen(ref, h, null, null, o);
  return { hints: words.flatMap(w => w.hints.map(z => z.rule)), rules: words.flatMap(w => w.notes.map(z => z.rule + ':' + z.severity)), ok: words.every(w => w.ok), score: window.Okuma.puanla(ref, words, h).yuzde };
}, [heard, opt]);

const EXACT = 'قُلْهُوَ', LENGTHENED = 'قُلْهُااوَ';

run(async () => {
  await check('normal level hides fine points and takes no points for them', async () => {
    const { page, context } = await open();
    const r = await recite(page, LENGTHENED);
    assert.deepStrictEqual(r.rules, []);
    assert.strictEqual(r.ok, true);
    assert.strictEqual(r.score, 100);
    assert.deepStrictEqual(r.hints, []);
    const lesson = await recite(page, EXACT, { onlyClear: false }); // a tajweed lesson practises the fine points
    assert.deepStrictEqual(lesson.rules, ['qalqalah:khafi']);
    await context.close();
  });

  await check('hafiz level shows fine points; a lengthening without madd is a note that costs no points', async () => {
    const { page, context } = await open('buyuk', { readingLevel: 'hafiz' });
    const exact = await recite(page, EXACT), long = await recite(page, LENGTHENED);
    assert.deepStrictEqual(exact.rules, ['qalqalah:khafi']);
    assert.deepStrictEqual(long.hints, ['madd_added']);
    assert.deepStrictEqual(long.rules, exact.rules);
    assert.strictEqual(long.score, exact.score);
    await context.close();
  });

  await check('a child stays on normal and sees no switch', async () => {
    const { page, context } = await open('cocuk', { readingLevel: 'hafiz' });
    assert.deepStrictEqual((await recite(page, EXACT)).rules, []);
    assert.strictEqual(await page.evaluate(() => readingLevelHTML()), '');
    await context.close();
  });

  await check('the memorise chip changes the level without redrawing the screen', async () => {
    const { page, context } = await open();
    await page.evaluate(() => openMemorization(112, 'yeni'));
    await page.click('[data-ez-adim="1"]'); await page.click('.ez-ayarlar > summary');
    await page.evaluate(() => { window.__kept = document.querySelector('#canliDur'); });
    const chip = page.locator('.ez-arac [data-reading-level]');
    await chip.click();
    assert.strictEqual(await chip.getAttribute('aria-pressed'), 'true');
    assert.strictEqual(await page.evaluate(() => window.__kept === document.querySelector('#canliDur')), true);
    await chip.click();
    assert.strictEqual(await page.evaluate(() => window.__TECVID.S().ayar.readingLevel), 'normal');
    await context.close();
  });

  await check('the settings switch saves the level', async () => {
    const { page, context } = await open();
    await page.evaluate(() => navigateTo('ayarlar'));
    await page.click('[data-bol="s"] > summary');
    await page.click('[data-reading-level="hafiz"]');
    await page.waitForFunction(() => window.__TECVID.S().ayar.readingLevel === 'hafiz');
    assert.strictEqual(await page.getAttribute('[data-reading-level="hafiz"]', 'aria-pressed'), 'true');
    assert.strictEqual(await page.getAttribute('[data-reading-level="normal"]', 'aria-pressed'), 'false');
    await context.close();
  });
});
