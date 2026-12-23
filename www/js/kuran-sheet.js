/* Kur'an Yolum — okuma sayfası alt kartı: kelimeye dokununca kelime kartı, ayet numarasına dokununca ayet kartı (meal, dinle, yer imi, not) */
/* Dosyalar sırayla yüklenir, aynı genel kapsamı paylaşır. kuran.js içindeki sayfa ekranı readerSheet() çağırır. */
'use strict';
let READER_SHEET = null;   // { el, close }
function closeReaderSheet() { if (READER_SHEET) { const s = READER_SHEET; READER_SHEET = null; s.el.remove(); document.removeEventListener('keydown', s.onKey); if (s.played) stopAudio(); } }   // audio started from the sheet stops when it is closed
// Word with the tecvid colours forced on (the sheet always shows them, whatever the page setting is)
function sheetWordHTML(r, word, offset) { const old = S.ayar.renkli; S.ayar.renkli = true; try { return pauseLight(wordHTML(r, word, offset)); } finally { S.ayar.renkli = old; } }
// o: { n, a, w (1-based word index, 0 = ayah only), ay (ayahs of this page), p (page), takip, stopListening, onRead(n, a, p), onBookmark(n, a, color) }
function readerSheet(o) {
  closeReaderSheet();
  const cur = { n: o.n, a: o.a, w: o.w || 0 };
  const el = document.createElement('div'); el.className = 'ko-sheet-arka'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  document.body.appendChild(el);
  const onKey = e => { if (e.key === 'Escape') closeReaderSheet(); };
  document.addEventListener('keydown', onKey);
  READER_SHEET = { el, onKey, played: false };
  const playFromSheet = (...args) => { if (READER_SHEET && READER_SHEET.el === el) READER_SHEET.played = true; cal(...args); };
  el.addEventListener('click', e => { if (e.target === el) closeReaderSheet(); });
  const draw = () => {
    const OKU = (window.OKUNUS || {})[DIL === 'en' ? 'en' : 'tr'] || {};
    const { n, a, w } = cur, x = SURAH(n); if (!x) return closeReaderSheet();
    const lang = DIL === 'en' ? 'en' : 'tr', r = `${n}:${a}`, words = x.ayet[a - 1].split(' '), idx = o.ay.findIndex(([nn, aa]) => nn === n && aa === a), im = findBookmark(n, a);
    const offs = []; let acc = 0; words.forEach(k => { offs.push(acc); acc += k.length + 1; });
    const ayahHtml = words.map((k, i) => `<span class="kelime rs-k ${i + 1 === w ? 'rs-secili' : ''}" data-rs-w="${i + 1}" role="button" tabindex="0">${sheetWordHTML(r, k, offs[i])}</span>`).join(' ');
    let kelime = '';
    if (w) {
      const colored = sheetWordHTML(r, words[w - 1], offs[w - 1]);
      const kinds = [...new Set([...colored.matchAll(/tc-(\w+)/g)].map(m => m[1]))].map(k => LEGEND.find(l => l[0] === k)).filter(Boolean);
      const trWords = OKU[r] ? OKU[r].split(' ') : [], handWord = trWords.length === words.length ? trWords[w - 1] : '', trWord = handWord || (isChildProfile() ? '' : latinOfSingleWord(words[w - 1], lang));   // hand-written reading where it exists; the generated draft is for adults only
      kelime = `<section class="rs-kelime"><p class="ar rs-kelime-ar" dir="rtl" lang="ar">${colored}</p>
        ${trWord ? `<p class="rs-okunus">${esc(trWord)}${handWord ? '' : ` <small class="rs-taslak">${t('taslak')}</small>`}</p>` : ''}
        <p class="rs-anlam" id="rsAnlam" hidden></p>
        <div class="rs-satir"><button class="btn" data-rs="kelimeCal">▶ ${t('Kelimeyi dinle')}</button><button class="btn ikincil" data-rs="ayetCal">▶ ${t('Ayeti dinle')}</button></div>
        ${kinds.length ? `<p class="rs-etiket">${t('Bu kelimedeki tecvid')}</p><div class="lejant">${kinds.map(([k, ad]) => `<span class="tc-${k}"><i></i><b style="color:var(--metin);font-weight:500">${esc(ad)}</b></span>`).join('')}</div>` : ''}
        <div class="rs-satir"><button class="cip" data-rs="ara">🔎 ${t('Kelimeyi ayetlerde göster')}</button></div></section>`;
    }
    el.innerHTML = `<div class="ko-sheet kart">
      <div class="rs-bas"><b>${esc(surahNumberName(n))} · ${t('{0}. ayet', a)}</b>
        <span class="rs-gez"><button data-rs="onceki" ${idx <= 0 ? 'disabled' : ''} aria-label="${t('Önceki ayet')}">‹</button><button data-rs="sonraki" ${idx < 0 || idx >= o.ay.length - 1 ? 'disabled' : ''} aria-label="${t('Sonraki ayet')}">›</button></span>
        <button class="rs-kapat" data-rs="kapat" aria-label="${t('Kapat')}">✕</button></div>
      <div class="rs-icerik">${kelime}
        <div class="ayet rs-ayet" dir="rtl" lang="ar">${ayahHtml}</div>
        ${(() => { const lt = OKU[r] || (isChildProfile() ? '' : latinOfAyah(x.ayet[a - 1], lang).text); return lt ? `<p class="rs-okunus-ayet">${esc(lt)}</p>${OKU[r] ? '' : `<p class="rs-taslak-not">${t('Taslak okunuş: yaklaşık yazımdır, doğrusunu kâriden dinle.')}</p>`}` : ''; })()}
        <div class="rs-meal" id="rsMeal"><p class="soluk">${t('Yükleniyor…')}</p></div>
        <div class="rs-eylem">
          <button class="ana" data-km="bdinle">▶ ${t('Buradan dinle')}</button><button class="ana" data-km="beko">🗣️ ${t('Buradan tekrarla')}</button>
          <button data-km="takip">🎙️ ${t('Sen oku')}</button><button data-km="okudum">✓ ${t('Bu ayeti okudum')}</button>
          <button data-km="not">${IKON.not} ${t('Not')}</button></div>
        ${(() => {
          const seen = new Set(), rules = ayahRules(r).l.filter(x => x.k !== 's' && !seen.has(x.ad) && seen.add(x.ad));
          return `<details class="rs-tecvid"><summary>🎨 ${t('Bu ayetin tecvidi')}${rules.length ? ` (${rules.length})` : ''}</summary>
            ${rules.length ? `<ul class="rs-tecvid-liste">${rules.map(x => `<li><b class="tc-${x.k}">● ${esc(x.ad)}</b>${x.ack ? `<small>${esc(x.ack)}</small>` : ''}</li>`).join('')}</ul>` : `<p class="soluk kucukyazi">${t('Bu ayette belirgin bir tecvid kuralı yok.')}</p>`}
            <p class="rs-diger"><button class="link" data-km="tecvid">${t('Tecvidini çalış')} ›</button><button class="link" data-km="ayet">${t('Tam ekran ayet')} ›</button></p></details>`;
        })()}
        <p class="kucukyazi soluk" style="margin:8px 0 4px">${t('Yer imi')}</p>
        <div class="ko-menu-renk">${READER_COLORS.map(rk => `<button class="ko-renk ko-im-${rk} ${im && im.renk === rk ? 'aktif' : ''}" data-km-renk="${rk}" aria-label="${t('Yer imi')} ${rk}"></button>`).join('')}${im ? `<button data-km="imsil">${t('Kaldır')}</button>` : ''}</div>
      </div></div>`;
    const go = d => { const q = o.ay[idx + d]; if (q) { cur.n = q[0]; cur.a = q[1]; cur.w = 0; draw(); } };
    el.querySelectorAll('[data-rs]').forEach(b => b.onclick = () => {
      const k = b.dataset.rs;
      if (k === 'kapat') closeReaderSheet();
      else if (k === 'onceki') go(-1); else if (k === 'sonraki') go(1);
      else if (k === 'kelimeCal') playFromSheet(wordUrl(r, w), b);
      else if (k === 'ayetCal') playFromSheet(ayahUrl(r), b, ayahUrl(r, RECITERS[0].klasor));
      else if (k === 'ara') { SEARCH_CONFIG.sorgu = searchArabic(words[w - 1]); SEARCH_CONFIG.goster = 40; closeReaderSheet(); navigateTo('ayetAra'); }
    });
    el.querySelectorAll('[data-rs-w]').forEach(b => { const sec = () => { cur.w = +b.dataset.rsW; draw(); }; b.onclick = sec; b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sec(); } }; });
    const k0 = quranState();
    el.querySelector('[data-km="okudum"]').onclick = () => { closeReaderSheet(); o.onRead(n, a); };
    el.querySelector('[data-km="ayet"]').onclick = () => { closeReaderSheet(); o.openAyah(n, a); };
    el.querySelector('[data-km="tecvid"]').onclick = () => { closeReaderSheet(); navigateTo('sureTecvid', n, a); };
    el.querySelector('[data-km="not"]').onclick = () => { closeReaderSheet(); noteDialog('ayet', r); };
    el.querySelector('[data-km="bdinle"]').onclick = () => { closeReaderSheet(); o.buradan(n, a, false); };
    el.querySelector('[data-km="beko"]').onclick = () => { closeReaderSheet(); o.buradan(n, a, true); };
    el.querySelector('[data-km="takip"]').onclick = () => { closeReaderSheet(); o.takip(n, a); };
    el.querySelectorAll('[data-km-renk]').forEach(b => b.onclick = () => { const rk = b.dataset.kmRenk; k0.imler = k0.imler.filter(y => !(y.n === n && y.a === a)); k0.imler.push({ n, a, renk: rk, t: nowMs() }); saveState(); o.onBookmark(n, a, rk); toast(t('Yer imi eklendi: {0} {1}', surahNumberName(n), a)); draw(); });
    const sil = el.querySelector('[data-km="imsil"]'); if (sil) sil.onclick = () => { k0.imler = k0.imler.filter(y => !(y.n === n && y.a === a)); saveState(); o.onBookmark(n, a, null); toast(t('Yer imi kaldırıldı')); draw(); };
    // Meal of the ayah (selected meals) and, when a word-by-word source exists, the word's own meaning
    const still = () => READER_SHEET && READER_SHEET.el === el && cur.n === n && cur.a === a && cur.w === w;
    Promise.all(selectedMeals().map(async k => [k, ((await loadMealSource(k, n)) || [])[a - 1] || ''])).then(ml => { const y = el.querySelector('#rsMeal'); if (y && still()) y.innerHTML = ml.map(([k, m]) => `<p class="rs-meal-m">${esc(m)}</p><p class="kucukyazi soluk">${esc(k.ad)}</p>`).join(''); }).catch(() => { const y = el.querySelector('#rsMeal'); if (y && still()) y.innerHTML = `<p class="soluk">${t('Meal açılamadı.')}</p>`; });
    if (w && WORD_MEAL_SOURCES.length) loadWordMeal(n).then(d => { const an = (d[a - 1] || [])[w - 1], y = el.querySelector('#rsAnlam'); if (an && y && still()) { y.textContent = an; y.hidden = false; } });
  };
  draw();
  return el;
}
  // Quick reciter change while listening: last used ones on top, then all by style. done(true) = another one was chosen, done(false) = closed
  function reciterSheet(done) {
    const now = currentReciter(), recent = (S.ayar.recentReciters || []).map(id => RECITERS.find(k => k.id === id)).filter(k => k && k !== now).slice(0, 3);
    const row = (k, style) => `<button class="reciter-row ${k === now ? 'aktif' : ''}" data-reciter="${k.id}" ${k === now ? 'aria-current="true"' : ''}><span>${esc(k.ad)}${style ? `<small class="soluk">${esc(k.tur)}</small>` : ''}</span>${k === now ? '<span aria-hidden="true">✓</span>' : ''}</button>`;
    const group = (title, l, style) => l.length ? `<p class="kucukyazi soluk ko-menu-et">${esc(title)}</p>${l.map(k => row(k, style)).join('')}` : '';
    const d = document.createElement('div'); d.className = 'modal-arka reciter-sheet';
    d.innerHTML = `<div class="modal kart" role="dialog" aria-modal="true" aria-label="${t('Kâri değiştir')}"><div class="reciter-head"><h2>${t('Kâri değiştir')}</h2><button class="offline-close" data-close aria-label="${t('Kapat')}">✕</button></div>
      <div class="reciter-list">${group(t('Son dinlediklerin'), recent, true)}${unique(RECITERS.map(k => k.tur)).map(tur => group(tur, RECITERS.filter(k => k.tur === tur))).join('')}</div></div>`;
    document.body.appendChild(d);
    const close = picked => { d.remove(); document.removeEventListener('keydown', esc_); done(picked); }, esc_ = e => { if (e.key === 'Escape') close(false); };
    document.addEventListener('keydown', esc_);
    d.onclick = e => {
      if (e.target === d || e.target.closest('[data-close]')) return close(false);
      const b = e.target.closest('[data-reciter]'); if (!b) return; if (b.dataset.reciter === now.id) return close(false);
      S.ayar.recentReciters = [now.id, ...(S.ayar.recentReciters || []).filter(x => x !== now.id && x !== b.dataset.reciter)].slice(0, 3); S.ayar.kari = b.dataset.reciter; saveState(); close(true);
    };
    if (!recent.length) { const a = d.querySelector('.reciter-row.aktif'); if (a) a.scrollIntoView({ block: 'center' }); }
    d.querySelector('[data-close]').focus();
  }
