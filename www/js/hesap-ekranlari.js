/* Kur'an Yolum — Hocamı bul, hatırlatma, hoş geldin, seviye tespiti, profiller, ilerleme tablosu, meşk */
/* app.js bölündü: bu dosyalar sırayla yüklenir, aynı genel kapsamı paylaşır (bkz. TODO.md). */
'use strict';
  // ------------------------------------------------------------ Hocamı bul (karar: claude/toplanti-2026-11-18-kuran-okuma-ve-hocami-bul.md)
  // Kullanıcı Fâtiha'yı okur; perde (oktavdan bağımsız), ses aralığı ve okuma süresi telefonda ölçülür, kârilerin aynı
  // ölçüleriyle (data/kari-ses.json, tools/kari-ses.js) karşılaştırılır. Ses kaydı saklanmaz, gönderilmez; yalnız 3 sayı kalır.
  let TEACHER_MATCH_RECORDING = null, TEACHER_MATCH_DATA = null;
  function loadTeacherMatchData() {
    const js = window.HocaBul ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'js/hocabul.js'; s.onload = ok; s.onerror = () => no(new Error(t('Yüklenemedi. İnternet bağlantını kontrol et.'))); document.head.appendChild(s); });
    const veri = TEACHER_MATCH_DATA ? Promise.resolve(TEACHER_MATCH_DATA) : fetch('data/kari-ses.json').then(r => { if (!r.ok) throw new Error(t('Kâri bilgisi yüklenemedi.')); return r.json(); }).then(j => (TEACHER_MATCH_DATA = j));
    return Promise.all([js, veri]);
  }
  async function decodeTeacherMatchAudio(blob) {   // kayıt → 16 kHz mono
    const AC = window.AudioContext || window.webkitAudioContext, ac = new AC(), buf = await blob.arrayBuffer();
    const ab = await new Promise((ok, no) => { const p = ac.decodeAudioData(buf, ok, no); if (p && p.then) p.then(ok, no); }); try { ac.close(); } catch (e) { }
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext, oac = new OAC(1, Math.max(1, Math.ceil(ab.duration * 16000)), 16000);
    const src = oac.createBufferSource(); src.buffer = ab; src.connect(oac.destination); src.start(); return (await oac.startRendering()).getChannelData(0);
  }
  function teacherMatchResults(u, mucevved) {
    const v = (TEACHER_MATCH_DATA && TEACHER_MATCH_DATA.kariler) || {};
    // Öğretim kayıtlarında kârinin arasında tekrar eden sesler olabilir; ölçü karışmasın diye karşılaştırmaya katılmaz
    const prof = RECITERS.filter(k => v[k.id] && !['husary_muallim', 'minshawy_teacher'].includes(k.id) && (mucevved || !/mujawwad/i.test(k.id))).map(k => Object.assign({ id: k.id }, v[k.id]));
    const hepsi = window.HocaBul.enYakin(u, prof, prof.length), l = [], adlar = new Set();
    for (const x of hepsi) { const k = RECITERS.find(y => y.id === x.kari.id); if (adlar.has(k.ad)) continue; adlar.add(k.ad); l.push(Object.assign({ k }, x)); if (l.length === 3) break; }
    return l;
  }
  function teacherMatchExplanation(x) {
    const p = Math.abs(x.perdeFark), l = [];
    l.push(p < 1 ? t('Perden çok yakın') : p < 2.5 ? t('Perden yakın') : x.perdeFark > 0 ? t('Senin perden biraz daha tiz') : t('Senin perden biraz daha pes'));
    if (x.oktav) l.push(x.oktav > 0 ? t('sesin bir oktav tiz; bu doğal, aynı perdede okursun') : t('sesin bir oktav pes; bu doğal, aynı perdede okursun'));
    const h = x.hizOran; l.push(h > 0.87 && h < 1.15 ? t('hızın benzer') : h >= 1.15 ? t('o senden yavaş okuyor') : t('o senden hızlı okuyor'));
    if (Math.abs(x.aralikFark) >= 3) l.push(x.aralikFark > 0 ? t('sesin daha çok iniş çıkış yapıyor') : t('onun sesi daha çok iniş çıkış yapıyor'));
    return l.join(' · ');
  }
  EKRAN.hocamiBul = function (kariEkrani) {
    // Artık Kâri ekranının "Sesime göre bul" sekmesi; eski bağlantılar da oraya gider
    if (!kariEkrani) { RECITER_IN_TAB = false; screenStack[screenStack.length - 1] = ['kariSec', ['bul']]; return renderScreen(); }
    const son = S.hocaBul, mucevved = !!(S.ayar.hbMucevved);
    app.innerHTML = `${RECITER_IN_TAB ? pageHeader(t('Kur\'an')) : pageHeader(t('Kâri (hoca sesi)'))}<main>${RECITER_IN_TAB ? quranTabs('kuranDinle') : ''}${reciterHeader('bul')}
      <article class="kart"><p>${t('Fâtiha\'yı baştan sona oku; sesinin perdesine ve okuma hızına en yakın 3 kâriyi bulalım. Kendi perdende okuyan bir kâriyi dinleyip taklit etmek daha kolaydır.')}</p>
        <p class="soluk kucukyazi">${t('Bu öneri yalnız sesin perdesine ve hızına göredir; okuyuşun ya da kârinin güzelliği hakkında bir hüküm değildir.')}</p>
        <p class="soluk kucukyazi">🔒 ${t('Kaydın telefonda ölçülür, hiçbir yere gönderilmez ve saklanmaz.')}</p></article>
      <article class="kart"><div class="ayet hb-fatiha" dir="rtl" lang="ar" id="hbMetin"><span class="soluk">${t('Yükleniyor…')}</span></div>
        <div class="satir"><button class="btn genis" id="hbOku">🎤 ${son ? t('Tekrar oku') : t('Okumaya başla')}</button></div>
        <p class="soluk kucukyazi ortala" id="hbDurum">${t('Sessiz bir yerde, her zamanki sesinle oku. Bitince "Bitir"e dokun.')}</p></article>
      <div id="hbSonuc"></div>
      <label class="hb-secenek"><input type="checkbox" id="hbMuc" ${mucevved ? 'checked' : ''}> ${t('Mücevved (makamlı) kayıtları da kat')}</label>
    </main>`;
    bindReciterTab();
    const metin = () => { const x = SURAH(1); if (!x) return; const yer = $('#hbMetin'); if (yer) yer.innerHTML = x.ayet.map((a, i) => `${esc(ayahText(`1:${i + 1}`))} <span class="ayet-no">﴿${(i + 1).toLocaleString('ar-EG')}﴾</span>`).join(' '); };
    if (SURAH(1)) metin(); else loadSurah(1).then(metin).catch(() => { });
    const goster = () => {
      const yer = $('#hbSonuc'); if (!yer || !S.hocaBul) return;
      loadTeacherMatchData().then(() => {
        const u = S.hocaBul, l = teacherMatchResults(u, !!S.ayar.hbMucevved);
        if (!l.length) { yer.innerHTML = `<p class="hata">${t('Kâri bilgisi yüklenemedi.')}</p>`; return; }
        yer.innerHTML = `<h2 class="baslik">${t('Sesine en yakın 3 kâri')}</h2>
          ${l.map(x => `<article class="kart hb-kari"><div class="hb-kari-ust"><div><b>${esc(x.k.ad)}</b><small class="soluk">${esc(x.k.tur)}</small></div>${x.k.id === currentReciter().id ? `<span class="rozet ok">✓ ${t('Kârin')}</span>` : ''}</div>
            <p class="hb-neden">${teacherMatchExplanation(x)}</p>
            <div class="satir sola"><button class="btn ikincil" data-hb-dinle="${x.k.id}">▶ ${t('Dinle')}</button>${x.k.id === currentReciter().id ? '' : `<button class="btn" data-hb-sec="${x.k.id}">${t('Bunu kârim yap')}</button>`}</div></article>`).join('')}
          <p class="soluk kucukyazi">${t('Senin ölçülerin: ortanca perde yaklaşık {0} Hz · Fâtiha\'yı {1} sn\'de okudun (duraklar hariç).', u.hz, Math.round(u.sure))}</p>`;
        yer.querySelectorAll('[data-hb-dinle]').forEach(b => b.onclick = () => { const k = RECITERS.find(y => y.id === b.dataset.hbDinle); cal(ayahUrl('1:2', k.klasor), b); });
        yer.querySelectorAll('[data-hb-sec]').forEach(b => b.onclick = () => { S.ayar.kari = b.dataset.hbSec; saveState(); toast(t('Kâri seçildi: ') + currentReciter().ad); renderScreen(); });
      }).catch(e => { yer.innerHTML = `<p class="hata">${esc(e.message)}</p>`; });
    };
    loadTeacherMatchData().catch(() => { }); goster();
    $('#hbMuc').onchange = e => { S.ayar.hbMucevved = e.target.checked; saveState(); goster(); };
    $('#hbOku').onclick = async ev => {
      const btn = ev.currentTarget, durum = $('#hbDurum');
      if (TEACHER_MATCH_RECORDING) { TEACHER_MATCH_RECORDING.stop(); return; }
      if (!navigator.mediaDevices || !window.MediaRecorder) return toast(t('Bu cihazda ses kaydı desteklenmiyor.'));
      loadTeacherMatchData().catch(() => { });
      let akis; try { akis = await openScreenMic({ echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 }, btn); } catch (e) { return toast(t('Mikrofon izni verilmedi. Telefon ayarlarından Kur\'an Yolum için mikrofon iznini aç.')); }
      if (!akis) return;
      const parca = [], rec = new MediaRecorder(akis); TEACHER_MATCH_RECORDING = rec; dropOnLeave(rec, akis, () => { TEACHER_MATCH_RECORDING = null; }); const bas = Date.now();
      btn.textContent = '⏹ ' + t('Bitir'); btn.classList.add('kirmizi-btn', 'kaydediyor'); durum.textContent = t('🎙️ Dinliyorum… Fâtiha\'yı oku, bitince "Bitir"e dokun.');
      const z = setTimeout(() => rec.state !== 'inactive' && rec.stop(), 120000);
      rec.ondataavailable = e => { if (e.data && e.data.size) parca.push(e.data); };
      rec.onstop = async () => {
        clearTimeout(z); akis.getTracks().forEach(x => x.stop()); TEACHER_MATCH_RECORDING = null;
        btn.textContent = '🎤 ' + t('Tekrar oku'); btn.classList.remove('kirmizi-btn', 'kaydediyor');
        if (!document.body.contains(durum)) return;
        if (Date.now() - bas < 8000) { durum.textContent = t('Çok kısa oldu. Fâtiha\'nın tamamını, yedi ayeti oku.'); return; }
        durum.textContent = t('Sesin ölçülüyor…');
        try {
          await loadTeacherMatchData(); const ses = await decodeTeacherMatchAudio(new Blob(parca, { type: rec.mimeType || 'audio/webm' }));
          await new Promise(r => setTimeout(r, 30));
          const o = window.HocaBul.ozellik(ses);
          if (!o) { durum.textContent = t('Sesin net duyulamadı. Telefonu biraz yaklaştırıp sessiz bir yerde tekrar dene.'); return; }
          const kSure = Object.values(TEACHER_MATCH_DATA.kariler).map(x => x.sure).sort((a, b) => a - b), enKisa = kSure[0] || 20;
          if (o.sure < enKisa * 0.55) { durum.textContent = t('Fâtiha\'nın tamamını okumamışsın gibi görünüyor. Hızı doğru ölçmek için yedi ayetin hepsini oku.'); return; }
          S.hocaBul = { perde: o.perde, aralik: o.aralik, sure: o.sure, hz: o.hz, t: nowMs() }; saveState();
          durum.textContent = t('Sessiz bir yerde, her zamanki sesinle oku. Bitince "Bitir"e dokun.'); goster();
          setTimeout(() => { const y = $('#hbSonuc'); if (y) y.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 200);
        } catch (e) { durum.textContent = e.message || t('Ölçülemedi.'); }
      };
      rec.start();
    };
  };

  // Google ile girişte profil resmi (yalnız büyük profilleri; çocuk modunda maskot kalır)
  const accountPicture = (k, harf) => k && k.photoURL ? `<img class="hesap-resim" src="${esc(k.photoURL)}" alt="" referrerpolicy="no-referrer" onerror="this.replaceWith(document.createTextNode('${esc((harf || '?').replace(/'/g, ''))}'))">` : esc(harf || '?');
  // First day: one line instead of a row of zeros
  const firstLessonCard = () => `<section class="kart first-lesson"><b>${t('İlk dersini bitir')}</b><p class="soluk">${t('İlerlemen burada görünecek.')}</p></section>`;
  EKRAN.profil = function () {
    const k = B() && B().kullanici();
    const gecilen = U.filter(u => isPassed(u.id)).length;
    const ezb = Object.values(S.ezber || {}).filter(e => e.tam).length;
    const ad = AKTIF().ad || (k ? (k.displayName || k.email || '') : t('Profil {0}', PR.liste.indexOf(AKTIF()) + 1));
    const satir = (git_, baslik, alt) => `<button class="ben-satir" data-git="${git_}"><span class="bad"><b>${baslik}</b>${alt ? `<small>${alt}</small>` : ''}</span>${IKON.ok}</button>`;
    const ayar = (bol, ik, baslik, ozet) => `<button class="ben-satir" data-ayar-ac="${bol}"><span class="ben-ik">${IKON[ik]}</span><span class="bad"><b>${baslik}</b></span><small class="ben-ozet">${ozet}</small>${IKON.ok}</button>`;
    const tema = S.ayar.tema || 'sistem';
    app.innerHTML = `${pageHeader(t('Ben'))}<main>
      <section class="ben-ust"><div class="avatar">${accountPicture(isChildProfile() ? null : k, (ad || '?')[0].toUpperCase())}</div>
        <div><h2>${esc(ad)}</h2><p class="soluk">${k ? t('Hesaba giriş yapıldı · ilerleme yedekleniyor') : t('Verilerin sadece bu telefonda')}</p></div></section>
      ${!gecilen && !S.gecmis.length && !ezb && !S.seri.gun ? firstLessonCard() : `<div class="istatler kart"><div><b>${gecilen}/${U.length}</b><small>${t('bölüm')}</small></div><div><b>${S.gecmis.length}</b><small>${t('test')}</small></div><div><b>${ezb}</b><small>${t('ezber sûre')}</small></div><div><b>${S.seri.gun || 0}</b><small>${t('gün seri')}</small></div></div>`}
      <section class="kart ben-grup">
        ${isChildProfile() ? '' : satir('ilerleme', t('İlerleme tablosu'), t('Bölümler, okuma, hatalar ve zayıf konular'))}
        ${isChildProfile() ? satir('okumaRaporu', t('Okuma raporu'), t('Okuyuşundaki hatalar ve gelişimin')) : ''}
        ${isChildProfile() ? '' : satir('seviyeTespit', t('Seviyeni yeniden belirle'), t('3 kısa soru; istersen uzun test'))}
        ${S.ayar.mesk ? satir('mesk', t('Meşk'), t('Hoca okur, sen tekrar edersin')) : ''}
        ${isChildProfile() ? '' : satir('anaDuzenle', t('Ana sayfayı düzenle'), t('Kartlar, sıra ve hızlı erişim'))}
        ${PLAY_BUILD ? '' : satir('sinif', t('Sınıf (hoca–öğrenci)'), studentClasses().length ? studentClasses().map(c => esc(c.sinifAd || c.kod)).join(', ') : t('Katıl ya da sınıf aç'))}
      </section>
      <section class="kart ben-grup">
        ${satir('profiller', t('Profiller ve çocuk modu'), t('{0} profil · şu an: {1}', PR.liste.length, esc(AKTIF().ad || t('Profil 1')) + ' (' + (YAS_AD[AKTIF().yas] || '—') + ')'))}
        ${PR.liste.some(p => p.yas === 'kucuk' || p.yas === 'cocuk') ? satir('ebeveynOzet', t('Çocuk özeti'), t('Haftası, çalıştıkları, karıştırdığı harfler; paylaş')) : ''}
        ${PLAY_BUILD ? '' : satir('hesap', k ? t('Hesabım') : t('Giriş yap / Hesap aç'), k ? esc(k.email || '') : t('İlerlemen kaybolmasın'))}
        ${isChildProfile() ? '' : satir('feedback', t('Yorum yaz'), t('Görüşünü ve isteğini bize gönder'))}
        ${satir('gizlilik', t('Gizlilik bilgisi'), t('Neler saklanır, kim görür, nasıl silinir'))}
      </section>
      ${isChildProfile() ? '' : introCard()}
      <h2 class="ben-baslik">${t('Ayarlar')}</h2>
      <section class="kart ben-grup">
        ${ayar('g', 'gorunum', t('Görünüm'), esc(({ sistem: t('Telefona göre'), acik: t('Açık'), koyu: t('Koyu') })[tema] || ''))}
        ${ayar('s', 'ses', t('Ses, kâri ve meşk'), esc(currentReciter().ad.split(' ').slice(-1)[0]) + ' · ' + (S.ayar.hiz || 1) + '×')}
        ${ayar('h', 'zil', t('Hatırlatma'), (S.ayar.hatirlat || {}).acik ? esc(S.ayar.hatirlat.saat || '') : t('Kapalı'))}
        ${ayar('d', 'dil', t('Dil / Language'), DIL === 'en' ? 'English' : 'Türkçe')}
        ${ayar('y', 'bulut', PLAY_BUILD ? t('Yedek') : t('Hesap ve yedek'), '')}
      </section>
      <p class="ben-dip soluk kucukyazi"><button class="link" data-git="yenilikler">${t('Yenilikler')}</button>${installable() ? ` · <button class="link" id="profilYukle">${t('Uygulama olarak yükle')}</button>` : ''}${FS() ? ` · <button class="link" data-git="indir">${t('İnternetsiz ses')}</button>` : ''} · ${esc(versionText())}</p>
    </main>`;
    const pyk = $('#profilYukle'); if (pyk) pyk.onclick = installPwa;
    const tur = $('#turAc'); if (tur) tur.onclick = () => openAppTour();
    app.querySelectorAll('[data-ayar-ac]').forEach(b => b.onclick = () => { SETTINGS_OPEN.clear(); SETTINGS_OPEN.add(b.dataset.ayarAc); navigateTo('ayarlar'); });
  };

  // ------------------------------------------------------------ delete the account
  const profileKey = id => id === 'p1' ? 'tecvid-ogren.v1' : 'tecvid-ogren.v1.' + id;
  const readProfileData = id => { if (id === PR.aktif) return S; try { return JSON.parse(localStorage.getItem(profileKey(id)) || 'null') || {}; } catch (e) { return {}; } };
  const writeProfileData = (id, d) => { try { localStorage.setItem(profileKey(id), JSON.stringify(d)); } catch (e) { throw new Error(t('Kaydedilemedi: ') + e.message); } };
  // A deleted profile's class codes go to another profile, so account deletion still finds them
  function handOverCodes(from, codes) {
    if (from !== PR.aktif) { S.joinedCodes = [...new Set([...knownClassCodes(S), ...codes])]; saveState(); return; }
    const to = PR.liste.find(p => p.id !== from); if (!to) return;
    const d = readProfileData(to.id); d.joinedCodes = [...new Set([...knownClassCodes(d), ...codes])]; try { writeProfileData(to.id, d); } catch (e) { }
  }
  // Brings every profile's cloud progress to this phone (sync only downloads the open profile) before the cloud copy is deleted
  async function downloadAllProfiles() {
    for (const p of PR.liste) {
      const remote = await B().indir(p.id); if (!remote) continue;
      const merged = birlestir(Object.assign(bos(), readProfileData(p.id)), Object.assign(bos(), remote));
      if (p.id === PR.aktif) S = merged;
      writeProfileData(p.id, merged);
    }
  }
  // Empties a voice-recording database without creating it when it does not exist
  const clearDatabase = name => new Promise(done => {
    try {
      const r = indexedDB.open(name); r.onupgradeneeded = () => r.transaction.abort(); r.onerror = () => done(); r.onblocked = () => done();
      r.onsuccess = () => { const db = r.result, stores = [...db.objectStoreNames]; if (!stores.length) { db.close(); return done(); } const x = db.transaction(stores, 'readwrite'); stores.forEach(s => x.objectStore(s).clear()); x.oncomplete = x.onerror = x.onabort = () => { db.close(); done(); }; };
    } catch (e) { done(); }
  });
  // Everything the user made on this phone; language, theme and downloaded reciter audio stay
  async function eraseLocalData() {
    // 'meetings.v1' (+ its '.broken' copy) belongs to the removed meeting feature: the app no longer reads or deletes it
    const keep = ['tecvid-ogren.meetings.v1', 'tecvid-ogren.meetings.v1.broken', 'tecvid-ogren.dil', 'tecvid-ogren.tema', 'tecvid-ogren.renk', 'tecvid-ogren.ses', OFFLINE_WANTED, OFFLINE_HIDDEN];
    try { Object.keys(localStorage).filter(k => /^(tecvid-ogren|hk)\./.test(k) && !keep.includes(k)).forEach(k => localStorage.removeItem(k)); } catch (e) { }
    // The app takes colour and theme from the profile state (the keys above only paint the first frame): carry them into the fresh one
    try { localStorage.setItem('tecvid-ogren.v1', JSON.stringify({ ayar: { renk: S.ayar.renk, tema: S.ayar.tema } })); } catch (e) { }
    const ln = LN(); if (ln) { try { await ln.cancel({ notifications: [...REMINDER_ID, ...WEEK_ID].map(id => ({ id })) }); } catch (e) { } }
    await Promise.all(['tecvid-notses', 'husn-harf-ses'].map(clearDatabase));
  }
  EKRAN.hesapSil = function () {
    if (!B() || !B().hazir || !signedIn()) return EKRAN.hesap();
    const k = B().kullanici(), withPassword = B().hesapTuru() === 'password';
    app.innerHTML = `${pageHeader(t('Hesabımı sil'))}<main>
      <article class="kart"><h2>${esc(k.email || k.displayName || t('Hesap'))}</h2>
        <p>${t('Hesabın ve sunucudaki verilerin kalıcı olarak silinir. Geri alınamaz.')}</p>
        <ul><li>${PR.liste.length > 1 ? t('{0} profilin ilerlemesi ve notları (çocuk profilleri dahil)', PR.liste.length) : t('İlerlemen ve notların')}</li><li>${t('Katıldığın sınıflardaki kaydın ve gönderdiğin ses kayıtları')}</li><li id="delOwn" hidden></li></ul></article>
      <article class="kart form">
        ${withPassword ? `<label>${t('Onay için şifreni yaz')}<input id="delPassword" type="password" autocomplete="current-password"></label>` : `<p>${t('Onay için Google hesabını bir kez daha seçmen istenecek.')}</p>`}
        <label class="secim-satir"><input type="checkbox" id="delLocal"> ${t('Bu telefondaki ilerlemeyi de sil')}</label>
        <p class="soluk kucukyazi">${t('İşaretlemezsen ilerlemen yalnızca bu telefonda kalır; uygulamayı hesapsız kullanmaya devam edersin.')}</p>
        <p class="hata" id="delError" role="alert"></p>
        <button class="btn genis ikincil" id="delRetry" hidden>${t('Tekrar dene')}</button>
        <button class="btn genis tehlike" id="delOk" disabled>${t('Hesabımı kalıcı olarak sil')}</button>
        <button class="btn genis ikincil" id="delCancel">${t('Vazgeç')}</button></article></main>`;
    const btn = $('#delOk'), fail = m => { const e = $('#delError'); if (e) e.textContent = m || ''; };
    let own = null;   // classes the user teaches: the button opens only once they are known
    const loadOwn = async () => {
      btn.disabled = true; $('#delRetry').hidden = true; fail();
      try { own = await B().siniflarim(); } catch (x) { fail(x.message); if ($('#delRetry')) $('#delRetry').hidden = false; return; }
      const li = $('#delOwn'); if (!li) return;
      if (own.length) { li.hidden = false; li.innerHTML = `<b>${esc(ownText())}</b>`; }
      btn.disabled = false;
    };
    const ownText = () => t('Hocası olduğun {0} sınıf: {1}. Öğrencilerin için de kapanır.', own.length, own.map(c => c.ad || c.kod).join(', '));
    $('#delRetry').onclick = loadOwn; loadOwn();
    $('#delCancel').onclick = goBack;
    btn.onclick = async () => {
      const password = withPassword ? $('#delPassword').value : '', local = $('#delLocal').checked; fail();
      if (withPassword && !password) return fail(t('Şifreni yaz.'));
      if (isChildProfile()) { window.ebeveynPin.kilitle(); if (!(await askParentLock())) return; }
      const text = local ? t('Hesabın ve bu telefondaki bütün profiller silinecek. Geri alınamaz.') : t('Hesabın ve sunucudaki verilerin silinecek. Geri alınamaz.');
      if (!(await confirmDialog(t('Hesabın silinsin mi?'), text + (own.length ? ' ' + ownText() : ''), t('Evet, sil')))) return;
      // Covers the whole screen: leaving half way (back button, profile switch) must not be possible
      const cover = document.createElement('div'); cover.className = 'modal-arka delete-cover'; cover.setAttribute('role', 'alertdialog'); cover.setAttribute('aria-modal', 'true');
      cover.innerHTML = `<div class="modal kart"><h2>${t('Hesabın siliniyor…')}</h2><p>${t('Uygulamayı kapatma.')}</p></div>`; document.body.appendChild(cover);
      if (document.activeElement) document.activeElement.blur();
      const wasPartial = accountDeleting;   // still set from an earlier attempt that stopped half way
      accountDeleting = true; clearTimeout(yuklemeZamanlayici);
      try {
        await B().hesapDogrula(password);   // first: a Google window may only open straight after the tap
        for (let i = 0; esitleniyor && i < 150; i++) await new Promise(r => setTimeout(r, 100));
        if (esitleniyor) throw new Error(t('Eşitleme bitmedi; bağlantını kontrol et.'));
        if (!local) await downloadAllProfiles();
        await B().hesapSil(PR.liste.flatMap(p => knownClassCodes(readProfileData(p.id))), password);
      } catch (x) {
        cover.remove(); const partial = x.partial || wasPartial;
        if (!partial) accountDeleting = false;   // after a partial deletion nothing is uploaded until the app is opened again
        fail(x.message + ' ' + (partial ? t('Verilerinin bir kısmı silindi ama hesabın duruyor. Bitirmek için tekrar dene.') : t('Hesabın silinmedi; tekrar deneyebilirsin.'))); return;
      }
      if (local) { await eraseLocalData(); location.reload(); return; }
      Object.keys(SB).forEach(c => delete SB[c]);
      PR.liste.forEach(p => { const d = readProfileData(p.id); d.siniflar = []; d.joinedCodes = []; delete d.sinif; try { writeProfileData(p.id, d); } catch (e) { } });
      accountDeleting = false; cover.remove(); toast(t('Hesabın silindi')); homePage();
    };
  };

  const SETTINGS_OPEN = new Set();   // Ayarlar'da açık bölümler (ekran yeniden çizilince kapanmasın)
  // Comment to the developer: sent straight to the cloud; the Play edition (no cloud) uses the share sheet
  let feedbackDraft = { text: '', name: '' };
  const feedbackInfo = () => {
    let errs = ''; try { errs = (JSON.parse(localStorage.getItem('tecvid-ogren.hatalar') || '[]') || []).slice(-5).join('\n'); } catch (e) { }
    return `${versionText()}\n${navigator.userAgent}${errs ? '\n' + errs : ''}`;
  };
  const shareFeedback = () => {
    const body = `${feedbackDraft.text.trim()}\n\n--\n${feedbackInfo()}`;
    if (navigator.share) navigator.share({ title: t('Kur\'an Yolum geri bildirimi'), text: body }).catch(() => { });
    else if (navigator.clipboard) navigator.clipboard.writeText(body).then(() => toast(t('Kopyalandı; istediğin yere yapıştırabilirsin.'))).catch(() => { });
    window.__feedbackText = body;
  };
  const cloudForFeedback = () => new Promise((ok, no) => {
    if (window.Bulut) return ok(window.Bulut);
    const timer = setTimeout(() => no(new Error(t('İnternet bağlantısı yok.'))), 15000);
    window.addEventListener('bulut-hazir', () => { clearTimeout(timer); ok(window.Bulut); }, { once: true });
    if (window.bulutYukle) window.bulutYukle();
  });
  EKRAN.feedback = function () {
    if (isChildProfile()) { app.innerHTML = `${pageHeader(t('Yorum yaz'))}<main><p class="soluk">${t('Yorum göndermeyi bir büyüğün yapmalı.')}</p></main>`; return; }
    app.innerHTML = `${pageHeader(t('Yorum yaz'))}<main><article class="kart geri-bildirim">
        <p>${t('Beğendiğin, eksik bulduğun ya da istediğin bir şeyi yaz.')}</p>
        <textarea id="gbMetin" rows="6" maxlength="1500" placeholder="${t('Mesajın…')}" aria-label="${t('Mesajın…')}">${esc(feedbackDraft.text)}</textarea>
        ${PLAY_BUILD ? '' : `<label class="alan"><span>${t('Adın (istersen)')}</span><input id="gbAd" maxlength="60" value="${esc(feedbackDraft.name)}" autocomplete="name"></label>`}
        <button class="btn gb-gonder" id="gbGonder">${t('Gönder')}</button>
        <button class="btn ikincil gb-gonder" id="gbPaylas" hidden>${t('Başka yolla gönder')}</button>
        <p class="soluk kucukyazi">${PLAY_BUILD ? t('Sürüm ve cihaz bilgisi otomatik eklenir; göndereceğin uygulamayı (mesaj, e-posta) sen seçersin.') : t('Mesajın, sürüm ve cihaz bilgisiyle birlikte yalnız geliştiriciye gider. Cevap istersen iletişim bilgini de yaz.')}</p>
      </article></main>`;
    $('#gbMetin').oninput = e => { feedbackDraft.text = e.target.value; };
    if ($('#gbAd')) $('#gbAd').oninput = e => { feedbackDraft.name = e.target.value; };
    $('#gbPaylas').onclick = shareFeedback;
    $('#gbGonder').onclick = async () => {
      const text = feedbackDraft.text.trim(), button = $('#gbGonder');
      if (!text) return toast(t('Önce bir mesaj yaz.'));
      if (PLAY_BUILD) return shareFeedback();
      button.disabled = true;
      try {
        if (!navigator.onLine) throw new Error(t('İnternet bağlantısı yok.'));
        await (await cloudForFeedback()).feedbackSend({ text, name: feedbackDraft.name.trim(), info: feedbackInfo() });
        feedbackDraft = { text: '', name: feedbackDraft.name };
        if ($('#gbMetin')) $('#gbMetin').value = '';
        toast(t('Yorumun gönderildi. Teşekkürler!'));
      } catch (e) {
        toast(e.message || t('Şu an gönderilemedi.'));
        if ($('#gbPaylas')) $('#gbPaylas').hidden = false;
      }
      button.disabled = false;
    };
  };

  EKRAN.ayarlar = function () {
    const yedek = JSON.stringify(S);
    const hk = B() && B().kullanici();
    const tema = S.ayar.tema || 'sistem';
    const hat = S.ayar.hatirlat || { acik: false, saat: '20:00' };
    app.innerHTML = `${pageHeader(t('Ayarlar'))}<main>
      <details class="kart ayar-bolum" data-bol="g"><summary><span class="ayar-ik">${IKON.gorunum}</span><span class="ayar-bas"><b>${t('Görünüm')}</b><small>${esc([({ sistem: t('Telefona göre'), acik: t('Açık'), koyu: t('Koyu') })[tema] || '', (S.ayar.yazim || 'tr') === 'tr' ? t('Türkiye mushafı') : t('Medine mushafı')].join(' · '))}</small></span></summary>
        <div class="ayar-govde">
        <p><b>${t('Tema')}</b></p>
        <div class="satir sola">${[['sistem', t('Telefona göre')], ['acik', t('☀️ Açık')], ['koyu', t('🌙 Koyu')]].map(([v, ad]) => `<button class="btn ${tema === v ? '' : 'ikincil'}" data-tema="${v}">${ad}</button>`).join('')}</div>
        <p style="margin-top:16px"><b>${t('Renk')}</b></p>
        <div class="renkler">${[['yesil', '#0f5a47', t('Yeşil')], ['lacivert', '#1d3f72', t('Lacivert')], ['bordo', '#7a1f2b', t('Bordo')], ['mor', '#4b2a7a', t('Mor')], ['sepya', '#6b4423', t('Sepya')], ['kalem', 'linear-gradient(135deg,#f7f0e4 0 45%,#6e2a3a 45%)', t('Krem-bordo')]].map(([v, c, ad]) => `<button class="${(S.ayar.renk || 'yesil') === v ? 'aktif' : ''}" data-renk="${v}" style="background:${c}" title="${ad}" aria-label="${ad}">${(S.ayar.renk || 'yesil') === v ? '✓' : ''}</button>`).join('')}</div>
        <p style="margin-top:16px"><b>${t('Yazı boyutu')}</b></p>
        <div class="satir sola">${[[0.9, 'A−'], [1, 'A'], [1.15, 'A+'], [1.3, 'A++']].map(([v, ad]) => `<button class="btn ${(S.ayar.yazi || 1) === v ? '' : 'ikincil'}" data-yazi="${v}">${ad}</button>`).join('')}</div>
        <p style="margin-top:12px"><b>${t('Görünüm kolaylığı')}</b></p>
        <div class="satir sola"><button class="btn ${S.ayar.yuksekKontrast ? '' : 'ikincil'}" id="ayKontrast" aria-pressed="${!!S.ayar.yuksekKontrast}">${t('Yüksek kontrast')}</button><button class="btn ${S.ayar.hareketAzalt ? '' : 'ikincil'}" id="ayHareket" aria-pressed="${!!S.ayar.hareketAzalt}">${t('Hareketi azalt')}</button></div>
        <p style="margin-top:12px"><b>${t('Arapça yazı boyutu')}</b></p>
        <div class="satir sola">${[[0.85, '−'], [1, ''], [1.2, '+'], [1.4, '++']].map(([v, ek]) => `<button class="btn ${(S.ayar.arYazi || 1) === v ? '' : 'ikincil'}" data-aryazi="${v}"><span class="ar" style="font-size:1.2em;line-height:1">ع</span>${ek}</button>`).join('')}</div>
        <p style="margin-top:16px"><b>${t('Mushaf yazımı')}</b></p>
        <p class="soluk">${t('Türkiye: Diyanet mushafındaki gibi (med işaretleri, esre-i memdûde, durak işaretleri). Medine: Medine mushafı yazımı.')}</p>
        <div class="satir sola">${[['tr', t('Türkiye (Diyanet)')], ['medine', t('Medine')]].map(([v, ad]) => `<button class="btn ${(S.ayar.yazim || 'tr') === v ? '' : 'ikincil'}" data-yazim="${v}">${ad}</button>`).join('')}</div>
        <p style="margin-top:16px"><b>${t('Renkli tecvid yazısı')}</b></p>
        <p class="soluk">${t('Örnek ayetlerde her tecvid kuralı kendi rengiyle gösterilir. Testlerde renkler cevabı ele vermesin diye cevaptan sonra görünür.')}</p>
        <div class="satir sola"><button class="btn ${S.ayar.renkli ? '' : 'ikincil'}" data-renkli="1">${t('Açık')}</button><button class="btn ${S.ayar.renkli ? 'ikincil' : ''}" data-renkli="0">${t('Kapalı')}</button></div>
        <div class="ayet" dir="rtl" lang="ar" style="margin-top:12px">${['109:3', '96:2'].map(r => fullWordHTML(r)).join(' ۝ ')}</div>
        ${legendHTML()}<p style="margin-top:16px"><b>${t('Günün sorusu (ana sayfa)')}</b></p><p class="soluk">${t('Ana sayfada her gün bir soru. Kapatırsan ana sayfada görünmez.')}</p>
        <div class="satir sola"><button class="btn ${S.ayar.gsGizle ? 'ikincil' : ''}" data-gsgiz="0">${t('Göster')}</button><button class="btn ${S.ayar.gsGizle ? '' : 'ikincil'}" data-gsgiz="1">${t('Gizle')}</button></div></div></details>
      <details class="kart ayar-bolum" data-bol="s"><summary><span class="ayar-ik">${IKON.ses}</span><span class="ayar-bas"><b>${t('Ses, kâri ve meşk')}</b><small>${esc(currentReciter().ad)} · ${S.ayar.hiz || 1}×</small></span></summary>
        <div class="ayar-govde"><p>${esc(currentReciter().ad)} · <span class="soluk">${esc(currentReciter().tur)}</span></p>
        <div class="satir sola"><button class="btn" data-git="kariSec">${t('Kâri seç')}</button>${FS() ? `<button class="btn ikincil" data-git="indir">${t('📥 İnternetsiz ses')}</button>` : ''}</div><p style="margin-top:16px"><b>${t('Ses hızı')}</b></p>
        <div class="satir sola">${[0.75, 1, 1.25].map(h => `<button class="btn ${S.ayar.hiz === h ? '' : 'ikincil'}" data-hiz="${h}">${h}×</button>`).join('')}</div>
        ${readingLevelHTML() ? `${readingLevelHTML()}<p class="soluk">${t('Normal: okurken yalnız açık hatalar gösterilir. Hafız: med süresi, ğunne gibi incelikler de gösterilir.')}</p>` : ''}
        <p style="margin-top:16px"><b>${t('Kelimeye dokununca')}</b></p>
        <div class="satir sola"><button class="btn ${S.ayar.kelimeSes === 'kelime' ? 'ikincil' : ''}" data-kelimeses="ayet">${t('Ayeti kârinin sesiyle çal')}</button><button class="btn ${S.ayar.kelimeSes === 'kelime' ? '' : 'ikincil'}" data-kelimeses="kelime">${t('Yalnız o kelimeyi çal')}</button></div><p style="margin-top:16px"><b>${t('Meşk modu')}</b></p>
        <p class="soluk">${t('Geleneksel meşk usulü: kâri ayeti parça parça okur, sen tekrar edersin, okuyuşun incelenir. Açınca Kur\'an sekmesindeki ayetlerde ve Profil\'de görünür.')}</p>
        <div class="satir sola"><button class="btn ${S.ayar.mesk ? '' : 'ikincil'}" data-mesk="1">${t('Açık')}</button><button class="btn ${S.ayar.mesk ? 'ikincil' : ''}" data-mesk="0">${t('Kapalı')}</button></div>
        ${S.ayar.mesk ? `<p style="margin-top:12px"><b>${t('Her parça kaç kez doğru okunsun?')}</b></p><div class="satir sola">${[1, 3, 5].map(v => `<button class="btn ${(S.ayar.meskTekrar || 3) === v ? '' : 'ikincil'}" data-mtekrar="${v}">${v}</button>`).join('')}</div>` : ''}</div></details>
      ${nativeApp() ? '' : `<details class="kart ayar-bolum" data-bol="i"><summary><span class="ayar-ik">${IKON.kuran}</span><span class="ayar-bas"><b>${t('İnternetsiz Kur\'an')}</b><small>${t('Bütün sûreleri bu cihaza indir')}</small></span></summary>
        <div class="ayar-govde"><div class="offline-quran" id="offlineQuran"><p class="soluk">${t('İndirme hazır değil. Uygulamayı internet varken kapatıp yeniden aç.')}</p></div></div></details>`}
      <details class="kart ayar-bolum" data-bol="h"><summary><span class="ayar-ik">${IKON.zil}</span><span class="ayar-bas"><b>${t('Hatırlatma')}</b><small>${hat.acik ? esc(hat.saat || '') : t('Kapalı')}</small></span></summary>
        <div class="ayar-govde">
        <p class="soluk">${t('Her gün seçtiğin saatte telefonuna bir hatırlatma gelir. O gün zaten çalıştıysan gelmez.')}</p>
        ${LN() ? `<div class="satir sola"><button class="btn ${hat.acik ? '' : 'ikincil'}" data-hatir="1">${t('Açık')}</button><button class="btn ${hat.acik ? 'ikincil' : ''}" data-hatir="0">${t('Kapalı')}</button>
          <button class="btn ikincil" id="denemeBildirim">${t('Deneme bildirimi gönder')}</button>
          <label>${t('Saat:')} <input type="time" id="hatirSaat" value="${esc(hat.saat || '20:00')}" style="font:inherit;padding:8px;border-radius:10px;border:1px solid var(--cizgi);background:var(--bg);color:var(--metin)"></label></div>` : `<p class="soluk kucukyazi">${t('Günlük hatırlatma şimdilik yalnızca Android uygulamasında çalışır.')}</p>`}</div></details>
      <details class="kart ayar-bolum" data-bol="d"><summary><span class="ayar-ik">${IKON.dil}</span><span class="ayar-bas"><b>${t('Dil / Language')}</b><small>${DIL === 'en' ? 'English' : 'Türkçe'}</small></span></summary>
        <div class="ayar-govde">
        <div class="dil-sec"><button class="btn ${DIL === 'tr' ? '' : 'ikincil'}" data-dil="tr">Türkçe</button><button class="btn ${DIL === 'en' ? '' : 'ikincil'}" data-dil="en">English</button></div></div></details>
      <details class="kart ayar-bolum" data-bol="y"><summary><span class="ayar-ik">${IKON.bulut}</span><span class="ayar-bas"><b>${PLAY_BUILD ? t('Yedek') : t('Hesap ve yedek')}</b><small>${PLAY_BUILD ? '' : hk ? esc(hk.email || '') : t('Giriş yapılmadı')}</small></span></summary>
        <div class="ayar-govde">${PLAY_BUILD ? '' : `<div class="satir sola"><button class="btn ${hk ? 'ikincil' : ''}" data-git="hesap">${hk ? t('Hesabım') : t('Giriş yap / Hesap aç')}</button>${hk ? `<button class="link tehlike-yazi" data-git="hesapSil">${t('Hesabımı sil')}</button>` : ''}</div>`}<p style="margin-top:16px"><b>${t('Yedek')}</b></p><p>${t('İlerlemen ve geçmişin telefonda saklanır. Uygulamayı silmeden önce ya da yeni bir telefona geçerken yedeğini kopyalayıp bir yere (not, e-posta) kaydet.')}</p>
        <textarea id="yedek" rows="4" readonly aria-label="${t('Yedek verisi')}">${esc(yedek)}</textarea>
        <div class="satir sola"><button class="btn" id="kopyala">${t('Yedeği kopyala')}</button></div>
        <p>${t('Yedeği geri yüklemek için aşağıya yapıştır:')}</p>
        <textarea id="yukle" rows="3" placeholder="${t('Yedeği buraya yapıştır')}"></textarea>
        <div class="satir sola"><button class="btn ikincil" id="geriyukle">${t('Geri yükle')}</button></div><p style="margin-top:20px"><b>${t('Sıfırla')}</b></p><p>${t('Bu profilin ilerlemesi ve geçmişi silinir.')}</p><button class="btn tehlike" id="sifirla">${t('Bu profili sıfırla')}</button></div></details>
      <details class="ayar-dip" data-bol="k"><summary>${t('Kaynaklar')}</summary><ul class="kaynak">${KAYNAK.filter(k => !(PLAY_BUILD && /Firebase/.test(k))).map(k => `<li>${esc(k)}</li>`).join('')}</ul>
        <p class="soluk">${t('Tecvid kulakla öğrenilen bir ilimdir. Bu uygulama bir hocadan ders almanın yerini tutmaz, onu destekler.')}</p></details>
      <details class="ayar-dip" data-bol="e"><summary>${t('Hata kaydı')}</summary><p class="soluk">${t('Uygulamada bir sorun olursa burada görünür. Kopyalayıp bize gönderebilirsin.')}</p>
        <textarea id="hataKaydi" rows="4" readonly aria-label="${t('Hata kaydı')}">${esc((() => { try { return JSON.parse(localStorage.getItem('tecvid-ogren.hatalar') || '[]').join('\n') || t('Kayıtlı hata yok.'); } catch (e) { return ''; } })())}</textarea>
        <p class="soluk kucukyazi">${esc(navigator.userAgent)}</p></details>
      <p class="soluk kucukyazi ayar-surum">${esc(versionText())}</p>
    </main>`;
    showOfflineQuran();
    app.querySelectorAll('[data-dil]').forEach(b => b.onclick = () => { if (b.dataset.dil === DIL) return; try { localStorage.setItem('tecvid-ogren.dil', b.dataset.dil); } catch (e) { } location.reload(); });
    app.querySelectorAll('[data-tema]').forEach(b => b.onclick = () => { S.ayar.tema = b.dataset.tema; applyTheme(); saveState(); renderScreen(); });
    app.querySelectorAll('[data-renk]').forEach(b => b.onclick = () => { S.ayar.renk = b.dataset.renk; applyTheme(); saveState(); renderScreen(); });
    $('#ayKontrast').onclick = () => { S.ayar.yuksekKontrast = !S.ayar.yuksekKontrast; applyTheme(); saveState(); renderScreen(); };
    $('#ayHareket').onclick = () => { S.ayar.hareketAzalt = !S.ayar.hareketAzalt; applyTheme(); saveState(); renderScreen(); };
    app.querySelectorAll('[data-yazi]').forEach(b => b.onclick = () => { S.ayar.yazi = +b.dataset.yazi; applyTheme(); saveState(); renderScreen(); });
    app.querySelectorAll('[data-aryazi]').forEach(b => b.onclick = () => { S.ayar.arYazi = +b.dataset.aryazi; applyTheme(); saveState(); renderScreen(); });
    app.querySelectorAll('[data-renkli]').forEach(b => b.onclick = () => { S.ayar.renkli = b.dataset.renkli === '1'; saveState(); renderScreen(); });
    app.querySelectorAll('[data-yazim]').forEach(b => b.onclick = async () => { S.ayar.yazim = b.dataset.yazim; applyTheme(); saveState(); loadTrFont(); await Promise.all(Object.keys(QURAN).map(n => loadTr(+n))); renderScreen(); });
    const hatirAyarla = async (acik, saat) => {
      S.ayar.hatirlat = { acik, saat }; saveState();
      const ok = await scheduleReminder(acik);
      if (acik && LN() && !ok) { S.ayar.hatirlat.acik = false; saveState(); toast(t('Bildirim izni verilmedi. Telefon ayarlarından Kur\'an Yolum için bildirimlere izin ver.')); }
      else if (acik) toast(t('Hatırlatma kuruldu: her gün {0}', saat));
      renderScreen();
    };
    app.querySelectorAll('[data-hatir]').forEach(b => b.onclick = () => hatirAyarla(b.dataset.hatir === '1', $('#hatirSaat').value || '20:00'));
    if ($('#denemeBildirim')) $('#denemeBildirim').onclick = testNotification;
    if ($('#hatirSaat')) $('#hatirSaat').onchange = e => { if (e.target.value) hatirAyarla(!!(S.ayar.hatirlat || {}).acik, e.target.value); };
    app.querySelectorAll('[data-mesk]').forEach(b => b.onclick = () => { S.ayar.mesk = b.dataset.mesk === '1'; saveState(); renderScreen(); });
    app.querySelectorAll('[data-mtekrar]').forEach(b => b.onclick = () => { S.ayar.meskTekrar = +b.dataset.mtekrar; saveState(); renderScreen(); });
    app.querySelectorAll('[data-gsgiz]').forEach(b => b.onclick = () => { S.ayar.gsGizle = b.dataset.gsgiz === '1'; saveState(); renderScreen(); });
    if ($('#pinDegistir')) $('#pinDegistir').onclick = async () => { if (window.ebeveynPin && await window.ebeveynPin.degistir()) { toast(t('PIN kaydedildi ✓')); renderScreen(); } };
    app.querySelectorAll('[data-sesli]').forEach(b => b.onclick = () => { S.ayar.sesliYonerge = b.dataset.sesli === '1'; saveState(); if (S.ayar.sesliYonerge && window.Sesli) { window.Sesli.acik = true; window.Sesli.soyle(t('Sesli yönerge açık.')); } renderScreen(); });
    app.querySelectorAll('[data-kelimeses]').forEach(b => b.onclick = () => { S.ayar.kelimeSes = b.dataset.kelimeses; saveState(); renderScreen(); });
    app.querySelectorAll('[data-hiz]').forEach(b => b.onclick = () => { S.ayar.hiz = +b.dataset.hiz; saveState(); renderScreen(); });
    $('#kopyala').onclick = async () => { try { await navigator.clipboard.writeText(yedek); toast(t('Kopyalandı')); } catch (e) { const x = $('#yedek'); x.select(); document.execCommand('copy'); toast(t('Kopyalandı')); } };
    $('#geriyukle').onclick = () => {
      try { const v = JSON.parse($('#yukle').value); if (!v.ilerleme || !v.gecmis) throw new Error(t('Geçersiz yedek')); delete v.meetings;   // older backups may carry the removed meeting feature's data: never put it into the synced state
        S = birlestir(Object.assign(bos(), v), S); saveState(); toast(t('Yedek yüklendi')); homePage(); }
      catch (e) { toast(t('Yedek okunamadı: ') + e.message); }
    };
    $('#sifirla').onclick = async () => {
      if (!confirm(signedIn() ? t('Emin misin? Bu profilin ilerlemesi ve test geçmişi silinecek (hesabındakiler de).') : t('Emin misin? Bu profilin ilerlemesi ve test geçmişi silinecek.'))) return;
      removePearls(PR.aktif);
      const ayar = S.ayar, codes = knownClassCodes(S); S = bos(); S.ayar = ayar; S.joinedCodes = codes; S.hesapUyariKapali = true; clearTimeout(yuklemeZamanlayici);
      try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { }
      if (signedIn() && !accountDeleting) { try { await B().yukle(S, PR.aktif); } catch (e) { toast(t('Hesaptaki veriler silinemedi: internet yok')); } }
      homePage();
    };
    app.querySelectorAll('.ayar-bolum').forEach(d => { if (SETTINGS_OPEN.has(d.dataset.bol)) d.open = true; d.addEventListener('toggle', () => { if (d.open) SETTINGS_OPEN.add(d.dataset.bol); else SETTINGS_OPEN.delete(d.dataset.bol); }); });
  };
  // ------------------------------------------------------------ günlük hatırlatma (telefon bildirimi)
  // Önümüzdeki 14 gün için her gün seçilen saatte bir bildirim kurulur; bugün çalıştıysan bugünkü atlanır.
  const LN = () => window.capEklenti('LocalNotifications');
  const REMINDER_ID = Array.from({ length: 14 }, (_, i) => 7100 + i);
  // Günlük hatırlatma: başlık kısa bir davet, metin kaynağıyla kısa bir ayet ya da hadis.
  // Metinler window.MUJDE'den (HadeethEnc ve sunnah.com künyeleriyle kontrol edildi); bildirimde uzun durmasın diye 110 karakterden kısa olanlar.
  function reminderPhrases() {
    const M = window.MUJDE || {}, gor = new Set();
    return (isChildProfile() ? (M.cocuk || []) : [...(M.buyuk || []), ...(M.cocuk || [])]).filter(x => {
      const en = DIL === 'en', m = en ? x.en : x.tr, k = en ? x.ken : x.ktr; if (!m || !k || m.length > 110 || gor.has(k)) return false; gor.add(k); return true; });
  }
  function reminderText(i) {
    const siradaki = U.find(u => !isPassed(u.id)), vade = dueItems().length, ezVade = Object.values(S.ezber || {}).some(e => e.tam && (e.vade || 0) <= nowMs());
    const basliklar = isChildProfile()
      ? [t('Harf Yolculuğu seni bekliyor'), t('Bugün bir durak, bir yıldız'), t('Bugün Kur\'an\'a 5 dakika ayır')]
      : [siradaki ? t('Bugünkü dersin: {0}', siradaki.ad) : t('Bugün bir sûre dinle ve oku'), t('Bugün Kur\'an\'a 10 dakika ayır'),
        vade ? t('Tekrar zamanı: {0} soru seni bekliyor', vade) : t('Bir ayet oku, bir kural öğren'), ezVade ? t('Ezber tekrarın seni bekliyor') : t('Bugün bir ayet ezberle')].concat(quranState().hedef ? [t('Bugünkü Kur\'an okuman: {0} sayfa', quranState().hedef)] : []);
    const sozler = reminderPhrases(), soz = sozler[i % Math.max(1, sozler.length)];
    const en = DIL === 'en', yazi = soz && (en ? soz.en : soz.tr), kun = soz && (en ? soz.ken : soz.ktr);
    // içinde tırnak olan (ör. “Rabbim, ilmimi artır!”) metin ikinci kez tırnağa alınmaz; "…" âyetin bir kısmı olduğunu gösterir, korunur
    const metin = soz ? `${yazi.includes('“') ? yazi : `“${yazi}”`} — ${kun}` : t('Birkaç dakika ayır; öğrendiklerin kalıcı olsun.');
    return { baslik: basliklar[i % basliklar.length], metin };
  }
  async function scheduleReminder(izinIste) {
    const ln = LN(); const h = S.ayar.hatirlat || {};
    if (!ln) return false;
    try {
      await ln.cancel({ notifications: REMINDER_ID.map(id => ({ id })) });
      if (!h.acik) return true;
      let izin = await ln.checkPermissions();
      if (izin.display !== 'granted' && izinIste) izin = await ln.requestPermissions();
      if (izin.display !== 'granted') return false;
      const [sa, dk] = (h.saat || '20:00').split(':').map(Number);
      const calisti = S.seri.son >= isoToday();   // a key of tomorrow also means studied
      const bildirimler = [];
      for (let g = 0; g < 14; g++) {
        const at = new Date(); at.setDate(at.getDate() + g); at.setHours(sa, dk, 0, 0);
        if (at.getTime() <= Date.now() + 60000) continue;
        if (g === 0 && calisti) continue;
        const hm = reminderText(g + new Date().getDate());
        // Tam zamanlı alarm istenmez: eklenti izin yoksa sistem ayar ekranını açıyor; günlük hatırlatmada birkaç dakika kayma sorun değil
        bildirimler.push({ id: REMINDER_ID[g], title: hm.baslik, body: hm.metin, largeBody: hm.metin, schedule: { at, allowWhileIdle: true }, isExactNotification: false, extra: { git: 'gunluk' } });
      }
      if (bildirimler.length) await ln.schedule({ notifications: bildirimler });
      return true;
    } catch (e) { console.warn('hatırlatma', e); return false; }
  }
  // Ayarlar: deneme bildirimi (5 sn sonra) — hatırlatmanın telefonda nasıl göründüğünü görmek için
  async function testNotification() {
    const ln = LN(); if (!ln) return toast(t('Bildirimler yalnızca Android uygulamasında çalışır.'));
    try {
      let izin = await ln.checkPermissions(); if (izin.display !== 'granted') izin = await ln.requestPermissions();
      if (izin.display !== 'granted') return toast(t('Bildirim izni verilmedi. Telefon ayarlarından Kur\'an Yolum için bildirimlere izin ver.'));
      const hm = reminderText(Math.floor(Math.random() * 100));
      await ln.schedule({ notifications: [{ id: 7190, title: hm.baslik, body: hm.metin, largeBody: hm.metin, schedule: { at: new Date(Date.now() + 5000), allowWhileIdle: true }, isExactNotification: false, extra: { git: 'gunluk' } }] });
      toast(t('Deneme bildirimi 5 saniye içinde gelecek. Uygulamayı arka plana alabilirsin.'));
    } catch (e) { toast(t('Bildirim gönderilemedi.')); }
  }
  // Ayarlardaki önizleme: ayetin tamamı renkli
  function fullWordHTML(r) {
    const k = AYAH[r].split(' '); let o = 0;
    return k.map(w => { const h = wordHTML(r, w, o); o += w.length + 1; return h; }).join(' ');
  }

  // Açılış: "Sizin en hayırlınız Kur'an'ı öğrenen ve öğretendir." (Buhârî, Fezâilü'l-Kur'ân 21; no. 5027)
  const HADITH_AR = 'خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ';
  const hadithText = () => t('“Sizin en hayırlınız Kur\'an\'ı öğrenen ve öğretendir.”');
  const hadithSource = () => t('Buhârî, Fezâilü\'l-Kur\'ân 21');
  // ------------------------------------------------------------ hoş geldin: yaş grubu (profil başına bir kez) ve seviye
  const AGE_CARDS = [['kucuk', '🌱', t('4–6 yaş'), t('Minikler: resimli, oyunlu harf yolculuğu')], ['cocuk', '🌟', t('7–12 yaş'), t('Çocuklar: harfler, harekeler ve okuma oyunları')], ['buyuk', '📘', t('13 yaş ve üstü'), t('Gençler ve yetişkinler: tecvid dersleri ve testler')]];
  // Line icons for the welcome cards: colour emojis looked faded (disabled) there
  const ageIcon = k => k === 'kucuk' ? IKON.filiz : k === 'buyuk' ? IKON.kuran : IK('<path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8 6.6 19.7l1.1-6.1L3.2 9.4l6.1-.8z"/>');
  const avatar = p => `<span class="avatar p-${p.yas || 'yok'}">${p.ad ? esc(p.ad.trim()[0].toLocaleUpperCase(DIL === 'en' ? 'en' : 'tr')) : (p.yas === 'kucuk' ? '🌱' : p.yas === 'cocuk' ? '🌟' : '👤')}</span>`;
  // Yeni yetişkin profile bir kez "nereden başlayalım?" sorulur (daha önce ilerlemesi olana sorulmaz)
  if (location.hostname === 'localhost') window.__test = { oturum: () => practiceSession, ac: (ad, ...a) => { screenStack = [[ad, a]]; renderScreen(); }, git: (...a) => navigateTo(...a), U: () => U.map(u => u.id), S: () => S };
  // ------------------------------------------------------------ Seviye tespiti: "Seni tanıyalım" (yetişkin)
  // Karar: claude/toplanti-2026-11-18-seviye-tespiti-yeniden.md
  // 1) Başta isteğe bağlı okuma (3 kısa ayet, yapay zekâ dinler). 2) 8 konu, her biri ayrı yoklanır: 3 soru;
  // 3/3 geçti, 2/3 → 2 soru daha (5'te 4 geçti), 1/3 kaldı. Test ilk takılmada bitmez; yalnız arka arkaya iki
  // konu kalınırsa (ya da "hiç görmedim") erken biter. 3) Sabit yerleştirme havuzu: ses gerektirmeyen, kuralı ölçen,
  // ders sorularından seçilmiş sorular (hoca onayı bekliyor). 4) Sonuç: konu listesi, kişi değiştirebilir, puan yok.
  // Kendi beyanı taban: "Kur'an okuyabiliyorum" diyen Elif-Ba'ya hiçbir zaman geri gönderilmez.
  const LEVEL_TOPICS = [
    { id: 'hareke', ad: () => t('Harekeler ve işaretler'), dersler: ['u0'], oner: ['m1', 'm2', 'm3'], havuz: ['c:u0:0', 'c:u0:1', 'c:u0:2', 'c:u0:7', 'c:u0:8', 'c:u0:9', 'c:u1:3'] },
    { id: 'tabii', ad: () => t('Med-i tabîî ve med harfleri'), dersler: ['u1'], havuz: ['c:u1:0', 'c:u1:1', 'c:u1:2', 'c:u1:4', 'c:u0:3', 'c:u0:4'] },
    { id: 'feri', ad: () => t('Diğer medler (muttasıl, munfasıl, lâzım, ârız, lîn) ve zamir'), dersler: ['u2', 'u3', 'u4', 'u5', 'u6'], ek: ['x1'], havuz: ['c:u2:0', 'c:u2:3', 'c:u3:0', 'c:u3:2', 'c:u4:0', 'c:u4:1', 'c:u5:0', 'c:u6:0'] },
    { id: 'nun', ad: () => t('Nûn sâkin ve tenvin'), dersler: ['u7', 'u8', 'u9', 'u10', 'u11'], havuz: ['c:u7:0', 'c:u7:3', 'c:u8:0', 'c:u8:1', 'c:u9:2', 'c:u10:0', 'c:u10:3', 'c:u11:3'] },
    { id: 'mim', ad: () => t('Mîm sâkin ve ğunne'), dersler: ['u12', 'u13'], ek: ['x2'], havuz: ['c:u12:0', 'c:u12:1', 'c:u12:2', 'c:u12:4', 'c:u13:0', 'c:u13:2', 'c:u13:3'] },
    { id: 'idgam', ad: () => t('İdğamlar'), dersler: ['u14'], havuz: ['c:u14:0', 'c:u14:1', 'c:u14:3', 'c:u14:4', 'c:u14:5', 'c:u9:0'] },
    { id: 'kalkale', ad: () => t('Kalkale, lâm-ı tarif, Allah lafzı, râ'), dersler: ['u15', 'u16', 'u17', 'u18'], havuz: ['c:u15:1', 'c:u15:3', 'c:u16:1', 'c:u16:5', 'c:u17:1', 'c:u17:3', 'c:u18:0', 'c:u18:1'] },
    { id: 'vakf', ad: () => t('Vakf (durma) ve Hafs\'a özel okunuşlar'), dersler: ['u19', 'u20'], ek: ['x3'], havuz: ['c:u19:1', 'c:u19:2', 'c:u19:3', 'c:u19:4', 'c:u19:5', 'c:u20:1', 'c:u20:3'] },
  ];
  // Okuma adımı: kolaydan zora 3 kısa ayet (Mustafa Hoca)
  const LEVEL_READING = ['1:2', '108:1', '103:3'];
  const levelPick = (konu, adet, olan) => shuffle(konu.havuz.filter(k => !olan.includes(k))).slice(0, adet);
  // The level a person states: skips the sections below it. Skips stated earlier and never tested are undone first.
  function applyStatedLevel(level) {
    const skip = { sifir: [], harf: ['e1'], okur: ['e1', 'u0'] }[level];
    ['e1', 'u0'].forEach(id => { const il = S.ilerleme[id]; if (il && il.atla && !il.deneme && !skip.includes(id)) delete S.ilerleme[id]; });
    skip.forEach(id => { if (!isPassed(id)) S.ilerleme[id] = { en: 0, deneme: 0, gecti: true, atla: true }; });
    S.ayar.seviye = S.ayar.svBeyan = level; saveState();
  }
  // Up to three yes/no questions, one per screen, so that Back returns to the previous one. "No" ends with that starting point.
  const LEVEL_STEPS = [
    { ask: () => t('Arap harflerini tanıyor musun?'), sample: 'ب  ج  س', no: 'sifir' },
    { ask: () => t('Böyle bir kelimeyi okuyabiliyor musun?'), sample: 'قُلْ هُوَ', no: 'harf' },
    { ask: () => t('Daha önce tecvid dersi gördün mü?'), no: 'okur' },
  ];
  EKRAN.seviyeTespit = function (step) {
    step = Math.min(Math.max(+step || 0, 0), LEVEL_STEPS.length);
    const q = LEVEL_STEPS[step], title = pageHeader(t('🧭 Seni tanıyalım'));
    const longTest = () => { if (step) S.ayar.svBeyan = step > 1 ? 'okur' : 'harf'; navigateTo('seviyeUzun'); };
    const finish = level => { applyStatedLevel(level); const next = U.find(u => !isPassed(u.id));
      if (level === 'sifir') { screenStack = [[homeRoot(), []], ['elifba', []]]; renderScreen(); window.scrollTo(0, 0); } else homePage();
      if (next) toast(t('Buradan başlıyorsun: {0}', next.ad)); };
    app.innerHTML = q ? `${title}<main><p class="soluk">${t('Soru {0}/{1}', step + 1, LEVEL_STEPS.length)}</p>
      <section class="kart level-step"><h2>${q.ask()}</h2>${q.sample ? `<p class="ar" dir="rtl" lang="ar">${q.sample}</p>` : ''}
        <button class="btn genis" id="levelYes">${t('Evet')}</button><button class="btn ikincil genis" id="levelNo">${t('Hayır')}</button></section>
      <p class="ortala"><button class="link" id="levelLong">${t('Uzun testi yap · 8–12 dakika')} ›</button></p></main>`
      : `${title}<main><section class="kart level-step"><h2>${t('Bildiğin konuları atlayalım mı?')}</h2><p>${t('Uzun test, hangi konuları bildiğini bulur. Yaklaşık 10 dakika sürer.')}</p>
        <button class="btn genis" id="levelLong">${t('Testi yap')}</button><button class="btn ikincil genis" id="levelSkip">${t('Testsiz başla')}</button></section></main>`;
    $('#levelLong').onclick = longTest;
    if (!q) { $('#levelSkip').onclick = () => finish('okur'); return; }
    $('#levelYes').onclick = () => navigateTo('seviyeTespit', step + 1);
    $('#levelNo').onclick = () => finish(q.no);
  };
  EKRAN.seviyeUzun = function () {
    app.innerHTML = `${pageHeader(t('🧭 Seni tanıyalım'))}<main>
      <section class="kart"><p>${t('Bildiğin konuları bulalım; bildiğin bölümleri atlayıp doğru yerden başlayalım. Puan yok, yanlış yapmak sorun değil.')}</p>
        <ol class="sv-bloklar"><li>${t('Kısa okuma: 3 ayet (istersen atlarsın)')}</li>${LEVEL_TOPICS.map(b => `<li>${esc(b.ad())}</li>`).join('')}</ol>
        <p class="soluk kucukyazi">${t('Her konuda 3 soru; kararsız kalırsan 2 soru daha. Bir konuyu bilmemek testi bitirmez. Hiç görmediğin konuyu tek dokunuşla geçebilirsin. Yaklaşık 8–12 dakika.')}</p>
        <button class="btn genis" id="svBasla">${t('Başlayalım')}</button></section></main>`;
    $('#svBasla').onclick = () => { SVO.i = 0; SVO.sonuc = []; switchScreen('seviyeOkuma'); };
  };
  // ---- okuma adımı
  const SVO = { i: 0, sonuc: [], kayit: null };
  EKRAN.seviyeOkuma = function () {
    const r = LEVEL_READING[SVO.i], [n] = r.split(':').map(Number);
    if (!SURAH(n)) { app.innerHTML = `${pageHeader(t('🧭 Seni tanıyalım'))}<main><p class="soluk">${t('Yükleniyor…')}</p></main>`; loadSurah(n).then(() => renderScreen()).catch(() => startLevelTest()); return; }
    const son = SVO.sonuc[SVO.i];
    app.innerHTML = `${pageHeader(t('🧭 Seni tanıyalım'))}<main>
      <p class="soluk">${t('Okuma {0}/{1}', SVO.i + 1, LEVEL_READING.length)}</p>
      <section class="kart"><h2 style="margin-top:0">🎙️ ${t('Bu ayeti sesli oku')}</h2>
        <div class="ayet" dir="rtl" lang="ar">${esc(ayahText(r))}</div>
        <p class="soluk kucukyazi">${esc(surahNumberName(n))} ${r.split(':')[1]} · ${t('Her zamanki gibi oku; yapay zekâ telefonda dinler, ses gönderilmez.')}</p>
        <div class="satir sola"><button class="btn" id="svOku">🎤 ${son ? t('Tekrar oku') : t('Oku')}</button></div>
        <div id="svOkuSonuc">${son ? son.html : ''}</div></section>
      <div class="satir">${son ? `<button class="btn genis" id="svOkuIleri">${SVO.i + 1 < LEVEL_READING.length ? t('Sonraki ayet ›') : t('Sorulara geç ›')}</button>` : ''}</div>
      <div class="satir"><button class="btn ikincil genis" id="svOkumaAtla">${t('Okumayı atla, sorulara geç')}</button></div></main>`;
    $('#svOkumaAtla').onclick = () => startLevelTest();
    const il = $('#svOkuIleri'); if (il) il.onclick = () => { if (SVO.i + 1 < LEVEL_READING.length) { SVO.i++; renderScreen(); window.scrollTo(0, 0); } else startLevelTest(); };
    $('#svOku').onclick = ev => svOkut(ev.currentTarget, r);
  };
  async function svOkut(btn, r) {
    if (SVO.kayit) { SVO.kayit.stop(); return; }
    if (!navigator.mediaDevices || !window.MediaRecorder) return toast(t('Bu cihazda ses kaydı desteklenmiyor.'));
    let O; try { O = await prepareReading(); } catch (e) { return toast(e.message); }
    let akis; try { akis = await openScreenMic({ echoCancellation: false, noiseSuppression: false, autoGainControl: false }, btn); } catch (e) { return toast(t('Mikrofon izni verilmedi. Telefon ayarlarından Kur\'an Yolum için mikrofona izin ver.')); }
    if (!akis) return;
    const kutu = $('#svOkuSonuc'), parca = [], rec = new MediaRecorder(akis); SVO.kayit = rec; dropOnLeave(rec, akis, () => { SVO.kayit = null; }); O.modelAc().catch(() => { });
    btn.textContent = t('⏹ Bitir'); btn.classList.add('kirmizi-btn', 'kaydediyor'); kutu.innerHTML = `<p class="soluk">${t('🎙️ Dinliyorum… Ayeti oku, bitince "Bitir"e dokun.')}</p>`;
    const z = setTimeout(() => rec.state !== 'inactive' && rec.stop(), 25000);
    rec.ondataavailable = e => { if (e.data && e.data.size) parca.push(e.data); };
    rec.onstop = async () => {
      clearTimeout(z); akis.getTracks().forEach(x => x.stop()); SVO.kayit = null;
      btn.classList.remove('kirmizi-btn', 'kaydediyor'); btn.textContent = t('Kontrol ediliyor…'); kutu.innerHTML = `<p class="soluk">${t('Kontrol ediliyor…')}</p>`;
      const [n, a] = r.split(':').map(Number);
      try {
        const s = await O.ayetRaporu(n, a, new Blob(parca, { type: rec.mimeType || 'audio/webm' }));
        const j = s.kelimeler.filter(w => w.notes.some(z_ => z_.severity === 'jali')).length, duydu = !!s.heard && s.heard.length > 5;
        const html = !duydu ? `<p class="r-orta">${t('Sesini duyamadım. Biraz daha yüksek ve yakından oku.')}</p>`
          : j === 0 ? `<p class="r-iyi"><b>${t('Güzel okudun.')}</b></p>` : j <= 2 ? `<p class="r-iyi"><b>${t('İyi okudun; {0} kelimede küçük bir şey var.', j)}</b></p>` : `<p class="r-orta"><b>${t('{0} kelimede hata var.', j)}</b> ${t('Sorun değil; buna göre yerleştireceğiz.')}</p>`;
        if (duydu) SVO.sonuc[SVO.i] = { j, kelime: s.kelimeler.length, html };
        if (screenStack[screenStack.length - 1][0] === 'seviyeOkuma') renderScreen();
      } catch (e) { kutu.innerHTML = `<p class="hata">${esc(e.message || t('Kontrol edilemedi.'))}</p>`; btn.textContent = '🎤 ' + t('Tekrar oku'); }
    };
    rec.start();
  }
  // Okuma iyi mi? En az 2 ayet okunmuş ve toplamda en fazla 2 kelimede açık hata
  const levelReadingStatus = () => { const l = SVO.sonuc.filter(Boolean); if (l.length < 2) return null; const j = l.reduce((x, y) => x + y.j, 0); return j <= 2 ? 'iyi' : j <= 6 ? 'orta' : 'zayif'; };
  function startLevelTest() {
    const okuma = levelReadingStatus(), sonuc = LEVEL_TOPICS.map(() => null);
    // Okuyuşu iyi olanın "Harekeler ve işaretler" konusu okumayla geçilmiş sayılır (Mustafa Hoca: asıl ölçü okuyuştur)
    let konu = 0; if (okuma === 'iyi') { sonuc[0] = 'gecti'; konu = 1; }
    const ilk = levelPick(LEVEL_TOPICS[konu], 3, []);
    screenStack = [[homeRoot(), []]];
    startSession({ tur: 'seviye', kimlik: 'seviye', baslik: t('Seni tanıyalım'), anahtarlar: ilk, puanli: false, sv: { konu, bas: 0, ek: false, sonuc, okuma, ardKaldi: 0 } });
  }
  function finishLevelTopic(o, durum) {
    o.sv.sonuc[o.sv.konu] = durum;
    if (durum !== 'gormedim') o.sv.ardKaldi = durum === 'gecti' ? 0 : o.sv.ardKaldi + 1; // "hiç görmedim" testi durdurmaz
    let sonraki = o.sv.konu + 1; while (sonraki < LEVEL_TOPICS.length && o.sv.sonuc[sonraki]) sonraki++;
    if (o.sv.ardKaldi >= 2 || sonraki >= LEVEL_TOPICS.length) return finishLevelTest(o);
    o.sv.konu = sonraki; o.sv.bas = o.sorular.length; o.sv.ek = false;
    const yeni = levelPick(LEVEL_TOPICS[sonraki], 3, o.anahtarlar); o.anahtarlar.push(...yeni); o.sorular.push(...yeni.map(generateQuestion).filter(Boolean));
    o.i = o.sv.bas; saveSessionState(); toast(durum === 'gecti' ? t('Bârekallah! Sonraki konu: {0}', LEVEL_TOPICS[sonraki].ad()) : t('Sonraki konu: {0}', LEVEL_TOPICS[sonraki].ad())); renderScreen(); window.scrollTo(0, 0);
  }
  function levelNext(o) {
    const cev = o.cevaplar.slice(o.sv.bas, o.i + 1), d = cev.filter(c => c && c.dogru).length, y = cev.length - d;
    // Karar: 3/3 geçti · 2/3 → 2 soru daha, 5'te 4 geçti · en fazla 1/3 kaldı (ilk iki yanlışta erken karar)
    if (!o.sv.ek) {
      if (cev.length >= 2 && y >= 2) return finishLevelTopic(o, 'kaldi');
      if (cev.length < 3) { o.i++; saveSessionState(); renderScreen(); window.scrollTo(0, 0); return; }
      if (d === 3) return finishLevelTopic(o, 'gecti');
      o.sv.ek = true; const yeni = levelPick(LEVEL_TOPICS[o.sv.konu], 2, o.anahtarlar); o.anahtarlar.push(...yeni); o.sorular.push(...yeni.map(generateQuestion).filter(Boolean));
      if (o.i + 1 >= o.sorular.length) return finishLevelTopic(o, 'kaldi');
      o.i++; saveSessionState(); toast(t('Emin olmak için 2 soru daha')); renderScreen(); window.scrollTo(0, 0); return;
    }
    if (d >= 4) return finishLevelTopic(o, 'gecti');
    if (y >= 2) return finishLevelTopic(o, 'kaldi');
    if (o.i + 1 < o.sorular.length) { o.i++; saveSessionState(); renderScreen(); window.scrollTo(0, 0); return; }
    return finishLevelTopic(o, d >= 4 ? 'gecti' : 'kaldi');
  }
  function levelNeverSeen() { const o = practiceSession; if (!o || o.tur !== 'seviye') return; o.sorular.length = o.sv.bas; o.anahtarlar.length = o.sv.bas; o.cevaplar.length = o.sv.bas; finishLevelTopic(o, 'gormedim'); }
  function finishLevelTest(o) {
    const sv = { konular: o.sv.sonuc.slice(), okuma: o.sv.okuma, t: nowMs() };
    practiceSession = null; saveSessionState();
    S.ayar.svSonuc = sv; placeByLevel(); screenStack = [[homeRoot(), []], ['seviyeSonuc', []]]; renderScreen(); window.scrollTo(0, 0);
  }
  // Sonuca göre bölümleri "Atlandı (seviye)" yap ya da aç; kişinin işaretleri (S.ayar.svSonuc.konular) esas alınır
  function placeByLevel() {
    const sv = S.ayar.svSonuc || { konular: [] }, beyan = S.ayar.svBeyan || S.ayar.seviye;
    // Kendi beyanı taban: harfleri tanıyan ve okuyabilen Elif-Ba'ya dönmez
    if ((beyan === 'okur' || beyan === 'harf' || sv.konular.some(x => x === 'gecti')) && !isPassed('e1')) S.ilerleme.e1 = { en: 0, deneme: 0, gecti: true, atla: true, seviye: true };
    LEVEL_TOPICS.forEach((b, i) => {
      const atla = sv.konular[i] === 'gecti';
      for (const id of b.dersler.concat(b.ek || [])) {
        const il = S.ilerleme[id];
        if (atla && !isPassed(id)) S.ilerleme[id] = { en: 0, deneme: 0, gecti: true, atla: true, seviye: true };
        if (!atla && il && il.atla && il.seviye) delete S.ilerleme[id];
        if (atla) { const u = unitById(id); if (u && !u.ara) shuffle(questionKeys(u)).slice(0, 2).forEach(k => { if (!S.srs[k]) S.srs[k] = { kutu: 2, dogru: 1, yanlis: 0, son: nowMs(), vade: nowMs() + (3 + Math.floor(Math.random() * 10)) * GUN }; }); }
      }
      for (const id of b.oner || []) {
        if (atla && !isPassed(id)) S.ilerleme[id] = { en: 0, deneme: 0, gecti: true, atla: true, seviye: true, oner: true };
        if (!atla && S.ilerleme[id] && S.ilerleme[id].oner) delete S.ilerleme[id];
      }
    });
    S.ayar.seviye = 'tespit'; if (beyan && beyan !== 'tespit') S.ayar.svBeyan = beyan; saveState();
  }
  const LEVEL_STATUS = () => ({ gecti: ['ok', t('Biliyorsun ✓')], kaldi: ['simdi', t('Çalışalım')], gormedim: ['simdi', t('Görmedin, çalışalım')], null: ['soluk', t('Sorulmadı')] });
  EKRAN.seviyeSonuc = function () {
    const sv = S.ayar.svSonuc; if (!sv) return homePage();
    const sir = U.find(u => !isPassed(u.id)), D = LEVEL_STATUS();
    app.innerHTML = `${pageHeader(t('🧭 Seni tanıdık'), false)}<main>
      <section class="kart sv-sonuc"><h2 style="margin-top:0">${sir ? t('Buradan başlıyorsun: {0}', esc(sir.ad)) : t('Maşallah! Bütün konuları biliyorsun.')}</h2>
        ${sv.okuma ? `<p class="kucukyazi">🎙️ ${sv.okuma === 'iyi' ? t('Okuyuşun iyi.') : sv.okuma === 'orta' ? t('Okuyuşunda birkaç hata var; konuları çalıştıkça düzelir.') : t('Okuyuşunda hatalar var; "Harekeler ve işaretler" bölümünü çalışman önerilir.')}</p>` : ''}
        <ul class="sv-konular">${LEVEL_TOPICS.map((b, i) => { const x = sv.konular[i] || null, [cls, yazi] = D[x];
          return `<li><span class="bad">${esc(b.ad())}</span><span class="rozet ${cls}">${yazi}</span><button class="btn kucuk ikincil" data-sv-cevir="${i}">${x === 'gecti' ? t('Çalışmak istiyorum') : t('Biliyorum')}</button></li>`; }).join('')}</ul>
        <p class="soluk kucukyazi">${t('Bildiğin konuların bölümleri "Atlandı" olarak açık kalır; istediğin zaman çalışabilir, testlerine girebilirsin. Bir konuyu kendin de değiştirebilirsin.')}</p>
        <div class="satir sola">${sir ? `<button class="btn" data-git="${sir.ara ? 'sinavGiris|' + sir.id : 'ders|' + sir.id}">${t('Başla')}</button>` : ''}<button class="btn ikincil" id="svAna">${t('Ana sayfa')}</button></div>
      </section></main>`;
    $('#svAna').onclick = () => homePage();
    app.querySelectorAll('[data-sv-cevir]').forEach(b => b.onclick = () => { const i = +b.dataset.svCevir; sv.konular[i] = sv.konular[i] === 'gecti' ? 'kaldi' : 'gecti'; placeByLevel(); renderScreen(); });
  };
  const shouldAskLevel = () => !isChildProfile() && !S.ayar.seviye && !Object.keys(S.ilerleme).length && !S.gecmis.length;
  EKRAN.hosgeldin = function (adim = 'yas') {
    const p = AKTIF();
    if (adim === 'seviye') {
      app.innerHTML = `${pageHeader(t('Nereden başlayalım?'), false)}<main>
        <p>${t('Kur\'an okumayı ne kadar biliyorsun?')}</p>
        <div class="yas-kartlar">
          <button class="yas-kart" data-sv="sifir"><span>🔠</span><b>${t('Hiç bilmiyorum')}</b><small>${t('Harflerden (Elif-Ba) başla')}</small></button>
          <button class="yas-kart" data-sv="harf"><span>✏️</span><b>${t('Harfleri tanıyorum')}</b><small>${t('Harekeler ve işaretlerle başla')}</small></button>
          <button class="yas-kart" data-sv="okur"><span>📖</span><b>${t('Kur\'an okuyabiliyorum')}</b><small>${t('Doğrudan tecvid konularına geç')}</small></button>
        </div>
        <p class="soluk kucukyazi" style="margin-top:14px">${t('Yazı boyutu')}</p>
        <div class="satir sola" id="hgYazi">${[[1, 'A'], [1.15, 'A+'], [1.3, 'A++']].map(([v, ad]) => `<button class="cip ${(S.ayar.yazi || 1) === v ? 'aktif' : ''}" data-hg-yazi="${v}">${ad}</button>`).join('')}</div></main>`;
      app.querySelectorAll('[data-hg-yazi]').forEach(b => b.onclick = () => { S.ayar.yazi = +b.dataset.hgYazi; applyTheme(); saveState(); app.querySelectorAll('[data-hg-yazi]').forEach(x => x.classList.toggle('aktif', x === b)); });
      const kendim = sv => { applyStatedLevel(sv); if (sv === 'okur') S.ayar.anaTur = 'kuran'; saveState();
        if (sv === 'sifir') { screenStack = [[homeRoot(), []], ['elifba', []]]; renderScreen(); window.scrollTo(0, 0); } else homePage(); };
      app.querySelectorAll('[data-sv]').forEach(b => b.onclick = () => {
        const sv = b.dataset.sv; if (sv !== 'harf') return kendim(sv);
        app.querySelector('main').innerHTML = `<p>${t('Doğru yerden başlamak için iki kısa soru soralım mı?')}</p>
          <div class="yas-kartlar"><button class="yas-kart" id="svTest"><span>🧭</span><b>${t('Seni tanıyalım')}</b><small>${t('2 kısa soru (önerilir)')}</small></button>
          <button class="yas-kart" id="svKendim"><span>✋</span><b>${t('Kendim seçeyim')}</b><small>${sv === 'okur' ? t('Doğrudan tecvid konularına geç') : t('Harekeler ve işaretlerle başla')}</small></button></div>`;
        $('#svKendim').onclick = () => kendim(sv);
        $('#svTest').onclick = () => { S.ayar.seviye = sv; S.ayar.svBeyan = sv; saveState(); screenStack = [[homeRoot(), []], ['seviyeTespit', [1]]]; renderScreen(); };
      });
      return;
    }
    app.innerHTML = `${pageHeader(t('Hoş geldin'), false)}<main class="hosgeldin">
      <h2>${PR.liste.length > 1 ? t('Bu profili kim kullanacak?') : t('Uygulamayı kim kullanacak?')}</h2>
      <label class="alan"><span>${t('Adı (isteğe bağlı)')}</span><input id="pAd" maxlength="20" value="${esc(p.ad || '')}" placeholder="${t('Örn. Beyza')}" autocomplete="off"></label>
      <div class="yas-kartlar">${AGE_CARDS.map(([k, ik, ad, alt]) => `<button class="yas-kart y-${k}" data-yas="${k}"><span>${ageIcon(k)}</span><b>${ad}</b><small>${alt}</small></button>`).join('')}</div>
      <p class="soluk kucukyazi">${t('Yaş grubu yalnızca uygulamayı yaşa göre ayarlamak için kullanılır ve bir daha sorulmaz. Ben → Profiller ve çocuk modu bölümünden değiştirilebilir.')}</p></main>`;
    app.querySelectorAll('[data-yas]').forEach(b => b.onclick = () => {
      p.yas = b.dataset.yas; p.ad = $('#pAd').value.trim().slice(0, 20); p.d = Date.now(); saveProfiles(); syncProfiles();
      if (p.yas !== 'buyuk') S.ayar.seviye = 'cocuk';
      saveState();
      if (shouldAskLevel()) { screenStack = [['hosgeldin', ['seviye']]]; renderScreen(); }
      else if (isChildProfile() && CHILD_MODE && EKRAN.cocukSeviye && !(S.cocuk && (S.cocuk.seviye || Object.keys(S.cocuk.d || {}).length))) { screenStack = [['cocukSeviye', []]]; renderScreen(); }
      else homePage();
    });
  };

  // ------------------------------------------------------------ açılışta profil seçimi (birden çok profil varsa)
  EKRAN.kimCalisiyor = function () {
    app.innerHTML = `${pageHeader(t('Kim çalışıyor?'), false)}<main>
      <div class="profil-sec">${PR.liste.map(p => `<button class="profil-kutu" data-p="${p.id}">${avatar(p)}<b>${esc(p.ad || t('Profil {0}', PR.liste.indexOf(p) + 1))}</b><small>${YAS_AD[p.yas] || t('Yaş seçilmedi')}</small></button>`).join('')}</div>
      <button class="btn ikincil genis" id="yonet">${t('⚙️ Profilleri yönet')}</button></main>`;
    app.querySelectorAll('[data-p]').forEach(b => b.onclick = () => {
      try { sessionStorage.setItem('hk.secildi', '1'); } catch (e) { }
      if (b.dataset.p !== PR.aktif) return switchProfile(b.dataset.p);
      if (!AKTIF().yas) { screenStack = [['hosgeldin', []]]; renderScreen(); } else homePage();
    });
    $('#yonet').onclick = async () => { if (PR.liste.some(p => p.yas === 'kucuk' || p.yas === 'cocuk') && !(await window.ebeveynKilidi())) return; navigateTo('profiller'); };
  };

  // ------------------------------------------------------------ profilleri yönet
  EKRAN.profiller = function (duzenle) {
    const form = (p, yeni) => `<div class="profil-form kart" data-form="${yeni ? 'yeni' : p.id}">
      <label class="alan"><span>${t('Adı')}</span><input class="fAd" maxlength="20" value="${esc(p.ad || '')}" placeholder="${t('Örn. Beyza')}" autocomplete="off"></label>
      <div class="cipler yas-cip">${AGE_CARDS.map(([k, ik, ad]) => `<button class="${p.yas === k ? 'aktif' : ''}" data-fy="${k}">${ik} ${ad}</button>`).join('')}</div>
      <div class="satir"><button class="btn" data-kaydet="${yeni ? 'yeni' : p.id}">${yeni ? t('Profil ekle') : t('Kaydet')}</button></div></div>`;
    app.innerHTML = `${pageHeader(t('Profiller'))}<main>
      <p class="soluk">${t('Aynı telefonu kullanan herkesin ilerlemesi, yıldızları ve ayarları ayrı tutulur.')}</p>
      ${PR.liste.map(p => `<article class="kart profil-satir">${avatar(p)}<div class="bad"><b>${esc(p.ad || t('Profil {0}', PR.liste.indexOf(p) + 1))}</b><small>${YAS_AD[p.yas] || t('Yaş seçilmedi')}</small></div>
        ${p.id === PR.aktif ? `<span class="rozet ok">${t('Şu an')}</span>` : `<button class="btn kucuk" data-gec="${p.id}">${t('Geç')}</button>`}
        <button class="btn ikincil kucuk" data-duz="${p.id}" aria-label="${t('Düzenle')}" title="${t('Düzenle')}">✏️</button>
        ${PR.liste.length > 1 ? `<button class="btn ikincil kucuk" data-sil="${p.id}" aria-label="${t('Sil')}" title="${t('Sil')}">🗑️</button>` : ''}</article>
        ${duzenle === p.id ? form(p) : ''}`).join('')}
      ${duzenle === 'yeni' ? form({ ad: '', yas: null }, true) : `<button class="btn genis" data-duz="yeni">${t('➕ Yeni profil')}</button>`}
      ${PR.liste.some(p => p.yas === 'kucuk' || p.yas === 'cocuk') || window.ebeveynPin && window.ebeveynPin.var() ? `<section class="kart"><h2 style="margin-top:0">${t('Çocuk modu ayarları')}</h2>
        <p><b>${t('Sesli yönerge')}</b></p><p class="soluk">${t('Çocuk modunda yönergeler telefonun sesiyle okunur (okumayı bilmeyen küçükler için).')}</p>
        <div class="satir sola"><button class="btn ${S.ayar.sesliYonerge !== false ? '' : 'ikincil'}" data-sesli="1">${t('Açık')}</button><button class="btn ${S.ayar.sesliYonerge !== false ? 'ikincil' : ''}" data-sesli="0">${t('Kapalı')}</button>
        <button class="btn ikincil" data-git="harfSesleri">${t('🎙️ Harf seslerini kaydet')}</button></div>
        <p style="margin-top:16px"><b>${t('Büyükler PIN\'i')}</b></p><p class="soluk">${window.ebeveynPin && window.ebeveynPin.var() ? t('Büyükler bölümü 4 haneli PIN ile korunuyor. Açınca 5 dakika tekrar sorulmaz.') : t('Henüz PIN yok. Büyükler bölümüne ilk girişte belirlenir.')}</p>
        <div class="satir sola"><button class="btn ikincil" id="pinDegistir">${window.ebeveynPin && window.ebeveynPin.var() ? t('PIN\'i değiştir') : t('PIN belirle')}</button></div></section>` : ''}
      <p class="soluk kucukyazi">${PLAY_BUILD ? t('Profil değiştirince uygulama yeniden açılır.') : t('Hesaba giriş yaptıysan profiller hesabında da saklanır. Profil değiştirince uygulama yeniden açılır.')}</p></main>`;
    const yenile = d => { screenStack[screenStack.length - 1] = ['profiller', [d]]; renderScreen(); };
    app.querySelectorAll('[data-duz]').forEach(b => b.onclick = () => yenile(duzenle === b.dataset.duz ? undefined : b.dataset.duz));
    if ($('#pinDegistir')) $('#pinDegistir').onclick = async () => { if (window.ebeveynPin && await window.ebeveynPin.degistir()) { toast(t('PIN kaydedildi ✓')); renderScreen(); } };
    app.querySelectorAll('[data-sesli]').forEach(b => b.onclick = () => { S.ayar.sesliYonerge = b.dataset.sesli === '1'; saveState(); if (S.ayar.sesliYonerge && window.Sesli) { window.Sesli.acik = true; window.Sesli.soyle(t('Sesli yönerge açık.')); } renderScreen(); });
    app.querySelectorAll('[data-gec]').forEach(b => b.onclick = () => switchProfile(b.dataset.gec));
    app.querySelectorAll('[data-fy]').forEach(b => b.onclick = () => { b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('aktif', x === b)); });
    app.querySelectorAll('[data-kaydet]').forEach(b => b.onclick = () => {
      if (b.dataset.kilit) return;   // çift dokunuşta ikinci kayıt engellenir (mükerrer profil hatası)
      const f = b.closest('[data-form]'), ad = f.querySelector('.fAd').value.trim().slice(0, 20), yb = f.querySelector('[data-fy].aktif');
      if (!yb) { toast(t('Yaş grubunu seç.')); return; }
      b.dataset.kilit = '1';
      const oncekiCocuk = isChildProfile();
      if (b.dataset.kaydet === 'yeni') {
        const id = 'p' + Date.now().toString(36);
        PR.liste.push({ id, ad, yas: yb.dataset.fy, d: Date.now() }); toast(t('Profil eklendi ✓'));
      } else { const p = PR.liste.find(x => x.id === b.dataset.kaydet); p.ad = ad; p.yas = yb.dataset.fy; p.d = Date.now(); toast(t('Kaydedildi ✓')); }
      saveProfiles(); syncProfiles();
      if (oncekiCocuk !== isChildProfile()) { homePage(); return; }   // aktif profilin modu değişti
      yenile();
    });
    app.querySelectorAll('[data-sil]').forEach(b => b.onclick = async () => {
      const p = PR.liste.find(x => x.id === b.dataset.sil); if (!p || PR.liste.length < 2) return;
      const v = profileData(p), ad = p.ad || t('Profil {0}', PR.liste.indexOf(p) + 1);
      const gecilen = Object.values(v.ilerleme || {}).filter(x => x && x.gecti).length;
      const yildiz = Object.values(((v.cocuk || {}).d) || {}).reduce((t2, d) => t2 + (d.y || 0), 0);
      const kayip = [gecilen ? t('{0} bölüm', gecilen) : '', yildiz ? t('{0} yıldız', yildiz) : '', (v.gecmis || []).length ? t('{0} test', v.gecmis.length) : ''].filter(Boolean).join(', ');
      const aktifMi = p.id === PR.aktif;
      const ok = await confirmDialog(t('“{0}” silinsin mi?', ad),
        (kayip ? t('Bu profilin ilerlemesi silinecek: {0}.', kayip) : t('Bu profilde henüz ilerleme yok.')) + ' ' + (aktifMi ? t('Şu an bu profildesin; silince ilk profile geçilir. Geri alınamaz.') : t('10 saniye içinde geri alabilirsin.')),
        t('Sil'));
      if (!ok) return;
      const sira = PR.liste.indexOf(p), anahtar = p.id === 'p1' ? 'tecvid-ogren.v1' : 'tecvid-ogren.v1.' + p.id;
      // Silme HEMEN kalıcı işaretlenir (tombstone) ve buluta yazılır; böylece eşitleme profili geri getiremez.
      PR.liste = PR.liste.filter(x => x !== p);
      PR.silinen = (PR.silinen || []).filter(x => x.id !== p.id).concat([{ id: p.id, silindi: true, d: Date.now() }]);
      saveProfiles(); syncProfiles();
      const kesinlestir = () => {   // geri alma süresi dolunca: yerel ilerleme verisini ve bulut veri belgesini sil
        const codes = knownClassCodes(readProfileData(p.id)); if (codes.length) handOverCodes(p.id, codes);
        try { localStorage.removeItem(anahtar); } catch (e) { }
        removePearls(p.id);
        if (signedIn() && B().profilSil) B().profilSil(p.id).catch(() => { });
      };
      if (aktifMi) { kesinlestir(); switchProfile(PR.liste[0].id); return; }
      yenile();
      undoToast(t('“{0}” silindi.', ad), () => {   // geri al: tombstone kaldırılır, profil yeni tarihle geri gelir (eşitlemede kazanır)
        PR.silinen = (PR.silinen || []).filter(x => x.id !== p.id);
        p.d = Date.now();
        PR.liste.splice(Math.min(sira, PR.liste.length), 0, p);
        saveProfiles(); syncProfiles();
        if (screenStack[screenStack.length - 1][0] === 'profiller') yenile();
        toast(t('Geri alındı ✓'));
      }, kesinlestir);
    });
  };

  // ------------------------------------------------------------ yetişkin ilerleme tablosu
  const SECTION_GROUPS = [[t('Temel'), ['e1', 'u0']], [t('Mahreç ve sıfat'), ['m1', 'm2', 'm3']], [t('Medler'), ['u1', 'u2', 'u3', 'u4', 'u5', 'u6', 'x1']], [t('Nûn, mîm, ğunne'), ['u7', 'u8', 'u9', 'u10', 'u11', 'u12', 'u13', 'x2']], [t('İleri konular'), ['u14', 'u15', 'u16', 'u17', 'u18', 'u19', 'u20', 'l1', 'a1', 'x3']], [t('Büyük final'), ['x4']]];
  function badges() {
    const g = S.gecmis.filter(h => h.tur !== 'alistirma'), gecilen = U.filter(u => isPassed(u.id) && !(S.ilerleme[u.id] || {}).atla).length;
    const araGecti = U.some(u => u.ara && !u.final && isPassed(u.id) && !(S.ilerleme[u.id] || {}).atla);
    const ezb = Object.values(S.ezber || {}).filter(e => e.tam).length;
    return [
      ['🌱', t('İlk adım'), t('İlk testini çöz'), g.length >= 1],
      ['🔥', t('Bir hafta'), t('7 gün üst üste çalış'), (S.seri.en || S.seri.gun || 0) >= 7],
      ['📚', t('Beş bölüm'), t('5 bölüm geç'), gecilen >= 5],
      ['🏁', t('Ara sınav'), t('Bir ara sınavı geç'), araGecti],
      ['💯', t('Tam puan'), t('Bir testten 100 al'), g.some(h => h.yuzde === 100)],
      ['🧠', t('Hâfıza'), t('Bir sûreyi ezberle'), ezb >= 1],
      ['🎯', t('Azimli'), t('50 test çöz'), g.length >= 50],
      ['🏆', t('Tecvid tamam'), t('Büyük finali geç'), isPassed('x4') && !(S.ilerleme.x4 || {}).atla],
      ['🗓️', t('Soru haftası'), t('7 gün günün sorusunu cevapla'), ((S.gs || {}).gun || 0) >= 7],
      ['🌟', t('Soru ayı'), t('30 gün günün sorusunu cevapla'), ((S.gs || {}).gun || 0) >= 30]
    ];
  }
  // Bu hafta: gün hedefi (pazartesi–pazar) ve en çok zorlanılan 3 kural
  function thisWeekCard() {
    const gun = new Set(Object.keys(S.gunler || {}));
    S.gecmis.forEach(h => gun.add(localDateKey(new Date(h.tarih)))); (S.okuma || []).forEach(o => gun.add(localDateKey(new Date(o.t))));
    const pzt = new Date(); pzt.setHours(12, 0, 0, 0); pzt.setDate(pzt.getDate() - ((pzt.getDay() + 6) % 7));
    const hafta = [...Array(7)].map((_, i) => { const d = new Date(pzt.getTime() + i * GUN); const k = localDateKey(d); return { k, ad: d.toLocaleDateString(DIL === 'en' ? 'en-GB' : 'tr-TR', { weekday: 'narrow' }), v: gun.has(k), bugun: k === isoToday() }; });
    const hedef = S.ayar.haftaHedef || 5, yapilan = hafta.filter(x => x.v).length;
    // kural bazında zayıflık (testlerdeki doğru oranı)
    const ist = {};
    for (const [k, v] of Object.entries(S.srs)) { const p = k.split(':'), u = unitById(p[1]); if (!u) continue; const ex = p[0] === 'e' ? u.ornek[+p[2]] : null; if (p[0] === 'e' && !ex) continue;
      const ad = ex ? R[ex.k].ad : u.ad, x = ist[ad] = ist[ad] || { d: 0, y: 0, u: u.id }; x.d += v.dogru || 0; x.y += v.yanlis || 0; }
    const zor = Object.entries(ist).map(([ad, x]) => ({ ad, u: x.u, n: x.d + x.y, oran: Math.round(x.d / Math.max(1, x.d + x.y) * 100) })).filter(x => x.n >= 3 && x.oran < 80).sort((a, b) => a.oran - b.oran).slice(0, 3);
    return `<h2 class="baslik">${t('Bu hafta')}</h2><article class="kart bu-hafta">
      <div class="satir-bilgi"><b>${t('{0}/{1} gün çalıştın', yapilan, hedef)}</b>${yapilan >= hedef ? `<span class="rozet ok">${t('Hedef tamam ✓')}</span>` : ''}</div>
      <div class="hafta-gun">${hafta.map(x => `<span class="${x.v ? 'dolu' : ''} ${x.bugun ? 'bugun' : ''}"><i>${x.v ? '✓' : ''}</i><small>${esc(x.ad)}</small></span>`).join('')}</div>
      <p class="soluk kucukyazi week-goal">${t('Haftalık hedef:')} ${[3, 5, 7].map(k => `<button class="cip ${hedef === k ? 'aktif' : ''}" data-hhedef="${k}">${t('{0} gün', k)}</button>`).join(' ')}</p>
      ${(S.gs || {}).gun ? `<p class="kucukyazi">🎯 ${t('Günün sorusu: {0} gün cevapladın, {1} doğru.', S.gs.gun, S.gs.dogru || 0)}</p>` : ''}
      ${zor.length ? `<h3>${t('🎯 En çok zorlandığın kurallar')}</h3>${zor.map(x => `<button class="hk" data-git="ders|${x.u}"><span>${esc(x.ad)}</span><b class="kirmizi">${percentString(x.oran)}</b></button>`).join('')}` : ''}
    </article>`;
  }
  // Shared tabs for the three progress screens (adult profiles only; children keep the single reading report)
  const progressTabs = aktif => isChildProfile() ? '' : `<div class="kuran-sekme" role="tablist">${[['ilerleme', t('Gelişim')], ['kuranIstatistik', t('Okuma')], ['okumaRaporu', t('Hatalar')]].map(([k, ad]) => `<button role="tab" aria-selected="${k === aktif}" class="${k === aktif ? 'aktif' : ''}" data-psekme="${k}">${ad}</button>`).join('')}</div>`;
  const bindProgressTabs = () => app.querySelectorAll('[data-psekme]').forEach(b => b.onclick = () => { if (b.classList.contains('aktif')) return; screenStack[screenStack.length - 1] = [b.dataset.psekme, []]; renderScreen(); window.scrollTo(0, 0); });
  EKRAN.ilerleme = function () {
    const toplam = U.length, gecilen = U.filter(u => isPassed(u.id)).length, yuzde = Math.round(gecilen / toplam * 100);
    const g = S.gecmis.filter(h => h.tur !== 'alistirma');
    const ort = a => a.length ? Math.round(a.reduce((x, y) => x + y.yuzde, 0) / a.length) : null;
    const son10 = ort(g.slice(-10));
    const plan = memorizationPlan(), memoDue = plan.yakin.filter(e => !plan.yeni[0] || e.n !== plan.yeni[0].n).length + plan.uzak.length;   // surahs due for review in Ezber (today's new lesson is not a review)
    const hafta = ts => Math.floor((nowMs() - ts) / (7 * GUN));
    const buHafta = g.filter(h => hafta(h.tarih) === 0), gecenHafta = g.filter(h => hafta(h.tarih) === 1);
    const ezberAyet = Object.values(S.ezber || {}).reduce((a, e) => a + (e.tam ? (e.toplam || e.a || 0) : (e.a || 0)), 0);
    const siradaki = U.find(u => !isPassed(u.id));
    const seviye = isPassed('x4') ? t('Tamamlandı') : !siradaki ? '—' : ['e1', 'u0'].includes(siradaki.id) ? t('Başlangıç') : U.indexOf(siradaki) <= U.findIndex(u => u.id === 'x1') ? t('Temel') : U.indexOf(siradaki) <= U.findIndex(u => u.id === 'x2') ? t('Orta') : t('İleri');
    // son 12 hafta etkinlik ızgarası
    const countOf = {}; S.gecmis.forEach(h => { const k = localDateKey(new Date(h.tarih)); countOf[k] = (countOf[k] || 0) + 1; });
    const bugunD = new Date(); bugunD.setHours(12, 0, 0, 0); const haftaGunu = (bugunD.getDay() + 6) % 7;
    const bas = new Date(bugunD.getTime() - (77 + haftaGunu) * GUN);
    let izgara = ''; for (let i = 0; i < 84; i++) { const d = new Date(bas.getTime() + i * GUN); const k = localDateKey(d); const n = countOf[k] || 0; const ileri = d > bugunD; izgara += `<i class="s${ileri ? 'x' : n >= 6 ? 4 : n >= 3 ? 3 : n >= 2 ? 2 : n ? 1 : 0}" title="${k}: ${n}"></i>`; }
    const aktifGun = Object.keys(countOf).filter(k => (nowMs() - new Date(k).getTime()) < 84 * GUN).length;
    // bölüm hâkimiyeti (aralıklı tekrar kutularından)
    const hakim = {}; Object.entries(S.srs).forEach(([k, v]) => { const id = k.split(':')[1]; if (!unitById(id)) return; (hakim[id] = hakim[id] || []).push(v.kutu || 0); });
    const hk = Object.entries(hakim).filter(([, l]) => l.length >= 3).map(([id, l]) => ({ u: unitById(id), p: Math.round(l.reduce((a, b) => a + b, 0) / l.length / 6 * 100) })).sort((a, b) => b.p - a.p);
    const guclu = hk.slice(0, 3), zayif = hk.slice(-3).reverse().filter(x => !guclu.includes(x) && x.p < 70);
    const rz = badges();
    app.innerHTML = `${pageHeader(t('İlerleme'))}<main class="pano">
      ${progressTabs('ilerleme')}
      <section class="pano-ust">
        <div class="halka buyuk" style="--p:${yuzde}"><b>${percentString(yuzde)}</b><small>${gecilen}/${toplam} ${t('bölüm')}</small></div>
        <div><small class="soluk">${t('Seviye')}</small><h2>${seviye}</h2>
          <p class="soluk">${siradaki ? t('Sıradaki: ') + esc(siradaki.ad) : t('Maşallah! Bütün müfredatı bitirdin. 🎉')}</p>
          ${siradaki ? `<button class="btn kucuk" data-git="${siradaki.ara ? 'sinavGiris|' + siradaki.id : 'ders|' + siradaki.id}">${t('Devam et')}</button>` : ''}</div>
      </section>
      ${!gecilen && !S.gecmis.length && !ezberAyet && !S.seri.gun ? firstLessonCard() : `<div class="pano-kutular">
        <div><span>🔥</span><b>${S.seri.gun || 0}</b><small>${t('gün seri')}${S.seri.en > (S.seri.gun || 0) ? ' · ' + t('en uzun {0}', S.seri.en) : ''}</small></div>
        <div><span>📝</span><b>${g.length}</b><small>${t('test')}</small></div>
        <div><span>📈</span><b>${son10 == null ? '—' : percentString(son10)}</b><small>${t('son 10 ortalama')}</small></div>
        <div><span>🗓️</span><b>${buHafta.length}</b><small>${t('bu hafta test')}${gecenHafta.length ? ` · ${buHafta.length >= gecenHafta.length ? '▲' : '▼'} ${t('geçen hafta {0}', gecenHafta.length)}` : ''}</small></div>
        <div><span>🧠</span><b>${ezberAyet}</b><small>${t('ezber âyet')}</small></div>
        <div><span>🔁</span><b>${dueItems().length + memoDue}</b><small>${t('tekrar bekleyen')}${memoDue ? ' · ' + t('{0} sûre', memoDue) : ''}</small></div>
      </div>`}
      ${thisWeekCard()}
      <h2 class="baslik">${t('Konu grupları')}</h2>
      <article class="kart">${SECTION_GROUPS.map(([ad, idler]) => { const l = idler.filter(unitById), b = l.filter(isPassed).length; const p = l.length ? Math.round(b / l.length * 100) : 0; return `<div class="grup-cubuk"><div class="satir-bilgi"><b>${ad}</b><small>${b}/${l.length}</small></div><div class="pano-cubuk"><div style="width:${p}%"></div></div></div>`; }).join('')}</article>
      <h2 class="baslik">${t('Etkinlik (son 12 hafta)')}</h2>
      <article class="kart"><div class="izgara">${izgara}</div><div class="izgara-alt"><small class="soluk">${t('{0} gün çalıştın', aktifGun)}</small><span class="izgara-lejant"><small>${t('Az')}</small><i class="s1"></i><i class="s2"></i><i class="s3"></i><i class="s4"></i><small>${t('Çok')}</small></span></div></article>
      ${hk.length ? `<h2 class="baslik">${t('Hâkimiyet')}</h2><div class="iki-sutun">
        <article class="kart"><h3>${t('💪 Güçlü olduğun')}</h3>${guclu.map(x => `<div class="hk"><span>${x.u.ikon} ${esc(x.u.ad)}</span><b class="yesil">${percentString(x.p)}</b></div>`).join('')}</article>
        <article class="kart"><h3>${t('🎯 Çalışman gereken')}</h3>${zayif.length ? zayif.map(x => `<button class="hk" data-git="ders|${x.u.id}"><span>${x.u.ikon} ${esc(x.u.ad)}</span><b class="kirmizi">${percentString(x.p)}</b></button>`).join('') : `<p class="soluk">${t('Zayıf konu görünmüyor. Böyle devam!')}</p>`}</article></div>` : ''}
      <h2 class="baslik">${t('Rozetler')} <small class="soluk">${rz.filter(r => r[3]).length}/${rz.length}</small></h2>
      <div class="rozetler">${rz.map(([ik, ad, alt, ok]) => `<div class="${ok ? 'kazanildi' : ''}"><span>${ik}</span><b>${ad}</b><small>${alt}</small></div>`).join('')}</div>
      <button class="btn ikincil genis" data-git="gecmis" style="margin-top:14px">${t('📈 Bütün test geçmişi')}</button>
    </main>`;
    bindProgressTabs();
    app.querySelectorAll('[data-hhedef]').forEach(b => b.onclick = () => { S.ayar.haftaHedef = +b.dataset.hhedef; saveState(); renderScreen(); });
  };

  function showOpening() {
    if (navigator.webdriver) return;   // otomatik testlerde atla
    try { if (sessionStorage.getItem('hk.acilisYok')) { sessionStorage.removeItem('hk.acilisYok'); return; } } catch (e) { }
    // Hadis günde bir kez tam süre gösterilir; sonraki açılışlarda kısa
    let kisa = false; try { kisa = localStorage.getItem('hk.acilisGun') === isoToday(); localStorage.setItem('hk.acilisGun', isoToday()); } catch (e) { }
    const d = document.createElement('div'); d.className = 'acilis';
    d.innerHTML = `<div class="acilis-ic"><img class="acilis-logo" src="icons/icon-512.png" alt=""><h1>${t('Kur\'an Yolum')}</h1>
      <p class="acilis-ar" dir="rtl" lang="ar">${HADITH_AR}</p><p class="acilis-tr">${hadithText()}</p><p class="acilis-kaynak">${hadithSource()}</p>
      <p class="acilis-dokun">${t('Devam etmek için dokun')}</p></div>`;
    document.body.appendChild(d);
    const kapat = () => { if (!d.isConnected) return; d.classList.add('gizlen'); setTimeout(() => d.remove(), 450); };
    d.onclick = kapat; setTimeout(kapat, kisa ? 1000 : 2600);
  }
  // Çocuk modu (cocuk.js) bağlanır
  const CHILD_MODE = window.CocukModu ? window.CocukModu({ EKRAN, git: navigateTo, anaSayfa: homePage, ust: pageHeader, kaydet: saveState, bugun: isoToday, seriGuncelle: updateStreak, toast, S: () => S, profil: AKTIF, ciz: () => renderScreen(), ekranDegistir: switchScreen, buyugeGec: s_ => switchToAdult(s_), sureSes: n => surahAudioStatus(n), ayetCal: (r, btn, bitince) => cal(KidsRecitation.url(r), btn, ayahUrl(r, RECITERS[0].klasor), bitince), odevler: () => childHomework(), sure: n => SURAH(n), sureYukle: n => loadSurah(n), kelimeCal: (r, w, btn) => cal(wordUrl(r, w), btn), ayetOku: async (n, a, blob) => (await prepareReading()).ayetRaporu(n, a, blob) }) : null;
  // ------------------------------------------------------------ MEŞK MODU (özel: Ayarlar'dan açılır)
  // Geleneksel meşk: hoca parça parça okur, öğrenci tekrar eder, hata düzeltilir; parça yeterince doğru
  // okununca sonrakine geçilir, sonunda ayetin tamamı birlikte okunur.
  const MESHK_STATE = { n: 0, a: 0, p: 0, dogru: 0, kayit: null, sonuc: null, bekliyor: false };
  function meshkParts(n, a) {
    const w = SURAH(n).ayet[a - 1].split(' '), l = [];
    const boy = w.length <= 4 ? w.length : 3;
    for (let i = 0; i < w.length; i += boy) l.push([i, Math.min(w.length, i + boy) - 1]);
    if (l.length > 1 && l[l.length - 1][1] - l[l.length - 1][0] < 1) { const s = l.pop(); l[l.length - 1][1] = s[1]; }   // tek kelime kalmasın
    if (l.length > 1) l.push([0, w.length - 1]);   // en sonda ayetin tamamı
    return l;
  }
  // Fonetik referansın bir kelime aralığı (parçayı ayrı değerlendirmek için)
  function altRef(ref, i, j) {
    const P = Array.from(ref.p), o = ref.sp[i][0], z = ref.sp[j][1];
    return { p: P.slice(o, z).join(''), sp: ref.sp.slice(i, j + 1).map(([x, y]) => [x - o, y - o]), u: ref.u.filter(x => x[3] >= i && x[3] <= j).map(x => [x[0] - o, x[1] - o, x[2], x[3] - i, ...x.slice(4)]) };
  }
