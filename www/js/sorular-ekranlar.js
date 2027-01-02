/* Kur'an Yolum — Soru bankası, yönlendirme, temel ekranlar, sürüm/yenilikler, oturum (test/alıştırma/tekrar) */
/* app.js bölündü: bu dosyalar sırayla yüklenir, aynı genel kapsamı paylaşır (bkz. TODO.md). */
'use strict';
  // ------------------------------------------------------------ soru bankası
  // Her sorunun sabit bir anahtarı var (aralıklı tekrar bu anahtarla takip edilir).
  const ELIFLER = unique(Object.values(R).filter(r => r.elif).map(r => r.elif));
  function generateQuestion(anahtar) {
    const p = anahtar.split(':');
    if (p[0] === 'k') {
      const sure = SURAH(+p[1]); if (!sure) return null;
      const r = `${sure.n}:${+p[2]}`; const etiket = (RENK[r] || [])[+p[3]]; if (!etiket) return null;
      const [bas, son, sinif] = etiket; const dogru = LEJ_AD[sinif];
      const digerleri = shuffle(LEGEND.filter(([k]) => k !== sinif && k !== 's').map(x => x[1])).slice(0, 3);
      const ac = `${esc(dogru)}: ${esc(LEJ_ACIKLAMA[sinif] || '')}`;
      return { anahtar, unit: 'sure', tip: 'surekural', soru: t('İşaretli harflerde hangi tecvid kuralı var?'), dogru, secenek: shuffle([dogru, ...digerleri]),
        ust: ayahPartHTML(r, bas, son, true), ustRenkli: ayahPartHTML(r, bas, son, false), aciklama: ac, exSes: ayahUrl(r) };
    }
    if (p[0] === 'h') return memorizationQuestion(anahtar);
    if (p[0] === 'p') return pageQuestion(anahtar);
    const u = unitById(p[1]); if (!u) return null;
    if (p[0] === 'd') {
      const d = (u.dinle || [])[+p[2]]; if (!d) return null;
      const url = wordUrl(d.r, d.w);
      const kelime = `<div class="ayet" dir="rtl" lang="ar">${esc(d.k)}</div>`;
      return {
        anahtar, unit: u.id, tip: 'dinle', sesUrl: url, soru: t('🎧 Dinle: bu kelimede hangi harf var?'), dogru: d.h, secenek: shuffle(d.g),
        ust: `<div class="dinle-kutu"><button class="sesbtn buyuk" data-ses="${url}">${t('▶ Kelimeyi dinle')}</button><button class="lejant-ac" data-goster="1">${t('Ses çalmıyorsa kelimeyi göster')}</button><div class="gizli-kelime" hidden>${kelime}</div></div>`,
        ustRenkli: `<div class="dinle-kutu"><button class="sesbtn" data-ses="${url}">${t('▶ Kelimeyi dinle')}</button></div>${kelime}`,
        aciklama: t('Kelime: {0} ({1}, {2}. kelime)', `<span class="ar">${esc(d.k)}</span>`, d.r, d.w)
      };
    }
    if (p[0] === 'c') {
      const c = u.sorular[+p[2]]; if (!c) return null;
      return { anahtar, unit: u.id, tip: 'kavram', soru: metin(c.q), dogru: c.a, secenek: shuffle([c.a, ...c.w]), aciklama: c.ac ? metin(c.ac) : '' };
    }
    const ex = u.ornek[+p[2]]; if (!ex) return null; const kural = R[ex.k];
    // Testte renkler cevabı ele vermesin: soru ayetleri renksiz, cevaptan sonra renkli gösterilir
    const ust = ayahHTML(ex, true, true), ustRenkli = ayahHTML(ex, true);
    if (p[3] === 'kural') {
      const ogrenilen = learnedRules(u).filter(k => k !== ex.k);
      const ayniGrup = shuffle(ogrenilen.filter(k => R[k].grup === kural.grup));
      const diger = shuffle(ogrenilen.filter(k => R[k].grup !== kural.grup));
      const yanlis = ayniGrup.concat(diger).slice(0, 3).map(k => R[k].ad);
      return { anahtar, unit: u.id, tip: 'kural', ust, ustRenkli, ex, soru: t('İşaretli yerde hangi tecvid kuralı var?'), dogru: kural.ad, secenek: shuffle([kural.ad, ...yanlis]), aciklama: `${esc(kural.ad)}: ${esc(kural.ozet)} <br><i>${esc(ex.n)}</i>` };
    }
    if (p[3] === 'oku') {
      const havuz = shuffle(unique(lessonList.flatMap(d => (d.ornek || []).filter(e => e.oku !== ex.oku && (R[e.k].grup === kural.grup)).map(e => e.oku))));
      const yedek = shuffle(unique(lessonList.flatMap(d => (d.ornek || []).map(e => e.oku)).filter(x => x !== ex.oku)));
      const yanlis = unique(havuz.concat(yedek)).slice(0, 3);
      return { anahtar, unit: u.id, tip: 'oku', ust, ustRenkli, ex, soru: t('İşaretli yer nasıl okunur?'), dogru: ex.oku, secenek: shuffle([ex.oku, ...yanlis]), aciklama: `${esc(kural.ad)}: <i>${esc(ex.n)}</i>` };
    }
    if (p[3] === 'elif') {
      const yanlis = shuffle(ELIFLER.filter(e => e !== kural.elif)).slice(0, 3);
      return { anahtar, unit: u.id, tip: 'elif', ust, ustRenkli, ex, soru: t('İşaretli yerde {0} var. Ne kadar uzatılır?', esc(kural.ad)), dogru: kural.elif, secenek: shuffle([kural.elif, ...yanlis]), aciklama: esc(kural.ozet) };
    }
  }
  // Bir dersin bütün soru anahtarları (bu ana kadar öğrenilen kurallara göre)
  function questionKeys(u) {
    const k = [];
    (u.sorular || []).forEach((_, i) => k.push(`c:${u.id}:${i}`));
    (u.dinle || []).forEach((_, i) => k.push(`d:${u.id}:${i}`));
    const ogrenilenSayi = learnedRules(u).length;
    (u.ornek || []).forEach((ex, i) => {
      if (ogrenilenSayi >= 3) k.push(`e:${u.id}:${i}:kural`);
      k.push(`e:${u.id}:${i}:oku`);
      if (R[ex.k].elif && R[ex.k].grup === 'med') k.push(`e:${u.id}:${i}:elif`);
    });
    return k;
  }
  // ---- Soru seviyeleri: 1 Temel (kavram), 2 Tanıma (örnekte bulma), 3 Uygulama (okunuş, uzatma), 4 Ayırt etme (önceki derslerle karışık)
  function questionLevel(k) {
    const p = k.split(':');
    if (p[0] === 'c') {
      const l = (window.SORU_SEVIYE || {})[p[1]]; if (l && l[+p[2]]) return l[+p[2]];
      const u = unitById(p[1]), c = u && u.sorular[+p[2]]; return c && /[؀-ۿ]/.test(c.q + ' ' + c.a + ' ' + c.w.join(' ')) ? 2 : 1;
    }
    if (p[0] === 'd') return 2;
    if (p[0] === 'e') return p[3] === 'kural' ? 2 : 3;
    return 2;
  }
  const kalip = k => { const p = k.split(':'); return p[0] === 'e' ? p[3] : p[0] === 'c' ? 'c' : p[0]; };
  const rootKey = k => k.split(':').slice(0, 3).join(':');
  // Ders uzunluğuna göre soru sayısı (alıştırma 5/6/8, bölüm testi 6/8/10)
  function lessonQuestionCount(u, test) { const s = (u.sayfalar || []).length; return test ? (s <= 2 ? 6 : s === 3 ? 8 : 10) : (s <= 2 ? 5 : s === 3 ? 6 : 8); }
  // Cevabı her örnekte aynı olan kalıp (ör. med-i tabîîde "kaç elif?") sette en fazla bir kez
  function kalipSinir(u, c) { if (c === 'elif') { const l = (u.ornek || []).filter(e => R[e.k].elif && R[e.k].grup === 'med').map(e => R[e.k].elif); return new Set(l).size <= 1 ? 1 : 2; } return c === 'c' ? 3 : 2; }
  const previousLessons = u => unlockedLessons().filter(d => d.id !== u.id && U.indexOf(d) < U.indexOf(u) && d.id !== 'u0');
  // Seviye kotalarına göre seç: görülmemiş önce, sonra zayıf olan; aynı örnekten tek soru; kalıp sınırı
  function pickByLevel(u, n, kota, oncekiler, gorulmemisOnce = true) {
    // Cevabı hep aynı olan kalıp (tabîîde "kaç elif") bir kez görüldüyse bir daha sorulmaz
    const tekCevap = kalipSinir(u, 'elif') === 1, elifGoruldu = tekCevap && questionKeys(u).some(k => kalip(k) === 'elif' && S.srs[k]);
    const tum = questionKeys(u).filter(k => !(elifGoruldu && kalip(k) === 'elif')), sec_ = [], kok = new Set(), kalipSay = {};
    const uygun = (k, uu) => !kok.has(rootKey(k)) && (kalipSay[kalip(k)] || 0) < kalipSinir(uu, kalip(k));
    const al = k => { sec_.push(k); kok.add(rootKey(k)); kalipSay[kalip(k)] = (kalipSay[kalip(k)] || 0) + 1; };
    const sirala = l => shuffle(l).sort((a, b) => (gorulmemisOnce ? (!S.srs[b]) - (!S.srs[a]) : 0) || (weakness(b) - weakness(a)));
    for (const sv of [1, 2, 3]) {
      let say = 0;
      for (const k of sirala(tum.filter(k => questionLevel(k) === sv))) { if (say >= (kota[sv] || 0)) break; if (uygun(k, u)) { al(k); say++; } }
    }
    const dort = [];
    if (kota[4] && oncekiler.length) {
      for (const k of sirala(oncekiler.flatMap(d => questionKeys(d).filter(x => questionLevel(x) >= 2)))) { if (dort.length >= kota[4]) break; if (!kok.has(rootKey(k))) { kok.add(rootKey(k)); dort.push(k); } }
    }
    // eksik kalırsa kalan sorulardan tamamla (sınırı gevşeterek)
    for (const k of sirala(tum)) { if (sec_.length + dort.length >= n) break; if (!kok.has(rootKey(k))) al(k); }
    const sv = {}; sec_.forEach(k => sv[k] = questionLevel(k)); dort.forEach(k => sv[k] = 4);
    return { anahtarlar: sec_.sort((a, b) => sv[a] - sv[b]).concat(dort).slice(0, n), sv };
  }
  // Alıştırma = ustalık turu: basitten zora, az soru, anlayınca erken bitiş, yanlışta aynı seviyeden yeni soru
  function masteryPlan(u) {
    const n = lessonQuestionCount(u, false), tum = questionKeys(u), gorulmemis = tum.filter(k => !S.srs[k]).length, onc = previousLessons(u);
    const hepsiGoruldu = gorulmemis < 2;
    const kota = hepsiGoruldu && onc.length ? { 1: 1, 2: 2, 3: 1, 4: n - 4 } : n <= 5 ? { 1: 2, 2: 2, 3: 1 } : n <= 6 ? { 1: 2, 2: 2, 3: 2 } : { 1: 2, 2: 3, 3: 2, 4: onc.length ? 1 : 0 };
    return Object.assign(pickByLevel(u, n, kota, onc), { n, karisik: hepsiGoruldu && onc.length > 0 });
  }
  function masteryStatus(o) {
    const c = o.cevaplar.filter(Boolean); if (c.length < Math.min(4, o.sorular.length)) return false;
    const son = c.slice(-4), dogru = son.filter(x => x.dogru).length;
    if (dogru < Math.min(3, son.length)) return false;
    const seviyeler = new Set(o.sorular.slice(0, o.ustalik.n).map(q => o.ustalik.sv[q.anahtar]).filter(Boolean));
    return [...seviyeler].every(sv => o.sorular.some((q, i) => o.cevaplar[i] && o.cevaplar[i].dogru && o.ustalik.sv[q.anahtar] === sv));
  }
  function masteryWrong(o, q) {   // yanlışta aynı seviyeden, bu oturumda olmayan yeni bir soru (en fazla 3 ek)
    if (!o.ustalik || o.ustalik.ek >= 3) return;
    const u = unitById(o.id), sv = o.ustalik.sv[q.anahtar], olan = new Set(o.sorular.map(x => rootKey(x.anahtar)));
    const havuz = sv === 4 ? previousLessons(u).flatMap(questionKeys).filter(k => questionLevel(k) >= 2) : questionKeys(u).filter(k => questionLevel(k) === sv);
    const k = shuffle(havuz).sort((a, b) => (!S.srs[b]) - (!S.srs[a])).find(x => !olan.has(rootKey(x)));
    const yeni = k && generateQuestion(k); if (!yeni) return;
    o.sorular.push(yeni); o.anahtarlar.push(k); o.ustalik.sv[k] = sv; o.ustalik.ek++;
  }
  // Zayıflık puanı: düşük kutu ve çok yanlış önce gelir
  function weakness(k) { const s = S.srs[k]; if (!s) return 2.5; return (6 - s.kutu) + (s.yanlis || 0) * 0.7 - (s.dogru || 0) * 0.2; }
  function sec(havuz, n, oncelik) {
    havuz = shuffle(unique(havuz));
    if (oncelik) havuz.sort((a, b) => weakness(b) - weakness(a) + (Math.random() - 0.5));
    // aynı örnekten iki soru gelmesin
    const secilen = [], gorulen = new Set();
    for (const k of havuz) { const kok = k.split(':').slice(0, 3).join(':'); if (gorulen.has(kok)) continue; gorulen.add(kok); secilen.push(k); if (secilen.length >= n) break; }
    for (const k of havuz) { if (secilen.length >= n) break; if (!secilen.includes(k)) secilen.push(k); }
    return shuffle(secilen);
  }
  function updateSrs(k, dogruMu) {
    const s = S.srs[k] || { kutu: 0, dogru: 0, yanlis: 0 };
    if (dogruMu) { s.kutu = Math.min(6, s.kutu + 1); s.dogru++; s.vade = nowMs() + ARALIK[s.kutu] * GUN; }
    else { s.kutu = 1; s.yanlis++; s.vade = nowMs() + 10 * 60000; }
    s.hata = !dogruMu;
    if (dogruMu && k.startsWith('h:')) { const q = k.split(':'), son = ':' + q[2] + ':' + q[3]; Object.keys(S.srs).forEach(x => { if (x.startsWith('h:') && x.endsWith(son) && S.srs[x].hata) S.srs[x].hata = false; }); }   // any right answer on that ayah clears its mistake flag   // last answer wrong: memorisation quiz mistakes feed the struggle list
    s.son = nowMs(); S.srs[k] = s;
  }
  function dueItems() {
    const acik = new Set(unlockedLessons().map(u => u.id));
    return Object.keys(S.srs).filter(k => (k.startsWith('k:') || acik.has(k.split(':')[1])) && S.srs[k].vade <= nowMs());
  }

  // ------------------------------------------------------------ test başlıkları (dilden bağımsız kimlik)
  function findTitle(h) {
    const k = h.kimlik || '';
    const [tur, id, a, b] = k.split('|');
    if (tur === 'bolum' || tur === 'ara' || tur === 'final') { const u = unitById(id); if (u) return u.ad; }
    if (tur === 'alistirma') { const u = unitById(id); if (u) return t('Alıştırma: ') + u.ad; }
    if (tur === 'tekrar') return t('Günlük tekrar');
    if (tur === 'sure') return t('Kural bul: {0}', surahNumberName(+id));
    if (tur === 'hizli') return t('Hızlı test');
    if (tur === 'ezber') return t('Ezber yoklaması');
    if (tur === 'sayfa') return t('Sayfa başı / sonu yoklaması');
    if (tur === 'zayif') return t('Zayıf konular testi');
    if (tur === 'karma') return t('Karma test ({0} bölüm, {1} soru)', a, b);
    return h.baslik;
  }

  // ------------------------------------------------------------ yönlendirme
  let screenStack = [];
  // The third field of a stack entry is where the reader was on that screen; Back returns there
  function navigateTo(ad, ...arg) { const from = screenStack[screenStack.length - 1]; if (from) from[2] = window.scrollY; screenStack.push([ad, arg]); renderScreen(); if (!EKRAN._scrollHandled) window.scrollTo(0, 0); EKRAN._scrollHandled = false; }
  const lastOf = sel => { const l = document.querySelectorAll(sel); return l[l.length - 1]; };
  // Windows that must be answered before leaving the screen. Nothing may be left while an account is being deleted
  function closeWindow() {
    if (document.querySelector('.delete-cover, #childLimit')) return true;
    if (typeof APP_TOUR !== 'undefined' && APP_TOUR) { closeAppTour(true); return true; }
    const modal = lastOf('.modal-arka');
    if (modal) { const cancel = modal.querySelector('[data-close], [data-c="0"], [data-c="kapat"], #kilitVazgec, #cGorKapat'); if (cancel) cancel.click(); else modal.remove(); return true; }
    if (typeof READER_SHEET !== 'undefined' && READER_SHEET) { closeReaderSheet(); return true; }
    const note = document.querySelector('.not-pencere #notKapat'); if (note) { note.click(); return true; }
    return false;
  }
  const OVERLAY = '.modal-arka, .ko-sheet-arka, .not-pencere, .ko-menu, .sozluk-pencere, .tur-arka';
  function restoreScroll(y) {   // the screen may still be loading its list: try for a moment, stop as soon as the reader touches the page
    window.scrollTo(0, y); if (!y) return;
    const top = screenStack[screenStack.length - 1], end = Date.now() + 1000; let touched = false;
    const stop = () => { touched = true; }; ['pointerdown', 'wheel', 'keydown'].forEach(k => window.addEventListener(k, stop, { once: true, passive: true }));
    const again = () => { if (touched || Math.abs(window.scrollY - y) < 3 || Date.now() > end || screenStack[screenStack.length - 1] !== top) return; window.scrollTo(0, y); setTimeout(again, 60); };
    setTimeout(again, 60);
  }
  function goBack() {
    if (closeWindow()) return;
    if (practiceSession && !practiceSession.bitti && !practiceSession.sonsuz && !confirm(t('Testten çıkmak istiyor musun? Kaldığın yerden sonra devam edebilirsin.'))) return;
    practiceSession = null;
    if (screenStack.length > 1) screenStack.pop(); else if (canLeaveRoot()) return homePage();
    const y = screenStack[screenStack.length - 1][2] || 0;
    renderScreen(); if (!EKRAN._scrollHandled) restoreScroll(y); EKRAN._scrollHandled = false;
  }
  // The first screen of the stack leads home, except home itself and the first-run questions
  const canLeaveRoot = () => !!screenStack.length && ![homeRoot(), 'hosgeldin', 'kimCalisiyor'].includes(screenStack[0][0]);
  // The phone's Back button: small popups close first, then the screen
  function systemBack() {
    const popup = lastOf('.ko-menu, .sozluk-pencere'); if (popup) { popup.remove(); return; }
    goBack();
  }
  const homeRoot = () => isChildProfile() ? 'cocuk' : 'ana';
  function homePage() { practiceSession = null; DAILY_STEPS = null; screenStack = [[homeRoot(), []]]; renderScreen(); if (!EKRAN._scrollHandled) window.scrollTo(0, 0); EKRAN._scrollHandled = false; }
  function switchScreen(ad, ...arg) { screenStack[screenStack.length - 1] = [ad, arg]; renderScreen(); if (!EKRAN._scrollHandled) window.scrollTo(0, 0); EKRAN._scrollHandled = false; }
  // A short fade when another screen opens. Opacity only: a transform would move the fixed bars inside the page
  function fadeIn() {
    const m = app.querySelector('main'); if (!m || !m.animate || S.ayar.hareketAzalt || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    m.animate([{ opacity: .35 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' });
  }
  function renderScreen() {
    if (recorder) stopRecording();
    if (typeof READING_RECORDS !== 'undefined' && READING_RECORDS.r && READING_RECORDS.r.state !== 'inactive') { const r = READING_RECORDS.r; r.onstop = () => { try { r.stream.getTracks().forEach(x => x.stop()); } catch (e) { } }; r.stop(); READING_RECORDS.r = null; }
    const [ad, arg] = screenStack[screenStack.length - 1];
    // Ekran değişince sûrenin "tamamını dinle" çalması dursun
    const anahtar = ad + '|' + JSON.stringify(arg), entering = anahtar !== renderScreen.son;
    document.querySelectorAll('.ko-menu').forEach(x => x.remove());
    if (typeof closeReaderSheet === 'function' && anahtar !== renderScreen.son) closeReaderSheet();
    if (koSure && anahtar !== renderScreen.son) { if (koSure.dur) koSure.dur(); else { koSure.iptal = true; koSure = null; if (ses) { ses.pause(); ses = null; } } }   // stops the playback and removes its player bar
    if (ad !== 'sayfa') clearTimeout(EKRAN.sayfa && EKRAN.sayfa._zaman);
    if (surahPlayback && anahtar !== renderScreen.son) { surahPlayback.iptal = true; surahPlayback = null; if (ses) { ses.pause(); ses = null; } }
    if (anahtar !== renderScreen.son && window.Konfeti) window.Konfeti.durdur();
    if (anahtar !== renderScreen.son && window.Sesli) window.Sesli.sus();
    if (anahtar !== renderScreen.son) { if (ses) stopAudio(); else releaseButton(); if (window.HarfSes && HarfSes.dur) HarfSes.dur(); }
    if (anahtar !== renderScreen.son) dropScreenRecordings();
    if (anahtar !== renderScreen.son && window.LetterRecording) window.LetterRecording.cancelLine();
    if (anahtar !== renderScreen.son && MESHK_STATE.kayit) { const r_ = MESHK_STATE.kayit; MESHK_STATE.kayit = null; r_.onstop = () => { try { r_.stream.getTracks().forEach(x => x.stop()); } catch (e) { } }; r_.state !== 'inactive' && r_.stop(); }
    if (anahtar !== renderScreen.son) document.querySelectorAll('.sozluk-pencere').forEach(x => x.remove());   // sözlük penceresi ekranla birlikte kapanır
    renderScreen.son = anahtar;
    EKRAN[ad](...arg);
    if (entering) fadeIn();
    dailyStrip(ad);
    bottomNav(ad);
    if (window.KeepAwake) KeepAwake.screen(ad);
    syncHistory();
  }
  // ------------------------------------------------------------ alt sekme çubuğu (bölümler)
  // Çizgi ikonlar (yetişkin tarafta emoji yerine; karar: toplanti-2026-11-19-arayuz-sadelestirme.md)
  const IK = (d, ek = '') => `<svg class="ik" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${ek}>${d}</svg>`;
  const IKON = {
    bugun: IK('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
    tecvid: IK('<path d="M4 19V5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2"/><path d="M8 7h7M8 11h5"/>'),
    kuran: IK('<path d="M2 5c3-1 6-1 10 1 4-2 7-2 10-1v14c-3-1-6-1-10 1-4-2-7-2-10-1z"/><path d="M12 6v14"/>'),
    ben: IK('<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'),
    test: IK('<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9"/>'),
    ara: IK('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>'),
    mik: IK('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'),
    pusula: IK('<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>'),
    minare: IK('<path d="M7 21V9a5 5 0 0 1 10 0v12"/><path d="M12 4V2M4 21h16"/>'),
    el: IK('<path d="M8 13V6a2 2 0 0 1 4 0v5M12 11V5a2 2 0 0 1 4 0v8c0 4-2 8-6 8s-6-3-6-6v-2a2 2 0 0 1 4 0"/>'),
    gorunum: IK('<circle cx="12" cy="12" r="9"/><path d="M12 3v18M12 3a9 9 0 0 1 0 18" fill="currentColor" fill-opacity=".15"/>'),
    ses: IK('<path d="M11 5L6 9H3v6h3l5 4z"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/>'),
    zil: IK('<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10 21a2 2 0 0 0 4 0"/>'),
    dil: IK('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>'),
    bulut: IK('<path d="M20 17.5A4.5 4.5 0 0 0 17 9h-1A6 6 0 1 0 5 15.9"/><path d="M12 12v8M9 17l3 3 3-3"/>'),
    ok: IK('<path d="M9 6l6 6-6 6"/>'),
    tekrar: IK('<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>'),
    ezber: IK('<path d="M5 3h11a3 3 0 0 1 3 3v15l-4-3-4 3-4-3-3 3V6a3 3 0 0 1 3-3"/><path d="M9 8h6"/>'),
    not: IK('<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>'),
    filiz: IK('<path d="M12 21v-8"/><path d="M12 13c0-4 3-6 7-6 0 4-3 6-7 6z"/><path d="M12 15c0-3-2-5-6-5 0 3 2 5 6 5z"/>'),
    takvim: IK('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
    kart: IK('<rect x="3" y="7" width="14" height="14" rx="2"/><path d="M7 7V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-2"/>'),
    kulaklik: IK('<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="7" rx="1.5"/><rect x="17" y="14" width="4" height="7" rx="1.5"/>'),
    liste: IK('<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>'),
    grafik: IK('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
    alistirma: IK('<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>'),
    yerimi: IK('<path d="M6 3h12v18l-6-4-6 4z"/>'),
    arti: IK('<path d="M12 5v14M5 12h14"/>'),
    paylas: IK('<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/>'),
    yazdir: IK('<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>'),
    goz: IK('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>'),
    geri: IK('<path d="M15 5l-7 7 7 7"/>', ' style="stroke-width:2.4"'),
    onay: IK('<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16 9.5"/>'),
    bulb: IK('<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z"/>'),
  };
  // [ekran, ikon, ad, aynı sekmeye ait diğer kök ekranlar]
  const SEKMELER_B = [['ana', IKON.bugun, 'Bugün'], ['ezber', IKON.filiz, 'Ezber'], ['sureler', IKON.kuran, 'Kur\'an', ['kuranDinle']], ['tecvid', IKON.tecvid, 'Tecvid'], ['profil', IKON.ben, 'Ben']];
  const SEKMELER_C = [['cocuk', '🗺️', 'Yolculuk'], ['cocukSure', '🕌', 'Sûrelerim'], ['cocukOyun', '🎮', 'Oyunlar'], ['cocukIlerleme', '⭐', 'Yıldızlarım']];
  const currentTabs = () => isChildProfile() ? SEKMELER_C : SEKMELER_B;
  // The tab bar stays on every screen, so the way to the other sections is never lost. Without it: one question at a time,
  // children's games and stories, first-run questions, and the reading page (it has its own Menü button).
  const NO_TABS = new Set(['soru', 'sayfa', 'hosgeldin', 'kimCalisiyor', 'seviyeTespit', 'seviyeOkuma', 'seviyeUzun', 'hesapSil', 'hikaye',
    'cocukSeviye', 'cocukYoklama', 'cocukDurak', 'reciteToElder', 'letterReview', 'duaRecord', 'pearlDiver', 'ayahTrain', 'letterSky', 'letterGarden', 'twinLetters', 'wordBridge', 'ayahHunt']);
  const tabOf = ad => currentTabs().find(x => x[0] === ad || (x[3] || []).includes(ad));
  // Which tab lights up inside a section, however the screen was opened (home shortcuts open them too)
  const SECTION = Object.fromEntries(Object.entries({
    ana: 'gunluk anaDuzenle',
    ezber: 'ezberTest ezberTakildi ezberCalis ezberEkle tekrarla mesk muezzin muezzinMetin muezzinProva',
    sureler: 'sure ayetAra ayetKart yerImleri notlar hatim kariSec hocamiBul kuranDinle',
    tecvid: 'ders elifba ebAlistirma kitapSayfa harfKartlari harfKarti testler sinavGiris sonuc pekistir kartlar kart kartYazdir kuralAra sureTecvid sureTecvidSec sureTest',
    profil: 'ayarlar profiller hesap feedback gizlilik yenilikler ilerleme gecmis okumaRaporu kuranIstatistik ebeveynOzet indir',
  }).flatMap(([tab, names]) => names.split(' ').map(n => [n, tab])));
  const openTab = ad => {
    if (tabOf(ad)) return tabOf(ad)[0];
    if (!isChildProfile() && SECTION[ad]) return SECTION[ad];
    for (let i = screenStack.length - 1; i >= 0; i--) { const x = tabOf(screenStack[i][0]); if (x) return x[0]; }
    return '';
  };
  // Its height depends on the font and the screen; bars above it and the page end follow it
  const tabsSize = new ResizeObserver(([e]) => { const h = e.target.getBoundingClientRect().height; if (h) document.body.style.setProperty('--tabs-h', h + 'px'); });
  function bottomNav(ad) {
    document.body.classList.toggle('cocuk-modu', isChildProfile());
    const shown = !NO_TABS.has(ad), root = shown && screenStack.length === 1 && !!tabOf(ad);
    document.body.classList.toggle('sekmeli', root);
    document.body.classList.toggle('has-tabs', shown);
    document.body.classList.remove('reader-nav-open');
    if (!shown) return;
    const g = root && app.querySelector('.ust .geri'); if (g) g.outerHTML = '<img class="logo" src="icons/icon-192.png" alt="">';
    if (!app.querySelector('.alt-menu')) mountTabs(ad);
    tabsSize.disconnect(); tabsSize.observe(app.querySelector('.alt-menu'));
  }
  // Some screens draw themselves again without renderScreen (a next step, a filter): the bar comes back with them
  new MutationObserver(() => {
    const top = screenStack[screenStack.length - 1];
    if (top && document.body.classList.contains('has-tabs') && !NO_TABS.has(top[0]) && !app.querySelector('.alt-menu') && app.querySelector('main')) bottomNav(top[0]);
  }).observe(app, { childList: true });
  // The reading page has no tab bar by default (more room for the text). It is opened on demand:
  // the Menü button in the page controls, or swiping back up the text; reading on closes it.
  function setReaderNav(open) {
    const btn = $('#readerNavBtn'); if (!btn) return;
    let nav = app.querySelector('.alt-menu');
    if (open && !nav) { mountTabs('sayfa', 'reader-nav'); nav = app.querySelector('.alt-menu'); }
    else if (!open && nav) nav.remove();
    if (open) document.body.style.setProperty('--reader-nav-h', nav.offsetHeight + 'px');
    document.body.classList.toggle('reader-nav-open', open);
    btn.setAttribute('aria-expanded', String(open));
  }
  function mountTabs(ad, extraClass = '') {
    const SEKMELER = currentTabs(), open = ad === 'sayfa' ? 'sureler' : openTab(ad);
    const sekmeMi = x => x[0] === open;
    app.insertAdjacentHTML('beforeend', `<nav class="alt-menu n${SEKMELER.length} ${extraClass}">${SEKMELER.map(x => `<button class="${sekmeMi(x) ? 'aktif' : ''}" data-sekme-git="${x[0]}" ${sekmeMi(x) ? 'aria-current="page"' : ''}><span>${x[1]}</span>${t(x[2])}</button>`).join('')}</nav>`);
    app.querySelectorAll('[data-sekme-git]').forEach(b => b.onclick = async () => {
      const tab = b.dataset.sekmeGit;
      if (b.classList.contains('aktif') && tab === ad) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
      if (isChildProfile() && tab === 'profil' && !(await window.ebeveynKilidi())) return;   // büyükler bölümü kilitli
      DAILY_STEPS = null; practiceSession = null;
      // Kur'an sekmesi: son sayfa varsa içindekiler listesinin üstünde o sayfa açılır (ilk kez açana yalnız liste)
      // the page always sits on top of the contents list, like every other way of opening it: no tab bar over the page controls, Back returns to the list
      if (tab === 'sureler') { const s = quranState(), son = s.son || (S.sonSayfa ? { p: S.sonSayfa } : null); screenStack = ad !== 'sayfa' && !b.classList.contains('aktif') && son && M.sayfa.length ? [['sureler', []], ['sayfa', [son.p, son.n ? son.n + ':' + son.a : '']]] : [['sureler', []]]; }
      else screenStack = [[tab, []]];
      renderScreen(); window.scrollTo(0, 0);
    });
  }
  // Browser history follows the app: one entry per step that Back can undo. With none left, Back leaves the app as on any other page.
  // (A single re-pushed entry does not work: Chrome skips entries added without a tap, so the second Back closed the app.)
  let historyDepth = 0, historySettling = null;
  const stepsBack = () => screenStack.length - 1 + (canLeaveRoot() ? 1 : 0) + (document.querySelector(OVERLAY) ? 1 : 0);
  function rewindHistory(n) { historySettling = setTimeout(() => { historySettling = null; syncHistory(); }, 600); history.go(-n); }
  function syncHistory() {
    if (historySettling || !screenStack.length) return;
    const want = stepsBack();
    try {
      while (historyDepth < want) { history.pushState({ depth: historyDepth + 1 }, ''); historyDepth++; }
      if (historyDepth > want) { const n = historyDepth - want; historyDepth = want; rewindHistory(n); }
    } catch (e) { /* the browser limits very fast history changes; the next screen catches up */ }
  }
  window.addEventListener('popstate', e => {
    const depth = (e.state && e.state.depth) || 0;
    if (historySettling) { clearTimeout(historySettling); historySettling = null; historyDepth = depth; return syncHistory(); }
    const back = depth < historyDepth; historyDepth = depth;
    if (back) systemBack();
    syncHistory();
  });
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  { const left = (history.state && history.state.depth) || 0; if (left) rewindHistory(left); }   // reload: the app starts at home again
  new MutationObserver(syncHistory).observe(document.body, { childList: true });   // popups are added to and removed from the body
  try {
    const CapApp = window.capEklenti('App');
    if (CapApp) CapApp.addListener('backButton', () => { if (stepsBack() > 0) systemBack(); else CapApp.exitApp(); });
  } catch (e) { /* tarayıcıda yok */ }

  const pageHeader = (baslik, geriVar = true, sag = '') => `<header class="ust">${geriVar ? `<button class="geri" data-git="geri" aria-label="${t('Geri')}">${IKON.geri}</button>` : '<img class="logo" src="icons/icon-192.png" alt="">'}<h1>${baslik}</h1>${sag}</header>`;
  app.addEventListener('click', e => {
    const g = e.target.closest('[data-git]'); if (!g) return;
    const hedef = g.dataset.git;
    if (hedef === 'geri') return goBack();
    if (hedef === 'ana') return homePage();
    const [ad, ...arg] = hedef.split('|'); navigateTo(ad, ...arg);
  });

  // ------------------------------------------------------------ ekranlar
  const EKRAN = {};

  // iPhone/iPad'de Safari'den açılınca: ana ekrana ekleme yardımı (uygulama gibi açılsın, internetsiz çalışsın)
  // Android uygulaması: günlük hatırlatma bir kez sorulur (büyük profillerde; çocukta karar velinin)
  function reminderCard() {
    if (!LN() || isChildProfile() || (S.ayar.hatirlat && S.ayar.hatirlat.acik) || S.ayar.hatirSoruldu) return '';
    return `<section class="kart hatir-kart" style="margin-bottom:14px"><h2>${t('🔔 Her gün hatırlatma gelsin mi?')}</h2>
      <p>${t('Seçtiğin saatte kısa bir ayet ya da hadisle hatırlatırız. O gün zaten çalıştıysan gelmez.')}</p>
      <div class="satir sola"><button class="btn" id="hatirEvet">${t('Evet, akşam 20:00')}</button><button class="btn ikincil" id="hatirSaatSec">${t('Saati seç')}</button><button class="btn ikincil" id="hatirHayir">${t('Hayır')}</button></div></section>`;
  }
  // PWA: Android/masaüstü Chrome'da "Uygulama olarak yükle" (beforeinstallprompt). APK'da ve zaten yüklüyse görünmez.
  const nativeApp = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  const pwaInstalled = () => window.__yuklendi || window.navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
  const installable = () => !!window.__yukleIstegi && !nativeApp() && !pwaInstalled();
  async function installPwa() {
    const e = window.__yukleIstegi; if (!e) return;
    try { await e.prompt(); const s = await e.userChoice; if (s && s.outcome === 'accepted') { window.__yukleIstegi = null; toast(t('Yükleniyor… Ana ekranında Kur\'an Yolum simgesi görünecek.')); } } catch (x) { }
    renderScreen();
  }
  function installCard() {
    let kapali = false; try { kapali = localStorage.getItem('tecvid-ogren.yukle') === '1'; } catch (e) { }
    if (!installable() || kapali) return '';
    return `<section class="kart yukle-kart" style="margin-bottom:14px"><div class="yukle-ust"><img src="icons/icon-192.png" alt="" width="48" height="48"><div><h2>${t('📲 Uygulama olarak yükle')}</h2>
      <p>${t('Ana ekranına simge eklenir; tam ekran açılır, dersler internetsiz de çalışır.')}</p></div></div>
      <div class="satir sola"><button class="btn" id="pwaYukle">${t('Yükle')}</button><button class="btn ikincil" id="pwaSonra">${t('Sonra')}</button></div></section>`;
  }
  // Yükleme sinyali sonradan gelirse ana sayfa/profil yenilensin
  window.addEventListener('yuklenebilir', () => { if (screenStack.length && ['ana', 'profil'].includes(screenStack[screenStack.length - 1][0])) renderScreen(); });
  function iosInstallCard() {
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const kurulu = window.navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
    let kapali = false; try { kapali = localStorage.getItem('tecvid-ogren.ios') === '1'; } catch (e) { }
    if (!ios || kurulu || kapali || (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform())) return '';
    return `<section class="kart hesap-uyari" style="margin-bottom:14px"><div><h2>${t('📲 iPhone\'a uygulama gibi ekle')}</h2>
      <ol style="padding-left:20px;margin:6px 0"><li>${t('Safari\'de <b>Paylaş</b> düğmesine dokun (kare ve yukarı ok; görmüyorsan önce <b>⋯</b> düğmesine dokun).')}</li><li>${t('<b>Ana Ekrana Ekle</b>\'yi seç, sonra <b>Ekle</b>\'ye dokun.')}</li><li>${t('Artık ana ekrandaki <b>Kur\'an Yolum</b> simgesinden aç.')}</li></ol>
      <p class="soluk kucukyazi">${t('Ana ekrandan açınca tam ekran çalışır ve dersler internetsiz de açılır.')}</p></div>
      <div class="satir sola"><button class="btn ikincil" id="iosKapat">${t('Tamam')}</button></div></section>`;
  }

  function sectionList(l) {
    let liste = '';
    (l || U).forEach(u => {
      const acik = isUnlocked(u), ok = isPassed(u.id), il = S.ilerleme[u.id];
      const durum = ok && il.atla && il.oner && !il.deneme ? `<span class="rozet simdi">${t('Önerilir')}</span>` : ok && il.atla && !il.deneme ? `<span class="rozet ok">${t('Atlandı')}</span>` : ok ? `<span class="rozet ok">✓ ${percentString(il.en)}</span>` : acik ? `<span class="rozet simdi">${t('Şimdi')}</span>` : `<span class="rozet kilit">🔒</span>`;
      liste += `<button class="bolum ${acik ? '' : 'kilitli'} ${u.ara ? 'ara' : ''}" data-git="${u.ara ? 'sinavGiris|' + u.id : 'ders|' + u.id}">
        <span class="ikon">${u.ikon}</span><span class="bad"><small>${u.ara ? (u.final ? t('Final') : t('Ara sınav')) : (lessonList.indexOf(u) ? t('Bölüm {0}', lessonList.indexOf(u)) : t('Hazırlık'))}</small>${esc(u.ad)}</span>${durum}</button>`;
    });
    return liste;
  }
  const letterCardsEntry = () => window.HARFKART ? `<button class="ders-ince hkt-giris" data-git="harfKartlari"><span>🔤 ${t('Harf kartları · Mahreç şeması')}</span><b>›</b></button>` : '';
  // Tecvid sekmesi: kısayollar + bölüm grupları (açılır); Testler sekmesi buraya taşındı
  // Shared page for the Tecvid tab and the home-page shortcut to it: shortcuts + collapsible section groups. katla: fold sections for complete beginners.
  function tajweedPage(baslik, katla) {
    const gecilen = U.filter(u => isPassed(u.id)).length, siradaki = U.find(u => !isPassed(u.id)), onElifBa = !!siradaki && siradaki.id === 'e1';
    const kutu = (git_, ik, ad) => `<button class="tecvid-kutu" data-git="${git_}"><span>${ik}</span>${ad}</button>`;
    const beginnerTecvid = katla && homeType() === 'sifirdan' && !isPassed('e1');   // complete beginners: tajweed sections stay folded until Elif-Ba is done
    app.innerHTML = `${pageHeader(baslik)}<main>
      ${siradaki ? `<section class="kart tecvid-devam"><small class="soluk">${t('{0} / {1} bölüm geçildi', gecilen, U.length)}</small><h2>${esc(siradaki.ad)}</h2>
        <button class="btn genis ${onElifBa ? 'eb-giris' : ''}" data-git="${onElifBa ? 'elifba' : (siradaki.ara ? 'sinavGiris|' : 'ders|') + siradaki.id}">${gecilen ? t('Devam et') : t('Başla')}</button></section>`
        : `<p class="soluk tecvid-ozet">${t('{0} / {1} bölüm geçildi', gecilen, U.length)}</p>`}
      <nav class="tecvid-kutular">
        ${window.KARTLAR ? kutu('kartlar', IKON.kart, t('Özet kartlar')) : ''}
        ${kutu('testler', IKON.test, t('Testler'))}
        ${kutu('sureTecvidSec', IKON.pusula, t('Sûre sûre tecvid'))}
        ${kutu('kuralAra', IKON.ara, t('Kural ara'))}
      </nav>
      ${beginnerTecvid ? `<details class="kart tecvid-hepsi"><summary><b>${t('Tüm tecvid bölümleri')}</b> <small class="soluk">${t('Elif-Ba\'dan sonra')}</small></summary>` : ''}
      ${SECTION_GROUPS.map(([ad, idler]) => { const l = idler.map(unitById).filter(Boolean), g = l.filter(u => isPassed(u.id)).length, simdi = siradaki && idler.includes(siradaki.id);
        return `<details class="kart bolum-grup ${simdi ? 'simdi' : ''}" data-grup-ad="${esc(ad)}" ${(EKRAN.tecvid._acik ? EKRAN.tecvid._acik.has(ad) : simdi) ? 'open' : ''}><summary><span class="bad"><b>${ad}</b>${simdi ? `<small>${t('Şu an buradasın')}</small>` : ''}</span><span class="${g === l.length ? 'yesil' : 'soluk'} kucukyazi">${g} / ${l.length}${g === l.length ? ' ✓' : ''}</span></summary>
          ${idler.includes('m1') ? letterCardsEntry() : ''}<div class="bolumler">${sectionList(l)}</div></details>`; }).join('')}
      <p class="soluk kucukyazi">${t('🔒 Kilitli bölümleri de açabilirsin: konuyu biliyorsan doğrudan testine gir, {0} alınca bölüm açılır.', percentString(PASS_RATIO))}</p>${beginnerTecvid ? '</details>' : ''}
      ${onElifBa ? '' : `<button class="ders-ince eb-giris" data-git="elifba"><span>${IKON.filiz} ${t('Elif-Ba odak modu: sıfırdan, adım adım')}</span><b>›</b></button>`}
    </main>`;
    app.querySelectorAll('details.bolum-grup').forEach(d => d.addEventListener('toggle', () => {
      if (!EKRAN.tecvid._acik) EKRAN.tecvid._acik = new Set(Array.from(app.querySelectorAll('details.bolum-grup[open]')).map(x => x.dataset.grupAd));
      const ad = d.dataset.grupAd; if (d.open) EKRAN.tecvid._acik.add(ad); else EKRAN.tecvid._acik.delete(ad);
    }));
  }
  // 'tumu' (home-page shortcut) opens the same page with all sections unfolded; the tab itself folds them for complete beginners
  EKRAN.tecvid = tumu => tajweedPage(t('Tecvid'), tumu !== 'tumu');
  // ------------------------------------------------------------ sürüm ve yenilikler
  const SRM = () => window.SURUMLER || { SURUM: '', YAYIN: '', LISTE: [] };
  const isNative = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  const versionText = () => { const v = SRM(); return t('Sürüm {0}', v.SURUM) + (isNative() ? ' · Android' : ' · web' + (v.YAYIN ? ' ' + v.YAYIN : '')); };
  EKRAN.yenilikler = function () {
    const v = SRM(), OPEN = 5;   // the newest five are open, older ones are folded
    const folded = l => l.slice(0, OPEN).join('') + (l.length > OPEN ? `<details class="older-notes"><summary>${t('Eski sürümler ({0})', l.length - OPEN)}</summary>${l.slice(OPEN).join('')}</details>` : '');
    app.innerHTML = `${pageHeader(t('🆕 Yenilikler'))}<main>
      <section class="kart"><p><b>${esc(versionText())}</b></p><p class="soluk kucukyazi">${t('Her sürümde nelerin değiştiği. Test ederken hangi sürümde olduğunu buradan kontrol et.')}</p></section>
      ${folded(v.LISTE.map(x => `<article class="kart yenilik ${x.s === v.SURUM ? 'simdiki' : ''}">
        <div class="satir" style="justify-content:space-between"><h2 style="margin:0">${t('Sürüm {0}', esc(x.s))}</h2><button class="link kucukyazi yenilik-tarih" data-sa="${esc(x.sa || '')}" aria-label="${t('Saati göster')}">${new Date(x.t + 'T12:00').toLocaleDateString(DIL === 'en' ? 'en-GB' : 'tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}</button></div>
        ${x.durum ? `<span class="rozet uyari">${esc(t(x.durum))}</span>` : x.s === v.SURUM ? `<span class="rozet ok">${t('Şu anki sürüm')}</span>` : ''}
        <ul>${x.l.map(m => `<li>${esc(m)}</li>`).join('')}</ul></article>`))}
    </main>`;
    // Tapping the date shows the release time as well (and hides it again)
    app.querySelectorAll('.yenilik-tarih').forEach(b => { const d0 = b.textContent; b.onclick = () => { b.textContent = b.textContent === d0 ? (b.dataset.sa ? `${d0} · ${b.dataset.sa}` : `${d0} · ${t('saat kayıtlı değil')}`) : d0; }; });
  };
  EKRAN.ana = function () {
    const toplam = U.length, gecilen = U.filter(u => isPassed(u.id)).length;
    const vade = dueItems().length;
    const siradaki = U.find(u => !isPassed(u.id));
    const k = B() && B().kullanici();
    const heroFirst = homeHeroFirst();
    app.innerHTML = `${pageHeader(t('Kur\'an Yolum'), false, PLAY_BUILD ? '' : `<button class="hesapbtn ${k ? 'resimli' : ''}" data-git="hesap" aria-label="${t('Hesap')}">${k ? accountPicture(k, ((AKTIF().ad || k.displayName || k.email || '?')[0] || '?').toUpperCase()) : t('Giriş')}</button>`)}
      <div class="home-arch ${heroFirst ? 'under-hero' : ''}"><p class="selam"><b>${AKTIF().ad ? t('Selâmün aleyküm, {0}', esc(AKTIF().ad)) : t('Selâmün aleyküm')}</b><small>${greetingByTime()} · ${new Date().toLocaleDateString(DIL === 'en' ? 'en-GB' : 'tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })}</small></p><div class="home-ornament" aria-hidden="true">◆◇◆</div></div>
      <main class="${homeLayout().gizli.includes('gunluk') ? '' : 'has-hero'} ${heroFirst ? 'hero-top' : ''}">
        ${heroFirst ? homeCardHTML('gunluk') : ''}
        ${installCard()}${reminderCard()}${weeklySummaryCard()}
        <div id="odevYer"></div>
        ${homeStreakCard()}${homeSpecialDayCard()}${ramadanKhatmCard()}
        ${homeCards({ gecilen, toplam, siradaki, vade }, heroFirst ? 'gunluk' : '')}
        ${iosInstallCard()}
      </main>`;
    fillHomeworkCard(); bindUnfinished(); bindDailyQuestion(); bindHomeCards(); bindRamadanKhatm();
    app.querySelectorAll('[data-gunluk-basla]').forEach(x => x.onclick = ev => { ev.stopPropagation(); startDailyStep(+x.dataset.gunlukBasla); });
    const hk_ = $('#haftaKapat'); if (hk_) hk_.onclick = () => { S.ayar.haftaKartKapali = Date.now(); saveState(); renderScreen(); };
    if (typeof maybeOpenAppTour === 'function') maybeOpenAppTour();
    const he = $('#hatirEvet'); if (he) he.onclick = async () => { S.ayar.hatirSoruldu = true; S.ayar.hatirlat = { acik: true, saat: '20:00' }; saveState();
      const ok = await scheduleReminder(true); if (!ok) { S.ayar.hatirlat.acik = false; saveState(); toast(t('Bildirim izni verilmedi. Telefon ayarlarından Kur\'an Yolum için bildirimlere izin ver.')); } else toast(t('Hatırlatma kuruldu: her gün {0}', '20:00')); renderScreen(); };
    const hss = $('#hatirSaatSec'); if (hss) hss.onclick = () => { S.ayar.hatirSoruldu = true; saveState(); SETTINGS_OPEN.add('3'); navigateTo('ayarlar'); };
    const hh = $('#hatirHayir'); if (hh) hh.onclick = () => { S.ayar.hatirSoruldu = true; saveState(); toast(t('İstersen Ayarlar > Günlük hatırlatma\'dan açabilirsin.')); renderScreen(); };
    const py = $('#pwaYukle'); if (py) py.onclick = installPwa;
    const ps = $('#pwaSonra'); if (ps) ps.onclick = () => { try { localStorage.setItem('tecvid-ogren.yukle', '1'); } catch (e) { } toast(t('İstersen Profil > Uygulama olarak yükle\'den yükleyebilirsin.')); renderScreen(); };
    const ik = $('#iosKapat'); if (ik) ik.onclick = () => { try { localStorage.setItem('tecvid-ogren.ios', '1'); } catch (e) { } renderScreen(); };
  };

  // ---- terim sözlüğü: sayfadaki terimlerin ilk geçtiği yer dokunulabilir olur
  let SOZ_RE = null;
  function glossaryBind(kok) {
    const L = window.SOZLUK || []; if (!L.length) return;
    if (!SOZ_RE) {
      const al = []; L.forEach((e, i) => (DIL === 'en' ? e.en : e.tr).forEach(a => { al.push([a, i]); al.push([a[0].toLocaleUpperCase(DIL === 'en' ? 'en' : 'tr') + a.slice(1), i]); }));
      al.sort((x, y) => y[0].length - x[0].length);
      SOZ_RE = { re: new RegExp('(?<![\\p{L}\\-])(' + al.map(x => x[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?![\\p{L}])', 'gu'), harita: new Map(al) };
    }
    const kullanildi = new Set(), w = document.createTreeWalker(kok, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentNode.closest('.ar,button,.terim') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    const dugum = []; while (w.nextNode()) dugum.push(w.currentNode);
    dugum.forEach(n => {
      const m = n.nodeValue; let son = 0, deg = false; const f = document.createDocumentFragment(); SOZ_RE.re.lastIndex = 0; let x;
      while ((x = SOZ_RE.re.exec(m))) { const i = SOZ_RE.harita.get(x[1]); if (i == null || kullanildi.has(i)) continue; kullanildi.add(i); deg = true;
        f.append(m.slice(son, x.index)); const b = document.createElement('button'); b.className = 'terim'; b.dataset.terim = i; b.textContent = x[1]; f.append(b); son = x.index + x[1].length; }
      if (deg) { f.append(m.slice(son)); n.replaceWith(f); }
    });
    kok.querySelectorAll('.terim').forEach(b => b.onclick = () => {
      const e = L[+b.dataset.terim]; document.querySelectorAll('.sozluk-pencere').forEach(x => x.remove());
      const d = document.createElement('div'); d.className = 'sozluk-pencere'; d.setAttribute('role', 'dialog');
      d.innerHTML = `<div><b>📘 ${esc(b.textContent)}</b><p>${esc(e.a[DIL === 'en' ? 1 : 0])}</p></div><button aria-label="${t('Kapat')}">✕</button>`;
      document.body.appendChild(d); d.querySelector('button').onclick = () => d.remove();
      setTimeout(() => document.addEventListener('click', function k(ev) { if (!d.contains(ev.target)) { d.remove(); document.removeEventListener('click', k); } }), 0);
    });
  }
  function quickCheckQuestion(u, i) {
    const c = EKRAN.ders._hk;
    if (c && c.id === u.id && c.i === i) return c.q;
    const j = (i * 7 + Math.floor(Math.random() * u.sorular.length)) % u.sorular.length;
    const q = generateQuestion(`c:${u.id}:${j}`);
    EKRAN.ders._hk = { id: u.id, i, q };
    return q;
  }
  // Ders görünümü (defter kartları): "Tek bakışta" kural kartları, uzatma miktarı çubuğu, aynı konudaki derslerin çipleri
  const alphabetBar = es => {
    const m = /^(\d+)(?:[–-](\d+))?\s*elif(?:\s*\(yaygın:\s*(\d+)(?:[–-](\d+))?\))?/.exec(es || ''); if (!m) return '';
    const a = +m[1], b = +(m[2] || m[1]), y1 = m[3] ? +m[3] : 0, y2 = m[4] ? +m[4] : y1;
    return `<div class="elif-bar" role="img" aria-label="${t('Uzatma miktarı')}: ${esc(es)}">${[1, 2, 3, 4, 5].map(i => `<span class="${i >= a && i <= b ? 'var' : ''} ${y1 && i >= y1 && i <= y2 ? 'yaygin' : ''}">${i}</span>`).join('')}<b>${t('elif')}</b></div>`;
  };
  const atAGlance = u => {
    const l = (u.kurallar || []).map(k => R[k]).filter(Boolean); if (!l.length) return '';
    return `<section class="tek-bakista" aria-label="${t('Tek bakışta')}">${l.map(r => `<article class="tb-kart tb-${esc(r.grup || 'med')}"><span class="tb-raptiye" aria-hidden="true"></span><h3>${esc(r.ad)}</h3><p>${esc(r.ozet)}</p>${r.elif ? `<div class="tb-elif"><small>${t('Uzatma miktarı')}</small>${alphabetBar(r.elif)}<p class="soluk kucukyazi">${esc(r.elif)}</p></div>` : ''}</article>`).join('')}</section>`;
  };
  const topicChips = id => {
    const g = SECTION_GROUPS.find(([, l]) => l.includes(id)); if (!g || g[1].length < 2) return '';
    const kisa = u => u.ad.split(/[:(]/)[0].trim();
    // Collapsed by default: the current topic is already in the header, the chips are only for jumping
    const ids = g[1].filter(k => unitById(k));
    return `<nav class="konu-cipleri" aria-label="${esc(g[0])}"><details><summary><small>${esc(g[0])}</small><span>${ids.indexOf(id) + 1} / ${ids.length}</span></summary><div>${ids.map(k => { const x = unitById(k); return x ? `<button class="konu-cip ${k === id ? 'aktif' : ''} ${isPassed(k) ? 'tamam' : ''}" data-konu="${k}" ${k === id ? 'aria-current="true"' : ''}>${esc(kisa(x))}${isPassed(k) ? ' ✓' : ''}</button>` : ''; }).join('')}</div></details></nav>`;
  };
  // Secondary actions of a lesson page sit in one collapsed block, so Next stays the only prominent action.
  // A note button on its own stays visible: a block around a single item would only add a tap.
  const lessonExtras = (id, i, rows) => {
    const noted = findNote('ders', id + ':' + i) ? ' •' : '';
    const list = rows.filter(Boolean);
    if (!list.length) return `<div class="satir sola"><button class="lejant-ac" id="dersNot">${IKON.not} ${t('Not')}${noted}</button></div>`;
    return `<details class="eb-detay kart ders-diger"><summary>${t('Diğer seçenekler')}${noted}</summary><div class="ders-inceler">${list.join('')}<button class="ders-ince" id="dersNot"><span>${IKON.not} ${t('Not')}${noted}</span><b>›</b></button></div></details>`;
  };
  EKRAN.ders = function (id, sekme = 'ders') {
    const u = unitById(id);
    const okunan = S.okunan[id] || 0;
    const hepsiOkundu = okunan >= u.sayfalar.length;
    const il = S.ilerleme[id];
    const sekmeler = [['ders', t('📖 Ders')], ['ornek', t('🔍 Örnekler')], ['alistirma', t('✍️ Alıştırma')], ['test', t('✅ Test')]]
      .filter(s => s[0] !== 'ornek' || (u.ornek && u.ornek.length));
    let icerik = '';
    const kilitli = !isUnlocked(u), gecildi = isPassed(id);
    // Ders metni ilk ekranda görünsün: kısa anlatım ve "biliyorum, teste gir" tek ince satır
    const secim = gecildi ? '' : `<button class="ders-ince" data-git="testBasla|bolum|${id}"><span>${t('Bu konuyu biliyor musun?')}</span><b>${t('Teste gir ›')}</b></button>`;
    if (sekme === 'ders') {
      const i = Math.min(+(EKRAN.ders._sayfa && EKRAN.ders._sayfa[id]) || 0, u.sayfalar.length - 1);
      const s = u.sayfalar[i];
      if (i + 1 > okunan) { S.okunan[id] = i + 1; saveState(); }
      // Yalnız dersin son sayfasında tek bir "Kendini dene" sorusu (karar-2026-11-16-cevap-sende-yerleri)
      const hk = i > 0 && i === u.sayfalar.length - 1 && (u.sorular || []).length ? quickCheckQuestion(u, i) : null;
      const hkSay = storyCards(u).length;
      const hikayeGir = `<button class="ders-ince hikaye-gir" data-git="hikaye|${id}|0"><span>${u.ikon} ${t('Kısa anlatım')} · ${t('{0} kart, ~{1} dk', hkSay, Math.max(1, Math.round(hkSay / 3)))}</span><b>›</b></button>`;
      const cardEntry = cardUnit(id) ? `<button class="ders-ince" data-git="kart|${cardUnit(id).id}"><span>${IKON.kart} ${t('Bu konunun kartı')}</span><b>›</b></button>` : '';
      // HK-3: elif-ba first page — hero + short intro + prominent story cards + collapsible full text
      const isElifBa = ['e1', 'u0'].includes(id);
      if (isElifBa && i === 0) {
        const heroMap = { 'e1': '<p class="ar eb-hero" lang="ar" dir="rtl">ا ب ت ث ج ح خ</p>', 'u0': '<p class="ar eb-hero" lang="ar" dir="rtl">بَ بِ بُ بْ بّ بً</p>' };
        const tpl = document.createElement('template'); tpl.innerHTML = s.h;
        const firstP = tpl.content.querySelector('p'); const introHtml = firstP ? firstP.outerHTML : '';
        icerik = `<p class="besmele" lang="ar" dir="rtl">بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ</p>${atAGlance(u)}` +
          `<article class="kart sayfa defter"><div class="sayac">${i + 1} / ${u.sayfalar.length}</div><h2>${esc(s.t)}</h2>${heroMap[id] || ''}${introHtml ? `<div class="eb-giris-metin">${introHtml}</div>` : ''}</article>` +
          `<div class="ders-inceler eb-one-cik">${hikayeGir}</div>` +
          `<details class="eb-detay kart"><summary>${t('📖 Daha fazla öğren')}</summary><div class="eb-detay-icerik">${pauseLight(s.h)}</div></details>` +
          articulationHTML(id, i) +
          `<div class="satir"><button class="btn" data-sayfa="${i + 1}">${t('Sonraki ›')}</button></div>` +
          lessonExtras(id, i, [['e1', 'm1', 'm2', 'm3'].includes(id) && letterCardsEntry(), cardEntry, secim]);
      } else {
      icerik = (i === 0 ? `<p class="besmele" lang="ar" dir="rtl">بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ</p>${atAGlance(u)}` : '') + `<article class="kart sayfa defter"><div class="sayac">${i + 1} / ${u.sayfalar.length}</div><h2>${esc(s.t)}</h2>${pauseLight(s.h)}</article>${id === 'u19' ? pauseLegend() : ''}${articulationHTML(id, i)}
        ${hk ? `<section class="kart hizli-kontrol"><p class="hk-baslik">${t('🎯 Kendini dene')} <small class="soluk">· ${t('Dersi bitirmeden')}</small></p><p><b>${hk.soru}</b></p><div class="secenekler">${hk.secenek.map((x, j) => `<button class="secenek" data-hk="${j}">${metin(x)}</button>`).join('')}</div><div id="hkSonuc"></div></section>` : ''}
        <div class="satir">
          ${i ? `<button class="btn ikincil" data-sayfa="${i - 1}">${t('‹ Önceki')}</button>` : ''}
          ${i < u.sayfalar.length - 1 ? `<button class="btn" data-sayfa="${i + 1}">${t('Sonraki ›')}</button>` : `<button class="btn" data-sekme="${u.ornek && u.ornek.length ? 'ornek' : 'alistirma'}">${u.ornek && u.ornek.length ? t('Örneklere geç ›') : t('Alıştırmaya geç ›')}</button>`}
        </div>${lessonExtras(id, i, [i === 0 && hikayeGir, ['e1', 'm1', 'm2', 'm3'].includes(id) && letterCardsEntry(), (i === 0 || i === u.sayfalar.length - 1) && cardEntry, i === 0 && secim])}`;
      }
    } else if (sekme === 'ornek') {
      icerik = `<div class="satir sola"><button class="lejant-ac" id="lejantAc">🎨 ${S.ayar.renkli ? t('Renklerin anlamı') : t('Renkli tecvid kapalı')}</button><button class="lejant-ac" data-git="kariSec">🎙️ ${esc(currentReciter().ad)}</button></div>
        <div id="lejant" hidden class="kart kucuk">${legendHTML()}</div>` +
        u.ornek.map(ex => `<article class="kart ornek">
        <div class="etiket">${esc(R[ex.k].ad)} <span class="soluk">· ${ex.r}</span></div>
        ${ayahHTML(ex, false)}
        <p class="okunus">🗣️ <b>${esc(ex.oku)}</b></p><p class="soluk">${esc(ex.n)}</p>${audioButtons(ex)}${recordingHTML(ex.r + '#' + ex.w.join('-'), ayahUrl(ex.r))}</article>`).join('') +
        `<p class="soluk ortala">${t('Sesler için internet gerekir. Tilavet: {0}.', esc(currentReciter().ad))}</p>
         ${pkVar(u) ? `<section class="kart pk-giris"><h2>🎙️ ${t('Okuyarak pekiştir')}</h2><p>${t('Bu dersin {0} örnek kelimesini sen oku; yapay zekâ okuyuşunu ölçsün. Her kelimede yüzde, hata ve doğrusunu dinleme.', pkOrnekler(u).length)}</p>${(() => { const k = (S.pekistir || {})[id]; const y = k ? Object.values(k.k) : []; return y.length ? `<p class="soluk kucukyazi">${t('Son ortalaman: %{0} ({1} kelime)', Math.round(y.reduce((a, b) => a + b, 0) / y.length), y.length)}</p>` : ''; })()}
           <button class="btn genis" data-git="pekistir|${id}|0">${t('Okumaya başla')}</button></section>` : ''}
         <button class="btn genis ${pkVar(u) ? 'ikincil' : ''}" data-sekme="alistirma">${t('Alıştırmaya geç ›')}</button>`;
    } else if (sekme === 'alistirma') {
      icerik = `<article class="kart"><h2>${t('Alıştırma')}</h2><p>${t('Puan tutulmaz, istediğin kadar çöz. Her sorudan sonra açıklama görürsün. Yanlış yaptığın sorular tekrar listene eklenir.')}</p>
        <button class="btn genis" data-git="alistirmaBasla|${id}">${t('Alıştırmaya başla')}</button></article>`;
    } else {
      icerik = `<article class="kart"><h2>${t('Bölüm testi')}</h2>
        <p>${t('{0} soru. Geçmek için en az <b>{1}</b> alman gerekir. Testte önceki bölümlerden de birkaç tekrar sorusu çıkar.', lessonQuestionCount(u, true), percentString(PASS_RATIO))}</p>
        ${il ? `<p>${t('En iyi sonucun: <b>{0}</b> · {1} deneme', percentString(il.en), il.deneme)} ${il.gecti ? `· <span class="yesil">${t('Geçtin ✓')}</span>` : ''}</p>` : ''}
        ${kilitli ? `<p class="soluk">${t('Bu konuyu biliyorsan testi geçerek ({0}) bölümü açabilirsin.', percentString(PASS_RATIO))}</p>` : ''}
        ${!hepsiOkundu && !gecildi ? `<p class="soluk">${t('Dersi henüz bitirmedin ({0}/{1} sayfa). Konuyu biliyorsan yine de teste girebilirsin.', okunan, u.sayfalar.length)}</p>` : ''}
        <button class="btn genis" data-git="testBasla|bolum|${id}">${kilitli ? t('⚡ Geçiş testine gir') : t('Teste başla')}</button>
      </article>`;
    }
    app.innerHTML = `${pageHeader(esc(u.ad))}
      ${topicChips(id)}
      <div class="sekmeler">${sekmeler.map(s => `<button class="${s[0] === sekme ? 'aktif' : ''}" data-sekme="${s[0]}">${s[1]}</button>`).join('')}</div>
      <main>${icerik}</main>`;
    app.querySelectorAll('[data-konu]').forEach(b => b.onclick = () => { if (b.dataset.konu === id) return; screenStack[screenStack.length - 1] = ['ders', [b.dataset.konu]]; renderScreen(); window.scrollTo(0, 0); });
    app.querySelectorAll('[data-sekme]').forEach(b => b.onclick = () => { screenStack[screenStack.length - 1] = ['ders', [id, b.dataset.sekme]]; renderScreen(); window.scrollTo(0, 0); });
    if (sekme === 'ders') { const sy = app.querySelector('.kart.sayfa'); if (sy) glossaryBind(sy); const dy = app.querySelector('.eb-detay-icerik'); if (dy) glossaryBind(dy); }
    if (sekme === 'ornek') app.querySelectorAll('.kart.ornek').forEach(k => glossaryBind(k));
    if (sekme === 'ders') {
      const hk = EKRAN.ders._hk && EKRAN.ders._hk.q;
      app.querySelectorAll('[data-hk]').forEach(b => b.onclick = () => {
        if (!hk) return; const sec_ = hk.secenek[+b.dataset.hk], d = sec_ === hk.dogru;
        app.querySelectorAll('[data-hk]').forEach(x => { x.disabled = true; const v = hk.secenek[+x.dataset.hk]; if (v === hk.dogru) x.classList.add('dogru'); else if (x === b) x.classList.add('yanlis'); });
        updateSrs(hk.anahtar, d); saveState();
        $('#hkSonuc').innerHTML = `<div class="geribildirim ${d ? 'iyi' : 'kotu'}"><b>${d ? t('✓ Doğru!') : t('✗ Yanlış.')}</b> ${d ? '' : t('Doğru cevap: ') + metin(hk.dogru)}${hk.aciklama ? `<p>${hk.aciklama}</p>` : ''}</div>`;
        glossaryBind($('#hkSonuc'));
        if (d && window.Konfeti) window.Konfeti.patlat(b, 18);
      });
    }
    app.querySelectorAll('[data-sayfa]').forEach(b => b.onclick = () => { EKRAN.ders._sayfa = EKRAN.ders._sayfa || {}; EKRAN.ders._sayfa[id] = +b.dataset.sayfa; renderScreen(); window.scrollTo(0, 0); });
    if (sekme === 'ders') app.querySelectorAll('.kart.sayfa, .mh-hisset, .eb-detay-icerik').forEach(x => bindArabicSounds(x, id));
    if (sekme === 'ders' && u.sayfalar && u.sayfalar.length) { const si_ = Math.min(+(EKRAN.ders._sayfa && EKRAN.ders._sayfa[id]) || 0, u.sayfalar.length - 1); bindArticulation(id, si_); const nb_ = $('#dersNot'); if (nb_) nb_.onclick = () => noteDialog('ders', id + ':' + si_); }
    const la = $('#lejantAc'); if (la) la.onclick = () => { if (!S.ayar.renkli) { S.ayar.renkli = true; saveState(); renderScreen(); return; } const l = $('#lejant'); l.hidden = !l.hidden; };
  };

  // ------------------------------------------------------------ oturum (test/alıştırma/tekrar)
  let practiceSession = null;
  function startSession(o) {
    practiceSession = Object.assign({ i: 0, cevaplar: [], basla: nowMs(), bitti: false }, o);
    practiceSession.sorular = practiceSession.anahtarlar.map(generateQuestion).filter(Boolean);
    if (!practiceSession.sorular.length) { practiceSession = null; toast(t('Bu seçim için soru bulunamadı.')); renderScreen(); return; }
    saveSessionState();
    navigateTo('soru');
  }

  EKRAN.testBasla = function (tur, id) {
    screenStack.pop();
    if (tur === 'bolum') {
      const u = unitById(id);
      // Ders uzunluğuna göre 6/8/10 soru; seviyeler dengeli (temel → tanıma → uygulama → önceki derslerle karışık)
      const n = lessonQuestionCount(u, true), onc = previousLessons(u), d4 = onc.length ? (n >= 10 ? 2 : 1) : 0, kalan = n - d4;
      const kota = { 1: Math.round(kalan * 0.3), 2: Math.round(kalan * 0.4), 3: kalan - Math.round(kalan * 0.3) - Math.round(kalan * 0.4), 4: d4 };
      const sorular = pickByLevel(u, n, kota, onc, false).anahtarlar;
      startSession({ tur: 'bolum', id, kimlik: 'bolum|' + id, baslik: u.ad, anahtarlar: shuffle(sorular), puanli: true });
    }
  };

  EKRAN.sinavGiris = function (id) {
    const u = unitById(id); const il = S.ilerleme[id];
    const n = u.final ? 30 : 15;
    app.innerHTML = `${pageHeader(esc(u.ad))}<main><article class="kart">
      <h2>${u.ikon} ${esc(u.ad)}</h2>
      <p>${t('{0} soru, şu bölümlerden: {1}.', n, u.kapsar.map(k => esc(unitById(k).ad)).join(', '))}</p>
      <p>${t('Geçmek için en az <b>{0}</b>. Geçemezsen zayıf konuları tekrar edip yeniden dene. Sonraki bölümler bu sınavı geçince açılır.', percentString(PASS_RATIO))}</p>
      ${il ? `<p>${t('En iyi sonucun: <b>{0}</b> · {1} deneme', percentString(il.en), il.deneme)}</p>` : ''}
      ${isUnlocked(u) ? '' : `<p class="uyari">${t('🔒 Bu sınav kilitli ama girebilirsin. {0} alırsan açılır ve geçilmiş sayılır.', percentString(PASS_RATIO))}</p>`}
      <button class="btn genis" id="bas">${t('Sınava başla')}</button></article></main>`;
    $('#bas').onclick = () => {
      const havuz = u.kapsar.flatMap(k => questionKeys(unitById(k)));
      // her bölümden dengeli soru
      const parca = Math.max(1, Math.floor(n / u.kapsar.length));
      let sorular = u.kapsar.flatMap(k => sec(questionKeys(unitById(k)), parca, true));
      sorular = unique(sorular.concat(sec(havuz.filter(k => !sorular.includes(k)), n - sorular.length, true))).slice(0, n);
      screenStack.pop();
      const tur = u.final ? 'final' : 'ara';
      const gi = DAILY_STEPS && DAILY_STEPS.ekran === 'sinavGiris' ? DAILY_STEPS.i : null; DAILY_STEPS = null;
      startSession({ tur, id, kimlik: tur + '|' + id, baslik: u.ad, anahtarlar: shuffle(sorular), puanli: true, gunluk: gi });
    };
  };

  function startPractice(id) {
    const u = unitById(id);
    const pl = masteryPlan(u);
    startSession({ tur: 'alistirma', id, kimlik: 'alistirma|' + id, baslik: t('Alıştırma: ') + u.ad, anahtarlar: pl.anahtarlar, puanli: false, sonsuz: true, ustalik: { n: pl.n, sv: pl.sv, ek: 0, karisik: pl.karisik } });
  }
  EKRAN.alistirmaBasla = function (id) { screenStack.pop(); startPractice(id); };

  EKRAN.tekrarBasla = function () {
    screenStack.pop();
    const k = dueItems().sort((a, b) => weakness(b) - weakness(a)).slice(0, 15);
    // sûre soruları için o sûreler yüklü olmalı
    const lazim = unique(k.filter(x => x.startsWith('k:')).map(x => +x.split(':')[1]).filter(n => !SURAH(n)));
    Promise.all(lazim.map(n => loadSurah(n).catch(() => null))).then(() =>
      startSession({ tur: 'tekrar', kimlik: 'tekrar', baslik: t('Günlük tekrar'), anahtarlar: shuffle(k), puanli: true }));
  };

  EKRAN.soru = function () {
    const o = practiceSession; if (!o) return homePage();
    const q = o.sorular[o.i];
    const cevap = o.cevaplar[o.i];
    const ilerleme = Math.round(o.i / o.sorular.length * 100);
    app.innerHTML = `${pageHeader(esc(o.baslik))}
      <div class="ilerleme"><div style="width:${ilerleme}%"></div></div>
      <main>
        <p class="soluk">${o.tur === 'seviye' ? t('Konu {0}/{1}: {2}', o.sv.konu + 1, LEVEL_TOPICS.length, esc(LEVEL_TOPICS[o.sv.konu].ad())) + (o.i === o.sv.bas && !cevap ? ` · <button class="link" id="svGormedim">${t('Bu konuyu hiç görmedim, geç')}</button>` : '') : t('Soru {0} / {1}', o.i + 1, o.sorular.length) + (o.puanli ? '' : t(' · alıştırma'))}${o.ustalik ? ` · <span class="seviye-rozet sv${o.ustalik.sv[q.anahtar] || 2}">${[t('Temel'), t('Tanıma'), t('Uygulama'), t('Karışık')][(o.ustalik.sv[q.anahtar] || 2) - 1]}</span>` : ''}</p>
        ${o.ustalik && o.ustalik.karisik && o.i === 0 ? `<p class="soluk kucukyazi">${t('Bu dersin sorularının hepsini gördün; önceki derslerle karışık sorular geliyor.')}</p>` : ''}
        <article class="kart soru">
          ${(cevap ? q.ustRenkli : q.ust) || ''}
          <h2>${q.soru}</h2>
          <div class="secenekler">${q.secenek.map((s, i) => {
            let sinif = '';
            if (cevap) { if (s === q.dogru) sinif = 'dogru'; else if (s === cevap.secilen) sinif = 'yanlis'; }
            return `<button class="secenek ${sinif}" data-i="${i}" ${cevap ? 'disabled' : ''}>${metin(s)}</button>`;
          }).join('')}</div>
          ${cevap ? `<div class="geribildirim ${cevap.dogru ? 'iyi' : 'kotu'}">
              <b>${cevap.dogru ? t('✓ Doğru!') : t('✗ Yanlış.')}</b> ${cevap.dogru ? '' : t('Doğru cevap: ') + metin(q.dogru)}
              ${q.aciklama ? `<p>${q.aciklama}</p>` : ''}
              ${q.ex ? audioButtons(q.ex) : ''}${q.exSes ? `<div class="sesler"><button class="sesbtn" data-ses="${q.exSes}">${t('▶ Ayeti dinle')}</button></div>` : ''}
            </div>
            ${o.ustalik && masteryStatus(o) ? `<div class="kart ustalik-tamam"><b>${t('✓ Konuyu anladın!')}</b><p class="soluk kucukyazi">${t('İstersen bitir, istersen birkaç soru daha çöz.')}</p>
              <div class="satir sola"><button class="btn" id="ustalikBitir">${t('Bitir')}</button>${o.i + 1 < o.sorular.length ? `<button class="btn ikincil" id="ileri">${t('Devam et ({0} soru)', o.sorular.length - o.i - 1)}</button>` : `<button class="btn ikincil" id="ileri">${t('Yeni sorular ›')}</button>`}</div></div>`
            : `<button class="btn genis" id="ileri">${o.i + 1 < o.sorular.length ? t('Sonraki soru ›') : (o.sonsuz ? (o.ustalik ? t('Yeni sorularla devam ›') : t('Yeni soru seti ›')) : t('Sonucu gör ›'))}</button>`}` : ''}
        </article>
      </main>`;
    const gb = $('[data-goster]'); if (gb) gb.onclick = () => { $('.gizli-kelime').hidden = false; gb.remove(); };
    const svg = $('#svGormedim'); if (svg) svg.onclick = levelNeverSeen;
    if (q.tip === 'dinle' && !cevap && !q._calindi) { q._calindi = true; const sb = $('.dinle-kutu .sesbtn'); setTimeout(() => cal(q.sesUrl, sb), 250); }
    app.querySelectorAll('.secenek').forEach(b => b.onclick = () => {
      const s = q.secenek[+b.dataset.i]; const d = s === q.dogru;
      o.cevaplar[o.i] = { secilen: s, dogru: d };
      updateSrs(q.anahtar, d); if (!d && o.ustalik) masteryWrong(o, q); saveState(); saveSessionState();
      renderScreen();
      const g = $('.geribildirim'); if (g) { glossaryBind(g); g.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
    });
    const ub = $('#ustalikBitir'); if (ub) ub.onclick = () => { const id = o.id; practiceSession = null; saveSessionState(); toast(t('Bârekallah! Konuyu anladın ✓')); screenStack.pop(); renderScreen(); window.scrollTo(0, 0); };
    const ileri = $('#ileri');
    if (ileri) ileri.onclick = () => {
      if (o.tur === 'seviye') return levelNext(o);
      if (o.i + 1 < o.sorular.length) { o.i++; saveSessionState(); renderScreen(); window.scrollTo(0, 0); return; }
      if (o.sonsuz) { practiceSession = null; screenStack.pop(); startPractice(o.id); return; }
      finishPractice();
    };
  };

  function finishPractice() {
    const o = practiceSession; o.bitti = true; saveSessionState();
    if (o.gunluk != null) finishDailyStep(o.gunluk);
    const dogru = o.cevaplar.filter(c => c && c.dogru).length, toplam = o.sorular.length;
    const yuzde = Math.round(dogru / toplam * 100);
    const sure = Math.round((nowMs() - o.basla) / 1000);
    const onceki = [...S.gecmis].reverse().find(h => (o.kimlik && h.kimlik) ? h.kimlik === o.kimlik : h.baslik === o.baslik);
    const kayit = {
      id: nowMs(), tur: o.tur, birim: o.id || null, kimlik: o.kimlik || null, baslik: o.baslik, tarih: nowMs(), dogru, toplam, yuzde, sure,
      yanlislar: o.sorular.filter((q, i) => !(o.cevaplar[i] && o.cevaplar[i].dogru)).map(q => q.anahtar)
    };
    S.gecmis.push(kayit);
    let yeniAcildi = false;
    if (o.id && (o.tur === 'bolum' || o.tur === 'ara' || o.tur === 'final')) {
      const il = S.ilerleme[o.id] || { en: 0, deneme: 0, gecti: false };
      il.deneme++; il.en = Math.max(il.en, yuzde);
      if (yuzde >= PASS_RATIO && !il.gecti) { il.gecti = true; yeniAcildi = true; }
      S.ilerleme[o.id] = il;
    }
    if (o.tur === 'sure') { S.sure = S.sure || {}; const v = S.sure[o.sure] || {}; v.en = Math.max(v.en || 0, yuzde); S.sure[o.sure] = v; }
    updateStreak(); saveState(); scheduleReminder(false);
    screenStack.pop();
    navigateTo('sonuc', kayit.id, onceki ? onceki.yuzde : null, yeniAcildi, o.gunluk != null ? 1 : 0);
  }

  EKRAN.sonuc = function (id, oncekiYuzde, yeniAcildi, gunlukten) {
    const h = S.gecmis.find(x => String(x.id) === String(id)); const o = practiceSession;
    const fark = oncekiYuzde == null ? null : h.yuzde - oncekiYuzde;
    const puanli = h.tur === 'bolum' || h.tur === 'ara' || h.tur === 'final';
    const basarili = h.yuzde >= PASS_RATIO;
    const sonraki = yeniAcildi ? U.find(u => !isPassed(u.id)) : null;
    const yanlisListe = o ? o.sorular.map((q, i) => ({ q, c: o.cevaplar[i] })).filter(x => !(x.c && x.c.dogru)) : [];
    app.innerHTML = `${pageHeader(t('Sonuç'))}<main>
      <article class="kart sonuc ${basarili ? 'iyi' : 'kotu'}">
        <div class="halka buyuk" style="--p:${h.yuzde}"><b>${percentString(h.yuzde)}</b><small>${h.dogru}/${h.toplam}</small></div>
        <h2>${puanli ? (basarili ? t('Tebrikler, geçtin! 🎉') : t('Biraz daha çalışalım 💪')) : t('Bitti!')}</h2>
        <p>${esc(findTitle(h))} · ${durationString(h.sure)}</p>
        ${fark == null ? `<p class="soluk">${t('Bu testi ilk kez çözdün.')}</p>` : `<p class="fark ${fark > 0 ? 'yukari' : fark < 0 ? 'asagi' : ''}">${fark > 0 ? t('▲ İlerleme: +{0}', fark) : fark < 0 ? t('▼ Gerileme: {0}', fark) : t('● Aynı')} ${t('puan (önceki: {0})', percentString(oncekiYuzde))}</p>`}
        ${puanli && !basarili ? `<p>${t('Geçmek için {0} gerekiyor. Dersi ve örnekleri tekrar gözden geçir, alıştırma yap, sonra tekrar dene.', percentString(PASS_RATIO))}</p>` : ''}
        ${sonraki ? `<p class="yesil"><b>${t('Yeni bölüm açıldı:')}</b> ${esc(sonraki.ad)}</p>` : ''}
      </article>
      ${puanli && basarili && yeniAcildi ? encouragementHTML(U.findIndex(u => u.id === h.birim)) : ''}
      ${yanlisListe.length ? `<h2 class="baslik">${t('Yanlışların ({0})', yanlisListe.length)}</h2>` + yanlisListe.map(({ q, c }) => `<article class="kart kucuk">${q.ustRenkli || ''}<p><b>${q.soru}</b></p>
        <p>${t('Senin cevabın: ')}${c ? metin(c.secilen) : '—'}<br>${t('Doğrusu: ')}<b class="yesil">${metin(q.dogru)}</b></p>${q.aciklama ? `<p class="soluk">${q.aciklama}</p>` : ''}</article>`).join('') + `<p class="soluk ortala">${t('Bu sorular tekrar listene eklendi. Yakında yeniden sorulacak.')}</p>` : ''}
      <div class="satir">
        ${puanli && !basarili && h.birim ? `<button class="btn ikincil" data-git="${unitById(h.birim).ara ? 'sinavGiris|' + h.birim : 'ders|' + h.birim}">${t('Tekrar dene')}</button>` : ''}
        ${+gunlukten ? `<button class="btn" id="gunlugeDon">${t('📅 Günlük derse dön ›')}</button>` : sonraki ? `<button class="btn" data-git="${sonraki.ara ? 'sinavGiris|' + sonraki.id : 'ders|' + sonraki.id}">${t('Sonraki bölüm ›')}</button>` : h.kimlik === 'ezber' ? `<button class="btn ikincil" data-git="ezberTest">${t('Yeniden test hazırla')}</button><button class="btn" data-git="ezber">${t('Ezber\'e dön')} ›</button>` : `<button class="btn" data-git="ana">${t('Ana sayfa')}</button>`}
      </div></main>`;
    practiceSession = null;
    const gd = $('#gunlugeDon'); if (gd) gd.onclick = () => { screenStack = [['ana', []], ['gunluk', []]]; renderScreen(); window.scrollTo(0, 0); };
    if (puanli && basarili && yeniAcildi && window.Konfeti) setTimeout(() => window.Konfeti.patlat($('.halka.buyuk'), 60), 150);
  };
  // Bir bölüm/sınav ilk kez geçilince: yapılan işin değerini anlatan bir âyet ya da hadis
  function encouragementHTML(n, baslik) {
    const l = (window.MUJDE && window.MUJDE.buyuk) || []; if (!l.length) return '';
    const m = l[Math.max(0, n) % l.length];
    return `<section class="mujde"><p class="mujde-baslik">${baslik || t('Bir bölümü daha tamamladın. Bârekallah!')}</p>
      <p class="ar" dir="rtl" lang="ar">${m.ar}</p><p class="mujde-metin">“${esc(DIL === 'en' ? m.en : m.tr)}”</p>
      <p class="mujde-kaynak">${m.tur === 'ayet' ? '📖 ' : '🌹 '}${esc(DIL === 'en' ? m.ken : m.ktr)}</p></section>`;
  }

  // Quick test: up to two of the learner's weakest questions, the rest at random
  function quickTestKeys(all) {
    const open = new Set(all), weak = Object.keys(S.srs).filter(k => open.has(k) && (S.srs[k].yanlis || 0) > 0).sort((a, b) => weakness(b) - weakness(a)).slice(0, 2);
    return shuffle([...weak, ...sec(all.filter(k => !weak.includes(k)), 5 - weak.length, false)]);
  }
  EKRAN.testler = function () {
    const acik = unlockedLessons();
    app.innerHTML = `${pageHeader(t('Testler'))}<main>
      <section class="kart test-start"><p>${t('5 soru. Yanlış yaptığın konular önce gelir.')}</p><button class="btn genis" id="hizli">${t('Teste başla')}</button></section>
      <details class="kart test-more" id="testCustom"><summary><b>${t('Kendin seç')}</b><small class="soluk">${t('Bölüm, soru sayısı, zayıf konular')}</small></summary>
      <h2>${t('🔀 Karma test')}</h2><p>${t('Bölümleri ve soru sayısını sen seç.')}</p>
        <div class="secimler">${acik.map(u => `<label><input type="checkbox" value="${u.id}" checked> ${u.ikon} ${esc(u.ad)}</label>`).join('')}</div>
        <div class="satir sola"><label>${t('Soru sayısı:')} <select id="adet"><option>10</option><option selected>20</option><option>30</option><option>50</option></select></label></div>
        <button class="btn ikincil" id="karma">${t('Başla')}</button>
      <h2>${t('🎯 Zayıf konular testi')}</h2><p>${t('En çok yanlış yaptığın 15 soru.')}</p><button class="btn ikincil" id="zayifT">${t('Başla')}</button></details>
      <details class="kart test-more" id="testExams"><summary><b>${t('Ara sınavlar ve final')}</b><small class="soluk">${U.filter(u => u.ara && isPassed(u.id)).length} / ${U.filter(u => u.ara).length}</small></summary>${U.filter(u => u.ara).map(u => `<button class="bolum ${isUnlocked(u) ? '' : 'kilitli'}" data-git="sinavGiris|${u.id}"><span class="ikon">${u.ikon}</span><span class="bad">${esc(u.ad)}</span>${isPassed(u.id) ? `<span class="rozet ok">✓ ${percentString(S.ilerleme[u.id].en)}</span>` : isUnlocked(u) ? '' : '<span class="rozet kilit">🔒</span>'}</button>`).join('')}</details>
      <button class="ders-ince" data-git="gecmis"><span>${IKON.grafik} ${t('Geçmiş ve ilerleme')}</span><b>›</b></button>
      <button class="ders-ince" data-git="gecmis|zayifKonu"><span>${IKON.test} ${t('Zayıf konular')}</span><b>›</b></button>
    </main>`;
    const tum = () => acik.flatMap(questionKeys);
    $('#hizli').onclick = () => startSession({ tur: 'hizli', kimlik: 'hizli', baslik: t('Hızlı test'), anahtarlar: quickTestKeys(tum()), puanli: true });
    $('#karma').onclick = () => {
      const sec_ = [...app.querySelectorAll('.secimler input:checked')].map(i => unitById(i.value));
      if (!sec_.length) return toast(t('En az bir bölüm seç.'));
      const n = +$('#adet').value;
      startSession({ tur: 'karma', kimlik: `karma|-|${sec_.length}|${n}`, baslik: t('Karma test ({0} bölüm, {1} soru)', sec_.length, n), anahtarlar: sec(sec_.flatMap(questionKeys), n, true), puanli: true });
    };
    $('#zayifT').onclick = startWeakReview;
  };
  // En çok yanlış yapılan 15 soru (açık bölümlerden ve sûre testlerinden)
  function startWeakReview() {
    const acik = unlockedLessons();
    const k = Object.keys(S.srs).filter(x => (x.startsWith('k:') || acik.some(u => u.id === x.split(':')[1])) && (S.srs[x].yanlis || 0) > 0).sort((a, b) => weakness(b) - weakness(a)).slice(0, 15);
    if (!k.length) return toast(t('Henüz yanlış yaptığın soru yok. 👏'));
    const lazim = unique(k.filter(x => x.startsWith('k:')).map(x => +x.split(':')[1]).filter(n => !SURAH(n)));
    Promise.all(lazim.map(n => loadSurah(n).catch(() => null))).then(() =>
      startSession({ tur: 'zayif', kimlik: 'zayif', baslik: t('Zayıf konular testi'), anahtarlar: shuffle(k), puanli: true }));
  }

  // Weak topics live as the second tab of the history screen (gecmis|zayifKonu)
  const historyTabs = aktif => `<div class="kuran-sekme iki" role="tablist">${[['hepsi', t('Geçmiş')], ['zayifKonu', t('Zayıf konular')]].map(([k, ad]) => `<button role="tab" aria-selected="${k === aktif}" class="${k === aktif ? 'aktif' : ''}" data-gsekme="${k}">${ad}</button>`).join('')}</div>`;
  const bindHistoryTabs = () => app.querySelectorAll('[data-gsekme]').forEach(b => b.onclick = () => { if (b.classList.contains('aktif')) return; screenStack[screenStack.length - 1] = ['gecmis', [b.dataset.gsekme]]; renderScreen(); window.scrollTo(0, 0); });
  function weakTopicsPage() {
    // kural bazında başarı
    const istat = {};
    for (const [k, s] of Object.entries(S.srs)) {
      const p = k.split(':'); const u = unitById(p[1]); if (!u) continue;
      const ex = p[0] === 'e' ? u.ornek[+p[2]] : null; if (p[0] === 'e' && !ex) continue;
      const ad = ex ? R[ex.k].ad : u.ad;
      const x = istat[ad] = istat[ad] || { d: 0, y: 0 }; x.d += s.dogru || 0; x.y += s.yanlis || 0;
    }
    const satir = Object.entries(istat).map(([ad, x]) => ({ ad, oran: Math.round(x.d / (x.d + x.y) * 100), n: x.d + x.y })).filter(x => x.n > 0).sort((a, b) => a.oran - b.oran);
    app.innerHTML = `${pageHeader(t('Geçmiş ve ilerleme'))}<main>
      ${historyTabs('zayifKonu')}
      ${satir.length ? `<article class="kart"><p class="soluk">${t('Her konuda doğru cevap oranın. En zayıftan en güçlüye doğru sıralı.')}</p>
        ${satir.map(x => `<div class="cubuk"><span>${esc(x.ad)}</span><div class="bar"><div style="width:${x.oran}%" class="${x.oran < 60 ? 'kotu' : x.oran < 80 ? 'orta' : 'iyi'}"></div></div><b>${percentString(x.oran)}</b></div>`).join('')}</article>
        <button class="btn genis" id="zayifBasla">${t('🎯 Zayıf konular testine başla')}</button>` : `<article class="kart"><p>${t('Henüz yeterli veri yok. Biraz test çözünce burada konu konu başarı oranını göreceksin.')}</p></article>`}
    </main>`;
    const zb = $('#zayifBasla'); if (zb) zb.onclick = startWeakReview;
    bindHistoryTabs();
  }

  EKRAN.gecmis = function (filtre = 'hepsi') {
    if (filtre === 'zayifKonu') return weakTopicsPage();
    const turAd = { bolum: t('Bölüm testi'), ara: t('Ara sınav'), final: t('Final'), tekrar: t('Günlük tekrar'), hizli: t('Hızlı test'), karma: t('Karma test'), zayif: t('Zayıf konular testi'), sure: t('Sûreler'), ezber: t('Ezber'), sayfa: t('Sayfa yoklaması') };
    const kayitlar = S.gecmis.filter(h => h.tur !== 'alistirma' && (filtre === 'hepsi' || h.tur === filtre));
    // her testin bir öncekine göre farkı
    const sonYuzde = {};
    const farkli = S.gecmis.filter(h => h.tur !== 'alistirma').map(h => { const anah = h.kimlik || h.baslik; const f = sonYuzde[anah] == null ? null : h.yuzde - sonYuzde[anah]; sonYuzde[anah] = h.yuzde; return Object.assign({ fark: f }, h); });
    const gosterilen = farkli.filter(h => filtre === 'hepsi' || h.tur === filtre).reverse();
    const ort = a => a.length ? Math.round(a.reduce((x, y) => x + y.yuzde, 0) / a.length) : 0;
    const son5 = kayitlar.slice(-5), onceki5 = kayitlar.slice(-10, -5);
    const egilim = onceki5.length ? ort(son5) - ort(onceki5) : null;
    const turler = ['hepsi', ...unique(S.gecmis.map(h => h.tur).filter(x => x !== 'alistirma'))];
    app.innerHTML = `${pageHeader(t('Geçmiş ve ilerleme'))}<main>
      ${historyTabs('hepsi')}
      <div class="cipler">${turler.map(x => `<button class="${x === filtre ? 'aktif' : ''}" data-f="${x}">${x === 'hepsi' ? t('Hepsi') : turAd[x]}</button>`).join('')}</div>
      ${kayitlar.length ? `<article class="kart">
        <div class="istatler"><div><b>${kayitlar.length}</b><small>${t('test')}</small></div><div><b>${percentString(ort(kayitlar))}</b><small>${t('ortalama')}</small></div>
        <div><b>${percentString(Math.max(...kayitlar.map(k => k.yuzde)))}</b><small>${t('en iyi')}</small></div>
        <div><b class="${egilim > 0 ? 'yesil' : egilim < 0 ? 'kirmizi' : ''}">${egilim == null ? '—' : (egilim > 0 ? '▲ +' : egilim < 0 ? '▼ ' : '● ') + egilim}</b><small>${t('son 5 vs önceki 5')}</small></div></div>
        ${chartHTML(kayitlar.slice(-30))}
      </article>
      <div class="tablo">${gosterilen.map(h => `<div class="kayit">
        <div><b>${esc(findTitle(h))}</b><small>${dateString(h.tarih)} · ${durationString(h.sure)}</small></div>
        <div class="sag"><b class="${h.yuzde >= PASS_RATIO ? 'yesil' : h.yuzde < 60 ? 'kirmizi' : ''}">${percentString(h.yuzde)}</b><small>${h.dogru}/${h.toplam}</small>
        ${h.fark == null ? `<small class="soluk">${t('ilk')}</small>` : `<small class="${h.fark > 0 ? 'yesil' : h.fark < 0 ? 'kirmizi' : 'soluk'}">${h.fark > 0 ? '▲ +' + h.fark : h.fark < 0 ? '▼ ' + h.fark : '● 0'}</small>`}</div></div>`).join('')}</div>`
      : `<article class="kart"><p>${t('Henüz kayıtlı test yok. Çözdüğün her test burada tarih, puan ve ilerlemesiyle görünecek.')}</p></article>`}
    </main>`;
    app.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { screenStack[screenStack.length - 1] = ['gecmis', [b.dataset.f]]; renderScreen(); });
    bindHistoryTabs();
  };

  function chartHTML(k) {
    if (k.length < 2) return `<p class="soluk ortala">${t('Grafik için en az 2 test gerekiyor.')}</p>`;
    const W = 320, H = 150, P = 24, n = k.length;
    const x = i => P + i * (W - P - 8) / (n - 1), y = v => H - P - v / 100 * (H - P - 10);
    const yol = k.map((h, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(h.yuzde).toFixed(1)}`).join(' ');
    return `<svg class="grafik" viewBox="0 0 ${W} ${H}" role="img" aria-label="${t('Puan grafiği')}">
      ${[0, 50, 80, 100].map(v => `<line x1="${P}" x2="${W - 8}" y1="${y(v)}" y2="${y(v)}" class="${v === PASS_RATIO ? 'esik' : 'izgara'}"/><text x="${P - 4}" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join('')}
      <path d="${yol}" class="cizgi"/>
      ${k.map((h, i) => `<circle cx="${x(i)}" cy="${y(h.yuzde)}" r="3.5" class="${h.yuzde >= PASS_RATIO ? 'nokta iyi' : 'nokta'}"><title>${esc(findTitle(h))}: ${percentString(h.yuzde)}</title></circle>`).join('')}
    </svg><p class="soluk ortala kucukyazi">${t('Kesikli çizgi: geçme sınırı ({0})', percentString(PASS_RATIO))}</p>`;
  }

  EKRAN.hesap = function (mod = 'giris') {
    const b = B();
    if (!b && window.bulutYukle) {   // hesap sistemi henüz yüklenmedi: şimdi yükle, hazır olunca ekran yenilenir
      window.bulutYukle();
      app.innerHTML = `${pageHeader(t('Hesap'))}<main><p class="soluk">${t('Yükleniyor…')}</p></main>`;
      return;
    }
    if (!b || !b.hazir) {
      app.innerHTML = `${pageHeader(t('Hesap'))}<main><article class="kart"><h2>${t('Hesap sistemi hazırlanıyor')}</h2><p>${t('Bu sürümde hesap sistemi henüz etkin değil. Verilerin bu telefonda saklanıyor; Ayarlar\'dan yedek alabilirsin.')}</p></article></main>`;
      return;
    }
    const k = b.kullanici();
    if (k) {
      app.innerHTML = `${pageHeader(t('Hesabım'))}<main>
        <article class="kart"><h2>👤 ${esc(k.email || k.displayName || t('Hesap'))}</h2>
          <p class="soluk">${sonEsitleme ? t('Son eşitleme: ') + dateString(sonEsitleme) : t('Eşitleme bekleniyor…')}</p>
          <p>${t('İlerlemen, test geçmişin ve açtığın bölümler bu hesapta saklanır. Başka bir telefonda aynı hesapla girersen kaldığın yerden devam edersin.')}</p>
          <button class="btn genis" id="esitle">${t('🔄 Şimdi eşitle')}</button>
          <button class="btn genis ikincil" data-git="sinif">${t('👨‍🏫 Sınıf (hoca–öğrenci)')}</button>
          <button class="btn genis ikincil" id="cikis">${t('Çıkış yap')}</button></article>
        <p class="ortala"><button class="link tehlike-yazi" data-git="hesapSil">${t('Hesabımı sil')}</button></p></main>`;
      $('#esitle').onclick = () => syncCloud(false);
      $('#cikis').onclick = async () => {
        if (!confirm(t('Çıkış yapılsın mı? İlerlemen hesabında kalır; bu telefondan silinir.'))) return;
        if (accountDeleting) { await b.cikis(); toast(t('Çıkış yapıldı')); return homePage(); }   // half-deleted account: this phone may hold the only copy, so keep it
        try { await b.yukle(S, PR.aktif); } catch (e) { if (!confirm(t('Son değişiklikler hesaba yüklenemedi (internet yok). Yine de çıkış yapılsın mı? Yüklenmemiş ilerleme kaybolur.'))) return; }
        await b.cikis(); Object.keys(SB).forEach(k => delete SB[k]); const ayar = S.ayar; S = bos(); S.ayar = ayar; S.hesapUyariKapali = true; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { }
        toast(t('Çıkış yapıldı')); homePage();
      };
      return;
    }
    const kayit = mod === 'kayit';
    app.innerHTML = `${pageHeader(kayit ? t('Hesap aç') : t('Giriş yap'))}<main>
      <div class="sekmeler ic"><button class="${kayit ? '' : 'aktif'}" data-mod="giris">${t('Giriş yap')}</button><button class="${kayit ? 'aktif' : ''}" data-mod="kayit">${t('Hesap aç')}</button></div>
      <article class="kart form">
        ${kayit ? signUpConsentHTML() : ''}
        <button class="btn genis google" id="google"><span class="g">G</span> ${kayit ? t('Google ile hesap aç') : t('Google ile giriş yap')}</button>
        <div class="ayrac"><span>${t('veya e-posta ile')}</span></div>
        <label>${t('E-posta')}<input id="eposta" type="email" autocomplete="email" inputmode="email" placeholder="${t('ornek@mail.com')}"></label>
        <label>${t('Şifre')}<input id="sifre" type="password" autocomplete="${kayit ? 'new-password' : 'current-password'}" placeholder="${kayit ? t('En az 6 karakter') : t('Şifren')}"></label>
        ${kayit ? `<label>${t('Şifre (tekrar)')}<input id="sifre2" type="password" autocomplete="new-password"></label>` : ''}
        <p class="hata" id="hata"></p>
        <button class="btn genis" id="gonder">${kayit ? t('Hesap aç') : t('Giriş yap')}</button>
        ${kayit ? '' : `<button class="link" id="unuttum">${t('Şifremi unuttum')}</button>`}
        <p class="soluk kucukyazi">${t('Giriş yapınca bu telefondaki ilerlemen hesabına eklenir; hiçbir şey kaybolmaz.')}</p>
        ${kayit ? '' : privacyLink()}
      </article></main>`;
    app.querySelectorAll('[data-mod]').forEach(x => x.onclick = () => { screenStack[screenStack.length - 1] = ['hesap', [x.dataset.mod]]; renderScreen(); });
    const hata = m => { $('#hata').textContent = m || ''; };
    const mesgul = (btn, v) => { btn.disabled = v; btn.dataset.yazi = btn.dataset.yazi || btn.textContent; btn.textContent = v ? t('Bekle…') : btn.dataset.yazi; };
    const tamam = () => { toast(t('Giriş yapıldı ✓ Verilerin eşitleniyor')); homePage(); };
    $('#google').onclick = async e => { const g = e.currentTarget; hata(); if (kayit ? !signUpConsentGiven(hata) : !(await confirmGoogleSignIn())) return; mesgul(g, true); try { await b.googleIle(); tamam(); } catch (x) { hata(x.message); mesgul($('#google'), false); } };
    $('#gonder').onclick = async e => {
      hata(); const ep = $('#eposta').value, sf = $('#sifre').value;
      if (!ep || !sf) return hata(t('E-posta ve şifreyi gir.'));
      if (kayit && sf !== $('#sifre2').value) return hata(t('Şifreler aynı değil.'));
      if (kayit && !signUpConsentGiven(hata)) return;
      const btn = e.currentTarget; mesgul(btn, true);
      try { await (kayit ? b.kayit(ep, sf) : b.giris(ep, sf)); tamam(); } catch (x) { hata(x.message); mesgul(btn, false); }
    };
    const u = $('#unuttum'); if (u) u.onclick = async () => {
      const ep = $('#eposta').value; if (!ep) return hata(t('Önce e-posta adresini yaz.'));
      try { await b.sifreSifirla(ep); toast(t('Şifre sıfırlama bağlantısı e-postana gönderildi')); } catch (x) { hata(x.message); }
    };
  };
