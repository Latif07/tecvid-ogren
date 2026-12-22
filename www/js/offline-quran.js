/* Kur'an Yolum — web version: download the text and translation of the whole Quran for offline reading. */
'use strict';
// The files go into the service worker's Quran cache (sw.js), which already answers from the cache first.
// The Android app ships with every file, so nothing of this is shown there.
const OFFLINE_WANTED = 'tecvid-ogren.offlineQuran', OFFLINE_HIDDEN = 'tecvid-ogren.offlineHide';
const OFFLINE_SIZE = 2;   // MB over the network (gzip); about 8 MB on the device
const offlineFlag = (key, on) => { try { if (on === undefined) return localStorage.getItem(key) === '1'; if (on) localStorage.setItem(key, '1'); else localStorage.removeItem(key); } catch (e) { } return !!on; };
let offlineJob = null;   // { total, done, stop, byUser, updated, running: AbortControllers }
// The cache name carries the data version; right after an update two may exist for a moment, the newest is last
async function offlineCache() {
  if (nativeApp() || !window.caches) return null;
  try { const k = (await caches.keys()).filter(x => x.startsWith('tecvid-kuran-')).pop(); return k ? await caches.open(k) : null; } catch (e) { return null; }
}
function offlineFiles() {
  const l = ['kuran/index.json', 'kuran/benzer.json', 'kuran/arama.json'], bundled = new Set((window.SURELER || []).map(x => x.n));
  for (let n = 1; n <= 114; n++) {
    if (!bundled.has(n)) l.push(`kuran/${pad(n)}.json`);
    l.push(`kuran/tr/${pad(n)}.json`);
    mealSources().forEach(k => l.push(`kuran/meal/${k.yol}/${pad(n)}.json`));
  }
  return l.map(u => new URL(u, location.href).href);
}
async function offlineMissing(cache) { const have = new Set((await cache.keys()).map(r => r.url)); return offlineFiles().filter(u => !have.has(u)); }
// While an app update is being installed the old service worker still answers with the old files, but the new cache already
// exists: anything saved then would pass for the new version. So: wait, and drop what was fetched across a change.
async function appUpdating() { try { const r = await navigator.serviceWorker.getRegistration(); return !!(r && (r.installing || r.waiting)); } catch (e) { return false; } }
const appWorker = () => navigator.serviceWorker ? navigator.serviceWorker.controller : null;
async function saveOfflineFile(job, cache, url) {
  const ac = new AbortController(), timer = setTimeout(() => ac.abort(), 30000), worker = appWorker(); job.running.add(ac);
  try {
    const r = await fetch(url, { signal: ac.signal }); if (!r.ok) throw new Error(r.status);
    const body = await r.blob(), type = r.headers.get('content-type') || 'application/json';
    if (worker !== appWorker() || await appUpdating()) { job.updated = true; return; }
    await cache.put(url, new Response(body, { headers: { 'Content-Type': type } })); job.done++;
  } finally { clearTimeout(timer); job.running.delete(ac); }
}
// quiet: topping up in the background after an update, no messages
async function downloadQuran(quiet) {
  if (offlineJob) return;
  const job = offlineJob = { total: offlineFiles().length, done: 0, stop: false, running: new Set() }; offlineFlag(OFFLINE_WANTED, true);
  if (!quiet && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });   // asks the browser not to clear it
  let left = offlineFiles(), full = false;
  try {
    for (let round = 0; round < 3 && !job.stop; round++) {   // another round when an app update came in between
      for (let i = 0; i < 60 && !job.stop && await appUpdating(); i++) await new Promise(r => setTimeout(r, 1000));
      const cache = await offlineCache(); if (!cache || job.stop) break;
      left = await offlineMissing(cache); if (!left.length) break;
      job.done = job.total - left.length; job.updated = false; showOfflineProgress();
      let i = 0, failed = 0;
      const worker = async () => {
        while (!job.stop && !job.updated && i < left.length) {
          try { await saveOfflineFile(job, cache, left[i++]); failed = 0; }
          catch (e) { if (e && e.name === 'QuotaExceededError') { full = true; job.stop = true; } else if (++failed >= 6) job.stop = true; }
          showOfflineProgress();
        }
      };
      await Promise.all([worker(), worker(), worker(), worker()]);
    }
    const now = await offlineCache(); if (now) left = await offlineMissing(now);
  } catch (e) { /* storage not available: reported as stopped below */ }
  offlineJob = null;
  if (!quiet && !job.byUser) toast(full ? t('Cihazda yer kalmadı; indirme durdu.') : left.length ? t('İndirme durdu. Bağlantını kontrol edip kalanları indir.') : t('Kur\'an indi ✓ Artık internetsiz de okunur.'));
  showOfflineQuran();
}
function stopQuranDownload() { if (offlineJob) { offlineJob.stop = offlineJob.byUser = true; offlineJob.running.forEach(ac => ac.abort()); } offlineFlag(OFFLINE_WANTED, false); }
const offlineProgressHTML = () => { const p = Math.floor(offlineJob.done / offlineJob.total * 100); return `<p role="status">${t('Kur\'an iniyor…')} ${percentString(p)}</p><div class="bar"><div class="iyi" style="width:${p}%"></div></div>`; };
function showOfflineProgress() { const el = document.getElementById('offlineProgress'); if (el && offlineJob) el.innerHTML = offlineProgressHTML(); }
// Fills the #offlineQuran box of the Quran tab or of the settings; on the Quran tab it disappears once everything is there
async function showOfflineQuran() {
  const box = document.getElementById('offlineQuran'); if (!box) return;
  const onTab = box.dataset.place === 'tab', cache = await offlineCache(); if (!document.body.contains(box)) return;
  if (!cache && !onTab) return;   // no service worker yet: the settings keep their hint
  if (!cache || (onTab && !offlineJob && offlineFlag(OFFLINE_HIDDEN))) { box.hidden = true; return; }
  const left = await offlineMissing(cache).catch(() => offlineFiles());
  if (onTab && !left.length && !offlineJob) { box.hidden = true; return; }
  const part = offlineFlag(OFFLINE_WANTED);   // started before but not finished
  box.innerHTML = offlineJob
    ? `<div id="offlineProgress">${offlineProgressHTML()}</div><button class="btn ikincil" id="offlineStop">${t('Durdur')}</button>`
    : !left.length ? `<p class="yesil">${t('✓ Bütün Kur\'an bu cihazda; internetsiz okunur.')}</p><p class="soluk kucukyazi">${t('Kâri sesleri için internet gerekir.')}</p>`
      : `<p><b>${t('İnternetsiz oku')}</b>${onTab ? `<button class="offline-close" id="offlineHide" aria-label="${t('Gizle')}">✕</button>` : ''}</p>
        <p class="soluk kucukyazi">${t('Bütün sûreler ve meal bu cihaza iner (yaklaşık {0} MB internet kullanır). Kâri sesleri için internet gerekir.', OFFLINE_SIZE)}</p>
        <button class="btn" id="offlineStart">${part ? t('📥 Kalanları indir') : t('📥 İndir')}</button>`;
  box.hidden = false;
  const on = (id, f) => { const b = document.getElementById(id); if (b) b.onclick = f; };
  on('offlineStart', () => { if (navigator.onLine === false) return toast(t('İnternet yok. Bağlanınca tekrar dene.')); downloadQuran(); showOfflineQuran(); });
  on('offlineStop', e => { e.currentTarget.disabled = true; stopQuranDownload(); });
  on('offlineHide', () => { offlineFlag(OFFLINE_HIDDEN, true); box.hidden = true; toast(t('Ayarlar\'dan istediğin zaman indirebilirsin.')); });
}
// Downloaded before, but an app update brought new Quran files (or the language changed): fetch what is missing
setTimeout(() => { const c = navigator.connection; if (offlineFlag(OFFLINE_WANTED) && navigator.onLine !== false && !(c && c.saveData)) downloadQuran(true); }, 8000);
