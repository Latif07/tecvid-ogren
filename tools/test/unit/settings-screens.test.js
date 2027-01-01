// Profile, settings, backup, reminders, offline audio, profiles, welcome and level test screens.
const { run, openPage, profile, check, assert } = require('./harness');
const fakeMedia = require('./fake-media');

const STATE = { ayar: { tur: 1, seviye: 'okur' }, gecmis: [], ilerleme: {} };
const open = async (opts = {}) => {
  const p = await openPage(Object.assign({ scripts: [fakeMedia] }, opts, { storage: Object.assign({ 'tecvid-ogren.v1': STATE }, profile('buyuk'), opts.storage) }));
  p.page.on('dialog', d => d.accept());
  p.go = (name, ...a) => p.page.evaluate(([n, x]) => window.__TECVID.git(n, ...x), [name, a]);
  p.S = fn => p.page.evaluate(`(${fn})(window.__TECVID.S())`);
  p.text = () => p.page.evaluate(() => document.querySelector('#app').innerText);
  return p;
};
const toast = (page, re) => page.waitForFunction(s => new RegExp(s).test(document.body.innerText), re.source);
// Android plugins: notifications and filesystem, recorded in window.__native
const fakeNative = page => page.evaluate(() => {
  const n = window.__native = { scheduled: [], cancelled: [], permission: 'prompt', grant: 'granted', downloaded: [], removed: [], fail: false };
  const plugins = {
    LocalNotifications: { cancel: async o => n.cancelled.push(...o.notifications.map(x => x.id)), checkPermissions: async () => ({ display: n.permission }), requestPermissions: async () => ({ display: (n.permission = n.grant) }), schedule: async o => n.scheduled.push(...o.notifications), addListener: () => { } },
    Filesystem: { getUri: async () => ({ uri: 'file:///d' }), downloadFile: async o => { await new Promise(r => setTimeout(r, n.delay || 0)); if (n.fail) throw new Error('offline'); n.downloaded.push(o.path); }, rmdir: async o => n.removed.push(o.path), writeFile: async () => ({}), deleteFile: async () => ({}), readFile: async () => ({ data: '' }) }
  };
  window.capEklenti = name => plugins[name] || null;
  window.Capacitor = { isNativePlatform: () => true, convertFileSrc: u => u };
});

run(async () => {
  await check('profile tab: stats, links, settings shortcuts and the app tour button', async () => {
    const { page, context, go, errors } = await open({ storage: { 'tecvid-ogren.v1': Object.assign({}, STATE, { ilerleme: { e1: { gecti: true } }, ezber: { 112: { tam: true, a: 4 } }, seri: { gun: 3 } }) } });
    await go('profil');
    assert.deepStrictEqual(await page.evaluate(() => [...document.querySelectorAll('.istatler b')].map(b => b.textContent.split('/')[0])), ['1', '0', '1', '3']);
    for (const section of ['g', 's', 'h', 'd', 'y']) {
      await go('profil'); await page.click(`[data-ayar-ac="${section}"]`);
      assert.strictEqual(await page.evaluate(s => document.querySelector(`.ayar-bolum[data-bol="${s}"]`).open, section), true, section);
    }
    await go('profil'); await page.click('.tanitim-ozet summary'); await page.click('#turAc'); await page.waitForSelector('.tur-kart');
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('settings: every appearance, reading and sound choice is saved and applied', async () => {
    const { page, context, go, S, errors } = await open();
    await go('ayarlar');
    await page.evaluate(() => document.querySelectorAll('details').forEach(d => d.open = true));
    const pick = async sel => { await page.evaluate(s => { document.querySelectorAll('details').forEach(d => d.open = true); document.querySelector(s).click(); }, sel); };
    for (const sel of ['[data-tema="koyu"]', '[data-renk="bordo"]', '[data-yazi="1.3"]', '#ayKontrast', '#ayHareket', '[data-aryazi="1.4"]', '[data-yazim="medine"]', '[data-renkli="1"]', '[data-gsgiz="1"]', '[data-hiz="0.75"]', '[data-kelimeses="kelime"]', '[data-mesk="1"]']) await pick(sel);
    await pick('[data-mtekrar="5"]');
    const a = await S('s => s.ayar');
    assert.deepStrictEqual([a.tema, a.renk, a.yazi, a.yuksekKontrast, a.hareketAzalt, a.arYazi, a.yazim, a.renkli, a.gsGizle, a.hiz, a.kelimeSes, a.mesk, a.meskTekrar], ['koyu', 'bordo', 1.3, true, true, 1.4, 'medine', true, true, 0.75, 'kelime', true, 5]);
    assert.deepStrictEqual(await page.evaluate(() => { const d = document.documentElement.dataset; return [d.tema, d.renk, d.yazim]; }), ['koyu', 'bordo', 'medine']);
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('settings: backup copy, restore, invalid backup, feedback, error log and reset', async () => {
    const { page, context, go, S } = await open({ storage: { 'tecvid-ogren.hatalar': ['2026 boom'] } });
    await go('ayarlar');
    const openAll = () => page.evaluate(() => document.querySelectorAll('details').forEach(d => d.open = true));
    await openAll();
    assert.match(await page.inputValue('#hataKaydi'), /boom/);
    await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async s => { window.__clip = s; } } }));
    await page.click('#kopyala'); await toast(page, /Kopyalandı/);
    assert.ok(JSON.parse(await page.evaluate(() => window.__clip)).ayar);
    await page.fill('#yukle', 'not json'); await page.click('#geriyukle'); await toast(page, /Yedek okunamadı/);
    await page.fill('#yukle', '{"a":1}'); await page.click('#geriyukle'); await toast(page, /Geçersiz yedek/);
    await page.fill('#yukle', JSON.stringify({ ilerleme: { u1: { en: 95, gecti: true } }, gecmis: [{ id: 1, tarih: 1, yuzde: 95 }], meetings: { app: 'tecvid-meetings', v: 1, data: { reports: [{ id: 'r1', date: '2026-01-01', decisions: [], attendance: {} }], roles: [] } } }));
    await page.click('#geriyukle'); await toast(page, /Yedek yüklendi/);
    assert.strictEqual(await S('s => s.ilerleme.u1.en'), 95);
    assert.strictEqual(await page.evaluate(() => 'meetings' in window.__TECVID.S()), false);
    await go('feedback');
    await page.click('#gbGonder'); await toast(page, /Önce bir mesaj yaz/);
    await page.fill('#gbMetin', 'merhaba'); await page.fill('#gbAd', 'Veli');
    await page.evaluate(() => { window.__realCloud = window.Bulut; window.Bulut = window.Bulut || {}; window.Bulut.feedbackSend = async v => { window.__sent = v; }; });
    await page.click('#gbGonder'); await toast(page, /Yorumun gönderildi/);
    const sent = await page.evaluate(() => window.__sent);
    assert.strictEqual(sent.text, 'merhaba'); assert.strictEqual(sent.name, 'Veli'); assert.match(sent.info, /boom/);
    assert.strictEqual(await page.inputValue('#gbMetin'), '');
    // sending fails: the text stays and can go out another way
    await page.evaluate(() => { window.Bulut.feedbackSend = async () => { throw new Error('Şu an gönderilemedi.'); }; Object.defineProperty(navigator, 'share', { configurable: true, value: undefined }); });
    await page.fill('#gbMetin', 'tekrar'); await page.click('#gbGonder'); await toast(page, /Şu an gönderilemedi/);
    assert.strictEqual(await page.inputValue('#gbMetin'), 'tekrar');
    await page.click('#gbPaylas'); await toast(page, /Kopyalandı/);
    assert.match(await page.evaluate(() => window.__clip), /tekrar[\s\S]*boom/);
    await page.evaluate(() => { Object.defineProperty(navigator, 'share', { configurable: true, value: async d => { window.__shared = d.text; } }); });
    await page.click('#gbPaylas'); await page.waitForFunction(() => window.__shared);
    await page.evaluate(() => { window.Bulut = window.__realCloud; });
    await go('ayarlar'); await openAll();
    await page.click('#sifirla');
    await page.waitForFunction(() => !window.__TECVID.S().ilerleme.u1);
    assert.strictEqual(await S('s => s.hesapUyariKapali'), true);
    await context.close();
  });

  await check('removed meeting feature: stored data stays untouched, an old backup with meetings restores without them, no entry on the Ben tab', async () => {
    const stored = JSON.stringify({ title: 'x', roles: [], reports: [{ id: 'r9', date: '2026-01-01' }] });
    const { page, context, go, S, errors } = await open({ storage: { 'tecvid-ogren.meetings.v1': stored } });
    await go('profil');
    assert.strictEqual(await page.$('[data-git="meetings"]'), null);
    await go('ayarlar'); await page.evaluate(() => document.querySelectorAll('details').forEach(d => d.open = true));
    assert.strictEqual('meetings' in JSON.parse(await page.inputValue('#yedek')), false, 'new backups do not carry meetings');
    await page.fill('#yukle', JSON.stringify({ ilerleme: {}, gecmis: [], meetings: { app: 'tecvid-meetings', v: 1, data: { reports: [{ id: 'r1' }], roles: [] } } }));
    await page.click('#geriyukle'); await toast(page, /Yedek yüklendi/);
    assert.strictEqual(await S("s => 'meetings' in s"), false);
    assert.strictEqual(await page.evaluate(() => localStorage.getItem('tecvid-ogren.meetings.v1')), stored);
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('removed meeting feature: its scheduled reminders are cancelled at start and an old reminder tap is ignored', async () => {
    const init = () => {
      window.__ln = { cancelled: [], tap: null };
      const plugin = { cancel: async o => window.__ln.cancelled.push(...o.notifications.map(x => x.id)), checkPermissions: async () => ({ display: 'denied' }), schedule: async () => { }, addListener: (_, fn) => { window.__ln.tap = fn; } };
      // the app defines capEklenti itself: the fake must win over it
      Object.defineProperty(window, 'capEklenti', { get: () => name => name === 'LocalNotifications' ? plugin : null, set: () => { } });
    };
    const { page, context, errors } = await open({ init });
    await page.waitForFunction(() => window.__ln.cancelled.includes(7400) && window.__ln.cancelled.includes(7300) && window.__ln.cancelled.includes(7399));
    await page.evaluate(() => window.__ln.tap({ notification: { extra: { git: 'meetings' } } }));
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('settings: switching the language reloads the app in English', async () => {
    const { page, context, go } = await open();
    await go('ayarlar'); await page.evaluate(() => document.querySelectorAll('details').forEach(d => d.open = true));
    await page.click('[data-dil="tr"]'); await page.click('[data-dil="en"]');
    await page.waitForFunction(() => window.DIL === 'en' && window.__TECVID);
    assert.strictEqual(await page.evaluate(() => localStorage.getItem('tecvid-ogren.dil')), 'en');
    await page.evaluate(() => window.__TECVID.git('ayarlar'));
    assert.match(await page.evaluate(() => document.querySelector('.ust').innerText), /Settings/);
    await context.close();
  });

  await check('daily reminder: schedules the next days at the chosen time, permission denial turns it off, test notification', async () => {
    const { page, context, go, S } = await open();
    await fakeNative(page);
    const click = sel => page.evaluate(s => { document.querySelectorAll('details').forEach(d => d.open = true); document.querySelector(s).click(); }, sel);
    await go('ayarlar'); await page.evaluate(() => { window.__native.grant = 'denied'; });
    await click('[data-hatir="1"]'); await toast(page, /Bildirim izni verilmedi/);
    assert.strictEqual(await S('s => s.ayar.hatirlat.acik'), false);
    await page.evaluate(() => { window.__native.permission = 'prompt'; window.__native.grant = 'granted'; });
    await click('[data-hatir="1"]'); await toast(page, /Hatırlatma kuruldu/);
    await page.waitForFunction(() => window.__native.scheduled.length >= 13);
    const n = await page.evaluate(() => window.__native.scheduled.map(x => ({ id: x.id, h: x.schedule.at.getHours(), m: x.schedule.at.getMinutes(), title: x.title, body: x.body, at: +x.schedule.at })));
    assert.ok(n.every(x => x.h === 20 && x.m === 0 && x.title && x.body && x.at > Date.now() && x.id >= 7100 && x.id < 7114));
    await page.evaluate(() => { window.__native.scheduled.length = 0; document.querySelectorAll('details').forEach(d => d.open = true); const i = document.querySelector('#hatirSaat'); i.value = '07:30'; i.onchange({ target: i }); });
    await page.waitForFunction(() => window.__native.scheduled.length && window.__native.scheduled[0].schedule.at.getHours() === 7);
    await click('#denemeBildirim'); await page.waitForFunction(() => window.__native.scheduled.some(x => x.id === 7190));
    await page.evaluate(() => { window.__native.permission = 'denied'; window.__native.grant = 'denied'; });
    await click('#denemeBildirim'); await toast(page, /Bildirim izni verilmedi/);
    await page.evaluate(() => { window.__native.scheduled.length = 0; });
    await click('[data-hatir="0"]'); await page.waitForTimeout(200);
    assert.strictEqual(await page.evaluate(() => window.__native.scheduled.length), 0);
    await context.close();
  });

  await check('offline audio (Android): download, progress, other reciters, delete one and delete all; network loss stops it', async () => {
    const { page, context, go } = await open();
    await go('indir'); assert.match(await page.textContent('main'), /yalnızca Android/);
    await fakeNative(page);
    await page.evaluate(() => { window.__native.fail = true; });
    await go('indir'); await page.click('#indirBas'); await toast(page, /internet bağlantısı yok/);
    await page.evaluate(() => { window.__native.fail = false; window.__native.delay = 100; });
    await go('indir'); await page.click('#indirBas'); await page.waitForSelector('#indirDur'); await page.click('#indirDur'); await toast(page, /İndirme durduruldu/);
    await page.evaluate(() => { window.__native.delay = 0; });
    await go('indir'); await page.click('#indirBas'); await toast(page, /İndirme bitti ✓/);
    assert.ok(await page.evaluate(() => window.__native.downloaded.length > 500));
    await go('indir'); assert.match(await page.textContent('main'), /Hepsi indirildi/);
    await page.evaluate(() => { window.__TECVID.S().ayar.kari = 'alafasy'; });
    await go('indir'); await page.click('[data-sil]'); await toast(page, /Silindi/);
    assert.ok(await page.evaluate(() => window.__native.removed.some(p => p.startsWith('ses/ea/'))));
    await page.click('#hepsiniSil'); await page.waitForFunction(() => window.__native.removed.includes('ses'));
    await context.close();
  });

  await check('profiles: add (needs an age), edit, delete with undo, switching and the who-is-studying screen', async () => {
    const { page, context, go, errors } = await open();
    await go('profiller');
    await page.click('[data-duz="yeni"]'); await page.click('[data-kaydet="yeni"]'); await toast(page, /Yaş grubunu seç/);
    await page.fill('[data-form="yeni"] .fAd', ' Beyza '); await page.click('[data-form="yeni"] [data-fy="buyuk"]'); await page.click('[data-kaydet="yeni"]');
    await page.waitForFunction(() => window.__TECVID.PR().liste.length === 2);
    const id = await page.evaluate(() => window.__TECVID.PR().liste[1].id);
    await page.click(`[data-duz="${id}"]`); await page.fill('.fAd', 'Zehra'); await page.click('[data-kaydet]');
    assert.strictEqual(await page.evaluate(() => window.__TECVID.PR().liste[1].ad), 'Zehra');
    await page.evaluate(i => localStorage.setItem('tecvid-ogren.v1.' + i, JSON.stringify({ ilerleme: { u1: { gecti: true } }, gecmis: [{}], cocuk: { d: { x: { y: 3 } } }, siniflar: [{ kod: 'ABC234' }] })), id);
    await page.click(`[data-sil="${id}"]`);
    assert.match(await page.textContent('.modal'), /1 bölüm, 3 yıldız, 1 test/);
    await page.click('.modal >> text=Vazgeç');
    await page.click(`[data-sil="${id}"]`); await page.click('.modal button >> text=Sil');
    await page.waitForFunction(() => window.__TECVID.PR().liste.length === 1);
    await page.click('.geri-al button'); await toast(page, /Geri alındı/);
    assert.strictEqual(await page.evaluate(() => window.__TECVID.PR().liste.length), 2);
    await page.click(`[data-gec="${id}"]`);
    await page.waitForFunction(i => window.__TECVID && window.__TECVID.PR().aktif === i, id);
    await go('profiller'); await page.click(`[data-sil="${id}"]`); await page.click('.modal button >> text=Sil');
    await page.waitForFunction(() => window.__TECVID && window.__TECVID.PR().aktif === 'p1' && window.__TECVID.PR().liste.length === 1);
    assert.strictEqual(await page.evaluate(i => localStorage.getItem('tecvid-ogren.v1.' + i), id), null);
    assert.ok(await page.evaluate(() => window.__TECVID.S().joinedCodes.includes('ABC234')), 'class codes move to another profile so account deletion still finds them');
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('start with several profiles asks who is studying; choosing opens that profile', async () => {
    const storage = { 'tecvid-ogren.profiller': { aktif: 'p1', liste: [{ id: 'p1', ad: 'A', yas: 'buyuk' }, { id: 'p2', ad: '', yas: null }] } };
    const { page, context } = await open({ storage });
    await page.waitForSelector('.profil-kutu');
    await page.click('#yonet'); await page.waitForSelector('.profil-satir');
    await page.evaluate(() => window.__TECVID.git('kimCalisiyor'));
    await page.click('[data-p="p2"]');
    await page.waitForFunction(() => window.__TECVID && window.__TECVID.PR().aktif === 'p2' && document.querySelector('[data-yas]'));
    await context.close();
  });

  await check('welcome: age card then reading level; "I can read" skips the alphabet, "no" opens Elif-Ba', async () => {
    for (const [level, expect] of [['okur', ['e1', 'u0']], ['sifir', []]]) {
      const { page, context, S } = await open({ storage: Object.assign({ 'tecvid-ogren.v1': null }, { 'tecvid-ogren.profiller': { aktif: 'p1', liste: [{ id: 'p1', ad: '', yas: null }] } }) });
      await page.fill('#pAd', 'Ali'); await page.click('[data-yas="buyuk"]');
      await page.click('[data-hg-yazi="1.15"]'); await page.click(`[data-sv="${level}"]`);
      await page.waitForFunction(l => window.__TECVID.S().ayar.seviye === l, level);
      assert.deepStrictEqual(await S('s => Object.keys(s.ilerleme).sort()'), expect);
      await context.close();
    }
  });

  const answerAll = async (page, pickRight) => {
    for (let i = 0; i < 80; i++) {
      if (!await page.$('.secenek')) return i;
      const right = await pickRight(i);
      await page.evaluate(ok => { const d = window.__TECVID.dogru(), o = window.__test.oturum(), q = o.sorular[o.i]; const idx = q.secenek.findIndex(s => (s === d) === ok); document.querySelectorAll('.secenek')[idx].click(); }, right);
      await page.click('#ileri');
      await page.waitForTimeout(20);
    }
    throw new Error('level test did not finish');
  };
  await check('level test: all right skips every topic; all wrong stops after two topics; results can be changed by hand', async () => {
    for (const right of [true, false]) {
      const { page, context, go, S, errors } = await open();
      await go('seviyeUzun'); await page.click('#svBasla'); await page.waitForSelector('#svOkumaAtla'); await page.click('#svOkumaAtla');
      await page.waitForSelector('.secenek');
      await answerAll(page, () => right);
      await page.waitForSelector('[data-sv-cevir]');
      const r = await S('s => s.ayar.svSonuc.konular');
      if (right) { assert.ok(r.every(x => x === 'gecti'), JSON.stringify(r)); assert.strictEqual(await S('s => !!(s.ilerleme.u1.atla && s.ilerleme.u1.gecti)'), true); }
      else { assert.deepStrictEqual(r.slice(0, 2), ['kaldi', 'kaldi']); assert.ok(r.slice(2).every(x => !x)); }
      await page.click('[data-sv-cevir="1"]');
      assert.strictEqual(await S('s => s.ayar.svSonuc.konular[1]'), right ? 'kaldi' : 'gecti');
      assert.strictEqual(await S('s => !!s.ilerleme.u1'), !right);
      await page.click('#svAna');
      assert.deepStrictEqual(errors, []);
      await context.close();
    }
  });

  await check('level test: "I have never seen this" moves on, mixed answers ask two more questions', async () => {
    const { page, context, go, S } = await open();
    await go('seviyeUzun'); await page.click('#svBasla'); await page.click('#svOkumaAtla');
    await page.waitForSelector('#svGormedim'); await page.click('#svGormedim');
    await page.waitForSelector('#svGormedim');
    assert.strictEqual(await page.evaluate(() => window.__test.oturum().sv.sonuc[0]), 'gormedim');
    // topic 2: right, wrong, right -> two extra questions, both right -> passed
    const pattern = [true, false, true, true, true];
    for (const ok of pattern) {
      await page.evaluate(v => { const o = window.__test.oturum(), q = o.sorular[o.i]; document.querySelectorAll('.secenek')[q.secenek.findIndex(s => (s === q.dogru) === v)].click(); }, ok);
      await page.click('#ileri');
    }
    await page.waitForFunction(() => window.__test.oturum().sv.sonuc[1] === 'gecti');
    await context.close();
  });

  await check('level test reading step: records each ayah, grades it and passes the first topic for a good reader', async () => {
    const { page, context, go, S } = await open();
    await page.evaluate(() => { window.__jali = 0; window.Okuma = { modelAc: async () => { }, ayetRaporu: async () => ({ heard: 'abcdefghij', kelimeler: Array.from({ length: 3 }, (_, i) => ({ notes: i < window.__jali ? [{ severity: 'jali' }] : [] })) }) }; });
    await go('seviyeUzun'); await page.click('#svBasla');
    for (const [jali, text] of [[0, /Güzel okudun/], [1, /İyi okudun/], [3, /hata var/]]) {
      await page.waitForSelector('#svOku'); await page.evaluate(j => { window.__jali = j; }, jali);
      await page.click('#svOku'); await page.click('#svOku');
      await page.waitForFunction(s => new RegExp(s).test(document.querySelector('#svOkuSonuc').textContent), text.source);
      await page.click('#svOkuIleri');
    }
    await page.waitForSelector('.secenek');
    await context.close();
  });

  await check('level test reading step: denied microphone and failed check say so', async () => {
    const { page, context, go } = await open();
    await page.evaluate(() => { window.Okuma = { modelAc: async () => { }, ayetRaporu: async () => { throw new Error('model yok'); } }; });
    await go('seviyeUzun'); await page.click('#svBasla'); await page.waitForSelector('#svOku');
    await page.evaluate(() => { window.__media.deny = true; }); await page.click('#svOku'); await toast(page, /Mikrofon izni verilmedi/);
    await page.evaluate(() => { window.__media.deny = false; }); await page.click('#svOku'); await page.click('#svOku');
    await page.waitForFunction(() => /model yok/.test(document.querySelector('#svOkuSonuc').textContent));
    await context.close();
  });

  await check('level questions: each answer gives its starting point, Back returns to the previous question, the long test stays available', async () => {
    const { page, context, go, S, errors } = await open(), screen = () => page.evaluate(() => screenStack[screenStack.length - 1][0]);
    const step = () => page.evaluate(() => +(screenStack[screenStack.length - 1][1][0] || 0));
    const skipped = () => S("s => ['e1', 'u0'].filter(id => s.ilerleme[id] && s.ilerleme[id].atla)");
    await page.evaluate(() => { S.ilerleme = {}; });
    await go('seviyeTespit'); await page.click('#levelYes'); assert.strictEqual(await step(), 1);
    await page.evaluate(() => goBack()); assert.strictEqual(await step(), 0);
    await page.click('#levelYes'); await page.click('#levelYes'); await page.click('#levelNo');
    assert.deepStrictEqual([await skipped(), await S('s => s.ayar.seviye')], [['e1', 'u0'], 'okur']);
    await go('seviyeTespit'); await page.click('#levelYes'); await page.click('#levelNo');
    assert.deepStrictEqual([await skipped(), await S('s => s.ayar.seviye')], [['e1'], 'harf'], 'a skip stated earlier is undone');
    await page.evaluate(() => { S.ilerleme.u0 = { en: 90, deneme: 1, gecti: true }; });
    await go('seviyeTespit'); await page.click('#levelNo'); assert.strictEqual(await screen(), 'elifba');
    assert.deepStrictEqual([await skipped(), await S('s => s.ilerleme.u0.en')], [[], 90], 'a section passed by its own test stays passed');
    await go('seviyeTespit', 3); await page.click('#levelLong'); await page.waitForSelector('#svBasla');
    assert.deepStrictEqual(errors, []); await context.close();
  });

  await check('progress screen: figures, weekly goal, groups, mastery and badges follow the stored data', async () => {
    const now = Date.now(), day = 86400000;
    const gecmis = Array.from({ length: 52 }, (_, i) => ({ id: i + 1, tur: 'bolum', tarih: now - (i % 10) * day, yuzde: i === 0 ? 100 : 80, baslik: 'x' }));
    const srs = {}; for (const [u, box] of [['u1', 6], ['u2', 1], ['u3', 3]]) for (let i = 0; i < 4; i++) srs[`c:${u}:${i}`] = { kutu: box, dogru: 1, yanlis: box < 3 ? 4 : 0, vade: now - 1, son: now };
    const ilerleme = {}; ['e1', 'u0', 'u1', 'u2', 'u3', 'u4'].forEach(id => ilerleme[id] = { gecti: true, en: 90, deneme: 1 });
    const { page, context, go, S, errors } = await open({ storage: { 'tecvid-ogren.v1': Object.assign({}, STATE, { gecmis, srs, ilerleme, seri: { gun: 8, en: 9, son: new Date().toISOString().slice(0, 10) }, gs: { gun: 31, dogru: 20 }, ezber: { 112: { a: 4, tam: true, toplam: 4 } } }) } });
    await go('ilerleme');
    const earned = await page.evaluate(() => [...document.querySelectorAll('.rozetler .kazanildi b')].map(b => b.textContent));
    for (const badge of ['İlk adım', 'Bir hafta', 'Beş bölüm', 'Tam puan', 'Hâfıza', 'Azimli', 'Soru haftası', 'Soru ayı']) assert.ok(earned.includes(badge), badge + ' in ' + earned);
    assert.ok(!earned.includes('Tecvid tamam'));
    assert.match(await page.textContent('.bu-hafta'), /Günün sorusu: 31 gün/);
    await page.click('[data-hhedef="7"]');
    assert.strictEqual(await S('s => s.ayar.haftaHedef'), 7);
    assert.match(await page.textContent('.bu-hafta'), /\/7 gün çalıştın/);
    await page.click('[data-psekme="okumaRaporu"]'); await page.waitForSelector('[data-psekme="okumaRaporu"][aria-selected="true"]');
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('parent summary: a card per child, sharing the week, weekly Sunday notification', async () => {
    const today = new Date().toISOString().slice(0, 10);
    const storage = { 'tecvid-ogren.profiller': { aktif: 'p1', liste: [{ id: 'p1', ad: 'Anne', yas: 'buyuk' }, { id: 'p2', ad: 'Zeynep', yas: 'kucuk' }] }, 'tecvid-ogren.v1.p2': { cocuk: { d: { h1: { y: 3, n: 2, t: Date.now(), last: today, first: today } }, gun: { [today]: 3 }, sure: { [today]: 12 }, hata: { 'ا|ب': 3 } } } };
    const { page, context, go, S } = await open({ storage, init: () => sessionStorage.setItem('hk.secildi', '1') });
    await go('ebeveynOzet');
    assert.match(await page.textContent('.ozet-kart'), /Zeynep/);
    await page.evaluate(() => { navigator.share = undefined; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async s => { window.__clip = s; } } }); });
    await page.click('[data-week-share="p2"]'); await toast(page, /Kopyalandı/);
    assert.match(await page.evaluate(() => window.__clip), /Zeynep[\s\S]*12/);
    await fakeNative(page);
    await go('ebeveynOzet'); await page.check('#haftaOzet');
    await page.waitForFunction(() => window.__native.scheduled.length === 4);
    assert.ok(await page.evaluate(() => window.__native.scheduled.every(n => n.schedule.at.getDay() === 0 && n.schedule.at.getHours() === 19)));
    await page.evaluate(() => { window.__native.scheduled.length = 0; const i = document.querySelector('#haftaSaat'); i.value = '08:15'; i.onchange(); });
    await page.waitForFunction(() => window.__native.scheduled.length === 4 && window.__native.scheduled[0].schedule.at.getMinutes() === 15);
    await page.uncheck('#haftaOzet'); await page.waitForTimeout(200);
    await page.evaluate(() => { window.__native.permission = 'denied'; window.__native.grant = 'denied'; });
    await page.click('#haftaOzet'); await toast(page, /Bildirim izni|izin/);
    assert.strictEqual(await S('s => s.ayar.haftaOzet.acik'), false);
    await context.close();
  });
});
