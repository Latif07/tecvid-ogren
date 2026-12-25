// Duman testi: uygulama açılıyor mu, ekranlar hata vermeden çiziliyor mu?
// Çalıştır: npm run test:smoke   (Playwright gerekir: npm i -D playwright)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../../www');
const TIP = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css',
  '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.wasm': 'application/wasm', '.mjs': 'text/javascript', '.onnx': 'application/octet-stream' };

// Test dış ağa çıkmaz: yalnız localhost; Firebase/ses siteleri gibi dış istekler hemen reddedilir (CI'da takılıp sayfanın 'load' olayını geciktirmesin)
const yerelContext = async (tarayici, ops) => { const c = await tarayici.newContext(ops); await c.route(u => u.hostname !== 'localhost', r => r.abort()); return c; };

const sunucu = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TIP[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});

// Çizilmesi gereken ekranlar: [ad, argüman üreten kod (tarayıcıda çalışır, dizi döndürür)].
// Yeni ekran eklenince buraya ekle. Argümanlar ders/sûre gibi gerçek verilerden alınır.
const U0 = 'TC.U.filter(u => !u.ara)[0].id';
const EKRANLAR = [
  ['ana'], ['cocukSure'], ['reciteToElder'], ['cocukOyun'], ['pearlDiver'], ['ayahTrain'], ['letterSky'], ['ramadanPath'], ['tecvid'], ['tecvid', "['tumu']"], ['yenilikler'], ['gunluk'], ['ilerleme'], ['testler'], ['gecmis', "['zayifKonu']"], ['gecmis'],
  ['ders', `[${U0}]`], ['ders', `[${U0}, 'ders']`], ['sinavGiris', '[TC.U.find(u => u.ara).id]'],
  ['hesap'], ['sinif'], ['indir'], ['profil'], ['profiller'], ['ayarlar'], ['kimCalisiyor'], ['hosgeldin'],
  ['seviyeTespit'], ['sureler'], ['kuranDinle'], ['kuralAra'], ['yerImleri'], ['kariSec'], ['hocamiBul'],
  ['sayfa', '[1]'], ['sure', '[1]'], ['sure', '[2]'], ['sureTest', '[1]'], ['sureTecvid', '[1, 1]'], ['sureTecvidSec'],
  ['mesk', '[1, 1]'], ['mesk'], ['tekrarla'], ['ezber'], ['ezberTest'], ['ezberTakildi'], ['ezberCalis', '[1]'], ['ezberEkle'], ['hatim'],
  ['muezzin'], ['okumaRaporu'], ['harfKartlari'], ['harfKarti', '[window.TC.HARFLER[0][0]]'], ['hikaye', `[${U0}, 0]`],
  ['pekistir', `[${U0}, 0]`], ['ebeveynOzet'], ['notlar'], ['ayetAra'], ['anaDuzenle'], ['ebAlistirma'], ['kitapSayfa', "['p12']"], ['kitapSayfa', "['p19', true]"], ['ebAlistirma', "['tani']"], ['ebAlistirma', "['ad']"], ['ebAlistirma', "['esles']"], ['kartlar'], ['kart', "['med']"], ['kart', "['vakf']"], ['kartYazdir'], ['elifba'], ['meetings'], ['meetingSetup'], ['meetingEdit', '[meetingNew().id]'], ['gizlilik'],
];

(async () => {
  await new Promise(c => sunucu.listen(0, c));
  const url = `http://localhost:${sunucu.address().port}/`;
  const tarayici = await chromium.launch();
  const sayfa = await (await yerelContext(tarayici,{ viewport: { width: 390, height: 800 }, serviceWorkers: 'block' })).newPage();
  const hatalar = [];
  sayfa.on('pageerror', e => hatalar.push('pageerror: ' + e.message));
  sayfa.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) hatalar.push('console: ' + m.text()); });

  let basarisiz = 0;
  const kontrol = (ad, ok, ek = '') => { console.log((ok ? 'OK   ' : 'HATA ') + ad + (ek ? ' — ' + ek : '')); if (!ok) basarisiz++; };
  // English dictionary lint: every t('…') key used by the engine files must exist in dil-en.js (a missing key shows Turkish text in English mode, silently)
  {
    const JSDIR = path.resolve(__dirname, '../../www/js') + path.sep, motor = ['core', 'sorular-ekranlar', 'sinif-ezber', 'muezzinlik', 'ezber-canli', 'kuran', 'hesap-ekranlari', 'ders-ekranlari', 'arama', 'elifba-alistirma', 'elifba-kitap', 'ana-duzen', 'special-days', 'child-guard', 'app', 'cocuk', 'privacy', 'ramadan', 'child-games'];
    const enSrc = fs.readFileSync(JSDIR + 'dil-en.js', 'utf8'), anahtarlar = new Set();
    for (const m of enSrc.matchAll(/^\s*("(?:[^"\\]|\\.)*")\s*:/gm)) { try { anahtarlar.add(JSON.parse(m[1])); } catch (e) { } }
    const eksik = new Set();
    for (const ad of motor) {
      const kaynak = fs.readFileSync(JSDIR + ad + '.js', 'utf8');
      for (const m of kaynak.matchAll(/(?<![\w$.])(?:t|bookWord)\(\s*'((?:[^'\\]|\\.)*)'/g)) { let k; try { k = new Function("return '" + m[1] + "'")(); } catch (e) { continue; } if (/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(k) && !anahtarlar.has(k)) eksik.add(k); }
    }
    kontrol('İngilizce sözlük: motor dosyalarında kullanılan her t(\'…\') anahtarı dil-en.js içinde var', eksik.size === 0, [...eksik].slice(0, 5).join(' | ') + (eksik.size > 5 ? ' …(+' + (eksik.size - 5) + ')' : ''));
  }


  const KAPSAM = process.argv.includes('--kapsam');
  if (KAPSAM) await sayfa.coverage.startJSCoverage({ resetOnNavigation: false });
  await sayfa.addInitScript(() => { try { localStorage.setItem('hk.test', '1'); } catch (e) { } });
  await sayfa.goto(url, { waitUntil: 'domcontentloaded' });
  await sayfa.waitForFunction(() => window.__TECVID, null, { timeout: 15000 }).catch(() => { });
  kontrol('uygulama açıldı (__TECVID var)', await sayfa.evaluate(() => !!window.__TECVID));

  // Real tab taps (not git()): every root tab keeps the bottom bar; adult 5 tabs, child 3 tabs
  try {
    await sayfa.evaluate(() => { const T = window.__TECVID, pr = T.PR(), x = pr.liste.find(y => y.id === pr.aktif) || pr.liste[0]; if (!x.yas) x.yas = 'buyuk'; T.ana(); });
    await sayfa.waitForSelector('.alt-menu button', { timeout: 8000 });
    const nav = {};
    nav.adultTabs = await sayfa.evaluate(() => [...document.querySelectorAll('.alt-menu button')].map(b => b.dataset.sekmeGit));
    for (const tab of ['ezber', 'sureler', 'tecvid']) { await sayfa.click(`.alt-menu [data-sekme-git="${tab}"]`); await sayfa.waitForTimeout(400); nav[tab] = await sayfa.evaluate(() => document.querySelectorAll('.alt-menu button').length); }
    await sayfa.click('.alt-menu [data-sekme-git="ezber"]'); await sayfa.waitForTimeout(300);
    nav.ezberBack = await sayfa.evaluate(() => !!document.querySelector('.ust .geri'));
    // Home quick-access "Tekrarla" must open the surah picker (it used to hit the player without a surah)
    await sayfa.evaluate(() => { window.__TECVID.S().ayar.hizli = ['tekrarla', 'kaldim', 'ezber', 'dua']; window.__TECVID.ana(); });
    await sayfa.waitForSelector('.ana-hizli-oge', { timeout: 8000 }); await sayfa.click('.ana-hizli-oge >> nth=0');
    nav.hizliTekrarla = await sayfa.waitForSelector('.tk-sure-satir', { timeout: 8000 }).then(() => true, () => false);
    await sayfa.evaluate(() => { delete window.__TECVID.S().ayar.hizli; window.__TECVID.ana(); });
    // History screen has two tabs: Geçmiş ↔ Zayıf konular (the old separate 'zayif' screen)
    await sayfa.evaluate(() => window.__TECVID.git('gecmis')); await sayfa.waitForSelector('[data-gsekme="zayifKonu"]', { timeout: 8000 });
    await sayfa.click('[data-gsekme="zayifKonu"]'); await sayfa.waitForSelector('[data-gsekme="zayifKonu"][aria-selected="true"]', { timeout: 8000 });
    nav.zayifSekme = true; nav.sekmeYukseklik = await sayfa.evaluate(() => Math.min(...[...document.querySelectorAll('[data-gsekme]')].map(b => b.getBoundingClientRect().height)));
    await sayfa.click('[data-gsekme="hepsi"]'); nav.gecmisGeri = await sayfa.waitForSelector('[data-gsekme="hepsi"][aria-selected="true"]', { timeout: 8000 }).then(() => true, () => false);
    await sayfa.evaluate(() => window.__TECVID.git('ilerleme')); await sayfa.waitForSelector('[data-psekme="okumaRaporu"]', { timeout: 8000 });
    await sayfa.click('[data-psekme="kuranIstatistik"]'); await sayfa.waitForSelector('.ist-izgara', { timeout: 8000 });
    await sayfa.click('[data-psekme="okumaRaporu"]'); await sayfa.waitForSelector('[data-psekme="okumaRaporu"][aria-selected="true"]', { timeout: 8000 });
    await sayfa.evaluate(() => { const S = window.__TECVID.S(), n1 = [[0, 'harf', 'j', 'hata bir']], now = Date.now(); S.okuma = [{ t: now - 5000, n: 112, a: 1, w: 3, j: 1, k: 0, notlar: n1 }, { t: now - 4000, n: 112, a: 2, w: 3, j: 1, k: 0, notlar: n1 }, { t: now - 1000, n: 112, a: 1, w: 3, j: 0, k: 0, notlar: [] }]; window.__TECVID.git('okumaRaporu'); });
    await sayfa.waitForSelector('.tablo .kayit');
    kontrol('hatalar: tekrar okunan ayette son okuyuş esas alınıyor (düzelen ayet listeden çıkar)', await sayfa.evaluate(() => { const h = [...document.querySelectorAll('.kayit')].map(x => x.dataset.git + '#' + x.textContent); return h.some(x => x.startsWith('sure|112|||2#') && /hata bir/.test(x)) && !h.some(x => x.startsWith('sure|112|||1#') && /hata bir/.test(x)) && /2\. okuyuş/.test(document.body.textContent); }));
    await sayfa.evaluate(() => { window.__TECVID.S().okuma = []; });
    await sayfa.click('[data-psekme="ilerleme"]'); nav.ilerlemeSekme = await sayfa.waitForSelector('.pano [data-psekme="ilerleme"][aria-selected="true"]', { timeout: 8000 }).then(() => true, () => false);
    // Ezber search: Turkish, English and Arabic names of surahs and duas
    await sayfa.evaluate(() => { const S = window.__TECVID.S(); S.ezber = Object.assign({}, S.ezber, { 112: { a: 2, tam: false, eklendi: Date.now(), son: Date.now() } }); window.__TECVID.git('ezber'); }); await sayfa.waitForSelector('#ezAra', { timeout: 8000 });
    const ezAra = async q => { await sayfa.fill('#ezAra', q); await sayfa.waitForTimeout(500); return sayfa.evaluate(() => [...document.querySelectorAll('[data-ez-add]')].map(b => b.dataset.ezAdd)); };
    nav.ezAra = { tr: await ezAra('mülk'), en: await ezAra('Fatiha'), ar: await ezAra('الملك'), dua: await ezAra('subhaneke'), duaAr: await ezAra('سبحانك') };
    await sayfa.evaluate(() => window.__TECVID.git('ezberEkle')); await sayfa.waitForSelector('#sureAra', { timeout: 8000 });
    await sayfa.fill('#sureAra', 'الملك'); await sayfa.waitForTimeout(500);
    nav.ekleAr = await sayfa.evaluate(() => [...document.querySelectorAll('[data-ekle]')].map(b => b.dataset.ekle));
    await sayfa.fill('#sureAra', 'Sübhâneke'); await sayfa.waitForTimeout(500);
    nav.ekleDua = await sayfa.evaluate(() => [...document.querySelectorAll('[data-ekle]')].map(b => b.dataset.ekle));
    await sayfa.evaluate(() => window.__TECVID.ana());
    await sayfa.evaluate(() => { const T = window.__TECVID, pr = T.PR(), x = pr.liste.find(y => y.id === pr.aktif) || pr.liste[0]; window.nav_eski = null; x.yas = "cocuk"; window.__TECVID.ana(); });
    await sayfa.waitForSelector('.alt-menu [data-sekme-git="cocukSure"]', { timeout: 8000 });
    nav.childTabs = await sayfa.evaluate(() => [...document.querySelectorAll('.alt-menu button')].map(b => b.dataset.sekmeGit));
    for (const tab of ['cocukSure', 'cocukOyun', 'cocukIlerleme']) { await sayfa.click(`.alt-menu [data-sekme-git="${tab}"]`); await sayfa.waitForTimeout(400); nav[tab] = await sayfa.evaluate(() => document.querySelectorAll('.alt-menu button').length); }
    await sayfa.evaluate(() => { const T = window.__TECVID, pr = T.PR(), x = pr.liste.find(y => y.id === pr.aktif) || pr.liste[0]; x.yas = window.nav_eski; window.__TECVID.ana(); });
    kontrol('Ezber araması: sûre ve dua, Türkçe/İngilizce/Arapça', nav.ezAra.tr.includes('s67') && nav.ezAra.en.includes('s1') && nav.ezAra.ar.includes('s67') && nav.ezAra.dua.includes('d-subhaneke') && nav.ezAra.duaAr.includes('d-subhaneke') && nav.ekleAr[0] === 's67' && nav.ekleDua.includes('d-subhaneke'), JSON.stringify([nav.ezAra, nav.ekleAr.slice(0, 3), nav.ekleDua.slice(0, 3)]));
    kontrol('İlerleme/Okuma/Hatalar sekmeleri birbirine geçiyor', nav.ilerlemeSekme === true);
    kontrol('alt menü: sekmeye dokununca her kök ekranda görünür (yetişkin 5, çocuk 4 sekme); Ezber kökte geri oku yok', nav.adultTabs.join() === 'ana,ezber,sureler,tecvid,profil' && nav.ezber === 5 && nav.sureler === 5 && nav.tecvid === 5 && !nav.ezberBack && nav.hizliTekrarla && nav.zayifSekme && nav.sekmeYukseklik >= 44 && nav.gecmisGeri && nav.childTabs.join() === 'cocuk,cocukSure,cocukOyun,cocukIlerleme' && nav.cocukSure === 4 && nav.cocukIlerleme === 4, JSON.stringify(nav));
  } catch (e) { kontrol('alt menü sekme testi çalıştı', false, String(e).slice(0, 160)); }

  for (const [ad, ...arg] of EKRANLAR) {
    const once = hatalar.length;
    try {
      await sayfa.evaluate(([a, kod]) => { const g = kod ? eval(kod) : []; const T = window.__TECVID; a === 'ana' ? T.ana() : T.git(a, ...g); }, [ad, arg[0] || '']);
      await sayfa.waitForTimeout(150);
      const bos = await sayfa.evaluate(() => !(document.querySelector('main, #app, body') || {}).innerText.trim());
      kontrol(`ekran: ${ad}`, hatalar.length === once && !bos, hatalar.slice(once).join(' | '));
    } catch (e) { kontrol(`ekran: ${ad}`, false, e.message.split('\n')[0]); }
  }

  // Audit fixes (22 Dec 2026): names inside the card, chosen script in Meşk, page number visible, offline message with retry
  try {
    const af = await sayfa.evaluate(async () => {
      const T = window.__TECVID, w = ms => new Promise(r => setTimeout(r, ms)), r = {};
      const spill = () => [...document.querySelectorAll('.surah-ar')].filter(e => e.scrollWidth > e.clientWidth + 1).length + '/' + document.querySelectorAll('.surah-ar').length;
      T.git('mesk'); await w(150); r.mesk = spill(); T.git('sureTecvidSec'); await w(150); r.stc = spill();
      T.git('mesk', 1, 2); await w(200); r.words = [...document.querySelectorAll('.mesk-ayet > span:not(.ayet-no)')].map(e => e.textContent).join(' '); r.expect = ayahText('1:2');
      T.git('sayfa', 255); await w(900); const pg = document.querySelector('.reader-page'); r.page = pg && pg.textContent; r.cut = pg && pg.scrollWidth > pg.clientWidth + 1;
      const f0 = window.fetch; window.fetch = () => Promise.reject(new Error('offline')); T.git('sure', 50); await w(200); r.retry = !!document.getElementById('surahRetry');
      window.fetch = f0; if (r.retry) document.getElementById('surahRetry').click(); await w(900); r.back = !!document.querySelector('.ayet-kart'); return r;
    });
    kontrol('denetim: sûre adları kart içinde, Meşk seçili yazımda, sayfa no kesilmiyor, açılmayan sûre "Tekrar dene" ile açılıyor', /^0\/[1-9]/.test(af.mesk) && /^0\/[1-9]/.test(af.stc) && af.words === af.expect && /255/.test(af.page) && !af.cut && af.retry && af.back, JSON.stringify(af));
  } catch (e) { kontrol('denetim düzeltmeleri testi çalıştı', false, String(e).slice(0, 200)); }

  // Toplantı tutanağı: PDF üretiliyor mu (jsPDF + Roboto gömülü yazı tipi), geçerli PDF başlığı ve en az 2 sayfa
  try {
    const pdf = await sayfa.evaluate(async () => { const r = meetingNew(); r.decisions[0].text = 'Şğİ test'; const b = await meetingBuildPdf(r); const s = await b.text(); return { size: b.size, head: s.slice(0, 5), pages: (s.match(/\/Type \/Page\b/g) || []).length }; });
    kontrol('toplantı tutanağı: PDF üretiliyor', pdf.head === '%PDF-' && pdf.size > 5000 && pdf.pages >= 2, JSON.stringify(pdf));
  } catch (e) { kontrol('toplantı tutanağı: PDF üretiliyor', false, e.message.split('\n')[0]); }

  // Toplantı kararları: son tarihli decision açık listede çıkar, yarın+bugün için 2 bildirim kurulur, "yapıldı" olunca bildirimler iptal edilir
  try {
    const m = await sayfa.evaluate(async () => {
      const log = { schedule: [], cancel: 0 }, original = window.capEklenti;
      window.capEklenti = ad => ad === 'LocalNotifications' ? { cancel: async () => { log.cancel++; }, checkPermissions: async () => ({ display: 'granted' }), requestPermissions: async () => ({ display: 'granted' }), schedule: async o => { log.schedule.push(...o.notifications); } } : original(ad);
      const r = meetingNew(), dayKey = n => { const d = new Date(); d.setDate(d.getDate() + n); return localDateKey(d); };
      r.decisions = [{ text: 'Kermes hazırlığı', owner: 'SYK', due: dayKey(5), done: false }, { text: 'Süresiz karar', owner: '', due: '', done: false }];
      meetingSave(); await meetingSyncReminders(false);
      const open = meetingOpenDecisions().map(x => x.d.text), plan = log.schedule.length;
      const T = window.__TECVID; T.git('meetings'); await new Promise(c => setTimeout(c, 100));
      const listed = document.body.innerText.includes('Kermes hazırlığı') && document.body.innerText.includes('Açık kararlar');
      r.decisions[0].done = true; log.schedule.length = 0; await meetingSyncReminders(false);
      const after = { open: meetingOpenDecisions().map(x => x.d.text), plan: log.schedule.length };
      window.capEklenti = original; return { open, plan, listed, after };
    });
    kontrol('toplantı kararları: son tarihe göre sıralı, 2 bildirim, yapıldı olunca bildirim kalkar', m.open[0] === 'Kermes hazırlığı' && m.plan === 2 && m.listed && m.after.plan === 0 && !m.after.open.includes('Kermes hazırlığı'), JSON.stringify(m));
  } catch (e) { kontrol('toplantı kararları', false, e.message.split('\n')[0]); }

  // Toplantı yedeği: yedeği al, her şeyi sil (yeni telefon), geri yükle; toplantı, decision ve görevler geri gelir; ikinci yüklemede çift kayıt olmaz
  try {
    const y = await sayfa.evaluate(async () => {
      const r = meetingNew(); r.decisions = [{ text: 'Yedek decision', owner: 'SYK', due: '2030-01-05', done: false }]; MEETING.roles[0].person = 'Yedek Kişi'; meetingSave();
      const dump = { app: 'tecvid-meetings', v: 1, data: JSON.parse(JSON.stringify(MEETING)) };
      MEETING.reports = []; MEETING.roles = [{ id: 'x', role: 'Boş', person: '' }]; meetingSave();
      const f = () => new File([JSON.stringify(dump)], 'y.json', { type: 'application/json' });
      await meetingRestore(f()); const first = MEETING.reports.length; await meetingRestore(f());
      let rejected = false; try { await meetingRestore(new File(['{"a":1}'], 'k.json')); } catch (e) { rejected = true; }
      return { first, second: MEETING.reports.length, decision: MEETING.reports.some(x => x.decisions[0] && x.decisions[0].due === '2030-01-05'), person: MEETING.roles[0].person, rejected };
    });
    kontrol('toplantı yedeği: geri yükleme eksiksiz, ikinci yükleme çift kayıt açmaz', y.second === y.first && y.first >= 1 && y.decision && y.person === 'Yedek Kişi' && !y.rejected, JSON.stringify(y));
  } catch (e) { kontrol('toplantı yedeği', false, e.message.split('\n')[0]); }

  // Yedek uyarısı: değişiklik varken uyarı çıkar, dump alınca kalkar (paylaşım yoksa indirme yolu)
  try {
    const u = await sayfa.evaluate(async () => {
      meetingNew(); const T = window.__TECVID; T.git('meetings'); await new Promise(c => setTimeout(c, 100));
      const before = !!document.querySelector('#mtWarnBackup'); await meetingBackup(); await new Promise(c => setTimeout(c, 100));
      return { before, after: !!document.querySelector('#mtWarnBackup'), dirty: MEETING.dirty, stamped: !!MEETING.lastBackup };
    });
    kontrol('meeting backup warning: shown after a change, cleared by a backup', u.before && !u.after && u.dirty === false && u.stamped, JSON.stringify(u));
  } catch (e) { kontrol('meeting backup warning', false, e.message.split('\n')[0]); }

  // Yedek bildirimi: yedeklenmemiş değişiklikten 24 hours sonrası için first bildirim kurulur, dump alınınca iptal edilir
  try {
    const b = await sayfa.evaluate(async () => {
      const log = { schedule: [], cancel: [] }, original = window.capEklenti;
      window.capEklenti = ad => ad === 'LocalNotifications' ? { cancel: async o => { log.cancel.push(...o.notifications.map(n => n.id)); }, checkPermissions: async () => ({ display: 'granted' }), requestPermissions: async () => ({ display: 'granted' }), schedule: async o => { log.schedule.push(...o.notifications); } } : original(ad);
      MEETING.dirty = false; MEETING.dirtySince = 0; meetingNew(); await meetingSyncBackupReminder(false);
      const n = log.schedule.find(x => x.id === 7400), hours = n ? Math.round((n.schedule.at.getTime() - MEETING.dirtySince) / 3600000) : -1;
      log.schedule.length = 0; MEETING.dirty = false; await meetingSyncBackupReminder(false);
      window.capEklenti = original; return { hours, afterBackup: log.schedule.length };
    });
    kontrol('meeting backup reminder: 24 hours after a change, none after a backup', b.hours === 24 && b.afterBackup === 0, JSON.stringify(b));
  } catch (e) { kontrol('meeting backup reminder', false, e.message.split('\n')[0]); }

  // Settings backup text carries the meetings; restoring it brings them back and keeps them out of the synced state
  try {
    const x = await sayfa.evaluate(async () => {
      const T = window.__TECVID, r = meetingNew(); r.decisions[0].text = '<img src=x onerror="window.__xss=1">'; meetingSave();
      const wait = () => new Promise(c => setTimeout(c, 100));
      T.git('ayarlar'); await wait(); const text = document.querySelector('#yedek').value;
      MEETING.reports = []; meetingSave();
      T.git('ayarlar'); await wait(); document.querySelector('#yukle').value = text; document.querySelector('#geriyukle').click(); await wait();
      const restored = MEETING.reports.some(m => m.id === r.id), leaked = 'meetings' in T.S();
      meetingMerge({ reports: [{ id: '"><img src=x onerror=window.__xss=1>' }] });
      T.git('meetings'); await wait();
      return { restored, leaked, xss: !!window.__xss, bad: MEETING.reports.some(m => m.id.includes('<')) };
    });
    kontrol('meeting data: survives app backup/restore, stays out of synced state, is escaped', x.restored && !x.leaked && !x.xss && !x.bad, JSON.stringify(x));
  } catch (e) { kontrol('meeting data in app backup', false, e.message.split('\n')[0]); }

  // Akışlar: oturumu başlat, soruları (ilk seçenekle) cevapla, bitiş ekranına ulaş
  const cevapla = async (ad, baslat, en_az) => {
    const once = hatalar.length;
    try {
      await sayfa.evaluate(baslat);
      if (await sayfa.$('#bas')) await sayfa.click('#bas');
      let soru = 0;
      for (; soru < 40; soru++) {
        if (!(await sayfa.$('.secenek:not([disabled])'))) break;
        await sayfa.click('.secenek:not([disabled])');
        const ileri = await sayfa.$('#ileri'); if (!ileri) break;
        await ileri.click();
      }
      kontrol(`akış: ${ad} (${soru} soru)`, hatalar.length === once && soru >= en_az, hatalar.slice(once).join(' | '));
    } catch (e) { kontrol(`akış: ${ad}`, false, e.message.split('\n')[0]); }
  };
  await cevapla('ara sınav', () => window.__TECVID.git('sinavGiris', TC.U.find(u => u.ara).id), 5);
  await cevapla('bölüm testi', () => window.__TECVID.git('testBasla', 'bolum', TC.U.filter(u => !u.ara)[0].id), 1);
  await cevapla('alıştırma', () => window.__TECVID.git('alistirmaBasla', TC.U.filter(u => !u.ara)[0].id), 1);

  // Müezzinlik: Arapça cihaz sesi ekran değişince duruyor (kapatınca ses devam etmemeli)
  {
  }

  // Okuma sayfası alt kartı: kelimeye dokununca kelime kartı (ayet çalmaz, okundu işaretlenmez); ayet numarasına dokununca meal
  {
    try {
      const A0 = await sayfa.evaluate(() => { window.__sheetPlays = []; const Orig = window.Audio; window.__AudioOrig = Orig; window.Audio = function (u) { window.__sheetPlays.push(u); return { play: () => Promise.resolve(), pause() { }, addEventListener() { }, set onended(f) { }, set onerror(f) { } }; }; window.__TECVID.S().kuran = Object.assign(window.__TECVID.S().kuran || {}, { ay: {} }); window.__TECVID.git('sayfa', 27); return 1; });
      await sayfa.waitForSelector('.ko-sayfa .kelime'); await sayfa.waitForTimeout(400); await sayfa.evaluate(() => { window.__sheetPlays.length = 0; });   // count only what the tap itself plays (earlier tests' audio may still be finishing)
      await sayfa.click('.ko-sayfa .kelime >> nth=3'); await sayfa.waitForSelector('.ko-sheet .rs-kelime');
      const ks = await sayfa.evaluate(() => ({ plays: window.__sheetPlays.length, ar: !!document.querySelector('.rs-kelime-ar'), btn: !!document.querySelector('[data-rs="kelimeCal"]'), ay: document.querySelectorAll('.rs-ayet .rs-k').length, okundu: Object.values(window.__TECVID.S().kuran.ay || {}).flat().length }));
      kontrol('okuma: kelimeye dokununca kelime kartı açılıyor, ayet çalmıyor ve okundu işaretlenmiyor', ks.plays === 0 && ks.ar && ks.btn && ks.ay > 3 && ks.okundu === 0, JSON.stringify(ks));
      await sayfa.waitForFunction(() => document.querySelector('#rsMeal .rs-meal-m'), null, { timeout: 8000 });
      await sayfa.click('[data-rs="kelimeCal"]'); const cal1 = await sayfa.evaluate(() => window.__sheetPlays.slice(-1)[0] || '');
      kontrol('okuma: kelime kartında ayetin meali görünüyor ve ▶ yalnız o kelimenin sesini çalıyor', /wbw\/\d+_\d+_\d+\.mp3/.test(cal1), cal1);
      await sayfa.click('[data-rs="kapat"]'); await sayfa.click('.ko-no >> nth=2'); await sayfa.waitForSelector('.ko-sheet');
      const as = await sayfa.evaluate(() => ({ kelime: !!document.querySelector('.rs-kelime'), meal: !!document.querySelector('#rsMeal'), eylem: document.querySelectorAll('.rs-eylem [data-km]').length }));
      kontrol('okuma: ayet numarasına dokununca ayet kartı (meal ve eylemler) açılıyor', !as.kelime && as.meal && as.eylem === 5, JSON.stringify(as));
      const tv = await sayfa.evaluate(() => { const d = document.querySelector('.rs-tecvid'); return d ? { acik: d.open, dugme: d.querySelectorAll('[data-km="tecvid"],[data-km="ayet"]').length } : null; });
      kontrol('ayet kartı: tecvid bölümü kapalı gelir, içinde iki bağlantı var', !!tv && !tv.acik && tv.dugme === 2, JSON.stringify(tv));
      await sayfa.click('[data-rs="kapat"]'); await sayfa.evaluate(() => { window.Audio = window.__AudioOrig; });
      await sayfa.evaluate(() => window.__TECVID.git('muezzin')); await sayfa.waitForSelector('[data-mz-sekme="dua"]');
      await sayfa.click('[data-mz-sekme="dua"]');
      const mz = await sayfa.evaluate(() => ({ dua: document.querySelector('[data-mz-sekme="dua"]').classList.contains('aktif'), prova: !!document.querySelector('[data-git="muezzinProva|0"]') }));
      kontrol('dualar/müezzinlik tek ekranda sekmeyle değişir', mz.dua && !mz.prova, JSON.stringify(mz));
    } catch (e) { kontrol('okuma alt kartı', false, e.message.split('\n')[0]); }
  }

  // Kur'an takip modu: ‹ › okları, kesin hata altı çizgisi, "Hatalarımı göster" paneli
  {
    const once = hatalar.length;
    try {
      await sayfa.evaluate(() => {
        const K = [0, 1, 2, 3].map(i => ({ index: i, notes: i === 1 ? [{ severity: 'jali', msg: 'Hareke hatası', rule: 'vowel' }] : [], madd: [] }));
        window.__TECVID.TAKIP_HATA.clear(); window.__TECVID.TAKIP_HATA.set('1:1', { n: 1, a: 1, p: 1, s: { kelimeler: K } });
        window.__TECVID.git('sayfa', 1);
      });
      kontrol('takip: altta ‹ › okları var', !!(await sayfa.$('#koOkGeri')) && !!(await sayfa.$('#koOkIleri')));
      const alt = await sayfa.evaluate(() => { const e = document.createElement('span'); e.className = 'kelime hata-alt'; e.textContent = 'x'; document.body.appendChild(e); return getComputedStyle(e).textDecorationLine; });
      kontrol('takip: kesin hata altı çiziliyor', alt === 'underline', alt);
      const orta = await sayfa.evaluate(() => { const a = document.createElement('div'); a.className = 'ayet'; a.innerHTML = '<span class="kelime r-orta">x</span>'; document.body.appendChild(a); return getComputedStyle(a.firstChild).textDecorationLine; });
      kontrol('takip: "kontrol et" (ince hata) çizilmiyor', orta === 'none', orta);
      await sayfa.click('#koHatalar');
      const panel = await sayfa.evaluate(() => (document.querySelector('.ko-hatalar') || {}).innerText || '');
      kontrol('takip: Hatalarımı göster paneli açılıyor', /Hatalarım/.test(panel) && /1\. ayet/.test(panel) && /Hareke hatası/.test(panel), panel.slice(0, 80));
      const hp = await sayfa.evaluate(() => ({ lock: document.body.classList.contains('modal-acik'), det: !!document.querySelector('.ko-hatalar details.ko-hata'), alt: (() => { const r = document.querySelector('.ko-hatalar-alt').getBoundingClientRect(); return r.bottom <= innerHeight + 1 && r.height > 0; })() }));
      kontrol('Hatalarım: ayetler aç/kapa, alt düğmeler görünür, arka sayfa kilitli', hp.lock && hp.det && hp.alt, JSON.stringify(hp));
      kontrol('Hatalarım: tekrar düğmesi yalnız o ayeti okutuyor ("Bu ayeti tekrar oku")', await sayfa.evaluate(() => /Bu ayeti tekrar oku/.test((document.querySelector('.ko-hatalar [data-tekrar="1:1"]') || {}).innerText || '')));
      await sayfa.click('.ko-hatalar [data-c="temizle"]');
      kontrol('takip: liste temizlenince panel kapanıyor, hata kalmıyor', !(await sayfa.$('.ko-hatalar')) && (await sayfa.evaluate(() => window.__TECVID.TAKIP_HATA.size)) === 0);
      kontrol('takip: sayfa hatasız çizildi', hatalar.length === once, hatalar.slice(once).join(' | '));
    } catch (e) { kontrol('takip', false, e.message.split('\n')[0]); }
  }

  // Takip durum göstergesi, ilerleme çubuğu ve "bu kelimeyi geç" (sahte takip durumuyla; gerçek mikrofon/model gerekmez)
  {
    const once = hatalar.length;
    try {
      await sayfa.evaluate(() => window.__TECVID.git('sayfa', 1));
      const sonuc = await sayfa.evaluate(() => {
        const T = window.__TECVID.canliTest, bar = document.getElementById('canliBar'); bar.hidden = false;
        const els = a => [...document.querySelectorAll(`.ko-a[data-ayet="1:${a}"] .kelime`)];
        const W = []; for (let a = 1; a <= 7; a++) els(a).forEach((e, wi) => W.push({ a, wi, s: W.length * 4, e: W.length * 4 + 4 }));
        const ses = v => (b, s) => new Float32Array(Math.max(0, s - b)).fill(v);
        const C = { n: 1, W, acilan: 3, c: 12, bas: 0, rms: [], tani: [], t0: Date.now(), bitti: false, toplam: () => 48000, al: ses(0.2), elBul: a => els(a), sonIlerleme: Date.now() };
        T.kur(C); T.sira();
        const o = {};
        const gorunur = () => getComputedStyle(bar.querySelector('.canli-eylem')).display !== 'none';
        T.durum(); o.dinle = [bar.dataset.durum, !gorunur()];
        C.sonIlerleme = Date.now() - 10000; C.al = ses(0.2); T.durum(); o.takildi = [bar.dataset.durum, !gorunur(), bar.querySelector('.canli-durum').textContent];
        C.al = ses(0); T.durum(); o.bekle = [bar.dataset.durum, bar.querySelector('.canli-durum').textContent];
        o.cubuk = bar.querySelector('.canli-ilerleme').getAttribute('aria-valuenow');
        const sira = C.W[C.acilan], once_ = C.acilan; C.al = ses(0.2); C.sonIlerleme = Date.now() - 10000; T.durum(); T.gec();
        o.gec = [C.acilan - once_, !!els(sira.a)[sira.wi].classList.contains('canli-atlandi'), bar.dataset.durum, !gorunur()];
        T.kur(null); return o;
      });
      kontrol('takip: sesli ve ilerliyorken "dinliyorum"', sonuc.dinle[0] === 'dinle' && sonuc.dinle[1] === true, JSON.stringify(sonuc.dinle));
      kontrol('takip: ses var ilerleme yok → "takıldım" (uzun takılmada yavaş oku uyarısı) + geç düğmesi', sonuc.takildi[0] === 'takildi' && sonuc.takildi[1] === false && /Anlayamadım/.test(sonuc.takildi[2]), JSON.stringify(sonuc.takildi));
      kontrol('takip: sustuysan "bekliyorum" ve kaldığın yer yazıyor', sonuc.bekle[0] === 'bekle' && /ayet, \d+\. kelime/.test(sonuc.bekle[1]), sonuc.bekle[1]);
      kontrol('takip: ilerleme çubuğu dolu (>0)', +sonuc.cubuk > 0, 'aria-valuenow=' + sonuc.cubuk);
      kontrol('takip: kelimeyi geç → bir kelime ilerler, gri işaretlenir, durum sıfırlanır', sonuc.gec[0] === 1 && sonuc.gec[1] === true && sonuc.gec[2] === 'dinle' && sonuc.gec[3] === true, JSON.stringify(sonuc.gec));
      kontrol('takip: durum testi hatasız', hatalar.length === once, hatalar.slice(once).join(' | '));
    } catch (e) { kontrol('takip durum', false, e.message.split('\n')[0]); }
  }

  // Durdur'a basınca anında geri bildirim: mikrofon kapanır, düğme kilitlenir, durum "değerlendiriliyor" olur (ağır model işinden önce)
  {
    const once = hatalar.length;
    try {
      await sayfa.evaluate(() => window.__TECVID.git('sayfa', 1));
      const o = await sayfa.evaluate(() => {
        const T = window.__TECVID.canliTest, bar = document.getElementById('canliBar'); bar.hidden = false;
        let durdu = 0, kes = 0;
        const C = { n: 1, W: [{ a: 1, wi: 0, s: 0, e: 4 }], acilan: 0, rms: [], tani: [], t0: Date.now(), bitti: false, mesgul: false, toplam: () => 0, al: () => new Float32Array(0),
          isl: { disconnect() { kes++; } }, kaynak: { disconnect() { kes++; } }, akis: { getTracks: () => [{ stop() { durdu++; } }] }, sirala: f => Promise.resolve(f()), ctx: { close() { } }, sonIlerleme: Date.now(), elBul: () => [] };
        T.kur(C); T.durdur(true);   // beklemeden: eşzamanlı kısım hemen bitmiş olmalı
        return { mic: durdu, kes, durum: bar.dataset.durum, kilitli: bar.querySelector('#canliDur').disabled, metin: bar.querySelector('.canli-durum').textContent };
      });
      kontrol('durdur: mikrofon hemen kapanıyor, düğme kilitleniyor, durum "değerlendiriliyor"', o.mic === 1 && o.kes === 2 && o.durum === 'bitir' && o.kilitli === true && /değerlendiriliyor/.test(o.metin), JSON.stringify(o));
      await sayfa.waitForTimeout(300);
      kontrol('durdur: sonunda hatasız bitiyor', hatalar.length === once, hatalar.slice(once).join(' | '));
    } catch (e) { kontrol('durdur', false, e.message.split('\n')[0]); }
  }

  // Okuma modeli (yapay zekâ) Web Worker'da açılıyor ve ses çözüyor: ekran model hesaplarken donmasın
  {
    const once = hatalar.length;
    try {
      const o = await sayfa.evaluate(async () => {
        await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'js/okuma.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
        await Okuma.modelAc();
        const ses = new Float32Array(16000 * 2); for (let i = 0; i < ses.length; i++) ses[i] = 0.1 * Math.sin(i / 9) + 0.02 * (Math.random() - 0.5);
        const d = await Okuma.dinle(ses);
        return { proxy: ort.env.wasm.proxy === true, heard: typeof d.heard, times: Array.isArray(d.times) };
      });
      kontrol('okuma modeli: Web Worker\'da açılıyor ve ses çözüyor', o.proxy && o.heard === 'string' && o.times, JSON.stringify(o));
      kontrol('okuma modeli: hatasız', hatalar.length === once, hatalar.slice(once).join(' | '));
    } catch (e) { kontrol('okuma modeli', false, e.message.split('\n')[0]); }
  }

  // Kur'an: Git (sûre+ayet, sayfa, cüz), ayet ekranı, birden çok meal
  {
    const once = hatalar.length;
    try {
      const baslik = () => sayfa.evaluate(() => document.querySelector('#app').innerText.slice(0, 200));
      await sayfa.evaluate(() => window.__TECVID.git('sureler'));
      await sayfa.waitForFunction(() => document.querySelectorAll('#gitSure option').length > 100, null, { timeout: 8000 });
      await sayfa.evaluate(() => { document.getElementById('koGit').open = true; });
      await sayfa.selectOption('#gitSure', '2'); await sayfa.fill('#gitAyet', '300'); await sayfa.click('#gitAyetBtn');
      kontrol('git: sûrede olmayan ayet reddediliyor (Bakara 300)', !(await sayfa.$('.ko-a[data-ayet="2:185"]')) && /286/.test(await sayfa.evaluate(() => { const l = [...document.querySelectorAll('.toast')]; return l.length ? l[l.length - 1].textContent : ''; })));
      await sayfa.fill('#gitAyet', '185'); await sayfa.click('#gitAyetBtn'); await sayfa.waitForSelector('.ko-a[data-ayet="2:185"]');
      kontrol('git: Bakara 185 → sayfa 28 (Medine mushafı) açıldı, ayet sayfada', /Sayfa 28/.test(await baslik()));
      await sayfa.evaluate(() => window.__TECVID.git('sureler')); await sayfa.waitForSelector('#gitSayfa', { state: 'attached' });
      await sayfa.evaluate(() => { document.getElementById('koGit').open = true; });
      await sayfa.fill('#gitSayfa', '604'); await sayfa.click('#gitSayfaBtn'); await sayfa.waitForSelector('.ko-sayfa');
      kontrol('git: sayfa 604 açıldı', /Sayfa 604/.test(await baslik()));
      await sayfa.evaluate(() => window.__TECVID.git('sureler')); await sayfa.waitForSelector('#gitCuz', { state: 'attached' });
      await sayfa.evaluate(() => { document.getElementById('koGit').open = true; });
      await sayfa.selectOption('#gitCuz', '2'); await sayfa.click('#gitCuzBtn'); await sayfa.waitForSelector('.ko-a[data-ayet="2:142"]');
      kontrol('git: 2. cüz → Bakara 142\'den açıldı', true);
      // arama kutusundan ayete git: "bakara 187" / "2:187" → doğrudan o ayete gider (Git kartı açmadan)
      await sayfa.evaluate(() => window.__TECVID.git('sureler')); await sayfa.waitForFunction(() => document.querySelectorAll('#gitSure option').length > 100, null, { timeout: 8000 });
      await sayfa.fill('#sureAra', 'bakara 187'); await sayfa.waitForSelector('#sureSonuc [data-ayet-git="2:187"]');
      await sayfa.click('#sureSonuc [data-ayet-git="2:187"]'); await sayfa.waitForSelector('.ko-a[data-ayet="2:187"]');
      kontrol('arama: "bakara 187" → Bakara 187 (sayfa 29) açıldı', /Sayfa 29/.test(await baslik()));
      await sayfa.evaluate(() => window.__TECVID.git('sureler')); await sayfa.waitForFunction(() => document.querySelectorAll('#gitSure option').length > 100, null, { timeout: 8000 });
      await sayfa.fill('#sureAra', '2:187'); await sayfa.waitForSelector('#sureSonuc [data-ayet-git="2:187"]');
      kontrol('arama: "2:187" de ayete git kutusu çıkarır', true);
      await sayfa.fill('#sureAra', 'bakara 999'); await sayfa.waitForTimeout(250);
      kontrol('arama: aralık dışı ayet (Bakara 999) git kutusu çıkmaz, uyarı verir', !(await sayfa.$('#sureSonuc [data-ayet-git]')) && /286/.test(await sayfa.evaluate(() => (document.querySelector('#sureSonuc') || {}).textContent || '')));
      // Kur'an sekmesi (continue-first): son sayfa varsa sekme doğrudan okuyucuyu açar; yoksa liste; okurken tekrar basınca liste
      await sayfa.evaluate(() => { const S = window.__TECVID.S(); S.sonSayfa = 28; S.kuran = Object.assign(S.kuran || {}, { son: { n: 2, a: 185, p: 28 } }); window.__TECVID.ana(); });
      await sayfa.waitForSelector('.alt-menu [data-sekme-git="sureler"]');
      await sayfa.click('.alt-menu [data-sekme-git="sureler"]'); await sayfa.waitForSelector('.ko-sayfa');
      const kf = await sayfa.evaluate(() => { const r = document.querySelector('.ko-alt .ko-gez').getBoundingClientRect(); return { s28: /Sayfa 28/.test((document.querySelector('.ust h1') || {}).textContent || ''), alt: !!document.querySelector('.alt-menu'), geri: !!document.querySelector('.ust .geri'), kontrol: r.bottom <= innerHeight && r.height > 40 }; });
      kontrol('Kur\'an sekmesi: son sayfa varken sayfa açılıyor (Sayfa 28), sekme çubuğu yok, ileri/geri satırı görünür, geri oku var', kf.s28 && !kf.alt && kf.geri && kf.kontrol, JSON.stringify(kf));
      // Reading page: the tab bar opens on demand (Menü button, swipe back / wheel up) without covering the page controls, and its tabs work
      const navState = () => sayfa.evaluate(() => { const n = document.querySelector('.alt-menu'), c = document.querySelector('.ko-alt').getBoundingClientRect(), b = document.querySelector('#readerNavBtn'); return { open: !!n, expanded: b.getAttribute('aria-expanded'), stacked: !n || c.bottom <= n.getBoundingClientRect().top + 1, small: [...document.querySelectorAll('.ko-gez button, .alt-menu button')].filter(x => x.getBoundingClientRect().height < 44 || x.getBoundingClientRect().width < 44).length }; });
      await sayfa.click('#readerNavBtn'); const nOpen = await navState(); await sayfa.click('#readerNavBtn'); const nClosed = await navState();
      const wheel = d => sayfa.evaluate(dy => document.querySelector('#okuEkran').dispatchEvent(new WheelEvent('wheel', { deltaY: dy, bubbles: true })), d);
      await wheel(-100); const nUp = await navState(); await wheel(100); const nDown = await navState();
      const drag = d => sayfa.evaluate(dy => { const el = document.querySelector('#okuEkran'), ev = (type, y) => { const e = new Event(type, { bubbles: true }); e.touches = e.changedTouches = [{ clientX: 100, clientY: y }]; el.dispatchEvent(e); }; ev('touchstart', 300); ev('touchmove', 300 + dy); ev('touchend', 300 + dy); }, d);
      await drag(60); const nBack = await navState(); await drag(-60); const nOn = await navState();
      kontrol('okuyucu: Menü düğmesi ve geri kaydırma alt sekme çubuğunu açıp kapatıyor, sayfa düğmeleri örtülmüyor, hedefler ≥44px', nOpen.open && nOpen.expanded === 'true' && nOpen.stacked && !nOpen.small && !nClosed.open && nClosed.expanded === 'false' && nUp.open && !nDown.open && nBack.open && !nOn.open, JSON.stringify({ nOpen, nClosed, nUp, nDown, nBack, nOn }));
      await sayfa.click('#readerNavBtn');
      const liveNav = await sayfa.evaluate(() => { const bar = document.querySelector('#canliBar'), pad = () => getComputedStyle(document.querySelector('#okuEkran')).paddingBottom, open = pad(); bar.hidden = false; const r = { nav: getComputedStyle(document.querySelector('.alt-menu')).display, open, live: pad() }; bar.hidden = true; return r; });
      kontrol('okuyucu menüsü: canlı okuma çubuğu açılınca menü ve boşluğu kalkıyor', liveNav.nav === 'none' && liveNav.live !== liveNav.open, JSON.stringify(liveNav));
      await sayfa.click('#readerNavBtn');
      await sayfa.click('#readerNavBtn'); await sayfa.click('.alt-menu [data-sekme-git="sureler"]'); await sayfa.waitForSelector('#sureAra');
      kontrol('okuyucu menüsü: Kur\'an sekmesi içindekiler listesine götürüyor', !(await sayfa.$('.ko-sayfa')) && !(await sayfa.evaluate(() => document.body.classList.contains('reader-nav-open'))));
      await sayfa.evaluate(() => window.__TECVID.ana()); await sayfa.waitForSelector('.alt-menu [data-sekme-git="sureler"]');
      await sayfa.click('.alt-menu [data-sekme-git="sureler"]'); await sayfa.waitForSelector('.ko-sayfa');
      await sayfa.click('.ust .geri'); await sayfa.waitForSelector('#sureAra');
      kontrol('Kur\'an sekmesi: sayfadan geri basınca içindekiler listesi (sekme çubuğuyla) açılıyor', !(await sayfa.$('.ko-sayfa')) && !!(await sayfa.$('.alt-menu')));
      await sayfa.evaluate(() => window.__TECVID.ana()); await sayfa.waitForSelector('.alt-menu [data-sekme-git="sureler"]');
      await sayfa.click('.alt-menu [data-sekme-git="sureler"]'); await sayfa.waitForSelector('.ko-sayfa');
      await sayfa.evaluate(() => { window.__test.ac('sayfa', 28); }); await sayfa.waitForSelector('#koSureler');
      await sayfa.click('#koSureler'); await sayfa.waitForSelector('#sureAra');
      kontrol('okuyucu: Sûreler düğmesi listeyi açıyor', !(await sayfa.$('.ko-sayfa')));
      await sayfa.evaluate(() => { const S = window.__TECVID.S(); delete S.sonSayfa; if (S.kuran) delete S.kuran.son; window.__TECVID.ana(); });
      await sayfa.click('.alt-menu [data-sekme-git="sureler"]'); await sayfa.waitForSelector('#sureAra');
      kontrol('Kur\'an sekmesi: son sayfa yokken (ilk kez) liste açılıyor', !(await sayfa.$('.ko-sayfa')));
      // ayet ekranı
      await sayfa.evaluate(() => window.__TECVID.git('sayfa', 28, '2:185')); await sayfa.waitForSelector('[data-ko-ayet="2:185"]');
      await sayfa.click('[data-ko-ayet="2:185"]'); await sayfa.click('.rs-tecvid summary'); await sayfa.click('[data-km="ayet"]'); await sayfa.waitForSelector('.ayet-ekran #aeIleri');
      const ae = () => sayfa.evaluate(() => document.querySelector('.ayet-ekran').innerText);
      let m = await ae();
      kontrol('ayet ekranı: Bakara, Ayet 185 / 286, sayfa 28, cüz 2, meal görünüyor', /Ayet: 185 \/ 286/.test(m) && /Sayfa 28/.test(m) && /Cüz 2/.test(m) && /Ramazan/.test(m), m.slice(0, 120).replace(/\n/g, ' | '));
      await sayfa.click('#aeIleri'); await sayfa.waitForFunction(() => /Ayet: 186/.test(document.querySelector('.ayet-ekran').innerText));
      await sayfa.click('#aeGeri'); await sayfa.waitForFunction(() => /Ayet: 185/.test(document.querySelector('.ayet-ekran').innerText));
      kontrol('ayet ekranı: sonraki / önceki ayet', true);
      await sayfa.click('#aeKapat');
      await sayfa.evaluate(() => window.__TECVID.git('sayfa', 49, '2:286')); await sayfa.waitForSelector('[data-ko-ayet="2:286"]');
      await sayfa.click('[data-ko-ayet="2:286"]'); await sayfa.click('.rs-tecvid summary'); await sayfa.click('[data-km="ayet"]'); await sayfa.waitForSelector('#aeIleri'); await sayfa.click('#aeIleri');
      await sayfa.waitForFunction(() => /Ayet: 1 \/ 200/.test(document.querySelector('.ayet-ekran').innerText), null, { timeout: 8000 });
      kontrol('ayet ekranı: sûre sonundan sonraki sûreye geçiyor (Bakara 286 → Âl-i İmrân 1)', true);
      await sayfa.click('#aeKapat');
      // birden çok meal: ikinci (sahte) kaynak ekle, Aa menüsünden seçim ve alt alta gösterim
      await sayfa.evaluate(() => { window.__TECVID.MEAL_KAYNAK.push({ id: 'deneme', dil: 'tr', ad: 'Deneme Meali', yol: 'tr', kaynak: 'test' }); window.__TECVID.S().ayar.mealler = ['diyanet', 'deneme']; });
      await sayfa.evaluate(() => window.__TECVID.git('sayfa', 28, '2:185')); await sayfa.waitForSelector('#koAyar');
      await sayfa.click('#koAyar');
      kontrol('meal: birden çok kaynak varsa Aa menüsünde "Mealler" seçimi çıkıyor', !!(await sayfa.$('[data-grup="mealler"] [data-ka="deneme"]')));
      await sayfa.click('[data-grup="gorunum"] [data-ka="meal"]'); await sayfa.waitForSelector('.ko-meal');
      const adet = await sayfa.evaluate(() => document.querySelectorAll('.ko-a[data-ayet="2:185"] .ko-meal').length);
      kontrol('meal: iki kaynak alt alta gösteriliyor', adet === 2, 'adet=' + adet);
      await sayfa.click('[data-ko-ayet="2:185"]'); await sayfa.click('.rs-tecvid summary'); await sayfa.click('[data-km="ayet"]'); await sayfa.waitForSelector('.ayet-ekran-meal');
      kontrol('ayet ekranı: iki meal bölümü', (await sayfa.evaluate(() => document.querySelectorAll('.ayet-ekran-meal').length)) === 2);
      await sayfa.click('#aeKapat');
      await sayfa.evaluate(() => { window.__TECVID.MEAL_KAYNAK.pop(); delete window.__TECVID.S().ayar.mealler; });
      kontrol('git ve ayet ekranı hatasız', hatalar.length === once, hatalar.slice(once).join(' | '));
    } catch (e) { kontrol('git / ayet ekranı / meal', false, e.message.split('\n')[0]); }
  }

  // Tekrarla (ezber oynatıcısı): liste, oynatma sırası (normal / basamak / oto tekrar), ezberlendi, Hepsi, gizle ve oku
  {
    const once = hatalar.length;
    try {
      const log = () => sayfa.evaluate(() => window.__TECVID.tk().log.slice());
      const bitmesiniBekle = () => sayfa.waitForFunction(() => !window.__TECVID.tk().calma, null, { timeout: 15000 });
      await sayfa.evaluate(() => { window.__TECVID_HIZLI = true; delete window.__TECVID.S().ezber; window.__TECVID.git('tekrarla'); });
      await sayfa.waitForSelector('[data-tk-sure="1"]');
      kontrol('tekrarla: sûre listesi (Fâtiha, Nâs…) açılıyor', !!(await sayfa.$('[data-tk-sure="114"]')) && !!(await sayfa.$('[data-tk-sure="105"]')));
      await sayfa.click('[data-tk-sure="1"]'); await sayfa.waitForSelector('#tkBasla');
      kontrol('tekrarla: Fâtiha\'nın 7 ayeti ve bütün kontroller var', (await sayfa.evaluate(() => document.querySelectorAll('.tk-ayet').length)) === 7 && !!(await sayfa.$('#tkTekrar')) && !!(await sayfa.$('#tkBekle')) && !!(await sayfa.$('#tkBasamak')) && !!(await sayfa.$('#tkGizleOku')));
      const ayarla = (o) => sayfa.evaluate(o2 => { window.__TECVID.S().ayar.tk = Object.assign({ tekrar: 1, bekle: 0, ses: false, basamak: false, oto: false, kaydir: true, hiz: 1, latin: true, meal: false, boy: 1, gizle: 'hepsi' }, o2); }, o);
      const ac = (b2, b3) => sayfa.evaluate(([x, y]) => window.__TECVID.git('tekrarla', 1, x, y), [b2, b3]);
      // normal: her ayet 2 kez
      await ayarla({ tekrar: 2 }); await ac(1, 3); await sayfa.waitForSelector('#tkBasla'); await sayfa.click('#tkBasla'); await bitmesiniBekle();
      let l = await log(); kontrol('tekrarla: her ayet tekrar sayısı kadar (1,1,2,2,3,3)', l.join() === '1,1,2,2,3,3', l.join());
      // basamak yöntemi: 1 → 1-2 → 1-2-3, her basamak 2 kez
      await ayarla({ tekrar: 2, basamak: true }); await ac(1, 3); await sayfa.waitForSelector('#tkBasla'); await sayfa.click('#tkBasla'); await bitmesiniBekle();
      l = await log(); kontrol('tekrarla: basamak yöntemi birikimli (1,1 · 1,2,1,2 · 1,2,3,1,2,3)', l.join() === '1,1,1,2,1,2,1,2,3,1,2,3', l.join());
      // oto tekrar: bitince başa döner, durdurulana kadar sürer
      await ayarla({ tekrar: 1, oto: true }); await ac(1, 2); await sayfa.waitForSelector('#tkBasla'); await sayfa.click('#tkBasla');
      await sayfa.waitForFunction(() => window.__TECVID.tk().log.length >= 7, null, { timeout: 15000 }); await sayfa.click('#tkBasla'); await sayfa.waitForTimeout(150);
      l = await log(); kontrol('tekrarla: oto tekrar başa dönüyor, Durdur ile duruyor', l.slice(0, 5).join() === '1,2,1,2,1' && !(await sayfa.evaluate(() => window.__TECVID.tk().calma)), l.join());
      // ezberlendi kutusu
      await ac(1, 7); await sayfa.waitForSelector('#tkEzber', { state: 'attached' }); await sayfa.evaluate(() => { document.getElementById('tkAyarKutu').open = true; }); await sayfa.check('#tkEzber');
      kontrol('tekrarla: Ezberlendi işaretlenince sûre ezberde sayılıyor', await sayfa.evaluate(() => !!(window.__TECVID.S().ezber && window.__TECVID.S().ezber['1'] && window.__TECVID.S().ezber['1'].tam)));
      await sayfa.uncheck('#tkEzber');
      kontrol('tekrarla: işaret kaldırılınca geri alınıyor', await sayfa.evaluate(() => !window.__TECVID.S().ezber['1'].tam));
      // gizle ve oku: mikrofon yoksa alt çubuk geri gelir, hata olmaz
      await sayfa.click('#tkGizleOku'); await sayfa.waitForFunction(() => !document.getElementById('tkAlt').hidden, null, { timeout: 15000 });
      kontrol('tekrarla: Gizle ve oku mikrofon yokken sorunsuz geri dönüyor', true);
      // ezber sekmesi: Hepsi
      await sayfa.evaluate(() => { const S = window.__TECVID.S(); S.ezber = Object.assign({}, S.ezber, { 112: { a: 2, tam: false, eklendi: Date.now(), son: Date.now() } }); window.__TECVID.git('ezber'); }); await sayfa.waitForSelector('.ez-ayar', { state: 'attached' }); await sayfa.evaluate(() => { document.querySelector('.ez-ayar').open = true; document.querySelector('[data-hedef="999"]').click(); });
      kontrol('ezber: günlük yeni ders için "Hepsi" seçilebiliyor', (await sayfa.evaluate(() => window.__TECVID.S().ayar.ezberHedef)) === 999);
      await sayfa.evaluate(() => { window.__TECVID.S().ayar.ezberHedef = 3; delete window.__TECVID.S().ayar.tk; delete window.__TECVID_HIZLI; });
      kontrol('tekrarla hatasız', hatalar.length === once, hatalar.slice(once).join(' | '));
    } catch (e) { kontrol('tekrarla', false, e.message.split('\n')[0]); }
  }

  // Kur'an: ayet bazlı hedef, okuma kartı ("Okudum"), istatistikler
  {
    const once = hatalar.length;
    try {
      const S_ = () => sayfa.evaluate(() => { const k = window.__TECVID.S().kuran || {}; const g = new Date().toISOString().slice(0, 10); return { ay: ((k.ay || {})[g] || []).slice(), gun: ((k.gun || {})[g] || []).slice(), son: k.son, hedef: k.ayetHedef }; });
      await sayfa.evaluate(() => { const S = window.__TECVID.S(); S.kuran = { hedef: 5, ayetHedef: 10, gorunum: 'mushaf', tema: 'acik', gun: {}, ay: {}, imler: [] }; window.__TECVID.git('sureler'); });
      await sayfa.waitForSelector('[data-git^="ayetKart"]', { state: 'attached' });
      const ust = await sayfa.evaluate(() => document.querySelector('.ko-ust').textContent.replace(/\s+/g, ' '));
      kontrol('okuma: Kur\'an sekmesinde ayet hedefi, "Ayet ayet oku" ve İstatistik var', /0\/10 ayet/.test(ust) && /Ayet ayet oku/.test(ust) && /İstatistik/.test(ust), ust.replace(/\n/g, ' | ').slice(0, 120));
      await sayfa.evaluate(() => { document.querySelector('.ko-daha').open = true; }); await sayfa.click('[data-git^="ayetKart"]'); await sayfa.waitForSelector('#akOkudum');
      for (let i = 0; i < 3; i++) { await sayfa.click('#akOkudum'); await sayfa.waitForTimeout(120); }
      let d = await S_();
      kontrol('okuma kartı: 3 kez Okudum → 3 ayet sayıldı, 4. ayete geçildi', d.ay.join() === '1:1,1:2,1:3' && d.son && d.son.a === 3, JSON.stringify(d.ay));
      const yazi = await sayfa.evaluate(() => document.querySelector('.ak-ekran').innerText);
      kontrol('okuma kartı: ilerleme "Bugün 3/10 ayet", Ayet 4/7', /Bugün 3\/10 ayet/.test(yazi) && await sayfa.evaluate(() => /Ayet 4\/7/.test(document.querySelector('#app').innerText)), yazi.replace(/\n/g, ' | ').slice(0, 100));
      // Fâtiha'nın kalanı: sayfanın bütün ayetleri okununca sayfa da sayılır ve 2. sûreye geçilir
      for (let i = 0; i < 4; i++) { await sayfa.click('#akOkudum'); await sayfa.waitForTimeout(120); }
      d = await S_();
      kontrol('okuma kartı: Fâtiha bitince sayfa 1 sayıldı ve Bakara 1\'e geçildi', d.gun.includes(1) && await sayfa.evaluate(() => /Bakara · Ayet 1\//.test(document.querySelector('#app').innerText)), JSON.stringify(d.gun));
      kontrol('okuma kartı: ‹ önceki ayete döner (sayma değişmez)', await (async () => { const once_ = (await S_()).ay.length; await sayfa.click('#akGeri'); await sayfa.waitForTimeout(250); return (await sayfa.evaluate(() => /Fâtiha · Ayet 7\//.test(document.querySelector('#app').innerText))) && (await S_()).ay.length === once_; })());
      // Rükû' (ع) bölümleri: veri, sayfadaki işaret, ayet ekranı etiketi, sûre ekranı listesi
      kontrol('rükû: 556 bölüm, Fâtiha rükû 1 (sonu 1:7), Bakara 2:8 rükû 3, Nâs son rükû', await sayfa.evaluate(() => window.RUKU.length === 556 && findRuku(1, 7) === 1 && isRukuEnd(1, 7) && findRuku(2, 8) === 3 && findRuku(114, 6) === 556 && isRukuEnd(114, 6) && !isRukuEnd(1, 6)));
      await sayfa.evaluate(() => window.__TECVID.git('sayfa', 1)); await sayfa.waitForSelector('.ko-sayfa .ayet-no');
      kontrol('rükû: sayfada ع işareti rükû sonunda (Fâtiha 7. ayetten sonra)', await sayfa.evaluate(() => document.querySelectorAll('.ko-ruku').length >= 1));
      await sayfa.evaluate(() => window.__TECVID.git('ayetKart', 2, 211)); await sayfa.waitForSelector('.ak-ekran');
      kontrol('rükû: ayet ekranında Rükû etiketi', await sayfa.evaluate(() => /Rükû' \d+\/\d+/.test(document.querySelector('.ak-ekran').textContent)));
      await sayfa.evaluate(() => window.__TECVID.git('sure', 2)); await sayfa.waitForSelector('.sure-ruku');
      kontrol('rükû: sûre ekranında rükû listesi (Bakara 40 bölüm)', await sayfa.evaluate(() => document.querySelectorAll('.sure-ruku [data-ruku-git]').length === 40));
      // İstatistik
      await sayfa.evaluate(() => window.__TECVID.git('kuranIstatistik')); await sayfa.waitForSelector('.ist-izgara');
      const ist = await sayfa.evaluate(() => document.querySelector('#app').innerText);
      kontrol('istatistik: Bugün sekmesinde okunan ayet 7 ve haftalık çubuklar', /7\s*\n?\s*Okunan ayet/.test(ist) && (await sayfa.evaluate(() => document.querySelectorAll('.ist-gun').length)) === 7, ist.replace(/\n/g, ' ').slice(0, 90));
      await sayfa.click('[data-ist="hafta"]'); await sayfa.waitForFunction(() => document.querySelector('[data-ist="hafta"]').classList.contains('aktif'));
      await sayfa.click('[data-ist="tumu"]'); await sayfa.waitForFunction(() => /Bir günde en çok ayet/.test(document.querySelector('#app').innerText));
      kontrol('istatistik: Hafta ve Son 60 gün sekmeleri çalışıyor', true);
      // Aa menüsünden ayet hedefi
      await sayfa.evaluate(() => window.__TECVID.git('sayfa', 1)); await sayfa.waitForSelector('#koAyar'); await sayfa.click('#koAyar');
      await sayfa.evaluate(() => { document.querySelector('.ko-daha').open = true; }); await sayfa.click('[data-grup="ayhedef"] [data-ka="20"]');
      kontrol('ayet hedefi: Aa menüsünden 20 seçilebiliyor', (await S_()).hedef === 20);
      kontrol('ayet hedefi, okuma kartı ve istatistik hatasız', hatalar.length === once, hatalar.slice(once).join(' | '));
    } catch (e) { kontrol('okuma kartı / istatistik', false, e.message.split('\n')[0]); }
  }

  // Ders görünümü (tek bakışta, uzatma çubuğu, konu çipleri) ve ayet ekranı (Bu ayette tecvid, paylaş)
  {
    const once = hatalar.length;
    try {
      await sayfa.evaluate(() => window.__TECVID.git('ders', 'u2')); await sayfa.waitForSelector('.tek-bakista');
      const tb = await sayfa.evaluate(() => ({ kart: document.querySelector('.tb-kart') && document.querySelector('.tb-kart').innerText, var_: [...document.querySelectorAll('.elif-bar span.var')].map(x => x.textContent).join(), yaygin: [...document.querySelectorAll('.elif-bar span.yaygin')].map(x => x.textContent).join(), defter: !!document.querySelector('.kart.sayfa.defter') }));
      kontrol('ders: "Tek bakışta" kartı kural adı ve özetle', /Med-i muttasıl/.test(tb.kart) && /AYNI kelimede hemze/.test(tb.kart), (tb.kart || '').replace(/\n/g, ' | ').slice(0, 80));
      kontrol('ders: uzatma çubuğu 2–5 elif dolu, yaygın 4', tb.var_ === '2,3,4,5' && tb.yaygin === '4', JSON.stringify(tb));
      kontrol('ders: defter görünümlü ders kartı', tb.defter);
      const cip = await sayfa.evaluate(() => [...document.querySelectorAll('.konu-cip')].map(x => x.textContent + (x.classList.contains('aktif') ? '*' : '')));
      kontrol('ders: aynı konudaki derslerin çipleri, geçerli ders işaretli', cip.length >= 6 && cip.some(x => /muttasıl\*/.test(x)), cip.join(' | '));
      const fold = await sayfa.evaluate(() => ({ open: document.querySelector('.konu-cipleri details').open, visible: [...document.querySelectorAll('.konu-cip')].filter(x => x.checkVisibility()).length, h: document.querySelector('.konu-cipleri summary').getBoundingClientRect().height }));
      kontrol('ders: konu çipleri kapalı başlıyor, tek dokunma hedefi (≥44px)', !fold.open && fold.visible === 0 && fold.h >= 44, JSON.stringify(fold));
      await sayfa.click('.konu-cipleri summary');
      await sayfa.click('[data-konu="u3"]'); await sayfa.waitForFunction(() => /munfasıl/i.test(document.querySelector('#app').innerText) && document.querySelector('.konu-cip.aktif').dataset.konu === 'u3');
      kontrol('ders: çipe dokununca o derse geçiyor', true);
      // ayet ekranı: Bu ayette tecvid
      await sayfa.evaluate(() => window.__TECVID.git('sayfa', 2, '2:3')); await sayfa.waitForSelector('[data-ko-ayet="2:3"]');
      await sayfa.click('[data-ko-ayet="2:3"]'); await sayfa.click('.rs-tecvid summary'); await sayfa.click('[data-km="ayet"]'); await sayfa.waitForSelector('.ayet-ekran #aeIleri');
      const nt = await sayfa.evaluate(() => [...document.querySelectorAll('.ae-tc')].map(x => x.innerText.trim()));
      kontrol('ayet ekranı: "Bu ayette tecvid" kural çipleri (Bakara 3)', nt.length >= 1, nt.join(' | '));
      await sayfa.click('.ae-tc'); await sayfa.waitForSelector('#aeTcBilgi:not([hidden])');
      kontrol('ayet ekranı: çipe dokununca açıklama ve "Dersi aç"', !!(await sayfa.$('#aeTcDers')));
      await sayfa.evaluate(() => { window.__paylas = null; Object.defineProperty(navigator, 'share', { value: async d => { window.__paylas = d.text; }, configurable: true }); });
      await sayfa.click('#aePaylas'); await sayfa.waitForFunction(() => window.__paylas);
      const pt = await sayfa.evaluate(() => window.__paylas);
      kontrol('ayet ekranı: Paylaş ayet, meal ve kaynağı içeriyor', /Bakara 3\. ayet/.test(pt) && /Kur'an Yolum/.test(pt) && pt.length > 60, pt.replace(/\n/g, ' ').slice(0, 80));
      await sayfa.click('#aeTcDers'); await sayfa.waitForSelector('.tek-bakista, .konu-cipleri');
      kontrol('ayet ekranı: "Dersi aç" ilgili dersi açıyor', !!(await sayfa.$('.konu-cipleri')));
      kontrol('ders ve ayet ekranı güzelleştirmesi hatasız', hatalar.length === once, hatalar.slice(once).join(' | '));
    } catch (e) { kontrol('ders / ayet ekranı güzelleştirme', false, e.message.split('\n')[0]); }
  }

  // Kur'an sayfa gezinmesi: sayma olmadan geçiş, Okudum, her yere Git, Bu ayeti okudum, Sadece meal, otomatik kaydırma, sayfadan Tekrarla, sondan başa
  {
    const once = hatalar.length;
    try {
      const gun = () => sayfa.evaluate(() => { const k = window.__TECVID.S().kuran || {}, g = new Date().toISOString().slice(0, 10); return { sf: ((k.gun || {})[g] || []).slice(), ay: ((k.ay || {})[g] || []).slice() }; });
      const baslik = () => sayfa.evaluate(() => document.querySelector('#app').innerText.slice(0, 160));
      await sayfa.evaluate(() => { window.__TECVID.S().kuran = { hedef: 5, ayetHedef: 10, gorunum: 'mushaf', tema: 'acik', gun: {}, ay: {}, imler: [] }; delete window.__TECVID.S().ayar.otoKaydir; window.__TECVID.git('sayfa', 5); });
      await sayfa.waitForFunction(() => /Sayfa 5/.test(document.querySelector('#app').innerText)); await sayfa.waitForSelector('#koIleri'); await sayfa.waitForTimeout(300);   // let the page finish rendering before clicking
      await sayfa.click('#koIleri'); await sayfa.waitForFunction(() => /Sayfa 6/.test(document.querySelector('#app').innerText));
      let d = await gun();
      kontrol('sayfa: › sonraki sayfaya geçer ama okundu saymaz', d.sf.length === 0 && d.ay.length === 0, JSON.stringify(d));
      await sayfa.click('#koOkudum'); await sayfa.waitForFunction(() => /Sayfa 7/.test(document.querySelector('#app').innerText));
      d = await gun();
      kontrol('sayfa: ✓ Okudum 6. sayfayı sayar ve 7. sayfaya geçer', d.sf.join() === '6' && d.ay.length > 5, JSON.stringify({ sf: d.sf, ay: d.ay.length }));
      // her yere git
      await sayfa.click('#koGitBtn'); await sayfa.waitForFunction(() => document.querySelectorAll('#gpSure option').length > 100);
      await sayfa.selectOption('#gpSure', '2'); await sayfa.fill('#gpAyet', '185'); await sayfa.click('#gpAyetBtn');
      await sayfa.waitForSelector('.ko-a[data-ayet="2:185"]');
      kontrol('sayfa: 📍 ile Bakara 185\'e gidiliyor (sayfa 28)', /Sayfa 28/.test(await baslik()) && !(await sayfa.$('.git-arka')));
      await sayfa.click('#koGitBtn'); await sayfa.waitForSelector('#gpSayfa'); await sayfa.fill('#gpSayfa', '300'); await sayfa.click('#gpSayfaBtn'); await sayfa.waitForFunction(() => /Sayfa 300/.test(document.querySelector('#app').innerText));
      kontrol('sayfa: 📍 ile sayfa 300\'e gidiliyor', true);
      // bu ayeti okudum
      await sayfa.evaluate(() => window.__TECVID.git('sayfa', 28, '2:185')); await sayfa.waitForSelector('[data-ko-ayet="2:185"]');
      await sayfa.click('[data-ko-ayet="2:185"]'); await sayfa.waitForSelector('.rs-okunus-ayet');
      const lat = await sayfa.evaluate(async () => { const out = { ayet: document.querySelector('.rs-okunus-ayet').innerText, taslak: !!document.querySelector('.rs-taslak-not'), bad: 0, n: 0 };
        for (const sn of [2, 36, 78, 112]) { await loadSurah(sn); const x = SURAH(sn); x.ayet.forEach(tx => { const g = latinOfAyah(tx, 'tr'); out.n++; if (!g.text || /[\u0600-\u06FF]/.test(g.text) || g.words.length !== tx.split(' ').length || /undefined|NaN/.test(g.text)) out.bad++; }); }
        return out; });
      kontrol('okunuş: ayet kartında Latin okunuş var, 4 sûrenin her ayeti üretiliyor (Arapça harf kalmıyor)', lat.ayet.length > 8 && lat.taslak && !/[\u0600-\u06FF]/.test(lat.ayet) && lat.bad === 0 && lat.n > 400, JSON.stringify(lat));
      await sayfa.click('.rs-kapat');
      await sayfa.click('[data-ko-ayet="2:185"]'); await sayfa.click('[data-km="okudum"]');
      d = await gun();
      kontrol('ayet menüsü: "Bu ayeti okudum" ayeti sayıyor (sayfa saymıyor)', d.ay.includes('2:185') && !d.sf.includes(28), JSON.stringify({ ay: d.ay.slice(-3), sf: d.sf }));
      // sadece meal
      await sayfa.evaluate(() => { window.__TECVID.S().kuran.gorunum = 'sadecemeal'; window.__TECVID.git('sayfa', 28, '2:185'); });
      await sayfa.waitForSelector('.ko-sadece');
      const sm = await sayfa.evaluate(() => ({ arapca: document.querySelectorAll('.ko-a .kelime').length, meal: document.querySelectorAll('.ko-sadece').length, metin: document.querySelector('.ko-sadece').innerText.slice(0, 60) }));
      kontrol('görünüm: "Sadece meal" Arapça kelime göstermiyor, meali ayet numarasıyla gösteriyor', sm.arapca === 0 && sm.meal > 3, JSON.stringify(sm));
      await sayfa.click('#koTakip'); await sayfa.waitForFunction(() => /Arapça metin görünür/.test(document.body.innerText));
      kontrol('görünüm: Sadece meal\'de "Sen oku" uyarı veriyor', true);
      // otomatik kaydırma
      await sayfa.evaluate(() => { window.__TECVID.S().kuran.gorunum = 'meal'; window.__TECVID.S().ayar.otoKaydir = 3; window.__TECVID.git('sayfa', 28); });
      await sayfa.waitForSelector('#koOto'); await sayfa.waitForTimeout(900);   // sayfa açılırken kaldığın ayete kayar; bitsin
      await sayfa.evaluate(() => window.scrollTo(0, 0)); await sayfa.waitForTimeout(100);
      await sayfa.click('#koOto'); await sayfa.waitForTimeout(1000);
      const y1 = await sayfa.evaluate(() => scrollY); await sayfa.click('#koOto'); const y2 = await sayfa.evaluate(() => scrollY); await sayfa.waitForTimeout(400);
      const y3 = await sayfa.evaluate(() => scrollY);
      kontrol('otomatik kaydırma: ▶ Kaydır yavaşça iniyor (hızlı ≈ 90 px/sn), ⏸ ile duruyor', y1 > 40 && y1 < 300 && y3 === y2, `y1=${y1} y2=${y2} y3=${y3}`);
      // sayfadan tekrarla
      await sayfa.evaluate(() => { window.__TECVID.S().kuran.gorunum = 'mushaf'; delete window.__TECVID.S().ayar.otoKaydir; window.__TECVID.git('sayfa', 28); });
      await sayfa.waitForSelector('#koAyar'); await sayfa.click('#koAyar'); await sayfa.click('#koTekrarSayfa'); await sayfa.waitForSelector('#tkBasla');
      const ak = await sayfa.evaluate(() => ({ bas: document.getElementById('tkBas').value, bit: document.getElementById('tkBit').value, adi: document.querySelector('.ust h1') && document.querySelector('.ust h1').innerText }));
      kontrol('sayfa menüsü: "Bu sayfayı tekrarla" Tekrarla\'yı sayfanın ayet aralığıyla açıyor', +ak.bas >= 1 && +ak.bit > +ak.bas && /Bakara/.test(ak.adi), JSON.stringify(ak));
      // sondan başa
      const ayarla = o => sayfa.evaluate(o2 => { window.__TECVID.S().ayar.tk = Object.assign({ tekrar: 1, bekle: 0, ses: false, basamak: false, yon: 'ileri', oto: false, kaydir: true, hiz: 1, latin: true, meal: false, boy: 1, gizle: 'hepsi' }, o2); window.__TECVID_HIZLI = true; }, o);
      const bit_ = () => sayfa.waitForFunction(() => !window.__TECVID.tk().calma, null, { timeout: 15000 });
      await ayarla({ tekrar: 2, yon: 'geri' }); await sayfa.evaluate(() => window.__TECVID.git('tekrarla', 1, 1, 3)); await sayfa.waitForSelector('#tkBasla'); await sayfa.click('#tkBasla'); await bit_();
      let l = await sayfa.evaluate(() => window.__TECVID.tk().log.join());
      kontrol('tekrarla: Sondan başa (3,3,2,2,1,1)', l === '3,3,2,2,1,1', l);
      await ayarla({ tekrar: 2, yon: 'geri', basamak: true }); await sayfa.evaluate(() => window.__TECVID.git('tekrarla', 1, 1, 3)); await sayfa.waitForSelector('#tkBasla'); await sayfa.click('#tkBasla'); await bit_();
      l = await sayfa.evaluate(() => window.__TECVID.tk().log.join());
      kontrol('tekrarla: Sondan başa + basamak (3 · 2,3 · 1,2,3, her biri 2 kez)', l === '3,3,2,3,2,3,1,2,3,1,2,3', l);
      await sayfa.evaluate(() => { delete window.__TECVID.S().ayar.tk; delete window.__TECVID_HIZLI; });
      kontrol('sayfa gezinmesi ve hızlı Kur\'an paketi hatasız', hatalar.length === once, hatalar.slice(once).join(' | '));
    } catch (e) { kontrol('sayfa gezinmesi / hızlı paket', false, e.message.split('\n')[0] + ' @' + ((e.stack.match(/smoke\.js:(\d+)/) || [])[1])); }
  }

  // İnternetsiz Kur'an (service worker yok; önbelleği test açar)
  {
    try {
      const pg = await (await yerelContext(tarayici,{ viewport: { width: 390, height: 800 }, serviceWorkers: 'block' })).newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
      await pg.goto(url, { waitUntil: 'domcontentloaded' }); await pg.waitForFunction(() => window.__TECVID);
      await pg.evaluate(() => { window.__TECVID.PR().liste[0].yas = 'buyuk'; window.__TECVID.git('sureler'); }); await pg.waitForTimeout(300);
      const noCache = await pg.evaluate(() => document.querySelector('#offlineQuran').hidden);
      await pg.evaluate(async () => { await caches.open('tecvid-kuran-test'); await showOfflineQuran(); });
      let block = true; await pg.route('**/kuran/tr/1*.json', r => block ? r.abort() : r.continue());
      await pg.click('#offlineStart'); await pg.waitForFunction(() => !offlineJob && document.querySelector('#offlineStart'), null, { timeout: 60000 });
      const half = await pg.evaluate(async () => (await offlineMissing(await offlineCache())).length); block = false;
      await pg.click('#offlineStart'); await pg.waitForFunction(() => !offlineJob && document.querySelector('#offlineQuran').hidden, null, { timeout: 60000 });
      const left = await pg.evaluate(async () => (await offlineMissing(await offlineCache())).length);
      kontrol('internetsiz Kur\'an: önbellek yoksa gizli; kesilen indirme kalanlardan sürüyor ve bitince kart kalkıyor', noCache && half > 0 && left === 0 && !errs.length, JSON.stringify([noCache, half, left, errs]));
      await pg.close();
    } catch (e) { kontrol('internetsiz Kur\'an', false, e.message.split('\n')[0]); }
  }
  // Profil yönetimi (bulut girişi taklit edilir): düzenleme yeni profil açmamalı, silme onay istemeli ve kalıcı olmalı
  {
    const once = hatalar.length;
    try {
      const pg = await (await yerelContext(tarayici,{ viewport: { width: 390, height: 800 }, serviceWorkers: 'block' })).newPage();
      pg.on('pageerror', e => hatalar.push('pageerror: ' + e.message));
      await pg.addInitScript(() => {
        const L = () => JSON.parse(localStorage.getItem('mockcloud') || '{}'), W = o => localStorage.setItem('mockcloud', JSON.stringify(o));
        if (!localStorage.getItem('mockcloud')) W({ profiller: JSON.stringify([{ id: 'p1', ad: 'Ben', yas: 'buyuk' }, { id: 'pa', ad: 'Ayse', yas: 'cocuk' }, { id: 'pb', ad: 'Burak', yas: 'cocuk' }]) });
        const M = { hazir: true, kullanici: () => ({ uid: 'u', email: 'a@b' }), dinle(f) { setTimeout(() => f({ uid: 'u' }), 0); return () => { }; },
          async indir(pid) { const c = L(); return c['v:' + pid] ? JSON.parse(c['v:' + pid]) : null; }, async yukle(v, pid) { const c = L(); c['v:' + pid] = JSON.stringify(v); W(c); },
          async profilIndir() { const c = L(); return c.profiller ? { liste: JSON.parse(c.profiller) } : null; }, async profilYukle(p) { const c = L(); c.profiller = JSON.stringify(p.liste); W(c); },
          async profilSil(pid) { const c = L(); delete c['v:' + pid]; W(c); },
          hesapTuru: () => 'password', async siniflarim() { return [{ kod: 'ABC234', ad: 'Kurs' }]; }, async hesapDogrula(p) { if (p !== 'dogru') throw new Error('Şifre hatalı.'); }, async hesapSil(codes) { W({ silindi: codes }); M.kullanici = () => null; } };
        Object.defineProperty(window, 'Bulut', { get: () => M, set: () => { } });
      });
      await pg.route('**/js/bulut.js', r => r.fulfill({ contentType: 'text/javascript', body: "window.dispatchEvent(new Event('bulut-hazir'));" }));   // the real module would overwrite the mock
      const yerel = () => pg.evaluate(() => JSON.parse(localStorage.getItem('tecvid-ogren.profiller')).liste.map(p => p.id));
      const bulut = () => pg.evaluate(() => JSON.parse(JSON.parse(localStorage.getItem('mockcloud')).profiller).filter(p => !p.silindi).map(p => p.id));
      await pg.goto(url, { waitUntil: 'domcontentloaded' }); await pg.waitForFunction(() => window.__TECVID); await pg.waitForTimeout(1200);
      await pg.evaluate(() => window.__TECVID.git('profiller'));
      await pg.click('[data-duz="pa"]'); await pg.fill('[data-form="pa"] .fAd', 'Ayse2'); await pg.click('[data-form="pa"] [data-fy="cocuk"]'); await pg.click('[data-kaydet="pa"]');
      await pg.waitForTimeout(600);
      kontrol('profil: düzenleme yeni profil açmıyor', (await yerel()).length === 3 && (await bulut()).length === 3);
      await pg.click('[data-sil="pb"]');
      kontrol('profil: silmeden önce onay penceresi çıkıyor', !!(await pg.$('.modal-arka')));
      await pg.click('.modal-arka [data-c="1"]'); await pg.waitForTimeout(600);
      kontrol('profil: silinen profil yerelde ve bulutta gitti', !(await yerel()).includes('pb') && !(await bulut()).includes('pb'));
      await pg.reload(); await pg.waitForFunction(() => window.__TECVID); await pg.waitForTimeout(1200);
      kontrol('profil: yeniden açınca silinen profil geri gelmiyor', !(await yerel()).includes('pb') && (await yerel()).length === 2, hatalar.slice(once).join(' | '));
      const merged = await pg.evaluate(() => { const m = birlestir({ okuma: [{ t: 2, n: 1, a: 1 }], gunler: { d1: 1 }, siniflar: [], eb: { x: 1 } }, { okuma: [{ t: 1, n: 1, a: 1 }], gunler: { d2: 1 }, siniflar: [{ kod: 'K' }], gs: 5 }); return [m.okuma.length, Object.keys(m.gunler).length, m.siniflar.length, m.joinedCodes.join(), m.eb.x, m.gs].join(); });
      kontrol('eşitleme: okuma raporu, çalışma günleri, sınıf ve diğer alanlar birleşince kaybolmuyor', merged === '2,2,1,K,1,5', merged);
      const sibling = await pg.evaluate(async () => { await window.Bulut.yukle({ siniflar: [{ kod: 'KRD234' }] }, 'pa'); return [await classUsedByOtherProfile('KRD234'), await classUsedByOtherProfile('YOK234')].join(); });
      kontrol('sınıf: kardeş profil aynı sınıftaysa ayrılınca kayıtlar silinmez', sibling === (await pg.evaluate(() => PR.aktif === 'pa') ? 'false,false' : 'true,false'), sibling);
      await pg.evaluate(() => { const T = window.__TECVID; T.S().siniflar = [{ kod: 'KOD234', ad: 'A' }]; T.S().ilerleme = { u0: { gecti: true } }; T.git('hesapSil'); });
      await pg.waitForFunction(() => !document.querySelector('#delOwn').hidden);
      const tryDelete = async pw => { await pg.fill('#delPassword', pw); await pg.click('#delOk'); await pg.click('.modal-arka [data-c="1"]'); await pg.waitForTimeout(500); };
      await tryDelete('yanlis');
      const refused = await pg.evaluate(() => /Şifre hatalı/.test(document.querySelector('#delError').textContent) && !document.querySelector('#delOk').disabled && !!JSON.parse(localStorage.getItem('mockcloud')).profiller);
      await pg.evaluate(() => { accountDeleting = true; }); await tryDelete('yanlis');
      kontrol('hesap silme: yarım kalan silmede yanlış şifre yüklemeyi yeniden açmaz', await pg.evaluate(() => accountDeleting && /bir kısmı silindi/.test(document.querySelector('#delError').textContent)));
      await tryDelete('dogru'); await pg.waitForTimeout(2000);
      const gone = await pg.evaluate(() => ({ cloud: JSON.parse(localStorage.getItem('mockcloud')), classes: window.__TECVID.S().siniflar, kept: !!window.__TECVID.S().ilerleme.u0, screen: !!document.querySelector('#delOk') }));
      kontrol('hesap silme: yanlış şifre silmez; doğru şifre siler, veri geri yüklenmez, telefondaki ilerleme kalır', refused && JSON.stringify(gone.cloud) === '{"silindi":["KOD234","KRD234"]}' && !gone.classes.length && gone.kept && !gone.screen, JSON.stringify([refused, gone]));
    } catch (e) { kontrol('profil yönetimi', false, e.message.split('\n')[0]); }
  }


  // Durak ışıkları, hap bilgi kartları (kontrol modu), Elif-Ba odak modu
  {
    const once = hatalar.length;
    try {
      // durak ışıkları: Bakara sayfası (işaretli) açılır, işaretler renkli
      await sayfa.evaluate(() => { const S = window.__TECVID.S(); delete S.ayar.durakIsik; window.__TECVID.git('sayfa', 2); });
      await sayfa.waitForSelector('.ko-a');
      const dm = await sayfa.evaluate(() => ({ n: document.querySelectorAll('.dm').length, sinif: [...new Set([...document.querySelectorAll('.dm')].map(x => x.className))].slice(0, 6) }));
      kontrol('durak ışıkları: sayfada işaretler renkli sarılıyor', dm.n > 0, JSON.stringify(dm));
      await sayfa.evaluate(() => { window.__TECVID.S().ayar.durakIsik = false; window.__TECVID.git('sayfa', 2); });
      await sayfa.waitForSelector('.ko-a');
      kontrol('durak ışıkları: Kapalı yapılınca renklenmiyor', (await sayfa.evaluate(() => document.querySelectorAll('.dm').length)) === 0);
      await sayfa.evaluate(() => { delete window.__TECVID.S().ayar.durakIsik; });
      // kartlar
      await sayfa.evaluate(() => window.__TECVID.git('kartlar'));
      await sayfa.waitForSelector('.kart-kutu');
      const say = await sayfa.evaluate(() => document.querySelectorAll('.kart-kutu').length);
      kontrol('kartlar: 9 kart listeleniyor', say === 9, String(say));
      await sayfa.evaluate(() => { window.__TECVID.git('kart', 'nun'); });
      await sayfa.waitForSelector('#kkKart');
      const nun = await sayfa.evaluate(() => document.querySelector('#kkKart').innerText);
      kontrol('kart: nûn kartında izhâr/iklâb/ihfâ satırları ve harfler var', /İzhâr|İzhar/i.test(nun) && /Ikl|İkl/i.test(nun) && nun.includes('ء ه ع ح غ خ'), nun.slice(0, 160));
      await sayfa.click('#kkKontrol');
      const gz = await sayfa.evaluate(() => document.querySelectorAll('.kk-gizli').length);
      kontrol('kart: kontrol modu cevapları gizliyor', gz > 3, String(gz));
      await sayfa.click('.kk-gizli');
      kontrol('kart: dokununca bir cevap açılıyor', (await sayfa.evaluate(() => document.querySelectorAll('.kk-gizli').length)) === gz - 1);
      await sayfa.click('#kkHepsi');
      kontrol('kart: Hepsini göster hepsini açıyor', (await sayfa.evaluate(() => document.querySelectorAll('.kk-gizli').length)) === 0);
      await sayfa.evaluate(() => { window.__TECVID.git('kart', 'vakf'); });
      await sayfa.waitForSelector('.kk-isik');
      const vk = await sayfa.evaluate(() => ({ tablo: document.querySelectorAll('.kk-isik').length, nokta: document.querySelectorAll('.kk-isik .dm-nokta').length }));
      kontrol('vakf kartı: Medine ve Türk tabloları, renkli noktalar', vk.tablo === 2 && vk.nokta >= 10, JSON.stringify(vk));
      // ders son sayfasında "Bu konunun kartı"
      await sayfa.evaluate(() => { const u = window.TC.U.find(x => x.id === 'u7'); window.__TECVID.S().ilerleme.u7 = window.__TECVID.S().ilerleme.u7 || {}; const D = window.__TECVID; D.git('ders', 'u7'); });
      await sayfa.waitForSelector('[data-sayfa]', { state: 'attached' });
      for (let g = 0; g < 30 && !(await sayfa.$('[data-git="kart|nun"]')); g++) { const b = await sayfa.$('[data-sayfa]:not([disabled]):last-of-type'); if (!b) break; await b.click(); }
      kontrol('ders son sayfası: "Bu konunun kartı" düğmesi var', !!(await sayfa.$('[data-git="kart|nun"]')));
      // Tecvid sekmesi: "İleri konular" paneli derse girip geri dönünce açık kalır; Elif-Ba ve kart girişleri her zaman görünür
      await sayfa.evaluate(() => { window.__TECVID.git('tecvid'); });
      await sayfa.waitForSelector('details.bolum-grup');
      kontrol('Tecvid sekmesi: Elif-Ba girişi ve Hap kartlar kısayolu görünüyor (tekrarsız)', (await sayfa.$$('.eb-giris')).length === 1 && !!(await sayfa.$('.tecvid-kutu[data-git="kartlar"]')));
      await sayfa.evaluate(() => { document.querySelector('details.bolum-grup[data-grup-ad="İleri konular"]').open = true; });
      await sayfa.waitForTimeout(100);
      await sayfa.click('details.bolum-grup[data-grup-ad="İleri konular"] .bolum');
      await sayfa.waitForSelector('.geri'); await sayfa.click('.geri');
      await sayfa.waitForSelector('details.bolum-grup');
      kontrol('Tecvid sekmesi: derse girip geri dönünce "İleri konular" açık kalıyor', await sayfa.evaluate(() => document.querySelector('details.bolum-grup[data-grup-ad="İleri konular"]').open));
      // Letter sounds: with no recorded sound the device's Arabic voice speaks the letter name / syllable
      const arSes = await sayfa.evaluate(async () => { const got = []; const ss = window.speechSynthesis; const orig = ss.speak.bind(ss); ss.speak = u => { got.push([u.text, u.lang]); setTimeout(() => u.onend && u.onend(), 5); }; const r = [await window.speakArabicLetter('h:ب'), await window.speakArabicLetter('hr:ب:1'), await window.speakArabicLetter('h:x')]; ss.speak = orig; return { r, got }; });
      kontrol('harf sesi: kayıt yoksa Arapça ses harf adını (بَاء) ve hece (بِ) okuyor', arSes.r[0] === true && arSes.r[1] === true && arSes.r[2] === false && arSes.got[0][0] === 'بَاء' && arSes.got[0][1] === 'ar-SA' && arSes.got[1][0] === 'بِ', JSON.stringify(arSes));
      // Listening drill: 'Sesi tanı' plays the Arabic letter name and offers letters as options
      const sesAl = await sayfa.evaluate(async () => { const got = []; const ss = window.speechSynthesis; const orig = ss.speak.bind(ss); ss.speak = u => { got.push([u.text, u.lang]); setTimeout(() => u.onend && u.onend(), 5); }; window.__TECVID.git('ebAlistirma', 'ses'); await new Promise(r => setTimeout(r, 900)); const dn = document.querySelector('#ebDinle'); const secenek = [...document.querySelectorAll('.eb-secenek .ar')].map(x => x.textContent); if (dn) dn.click(); await new Promise(r => setTimeout(r, 200)); ss.speak = orig; return { var: !!dn, secenek: secenek.length, got: got.length && got[got.length - 1] }; });
      kontrol('Elif-Ba alıştırma: "Sesi tanı" Dinle düğmesi Arapça sesle harf adını okuyor, şıklar harf', sesAl.var && sesAl.secenek === 4 && sesAl.got && sesAl.got[1] === 'ar-SA', JSON.stringify(sesAl));
      // Ezber: due surahs are tappable chips
      await sayfa.evaluate(() => { const S = window.__TECVID.S(); const old = Date.now() - 40 * 864e5; S.ezber = { 114: { a: 6, tam: true, eklendi: old, bitti: old, son: old, kutu: 1, vade: 0 } }; window.__TECVID.git('ezber'); });
      await sayfa.waitForSelector('[data-ez-gun="114"]'); await sayfa.click('[data-ez-gun="114"]');
      await sayfa.waitForSelector('#ayet-1');
      kontrol('ezber: Bugün listesindeki sûre adına dokununca o sûre tekrarı açılıyor', await sayfa.evaluate(() => /114|Nâs|Nas/.test(document.querySelector('.ust').innerText) || !!document.querySelector('#ayet-6')));
      // Ezber: istenen ayetten başla + ezberde meal
      await sayfa.evaluate(() => { const S = window.__TECVID.S(); S.ezber = {}; delete S.ayar.ezMeal; window.__TECVID.git('ezberCalis', 2, 'yeni'); });
      await sayfa.waitForSelector('#ezNereden');
      await sayfa.click('#ezNereden');
      await sayfa.fill('#ezNereNo', '5'); await sayfa.click('#ezNereGit');
      await sayfa.waitForFunction(() => /·\s*5/.test(document.querySelector('.ust').innerText) && document.querySelector('#ayet-5'));
      kontrol('ezber: Ayet seç ile istenen ayetten (5) başlıyor', await sayfa.evaluate(() => !document.querySelector('#ayet-1') && !!document.querySelector('#ayet-5')));
      // range: from 3 to 6 shows exactly ayahs 3..6
      await sayfa.click('#ezNereden'); await sayfa.fill('#ezNereNo', '3'); await sayfa.fill('#ezNereBit', '6'); await sayfa.click('#ezAralik');
      await sayfa.waitForSelector('#ayet-6');
      kontrol('ezber: ayet aralığı seçimi (3–6) yalnız o ayetleri gösteriyor', await sayfa.evaluate(() => !document.querySelector('#ayet-2') && !!document.querySelector('#ayet-3') && !!document.querySelector('#ayet-6') && !document.querySelector('#ayet-7')));
      await sayfa.evaluate(() => window.__TECVID.git('ezberCalis', 2, 'yeni', 5)); await sayfa.waitForSelector('#ayet-5');
      await sayfa.evaluate(() => { const d = document.querySelector('.ez-ayarlar'); if (d) d.open = true; }); await sayfa.click('#ezMeal');
      await sayfa.waitForSelector('.ez-meal', { timeout: 8000 });
      kontrol('ezber: Meal açılınca ayetlerin altında meal görünüyor', (await sayfa.$$('.ez-meal')).length >= 1);
      await sayfa.click('#ayet-5 .kelime[data-ses]');
      const latOk = await sayfa.evaluate(() => { const c = document.querySelector('#ayet-5 .ez-lat'); window.__latDbg = c ? c.textContent : 'yok'; return !!c && c.textContent.length > 3 && [...c.textContent].every(ch => ch.charCodeAt(0) < 0x600 || ch.charCodeAt(0) > 0x6FF); });
      await sayfa.click('#ayet-5 .kelime[data-ses]');
      kontrol('ezber: görünen kelimeye dokununca Latin okunuş kartı açılıyor, ikinci dokunuş kapatıyor', latOk && !(await sayfa.$('#ayet-5 .ez-lat')), String(latOk) + ' ' + await sayfa.evaluate(() => window.__latDbg));
      const ho = await sayfa.evaluate(() => { const b = document.querySelector('#ayet-5 .ayet-no-ses'); return { ses: !!b && b.dataset.ezOynat === '5', sonraki: !!document.querySelector('#ezSonraki') && !document.querySelector('#ezSonraki').disabled, onceki: !!document.querySelector('#ezOnceki') && !document.querySelector('#ezOnceki').disabled }; });
      const ids = () => sayfa.evaluate(() => [...document.querySelectorAll('.ez-kart .ez-ayet')].map(e => +e.id.replace('ayet-', '')).filter(Boolean));
      const ezIds0 = await ids(); await sayfa.click('#ezSonraki'); await sayfa.waitForFunction(m => { const l = [...document.querySelectorAll('.ez-kart .ez-ayet')].map(e => +e.id.replace('ayet-', '')); return l.length && Math.min(...l) > m; }, Math.max(...ezIds0));
      const ezIds1 = await ids(); await sayfa.click('#ezOnceki'); await sayfa.waitForFunction(m => { const l = [...document.querySelectorAll('.ez-kart .ez-ayet')].map(e => +e.id.replace('ayet-', '')); return l.length && Math.max(...l) < m; }, Math.min(...ezIds1));
      kontrol('ezber: ayet numarasına dokununca tüm ayet çalar; ‹ › ile ayetler arası hızlı geçiş', ho.ses && ho.sonraki && ho.onceki, JSON.stringify(ho));
      // Listening step: tapping a verse number repeats that ayah N times, then continues with the next ones
      await sayfa.evaluate(() => { window.__TECVID.S().ayar.ezTekrar = 2; window.__ezCal = []; window.__AudioEz = window.Audio; window.Audio = function (src) { this.src = src; this.play = () => { window.__ezCal.push((/(\d+)\.mp3|_(\d+)\.mp3/.exec(src) || []).slice(1).join('')); setTimeout(() => this.onended && this.onended(), 5); return Promise.resolve(); }; this.pause = () => { }; }; window.__TECVID.S().ezber = {}; window.__TECVID.git('ezberCalis', 112, 'yeni', 1); });
      await sayfa.waitForSelector('#ayet-1 .ayet-no-ses'); await sayfa.click('#ayet-1 .ayet-no-ses');
      await sayfa.waitForFunction(() => window.__ezCal.length >= 4, null, { timeout: 8000 });
      const ezc = await sayfa.evaluate(() => { const l = window.__ezCal.slice(0, 4), b = document.querySelector('#ezDinle'); if (b.classList.contains('caliyor')) b.click(); window.Audio = window.__AudioEz; delete window.__TECVID.S().ayar.ezTekrar; return l; });
      kontrol('ezber: ayet numarasına dokununca o ayet seçilen sayıda tekrarlanıp sıradaki ayete geçiyor', ezc[0] === ezc[1] && ezc[2] !== ezc[0] && ezc[2] === ezc[3], JSON.stringify(ezc));
      await sayfa.evaluate(() => { window.__TECVID.S().ezber = {}; window.__TECVID.git('ezberCalis', 112, 'yeni', 3); }); await sayfa.waitForSelector('#ayet-3');
      await sayfa.evaluate(() => { window.__TECVID.git('ana'); window.__TECVID.git('ezberCalis', 112, 'yeni'); }); await sayfa.waitForSelector('.ez-kart .ez-ayet');
      kontrol('ezber: sûre yeniden açılınca en son çalışılan ayetten (3) devam ediyor', await sayfa.evaluate(() => !!document.querySelector('#ayet-3') && !document.querySelector('#ayet-1')));
      const kz = await sayfa.evaluate(async () => {
        const T = window.__TECVID, S = T.S(), src = []; const A0 = window.Audio; window.Audio = function (u) { this.src = u; this.play = () => { src.push(u); return Promise.resolve(); }; this.pause = () => { }; };
        const w = () => document.querySelector('.ez-kart .kelime[data-ses]');
        delete S.ayar.kelimeSes; w().click(); await new Promise(r => setTimeout(r, 150)); const a = src.slice(); src.length = 0;
        S.ayar.kelimeSes = 'kelime'; document.querySelectorAll('.ez-kart .kelime[data-ses]')[1].click(); await new Promise(r => setTimeout(r, 150)); const b = src.slice(); delete S.ayar.kelimeSes; window.Audio = A0;
        return { ayet: a.some(u => /everyayah|diyanet/.test(u)) && !a.some(u => /wbw/.test(u)), kelime: b.some(u => /wbw/.test(u)) };
      });
      kontrol('kelimeye dokununca seçili kârinin ayeti çalıyor; ayarla yalnız kelime sesine dönülebiliyor', kz.ayet && kz.kelime, JSON.stringify(kz));
      await sayfa.evaluate(() => { const d = document.querySelector('.ez-ayarlar'); if (d) d.open = true; }); await sayfa.click('#ezAa'); await sayfa.click('[data-aa-tema="gece"]');
      const aa = await sayfa.evaluate(() => { const m = document.querySelector('main.ez-ekran'); const r = { tema: m.classList.contains('tema-gece'), bg: getComputedStyle(document.querySelector('.ez-kart')).backgroundColor }; return r; });
      kontrol('ezber: Aa ile sayfa rengi değişiyor (yazı büyüklüğü ve renk seçilebiliyor)', aa.tema && aa.bg === 'rgb(18, 18, 18)' && !!(await sayfa.$('[data-aa-ar="1.2"]')), JSON.stringify(aa));
      await sayfa.evaluate(() => { delete window.__TECVID.S().ayar.ezTema; document.querySelectorAll('.ko-menu').forEach(x => x.remove()); });
      await sayfa.evaluate(() => { window.__TECVID.S().ezber = {}; });
      await sayfa.evaluate(() => { delete window.__TECVID.S().ayar.ezMeal; window.__TECVID.S().ezber = {}; });
      // Takip: yumuşak eşleme (bozuk telaffuzlu kelime yine bulunur, alakasız ses bulunmaz)
      const ye = await sayfa.evaluate(() => { const Y = window.__TECVID.yakinEsle; return [Y('xxbismilaxx', 'bismila'), Y('bizmilla', 'bismila'), Y('alhamdulillah', 'bismila'), Y('ab', 'bismila')].map(r => r.ok); });
      kontrol('takip: yumuşak eşleme — tam ve bozuk telaffuz evet, alakasız hayır', JSON.stringify(ye) === '[true,true,false,false]', JSON.stringify(ye));
      // Müezzinlik: kaydı olmayan metinde yapay ses yok; yalnız hoca kaydı gelince dinle düğmesi çıkar
      await sayfa.evaluate(() => {   // the speech stub below is used by the letter-sound tests that follow
        window.__tts = [];
        const ss = window.speechSynthesis;
        ss.getVoices = () => [];
        ss.speak = u => { window.__tts.push(u.lang + '|' + u.text.slice(0, 12)); setTimeout(() => u.onend && u.onend(), 20); };
        ss.cancel = () => { };
        window.__TECVID.git('muezzinMetin', 'sela');
      });
      await sayfa.waitForSelector('.mz-kart');
      const yapay = await sayfa.evaluate(() => ({ tts: document.querySelectorAll('#mzTtsHepsi, [data-mztts]').length, yazi: /yapay ses/i.test(document.body.textContent) }));
      kontrol('müezzinlik: yapay sesle dinle düğmesi yok, "hoca kaydı henüz yok" notu var', yapay.tts === 0 && !yapay.yazi && /kaydı henüz yok/.test(await sayfa.evaluate(() => document.body.textContent)), JSON.stringify(yapay));
      // Kartları yazdır: sayfaya sığıyor (tek sütun, taşma yok)
      await sayfa.evaluate(() => window.__TECVID.git('kartYazdir'));
      await sayfa.waitForSelector('.kk-kart');
      await sayfa.emulateMedia({ media: 'print' });
      const yz = await sayfa.evaluate(() => { const W = document.documentElement.clientWidth; const k = [...document.querySelectorAll('.kk-kart')]; return { n: k.length, tasan: k.filter(x => x.getBoundingClientRect().right > W + 1 || x.scrollWidth > x.clientWidth + 1).length, grid: getComputedStyle(document.querySelector('.kk-izgara')).display, ust: getComputedStyle(document.querySelector('.ust')).display }; });
      await sayfa.emulateMedia({ media: 'screen' });
      kontrol('kartlar: yazdırma görünümü sayfaya sığıyor (taşma yok, tek sütun, üst çubuk gizli)', yz.n === 9 && yz.tasan === 0 && yz.grid === 'block' && yz.ust === 'none', JSON.stringify(yz));
      // Elif-Ba: harfe dokununca harfin adı söylenir (Kur'an kelimesi değil)
      await sayfa.evaluate(() => { window.__tts.length = 0; window.__TECVID.S().okunan = window.__TECVID.S().okunan || {}; window.__TECVID.S().okunan.e1 = 7; (window.__TECVID.git)('ders', 'e1'); const D = window.__TECVID; });
      await sayfa.evaluate(() => { const E = window.__TECVID; });
      for (let g = 0; g < 8 && !(await sayfa.$('.harf-tablo')); g++) { const b = await sayfa.$('[data-sayfa]:not([disabled]):last-of-type'); if (!b) break; await b.click(); }
      await sayfa.waitForSelector('.harf-tablo .ar-ses', { state: 'attached' });
      await sayfa.evaluate(() => { window.__tts.length = 0; document.querySelector('.harf-tablo .ar-ses').click(); });
      await sayfa.waitForFunction(() => window.__tts.length >= 1);
      const ha = await sayfa.evaluate(() => window.__tts[0]);
      kontrol('Elif-Ba: harfe dokununca harfin adı okunuyor (Elif), Kur\'an kelimesi (İyyâke) değil', /\|(Elif|أَلِف)/.test(ha), ha);
      // Çocuk modu sesi: â/î/û düzeltmesi, "Selâmün aleyküm" doğal okunur
      const ok_ = await sayfa.evaluate(() => [window.Sesli.okunus('Selâmün aleyküm! Bârekallah, Fâtiha'), window.Sesli.okunus('Ayn ve Ğayn')]);
      kontrol('çocuk sesi: okunuş düzeltmesi (â→a, Selamün aleyküm)', ok_[0] === 'Selamün aleyküm! Barekallah, Fatiha' && ok_[1] === 'Ayın ve Gayın', JSON.stringify(ok_));
      // Takip: kademeli tolerans (takılma uzadıkça artar) ve büyüyen "geç" düğmesi
      const tol = await sayfa.evaluate(() => { const f = window.__TECVID.canliTolerans; return [f(20, 0, false), f(20, 4000, true), f(20, 6000, true), f(20, 9000, true), f(20, 9000, false)].map(x => +x.toFixed(1)); });
      kontrol('takip: tolerans takılma süresiyle artıyor, sessizken artmıyor', JSON.stringify(tol) === '[7,8.4,10,12,7]', JSON.stringify(tol));
      // Ezber: ileri ayetten başlanınca atlanan ayetler zayıf listeye girer ve bitişte uyarılır
      await sayfa.evaluate(() => { const S = window.__TECVID.S(); S.ezber = { 2: { a: 2, tam: false, eklendi: Date.now(), son: 0, kutu: 0, vade: 0 } }; window.__TECVID.git('ezberCalis', 2, 'yeni', 5); });
      await sayfa.waitForSelector('#ayet-5');
      for (let g = 0; g < 12 && !(await sayfa.$('.ez-bitti')); g++) { const b = await sayfa.$('#ezAtla, #ezIleriAlt'); if (!b) break; await b.click(); await sayfa.waitForTimeout(80); }
      await sayfa.waitForSelector('.ez-bitti');
      const atl = await sayfa.evaluate(() => ({ metin: document.querySelector('.ez-bitti').innerText, zayif: (window.__TECVID.S().ezber[2] || {}).zayif, a: (window.__TECVID.S().ezber[2] || {}).a, btn: !!document.querySelector('#ezAtlananCalis') }));
      kontrol('ezber: atlanan ayetler (3–4) zayıf listeye girip uyarılıyor', atl.btn && /3–4/.test(atl.metin) && JSON.stringify(atl.zayif) === '[3,4]', JSON.stringify(atl));
      await sayfa.evaluate(() => { window.__TECVID.S().ezber = {}; });
      // Ezber adımları: Dinle · Oku · Bağla; Oku'da Gizlilik (Göster/Yarısı/Gizle); tekrar kipinde gizlilik düğmesi yok ama hepsi gizli
      await sayfa.evaluate(() => { window.__TECVID.S().ezber = {}; window.__TECVID.git('ezberCalis', 2, 'yeni', 5); }); await sayfa.waitForSelector('#ayet-5');
      const adimlar = await sayfa.evaluate(() => [...document.querySelectorAll('.ez-adim')].map(b => b.textContent.replace(/[✓\s]+$/, '').trim()));
      await sayfa.evaluate(() => { const b = document.querySelector('[data-ez-adim="1"]'); if (b) b.click(); }); await sayfa.waitForSelector('.ez-giz-sec', { state: 'attached' });
      await sayfa.evaluate(() => { const b = document.querySelector('[data-ez-giz="1"]'); if (b) b.click(); }); await sayfa.waitForTimeout(150);
      const yari = await sayfa.evaluate(() => document.querySelectorAll('.ez-kart .kelime.gizli').length);
      await sayfa.evaluate(() => { const b = document.querySelector('[data-ez-giz="2"]'); if (b) b.click(); }); await sayfa.waitForTimeout(150);
      const hep = await sayfa.evaluate(() => ({ gizli: document.querySelectorAll('.ez-kart .kelime.gizli').length, ilk: !!document.querySelector('#ezIlk') }));
      kontrol('ezber: 3 adım (Dinle·Oku·Bağla) ve Oku\'da Göster/Yarısı/Gizle çalışıyor', JSON.stringify(adimlar) === JSON.stringify(['Dinle', 'Oku', 'Bağla']) && yari > 0 && hep.gizli > yari && hep.ilk, JSON.stringify({ adimlar, yari, hep }));
      await sayfa.evaluate(() => { window.__TECVID.S().ezber = { 112: { a: 4, tam: true, eklendi: Date.now(), son: 0, kutu: 1, vade: 0 } }; window.__TECVID.git('ezberCalis', 112, 'tekrar'); }); await sayfa.waitForSelector('.ez-kart');
      const tek = await sayfa.evaluate(() => ({ giz: !!document.querySelector('.ez-giz-sec'), goz: !!document.querySelector('#ezGoz'), gizli: document.querySelectorAll('.ez-kart .kelime.gizli').length }));
      kontrol('ezber: tekrar kipinde gizlilik düğmesi yok, hepsi gizli, Göz at var', !tek.giz && tek.goz && tek.gizli > 0, JSON.stringify(tek));
      await sayfa.evaluate(() => { window.__TECVID.S().ezber = {}; });
      // Notlar: ayet notu, ders notu, Notlarım (yer imleriyle birleşik), oraya git, düzenle, sil
      await sayfa.evaluate(() => { const S = window.__TECVID.S(); S.notlar = []; S.kuran = { hedef: 5, ayetHedef: 10, gorunum: 'mushaf', tema: 'acik', gun: {}, ay: {}, imler: [{ n: 1, a: 2, renk: 'kirmizi', t: Date.now() }] }; window.__TECVID.git('sayfa', 28); });
      await sayfa.waitForSelector('[data-ko-ayet="2:185"]');
      await sayfa.click('[data-ko-ayet="2:185"]');
      await sayfa.click('[data-km="not"]');
      await sayfa.fill('#notMetin', 'Ramazan ayeti, tekrar bak');
      await sayfa.click('#notKaydet');
      await sayfa.waitForSelector('.ko-no.ko-not');
      kontrol('not: ayet notu kaydoluyor, ayet numarasında 📝 işareti çıkıyor', await sayfa.evaluate(() => window.__TECVID.S().notlar.length === 1 && window.__TECVID.S().notlar[0].y === '2:185' && document.querySelector('.ko-no.ko-not').dataset.koAyet === '2:185'));
      await sayfa.evaluate(() => window.__TECVID.git('ders', 'e1'));
      await sayfa.waitForSelector('#dersNot', { state: 'attached' });
      const extras = await sayfa.$('.ders-diger:not([open]) summary'); if (extras) await extras.click();
      await sayfa.click('#dersNot'); await sayfa.fill('#notMetin', 'Harfler: ب ت ث karıştırıyorum'); await sayfa.click('#notKaydet');
      await sayfa.evaluate(() => window.__TECVID.git('notlar'));
      await sayfa.waitForSelector('.not-oge');
      const nl = await sayfa.evaluate(() => ({ not: document.querySelectorAll('.not-oge').length, im: document.querySelectorAll('.ko-im').length, metin: document.querySelector('#app').innerText }));
      kontrol('Notlarım: notlar ve yer imleri birlikte listeleniyor', nl.not === 2 && nl.im === 1 && /Ramazan ayeti/.test(nl.metin) && /Harfler/.test(nl.metin), JSON.stringify({ not: nl.not, im: nl.im }));
      await sayfa.click('[data-not-suz="ders"]');
      kontrol('Notlarım: Ders notları filtresi yalnız ders notunu gösteriyor', (await sayfa.$$('.not-oge')).length === 1);
      await sayfa.fill('#notAra', 'ramazan');
      await sayfa.click('[data-not-suz="notlar"]');
      kontrol('Notlarım: arama notun metninde buluyor', (await sayfa.$$('.not-oge')).length === 1 && /Ramazan/.test(await sayfa.evaluate(() => document.querySelector('.not-oge').innerText)));
      await sayfa.click('.not-git');
      await sayfa.waitForSelector('.ko-sayfa, .ko-a');
      kontrol('Notlarım: nota dokununca ilgili Kur\'an sayfasına gidiyor (Bakara 185, sayfa 28)', /Sayfa 28/.test(await sayfa.evaluate(() => document.querySelector('#app').innerText)));
      await sayfa.evaluate(() => window.__TECVID.git('notlar'));
      await sayfa.waitForSelector('#notAra'); await sayfa.fill('#notAra', ''); await sayfa.click('[data-not-suz="hepsi"]');
      await sayfa.waitForSelector('[data-not-duzenle]'); await sayfa.click('[data-not-duzenle]');
      await sayfa.fill('#notMetin', 'Düzeltildi'); await sayfa.click('#notKaydet');
      kontrol('not: düzenleme kaydoluyor, yeni not açmıyor', await sayfa.evaluate(() => window.__TECVID.S().notlar.length === 2 && window.__TECVID.S().notlar.some(x => x.m === 'Düzeltildi')));
      await sayfa.click('[data-not-duzenle]'); await sayfa.click('#notSil');
      kontrol('not: silinen not listeden kalkıyor', (await sayfa.$$('.not-oge')).length === 1);
      await sayfa.evaluate(() => { window.__TECVID.S().notlar = []; });
      // Tekrarla: sessiz tekrar payı ve "tekrarlar bitince" ayarları kaydolur
      await sayfa.evaluate(() => { delete window.__TECVID.S().ayar.tk; window.__TECVID.git('tekrarla', 112, 1, 4); });
      await sayfa.waitForSelector('[data-tk-pay]', { state: 'attached' });
      await sayfa.evaluate(() => { document.querySelector('#tkAyarKutu').open = true; });
      await sayfa.click('[data-tk-pay="2"]'); await sayfa.click('[data-tk-bitince="1"]');
      const tkp = await sayfa.evaluate(() => { const a = window.__TECVID.S().ayar.tk || {}; return { pay: a.pay, oto: a.oto, chk: document.querySelector('#tkOto').checked }; });
      kontrol('tekrarla: sessiz tekrar payı ×2 ve "başa dönsün" ayarları kaydoluyor', tkp.pay === 2 && tkp.oto === true && tkp.chk === true, JSON.stringify(tkp));
      await sayfa.evaluate(() => { delete window.__TECVID.S().ayar.tk; });
      // Sayfa temaları: 7 tema, seçilince sayfaya uygulanır
      await sayfa.evaluate(() => { window.__TECVID.S().kuran.tema = 'acik'; window.__TECVID.git('sayfa', 3); });
      await sayfa.waitForSelector('#okuEkran'); await sayfa.click('#koAyar');
      const tm = await sayfa.evaluate(() => { const b = [...document.querySelectorAll('[data-grup="tema"] [data-ka]')]; return b.map(x => x.dataset.ka); });
      kontrol('temalar: menüde 7 sayfa teması listeleniyor', JSON.stringify(tm) === '["acik","yumusak","sepya","gece","galaksi","gunbatimi","amber"]', JSON.stringify(tm));
      await sayfa.evaluate(() => { document.querySelector('[data-grup="tema"] [data-ka="galaksi"]').click(); });
      await sayfa.waitForSelector('#okuEkran.tema-galaksi');
      const renk = await sayfa.evaluate(() => getComputedStyle(document.querySelector('#okuEkran')).getPropertyValue('--ko-kagit').trim());
      kontrol('temalar: Galaksi seçilince sayfa o temaya geçiyor (--ko-kagit)', renk === '#1e2236', renk);
      await sayfa.evaluate(() => { window.__TECVID.S().kuran.tema = 'acik'; });
      // Mini oynatıcı: Dinle ile açılır; sonraki/önceki ayet, duraklat, hız, büyüt, kapat
      await sayfa.evaluate(() => {
        window.__au = []; window.__AudioAsil = window.__AudioAsil || window.Audio;
        window.Audio = function (src) { this.src = src; this.duration = 6; this.currentTime = 1; this.playbackRate = 1; this.paused = false; this.play = () => Promise.resolve(); this.pause = () => { this.paused = true; }; window.__au.push(this); };
        window.__TECVID.S().kuran.tema = 'acik'; delete window.__TECVID.S().ayar.hiz; window.__TECVID.git('sayfa', 28);
      });
      await sayfa.waitForSelector('#koDinle'); await sayfa.click('#koDinle');
      await sayfa.waitForSelector('#koMini');
      const yer0 = await sayfa.evaluate(() => document.querySelector('#koMiniYer').textContent);
      await sayfa.click('#koMiniIleri');
      const yer1 = await sayfa.evaluate(() => document.querySelector('#koMiniYer').textContent);
      kontrol('mini oynatıcı: sonraki ayet düğmesi ayeti değiştiriyor', yer0 !== yer1 && /Bakara/.test(yer1), yer0 + ' → ' + yer1);
      await sayfa.click('#koMiniGeri');
      kontrol('mini oynatıcı: önceki ayet düğmesi geri dönüyor', (await sayfa.evaluate(() => document.querySelector('#koMiniYer').textContent)) === yer0);
      await sayfa.click('#koMiniArti');
      const hz = await sayfa.evaluate(() => ({ yazi: document.querySelector('#koMiniHiz').textContent, au: window.__au[window.__au.length - 1].playbackRate, kayit: window.__TECVID.S().ayar.hiz }));
      kontrol('mini oynatıcı: hız + düğmesi 1.25× yapıyor ve sesi etkiliyor', hz.yazi === '1.25×' && hz.au === 1.25 && hz.kayit === 1.25, JSON.stringify(hz));
      await sayfa.click('#koMiniOyna');
      kontrol('mini oynatıcı: duraklat sesi durduruyor', await sayfa.evaluate(() => window.__au[window.__au.length - 1].paused === true && document.querySelector('#koMiniOyna').textContent === '▶'));
      await sayfa.click('#koMiniTam');
      const tam = await sayfa.evaluate(() => ({ cls: document.querySelector('#koMini').classList.contains('tam'), ar: document.querySelector('#koMiniAr').textContent.length > 5, pos: getComputedStyle(document.querySelector('#koMini')).top }));
      kontrol('mini oynatıcı: büyütünce tam ekran, Arapça ayet görünüyor', tam.cls && tam.ar && tam.pos === '0px', JSON.stringify(tam));
      await sayfa.click('#koMiniKucult'); await sayfa.click('#koMiniKapat');
      kontrol('mini oynatıcı: kapatınca çubuk kalkıyor, Dinle düğmesi sıfırlanıyor', await sayfa.evaluate(() => !document.querySelector('#koMini') && /Dinle/.test(document.querySelector('#koDinle').textContent)));
      await sayfa.evaluate(() => { window.Audio = window.__AudioAsil; delete window.__TECVID.S().ayar.hiz; });
      // Kaynak gelince etkinleşen görünümler: kelime meali ve mushaf resmi (sahte kaynakla); kaynak yokken menüde görünmez
      await sayfa.evaluate(() => { window.__TECVID.S().kuran.gorunum = 'mushaf'; window.__TECVID.git('sayfa', 1); });
      await sayfa.waitForSelector('#koAyar'); await sayfa.click('#koAyar');
      kontrol('kelime meali / mushaf resmi: kaynak yokken menüde görünmüyor', await sayfa.evaluate(() => !document.querySelector('.gor-kart [class*="gor-kelime"]') && !document.querySelector('.gor-kart .gor-resim')));
      await sayfa.route('**/kuran/kelime-meal/test/001.json', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify([['Allah’ın', 'adıyla', 'Rahman', 'Rahim'], ['Hamd', 'Allah’a']]) }));
      await sayfa.evaluate(() => { window.__TECVID.KELIME_MEAL_KAYNAK.push({ id: 'test', ad: 'Test', kaynak: 'deneme', yol: 'test' }); window.__TECVID.MUSHAF_RESIM.v = { ad: 'Test', kaynak: 'deneme', url: p => 'icons/icon-192.png' }; window.__TECVID.S().kuran.gorunum = 'kelime'; window.__TECVID.git('sayfa', 1); });
      await sayfa.waitForSelector('.kelime-an');
      const km = await sayfa.evaluate(() => ({ an: document.querySelectorAll('.kelime-an').length, ilk: document.querySelector('.kelime-an').textContent }));
      kontrol('kelime meali: her kelimenin altında anlam görünüyor', km.an >= 4 && km.ilk === 'Allah’ın', JSON.stringify(km));
      await sayfa.evaluate(() => { window.__TECVID.S().kuran.gorunum = 'kelimemeal'; window.__TECVID.git('sayfa', 1); });
      await sayfa.waitForSelector('.kelime-an'); await sayfa.waitForSelector('.ko-meal');
      kontrol('kelime + meal: kelime anlamı ve ayet meali birlikte', await sayfa.evaluate(() => document.querySelectorAll('.kelime-an').length >= 4 && document.querySelectorAll('.ko-meal').length >= 1));
      await sayfa.evaluate(() => { window.__TECVID.S().kuran.gorunum = 'resim'; window.__TECVID.git('sayfa', 1); });
      await sayfa.waitForSelector('.ko-resim');
      kontrol('mushaf resmi: sayfa resmi gösteriliyor', await sayfa.evaluate(() => /icon-192/.test(document.querySelector('.ko-resim').getAttribute('src'))));
      await sayfa.evaluate(() => { window.__TECVID.KELIME_MEAL_KAYNAK.length = 0; window.__TECVID.MUSHAF_RESIM.v = null; window.__TECVID.S().kuran.gorunum = 'mushaf'; });
      // Sürüklenebilir kaydırma çubuğu: sayfa kaydırılınca tutamaç iner, sürüklenince sayfa kayar
      await sayfa.evaluate(() => { window.__TECVID.S().kuran.gorunum = 'meal'; window.__TECVID.git('sayfa', 28); });
      await sayfa.waitForSelector('#koKaydir:not([hidden])', { timeout: 8000 });
      await sayfa.evaluate(() => window.scrollTo(0, 0)); await sayfa.waitForTimeout(150);
      const y0 = await sayfa.evaluate(() => parseFloat(document.querySelector('#koKaydirTut').style.top) || 0);
      await sayfa.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await sayfa.waitForTimeout(250);
      const y1 = await sayfa.evaluate(() => parseFloat(document.querySelector('#koKaydirTut').style.top) || 0);
      kontrol('kaydırma çubuğu: sayfa kayınca tutamaç aşağı iniyor', y1 > y0 + 50, y0 + ' → ' + y1);
      await sayfa.evaluate(() => window.scrollTo(0, 0)); await sayfa.waitForTimeout(200);
      const kb = await sayfa.evaluate(() => { const r = document.querySelector('#koKaydir').getBoundingClientRect(); return { x: r.left + r.width / 2, y1: r.top + 40, y2: r.top + r.height * 0.6 }; });
      await sayfa.mouse.move(kb.x, kb.y1); await sayfa.mouse.down(); await sayfa.mouse.move(kb.x, kb.y2, { steps: 6 }); await sayfa.mouse.up();
      await sayfa.waitForTimeout(150);
      kontrol('kaydırma çubuğu: sürüklenince sayfa kayıyor', (await sayfa.evaluate(() => window.scrollY)) > 300, String(await sayfa.evaluate(() => window.scrollY)));
      await sayfa.evaluate(() => { window.__TECVID.S().kuran.gorunum = 'mushaf'; window.scrollTo(0, 0); });
      // Takip: ortam kontrolü (kısık / gürültülü / normal) ve okuma hızı çarpanı
      const ok2 = await sayfa.evaluate(() => { const K = window.__TECVID.canliOrtamKontrol, Hc = window.__TECVID.canliHizCarpani, Tl = window.__TECVID.canliTolerans; const rms = (v, n = 20) => Array(n).fill(v);
        return [K(rms(0.002)).durum, K(rms(0.05)).durum, K(rms(0.02)).durum, K([0.1]).durum, Hc(null), Hc({ ilkIlerleme: Date.now() - 5000, c: 150 }), +Tl(20, 0, false, 1.4).toFixed(1)]; });
      kontrol('takip: ortam kontrolü ve hız çarpanı', JSON.stringify(ok2) === '["sessiz","gurultulu","ok","ok",1,1.4,9.8]', JSON.stringify(ok2));
      // Harf sesi: hocanın kaydı varsa o çalar (Elif-Ba, harf kartı, mahreç); yoksa Elif-Ba'da harfin adı yapay sesle
      await sayfa.evaluate(async () => {
        window.__calan = []; window.__AudioAsil2 = window.Audio;
        window.Audio = function (src) { this.src = src; this.play = () => { window.__calan.push('ses'); return Promise.resolve(); }; this.pause = () => { }; this.onended = null; };
        await HarfSes.kaydet('h:' + window.TC.HARFLER[1][0], new Blob([new Uint8Array(40)], { type: 'audio/webm' }));
        window.__tts.length = 0;
      });
      await sayfa.evaluate(() => { window.__TECVID.git('harfKarti', window.TC.HARFLER[1][0]); });
      await sayfa.waitForSelector('#hkHarfSes'); await sayfa.click('#hkHarfSes');
      await sayfa.waitForFunction(() => window.__calan.length >= 1);
      kontrol('harf sesi: harf kartında büyük harfe dokununca hocanın kaydı çalıyor (yapay ses değil)', await sayfa.evaluate(() => window.__calan.length === 1 && window.__tts.length === 0));
      await sayfa.evaluate(() => { window.__calan.length = 0; window.__TECVID.git('harfKartlari'); });
      await sayfa.waitForSelector('[data-hkses]');
      await sayfa.evaluate(() => { document.querySelector('[data-hkses="' + window.TC.HARFLER[1][0] + '"]').click(); });
      await sayfa.waitForFunction(() => window.__calan.length >= 1);
      kontrol('harf sesi: mahreç şemasında harfin 🔊 düğmesi hocanın kaydını çalıyor ve harf kartına gitmiyor', await sayfa.evaluate(() => window.__calan.length === 1 && !!document.querySelector('[data-hkses]')));
      await sayfa.evaluate(() => { window.Audio = window.__AudioAsil2; });
      // Ana sayfa kişiselleştirme: profile göre düzen, kart gizleme/sıralama, hızlı erişim, hızlı ayarlar
      await sayfa.evaluate(() => { const S = window.__TECVID.S(); for (const k of ['anaTur', 'anaSira', 'anaGizli', 'hizli']) delete S.ayar[k]; S.kuran = { hedef: 5, ayetHedef: 10, gorunum: 'mushaf', tema: 'acik', gun: {}, ay: {}, imler: [] }; S.okunan = {}; S.ilerleme = {}; window.__TECVID.git('ana'); });
      await sayfa.waitForSelector('.ana-hizli');
      const a1 = await sayfa.evaluate(() => ({ elifba: !!document.querySelector('.ana-elifba'), kuran: !!document.querySelector('.ana-kuran'), hizli: [...document.querySelectorAll('.ana-hizli-oge')].map(x => x.dataset.git), hadis: !!document.querySelector('.hadis-kart') }));
      kontrol('ana sayfa: sıfırdan (otomatik) profil — Elif-Ba kartı bugünkü ders kartıyla çift olmaz, hızlı erişimde Elif-Ba tekrarı yok (alıştırma var)', !a1.elifba && !a1.kuran && a1.hizli.map(x => x.split('|')[0]).join() === 'sayfa,kuranDinle,ebAlistirma,kartlar' && !a1.hizli.includes('elifba') && !a1.hadis, JSON.stringify(a1));
      await sayfa.evaluate(() => { window.__TECVID.S().ayar.anaTur = 'kuran'; window.__TECVID.git('ana'); });
      await sayfa.waitForSelector('.ana-kuran');
      const a2 = await sayfa.evaluate(() => ({ elifba: !!document.querySelector('.ana-elifba'), hizli: [...document.querySelectorAll('.ana-hizli-oge')].map(x => x.dataset.git.split('|')[0]), ilk: document.querySelector('#app main').children[3] && document.querySelector('.ana-kuran') ? true : false }));
      kontrol('ana sayfa: Kur\'an okuyorum profili — Kur\'an kartı, Elif-Ba gizli, hızlı erişim Kaldığım yer/Tekrarla/Ezber/Namaz duaları', !a2.elifba && JSON.stringify(a2.hizli) === '["sayfa","tekrarla","ezber","muezzin"]', JSON.stringify(a2));
      await sayfa.evaluate(() => window.__TECVID.git('anaDuzenle'));
      await sayfa.waitForSelector('[data-ana-gor="hadis"]');
      await sayfa.click('[data-ana-gor="hadis"]');
      await sayfa.waitForSelector('[data-ana-yukari="satirlar"]'); await sayfa.click('[data-ana-yukari="satirlar"]');
      const d1 = await sayfa.evaluate(() => { const A = window.__TECVID.S().ayar; return { gizli: A.anaGizli, sira: A.anaSira }; });
      kontrol('ana sayfayı düzenle: kart gizleme ve sıra değiştirme kaydoluyor', !d1.gizli.includes('hadis') && d1.gizli.includes('soru') && d1.sira.indexOf('satirlar') === 5 && d1.sira.indexOf('satirlar') < d1.sira.indexOf('hadis'), JSON.stringify(d1));
      await sayfa.click('[data-ana-hizli="kartlar"]');
      kontrol('ana sayfayı düzenle: hızlı erişim 4 doluyken beşincisi eklenmiyor', await sayfa.evaluate(() => document.querySelectorAll('[data-ana-hizli].aktif').length === 4 && !document.querySelector('[data-ana-hizli="kartlar"].aktif')));
      await sayfa.click('[data-ana-hizli="ezber"]'); await sayfa.click('[data-ana-hizli="kartlar"]');
      await sayfa.evaluate(() => window.__TECVID.git('ana'));
      await sayfa.waitForSelector('.ana-hizli');
      const a3 = await sayfa.evaluate(() => ({ hadis: !!document.querySelector('.hadis-kart'), hizli: [...document.querySelectorAll('.ana-hizli-oge')].map(x => x.dataset.git.split('|')[0]) }));
      kontrol('ana sayfa: açılan hadis kartı var, seçilen hızlı erişim (Ezber çıkıp Hap kartlar girdi) görünüyor', a3.hadis && a3.hizli.includes('kartlar') && !a3.hizli.includes('ezber'), JSON.stringify(a3));
      // hızlı ayarlar kartı: gizli kartı aç, günlük hedef değiştir
      await sayfa.evaluate(() => { const A = window.__TECVID.S().ayar; A.anaGizli = A.anaGizli.filter(x => x !== 'hizliAyar'); window.__TECVID.git('ana'); });
      await sayfa.waitForSelector('.ana-hizli-ayar [data-ha="hedef"][data-v="30"]'); await sayfa.click('.ana-hizli-ayar [data-ha="hedef"][data-v="30"]');
      kontrol('hızlı ayarlar: ana sayfadan günlük hedef 30 dk yapılıyor', await sayfa.evaluate(() => window.__TECVID.S().ayar.hedefDk === 30));
      await sayfa.evaluate(() => window.__TECVID.git('anaDuzenle')); await sayfa.waitForSelector('#anaSifirla'); await sayfa.click('#anaSifirla');
      kontrol('ana sayfayı düzenle: Varsayılana dön özelleştirmeleri siliyor', await sayfa.evaluate(() => { const A = window.__TECVID.S().ayar; return !A.anaTur && !A.anaSira && !A.anaGizli && !A.hizli; }));
      await sayfa.evaluate(() => { delete window.__TECVID.S().ayar.hedefDk; });
      // Elif-Ba alıştırmaları: harfi tanı (10 soru), eşleştir; doğru/yanlış kaydı
      await sayfa.evaluate(() => { delete window.__TECVID.S().eb; window.__TECVID.git('ebAlistirma', 'tani'); });
      await sayfa.waitForSelector('.eb-secenek');
      for (let g = 0; g < 10; g++) {
        await sayfa.waitForSelector('.eb-secenek:not([disabled])');
        const dg = await sayfa.evaluate(() => { const E = window.__TECVID.eba(); return E.sorular[E.i].dogru; });
        await sayfa.click(`.eb-secenek[data-eb="${dg}"]`);
        await sayfa.click('#ebIleri');
      }
      await sayfa.waitForSelector('.eb-bitti');
      const eb1 = await sayfa.evaluate(() => ({ metin: document.querySelector('.eb-bitti').innerText, say: Object.keys((window.__TECVID.S().eb || {}).k || {}).length, d: Object.values(window.__TECVID.S().eb.k).reduce((a, x) => a + x.d, 0) }));
      kontrol('Elif-Ba alıştırma: harfi tanı — 10/10 doğru kaydoluyor', /10\/10/.test(eb1.metin) && eb1.d === 10, JSON.stringify(eb1));
      await sayfa.evaluate(() => { window.__TECVID.eba().mod = null; window.__TECVID.git('ebAlistirma', 'esles'); });
      await sayfa.waitForSelector('.eb-esles-oge');
      for (let tur = 0; tur < 3; tur++) {
        await sayfa.waitForSelector('[data-ebh]');
        for (let k = 0; k < 5; k++) {
          const cift = await sayfa.evaluate(() => { const E = window.__TECVID.eba().es, h = E.l.find(x => !E.eslesen.includes(x[0])); return h ? [h[0], h[1]] : null; });
          await sayfa.click(`[data-ebh="${cift[0]}"]`); await sayfa.click(`[data-eba="${cift[1]}"]`);
        }
        await sayfa.click('#ebIleri');
      }
      await sayfa.waitForSelector('.eb-bitti');
      kontrol('Elif-Ba alıştırma: eşleştir — 3 tur, 15/15 doğru', /15\/15/.test(await sayfa.evaluate(() => document.querySelector('.eb-bitti').innerText)));
      await sayfa.evaluate(() => { window.__TECVID.eba().mod = null; delete window.__TECVID.S().eb; });
      // Erişilebilirlik: temel ekranlarda dokunma hedefi (≥ 40 px) ve 12 px altı yazı sayısı
      const kk = await sayfa.evaluate(async () => {
        const out = {};
        for (const [ad, a] of [['ders', ['ders', 'u7']], ['tekrarla', ['tekrarla', 112, 1, 4]], ['gunluk', ['gunluk']]]) {
          window.__TECVID.git(...a); await new Promise(r => setTimeout(r, 500));
          const el = [...document.querySelectorAll('button, [role=button], summary, input[type=number], select')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
          out[ad] = el.filter(e => e.getBoundingClientRect().height < 40 && !e.classList.contains('terim')).length;
        }
        return out;
      });
      kontrol('erişilebilirlik: ders, Tekrarla ve günlük ders ekranlarında dokunma hedefi < 40 px öğe yok', kk.ders === 0 && kk.tekrarla === 0 && kk.gunluk === 0, JSON.stringify(kk));
      await sayfa.evaluate(() => { delete window.__TECVID.S().ezber; window.__TECVID.git('ezber'); });
      await sayfa.waitForSelector('.ez-bos');
      kontrol('ezber: boş durumda tek, yönlendirici "Süre ekle" kartı çıkıyor', await sayfa.evaluate(() => !!document.querySelector('.ez-bos [data-git="ezberEkle"]')));
      // Ayet ara: Arapça (harekesiz) ve Türkçe meal araması, sonuca dokununca sayfaya gider
      await sayfa.evaluate(() => { window.__TECVID.git('ayetAra'); });
      await sayfa.waitForSelector('#araGiris');
      await sayfa.fill('#araGiris', 'الحمد لله');
      await sayfa.waitForSelector('.ara-sonuc', { timeout: 15000 });
      const ar1 = await sayfa.evaluate(() => ({ n: document.querySelectorAll('.ara-sonuc').length, ilk: document.querySelector('.ara-sonuc small').textContent, ar: !!document.querySelector('.ara-metin.ar') }));
      kontrol('ayet ara: Arapça "الحمد لله" Fâtiha 1:2\'yi buluyor', ar1.n >= 1 && /1:2/.test(ar1.ilk) && ar1.ar, JSON.stringify(ar1));
      await sayfa.fill('#araGiris', 'alemlerin rabbi');
      await sayfa.waitForFunction(() => { const x = document.querySelector('.ara-sonuc small'); return x && /1:2/.test(x.textContent) && !document.querySelector('.ara-metin.ar'); }, null, { timeout: 15000 });
      kontrol('ayet ara: Türkçe "alemlerin rabbi" meal içinde buluyor (harf/aksan farkı yok sayılır)', await sayfa.evaluate(() => /lem/i.test(document.querySelector('.ara-metin').textContent)));
      await sayfa.fill('#araGiris', 'ABCXYZQQ');
      await sayfa.waitForFunction(() => /Sonuç yok/.test(document.querySelector('#araSonuc').innerText), null, { timeout: 15000 });
      await sayfa.fill('#araGiris', 'الحمد لله'); await sayfa.waitForSelector('.ara-sonuc');
      await sayfa.click('.ara-sonuc');
      await sayfa.waitForFunction(() => /Sayfa 1/.test(document.querySelector('#app').innerText));
      kontrol('ayet ara: sonuca dokununca Kur\'an sayfasına gidiyor', true);
      // Ezber: sabak/sabakî/münzil adları ve ezber raporu
      await sayfa.evaluate(() => { const S = window.__TECVID.S(); S.ezber = { 114: { a: 6, tam: true, eklendi: Date.now() - 20 * 864e5, bitti: Date.now() - 20 * 864e5, son: Date.now() - 3 * 864e5, kutu: 2, vade: Date.now() + 864e5, zayif: [2] }, 112: { a: 2, tam: false, eklendi: Date.now(), son: 0, kutu: 0, vade: 0 } }; delete window.__ezberRapor; window.__TECVID.git('ezber'); });
      await sayfa.waitForSelector('#ezRapor');
      const sb = await sayfa.evaluate(() => document.querySelector('.ez-bugun').innerText + (document.querySelector('.ez-terim') ? ' [terim]' : ''));
      kontrol('ezber: "Şimdi" kartında bugünkü ders var, Sabak/münzil terimleri yok', /ŞİMD[Iİiı]/i.test(sb) && !!(await sayfa.$('.ez-simdi')) && !/sabak|münzil/i.test(sb), sb.slice(0, 80));
      await sayfa.evaluate(() => { navigator.share = undefined; Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.resolve() }, configurable: true }); });
      await sayfa.click('#ezRapor');
      const rap = await sayfa.evaluate(() => window.__ezberRapor);
      kontrol('ezber raporu: sûreler, ilerleme ve zayıf ayet metne yazılıyor', /Ezber raporu/.test(rap) && /ezberde/.test(rap) && /zayıf ayet: 2/.test(rap) && /2\/\d+ ayet/.test(rap), (rap || '').slice(0, 160));
      const sinir = await sayfa.evaluate(() => { const S = window.__TECVID.S(), g = 864e5, now = Date.now(); S.ezber = {}; for (let n = 100; n < 110; n++) S.ezber[n] = { a: 3, tam: true, eklendi: now - 40 * g, bitti: now - 30 * g, son: now - 3 * g, kutu: 2, vade: now - g, zayif: [] }; delete S.ayar.ezGorevSinir; const k5 = memoTodayTasks(); S.ayar.ezGorevSinir = 0; const k0 = memoTodayTasks(); delete S.ayar.ezGorevSinir;
        S.ezber = { 112: { a: 4, tam: true, eklendi: now - 5 * g, bitti: now - 2 * g, son: now - g, kutu: 3, vade: 0 } }; markRepeated(112); const yeni = Math.round((S.ezber[112].vade - Date.now()) / g); S.ezber = {}; return { k5: k5.length, kalan: k5.kalan, k0: k0.length, yeni }; });
      kontrol('ezber: günlük görev sınırı (5) uygulanıyor, Hepsi sınırsız; ilk 14 gün tekrar her gün', sinir.k5 === 5 && sinir.k0 >= 10 && sinir.kalan === sinir.k0 - 5 && sinir.yeni === 1, JSON.stringify(sinir));
      const dz = await sayfa.evaluate(() => { const S = window.__TECVID.S(), g = 864e5, now = Date.now();
        S.ezber = { 112: { a: 4, tam: true, eklendi: now - 40 * g, bitti: now - 30 * g, son: 3, kutu: 2, vade: 0 } }; normalizeMemo(); const mig = { son: S.ezber[112].son, pos: S.ezber[112].pos };
        markRepeated(112); markRepeated(112); const kutu = S.ezber[112].kutu;
        S.ezber = { 112: { a: 4, tam: false, eklendi: now, son: 0 } }; S.srs = Object.assign(S.srs || {}, { 'h:t:112:2': { kutu: 1, hata: true } }); const zor = struggleList().map(x => x.n + ':' + x.a).join(); delete S.srs['h:t:112:2']; S.ezber = {};
        return { mig, kutu, zor }; });
      kontrol('ezber: eski "son" ayet imleci pos\'a taşınıyor, kutu günde bir kez artıyor, test hatası Takıldıklarım\'a düşüyor', dz.mig.son === 0 && dz.mig.pos === 3 && dz.kutu === 3 && dz.zor === '112:2', JSON.stringify(dz));
      const kilit = await sayfa.evaluate(async () => { localStorage.removeItem('tecvid-ogren.pin'); const pr = window.ebeveynKilidi(); await new Promise(r => setTimeout(r, 150)); const soru = (document.querySelector('.kilit-soru') || {}).textContent || ''; document.getElementById('kilitCevap').value = '1'; document.getElementById('kilitTamam').click(); await new Promise(r => setTimeout(r, 100)); const hata = !document.getElementById('kilitHata').hidden; document.getElementById('kilitVazgec').click(); return { soru, hata, sonuc: await pr }; });
      kontrol('ebeveyn kilidi: ilk kurulumda iki yazılı sayının toplamı soruluyor, yanlış cevap reddediliyor', /artı/.test(kilit.soru) && kilit.hata && kilit.sonuc === false, JSON.stringify(kilit));
      const rk = await sayfa.evaluate(() => { const k = window.__TECVID.S().kuran = window.__TECVID.S().kuran || {}; k.ay = k.ay || {}; const g = isoToday(), eski = k.ay[g]; k.ay[g] = ['2:3', '2:7', '2:19']; const n = readerRukuToday(); const ih = Object.keys(window.__TECVID.S().ezber || {}).length; if (eski) k.ay[g] = eski; else delete k.ay[g]; return n; });
      kontrol('kuran: rükû\' sayacı yalnız rükû sonu ayetini sayıyor (2:7 → 1)', rk === 1, String(rk));
      await sayfa.evaluate(() => { window.__TECVID.S().ezber = {}; });
      // Dil: Türkçede İngilizce sözlük yüklenmez; İngilizce seçilince yüklenir ve çeviri çalışır
      const trYuk = await sayfa.evaluate(() => ({ dosya: !!document.querySelector('script[src*="dil-en.js"]'), t: window.t('Ayet ara'), sozluk: !!window.__EN_SOZLUK }));
      kontrol('dil: Türkçede İngilizce sözlük (dil-en.js) yüklenmiyor', !trYuk.dosya && !trYuk.sozluk && trYuk.t === 'Ayet ara', JSON.stringify(trYuk));
      const enSayfa = await sayfa.context().newPage();
      await enSayfa.addInitScript(() => { try { localStorage.setItem('tecvid-ogren.dil', 'en'); } catch (e) { } });
      await enSayfa.goto(url, { waitUntil: 'domcontentloaded' });
      await enSayfa.waitForFunction(() => window.__TECVID, null, { timeout: 20000 });
      const enYuk = await enSayfa.evaluate(() => ({ dosya: !!document.querySelector('script[src*="dil-en.js"]'), a: window.t('Ayet ara'), b: window.t('Notlarım'), dil: window.DIL }));
      kontrol('dil: İngilizce seçilince dil-en.js yükleniyor ve çeviri çalışıyor', enYuk.dosya && enYuk.dil === 'en' && enYuk.a === 'Search verses' && enYuk.b === 'My notes', JSON.stringify(enYuk));
      const enData = await enSayfa.evaluate(async () => {
        const T = window.__TECVID, bad = [], turkish = /[ğışĞİŞâîû]/;
        for (const [name, id] of [['kart', 'med'], ['kart', 'vakf'], ['kart', 'mahrec'], ['muezzin'], ['muezzinMetin', 'ezan'], ['muezzin', 'dua'], ['muezzinMetin', 'd-kunut'], ['harfKarti', 'ض']]) {
          T.git(name, id); await new Promise(r => setTimeout(r, 60));
          document.querySelectorAll('#app a').forEach(x => x.remove());   // source and channel names stay Turkish
          document.querySelectorAll('#hkVideoKaynak').forEach(x => x.remove());
          const text = document.querySelector('#app').textContent; if (turkish.test(text)) bad.push(name + ':' + (id || '') + ' ' + text.slice(Math.max(0, text.search(turkish) - 20), text.search(turkish) + 20));
        }
        T.ana(); return { missing: window.DATA_EN_MISSING, bad };
      });
      kontrol('dil: İngilizcede kart, ezan, dua ve harf kartı metinleri çevrili (data-en.js)', Array.isArray(enData.missing) && !enData.missing.length && !enData.bad.length, JSON.stringify(enData));
      const enKitap = await enSayfa.evaluate(() => {
        const B = window.ELIFBA_BOOK, bad = [], tr = /[ÇĞİÖŞÜçğıöşü]/;
        B.PAGES.forEach(p => {
          if (tr.test(p.title().replace(/[ا-ي]/g, '')) || tr.test(p.rule().replace(/<[^>]+>/g, '')) || tr.test(p.simple().replace(/<[^>]+>/g, '').replace(/[ا-ي]/g, ''))) bad.push(p.id + ' başlık/kural/sade Türkçe');
          for (let n = 0; n < 30; n++) B.questions(p, 6).forEach(q => { const o = q.secenek; if (!q.soru || !o.includes(q.dogru) || new Set(o).size !== o.length || tr.test(q.soru.replace(/<[^>]+>/g, '')) || (!q.arSec && o.some(x => tr.test(x)))) bad.push(p.id + ' ' + JSON.stringify(q).slice(0, 100)); });
        });
        return { bad: [...new Set(bad)].slice(0, 4) };
      });
      kontrol('Elif-Ba kitabı (İngilizce): başlıklar, kurallar, sorular ve seçenekler çevrilmiş, seçenekler tekrarsız', enKitap.bad.length === 0, JSON.stringify(enKitap));
      await enSayfa.evaluate(() => { try { localStorage.removeItem('tecvid-ogren.dil'); } catch (e) { } }); await enSayfa.close();
      // Yeni hap kartlar: harekeler (7 satır), mahreçler (17 satır, harf kartı verisinden), karıştırılan harfler
      const ks = {};
      for (const id of ['harekeler', 'mahrec', 'karisan']) { await sayfa.evaluate(i => window.__TECVID.git('kart', i), id); await sayfa.waitForSelector('#kkKart tbody tr, #kkKart .kk-satir'); ks[id] = await sayfa.evaluate(() => document.querySelectorAll('#kkKart tbody tr, #kkKart .kk-satir').length); }
      kontrol('yeni hap kartlar: harekeler 7, mahreçler 17, karıştırılan harfler 8 satır', ks.harekeler === 7 && ks.mahrec === 17 && ks.karisan === 8, JSON.stringify(ks));
      // Hap kartlar: harfe dokununca okunur (harf adı), Kur'an kelimesi/ifadesi gerçek kâri sesiyle çalar, gizliyken ses çalmaz
      await sayfa.evaluate(async () => { try { await HarfSes.sil('h:ب'); } catch (e) { } });
      await sayfa.evaluate(() => { window.__tts.length = 0; window.__sesCalan = []; window.__AudioAsil3 = window.Audio; EKRAN.kart._kontrol = false; window.Audio = function (src) { this.src = src; this.play = () => { window.__sesCalan.push(src); return Promise.resolve(); }; this.pause = () => { }; this.onended = null; }; window.__TECVID.git('kart', 'nun'); });
      await sayfa.waitForSelector('#kkKart .kk-ses');
      const nSes = await sayfa.evaluate(() => document.querySelectorAll('#kkKart .kk-ses').length);
      kontrol('hap kart: nûn kartında harfler ve örnek kelimeler dokunulur (≥ 30 öğe)', nSes >= 30, String(nSes));
      await sayfa.evaluate(() => { [...document.querySelectorAll('#kkKart .kk-ses')].find(x => x.textContent.trim() === 'ب').click(); });
      await sayfa.waitForFunction(() => window.__tts.length >= 1);
      kontrol('hap kart: harfe (ب) dokununca harf adı okunuyor', await sayfa.evaluate(() => /\|(Be|بَاء)/.test(window.__tts[0])), await sayfa.evaluate(() => window.__tts[0]));
      await sayfa.evaluate(() => { const e = [...document.querySelectorAll('#kkKart .kk-ses')].find(x => x.textContent.trim().length > 5 && !/\s/.test(x.textContent.trim()) === false); (e || [...document.querySelectorAll('#kkKart .kk-ornek .kk-ses')][0]).click(); });
      await sayfa.waitForFunction(() => window.__sesCalan.length >= 1 || window.__tts.length >= 2, null, { timeout: 5000 }).catch(() => { });
      kontrol('hap kart: örnek kelime/ifadeye dokununca Kur\'an sesi çalıyor (ya da sesi yoksa uyarı)', await sayfa.evaluate(() => window.__sesCalan.length >= 1 || !!document.querySelector('.toast')), await sayfa.evaluate(() => JSON.stringify(window.__sesCalan)));
      await sayfa.evaluate(() => { window.Audio = window.__AudioAsil3; });
      // Regression: reading-mode thumbnail CSS must not draw stripes on the page container; single-verse "read" gives a check mark, not a toast
      await sayfa.evaluate(() => { const S = window.__TECVID.S(); S.kuran = { hedef: 5, ayetHedef: 10, gorunum: 'mushaf', tema: 'acik', gun: {}, ay: {}, imler: [] }; window.__TECVID.git('sayfa', 28); });
      await sayfa.waitForSelector('[data-ko-ayet="2:185"]');
      const bg = await sayfa.evaluate(() => getComputedStyle(document.querySelector('#okuEkran')).backgroundImage);
      kontrol('Kur\'an sayfası: arkada çizgili arka plan yok (okuma modu önizleme CSS\'i sayfaya sızmıyor)', bg === 'none', bg.slice(0, 60));
      await sayfa.evaluate(() => { document.querySelectorAll('.toast').forEach(x => x.remove()); });
      await sayfa.click('[data-ko-ayet="2:185"]'); await sayfa.click('[data-km="okudum"]');
      const okRes = await sayfa.evaluate(() => ({ toast: !!document.querySelector('.toast'), isaret: document.querySelector('[data-ko-ayet="2:185"]').classList.contains('ko-read') }));
      kontrol('tek ayet okundu: alt toast yok, ayet numarasında ✓ işareti var', !okRes.toast && okRes.isaret, JSON.stringify(okRes));
      // Contrast (WCAG AA) on key screens in light and dark; gradient backgrounds are skipped (cannot be measured reliably)
      for (const scheme of ['light', 'dark']) {
        const cp = await sayfa.context().newPage(); await cp.emulateMedia({ colorScheme: scheme });
        await cp.goto(url, { waitUntil: 'domcontentloaded' }); await cp.waitForFunction(() => window.__TECVID, null, { timeout: 20000 });
        const rep = {};
        for (const [name, args] of [['ana', ['ana']], ['tecvid', ['tecvid']], ['ders', ['ders', 'u7']], ['kuran', ['sayfa', 28]], ['ezber', ['ezber']], ['ayarlar', ['ayarlar']], ['kartlar', ['kartlar']]]) {
          rep[name] = await cp.evaluate(async ([a]) => {
            window.__TECVID.S().ayar.tanitim = 1; window.__TECVID.git(...a); await new Promise(r => setTimeout(r, 500));
            const parse = c => { const m = c.match(/[\d.]+/g).map(Number); return { rgb: m.slice(0, 3), a: m.length > 3 ? m[3] : 1 }; };
            const bgOf = e => { let x = e; while (x) { const cs = getComputedStyle(x); if (cs.backgroundImage !== 'none') return null; const c = parse(cs.backgroundColor); if (c.a > 0.9) return c.rgb; x = x.parentElement; } return [255, 255, 255]; };
            const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
            const bad = [];
            for (const e of document.querySelectorAll('#app *')) {
              if (e.children.length || e.textContent.trim().length < 2 || !e.getBoundingClientRect().width || getComputedStyle(e).visibility === 'hidden') continue;
              const cs = getComputedStyle(e), fg = parse(cs.color), bg = bgOf(e); if (!bg || fg.a < 1) continue;
              const l1 = lum(fg.rgb), l2 = lum(bg), ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05), px = parseFloat(cs.fontSize), large = px >= 24 || (px >= 18.66 && parseInt(cs.fontWeight) >= 700);
              if (ratio < (large ? 3 : 4.5)) bad.push((e.className || e.tagName).toString().split(' ')[0] + ' ' + ratio.toFixed(2));
            }
            return bad.slice(0, 4);
          }, [args]);
        }
        const failing = Object.entries(rep).filter(([, v]) => v.length);
        kontrol(`kontrast (${scheme}): ana, tecvid, ders, Kur'an, ezber, ayarlar, kartlar ekranlarında AA altı metin yok`, !failing.length, JSON.stringify(failing));
        await cp.close();
      }
      // First run (adult path): picking "I know nothing" opens Elif-Ba, font-size chips exist; Tecvid tab stays short for beginners
      await sayfa.evaluate(() => { const S = window.__TECVID.S(); S.ilerleme = {}; S.okunan = {}; for (const k of ['anaTur', 'anaSira', 'anaGizli', 'hizli', 'seviye']) delete S.ayar[k]; S.kuran = { hedef: 5, ayetHedef: 10, gorunum: 'mushaf', tema: 'acik', gun: {}, ay: {}, imler: [] }; window.__TECVID.git('hosgeldin', 'seviye'); });
      await sayfa.waitForSelector('[data-sv="sifir"]');
      kontrol('ilk açılış: Nereden başlayalım ekranında yazı boyutu seçenekleri var', (await sayfa.$$('[data-hg-yazi]')).length === 3);
      await sayfa.click('[data-sv="sifir"]');
      await sayfa.waitForSelector('#ebDevam');
      kontrol('ilk açılış: "Hiç bilmiyorum" doğrudan Elif-Ba odak ekranını açıyor', true);
      await sayfa.evaluate(() => window.__TECVID.git('tecvid')); await sayfa.waitForSelector('.tecvid-hepsi');
      const vis = await sayfa.evaluate(() => [...document.querySelectorAll('#app button, #app a')].filter(e => e.checkVisibility && e.checkVisibility({ contentVisibilityAuto: true }) && e.getBoundingClientRect().width > 0).length);
      kontrol('Tecvid sekmesi (yeni başlayan): görünür düğme sayısı ≤ 12 (bölümler katlı)', vis <= 12, String(vis));
      await sayfa.evaluate(() => { const S = window.__TECVID.S(); S.ilerleme.e1 = { en: 90, deneme: 1, gecti: true }; window.__TECVID.git('tecvid'); });
      await sayfa.waitForSelector('.tecvid-kutular');
      kontrol('Tecvid sekmesi: Elif-Ba geçilince bölümler açık listelenir', !(await sayfa.$('.tecvid-hepsi')));
      await sayfa.evaluate(() => { const S = window.__TECVID.S(); S.ilerleme = {}; for (const k of ['anaTur']) delete S.ayar[k]; });
      // Greeting by time of day and streak card
      await sayfa.evaluate(() => { const S = window.__TECVID.S(); S.seri = { gun: 7, son: S.seri && S.seri.son }; delete S.ayar.seriKutlama; window.__TECVID.git('ana'); });
      await sayfa.waitForSelector('.selam small');
      const sel = await sayfa.evaluate(() => ({ g: document.querySelector('.selam small').textContent, k: !!document.querySelector('#seriKart') }));
      kontrol('ana sayfa: saate göre selam ve 7 günlük seri kartı', /Hayırlı (sabahlar|günler|akşamlar|geceler)/.test(sel.g) && sel.k, JSON.stringify(sel));
      await sayfa.click('#seriKapat');
      kontrol('ana sayfa: seri kartı kapatılınca bir daha çıkmıyor', await sayfa.evaluate(() => !document.querySelector('#seriKart') && window.__TECVID.S().ayar.seriKutlama === 7));
      await sayfa.evaluate(() => { window.__TECVID.S().seri = { gun: 0 }; delete window.__TECVID.S().ayar.seriKutlama; });
      // Settings: high contrast, reduced motion, feedback text
      await sayfa.evaluate(() => window.__TECVID.git('ayarlar')); await sayfa.waitForSelector('#ayKontrast', { state: 'attached' }); await sayfa.evaluate(() => document.querySelectorAll('#app details').forEach(d => { d.open = true; })); await sayfa.waitForSelector('#ayKontrast');
      await sayfa.evaluate(() => document.querySelector('#ayKontrast').click()); await sayfa.evaluate(() => document.querySelector('#ayHareket').click());
      kontrol('ayarlar: yüksek kontrast ve hareketi azalt uygulanıyor', await sayfa.evaluate(() => document.documentElement.dataset.kontrast === 'yuksek' && document.documentElement.dataset.hareket === 'azalt'));
      await sayfa.evaluate(() => { navigator.share = undefined; Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.resolve() }, configurable: true }); delete window.__feedbackText; });
      await sayfa.evaluate(() => { document.querySelectorAll('#app details').forEach(d => { d.open = true; }); }); await sayfa.fill('#gbMetin', 'Deneme mesajı'); await sayfa.click('#gbGonder');
      kontrol('ayarlar: geri bildirim metni sürüm ve cihaz bilgisiyle hazırlanıyor', await sayfa.evaluate(() => /Deneme mesajı/.test(window.__feedbackText || '') && /Mozilla|Chrome/.test(window.__feedbackText)));
      await sayfa.evaluate(() => document.querySelector('#ayKontrast').click()); await sayfa.evaluate(() => document.querySelector('#ayHareket').click());
      // Special days card, parent gate, daily limit, recording share, theme spacing
      const sd = await sayfa.evaluate(() => [window.__TECVID.specialDayNow('2027-03-07') && window.__TECVID.specialDayNow('2027-03-07').day.name, window.__TECVID.specialDayNow('2027-03-10') && window.__TECVID.specialDayNow('2027-03-10').day.name, window.__TECVID.specialDayNow('2027-03-20'), window.__TECVID.specialDayNow('2027-01-04').daysLeft]);
      kontrol('özel gün: Arefe 1 gün önceden, Bayram günleri içinde görünür, boş günde görünmez', sd[0] === 'Arefe' && sd[1] === 'Ramazan Bayramı' && sd[2] === null && sd[3] === 0, JSON.stringify(sd));
      await sayfa.evaluate(() => { const r = window.__TECVID.specialDayNow(); window.__sd = r; });
      const gate = await sayfa.evaluate(async () => {
        const T = window.__TECVID, p = T.PR().liste.find(x => x.id === T.PR().aktif) || T.PR().liste[0], eski = p.yas; p.yas = 'cocuk'; T.PARENT_GATE.until = 0;
        T.git('profil'); await new Promise(r => setTimeout(r, 400));
        const kapi = !!document.querySelector('.parent-gate');
        const lock0 = window.ebeveynKilidi, answer = v => { window.ebeveynKilidi = async () => { if (v) T.PARENT_GATE.until = Date.now() + 60000; return v; }; };
        answer(false); document.querySelector('#pgOpen').click(); await new Promise(r => setTimeout(r, 200));
        const yanlis = !!document.querySelector('.parent-gate');
        answer(true); document.querySelector('#pgOpen').click(); await new Promise(r => setTimeout(r, 400)); window.ebeveynKilidi = lock0;
        const acildi = !document.querySelector('.parent-gate') && !!document.querySelector('.child-limit');
        p.yas = eski; return { kapi, yanlis, acildi };
      });
      kontrol('çocuk modu: Büyükler bölümü ebeveyn kilidiyle kapalı; vazgeçince açılmaz, kilit açılınca açılır ve süre seçimi görünür', gate.kapi && gate.yanlis && gate.acildi, JSON.stringify(gate));
      const lim = await sayfa.evaluate(async () => {
        const T = window.__TECVID, S = T.S(), p = T.PR().liste.find(x => x.id === T.PR().aktif) || T.PR().liste[0], eski = p.yas; p.yas = 'cocuk';
        const day = new Date().toISOString().slice(0, 10); S.ayar.cocukLimit = 15; S.cocukSn = { [day]: 15 * 60 }; S.cocukEk = {};
        T.childLimitCheck(); const var1 = !!document.getElementById('childLimit');
        const lock0 = window.ebeveynKilidi, clicks = async v => { window.ebeveynKilidi = async () => { if (v) T.PARENT_GATE.until = Date.now() + 60000; return v; }; document.querySelector('#clOk').click(); await new Promise(r => setTimeout(r, 50)); };
        await clicks(false); const refused = !!document.getElementById('childLimit'); await clicks(true); window.ebeveynKilidi = lock0; const relocked = T.PARENT_GATE.until === 0;
        const var2 = !!document.getElementById('childLimit');
        S.ayar.cocukLimit = 0; T.childLimitCheck(); const var3 = !!document.getElementById('childLimit');
        p.yas = eski; delete S.ayar.cocukLimit; S.cocukSn = {}; S.cocukEk = {}; document.querySelectorAll('#childLimit').forEach(x => x.remove());
        return { var1, refused, relocked, var2, var3 };
      });
      kontrol('çocuk modu: günlük süre dolunca kilit ekranı çıkar; ebeveyn kilidi açılınca 10 dk eklenir; sınırsızda çıkmaz', lim.var1 === true && lim.refused && lim.relocked && lim.var2 === false && lim.var3 === false, JSON.stringify(lim));
      const cg = await sayfa.evaluate(async () => {
        const T = window.__TECVID, S = T.S(), p = T.PR().liste.find(x => x.id === T.PR().aktif) || T.PR().liste[0], eski = p.yas, w = ms => new Promise(r => setTimeout(r, ms)), tema0 = S.ayar.tema;
        p.yas = 'cocuk'; T.git('cocuk'); await w(600);
        const adaVar = () => [...document.querySelectorAll('.c-ada b')].map(b => b.textContent.trim());
        const once = adaVar(), dugme = !!document.querySelector('[data-c-gorunum]');
        document.querySelector('[data-c-gorunum]').click(); await w(150);
        document.querySelector('[data-c-tema="koyu"]').click(); await w(150);
        const tema = document.documentElement.dataset.tema, kilit = document.body.classList.contains('modal-acik');
        document.querySelector('#cGorKapat').click(); await w(300);
        S.cocuk = S.cocuk || { d: {}, gun: {} }; S.cocuk.kapali = { harf: true }; T.git('cocuk'); await w(600);
        const sonra = adaVar();
        delete S.cocuk.kapali; S.ayar.tema = tema0; document.documentElement.dataset.tema = tema0 || 'sistem'; p.yas = eski;
        return { dugme, tema, kilit, once, sonra };
      });
      kontrol('çocuk modu: çocuk 🎨 panelinden temayı değiştirebiliyor; ebeveyn Harf Adası\'nı kapatınca yolculukta görünmüyor', cg.dugme && cg.tema === 'koyu' && cg.kilit && cg.once.some(x => /Harf Ada|Letter Island/.test(x)) && !cg.sonra.some(x => /Harf Ada|Letter Island/.test(x)) && cg.sonra.length === cg.once.length - 1, JSON.stringify(cg));
      const cg2 = await sayfa.evaluate(async () => {
        const T = window.__TECVID, S = T.S(), p = T.PR().liste.find(x => x.id === T.PR().aktif) || T.PR().liste[0], eski = p.yas, w = ms => new Promise(r => setTimeout(r, ms)), gun = new Date().toISOString().slice(0, 10), dun = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
        p.yas = 'cocuk'; S.cocuk = { d: {}, gun: {} }; T.git('cocuk'); await w(600);
        const grup = { acik: document.querySelectorAll('details.c-ada-grup[open]').length, toplam: document.querySelectorAll('details.c-ada-grup').length, bar: !!document.querySelector('.c-toplam-bar') };
        document.querySelector('[data-c-gorunum]').click(); await w(150);
        document.querySelector('[data-c-avatar="🦁"]').click(); await w(100); document.querySelector('[data-c-hiz="0.7"]').click(); await w(100);
        const sec = { avatar: S.cocuk.avatar, hiz: S.ayar.konusmaHizi }; document.querySelector('#cGorKapat').click(); await w(300);
        S.cocuk.gun = { [gun]: 1, [dun]: 2 }; delete S.cocuk.kutlama; T.git('cocuk'); await w(700);
        const kutlama = !!document.querySelector('.c-kutlama') && /2/.test((document.querySelector('.c-kutlama p') || {}).textContent || ''); document.querySelectorAll('.c-kutlama-arka').forEach(x => x.remove());
        const seri = !!document.querySelector('.c-seri');
        delete S.ayar.konusmaHizi; S.cocuk = { d: {}, gun: {} }; p.yas = eski; return { grup, sec, kutlama, seri };
      });
      kontrol('çocuk modu: haritada yalnız şimdiki ada açık, genel ilerleme çubuğu var; avatar ve konuşma hızı seçilebiliyor; günlük hedefte seri ve kutlama çıkıyor', cg2.grup.acik === 1 && cg2.grup.toplam === 4 && cg2.grup.bar && cg2.sec.avatar === '🦁' && cg2.sec.hiz === 0.7 && cg2.kutlama && cg2.seri, JSON.stringify(cg2));
      const fa = await sayfa.evaluate(async () => {
        const T = window.__TECVID, S = T.S(), p = T.PR().liste.find(x => x.id === T.PR().aktif) || T.PR().liste[0], eski = p.yas, w = ms => new Promise(r => setTimeout(r, ms));
        p.yas = 'cocuk'; S.cocuk = { d: { h0: { y: 3 }, h1: { y: 2 }, h2: { y: 3 }, h3: { y: 1 } }, gun: {} }; T.git('cocuk'); await w(700);
        const harf = [...document.querySelectorAll('details.c-ada-grup')].find(d => /Harf Ada|Letter Island/.test(d.textContent));
        const say = T.CHILD && T.CHILD.DURAK ? T.CHILD.DURAK.filter(d => d.ada === 'harf').length : document.querySelectorAll('details.c-ada-grup[data-ada="harf"] .c-durak').length;
        const ilkTamam = !!document.querySelector('details.c-ada-grup[data-ada="harf"] .c-durak.tamam');
        T.git('cocukDurak', 'f1'); await w(900);
        const kartlar = document.querySelectorAll('.c-aile-kart').length;
        S.cocuk = { d: {}, gun: {} }; p.yas = eski; return { say, ilkTamam, kartlar };
      });
      kontrol('çocuk modu: harf adasında 12 aile durağı var; eski harf ilerlemesi ailede korunuyor; aile tanıtımı harf kartlarını gösteriyor', fa.say === 12 && fa.ilkTamam && fa.kartlar === 3, JSON.stringify(fa));
      // Elif-Ba book path: every page has a valid page test (60 random sets each), the adult flow passes each page, the child stations work
      const kitapGecerli = await sayfa.evaluate(() => {
        const B = window.ELIFBA_BOOK, bad = [];
        B.PAGES.forEach(p => {
          for (let n = 0; n < 60; n++) { const qs = B.questions(p, 6); if (qs.length !== 6) bad.push(p.id + ' soru sayısı ' + qs.length); qs.forEach(q => { const o = q.secenek; if (!q.soru || !o || o.length < 2 || !o.includes(q.dogru) || new Set(o).size !== o.length || o.some(x => !x) || /=>|function|undefined|\{\d\}/.test(q.soru + o.join(''))) bad.push(p.id + ' ' + JSON.stringify(q).slice(0, 90)); }); }
          const ex = B.examples(p); if ((!ex.length && !['rules', 'bigmed'].includes(p.kind)) || ex.some(e => !(e.ar || e.forms) || (!e.forms && !e.read))) bad.push(p.id + ' örnek');
          if (!p.rule() || !p.title()) bad.push(p.id + ' metin');
        });
        return { sayfa: B.PAGES.length, bad: [...new Set(bad)].slice(0, 4) };
      });
      kontrol('Elif-Ba kitabı: her sayfa için ders metni, örnekler ve sayfa testi geçerli (24 sayfa × 60 rastgele test)', kitapGecerli.sayfa === 24 && kitapGecerli.bad.length === 0, JSON.stringify(kitapGecerli));
      const kitapBuyuk = await sayfa.evaluate(async () => {
        const T = window.__TECVID, B = window.ELIFBA_BOOK, S = T.S(), w = ms => new Promise(r => setTimeout(r, ms)), sonuc = {}; const eski = S.ilerleme;
        S.ilerleme = {};
        for (const p of B.PAGES) {
          T.git('kitapSayfa', p.id); await w(120);
          const sayfaVar = !!document.querySelector('.kitap-sayfa .kart p') && (B.examples(p).length === 0 || document.querySelectorAll('.kt-ornekler > div, .kt-sekiller').length >= 3);
          document.querySelector('#ktTest').click(); await w(120);
          for (let n = 0; n < 6; n++) { const R = B.run(), q = R.q[R.i]; document.querySelectorAll('[data-bi]')[q.secenek.indexOf(q.dogru)].click(); await w(60); document.querySelector('#ktIleri').click(); await w(60); }
          const sonuc_ = !!document.querySelector('#ktTekrar') && !!(S.ilerleme['kitap-' + p.id] || {}).gecti && S.ilerleme['kitap-' + p.id].en === 100;
          sonuc[p.id] = sayfaVar && sonuc_;
        }
        T.git('elifba'); await w(200); const liste = document.querySelectorAll('[data-kt]').length, bitti = document.querySelectorAll('[data-kt].bitti').length;
        S.ilerleme = eski; return { hepsi: Object.values(sonuc).every(Boolean), basarisiz: Object.keys(sonuc).filter(k => !sonuc[k]), liste, bitti };
      });
      kontrol('Elif-Ba kitabı (büyükler): her sayfa açılıyor, testi çözülüyor, geçilen sayfa kaydoluyor; Elif-Ba ekranında 24 sayfa listeleniyor', kitapBuyuk.hepsi && kitapBuyuk.liste === 24 && kitapBuyuk.bitti === 24, JSON.stringify(kitapBuyuk));
      const kitapKucuk = await sayfa.evaluate(async () => {
        const T = window.__TECVID, S = T.S(), p = T.PR().liste.find(x => x.id === T.PR().aktif) || T.PR().liste[0], eski = p.yas, w = ms => new Promise(r => setTimeout(r, ms)), B = window.ELIFBA_BOOK, sonuc = {};
        S.cocuk = { d: {}, gun: {} };
        for (const yas of ['kucuk', 'cocuk']) { p.yas = yas; T.git('cocukDurak', 'p30'); await w(500); sonuc[yas] = (document.querySelector('.c-tanis p:not(.c-kitap-sayfa)') || {}).textContent || ''; }
        const sade = B.PAGES.find(x => x.id === 'p30').simple().replace(/<[^>]+>/g, ''), tam = B.PAGES.find(x => x.id === 'p30').rule().replace(/<[^>]+>/g, '');
        S.cocuk = { d: { k1: { y: 3, t: Date.now() }, p16: { y: 2, t: Date.now() } }, gun: {} }; p.yas = 'cocuk'; T.git('ebeveynOzet'); await w(500);
        document.querySelector('.week-progress').open = true;
        const ozet = /2\/24 sayfa|2\/\d+ page/.test(document.body.innerText) && !!document.querySelector('.ozet-sayfalar li');
        S.cocuk = { d: {}, gun: {} }; p.yas = eski; return { kucuk: sonuc.kucuk === sade, buyuk: sonuc.cocuk === tam, ozet, uz: [sade.length, tam.length] };
      });
      kontrol('Elif-Ba kitabı: 4–6 yaşta sade kural cümlesi, 7+ yaşta tam cümle; çocuk özetinde kitap ilerlemesi sayfa sayfa görünüyor', kitapKucuk.kucuk && kitapKucuk.buyuk && kitapKucuk.ozet && kitapKucuk.uz[0] < kitapKucuk.uz[1], JSON.stringify(kitapKucuk));
      const weekTest = await sayfa.evaluate(async () => {
        const T = window.__TECVID, S = T.S(), p = T.PR().liste.find(x => x.id === T.PR().aktif), oldAge = p.yas, oldC = S.cocuk, k = b => new Date(Date.now() - b * 864e5).toISOString().slice(0, 10), son = {}, gun = {}, sure = {};
        for (let i = 0; i < 20; i++) { gun[k(i)] = 2; sure[k(i)] = 5; } delete gun[k(9)];
        S.cocuk = { d: { k1: { y: 3, n: 2, t: Date.now(), last: 1, first: Date.now() - 864e5 }, k2: { y: 2, n: 4, t: Date.now() - 864e5 }, k3: { y: 1, n: 1, t: Date.now() - 9 * 864e5 } }, gun, sure, hata: { 'س|ش': 3, 'ح|خ': 9 }, hataGun: { [k(1)]: { 'س|ش': 2 }, [k(10)]: { 'ح|خ': 9 } } }; p.yas = 'cocuk'; delete gun[k(2)];
        const w = childWeek(S); son.sums = JSON.stringify([w.now, w.before]) === '[{"days":7,"stars":12,"minutes":35},{"days":7,"stars":12,"minutes":35}]';
        son.worked = w.worked.length === 2 && w.worked[0].isNew && w.worked[0].stars === 1 && !w.worked[1].isNew && w.worked[1].stars === 2 && w.mixed.length === 1 && w.mixed[0].n === 2;
        T.git('ebeveynOzet'); let shared = ''; const had = Object.getOwnPropertyDescriptor(navigator, 'share'); Object.defineProperty(navigator, 'share', { configurable: true, value: async x => { shared = x.text; } });
        document.querySelector('[data-week-share]').click(); await new Promise(r => setTimeout(r, 50)); son.share = /35/.test(shared) && /س – ش/.test(shared) && shared.split('•').length === 3; delete navigator.share; if (had) Object.defineProperty(navigator, 'share', had);
        son.screen = document.querySelectorAll('.c-hafta > div.dolu').length === 7 && document.querySelectorAll('.week-list li').length === 2;
        const m = birlestir({ cocuk: { sure: { a: 5, b: 1 } } }, { cocuk: { sure: { a: 2, c: 9 } } }).cocuk.sure; son.merge = m.a === 5 && m.b === 1 && m.c === 9;
        const m2 = birlestir({ cocuk: { d: { a: { y: 3, n: 1, t: 5, last: 3, first: 5 }, b: { y: 1, n: 2, t: 9 } }, hataGun: { g: { x: 1 } } } }, { cocuk: { d: { a: { y: 1, n: 1, t: 8, last: 1, first: 8 }, b: { y: 1, n: 1, t: 3, last: 1, first: 3 } }, hataGun: { g: { x: 4 }, h: { z: 1 } } } }).cocuk;
        son.merge2 = m2.d.a.y === 3 && m2.d.a.last === 1 && m2.d.a.first === 5 && !m2.d.b.first && m2.hataGun.g.x === 4 && m2.hataGun.h.z === 1;
        S.cocuk = {}; T.git('ebeveynOzet'); son.empty = /0\/7/.test(document.querySelector('.c-istat').textContent) && !document.querySelector('.week-list, [data-week-share]');
        S.cocuk = oldC; p.yas = oldAge; return son;
      });
      kontrol('çocuk özeti: son 7 gün, geçen hafta, çalışılanlar ve paylaşım metni doğru; dakikalar eşitlemede birleşiyor', Object.values(weekTest).every(Boolean), JSON.stringify(weekTest));
      // Kur'an Dinle: plays the ayahs of the page in order, then continues on the next page; listening alone does not mark the page read before it ends
      const dinleDevam = await sayfa.evaluate(async () => {
        const T = window.__TECVID, w = ms => new Promise(r => setTimeout(r, ms)), oynayan = [], A0 = window.Audio, S = T.S();
        window.Audio = function (src) { this.src = src; this.play = () => { oynayan.push(+((/(\d+)\.mp3/.exec(src) || [])[1] || 0)); setTimeout(() => this.onended && this.onended(), 40); return Promise.resolve(); }; this.pause = () => { }; };
        S.kuran = { hedef: 5, ayetHedef: 10, gorunum: 'mushaf', tema: 'acik', gun: {}, ay: {}, imler: [] };
        T.git('sayfa', 28); await w(1200); const ilkSayfa = /Sayfa 28/.test(document.querySelector('.ust h1').textContent), ayet28 = document.querySelectorAll('.ko-a').length;
        document.querySelector('#koDinle').click();
        let sayfa29 = false; for (let i = 0; i < 80 && !sayfa29; i++) { await w(100); sayfa29 = /Sayfa 29/.test(document.querySelector('.ust h1').textContent); }
        await w(1200); const calan = !!document.querySelector('.ko-a.calan'), sonra = oynayan.length;
        const okundu28 = ((S.kuran.gun || {})[new Date().toISOString().slice(0, 10)] || []).includes(28);
        document.querySelector('#koDinle').click(); window.Audio = A0;
        return { ilkSayfa, ayet28, sayfa29, calan, sonra, okundu28 };
      });
      kontrol('Kur\'an Dinle: sayfadaki ayetler sırayla çalıp sonraki sayfaya devam ediyor; sayfa bitince okundu sayılıyor', dinleDevam.ilkSayfa && dinleDevam.sayfa29 && dinleDevam.calan && dinleDevam.sonra > dinleDevam.ayet28 && dinleDevam.okundu28, JSON.stringify(dinleDevam));
      const kitapAkis = await sayfa.evaluate(async () => {
        const T = window.__TECVID, B = window.ELIFBA_BOOK, S = T.S(), w = ms => new Promise(r => setTimeout(r, ms)), eskiO = S.okunan, eskiI = S.ilerleme;
        S.okunan = Object.assign({}, S.okunan, { e1: 99, u0: 99 }); S.ilerleme = {};
        T.git('elifba'); await w(250); document.querySelector('#ebDevam').click(); await w(300);
        const sayfaAcildi = !!document.querySelector('.kitap-sayfa') && /sayfa 12|page 12/.test(document.querySelector('.kitap-sayfa').textContent);
        document.querySelector('#ktTest').click(); await w(150);
        const R = B.run(), q = R.q[R.i], yanlis = q.secenek.findIndex(x => x !== q.dogru); document.querySelectorAll('[data-bi]')[yanlis].click(); await w(150);
        const ipucu = !!document.querySelector('.kt-ipucu');
        S.okunan = eskiO; S.ilerleme = eskiI; return { sayfaAcildi, ipucu };
      });
      kontrol('Elif-Ba: adımlar bitince "Devam et" ilk bitmemiş kitap sayfasını açıyor; yanlış cevapta kısa kural ipucu çıkıyor', kitapAkis.sayfaAcildi && kitapAkis.ipucu, JSON.stringify(kitapAkis));
      // Kur'an Dinle in depth: player controls, stop, last page, leaving the page
      const dinleDerin = await sayfa.evaluate(async () => {
        const T = window.__TECVID, w = ms => new Promise(r => setTimeout(r, ms)), S = T.S(), A0 = window.Audio, log = [], son = {};
        window.Audio = function (src) { const me = this; this.src = src; this.paused = false; this.play = () => { me.paused = false; log.push(+((/(\d+)\.mp3/.exec(src) || [])[1] || 0)); clearTimeout(me._t); me._t = setTimeout(() => me.onended && me.onended(), 350); return Promise.resolve(); }; this.pause = () => { me.paused = true; clearTimeout(me._t); }; };
        const bugun = new Date().toISOString().slice(0, 10), okundu = p => ((S.kuran.gun || {})[bugun] || []).includes(p), calan = () => (document.querySelector('.ko-a.calan') || {}).dataset ? document.querySelector('.ko-a.calan').dataset.ayet : '';
        S.kuran = { hedef: 5, ayetHedef: 10, gorunum: 'mushaf', tema: 'acik', gun: {}, ay: {}, imler: [] };
        T.git('sayfa', 28); await w(1200); document.querySelector('#koDinle').click(); await w(150);
        const a1 = calan(); document.querySelector('#koMiniIleri').click(); await w(150); const a2 = calan(); document.querySelector('#koMiniGeri').click(); await w(150); const a3 = calan();
        son.kontroller = a1 === '2:182' && a2 === '2:183' && a3 === '2:182';
        document.querySelector('#koMiniOyna').click(); await w(150); const durdu = document.querySelector('#koMiniOyna').textContent === '▶'; const c1 = calan(); await w(700); son.duraklat = durdu && calan() === c1;
        document.querySelector('#koMiniOyna').click(); await w(1000); son.surdur = calan() !== c1 && document.querySelector('#koMiniOyna').textContent === '⏸';
        document.querySelector('#koMiniKapat').click(); await w(300); son.durdur = !document.querySelector('#koMini') && !document.querySelector('.ko-a.calan') && /Dinle/.test(document.querySelector('#koDinle').textContent) && !okundu(28);
        // leaving the page stops the playback
        document.querySelector('#koDinle').click(); await w(200); T.git('ana'); await w(900); const n0 = log.length; await w(900); son.ayril = log.length === n0 && !document.querySelector('#koMini');
        // last page: plays to the end and stays there
        T.git('sayfa', 604); await w(1200); document.querySelector('#koDinle').click(); for (let i = 0; i < 80 && document.querySelector('#koMini'); i++) await w(150);
        son.sonSayfa = /Sayfa 604/.test(document.querySelector('.ust h1').textContent) && !document.querySelector('#koMini') && okundu(604);
        window.Audio = A0; return son;
      });
      kontrol('Kur\'an Dinle (derin): önceki/sonraki ayet, duraklat/sürdür, durdur (okundu işaretlenmez), sayfadan ayrılınca durur, son sayfada biter', Object.values(dinleDerin).every(Boolean), JSON.stringify(dinleDerin));
      // Repeat counter and quick reciter change in the player (the fake sound ends only when the test says so)
      const repeatTest = await sayfa.evaluate(async () => {
        const T = window.__TECVID, w = ms => new Promise(r => setTimeout(r, ms)), S = T.S(), A0 = window.Audio, log = [], son = {}, $1 = q => document.querySelector(q), oldK = S.ayar.kari;
        window.Audio = function (src) { this.src = src; this.duration = .1; this.play = () => { this.on = true; return Promise.resolve(); }; this.pause = () => { this.on = false; }; log.push(this); };
        const last = () => log[log.length - 1], end = async () => { last().onended(); await w(380); }, at = () => ($1('.ko-a.calan') || { dataset: {} }).dataset.ayet;
        delete S.ayar.ayahRepeat; T.git('sayfa', 28); await w(1200); $1('#koDinle').click(); await w(50);
        const a0 = at(); await end(); son.once = at() !== a0; $1('#koMiniGeri').click();
        $1('#koMiniRepeat').click(); son.label = $1('#koMiniRepeat').textContent; await end(); son.second = at() === a0 && /2\/3/.test($1('#koMiniRepeat').textContent);
        // reciter: opening pauses, closing continues, choosing restarts the same ayah in the new voice and keeps the count
        $1('#koMiniReciter').click(); son.paused = !last().on; $1('.reciter-sheet [data-close]').click(); son.resumed = last().on && !$1('.reciter-sheet');
        $1('#koMiniReciter').click(); $1('.reciter-row:not(.aktif)').click(); const chosen = currentReciter();
        son.reciter = last().src.includes(chosen.klasor) && at() === a0 && /2\/3/.test($1('#koMiniRepeat').textContent) && $1('#koMiniKari').textContent === chosen.ad;
        await end(); son.third = at() === a0; await end(); son.next = at() !== a0 && /1\/3/.test($1('#koMiniRepeat').textContent);
        // still loading: pausing rejects play(), which must not close the player; the back button closes only the list
        const P0 = last().play; last().play = function () { return Promise.reject(Object.assign(new Error('x'), { name: 'AbortError' })); };
        $1('#koMiniReciter').click(); await w(30); goBack(); await w(30); son.back = !$1('.reciter-sheet') && !!$1('#koMini') && screenStack[screenStack.length - 1][0] === 'sayfa'; last().play = P0;
        // paused in the short gap after an ayah: nothing starts by itself, play goes on
        const n0 = log.length; last().onended(); $1('#koMiniOyna').click(); await w(450); son.gapHeld = log.length === n0; $1('#koMiniOyna').click(); await w(50); son.gapGoes = log.length === n0 + 1;
        // next during the gap must not start two sounds
        const n1 = log.length; last().onended(); $1('#koMiniIleri').click(); await w(450); son.noDouble = log.length === n1 + 1;
        for (let i = 0; i < 3; i++) $1('#koMiniRepeat').click(); const a1 = at(); for (let i = 0; i < 12; i++) await end(); son.endless = at() === a1 && S.ayar.ayahRepeat === 1;
        $1('#koMiniKapat').click(); window.Audio = A0; S.ayar.kari = oldK; delete S.ayar.ayahRepeat; delete S.ayar.recentReciters; return son;
      });
      kontrol('oynatıcı: ayet tekrarı sayıyor; kâri değişince aynı ayet yeni sesle sürüyor; duraklatma ve geçiş çift ses başlatmıyor', Object.values(repeatTest).every(Boolean), JSON.stringify(repeatTest));
      const kitapTekrar = await sayfa.evaluate(async () => {
        const T = window.__TECVID, B = window.ELIFBA_BOOK, S = T.S(), w = ms => new Promise(r => setTimeout(r, ms)), eski = S.ilerleme, gun = 864e5, sonuc = {};
        S.ilerleme = { 'kitap-p16': { en: 100, deneme: 1, gecti: true, son: Date.now() - 2 * gun, dz: 1 }, 'kitap-p17': { en: 50, deneme: 1, son: Date.now() - 2 * gun, dz: 0 }, 'kitap-p18': { en: 100, deneme: 1, gecti: true, son: Date.now(), dz: 1 } };
        T.git('elifba'); await w(300); sonuc.kart = !!document.querySelector('.kt-tekrar') && /2/.test(document.querySelector('.kt-tekrar p').textContent);
        document.querySelector('#ktTekrarBaslat').click(); await w(300); sonuc.test = !!document.querySelector('.kt-soru');
        for (let n = 0; n < 6; n++) { const R = B.run(), q = R.q[R.i]; document.querySelectorAll('[data-bi]')[q.secenek.indexOf(q.dogru)].click(); await w(60); document.querySelector('#ktIleri').click(); await w(60); }
        const r16 = S.ilerleme['kitap-p16']; sonuc.kayit = r16.dz === 2 && r16.son > Date.now() - 5000;
        T.git('elifba'); await w(300); sonuc.azaldi = /1/.test(document.querySelector('.kt-tekrar p').textContent) && !/2/.test(document.querySelector('.kt-tekrar p').textContent);
        S.ilerleme = eski; return sonuc;
      });
      kontrol('Elif-Ba: zamanı gelen kitap sayfaları "Tekrar zamanı" kartında çıkıyor; testi geçince aralık uzuyor ve kart azalıyor', Object.values(kitapTekrar).every(Boolean), JSON.stringify(kitapTekrar));
      const cocukYildiz = await sayfa.evaluate(async () => {
        const T = window.__TECVID, S = T.S(), p = T.PR().liste.find(x => x.id === T.PR().aktif) || T.PR().liste[0], eski = p.yas, w = ms => new Promise(r => setTimeout(r, ms)), sonuc = {};
        S.cocuk = { d: {}, gun: {} };
        for (const [yas, durak] of [['kucuk', 'p16'], ['cocuk', 'p17']]) { p.yas = yas; try { localStorage.removeItem('tecvid-ogren.durak.' + p.id); } catch (e) { } T.git('cocukDurak', durak); await w(400); const ileri = document.querySelector('#cIleri'); if (!ileri) { sonuc[yas] = ['yok', document.querySelector('#app').innerText.slice(0, 80), (T.CHILD.D() || {}).adim]; continue; } ileri.click(); await w(300); sonuc[yas] = [document.querySelectorAll('.c-soru-sira span').length, T.CHILD.D().sorular.length, document.querySelectorAll('.c-soru-sira span.simdi').length]; }
        S.cocuk = { d: {}, gun: {} }; p.yas = eski; return sonuc;
      });
      kontrol('Çocuk: soru ekranında ilerleme yıldızları (4–6 yaşta 4, 7+ yaşta 6 soru)', cocukYildiz.kucuk[0] === 4 && cocukYildiz.kucuk[1] === 4 && cocukYildiz.cocuk[0] === 6 && cocukYildiz.cocuk[1] === 6 && cocukYildiz.kucuk[2] === 1, JSON.stringify(cocukYildiz));
      const kitapKatla = await sayfa.evaluate(async () => {
        const T = window.__TECVID, w = ms => new Promise(r => setTimeout(r, ms)); T.git('elifba'); await w(250);
        const grup = () => [...document.querySelectorAll('details.eb-grup')], acik0 = grup().filter(d => d.open).length, toplam = grup().length;
        const hedef = grup().find(d => !d.open); hedef.open = true; await w(100);
        T.git('kitapSayfa', 'p12'); await w(200); T.git('elifba'); await w(300);
        const kalan = grup().find(d => d.dataset.ebGrup === hedef.dataset.ebGrup).open;
        const harfler = !!(window.ELIFBA_BOOK.extra({ kind: 'sun' }).match(/kt-chip/g) || []).length;
        return { acik0, toplam, kalan, harfler };
      });
      kontrol('Elif-Ba ekranı: bölümler açılır-kapanır (1 bölüm açık başlar, 10 bölüm), açılan bölüm sayfadan dönünce açık kalır; harfler okunuşlarıyla listeleniyor', kitapKatla.acik0 === 1 && kitapKatla.toplam === 10 && kitapKatla.kalan && kitapKatla.harfler, JSON.stringify(kitapKatla));
      const kitapCocuk = await sayfa.evaluate(async () => {
        const T = window.__TECVID, S = T.S(), p = T.PR().liste.find(x => x.id === T.PR().aktif) || T.PR().liste[0], eski = p.yas, w = ms => new Promise(r => setTimeout(r, ms)), sonuc = {};
        p.yas = 'cocuk'; S.cocuk = { d: {}, gun: {} };
        const sira = T.CHILD.DURAK.filter(d => d.ada === 'hareke').map(d => d.id);
        for (const id of ['p15', 'p16', 'p22', 'p27', 'p30', 'p31']) {
          T.git('cocukDurak', id); await w(500); document.querySelector('#cIleri').click(); await w(300);
          const D = () => T.CHILD.D(); let n = 0;
          while (D() && D().adim === 'oyun' && n++ < 10) { const q = D().sorular[D().i], idx = q.secenek.indexOf(q.dogru), i0 = D().i; const btn = document.querySelectorAll('.c-secenek')[idx]; if (!btn) break; btn.click(); for (let k = 0; k < 40 && D() && D().adim === 'oyun' && D().i === i0; k++) await w(100); }
          sonuc[id] = !!D() && D().adim === 'bitti';
        }
        S.cocuk = { d: {}, gun: {} }; p.yas = eski; const okuma = T.CHILD.DURAK.filter(d => d.ada === 'okuma').map(d => d.id); return { sonuc, sira, okuma };
      });
      kontrol('Elif-Ba kitabı (çocuklar): sayfa istasyonları (15, 16, 22, 27, 30, 31) tanıtım ve test ile baştan sona çalışıyor; Hareke Adası kitap sırasında', Object.values(kitapCocuk.sonuc).every(Boolean) && kitapCocuk.okuma.join() === 'o1,o3,o4,o7,p25,p25b,p26,p26b,p26c,p27,p28,p28b,p29,p30,p31,o6' && kitapCocuk.sira.join() === 'k1,k2,k3,p15,p16,p17,p18,p19,o2,o5,p22,p23,p24,k4', JSON.stringify(kitapCocuk));
      await sayfa.evaluate(async () => { const T = window.__TECVID; T.KAYIT['mz-deneme'] = URL.createObjectURL(new Blob([new Uint8Array(120)], { type: 'audio/webm' })); navigator.canShare = () => false; delete window.__sharedRecording; await T.shareRecording('mz-deneme'); });
      kontrol('kendi okuyuşunu paylaş: kayıt dosyası hazırlanıyor (paylaşım yoksa indirme)', await sayfa.evaluate(() => !!window.__sharedRecording && window.__sharedRecording.size === 120 && /okuyusum\.webm/.test(window.__sharedRecording.name)));
      const sp = await sayfa.evaluate(() => { window.__TECVID.git('ana'); return getComputedStyle(document.querySelector('.kart')).marginBottom; });
      kontrol('tema: kartlar arası boşluk 16 px', sp === '16px', sp);
      await sayfa.evaluate(() => window.__TECVID.git('yenilikler')); await sayfa.waitForSelector('.yenilik-tarih');
      const sz = await sayfa.evaluate(() => { const b = document.querySelector('.yenilik-tarih'), once = b.textContent; b.click(); const sonra = b.textContent; b.click(); return { once, sonra, geri: b.textContent === once }; });
      kontrol('sürüm notları: tarihe dokununca saat de görünüyor, tekrar dokununca gizleniyor', /\d{2}:\d{2}$/.test(sz.sonra) && sz.geri, JSON.stringify(sz));
      // Elif-Ba
      await sayfa.evaluate(() => { window.__TECVID.git('elifba'); });
      await sayfa.waitForSelector('#ebDevam');
      const eb = await sayfa.evaluate(() => document.querySelectorAll('[data-eb]').length);
      kontrol('Elif-Ba odak modu: müfredat adımları listeleniyor', eb >= 8, String(eb));
      await sayfa.click('#ebDevam');
      await sayfa.waitForFunction(() => document.querySelector('.sayfa'));
      kontrol('Elif-Ba: Devam et ilk dersi açıyor', true);
      await sayfa.evaluate(() => { window.__TECVID.git('elifba'); });
      await sayfa.waitForSelector('#ebAna'); await sayfa.click('#ebAna');
      await sayfa.waitForSelector('nav, .altsekme, [data-sekme], .tab', { state: 'attached' });
      kontrol('Elif-Ba: Ana uygulamaya dön çalışıyor', true);
    } catch (e) { kontrol('durak ışıkları / kartlar / Elif-Ba', false, e.message.split('\n')[0]); }
    kontrol('kartlar bölümünde konsol hatası yok', hatalar.length === once, hatalar.slice(once).join(' | '));
  }

  // first-run app tour: walks real screens, spotlights real elements, finishing marks it seen
  try {
    await sayfa.evaluate(() => { const T = window.__TECVID, p = T.PR().liste.find(x => x.id === T.PR().aktif) || T.PR().liste[0]; p.yas = 'buyuk'; T.S().ayar.tur = 0; T.git('ana'); });
    await sayfa.waitForTimeout(500); await sayfa.evaluate(() => window.openAppTour());
    const adim = [];
    for (let k = 0; k < 14; k++) {
      await sayfa.waitForSelector('.tur-kart [data-tur="ileri"]', { timeout: 6000 }).catch(() => { });
      if (!await sayfa.$('.tur-arka')) break;
      const d = await sayfa.evaluate(() => { const v = document.querySelector('.tur-vurgu'), k = document.querySelector('.tur-kart'), r = v && !v.hidden ? v.getBoundingClientRect() : null, c = k.getBoundingClientRect(); return { h: k.querySelector('h2').textContent, vur: !!r, ic: c.top >= 0 && c.bottom <= innerHeight && c.left >= 0 && c.right <= innerWidth }; });
      adim.push(d); await sayfa.click('[data-tur="ileri"]'); await sayfa.waitForFunction(h => !document.querySelector('.tur-arka') || (document.querySelector('.tur-kart h2') || {}).textContent !== h, d.h, { timeout: 9000 }).catch(() => { });
    }
    const bitti = await sayfa.evaluate(() => ({ kapali: !document.querySelector('.tur-arka'), gordu: window.__TECVID.S().ayar.tur === 1 }));
    const gosterilen = adim.filter(a => a.vur).length;
    kontrol('uygulama turu: ' + adim.length + ' adım, ' + gosterilen + ' hedef gösterildi, kartlar ekran içinde, Bitir ile kapanır', adim.length >= 8 && gosterilen >= 6 && adim.every(a => a.ic) && bitti.kapali && bitti.gordu, JSON.stringify({ adim: adim.map(a => a.h + (a.vur ? '◎' : '') + (a.ic ? '' : '!')), bitti }));
  } catch (e) { kontrol('uygulama turu', false, e.message.split('\n')[0]); }
  // Reader echo mode: the reciter reads an ayah, then it stays silent for the user to repeat, then the next ayah
  try {
    await sayfa.evaluate(() => { window.__eko = []; window.__AudioEko = window.Audio; window.Audio = function (u) { const a = { src: u, duration: 1, paused: false, play() { return Promise.resolve(); }, pause() { }, load() { }, addEventListener() { }, removeEventListener() { } }; window.__eko.push(a); return a; }; window.__TECVID.git('sayfa', 1); });
    await sayfa.waitForSelector('#koEko'); await sayfa.click('#koEko'); await sayfa.waitForSelector('#koMini');
    const bas = await sayfa.evaluate(() => window.__eko.length);
    await sayfa.evaluate(() => window.__eko[window.__eko.length - 1].onended());
    await sayfa.waitForTimeout(500);
    const bekle = await sayfa.evaluate(() => ({ n: window.__eko.length, sira: !!document.querySelector('.ko-a.sira-sende'), yazi: document.querySelector('#koMiniKari').textContent }));
    await sayfa.waitForFunction(n => window.__eko.length > n, bas, { timeout: 6000 });
    kontrol('okuma: "Hocadan sonra tekrar" ayeti okur, sonra sessiz bekler ("Şimdi sen oku"), sonra sonraki ayete geçer', bas === 1 && bekle.n === 1 && bekle.sira && /sen oku/i.test(bekle.yazi), JSON.stringify({ bas, bekle }));
    await sayfa.evaluate(() => { window.Audio = window.__AudioEko; window.__TECVID.git('ana'); });
  } catch (e) { kontrol('okuma: hocadan sonra tekrar', false, e.message.split('\n')[0]); }
  kontrol('konsolda yakalanmamış hata yok', hatalar.length === 0, hatalar.slice(0, 3).join(' | '));

  if (KAPSAM) {
    const rapor = await sayfa.coverage.stopJSCoverage();
    console.log('\nKod kapsamı (tarayıcıda çalışan satırlar/baytlar):');
    for (const r of rapor.filter(x => /\/js\/(?!firebase|ort|capacitor)[^/]+\.js$/.test(x.url))) {
      let kapli = new Uint8Array(r.source.length);
      for (const f of r.functions) for (const g of f.ranges) kapli.fill(g.count > 0 ? 1 : 0, g.startOffset, g.endOffset);
      const yuzde = Math.round(100 * kapli.reduce((a, b) => a + b, 0) / Math.max(1, r.source.length));
      console.log(`  %${String(yuzde).padStart(3)}  ${r.url.split('/js/')[1]}`);
    }
  }
  await tarayici.close(); sunucu.close();
  console.log(basarisiz ? `\n${basarisiz} kontrol başarısız` : '\nHepsi geçti');
  process.exit(basarisiz ? 1 : 0);
})();
