// Account and class cloud layer (www/js/bulut.js) against an in-memory Firebase fake.
const { run, openPage, profile, check, assert } = require('./harness');
const fb = require('./fake-firebase');

const open = async (arg = {}, options = {}) => {
  const p = await openPage(Object.assign({ routes: fb.routes, init: fb.preset, initArg: arg, storage: profile('buyuk') }, options));
  await fb.loadCloud(p.page);
  return p;
};
// runs an async page function and returns { value } or { error }
const call = (page, fn, arg) => page.evaluate(async ([src, a]) => { try { return { value: await eval(src)(a) }; } catch (e) { return { error: e.message, partial: !!e.partial }; } }, [fn.toString(), arg]);

run(async () => {
  await check('account: sign up, wrong password, sign in, reset and sign out, with Turkish error texts', async () => {
    const { page, context } = await open();
    assert.strictEqual((await call(page, () => Bulut.kayit(' a@test.dev ', '123'))).error, 'Şifre en az 6 karakter olmalı.');
    assert.strictEqual((await call(page, () => Bulut.kayit('a@test.dev', 'secret1'))).value.email, 'a@test.dev');
    assert.strictEqual((await call(page, () => Bulut.kayit('a@test.dev', 'secret1'))).error, 'Bu e-posta ile zaten bir hesap var. Giriş yap sekmesini kullan.');
    await call(page, () => Bulut.cikis());
    assert.strictEqual(await page.evaluate(() => Bulut.kullanici()), null);
    assert.strictEqual((await call(page, () => Bulut.giris('a@test.dev', 'nope'))).error, 'E-posta veya şifre hatalı.');
    assert.strictEqual((await call(page, () => Bulut.giris('a@test.dev', 'secret1'))).value.uid, 'uid-atestdev');
    await call(page, () => Bulut.sifreSifirla(' a@test.dev '));
    assert.strictEqual(await page.evaluate(() => window.__fb.resetSent), 'a@test.dev');
    await page.evaluate(() => { window.__fb.fail.reset = 'auth/too-many-requests'; window.__fb.fail.signIn = 'weird/code'; });
    assert.strictEqual((await call(page, () => Bulut.sifreSifirla('a@test.dev'))).error, 'Çok fazla deneme yapıldı. Biraz bekleyip tekrar dene.');
    assert.strictEqual((await call(page, () => Bulut.giris('a@test.dev', 'secret1'))).error, 'Firebase: weird/code');
    await context.close();
  });

  await check('account: English error texts when the UI is English', async () => {
    const { page, context } = await open({}, { lang: 'en' });
    assert.strictEqual((await call(page, () => Bulut.giris('x@test.dev', 'y'))).error, 'Wrong email or password.');
    assert.strictEqual((await call(page, () => Bulut.sinifOlustur('A'))).error, 'You need to sign in first.');
    await context.close();
  });

  await check('google on the web: popup sign-in; closed, blocked and wrong-domain popups explain themselves', async () => {
    const { page, context } = await open();
    for (const [code, text] of [['auth/popup-closed-by-user', 'Google girişi iptal edildi.'], ['auth/popup-blocked', 'Açılır pencere engellendi. Tarayıcı ayarlarından izin ver ya da e-postayla giriş yap.'], ['auth/unauthorized-domain', 'Google girişi bu adreste henüz açık değil. Şimdilik e-postayla giriş yap.'], ['auth/network-request-failed', 'İnternet bağlantısı yok. Bağlanınca tekrar dene.']]) {
      await page.evaluate(c => { window.__fb.fail.popup = { code: c, once: true }; }, code);
      assert.strictEqual((await call(page, () => Bulut.googleIle())).error, text);
    }
    assert.strictEqual((await call(page, () => Bulut.googleIle())).value.email, 'google@test.dev');
    assert.strictEqual(await page.evaluate(() => Bulut.hesapTuru()), 'google');
    assert.ok(!(await call(page, () => Bulut.hesapDogrula())).error);
    assert.ok(await page.evaluate(() => window.__fb.calls.includes('reauthPopup')));
    await context.close();
  });

  await check('google on Android: native plugin, credential manager fallback, cancel and failure', async () => {
    const { page, context } = await open();
    await page.evaluate(() => {
      window.Capacitor = { isNativePlatform: () => true };
      window.__plugin = null; window.capEklenti = () => window.__plugin;
    });
    assert.strictEqual((await call(page, () => Bulut.googleIle())).error, 'Google girişi şu an kullanılamıyor.');
    const script = async (steps) => { await page.evaluate(s => { window.__n = []; window.__out = 0; window.__plugin = { signOut: async () => { window.__out++; }, signInWithGoogle: async o => { window.__n.push(o || null); const r = s[window.__n.length - 1]; if (r.error) throw new Error(r.error); return r; } }; }, steps); return call(page, () => Bulut.googleIle()); };
    assert.strictEqual((await script([{ error: 'canceled by user' }])).error, 'Google girişi iptal edildi.');
    assert.strictEqual((await script([{ error: '[16] Account reauth failed' }, { credential: { idToken: 't' } }])).value.email, 'google@test.dev');
    assert.deepStrictEqual(await page.evaluate(() => window.__n), [null, { useCredentialManager: false }]);
    assert.strictEqual((await script([{ error: 'first' }, { error: 'cancelled' }])).error, 'Google girişi iptal edildi.');
    assert.strictEqual((await script([{ error: 'first' }, { error: 'second' }])).error, 'Google girişi başarısız: second (first)');
    assert.strictEqual((await script([{}])).error, 'Google girişi tamamlanamadı.');
    await page.evaluate(() => { window.__fb.fail.credential = { code: 'auth/user-mismatch', once: true }; });
    assert.strictEqual((await script([{ credential: { idToken: 't' } }])).error, 'Başka bir Google hesabı seçtin. Bu hesapla giriş yaptığın Google hesabını seç.');
    await call(page, () => Bulut.cikis());
    assert.strictEqual(await page.evaluate(() => window.__out), 1);
    await context.close();
  });

  await check('profile data: p1 goes to users/{uid}, other profiles below it; signed out does nothing', async () => {
    const { page, context } = await open();
    assert.deepStrictEqual(await call(page, async () => [await Bulut.indir('p1'), await Bulut.profilIndir(), await Bulut.yukle({}, 'p1'), await Bulut.profilSil('p2')]), { value: [null, null, undefined, undefined] });
    await page.evaluate(() => window.__fb.signIn('p@test.dev'));
    const r = (await call(page, async () => {
      await Bulut.yukle({ x: 1 }, 'p1'); await Bulut.yukle({ x: 2 }, 'p2'); await Bulut.profilYukle({ liste: [{ id: 'p1' }] });
      const before = [await Bulut.indir('p1'), await Bulut.indir('p2'), await Bulut.indir('nope'), await Bulut.profilIndir()];
      await Bulut.profilSil('p1'); await Bulut.profilSil('p2');
      return { before, docs: Object.keys(window.__fb.docs).filter(k => k.startsWith('users/uid-ptestdev')).sort(), mail: window.__fb.docs['users/uid-ptestdev'].eposta };
    })).value;
    assert.deepStrictEqual(r.before.slice(0, 3), [{ x: 1 }, { x: 2 }, null]);
    assert.deepStrictEqual(r.before[3], { liste: [{ id: 'p1' }] });
    assert.deepStrictEqual(r.docs, ['users/uid-ptestdev']);
    assert.strictEqual(r.mail, 'p@test.dev');
    await context.close();
  });

  await check('classes: create, join (waiting), approve, homework, stars, recordings, evaluate, leave, delete', async () => {
    const { page, context } = await open({ startUser: 'hoca@test.dev' });
    const r = (await call(page, async () => {
      const F = window.__fb, out = {};
      const code = await Bulut.sinifOlustur('X'.repeat(80)); out.code = code; out.name = F.docs['classes/' + code].ad.length;
      out.mine = (await Bulut.siniflarim()).map(c => c.kod);
      F.signIn('ogr@test.dev');
      out.join = await Bulut.sinifaKatil(code, 'Ali', { gecilen: 1 });
      out.again = (await Bulut.sinifaKatil(code, 'Ali B', null)).bekliyor;
      out.member = (await Bulut.uyelik(code)).onay;
      await Bulut.ozetGonder(code, 'Ali C', { gecilen: 2 }); await Bulut.ozetGonder('', 'x', {});
      await Bulut.dinletGonder(code, { n: 112 }); await Bulut.dinletGonder(code, { n: 113 });
      out.own = (await Bulut.dinletmelerim(code)).length;
      F.signIn('hoca@test.dev');
      await Bulut.ogrenciOnayla(code, 'uid-ogrtestdev');
      await Bulut.sinifYildiz(code, 7); await Bulut.odevVer(code, { birim: 'u1' }); await Bulut.okumaOdevVer(code, { sayfa: 2 });
      out.cls = await Bulut.sinifGetir(code);
      await Bulut.odevVer(code, null); await Bulut.okumaOdevVer(code, null);
      out.cleared = (await Bulut.sinifGetir(code)).odev;
      out.students = await Bulut.ogrenciler(code);
      const rec = await Bulut.dinletmeler(code); await Bulut.dinletmeDegerlendir(code, rec[0].id, 'iyi', 'n'.repeat(400));
      out.graded = (await Bulut.dinletmeler(code)).find(d => d.id === rec[0].id); await Bulut.dinletmeSil(code, rec[1].id);
      F.signIn('ogr@test.dev'); await Bulut.siniftanAyril(code); out.left = await Bulut.uyelik(code); out.recLeft = (await Bulut.dinletmelerim(code)).length;
      await Bulut.sinifaKatil(code, 'Ali', {}); await Bulut.dinletGonder(code, { n: 1 });
      F.signIn('hoca@test.dev'); await Bulut.ogrenciCikar(code, 'uid-ogrtestdev'); out.removed = (await Bulut.ogrenciler(code)).length;
      await Bulut.sinifSil(code); out.after = Object.keys(F.docs).filter(k => k.includes(code));
      return out;
    }));
    assert.ok(!r.error, r.error);
    const v = r.value;
    assert.match(v.code, /^[A-HJ-NP-Z2-9]{6}$/); assert.strictEqual(v.name, 60); assert.deepStrictEqual(v.mine, [v.code]);
    assert.strictEqual(v.join.bekliyor, true); assert.strictEqual(v.again, true); assert.strictEqual(v.member, false); assert.strictEqual(v.own, 2);
    assert.strictEqual(v.cls.yildiz, 7); assert.deepStrictEqual(v.cls.odev, { birim: 'u1' }); assert.deepStrictEqual(v.cls.okuma, { sayfa: 2 }); assert.strictEqual(v.cleared, null);
    assert.strictEqual(v.students[0].ad, 'Ali C'); assert.strictEqual(v.students[0].onay, true); assert.ok(v.students[0].guncelleme > 0);
    assert.strictEqual(v.graded.puan, 'iyi'); assert.strictEqual(v.graded.not.length, 300);
    assert.strictEqual(v.left, null); assert.strictEqual(v.recLeft, 0); assert.strictEqual(v.removed, 0); assert.deepStrictEqual(v.after, []);
    await context.close();
  });

  await check('classes: unknown code, permission and network failures give readable errors', async () => {
    const { page, context } = await open({ startUser: 'ogr@test.dev' });
    assert.strictEqual((await call(page, () => Bulut.sinifaKatil('NOPE22', 'a'))).error, 'Bu kodla bir sınıf bulunamadı.');
    assert.strictEqual((await call(page, () => Bulut.sinifGetir('NOPE22'))).value, null);
    const cases = [['getDoc', () => Bulut.sinifGetir('A')], ['getDocsFromServer', () => Bulut.siniflarim()], ['getDoc', () => Bulut.uyelik('A')], ['updateDoc', () => Bulut.ogrenciOnayla('A', 'b')], ['updateDoc', () => Bulut.sinifYildiz('A', 1)],
      ['getDocsFromServer', () => Bulut.siniftanAyril('A')], ['getDocs', () => Bulut.ogrenciler('A')], ['updateDoc', () => Bulut.odevVer('A', null)], ['updateDoc', () => Bulut.okumaOdevVer('A', null)], ['deleteDoc', () => Bulut.ogrenciCikar('A', 'b')],
      ['getDocs', () => Bulut.dinletmelerim('A')], ['getDocs', () => Bulut.dinletmeler('A')], ['updateDoc', () => Bulut.dinletmeDegerlendir('A', 'b', 'iyi')], ['deleteDoc', () => Bulut.dinletmeSil('A', 'b')], ['getDocsFromServer', () => Bulut.sinifSil('A')], ['addDoc', () => Bulut.dinletGonder('A', {})]];
    for (const [op, fn] of cases) {
      await page.evaluate(o => { window.__fb.fail[o] = { code: 'unavailable', once: true }; }, op);
      const r = await call(page, fn);
      assert.ok(r.error && !/Firebase/.test(r.error), `${op} ${fn}: ${r.error}`);
    }
    await page.evaluate(() => { window.__fb.fail.addDoc = { code: 'permission-denied', once: true }; });
    assert.match((await call(page, () => Bulut.dinletGonder('A', {}))).error, /^Gönderilemedi: hocan/);
    await page.evaluate(() => { window.__fb.fail.getDocs = { code: 'permission-denied', once: true }; });
    assert.strictEqual((await call(page, () => Bulut.ogrenciler('A'))).error, 'Bu işlem için izin yok. Sınıf kodunu kontrol et.');
    await page.evaluate(() => { window.__fb.fail.setDoc = 'permission-denied'; window.__fb.fail.getDoc = 'permission-denied'; });
    assert.strictEqual((await call(page, () => Bulut.sinifOlustur('A'))).error, 'Bu işlem için izin yok. Sınıf kodunu kontrol et.');
    await page.evaluate(() => { window.__fb.fail = { getDoc: 'unavailable' }; });
    assert.ok((await call(page, () => Bulut.sinifOlustur('A'))).error);
    await context.close();
  });

  await check('classes: five taken codes in a row give up', async () => {
    const { page, context } = await open({ startUser: 'h@test.dev' });
    await page.evaluate(() => { Math.random = () => 0; window.__fb.docs['classes/AAAAAA'] = { ad: 'x' }; });
    assert.strictEqual((await call(page, () => Bulut.sinifOlustur('A'))).error, 'Sınıf kodu üretilemedi, tekrar dene.');
    await context.close();
  });

  await check('account: deleted elsewhere signs this device out; other errors are thrown', async () => {
    const { page, context } = await open();
    assert.strictEqual((await call(page, () => Bulut.hesapVarMi())).value, false);
    await page.evaluate(() => window.__fb.signIn('a@test.dev'));
    assert.strictEqual((await call(page, () => Bulut.hesapVarMi())).value, true);
    await page.evaluate(() => { window.__fb.fail.reload = { code: 'auth/network-request-failed', once: true }; });
    assert.ok((await call(page, () => Bulut.hesapVarMi())).error);
    await page.evaluate(() => { window.__fb.fail.reload = { code: 'auth/user-not-found', once: true }; });
    assert.strictEqual((await call(page, () => Bulut.hesapVarMi())).value, false);
    assert.strictEqual(await page.evaluate(() => Bulut.kullanici()), null);
    await context.close();
  });

  const seed = {
    'users/uid-atestdev': { veri: JSON.stringify({ joinedCodes: ['AAA222'], siniflar: [{ kod: 'BBB333' }] }) },
    'users/uid-atestdev/profiller/p2': { veri: JSON.stringify({ sinif: { kod: 'CCC444' } }) },
    'users/uid-atestdev/profiller/p3': { veri: '{broken' },
    'classes/AAA222/ogrenciler/uid-atestdev': { ad: 'me' },
    'classes/AAA222/dinletme/r1': { ogrUid: 'uid-atestdev' },
    'classes/AAA222/dinletme/r2': { ogrUid: 'someone' },
    'classes/OWN555': { hocaUid: 'uid-atestdev' }, 'classes/OWN555/ogrenciler/x': {}, 'classes/OWN555/dinletme/y': { ogrUid: 'x' },
    'users/other': { veri: '{}' }
  };
  await check('delete account: confirms first, erases memberships, own classes, profiles and the user, nothing else', async () => {
    const { page, context } = await open({ docs: seed, accounts: { 'a@test.dev': 'secret1' }, startUser: 'a@test.dev' });
    assert.strictEqual((await call(page, () => Bulut.hesapDogrula('bad'))).error, 'Şifre hatalı.');
    await page.evaluate(() => { window.__fb.fail.reauth = { code: 'auth/too-many-requests', once: true }; });
    assert.strictEqual((await call(page, () => Bulut.hesapDogrula('secret1'))).error, 'Çok fazla deneme yapıldı. Biraz bekleyip tekrar dene.');
    assert.ok(!(await call(page, () => Bulut.hesapDogrula('secret1'))).error);
    await page.evaluate(() => { window.__fb.fail.deleteUser = { code: 'auth/requires-recent-login', once: true }; });
    const r = await call(page, () => Bulut.hesapSil(['DDD666'], 'secret1'));
    assert.ok(!r.error, r.error);
    assert.deepStrictEqual(await page.evaluate(() => Object.keys(window.__fb.docs).sort()), ['classes/AAA222/dinletme/r2', 'users/other']);
    assert.strictEqual(await page.evaluate(() => window.__fb.deletedUser), 'a@test.dev');
    await context.close();
  });
  await check('delete account: a failure before anything is erased is not "partial", a later one is', async () => {
    const { page, context } = await open({ docs: seed, accounts: { 'a@test.dev': 'secret1' }, startUser: 'a@test.dev' });
    await page.evaluate(() => { window.__fb.fail.getDocFromServer = { code: 'unavailable', once: true }; });
    let r = await call(page, () => Bulut.hesapSil([], 'secret1'));
    assert.ok(r.error && !r.partial, JSON.stringify(r));
    await page.evaluate(() => { window.__fb.fail.deleteDoc = { code: 'unavailable', once: true }; });
    r = await call(page, () => Bulut.hesapSil([], 'secret1'));
    assert.ok(r.error && r.partial, JSON.stringify(r));
    await page.evaluate(() => { window.__fb.fail.deleteUser = { code: 'auth/requires-recent-login' }; });
    r = await call(page, () => Bulut.hesapSil([], 'secret1'));
    assert.strictEqual(r.error, 'Güvenlik için yeniden onay gerekiyor.');
    await page.evaluate(() => { window.__fb.fail = {}; window.Capacitor = { isNativePlatform: () => true }; window.__out = 0; window.capEklenti = () => ({ signOut: async () => { window.__out++; } }); });
    r = await call(page, () => Bulut.hesapSil([], 'secret1'));
    assert.ok(!r.error, r.error);
    assert.strictEqual(await page.evaluate(() => window.__out), 1);
    await context.close();
  });
});
