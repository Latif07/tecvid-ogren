/* Kur'an Yolum — Ebeveyn özeti ve uygulama başlatma */
/* app.js bölündü: bu dosyalar sırayla yüklenir, aynı genel kapsamı paylaşır (bkz. TODO.md). */
'use strict';
  // ------------------------------------------------------------ ebeveyn özeti (çocuk profilleri)
  function profileData(p) {
    if (p.id === PR.aktif) return S;
    try { return JSON.parse(localStorage.getItem(p.id === 'p1' ? 'tecvid-ogren.v1' : 'tecvid-ogren.v1.' + p.id) || '{}'); } catch (e) { return {}; }
  }
  EKRAN.ebeveynOzet = function () {
    const cocuklar = PR.liste.filter(p => p.yas === 'kucuk' || p.yas === 'cocuk');
    const DURAK = CHILD_MODE ? CHILD_MODE.DURAK : [], hafta = nowMs() - 7 * GUN;
    const kart = p => {
      const v = profileData(p), c = v.cocuk || { d: {}, gun: {} }, d = c.d || {}, gun = c.gun || {};
      const buHaftaGun = Object.keys(gun).filter(k => new Date(k).getTime() >= hafta - GUN);
      const yildizHafta = buHaftaGun.reduce((a, k) => a + gun[k], 0);
      const durakHafta = Object.values(d).filter(x => x.t >= hafta).length;
      const harfTop = DURAK.filter(x => x.ada === 'harf').length, harf = c.gec && c.gec.harf ? harfTop : DURAK.filter(x => x.ada === 'harf' && d[x.id] && d[x.id].y).length;
      const sira = DURAK.find(x => !(d[x.id] && d[x.id].y));
      const kitap = DURAK.filter(x => x.page).sort((a, b) => a.page - b.page), kitapOk = kitap.filter(x => d[x.id] && d[x.id].y).length;
      const karisan = Object.entries(c.hata || {}).sort((a, b) => b[1] - a[1]).slice(0, 3);
      const dkHafta = Math.round(Object.entries(c.sure || {}).filter(([k]) => new Date(k).getTime() >= hafta - GUN).reduce((a, [, v]) => a + v, 0));
      const birlikte = p.yas === 'kucuk' ? `<p class="oneri">👨‍👩‍👧 ${t('4–6 yaşta en iyi öğrenme, sizin yanında olduğunuz kısa oturumlarla olur. Haftada 2 gün birlikte oturun; harfi sizin sesinizden duysun. 15 dakikadan sonra uygulama mola önerir.')}</p>` : '';
      const oneri = !buHaftaGun.length ? t('Bu hafta hiç çalışılmamış. Her gün 5 dakikalık tek bir durak yeterli.')
        : karisan.length ? t('Karıştırılan harfleri birlikte tekrar edin. Harfin sesini sizden duyması çok faydalıdır.') : t('Güzel gidiyor! Her gün kısa ve düzenli çalışmaya devam.');
      return `<article class="kart ozet-kart"><div class="profil-satir" style="padding:0">${avatar(p)}<div class="bad"><b>${esc(p.ad || t('Profil {0}', PR.liste.indexOf(p) + 1))}</b><small>${YAS_AD[p.yas]}</small></div></div>
        <div class="c-istat"><div><b>${buHaftaGun.length}/7</b><small>${t('bu hafta çalıştığı gün')}</small></div><div><b>★ ${yildizHafta}</b><small>${t('bu hafta yıldız')}</small></div><div><b>${durakHafta}</b><small>${t('bu hafta durak')}</small></div></div>
        <div class="grup-cubuk" style="margin-top:12px"><div class="satir-bilgi"><b>${t('Öğrenilen harfler')}</b><small>${harf}/${harfTop}</small></div><div class="pano-cubuk"><div style="width:${Math.round(harf / Math.max(1, harfTop) * 100)}%"></div></div></div>
        <div class="grup-cubuk" style="margin-top:8px"><div class="satir-bilgi"><b>${t('Elif-Ba kitabı')}</b><small>${t('{0}/{1} sayfa', kitapOk, kitap.length)}</small></div><div class="pano-cubuk"><div style="width:${Math.round(kitapOk / Math.max(1, kitap.length) * 100)}%"></div></div></div>
        <details class="kucukyazi ozet-sayfalar"><summary>${t('Sayfa sayfa')}</summary><ul class="karisan">${kitap.map(x => `<li>${d[x.id] && d[x.id].y ? '✓' : '○'} ${t('sayfa {0}', x.page)} · ${esc(x.ad)}</li>`).join('')}</ul></details>
        <p><b>${t('Sıradaki durak:')}</b> ${sira ? esc(sira.ad) : t('Hepsi bitti 🎉')}</p>
        ${karisan.length ? `<p><b>${t('En çok karıştırdığı:')}</b></p><ul class="karisan">${karisan.map(([k, n]) => { const [a, b] = k.split('|'); return `<li><span class="ar">${a}</span> ${t('yerine')} <span class="ar">${b}</span> <small class="soluk">${t('({0} kez)', n)}</small></li>`; }).join('')}</ul>` : ''}
        ${dkHafta ? `<p class="soluk kucukyazi">⏱️ ${t('Bu hafta uygulamada yaklaşık {0} dakika geçirdi.', dkHafta)}</p>` : ''}
        <p class="oneri">💡 ${oneri}</p>${birlikte}</article>`;
    };
    app.innerHTML = `${pageHeader(t('Çocuk özeti'))}<main>
      ${cocuklar.length ? cocuklar.map(kart).join('') : `<article class="kart"><p>${t('Henüz çocuk profili yok. Profiller bölümünden 4–6 ya da 7–12 yaş için profil ekleyebilirsin.')}</p><button class="btn" data-git="profiller">${t('Profiller')}</button></article>`}
      ${cocuklar.length && CHILD_MODE && CHILD_MODE.HarfSesSayi && CHILD_MODE.HarfSesSayi() === 0 ? `<article class="kart hesap-uyari"><div><h2>${t('🎙️ Harf sesleri henüz kaydedilmedi')}</h2><p>${t('Çocuğunuz harfleri sizin ya da hocasının sesinden duyarsa çok daha iyi öğrenir. Her harfi bir kez kaydetmeniz yeterli; “dinle ve bul” oyunları da açılır.')}</p></div><button class="btn" data-git="harfSesleri">${t('Harf seslerini kaydet')}</button></article>` : ''}
      ${cocuklar.length ? `<article class="kart"><h2>${t('📅 Haftalık hatırlatma')}</h2>${LN() ? `<p>${t('Her pazar akşamı bu özete birlikte bakmanız için telefonunuza bir bildirim gelsin.')}</p>
        <label class="anahtar-satir"><input type="checkbox" id="haftaOzet" ${(S.ayar.haftaOzet || {}).acik ? 'checked' : ''}> ${t('Pazar akşamı hatırlat')}</label>
        <input type="time" id="haftaSaat" value="${(S.ayar.haftaOzet || {}).saat || '19:00'}">` : `<p class="soluk">${t('Bildirim hatırlatması Android uygulamasında çalışır. Burada her pazar ve pazartesi ana sayfada bir kart görürsünüz.')}</p>`}</article>` : ''}
      <p class="soluk kucukyazi">${t('Özet bu telefondaki verilerden hazırlanır.')}</p></main>`;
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
    try { Promise.resolve(ln.addListener('localNotificationActionPerformed', e => { const g = e && e.notification && e.notification.extra && e.notification.extra.git; if (g && !isChildProfile()) navigateTo(g); })).catch(() => { }); } catch (e) { } })();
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

  // İlk kez açan yetişkine kısa tanıtım (kapatılabilir kart)
  function introCard() {
    if (S.ayar.tanitim) return '';
    const k = [['📅', t('Bugünkü dersim'), t('Her gün buradan başla: tekrar, yeni ders, alıştırma.'), 'gunluk'],
      ['📖', t('Tecvid'), t('Bölümler sırayla açılır; biliyorsan doğrudan teste gir.'), 'tecvid'],
      ['🕌', t('Kur\'an'), t('Renkli tecvid, kâri sesi ve yapay zekâ okuma kontrolü.'), 'sureler'],
      ['🧭', t('Sûre sûre tecvid'), t('Ayet ayet: önce sen bul, sonra öğren.'), 'sureTecvidSec']];
    return `<details class="kart tanitim tanitim-ozet"><summary><b>${t('👋 Hoş geldin! Uygulamada neler var?')}</b></summary>
      <div class="tanitim-izgara">${k.map(([ik, ad, ac, g]) => `<button data-git="${g}"><span>${ik}</span><b>${ad}</b><small>${ac}</small></button>`).join('')}</div>
      <p class="soluk kucukyazi">${t('Ezber Kur\'an sekmesinde; testler Tecvid sekmesinde; ayarlar ve sınıf Ben sekmesinde.')}</p>
      <button class="btn kucuk ikincil" id="turAc">${t('🧭 Uygulama turu')}</button> <button class="btn kucuk" id="tanitimKapat">${t('Anladım')}</button></details>`;   // collapsed by default so the first screen shows the main Elif-Ba card
  }

  function startApp() {
    let secildi = false; try { secildi = sessionStorage.getItem('hk.secildi') === '1'; } catch (e) { }
    if (PR.liste.length > 1 && !secildi) { screenStack = [['kimCalisiyor', []]]; renderScreen(); return; }
    if (!AKTIF().yas) { screenStack = [['hosgeldin', []]]; renderScreen(); return; }
    if (shouldAskLevel()) { screenStack = [['hosgeldin', ['seviye']]]; renderScreen(); return; }
    homePage();
  }
  showOpening();
  startApp();
  bindCloud();
  scheduleReminder(false);
  window.__TECVID = { CHILD: CHILD_MODE, PARENT_GATE, childLimitCheck, specialDayNow, shareRecording, KAYIT: RECORDINGS, eba: () => EBA, KELIME_MEAL_KAYNAK: WORD_MEAL_SOURCES, MUSHAF_RESIM: MUSHAF_IMAGE, yakinEsle: fuzzyMatch, canliTolerans: liveTolerance, canliOrtamKontrol: liveEnvironmentCheck, canliHizCarpani: liveSpeedFactor, tk: () => repeatState, TAKIP_HATA, MEAL_KAYNAK: MEAL_SOURCES, canliTest: { kur: o => { LIVE = o; }, durum: () => updateLiveStatus(), gec: () => liveSkipWord(), sira: () => markLiveOrder(), durdur: x => stopLive(x) }, git: (...a) => navigateTo(...a), ana: () => homePage(), S: () => S, PR: () => PR, COCUK: CHILD_MODE, mujdeHTML: encouragementHTML, soruUret: generateQuestion, anahtarlar: questionKeys, dogru: () => practiceSession && practiceSession.sorular[practiceSession.i] && practiceSession.sorular[practiceSession.i].dogru, U, kaydet: v => { S = v; saveState(); homePage(); } }; // test için
