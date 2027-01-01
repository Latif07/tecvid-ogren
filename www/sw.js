/* Tecvid Öğren — web sürümü (iPhone / tarayıcı) için çevrimdışı önbellek.
 * Uygulama dosyaları önce ağdan, ağ yoksa önbellekten gelir; sûre dosyaları açıldıkça önbelleğe girer. */
const SURUM = 'tecvid-SURUM_YER';
// Large data (surahs, the 23 MB reading model) has its own caches, named after the content hash (web.yml fills it in).
// A new app version keeps them; they are dropped only when the data itself changes.
const KURAN_CACHE = 'tecvid-kuran-KURAN_YER', MODEL_CACHE = 'tecvid-model-MODEL_YER';
// The mushaf font lives on Diyanet's server; keep a copy so offline pages look the same
const FONT_CACHE = 'tecvid-font-1', FONT_URL = 'https://webdosya.diyanet.gov.tr/kuran/kuranikerim/dosyalar/font/KuranKerimFontHamdullah.ttf';
const KEEP = [SURUM, KURAN_CACHE, MODEL_CACHE, FONT_CACHE];
async function mushafFont() {
  const c = await caches.open(FONT_CACHE), v = await c.match(FONT_URL); if (v) return v;
  const r = await fetch(FONT_URL, { mode: 'cors' }); if (r.ok) await c.put(FONT_URL, r.clone()).catch(() => { }); return r;
}
const cacheFor = path => /\/kuran\//.test(path) ? KURAN_CACHE : /\/(model|ort)\//.test(path) ? MODEL_CACHE : SURUM;
const KABUK = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'js/edition.js', 'js/capacitor.js', 'js/dil.js', 'js/dil-en.js', 'js/surumler.js', 'js/lt.js', 'js/content.js', 'js/content-en.js', 'js/data-en.js', 'js/ayahs.js',
  'js/tecvid-renk.js', 'js/sureler.js', 'js/tr-yazim-hazir.js', 'js/okunus.js', 'js/okunus-uret.js', 'js/mushaf.js', 'js/ruku.js', 'kuran/benzer.json', 'js/mujde.js', 'js/sozluk.js', 'js/muezzin.js', 'js/dualar.js', 'js/mahrec.js', 'js/harfkart.js', 'js/harfkart-kelime.js', 'js/ses-harita.js', 'js/soru-seviye.js', 'js/elifba-kitap.js', 'js/cocuk.js', 'js/kartlar.js', 'js/core.js', 'js/sorular-ekranlar.js', 'js/sinif-ezber.js', 'js/muezzinlik.js', 'js/ezber-canli.js', 'js/kuran.js', 'js/kuran-sheet.js', 'js/hesap-ekranlari.js', 'js/ders-ekranlari.js', 'js/arama.js', 'js/elifba-alistirma.js', 'js/ana-duzen.js', 'js/special-days.js', 'js/child-guard.js', 'js/keep-awake.js', 'js/lock-controls.js', 'js/letter-recording.js', 'js/kids-recitation.js', 'js/child-recite.js', 'js/child-games.js', 'js/ramadan.js', 'js/privacy.js', 'js/offline-quran.js', 'js/adult-icons.js', 'js/app-tour.js', 'js/app.js', 'js/bulut.js', 'js/firebase-config.js', 'js/firebase/firebase-app.js',
  'js/firebase/firebase-auth.js', 'js/firebase/firebase-firestore.js', 'fonts/scheherazade-new-arabic-400-normal.woff2',
  'fonts/scheherazade-new-arabic-700-normal.woff2', 'kuran/index.json', 'sesler/harf/liste.json', ...Array.from('ابتثجحخدذرزسشصضطظعغفقكلمنهوي', h => 'harf/h-' + h.codePointAt(0).toString(16).padStart(4, '0') + '.mp3'), 'icons/icon-192.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(Promise.allSettled(KABUK.map(async u => (await caches.open(cacheFor(new URL(u, location.href).pathname))).add(u))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => !KEEP.includes(x)).map(x => caches.delete(x)))).then(() => self.clients.claim()));
  e.waitUntil(mushafFont().catch(() => { }));   // best effort: never blocks an update
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.href === FONT_URL) return e.respondWith(mushafFont());
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;   // sesler ve Firebase doğrudan ağdan
  const surekli = /\/(kuran|fonts|icons|model|ort)\//.test(u.pathname);              // değişmeyen dosyalar: önce önbellek
  e.respondWith((async () => {
    const c = await caches.open(cacheFor(u.pathname));
    if (surekli) { const v = await c.match(e.request); if (v) return v; }
    try {
      const r = await fetch(e.request);
      if (r.ok) c.put(e.request, r.clone());
      return r;
    } catch (x) {
      const v = await c.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' ? await c.match('index.html') : null);
      if (v) return v; throw x;
    }
  })());
});
