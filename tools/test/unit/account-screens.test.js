// Sign-in, classes (teacher and student) and account deletion screens, driven by taps against the Firebase fake.
const { run, openPage, profile, check, assert } = require('./harness');
const fb = require('./fake-firebase');

const SEEN = { 'tecvid-ogren.v1': { ayar: { tur: 1, seviye: 'okur' }, gecmis: [], ilerleme: {} } };
const open = async (arg = {}, storage = profile('buyuk'), options = {}) => {
  const p = await openPage(Object.assign({ routes: fb.routes, init: fb.preset, initArg: arg, storage: Object.assign({}, SEEN, storage) }, options));
  p.page.on('dialog', d => d.accept());
  await fb.loadCloud(p.page);
  p.go = (name, ...a) => p.page.evaluate(([n, x]) => window.__TECVID.git(n, ...x), [name, a]);
  p.text = () => p.page.evaluate(() => document.querySelector('#app').innerText);
  return p;
};
const toast = (page, re) => page.waitForFunction(s => new RegExp(s).test(document.body.innerText), re.source);
const waitText = (page, re) => page.waitForFunction(s => new RegExp(s).test(document.querySelector('#app').innerText), re.source);

run(async () => {
  await check('sign-in screen: validation, sign-up with consent, password reset, sign-in, sync and sign-out', async () => {
    const { page, context, go, errors } = await open({ accounts: { 'old@test.dev': 'secret1' } });
    await go('hesap');
    await page.click('#gonder'); assert.strictEqual(await page.textContent('#hata'), 'E-posta ve şifreyi gir.');
    await page.click('#unuttum'); assert.strictEqual(await page.textContent('#hata'), 'Önce e-posta adresini yaz.');
    await page.fill('#eposta', 'old@test.dev'); await page.click('#unuttum'); await toast(page, /Şifre sıfırlama bağlantısı/);
    await page.fill('#sifre', 'bad'); await page.click('#gonder'); await waitText(page, /E-posta veya şifre hatalı/);
    assert.strictEqual(await page.textContent('#gonder'), 'Giriş yap', 'button is usable again after an error');
    await page.click('[data-mod="kayit"]');
    await page.fill('#eposta', 'new@test.dev'); await page.fill('#sifre', 'secret1'); await page.fill('#sifre2', 'secret2'); await page.click('#gonder');
    assert.strictEqual(await page.textContent('#hata'), 'Şifreler aynı değil.');
    await page.fill('#sifre2', 'secret1'); await page.click('#gonder');
    assert.strictEqual(await page.textContent('#hata'), 'Devam etmek için onay kutusunu işaretle.');
    await page.click('#google'); assert.strictEqual(await page.textContent('#hata'), 'Devam etmek için onay kutusunu işaretle.');
    await page.check('#privOk'); await page.click('#gonder');
    await page.waitForFunction(() => Bulut.kullanici() && Bulut.kullanici().email === 'new@test.dev');
    await page.waitForFunction(() => window.__fb.docs['users/uid-newtestdev'] && window.__fb.docs['users/uid-newtestdev'].veri);
    assert.strictEqual(await page.evaluate(() => localStorage.getItem('tecvid-ogren.bulut')), '1');
    await go('hesap'); await waitText(page, /new@test.dev/);
    await page.click('#esitle'); await toast(page, /eşitlendi/);
    await page.evaluate(() => { window.__fb.fail.getDoc = { code: 'unavailable', once: true }; });
    await page.click('#esitle'); await toast(page, /Eşitlenemedi/);
    await page.click('#cikis');
    await page.waitForFunction(() => !Bulut.kullanici() && !localStorage.getItem('tecvid-ogren.bulut'));
    assert.strictEqual(await page.evaluate(() => Object.keys(window.__TECVID.S().ilerleme).length), 0);
    await go('hesap'); await page.click('#google');   // consent was already given at sign-up: no second question
    await page.waitForFunction(() => Bulut.kullanici() && Bulut.kullanici().email === 'google@test.dev');
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('cloud sync: merges the cloud copy, pushes changes and drops a session whose account was deleted elsewhere', async () => {
    const cloud = { ayar: {}, ilerleme: { u1: { en: 90, gecti: true, deneme: 1, son: 5 } }, gecmis: [], siniflar: [{ kod: 'ABC234', ad: 'x' }], degisti: Date.now() + 60000 };
    const { page, context } = await open({ startUser: 'a@test.dev', docs: { 'users/uid-atestdev': { veri: JSON.stringify(cloud), profiller: JSON.stringify([{ id: 'p1', ad: 'T', yas: 'buyuk' }, { id: 'p9', ad: 'Cloud kid', yas: 'cocuk', d: 5 }]) } } });
    await page.waitForFunction(() => window.__TECVID.S().ilerleme.u1 && window.__TECVID.PR().liste.some(p => p.id === 'p9'));
    await page.evaluate(() => { window.__TECVID.S().ilerleme.u2 = { en: 50 }; window.dispatchEvent(new Event('online')); });
    await page.waitForFunction(() => JSON.parse(window.__fb.docs['users/uid-atestdev'].veri).ilerleme.u2);
    await page.evaluate(() => { delete window.__fb.docs['users/uid-atestdev']; window.__fb.fail.reload = { code: 'auth/user-not-found' }; window.dispatchEvent(new Event('online')); });
    await page.waitForFunction(() => !Bulut.kullanici());
    assert.ok(await page.evaluate(() => !window.__fb.docs['users/uid-atestdev']), 'nothing is uploaded again for a deleted account');
    await context.close();
  });

  await check('classes need a sign-in', async () => {
    const { page, context, go, text } = await open();
    for (const [name, arg] of [['sinif'], ['ogrSinif', 'ABC234'], ['sinifDetay', 'ABC234'], ['sinifRapor', 'ABC234']]) { await go(name, ...(arg ? [arg] : [])); assert.match(await text(), /Önce giriş yap/, name); }
    await go('hesapSil'); await waitText(page, /Hesap/);
    await context.close();
  });

  const today = new Date().toISOString().slice(0, 10);
  const ozet = { gecilen: 3, toplam: 25, ort: 88, ezAyet: 6, ok: [4, 3], seri: 2, b: { u1: [90, 1] }, son: [{ k: 'u1', b: 'Ders', y: 90, t: Date.now() }], ez: { 112: [4, 1], 113: [2, 0] }, ko: { [today]: 3 }, test: 4, tekrar: 1 };
  const classDocs = {
    'classes/ABC234': { hocaUid: 'uid-hocatestdev', ad: 'Cuma <b>kursu</b>', olusturma: { __ts: 1000 } },
    'classes/ZZZ999': { hocaUid: 'uid-hocatestdev', ad: 'İkinci', olusturma: { __ts: 2000 } },
    'classes/ABC234/ogrenciler/s1': { ad: 'Ayşe <img src=x onerror=window.__xss=1>', ozet, guncelleme: { __ts: Date.now() }, onay: true },
    'classes/ABC234/ogrenciler/s2': { ad: 'Bilal', ozet: { gecilen: 1, cocuk: true, yildiz: 5, dk: { h1: 3 } }, guncelleme: { __ts: Date.now() } },
    'classes/ABC234/ogrenciler/s3': { ad: 'Cem', ozet: {}, guncelleme: { __ts: Date.now() }, onay: false },
    'classes/ABC234/ogrenciler/s4': { ad: 'Davut', ozet: {}, guncelleme: { __ts: Date.now() }, onay: false },
    'classes/ABC234/dinletme/r1': { ogrUid: 's1', ad: 'Ayşe', n: 112, ses: 'AAAA', mime: 'audio/webm', sure: 12, tarih: Date.now() }
  };

  await check('teacher: class list, approval, rejection, homework for all classes, reading homework, grading, ranking, delete', async () => {
    const { page, context, go, errors } = await open({ startUser: 'hoca@test.dev', docs: classDocs });
    const doc = path => page.evaluate(p => window.__fb.docs[p], path);
    await go('sinif'); await waitText(page, /İkinci/);
    assert.deepStrictEqual(await page.evaluate(() => [...document.querySelectorAll('#siniflarim .bolum small')].map(e => e.textContent)), ['ZZZ999', 'ABC234']);
    await page.click('#olustur'); assert.strictEqual(await page.textContent('#hata2'), 'Sınıfa bir ad ver.');
    await go('sinifDetay', 'ABC234'); await waitText(page, /Onay bekleyenler \(2\)/);
    await page.waitForFunction(() => window.__fb.docs['classes/ABC234'].yildiz === 5);
    assert.strictEqual(await page.evaluate(() => window.__xss), undefined, 'student data never becomes markup');
    await page.click('[data-onayla="s3"]'); await page.waitForFunction(() => window.__fb.docs['classes/ABC234/ogrenciler/s3'].onay === true);
    await waitText(page, /Onay bekleyenler \(1\)/);
    await page.click('[data-reddet="s4"]'); await page.waitForFunction(() => !window.__fb.docs['classes/ABC234/ogrenciler/s4']);
    await page.waitForSelector('#topluSatir:not([hidden])');
    await page.selectOption('#odevBirim', 'u1'); await page.fill('#odevSon', '2030-01-02'); await page.fill('#odevNot', ' tekrar '); await page.check('#odevToplu'); await page.click('#odevKaydet');
    await page.waitForFunction(() => window.__fb.docs['classes/ZZZ999'].odev && window.__fb.docs['classes/ABC234'].odev);
    assert.strictEqual((await doc('classes/ABC234')).odev.not, 'tekrar');
    await page.click('[data-oks="5"]'); await page.click('#okKaydet');
    await page.waitForFunction(() => (window.__fb.docs['classes/ABC234'].okuma || {}).sayfa === 5);
    await page.waitForSelector('[data-puan="iyi"]');
    await page.fill('[data-not="r1"]', 'güzel'); await page.click('[data-puan="iyi"]');
    await page.waitForFunction(() => window.__fb.docs['classes/ABC234/dinletme/r1'].puan === 'iyi');
    for (const key of ['ad', 'ort', 'ok', 'seri']) { await page.click(`#sirala [data-sirala="${key}"]`); assert.strictEqual(await page.evaluate(k => document.querySelector('#sirala th.aktif').dataset.sirala === k, key), true); }
    await page.evaluate(() => { window.__shared = []; navigator.share = async d => window.__shared.push(d.text); });
    await page.click('#paylas'); await page.waitForFunction(() => window.__shared.some(s => s.includes('ABC234')));
    await page.click('[data-dsil="r1"]'); await page.waitForFunction(() => !window.__fb.docs['classes/ABC234/dinletme/r1']);
    await page.waitForSelector('[data-cikar="s2"]', { state: 'attached' });
    await page.click('#yenile'); await page.waitForSelector('[data-cikar="s2"]', { state: 'attached' });
    await page.evaluate(() => document.querySelector('[data-cikar="s2"]').click());
    await page.waitForFunction(() => !window.__fb.docs['classes/ABC234/ogrenciler/s2']);
    await go('sinifRapor', 'ABC234'); await waitText(page, /Metin olarak paylaş/);
    assert.match(await page.textContent('.rapor-tablo'), /Ayşe/);
    await page.click('#raporPaylas'); await page.waitForFunction(() => window.__shared.some(s => s.includes('Ayşe') && s.includes('Ödev')));
    await page.evaluate(() => { navigator.share = undefined; window.print = () => { window.__printed = true; }; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async s => { window.__clip = s; } } }); });
    await page.click('#raporPaylas'); await page.waitForFunction(() => window.__clip && window.__clip.includes('ABC234'));
    await page.click('#raporYazdir'); assert.strictEqual(await page.evaluate(() => window.__printed), true);
    await go('sinifDetay', 'ABC234'); await page.waitForSelector('#sinifSil');
    await page.click('#paylas'); await page.waitForFunction(() => window.__clip.includes('Profil'));
    await page.click('#sinifSil');
    await page.waitForFunction(() => !Object.keys(window.__fb.docs).some(k => k.startsWith('classes/ABC234')));
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('teacher: errors are shown with a retry; missing class says so', async () => {
    const { page, context, go } = await open({ startUser: 'hoca@test.dev', docs: classDocs });
    await page.evaluate(() => { window.__fb.fail.getDocs = { code: 'unavailable', once: true }; });
    await go('sinifDetay', 'ABC234'); await page.waitForSelector('#tekrarDene'); await page.click('#tekrarDene'); await page.waitForSelector('#sinifSil');
    await go('sinifDetay', 'NOPE22'); await waitText(page, /bulunamadı/);
    await page.evaluate(() => { window.__fb.fail.getDocs = { code: 'unavailable', once: true }; });
    await go('sinifRapor', 'ABC234'); await page.waitForSelector('#sr .hata');
    await page.evaluate(() => { window.__fb.fail.getDocsFromServer = { code: 'unavailable', once: true }; });
    await go('sinif'); await page.waitForSelector('#siniflarim .hata');
    await page.evaluate(() => { window.__fb.fail.setDoc = { code: 'unavailable', once: true }; });
    await page.fill('#sinifAd', 'Yeni'); await page.click('#olustur'); await page.waitForFunction(() => document.querySelector('#hata2').textContent);
    await page.click('#olustur'); await waitText(page, /Yeni/);
    await context.close();
  });

  await check('student: join validation, waiting for approval, homework on home, leaving removes own data', async () => {
    const odev = { birim: 'u1', son: '2000-01-01', not: 'çalış' };
    const docs = Object.assign({}, classDocs, { 'classes/ABC234': Object.assign({}, classDocs['classes/ABC234'], { ad: 'Kurs', odev, okuma: { sayfa: 2 }, yildiz: 12 }) });
    const { page, context, go, errors } = await open({ startUser: 'ogr@test.dev', docs });
    await go('sinif'); await page.waitForSelector('#katil');
    const err = () => page.textContent('#hata1');
    await page.fill('#kod', 'ab'); await page.click('#katil'); assert.strictEqual(await err(), 'Sınıf kodu 6 karakterdir.');
    await page.fill('#kod', 'qqqqqq'); await page.fill('#ad', ''); await page.click('#katil'); assert.strictEqual(await err(), 'Adını yaz.');
    await page.fill('#ad', 'Ali'); await page.click('#katil'); await waitText(page, /Bu kodla bir sınıf bulunamadı/);
    await page.fill('#kod', 'abc234'); await page.click('#katil');
    await waitText(page, /Hocanın onayı bekleniyor/);
    await waitText(page, /Ödev:/);
    assert.match(await page.textContent('#ogrOdev'), /Okuma ödevi: her gün 2 sayfa/);
    assert.ok(await page.evaluate(() => { const k = window.__TECVID.S().kuran; return k.odevSayfa === 2 && k.hedef >= 2; }), 'the daily goal is never below the homework');
    await page.click('#ozetGonder'); await toast(page, /İlerlemen gönderildi/);
    await go('ana'); await waitText(page, /Her gün 2 sayfa/);
    assert.match(await page.textContent('#odevYer'), /Ödev.*Kurs/s);
    await go('sinif'); await page.fill('#kod', 'abc234').catch(async () => { await page.click('summary >> text=Başka bir sınıfa katıl'); await page.fill('#kod', 'abc234'); });
    await page.click('#katil'); assert.strictEqual(await err(), 'Bu sınıftasın zaten.');
    await go('ogrSinif', 'ABC234'); await page.waitForSelector('#ayril'); await page.click('#ayril');
    await page.waitForFunction(() => !window.__fb.docs['classes/ABC234/ogrenciler/uid-ogrtestdev']);
    assert.strictEqual(await page.evaluate(() => window.__TECVID.S().siniflar.length), 0);
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('student: a class the teacher closed is dropped with a message; a removed student is told so', async () => {
    const storage = Object.assign({}, profile('buyuk'), { 'tecvid-ogren.v1': { ayar: { tur: 1, seviye: 'okur' }, gecmis: [], ilerleme: {}, siniflar: [{ kod: 'GONE22', ad: 'Ali', sinifAd: 'Eski' }, { kod: 'ABC234', ad: 'Ali', sinifAd: 'Kurs' }] } });
    const { page, context, go } = await open({ startUser: 'ogr@test.dev', docs: classDocs }, storage);
    await go('ogrSinif', 'ABC234'); await waitText(page, /kaydın yok/);
    await go('ogrSinif', 'GONE22'); await toast(page, /sınıfı kapatıldı/);
    await page.waitForFunction(() => !window.__TECVID.S().siniflar.some(c => c.kod === 'GONE22'));
    await context.close();
  });

  const fillDelete = async (page, go, password, local) => {
    await go('hesapSil'); await page.waitForFunction(() => !document.querySelector('#delOk').disabled);
    if (password !== null) await page.fill('#delPassword', password);
    if (local) await page.check('#delLocal');
  };
  await check('delete account screen: password required, wrong password keeps the account, keeping local progress', async () => {
    const storage = Object.assign({}, profile('buyuk'), { 'tecvid-ogren.v1': { ayar: { tur: 1, seviye: 'okur' }, gecmis: [], ilerleme: { u1: { en: 90, gecti: true } }, siniflar: [{ kod: 'ABC234', ad: 'a' }] } });
    const { page, context, go, errors } = await open({ startUser: 'hoca@test.dev', accounts: { 'hoca@test.dev': 'secret1' }, docs: classDocs }, storage);
    await fillDelete(page, go, '', false);
    assert.match(await page.textContent('#delOwn'), /Hocası olduğun 2 sınıf/);
    await page.click('#delOk'); assert.strictEqual(await page.textContent('#delError'), 'Şifreni yaz.');
    await page.fill('#delPassword', 'wrong'); await page.click('#delOk'); await page.click('.modal >> text=Evet, sil');
    await page.waitForFunction(() => /Şifre hatalı.*silinmedi/.test(document.querySelector('#delError').textContent));
    await page.fill('#delPassword', 'secret1'); await page.click('#delOk'); await page.click('.modal >> text=Vazgeç');
    assert.ok(await page.evaluate(() => !!Bulut.kullanici()));
    await page.evaluate(() => { window.__fb.fail.deleteDoc = { code: 'unavailable', once: true }; });
    await page.click('#delOk'); await page.click('.modal >> text=Evet, sil');
    await page.waitForFunction(() => /bir kısmı silindi/.test(document.querySelector('#delError').textContent));
    await page.click('#delOk'); await page.click('.modal >> text=Evet, sil');
    await toast(page, /Hesabın silindi/);
    assert.strictEqual(await page.evaluate(() => window.__TECVID.S().ilerleme.u1.en), 90);
    assert.deepStrictEqual(await page.evaluate(() => window.__TECVID.S().siniflar), []);
    assert.deepStrictEqual(await page.evaluate(() => Object.keys(window.__fb.docs).filter(k => /^users|OWN|ABC234$/.test(k))), []);
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('delete account screen: also erasing this phone leaves only language and theme', async () => {
    const { page, context, go } = await open({ startUser: 'a@test.dev', accounts: { 'a@test.dev': 'secret1' } });
    await page.evaluate(() => { localStorage.setItem('tecvid-ogren.meetings.v1', 'old data'); localStorage.setItem('tecvid-ogren.renk', 'mor'); window.__TECVID.S().ilerleme.u1 = { en: 90 };
      return new Promise(done => { const r = indexedDB.open('tecvid-notses', 1); r.onupgradeneeded = () => r.result.createObjectStore('s'); r.onsuccess = () => { const x = r.result.transaction('s', 'readwrite'); x.objectStore('s').put('v', 'k'); x.oncomplete = () => { r.result.close(); done(); }; }; }); });
    await fillDelete(page, go, 'secret1', true);
    await page.click('#delOk'); await page.click('.modal >> text=Evet, sil');
    await page.waitForFunction(() => window.__TECVID && !window.__TECVID.S().ilerleme.u1 && !localStorage.getItem('tecvid-ogren.bulut'), null, { timeout: 30000 });
    assert.strictEqual(await page.evaluate(() => new Promise(done => { const r = indexedDB.open('tecvid-notses'); r.onsuccess = () => { const q = r.result.transaction('s').objectStore('s').count(); q.onsuccess = () => done(q.result); }; })), 0);
    assert.strictEqual(await page.evaluate(() => localStorage.getItem('tecvid-ogren.meetings.v1')), 'old data', 'data of the removed meeting feature is never deleted');
    await context.close();
  });

  await check('delete account screen: also erasing this phone keeps the colour and the light/dark theme', async () => {
    const storage = Object.assign({}, profile('buyuk'), { 'tecvid-ogren.v1': { ayar: { tur: 1, seviye: 'okur', renk: 'mor', tema: 'koyu' }, gecmis: [], ilerleme: {} } });
    const { page, context, go } = await open({ startUser: 'a@test.dev', accounts: { 'a@test.dev': 'secret1' } }, storage);
    await fillDelete(page, go, 'secret1', true);
    await page.click('#delOk'); await page.click('.modal >> text=Evet, sil');
    await page.waitForFunction(() => window.__TECVID && !localStorage.getItem('tecvid-ogren.bulut') && !window.__TECVID.S().ayar.seviye, null, { timeout: 30000 });
    const look = await page.evaluate(() => [document.documentElement.dataset.renk, document.documentElement.dataset.tema]);
    await context.close();
    assert.deepStrictEqual(look, ['mor', 'koyu']);
  });
});
