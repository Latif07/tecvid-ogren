/* Kur'an Yolum — first-run guided tour: walks through the real screens and points at the exact place to tap (spotlight + arrow). Shown once for adult profiles; can be reopened from the intro card on the Ben tab. */
'use strict';
let APP_TOUR = null;   // { el, onKey, stop }
// Each step: screen to open (go), CSS selector to point at (sel, optional: no sel = centred card), title and text. Steps whose target is missing are skipped.
const APP_TOUR_STEPS = () => [
  { title: t('Hoş geldin'), text: t('Şimdi uygulamayı ekran ekran gezeceğiz ve nereye dokunacağını göstereceğim. İstediğin an atlayabilirsin.') },
  { go: ['ana'], sel: '.gunluk-kart', title: t('Bugünkü dersim'), text: t('Her gün buradan başla. Bu karta dokununca tekrar, yeni ders ve alıştırma sırayla gelir.') },
  { go: ['ana'], sel: '.ana-hizli', title: t('Hızlı erişim'), text: t('En çok kullandığın yerlere buradan tek dokunuşla git. Ana sayfayı kendine göre düzenleyebilirsin.') },
  { go: ['ana'], sel: '.alt-menu [data-sekme-git="tecvid"]', title: t('Tecvid sekmesi'), text: t('Dersler ve testler burada. Bölümler sırayla açılır; biliyorsan doğrudan teste girebilirsin.') },
  { go: ['sureler'], sel: '.alt-menu [data-sekme-git="sureler"]', title: t('Kur\'an sekmesi'), text: t('Okuma ve dinleme burada. Okumaya başlamak için bir sûre seç.') },
  { go: ['sureler'], sel: '#sureAra', title: t('Sûre bul'), text: t('Sûrenin adını ya da numarasını yaz; açılan listeden dokun, okuma başlar.') },
  { go: ['sayfa', 1], sel: '.ko-sayfa .kelime', title: t('Kelimeye dokun'), text: t('Bir kelimeye dokununca kelime kartı açılır: tecvid renkleri, dinleme ve ayetin anlamı.') },
  { go: ['sayfa', 1], sel: '.ko-no', title: t('Ayet numarasına dokun'), text: t('Ayetin mealini görürsün; oradan dinleyebilir, yer imi koyabilir ve "Buradan sen oku" ile yapay zekâya okuyuşunu kontrol ettirebilirsin.') },
  { go: ['ezber'], sel: '.alt-menu [data-sekme-git="ezber"]', title: t('Ezber sekmesi'), text: t('Sûreler ve namaz duaları burada. Ezberledikçe tekrar günleri otomatik planlanır.') },
  { go: ['ezber'], sel: '.ez-bugun', title: t('Ezber planı'), text: t('Bugün ne ezberleyeceğin ve neleri tekrar edeceğin burada. Başla\'ya basman yeter.') },
  { go: ['profil'], sel: '.alt-menu [data-sekme-git="profil"]', title: t('Ben sekmesi'), text: PLAY_BUILD ? t('Ayarlar ve ilerleme burada. Bu turu bu sekmedeki "Uygulama turu" düğmesiyle tekrar açabilirsin.') : t('Ayarlar, ilerleme, hocan ve sınıf burada. Bu turu bu sekmedeki "Uygulama turu" düğmesiyle tekrar açabilirsin.') },
];
function closeAppTour(done) {
  if (!APP_TOUR) return; const tour = APP_TOUR; APP_TOUR = null; tour.stop = true; tour.el.remove(); document.removeEventListener('keydown', tour.onKey); window.removeEventListener('resize', tour.place); window.removeEventListener('scroll', tour.place, true);
  if (done) { S.ayar.tur = 1; saveState(); if (typeof homePage === 'function') homePage(); }
}
const appTourWait = (sel, tour) => new Promise(ok => { let n = 0; const iv = setInterval(() => { const e = document.querySelector(sel); if (e && e.getClientRects().length || ++n > 50 || tour.stop) { clearInterval(iv); ok(e && e.getClientRects().length ? e : null); } }, 100); });
function openAppTour() {
  closeAppTour(false);
  const steps = APP_TOUR_STEPS(); let i = 0;
  const el = document.createElement('div'); el.className = 'tur-arka'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', t('Uygulama turu'));
  document.body.appendChild(el);
  const tour = { el, stop: false, target: null, place: null, onKey: e => { if (e.key === 'Escape') closeAppTour(true); } };
  document.addEventListener('keydown', tour.onKey); APP_TOUR = tour;
  // Draw the highlight ring around the target and put the text card above or below it (always inside the screen)
  tour.place = () => {
    const v = el.querySelector('.tur-vurgu'), k = el.querySelector('.tur-kart'), h = tour.target; if (!k) return;
    if (!h || !document.contains(h)) { if (v) v.hidden = true; k.style.top = '50%'; k.style.transform = 'translateY(-50%)'; k.style.bottom = 'auto'; return; }
    const r = h.getBoundingClientRect(), pad = 6, vh = window.innerHeight;
    v.hidden = false; Object.assign(v.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
    const alt = r.top + r.height / 2 > vh / 2;   // target in the lower half: card goes above it
    k.style.transform = 'none';
    if (alt) { k.style.top = 'auto'; k.style.bottom = Math.min(vh - 8, vh - r.top + pad + 18) + 'px'; } else { k.style.bottom = 'auto'; k.style.top = Math.min(vh - 8, r.bottom + pad + 18) + 'px'; }
    const ok = el.querySelector('.tur-ok'); if (ok) { ok.className = 'tur-ok ' + (alt ? 'asagi' : 'yukari'); ok.style.left = Math.min(window.innerWidth - 24, Math.max(24, r.left + r.width / 2)) + 'px'; const kr = k.getBoundingClientRect(); ok.style.top = (alt ? kr.bottom : kr.top - 12) + 'px'; }
  };
  window.addEventListener('resize', tour.place); window.addEventListener('scroll', tour.place, true);
  const show = async dir => {
    if (tour.stop) return;
    const s = steps[i]; tour.target = null;
    if (s.go) { const [ad, ...arg] = s.go, ek = screenStack[screenStack.length - 1]; if (!(ek && ek[0] === ad && String(ek[1][0] || '') === String(arg[0] || ''))) { screenStack = ad === 'sayfa' ? [['sureler', []], [ad, arg]] : [[ad, arg]]; renderScreen(); window.scrollTo(0, 0); } }
    if (s.sel) {
      const e = await appTourWait(s.sel, tour); if (tour.stop) return;
      if (!e) { i += dir; if (i < 0 || i >= steps.length) return closeAppTour(true); return show(dir); }   // target not on this screen: skip the step
      e.scrollIntoView({ block: 'center' }); tour.target = e; await new Promise(r => setTimeout(r, 250)); if (tour.stop) return;
    }
    const son = i === steps.length - 1;
    el.innerHTML = `<div class="tur-vurgu" hidden></div><div class="tur-ok" hidden></div><div class="tur-kart kart">
      <button class="tur-atla link" data-tur="atla">${t('Atla')}</button>
      <h2>${s.title}</h2><p>${s.text}</p>
      <div class="tur-noktalar" aria-hidden="true">${steps.map((_, k) => `<i class="${k === i ? 'aktif' : ''}"></i>`).join('')}</div>
      <div class="satir">${i ? `<button class="btn ikincil" data-tur="geri">‹ ${t('Geri')}</button>` : ''}<button class="btn" data-tur="ileri">${son ? t('Bitir') : t('İleri') + ' ›'}</button></div></div>`;
    el.querySelectorAll('[data-tur]').forEach(b => b.onclick = () => {
      const k = b.dataset.tur;
      if (k === 'atla') closeAppTour(true); else if (k === 'geri') { i = Math.max(0, i - 1); show(-1); } else if (son) closeAppTour(true); else { i++; show(1); }
    });
    const ok = el.querySelector('.tur-ok'); if (ok && tour.target) ok.hidden = false;
    tour.place(); const ileri = el.querySelector('[data-tur="ileri"]'); if (ileri) ileri.focus({ preventScroll: true });
  };
  show(1);
}
window.openAppTour = openAppTour;
// Auto-show once, for an adult profile that has finished the welcome questions (never in the local test run unless ?tour is in the address)
function maybeOpenAppTour() {
  if (S.ayar.tur || APP_TOUR || isChildProfile() || !AKTIF().yas) return;
  if (TEST_SURUM && !/[?&]tour\b/.test(location.search)) return;
  setTimeout(() => { if (!S.ayar.tur && !APP_TOUR && screenStack.length === 1 && screenStack[0][0] === homeRoot()) openAppTour(); }, 600);
}
