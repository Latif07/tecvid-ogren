/* Kur'an Yolum — first-run guided tour: a short swipeable overlay that explains what the app has. Shown once for adult profiles, can be reopened from the home intro card. */
'use strict';
let APP_TOUR = null;   // { el, close }
const APP_TOUR_STEPS = () => [
  ['👋', t('Hoş geldin'), t('Bu uygulama Kur\'an\'ı doğru okumayı adım adım öğretir. Şimdi neler olduğuna kısaca bakalım; istediğin an atlayabilirsin.')],
  ['📅', t('Bugünkü dersim'), t('Her gün ana sayfadan başla: tekrar soruları, yeni ders ve alıştırma sırayla gelir. Günde birkaç dakika yeter.')],
  ['🔠', t('Elif-Ba ve Tecvid'), t('Harfleri, harekeleri ve mahreçleri (harfin çıkış yeri) öğren. Tecvid kuralları bölüm bölüm açılır; biliyorsan doğrudan teste girebilirsin.')],
  ['📖', t('Kur\'an okuma'), t('Renkli tecvid ile oku. Kelimeye dokununca kelime kartı, ayet numarasına dokununca meal açılır. Kâri sesini dinle, "Buradan sen oku" ile yapay zekâ okuyuşunu kontrol etsin.')],
  ['🧠', t('Ezber ve namaz duaları'), t('Ezber sekmesinde sûreleri ve namaz dualarını ezberle; tekrar günleri kendiliğinden planlanır.')],
  ['🧭', t('Alt sekmeler'), t('Ana sayfa: günlük ders. Kur\'an: okuma, ezber, notlar. Tecvid: dersler ve testler. Ben: ayarlar, ilerleme, hocan ve sınıf.')],
];
function closeAppTour(done) {
  if (!APP_TOUR) return; const tour = APP_TOUR; APP_TOUR = null; tour.el.remove(); document.removeEventListener('keydown', tour.onKey);
  if (done) { S.ayar.tur = 1; saveState(); }
}
function openAppTour() {
  closeAppTour(false);
  const steps = APP_TOUR_STEPS(); let i = 0;
  const el = document.createElement('div'); el.className = 'tur-arka'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', t('Uygulama turu'));
  document.body.appendChild(el);
  const onKey = e => { if (e.key === 'Escape') closeAppTour(true); };
  document.addEventListener('keydown', onKey); APP_TOUR = { el, onKey };
  const draw = () => {
    const [ik, baslik, metin] = steps[i], son = i === steps.length - 1;
    el.innerHTML = `<div class="tur-kart kart">
      <button class="tur-atla link" data-tur="atla">${t('Atla')}</button>
      <div class="tur-ikon" aria-hidden="true">${ik}</div><h2>${baslik}</h2><p>${metin}</p>
      <div class="tur-noktalar" aria-hidden="true">${steps.map((_, k) => `<i class="${k === i ? 'aktif' : ''}"></i>`).join('')}</div>
      <div class="satir">${i ? `<button class="btn ikincil" data-tur="geri">‹ ${t('Geri')}</button>` : ''}<button class="btn" data-tur="ileri">${son ? t('Başla') : t('İleri') + ' ›'}</button></div></div>`;
    el.querySelectorAll('[data-tur]').forEach(b => b.onclick = () => {
      const k = b.dataset.tur;
      if (k === 'atla') closeAppTour(true); else if (k === 'geri') { i--; draw(); } else if (son) closeAppTour(true); else { i++; draw(); }
    });
    const ileri = el.querySelector('[data-tur="ileri"]'); if (ileri) ileri.focus();
  };
  draw();
}
window.openAppTour = openAppTour;
// Auto-show once, for an adult profile that has finished the welcome questions (never in the local test run unless ?tour is in the address)
function maybeOpenAppTour() {
  if (S.ayar.tur || APP_TOUR || isChildProfile() || !AKTIF().yas) return;
  if (TEST_SURUM && !/[?&]tour\b/.test(location.search)) return;
  setTimeout(() => { if (!S.ayar.tur && !APP_TOUR && screenStack.length === 1 && screenStack[0][0] === homeRoot()) openAppTour(); }, 600);
}
