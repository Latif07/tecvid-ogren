/* Kur'an Yolum — Sınıf (hoca–öğrenci), ezber/hıfz, Tekrarla */
/* app.js bölündü: bu dosyalar sırayla yüklenir, aynı genel kapsamı paylaşır (bkz. TODO.md). */
'use strict';
// Student-written data ends up in the teacher's innerHTML: keep nothing that can form markup
function safeClassData(v) {
  if (typeof v === 'string') return v.replace(/[<>"'`&]/g, '');
  if (Array.isArray(v)) return v.map(safeClassData);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [safeClassData(k), safeClassData(x)]));
  return v;
}
const safeStudent = x => ({ ...x, ozet: safeClassData(x.ozet) });
// The name and the teacher's note are escaped where shown; audio data must stay base64
const safeRecording = d => ({ ...d, id: String(d.id).replace(/[^\w-]/g, ''), ses: String(d.ses || '').replace(/[^A-Za-z0-9+/=]/g, ''), mime: String(d.mime || 'audio/webm').replace(/[^\w/;=.+ -]/g, ''), n: Number(d.n) || 0, sure: Number(d.sure) || 0, tarih: Number(d.tarih) || 0 });
  // ------------------------------------------------------------ sınıf (hoca–öğrenci)
  // Öğrenci birden çok sınıfa katılabilir: S.siniflar = [{ kod, ad, sinifAd }]. Özet, eşitlemede her sınıfa gönderilir.
  const studentClasses = () => { if (!S.siniflar) { S.siniflar = S.sinif ? [S.sinif] : []; delete S.sinif; } return S.siniflar; };
  const SB = {};   // sınıf bilgisi önbelleği: kod → { s, z }
  const homeworkDueString = s => s ? new Date(s + 'T12:00:00').toLocaleDateString(DIL === 'en' ? 'en-GB' : 'tr-TR', { day: 'numeric', month: 'long' }) : '';
  function prepareSummary() {
    const b = {}; U.forEach(u => { const il = S.ilerleme[u.id]; if (il && (il.deneme || il.gecti)) b[u.id] = [il.en || 0, il.gecti ? 1 : 0]; });
    const son = S.gecmis.slice(-8).reverse().map(h => ({ k: h.kimlik || null, b: h.baslik, y: h.yuzde, t: h.tarih }));
    const ez = {}; Object.entries(S.ezber || {}).forEach(([n, e]) => { ez[n] = [e.a, e.tam ? 1 : 0]; });
    const puanli = S.gecmis.filter(h => h.tur !== 'alistirma').slice(-20);
    const ok = S.okuma || [];
    const dk = {}; if (isChildProfile() && S.cocuk && S.cocuk.d) Object.entries(S.cocuk.d).forEach(([id, v]) => { if (v && v.y) dk[id] = v.y; });
    // gizli: older app versions showed classmates to each other; they keep the name hidden with this
    return { dk, gizli: true, cocuk: isChildProfile(), yildiz: isChildProfile() && CHILD_MODE ? CHILD_MODE.toplamYildiz() : 0, ez, gecilen: U.filter(u => isPassed(u.id)).length, toplam: U.length, b, son, seri: S.seri.gun || 0, seriSon: S.seri.son || '', test: S.gecmis.length, tekrar: dueItems().length,
      ort: puanli.length ? Math.round(puanli.reduce((s, h) => s + h.yuzde, 0) / puanli.length) : null, ezAyet: Object.values(S.ezber || {}).reduce((s, e) => s + (e.a || 0), 0),
      ok: [ok.length, ok.filter(x => !x.j && !x.k).length], ko: recentReadingDays(7), zaman: Date.now() };
  }
  // Kur'an okuma: son n günün okunan sayfa sayısı { 'YYYY-MM-DD': adet } (hoca raporu için)
  function recentReadingDays(n) { const g = (S.kuran && S.kuran.gun) || {}, o = {}; for (let i = 0; i < n; i++) { const d = daysAgoKey(i); if (g[d] && g[d].length) o[d] = g[d].length; } return o; }
  const readingDayCount = (z, gun) => ((z && z.ko) || {})[gun] || 0;
  const readingWeek = z => Object.entries((z && z.ko) || {}).filter(([d]) => d > daysAgoKey(7)).reduce((a, [, v]) => a + v, 0);
  async function sendSummary() {
    if (!signedIn() || accountDeleting || !B().ozetGonder) return;
    for (const c of studentClasses()) await B().ozetGonder(c.kod, c.ad, prepareSummary());
  }
  async function fetchClassInfo(kod, zorla) {
    if (!signedIn()) return null;
    const c = SB[kod]; if (!zorla && c && Date.now() - c.z < 10 * 60000) return c.s;
    try {
      const s = await B().sinifGetir(kod);
      if (!s) { const l = studentClasses(), i = l.findIndex(x => x.kod === kod); if (i >= 0) { toast(t('"{0}" sınıfı kapatıldı.', l[i].sinifAd || kod)); l.splice(i, 1); saveState(); } delete SB[kod]; return null; }
      SB[kod] = { s, z: Date.now() }; return s;
    } catch (e) { return c ? c.s : null; }
  }
  // Ana sayfadaki ödev kartları (her sınıf için)
  // Çocuk profili: hocanın verdiği Harf Yolculuğu durağı ödevleri ('d:<durak>')
  function childHomework() {
    if (!signedIn() || !studentClasses().length) return Promise.resolve([]);
    return Promise.all(studentClasses().map(c => fetchClassInfo(c.kod))).then(l => l.filter(x => x && x.odev && String(x.odev.birim || '').startsWith('d:'))
      .map(x => ({ sinif: x.ad || '', durak: x.odev.birim.slice(2), not: x.odev.not || '', son: x.odev.son || null, sonStr: x.odev.son ? homeworkDueString(x.odev.son) : '' }))).catch(() => []);
  }
  function fillHomeworkCard() {
    const yer = $('#odevYer'); if (!yer || !signedIn() || !studentClasses().length) return;
    Promise.all(studentClasses().map(c => fetchClassInfo(c.kod))).then(l => {
      if (!document.body.contains(yer)) return;
      const okuma = l.filter(s => s && s.okuma && s.okuma.sayfa).sort((a, b) => b.okuma.sayfa - a.okuma.sayfa)[0];
      if (okuma) applyReadingHomework(okuma);
      yer.innerHTML = (okuma ? readingHomeworkCard(okuma) : '') + l.filter(s => s && s.odev && s.odev.birim && unitById(s.odev.birim)).map(s => {
        const o = s.odev, u = unitById(o.birim), bitti = isPassed(o.birim), gecikti = o.son && !bitti && o.son < isoToday();
        return `<section class="kart tekrar ${bitti ? '' : 'vurgulu'}" style="margin-bottom:14px"><div><h2>${t('📌 Ödev')} · <span class="soluk" style="font-weight:500">${esc(s.ad || '')}</span></h2>
          <p><b>${u.ikon} ${esc(u.ad)}</b>${o.son ? ` · ${gecikti ? '<span class="kirmizi">' : ''}${t('son gün: {0}', homeworkDueString(o.son))}${gecikti ? '</span>' : ''}` : ''}</p>
          ${o.not ? `<p class="soluk">“${esc(o.not)}”</p>` : ''}
          <p>${bitti ? `<span class="yesil">${t('✓ Tamamladın ({0})', percentString(S.ilerleme[o.birim].en))}</span>` : t('Bölüm testinden {0} al, ödev tamamlansın.', percentString(PASS_RATIO))}</p></div>
          ${bitti ? '' : `<button class="btn" data-git="${u.ara ? 'sinavGiris|' + u.id : 'ders|' + u.id}">${t('Başla')}</button>`}</section>`;
      }).join('');
    });
  }
  // Hocanın günlük Kur'an okuma ödevi: öğrencinin günlük hedefi ödevden az olamaz
  function applyReadingHomework(s) {
    const k = quranState(), n = s.okuma.sayfa; if (k.odevSayfa === n) return;   // a homework sets the goal once; after that the choice is the student's
    k.odevSayfa = n; if (k.hedef < n) { setReadingGoal('sayfa', n); toast(t('Hocanın ödevine göre günlük okuma hedefin {0} sayfa oldu.', n)); } saveState();
  }
  function readingHomeworkCard(s) {
    const n = s.okuma.sayfa, bu = readerToday(), tamam = bu >= n, son = quranState().son;
    return `<section class="kart tekrar ${tamam ? '' : 'vurgulu'}" style="margin-bottom:14px"><div><h2>${t('📌 Ödev')} · <span class="soluk" style="font-weight:500">${esc(s.ad || '')}</span></h2>
      <p><b>${t('Her gün {0} sayfa Kur\'an oku', n)}</b></p>
      <p>${tamam ? `<span class="yesil">${t('✓ Bugünkü okuman tamam ({0} sayfa)', bu)}</span>` : t('Bugün {0}/{1} sayfa', bu, n)}</p></div>
      ${tamam ? '' : `<button class="btn" data-git="sayfa|${son ? son.p : S.sonSayfa || 1}|${son && son.n ? son.n + ':' + son.a : ''}">${t('Oku')}</button>`}</section>`;
  }
  // Sınıf karşılaştırma tablosu (yalnız hoca görür: öğrenci başkasının kaydını okuyamaz)
  const SIRALA = [['ad', 'Ad'], ['gecilen', 'Bölüm'], ['ort', 'Ort.'], ['ezAyet', 'Ezber'], ['ok', 'Okuma'], ['seri', 'Seri']];
  function rankingHTML(ogrenciler, olcut) {
    const deger = (x, k) => { const z = x.ozet || {}; return k === 'ad' ? String(x.ad || '').toLocaleLowerCase('tr') : k === 'ok' ? (z.ok && z.ok[0] ? z.ok[1] / z.ok[0] : -1) : (z[k] == null ? -1 : z[k]); };
    const l = ogrenciler.slice().sort((a, b) => olcut === 'ad' ? (deger(a, 'ad') < deger(b, 'ad') ? -1 : 1) : (deger(b, olcut) - deger(a, olcut)) || (deger(b, 'gecilen') - deger(a, 'gecilen')));
    const madalya = i => olcut === 'ad' ? '' : ['🥇', '🥈', '🥉'][i] || (i + 1);
    return `<div class="sirala-kap"><table class="sirala"><thead><tr><th></th>${SIRALA.map(([k, ad]) => `<th class="${k === olcut ? 'aktif' : ''}" data-sirala="${k}">${t(ad)}${k === olcut && k !== 'ad' ? ' ▼' : ''}</th>`).join('')}</tr></thead><tbody>
      ${l.map((x, i) => { const z = x.ozet || {}; return `<tr><td>${madalya(i)}</td><td>${esc(x.ad || '?')}</td><td>${z.gecilen || 0}/${z.toplam || U.length}</td><td>${z.ort == null ? '—' : percentString(z.ort)}</td><td>${z.ezAyet || 0}</td><td>${z.ok && z.ok[0] ? percentString(Math.round(z.ok[1] / z.ok[0] * 100)) : '—'}</td><td>🔥${z.seri || 0}</td></tr>`; }).join('')}</tbody></table></div>
      <p class="soluk kucukyazi">${t('Bölüm: geçilen bölüm · Ort.: son testlerin ortalaması · Ezber: ezberlenen ayet · Okuma: hatasız okunan ayet oranı. Başlığa dokunarak sırala.')}</p>`;
  }
  function bindRanking(kap, ogrenciler) {
    const yaz = k => { kap.innerHTML = rankingHTML(ogrenciler, k); kap.querySelectorAll('[data-sirala]').forEach(th => th.onclick = () => yaz(th.dataset.sirala)); };
    yaz('gecilen');
  }
  // Çocuk profili: sınıfça ortak yıldız hedefi (toplamı hocanın uygulaması yazar)
  function classGoalHTML(toplam) {
    const benim = CHILD_MODE ? CHILD_MODE.toplamYildiz() : 0;
    return `<div class="sinif-hedef"><b>⭐ ${Math.max(toplam || 0, benim)}</b><span>${t('yıldızı sınıfça birlikte topladık!')}</span><small>${t('Senin katkın: {0} yıldız', benim)}</small></div>`;
  }

  function requireSignIn(baslik) {
    app.innerHTML = `${pageHeader(baslik)}<main><article class="kart"><h2>${t('Önce giriş yap')}</h2>
      <p>${t('Sınıflar internet üzerinden çalışır. Hoca da öğrenci de bir hesapla giriş yapmalı.')}</p>
      <button class="btn" data-git="hesap">${t('Giriş yap / Hesap aç')}</button></article></main>`;
  }
  const busyFlag = (btn, v) => { if (!btn) return; btn.disabled = v; btn.dataset.yazi = btn.dataset.yazi || btn.textContent; btn.textContent = v ? t('Bekle…') : btn.dataset.yazi; };

  EKRAN.sinif = function () {
    if (!B() || !B().hazir || !signedIn()) return requireSignIn(t('Sınıf'));
    const k = B().kullanici(), l = studentClasses();
    const varsayilanAd = (l[0] && l[0].ad) || k.displayName || (k.email || '').split('@')[0];
    app.innerHTML = `${pageHeader(t('Sınıf'))}<main>
      <p class="soluk">${t('Hoca sınıf açar ve kodunu öğrencilerine verir. Öğrenci kodu girip katılır; hoca öğrencilerinin ilerlemesini görür ve ödev verir.')}</p>
      <h2 class="baslik">${t('🎓 Öğrenciyim')}</h2>
      <div class="bolumler">${l.map(c => `<button class="bolum" data-git="ogrSinif|${esc(c.kod)}"><span class="ikon">🎓</span><span class="bad"><small>${esc(c.kod)} · ${t('adın: {0}', esc(c.ad))}</small>${esc(c.sinifAd || c.kod)}</span><span class="rozet">›</span></button>`).join('')}</div>
      ${l.length ? `<details class="kart" style="margin-top:10px"><summary><b>${t('➕ Başka bir sınıfa katıl')}</b></summary>` : '<article class="kart">'}
        <div class="form"><label>${t('Sınıf kodu')}<input id="kod" maxlength="6" autocapitalize="characters" autocomplete="off" placeholder="${t('ör. K7M2QX')}" style="text-transform:uppercase;letter-spacing:.2em"></label>
          <label>${t('Adın (hocan bu adı görür)')}<input id="ad" maxlength="40" value="${esc(varsayilanAd)}"></label>
          <p class="hata" id="hata1"></p><button class="btn genis" id="katil">${t('Sınıfa katıl')}</button></div>
      ${l.length ? '</details>' : '</article>'}
      <h2 class="baslik">${t('👨‍🏫 Hocayım')}</h2>
      <article class="kart form"><label>${t('Yeni sınıfın adı')}<input id="sinifAd" maxlength="60" placeholder="${t('ör. Cuma kursu')}"></label>
        <p class="hata" id="hata2"></p><button class="btn genis" id="olustur">${t('Sınıf oluştur')}</button></article>
      <div id="siniflarim" class="bolumler"><p class="soluk">${t('Sınıfların yükleniyor…')}</p></div>
    </main>`;
    $('#katil').onclick = async e => {
      const kod = $('#kod').value.trim().toUpperCase().replace(/[^A-Z0-9]/g, ''), ad = $('#ad').value.trim();
      const h = m => { $('#hata1').textContent = m || ''; }; h();
      if (kod.length !== 6) return h(t('Sınıf kodu 6 karakterdir.'));
      if (!ad) return h(t('Adını yaz.'));
      if (studentClasses().some(c => c.kod === kod)) return h(t('Bu sınıftasın zaten.'));
      const btn = e.currentTarget; busyFlag(btn, true);
      try { const s = await B().sinifaKatil(kod, ad, prepareSummary()); studentClasses().push({ kod, ad, sinifAd: s.ad || '' }); SB[kod] = { s, z: Date.now() }; saveState(); toast(s.bekliyor ? t('İstek gönderildi; hocan onaylayınca tamamlanır') : t('Sınıfa katıldın ✓')); navigateTo('ogrSinif', kod); }
      catch (x) { h(x.message); busyFlag(btn, false); }
    };
    $('#olustur').onclick = async e => {
      const ad = $('#sinifAd').value.trim(); const h = m => { $('#hata2').textContent = m || ''; }; h();
      if (!ad) return h(t('Sınıfa bir ad ver.'));
      const btn = e.currentTarget; busyFlag(btn, true);
      try { const kod = await B().sinifOlustur(ad); toast(t('Sınıf oluşturuldu ✓')); navigateTo('sinifDetay', kod); }
      catch (x) { h(x.message); busyFlag(btn, false); }
    };
    B().siniflarim().then(l2 => {
      const yer = $('#siniflarim'); if (!yer) return;
      l2.sort((a, b) => ((b.olusturma && b.olusturma.toMillis ? b.olusturma.toMillis() : 0) - (a.olusturma && a.olusturma.toMillis ? a.olusturma.toMillis() : 0)));
      yer.innerHTML = l2.length ? l2.map(s => `<button class="bolum" data-git="sinifDetay|${esc(s.kod)}"><span class="ikon">👥</span><span class="bad"><small>${esc(s.kod)}</small>${esc(s.ad || '')}</span><span class="rozet">›</span></button>`).join('')
        : `<p class="soluk">${t('Henüz bir sınıf açmadın.')}</p>`;
    }).catch(e => { const yer = $('#siniflarim'); if (yer) yer.innerHTML = `<p class="hata">${esc(e.message)}</p>`; });
  };

  // Family profiles share one account, and so one class entry and its recordings: a sibling still in the class keeps them
  async function classUsedByOtherProfile(kod) {
    const has = d => (classListOf(d || {}) || []).some(c => c.kod === kod);
    for (const p of PR.liste) if (p.id !== PR.aktif && (has(readProfileData(p.id)) || has(await B().indir(p.id)))) return true;
    return false;
  }
  // Öğrencinin bir sınıfı: ödev, sıralama, dinletmeler
  EKRAN.ogrSinif = function (kod) {
    if (!B() || !B().hazir || !signedIn()) return requireSignIn(t('Sınıf'));
    const c = studentClasses().find(x => x.kod === kod); if (!c) { screenStack.pop(); return renderScreen(); }
    app.innerHTML = `${pageHeader(esc(c.sinifAd || kod))}<main>
      <article class="kart"><h2>${esc(c.sinifAd || '')} <span class="rozet ok">${esc(kod)}</span></h2>
        <p>${t('Sınıfta görünen adın: ')}<b>${esc(c.ad)}</b></p>
        <div id="ogrDurum"></div>
        <div id="ogrOdev"><p class="soluk">${t('Yükleniyor…')}</p></div>
        <div class="satir sola"><button class="btn" id="ozetGonder">${t('🔄 İlerlememi şimdi gönder')}</button></div></article>
      ${isChildProfile() ? `<h2 class="baslik">${t('⭐ Sınıfça hedef')}</h2><article class="kart" id="sinifHedef"><p class="soluk">${t('Yükleniyor…')}</p></article>` : ''}
      <div id="dinletmelerim"></div>
      <p class="soluk kucukyazi">${t('Hocan; geçtiğin bölümleri, puanlarını, ezberini, okuma oranını ve serini görür. Diğer öğrenciler görmez. Ezber kaydını yalnızca sen gönderirsen hocan dinler.')}</p>
      <button class="btn ikincil tehlike-yazi genis" id="ayril">${t('Sınıftan ayrıl')}</button>
    </main>`;
    B().uyelik(kod).then(m => {
      const yer = $('#ogrDurum'); if (!yer) return;
      yer.innerHTML = !m ? `<p class="hata">${t('Bu sınıfta kaydın yok; hocan çıkarmış olabilir. Yeniden katılmak için önce sınıftan ayrıl.')}</p>`
        : m.onay === false ? `<p><b>${t('⏳ Hocanın onayı bekleniyor.')}</b> <span class="soluk">${t('Onaylanınca ses kaydı gönderebilirsin.')}</span></p>` : '';
    }).catch(() => { });
    fetchClassInfo(kod, true).then(s => {
      const hedef = $('#sinifHedef'); if (hedef) hedef.innerHTML = classGoalHTML(s && s.yildiz);
      const yer = $('#ogrOdev'); if (!yer) return;
      if (!s) { yer.innerHTML = `<p class="soluk">${t('Sınıf bilgisi alınamadı (internet yok olabilir).')}</p>`; return; }
      const o = s.odev, u = o && unitById(o.birim);
      const okY = s.okuma && s.okuma.sayfa ? `<p>${t('📖 Okuma ödevi: her gün {0} sayfa', s.okuma.sayfa)} · ${t('Bugün {0}/{1}', readerToday(), s.okuma.sayfa)} ${readerToday() >= s.okuma.sayfa ? '<span class="yesil">✓</span>' : ''}</p>` : '';
      if (s.okuma && s.okuma.sayfa) applyReadingHomework(s);
      const dOdev = o && String(o.birim || '').startsWith('d:');
      if (dOdev) { const id = o.birim.slice(2), ok = !!(S.cocuk && S.cocuk.d && S.cocuk.d[id] && S.cocuk.d[id].y); yer.innerHTML = okY + `<p>${t('📌 Ödev: ')}<b>${esc(homeworkName(o.birim))}</b>${o.son ? ' · ' + t('son gün: {0}', homeworkDueString(o.son)) : ''} ${ok ? '<span class="yesil">✓</span>' : ''}</p>${o.not ? `<p class="soluk">“${esc(o.not)}”</p>` : ''}`; return; }
      yer.innerHTML = okY + (u ? `<p>${t('📌 Ödev: ')}<b>${u.ikon} ${esc(u.ad)}</b>${o.son ? ' · ' + t('son gün: {0}', homeworkDueString(o.son)) : ''} ${isPassed(u.id) ? '<span class="yesil">✓</span>' : ''}</p>${o.not ? `<p class="soluk">“${esc(o.not)}”</p>` : ''}` : okY ? '' : `<p class="soluk">${t('Şu an verilmiş bir ödev yok.')}</p>`);
    });
    quranIndex().then(() => B().dinletmelerim(kod)).then(l => { const y = $('#dinletmelerim'); if (!y || !l.length) return;
      y.innerHTML = `<h2 class="baslik">${t('🎧 Ezber dinletmelerim')}</h2>` + l.slice(0, 10).map(d => `<div class="kayit"><div>${esc(surahNumberName(d.n))} <small>${dateString(d.tarih)}</small>${d.not ? `<small>“${esc(d.not)}”</small>` : ''}</div><div class="sag">${listeningStatus(d)}</div></div>`).join('');
    }).catch(() => { });
    $('#ozetGonder').onclick = async e => { const b_ = e.currentTarget; busyFlag(b_, true); try { await B().ozetGonder(kod, c.ad, prepareSummary()); toast(t('İlerlemen gönderildi ✓')); renderScreen(); } finally { busyFlag(b_, false); } };
    $('#ayril').onclick = async e => {
      const btn = e.currentTarget;
      if (!confirm(t('Sınıftan ayrılmak istiyor musun? Hocan artık ilerlemeni göremez.'))) return;
      busyFlag(btn, true);
      // Off the list first: a sync during the deletion would send the summary (and so the student's entry) again
      S.joinedCodes = knownClassCodes(S); S.siniflar = studentClasses().filter(x => x.kod !== kod);
      try { if (!(await classUsedByOtherProfile(kod))) await B().siniftanAyril(kod); } catch (x) { if (!/izin|Permission/i.test(x.message)) { S.siniflar = studentClasses().concat([c]); busyFlag(btn, false); return toast(x.message); } } delete SB[kod]; saveState(); toast(t('Sınıftan ayrıldın')); if (document.body.contains(btn)) goBack();
    };
  };

  const ISLAND_NAMES = { harf: t('Harf Adası'), hareke: t('Hareke Adası'), okuma: t('Okuma Adası'), sure: t('Sûreler Adası') };
  const stationLabel = d => `${ISLAND_NAMES[d.ada] || ''} · ${d.ad}${d.tur === 'harf' ? ' (' + d.harf + ')' : ''}`;
  const homeworkName = birim => { if (String(birim).startsWith('d:')) { const d = CHILD_MODE && CHILD_MODE.DURAK.find(x => x.id === birim.slice(2)); return d ? '🧒 ' + stationLabel(d) : birim; } const u = unitById(birim); return u ? u.ikon + ' ' + u.ad : birim; };
  const homeworkDone = (birim, z) => String(birim).startsWith('d:') ? !!(z.dk && z.dk[birim.slice(2)]) : !!(z.b && z.b[birim] && z.b[birim][1]);
  // Yazdırılabilir sınıf raporu (tarayıcıda Yazdır/PDF; telefonda metin olarak paylaş)
  EKRAN.sinifRapor = function (kod) {
    if (!B() || !B().hazir || !signedIn()) return requireSignIn(t('Sınıf'));
    app.innerHTML = `${pageHeader(t('Sınıf raporu'))}<main id="sr"><p class="soluk">${t('Yükleniyor…')}</p></main>`;
    const yer = $('#sr');
    Promise.all([B().sinifGetir(kod), B().ogrenciler(kod).then(l => l.map(safeStudent))]).then(([s, l]) => {
      if (!document.body.contains(yer) || !s) return;
      l = l.filter(x => x.onay !== false);
      const o = s.odev || {}, okS = s.okuma && s.okuma.sayfa, bg = isoToday(); l.sort((a, b) => String(a.ad).localeCompare(String(b.ad), 'tr'));
      const satirlar = l.map(x => { const z = x.ozet || {}; return { kb: readingDayCount(z, bg), kh: readingWeek(z), ad: x.ad || '?', cocuk: !!z.cocuk, bolum: `${z.gecilen || 0}/${z.toplam || U.length}`, yildiz: z.cocuk ? z.yildiz || 0 : null, durak: Object.keys(z.dk || {}).length, seri: z.seri || 0, ort: z.ort, ez: z.ezAyet || 0, odev: o.birim ? homeworkDone(o.birim, z) : null, son: x.guncelleme ? new Date(x.guncelleme).toLocaleDateString(DIL === 'en' ? 'en-GB' : 'tr-TR', { day: '2-digit', month: '2-digit' }) : '—' }; });
      const cocukVar = satirlar.some(x => x.cocuk), buyukVar = satirlar.some(x => !x.cocuk);
      yer.innerHTML = `<article class="kart rapor"><h2>${esc(s.ad || '')} <small class="soluk">${esc(kod)}</small></h2>
          <p class="soluk kucukyazi">${t('Rapor tarihi: {0} · {1} öğrenci', dateString(Date.now()), l.length)}${o.birim ? ' · ' + t('Ödev: {0}', esc(homeworkName(o.birim))) : ''}${okS ? ' · ' + t('Okuma ödevi: her gün {0} sayfa', okS) : ''}</p>
          <div class="rapor-kap"><table class="rapor-tablo"><thead><tr><th>${t('Öğrenci')}</th>${buyukVar ? `<th>${t('Bölüm')}</th><th>${t('Ort.')}</th><th>${t('Ezber')}</th>` : ''}${cocukVar ? `<th>★</th><th>${t('Durak')}</th>` : ''}<th>🔥</th>${okS ? `<th>${t('Bugün')}</th><th>${t('7 gün')}</th>` : ''}${o.birim ? `<th>${t('Ödev')}</th>` : ''}<th>${t('Son')}</th></tr></thead>
          <tbody>${satirlar.map(x => `<tr><td>${esc(x.ad)}</td>${buyukVar ? `<td>${x.cocuk ? '—' : x.bolum}</td><td>${x.cocuk || x.ort == null ? '—' : percentString(x.ort)}</td><td>${x.cocuk ? '—' : x.ez}</td>` : ''}${cocukVar ? `<td>${x.cocuk ? x.yildiz : '—'}</td><td>${x.cocuk ? x.durak : '—'}</td>` : ''}<td>${x.seri}</td>${okS ? `<td>${x.kb}/${okS}${x.kb >= okS ? ' ✓' : ''}</td><td>${x.kh}</td>` : ''}${o.birim ? `<td>${x.odev ? '✓' : '·'}</td>` : ''}<td class="kucukyazi">${esc(x.son)}</td></tr>`).join('')}</tbody></table></div></article>
        <div class="satir sola rapor-dugmeler"><button class="btn" id="raporYazdir">${IKON.yazdir} ${t('Yazdır / PDF')}</button><button class="btn ikincil" id="raporPaylas">${IKON.paylas} ${t('Metin olarak paylaş')}</button></div>
        <p class="soluk kucukyazi">${t('Telefonda yazdırma çalışmazsa “Metin olarak paylaş” ile WhatsApp ya da e-postayla gönderebilirsin.')}</p>`;
      $('#raporYazdir').onclick = () => { try { window.print(); } catch (e) { toast(t('Bu cihazda yazdırma desteklenmiyor.')); } };
      $('#raporPaylas').onclick = async () => {
        const yazi = [`${s.ad || ''} (${kod}) — ${dateString(Date.now())}`, o.birim ? t('Ödev: {0}', homeworkName(o.birim)) : '', okS ? t('Okuma ödevi: her gün {0} sayfa', okS) : '', ''].concat(satirlar.map(x => `• ${x.ad}: ${x.cocuk ? `★${x.yildiz}, ${t('{0} durak', x.durak)}` : `${t('{0} bölüm', x.bolum)}${x.ort != null ? ', ' + t('ort. {0}', percentString(x.ort)) : ''}`}, 🔥${x.seri}${okS ? ', ' + t('bugün {0}/{1} sayfa, 7 günde {2}', x.kb, okS, x.kh) : ''}${o.birim ? ', ' + t('ödev') + ' ' + (x.odev ? '✓' : '✗') : ''}`)).filter((x, i) => x || i > 1).join('\n');
        try { if (navigator.share) { await navigator.share({ text: yazi }); return; } } catch (e) { return; }
        try { await navigator.clipboard.writeText(yazi); toast(t('Kopyalandı')); } catch (e) { toast(t('Paylaşılamadı')); }
      };
    }).catch(e => { if (document.body.contains(yer)) yer.innerHTML = `<p class="hata">${esc(e.message)}</p>`; });
  };
  EKRAN.sinifDetay = function (kod) {
    if (!B() || !B().hazir || !signedIn()) return requireSignIn(t('Sınıf'));
    app.innerHTML = `${pageHeader(t('Sınıf'))}<main id="sd"><p class="soluk">${t('Yükleniyor…')}</p></main>`;
    const yer = $('#sd');
    Promise.all([B().sinifGetir(kod), B().ogrenciler(kod).then(l => l.map(safeStudent))]).then(([s, hepsi]) => {
      if (!document.body.contains(yer)) return;
      if (!s) { yer.innerHTML = `<p class="hata">${t('Bu kodla bir sınıf bulunamadı.')}</p>`; return; }
      const o = s.odev || {}, okS = s.okuma && s.okuma.sayfa, bg = isoToday();
      const bekleyen = hepsi.filter(x => x.onay === false), ogrenciler = hepsi.filter(x => x.onay !== false);
      const yildiz = ogrenciler.reduce((n, x) => n + ((x.ozet || {}).yildiz || 0), 0);
      if (yildiz !== (s.yildiz || 0)) B().sinifYildiz(kod, yildiz).catch(() => { });
      ogrenciler.sort((a, b) => ((b.ozet || {}).gecilen || 0) - ((a.ozet || {}).gecilen || 0) || String(a.ad).localeCompare(String(b.ad)));
      const satir = x => {
        const z = x.ozet || {}, top = z.toplam || U.length;
        const odevDurum = o.birim ? (homeworkDone(o.birim, z) ? `<span class="rozet ok">${t('✓ ödev')}</span>` : `<span class="rozet kilit">${t('ödev bekliyor')}</span>`) : '';
        const p = Math.round((z.gecilen || 0) / top * 100);
        const bolumler = U.filter(u => z.b && z.b[u.id]).map(u => `<li>${u.ikon} ${esc(u.ad)}: <b class="${z.b[u.id][1] ? 'yesil' : 'kirmizi'}">${percentString(z.b[u.id][0])}</b></li>`).join('');
        const son = (z.son || []).map(h => `<li>${esc(h.k ? findTitle({ kimlik: h.k, baslik: h.b }) : h.b)}: <b>${percentString(h.y)}</b> <small class="soluk">${dateString(h.t)}</small></li>`).join('');
        const kb = readingDayCount(z, bg), okDurum = okS ? `<span class="rozet ${kb >= okS ? 'ok' : 'kilit'}">📖 ${kb}/${okS}</span>` : '';
        return `<details class="kart kucuk ogrenci"><summary><span class="bad"><b>${esc(x.ad || '?')}</b><small>${t('{0}/{1} bölüm', z.gecilen || 0, top)} · 🔥 ${z.seri || 0} · ${t('son: {0}', x.guncelleme ? dateString(x.guncelleme) : '—')}</small>
          <div class="bar"><div class="${p >= 80 ? 'iyi' : p >= 40 ? 'orta' : 'kotu'}" style="width:${p}%"></div></div></span>${okDurum}${odevDurum}</summary>
          ${z.ko && Object.keys(z.ko).length ? `<p style="margin-top:10px"><b>${t('Kur\'an okuma')}</b>: ${t('bugün {0} sayfa · son 7 günde {1} sayfa', kb, readingWeek(z))}</p>` : okS ? `<p class="soluk" style="margin-top:10px">${t('Son 7 günde Kur\'an okuma kaydı yok.')}</p>` : ''}
          ${bolumler ? `<p style="margin-top:10px"><b>${t('Bölümler')}</b></p><ul class="kaynak">${bolumler}</ul>` : `<p class="soluk">${t('Henüz test çözmedi.')}</p>`}
          ${son ? `<p><b>${t('Son testler')}</b></p><ul class="kaynak">${son}</ul>` : ''}
          ${z.ez && Object.keys(z.ez).length ? `<p><b>${t('Ezber')}</b></p><ul class="kaynak">${Object.entries(z.ez).map(([n, v]) => `<li>${esc(surahNumberName(+n))}: ${v[1] ? `<b class="yesil">✓</b>` : t('{0} ayet', v[0])}</li>`).join('')}</ul>` : ''}
            ${z.cocuk ? `<p><b>${t('Harf Yolculuğu')}</b>: ★ ${z.yildiz || 0} · ${t('{0} durak', Object.keys(z.dk || {}).length)}</p>` : ''}
        <p class="soluk kucukyazi">${t('Toplam test: {0} · Bekleyen tekrar: {1}', z.test || 0, z.tekrar || 0)}</p>
          <button class="btn ikincil tehlike-yazi" data-cikar="${esc(x.uid)}">${t('Sınıftan çıkar')}</button></details>`;
      };
      yer.innerHTML = `<article class="kart ortala"><h2>${esc(s.ad || '')}</h2>
          <p class="soluk">${t('Öğrencilerin bu kodu girerek katılır:')}</p>
          <p class="sinif-kod">${esc(kod)}</p>
          <div class="satir"><button class="btn" id="paylas">${t('📤 Kodu paylaş')}</button><button class="btn ikincil" id="yenile">${t('🔄 Yenile')}</button></div></article>
        ${bekleyen.length ? `<article class="kart vurgulu" id="bekleyenler"><h2>${t('⏳ Onay bekleyenler ({0})', bekleyen.length)}</h2>
          <p class="soluk kucukyazi">${t('Yalnız tanıdığın öğrencileri onayla.')}</p>
          ${bekleyen.map(x => `<p><b>${esc(x.ad || '?')}</b></p><div class="satir sola"><button class="btn" data-onayla="${esc(x.uid)}">${t('Onayla')}</button><button class="btn ikincil tehlike-yazi" data-reddet="${esc(x.uid)}">${t('Reddet')}</button></div>`).join('')}</article>` : ''}
        <article class="kart form"><h2>${t('📌 Ödev ver')}</h2>
          <label>${t('Bölüm')}<select id="odevBirim" style="display:block;width:100%;margin-top:6px;padding:10px"><option value="">${t('— ödev yok —')}</option>
            <optgroup label="${t('📘 Tecvid bölümleri')}">${U.map(u => `<option value="${u.id}" ${o.birim === u.id ? 'selected' : ''}>${u.ikon} ${u.ara ? '' : lessonList.indexOf(u) + '. '}${esc(u.ad)}</option>`).join('')}</optgroup>
            ${CHILD_MODE ? `<optgroup label="${t('🧒 Harf Yolculuğu (çocuk profilleri)')}">${CHILD_MODE.DURAK.map(d => `<option value="d:${d.id}" ${o.birim === 'd:' + d.id ? 'selected' : ''}>${esc(stationLabel(d))}</option>`).join('')}</optgroup>` : ''}</select></label>
          <label>${t('Son gün (isteğe bağlı)')}<input id="odevSon" type="date" value="${esc(o.son || '')}"></label>
          <label>${t('Not (isteğe bağlı)')}<input id="odevNot" maxlength="200" value="${esc(o.not || '')}" placeholder="${t('ör. Örnekleri 3 kez dinleyin')}"></label>
          <label class="anahtar-satir" id="topluSatir" hidden><input type="checkbox" id="odevToplu"> <span id="topluYazi"></span></label>
          <button class="btn genis" id="odevKaydet">${t('Ödevi kaydet')}</button></article>
        <article class="kart"><h2>${t('📖 Günlük Kur\'an okuma ödevi')}</h2>
          <p class="soluk">${t('Öğrencilerin her gün kaç sayfa okusun? Öğrencinin günlük okuma hedefi bundan az olamaz; okuduğu sayfalar bu ekranda ve raporda görünür.')}</p>
          <div class="cipler" id="okSec">${[0, 1, 2, 5, 10, 20].map(v => `<button class="${(okS || 0) === v ? 'aktif' : ''}" data-oks="${v}">${v ? t('{0} sayfa', v) : t('Yok')}</button>`).join('')}</div>
          <button class="btn genis" id="okKaydet">${t('Okuma ödevini kaydet')}</button></article>
        <div class="satir sola"><button class="btn ikincil" data-git="sinifRapor|${esc(kod)}">${IKON.yazdir} ${t('Sınıf raporu')}</button></div>
        <h2 class="baslik">${t('🏆 Sınıf sıralaması')}</h2><article class="kart" id="sirala"></article>
        <h2 class="baslik">${t('🎧 Ezber dinletmeleri')}</h2><div id="dinletmeler"><p class="soluk">${t('Yükleniyor…')}</p></div>
        <h2 class="baslik">${t('Öğrenciler ({0})', ogrenciler.length)}</h2>
        ${ogrenciler.length ? ogrenciler.map(satir).join('') : `<p class="soluk">${t('Henüz katılan öğrenci yok. Kodu öğrencilerine ver.')}</p>`}
        <p class="soluk kucukyazi">${t('Öğrencinin ilerlemesi, onun telefonu internete bağlanıp eşitlendiğinde güncellenir.')}</p>
        <article class="kart"><h2>${t('⚠️ Sınıfı sil')}</h2><p>${t('Sınıf kapanır, kod çalışmaz. Öğrencilerin kendi ilerlemesi silinmez.')}</p><button class="btn tehlike" id="sinifSil">${t('Sınıfı sil')}</button></article>`;
      $('#paylas').onclick = async () => {
        const yazi = t('Kur\'an Yolum uygulamasında "{0}" sınıfına katıl: Profil → Sınıf → Öğrenciyim → kod: {1}', s.ad || '', kod);
        try { if (navigator.share) { await navigator.share({ text: yazi }); return; } } catch (e) { return; }
        try { await navigator.clipboard.writeText(yazi); toast(t('Kopyalandı')); } catch (e) { toast(kod); }
      };
      $('#yenile').onclick = () => renderScreen();
      bindRanking($('#sirala'), ogrenciler);
      yer.querySelectorAll('[data-onayla]').forEach(b => b.onclick = async () => { b.disabled = true; try { await B().ogrenciOnayla(kod, b.dataset.onayla); toast(t('Öğrenci onaylandı ✓')); renderScreen(); } catch (x) { toast(x.message); b.disabled = false; } });
      yer.querySelectorAll('[data-reddet]').forEach(b => b.onclick = async () => {
        if (!confirm(t('Bu istek reddedilsin mi?'))) return;
        try { await B().ogrenciCikar(kod, b.dataset.reddet); renderScreen(); } catch (x) { toast(x.message); }
      });
      quranIndex().then(() => B().dinletmeler(kod).then(l => l.map(safeRecording))).then(l => {
        const y = $('#dinletmeler'); if (!y) return;
        if (!l.length) { y.innerHTML = `<p class="soluk">${t('Henüz gelen ezber kaydı yok. Öğrenciler Ezber modunda "Hocama ezber dinlet" ile gönderir.')}</p>`; return; }
        y.innerHTML = l.slice(0, 30).map(d => `<article class="kart kucuk"><div class="satir" style="justify-content:space-between"><b>${esc(d.ad || '?')}</b>${listeningStatus(d)}</div>
          <p class="soluk kucukyazi">${esc(surahNumberName(d.n))} · ${dateString(d.tarih)}${d.sure ? ' · ' + durationString(d.sure) : ''}</p>
          <audio controls preload="none" src="data:${esc(d.mime || 'audio/webm')};base64,${d.ses}" style="width:100%"></audio>
          <div class="form"><input data-not="${d.id}" maxlength="300" placeholder="${t('Not (isteğe bağlı)')}" value="${esc(d.not || '')}"></div>
          <div class="satir sola"><button class="btn" data-puan="iyi" data-id="${d.id}">👍 ${t('Güzel')}</button><button class="btn ikincil" data-puan="tekrar" data-id="${d.id}">${IKON.tekrar} ${t('Tekrar çalış')}</button><button class="btn ikincil tehlike-yazi" data-dsil="${d.id}">${t('Sil')}</button></div></article>`).join('');
        y.querySelectorAll('[data-puan]').forEach(b => b.onclick = async () => { try { await B().dinletmeDegerlendir(kod, b.dataset.id, b.dataset.puan, y.querySelector(`[data-not="${b.dataset.id}"]`).value); toast(t('Değerlendirme kaydedildi ✓')); renderScreen(); } catch (x) { toast(x.message); } });
        y.querySelectorAll('[data-dsil]').forEach(b => b.onclick = async () => { if (!confirm(t('Bu kayıt silinsin mi?'))) return; try { await B().dinletmeSil(kod, b.dataset.dsil); renderScreen(); } catch (x) { toast(x.message); } });
      }).catch(x => { const y = $('#dinletmeler'); if (y) y.innerHTML = `<p class="hata">${esc(x.message)}</p>`; });
      // Birden çok sınıfı olan hoca aynı ödevi hepsine verebilir (yaz kursu)
      let digerSiniflar = [];
      B().siniflarim().then(l2 => { digerSiniflar = l2.filter(x => x.kod !== kod); if (digerSiniflar.length && $('#topluSatir')) { $('#topluSatir').hidden = false; $('#topluYazi').textContent = t('Aynı ödevi diğer {0} sınıfıma da ver', digerSiniflar.length); } }).catch(() => { });
      let okSecim = okS || 0;
      app.querySelectorAll('[data-oks]').forEach(b => b.onclick = () => { okSecim = +b.dataset.oks; app.querySelectorAll('[data-oks]').forEach(x => x.classList.toggle('aktif', x === b)); });
      $('#okKaydet').onclick = async e => {
        const btn = e.currentTarget; btn.disabled = true;
        const kodlar = [kod].concat($('#odevToplu') && $('#odevToplu').checked ? digerSiniflar.map(x => x.kod) : []);
        try { for (const k_ of kodlar) await B().okumaOdevVer(k_, okSecim ? { sayfa: okSecim, verildi: Date.now() } : null); toast(okSecim ? t('Okuma ödevi verildi: her gün {0} sayfa ✓', okSecim) : t('Okuma ödevi kaldırıldı')); } catch (x) { toast(x.message); }
        btn.disabled = false;
      };
      $('#odevKaydet').onclick = async e => {
        const birim = $('#odevBirim').value; const btn = e.currentTarget; btn.disabled = true;
        const odev = birim ? { birim, son: $('#odevSon').value || null, not: $('#odevNot').value.trim() || null, verildi: Date.now() } : null;
        const kodlar = [kod].concat($('#odevToplu') && $('#odevToplu').checked ? digerSiniflar.map(x => x.kod) : []);
        try { for (const k_ of kodlar) await B().odevVer(k_, odev); toast(odev ? (kodlar.length > 1 ? t('Ödev {0} sınıfa verildi ✓', kodlar.length) : t('Ödev verildi ✓')) : t('Ödev kaldırıldı')); } catch (x) { toast(x.message); }
        btn.disabled = false;
      };
      yer.querySelectorAll('[data-cikar]').forEach(b => b.onclick = async () => {
        if (!confirm(t('Bu öğrenci sınıftan çıkarılsın mı?'))) return;
        try { await B().ogrenciCikar(kod, b.dataset.cikar); toast(t('Öğrenci çıkarıldı')); renderScreen(); } catch (x) { toast(x.message); }
      });
      $('#sinifSil').onclick = async e => {
        const btn = e.currentTarget;
        if (!confirm(t('"{0}" sınıfı silinsin mi? Bu geri alınamaz.', s.ad || kod))) return;
        busyFlag(btn, true);
        try { await B().sinifSil(kod); toast(t('Sınıf silindi')); if (document.body.contains(btn)) { screenStack.pop(); renderScreen(); } } catch (x) { toast(x.message); busyFlag(btn, false); }
      };
    }).catch(e => { if (document.body.contains(yer)) yer.innerHTML = `<article class="kart"><p class="hata">${esc(e.message)}</p><button class="btn" id="tekrarDene">${t('Tekrar dene')}</button></article>`; const b = $('#tekrarDene'); if (b) b.onclick = () => renderScreen(); });
  };

  EKRAN.indir = function () {
    const fs = FS();
    if (!fs) { app.innerHTML = `${pageHeader(t('İnternetsiz ses'))}<main><article class="kart"><p>${t('Sesleri indirme şimdilik yalnızca Android uygulamasında çalışır. Burada sesler internetle çalar.')}</p></article></main>`; return; }
    const k = currentReciter(), liste = downloadList(k.klasor), var_ = downloadedCount(liste);
    const kelimeSay = [...localAudioSet].filter(y => y.startsWith('wbw/')).length;
    const digerleri = RECITERS.map(x => ({ x, n: [...localAudioSet].filter(y => y.startsWith('ea/' + x.klasor + '/')).length })).filter(o => o.n && o.x.id !== k.id);
    app.innerHTML = `${pageHeader(t('İnternetsiz ses'))}<main>
      <article class="kart"><h2>🎙️ ${esc(k.ad)}</h2><p class="soluk">${esc(k.tur)}</p>
        <p>${t('Derslerdeki örnek ayetler, uygulama sûreleri ve kelime sesleri: {0} dosya.', liste.length)}</p>
        <div id="indirDurum"><p>${t('{0}/{1} dosya', var_, liste.length)}</p><div class="bar"><div class="iyi" style="width:${Math.round(var_ / liste.length * 100)}%"></div></div></div>
        <div class="satir sola" style="margin-top:12px">${downloadState ? `<button class="btn ikincil" id="indirDur">${t('⏹ Durdur')}</button>`
          : var_ < liste.length ? `<button class="btn" id="indirBas">${var_ ? t('📥 Kalanları indir') : t('📥 İndir')}</button>` : `<span class="rozet ok">${t('✓ Hepsi indirildi')}</span>`}
          <button class="btn ikincil" data-git="kariSec">${t('Kâri değiştir')}</button></div>
        <p class="soluk kucukyazi">${t('Ayet sesleri büyük dosyalardır; Wi-Fi ile indirmen önerilir. İndirilen sesler internet olmadan da çalar.')}</p></article>
      ${digerleri.length ? `<h2 class="baslik">${t('İndirilmiş diğer kâriler')}</h2>${digerleri.map(o => `<article class="kart kucuk satir" style="justify-content:space-between"><span>${esc(o.x.ad)} <small class="soluk">· ${esc(o.x.tur)} · ${t('{0} dosya', o.n)}</small></span><button class="btn ikincil" data-sil="${o.x.klasor}">${t('Sil')}</button></article>`).join('')}` : ''}
      <article class="kart"><h2>${t('🗑️ Yer aç')}</h2><p>${t('İndirilen bütün sesleri sil ({0} kelime sesi dahil).', kelimeSay)}</p>
        <button class="btn tehlike" id="hepsiniSil" ${localAudioSet.size ? '' : 'disabled'}>${t('Bütün indirilen sesleri sil')}</button></article>
    </main>`;
    const b = $('#indirBas'); if (b) b.onclick = () => { startDownload(liste, ''); renderScreen(); };
    const d = $('#indirDur'); if (d) d.onclick = () => { if (downloadState) downloadState.iptal = true; };
    app.querySelectorAll('[data-sil]').forEach(x => x.onclick = async () => { await deleteReciterAudio(x.dataset.sil); toast(t('Silindi')); renderScreen(); });
    $('#hepsiniSil').onclick = async () => { if (!confirm(t('İndirilen bütün sesler silinsin mi?'))) return; if (downloadState) downloadState.iptal = true; await deleteAllAudio(); toast(t('Silindi')); renderScreen(); };
    showDownload();
  };

  // Aramada camide kullanılan başka adlar da bulunsun (ör. "İkra" → Alak, "Tebbet" → Mesed)
  const SURAH_NICKNAMES = { 1: 'fatiha elhamd', 36: 'yasin', 67: 'mülk tebareke', 78: 'amme nebe', 93: 'duha', 94: 'inşirah elemneşrah şerh', 96: 'ikra alak alaq', 97: 'kadir kadr', 99: 'zilzal zelzele', 103: 'asr', 105: 'elemtera fil', 107: 'maun maon maaun mauun maûn din', 108: 'inna ataynake kevser', 109: 'kul ya kafirun', 110: 'iza cae nasr', 111: 'tebbet mesed leheb', 112: 'kulhuvallahu ihlas', 113: 'kul euzu felak', 114: 'kul euzu nas' };
  // Search key: lowercase, no accents/Arabic marks, Arabic letter variants merged
  const searchKey = s => trPlain(s).replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا');
  const surahSearchText = x => searchKey(x.n + ' ' + x.tr + ' ' + x.en + ' ' + (SURAH_NICKNAMES[x.n] || '') + ' ' + (x.ar || ''));
  // Dua search text: name (Turkish + English), Arabic lines, reading and meaning
  const duaSearchText = x => searchKey([x.ad, t(x.ad), x.searchTr || '', x.alt || '', ...(x.satir || []).flatMap(l => [l.ar, l.ok, l.tr])].join(' '));
  const duaScore = (x, q) => { if (!q) return 1; const ad = searchKey(x.ad + ' ' + t(x.ad) + ' ' + (x.nameTr || '')); if (ad.split(' ').some(w => w.startsWith(q))) return 80; return duaSearchText(x).includes(q) ? 50 : 0; };
  // "maun suresi" → "maun": filler words are dropped from the query
  const cleanSurahQuery = raw => searchKey(raw).replace(/\b(suresi|sure|surah|sura|suresini|suresine)\b/g, ' ').replace(/\s+/g, ' ').trim();
  const consonants = s => s.replace(/[aeiou\s]/g, '').replace(/(.)\1+/g, '$1');
  // Relevance of one sûre for a query (0 = no match): number, name start, name part, nickname/Arabic, then loose consonant match as last resort
  function surahScore(x, q) {
    if (!q) return 1;
    const ad = searchKey(surahName(x) + ' ' + (x.tr || '')), tum = surahSearchText(x);
    if (String(x.n) === q) return 100;
    if (ad.split(' ').some(w => w === q)) return 90;
    if (ad.split(' ').some(w => w.startsWith(q))) return 80;
    if (tum.includes(q)) return 50;
    if (q.length >= 3 && !/\d/.test(q) && consonants(q).length >= 2 && tum.split(' ').some(w => consonants(w) === consonants(q))) return 10;
    return 0;
  }
  const rankSurahs = (list, raw) => { const q = cleanSurahQuery(raw); return list.map(x => [surahScore(x, q), x]).filter(a => a[0] > 0).sort((a, b) => b[0] - a[0] || a[1].n - b[1].n).map(a => a[1]); };
  // "bakara 187" / "2:187" / "2 187" gibi girişten sûre+ayet referansı çıkar (son sayı ayet, önü sûre adı ya da no)
  const ayahRef = (raw, list) => { const m = raw.match(/^(.+?)\s*[:.\s-]\s*(\d{1,3})$/); if (!m) return null; const sp = m[1].trim(), a = +m[2]; const x = /^\d+$/.test(sp) ? list.find(y => y.n === +sp) : rankSurahs(list, sp)[0]; return x ? { x, a, ok: a >= 1 && a <= x.a } : null; };
  const surahRow = (x, adet, oku) => { const ok = (S.sure || {})[x.n]; return `<button class="bolum" data-git="${oku && M.sayfa.length ? `sayfa|${findPage(x.n, 1)}|${x.n}:1` : `sure|${x.n}`}" data-ara="${esc(surahSearchText(x))}"><span class="ikon" style="font-size:.8rem;width:28px;color:var(--soluk)">${x.n}</span><span class="bad"><small>${t('{0} ayet', adet)}</small>${esc(surahName(x))}</span><span class="ar" style="font-size:1.35rem;line-height:1.2">${esc(x.ar)}</span>${ok && ok.en != null ? `<span class="rozet ok">✓ ${percentString(ok.en)}</span>` : ''}</button>`; };
  // Kur'an sekmesi: Oku · Dinle (Ezber artık alt menüde kendi sekmesi)
  const quranTabs = aktif => `<div class="kuran-sekme iki" role="tablist">${[['sureler', t('Oku')], ['kuranDinle', t('Dinle')]].map(([k, ad]) => `<button role="tab" aria-selected="${k === aktif}" class="${k === aktif ? 'aktif' : ''}" data-kuran-sekme="${k}">${ad}</button>`).join('')}</div>`;
  const bindQuranTabs = () => app.querySelectorAll('[data-kuran-sekme]').forEach(b => b.onclick = () => { if (b.classList.contains('aktif')) return; screenStack = [[b.dataset.kuranSekme, []]]; renderScreen(); window.scrollTo(0, 0); });
  const isRootScreen = () => screenStack.length === 1;
  EKRAN.kuranDinle = function (sekme) { EKRAN.kariSec(sekme, true); };
  // "Git": sûre + ayet, sayfa (1–604) ya da cüz ile Kur'an'da istediğin yeri aç
  const goToFields = pre => `<div class="ko-git-ic">
      <div class="ko-git-satir"><label class="alan"><span>${t('Sûre')}</span><select id="${pre}Sure"><option value="">…</option></select></label><label class="alan ko-git-no"><span>${t('Ayet')}</span><input id="${pre}Ayet" type="number" inputmode="numeric" min="1" placeholder="1"></label><button class="btn" id="${pre}AyetBtn">${t('Git')}</button></div>
      <div class="ko-git-satir"><label class="alan"><span>${t('Sayfa (1–604)')}</span><input id="${pre}Sayfa" type="number" inputmode="numeric" min="1" max="604" placeholder="27"></label><button class="btn" id="${pre}SayfaBtn">${t('Git')}</button></div>
      <div class="ko-git-satir"><label class="alan"><span>${t('Cüz')}</span><select id="${pre}Cuz">${[...Array(30)].map((_, i) => `<option value="${i + 1}">${i + 1}</option>`).join('')}</select></label><button class="btn" id="${pre}CuzBtn">${t('Git')}</button></div>
    </div>`;
  const goToCard = () => `<details class="kart ko-git" id="koGit"><summary><b>📍 ${t('Git')}</b> <span class="soluk kucukyazi">${t('sûre ve ayet, sayfa, cüz')}</span></summary>${goToFields('git')}</details>`;
  function fillGoToSurah(pre, l) { const sel = $('#' + pre + 'Sure'); if (sel) sel.innerHTML = l.map(x => `<option value="${x.n}">${x.n} · ${esc(surahName(x))}</option>`).join(''); }
  function bindGoTo(pre, yap) {   // yap(sayfa, 'n:a' | undefined); düğmeler hemen çalışır, yalnız ayet sayısı için sûre listesi gerekir
    if (!$('#' + pre + 'Sure')) return;
    const ayetGit = () => {
      const n = +$('#' + pre + 'Sure').value, l = QURAN_INDEX, x = l && l.find(y => y.n === n);
      if (!x) { toast(t('Yükleniyor…')); return; }
      const a = +($('#' + pre + 'Ayet').value || 1);
      if (!(a >= 1 && a <= x.a)) { toast(t('{0} sûresinde {1} ayet var.', surahName(x), x.a)); return; }
      yap(findPage(n, a), `${n}:${a}`);
    };
    $('#' + pre + 'AyetBtn').onclick = ayetGit; $('#' + pre + 'Ayet').onkeydown = e => { if (e.key === 'Enter') ayetGit(); };
    const sayfaGit = () => { const q = +$('#' + pre + 'Sayfa').value; if (!(q >= 1 && q <= 604)) { toast(t('Sayfa numarası 1 ile 604 arasında olmalı.')); return; } yap(q); };
    $('#' + pre + 'SayfaBtn').onclick = sayfaGit; $('#' + pre + 'Sayfa').onkeydown = e => { if (e.key === 'Enter') sayfaGit(); };
    $('#' + pre + 'CuzBtn').onclick = () => { const c = +$('#' + pre + 'Cuz').value, r = M.cuz[c - 1]; if (r) yap(findPage(r[0], r[1]), `${r[0]}:${r[1]}`); };
  }
  // Sayfa ekranından "Git": her yerden sûre+ayet, sayfa ya da cüz
  async function goToDialog(yap) {
    document.querySelectorAll('.git-arka').forEach(x => x.remove());
    const d = document.createElement('div'); d.className = 'modal-arka git-arka';
    d.innerHTML = `<div class="modal kart git-pencere" role="dialog" aria-modal="true"><button class="ayet-ekran-kapat" id="gpKapat" aria-label="${t('Kapat')}">✕</button><h2>📍 ${t('Nereye gitmek istiyorsun?')}</h2>${goToFields('gp')}</div>`;
    document.body.appendChild(d); const kapat = () => d.remove();
    d.onclick = e => { if (e.target === d) kapat(); }; $('#gpKapat').onclick = kapat;
    bindGoTo('gp', (q, h) => { kapat(); yap(q, h); });
    const l = await quranIndex(); fillGoToSurah('gp', l || []);
  }
  EKRAN.sureler = function () {
    const son = (S.sonSureler || []).slice(0, 4);
    app.innerHTML = `${pageHeader(t('Kur\'an'))}<main>
      ${isRootScreen() ? quranTabs('sureler') : ''}
      ${M.sayfa.length ? readerTopCard() + goToCard() : ''}
      <label class="ara-kutu">${IKON.ara}<span class="gorunmez">${t('Sûre ara')}</span><input id="sureAra" type="search" placeholder="${t('Sûre ara: İkra, Yâsîn, 36…')}"></label>
      ${son.length ? `<div class="son-sureler" id="sonSureler"><small class="soluk">${t('Son açtıkların')}</small><div class="cipler">${son.map(n => `<button class="cip" data-sure-ac="${n}">${esc(surahName(SURAH(n) || { tr: '', en: '' }) || surahNumberName(n))}</button>`).join('')}</div></div>` : ''}
      <div id="kisaSureler" class="son-sureler"><small class="soluk">${t('Namaz sûreleri')}</small><div class="cipler">${[1, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114].map(n => `<button class="cip" data-sure-ac="${n}">${esc(surahNumberName(n))}</button>`).join('')}</div></div>
      <div id="sureSonuc" class="bolumler" hidden></div>
      <section class="kart offline-quran" id="offlineQuran" data-place="tab" hidden></section>
      <div id="tumSureler"><p class="soluk">${t('Yükleniyor…')}</p></div>
    </main>`;
    const goalButton = app.querySelector('[data-goal-open]'); if (goalButton) goalButton.onclick = readingGoalDialog;
    bindQuranTabs(); bindGoTo('git', (q, h) => navigateTo('sayfa', q, h)); showOfflineQuran();
    quranIndex().then(l => {
      fillGoToSurah('git', l || []);
      const yer = $('#tumSureler'); if (!yer) return;
      if (!l) { yer.innerHTML = `<p class="hata">${t('Sûre listesi açılamadı.')}</p>`; return; }
      // Son açılan sûre adları (index'ten)
      app.querySelectorAll('[data-sure-ac]').forEach(b => { const x = l.find(y => y.n === +b.dataset.sureAc); if (!x) return; b.textContent = surahName(x); b.onclick = () => navigateTo('sayfa', findPage(x.n, 1), x.n + ':1'); });
      // Cüzlere göre açılır gruplar: her sûre başladığı cüzde
      const cuzVar = M.cuz && M.cuz.length, gruplar = {};
      // Birden çok cüze yayılan sûre (Bakara gibi) her cüzde görünür
      l.forEach(x => { const c1 = cuzVar ? findJuz(x.n, 1) : 0, c2 = cuzVar ? findJuz(x.n, x.a) : 0; for (let c = c1; c <= c2; c++) (gruplar[c] = gruplar[c] || []).push(x); });
      yer.innerHTML = Object.keys(gruplar).map(Number).sort((a, b) => a - b).map(c => { const g = gruplar[c];
        return `<details class="kart cuz-grup" data-cuz="${c}"><summary><b>${c ? t('{0}. Cüz', c) : t('Bütün sûreler')}</b><span class="soluk kucukyazi">${esc(surahName(g[0]))}${g.length > 1 ? ' – ' + esc(surahName(g[g.length - 1])) : ''}</span></summary>
          <div class="bolumler">${g.map(x => surahRow(x, x.a, true)).join('')}</div></details>`; }).join('');
      // Search shows one flat, ranked list on top; the cüz groups are hidden meanwhile
      const ayetGit = (n, a) => navigateTo('sayfa', findPage(n, a), `${n}:${a}`);
      $('#sureAra').oninput = e => { const raw = e.target.value.trim(), sr = $('#sureSonuc'), ss = $('#sonSureler'), ks = $('#kisaSureler');
        if (ss) ss.hidden = !!raw; if (ks) ks.hidden = !!raw; yer.hidden = !!raw; sr.hidden = !raw;
        if (!raw) return;
        const ref = ayahRef(raw, l), bul = rankSurahs(l, raw);   // "bakara 187" / "2:187" → doğrudan ayete git kutusu
        const bas = ref && M.sayfa.length ? (ref.ok ? `<button class="bolum ara-ayet-git" data-ayet-git="${ref.x.n}:${ref.a}"><span class="ikon">📍</span><span class="bad"><small>${t('{0}. ayete git', ref.a)}</small>${esc(surahName(ref.x))} ${ref.a}</span><span class="rozet">›</span></button>` : `<p class="soluk kucukyazi">${t('{0} sûresinde {1} ayet var.', surahName(ref.x), ref.x.a)}</p>`) : '';
        sr.innerHTML = bas + (bul.length ? bul.map(x => surahRow(x, x.a, true)).join('') : (bas ? '' : `<p class="soluk">${t('Bulunamadı. Sûrenin adını ya da numarasını (1–114) yaz; "Mâûn" yerine "maun" da olur.')}</p>`));
        sr.querySelectorAll('[data-ayet-git]').forEach(btn => btn.onclick = () => { const [nn, aa] = btn.dataset.ayetGit.split(':').map(Number); ayetGit(nn, aa); }); };
      $('#sureAra').onkeydown = e => { if (e.key !== 'Enter') return; const ref = ayahRef(e.target.value.trim(), l); if (ref && ref.ok && M.sayfa.length) { e.preventDefault(); ayetGit(ref.x.n, ref.a); } };
    });
  };
  // Bütün Kur'an'da bir kuralın geçtiği yerler (114 sûre dosyası taranır)
  EKRAN.kuralAra = function (sinif) {
    app.innerHTML = `${pageHeader(t('Kural ara'))}<main>
      <article class="kart"><p>${t('Bir kural seç; bütün Kur\'an\'da kaç yerde geçtiğini ve hangi sûrelerde olduğunu gör.')}</p>
        ${sinif ? `<div class="filtre">${LEGEND.filter(([k]) => k !== 's').map(([k, ad]) => `<button class="${sinif === k ? 'aktif' : ''}" data-sinif="${k}"><i class="tc-${k}"></i>${esc(ad)}</button>`).join('')}</div>`
          : `<div class="kural-liste">${LEGEND.filter(([k]) => k !== 's').map(([k, ad]) => `<button class="kural-satir" data-sinif="${k}"><i class="tc-${k}"></i><span class="bad"><b>${esc(ad)}</b>${LEJ_ACIKLAMA[k] ? `<small>${esc(LEJ_ACIKLAMA[k].split(/(?<=[.!?])\s/)[0])}</small>` : ''}</span><span aria-hidden="true">›</span></button>`).join('')}</div>`}</article>
      <div id="sonuc">${sinif ? `<p class="soluk">${t('Taranıyor…')}</p>` : ''}</div></main>`;
    app.querySelectorAll('[data-sinif]').forEach(b => b.onclick = () => { screenStack[screenStack.length - 1] = ['kuralAra', [b.dataset.sinif]]; renderScreen(); });
    if (!sinif) return;
    (async () => {
      const l = await quranIndex(); const yer = $('#sonuc'); if (!l || !yer) return;
      const sonuc = []; let i = 0;
      for (const x of l) {
        try { await loadSurah(x.n); } catch (e) { continue; }
        let yer_ = 0, ayet = 0;
        for (let a = 1; a <= x.a; a++) { const k = (RENK[`${x.n}:${a}`] || []).filter(e => e[2] === sinif).length; yer_ += k; if (k) ayet++; }
        if (yer_) sonuc.push({ x, yer_, ayet });
        if (++i % 10 === 0 && document.body.contains(yer)) yer.innerHTML = `<p class="soluk">${t('Taranıyor…')} ${i}/114</p>`;
      }
      if (!document.body.contains(yer)) return;
      const top = sonuc.reduce((s, o) => s + o.yer_, 0);
      const ad = LEJ_AD[sinif];
      yer.innerHTML = `<article class="kart"><h2><span class="tc-${sinif}">■</span> ${esc(ad)}</h2>
          <p>${t('Bütün Kur\'an\'da <b>{0}</b> yerde, <b>{1}</b> sûrede geçiyor.', top, sonuc.length)}</p>
          ${LEJ_ACIKLAMA[sinif] ? `<p class="soluk">${esc(LEJ_ACIKLAMA[sinif])}</p>` : ''}
          <p class="soluk kucukyazi">${t('Sayılar renkli tecvid etiketlerinden otomatik çıkarılmıştır; küçük farklar olabilir.')}</p></article>
        <div class="bolumler">${sonuc.map(o => `<button class="bolum" data-git="sure|${o.x.n}|${sinif}"><span class="ikon" style="font-size:.8rem;width:28px;color:var(--soluk)">${o.x.n}</span><span class="bad"><small>${t('{0} ayette {1} yer', o.ayet, o.yer_)}</small>${esc(surahName(o.x))}</span><span class="ar" style="font-size:1.1rem;line-height:1.2">${esc(o.x.ar)}</span></button>`).join('')}</div>`;
    })();
  };
  // ============================================================ EZBER (hıfz)
  // S.ezber[n] = { a: ezberlenen ayet sayısı (baştan), tam, eklendi, bitti, son (son tekrar), kutu, vade }
  const memoState = n => (S.ezber || {})[n];
  const ayahCount = n => { const x = SURAH(n); if (x) return x.ayet.length; const i = (QURAN_INDEX || []).find(y => y.n === n); return i ? i.a : 0; };
  const STARTER_SURAHS = [112, 108, 114];   // short and used in every prayer: one tap adds the surah and starts its first lesson
  const starterSurahsHTML = () => `<div class="starter-surahs">${STARTER_SURAHS.map(n => `<button class="starter-surah" data-starter="${n}"><b>${esc(surahNumberName(n))}</b><small>${ayahCount(n) ? t('{0} ayet', ayahCount(n)) : ''}</small><span>${t('Başla')} ›</span></button>`).join('')}</div>`;
  const bindStarterSurahs = root => root.querySelectorAll('[data-starter]').forEach(b => b.onclick = () => { const n = +b.dataset.starter; addMemorization(n); memorizationChain = []; openMemorization(n, 'yeni'); });
  function addMemorization(n) { S.ezber = S.ezber || {}; if (!S.ezber[n]) S.ezber[n] = { a: 0, tam: false, eklendi: nowMs(), son: 0, kutu: 0, vade: 0 }; saveState(); }
  function markMemorized(n, a) {
    addMemorization(n); const e = S.ezber[n], top = ayahCount(n);
    if (a > e.a) e.a = Math.min(a, top);
    if (top && e.a >= top && !e.tam) { e.tam = true; e.bitti = nowMs(); e.kutu = 1; e.kutuGun = isoToday(); e.vade = nowMs() + GUN; e.son = nowMs(); toast(t('Maşallah! {0} sûresini ezberledin 🎉', surahNumberName(n))); }
    updateStreak(); saveState();
  }
  function markRepeated(n) {
    const e = memoState(n); if (!e) return;
    const today = isoToday(), first = e.kutuGun !== today;   // the box moves up once per day, however often it is repeated
    e.son = nowMs(); e.kutuGun = today; if (first) e.kutu = Math.min(6, (e.kutu || 0) + 1);
    const young = !e.tam || nowMs() - (e.bitti || 0) < 14 * GUN;   // first two weeks after memorising: review every day
    e.vade = nowMs() + (young ? 1 : ARALIK[e.kutu]) * GUN; updateStreak(); saveState();
  }
  const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); };
  // Hafızlık usulü günlük plan: yeni ders + yakın tekrar + uzak tekrar
  // Older builds stored the ayah cursor in `son` (a small number); the cursor now lives in `pos` and `son` is always a timestamp
  function normalizeMemo() { Object.values(S.ezber || {}).forEach(e => { if (e && e.son && e.son < 1e9) { e.pos = e.pos || e.son; e.son = 0; } }); }
  function memorizationPlan() {
    normalizeMemo();
    const l = Object.entries(S.ezber || {}).map(([n, e]) => Object.assign({ n: +n }, e));
    const yeni = l.filter(e => !e.tam).sort((a, b) => b.eklendi - a.eklendi);
    const yakin = l.filter(e => (e.tam ? nowMs() - (e.bitti || 0) < 14 * GUN : e.a > 0) && (e.son || 0) < startOfToday());
    const uzak = l.filter(e => e.tam && nowMs() - (e.bitti || 0) >= 14 * GUN && (e.vade || 0) <= nowMs()).sort((x, y) => (x.vade || 0) - (y.vade || 0));   // most overdue first
    return { yeni, yakin, uzak };
  }
  const hDue = () => Object.keys(S.srs).filter(k => k.startsWith('h:') && S.srs[k].vade <= nowMs()).length;
  // Önerilen sıra: Nâs'tan geriye (kısa sûreler önce)
  const nextSuggestion = () => { for (let n = 114; n >= 1; n--) if (!memoState(n)) return n; return null; };
  // Today's memorization tasks in order: new lesson → near review → far review (shared by the Ezber screen and the home card)
  function memoTodayTasks(pl) {
    pl = pl || memorizationPlan();
    const oneri = !pl.yeni.length ? nextSuggestion() : null, gorevler = [];
    if (pl.yeni[0]) gorevler.push({ n: pl.yeni[0].n, mod: 'yeni' }); else if (oneri) gorevler.push({ n: oneri, mod: 'yeni', oneri: true });
    pl.yakin.filter(e => !gorevler.some(g => g.n === e.n)).forEach(e => gorevler.push({ n: e.n, mod: 'tekrar', tur: 'yakin' }));
    pl.uzak.filter(e => !gorevler.some(g => g.n === e.n)).forEach(e => gorevler.push({ n: e.n, mod: 'tekrar', tur: 'uzak' }));
    const cap = S.ayar.ezGorevSinir === undefined ? 5 : S.ayar.ezGorevSinir;   // 0 = no limit
    if (cap && gorevler.length > cap) { const kalan = gorevler.length - cap; gorevler.length = cap; gorevler.kalan = kalan; }
    return gorevler;
  }
  // Start today's chain from anywhere (home card): same behaviour as the Başla button on the Ezber screen
  function startTodayMemo() {
    const l = memoTodayTasks(); if (!l.length) return navigateTo('ezber');
    if (l[0].oneri) addMemorization(l[0].n); memorizationChain = l.slice(1); openMemorization(l[0].n, l[0].mod);
  }

  // ---- hatim takvimi: S.hatim = { bas, gun, sayfa, day, dayStart, t }; t is the creation time (absent in older data); dayStart is the page count at the start of `day`
  function khatmStatus() {
    const h = S.hatim; if (!h) return null;
    const gecen = Math.max(0, dayDiff(h.bas, isoToday()));
    const kalanGun = Math.max(1, h.gun - gecen), kalanSayfa = 604 - h.sayfa;
    const atDayStart = h.day === isoToday() ? h.dayStart : h.sayfa;   // today's share does not shrink as pages are read
    return { h, kalanGun, kalanSayfa, gunluk: Math.ceil((604 - atDayStart) / kalanGun), bitti: h.sayfa >= 604 };
  }
  function advanceKhatm(p) {
    const h = S.hatim, today = isoToday();
    if (h.day !== today) { h.day = today; h.dayStart = h.sayfa; }
    h.sayfa = p;
  }

  // ---- sayfa / cüz (Medine mushafı)
  const M = window.MUSHAF || { sayfa: [], cuz: [], hizb: [] };
  const once = (x, y) => x[0] < y[0] || (x[0] === y[0] && x[1] <= y[1]);   // x, y'den önce ya da eşit mi
  function findPart(liste, n, a) { let lo = 0, hi = liste.length - 1, r = 0; while (lo <= hi) { const m = (lo + hi) >> 1; if (once(liste[m], [n, a])) { r = m; lo = m + 1; } else hi = m - 1; } return r + 1; }
  const findPage = (n, a) => findPart(M.sayfa, n, a);
  const findJuz = (n, a) => findPart(M.cuz, n, a);
  const findHizb = (n, a) => findPart(M.hizb || [], n, a);
  // Bir sayfadaki ayetler: [[n, a], ...]
  function pageAyahs(p) {
    const [bs, ba] = M.sayfa[p - 1], son = M.sayfa[p] || [115, 1], l = [];
    let n = bs, a = ba;
    while (n < son[0] || (n === son[0] && a < son[1])) { l.push([n, a]); a++; if (a > ayahCount(n)) { n++; a = 1; } if (n > 114) break; }
    return l;
  }
  // sûrenin bütün ayetleri ezberde mi
  const isMemorized = (n, a) => { const e = memoState(n); return !!e && e.a >= a; };

  // ---- meal ve benzer ayetler (istenince yüklenir)
  const MEAL = {}; let BENZER = null;
  async function loadMeal(n) { const k = (DIL === 'en' ? 'en' : 'tr') + n; if (!MEAL[k]) MEAL[k] = await (await fetch(`kuran/meal/${DIL === 'en' ? 'en' : 'tr'}/${pad(n)}.json`)).json(); return MEAL[k]; }
  // Meal kaynakları. Yeni meal eklemek: dosyaları www/kuran/meal/<yol>/NNN.json olarak koy (tools/build_meal_tanzil.py) ve buraya bir satır ekle.
  // Lisans/izin: kaynağı ve kullanım şartını eklemeden önce kontrol et (tabloda 27–28). İlk kaynak (dil başına) eski MEAL['tr'+n] anahtarını kullanır.
  const MEAL_SOURCES = [
    { id: 'diyanet', dil: 'tr', ad: 'Diyanet İşleri Başkanlığı', yol: 'tr', kaynak: 'tanzil.net' },
    { id: 'sahih', dil: 'en', ad: 'Saheeh International', yol: 'en', kaynak: 'tanzil.net' },
  ];
  // Kelime meali: her ayet için kelime sayısı kadar anlam dizisi (kuran/kelime-meal/<yol>/NNN.json). Kaynak ve lisans onaylanınca bir satır eklenir.
  // { id, ad, kaynak, yol }  → boşken "Kelime Meali" görünümleri menüde görünmez
  const WORD_MEAL_SOURCES = [];
  const KM = {};
  const wordMealData = n => KM[n];
  async function loadWordMeal(n) { if (KM[n]) return KM[n]; const k = WORD_MEAL_SOURCES[0]; try { KM[n] = await (await fetch(`kuran/kelime-meal/${k.yol}/${pad(n)}.json`)).json(); } catch (e) { KM[n] = []; } return KM[n]; }
  // Mushaf sayfa resmi: { ad, kaynak, url: sayfa => adres }. İzin alınınca doldurulur; boşken "Mushaf resmi" görünümü çıkmaz.
  const MUSHAF_IMAGE = { v: null };
  const mealSources = () => MEAL_SOURCES.filter(k => k.dil === (DIL === 'en' ? 'en' : 'tr'));
  const selectedMeals = () => { const l = mealSources(), c = S.ayar.mealler, x = Array.isArray(c) ? l.filter(k => c.includes(k.id)) : []; return x.length ? x : l.slice(0, 1); };
  const primaryMeal = k => MEAL_SOURCES.find(x => x.dil === k.dil) === k;
  const mealData = (k, n) => MEAL[primaryMeal(k) ? k.dil + n : k.id + ':' + n];
  async function loadMealSource(k, n) {
    if (primaryMeal(k)) return loadMeal(n);
    const a = k.id + ':' + n; if (!MEAL[a]) MEAL[a] = await (await fetch(`kuran/meal/${k.yol}/${pad(n)}.json`)).json(); return MEAL[a];
  }
  // Ayet ekranı: ayet no, sayfa, cüz, Arapça ayet, seçili tüm mealler, önceki/sonraki ayet, oku
  async function ayahScreen(n, a, ops = {}) {
    document.querySelectorAll('.ayet-ekran-arka').forEach(x => x.remove());
    const d = document.createElement('div'); d.className = 'modal-arka ayet-ekran-arka';
    d.innerHTML = '<div class="modal kart ayet-ekran" role="dialog" aria-modal="true"></div>'; document.body.appendChild(d);
    const kutu = d.querySelector('.ayet-ekran'), kapat = () => { stopAudio(); d.remove(); };
    d.onclick = e => { if (e.target === d) kapat(); };
    const komsu = async dy => {
      let nn = n, aa = a + dy;
      if (aa < 1) { if (nn <= 1) return; nn--; await loadSurah(nn); aa = ayahCount(nn); }
      else if (aa > ayahCount(n)) { if (nn >= 114) return; nn++; aa = 1; }
      n = nn; a = aa; goster();
    };
    async function goster() {
      kutu.innerHTML = `<p class="soluk ortala">${t('Yükleniyor…')}</p>`;
      let x; try { x = await loadSurah(n); } catch (e) { kutu.innerHTML = `<p class="hata">${surahFailText()}</p><div class="satir"><button class="btn" id="aeKapat">${t('Kapat')}</button></div>`; kutu.querySelector('#aeKapat').onclick = kapat; return; }
      let mealler = []; try { mealler = await Promise.all(selectedMeals().map(async k => [k, ((await loadMealSource(k, n)) || [])[a - 1] || ''])); } catch (e) { }
      const top = ayahCount(n), p = findPage(n, a), sayfadaMi = ops.ayetler && ops.ayetler.some(r => r[0] === n && r[1] === a);
      const sayim = {}; (RENK[`${n}:${a}`] || []).forEach(([, , kd]) => { sayim[kd] = (sayim[kd] || 0) + 1; });
      const tcKodlar = LEGEND.filter(([kd]) => sayim[kd]);
      kutu.innerHTML = `<button class="ayet-ekran-kapat" id="aeKapat" aria-label="${t('Kapat')}">✕</button>
        <p class="ayet-ekran-baslik"><b>${esc(surahNumberName(n))}</b> · ${t('Ayet')}: <b>${a}</b> / ${top}</p>
        <p class="kucukyazi soluk ortala">${t('Sayfa {0}', p)} · ${t('Cüz {0}', findJuz(n, a))}</p>
        <div class="ayet ayet-ekran-ar" dir="rtl" lang="ar">${esc(x.ayet[a - 1] || '')}</div>
        ${mealler.map(([k, m]) => m ? `<section class="ayet-ekran-meal"><h3>${esc(k.ad)}</h3><p>${esc(m)}</p></section>` : '').join('')}
        ${tcKodlar.length ? `<section class="ayet-ekran-tc"><h3>${t('Bu ayette tecvid')}</h3><div class="ae-tc-cipler">${tcKodlar.map(([kd, ad]) => `<button class="ae-tc tc-${kd}" data-ae-tc="${kd}"><i></i><b>${esc(ad)}${sayim[kd] > 1 ? ` ×${sayim[kd]}` : ''}</b></button>`).join('')}</div><div class="ae-tc-bilgi" id="aeTcBilgi" hidden></div></section>` : ''}
        <div class="ayet-ekran-dugme"><button class="btn ikincil" id="aeGeri" aria-label="${t('Önceki ayet')}">‹ ${t('Önceki ayet')}</button><button class="btn" id="aeOku">▶ ${t('Oku')}</button><button class="btn ikincil" id="aeIleri" aria-label="${t('Sonraki ayet')}">${t('Sonraki ayet')} ›</button></div>
        <div class="satir sola"><button class="btn ikincil kucuk" id="aeSayfa">📖 ${t('Sayfada göster')}</button><button class="btn ikincil kucuk" id="aeKart">🃏 ${t('Okuma kartı')}</button><button class="btn ikincil kucuk" id="aePaylas">↗ ${t('Paylaş')}</button>${ops.takip && sayfadaMi ? `<button class="btn ikincil kucuk" id="aeTakip">🎙️ ${t('Buradan sen oku')}</button>` : ''}</div>`;
      kutu.querySelector('#aeKapat').onclick = kapat;
      kutu.querySelector('#aeGeri').onclick = () => komsu(-1); kutu.querySelector('#aeIleri').onclick = () => komsu(1);
      kutu.querySelector('#aeOku').onclick = () => cal(ayahUrl(`${n}:${a}`), null, ayahUrl(`${n}:${a}`, RECITERS[0].klasor));
      kutu.querySelector('#aeSayfa').onclick = () => { kapat(); navigateTo('sayfa', p, `${n}:${a}`); };
      kutu.querySelector('#aeKart').onclick = () => { kapat(); navigateTo('ayetKart', n, a); };
      kutu.querySelector('#aePaylas').onclick = async () => {
        const metin_ = `${x.ayet[a - 1] || ''}\n\n${mealler.filter(z => z[1]).map(([k, m]) => `${m} (${k.ad})`).join('\n')}\n\n— ${surahNumberName(n)} ${a}. ${t('ayet')} · ${t('Kur\'an Yolum')}`.replace(/\n{3,}/g, '\n\n');
        try { if (navigator.share) await navigator.share({ text: metin_ }); else { await navigator.clipboard.writeText(metin_); toast(t('Ayet kopyalandı ✓')); } } catch (e) { if (e && e.name !== 'AbortError') toast(t('Paylaşılamadı.')); }
      };
      const TC_DERS = { m2: ['u1', 'tabii'], mt: ['u2', 'muttasil'], mf: ['u3', 'munfasil'], ml: ['u4', 'lazim'], g: ['u13', 'gunne'], h: ['u11', 'ihfa'], dg: ['u8', 'idgamMaal'], db: ['u9', 'idgamBila'], k: ['u10', 'iklab'], q: ['u15', 'kalkale'], s: ['u16', 'semsi'] };
      kutu.querySelectorAll('[data-ae-tc]').forEach(b => b.onclick = () => {
        const [uid, rid] = TC_DERS[b.dataset.aeTc] || [], u_ = uid && unitById(uid), r_ = rid && R[rid], bilgi = kutu.querySelector('#aeTcBilgi'); if (!bilgi) return;
        kutu.querySelectorAll('[data-ae-tc]').forEach(z => z.classList.toggle('aktif', z === b));
        bilgi.hidden = false; bilgi.innerHTML = `${r_ ? `<p><b>${esc(r_.ad)}</b> — ${esc(r_.ozet)}</p>` : ''}${r_ && r_.elif ? `${alphabetBar(r_.elif)}<p class="soluk kucukyazi">${esc(r_.elif)}</p>` : ''}${u_ ? `<button class="btn kucuk" id="aeTcDers">${t('Dersi aç ›')} <small>${esc(u_.ad)}</small></button>` : ''}`;
        const db_ = bilgi.querySelector('#aeTcDers'); if (db_) db_.onclick = () => { kapat(); navigateTo('ders', uid); };
      });
      const tk = kutu.querySelector('#aeTakip'); if (tk) tk.onclick = () => { const n_ = n, a_ = a; kapat(); ops.takip(n_, a_); };
    }
    goster();
  }
  async function loadSimilar() { if (!BENZER) { try { BENZER = await (await fetch('kuran/benzer.json')).json(); } catch (e) { BENZER = {}; } } return BENZER; }
  const plainArabic = s => s.replace(/[ً-ٰٟۖ-ۭـۥۦ]/g, '').replace(/[ٱأإآ]/g, 'ا').replace(/ى/g, 'ي');
  // İki ayeti kelime kelime karşılaştır; farklı kelimeleri işaretle
  function diffHTML(a, b) {
    const A = a.split(' '), Bk = b.split(' '), na = A.map(plainArabic), nb = Bk.map(plainArabic);
    const L = Array.from({ length: A.length + 1 }, () => new Array(Bk.length + 1).fill(0));
    for (let i = A.length - 1; i >= 0; i--) for (let j = Bk.length - 1; j >= 0; j--) L[i][j] = na[i] === nb[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const ortakB = new Set(); let i = 0, j = 0;
    while (i < A.length && j < Bk.length) { if (na[i] === nb[j]) { ortakB.add(j); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; }
    return Bk.map((w, k) => ortakB.has(k) ? esc(w) : `<mark class="fark">${esc(w)}</mark>`).join(' ');
  }

  // ---- ezber yoklaması soruları: h:tip:n:a  (s sonraki, o önceki, t tamamla, h hangi sûre, m benzer ayet)
  const truncateText = (s, k = 8) => { const w = s.split(' '); return w.length > k ? w.slice(0, k).join(' ') + ' …' : s; };
  function memorizationPool() {   // ezberlenmiş bütün ayetler
    const l = []; Object.entries(S.ezber || {}).forEach(([n, e]) => { for (let a = 1; a <= e.a; a++) l.push([+n, a]); }); return l;
  }
  function memorizationQuestion(anahtar) {
    const [, tip, n_, a_] = anahtar.split(':'); const n = +n_, a = +a_; const x = SURAH(n); if (!x || !x.ayet[a - 1]) return null;
    const metin_ = x.ayet[a - 1], ref = `${surahName(x)} ${a}`;
    const havuz = memorizationPool().filter(([m, b]) => SURAH(m) && !(m === n && b === a));
    const rastgele = (fn, k) => { const s = new Set(); for (const [m, b] of shuffle(havuz)) { const v = fn(SURAH(m).ayet[b - 1], m, b); if (v) s.add(v); if (s.size >= k) break; } return [...s]; };
    const ayetKutu = s => `<div class="ayet" dir="rtl" lang="ar">${esc(s)}</div>`;
    let soru, dogru, yanlis = [], ust, ses = ayahUrl(`${n}:${a}`), acik = '';
    if (tip === 's' || tip === 'o') {
      const h = tip === 's' ? a + 1 : a - 1; if (!x.ayet[h - 1]) return null;
      soru = tip === 's' ? t('Bu ayetten SONRA hangi ayet gelir?') : t('Bu ayetten ÖNCE hangi ayet gelir?');
      ust = ayetKutu(metin_); dogru = truncateText(x.ayet[h - 1]);
      yanlis = rastgele(s => { const v = truncateText(s); return v !== dogru ? v : null; }, 3);
      ses = ayahUrl(`${n}:${h}`); acik = `${surahName(x)} ${h}`;
    } else if (tip === 't') {
      const w = metin_.split(' '); if (w.length < 4) return null; const k = Math.ceil(w.length / 2);
      soru = t('Ayetin devamı hangisi?'); ust = ayetKutu(w.slice(0, k).join(' ') + ' …'); dogru = truncateText(w.slice(k).join(' '));
      yanlis = rastgele(s => { const v = s.split(' '); if (v.length < 4) return null; const r = truncateText(v.slice(Math.ceil(v.length / 2)).join(' ')); return r !== dogru ? r : null; }, 3);
      acik = ref;
    } else if (tip === 'h') {
      soru = t('Bu ayet hangi sûrededir?'); ust = ayetKutu(metin_); dogru = surahName(x);
      const adlar = unique(havuz.map(([m]) => surahName(SURAH(m))).filter(v => v !== dogru));
      yanlis = shuffle(adlar).slice(0, 3);
      if (yanlis.length < 3) yanlis = yanlis.concat(shuffle((QURAN_INDEX || []).map(y => surahName(y)).filter(v => v !== dogru && !yanlis.includes(v))).slice(0, 3 - yanlis.length));
      acik = ref;
    } else if (tip === 'm') {
      const bz = (BENZER || {})[`${n}:${a}`]; if (!bz) return null;
      const adR = (m, b) => `${surahNumberName(m)} ${b}`;
      soru = t('Benzerlerine dikkat! Bu ayet hangisi?'); ust = ayetKutu(metin_); dogru = ref;
      yanlis = unique(bz.map(([m, b]) => adR(m, b)).filter(v => v !== dogru)).slice(0, 3);
      if (!yanlis.length) return null;
      acik = t('Benzer ayetler: {0}', bz.map(([m, b]) => adR(m, b)).join(', '));
    } else return null;
    if (!dogru || yanlis.length < 1) return null;
    return { anahtar, unit: 'ezber', tip: 'ezber', soru, dogru, secenek: shuffle([dogru, ...yanlis.slice(0, 3)]), ust, ustRenkli: ust, aciklama: esc(acik), exSes: ses };
  }
  // Ezber yoklaması anahtarları: vadesi gelenler + hiç sorulmamışlardan
  // Ayahs the learner struggles with: weak ayahs of the memorisation plan plus the latest reading of each ayah that had mistakes (a re-read replaces the earlier one)
  function struggleList() {
    const out = new Map(), mine = S.ezber || {};
    Object.entries(mine).forEach(([n, e]) => (e.zayif || []).forEach(a => out.set(`${n}:${a}`, { n: +n, a, why: 'zayif' })));
    const seen = new Set();
    (S.okuma || []).slice().reverse().forEach(x => { const k = `${x.n}:${x.a}`; if (seen.has(k)) return; seen.add(k); const e = mine[x.n]; if ((x.j || x.k) && e && x.a <= e.a && !out.has(k)) out.set(k, { n: x.n, a: x.a, why: 'okuma' }); });
    Object.keys(S.srs || {}).forEach(k => { if (!k.startsWith('h:') || !S.srs[k].hata) return; const q = k.split(':'), n = +q[2], a = +q[3], e = mine[n], id = `${n}:${a}`; if (e && a <= e.a && !out.has(id)) out.set(id, { n, a, why: 'test' }); });   // wrong answers in the memorisation test
    return [...out.values()].sort((p, q) => p.n - q.n || p.a - q.a);
  }
  function memorizationKeys(adet = 10, mod = 'karma') {
    const havuz = memorizationPool(); if (!havuz.length) return [];
    const tum = [];
    havuz.forEach(([n, a]) => {
      const e = memoState(n);
      if (a < e.a) tum.push(`h:s:${n}:${a}`);
      if (a > 1) tum.push(`h:o:${n}:${a}`);
      tum.push(`h:t:${n}:${a}`, `h:h:${n}:${a}`);
      if (BENZER && BENZER[`${n}:${a}`]) tum.push(`h:m:${n}:${a}`);
    });
    const zor = new Set(struggleList().map(x => `${x.n}:${x.a}`)), zorlu = k => { const q = k.split(':'); return zor.has(`${q[2]}:${q[3]}`); };
    if (mod === 'zor') return shuffle(tum.filter(zorlu)).slice(0, adet);
    const rest = tum.filter(k => !zorlu(k)), vadeli = rest.filter(k => S.srs[k] && S.srs[k].vade <= nowMs()), yeni = rest.filter(k => !S.srs[k]);
    return shuffle(tum.filter(zorlu)).concat(shuffle(vadeli), shuffle(yeni)).slice(0, adet);   // struggles first, then due, then new
  }
  async function startMemorizationQuiz(mod = 'karma', adet = 10) {
    const nler = Object.keys(S.ezber || {}).map(Number);
    await Promise.all(nler.map(n => loadSurah(n).catch(() => null))); await loadSimilar(); await quranIndex();
    const k = memorizationKeys(adet, mod);
    if (!k.length) return toast(mod === 'zor' ? t('Takıldığın ayet yok. Maşallah!') : t('Önce birkaç ayet ezberle ve "✓ Ezberledim" ile işaretle.'));
    startSession({ tur: 'ezber', kimlik: 'ezber', baslik: t('Ezber yoklaması'), anahtarlar: k, puanli: true });
  }
  // Test hazırla: mode (struggles / mixed) and question count, one start button
  EKRAN.ezberTest = function () {
    const zor = struggleList().length, ayar = Object.assign({ mod: zor ? 'zor' : 'karma', adet: 10 }, S.ayar.ezTest || {}), mod = ayar.mod === 'zor' && zor ? 'zor' : 'karma';
    const secenek = (v, ik, ad, alt, kapali) => `<button class="ez-test-sec ${mod === v ? 'aktif' : ''}" data-ez-mod="${v}" role="radio" aria-checked="${mod === v}" ${kapali ? 'disabled' : ''}><span class="ez-kutu-ik">${ik}</span><span><b>${ad}</b><small>${alt}</small></span><i aria-hidden="true"></i></button>`;
    app.innerHTML = `${pageHeader(t('Test hazırla'))}<main>
      <section class="kart ez-test"><h3>${t('Test modu')}</h3><div role="radiogroup" class="ez-test-sec-liste">
        ${secenek('zor', IKON.tekrar, t('Zorlandıklarım'), zor ? t('{0} ayet: takıldığın yerlerden sorulur.', zor) : t('Takıldığın ayet yok.'), !zor)}
        ${secenek('karma', IKON.test, t('Karma'), t('Takıldıkların önde, tüm ezberlerinden karışık.'), false)}</div>
        <h3>${t('Soru sayısı')}</h3><div class="ez-test-say">${[10, 20, 30].map(k => `<button class="cip ${ayar.adet === k ? 'aktif' : ''}" data-ez-adet="${k}">${k}</button>`).join('')}</div>
        <button class="btn genis" id="ezTestBasla">${t('Testi başlat')}</button></section></main>`;
    const yaz = (k, v) => { S.ayar.ezTest = Object.assign(ayar, { [k]: v }); saveState(); renderScreen(); };
    app.querySelectorAll('[data-ez-mod]').forEach(b => b.onclick = () => yaz('mod', b.dataset.ezMod));
    app.querySelectorAll('[data-ez-adet]').forEach(b => b.onclick = () => yaz('adet', +b.dataset.ezAdet));
    $('#ezTestBasla').onclick = () => startMemorizationQuiz(mod, ayar.adet);
  };
  // Takıldıklarım: surah by surah, tap to work on it; one tap to a test made from them
  EKRAN.ezberTakildi = function () {
    const l = struggleList(), by = {}; l.forEach(x => (by[x.n] = by[x.n] || []).push(x.a));
    app.innerHTML = `${pageHeader(t('Takıldıklarım'))}<main>
      ${l.length ? `<div class="ez-liste">${Object.entries(by).map(([n, a]) => `<button class="ez-satir" data-ez-sure="${n}"><span class="ez-ad"><b>${esc(surahNumberName(+n))}</b><small>${t('{0} ayet', a.length)}: ${a.join(', ')}</small></span><span class="ez-ok" aria-hidden="true">›</span></button>`).join('')}</div>
        <button class="btn genis" data-git="ezberTest">${t('Bunlardan test hazırla')}</button>`
      : `<section class="kart ez-bos"><p>${t('Takıldığın ayet yok. Maşallah!')}</p></section>`}</main>`;
    app.querySelectorAll('[data-ez-sure]').forEach(b => b.onclick = () => { memorizationChain = []; openMemorization(+b.dataset.ezSure, 'tekrar'); });
  };
  // Sayfa başı / sayfa sonu soruları: p:b:sayfa, p:s:sayfa (yalnızca tamamen ezberlenmiş sayfalar)
  function memorizedPages() {
    const l = [];
    for (let p = 1; p <= 604; p++) { const ay = pageAyahs(p); if (ay.length && ay.every(([n, a]) => isMemorized(n, a))) l.push(p); }
    return l;
  }
  function pageQuestion(anahtar) {
    const [, tip, p_] = anahtar.split(':'); const p = +p_;
    const ay = pageAyahs(p); if (!ay.length) return null;
    const [n, a] = tip === 'b' ? ay[0] : ay[ay.length - 1]; const x = SURAH(n); if (!x) return null;
    const dogru = truncateText(x.ayet[a - 1]);
    const digerleri = [p - 2, p - 1, p + 1, p + 2, p + 3].filter(q => q >= 1 && q <= 604 && q !== p).map(q => { const l = pageAyahs(q); const r = tip === 'b' ? l[0] : l[l.length - 1]; return r && SURAH(r[0]) ? truncateText(SURAH(r[0]).ayet[r[1] - 1]) : null; }).filter(v => v && v !== dogru);
    if (!digerleri.length) return null;
    return { anahtar, unit: 'ezber', tip: 'ezber', soru: tip === 'b' ? t('{0}. sayfa hangi ayetle BAŞLAR?', p) : t('{0}. sayfa hangi ayetle BİTER?', p), dogru,
      secenek: shuffle([dogru, ...shuffle(digerleri).slice(0, 3)]), ust: `<p class="sayfa-no">📄 ${p}</p>`, ustRenkli: `<p class="sayfa-no">📄 ${p}</p>`, aciklama: esc(`${surahName(x)} ${a}`), exSes: ayahUrl(`${n}:${a}`) };
  }
  async function startPageQuiz() {
    await Promise.all(Object.keys(S.ezber || {}).map(n => loadSurah(+n).catch(() => null)));
    const sayfalar = memorizedPages();
    if (!sayfalar.length) return toast(t('Tamamını ezberlediğin bir sayfa yok. Sayfa başı soruları için en az bir sayfanın bütün ayetlerini ezberle.'));
    // komşu sayfaların metni de lazım
    const lazim = unique(sayfalar.flatMap(p => [p - 2, p - 1, p + 1, p + 2, p + 3]).filter(q => q >= 1 && q <= 604).flatMap(q => pageAyahs(q).map(r => r[0])));
    await Promise.all(lazim.map(n => loadSurah(n).catch(() => null)));
    const k = shuffle(sayfalar.flatMap(p => [`p:b:${p}`, `p:s:${p}`])).slice(0, 10);
    startSession({ tur: 'sayfa', kimlik: 'sayfa', baslik: t('Sayfa başı / sonu yoklaması'), anahtarlar: k, puanli: true });
  }

  EKRAN.ezber = function () {
    const pl = memorizationPlan(), hd = khatmStatus(), due = hDue(), hedef = S.ayar.ezberHedef || 3;
    // Bugünkü görevler: yeni ders → yakın tekrar → uzak tekrar (sırayla, tek Başla düğmesiyle)
    const gorevler = memoTodayTasks(pl);
    const yeniAd = g => { const e = memoState(g.n), bas = (e ? e.a : 0) + 1, x = SURAH(g.n); if (!x) return t('{0}, {1}. ayetten', esc(surahNumberName(g.n)), bas); const [b1, b2] = memorizationRange(g.n, Math.min(bas, x.ayet.length)); return `${esc(surahNumberName(g.n))} ${b1 === b2 ? b1 : b1 + '–' + b2}. ${b1 === b2 ? t('ayet') : t('ayetler')}${g.oneri ? ' · ' + t('öneri') : ''}`; };
    const yakinlar = gorevler.filter(g => g.tur === 'yakin'), uzaklar = gorevler.filter(g => g.tur === 'uzak'), yeniG = gorevler.find(g => g.mod === 'yeni');
    const chip = g => `<button class="cip ez-gun-sure" data-ez-gun="${g.n}">${esc(surahNumberName(g.n))}</button>`;   // tap a due surah to repeat just that one
    const liste = Object.entries(S.ezber || {}).map(([n, e]) => Object.assign({ n: +n }, e)).sort((a, b) => (a.tam - b.tam) || (b.eklendi - a.eklendi));
    const halka = e => { const top = ayahCount(e.n) || 1, p = e.tam ? 1 : Math.min(1, (e.a || 0) / top), C = 119.4;
      return `<svg class="ez-halka" viewBox="0 0 46 46" aria-hidden="true"><circle cx="23" cy="23" r="19"></circle><circle class="dolu ${e.tam ? 'tam' : ''}" cx="23" cy="23" r="19" stroke-dasharray="${(p * C).toFixed(1)} ${C}" transform="rotate(-90 23 23)"></circle>${e.tam ? '<path class="tik" d="M15 23.5l5.5 5.5L31 18" fill="none"></path>' : p > 0 ? `<text class="yuzde" x="23" y="26.5" text-anchor="middle">${Math.max(1, Math.round(p * 100))}</text>` : ''}</svg>`; };
    const durum = e => { const top = ayahCount(e.n); if (e.zayif && e.zayif.length) return t('{0} zayıf ayet', e.zayif.length); if (e.tam) return (e.vade || 0) <= nowMs() ? t('Tekrar zamanı') : t('Ezberde'); return top ? t('{0}/{1} ayet', e.a || 0, top) : t('{0} ayet', e.a || 0); };
    // Prayer duas live in the same tab: one list with sûres, own progress ring and review state
    const duaList = MZ('dua').M, duaState = x => muezzinStatus(x.id), duaDue = duaList.filter(x => muezzinDue(duaState(x))), duaDone = duaList.filter(x => duaState(x).tam);
    const duaStatus = x => { const d = duaState(x); return d.tam ? (muezzinDue(d) ? t('Tekrar zamanı') : t('Ezberde')) : (d.ilk || d.son ? t('Çalışıyorsun') : t('Başlamadın')); };
    const tab = ['hepsi', 'sure', 'dua'].includes(S.ayar.ezberSekme) ? S.ayar.ezberSekme : 'hepsi';
    const rowSure = e => `<button class="ez-satir" data-ez-sure="${e.n}" data-ez-key="s${e.n}">${halka(e)}<span class="ez-ad"><b>${esc(surahNumberName(e.n))}</b><small>${durum(e)}</small></span><span class="ez-ok" aria-hidden="true">›</span></button>`;
    const rowDua = x => `<button class="ez-satir" data-git="muezzinMetin|${x.id}" data-ez-key="${x.id}">${halka({ n: 0, tam: !!duaState(x).tam, a: 0 })}<span class="ez-ad"><b>${esc(x.ad)}</b><small>${duaStatus(x)}</small></span><span class="ez-ok" aria-hidden="true">›</span></button>`;
    const duaStarted = duaList.filter(x => duaState(x).tam || duaState(x).ilk || duaState(x).son);
    const rows = tab === 'sure' ? liste.map(rowSure) : tab === 'dua' ? duaList.map(rowDua) : [...liste.map(rowSure), ...duaStarted.map(rowDua)];
    const bosKart = tab !== 'dua' && !rows.length, ilkKez = tab === 'hepsi' && !liste.length && !duaStarted.length, zorN = struggleList().length;
    const capN = S.ayar.ezGorevSinir === undefined ? 5 : S.ayar.ezGorevSinir, duaShown = capN ? duaDue.slice(0, Math.max(0, capN - gorevler.length)) : duaDue, restN = (gorevler.kalan || 0) + duaDue.length - duaShown.length;   // the task cap covers dua reviews too
    const duaChips = duaShown.map(x => `<button class="cip" data-git="muezzinMetin|${x.id}">${esc(x.ad)}</button>`).join(' ');
    const tekrarChips = [...yakinlar, ...uzaklar].map(g => chip(g)).join(' ') + (duaChips ? ' ' + duaChips : '');
    const bugunSatir = [yeniG ? [t('Yeni ders'), yeniAd(yeniG)] : null, tekrarChips ? [t('Tekrar'), tekrarChips] : null].filter(Boolean);
    const dkBugun = (yeniG ? 8 : 0) + (yakinlar.length + uzaklar.length + duaShown.length) * 3;
    const arac = (id, ik, ad, alt, git) => `<button class="ez-kutu" ${id ? `id="${id}"` : `data-git="${git}"`}><span class="ez-kutu-ik">${ik}</span><b>${ad}</b>${alt ? `<small>${alt}</small>` : ''}</button>`;
    const simdiMetin = yeniG ? yeniAd(yeniG) : (yakinlar[0] || uzaklar[0]) ? t('Tekrar: {0}', esc(surahNumberName((yakinlar[0] || uzaklar[0]).n))) : '';
    app.innerHTML = `${pageHeader(t('Ezber'), !isRootScreen())}<main>
      ${ilkKez ? '' : `<section class="kart ez-bugun">
        <details class="ez-ayar"><summary aria-label="${t('Günlük yeni ders ayarı')}"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg></summary><p class="kucukyazi ez-hedef">${t('Günlük yeni ders:')} ${[1, 3, 5, 10, 999].map(k => `<button class="cip ${hedef === k ? 'aktif' : ''}" data-hedef="${k}">${k === 999 ? t('Hepsi') : t('{0} ayet', k)}</button>`).join(' ')}</p>
        <p class="kucukyazi ez-hedef">${t('Bir seferde en çok görev:')} ${[3, 5, 8, 0].map(k => `<button class="cip ${(S.ayar.ezGorevSinir === undefined ? 5 : S.ayar.ezGorevSinir) === k ? 'aktif' : ''}" data-sinir="${k}">${k ? k : t('Hepsi')}</button>`).join(' ')}</p></details>
        <p class="ez-etiket">${t('Şimdi')}</p>
        ${simdiMetin || tekrarChips ? `${simdiMetin ? `<p class="ez-simdi">${simdiMetin}</p>` : ''}
          ${tekrarChips ? `<p class="ez-sonra"><small>${t('Sonra')}</small> ${tekrarChips}</p>` : ''}
          ${restN ? `<p class="kucukyazi soluk ez-kalan">${t('{0} görev daha var; bitince yine Başla.', restN)}</p>` : ''}
          <button class="btn genis ez-basla" id="ezBasla">${t('Başla · yaklaşık {0} dk', dkBugun)}</button>`
        : `<p class="ez-bos-not">${t('Bugün için ezber planı yok. Aşağıdan bir sûre ya da dua ekle.')}</p>`}
      </section>
      ${zorN ? `<button class="ez-takildi" data-git="ezberTakildi"><span><b>${t('Takıldıklarım')}</b><small>${t('{0} ayet', zorN)}</small></span><span class="ez-ok" aria-hidden="true">›</span></button>` : ''}
      <h2 class="baslik">${t('Ezberlerim')}</h2>
      <label class="ara-kutu ez-ara">${IKON.ara}<span class="gorunmez">${t('Sûre ya da dua ara')}</span><input id="ezAra" type="search" placeholder="${t('Sûre ya da dua ara…')}"></label>
      <div id="ezOneri"></div>
      <div class="ez-sekme" role="tablist">${[['hepsi', t('Hepsi'), liste.length + duaStarted.length], ['sure', t('Sûreler'), liste.length], ['dua', t('Dualar'), duaDone.length + '/' + duaList.length]].map(([k, ad, say]) => `<button role="tab" aria-selected="${tab === k}" class="${tab === k ? 'aktif' : ''}" data-ez-sekme="${k}">${ad} <small>${say}</small></button>`).join('')}</div>`}
      ${bosKart ? `<section class="kart ez-bos"><h3>${IKON.filiz} ${t('İlk sûreni ekle')}</h3><p>${t('Kısa bir sûreyle başla; uygulama her gün ne yapacağını söyler.')}</p>${starterSurahsHTML()}<button class="btn ikincil" data-git="ezberEkle">${IKON.arti} ${t('Başka sûre seç')}</button> <button class="btn ikincil" data-ez-sekme="dua">${IKON.el} ${t('Namaz dualarına bak')}</button></section>`
        : `<div class="ez-liste">${rows.join('')}</div>`}
      ${tab === 'dua' ? `<div class="satir ez-ekle-satir"><button class="btn ikincil" data-git="muezzin">🕌 ${t('Müezzinlik')} · ${(() => { const l = MZ().M; return l.filter(x => muezzinStatus(x.id).tam).length + '/' + l.length; })()}</button></div>` : ''}
      ${!bosKart && tab !== 'dua' ? `<div class="satir ez-ekle-satir"><button class="btn ikincil" data-git="ezberEkle">${IKON.arti} ${t('Sûre ekle')}</button>${tab === 'hepsi' ? `<button class="btn ikincil" data-ez-sekme="dua">${IKON.el} ${t('Dua ekle')}</button>` : ''}</div>` : ''}
      ${ilkKez ? '' : `<h2 class="baslik">${t('Araçlar')}</h2>
      <div class="ez-araclar">
        ${arac('', IKON.test, t('Test hazırla'), due ? t('{0} soru bekliyor', due) : t('kendini yokla'), 'ezberTest')}
        ${arac('', IKON.tekrar, t('Tekrarla'), t('bir sûreyi istediğin kadar'), 'tekrarla')}
        ${arac('', IKON.kuran, t('Sayfa ve hatim'), hd ? (hd.bitti ? t('Hatim bitti') : t('{0}/604 sayfa', hd.h.sayfa)) : t('okuma planı'), 'hatim')}
        ${arac('', IKON.grafik, t('İlerleme'), (S.okuma || []).length ? t('{0} ayet', (S.okuma || []).length) : t('gelişimin'), isChildProfile() ? 'okumaRaporu' : 'ilerleme')}
      </div>
      ${liste.length && !PLAY_BUILD ? `<p class="ortala"><button class="link ez-rapor-link" id="ezRapor">${IKON.paylas} ${t('Ezber raporunu hocana gönder')}</button></p>` : ''}`}
    </main>`;
    bindStarterSurahs(app);
    const eb = $('#ezBasla'); if (eb) eb.onclick = () => {
      const l = gorevler.slice(); if (!l.length) return navigateTo('muezzinMetin', duaDue[0].id);   // only dua reviews are due
      if (l[0].oneri) addMemorization(l[0].n); memorizationChain = l.slice(1); openMemorization(l[0].n, l[0].mod);
    };
    // Search across surahs and duas (Turkish, English or Arabic): filters my list and suggests items not added yet
    const ea = $('#ezAra'); if (ea) ea.oninput = () => quranIndex().then(l => {
      const q = cleanSurahQuery(ea.value.trim()), box = $('#ezOneri'), listEl = app.querySelector('.ez-liste'); if (!box) return;
      const sureHit = x => surahScore(x, q) > 0, duaHit = x => duaScore(x, q) > 0;
      if (listEl) listEl.querySelectorAll('[data-ez-key]').forEach(b => { const k = b.dataset.ezKey, x = k[0] === 's' ? (l || []).find(y => y.n === +k.slice(1)) : duaList.find(y => y.id === k); b.hidden = !!q && !(x && (k[0] === 's' ? sureHit(x) : duaHit(x))); });
      const mine = new Set(Object.keys(S.ezber || {}).map(n => 's' + n));
      const sug = !q ? [] : [...(l || []).filter(x => !mine.has('s' + x.n) && sureHit(x)).sort((a, b) => surahScore(b, q) - surahScore(a, q) || a.n - b.n).slice(0, 6).map(x => `<button class="ez-satir" data-ez-add="s${x.n}"><span class="ez-ad"><b>${esc(surahName(x))}</b><small>${t('{0} ayet', x.a)}</small></span><span class="rozet">➕</span></button>`),
        ...duaList.filter(x => !duaStarted.includes(x) && duaHit(x)).slice(0, 6).map(x => `<button class="ez-satir" data-ez-add="${x.id}"><span class="ez-ad"><b>${esc(t(x.ad))}</b><small>${t('Dua')}</small></span><span class="rozet">➕</span></button>`)];
      box.innerHTML = sug.length ? `<p class="kucukyazi soluk">${t('Listende yok, ekle')}</p>${sug.join('')}` : '';
      box.querySelectorAll('[data-ez-add]').forEach(b => b.onclick = () => { const id = b.dataset.ezAdd; if (id[0] === 's') { const n = +id.slice(1); addMemorization(n); memorizationChain = []; openMemorization(n, 'yeni'); } else navigateTo('muezzinMetin', id); });
    });
    app.querySelectorAll('[data-ez-sekme]').forEach(b => b.onclick = () => { S.ayar.ezberSekme = b.dataset.ezSekme; saveState(); renderScreen(); });
    app.querySelectorAll('[data-ez-sure]').forEach(b => b.onclick = () => { memorizationChain = []; const e = memoState(+b.dataset.ezSure); openMemorization(+b.dataset.ezSure, e && e.tam ? 'tekrar' : 'yeni'); });
    app.querySelectorAll('[data-ez-gun]').forEach(b => b.onclick = () => { memorizationChain = []; openMemorization(+b.dataset.ezGun, 'tekrar'); });
    app.querySelectorAll('[data-sinir]').forEach(b => b.onclick = () => { S.ayar.ezGorevSinir = +b.dataset.sinir; saveState(); renderScreen(); });
    app.querySelectorAll('[data-hedef]').forEach(b => b.onclick = () => { S.ayar.ezberHedef = +b.dataset.hedef; saveState(); renderScreen(); });
    // Ezber raporu: hocaya göndermek için düz metin (paylaş menüsü ya da panoya kopyala)
    const rp = $('#ezRapor'); if (rp) rp.onclick = () => {
      const tarih = d => d ? new Date(d).toLocaleDateString(DIL === 'en' ? 'en-GB' : 'tr-TR') : '-', satir = e => `• ${surahNumberName(e.n)}: ${e.tam ? t('ezberde') : t('{0}/{1} ayet', e.a || 0, ayahCount(e.n) || '?')}${e.son ? ' · ' + t('son çalışma {0}', tarih(e.son)) : ''}${e.tam && e.vade ? ' · ' + t('sonraki tekrar {0}', tarih(e.vade)) : ''}${e.zayif && e.zayif.length ? ' · ' + t('zayıf ayet: {0}', e.zayif.join(', ')) : ''}`;
      const m = [`${t('Kur\'an Yolum · Ezber raporu')} · ${tarih(nowMs())}`, AKTIF().ad ? AKTIF().ad : '', t('Ezber: {0} sûre ({1} tamam)', liste.length, liste.filter(e => e.tam).length), S.seri.gun ? t('Seri: {0} gün', S.seri.gun) : '', '', ...liste.map(satir)].filter((x, i) => x || i > 3).join('\n');
      if (navigator.share) navigator.share({ title: t('Ezber raporu'), text: m }).catch(() => { }); else if (navigator.clipboard) navigator.clipboard.writeText(m).then(() => toast(t('Kopyalandı'))).catch(() => { });
      window.__ezberRapor = m;
    };
    // Yeni dersin ayet aralığı sûre verisiyle hesaplanır: yüklü değilse yükle ve yenile
    if (yeniG && !SURAH(yeniG.n)) loadSurah(yeniG.n).then(() => { if (screenStack[screenStack.length - 1][0] === 'ezber') renderScreen(); }).catch(() => { });
  };

  // ------------------------------------------------------------ Tekrarla: bir sûreyi istediğin kadar tekrarla (ezber oynatıcısı)
  // Ayarlar S.ayar.tk'da: tekrar, bekle (sn), hiz, oto (bitince başa dön), kaydir, ses, latin, meal, basamak (1 → 1-2 → 1-2-3), boy, gizle ('hepsi' | 'yari')
  const REPEAT_DEFAULTS = { tekrar: 5, bekle: 1, pay: 0, hiz: 1, oto: false, kaydir: true, ses: true, latin: true, meal: false, basamak: false, yon: 'ileri', boy: 1, gizle: 'hepsi' };
  const REPEAT_COUNTS = [1, 2, 3, 5, 7, 10, 15, 20, 30, 50, 99], REPEAT_WAITS = [0, 1, 2, 3, 5, 10];
  const repeatSettings = () => Object.assign({}, REPEAT_DEFAULTS, S.ayar.tk || {});
  const writeRepeatSetting = (k, v) => { S.ayar.tk = Object.assign(repeatSettings(), { [k]: v }); saveState(); };
  const repeatSpeedFactor = () => (window.__TECVID_HIZLI ? 50 : 1);   // yalnız testler: beklemeleri kısaltır
  let repeatState = null;   // { n, bas, bit, calma, log }
  const repeatPicker = function () {
    app.innerHTML = `${pageHeader(t('Tekrarla'))}<main>
      <p class="soluk">${t('Bir sûre seç: bütün ayetlerini tekrar sayısı, bekleme ve hızı ayarlayarak dinle, gizleyip okuyarak ezberle.')}</p>
      <label class="ara-kutu">${IKON.ara}<span class="gorunmez">${t('Sûre ara')}</span><input id="tkAra" type="search" placeholder="${t('Sûre ara: İkra, Yâsîn, 36…')}"></label>
      <div id="tkListe"><p class="soluk">${t('Yükleniyor…')}</p></div></main>`;
    quranIndex().then(l => {
      const yer = $('#tkListe'); if (!yer) return;
      if (!l) { yer.innerHTML = `<p class="hata">${t('Sûre listesi açılamadı.')}</p>`; return; }
      const kisa = [1, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114], benim = Object.keys(S.ezber || {}).map(Number);
      const sira = unique([...benim, ...kisa, ...l.map(x => x.n)]);
      const satir = n => { const x = l.find(y => y.n === n); if (!x) return ''; const e = memoState(n);
        return `<button class="tk-sure-satir" data-tk-sure="${n}" data-ara="${esc(surahSearchText(x))}" data-n="${n}"><span class="no">${n}</span><b>${esc(surahName(x))}</b><small>${t('{0} ayet', x.a)}</small><span class="tam">${e && e.tam ? '✓' : ''}</span></button>`; };
      yer.innerHTML = sira.map(satir).join('');
      yer.querySelectorAll('[data-tk-sure]').forEach(b => b.onclick = () => navigateTo('tekrarla', +b.dataset.tkSure));
      $('#tkAra').oninput = e => { const raw = e.target.value.trim(), ok = new Set(raw ? rankSurahs(l, raw).map(x => String(x.n)) : []), sirali = raw ? [...ok] : sira.map(String);
        yer.querySelectorAll('[data-ara]').forEach(b => { b.hidden = !!raw && !ok.has(b.dataset.n); }); sirali.forEach(n => { const b = yer.querySelector(`[data-n="${n}"]`); if (b) yer.appendChild(b); }); };
    });
  };
  EKRAN.tekrarla = function (n, bas, bit) {
    if (n === undefined) return repeatPicker();   // no surah given: show the surah list
    n = +n; const x = SURAH(n);
    if (!x) {
      app.innerHTML = `${pageHeader(esc(surahNumberName(n)))}<main><p class="soluk">${t('Yükleniyor…')}</p></main>`;
      loadSurah(n).then(() => { const ek = screenStack[screenStack.length - 1]; if (ek[0] === 'tekrarla' && +ek[1][0] === n) renderScreen(); }).catch(() => surahLoadFailed('tekrarla', n));
      return;
    }
    if (LIVE) stopLive(true);
    if (repeatState && repeatState.calma) { repeatState.calma.iptal = true; stopAudio(); }
    const top = x.ayet.length, o0 = repeatSettings();
    if (o0.meal && !selectedMeals().every(k => mealData(k, n))) {   // meal açıksa önce yüklenir
      app.innerHTML = `${pageHeader(esc(surahNumberName(n)))}<main><p class="soluk">${t('Yükleniyor…')}</p></main>`;
      Promise.all(selectedMeals().map(k => loadMealSource(k, n))).then(() => { const ek = screenStack[screenStack.length - 1]; if (ek[0] === 'tekrarla' && +ek[1][0] === n) renderScreen(); }).catch(() => { writeRepeatSetting('meal', false); toast(t('Meal açılamadı.')); renderScreen(); });
      return;
    }
    const eski = repeatState && repeatState.n === n ? repeatState : null;
    bas = Math.min(top, Math.max(1, +bas || (eski ? eski.bas : 1))); bit = Math.min(top, Math.max(bas, +bit || (eski ? eski.bit : top)));
    repeatState = { n, bas, bit, calma: null, log: [] };
    const OKU = (window.OKUNUS || {})[DIL === 'en' ? 'en' : 'tr'] || {}, okunusVar = !!OKU[`${n}:1`], e = memoState(n);
    const ayetHTML = a => {
      const r = `${n}:${a}`; let ofs = 0;
      const kel = x.ayet[a - 1].split(' ').map((w, wi) => { const ic = pauseLight(wordHTML(r, w, ofs)); ofs += w.length + 1; return `<span class="kelime" data-ses="${wordUrl(r, wi + 1)}">${ic}</span>`; }).join(' ');
      const meal = selectedMeals().map(k => [k, (mealData(k, n) || [])[a - 1]]).filter(z => z[1]);
      return `<div class="ez-ayet tk-ayet ${a < bas || a > bit ? 'tk-disari' : ''}" id="ayet-${a}" data-a="${a}"><div class="ayet" dir="rtl" lang="ar">${kel} <span class="ayet-no ayet-no-ses" role="button" tabindex="0" data-ses="${ayahUrl(r)}" data-yedek="${ayahUrl(r, RECITERS[0].klasor)}" aria-label="${t('Ayeti dinle')}">﴿${a.toLocaleString('ar-EG')}﴾</span></div>${OKU[r] ? `<p class="okunus">${esc(OKU[r])}</p>` : ''}${meal.map(([k, m]) => `<p class="ko-meal">${esc(m)}${meal.length > 1 ? ` <small class="soluk">· ${esc(k.ad)}</small>` : ''}</p>`).join('')}<div class="rapor-kutu" id="rapor-${a}" hidden></div></div>`;
    };
    const besmele = n !== 1 && n !== 9 ? `<div class="besmele" dir="rtl" lang="ar">${esc(trBasmala() || window.BESMELE || '')}</div>` : '';
    const sayac = (id, deger) => `<b id="${id}">${deger}</b>`;
    const onay = (id, ad, acik) => `<label class="tk-onay"><input type="checkbox" id="${id}" ${acik ? 'checked' : ''}><span>${ad}</span></label>`;
    app.innerHTML = `${pageHeader(esc(surahNumberName(n)))}<main class="ez-ekran tk-ekran ${readingThemeClass()}">
      <details class="kart tk-ust" id="tkAyarKutu"><summary><b>⚙️ ${t('Ayarlar')}</b> <span class="soluk kucukyazi">${bas}–${bit}. ${t('ayet')}</span></summary>
        <div class="tk-satir tk-aralik"><span>${t('Ayetler')}</span><input id="tkBas" type="number" inputmode="numeric" min="1" max="${top}" value="${bas}" aria-label="${t('İlk ayet')}"><span>–</span><input id="tkBit" type="number" inputmode="numeric" min="1" max="${top}" value="${bit}" aria-label="${t('Son ayet')}"><span class="soluk">/ ${top}</span><button class="cip ${bas === 1 && bit === top ? 'aktif' : ''}" id="tkHepsi">${t('Hepsi')}</button></div>
        <div class="tk-secenek">
          ${okunusVar ? onay('tkLatin', t('Okunuş'), o0.latin) : ''}${onay('tkMeal', t('Meal'), o0.meal)}${onay('tkSes', t('Ses açık'), o0.ses)}${onay('tkBasamak', t('Basamak yöntemi'), o0.basamak)}${onay('tkGeri', t('Sondan başa'), o0.yon === 'geri')}
          ${onay('tkOto', t('Oto tekrar'), o0.oto)}${onay('tkKaydir', t('Oto kaydır'), o0.kaydir)}${onay('tkEzber', t('Ezberlendi'), !!(e && e.tam))}
        </div>
        <div class="tk-satir"><span>${t('Okuma hızı')}</span>${[0.75, 1, 1.25, 1.5].map(h => `<button class="cip ${o0.hiz === h ? 'aktif' : ''}" data-tk-hiz="${h}">${h}×</button>`).join('')}<span class="tk-boy"><button class="cip" id="tkKucult" aria-label="${t('Yazıyı küçült')}">A−</button><button class="cip" id="tkBuyut" aria-label="${t('Yazıyı büyüt')}">A+</button></span></div>
        <div class="tk-satir"><span>${t('Sessiz tekrar payı')}</span>${[[0, t('Sabit bekleme')], [1, t('Ayet süresi ×1')], [2, t('×2')], [3, t('×3')]].map(([v, ad]) => `<button class="cip ${o0.pay === v ? 'aktif' : ''}" data-tk-pay="${v}">${ad}</button>`).join('')}</div>
        <div class="tk-satir"><span>${t('Tekrarlar bitince')}</span>${[[false, t('Dursun')], [true, t('Başa dönsün')]].map(([v, ad]) => `<button class="cip ${!!o0.oto === v ? 'aktif' : ''}" data-tk-bitince="${v ? 1 : 0}">${ad}</button>`).join('')}</div>
        <div class="tk-satir"><span>${t('Gizleyerek oku')}</span>${[['hepsi', t('Tamamı')], ['yari', t('Yarısı')]].map(([v, ad]) => `<button class="cip ${o0.gizle === v ? 'aktif' : ''}" data-tk-gizle="${v}">${ad}</button>`).join('')}</div>
        <p class="kucukyazi soluk tk-not" id="tkNot">${t('Basamak yöntemi: önce 1. ayet, sonra 1–2, sonra 1–2–3… her basamak tekrar sayısı kadar. Gizle ve oku: kelimeler gizlenir, okudukça açılır.')}</p>
      </details>
      <div class="tk-hizli">${okunusVar ? `<button class="cip ${o0.latin ? 'aktif' : ''}" id="tkLatinCip">🔤 ${t('Okunuş')}</button>` : ''}<button class="cip ${o0.meal ? 'aktif' : ''}" id="tkMealCip">📖 ${t('Meal')}</button><button class="cip" id="tkAa" data-aa-format aria-label="${t('Yazı ve renk')}">Aa</button><button class="btn kucuk" id="tkGizleOku">${IKON.goz} ${t('Gizle ve oku')}</button><button class="btn kucuk ikincil" id="tkGoster">👁 ${t('Göster')}</button></div>
      <section class="kart ez-kart tk-kart ${o0.latin ? '' : 'tk-latin-kapali'} ${o0.meal ? '' : 'tk-meal-kapali'}" id="tkKart" style="--ar-olcek:${o0.boy}">${besmele}${Array.from({ length: top }, (_, i) => ayetHTML(i + 1)).join('')}</section>
      <div class="canli-bar" id="canliBar" hidden>${liveBarHTML()}</div>
    </main>
    <div class="tk-alt" id="tkAlt"><p class="tk-durum" id="tkDurum">${t('Hazır')}</p>
      <div class="tk-alt-satir">
        <div class="tk-say"><small>${t('Bekleme (sn)')}</small><div><button class="tk-yuv" data-tk-say="bekle-" aria-label="${t('Bekleme azalt')}">−</button>${sayac('tkBekle', o0.bekle)}<button class="tk-yuv" data-tk-say="bekle+" aria-label="${t('Bekleme artır')}">+</button></div></div>
        <button class="btn tk-basla" id="tkBasla">▶ ${t('BAŞLA')}</button>
        <div class="tk-say"><small>${t('Tekrar')}</small><div><button class="tk-yuv" data-tk-say="tekrar-" aria-label="${t('Tekrar azalt')}">−</button>${sayac('tkTekrar', o0.tekrar)}<button class="tk-yuv" data-tk-say="tekrar+" aria-label="${t('Tekrar artır')}">+</button></div></div>
      </div></div>`;
    const kart = $('#tkKart'), durum = m => { const d = $('#tkDurum'); if (d) d.textContent = m; };
    // ---- ayarlar
    const git_ = (b2, b3) => { screenStack[screenStack.length - 1] = ['tekrarla', [n, b2, b3]]; renderScreen(); };
    const aralik = () => { const b2 = Math.min(top, Math.max(1, +$('#tkBas').value || 1)), b3 = Math.min(top, Math.max(b2, +$('#tkBit').value || top)); git_(b2, b3); };
    $('#tkBas').onchange = aralik; $('#tkBit').onchange = aralik; $('#tkHepsi').onclick = () => git_(1, top);
    const onayBagla = (id, f) => { const el = $('#' + id); if (el) el.onchange = () => f(el.checked); };
    onayBagla('tkLatin', v => { writeRepeatSetting('latin', v); kart.classList.toggle('tk-latin-kapali', !v); });
    onayBagla('tkMeal', v => { writeRepeatSetting('meal', v); if (v && !selectedMeals().every(k => mealData(k, n))) renderScreen(); else kart.classList.toggle('tk-meal-kapali', !v); });
    const cipBagla = (cip, kutu) => { const c = $('#' + cip), k = $('#' + kutu); if (c && k) { c.onclick = () => { k.checked = !k.checked; k.dispatchEvent(new Event('change')); c.classList.toggle('aktif', k.checked); }; } };
    $('#tkAa').onclick = () => readingFormatPanel(app.querySelector('main.ez-ekran'));
    cipBagla('tkLatinCip', 'tkLatin'); cipBagla('tkMealCip', 'tkMeal');
    app.querySelectorAll('.ayet-no-ses').forEach(b => b.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); b.click(); } });
    onayBagla('tkSes', v => writeRepeatSetting('ses', v)); onayBagla('tkBasamak', v => writeRepeatSetting('basamak', v)); onayBagla('tkGeri', v => writeRepeatSetting('yon', v ? 'geri' : 'ileri')); onayBagla('tkOto', v => writeRepeatSetting('oto', v)); onayBagla('tkKaydir', v => writeRepeatSetting('kaydir', v));
    onayBagla('tkEzber', v => { if (v) markMemorized(n, top); else { const z = memoState(n); if (z) { z.tam = false; z.a = Math.min(z.a || 0, top - 1); saveState(); } } });
    app.querySelectorAll('[data-tk-hiz]').forEach(b => b.onclick = () => { const h = +b.dataset.tkHiz; writeRepeatSetting('hiz', h); if (ses && repeatState.calma) ses.playbackRate = h; app.querySelectorAll('[data-tk-hiz]').forEach(z => z.classList.toggle('aktif', z === b)); });
    const boyla = d => { const y = Math.min(1.5, Math.max(0.6, +(repeatSettings().boy + d).toFixed(2))); writeRepeatSetting('boy', y); kart.style.setProperty('--ar-olcek', y); };
    $('#tkKucult').onclick = () => boyla(-0.1); $('#tkBuyut').onclick = () => boyla(0.1);
    app.querySelectorAll('[data-tk-pay]').forEach(b => b.onclick = () => { writeRepeatSetting('pay', +b.dataset.tkPay); app.querySelectorAll('[data-tk-pay]').forEach(z => z.classList.toggle('aktif', z === b)); });
    app.querySelectorAll('[data-tk-bitince]').forEach(b => b.onclick = () => { writeRepeatSetting('oto', b.dataset.tkBitince === '1'); const oc = $('#tkOto'); if (oc) oc.checked = b.dataset.tkBitince === '1'; app.querySelectorAll('[data-tk-bitince]').forEach(z => z.classList.toggle('aktif', z === b)); });
    app.querySelectorAll('[data-tk-gizle]').forEach(b => b.onclick = () => { writeRepeatSetting('gizle', b.dataset.tkGizle); app.querySelectorAll('[data-tk-gizle]').forEach(z => z.classList.toggle('aktif', z === b)); });
    app.querySelectorAll('[data-tk-say]').forEach(b => b.onclick = () => {
      const [ad, yon] = [b.dataset.tkSay.slice(0, -1), b.dataset.tkSay.slice(-1) === '+' ? 1 : -1], liste = ad === 'tekrar' ? REPEAT_COUNTS : REPEAT_WAITS, simdiki = repeatSettings()[ad];
      let i = liste.findIndex(v => v >= simdiki); if (i < 0) i = liste.length - 1; if (liste[i] !== simdiki && yon < 0) i++;   // aralarda kalan eski değer
      const v = liste[Math.min(liste.length - 1, Math.max(0, i + yon))]; writeRepeatSetting(ad, v); $(ad === 'tekrar' ? '#tkTekrar' : '#tkBekle').textContent = v;
    });
    // ---- oynatma
    const bekle = (ms, is) => new Promise(coz => { const bit_ = Date.now() + ms / repeatSpeedFactor(), tik = () => (is.iptal || !document.body.contains(kart) || (!is.hold && Date.now() >= bit_)) ? coz() : setTimeout(tik, 40); tik(); });
    const oynat = (a, is) => new Promise(coz => {
      const o = repeatSettings(), words = x.ayet[a - 1].split(' ').length;
      repeatState.log.push(a);
      document.querySelectorAll('.tk-ayet.calan').forEach(y => y.classList.remove('calan'));
      const el = document.getElementById('ayet-' + a); if (el) { el.classList.add('calan'); if (o.kaydir && !window.__TECVID_HIZLI) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      if (!o.ses) return bekle(Math.max(1500, words * 600 / o.hiz), is).then(coz);
      const au = new Audio(audioSource(ayahUrl(`${n}:${a}`))); ses = au; au.playbackRate = o.hiz;
      LockControls.track(au, { title: `${surahNumberName(n)} · ${t('{0}. ayet', a)}`, paused: () => is.hold, pause: () => hold(is, true), play: () => hold(is, false), next: null, prev: null });
      au.onended = () => coz(); au.onerror = () => { is.hata = true; coz(); };
      au.play().catch(() => { if (is.hold) return; is.hata = true; coz(); });
      const izle = () => { if (is.iptal || !document.body.contains(kart)) { au.pause(); coz(); } else if (!au.ended && !au.error) setTimeout(izle, 200); }; izle();
    });
    // Paused from the lock screen or the headset: the big button then goes on from the same place
    const hold = (is, on) => { is.hold = on; if (on) { if (ses) ses.pause(); } else if (ses && !ses.ended) ses.play().catch(() => { }); const b = $('#tkBasla'); if (b && repeatState.calma === is) b.textContent = on ? t('▶ Devam et') : '⏹ ' + t('DURDUR'); LockControls.state(on); };
    const tkDur = () => { if (repeatState.calma) { repeatState.calma.iptal = true; repeatState.calma = null; } stopAudio(); document.querySelectorAll('.tk-ayet.calan').forEach(y => y.classList.remove('calan')); const b = $('#tkBasla'); if (b) { b.textContent = '▶ ' + t('BAŞLA'); b.classList.remove('caliyor'); } };
    async function tkBasla() {
      if (LIVE) await stopLive(true);
      const is = { iptal: false, hata: false, hold: false }; repeatState.calma = is; repeatState.log = [];
      const b = $('#tkBasla'); b.textContent = '⏹ ' + t('DURDUR'); b.classList.add('caliyor');
      const plan = [], ters = repeatSettings().yon === 'geri', aralik_ = (x1, x2) => Array.from({ length: x2 - x1 + 1 }, (_, i) => x1 + i);
      if (repeatSettings().basamak) { if (ters) for (let k = bit; k >= bas; k--) plan.push(aralik_(k, bit)); else for (let k = bas; k <= bit; k++) plan.push(aralik_(bas, k)); }   // sondan başa basamak: son ayet, son iki ayet, …
      else { for (let a = bas; a <= bit; a++) plan.push([a]); if (ters) plan.reverse(); }
      let tur = 0;
      do {
        tur++;
        for (let u = 0; u < plan.length; u++) for (let r = 1; r <= repeatSettings().tekrar; r++) for (const a of plan[u]) {
          if (is.iptal || !document.body.contains(kart)) return tkDur();
          durum(`${t('Tekrar {0}/{1}', r, repeatSettings().tekrar)} · ${t('Ayet {0}', a)}${repeatSettings().basamak ? ' · ' + t('Basamak {0}/{1}', u + 1, plan.length) : ''}${repeatSettings().oto && tur > 1 ? ' · ' + t('Tur {0}', tur) : ''}`);
          const t0_ = Date.now(); await oynat(a, is);
          if (is.hata) { tkDur(); toast(t('Ses çalınamadı. İnternet bağlantını kontrol et.')); durum(t('Hazır')); return; }
          if (is.iptal) return tkDur();
          // Sessiz tekrar payı: pay > 0 ise bekleme, ayetin süresinin pay katıdır (o sürede sen tekrar edersin)
          const pay_ = repeatSettings().pay; if (pay_ > 0) durum(`${t('Sen tekrar et…')} · ${t('Ayet {0}', a)}`);
          await bekle(pay_ > 0 ? Math.max(800, (Date.now() - t0_) * repeatSpeedFactor() * pay_) : repeatSettings().bekle * 1000, is);
        }
      } while (repeatSettings().oto && !is.iptal && document.body.contains(kart));
      tkDur(); durum(t('Bitti. Tekrar başlatabilirsin.'));
    }
    $('#tkBasla').onclick = () => { if (repeatState.calma && repeatState.calma.hold) hold(repeatState.calma, false); else if (repeatState.calma) { tkDur(); durum(t('Durdu')); } else tkBasla(); };
    // ---- gizle ve oku (mikrofon takip motoru)
    $('#tkGizleOku').onclick = async () => {
      if (LIVE) return stopLive();
      if (repeatState.calma) tkDur();
      const alt = $('#tkAlt'); if (alt) alt.hidden = true;
      const yari = repeatSettings().gizle === 'yari';
      await startLive(n, bas, { bit, gizle: yari ? (a, wi) => wi % 2 === 1 : () => true, bitince: C_ => {
        showLiveResult(C_);
        const kapat = $('#canliKapat'), geri = () => { const al = $('#tkAlt'); if (al) al.hidden = false; };
        if (kapat) { const f = kapat.onclick; kapat.onclick = () => { f(); geri(); }; } else geri();
      } });
      if (!LIVE && alt) alt.hidden = false;   // başlatılamadıysa (izin yok vb.) alt çubuk geri gelir
    };
    $('#tkGoster').onclick = () => { if (LIVE) stopLive(true); const al = $('#tkAlt'); if (al) al.hidden = false; renderScreen(); };
  };

  // Hatim takvimi ve sayfa sayfa okuma (Ezber > Diğer)
  EKRAN.hatim = function () {
    const hd = khatmStatus();
    app.innerHTML = `${pageHeader(t('Sayfa ve hatim'))}<main>
      <article class="kart">
        ${hd ? `<h2>${t('📖 Hatim')}</h2><div class="bar"><div class="iyi" style="width:${Math.round(hd.h.sayfa / 604 * 100)}%"></div></div>
          <p>${hd.bitti ? t('Hatmi bitirdin. Allah kabul etsin! 🤲') : t('{0}/604 sayfa · Bugünkü hedef: <b>{1} sayfa</b> · kalan {2} gün', hd.h.sayfa, hd.gunluk, hd.kalanGun)}</p>
          <div class="satir sola">${hd.bitti ? '' : `<button class="btn" data-git="sayfa|${hd.h.sayfa + 1}">${t('Kaldığın yerden oku ({0}. sayfa)', hd.h.sayfa + 1)}</button>`}<button class="btn ikincil" id="hatimYeni">${t('Yeni hatim')}</button></div>`
        : `<h2>${t('📖 Hatim takvimi')}</h2><p>${t('Kur\'an\'ı sayfa sayfa okuyup bitirmek için bir süre seç; her gün kaç sayfa okuman gerektiğini hesaplarım.')}</p>
          <div class="satir sola">${[30, 60, 90, 180].map(g => `<button class="btn ikincil" data-hatim="${g}">${t('{0} gün', g)}</button>`).join('')}</div>`}
      </article>
      <div class="bolumler">
        <button class="bolum" data-git="sayfa|${S.sonSayfa || 1}${quranState().son && quranState().son.n ? '|' + quranState().son.n + ':' + quranState().son.a : ''}"><span class="ikon">📄</span><span class="bad"><small>${t('Mushaf, 604 sayfa · {0}. sayfadan devam', S.sonSayfa || 1)}</small>${t('Sayfa sayfa oku')}</span><span class="rozet">›</span></button>
        <button class="bolum" id="sayfaYoklama"><span class="ikon">🧩</span><span class="bad"><small>${t('Ezberlediğin sayfalardan')}</small>${t('Sayfa başı / sonu yoklaması')}</span><span class="rozet">›</span></button>
      </div></main>`;
    $('#sayfaYoklama').onclick = startPageQuiz;
    app.querySelectorAll('[data-hatim]').forEach(b => b.onclick = () => { S.hatim = { bas: isoToday(), gun: +b.dataset.hatim, sayfa: 0, t: nowMs() }; saveState(); renderScreen(); });
    const hy = $('#hatimYeni'); if (hy) hy.onclick = async () => { if (!(await confirmDialog(t('Yeni hatim başlatılsın mı?'), t('Şimdiki hatim sıfırlanır.'), t('Başlat')))) return; S.hatim = null; saveState(); renderScreen(); };
  };

  EKRAN.ezberEkle = function () {
    app.innerHTML = `${pageHeader(t('Ezbere sûre ekle'))}<main>
      <p class="soluk">${t('Hafızlığa genelde kısa sûrelerden (Nâs\'tan geriye doğru) başlanır.')}</p>
      <label class="ara-kutu">${IKON.ara}<span class="gorunmez">${t('Sûre ya da dua ara')}</span><input id="sureAra" type="search" placeholder="${t('Sûre ya da dua ara…')}"></label>
      <div class="bolumler" id="ekleListe" style="margin-top:10px"><p class="soluk">${t('Yükleniyor…')}</p></div></main>`;
    quranIndex().then(l => {
      const yer = $('#ekleListe'); if (!yer || !l) return;
      const duas = MZ('dua').M;
      const surahRowHTML = x => `<button class="bolum" data-ekle="s${x.n}" data-n="s${x.n}"><span class="ikon" style="font-size:.8rem;width:28px;color:var(--soluk)">${x.n}</span><span class="bad"><small>${t('{0} ayet', x.a)}</small>${esc(surahName(x))}</span>${memoState(x.n) ? `<span class="rozet ok">${t('listede')}</span>` : '<span class="rozet">➕</span>'}</button>`;
      const duaRowHTML = x => `<button class="bolum" data-ekle="${x.id}" data-n="${x.id}"><span class="ikon">${x.ikon}</span><span class="bad"><small>${t('Dua')}</small>${esc(t(x.ad))}</span>${muezzinStatus(x.id).tam ? `<span class="rozet ok">${t('listede')}</span>` : '<span class="rozet">➕</span>'}</button>`;
      const all = [...l.slice().reverse().map(x => ({ id: 's' + x.n, html: surahRowHTML(x) })), ...duas.map(x => ({ id: x.id, html: duaRowHTML(x) }))];
      const draw = raw => {
        const q = cleanSurahQuery(raw);
        const hits = !q ? all : [...rankSurahs(l, raw).map(x => ({ id: 's' + x.n, html: surahRowHTML(x) })), ...duas.map(x => [duaScore(x, q), x]).filter(a => a[0] > 0).sort((a, b) => b[0] - a[0]).map(a => ({ id: a[1].id, html: duaRowHTML(a[1]) }))];
        yer.innerHTML = hits.length ? hits.map(h => h.html).join('') : `<p class="soluk">${t('Sonuç yok')}</p>`;
        yer.querySelectorAll('[data-ekle]').forEach(b => b.onclick = () => { const id = b.dataset.ekle;
          if (id[0] === 's') { const n = +id.slice(1); addMemorization(n); screenStack.pop(); memorizationChain = []; openMemorization(n, 'yeni'); } else navigateTo('muezzinMetin', id); });
      };
      draw('');
      $('#sureAra').oninput = e => draw(e.target.value.trim());
    });
  };
