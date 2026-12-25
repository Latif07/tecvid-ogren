/* Kur'an Yolum — Elif-Ba alıştırmaları (sessiz): harfi tanı, adı bul, eşleştir. Yalnız ders metnindeki harf ve adları kullanır. */
/* app.js bölündü: bu dosyalar sırayla yüklenir, aynı genel kapsamı paylaşır (bkz. TODO.md). */
'use strict';
// Kayıt: S.eb = { k: { '<harf>': { d: doğru, y: yanlış } }, t: son çalışma zamanı }
// Görsel olarak birbirine benzeyen harf grupları (yanlış şıklar önce aynı gruptan seçilir)
const ALPHABET_SIMILAR = ['ب ت ث ن ي', 'ج ح خ', 'د ذ', 'ر ز', 'س ش', 'ص ض', 'ط ظ', 'ع غ', 'ف ق', 'ك ل'];
const EBA = { mod: null, sorular: [], i: 0, dogru: 0, cevap: null, es: null };
const alphabetLetters = () => (window.TC.HARFLER || []).filter(h => h[0] !== 'لا');   // 28 harf (lamelif ayrıca sayılır)
const alphabetRecord = h => { S.eb = S.eb || { k: {}, t: 0 }; return S.eb.k[h] = S.eb.k[h] || { d: 0, y: 0 }; };
const alphabetLearned = h => { const k = (S.eb && S.eb.k[h]) || { d: 0, y: 0 }; return k.d >= 3 && k.d >= 2 * k.y; };
function alphabetProcess(h, dogru) { const k = alphabetRecord(h); if (dogru) k.d++; else k.y++; S.eb.t = nowMs(); saveState(); }
// Çalışılacak harfleri seç: yanlış yapılan ve az görülenler önce
function alphabetPool(n, only) {
  const L = alphabetLetters().filter(only || (() => true)).map(h => { const k = (S.eb && S.eb.k[h[0]]) || { d: 0, y: 0 }; return { h, puan: k.y * 3 - Math.min(k.d, 4) + Math.random() * 2 }; });
  return L.sort((a, b) => b.puan - a.puan).slice(0, n).map(x => x.h).sort(() => Math.random() - 0.5);
}
function alphabetWrong(hedef, adet, anahtar) {   // anahtar: 0 harf, 1 ad
  const tum = alphabetLetters(), grup = (ALPHABET_SIMILAR.find(g => g.split(' ').includes(hedef[0])) || '').split(' ');
  const once = tum.filter(h => h[0] !== hedef[0] && grup.includes(h[0])), diger = tum.filter(h => h[0] !== hedef[0] && !grup.includes(h[0]));
  const rnd = a => a.slice().sort(() => Math.random() - 0.5);
  return [...rnd(once), ...rnd(diger)].slice(0, adet);
}
const hasLetterRecording = h => !!window.HarfSes && HarfSes.hasSound('h:' + h[0]);
const listenAvailable = () => alphabetLetters().some(hasLetterRecording);   // the listening drill only asks letters that have one
function makeAlphabetQuestion(mod) {
  return alphabetPool(10, mod === 'ses' ? hasLetterRecording : null).map(h => {
    const yan = alphabetWrong(h, 3), sec = [h, ...yan].sort(() => Math.random() - 0.5);
    return { h: h[0], ad: h[1], secenek: sec.map(x => x[mod === 'tani' ? 1 : 0]), dogru: h[mod === 'tani' ? 1 : 0] };
  });
}
EKRAN.ebAlistirma = function (mod) {
  const toplam = alphabetLetters().length, ogren = alphabetLetters().filter(h => alphabetLearned(h[0])).length;
  if (!mod) {
    EBA.mod = null;
    app.innerHTML = `${pageHeader(t('Elif-Ba alıştırmaları'))}<main>
      <section class="kart eb-ozet"><h2>${IKON.filiz} ${t('Harfleri pekiştir')}</h2><p class="soluk">${t('Sessiz alıştırmalar. Yanlış yaptığın harfler daha sık gelir.')}</p>
        <div class="bar"><div class="iyi" style="width:${Math.round(ogren / toplam * 100)}%"></div></div><small class="soluk">${t('{0}/{1} harf öğrenildi', ogren, toplam)}</small></section>
      <div class="bolumler">
        <button class="bolum" data-git="ebAlistirma|tani"><span class="ikon ar">ب</span><span class="bad"><small>${t('Harfi gör, adını seç')}</small>${t('Harfi tanı')}</span><span class="rozet">›</span></button>
        <button class="bolum" data-git="ebAlistirma|ad"><span class="ikon">Aa</span><span class="bad"><small>${t('Adı gör, harfi seç')}</small>${t('Adı bul')}</span><span class="rozet">›</span></button>
        ${listenAvailable() ? `<button class="bolum" data-git="ebAlistirma|ses"><span class="ikon">🔊</span><span class="bad"><small>${t('Sesi dinle, harfi seç')}</small>${t('Sesi tanı')}</span><span class="rozet">›</span></button>` : ''}
        <button class="bolum" data-git="ebAlistirma|esles"><span class="ikon">🔗</span><span class="bad"><small>${t('Harfleri adlarıyla eşleştir')}</small>${t('Eşleştir')}</span><span class="rozet">›</span></button>
      </div>
      <div class="eb-harf-izgara">${alphabetLetters().map(([h, ad]) => `<span class="eb-harf ${alphabetLearned(h) ? 'tamam' : ''}" title="${esc(ad)}"><b class="ar">${h}</b></span>`).join('')}</div>
      <p class="soluk kucukyazi">${t('Yeşil harfler öğrenildi (3 doğru, hata azsa).')}${TEST_SURUM ? ' ' + t('Harf adları ders metninden alınmıştır; hoca onayı bekliyor.') : ''}</p></main>`;
    return;
  }
  if (EBA.mod !== mod) { Object.assign(EBA, { mod, i: 0, dogru: 0, cevap: null, es: null, sorular: mod === 'esles' ? [0, 1, 2] : makeAlphabetQuestion(mod) }); if (mod === 'esles') alphabetMatchType(); }
  const bitti = EBA.i >= EBA.sorular.length;
  if (bitti) {
    const hedefSay = mod === 'esles' ? EBA.sorular.length * 5 : EBA.sorular.length;
    app.innerHTML = `${pageHeader(t('Elif-Ba alıştırmaları'))}<main><section class="kart eb-bitti"><h2>${t('Bitti!')}</h2><p>${t('{0}/{1} doğru', EBA.dogru, hedefSay)}</p>
      <div class="satir sola"><button class="btn" id="ebTekrar">${t('Tekrar')}</button><button class="btn ikincil" data-git="ebAlistirma">${t('Alıştırma listesi')}</button></div></section></main>`;
    $('#ebTekrar').onclick = () => { EBA.mod = null; renderScreen(); };
    return;
  }
  if (mod === 'esles') return renderAlphabetMatch();
  const q = EBA.sorular[EBA.i], cevap = EBA.cevap;
  app.innerHTML = `${pageHeader(t('Elif-Ba alıştırmaları'))}<main>
    <p class="soluk kucukyazi ortala">${EBA.i + 1} / ${EBA.sorular.length}</p>
    <section class="kart eb-soru">${mod === 'tani' ? `<p class="ar eb-buyuk">${q.h}</p><p class="soluk">${t('Bu harfin adı nedir?')}</p>` : mod === 'ses' ? `<button class="btn genis" id="ebDinle">🔊 ${t('Dinle')}</button><p class="soluk">${t('Hangi harfi duydun?')}</p>` : `<p class="eb-buyuk eb-ad">${esc(q.ad)}</p><p class="soluk">${t('Hangi harf?')}</p>`}
      <div class="eb-secenekler ${mod !== 'tani' ? 'eb-harfli' : ''}">${q.secenek.map(s => `<button class="eb-secenek ${cevap != null ? (s === q.dogru ? 'dogru' : s === cevap ? 'yanlis' : '') : ''}" data-eb="${esc(s)}" ${cevap != null ? 'disabled' : ''}>${mod !== 'tani' ? `<span class="ar">${s}</span>` : esc(s)}</button>`).join('')}</div>
      ${cevap != null ? `<button class="btn genis" id="ebIleri">${EBA.i + 1 >= EBA.sorular.length ? t('Bitir') : t('Sonraki ›')}</button>` : ''}</section></main>`;
  app.querySelectorAll('[data-eb]').forEach(b => b.onclick = () => {
    if (EBA.cevap != null) return; EBA.cevap = b.dataset.eb; const d = EBA.cevap === q.dogru; if (d) EBA.dogru++; alphabetProcess(q.h, d); renderScreen();
  });
  const dn = $('#ebDinle'); if (dn) { dn.onclick = async () => { if (!(await playLetterSound(q.h, dn))) toast(t('Ses çalınamadı.')); }; if (cevap == null) setTimeout(() => { if ($('#ebDinle') === dn) playLetterSound(q.h, dn); }, 350); }
  const il = $('#ebIleri'); if (il) il.onclick = () => { EBA.i++; EBA.cevap = null; renderScreen(); };
};
// Eşleştir: her turda 5 harf ↔ 5 ad
function alphabetMatchType() {
  const l = alphabetPool(5); EBA.es = { l, adlar: l.map(h => h[1]).sort(() => Math.random() - 0.5), sec: null, eslesen: [], hata: 0 };
}
function renderAlphabetMatch() {
  const E = EBA.es;
  app.innerHTML = `${pageHeader(t('Elif-Ba alıştırmaları'))}<main><p class="soluk kucukyazi ortala">${t('Tur {0}/{1}', EBA.i + 1, EBA.sorular.length)}</p>
    <section class="kart eb-esles"><p class="soluk">${t('Bir harfe, sonra adına dokun.')}</p><div class="eb-esles-sutun">
      <div>${E.l.map(([h]) => `<button class="eb-esles-oge ar ${E.eslesen.includes(h) ? 'dogru' : E.sec === h ? 'secili' : ''}" data-ebh="${h}" ${E.eslesen.includes(h) ? 'disabled' : ''}>${h}</button>`).join('')}</div>
      <div>${E.adlar.map(ad => { const hh = E.l.find(x => x[1] === ad)[0]; return `<button class="eb-esles-oge ${E.eslesen.includes(hh) ? 'dogru' : ''}" data-eba="${esc(ad)}" ${E.eslesen.includes(hh) ? 'disabled' : ''}>${esc(ad)}</button>`; }).join('')}</div></div>
      ${E.eslesen.length === 5 ? `<button class="btn genis" id="ebIleri">${EBA.i + 1 >= EBA.sorular.length ? t('Bitir') : t('Sonraki tur ›')}</button>` : ''}</section></main>`;
  app.querySelectorAll('[data-ebh]').forEach(b => b.onclick = () => { E.sec = b.dataset.ebh; renderScreen(); });
  app.querySelectorAll('[data-eba]').forEach(b => b.onclick = () => {
    if (!E.sec) return toast(t('Önce bir harf seç.'));
    const h = E.l.find(x => x[0] === E.sec), d = h[1] === b.dataset.eba;
    if (d) { E.eslesen.push(h[0]); EBA.dogru++; alphabetProcess(h[0], true); E.sec = null; } else { alphabetProcess(h[0], false); E.hata++; toast(t('Olmadı, tekrar dene.')); E.sec = null; }
    renderScreen();
  });
  const il = $('#ebIleri'); if (il) il.onclick = () => { EBA.i++; if (EBA.i < EBA.sorular.length) alphabetMatchType(); renderScreen(); };
}

// ---------------------------------------------------------------- Elif-Ba book path (adult): one screen per book page
// Progress is kept in S.ilerleme['kitap-<page id>'] = { en, deneme, gecti }, so it syncs like the other lessons.
const BOOK_PASS_RATIO = 0.8;
const bookProgressKey = id => 'kitap-' + id;
const bookPageDone = id => !!(S.ilerleme[bookProgressKey(id)] && S.ilerleme[bookProgressKey(id)].gecti);
const BOOK_INTERVALS = [1, 3, 7, 14, 30];   // days until a passed page is asked again (grows with each pass in a row); a failed page returns after 1 day
// Pages whose repeat time has come, oldest first
const bookDuePages = () => ELIFBA_BOOK.PAGES.map(p => ({ p, r: S.ilerleme[bookProgressKey(p.id)] })).filter(x => x.r && x.r.son && nowMs() >= x.r.son + BOOK_INTERVALS[Math.min(Math.max((x.r.gecti ? x.r.dz : 0) || 1, 1), BOOK_INTERVALS.length) - 1] * GUN).sort((a, b) => a.r.son - b.r.son).map(x => x.p);
let bookRun = null;   // running page test: { id, q, i, dogru, cevap }
window.ELIFBA_BOOK.run = () => bookRun;
const bookExamplesHTML = p => {
  const ex = ELIFBA_BOOK.examples(p);
  if (p.kind === 'forms') return `<div class="kt-formlar">${ex.map(e => `<div class="kt-sekiller"><b class="kt-ad">${esc(e.name || '')}</b>${e.forms.map(([k, f]) => `<div><span class="ar buyuk" lang="ar">${f}</span><small>${{ alone: t('Tek'), start: t('Başta'), middle: t('Ortada'), end: t('Sonda') }[k]}</small></div>`).join('')}</div>`).join('')}</div>`;
  if (!ex.length) return '';
  return `<div class="kt-ornekler ${['dua', 'allah', 'names'].includes(p.kind) ? 'kt-uzun' : ''}">${ex.map(e => `<div><span class="ar buyuk" lang="ar">${e.ar}</span><b>${esc(e.read)}</b>${e.note ? `<small class="soluk">${esc(e.note)}</small>` : ''}</div>`).join('')}</div>`;
};
// Book groups as collapsible sections; `acik` is the set of open group ids (kept by the Elif-Ba screen)
function bookDueHTML() {
  const due = bookDuePages(); if (!due.length) return '';
  return `<section class="kart kt-tekrar"><h2>${t('Tekrar zamanı')}</h2><p>${t('{0} sayfa tekrar bekliyor', due.length)}</p><div class="satir sola">${due.slice(0, 3).map(p => `<button class="cip" data-kt-tekrar="${p.id}">${esc(p.title())}</button>`).join('')}</div><button class="btn genis" id="ktTekrarBaslat" data-kt-tekrar="${due[0].id}">${t('Tekrar et')}</button></section>`;
}
function bookSectionHTML(acik) {
  const L = ELIFBA_BOOK.PAGES, done = L.filter(p => bookPageDone(p.id)).length;
  return `<h2 class="baslik">${t('Elif-Ba kitabı')} <small class="soluk">${done}/${L.length}</small></h2>` + ELIFBA_BOOK.GROUPS.map(([g, ad]) => {
    const pages = L.filter(p => p.group === g), ok = pages.filter(p => bookPageDone(p.id)).length;
    return `<details class="kart bolum-grup eb-grup" data-eb-grup="kt-${g}" ${acik && acik.has('kt-' + g) ? 'open' : ''}><summary><span class="bad"><b>${t(ad)}</b></span><span class="${ok === pages.length ? 'yesil' : 'soluk'} kucukyazi">${ok}/${pages.length}</span></summary><div class="gunluk-adimlar">${pages.map(p => `<button class="gunluk-adim ${bookPageDone(p.id) ? 'bitti' : ''}" data-kt="${p.id}"><span class="gunluk-no">${bookPageDone(p.id) ? '✓' : p.page}</span><span>${esc(p.title())}<small class="soluk"> · ${t('sayfa {0}', p.page)}</small></span></button>`).join('')}</div></details>`;
  }).join('');
}
// Group id that holds the first unfinished book page (opened by default)
const bookCurrentGroup = () => { const p = ELIFBA_BOOK.PAGES.find(x => !bookPageDone(x.id)); return p ? 'kt-' + p.group : null; };
EKRAN.kitapSayfa = function (id, test) {
  const p = ELIFBA_BOOK.PAGES.find(x => x.id === id); if (!p) return EKRAN.elifba();
  if (test) return bookTestScreen(p);
  const pr = S.ilerleme[bookProgressKey(id)], sonraki = ELIFBA_BOOK.PAGES[ELIFBA_BOOK.PAGES.indexOf(p) + 1];
  app.innerHTML = `${pageHeader(esc(p.title()))}<main class="kitap-sayfa">
    <p class="soluk kucukyazi">${t('Kitap · sayfa {0}', p.page)}</p>
    <article class="kart"><p>${p.rule()}</p>${bookExamplesHTML(p)}${ELIFBA_BOOK.extra(p)}<p class="soluk kucukyazi">${t('Önce kendin oku, sonra okunuşa bak.')}</p></article>
    ${p.link ? `<button class="btn genis ikincil" id="ktLink">${t('Duaları oku')}</button>` : ''}
    ${pr && pr.gecti ? `<p><span class="rozet ok">✓ ${t('Geçtin')} · ${percentString(pr.en)}</span></p>` : ''}
    <button class="btn genis c-btn" id="ktTest">${t('Sayfa testini çöz')}</button>
    ${sonraki ? `<button class="btn genis ikincil" id="ktSonraki">${t('Sonraki sayfa ›')}</button>` : ''}
    <button class="btn genis ikincil" id="ktGeri">${t('Elif-Ba')}</button></main>`;
  const kl = $('#ktLink'); if (kl) kl.onclick = () => navigateTo(...p.link);
  $('#ktTest').onclick = () => { bookRun = null; navigateTo('kitapSayfa', id, true); };
  const sn = $('#ktSonraki'); if (sn) sn.onclick = () => { screenStack[screenStack.length - 1] = ['kitapSayfa', [sonraki.id]]; renderScreen(); window.scrollTo(0, 0); };
  $('#ktGeri').onclick = () => navigateTo('elifba');
};
function bookTestScreen(p) {
  if (!bookRun || bookRun.id !== p.id) bookRun = { id: p.id, q: ELIFBA_BOOK.questions(p, 6), i: 0, dogru: 0, cevap: null };
  const R = bookRun, q = R.q[R.i], n = R.q.length;
  if (!q) {   // result
    const oran = R.dogru / n, gecti = oran >= BOOK_PASS_RATIO, pr = S.ilerleme[bookProgressKey(p.id)] = S.ilerleme[bookProgressKey(p.id)] || { en: 0, deneme: 0 };
    if (!R.kaydedildi) { R.kaydedildi = true; pr.deneme++; pr.en = Math.max(pr.en || 0, Math.round(oran * 100)); if (gecti) pr.gecti = true; pr.son = nowMs(); pr.dz = gecti ? (pr.dz || 0) + 1 : 0; saveState(); if (typeof updateStreak === 'function') updateStreak(); }
    const sonraki = ELIFBA_BOOK.PAGES[ELIFBA_BOOK.PAGES.indexOf(p) + 1];
    app.innerHTML = `${pageHeader(esc(p.title()))}<main class="kitap-sayfa"><article class="kart ortala"><h2>${gecti ? t('Maşallah! Geçtin 🎉') : t('Bir daha deneyelim')}</h2><p>${t('{0} / {1} doğru', R.dogru, n)}</p>
      ${gecti ? '' : `<p class="soluk">${t('Geçmek için en az {0} doğru gerekir. Sayfayı bir daha oku, sonra testi tekrar çöz.', Math.ceil(n * BOOK_PASS_RATIO))}</p>`}</article>
      ${gecti && sonraki ? `<button class="btn genis c-btn" id="ktSonraki">${t('Sonraki sayfa ›')}</button>` : ''}
      <button class="btn genis ${gecti ? 'ikincil' : 'c-btn'}" id="ktTekrar">${t('Testi tekrar çöz')}</button>
      <button class="btn genis ikincil" id="ktSayfa">${t('Sayfaya dön')}</button></main>`;
    const sn = $('#ktSonraki'); if (sn) sn.onclick = () => { bookRun = null; screenStack[screenStack.length - 1] = ['kitapSayfa', [sonraki.id]]; renderScreen(); window.scrollTo(0, 0); };
    $('#ktTekrar').onclick = () => { bookRun = null; renderScreen(); };
    $('#ktSayfa').onclick = () => { bookRun = null; screenStack[screenStack.length - 1] = ['kitapSayfa', [p.id]]; renderScreen(); };
    return;
  }
  const cevaplandi = R.cevap != null;
  app.innerHTML = `${pageHeader(esc(p.title()))}<main class="kitap-sayfa">
    <div class="ilerleme"><div style="width:${Math.round(R.i / n * 100)}%"></div></div><p class="soluk kucukyazi">${t('Soru {0} / {1}', R.i + 1, n)}</p>
    <article class="kart"><p class="kt-soru"><b>${q.soru}</b></p>${q.goster ? `<div class="kt-goster">${q.goster}</div>` : ''}
      <div class="kt-secenekler">${q.secenek.map((s, i) => `<button class="secenek ${cevaplandi ? (s === q.dogru ? 'dogru' : i === R.cevap ? 'yanlis' : '') : ''}" data-bi="${i}" ${cevaplandi ? 'disabled' : ''}>${q.arSec ? `<span class="ar" lang="ar">${s}</span>` : esc(s)}</button>`).join('')}</div></article>
    ${cevaplandi && q.secenek[R.cevap] !== q.dogru && q.ipucu ? `<p class="kt-ipucu">💡 ${q.ipucu}</p>` : ''}
    ${cevaplandi ? `<button class="btn genis c-btn" id="ktIleri">${R.i + 1 >= n ? t('Sonucu gör') : t('Sonraki soru ›')}</button>` : ''}</main>`;
  app.querySelectorAll('[data-bi]').forEach(b => b.onclick = () => { R.cevap = +b.dataset.bi; if (q.secenek[R.cevap] === q.dogru) R.dogru++; renderScreen(); });
  const il = $('#ktIleri'); if (il) il.onclick = () => { R.i++; R.cevap = null; renderScreen(); window.scrollTo(0, 0); };
}
