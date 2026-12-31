/* Kur'an Yolum — Ebeveyn özeti ve uygulama başlatma */
/* app.js bölündü: bu dosyalar sırayla yüklenir, aynı genel kapsamı paylaşır (bkz. TODO.md). */
'use strict';
  // ------------------------------------------------------------ ebeveyn özeti (çocuk profilleri)
  function profileData(p) {
    if (p.id === PR.aktif) return S;
    try { return JSON.parse(localStorage.getItem(p.id === 'p1' ? 'tecvid-ogren.v1' : 'tecvid-ogren.v1.' + p.id) || '{}'); } catch (e) { return {}; }
  }
  // A child's last seven days (today included), the seven before them, and what was worked on. Day keys are local dates
  const topMixed = counts => Object.entries(counts || {}).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([k, n]) => { const [right, chosen] = k.split('|'); return { right, chosen, n }; });
  function childWeek(v) {
    const c = v.cocuk || {}, gun = c.gun || {}, sure = c.sure || {}, d = c.d || {}, stations = CHILD_MODE ? CHILD_MODE.DURAK : [];
    const day = back => { const k = daysAgoKey(back), g = new Date(k + 'T12:00:00'); return { k, date: g, stars: gun[k] || 0, minutes: sure[k] || 0, worked: gun[k] > 0 || sure[k] >= 1 }; };
    const sum = l => ({ days: l.filter(x => x.worked).length, stars: l.reduce((a, x) => a + x.stars, 0), minutes: Math.round(l.reduce((a, x) => a + x.minutes, 0)) });
    const days = [6, 5, 4, 3, 2, 1, 0].map(day);
    const worked = stations.filter(x => d[x.id] && d[x.id].t && localDateKey(new Date(d[x.id].t)) >= days[0].k).sort((x, y) => d[y.id].t - d[x.id].t).map(x => ({ name: x.ad, stars: d[x.id].last || d[x.id].y || 0, isNew: !!d[x.id].first && localDateKey(new Date(d[x.id].first)) >= days[0].k }));
    const perPair = {}; days.forEach(g => Object.entries((c.hataGun || {})[g.k] || {}).forEach(([k, n]) => { perPair[k] = (perPair[k] || 0) + n; }));
    const mixed = topMixed(perPair);
    return { days, now: sum(days), before: sum([13, 12, 11, 10, 9, 8, 7].map(day)), worked, mixed };
  }
  const weekDateText = d => d.toLocaleDateString(DIL === 'en' ? 'en-GB' : 'tr-TR', { day: 'numeric', month: 'long' });
  const weekSums = x => [t('{0} gün', x.days), t('{0} dakika', x.minutes), t('{0} yıldız', x.stars)].join(' · ');
  const childAdvice = w => !w.now.days ? t('Bu hafta hiç çalışılmamış. Her gün 5 dakikalık tek bir durak yeterli.')
    : w.mixed.length ? t('Karıştırılan harfleri birlikte tekrar edin. Harfin sesini sizden duyması çok faydalıdır.') : t('Güzel gidiyor! Her gün kısa ve düzenli çalışmaya devam.');
  function childWeekText(name, w) {
    return [`${name} — ${weekDateText(w.days[0].date)} – ${weekDateText(w.days[6].date)}`, weekSums(w.now), w.before.days ? t('Geçen hafta: {0}', weekSums(w.before)) : '',
      w.worked.length ? `\n${t('Bu hafta çalıştıkları')}:\n` + w.worked.map(x => `• ${x.name} ${'★'.repeat(x.stars)}`).join('\n') : '',
      w.mixed.length ? `\n${t('Bu hafta karıştırdıkları:')} ` + w.mixed.map(x => `${x.right} – ${x.chosen}`).join(', ') : '', `\n${childAdvice(w)}`].filter(Boolean).join('\n');
  }
  EKRAN.ebeveynOzet = function () {
    const cocuklar = PR.liste.filter(p => p.yas === 'kucuk' || p.yas === 'cocuk'), WORKED_MAX = 5;
    const DURAK = CHILD_MODE ? CHILD_MODE.DURAK : [], nameOf = p => p.ad || t('Profil {0}', PR.liste.indexOf(p) + 1);
    const mixedList = l => `<ul class="karisan">${l.map(x => `<li><span class="ar">${esc(x.right)}</span> ${t('yerine')} <span class="ar">${esc(x.chosen)}</span> <small class="soluk">${t('({0} kez)', x.n)}</small></li>`).join('')}</ul>`;
    const kart = p => {
      const v = profileData(p), c = v.cocuk || {}, d = c.d || {}, w = childWeek(v), more = w.worked.length - WORKED_MAX;
      const harfTop = DURAK.filter(x => x.ada === 'harf').length, harf = c.gec && c.gec.harf ? harfTop : DURAK.filter(x => x.ada === 'harf' && d[x.id] && d[x.id].y).length;
      const sira = DURAK.find(x => !(d[x.id] && d[x.id].y));
      const kitap = DURAK.filter(x => x.page).sort((a, b) => a.page - b.page), kitapOk = kitap.filter(x => d[x.id] && d[x.id].y).length;
      return `<article class="kart ozet-kart"><div class="profil-satir" style="padding:0">${avatar(p)}<div class="bad"><b>${esc(nameOf(p))}</b><small>${esc(weekDateText(w.days[0].date))} – ${esc(weekDateText(w.days[6].date))}</small></div></div>
        <div class="c-istat"><div><b>${w.now.days}/7</b><small>${t('gün çalıştı')}</small></div><div><b>${w.now.minutes}</b><small>${t('dakika')}</small></div><div><b>★ ${w.now.stars}</b><small>${t('yıldız')}</small></div></div>
        ${w.before.days ? `<p class="soluk kucukyazi week-before">${t('Geçen hafta: {0}', weekSums(w.before))}</p>` : ''}
        <div class="c-hafta">${w.days.map((g, i) => { const name = g.date.toLocaleDateString(DIL === 'en' ? 'en-GB' : 'tr-TR', { weekday: 'short', timeZone: 'UTC' });
          return `<div class="${g.worked ? 'dolu' : ''} ${i === 6 ? 'bugun' : ''}" role="img" aria-label="${esc(name)}: ${t('{0} yıldız', g.stars)}, ${t('{0} dakika', Math.round(g.minutes))}"><span>${g.stars ? '★' : g.worked ? '✓' : '·'}</span><b>${g.minutes >= 1 ? Math.round(g.minutes) + '′' : ''}</b><small>${esc(name)}</small></div>`; }).join('')}</div>
        ${w.worked.length ? `<p class="week-title"><b>${t('Bu hafta çalıştıkları')}</b></p><ul class="week-list">${w.worked.slice(0, WORKED_MAX).map(x => `<li><span>${esc(x.name)}${x.isNew ? ` <em class="week-new">${t('yeni')}</em>` : ''}</span><span class="week-stars" role="img" aria-label="${t('{0} yıldız', x.stars)}">${'★'.repeat(x.stars)}</span></li>`).join('')}</ul>${more > 0 ? `<p class="soluk kucukyazi">${t('ve {0} durak daha', more)}</p>` : ''}` : ''}
        ${w.mixed.length ? `<p class="week-title"><b>${t('Bu hafta karıştırdıkları:')}</b></p>${mixedList(w.mixed)}` : ''}
        <p class="oneri">💡 ${childAdvice(w)}</p>
        ${w.now.days ? `<button class="btn genis week-share" data-week-share="${esc(p.id)}">${IKON.paylas} ${t('Haftayı paylaş')}</button>` : ''}
        <details class="week-progress"><summary>${t('Genel ilerleme')}</summary>
          <p><b>${t('Sıradaki durak:')}</b> ${sira ? esc(sira.ad) : t('Hepsi bitti 🎉')}</p>
          <div class="grup-cubuk"><div class="satir-bilgi"><b>${t('Öğrenilen harfler')}</b><small>${harf}/${harfTop}</small></div><div class="pano-cubuk"><div style="width:${Math.round(harf / Math.max(1, harfTop) * 100)}%"></div></div></div>
          <div class="grup-cubuk" style="margin-top:8px"><div class="satir-bilgi"><b>${t('Elif-Ba kitabı')}</b><small>${t('{0}/{1} sayfa', kitapOk, kitap.length)}</small></div><div class="pano-cubuk"><div style="width:${Math.round(kitapOk / Math.max(1, kitap.length) * 100)}%"></div></div></div>
          ${topMixed(c.hata).length ? `<p class="week-title"><b>${t('En çok karıştırdığı:')}</b></p>${mixedList(topMixed(c.hata))}` : ''}
          <ul class="karisan ozet-sayfalar kucukyazi">${kitap.map(x => `<li>${d[x.id] && d[x.id].y ? '✓' : '○'} ${t('sayfa {0}', x.page)} · ${esc(x.ad)}</li>`).join('')}</ul>
          ${p.yas === 'kucuk' ? `<p class="oneri">👨‍👩‍👧 ${t('4–6 yaşta en iyi öğrenme, sizin yanında olduğunuz kısa oturumlarla olur. Haftada 2 gün birlikte oturun; harfi sizin sesinizden duysun. 15 dakikadan sonra uygulama mola önerir.')}</p>` : ''}</details></article>`;
    };
    app.innerHTML = `${pageHeader(t('Çocuk özeti'))}<main>
      ${cocuklar.length ? cocuklar.map(kart).join('') : `<article class="kart"><p>${t('Henüz çocuk profili yok. Profiller bölümünden 4–6 ya da 7–12 yaş için profil ekleyebilirsin.')}</p><button class="btn" data-git="profiller">${t('Profiller')}</button></article>`}
      ${cocuklar.length && CHILD_MODE && CHILD_MODE.HarfSesSayi && CHILD_MODE.HarfSesSayi() === 0 ? `<article class="kart hesap-uyari"><div><h2>${t('🎙️ Harf sesleri henüz kaydedilmedi')}</h2><p>${t('Çocuğunuz harfleri sizin ya da hocasının sesinden duyarsa çok daha iyi öğrenir. Her harfi bir kez kaydetmeniz yeterli; “dinle ve bul” oyunları da açılır.')}</p></div><button class="btn" data-git="harfSesleri">${t('Harf seslerini kaydet')}</button></article>` : ''}
      ${cocuklar.length ? `<article class="kart"><h2>${t('📅 Haftalık hatırlatma')}</h2>${LN() ? `<p>${t('Her pazar akşamı bu özete birlikte bakmanız için telefonunuza bir bildirim gelsin.')}</p>
        <label class="anahtar-satir"><input type="checkbox" id="haftaOzet" ${(S.ayar.haftaOzet || {}).acik ? 'checked' : ''}> ${t('Pazar akşamı hatırlat')}</label>
        <input type="time" id="haftaSaat" value="${(S.ayar.haftaOzet || {}).saat || '19:00'}">` : `<p class="soluk">${t('Bildirim hatırlatması Android uygulamasında çalışır. Burada her pazar ve pazartesi ana sayfada bir kart görürsünüz.')}</p>`}</article>` : ''}
      <p class="soluk kucukyazi">${t('Özet bu telefondaki verilerden hazırlanır.')}</p></main>`;
    app.querySelectorAll('[data-week-share]').forEach(b => b.onclick = async () => {
      const p = PR.liste.find(x => x.id === b.dataset.weekShare); if (!p) return;
      const text = childWeekText(nameOf(p), childWeek(profileData(p)));
      try { if (navigator.share) return await navigator.share({ text }); await navigator.clipboard.writeText(text); toast(t('Kopyalandı')); } catch (e) { if (!e || e.name !== 'AbortError') toast(t('Paylaşılamadı')); }
    });
    const ho = $('#haftaOzet'), hs = $('#haftaSaat');
    const kur = async () => { S.ayar.haftaOzet = { acik: ho.checked, saat: hs.value || '19:00' }; saveState(); const ok = await setupWeeklySummary(true); if (ho.checked && !ok) { ho.checked = false; S.ayar.haftaOzet.acik = false; saveState(); toast(t('Bildirim izni verilmedi. Telefon ayarlarından Kur\'an Yolum için bildirimlere izin ver.')); } else if (ho.checked) toast(t('Tamam, her pazar {0}\'de hatırlatacağım.', hs.value)); };
    if (ho) { ho.onchange = kur; hs.onchange = () => { if (ho.checked) kur(); }; }
  };
  // Haftalık çocuk özeti bildirimi: önümüzdeki 4 pazar, seçilen saatte (yalnız ayarı açan profilde kurulur/silinir)
  const WEEK_ID = [7200, 7201, 7202, 7203];
  async function setupWeeklySummary(izinIste) {
    const ln = LN(), h = S.ayar.haftaOzet; if (!ln || !h) return false;
    try {
      await ln.cancel({ notifications: WEEK_ID.map(id => ({ id })) });
      if (!h.acik) return true;
      let izin = await ln.checkPermissions();
      if (izin.display !== 'granted' && izinIste) izin = await ln.requestPermissions();
      if (izin.display !== 'granted') return false;
      const [sa, dk] = (h.saat || '19:00').split(':').map(Number), l = [];
      const at = new Date(); at.setHours(sa, dk, 0, 0); at.setDate(at.getDate() + ((7 - at.getDay()) % 7));
      if (at.getTime() <= Date.now() + 60000) at.setDate(at.getDate() + 7);
      for (let i = 0; i < 4; i++) { const z = new Date(at); z.setDate(z.getDate() + 7 * i); l.push({ isExactNotification: false, id: WEEK_ID[i], title: t('Kur\'an Yolum'), body: t('📊 Haftalık çocuk özeti hazır. Bu hafta neler öğrendiklerine birlikte bakın.'), schedule: { at: z, allowWhileIdle: true }, extra: { git: 'ebeveynOzet' } }); }
      await ln.schedule({ notifications: l });
      return true;
    } catch (e) { console.warn('haftalık özet', e); return false; }
  }
  (() => { const ln = LN(); if (!ln || !ln.addListener) return;
    // EKRAN[g]: a notification left in the tray by an older version may name a screen that no longer exists
    try { Promise.resolve(ln.addListener('localNotificationActionPerformed', e => { const g = e && e.notification && e.notification.extra && e.notification.extra.git; if (g && EKRAN[g] && !isChildProfile()) navigateTo(g); })).catch(() => { }); } catch (e) { } })();
  // Reminders still scheduled by the removed meeting feature (ids 7300–7399 and 7400) are cancelled; its stored data is left as it is
  (async () => { const ln = LN(); if (!ln || !ln.cancel) return; try { await ln.cancel({ notifications: [...Array.from({ length: 100 }, (_, i) => 7300 + i), 7400].map(id => ({ id })) }); } catch (e) { } })();
  // Pazar ve pazartesi: çocuk profili olan büyüklere ana sayfada haftalık özet kartı
  function weeklySummaryCard() {
    const g = new Date().getDay(); if (g !== 0 && g !== 1) return '';
    if (!PR.liste.some(p => p.yas === 'kucuk' || p.yas === 'cocuk')) return '';
    if (S.ayar.haftaKartKapali && Date.now() - S.ayar.haftaKartKapali < 3 * GUN) return '';
    return `<section class="kart hafta-ozet-kart"><div><h2>${t('📊 Haftalık çocuk özeti hazır')}</h2><p>${t('Bu hafta neler öğrendiklerine birlikte bakın.')}</p></div>
      <div class="satir sola"><button class="btn" data-git="ebeveynOzet">${t('Özete bak')}</button><button class="btn ikincil" id="haftaKapat">${t('Sonra')}</button></div></section>`;
  }

  // Çocuk sûreleri: seçili kârinin sesleri telefona indirilir (yalnız Android uygulamasında)
  function surahAudioStatus(n) {
    if (!FS()) return null;
    const l = downloadList(currentReciter().klasor, n).concat(n !== 1 ? [ayahUrl('1:1')] : []);
    return { var: downloadedCount(l), toplam: l.length, indir: () => startDownload(l, '').then(() => { saveLocalAudio(); if (screenStack[screenStack.length - 1][0] === 'cocukDurak') renderScreen(); }) };
  }
  // Çocuk profili harf yolculuğunu bitirince: ebeveyn onayıyla tecvid derslerine geçiş
  async function switchToAdult(seviye) {
    if (!(await window.ebeveynKilidi())) return;
    const p = AKTIF(); p.yas = 'buyuk'; p.d = nowMs(); saveProfiles(); syncProfiles();
    (seviye === 'okur' ? ['e1', 'u0'] : ['e1']).forEach(id => { if (!isPassed(id)) S.ilerleme[id] = { en: 0, deneme: 0, gecti: true, atla: true }; });
    S.ayar.seviye = seviye === 'okur' ? 'okur' : 'harf'; saveState(); toast(t('Tecvid derslerine geçtin. Bârekallah!')); homePage();
  }

  // "What is in the app" list and tour button, shown on the Ben tab (adults)
  function introCard() {
    const k = [['📅', t('Bugünkü dersim'), t('Her gün buradan başla: tekrar, yeni ders, alıştırma.'), 'gunluk'],
      ['📖', t('Tecvid'), t('Bölümler sırayla açılır; biliyorsan doğrudan teste gir.'), 'tecvid'],
      ['🕌', t('Kur\'an'), t('Renkli tecvid, kâri sesi ve yapay zekâ okuma kontrolü.'), 'sureler'],
      ['🧭', t('Sûre sûre tecvid'), t('Ayet ayet: önce sen bul, sonra öğren.'), 'sureTecvidSec']];
    return `<details class="kart tanitim tanitim-ozet"><summary><b>${t('Uygulamada neler var?')}</b></summary>
      <div class="tanitim-izgara">${k.map(([ik, ad, ac, g]) => `<button data-git="${g}"><span>${ik}</span><b>${ad}</b><small>${ac}</small></button>`).join('')}</div>
      <p class="soluk kucukyazi">${PLAY_BUILD ? t('Ezber Kur\'an sekmesinde; testler Tecvid sekmesinde; ayarlar Ben sekmesinde.') : t('Ezber Kur\'an sekmesinde; testler Tecvid sekmesinde; ayarlar ve sınıf Ben sekmesinde.')}</p>
      <button class="btn kucuk ikincil" id="turAc">${t('🧭 Uygulama turu')}</button></details>`;
  }

  function startApp() {
    let secildi = false; try { secildi = sessionStorage.getItem('hk.secildi') === '1'; } catch (e) { }
    if (window.LetterRecording && LetterRecording.openLink()) return;
    if (PR.liste.length > 1 && !secildi) { screenStack = [['kimCalisiyor', []]]; renderScreen(); return; }
    if (!AKTIF().yas) { screenStack = [['hosgeldin', []]]; renderScreen(); return; }
    if (shouldAskLevel()) { screenStack = [['hosgeldin', ['seviye']]]; renderScreen(); return; }
    homePage();
  }
  // Play edition has no accounts: nothing links to these screens, and a stray call lands on the Ben tab
  if (PLAY_BUILD) ['hesap', 'hesapSil', 'sinif', 'sinifDetay', 'sinifRapor'].forEach(k => { EKRAN[k] = () => EKRAN.profil(); });
  showOpening();
  startApp();
  bindCloud();
  scheduleReminder(false);
  window.__TECVID = { CHILD: CHILD_MODE, PARENT_GATE, childLimitCheck, specialDayNow, shareRecording, KAYIT: RECORDINGS, eba: () => EBA, KELIME_MEAL_KAYNAK: WORD_MEAL_SOURCES, MUSHAF_RESIM: MUSHAF_IMAGE, yakinEsle: fuzzyMatch, canliTolerans: liveTolerance, canliOrtamKontrol: liveEnvironmentCheck, canliHizCarpani: liveSpeedFactor, tk: () => repeatState, TAKIP_HATA, MEAL_KAYNAK: MEAL_SOURCES, canliTest: { kur: o => { LIVE = o; }, durum: () => updateLiveStatus(), gec: () => liveSkipWord(), sira: () => markLiveOrder(), durdur: x => stopLive(x) }, git: (...a) => navigateTo(...a), ana: () => homePage(), S: () => S, PR: () => PR, COCUK: CHILD_MODE, mujdeHTML: encouragementHTML, soruUret: generateQuestion, anahtarlar: questionKeys, dogru: () => practiceSession && practiceSession.sorular[practiceSession.i] && practiceSession.sorular[practiceSession.i].dogru, U, kaydet: v => { S = v; saveState(); homePage(); } }; // test için
