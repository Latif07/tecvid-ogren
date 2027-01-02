/* Kur'an Yolum — Kur'an okuma, istatistik, okuma kartı, notlar, ayet ekranı */
/* app.js bölündü: bu dosyalar sırayla yüklenir, aynı genel kapsamı paylaşır (bkz. TODO.md). */
'use strict';
  // Sayfa sayfa okuma (Medine mushafı)
  // ------------------------------------------------------------ Kur'an okuma (karar: claude/toplanti-2026-11-18-kuran-okuma-ve-hocami-bul.md)
  // S.kuran = { hedef: günlük sayfa (0: yok), gun: { 'YYYY-MM-DD': [okunan sayfalar] }, son: { n, a, p }, imler: [{ n, a, renk, t }], gorunum, tema }
  // Görünüm: mushaf (sayfa, kâğıt) · modern (ayet ayet büyük) · meal (ayet + meal). Tema: acik · sepya · gece.
  // Sayfa "okundu" sayılır: "Okudum" denince ya da tam sayfa Sen oku / Dinle bitince (sayfa değişirken). Tek kelime/ayet okumak sayfayı okundu yapmaz. Kaldığın yer: ekrandaki ilk ayet.
  const KAYDIR_ENG = { f: null };
  window.addEventListener('scroll', () => { if (KAYDIR_ENG.f) KAYDIR_ENG.f(); }, { passive: true });
  const READER_THEMES = [['acik', 'Açık'], ['yumusak', 'Yumuşak aydınlık'], ['sepya', 'Saman kâğıdı'], ['gece', 'Karanlık'], ['galaksi', 'Galaksi'], ['gunbatimi', 'Gün batımı'], ['amber', 'Amber gece']];
  // One daily reading goal, chosen by the user: k.goalKind is 'ayet', 'sayfa', 'ruku' or '' (none). The number stays in its old field and the other two fields are 0.
  const READING_GOALS = { ayet: { field: 'ayetHedef', sizes: [5, 10, 20, 50, 100], first: 10 }, sayfa: { field: 'hedef', sizes: [1, 2, 5, 10, 20], first: 5 }, ruku: { field: 'rukuHedef', sizes: [1, 2, 3], first: 1 } };
  function oneReadingGoal(k) {
    if (k.goalKind == null) k.goalKind = k.odevSayfa || (k.hedef && k.hedef !== 5 && !k.rukuHedef) ? 'sayfa' : k.rukuHedef ? 'ruku' : k.ayetHedef ? 'ayet' : k.hedef ? 'sayfa' : '';   // data from before the choice: a goal the user had set wins over the defaults
    for (const [kind, g] of Object.entries(READING_GOALS)) k[g.field] = kind === k.goalKind ? k[g.field] || g.first : 0;
  }
  function setReadingGoal(kind, size) { const k = quranState(); k.goalKind = kind; if (kind) k[READING_GOALS[kind].field] = size || READING_GOALS[kind].first; oneReadingGoal(k); saveState(); scheduleReminder(false); }
  // Today's progress towards the chosen goal; size 0 = no goal (read ayahs are still counted)
  function readingGoal() {
    const k = quranState(), kind = k.goalKind, size = kind ? k[READING_GOALS[kind].field] : 0, done = kind === 'sayfa' ? readerToday() : kind === 'ruku' ? readerRukuToday() : readerAyahToday();
    const text = !size ? t('Bugün {0} ayet', done) : kind === 'sayfa' ? t('Bugün {0}/{1} sayfa', done, size) : kind === 'ruku' ? t('Bugün {0}/{1} rükû\'', done, size) : t('Bugün {0}/{1} ayet', done, size);
    return { kind, size, done, text, percent: size ? Math.min(100, Math.round(done / size * 100)) : 0 };
  }
  function readingGoalDialog() {
    const d = document.createElement('div'), before = document.activeElement; d.className = 'modal-arka goal-dialog';
    const chips = (attr, list, now) => `<div class="ko-secim">${list.map(([v, name]) => `<button class="${v === now ? 'aktif' : ''}" aria-pressed="${v === now}" data-${attr}="${v}">${name}</button>`).join('')}</div>`;
    const draw = () => {
      const g = readingGoal();
      d.innerHTML = `<div class="modal kart" role="dialog" aria-modal="true" aria-label="${t('Günlük okuma hedefi')}"><div class="reciter-head"><h2>${t('Günlük okuma hedefi')}</h2><button class="offline-close" data-close aria-label="${t('Kapat')}">✕</button></div>
        <p class="kucukyazi soluk ko-menu-et">${t('Neyle sayalım?')}</p>${chips('goal-kind', [['ayet', t('Ayet')], ['sayfa', t('Sayfa')], ['ruku', t('Rükû\'')], ['', t('Yok')]], g.kind)}
        ${g.kind ? `<p class="kucukyazi soluk ko-menu-et">${t('Günde kaç tane?')}</p>${chips('goal-size', READING_GOALS[g.kind].sizes.concat(READING_GOALS[g.kind].sizes.includes(g.size) ? [] : g.size).sort((a, b) => a - b).map(n => [n, n]), g.size)}` : ''}
        <button class="btn goal-ok" data-close>${t('Tamam')}</button></div>`;
    };
    const close = () => { d.remove(); document.removeEventListener('keydown', key); renderScreen(); if (before && before.isConnected) before.focus(); }, key = e => { if (e.key === 'Escape') close(); };
    d.onclick = e => {
      if (e.target === d || e.target.closest('[data-close]')) return close();
      const b = e.target.closest('[data-goal-kind], [data-goal-size]'); if (!b) return;
      const byKind = 'goalKind' in b.dataset, v = byKind ? b.dataset.goalKind : b.dataset.goalSize;
      if (byKind) setReadingGoal(v); else setReadingGoal(readingGoal().kind, +v);
      draw(); const again = d.querySelector(`[data-goal-${byKind ? 'kind' : 'size'}="${v}"]`); if (again) again.focus();
    };
    draw(); document.addEventListener('keydown', key); document.body.appendChild(d); d.querySelector('[data-close]').focus();
  }
  const quranState = () => { const k = S.kuran = S.kuran || {}; for (const [a, v] of Object.entries({ hedef: 5, ayetHedef: 10, gorunum: 'mushaf', tema: 'acik' })) if (k[a] == null) k[a] = v; k.gun = k.gun || {}; k.ay = k.ay || {}; k.imler = k.imler || []; oneReadingGoal(k); return k; };
  const readerToday = () => (quranState().gun[isoToday()] || []).length;
  // Ayet bazlı okuma: k.ay = { 'YYYY-MM-DD': ['n:a', ...] } (son 60 gün), k.ayetHedef: günlük ayet hedefi (0: yok). Sayfa hedefi ve hoca ödevi sayfa bazlı kalır.
  const readerAyahToday = () => (quranState().ay[isoToday()] || []).length;
  const readerRukuToday = () => (quranState().ay[isoToday()] || []).filter(r => { const [n, a] = r.split(':').map(Number); return isRukuEnd(n, a); }).length;   // rukus finished today (their last ayah was read)
  function markAyahRead(n, a) {   // true: bugün ilk kez sayıldı
    const k = quranState(), l = k.ay[isoToday()] = k.ay[isoToday()] || [], an = n + ':' + a;
    if (l.includes(an)) return false;
    l.push(an); Object.keys(k.ay).sort().slice(0, -60).forEach(d => delete k.ay[d]); return true;
  }
  function checkAyahGoal() {
    const k = quranState(), g = isoToday();
    if (k.rukuHedef && readerRukuToday() >= k.rukuHedef && k.rukuTamam !== g) { k.rukuTamam = g; toast(t('Bugünkü rükû\' hedefi tamam: {0}. Allah kabul etsin!', k.rukuHedef)); }
    if (k.ayetHedef && readerAyahToday() >= k.ayetHedef && k.ayetTamam !== g) { k.ayetTamam = g; toast(t('Bugünkü ayet hedefi tamam: {0} ayet. Allah kabul etsin!', k.ayetHedef)); if (window.Konfeti) window.Konfeti.patlat($('.ak-ilerleme') || $('.ko-serit') || app, 18); }
  }
  const READER_COLORS = ['altin', 'yesil', 'mavi'];
  let koSure = null, lastReaderRecord = null;
  function markPageRead(p, sessiz) {
    const k = quranState(), g = isoToday(), l = k.gun[g] = k.gun[g] || [];
    if (l.includes(p)) return false;
    l.push(p); Object.keys(k.gun).sort().slice(0, -60).forEach(d => delete k.gun[d]);   // son 60 gün tutulur
    pageAyahs(p).forEach(([n, a]) => markAyahRead(n, a)); checkAyahGoal();
    updateStreak(); saveState();
    if (k.hedef && l.length === k.hedef) { toast(t('Bugünkü hedef tamam: {0} sayfa. Allah kabul etsin!', k.hedef)); if (window.Konfeti) window.Konfeti.patlat($('.ko-serit') || app, 18); }
    else if (!sessiz) toast(t('Sayfa {0} okundu ✓', p));
    scheduleReminder(false);
    return true;
  }
  function saveLastReaderPosition(n, a, p) {
    const k = quranState(); if (k.son && k.son.n === n && k.son.a === a && k.son.p === p) return;
    k.son = { n, a, p, t: nowMs() }; S.sonSayfa = p;
    clearTimeout(lastReaderRecord); lastReaderRecord = setTimeout(saveState, 700);
  }
  const findBookmark = (n, a) => quranState().imler.find(x => x.n === n && x.a === a);
  // Kur'an sekmesinin başı: kaldığın yer, bugünkü hedef, yer imleri
  function readerTopCard() {
    const k = quranState(), son = k.son || (S.sonSayfa ? { p: S.sonSayfa } : null), goal = readingGoal();
    const devam = son
      ? `<button class="ko-devam" data-git="sayfa|${son.p}|${son.n ? son.n + ':' + son.a : ''}"><span class="ko-devam-ikon" aria-hidden="true">📖</span><span class="ko-devam-yazi"><small>${t('Kaldığın yer')}</small><b>${son.n ? `${esc(surahNumberName(son.n))} ${son.a}` : t('Sayfa {0}', son.p)}</b><small>${t('Sayfa {0}', son.p)} · ${t('Cüz {0}', findJuz(...(son.n ? [son.n, son.a] : M.sayfa[son.p - 1] || [1, 1])))}</small></span><span class="ko-devam-ok">${t('Devam et ›')}</span></button>`
      : `<button class="ko-devam" data-git="sayfa|1|1:1"><span class="ko-devam-ikon" aria-hidden="true">📖</span><span class="ko-devam-yazi"><b>${t('Kur\'an okumaya başla')}</b><small>${t('Fâtiha · Sayfa 1')}</small></span><span class="ko-devam-ok">${t('Başla ›')}</span></button>`;
    const konum = son && son.p ? (son.n ? [son.n, son.a] : M.sayfa[son.p - 1]) : null, cuzNo = konum ? findJuz(...konum) : 0, yuz = son && son.p ? Math.round(son.p / 604 * 100) : 0;
    const bn = son && son.n ? [son.n, son.a] : [1, 1];
    return `<section class="kart ko-ust">${devam}
      <div class="ko-ay-hedef"><div class="ko-ay-satir"><span>${goal.text}${goal.size && goal.done >= goal.size ? ' ✓' : ''}</span><button class="link goal-change" data-goal-open>${goal.size ? t('Hedefi değiştir') : t('Hedef koy')}</button></div>${goal.size ? `<div class="ko-ay-bar"><i style="width:${goal.percent}%"></i></div>` : ''}
        ${cuzNo ? `<div class="ko-ay-satir"><span>${t('Cüz {0}/30', cuzNo)}</span><span class="soluk">%${yuz}</span></div><div class="ko-ay-bar cuz"><i style="width:${Math.max(1, yuz)}%"></i></div>` : ''}</div>
      <details class="ko-daha"><summary>${t('Daha fazla')}</summary><div class="ko-ust-alt">
        <button class="ko-imler" data-git="ayetKart|${bn[0]}|${bn[1]}">📖 ${t('Ayet ayet oku')}</button>
        <button class="ko-imler" data-git="kuranIstatistik">📊 ${t('İstatistik')}</button>
        <button class="ko-imler" data-git="ayetAra">${IKON.ara} ${t('Ayet ara')}</button>
        <button class="ko-imler" data-git="notlar">${IKON.yerimi} ${t('Yer imleri ve notlar')}${k.imler.length + notesList().length ? ` <span class="rozet">${k.imler.length + notesList().length}</span>` : ''}</button>
      </div></details></section>`;
  }

  // ------------------------------------------------------------ Okuma istatistikleri (Bugün / Hafta / Tümü)
  EKRAN.kuranIstatistik = function (sekme) {
    sekme = ['bugun', 'hafta', 'tumu'].includes(sekme) ? sekme : 'bugun';
    const k = quranState(), g = isoToday();
    const pzt = new Date(); pzt.setHours(12, 0, 0, 0); pzt.setDate(pzt.getDate() - ((pzt.getDay() + 6) % 7));
    const hafta = [...Array(7)].map((_, i) => { const d = new Date(pzt.getTime() + i * GUN), kk = localDateKey(d); return { kk, ad: d.toLocaleDateString(DIL === 'en' ? 'en-GB' : 'tr-TR', { weekday: 'short' }), ay: (k.ay[kk] || []).length, bugun: kk === g }; });
    const gunler = sekme === 'bugun' ? [g] : sekme === 'hafta' ? hafta.map(x => x.kk) : unique([...Object.keys(k.ay), ...Object.keys(k.gun)]);
    const topla = f => gunler.reduce((x, d) => x + f(d), 0);
    const ayet = topla(d => (k.ay[d] || []).length), sayfa = topla(d => (k.gun[d] || []).length);
    const aktif = gunler.filter(d => (k.ay[d] || []).length || (k.gun[d] || []).length).length, enIyi = gunler.reduce((m, d) => Math.max(m, (k.ay[d] || []).length), 0);
    const son = k.son, konum = son && son.p ? (son.n ? [son.n, son.a] : M.sayfa[son.p - 1]) : null, cuzNo = konum ? findJuz(...konum) : 0, yuz = son && son.p ? Math.round(son.p / 604 * 100) : 0;
    const maks = Math.max(1, k.ayetHedef || 0, ...hafta.map(x => x.ay));
    const kutu = (deger, ad) => `<div class="ist-kutu"><b>${deger}</b><small>${ad}</small></div>`;
    app.innerHTML = `${pageHeader(isChildProfile() ? t('Okuma istatistikleri') : t('İlerleme'))}<main>
      ${progressTabs('kuranIstatistik')}
      <div class="kuran-sekme ic" role="tablist">${[['bugun', t('Bugün')], ['hafta', t('Hafta')], ['tumu', t('Son 60 gün')]].map(([v, ad]) => `<button role="tab" aria-selected="${v === sekme}" class="${v === sekme ? 'aktif' : ''}" data-ist="${v}">${ad}</button>`).join('')}</div>
      <div class="ist-izgara">${kutu(ayet, t('Okunan ayet'))}${kutu(sayfa, t('Okunan sayfa'))}${kutu(aktif, t('Okuduğun gün'))}${kutu(S.seri.gun || 0, t('Seri (gün)'))}${sekme === 'tumu' ? kutu(enIyi, t('Bir günde en çok ayet')) : ''}${k.ayetHedef && sekme === 'bugun' ? kutu(`${readerAyahToday()}/${k.ayetHedef}`, t('Ayet hedefi')) : ''}</div>
      <h2 class="baslik">${t('Bu hafta')}</h2>
      <div class="kart"><div class="ist-hafta">${hafta.map(x => `<div class="ist-gun ${x.bugun ? 'bugun' : ''}"><span class="ist-cubuk"><i style="height:${Math.round(100 * x.ay / maks)}%"></i></span><b>${x.ay}</b><small>${esc(x.ad)}</small></div>`).join('')}</div>
        ${k.ayetHedef ? `<p class="kucukyazi soluk ortala">${t('Günlük ayet hedefi: {0}', k.ayetHedef)}</p>` : ''}</div>
      ${cuzNo ? `<h2 class="baslik">${t('Okuma konumu')}</h2><div class="kart"><div class="ko-ay-satir"><span>${t('Cüz {0}/30', cuzNo)} · ${t('Sayfa {0}/604', son.p)}</span><span class="soluk">%${yuz}</span></div><div class="ko-ay-bar cuz"><i style="width:${Math.max(1, yuz)}%"></i></div></div>` : ''}
      <p class="soluk kucukyazi">${t('Ayetler, sayfayı okudum dediğinde, Sen oku ile bitirdiğinde ve okuma kartında Okudum dediğinde sayılır. Son 60 gün tutulur.')}</p></main>`;
    bindProgressTabs();
    app.querySelectorAll('[data-ist]').forEach(b => b.onclick = () => { screenStack[screenStack.length - 1] = ['kuranIstatistik', [b.dataset.ist]]; renderScreen(); });
  };
  // ------------------------------------------------------------ Okuma kartı: ayet ayet, "Okudum ›" ile ilerle
  // Surah numbers in the order of revelation (standard Cairo ordering); index + 1 = revelation rank
  const REVELATION_ORDER = [96, 68, 73, 74, 1, 111, 81, 87, 92, 89, 93, 94, 103, 100, 108, 102, 107, 109, 105, 113, 114, 112, 53, 80, 97, 91, 85, 95, 106, 101, 75, 104, 77, 50, 90, 86, 54, 38, 7, 72, 36, 25, 35, 19, 20, 56, 26, 27, 28, 17, 10, 11, 12, 15, 6, 37, 31, 34, 39, 40, 41, 42, 43, 44, 45, 46, 51, 88, 18, 16, 71, 14, 21, 23, 32, 52, 67, 69, 70, 78, 79, 82, 84, 30, 29, 83, 2, 8, 3, 33, 60, 4, 99, 57, 47, 13, 55, 76, 65, 98, 59, 24, 22, 63, 58, 49, 66, 64, 61, 62, 48, 5, 9, 110];
  let ayahScreenNoMeal = 0;
  EKRAN.ayetKart = function (n, a) {
    n = Math.min(114, Math.max(1, +n || 1)); const x = SURAH(n);
    if (!x) { app.innerHTML = `${pageHeader(esc(surahNumberName(n)))}<main><p class="soluk">${t('Yükleniyor…')}</p></main>`; loadSurah(n).then(() => { const ek = screenStack[screenStack.length - 1]; if (ek[0] === 'ayetKart' && +ek[1][0] === n) renderScreen(); }).catch(() => surahLoadFailed('ayetKart', n)); return; }
    stopAudio();
    if (ayahScreenNoMeal !== n && !selectedMeals().every(z => mealData(z, n))) {
      app.innerHTML = `${pageHeader(esc(surahNumberName(n)))}<main><p class="soluk">${t('Yükleniyor…')}</p></main>`;
      Promise.all(selectedMeals().map(z => loadMealSource(z, n))).catch(() => { ayahScreenNoMeal = n; }).then(() => { const ek = screenStack[screenStack.length - 1]; if (ek[0] === 'ayetKart' && +ek[1][0] === n) renderScreen(); });
      return;
    }
    const top = x.ayet.length; a = Math.min(top, Math.max(1, +a || 1));
    const k = quranState(), p = findPage(n, a), goal = readingGoal(), r = `${n}:${a}`, okundu = (k.ay[isoToday()] || []).includes(r);
    const OKU = (window.OKUNUS || {})[DIL === 'en' ? 'en' : 'tr'] || {};
    let ofs = 0; const kel = x.ayet[a - 1].split(' ').map((w, wi) => { const ic = pauseLight(wordHTML(r, w, ofs)); ofs += w.length + 1; return `<span class="kelime" data-ses="${wordUrl(r, wi + 1)}">${ic}</span>`; }).join(' ');
    const meal = selectedMeals().map(z => [z, (mealData(z, n) || [])[a - 1]]).filter(z => z[1]);
    const besmele = a === 1 && n !== 1 && n !== 9 ? `<div class="besmele" dir="rtl" lang="ar">${esc(trBasmala() || window.BESMELE || '')}</div>` : '';
    app.innerHTML = `${pageHeader(`${esc(surahNumberName(n))} · ${t('Ayet')} ${a}/${top}`)}<main class="ak-ekran">
      <div class="ak-ilerleme"><span>${goal.text}</span>${goal.size ? `<div class="ko-ay-bar"><i style="width:${goal.percent}%"></i></div>` : ''}</div>
      <div class="ko-ay-bar sure"><i style="width:${Math.round(a / top * 100)}%"></i></div>
      <p class="kucukyazi soluk ortala">${t('Sayfa {0}', p)} · ${t('Cüz {0}', findJuz(n, a))} · ${t('Hizb {0}', findHizb(n, a))}${okundu ? ` · ✓ ${t('bugün okundu')}` : ''}</p>
      <p class="kucukyazi soluk ortala">${(() => { const rk = rukuInSurah(n, a); return rk ? `${t('Rükû\' {0}/{1}', rk.no, rk.of)} · ` : ''; })()}${t('İniş sırası: {0}', REVELATION_ORDER.indexOf(n) + 1)}</p>
      <section class="kart ak-kart">${besmele}<div class="ayet ak-ar" dir="rtl" lang="ar">${kel} <span class="ayet-no">﴿${a.toLocaleString('ar-EG')}﴾</span></div>
        ${OKU[r] ? `<p class="okunus">${esc(OKU[r])}</p>` : ''}${meal.map(([z, m]) => `<p class="ko-meal">${esc(m)}${meal.length > 1 ? ` <small class="soluk">· ${esc(z.ad)}</small>` : ''}</p>`).join('')}</section>
      <div class="ak-dugme"><button class="btn ikincil" id="akOku">▶ ${t('Oku')}</button><button class="btn ikincil ${S.ayar.akTekrar ? 'aktif' : ''}" id="akTekrar" aria-pressed="${!!S.ayar.akTekrar}">${IKON.tekrar} ${t('Tekrar')}</button><button class="btn ikincil" id="akHiz" aria-label="${t('Okuma hızı')}">${S.ayar.hiz || 1}×</button></div><p class="ortala"><button class="link" id="akSayfa">📄 ${t('Sayfada göster')}</button></p></main>
      <div class="ak-alt"><button class="btn ikincil" id="akGeri" aria-label="${t('Önceki ayet')}">‹</button><button class="btn ak-okudum" id="akOkudum">✓ ${t('Ayeti okudum')} ›</button><button class="btn ikincil" id="akIleri" aria-label="${t('Sonraki ayet')}">›</button></div>`;
    const gid = (nn, aa) => { stopAudio(); screenStack[screenStack.length - 1] = ['ayetKart', [nn, aa]]; renderScreen(); window.scrollTo(0, 0); };
    const sonraki = () => { if (a < top) return gid(n, a + 1); if (n < 114) return gid(n + 1, 1); toast(t('Hatmi bitirdin. Allah kabul etsin! 🤲')); };
    $('#akIleri').onclick = sonraki;
    $('#akGeri').onclick = () => { if (a > 1) return gid(n, a - 1); if (n <= 1) return; const c = ayahCount(n - 1); if (c) gid(n - 1, c); else loadSurah(n - 1).then(() => gid(n - 1, ayahCount(n - 1))).catch(() => { }); };
    $('#akSayfa').onclick = () => navigateTo('sayfa', p, r);
    $('#akHiz').onclick = ev => { const L = [0.75, 1, 1.25], v = L[(Math.max(0, L.indexOf(S.ayar.hiz || 1)) + 1) % L.length]; S.ayar.hiz = v; saveState(); ev.currentTarget.textContent = v + '×'; };   // applies from the next play
    const cal_ = () => { const b = $('#akOku'); if (!b) return; cal(ayahUrl(r), b, ayahUrl(r, RECITERS[0].klasor), () => { if (S.ayar.akTekrar && document.body.contains(b)) cal_(); }); };
    $('#akOku').onclick = cal_;
    $('#akTekrar').onclick = ev => { S.ayar.akTekrar = !S.ayar.akTekrar; saveState(); ev.currentTarget.classList.toggle('aktif', !!S.ayar.akTekrar); ev.currentTarget.setAttribute('aria-pressed', String(!!S.ayar.akTekrar)); };
    $('#akOkudum').onclick = () => {
      markAyahRead(n, a); saveLastReaderPosition(n, a, p);
      const gunAy = quranState().ay[isoToday()] || [];
      if (pageAyahs(p).every(([nn, aa]) => gunAy.includes(`${nn}:${aa}`))) markPageRead(p, true);   // sayfanın bütün ayetleri okundu → sayfa da sayılır
      checkAyahGoal(); updateStreak(); saveState(); sonraki();
    };
  };

  // ------------------------------------------------------------ Notlar (yazılı + sesli) ve yer imleriyle birleşik "Notlarım"
  // S.notlar = [{ id, k: 'ayet' | 'ders', y: '2:185' | 'e1:3' (ders no : sayfa), m: metin, ses: sn (0: yok), t: oluşturma, g: güncelleme, sil?: true }]
  // Ses kaydı yalnız bu cihazda (IndexedDB) saklanır; metin hesapla eşitlenir.
  const NOTE_VOICE_SECONDS = 60;
  const NOTE_VOICE = {
    db: null,
    ac() { return this.db || (this.db = new Promise((ok, no) => { try { const r = indexedDB.open('tecvid-notses', 1); r.onupgradeneeded = () => r.result.createObjectStore('s'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); } catch (e) { no(e); } })); },
    async koy(id, blob) { const d = await this.ac(); return new Promise((ok, no) => { const x = d.transaction('s', 'readwrite'); x.objectStore('s').put(blob, id); x.oncomplete = ok; x.onerror = () => no(x.error); }); },
    async al(id) { const d = await this.ac(); return new Promise((ok, no) => { const r = d.transaction('s').objectStore('s').get(id); r.onsuccess = () => ok(r.result || null); r.onerror = () => no(r.error); }); },
    async sil(id) { try { const d = await this.ac(); d.transaction('s', 'readwrite').objectStore('s').delete(id); } catch (e) { } },
  };
  const notesList = () => (S.notlar = S.notlar || []).filter(x => !x.sil);
  const findNote = (k, y) => notesList().find(x => x.k === k && x.y === y);
  const noteLocationName = n => {
    if (n.k === 'ayet') { const [s, a] = n.y.split(':').map(Number); return `${surahNumberName(s)} ${a}`; }
    const [id, i] = n.y.split(':'), u = unitById(id); return u ? `${u.ad} · ${t('{0}. sayfa', (+i || 0) + 1)}` : id;
  };
  function refreshNotes() { const e = screenStack[screenStack.length - 1]; if (e && (e[0] === 'notlar' || e[0] === 'sayfa' || e[0] === 'ders')) renderScreen(); }
  // Not penceresi: yaz, ses kaydet, dinle, kaydet / sil
  function noteDialog(k, y) {
    document.querySelectorAll('.not-pencere').forEach(x => x.remove());
    const var_ = findNote(k, y), n = var_ ? var_ : { id: 'n' + nowMs().toString(36) + Math.random().toString(36).slice(2, 6), k, y, m: '', ses: 0, t: nowMs(), g: nowMs(), yeni: true };
    let kayit = null, yeniSes = null, sesDeg = false, sesSil = false, zamanlayici = null;
    const d = document.createElement('div'); d.className = 'not-pencere'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', t('Not'));
    d.innerHTML = `<div class="not-kutu kart"><div class="not-baslik"><b>${IKON.not} ${esc(noteLocationName(n))}</b><button class="link" id="notKapat" aria-label="${t('Kapat')}">✕</button></div>
      <textarea id="notMetin" rows="5" maxlength="2000" placeholder="${t('Notunu yaz…')}">${esc(n.m)}</textarea>
      <div class="satir sola not-ses"><button class="btn ikincil kucuk" id="notKayit">🎙️ ${t('Ses kaydet')}</button><button class="btn ikincil kucuk" id="notCal" hidden>▶ ${t('Dinle')}</button><button class="link" id="notSesSil" hidden>${t('Sesi sil')}</button><span class="soluk kucukyazi" id="notSure"></span></div>
      <p class="soluk kucukyazi">${t('Ses en çok {0} sn; yalnız bu cihazda saklanır.', NOTE_VOICE_SECONDS)}</p>
      <div class="satir sola"><button class="btn" id="notKaydet">${t('Kaydet')}</button>${var_ ? `<button class="btn ikincil" id="notSil">${t('Sil')}</button>` : ''}</div></div>`;
    document.body.appendChild(d);
    const kapat = () => { try { if (kayit) kayit.stop(); } catch (e) { } clearInterval(zamanlayici); d.remove(); };
    const sesGoster = () => { const var_s = (!sesSil && (yeniSes || (n.ses && !sesSil))); d.querySelector('#notCal').hidden = !var_s; d.querySelector('#notSesSil').hidden = !var_s; };
    sesGoster();
    d.querySelector('#notKapat').onclick = kapat;
    d.addEventListener('click', e => { if (e.target === d) kapat(); });
    d.querySelector('#notKayit').onclick = async ev => {
      const b = ev.currentTarget;
      if (kayit) { kayit.stop(); return; }
      if (!navigator.mediaDevices || !window.MediaRecorder) return toast(t('Bu cihazda ses kaydı desteklenmiyor.'));
      let akis; try { akis = await openScreenMic(true, b); } catch (e) { return toast(t('Mikrofon izni verilmedi. Telefon ayarlarından Kur\'an Yolum için mikrofona izin ver.')); }
      if (!akis) return;
      const parca = [], rec = new MediaRecorder(akis); kayit = rec; const bas = Date.now(); b.textContent = '⏹ ' + t('Durdur');
      rec.ondataavailable = e => { if (e.data.size) parca.push(e.data); };
      rec.onstop = () => { akis.getTracks().forEach(z => z.stop()); clearInterval(zamanlayici); kayit = null; b.textContent = '🎙️ ' + t('Ses kaydet'); d.querySelector('#notSure').textContent = '';
        if (parca.length) { yeniSes = { blob: new Blob(parca, { type: rec.mimeType || 'audio/webm' }), sn: Math.max(1, Math.round((Date.now() - bas) / 1000)) }; sesDeg = true; sesSil = false; sesGoster(); } };
      rec.start(); zamanlayici = setInterval(() => { const sn = Math.round((Date.now() - bas) / 1000); d.querySelector('#notSure').textContent = sn + ' / ' + NOTE_VOICE_SECONDS + ' ' + t('sn'); if (sn >= NOTE_VOICE_SECONDS) rec.stop(); }, 500);
    };
    d.querySelector('#notCal').onclick = async () => {
      try { const blob = yeniSes ? yeniSes.blob : await NOTE_VOICE.al(n.id); if (!blob) return toast(t('Ses bulunamadı.')); stopAudio(); const a = new Audio(URL.createObjectURL(blob)); a.play(); } catch (e) { toast(t('Ses çalınamadı.')); }
    };
    d.querySelector('#notSesSil').onclick = () => { yeniSes = null; sesSil = true; sesDeg = true; sesGoster(); };
    d.querySelector('#notKaydet').onclick = async () => {
      const m = d.querySelector('#notMetin').value.trim();
      if (!m && !yeniSes && !(n.ses && !sesSil)) return toast(t('Boş not kaydedilmez.'));
      n.m = m; n.g = nowMs();
      if (sesDeg) { if (yeniSes) { try { await NOTE_VOICE.koy(n.id, yeniSes.blob); n.ses = yeniSes.sn; } catch (e) { toast(t('Ses kaydedilemedi.')); } } else if (sesSil) { await NOTE_VOICE.sil(n.id); n.ses = 0; } }
      delete n.yeni; if (!var_) (S.notlar = S.notlar || []).push(n);
      saveState(); kapat(); toast(t('Not kaydedildi ✓')); refreshNotes();
    };
    const sl = d.querySelector('#notSil'); if (sl) sl.onclick = () => { n.sil = true; n.g = nowMs(); NOTE_VOICE.sil(n.id); saveState(); kapat(); toast(t('Not silindi')); refreshNotes(); };
    setTimeout(() => { const m = d.querySelector('#notMetin'); if (m) m.focus(); }, 50);
  }
  function goToNote(n) {
    if (n.k === 'ayet') { const [s, a] = n.y.split(':').map(Number); return navigateTo('sayfa', findPage(s, a), n.y); }
    const [id, i] = n.y.split(':'); EKRAN.ders._sayfa = EKRAN.ders._sayfa || {}; EKRAN.ders._sayfa[id] = +i || 0; navigateTo('ders', id);
  }
  EKRAN.notlar = function () {
    const k = quranState(), suz = EKRAN.notlar._suz || 'hepsi', ara = (EKRAN.notlar._ara || '').toLowerCase();
    const eksik = unique([...notesList().filter(x => x.k === 'ayet').map(x => +x.y.split(':')[0]), ...k.imler.map(x => x.n)]).filter(n => !SURAH(n));
    if (eksik.length) { app.innerHTML = `${pageHeader(t('Notlarım'))}<main><p class="soluk">${t('Yükleniyor…')}</p></main>`; Promise.all(eksik.map(loadSurah)).then(() => { if (screenStack[screenStack.length - 1][0] === 'notlar') renderScreen(); }).catch(() => { }); return; }
    const ogeler = [
      ...notesList().map(x => ({ tur: 'not', t: x.g || x.t, x, ad: noteLocationName(x), kur: x.k === 'ayet' })),
      ...k.imler.map(x => ({ tur: 'im', t: x.t || 0, x, ad: `${surahNumberName(x.n)} ${x.a}`, kur: true })),
    ].filter(o => suz === 'hepsi' || (suz === 'notlar' && o.tur === 'not') || (suz === 'imler' && o.tur === 'im') || (suz === 'ders' && o.tur === 'not' && !o.kur))
      .filter(o => !ara || (o.ad + ' ' + (o.x.m || '')).toLowerCase().includes(ara)).sort((a, b) => b.t - a.t);
    const cip = (v, ad) => `<button class="cip ${suz === v ? 'aktif' : ''}" data-not-suz="${v}">${ad}</button>`;
    app.innerHTML = `${pageHeader(t('Notlarım'))}<main>
      <div class="cipler">${cip('hepsi', t('Hepsi'))}${cip('notlar', t('Notlar'))}${cip('imler', t('Yer imleri'))}${cip('ders', t('Ders notları'))}</div>
      <input id="notAra" type="search" class="not-ara" placeholder="${t('Notlarda ara…')}" value="${esc(EKRAN.notlar._ara || '')}">
      ${ogeler.length ? `<div class="bolumler">${ogeler.map(o => o.tur === 'im'
        ? `<div class="ko-im ko-im-${o.x.renk}"><button class="ko-im-git" data-not-im="${o.x.n}:${o.x.a}"><span class="ko-im-nokta" aria-hidden="true"></span><span class="bad"><small>${IKON.yerimi} ${t('Yer imi')} · ${dateString(o.x.t).slice(0, 10)}</small>${esc(o.ad)}</span></button></div>`
        : `<div class="not-oge"><button class="not-git" data-not-git="${o.x.id}"><span class="bad"><small>${IKON.not} ${o.kur ? t('Kur\'an') : t('Ders')} · ${dateString(o.x.g || o.x.t).slice(0, 10)}${o.x.ses ? ' · 🎙️ ' + o.x.ses + ' ' + t('sn') : ''}</small><b>${esc(o.ad)}</b>${o.x.m ? `<span class="not-metin">${esc(o.x.m.length > 140 ? o.x.m.slice(0, 140) + '…' : o.x.m)}</span>` : ''}</span></button>
          <div class="satir sola"><button class="link" data-not-duzenle="${o.x.id}">${t('Düzenle')}</button>${o.x.ses ? `<button class="link" data-not-cal="${o.x.id}">▶ ${t('Dinle')}</button>` : ''}</div></div>`).join('')}</div>`
        : `<p class="soluk">${t('Henüz not ya da yer imi yok. Okurken ayet numarasına dokunup 📝 Not\'u seç; derslerde sayfanın üstündeki 📝 Not düğmesini kullan.')}</p>`}</main>`;
    app.querySelectorAll('[data-not-suz]').forEach(b => b.onclick = () => { EKRAN.notlar._suz = b.dataset.notSuz; renderScreen(); });
    const ai = $('#notAra'); ai.oninput = () => { EKRAN.notlar._ara = ai.value; const c = ai.selectionStart; renderScreen(); const y = $('#notAra'); if (y) { y.focus(); y.setSelectionRange(c, c); } };
    app.querySelectorAll('[data-not-git]').forEach(b => b.onclick = () => goToNote(notesList().find(x => x.id === b.dataset.notGit)));
    app.querySelectorAll('[data-not-duzenle]').forEach(b => b.onclick = () => { const x = notesList().find(z => z.id === b.dataset.notDuzenle); if (x) noteDialog(x.k, x.y); });
    app.querySelectorAll('[data-not-cal]').forEach(b => b.onclick = async () => { try { const blob = await NOTE_VOICE.al(b.dataset.notCal); if (!blob) return toast(t('Ses bulunamadı.')); stopAudio(); new Audio(URL.createObjectURL(blob)).play(); } catch (e) { toast(t('Ses çalınamadı.')); } });
    app.querySelectorAll('[data-not-im]').forEach(b => b.onclick = () => { const [n, a] = b.dataset.notIm.split(':').map(Number); navigateTo('sayfa', findPage(n, a), `${n}:${a}`); });
  };
  EKRAN.yerImleri = function () {
    const k = quranState(), l = k.imler.slice().sort((x, y) => y.t - x.t);
    const eksik = unique(l.map(x => x.n)).filter(n => !SURAH(n));
    if (eksik.length) { app.innerHTML = `${pageHeader(t('Yer imleri'))}<main><p class="soluk">${t('Yükleniyor…')}</p></main>`; Promise.all(eksik.map(loadSurah)).then(() => { if (screenStack[screenStack.length - 1][0] === 'yerImleri') renderScreen(); }).catch(() => { }); return; }
    app.innerHTML = `${pageHeader(t('Yer imleri'))}<main>
      ${l.length ? `<div class="bolumler">${l.map(x => { const y = SURAH(x.n), metin = y ? y.ayet[x.a - 1].split(' ').slice(0, 6).join(' ') : '';
        return `<div class="ko-im ko-im-${x.renk}"><button class="ko-im-git" data-git="sayfa|${findPage(x.n, x.a)}|${x.n}:${x.a}"><span class="ko-im-nokta" aria-hidden="true"></span><span class="bad"><small>${t('Sayfa {0}', findPage(x.n, x.a))} · ${dateString(x.t).slice(0, 10)}</small>${esc(surahNumberName(x.n))} ${x.a}<span class="ar ko-im-ar" dir="rtl" lang="ar">${esc(metin)}…</span></span></button><button class="ko-im-sil" data-im-sil="${x.n}:${x.a}" aria-label="${t('Yer imini sil')}">✕</button></div>`; }).join('')}</div>`
        : `<p class="soluk">${t('Henüz yer imin yok. Okurken ayet numarasına dokun ve 🔖 Yer imi\'ni seç.')}</p>`}</main>`;
    app.querySelectorAll('[data-im-sil]').forEach(b => b.onclick = () => { const [n, a] = b.dataset.imSil.split(':').map(Number); k.imler = k.imler.filter(x => !(x.n === n && x.a === a)); saveState(); renderScreen(); });
  };
  // Okuma ekranı: sayfa sayfa; üç görünüm, üç tema
  // Two lines, so the page number is never cut off by a long surah name
  const readerTitle = (n, p) => `<span class="reader-title">${esc(surahNumberName(n))}</span> <small class="reader-page">${t('Sayfa {0}', p)}</small>`;
  EKRAN.sayfa = function (p, hedef) {
    p = Math.min(604, Math.max(1, +p || 1));
    if (!M.sayfa.length) { app.innerHTML = `${pageHeader(t('Sayfa'))}<main><p class="hata">${t('Sayfa bilgisi yüklenemedi.')}</p></main>`; return; }
    const k = quranState(), gor = k.gorunum, ay = pageAyahs(p), sureler_ = unique(ay.map(r => r[0]));
    const eksik = sureler_.filter(n => !SURAH(n)), mealEksik = gor === 'meal' || gor === 'sadecemeal' || gor === 'kelimemeal' ? sureler_.filter(n => !selectedMeals().every(k => mealData(k, n))) : [];
    const kmEksik = (gor === 'kelime' || gor === 'kelimemeal') && WORD_MEAL_SOURCES.length ? sureler_.filter(n => !wordMealData(n)) : [];
    if (eksik.length || mealEksik.length || kmEksik.length) {
      app.innerHTML = `${pageHeader(t('Sayfa {0}', p))}<main><p class="soluk">${t('Yükleniyor…')}</p></main>`;
      Promise.all([...eksik.map(loadSurah), ...mealEksik.map(n => Promise.all(selectedMeals().map(k => loadMealSource(k, n))).catch(() => null)), ...kmEksik.map(loadWordMeal)]).then(() => { const ek = screenStack[screenStack.length - 1]; if (ek[0] === 'sayfa' && +ek[1][0] === p) renderScreen(); })
        .catch(() => surahLoadFailed('sayfa', p));
      return;
    }
    const [n0, a0] = ay[0];
    // Durak grupları (Talvia incelemesi): vakıf işaretine ya da ayet sonuna kadar olan kelimeler bir grup; gruplar sırayla iki renkte
    let dg = 0; const durakRenk = !!S.ayar.durakGrup;
    const kelimeler = (n, a) => { const r = `${n}:${a}`; let o = 0; const l = SURAH(n).ayet[a - 1].split(' ');
      const km_ = (gor === 'kelime' || gor === 'kelimemeal') && WORD_MEAL_SOURCES.length ? (wordMealData(n) || [])[a - 1] || [] : null;
      const h__ = l.map((w, wi) => { let h_ = `<span class="kelime${durakRenk ? ' dg-' + (dg % 2) : ''}" data-ses="${wordUrl(r, wi + 1)}">${pauseLight(wordHTML(r, w, o))}</span>`; if (km_) h_ = `<span class="kelime-k">${h_}<small class="kelime-an">${esc(km_[wi] || '')}</small></span>`; o += w.length + 1; if (durakRenk && /[\u06D6-\u06DB]/.test(w) && wi < l.length - 1) dg++; return h_; }).join(' ');
      if (durakRenk) dg++; return h__; };
    const noDugme = (n, a) => { const im = findBookmark(n, a); return `<button class="ayet-no ko-no ${im ? 'ko-im-' + im.renk : ''} ${findNote('ayet', n + ':' + a) ? 'ko-not' : ''} ${(quranState().ay[isoToday()] || []).includes(n + ':' + a) ? 'ko-read' : ''}" data-ko-ayet="${n}:${a}" aria-label="${t('{0} {1}. ayet', esc(surahNumberName(n)), a)}">﴿${a.toLocaleString('ar-EG')}﴾</button>${isRukuEnd(n, a) ? `<span class="ko-ruku" role="img" aria-label="${t('Rükû sonu')}">ع</span>` : ''}`; };
    const sureBasi = n => `<div class="sure-baslik" id="sb-${n}"><span class="ar">${esc(SURAH(n).ar)}</span> · ${esc(surahName(SURAH(n)))}</div>${n !== 1 && n !== 9 ? `<div class="ayet besmele" dir="rtl" lang="ar">${esc(trBasmala() || window.BESMELE || '')}</div>` : ''}`;
    let govde = '';
    if (gor === 'resim' && MUSHAF_IMAGE.v) {
      govde = `<img class="ko-resim" src="${esc(MUSHAF_IMAGE.v.url(p))}" alt="${t('Sayfa {0}', p)}">`;
    } else if (gor === 'mushaf') {
      let onceki = null;
      ay.forEach(([n, a]) => {
        if (n !== onceki) { if (onceki !== null) govde += '</div>'; if (a === 1) govde += sureBasi(n); govde += `<div class="ayet ko-mushaf" dir="rtl" lang="ar">`; onceki = n; }
        govde += `<span class="ko-a" data-ayet="${n}:${a}">${kelimeler(n, a)}</span> ${noDugme(n, a)} `;
      });
      govde += '</div>';
    } else {
      ay.forEach(([n, a]) => {
        if (a === 1) govde += sureBasi(n);
        const mealler = gor === 'meal' || gor === 'sadecemeal' || gor === 'kelimemeal' ? selectedMeals().map(k => [k, (mealData(k, n) || [])[a - 1]]).filter(x => x[1]) : [];
        if (gor === 'sadecemeal') { govde += `<div class="ko-ayet ko-a" data-ayet="${n}:${a}"><p class="ko-meal ko-sadece">${noDugme(n, a)} ${mealler.map(([k, m]) => `${esc(m)}${mealler.length > 1 ? ` <small class="soluk">· ${esc(k.ad)}</small>` : ''}`).join('<br>')}</p></div>`; return; }
        govde += `<div class="ko-ayet ko-a" data-ayet="${n}:${a}"><div class="ayet" dir="rtl" lang="ar">${kelimeler(n, a)} ${noDugme(n, a)}</div>${mealler.map(([k, m]) => `<p class="ko-meal"><span class="ko-meal-no">${a}.</span> ${esc(m)}${mealler.length > 1 ? ` <small class="soluk">· ${esc(k.ad)}</small>` : ''}</p>`).join('')}</div>`;
      });
    }
    const goal = readingGoal(), okundu = (k.gun[isoToday()] || []).includes(p);
    const hd = khatmStatus(), hatimSirasi = hd && !hd.bitti && hd.h.sayfa + 1 === p;
    const baslikN = hedef && /^\d+:\d+$/.test(hedef) ? +String(hedef).split(':')[0] : k.son && k.son.p === p && sureler_.includes(k.son.n) ? k.son.n : n0;
    if (!(S.sonSureler || [])[0] || S.sonSureler[0] !== baslikN) { S.sonSureler = [baslikN].concat((S.sonSureler || []).filter(x => x !== baslikN)).slice(0, 6); saveState(); }
    const kokOkuma = isRootScreen();   // Kur'an sekmesinden doğrudan açıldıysa: geri oku yok, Sûreler düğmesi + alt sekme çubuğu
    app.innerHTML = `${pageHeader(readerTitle(baslikN, p), !kokOkuma, `${kokOkuma ? `<button class="hesapbtn ko-ayar-btn" id="koSureler" aria-label="${t('Sûreler')}">📖</button>` : ''}<button class="hesapbtn ko-ayar-btn" id="koGitBtn" aria-label="${t('Git')}">📍</button><button class="hesapbtn ko-ayar-btn" id="koAyar" aria-label="${t('Görünüm')}">Aa</button>`)}
      <div class="ko-serit"><span>${t('Cüz {0}', findJuz(n0, a0))} · ${t('Hizb {0}', findHizb(n0, a0))}</span>${goal.size ? `<span class="ko-serit-bar" aria-hidden="true"><i style="width:${goal.percent}%"></i></span>` : ''}<span>${goal.text}</span></div>
      <main class="oku-ekran tema-${k.tema} gor-${gor}" id="okuEkran">
        <div class="ko-kaydir" id="koKaydir" hidden aria-hidden="true"><i id="koKaydirTut"></i></div>
        <article class="ko-sayfa">${govde}<p class="ko-sayfa-no">${p}</p></article>
        ${gor === 'meal' || gor === 'sadecemeal' ? `<p class="soluk kucukyazi ortala">${DIL === 'en' ? t('Meal: {0} ({1}).', selectedMeals().map(k => k.ad).join(', '), unique(selectedMeals().map(k => k.kaynak)).join(', ')) : t('Meal: {0} ({1}). Meal, ayetin anlamını anlamaya yardım eder; Kur\'an\'ın kendisi Arapça metindir.', selectedMeals().map(k => k.ad).join(', '), unique(selectedMeals().map(k => k.kaynak)).join(', '))}</p>` : ''}
        <details class="ko-yardim"><summary>${t('ℹ️ Bu ekran nasıl kullanılır?')}</summary><ul>
          <li>${t('Kelimeye dokun: kelime kartı açılır. Ayet numarasına dokun: meal, dinle, yer imi, not.')}</li>
          <li>${t('🎙️ Sen oku: sen okudukça okuduğun yer işaretlenir, hatalar gösterilir, sayfa bitince sonraki sayfaya geçilir.')}</li>
          <li>${t('🗣️ Hocadan tekrar: hoca ayeti okur, sen tekrar edersin, sonra sonraki ayete geçilir.')}</li>
          <li>${t('▶ Dinlerken 🔁 ile ayetin kaç kez çalacağını seç; kâriyi değiştirmek için adına dokun.')}</li>
          <li>${t('▶ Dinle: sayfa baştan sona seçili hocayla dinlenir.')}</li></ul></details>
        ${TAKIP_HATA.size ? `<div class="satir ortala"><button class="btn ikincil" id="koHatalar">🔍 ${t('Hatalarımı göster ({0})', TAKIP_HATA.size)}</button></div>` : ''}
        <div class="canli-bar" id="canliBar" hidden>${liveBarHTML(true)}</div>
      </main>
      ${S.ayar.otoKaydir ? `<button class="ko-oto" id="koOto">▶ ${t('Kaydır')}</button>` : ''}
      <div class="ko-alt"><div class="ko-modlar" role="group" aria-label="${t('Okuma biçimi')}"><button class="ko-dinle" id="koTakip">🎙️ ${t('Sen oku')}</button><button class="ko-dinle ko-eko" id="koEko" aria-label="${t('Hocadan sonra tekrar')}" title="${t('Hocadan sonra tekrar')}">🗣️ ${t('Hocadan tekrar')}</button><button class="ko-dinle" id="koDinle">▶ ${t('Dinle')}</button></div><div class="ko-gez"><button class="btn ikincil reader-nav-btn" id="readerNavBtn" aria-expanded="false" aria-label="${t('Menü')}"><span aria-hidden="true">☰</span><small>${t('Menü')}</small></button><button class="btn ikincil ko-ok-btn" data-ko-git="${p - 1}" ${p <= 1 ? 'disabled' : ''} aria-label="${t('Önceki sayfa')}">‹</button>
        <button class="btn ko-ileri ${okundu ? 'okundu' : ''}" id="koOkudum">${okundu ? `✓ ${t('Okundu')} · ${t('Sonraki')}` : `✓ ${t('Okudum')}`} ›</button>
        <button class="btn ikincil ko-ok-btn" id="koIleri" ${p >= 604 ? 'disabled' : ''} aria-label="${t('Sonraki sayfa')}">›</button></div></div>`;
    const git_ = (q, hd_) => { if (q < 1 || q > 604) return; if (LIVE) stopLive(true); screenStack[screenStack.length - 1] = ['sayfa', [q, hd_ || '']]; renderScreen(); if (!EKRAN._scrollHandled) window.scrollTo(0, 0); EKRAN._scrollHandled = false; };
    // Sesli takip (Talvia incelemesi): sayfadaki ayetler sûre sûre canlı takip motoruyla dinlenir; okunan kelimeler işaretlenir,
    // biten ayet "kaldığın yer" olur; sayfa bitince sonraki sayfa açılır ve takip sürer.
    const parcalar = []; ay.forEach(([n, a]) => { const l = parcalar[parcalar.length - 1]; if (l && l.n === n) l.bit = a; else parcalar.push({ n, bas: a, bit: a }); });
    // Ok düğmeleri (‹ ›): ayet ayet ilerle. Okunan yer, takip sürerken canlı motordan, durunca son okunan ayetten alınır.
    let sonOkunan = null, sonOk = 0;
    const ok = { geri: () => okGit(-1), ileri: () => okGit(1) };
    const okGit = d => {
      if (Date.now() - sonOk < 800) return; sonOk = Date.now();   // çift dokunuşta iki mikrofon açılmasın
      const su = LIVE && LIVE.W.length ? [LIVE.n, LIVE.W[Math.min(LIVE.acilan, LIVE.W.length - 1)].a] : (sonOkunan || ay[0]);
      const i = ay.findIndex(x => x[0] === su[0] && x[1] === su[1]), h = ay[i + d];
      if (h) return takip(h[0], h[1]);
      if (d > 0) return git_(p + 1, 'takip');       // sayfanın son ayeti: sonraki sayfada takip sürer
      if (p > 1) return git_(p - 1, 'takip');
      takip(su[0], su[1]);
    };
    // "Hatalarımı göster": bu oturumda bulunan açık hatalar, ayrıntılı raporla
    const hataPaneli = () => {
      const l = [...TAKIP_HATA.values()].sort((x, y) => x.p - y.p || x.n - y.n || x.a - y.a);
      const d = document.createElement('div'); d.className = 'modal-arka';
      d.innerHTML = `<div class="modal kart ko-hatalar" role="dialog" aria-modal="true"><div class="ko-hatalar-ust"><h2>${t('Hatalarım')}</h2>${l.length > 1 ? `<button class="link" data-c="hepsi">${t('Hepsini aç')}</button>` : ''}</div>
        <div class="ko-hatalar-govde">` + (l.length
        ? l.map(h => `<details class="ko-hata" ${l.length === 1 ? 'open' : ''}><summary><b>${esc(surahNumberName(h.n))} · ${t('{0}. ayet', h.a)}</b> <small>(${t('Sayfa {0}', h.p)})</small></summary>${reportHTML(h.n, h.a, h.s)}
            <div class="satir sola">${h.p === p ? `<button class="btn kucuk" data-tekrar="${h.n}:${h.a}">${t('🔁 Bu ayeti tekrar oku')}</button>` : `<button class="btn kucuk ikincil" data-sayfa="${h.p}" data-hedef="${h.n}:${h.a}">${t('{0}. sayfaya git', h.p)}</button>`}</div></details>`).join('')
        : `<p>${t('Açık hata yok. Maşallah!')}</p>`) + `</div><div class="ko-hatalar-alt"><button class="btn ikincil" data-c="temizle">${t('Listeyi temizle')}</button><button class="btn" data-c="kapat">${t('Kapat')}</button></div></div>`;
      document.body.appendChild(d);
      const kapat = () => d.remove();
      d.onclick = e => {
        if (e.target === d) return kapat();
        const c = e.target.closest('[data-c]'); if (c && c.dataset.c === 'hepsi') { const ds = d.querySelectorAll('details.ko-hata'), ac = [...ds].some(x => !x.open); ds.forEach(x => { x.open = ac; }); c.textContent = ac ? t('Hepsini kapat') : t('Hepsini aç'); return; }
        if (c) { if (c.dataset.c === 'temizle') { TAKIP_HATA.clear(); document.querySelectorAll('.kelime.hata-alt').forEach(x => x.classList.remove('hata-alt')); const b = $('#koHatalar'); if (b) b.parentNode.remove(); } return kapat(); }
        const tk = e.target.closest('[data-tekrar]'); if (tk) { kapat(); const [n_, a_] = tk.dataset.tekrar.split(':').map(Number); return takip(n_, a_, true); }
        const sf = e.target.closest('[data-sayfa]'); if (sf) { kapat(); git_(+sf.dataset.sayfa, sf.dataset.hedef); }
      };
    };
    const takip = (n, bas, tek) => {   // tek: read only this one ayah (used to practise a mistake)
      if (LIVE) { stopLive(true); return setTimeout(() => takip(n, bas, tek), 300); }
      const j = parcalar.findIndex(x => x.n === n && bas >= x.bas && bas <= x.bit); if (j < 0) return;
      const pr = parcalar[j];
      resetLiveBar(ok); $('#koTakip').textContent = '⏹ ' + t('Sen oku');
      startLive(n, bas, {
        bit: tek ? bas : pr.bit, gizle: () => false,
        hataKaydet: (a, s) => {   // kesin hata varsa listeye gir; aynı ayet sonradan doğru okunursa listeden çık
          if (!s || !s.kelimeler) return; const k = n + ':' + a;
          if (s.kelimeler.some(w => w.notes.some(z => z.severity === 'jali'))) TAKIP_HATA.set(k, { n, a, p, s }); else TAKIP_HATA.delete(k);
        },
        elBul: a => [...app.querySelectorAll(`.ko-a[data-ayet="${n}:${a}"] .kelime`)],
        ayetBitti: a => { if (a > 0) { EKRAN.sayfa._yoksay = Date.now() + 1500; saveLastReaderPosition(n, a, p); markAyahRead(n, a); checkAyahGoal(); } },
        bitince: C_ => {
          const tb = $('#koTakip'); if (tb) tb.textContent = '🎙️ ' + t('Sen oku');
          const tamam = C_.bitenAyet >= C_.AY.length, elle = !!C_.elleDurdu, sonParca = !parcalar[j + 1];
          if (tek) {   // single ayah practice: stay on this page, offer to read it again, continue from the next ayah, or see the mistakes
            const bar1 = $('#canliBar'); if (!bar1) return; const sonrakiAyet = ay[ay.findIndex(x => x[0] === n && x[1] === bas) + 1];
            bar1.innerHTML = `<div class="canli-sonuc"><p class="canli-baslik">${tamam ? t('{0}. ayet bitti.', bas) : t('Okuma durdu.')}</p>
              <div class="satir sola"><button class="btn" id="koTekYine">🔁 ${t('Bu ayeti yine oku')}</button>${sonrakiAyet ? `<button class="btn ikincil" id="koTekSonraki">${t('Sonraki ayetten devam et ›')}</button>` : ''}</div>
              <div class="satir sola">${TAKIP_HATA.size ? `<button class="btn ikincil" id="koHatalarBar">🔍 ${t('Hatalarımı göster ({0})', TAKIP_HATA.size)}</button>` : ''}<button class="btn ikincil" id="canliKapat">${t('Kapat')}</button></div></div>`;
            $('#koTekYine').onclick = () => takip(n, bas, true); if ($('#koTekSonraki')) $('#koTekSonraki').onclick = () => takip(sonrakiAyet[0], sonrakiAyet[1]);
            if ($('#koHatalarBar')) $('#koHatalarBar').onclick = hataPaneli; $('#canliKapat').onclick = () => { resetLiveBar(); bar1.hidden = true; }; return;
          }
          if (tamam && !sonParca && !elle) return takip(parcalar[j + 1].n, parcalar[j + 1].bas);
          const sayfaBitti = tamam && sonParca;
          if (sayfaBitti) {
            markPageRead(p, true);
            if (hatimSirasi) { advanceKhatm(p); saveState(); }
            if (!elle) {   // the page finished by itself: continue on the next page; a manual stop stays here so the user can review mistakes
              if (p < 604) { toast(t('Sayfa bitti. Sonraki sayfa…')); setTimeout(() => { const ek = screenStack[screenStack.length - 1]; if (ek[0] === 'sayfa' && +ek[1][0] === p) git_(p + 1, 'takip'); }, 1200); }
              else toast(t('Hatmi bitirdin. Allah kabul etsin! 🤲'));
              return;
            }
          }
          // Kullanıcı durdurdu: kaldığı ayetten devam edebilir
          const okunan = C_.AY.filter(y => y.a > 0 && C_.W.some(w => w.a === y.a && C_.W.indexOf(w) < C_.acilan));
          const sonA = okunan.length ? okunan[okunan.length - 1].a : bas;
          const bar = $('#canliBar'); if (!bar) return; sonOkunan = [n, sonA];
          bar.innerHTML = `<div class="canli-sonuc"><p class="canli-baslik">${sayfaBitti ? t('Sayfa tamamlandı. Maşallah!') : t('Okuma durdu. {0} kelime okundu.', C_.acilan)}</p>
            <div class="satir sola"><button class="btn ikincil ko-ok" id="koOkGeri" aria-label="${t('Önceki ayet')}">‹</button>${sayfaBitti && p < 604 ? `<button class="btn" id="koSonrakiSayfa">${t('Sonraki sayfa ›')}</button>` : `<button class="btn" id="koTakipDevam">🎙️ ${t('{0}. ayetten devam et', sonA)}</button>`}<button class="btn ikincil ko-ok" id="koOkIleri" aria-label="${t('Sonraki ayet')}">›</button></div>
            <div class="satir sola">${TAKIP_HATA.size ? `<button class="btn ikincil" id="koHatalarBar">🔍 ${t('Hatalarımı göster ({0})', TAKIP_HATA.size)}</button>` : ''}<button class="btn ikincil" id="canliKapat">${t('Kapat')}</button></div>
            <p class="soluk kucukyazi"><button class="link" id="koTani">${t('🛠 Sorun mu var? Tanı kaydını kopyala')}</button></p></div>`;
          $('#koTani').onclick = () => copyDiagnostics(C_);
          $('#koOkGeri').onclick = ok.geri; $('#koOkIleri').onclick = ok.ileri; if ($('#koHatalarBar')) $('#koHatalarBar').onclick = hataPaneli;
          if ($('#koTakipDevam')) $('#koTakipDevam').onclick = () => takip(n, sonA);
          if ($('#koSonrakiSayfa')) $('#koSonrakiSayfa').onclick = () => git_(p + 1);
          $('#canliKapat').onclick = () => { resetLiveBar(); bar.hidden = true; };
        },
      });
    };
    if ($('#koHatalar')) $('#koHatalar').onclick = hataPaneli;
    $('#koTakip').onclick = () => {
      if (gor === 'sadecemeal' || gor === 'resim') return toast(t('Sen oku için Arapça metin görünür olmalı.'));
      if (LIVE) return stopLive(false, true);
      if (koSure) $('#koDinle').click();
      const son_ = k.son && k.son.p === p && parcalar.some(x => x.n === k.son.n && k.son.a >= x.bas && k.son.a <= x.bit) ? k.son : null;
      takip(son_ ? son_.n : parcalar[0].n, son_ ? son_.a : parcalar[0].bas);
    };
    if (hedef === 'takip') setTimeout(() => { const ek = screenStack[screenStack.length - 1]; if (ek[0] === 'sayfa' && +ek[1][0] === p && !LIVE) takip(parcalar[0].n, parcalar[0].bas); }, 400);
    app.querySelectorAll('[data-ko-git]').forEach(b => b.onclick = () => git_(+b.dataset.koGit));
    // ›: yalnız sonraki sayfaya geç (okundu sayılmaz); ✓ Okudum: sayfayı okundu say ve sonrakine geç
    $('#koIleri').onclick = () => { if (p < 604) git_(p + 1); };
    $('#koOkudum').onclick = () => {
      markPageRead(p, true);
      if (hatimSirasi) { advanceKhatm(p); saveState(); if (p >= 604) { toast(t('Hatmi bitirdin. Allah kabul etsin! 🤲')); renderScreen(); return; } }
      if (p < 604) git_(p + 1); else renderScreen();
    };
    $('#readerNavBtn').onclick = () => setReaderNav(!app.querySelector('.alt-menu'));
    $('#koGitBtn').onclick = () => goToDialog((q, h) => git_(q, h));
    { const sb = $('#koSureler'); if (sb) sb.onclick = () => { screenStack = [['sureler', []]]; renderScreen(); window.scrollTo(0, 0); }; }
    // Otomatik kaydırma (Aa menüsünden hız seçilince ▶ Kaydır düğmesi çıkar)
    const otoBtn = $('#koOto');
    if (otoBtn) {
      const px = [0, 25, 50, 90][S.ayar.otoKaydir] || 0; let zm = null, birikim = 0;
      const dur = () => { clearInterval(zm); zm = null; if (document.body.contains(otoBtn)) otoBtn.textContent = '▶ ' + t('Kaydır'); };
      const basla = () => {
        if (zm) return; otoBtn.textContent = '⏸ ' + t('Duraklat'); let son = performance.now();
        zm = setInterval(() => {
          if (!document.body.contains(otoBtn) || screenStack[screenStack.length - 1][0] !== 'sayfa') return dur();
          const n_ = performance.now(); birikim += px * (n_ - son) / 1000; son = n_;
          if (birikim >= 1) { const dy = Math.floor(birikim); birikim -= dy; window.scrollBy(0, dy); }
          if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) { dur(); toast(t('Sayfa sonu')); }
        }, 50);
      };
      otoBtn.onclick = () => zm ? dur() : basla();
      document.removeEventListener('touchstart', EKRAN.sayfa._otoDur); EKRAN.sayfa._otoDur = dur; document.addEventListener('touchstart', dur, { passive: true });
    }
    // A page counts as read only when the reader turns the page (✓ Okudum, or a full Sen oku / Dinle run); staying on it or reading single words/ayahs never marks it
    clearTimeout(EKRAN.sayfa._zaman);
    clearTimeout(EKRAN.sayfa._kz);
    // Kaldığın yer: ekranın üst kısmındaki ilk ayet
    const ayetEller = [...app.querySelectorAll('.ko-a')];
    const yerBul = () => { if (!ayetEller[0] || !document.body.contains(ayetEller[0])) return; if (Date.now() < (EKRAN.sayfa._yoksay || 0)) return;   // a timer left over from the previous page must not save that page's position
     const ust_ = 110; let sec = ayetEller[0]; for (const el of ayetEller) { const r = el.getBoundingClientRect(); if (r.bottom > ust_) { sec = el; break; } } if (sec) { const [n, a] = sec.dataset.ayet.split(':').map(Number); saveLastReaderPosition(n, a, p); const h1 = $('.ust h1'); if (h1) h1.innerHTML = readerTitle(n, p); } };
    window.removeEventListener('scroll', EKRAN.sayfa._kaydir); EKRAN.sayfa._kaydir = () => { if (screenStack[screenStack.length - 1][0] !== 'sayfa') return window.removeEventListener('scroll', EKRAN.sayfa._kaydir); clearTimeout(EKRAN.sayfa._kz); EKRAN.sayfa._kz = setTimeout(yerBul, 250); };
    window.addEventListener('scroll', EKRAN.sayfa._kaydir, { passive: true });
    EKRAN.sayfa._yoksay = 0;
    if (hedef && hedef !== 'takip') { const el = app.querySelector(`.ko-a[data-ayet="${hedef}"]`); if (el) { EKRAN._scrollHandled = true; EKRAN.sayfa._yoksay = Date.now() + 2500; const kaydir = () => { if (!document.body.contains(el)) return; const [hn, ha] = String(hedef).split(':').map(Number); const hd = ha === 1 && document.getElementById('sb-' + hn) || el; window.scrollTo(0, Math.max(0, hd.getBoundingClientRect().top + scrollY - 128)); };
      kaydir(); setTimeout(() => { kaydir(); el.classList.add('ko-vurgu'); setTimeout(() => el.classList.remove('ko-vurgu'), 2200); }, 60); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => setTimeout(kaydir, 50)); setTimeout(kaydir, 500); const [n, a] = String(hedef).split(':').map(Number); saveLastReaderPosition(n, a, p); } }
    else if (hedef === 'takip') saveLastReaderPosition(n0, a0, p);
    else if (k.son && k.son.p === p && k.son.n) { const el = app.querySelector(`.ko-a[data-ayet="${k.son.n}:${k.son.a}"]`); if (el && (k.son.n !== n0 || k.son.a !== a0)) { EKRAN._scrollHandled = true; EKRAN.sayfa._yoksay = Date.now() + 1000; const y = el.getBoundingClientRect().top + scrollY - 120; window.scrollTo(0, Math.max(0, y)); setTimeout(() => { const y2 = el.getBoundingClientRect().top + scrollY - 120; window.scrollTo(0, Math.max(0, y2)); }, 30); } }
    else saveLastReaderPosition(n0, a0, p);
    // Kaydırarak sayfa çevirme (mushaf gibi: sağa kaydır → sonraki sayfa)
    const ekran = $('#okuEkran'); let dx0 = null, dy0 = null;
    // Continuous reading: a long upward pull at the very end of the page turns to the next page, a long downward pull at the very top to the previous one
    const atBottom = () => window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    let pullEnd = false, pullTop = false;
    if (p < 604) ekran.insertAdjacentHTML('beforeend', `<p class="ko-devam-ipucu soluk kucukyazi" aria-hidden="true">${t('Sonraki sayfa için yukarı çek ↑')}</p>`);
    ekran.addEventListener('touchstart', e => { const t_ = e.touches[0]; dx0 = t_.clientX; dy0 = t_.clientY; pullEnd = atBottom(); pullTop = window.scrollY <= 0; }, { passive: true });
    ekran.addEventListener('touchend', e => { if (dx0 === null) return; const t_ = e.changedTouches[0], dx = t_.clientX - dx0, dy = t_.clientY - dy0; dx0 = null; if (Math.abs(dx) > 80 && Math.abs(dy) < 60) git_(dx > 0 ? p + 1 : p - 1); else if (Math.abs(dy) > 110 && Math.abs(dx) < 60) { if (dy < 0 && pullEnd && atBottom()) git_(p + 1); else if (dy > 0 && pullTop && window.scrollY <= 0 && p > 1) git_(p - 1); } }, { passive: true });
    // Tab bar: swiping back up the text (finger moves down) shows it, reading on hides it; mouse wheel does the same
    let navY = null;
    ekran.addEventListener('touchstart', e => { navY = e.touches[0].clientY; }, { passive: true });
    ekran.addEventListener('touchmove', e => { if (navY === null) return; const d = e.touches[0].clientY - navY; if (Math.abs(d) > 40) { setReaderNav(d > 0); navY = e.touches[0].clientY; } }, { passive: true });
    ekran.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > 10) setReaderNav(e.deltaY < 0); }, { passive: true });
    // Continue listening: the previous page finished and moved here
    if (EKRAN.sayfa._dinleDevam) { EKRAN.sayfa._dinleDevam = false; setTimeout(() => { const d_ = $('#koDinle'); if (d_ && !koSure) d_.click(); else { EKRAN.sayfa._eko = false; EKRAN.sayfa._repeat = null; } }, 500); }   // left meanwhile: the next listen starts with its own settings
    // Sayfayı dinle: sayfadaki ayetler sırayla
    // Sayfayı dinle: mini oynatıcı (önceki / duraklat / sonraki ayet, hız, ilerleme) ve tam ekran görünümü
    $('#koEko').onclick = () => { if (koSure) return koSure.dur(); EKRAN.sayfa._eko = true; $('#koDinle').click(); };
    $('#koDinle').onclick = ev => {
      const btn = ev.currentTarget;
      if (koSure) { koSure.dur(); return; }
      const is = { iptal: false, j: -1, au: null, duraklat: false, eko: !!EKRAN.sayfa._eko, bekle: null, repeat: EKRAN.sayfa._repeat == null ? (S.ayar.ayahRepeat || 1) : EKRAN.sayfa._repeat, round: 1, waiting: false, pending: null }; EKRAN.sayfa._eko = false; EKRAN.sayfa._repeat = null; koSure = is; btn.textContent = '⏹ ' + t('Durdur');
      const temizle = () => app.querySelectorAll('.ko-a.calan').forEach(x => x.classList.remove('calan'));
      const bitir = () => { is.iptal = true; if (is.izle) is.izle.stop(); if (is.vad) { is.vad.close(); is.vad = null; } clearInterval(is.iz); LockControls.clear(); if (koSure === is) koSure = null; if (document.body.contains(btn)) btn.textContent = '▶ ' + t('Dinle'); temizle(); document.querySelectorAll('#koMini, .reciter-sheet').forEach(x => x.remove()); };
      // Cuts off whatever is running (sound, silence after an ayah, "your turn"), so another ayah or reciter can start cleanly
      const cut = () => { clearTimeout(is.bekle); clearInterval(is.echoTimer); if (is.izle) { is.izle.stop(); is.izle = null; } is.waiting = false; is.pending = null; app.querySelectorAll('.ko-a.sira-sende').forEach(x => x.classList.remove('sira-sende')); if (is.au) is.au.onended = null; stopAudio(); is.duraklat = false; };
      const jump = j => { cut(); is.round = 1; oynat(Math.max(0, j)); };
      // After an ayah: goes on now, or, when paused meanwhile, once play is pressed
      const proceed = f => { if (is.iptal) return; if (is.duraklat) is.pending = f; else f(); };
      const nextStep = j => { if (is.repeat === 0 || is.round < is.repeat) { is.round++; oynat(j, true); } else { is.round = 1; oynat(j + 1); } };
      is.dur = () => { is.iptal = true; cut(); bitir(); };
      const REPEATS = [1, 3, 5, 10, 0];   // 0: until the listener moves on
      const HIZLAR = [0.75, 1, 1.25, 1.5, 2];
      const mini = () => {
        let m = document.getElementById('koMini');
        if (!m) {
          m = document.createElement('div'); m.id = 'koMini'; m.className = 'ko-mini'; m.setAttribute('role', 'region'); m.setAttribute('aria-label', t('Oynatıcı'));
          m.innerHTML = `<button class="ko-mini-kucult" id="koMiniKucult" aria-label="${t('Küçült')}">⌄</button>
            <div class="ko-mini-tam"><p class="ayet" dir="rtl" lang="ar" id="koMiniAr"></p><p class="ko-meal" id="koMiniMeal"></p><p class="ko-mini-yer" id="koMiniYer2"></p></div>
            <div class="ko-mini-ust"><button class="ko-mini-ad" id="koMiniReciter" aria-label="${t('Kâri değiştir')}"><b id="koMiniYer"></b><small><span id="koMiniKari"></span> ▾</small></button>
              <button id="koMiniGeri" aria-label="${t('Önceki ayet')}">⏮</button><button id="koMiniOyna" aria-label="${t('Duraklat')}">⏸</button><button id="koMiniIleri" aria-label="${t('Sonraki ayet')}">⏭</button><button id="koMiniTam" aria-label="${t('Büyüt')}">⤢</button><button id="koMiniKapat" aria-label="${t('Kapat')}">✕</button></div>
            <div class="ko-mini-bar"><i id="koMiniBar"></i></div>
            <div class="ko-mini-hiz"><button id="koMiniRepeat" class="ko-mini-eko"></button><button id="koMiniEko" class="ko-mini-eko" aria-pressed="false"></button><button id="koMiniMik" class="ko-mini-eko" aria-pressed="false"></button><span class="ko-mini-speed"><button id="koMiniEksi" aria-label="${t('Yavaşlat')}">−</button><span id="koMiniHiz"></span><button id="koMiniArti" aria-label="${t('Hızlandır')}">+</button></span></div>`;
          document.body.appendChild(m);
          m.querySelector('#koMiniKapat').onclick = () => is.dur();
          m.querySelector('#koMiniTam').onclick = () => m.classList.add('tam');
          m.querySelector('#koMiniKucult').onclick = () => m.classList.remove('tam');
          is.drawPlay = () => { const b = m.querySelector('#koMiniOyna'); b.textContent = is.duraklat ? '▶' : '⏸'; b.setAttribute('aria-label', is.duraklat ? t('Oynat') : t('Duraklat')); };
          const setPaused = is.setPaused = on => {
            if (!is.au || is.duraklat === on) return; is.duraklat = on;
            if (on) is.au.pause(); else if (is.pending) { const f = is.pending; is.pending = null; f(); } else if (!is.waiting) is.au.play().catch(() => { });
            is.drawPlay(); LockControls.state(on);
          };
          m.querySelector('#koMiniOyna').onclick = () => setPaused(!is.duraklat);
          is.drawRepeat = () => { const b = m.querySelector('#koMiniRepeat'), on = is.repeat !== 1; b.textContent = '🔁 ' + (is.repeat === 0 ? '∞' : on ? `${Math.min(is.round, is.repeat)}/${is.repeat}` : '1×'); b.classList.toggle('aktif', on); b.setAttribute('aria-label', is.repeat === 0 ? t('Ayet tekrarı: durdurana kadar') : t('Ayet tekrarı: {0} kez', is.repeat)); };
          m.querySelector('#koMiniRepeat').onclick = () => {
            is.repeat = REPEATS[(REPEATS.indexOf(is.repeat) + 1) % REPEATS.length]; is.round = 1; is.drawRepeat();
            S.ayar.ayahRepeat = is.repeat || 1; saveState();   // "until I move on" is only for now: next time it would look stuck
          };
          m.querySelector('#koMiniReciter').onclick = () => {
            const was = is.duraklat; setPaused(true);
            reciterSheet(picked => { if (is.iptal) return; if (!picked) return setPaused(was); const r = is.round; cut(); is.round = r; oynat(is.j, true); });
          };
          m.querySelector('#koMiniIleri').onclick = () => jump(is.j + 1);
          m.querySelector('#koMiniGeri').onclick = () => jump(is.j - 1);
          const hizDeg = d => { const h = S.ayar.hiz || 1, i = Math.min(HIZLAR.length - 1, Math.max(0, HIZLAR.indexOf(h) < 0 ? 1 : HIZLAR.indexOf(h)) + d); S.ayar.hiz = HIZLAR[i]; saveState(); if (is.au) is.au.playbackRate = HIZLAR[i]; m.querySelector('#koMiniHiz').textContent = HIZLAR[i] + '×'; };
          m.querySelector('#koMiniEksi').onclick = () => hizDeg(-1); m.querySelector('#koMiniArti').onclick = () => hizDeg(1);
          m.querySelector('#koMiniHiz').textContent = (S.ayar.hiz || 1) + '×';
          // Echo mode: the reciter reads the ayah, then it is silent while you repeat it, then the next ayah (button: on/off; long wait: 1× / 1.5× / 2× of the ayah length)
          const ekoCiz = () => { const b = m.querySelector('#koMiniEko'); b.textContent = is.eko ? `🗣️ ${t('Hocadan tekrar')} ✓ ${S.ayar.ekoBekle || 1.5}×` : `🗣️ ${t('Hocadan tekrar')}`; b.setAttribute('aria-pressed', is.eko ? 'true' : 'false'); b.classList.toggle('aktif', is.eko); };
          const mikCiz = () => { const b = m.querySelector('#koMiniMik'); b.hidden = !is.eko; b.textContent = S.ayar.ekoMik ? `🎙️ ${t('Sesimi algıla: açık')}` : `🎙️ ${t('Sesimi algıla: kapalı')}`; b.setAttribute('aria-pressed', S.ayar.ekoMik ? 'true' : 'false'); b.classList.toggle('aktif', !!S.ayar.ekoMik); };
          is.ekoCiz = () => { ekoCiz(); mikCiz(); }; ekoCiz(); mikCiz();
          m.querySelector('#koMiniMik').onclick = async () => { if (S.ayar.ekoMik) { S.ayar.ekoMik = false; if (is.vad) { is.vad.close(); is.vad = null; } } else { try { is.vad = await echoVadOpen(); S.ayar.ekoMik = true; } catch (e) { toast(t('Mikrofon izni verilmedi. Telefon ayarlarından Kur\'an Yolum için mikrofona izin ver.')); } } saveState(); mikCiz(); };
          m.querySelector('#koMiniEko').onclick = () => { if (!is.eko) is.eko = true; else { const l = [1, 1.5, 2], i = l.indexOf(S.ayar.ekoBekle || 1.5); if (i === l.length - 1) is.eko = false; else S.ayar.ekoBekle = l[i + 1]; saveState(); } ekoCiz(); mikCiz(); };
          is.iz = setInterval(() => {
            if (is.iptal) return;
            if (!document.body.contains(btn)) return is.dur();   // başka ekrana geçildi
            const au = is.au, b = document.getElementById('koMiniBar'); if (au && b && au.duration) b.style.width = Math.min(100, au.currentTime / au.duration * 100) + '%';
          }, 250);
        }
        return m;
      };
      const oynat = (j, again) => {   // again: same ayah once more (repeat, new reciter), so the page does not jump
        if (is.iptal || !document.body.contains(btn)) return bitir();
        temizle();
        if (j >= ay.length) {   // end of the page: the whole page was listened to; continue with the next page
          const devam = p < 604 && !is.iptal; bitir(); markPageRead(p, true);
          if (devam) { EKRAN.sayfa._dinleDevam = true; EKRAN.sayfa._eko = is.eko; EKRAN.sayfa._repeat = is.repeat; git_(p + 1); } else if (p >= 604) toast(t('Mushafın sonuna geldin. Allah kabul etsin! 🤲'));
          return;
        }
        if (j < 0) j = 0;
        is.j = j; const [n, a] = ay[j], el = app.querySelector(`.ko-a[data-ayet="${n}:${a}"]`); if (el) { el.classList.add('calan'); if (!again) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
        is.waiting = false; const m = mini(); is.drawPlay(); is.drawRepeat(); m.querySelector('#koMiniKari').textContent = currentReciter().ad; m.querySelector('#koMiniYer').textContent = `${surahNumberName(n)} · ${t('{0}. ayet', a)}`; m.querySelector('#koMiniYer2').textContent = `${surahNumberName(n)} ${n}:${a}`;
        const y = SURAH(n); m.querySelector('#koMiniAr').textContent = y ? y.ayet[a - 1] : '';
        m.querySelector('#koMiniMeal').textContent = selectedMeals().map(z => (mealData(z, n) || [])[a - 1]).filter(Boolean).join(' ');
        const bar = m.querySelector('#koMiniBar'); if (bar) bar.style.width = '0%';
        const au = new Audio(audioSource(ayahUrl(`${n}:${a}`))); ses = au; is.au = au; au.playbackRate = S.ayar.hiz || 1;
        LockControls.track(au, { title: `${surahNumberName(n)} · ${t('{0}. ayet', a)}`, paused: () => is.duraklat, pause: () => is.setPaused(true), play: () => is.setPaused(false), next: () => jump(is.j + 1), prev: () => jump(is.j - 1) });
        au.onended = () => {
          is.waiting = true;
          if (!is.eko) { is.bekle = setTimeout(() => proceed(() => nextStep(j)), 300); return; }
          // echo mode: stay silent for a while (the ayah's own length × factor) so the user can repeat it, with a visible countdown
          const ms = Math.max(2000, Math.round((au.duration || 4) * 1000 / (S.ayar.hiz || 1) * (S.ayar.ekoBekle || 1.5))), t0 = Date.now(), mm = document.getElementById('koMini'), kari = mm && mm.querySelector('#koMiniKari'), bar2 = mm && mm.querySelector('#koMiniBar');
          if (kari) kari.textContent = `🎙️ ${t('Şimdi sen oku…')}`; if (el) el.classList.add('sira-sende');
          const iz = is.echoTimer = setInterval(() => { if (is.iptal) return clearInterval(iz); if (bar2) bar2.style.width = Math.max(0, 100 - (Date.now() - t0) / ms * 100) + '%'; }, 200);
          const ileri = () => { if (is.iptal || is.au !== au || !is.waiting) return; is.waiting = false; clearInterval(iz); clearTimeout(is.bekle); if (is.izle) is.izle.stop(); if (el) el.classList.remove('sira-sende'); if (kari) kari.textContent = currentReciter().ad; proceed(() => nextStep(j)); };
          // timer fallback: never cut the user off while they are still speaking (detector mode extends the wait up to 2×)
          const bekleBit = () => { if (is.izle && is.izle.konusuyor() && Date.now() - t0 < ms * 2) { is.bekle = setTimeout(bekleBit, 300); return; } ileri(); };
          is.bekle = setTimeout(bekleBit, ms);
          if (S.ayar.ekoMik) (async () => { try { if (!is.vad) is.vad = await echoVadOpen(); if (is.iptal) return is.vad.close(); if (!is.waiting || is.au !== au) return; is.izle = echoVadWatch(is.vad, () => { if (!is.iptal) setTimeout(ileri, 250); }); } catch (e) { S.ayar.ekoMik = false; saveState(); if (is.ekoCiz) is.ekoCiz(); } })();
        }; au.onerror = () => { if (is.au !== au || is.iptal) return; is.dur(); toast(t('Ses çalınamadı. İnternet bağlantını kontrol et.')); };
        au.play().catch(e => { if (is.au === au && !is.duraklat && !(e && e.name === 'AbortError')) is.dur(); });   // paused or replaced while still loading is not a failure
      };
      stopAudio();
      // started from a chosen ayah (ayah card: "Buradan tekrarla" / "Buradan dinle"): begin there instead of the page start
      const bas_ = EKRAN.sayfa._basla; EKRAN.sayfa._basla = null; const j0 = bas_ ? ay.findIndex(z => z[0] === bas_[0] && z[1] === bas_[1]) : 0;
      oynat(Math.max(0, j0));
    };
    // Ayet numarasına ya da kelimeye dokununca alt kart (kuran-sheet.js): kelime kartı, meal, dinle, yer imi, not
    const sheetOptions = (n, a, w) => ({ n, a, w, ay, p,
      takip: (n_, a_) => { if (koSure) $('#koDinle').click(); takip(n_, a_); },
      buradan: (n_, a_, eko_) => { if (koSure) koSure.dur(); EKRAN.sayfa._basla = [n_, a_]; EKRAN.sayfa._eko = !!eko_; $('#koDinle').click(); },
      openAyah: (n_, a_) => ayahScreen(n_, a_, { ayetler: ay, takip: (n2, a2) => { if (koSure) $('#koDinle').click(); takip(n2, a2); } }),
      onRead: (n_, a_) => {
        markAyahRead(n_, a_); saveLastReaderPosition(n_, a_, p);
        checkAyahGoal(); updateStreak(); saveState(); const nb = app.querySelector(`[data-ko-ayet="${n_}:${a_}"]`); if (nb) nb.classList.add('ko-read');
      },
      onBookmark: (n_, a_, rk) => { const nb = app.querySelector(`[data-ko-ayet="${n_}:${a_}"]`); if (nb) nb.className = rk ? `ayet-no ko-no ko-im-${rk}` : 'ayet-no ko-no'; } });
    app.querySelectorAll('[data-ko-ayet]').forEach(b => b.onclick = ev => { ev.stopPropagation(); const [n, a] = b.dataset.koAyet.split(':').map(Number); readerSheet(sheetOptions(n, a, 0)); });
    // Kelimeye dokununca: ayeti okutmak yerine kelime kartı açılır (sesi karttan çalınır)
    if (gor !== 'resim') app.querySelectorAll('.ko-sayfa .kelime').forEach(b => b.onclick = ev => {
      const m = /wbw\/(\d+)_(\d+)_(\d+)\.mp3/.exec(b.dataset.ses || ''); if (!m) return;
      ev.stopPropagation(); ev.preventDefault(); readerSheet(sheetOptions(+m[1], +m[2], +m[3]));
    });
    // Görünüm menüsü
    // Sürüklenebilir kaydırma çubuğu: uzun sayfalarda hızlı gezinme
    {
      const kb = $('#koKaydir'), tut = $('#koKaydirTut'), aralik = () => Math.max(1, document.documentElement.scrollHeight - innerHeight);
      const yerles = () => { if (!document.body.contains(kb)) return; kb.hidden = document.documentElement.scrollHeight < innerHeight * 1.6; if (kb.hidden) return; const h = kb.clientHeight - tut.offsetHeight; tut.style.top = Math.round(Math.min(1, Math.max(0, scrollY / aralik())) * h) + 'px'; };
      const git_ = y => { const r = kb.getBoundingClientRect(), o = Math.min(1, Math.max(0, (y - r.top - tut.offsetHeight / 2) / Math.max(1, r.height - tut.offsetHeight))); window.scrollTo(0, o * aralik()); };
      let surukle = false;
      kb.onpointerdown = e => { surukle = true; kb.setPointerCapture && kb.setPointerCapture(e.pointerId); kb.classList.add('tutuluyor'); git_(e.clientY); e.preventDefault(); };
      kb.onpointermove = e => { if (surukle) git_(e.clientY); };
      kb.onpointerup = kb.onpointercancel = () => { surukle = false; kb.classList.remove('tutuluyor'); };
      KAYDIR_ENG.f = yerles; yerles(); setTimeout(yerles, 400);
    }
    $('#koAyar').onclick = () => {
      document.querySelectorAll('.ko-menu').forEach(x => x.remove());
      const m = document.createElement('div'); m.className = 'ko-menu ko-ayar kart'; m.setAttribute('role', 'dialog');
      const sec = (ad, deger, l) => `<p class="kucukyazi soluk ko-menu-et">${ad}</p><div class="ko-secim">${l.map(([v, yazi]) => `<button class="${deger === v ? 'aktif' : ''}" data-ka="${v}">${yazi}</button>`).join('')}</div>`;
      m.innerHTML = `<p class="ko-menu-baslik">${t('Görünüm')}</p>
        <div data-grup="gorunum">${sec(t('Okuma modu'), k.gorunum, [['mushaf', t('Mushaf')], ['modern', t('Arapça')], ['meal', t('Kur\'an + Meal')], ['sadecemeal', t('Yalnız meal')], ...(WORD_MEAL_SOURCES.length ? [['kelime', t('Kelime meali')], ['kelimemeal', t('Kelime + Meal')]] : []), ...(MUSHAF_IMAGE.v ? [['resim', t('Mushaf resmi')]] : [])])}</div>
        ${mealSources().length > 1 ? `<div data-grup="mealler"><p class="kucukyazi soluk ko-menu-et">${t('Mealler')}</p><div class="ko-secim">${mealSources().map(k => `<button class="${selectedMeals().includes(k) ? 'aktif' : ''}" data-ka="${k.id}">${esc(k.ad)}</button>`).join('')}</div></div>` : ''}
        <div data-grup="tema"><p class="kucukyazi soluk ko-menu-et">${t('Sayfa rengi')}</p><div class="tema-renkler">${READER_THEMES.map(([v, ad]) => `<button class="tema-nokta tema-${v} ${k.tema === v ? 'aktif' : ''}" data-ka="${v}" title="${t(ad)}" aria-label="${t(ad)}"><span aria-hidden="true">Aa</span></button>`).join('')}</div></div>
        <div data-grup="ar">${sec(t('Arapça yazı'), S.ayar.arYazi || 1, [[0.85, 'ع−'], [1, 'ع'], [1.2, 'ع+'], [1.4, 'ع++']])}</div>
        <div data-grup="renkli">${sec(t('Renkli tecvid'), S.ayar.renkli ? 1 : 0, [[1, t('Açık')], [0, t('Kapalı')]])}</div>
        <details class="ko-daha"><summary>${t('Daha fazla ayar')}</summary>
        <div data-grup="durak">${sec(t('Durak grupları (cümle cümle)'), S.ayar.durakGrup ? 1 : 0, [[1, t('Açık')], [0, t('Kapalı')]])}</div>
        <div data-grup="durakisik">${sec(t('Durak ışıkları'), S.ayar.durakIsik === false ? 0 : 1, [[1, t('Açık')], [0, t('Kapalı')]])}${pauseLegend()}</div>
        <div data-grup="otokaydir">${sec(t('Otomatik kaydırma'), S.ayar.otoKaydir || 0, [[0, t('Kapalı')], [1, t('Yavaş')], [2, t('Orta')], [3, t('Hızlı')]])}</div>
        <p class="kucukyazi soluk ko-menu-et">${t('Günlük okuma hedefi')}</p><div class="ko-secim"><button data-goal-open>${readingGoal().text} · ${t('Hedefi değiştir')}</button></div>
        </details>
        <p class="kucukyazi soluk ko-menu-et">${t('Sayfaya git')}</p><div class="satir sola"><input id="koSayfaGit" type="number" min="1" max="604" value="${p}" inputmode="numeric" aria-label="${t('Sayfaya git')}"><button class="btn ikincil" id="koSayfaTamam">${t('Git')}</button></div>
        <div class="satir sola" style="margin-top:10px"><button class="btn ikincil" id="koTekrarSayfa">${IKON.tekrar} ${t('Bu sayfayı tekrarla')}</button><button class="btn ikincil" id="koTekrarSure">${IKON.tekrar} ${t('Bu sûreyi tekrarla')}</button></div>
        <div class="satir sola" style="margin-top:10px"><button class="btn ikincil" data-git="sure|${n0}">${t('Bu sûrede tecvid çalış')}</button><button class="btn ikincil" data-git="hatim">${t('Hatim takvimi')}</button></div>`;
      document.body.appendChild(m);
      const kapat = () => { m.remove(); document.removeEventListener('click', disari, true); };
      const disari = e => { if (!m.contains(e.target) && e.target.id !== 'koAyar') kapat(); }; setTimeout(() => document.addEventListener('click', disari, true), 0);
      m.querySelectorAll('[data-git]').forEach(x => x.addEventListener('click', kapat));
      m.querySelector('[data-goal-open]').onclick = () => { kapat(); readingGoalDialog(); };
      m.querySelector('#koTekrarSayfa').onclick = () => { kapat(); navigateTo('tekrarla', parcalar[0].n, parcalar[0].bas, parcalar[0].bit); };
      m.querySelector('#koTekrarSure').onclick = () => { kapat(); navigateTo('tekrarla', n0); };
      m.querySelector('#koSayfaTamam').onclick = () => { const q = +m.querySelector('#koSayfaGit').value; if (q >= 1 && q <= 604) { kapat(); git_(q); } };
      m.querySelectorAll('[data-grup] [data-ka]').forEach(x => x.onclick = () => {
        const g = x.closest('[data-grup]').dataset.grup, v = x.dataset.ka;
        if (g === 'gorunum') k.gorunum = v; else if (g === 'tema') k.tema = v; else if (g === 'ar') { S.ayar.arYazi = +v; applyTheme(); } else if (g === 'renkli') S.ayar.renkli = v === '1'; else if (g === 'durak') S.ayar.durakGrup = v === '1'; else if (g === 'durakisik') S.ayar.durakIsik = v === '1'; else if (g === 'otokaydir') { S.ayar.otoKaydir = +v; } else if (g === 'mealler') { const l = selectedMeals().map(z => z.id), y = l.includes(v) ? l.filter(i => i !== v) : l.concat(v); if (y.length) S.ayar.mealler = y; }
        saveState(); kapat(); renderScreen();
      });
    };
  };
  let surahPlayback = null;
  let surahSettingsOpen = false;   // sûre ekranındaki ⚙️ paneli (oturum boyunca hatırlanır)
  EKRAN.sure = function (n, filtre, mod, hedef) {
    n = +n; filtre = filtre || ''; mod = mod || ''; const x = SURAH(n);
    if (!x) {
      app.innerHTML = `${pageHeader(esc(surahNumberName(n)))}<main><p class="soluk">${t('Yükleniyor…')}</p></main>`;
      loadSurah(n).then(() => { const ek = screenStack[screenStack.length - 1]; if (ek[0] === 'sure' && +ek[1][0] === n) renderScreen(); })
        .catch(() => surahLoadFailed('sure', n));
      return;
    }
    // Ezber artık kendi ekranında (Ezber çalış); eski bağlantılar oraya yönlenir
    if (mod === 'ezber' || mod === 'tekrar') { EZ = null; screenStack[screenStack.length - 1] = ['ezberCalis', [n, mod === 'ezber' ? 'yeni' : 'tekrar', mod === 'ezber' && +hedef ? +hedef : '']]; return renderScreen(); }
    const ezberModu = mod === 'ezber' || mod === 'tekrar';
    const seviye = ezberModu ? (S.ayar.gizle == null ? (mod === 'tekrar' ? 2 : 0) : S.ayar.gizle) : 0;
    const e = memoState(n);
    const mealK = (DIL === 'en' ? 'en' : 'tr') + n, mealAcik = S.ayar.meal && seviye === 0, mealVar = MEAL[mealK];
    if (mealAcik && !mealVar) { loadMeal(n).then(() => renderScreen()).catch(() => toast(t('Meal açılamadı.'))); }
    if (!BENZER) loadSimilar().then(() => { const ek = screenStack[screenStack.length - 1]; if (ek[0] === 'sure' && +ek[1][0] === n) renderScreen(); });
    const tekrar = S.ayar.tekrar || 1;
    const sayim = {}; x.ayet.forEach((_, i) => (RENK[`${n}:${i + 1}`] || []).forEach(e => { sayim[e[2]] = (sayim[e[2]] || 0) + 1; }));
    const gorunen = filtre ? x.ayet.map((_, i) => i).filter(i => (RENK[`${n}:${i + 1}`] || []).some(e => e[2] === filtre)) : x.ayet.map((_, i) => i);
    const OKU = (window.OKUNUS || {})[DIL === 'en' ? 'en' : 'tr'] || {};
    const okVar = !!OKU[`${n}:1`], okGoster = okVar && pronunciationShown() && seviye === 0;
    const sayfaBas = {}; M.sayfa.forEach((r, i) => { if (r[0] === n) sayfaBas[r[1]] = i + 1; });
    const gizli = wi => seviye === 3 || (seviye === 2 && wi > 0) || (seviye === 1 && wi % 2 === 1);
    wordHTML.filtre = filtre || null;
    const ayetler = gorunen.map(i => {
      const a = x.ayet[i];
      const r = `${n}:${i + 1}`; let o = 0;
      const kel = a.split(' ').map((w, wi) => { const ic = wordHTML(r, w, o); o += w.length + 1;
        return gizli(wi) ? `<span class="kelime gizli" data-ac="${wordUrl(r, wi + 1)}">${ic}</span>` : `<span class="kelime" data-ses="${wordUrl(r, wi + 1)}">${ic}</span>`; }).join(' ');
      const bz = (BENZER || {})[r];
      const ezberli = e && e.a >= i + 1;
      return `${sayfaBas[i + 1] && !filtre ? `<div class="sayfa-ayrac">📄 ${t('Sayfa {0}', sayfaBas[i + 1])} · ${t('Cüz {0}', findJuz(n, i + 1))}</div>` : ''}<article class="kart ayet-kart ${ezberModu && ezberli ? 'ezberli' : ''}" id="ayet-${i + 1}">
        <div class="ayet" dir="rtl" lang="ar">${kel} <span class="ayet-no">﴿${(i + 1).toLocaleString('ar-EG')}﴾</span></div>
        ${okGoster && OKU[r] ? `<p class="okunus">${esc(OKU[r])}</p>` : ''}
        ${mealAcik && mealVar && mealVar[i] ? `<p class="meal">${esc(mealVar[i])}</p>` : ''}
        <div class="sesler"><button class="sesbtn" data-ayet-cal="${i + 1}">${t('▶ Dinle')}</button>
          ${ezberModu ? `<button class="sesbtn ikincil" data-dtg="${i + 1}">${t('🔁 Dinle, tekrar et, gizle')}</button>${ezberli ? `<span class="rozet ok">✓ ${t('ezberde')}</span>` : `<button class="sesbtn" data-ezberledim="${i + 1}">${t('✓ Ezberledim')}</button>`}` : ''}
          <details class="ayet-daha"><summary aria-label="${t('Daha fazla')}">⋯</summary><div class="sesler">
            <button class="sesbtn ikincil" data-oku="${i + 1}">🎤 ${t('Oku, kontrol et')}</button>
            ${S.ayar.mesk ? `<button class="sesbtn ikincil" data-git="mesk|${n}|${i + 1}">🎓 ${t('Meşk')}</button>` : ''}
            ${bz ? `<button class="lejant-ac" data-benzer="${i + 1}">${IKON.tekrar} ${t('{0} benzer ayet', bz.length)}</button>` : ''}
            ${ezberModu ? '' : recordingHTML('sure' + r, ayahUrl(r))}</div></details></div>
        <div class="rapor-kutu" id="rapor-${i + 1}" hidden></div>
        <div class="benzer-kutu" id="benzer-${i + 1}" hidden></div>
        <span hidden data-yedek="${ayahUrl(r, RECITERS[0].klasor)}" data-ses="${ayahUrl(r)}"></span>
      </article>`;
    }).join('');
    wordHTML.filtre = null;
    const besmele = !filtre && n !== 1 && n !== 9 ? `<div class="ayet besmele" dir="rtl" lang="ar">${esc(trBasmala() || window.BESMELE || '')}</div>${okGoster && OKU.b ? `<p class="okunus ortala">${esc(OKU.b)}</p>` : ''}` : '';
    const top_ = x.ayet.length;
    const ezberUst = `<section class="kart ezber-ust">
        <div class="satir" style="justify-content:space-between"><h2 style="margin:0">${mod === 'tekrar' ? t('🔁 Ezber tekrarı') : t('🧠 Ezber modu')}</h2><button class="link" data-mod="">${t('Kapat')}</button></div>
        <p class="soluk kucukyazi">${e ? t('Ezberin: {0}/{1} ayet', e.a, top_) : t('Bu sûre ezber listende değil.')} ${e ? '' : `<button class="link" id="ezberEkleBtn">${t('Listeme ekle')}</button>`}</p>
        <p class="kucukyazi" style="margin:8px 0 4px"><b>${t('Gizle:')}</b></p>
        <div class="filtre">${[[0, t('Hiçbiri')], [1, t('Yarısı')], [2, t('İlk kelime kalsın')], [3, t('Hepsi')]].map(([v, ad]) => `<button class="${seviye === v ? 'aktif' : ''}" data-gizle="${v}">${ad}</button>`).join('')}</div>
        <p class="soluk kucukyazi">${t('Gizli kelimeye dokununca görünür ve okunur. Önce dinle, sonra tekrar et, sonra gizleyip ezberden oku.')}</p>
        ${seviye ? `<button class="lejant-ac" id="hepsiniAc">${IKON.goz} ${t('Gizlileri göster')}</button>` : ''}
        <div class="canli-kutu"><button class="btn genis" id="canliBasla">🎙️ ${t('Ezberden oku: okudukça açılsın')}</button>
          <p class="soluk kucukyazi">${t('Bütün kelimeler gizlenir; sen okudukça açılır. Okurken uyarı yok; bir ayet bitmeden değerlendirilmez.')}</p>
          <p class="kucukyazi" style="margin:4px 0"><b>${t('Hatalar:')}</b> ${[['ayet', t('Her ayet bitince')], ['son', t('En sonda')]].map(([v, ad]) => `<button class="cip ${(S.ayar.canliSonuc || 'ayet') === v ? 'aktif' : ''}" data-canli-sonuc="${v}">${ad}</button>`).join(' ')}</p></div>
        ${studentClasses().length && signedIn() ? `<div class="dinlet-kutu" id="dinletKutu">${listeningHTML()}</div>` : ''}
      </section>`;
    app.innerHTML = `${pageHeader(esc(surahName(x)) + ' · <span class="ar" style="font-size:1.3rem">' + esc(x.ar) + '</span>')}<main>
      ${ezberModu ? ezberUst : ''}
      <section class="kart sure-ust">
        <div class="sure-cubuk"><button class="btn" id="hepsi">${t('▶ Tamamını dinle')}</button>${ezberModu ? '' : `<button class="btn ikincil" data-git="ezberCalis|${n}|yeni|">${t('🧠 Ezberle')}</button>`}
          <button class="btn ikincil sure-ayar-btn ${surahSettingsOpen || filtre ? 'aktif' : ''}" id="sureAyar" aria-expanded="${!!(surahSettingsOpen || filtre)}" aria-controls="sureAyarPanel" aria-label="${t('Ayarlar')}">⚙️</button></div>
        <div id="sureAyarPanel" ${surahSettingsOpen || filtre ? '' : 'hidden'}>
        <p class="soluk kucukyazi" style="margin-top:10px">${t('Her ayeti kaç kez çalsın?')}</p>
        <div class="satir sola">${[1, 3, 5].map(k => `<button class="btn ${tekrar === k ? '' : 'ikincil'}" data-tekrar="${k}">${k}×</button>`).join('')}</div>
        <div class="satir sola"><button class="lejant-ac" id="lejantAc">🎨 ${t('Renklerin anlamı')}</button><button class="lejant-ac" data-git="kariSec">🎙️ ${esc(currentReciter().ad)}</button>${okVar ? `<button class="lejant-ac ${okGoster ? 'aktif' : ''}" id="okunusAc">🔤 ${okGoster ? t('Okunuşu gizle') : t('Okunuşu göster')}</button>` : ''}<button class="lejant-ac ${S.ayar.meal ? 'aktif' : ''}" id="mealAc">📘 ${S.ayar.meal ? t('Meali gizle') : t('Meal')}</button>${ezberModu ? '' : `<button class="lejant-ac" data-git="sureTecvid|${n}|1">🧭 ${t('Ayet ayet tecvid')}</button><button class="lejant-ac" data-git="sureTest|${n}">🔍 ${t('Kural bul testi')}</button>`}</div>
        <div id="lejant" hidden>${legendHTML()}</div>
        ${ezberModu ? '' : `<details class="kural-ara" ${filtre ? 'open' : ''}><summary>${t('Kural ara: sadece bu kuralı renklendir')}</summary>
        <div class="filtre">${LEGEND.filter(([k]) => sayim[k]).map(([k, ad]) => `<button class="${filtre === k ? 'aktif' : ''}" data-filtre="${k}"><i class="tc-${k}"></i>${esc(ad)} <small>${sayim[k]}</small></button>`).join('')}</div>
        ${filtre ? `<p style="margin-top:8px"><b>${t('{0} ayette geçiyor.', gorunen.length)}</b> <button class="link" data-filtre="">${t('Filtreyi kaldır')}</button></p>` : ''}</details>`}
        ${FS() ? `<div id="indirDurum"></div><div class="satir sola">${(() => { const l = downloadList(currentReciter().klasor, n), v = downloadedCount(l); return v >= l.length ? `<span class="rozet ok">${t('✓ Sesler indirildi')}</span>` : downloadState ? '' : `<button class="lejant-ac" id="sureIndir">📥 ${t('Bu sûrenin seslerini indir')} (${v}/${l.length})</button>`; })()}</div>` : ''}
        ${okGoster ? `<p class="soluk kucukyazi sure-not">${t('Okunuş yaklaşık bir yazımdır; Arapça harflerin hepsini Latin harfle tam yazmak mümkün değil. Doğru okuyuşu kâriyi dinleyerek öğren.')}</p>` : ''}
        </div>
        ${mealAcik ? `<p class="soluk kucukyazi sure-not">${DIL === 'en' ? t('Meal: Saheeh International (tanzil.net).') : t('Meal: Diyanet İşleri Başkanlığı (tanzil.net). Meal, ayetin anlamını anlamaya yardım eder; Kur\'an\'ın kendisi Arapça metindir.')}</p>` : ''}
      </section>
      ${!filtre && (window.RUKU || []).filter(r => r[0] === n).length > 1 ? `<details class="kart sure-ruku"><summary>${t('Rükû\'lar')} (${window.RUKU.filter(r => r[0] === n).length})</summary><div class="ruku-liste">${window.RUKU.filter(r => r[0] === n).map((r, i) => `<button class="ruku-cip" data-ruku-git="${r[1]}">${i + 1} · ${t('{0}. ayet', r[1])}</button>`).join('')}</div></details>` : ''}
      ${besmele}${ayetler}
      ${mod === 'tekrar' && e ? `<button class="btn genis" id="tekrarEttim">${t('✓ Tekrar ettim')}</button>` : ''}
    </main>${ezberModu ? `<div class="canli-bar" id="canliBar" hidden>${liveBarHTML()}</div>` : ''}`;
    if (LIVE) stopLive(true);
    const durdur = () => { LockControls.clear(); if (surahPlayback) { surahPlayback.iptal = true; surahPlayback = null; } if (ses) { ses.pause(); ses._iptal = true; ses = null; } releaseButton(); document.querySelectorAll('.ayet-kart.caliyor-ayet').forEach(e => e.classList.remove('caliyor-ayet')); };
    function calSira(baslangic, bitis, secili, bitince) {
      durdur(); const is = { iptal: false, paused: false, pending: null }; surahPlayback = is;
      const liste = []; for (const i of (secili || Array.from({ length: bitis - baslangic + 1 }, (_, j) => baslangic + j))) for (let k = 0; k < tekrar; k++) liste.push(i);
      let j = 0;
      const label = () => { const b = $('#hepsi'); if (b && !playingButton) b.textContent = is.paused ? t('▶ Devam et') : t('⏹ Durdur'); };
      is.pause = () => { is.paused = true; if (ses) ses.pause(); label(); };
      is.play = () => { is.paused = false; label(); LockControls.state(false); const f = is.pending; is.pending = null; if (f) f(); else if (ses && !ses.ended) ses.play().catch(() => { }); };
      const jump = to => { if (ses) { ses._iptal = true; ses.onended = null; ses.pause(); ses = null; } clearTimeout(is.wait); is.pending = null; is.paused = false; label(); j = to; sonraki(); };
      const sonraki = () => {
        if (is.iptal) return;
        if (is.paused) { is.pending = sonraki; return; }   // paused in the silence between two ayahs
        document.querySelectorAll('.ayet-kart.caliyor-ayet').forEach(e => e.classList.remove('caliyor-ayet'));
        if (j >= liste.length) { surahPlayback = null; LockControls.clear(); releaseButton(); $('#hepsi') && ($('#hepsi').textContent = t('▶ Tamamını dinle')); bitince && bitince(); return; }
        const i = liste[j++]; const kart = document.getElementById('ayet-' + i); kart && kart.classList.add('caliyor-ayet'); kart && kart.scrollIntoView({ behavior: 'smooth', block: 'center' });
        ses = new Audio(audioSource(ayahUrl(`${n}:${i}`))); ses.playbackRate = S.ayar.hiz || 1;
        const at = j - 1; let first = at; while (first > 0 && liste[first - 1] === i) first--;
        LockControls.track(ses, { title: `${surahNumberName(n)} · ${t('{0}. ayet', i)}`, paused: () => is.paused, pause: is.pause, play: is.play,
          next: () => { let k = at; while (k < liste.length && liste[k] === i) k++; jump(k); },
          prev: () => { let k = Math.max(0, first - 1); while (k > 0 && liste[k - 1] === liste[k]) k--; jump(k); } });
        ses.onended = () => { is.wait = setTimeout(sonraki, 500); };
        ses.onerror = () => { durdur(); toast(t('Ses çalınamadı. İnternet bağlantını kontrol et.')); };
        ses.play().catch(e => { if (!is.paused && !(e && e.name === 'AbortError')) durdur(); });
      };
      sonraki();
    }
    const yeniArg = (degis) => { const a = { n, filtre, mod, hedef: '' }; Object.assign(a, degis); return [a.n, a.filtre, a.mod, a.hedef]; };
    const yenile = degis => { durdur(); screenStack[screenStack.length - 1] = ['sure', yeniArg(degis)]; renderScreen(); };
    $('#hepsi').onclick = () => { if (surahPlayback && surahPlayback.paused) { surahPlayback.play(); return; } if (surahPlayback) { durdur(); $('#hepsi').textContent = t('▶ Tamamını dinle'); return; } $('#hepsi').textContent = t('⏹ Durdur'); calSira(1, x.ayet.length, gorunen.map(i => i + 1)); S.sure = S.sure || {}; S.sure[n] = Object.assign({}, S.sure[n], { dinlendi: Date.now() }); saveState(); };
    app.querySelectorAll('[data-ayet-cal]').forEach(b => b.onclick = () => { if (b === playingButton) { durdur(); return; } const i = +b.dataset.ayetCal; calSira(i, i); setButtonPlaying(b, () => { if (surahPlayback) { surahPlayback.iptal = true; surahPlayback = null; } }); });
    app.querySelectorAll('[data-tekrar]').forEach(b => b.onclick = () => { S.ayar.tekrar = +b.dataset.tekrar; saveState(); yenile({}); });
    const la = $('#lejantAc'); la.onclick = () => { const l = $('#lejant'); l.hidden = !l.hidden; };
    $('#sureAyar').onclick = ev => { const pn = $('#sureAyarPanel'); pn.hidden = !pn.hidden; surahSettingsOpen = !pn.hidden; ev.currentTarget.classList.toggle('aktif', surahSettingsOpen); ev.currentTarget.setAttribute('aria-expanded', surahSettingsOpen); };
    app.querySelectorAll('[data-ruku-git]').forEach(b => b.onclick = () => { const e_ = document.getElementById('ayet-' + b.dataset.rukuGit); if (e_) e_.scrollIntoView({ block: 'start', behavior: 'smooth' }); });
    app.querySelectorAll('[data-filtre]').forEach(b => b.onclick = () => { const f = b.dataset.filtre; yenile({ filtre: f === filtre ? '' : f }); });
    app.querySelectorAll('[data-mod]').forEach(b => b.onclick = () => yenile({ mod: b.dataset.mod }));
    app.querySelectorAll('[data-gizle]').forEach(b => b.onclick = () => { S.ayar.gizle = +b.dataset.gizle; saveState(); yenile({}); });
    const ha = $('#hepsiniAc'); if (ha) ha.onclick = () => app.querySelectorAll('.kelime.gizli').forEach(acKelime);
    function acKelime(k) { k.classList.remove('gizli'); k.dataset.ses = k.dataset.ac; delete k.dataset.ac; }
    app.querySelectorAll('.kelime.gizli').forEach(k => k.onclick = ev => { if (!k.classList.contains('gizli')) return; ev.stopPropagation(); acKelime(k); });
    app.querySelectorAll('[data-dtg]').forEach(b => b.onclick = () => {
      const i = +b.dataset.dtg; const kart = document.getElementById('ayet-' + i);
      kart.querySelectorAll('.kelime.gizli').forEach(acKelime);
      toast(t('Dinle ve içinden tekrar et ({0}×). Sonra ayet gizlenecek; ezberden oku.', tekrar));
      calSira(i, i, null, () => { kart.querySelectorAll('.ayet .kelime').forEach(k => { if (k.dataset.ses) { k.dataset.ac = k.dataset.ses; delete k.dataset.ses; } k.classList.add('gizli'); k.onclick = ev => { if (!k.classList.contains('gizli')) return; ev.stopPropagation(); acKelime(k); }; }); toast(t('Şimdi ezberden oku. Takılırsan kelimeye dokun.')); });
    });
    app.querySelectorAll('[data-ezberledim]').forEach(b => b.onclick = () => { markMemorized(n, +b.dataset.ezberledim); yenile({ hedef: +b.dataset.ezberledim + 1 }); });
    const eb = $('#ezberEkleBtn'); if (eb) eb.onclick = () => { addMemorization(n); yenile({}); };
    const cb = $('#canliBasla'); if (cb) cb.onclick = () => { if (LIVE) return; resetLiveBar(); startLive(n, +hedef || 1); };
    const cd = $('#canliDur'); if (cd) cd.onclick = () => stopLive();
    app.querySelectorAll('[data-canli-sonuc]').forEach(b => b.onclick = () => { S.ayar.canliSonuc = b.dataset.canliSonuc; saveState(); app.querySelectorAll('[data-canli-sonuc]').forEach(x => x.classList.toggle('aktif', x === b)); });
    bindListening(n, e ? Math.max(1, e.a) : x.ayet.length);
    bindReading(n);
    bindWordLatin();
    const te = $('#tekrarEttim'); if (te) te.onclick = () => { markRepeated(n); toast(t('Tekrar kaydedildi ✓')); goBack(); };
    app.querySelectorAll('[data-benzer]').forEach(b => b.onclick = async () => {
      const i = +b.dataset.benzer, kutu = document.getElementById('benzer-' + i);
      if (!kutu.hidden) { kutu.hidden = true; return; }
      const l = (BENZER || {})[`${n}:${i}`] || [];
      await Promise.all(unique(l.map(r => r[0])).map(m => loadSurah(m).catch(() => null)));
      kutu.innerHTML = `<p class="soluk kucukyazi">${t('Farklı kelimeler işaretli. Hafızlar bu ayetleri sık karıştırır.')}</p>` + l.map(([m, a2]) => { const y = SURAH(m); if (!y) return ''; return `<div class="benzer-ayet"><button class="link" data-git="sure|${m}||${mod}|${a2}">${esc(surahName(y))} ${a2}</button><div class="ayet" dir="rtl" lang="ar">${diffHTML(x.ayet[i - 1], y.ayet[a2 - 1])}</div></div>`; }).join('');
      kutu.hidden = false;
    });
    const oa = $('#okunusAc'); if (oa) oa.onclick = () => { S.ayar.okunus = !pronunciationShown(); saveState(); yenile({}); };
    $('#mealAc').onclick = () => { S.ayar.meal = !S.ayar.meal; saveState(); yenile({}); };
    const si = $('#sureIndir'); if (si) si.onclick = () => { startDownload(downloadList(currentReciter().klasor, n), surahName(x) + ':'); si.remove(); };
    showDownload();
    if (hedef) { const k = document.getElementById('ayet-' + hedef); if (k) setTimeout(() => k.scrollIntoView({ block: 'center' }), 50); }
  };
  EKRAN.sureTest = function (n) {
    screenStack.pop(); n = +n; const x = SURAH(n);
    const havuz = [];
    x.ayet.forEach((_, i) => (RENK[`${n}:${i + 1}`] || []).forEach((e, j) => { if (e[2] !== 's') havuz.push(`k:${n}:${i + 1}:${j}`); }));
    // aynı kuraldan çok soru gelmesin: kurala göre dağıt
    const gruplar = {}; havuz.forEach(k => { const [, , a, j] = k.split(':'); const c = RENK[`${n}:${a}`][+j][2]; (gruplar[c] = gruplar[c] || []).push(k); });
    const secilen = []; const listeler = Object.values(gruplar).map(shuffle);
    while (secilen.length < 10 && listeler.some(l => l.length)) listeler.forEach(l => { if (l.length && secilen.length < 10) secilen.push(l.pop()); });
    startSession({ tur: 'sure', id: null, sure: n, kimlik: 'sure|' + n, baslik: t('Kural bul: {0}', surahName(x)), anahtarlar: shuffle(secilen), puanli: true });
  };

  // Kâri (hoca sesi): tek ekran, iki sekme — Listeden seç | Sesime göre bul (karar: toplanti-2026-11-19-arayuz-sadelestirme.md)
  const RECITER_OPEN = new Set();   // açık gruplar (oturum boyunca)
  const reciterHeader = (sekme) => {
    const k = currentReciter();
    return `<section class="kart kari-secili"><p class="soluk kucukyazi" style="margin:0">${t('Seçili kâri')}</p>
        <div class="kari-secili-ic"><div><b>${esc(k.ad)}</b><small class="soluk">${esc(k.tur)}${k.makam ? ' · ' + esc(k.makam) : ''}</small></div><button class="sesbtn" data-ses="${ayahUrl('1:2', k.klasor)}">▶ ${t('Örnek')}</button></div></section>
      ${isChildProfile() ? '' : `<div class="sekmeler kari-sekme" role="tablist"><button class="${sekme === 'liste' ? 'aktif' : ''}" data-kari-sekme="liste" role="tab" aria-selected="${sekme === 'liste'}">${t('Listeden seç')}</button><button class="${sekme === 'bul' ? 'aktif' : ''}" data-kari-sekme="bul" role="tab" aria-selected="${sekme === 'bul'}">${IKON.ara} ${t('Sesime göre bul')}</button></div>`}`;
  };
  const bindReciterTab = () => { bindQuranTabs(); app.querySelectorAll('[data-kari-sekme]').forEach(b => b.onclick = () => { screenStack[screenStack.length - 1] = [RECITER_IN_TAB ? 'kuranDinle' : 'kariSec', [b.dataset.kariSekme]]; renderScreen(); }); };
  let RECITER_IN_TAB = false;   // Kur'an › Dinle sekmesi olarak mı açıldı
  EKRAN.kariSec = function (sekme, kuranSekmesi) {
    RECITER_IN_TAB = !!kuranSekmesi && isRootScreen();
    sekme = sekme === 'bul' && !isChildProfile() ? 'bul' : 'liste';
    if (sekme === 'bul') return EKRAN.hocamiBul(true);
    const ornek = '1:2', secili = currentReciter();
    const gruplar = unique(RECITERS.map(k => k.tur));
    if (!RECITER_OPEN.size) RECITER_OPEN.add(secili.tur);
    app.innerHTML = `${RECITER_IN_TAB ? pageHeader(t('Kur\'an')) : pageHeader(t('Kâri (hoca sesi)'))}<main>${RECITER_IN_TAB ? quranTabs('kuranDinle') : ''}
      ${reciterHeader('liste')}
      <div class="form"><input id="kariAra" type="search" placeholder="${t('Kâri ara')}" aria-label="${t('Kâri ara')}"></div>
      ${gruplar.map(tur => { const l = RECITERS.filter(k => k.tur === tur); return `<details class="kart kari-grup" data-tur="${esc(tur)}" ${RECITER_OPEN.has(tur) ? 'open' : ''}><summary><b>${esc(tur)}</b><span class="soluk kucukyazi">${l.length}</span></summary>
        <div class="secenek-liste">${l.map(k => `<button class="${k.id === secili.id ? 'aktif' : ''}" data-kari="${k.id}" data-ara="${esc(trPlain(k.ad + ' ' + k.tur + ' ' + (k.makam || '')))}"><span>${esc(k.ad)}<small>${esc(k.makam ? k.makam : k.tur)}</small></span>
          <span class="sesbtn ikincil" data-ses="${ayahUrl(ornek, k.klasor)}" aria-label="${t('Dinle')}">▶</span></button>`).join('')}</div></details>`; }).join('')}
      <p class="soluk kucukyazi">${t('Dinlemek için ▶\'ye, seçmek için isme dokun.')} ${t('Sesler everyayah.com arşivinden internet üzerinden çalınır. Kelime kelime dinleme her kâri için Quran.com kaydıyla yapılır.')} ${t('Türk hafızların kayıtları Diyanet İşleri Başkanlığı Kur\'an portalındandır.')}</p></main>`;
    bindReciterTab();
    app.querySelectorAll('.kari-grup').forEach(d => d.addEventListener('toggle', () => { if (d.open) RECITER_OPEN.add(d.dataset.tur); else RECITER_OPEN.delete(d.dataset.tur); }));
    $('#kariAra').oninput = e => { const q = trPlain(e.target.value.trim());
      app.querySelectorAll('.kari-grup').forEach(d => { let var_ = 0; d.querySelectorAll('[data-ara]').forEach(b => { const g = !q || b.dataset.ara.includes(q); b.hidden = !g; if (g) var_++; }); d.hidden = !var_; if (q) d.open = true; }); };
    app.querySelectorAll('[data-kari]').forEach(b => b.onclick = e => {
      if (e.target.closest('[data-ses]')) return;
      S.ayar.kari = b.dataset.kari; saveState(); toast(t('Kâri seçildi: ') + currentReciter().ad); renderScreen();
    });
  };
