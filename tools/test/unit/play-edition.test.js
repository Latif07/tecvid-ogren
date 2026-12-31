// Google Play edition switch: no sign-in, no classes, no teacher sharing, Firebase never loaded; off = unchanged.
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');
const { ROOT, run, openPage, profile, check, assert } = require('./harness');

const STATE = { ayar: { tur: 1, seviye: 'okur' }, gecmis: [], ilerleme: {}, ezber: { 112: { a: 4, tam: true, eklendi: 1, son: 1 } } };
const PLAY = [['**/js/edition.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.PLAY_EDITION = true;' })]];
async function open(play, opts = {}) {
  const requests = [];
  const p = await openPage(Object.assign({ routes: play ? PLAY : [] }, opts, { bare: true, storage: Object.assign({ 'tecvid-ogren.v1': STATE, 'tecvid-ogren.bulut': '1' }, profile('buyuk'), opts.storage) }));
  p.page.on('request', r => requests.push(r.url()));
  await p.page.reload({ waitUntil: 'load' });
  await p.page.waitForFunction(() => window.__TECVID);
  p.requests = requests;
  p.go = async (name, ...a) => { await p.page.evaluate(([n, x]) => window.__TECVID.git(n, ...x), [name, a]); await p.page.waitForTimeout(150); };
  p.has = sel => p.page.evaluate(s => !!document.querySelector(s), sel);
  p.text = () => p.page.evaluate(() => document.querySelector('#app').textContent);
  return p;
}
const accountRequests = l => l.filter(u => /bulut\.js|firebase/i.test(u));
const ACCOUNT_LINKS = '[data-git="hesap"], [data-git="hesapSil"], [data-git="sinif"], [data-git^="sinifDetay"], #ezRapor, #google, #recSend';
const SCREENS = [['profil'], ['ayarlar'], ['profiller'], ['ezber'], ['gizlilik'], ['harfSesleri'], ['sure', 1], ['ebeveynOzet']];

run(async () => {
  await check('web and APK build: the switch is off, account entries and Firebase loading are unchanged', async () => {
    const { page, context, go, has, requests, errors } = await open(false);
    assert.strictEqual(await page.evaluate(() => window.PLAY_EDITION), false);
    await page.waitForFunction(() => window.Bulut);
    assert.ok(accountRequests(requests).length, 'bulut.js loads');
    await go('profil'); assert.ok(await has('[data-git="sinif"]') && await has('[data-git="hesap"]'));
    await go('ezber'); assert.ok(await has('#ezRapor'));
    await page.evaluate(() => window.__TECVID.ana()); assert.ok(await has('.hesapbtn'));
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('Play edition: Firebase and the account script are never requested', async () => {
    const { page, context, go, requests, errors } = await open(true);
    for (const [name, ...a] of SCREENS) await go(name, ...a);
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await page.waitForTimeout(4600);   // the normal build loads the account system 4 s after the page
    assert.deepStrictEqual(accountRequests(requests), []);
    assert.deepStrictEqual(await page.evaluate(() => [typeof window.Bulut, typeof window.bulutYukle, !!document.querySelector('script[src*="bulut"]')]), ['undefined', 'undefined', false]);
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('Play edition: no sign-in, class or teacher-sharing control on any screen, in Turkish and English', async () => {
    for (const lang of ['tr', 'en']) {
      const { page, context, go, has, text, errors } = await open(true, { lang });
      await page.evaluate(() => window.__TECVID.ana());
      assert.ok(!await has('.hesapbtn') && !await has(ACCOUNT_LINKS), 'home');
      for (const [name, ...a] of SCREENS) {
        await go(name, ...a);
        assert.ok(!await has(ACCOUNT_LINKS), lang + ' ' + name);
        assert.strictEqual(((await text()).match(/.{0,60}(Firebase|Google ile|with Google|Hocama gönder|Kayıtları gönder|Send recordings).{0,60}/) || [''])[0], '', lang + ' ' + name + ' text');
      }
      for (const name of ['hesap', 'sinif', 'hesapSil']) { await go(name); assert.ok(await has('.ben-ust') && !await has(ACCOUNT_LINKS), name); }
      assert.deepStrictEqual(errors, []);
      await context.close();
    }
  });

  await check('Play edition: own recordings can be played but not shared; the teacher link is ignored', async () => {
    const { page, context, has, errors } = await open(true, { path: '?kayit=1' });
    assert.ok(!await has('.rec-summary'), 'the direct recording link does nothing');
    const html = await page.evaluate(() => { window.__TECVID.KAYIT.x = 'blob:x'; return recordingHTML('x'); });
    assert.ok(/data-ses="blob:x"/.test(html) && !/data-kayit-paylas/.test(html), html);
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('Play edition: lessons, memorisation, listening, games and the reading report are still there', async () => {
    const { page, context, go, has, errors } = await open(true);
    await page.evaluate(() => window.__TECVID.ana()); assert.ok(await has('.alt-menu [data-sekme-git="tecvid"]'));
    for (const [name, ...a] of [['tecvid'], ['ezber'], ['kuranDinle'], ['cocukOyun'], ['okumaRaporu']]) { await go(name, ...a); assert.ok((await page.evaluate(() => document.querySelector('#app').innerText.trim())).length > 40, name); }
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('play_edition.js switches a project copy and removes Firebase from it', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'play-edition-'));
    fs.mkdirSync(path.join(dir, 'www/js/firebase'), { recursive: true });
    for (const f of ['bulut.js', 'firebase-config.js', 'firebase/x.js', 'core.js']) fs.writeFileSync(path.join(dir, 'www/js', f), '');
    for (const f of ['www/js/edition.js', 'package.json', 'capacitor.config.json']) fs.copyFileSync(path.join(ROOT, '..', f), path.join(dir, f));
    execFileSync(process.execPath, [path.join(ROOT, '../tools/play_edition.js'), dir]);
    assert.deepStrictEqual(fs.readdirSync(path.join(dir, 'www/js')).sort(), ['core.js', 'edition.js']);
    assert.ok(fs.readFileSync(path.join(dir, 'www/js/edition.js'), 'utf8').includes('window.PLAY_EDITION = true;'));
    assert.ok(!/firebase/i.test(fs.readFileSync(path.join(dir, 'package.json'), 'utf8') + fs.readFileSync(path.join(dir, 'capacitor.config.json'), 'utf8')));
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
