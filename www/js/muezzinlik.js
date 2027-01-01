/* Kur'an Yolum — Müezzinlik ve Okuyarak pekiştir */
/* app.js bölündü: bu dosyalar sırayla yüklenir, aynı genel kapsamı paylaşır (bkz. TODO.md). */
'use strict';
  // ------------------------------------------------------------ Müezzinlik: ezan, kamet, selâ, namaz sonrası tesbihat
  // S.muezzin[id] = { tam, ilk, son, kutu, vade }
  const MZ = k => (k === 'dua' ? window.DUALAR : window.MUEZZIN) || { M: [], AKIS: [], KAYNAKLAR: [] };   // k: 'dua' → Dualar bölümü (aynı ekranlar)
  const muezzinTrack = x => x && String(x.id).startsWith('d-') ? 'dua' : '';
  const findMuezzinItem = id => MZ().M.concat(MZ('dua').M).find(x => x.id === id);
  const MUEZZIN_INTERVALS = [1, 3, 7, 15, 30];
  const muezzinStatus = id => (S.muezzin || {})[id] || {};
  const muezzinDue = d => !!(d && d.tam && nowMs() >= (d.vade || 0));
  function markMuezzin(id) {
    S.muezzin = S.muezzin || {}; const d = S.muezzin[id] || {};
    const k = d.tam ? Math.min((d.kutu || 0) + 1, MUEZZIN_INTERVALS.length - 1) : 0;
    S.muezzin[id] = { tam: true, ilk: d.ilk || nowMs(), son: nowMs(), kutu: k, vade: nowMs() + MUEZZIN_INTERVALS[k] * GUN }; saveState();
  }
  // Metnin satırları; Kur'an parçaları uygulamanın Kur'an verisinden (yüklenmemişse null)
  // Human recordings of non-Qur'an duas: { "<dua id>": <line count> }; files are sesler/dua/<id>-<line>.mp3 (line numbers start at 0). Empty until the recordings are added (see docs/dua-sesleri.md).
  const DUA_SES = {};
  // Where no shipped recording exists, lines play what a teacher recorded on this phone (HarfSes store, never uploaded)
  const duaKey = (id, i) => `dua:${id}:${i}`;
  const OWN_DUA = new Map();   // key -> blob URL ('' when the stored take cannot be read)
  let duaStoreReady = false;
  const ownDuaLoaded = x => duaStoreReady && x.satir.every((_, i) => OWN_DUA.has(duaKey(x.id, i)) || !HarfSes.kendi(duaKey(x.id, i)));
  async function loadOwnDua(x) {
    await HarfSes.ac(); duaStoreReady = true;
    for (let i = 0; i < x.satir.length; i++) {
      const k = duaKey(x.id, i); if (OWN_DUA.has(k) || !HarfSes.kendi(k)) continue;
      const blob = await HarfSes.al(k).catch(() => null); OWN_DUA.set(k, blob ? URL.createObjectURL(blob) : '');
    }
  }
  function forgetOwnDua(k) { if (OWN_DUA.get(k)) URL.revokeObjectURL(OWN_DUA.get(k)); OWN_DUA.delete(k); }
  function waitForOwnDua(x, screen) {
    if (!x.satir || ownDuaLoaded(x)) return false;
    app.innerHTML = `${pageHeader(esc(x.ad))}<main><p class="soluk">${t('Yükleniyor…')}</p></main>`;
    loadOwnDua(x).then(() => { if (screenStack[screenStack.length - 1][0] === screen) renderScreen(); });
    return true;
  }
  function muezzinLines(x) {
    if (x.satir) { const shipped = (DUA_SES[x.id] || 0) >= x.satir.length; return x.satir.map((s_, i) => { const own = OWN_DUA.get(duaKey(x.id, i)); return Object.assign({}, s_, { fkey: x.id + '#' + i }, shipped ? { ses: `sesler/dua/${x.id}-${i}.mp3`, yedek: '' } : own ? { ses: own, yedek: '' } : {}); }); }
    if (x.kuran.some(([s]) => !SURAH(s) || (yazimTr() && !TR_YAZI[s]))) return null;
    const OKU = ((window.OKUNUS || {}).tr) || {};
    // Uzun ayet (Âyetü'l-Kürsî gibi) durak işaretlerinden parçalara bölünür: ekranda kısa kartlar, her parça ayrı okunur
    return x.kuran.flatMap(([s, a]) => { const r = `${s}:${a}`, m = MEAL['tr' + s], med = medineAyet(r).split(' '), gor = ayahText(r).split(' ');
      const ayni = gor.length === med.length, parcalar = [];
      if (med.length > 14) { let b0 = 0; med.forEach((w, i) => { const durak = /[ۖ-ۛ]/.test(w), uzun = i - b0 + 1 >= 12; if (i === med.length - 1 || (durak && i - b0 >= 3) || uzun) { parcalar.push([b0, i]); b0 = i + 1; } }); }
      else parcalar.push([0, med.length - 1]);
      const tek = parcalar.length === 1;
      // Recordings are per ayah, so every part plays the whole ayah
      return parcalar.map(([w0, w1], k) => ({ ar: tek ? ayahText(r) : (ayni ? gor : med).slice(w0, w1 + 1).join(' '), ok: k === parcalar.length - 1 ? OKU[r] || '' : '', tr: k === parcalar.length - 1 && m ? m[a - 1] : '', n: 1,
        ses: ayahUrl(r), yedek: ayahUrl(r, RECITERS[0].klasor), r, parcaNo: tek ? 0 : k + 1, parcaSay: parcalar.length,
        parca: { n: s, a, w0, w1, ilk: med[w0], son: med[w1] } })); });
  }
  // Müezzinlik ve Dualar metinlerinin fonetik referansı (tools/build_mz_fonetik.py), okuyarak ezber için
  let MZF = null;
  const muezzinPhonetic = () => MZF || (MZF = fetch('data/mz-fonetik.json').then(r => r.json()).catch(e => { MZF = null; throw e; }));
  function loadMuezzin(x, ekran) {
    const l = [...new Set((x.kuran || []).map(([s]) => s))];
    Promise.all(l.map(s => loadSurah(s).then(() => DIL === 'en' ? null : loadMeal(s).catch(() => null)))).then(() => { const ek = screenStack[screenStack.length - 1]; if (ek[0] === ekran) renderScreen(); })
      .catch(() => { const m = app.querySelector('main'); if (m) m.innerHTML = `<p class="hata">${t('Metin açılamadı. İnternet bağlantını kontrol et.')}</p>`; });
  }
  // seviye: 0 hiçbiri, 1 yarısı, 2 ilk kelime kalsın, 3 hepsi
  // Texts and duas are never read by a synthetic voice: only human recordings play
  function muezzinLineHTML(s, i, sev, oku) {
    const gizli = wi => sev === 3 || (sev === 2 && wi > 0) || (sev === 1 && wi % 2 === 1);
    const kel = s.ar.split(' ').map((w, wi) => `<span class="kelime${gizli(wi) ? ' gizli' : ''}">${esc(w)}</span>`).join(' ');
    return `<article class="kart mz-kart" id="mz-${i}">
      ${s.not ? `<p class="mz-not">ℹ️ ${esc(s.not)}</p>` : ''}
      <div class="ayet" dir="rtl" lang="ar">${kel}</div>
      ${s.ok ? `<p class="okunus${sev ? ' mz-ok-gizli' : ''}" ${sev ? `role="button" tabindex="0" aria-label="${t('Okunuşu göster')}"` : ''}>${esc(s.ok)}</p>` : ''}
      ${s.tr && !sev ? `<p class="meal">${esc(s.tr)}</p>` : ''}
      <div class="sesler">${s.parcaNo ? `<span class="rozet">${t('Parça {0}/{1}', s.parcaNo, s.parcaSay)}</span>` : ''}${s.n > 1 ? `<span class="rozet">${t('{0} kez söylenir', s.n)}</span>` : ''}${s.ses ? `<button class="sesbtn" data-ses="${s.ses}" data-yedek="${s.yedek}">${s.parcaNo ? t('▶ Ayetin tamamını dinle') : t('▶ Dinle')}</button>` : ''}
        ${oku ? `<button class="sesbtn ${oku.tamam ? 'yesil-btn' : 'ikincil'}" data-mzoku="${i}">${oku.tamam ? '✓ ' + t('Doğru') : '🎙️ ' + t('Oku')}</button>` : ''}</div>
      ${oku ? `<div class="mz-sonuc" id="mzSonuc${i}">${oku.html || ''}</div>` : ''}
    </article>`;
  }
  // One button for everything that can be heard in a text; an ayah shown in parts plays once
  const textAudio = lines => { const heard = lines.filter(s => s.ses), once = heard.filter((s, i) => !i || s.ses !== heard[i - 1].ses); return { count: heard.length, urls: once.map(s => s.ses), backups: once.map(s => s.yedek) }; };
  // Listening stays within reach however far the text is scrolled
  const listenBar = (any, id, label) => any ? `<div class="mz-alt"><button class="btn genis" id="${id}">${label}</button></div>` : '';
  function bindMuezzinHidden() {
    app.querySelectorAll('.mz-kart .kelime.gizli').forEach(k => k.onclick = ev => { ev.stopPropagation(); k.classList.remove('gizli'); });
    app.querySelectorAll('.mz-ok-gizli').forEach(p => { const ac = () => p.classList.remove('mz-ok-gizli'); p.onclick = ac; p.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ac(); } }; });
  }
  EKRAN.muezzin = function (k) {
    const dua = k === 'dua', l = MZ(k).M, tamam = l.filter(x => muezzinStatus(x.id).tam).length;
    const sonraki = l.find(x => !muezzinStatus(x.id).tam), vadeli = l.filter(x => muezzinDue(muezzinStatus(x.id))), waiting = l.filter(x => !x.onay).length;
    app.innerHTML = `${pageHeader(t('🤲 Dualar') + ' · ' + t('Müezzinlik'))}<main>
      <div class="ez-sekme" role="tablist">${[['dua', t('🤲 Dualar')], ['', t('🕌 Müezzinlik')]].map(([id, ad]) => `<button role="tab" aria-selected="${dua === !!id}" class="${dua === !!id ? 'aktif' : ''}" data-mz-sekme="${id}">${ad}</button>`).join('')}</div>
      <section class="kart">
        <p>${dua ? t('Namazda okunan duaları ve günlük duaları sırayla ezberle: önce oku ve anlamına bak, sonra gizleyerek ezberden söyle.') : t('Ezan, kamet, selâ ve namaz sonrası tesbihatı sırayla ezberle. Sıra bir öneridir; istediğin metne geçebilirsin.')}</p>
        <div class="bar"><div class="iyi" style="width:${l.length ? Math.round(tamam / l.length * 100) : 0}%"></div></div>
        <p class="soluk kucukyazi">${t('{0}/{1} metin ezberlendi', tamam, l.length)}</p>
        ${vadeli.length ? `<p class="kucukyazi">🔁 <b>${t('Tekrar zamanı:')}</b> ${vadeli.map(x => esc(x.ad)).join(', ')}</p>` : ''}
        <div class="satir sola">${vadeli.length ? `<button class="btn" data-git="muezzinMetin|${vadeli[0].id}">${t('Tekrar et')}</button>` : sonraki ? `<button class="btn" data-git="muezzinMetin|${sonraki.id}">${t('Sıradaki: {0}', esc(sonraki.ad))}</button>` : ''}
          ${dua ? '' : `<button class="btn ikincil" data-git="muezzinProva|0">🎭 ${t('Namaz sonrası provası')}</button>`}</div>
      </section>
      ${waiting ? `<p class="not mz-waiting">${waiting === l.length ? t('Bu metinler hoca onayı bekliyor.') : t('{0} metin hoca onayı bekliyor. Onaylananlarda "Hoca onaylı" yazar.', waiting)}</p>` : ''}
      <div class="bolumler">${l.map((x, i) => { const d = muezzinStatus(x.id);
        const durum = d.tam ? (muezzinDue(d) ? t('🔁 Tekrar zamanı') : t('✓ Ezberlendi')) : x.onay && waiting ? t('Hoca onaylı') : '';
        return `<button class="bolum" data-git="muezzinMetin|${x.id}"><span class="ikon">${d.tam ? '✅' : x.ikon}</span><span class="bad"><small>${[`${i + 1}.${x.alt ? ' ' + esc(x.alt) : ''}`, durum].filter(Boolean).join(' · ')}</small>${esc(x.ad)}</span><span class="rozet">›</span></button>`; }).join('')}</div>
      <p class="soluk kucukyazi" style="margin-top:12px">${dua ? t('Doğru okuyuşu bir hocadan dinleyerek öğren. Buradaki metinler sözleri ezberlemen içindir.') : t('Ezan, kamet ve selâ makamla okunur; makamı ve doğru okuyuşu bir hocadan öğren. Buradaki metinler sözleri ezberlemen içindir.')}</p>
      <details class="kural-ara"><summary>${t('Kaynaklar')}</summary><ul class="kucukyazi">${MZ(k).KAYNAKLAR.map(([ad, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${esc(ad)}</a></li>`).join('')}</ul>
        ${l.some(x => !x.onay) ? `<p class="soluk kucukyazi">${t('Okunuşlar ve anlamlar bu uygulama için yazıldı. "Hoca onayı bekliyor" yazan metinler bir hoca tarafından kontrol edildikten sonra onaylanacak.')}</p>` : ''}</details>
    </main>`;
    app.querySelectorAll('[data-mz-sekme]').forEach(b => b.onclick = () => { screenStack[screenStack.length - 1] = ['muezzin', b.dataset.mzSekme ? [b.dataset.mzSekme] : []]; renderScreen(); });
  };
  // Ezber adımları (Ezber sekmesindeki gibi): Dinle → Bakarak oku → Yarısı gizli → Ezberden. Okuma adımlarında her satır
  // 🎙️ ile okunur; sözler doğruysa satır ✓ olur, hepsi ✓ olunca sonraki adım açılır, son adım bitince metin ezberlenmiş sayılır.
  // Kelimeler okurken açılmaz (canlı takip yok): satır okunup bitince değerlendirilir.
  const MZT = { id: '', adim: -1, tamam: {}, html: {} };
  const MUEZZIN_PASS = 80;
  EKRAN.muezzinMetin = function (id) {
    const x = findMuezzinItem(id); if (!x) { screenStack.pop(); return renderScreen(); }
    if (waitForOwnDua(x, 'muezzinMetin')) return;
    const satirlar = muezzinLines(x);
    if (!satirlar) { app.innerHTML = `${pageHeader(esc(x.ad))}<main><p class="soluk">${t('Yükleniyor…')}</p></main>`; loadMuezzin(x, 'muezzinMetin'); return; }
    if (x.kuran && DIL !== 'en' && !MEAL['tr' + x.kuran[0][0]]) loadMuezzin(x, 'muezzinMetin');
    const d = muezzinStatus(x.id), l = MZ(muezzinTrack(x)).M, i = l.indexOf(x), sonraki = l[i + 1];
    const audio = textAudio(satirlar), sesler = audio.urls, complete = audio.count === satirlar.length;
    const whole = complete && sesler.length === 1 ? sesler[0] : '';   // "Karşılaştır" plays one clip: offered only when it is the whole text
    const recordable = !!x.satir && (DUA_SES[x.id] || 0) < x.satir.length;   // no shipped recording: a teacher can record it here
    const ADIM = [t('Dinle'), t('Bakarak'), t('Yarısı'), t('Ezberden')];
    S.mzAdim = S.mzAdim || {};
    const adim = Math.max(0, Math.min(3, S.mzAdim[x.id] || 0));
    if (MZT.id !== x.id || MZT.adim !== adim) Object.assign(MZT, { id: x.id, adim, tamam: {}, html: {} });
    const sev = adim <= 1 ? 0 : adim === 2 ? 1 : 3, okuma = adim >= 1 && window.MediaRecorder;
    const dogruSay = satirlar.filter((_, j) => MZT.tamam[j]).length;
    const yonerge = adim === 0 && recordable && !sesler.length ? t('Bu metnin kaydı henüz yok. Doğru okuyan bir yakının satır satır ses ekleyebilir; sen de dinleyerek öğrenirsin. Okuyabiliyorsan kayıtsız devam et.')
      : adim === 0 && !complete ? t('{0}/{1} satırın kaydı var. Dinle düğmesi kayıtlı satırları okur.', audio.count, satirlar.length)
      : adim === 0 ? t('Önce dinle: metni gözünle takip ederek kayıttan dinle. Bitince "Dinledim" ile sonraki adıma geç.')
      : adim === 1 ? t('Metne bakarak her satırı 🎙️ ile oku. Sözler doğruysa satır ✓ olur.')
      : adim === 2 ? t('Kelimelerin yarısı gizli. Her satırı 🎙️ ile oku; takıldığın kelimeye dokunup bakabilirsin.')
      : t('Hepsi gizli. Her satırı ezberden 🎙️ ile oku. Hepsi ✓ olunca ezberlenmiş sayılır.');
    app.innerHTML = `${pageHeader(esc(x.ad))}
      <nav class="ez-adimlar" aria-label="${t('Adımlar')}" style="--n:4">${ADIM.map((ad, j) => { return `<button class="ez-adim ${j < adim || (d.tam && j === 3) ? 'tamam' : j === adim ? 'aktif' : ''}" data-mzadim="${j}" ${j === adim ? 'aria-current="step"' : ''}><span></span>${ad}</button>`; }).join('')}</nav>
      <main class="${sesler.length ? 'mz-dinlemeli' : ''}">
      <section class="kart ezber-ust">
        <p class="soluk kucukyazi">${i + 1}/${l.length}${x.alt ? ' · ' + esc(x.alt) : ''} ${x.onay ? '' : `· <span class="rozet uyari">${t('Hoca onayı bekliyor')}</span>`}</p>
        ${x.not ? `<p class="mz-not">ℹ️ ${esc(x.not)}</p>` : ''}
        <p>${yonerge}</p>
        ${adim >= 1 ? `<p class="kucukyazi"><b>${t('{0}/{1} satır doğru', dogruSay, satirlar.length)}</b></p>` : ''}
        <div class="satir sola">${adim === 0 ? `<button class="btn ikincil" id="mzDinledim">${sesler.length ? t('Dinledim, sonraki adım ›') : t('Kayıtsız devam et ›')}</button>` : ''}
          ${recordable ? `<button class="lejant-ac" id="mzAddAudio">🎙️ ${sesler.length ? t('Ses kayıtlarını düzenle') : t('Bu metne ses ekle')}</button>` : ''}</div>
        ${adim === 0 && recordable && !sesler.length ? '' : recordingHTML('mz-' + x.id, whole)}${whole ? `<span hidden data-yedek data-ses="${whole}"></span>` : ''}
      </section>
      ${satirlar.map((s_, j) => muezzinLineHTML(s_, j, sev, okuma ? { tamam: MZT.tamam[j], html: MZT.html[j] } : null)).join('')}
      <section class="kart">
        ${adim >= 1 ? `<p class="soluk kucukyazi">${t('Yapay zekâ sözleri kontrol eder; makamı ve tecvidi değil. Son söz hocanındır.')}</p>` : ''}
        <div class="satir sola"><button class="btn ${adim >= 1 ? 'ikincil' : ''}" id="mzEzber">${d.tam ? t('✓ Tekrar ettim') : t('✓ Ezberledim')}</button>
          ${sonraki ? `<button class="btn ikincil" data-git="muezzinMetin|${sonraki.id}">${t('Sonraki: {0}', esc(sonraki.ad))} ›</button>` : ''}</div>
        ${d.tam ? `<p class="soluk kucukyazi">${t('Ezberlendi. Sonraki tekrar: {0}', new Date(d.vade).toLocaleDateString(DIL === 'en' ? 'en-GB' : 'tr-TR'))}</p>` : ''}
        <p class="soluk kucukyazi">📚 ${esc(x.kaynak || '')}</p>
      </section>
    </main>${listenBar(sesler.length, 'mzHepsi', complete ? t('▶ Tamamını dinle') : t('▶ Dinle'))}`;
    bindMuezzinHidden();
    if (MUEZZIN_RECORDINGS) lockPlayback(true);   // redrawn while a line is still being checked
    const adimaGec = j => { S.mzAdim[x.id] = j; saveState(); renderScreen(); window.scrollTo(0, 0); };
    app.querySelectorAll('[data-mzadim]').forEach(b => b.onclick = () => adimaGec(+b.dataset.mzadim));
    const h = $('#mzHepsi'); if (h) h.onclick = () => playSequence(sesler, h, audio.backups);
    const add = $('#mzAddAudio'); if (add) add.onclick = async () => { if (!isChildProfile() || await askParentLock()) navigateTo('duaRecord', x.id); };
    const dn = $('#mzDinledim'); if (dn) dn.onclick = () => adimaGec(1);
    const ezberle = () => { markMuezzin(x.id); toast(d.tam ? t('Tekrar kaydedildi ✓') : t('Maşallah! "{0}" ezberlendi 🎉', x.ad)); };
    $('#mzEzber').onclick = () => { ezberle(); if (!d.tam && sonraki) { screenStack[screenStack.length - 1] = ['muezzinMetin', [sonraki.id]]; } renderScreen(); };
    app.querySelectorAll('[data-mzoku]').forEach(b => b.onclick = () => readMuezzinLine(x, satirlar, +b.dataset.mzoku, b, () => {
      if (satirlar.every((_, j) => MZT.tamam[j])) {
        if (adim < 3) { toast(t('Bütün satırlar doğru! Sonraki adım: {0}', ADIM[adim + 1])); setTimeout(() => { if (screenStack[screenStack.length - 1][0] === 'muezzinMetin') adimaGec(adim + 1); }, 1200); }
        else { ezberle(); if (window.Konfeti) Konfeti.patlat(b, 24); setTimeout(() => { if (screenStack[screenStack.length - 1][0] === 'muezzinMetin') renderScreen(); }, 1200); }
      }
    }));
  };
  let MUEZZIN_RECORDINGS = null;
  // Nothing may play into the microphone while a line is being checked
  const lockPlayback = on => app.querySelectorAll('[data-ses], [data-karsilastir], #mzHepsi, #mzProvaDinle').forEach(b => { b.disabled = on; });
  async function readMuezzinLine(x, satirlar, j, btn, bitince) {
    if (MUEZZIN_RECORDINGS) { if (MUEZZIN_RECORDINGS.btn === btn) MUEZZIN_RECORDINGS.rec.stop(); return; }
    const s_ = satirlar[j], kutu = $('#mzSonuc' + j); if (!kutu) return;
    if (!navigator.mediaDevices || !window.MediaRecorder) return toast(t('Bu cihazda ses kaydı desteklenmiyor.'));
    let O, ref = null;
    try { [O] = await Promise.all([prepareReading(), s_.parca ? null : muezzinPhonetic().then(f => { ref = f[s_.fkey]; })]); } catch (e) { return toast(t('Değerlendirme yüklenemedi. İnternet bağlantını kontrol et.')); }
    if (!s_.parca && !ref) return toast(t('Bu satır için değerlendirme yok.'));
    let akis; try { akis = await openScreenMic({ echoCancellation: false, noiseSuppression: false, autoGainControl: false }, btn); } catch (e) { return toast(t('Mikrofon izni verilmedi. Telefon ayarlarından Kur\'an Yolum için mikrofona izin ver.')); }
    if (!akis) return;
    stopAudio(); O.modelAc().catch(() => { });
    const parca = [], rec = new MediaRecorder(akis); MUEZZIN_RECORDINGS = { rec, btn }; dropOnLeave(rec, akis, () => { MUEZZIN_RECORDINGS = null; }); lockPlayback(true);
    btn.textContent = '⏹ ' + t('Bitir'); btn.classList.add('kirmizi-btn', 'kaydediyor');
    kutu.innerHTML = `<p class="soluk">🎙️ ${t('Dinliyorum… Satırı oku, bitince ⏹ düğmesine dokun.')}</p>`;
    const kelime = s_.ar.split(' ').length, zaman = setTimeout(() => rec.state !== 'inactive' && rec.stop(), Math.min(29, Math.round(kelime * 1.6 + 5)) * 1000);
    rec.ondataavailable = e => { if (e.data && e.data.size) parca.push(e.data); };
    rec.onstop = async () => {
      clearTimeout(zaman); akis.getTracks().forEach(z => z.stop()); MUEZZIN_RECORDINGS = null; lockPlayback(false);
      btn.classList.remove('kirmizi-btn', 'kaydediyor'); btn.textContent = t('Değerlendiriliyor…'); btn.disabled = true;
      kutu.innerHTML = `<p class="soluk">${t('Kontrol ediliyor…')}</p>`;
      let html;
      try {
        const r = await O.metinRaporu(ref, new Blob(parca, { type: rec.mimeType || 'audio/webm' }), s_.parca);
        const yanlis = r.kelimeler.map((w, k) => [w, k]).filter(([w]) => w.notes.some(z => z.severity === 'jali')).map(([, k]) => s_.ar.split(' ')[k]).filter(Boolean);
        const tamam = !!r.heard && r.soz >= MUEZZIN_PASS && yanlis.length <= Math.floor(kelime / 8);
        MZT.tamam[j] = tamam;
        html = !r.heard ? `<p class="r-orta">${t('Sesini duyamadım. Biraz daha yüksek ve yakından oku.')}</p>`
          : tamam ? `<p class="r-iyi"><b>✓ ${t('Sözler doğru')}</b> <small class="soluk">%${r.soz}</small></p>`
          : `<p class="r-orta"><b>${t('Bir daha dene')}</b> <small class="soluk">%${r.soz}</small></p>${yanlis.length ? `<p class="kucukyazi">${t('Dikkat et:')} <span class="ar">${esc(yanlis.join(' · '))}</span></p>` : ''}`;
        updateStreak(); saveState();
      } catch (e) { html = `<p class="hata">${esc(e.message || t('Kontrol edilemedi.'))}</p>`; }
      MZT.html[j] = html;
      if (!document.body.contains(kutu)) return;
      kutu.innerHTML = html; btn.disabled = false;
      btn.textContent = MZT.tamam[j] ? '✓ ' + t('Doğru') : '🎙️ ' + t('Tekrar oku'); btn.classList.toggle('yesil-btn', !!MZT.tamam[j]); btn.classList.toggle('ikincil', !MZT.tamam[j]);
      const say = $('.ezber-ust .kucukyazi b'); if (say) say.textContent = t('{0}/{1} satır doğru', satirlar.filter((_, k) => MZT.tamam[k]).length, satirlar.length);
      bitince();
    };
    rec.start();
  }
  // Namaz sonrası akışı: müezzinin farzdan sonra söyledikleri sırayla, ezberden
  EKRAN.muezzinProva = function (adim) {
    adim = +adim || 0; const A = MZ().AKIS, x = findMuezzinItem(A[adim]); if (!x) { screenStack.pop(); return renderScreen(); }
    if (waitForOwnDua(x, 'muezzinProva')) return;
    const satirlar = muezzinLines(x);
    if (!satirlar) { app.innerHTML = `${pageHeader(t('🎭 Namaz sonrası provası'))}<main><p class="soluk">${t('Yükleniyor…')}</p></main>`; loadMuezzin(x, 'muezzinProva'); return; }
    const git_ = k => { screenStack[screenStack.length - 1] = ['muezzinProva', [k]]; stopAudio(); renderScreen(); }, audio = textAudio(satirlar);
    app.innerHTML = `${pageHeader(t('🎭 Namaz sonrası provası'))}<main class="${audio.count ? 'mz-dinlemeli' : ''}">
      <div class="mz-adimlar">${A.map((k, j) => `<span class="${j < adim ? 'ok' : j === adim ? 'bugun' : ''}" title="${esc(findMuezzinItem(k).ad)}">${j + 1}</span>`).join('')}</div>
      <section class="kart">
        <h2>${adim + 1}. ${esc(x.ad)}</h2>
        ${x.not ? `<p class="mz-not">ℹ️ ${esc(x.not)}</p>` : ''}
        ${x.id === 'ayetelKursi' ? `<p class="mz-not">ℹ️ ${t('Cemaat sessizce okur; müezzin sesli de okuyabilir.')}</p>` : ''}
        <p class="soluk kucukyazi">${t('Ezberden söyle. Takılırsan kelimeye dokun ya da hepsini göster.')}</p>
        ${audio.count ? '' : `<p class="soluk kucukyazi">${t('Bu metnin kaydı henüz yok.')} <button class="lejant-ac" data-git="muezzinMetin|${x.id}">${t('Metni aç')}</button></p>`}
        <button class="lejant-ac" id="mzGoster">👁️ ${t('Hepsini göster')}</button>
      </section>
      ${satirlar.map((s, j) => muezzinLineHTML(s, j, 3)).join('')}
      <div class="satir" style="justify-content:space-between;margin-top:12px">
        ${adim > 0 ? `<button class="btn ikincil" id="mzOnceki">‹ ${t('Önceki')}</button>` : '<span></span>'}
        ${adim < A.length - 1 ? `<button class="btn" id="mzSonraki">${t('Sonraki')} ›</button>` : `<button class="btn" id="mzBitti">${t('Prova bitti ✓')}</button>`}
      </div>
    </main>${listenBar(audio.count, 'mzProvaDinle', t('▶ Dinle'))}`;
    bindMuezzinHidden();
    const pd = $('#mzProvaDinle'); if (pd) pd.onclick = () => playSequence(audio.urls, pd, audio.backups);
    $('#mzGoster').onclick = () => { app.querySelectorAll('.mz-kart .kelime.gizli').forEach(k => k.classList.remove('gizli')); app.querySelectorAll('.mz-ok-gizli').forEach(p => p.classList.remove('mz-ok-gizli')); };
    const o = $('#mzOnceki'); if (o) o.onclick = () => git_(adim - 1);
    const s = $('#mzSonraki'); if (s) s.onclick = () => git_(adim + 1);
    const b = $('#mzBitti'); if (b) b.onclick = () => { toast(t('Allah kabul etsin! Prova tamamlandı 🤲')); goBack(); };
  };

  // ---- hocaya ezber dinletme (Firestore'da sınıfın altında, en fazla ~2 dakika)
  const DINLET = { kayitci: null, blob: null, url: null, bas: 0, zaman: null };
  function listeningHTML() {
    if (DINLET.kayitci) return `<button class="sesbtn kirmizi-btn kaydediyor" id="dinletDur">${t('⏹ Kaydı bitir')}</button> <span class="soluk kucukyazi">${t('En fazla 2 dakika')}</span>`;
    if (DINLET.url) return `<p class="kucukyazi"><b>${t('Kaydın hazır:')}</b></p><audio controls src="${DINLET.url}" style="width:100%"></audio>
      ${studentClasses().length > 1 ? `<label class="kucukyazi">${t('Hangi sınıfa?')} <select id="dinletSinif">${studentClasses().map(c => `<option value="${esc(c.kod)}">${esc(c.sinifAd || c.kod)}</option>`).join('')}</select></label>` : ''}
      <div class="satir sola"><button class="btn" id="dinletGonder">${t('📤 Hocama gönder')}</button><button class="btn ikincil" id="dinletSil">${t('Sil')}</button></div>`;
    return `<button class="lejant-ac" id="dinletBas">🎙️ ${t('Hocama ezber dinlet')}</button> <span class="soluk kucukyazi">${t('Ezberden oku, kaydını hocan dinlesin.')}</span>`;
  }
  function bindListening(n, son) {
    const kutu = $('#dinletKutu'); if (!kutu) return;
    const yenile = () => { kutu.innerHTML = listeningHTML(); bindListening(n, son); };
    const b = $('#dinletBas'); if (b) b.onclick = async () => {
      if (!navigator.mediaDevices || !window.MediaRecorder) return toast(t('Bu cihazda ses kaydı desteklenmiyor.'));
      let akis; try { akis = await openScreenMic(true, b); } catch (e) { return toast(t('Mikrofon izni verilmedi. Telefon ayarlarından Kur\'an Yolum için mikrofona izin ver.')); }
      if (!akis) return;
      const parca = []; let r; try { r = new MediaRecorder(akis, { audioBitsPerSecond: 24000 }); } catch (e) { r = new MediaRecorder(akis); }
      DINLET.kayitci = r; dropOnLeave(r, akis, () => { DINLET.kayitci = null; clearTimeout(DINLET.zaman); }, () => { const [name, args] = screenStack[screenStack.length - 1]; return name === 'sure' && +args[0] === n; }); DINLET.bas = Date.now();
      r.ondataavailable = e => { if (e.data && e.data.size) parca.push(e.data); };
      r.onstop = () => { akis.getTracks().forEach(x => x.stop()); clearTimeout(DINLET.zaman); DINLET.kayitci = null; DINLET.blob = new Blob(parca, { type: r.mimeType || 'audio/webm' }); if (DINLET.url) URL.revokeObjectURL(DINLET.url); DINLET.url = URL.createObjectURL(DINLET.blob); DINLET.sure = Math.round((Date.now() - DINLET.bas) / 1000); yenile(); };
      r.start(); DINLET.zaman = setTimeout(() => r.state !== 'inactive' && r.stop(), 120000); yenile();
    };
    const d = $('#dinletDur'); if (d) d.onclick = () => DINLET.kayitci && DINLET.kayitci.state !== 'inactive' && DINLET.kayitci.stop();
    const sl = $('#dinletSil'); if (sl) sl.onclick = () => { if (DINLET.url) URL.revokeObjectURL(DINLET.url); DINLET.url = null; DINLET.blob = null; yenile(); };
    const g = $('#dinletGonder'); if (g) g.onclick = async () => {
      const sec_ = $('#dinletSinif'); const c = studentClasses().find(x => x.kod === (sec_ ? sec_.value : '')) || studentClasses()[0];
      // Every send is confirmed; a child profile additionally needs the parent lock the first time
      const firstChildSend = isChildProfile() && !S.ayar.dinletmeOnay;
      if (firstChildSend && !(await window.ebeveynKilidi())) return;
      if (!(await confirmRecordingSend(c.sinifAd || c.kod, isChildProfile()))) return;
      if (firstChildSend) { S.ayar.dinletmeOnay = nowMs(); saveState(); }
      g.disabled = true; g.textContent = t('Gönderiliyor…');
      const veri = await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1] || ''); fr.readAsDataURL(DINLET.blob); });
      if (veri.length > 880000) { toast(t('Kayıt çok uzun. Daha kısa bir bölüm oku (yaklaşık 2 dakikadan az).')); g.disabled = false; g.textContent = t('📤 Hocama gönder'); return; }
      try { await B().dinletGonder(c.kod, { ad: c.ad, n, a1: 1, a2: son, ses: veri, mime: DINLET.blob.type || 'audio/webm', sure: DINLET.sure || 0 }); toast(t('Kaydın hocana gönderildi ✓')); if (DINLET.url) URL.revokeObjectURL(DINLET.url); DINLET.url = null; DINLET.blob = null; yenile(); }
      catch (x) { toast(x.message); g.disabled = false; g.textContent = t('📤 Hocama gönder'); }
    };
  }
  const listeningStatus = d => d.puan === 'iyi' ? `<span class="rozet ok">👍 ${t('Güzel')}</span>` : d.puan === 'tekrar' ? `<span class="rozet kilit" style="background:var(--altin-acik)">🔁 ${t('Tekrar çalış')}</span>` : `<span class="rozet kilit">${t('Dinlenmedi')}</span>`;

  // ============================================================ OKUMA RAPORU (yapay zekâ ile tecvid kontrolü)
  // S.okuma = [{ t, n, a, w (kelime), j (açık hata), k (ince hata), notlar: [[kelime, kural, şiddet, mesaj]] }]
  let readingLoading = null;
  function prepareReading() {
    if (window.Okuma) return Promise.resolve(window.Okuma);
    if (!readingLoading) readingLoading = new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'js/okuma.js'; s.onload = () => ok(window.Okuma); s.onerror = () => no(new Error(t('Okuma raporu yüklenemedi.'))); document.head.appendChild(s); });
    return readingLoading;
  }
  const RULE_NAMES = () => ({
    NormalMaddRule: t('Med-i tabîî'), MonfaselMaddRule: t('Med-i munfasıl'), MottaselMaddRule: t('Med-i muttasıl'), MottaselMaddPauseRule: t('Med-i muttasıl'),
    LazemMaddRule: t('Med-i lâzım'), AaredMaddRule: t('Med-i ârız'), LeenMaddRule: t('Med-i lîn'), BadalMadd: t('Med-i bedel'), LeenHamzaMadd: t('Med-i lîn'),
    qalqalah: t('Kalkale'), ikhfa: t('İhfâ'), iqlab: t('İklâb'), ghunnah: t('Ğunne'), idgham_ghunnah: t('İdğâm (ğunneli)'), idgham: t('İdğâm'),
    shadda: t('Şedde'), letter: t('Harf hatası'), vowel: t('Hareke hatası'), dropped: t('Düşen ses'), added: t('Fazladan ses'), word: t('Okunmayan kelime'), madd_added: t('Yersiz uzatma')
  });
  // Okuma raporundaki hata türü → çalışılacak bölüm
  const RULE_SECTIONS = { NormalMaddRule: 'u1', madd_added: 'u1', MonfaselMaddRule: 'u3', MottaselMaddRule: 'u2', MottaselMaddPauseRule: 'u2', LazemMaddRule: 'u4', AaredMaddRule: 'u5', LeenMaddRule: 'u5', LeenHamzaMadd: 'u5',
    qalqalah: 'u15', ikhfa: 'u11', iqlab: 'u10', ghunnah: 'u13', idgham_ghunnah: 'u8', idgham: 'u9', shadda: 'u0', vowel: 'u0', letter: 'm3', dropped: 'l1', added: 'l1', word: 'l1' };
  const ruleName = r => { const m = RULE_NAMES(); const k = r.replace(':uneven', ''); return (m[k] || k) + (r.endsWith(':uneven') ? ' ' + t('(eşit değil)') : ''); };
  const READING_RECORDS = { r: null, n: 0, a: 0, zaman: null };
  function reportHTML(n, a, sonuc) {
    const x = SURAH(n), kel = x.ayet[a - 1].split(' '), K = sonuc.kelimeler, eslesir = kel.length === K.length;
    const j = K.reduce((s, w) => s + w.notes.filter(z => z.severity === 'jali').length, 0), k = K.reduce((s, w) => s + w.notes.filter(z => z.severity !== 'jali').length, 0);
    const renk = w => !w.notes.length ? 'r-iyi' : w.notes.some(z => z.severity === 'jali') ? 'r-kotu' : 'r-orta';
    const kelimeler = eslesir ? `<div class="ayet rapor-ayet" dir="rtl" lang="ar">${kel.map((w, i) => `<span class="${renk(K[i])}">${esc(w)}</span>`).join(' ')}</div>` : '';
    const hintHTML = w => (w.hints || []).map(z => `<span class="soluk">${t('not (puan düşmez): ')}${metin(z.msg)}</span>`);
    const notlar = K.filter(w => w.notes.length || (w.hints || []).length).map(w => `<li><b class="ar">${eslesir ? esc(kel[w.index]) : t('{0}. kelime', w.index + 1)}</b>${eslesir ? ` <button class="sesbtn ikincil mini" data-ses="${wordUrl(n + ':' + a, w.index + 1)}" aria-label="${t('Doğrusunu dinle')}">🔊</button>` : ''} ${w.notes.map(z => `<span class="${z.severity === 'jali' ? 'kirmizi' : 'turuncu'}">${z.severity === 'jali' ? '' : t('kontrol et: ')}${metin(z.msg)}</span>`).concat(hintHTML(w)).join('; ')}</li>`).join('');
    const medler = K.flatMap(w => w.madd.map(m => `${eslesir ? esc(kel[w.index]) : w.index + 1}: ${esc(ruleName(m.rule))} ${DIL === 'en' ? m.heard + ' counts' : m.heard / 2 + ' elif'}`));
    return `<div class="rapor ${j ? 'kotu' : k ? 'orta' : 'iyi'}">
      <p><b>${j ? t('🔴 {0} açık hata', j) : k ? t('🟠 {0} yerde kontrol etmen önerilir', k) : t('🟢 Hata bulunmadı. Maşallah!')}</b>${j && k ? ' · ' + t('{0} yerde kontrol et', k) : ''}</p>
      ${j || k ? `<div class="satir sola"><button class="sesbtn" data-ses="${ayahUrl(n + ':' + a)}">${t('▶ Ayetin doğrusunu dinle')}</button></div>` : ''}
      ${kelimeler}${notlar ? `<ul class="rapor-not">${notlar}</ul>` : ''}
      ${(() => { const b = unique(K.flatMap(w => w.notes.map(z => RULE_SECTIONS[z.rule.replace(':uneven', '')])).filter(id => id && unitById(id))); return b.length ? `<p class="kucukyazi"><b>${t('📚 Çalışman önerilen:')}</b></p><div class="satir sola">${b.map(id => `<button class="sesbtn ikincil" data-git="ders|${id}">${unitById(id).ikon} ${esc(unitById(id).ad)}</button>`).join('')}</div>` : ''; })()}
      ${medler.length ? `<p class="soluk kucukyazi">${t('Duyulan medler:')} <span class="ar-karisik">${medler.join(' · ')}</span></p>` : ''}
      <p class="soluk kucukyazi">${t('🔴 açık hata (lahn-i celî), 🟠 ince hata (lahn-i hafî). Yapay zekâ yanılabilir; son söz hocanındır.')}</p></div>`;
  }
  // ------------------------------------------------------------ Okuyarak pekiştir (karar: claude/inceleme-2026-11-18-kelime-okuma-alistirmasi.md)
  // Dersin örnek kelimeleri tek tek: kâriden dinle → oku → yüzde, kategori dökümü, konunun kuralı önce, "nerede kaybettin", iki kayıt yan yana.
  // Kayıt telefonda kalır, gönderilmez. Sonuçlar S.pekistir[ders] = { k: { anahtar: yüzde }, t }.
  const PK_ADET = 5;
  const pkKelimeNo = ex => { const [a, b] = ex.w.length === 2 ? ex.w : [ex.w[0], ex.w[0]]; const l = []; for (let i = a; i <= b; i++) l.push(i); return l; };
  const pkOrnekler = u => (u.ornek || []).filter(ex => ex.r && ex.w && AYAH[ex.r]).filter((ex, i, l) => l.findIndex(y => y.r === ex.r && y.w.join() === ex.w.join()) === i).slice(0, PK_ADET);
  const pkVar = u => pkOrnekler(u).length >= 2;
  let PK = null;   // { id, i, kayit: { url, blob }, sonuc, kayitci }
  const PK_KAT = () => [['harf', t('Harfler ve mahreç')], ['hareke', t('Harekeler')], ['med', t('Med')], ['diger', t('Diğer tecvid kuralları')]];
  EKRAN.pekistir = function (id, i) {
    const u = unitById(id); if (!u) return goBack();
    const l = pkOrnekler(u); i = Math.min(Math.max(0, +i || 0), l.length);
    if (!PK || PK.id !== id || PK.i !== i) { if (PK && PK.kayit) try { URL.revokeObjectURL(PK.kayit.url); } catch (e) { } PK = { id, i, kayit: null, sonuc: null }; }
    const sonuclar = (S.pekistir && S.pekistir[id] && S.pekistir[id].k) || {};
    // ---- seri sonu
    if (i >= l.length) {
      const yuz = l.map(ex => sonuclar[ex.r + '#' + ex.w.join('-')]).filter(x => x != null), ort = yuz.length ? Math.round(yuz.reduce((a, b) => a + b, 0) / yuz.length) : null;
      app.innerHTML = `${pageHeader(t('Okuyarak pekiştir'))}<main>
        <section class="kart pk-son"><h2>${esc(u.ad)}</h2>${ort != null ? `<div class="pk-halka" style="--p:${ort}"><b>%${ort}</b></div><p>${t('{0} kelimenin ortalaması', yuz.length)}</p>` : `<p>${t('Hiç kelime okunmadı.')}</p>`}
          <ul class="pk-liste">${l.map((ex, j) => { const y = sonuclar[ex.r + '#' + ex.w.join('-')]; return `<li><span class="ar">${esc(pkKelimeNo(ex).map(k => AYAH[ex.r].split(' ')[k - 1]).join(' ').replace(/\u06DE/g, ''))}</span><b class="${y == null ? 'soluk' : y >= 85 ? 'yesil' : y >= 60 ? 'turuncu' : 'kirmizi'}">${y == null ? '—' : '%' + y}</b><button class="link" data-pk-git="${j}">${t('Tekrar')}</button></li>`; }).join('')}</ul>
          <p class="soluk kucukyazi">${t('Yapay zekâ yanılabilir; son söz hocanındır.')}</p>
          <div class="satir"><button class="btn ikincil" data-pk-git="0">${t('Baştan oku')}</button><button class="btn" data-git-ders="${id}">${t('Alıştırmaya geç ›')}</button></div></section></main>`;
      app.querySelectorAll('[data-pk-git]').forEach(b => b.onclick = () => { PK = null; screenStack[screenStack.length - 1] = ['pekistir', [id, +b.dataset.pkGit]]; renderScreen(); });
      const dg = app.querySelector('[data-git-ders]'); if (dg) dg.onclick = () => { screenStack.pop(); screenStack[screenStack.length - 1] = ['ders', [id, 'alistirma']]; renderScreen(); };
      return;
    }
    const ex = l[i], kn = pkKelimeNo(ex), kel = AYAH[ex.r].split(' ').map(k => k.replace(/\u06DE/g, '')), ofs = []; let o = 0; for (const k of kel) { ofs.push(o); o += k.length + 1; }
    const kelimeYazi = kn.map(k => wordHTML(ex.r, kel[k - 1], ofs[k - 1])).join(' ');
    const [n, a] = ex.r.split(':').map(Number), anahtar = ex.r + '#' + ex.w.join('-'), s = PK.sonuc;
    let sonucHTML = '';
    if (s && s.hata) sonucHTML = `<section class="kart pk-sonuc"><p class="hata">${esc(s.hata)}</p></section>`;
    else if (s) {
      const y = s.puan.yuzde, notlar = s.kelimeler.flatMap(w => w.notes.map(z => Object.assign({ w: w.index }, z)));
      const konu = notlar.filter(z => RULE_SECTIONS[z.rule.replace(':uneven', '')] === id), diger = notlar.filter(z => !konu.includes(z));
      const sirali = konu.concat(diger.sort((x, z) => (z.severity === 'jali') - (x.severity === 'jali'))).slice(0, 3);
      const kelimeAr = wi => esc(kel[kn[Math.min(wi, kn.length - 1)] - 1]);
      sonucHTML = `<section class="kart pk-sonuc ${y >= 85 ? 'iyi' : y >= 60 ? 'orta' : 'kotu'}" aria-live="polite">
        <p class="pk-ust">${t('Ölçülen alanlardaki sonucun')}</p>
        <div class="pk-halka" style="--p:${y}"><b>%${y}</b></div>
        <p class="pk-yorum">${!notlar.length ? t('Temiz. Önce dinleyip sonra okumak işe yarıyor.') : konu.length ? t('Bu dersin konusunda düzeltilecek bir yer var.') : t('Konunun kuralı doğru; başka bir yerde küçük bir düzeltme var.')}</p>
        ${sirali.length ? `<h3>${t('Nerede puan kaybettin?')}</h3>${sirali.map(z => `<div class="pk-hata ${z.severity === 'jali' ? 'acik' : ''}"><span class="ar">${kelimeAr(z.w)}</span><div><p>${esc(z.msg)}</p><small>${esc(ruleName(z.rule))} · ${z.severity === 'jali' ? t('açık hata') : t('ince hata')}</small></div></div>`).join('')}
          <div class="satir"><button class="btn ikincil" id="pkKari2">▶ ${t('Kâriden dinle')}</button><button class="btn ikincil" id="pkBen2">▶ ${t('Senin okuyuşun')}</button></div>` : ''}
        ${s.kelimeler.flatMap(w => w.hints || []).map(z => `<p class="soluk kucukyazi">${t('not (puan düşmez): ')}${esc(z.msg)}</p>`).join('')}
        <details class="pk-ayrinti"><summary>${t('Ayrıntılı değerlendirme')}</summary>
          ${PK_KAT().map(([k, ad]) => { const v = s.puan.kat[k]; return `<div class="pk-kat"><span>${ad}</span><b>${v ? `${v[0]} / ${v[1]}` : '—'}</b>${v ? `<i style="--p:${Math.round(v[0] / v[1] * 100)}"></i>` : ''}</div>`; }).join('')}
          <p class="soluk kucukyazi">${t('"—": bu kelimede o alanda ölçülecek bir şey yok. Açık hata tam, ince hata yarım puan düşürür.')}</p></details>
        <p class="soluk kucukyazi">${t('Yapay zekâ yanılabilir; son söz hocanındır.')}</p></section>`;
    }
    const kayitVar = !!(PK.kayit && PK.kayit.url);
    app.innerHTML = `${pageHeader(esc(u.ad), true, `<span class="pk-sayac">${i + 1}/${l.length}</span>`)}<div class="ilerleme"><div style="width:${Math.round(i / l.length * 100)}%"></div></div>
      <main class="pk-ekran">
        <section class="kart pk-kelime"><div class="ar pk-ar" dir="rtl" lang="ar">${kelimeYazi}</div><p class="okunus">🗣️ ${esc(ex.oku)}</p><p class="soluk kucukyazi">${esc(ex.n)}</p></section>
        <div class="pk-dugmeler"><button class="btn ikincil" id="pkKari">🔊 ${t('Kâriden dinle')}</button>${kayitVar ? `<button class="btn ikincil" id="pkBen">▶ ${t('Senin okuyuşun')}</button>` : ''}</div>
        ${s ? sonucHTML : `<p class="pk-yonerge">${t('Önce kâriden dinle, sonra 🎙️ düğmesine dokun ve kelimeyi kendi sesinle oku. Bitince tekrar dokun.')}</p>`}
      </main>
      <div class="pk-alt">${s ? `<button class="btn ikincil" id="pkTekrar">🎙️ ${t('Bir daha dene')}</button><button class="btn" id="pkDevam">${i + 1 < l.length ? t('Devam ›') : t('Bitir ✓')}</button>`
        : `<button class="btn ikincil" id="pkAtla">${t('Atla')}</button><button class="btn pk-mik" id="pkOku">🎙️ ${t('Oku')}</button>`}</div>`;
    const kariCal = b => playSequence(kn.map(k => wordUrl(ex.r, k)), b), benCal = b => { if (PK.kayit) cal(PK.kayit.url, b); };
    $('#pkKari').onclick = e => kariCal(e.currentTarget);
    const pb = $('#pkBen'); if (pb) pb.onclick = e => benCal(e.currentTarget);
    const k2 = $('#pkKari2'); if (k2) k2.onclick = e => kariCal(e.currentTarget);
    const b2 = $('#pkBen2'); if (b2) b2.onclick = e => benCal(e.currentTarget);
    const ileri = () => { PK = null; screenStack[screenStack.length - 1] = ['pekistir', [id, i + 1]]; renderScreen(); window.scrollTo(0, 0); };
    const at = $('#pkAtla'); if (at) at.onclick = ileri;
    const dv = $('#pkDevam'); if (dv) dv.onclick = ileri;
    const kaydetBasla = async btn => {
      if (PK.kayitci) { PK.kayitci.stop(); return; }
      if (!navigator.mediaDevices || !window.MediaRecorder) return toast(t('Bu cihazda ses kaydı desteklenmiyor.'));
      let O; try { O = await prepareReading(); } catch (e) { return toast(e.message); }
      let akis; try { akis = await openScreenMic({ echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 }, btn); } catch (e) { return toast(t('Mikrofon izni verilmedi. Telefon ayarlarından Kur\'an Yolum için mikrofon iznini aç.')); }
      if (!akis) return;
      stopAudio(); O.modelAc().catch(() => { });
      const parca = [], rec = new MediaRecorder(akis); PK.kayitci = rec; { const pk = PK; dropOnLeave(rec, akis, () => { pk.kayitci = null; }); }
      btn.textContent = '⏹ ' + t('Bitir'); btn.classList.add('kirmizi-btn', 'kaydediyor');
      const z = setTimeout(() => rec.state !== 'inactive' && rec.stop(), 12000);
      rec.ondataavailable = e => { if (e.data && e.data.size) parca.push(e.data); };
      rec.onstop = async () => {
        clearTimeout(z); akis.getTracks().forEach(x => x.stop()); PK.kayitci = null;
        if (!document.body.contains(btn)) return;
        btn.textContent = t('Değerlendiriliyor…'); btn.disabled = true; btn.classList.remove('kirmizi-btn', 'kaydediyor');
        const blob = new Blob(parca, { type: rec.mimeType || 'audio/webm' });
        if (PK.kayit) try { URL.revokeObjectURL(PK.kayit.url); } catch (e) { }
        PK.kayit = { blob, url: URL.createObjectURL(blob) };
        try {
          const son = kel[kn[kn.length - 1] - 1], tenvin = /[ً-ࣰٍ-ࣲ]/.test(son);
          PK.sonuc = await O.kelimeRaporu(n, a, kn, blob, { tenvin, ilkKelime: kel[kn[0] - 1], onlyClear: isChildProfile() });   // a tajweed lesson practises the fine points, whatever the level
          S.pekistir = S.pekistir || {}; const kayit = S.pekistir[id] = S.pekistir[id] || { k: {} };
          kayit.k[anahtar] = PK.sonuc.puan.yuzde; kayit.t = nowMs(); updateStreak(); saveState();
        } catch (e) { PK.sonuc = { hata: e.message || t('Değerlendirilemedi.') }; }
        if (screenStack[screenStack.length - 1][0] === 'pekistir') { renderScreen(); setTimeout(() => { const r = $('.pk-sonuc'); if (r) r.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80); }
      };
      rec.start();
    };
    const ok_ = $('#pkOku'); if (ok_) ok_.onclick = e => kaydetBasla(e.currentTarget);
    const tk = $('#pkTekrar'); if (tk) tk.onclick = e => { PK.sonuc = null; renderScreen(); const b = $('#pkOku'); if (b) kaydetBasla(b); };
  };
  function saveReport(n, a, sonuc) {
    const K = sonuc.kelimeler, notlar = [];
    K.forEach(w => w.notes.forEach(z => notlar.push([w.index, z.rule, z.severity === 'jali' ? 'j' : 'k', z.msg])));
    S.okuma = (S.okuma || []).concat([{ t: nowMs(), n, a, w: K.length, j: notlar.filter(x => x[2] === 'j').length, k: notlar.filter(x => x[2] === 'k').length, notlar }]).slice(-300);
    updateStreak(); saveState();
  }
