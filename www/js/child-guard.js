/* Kur'an Yolum — child mode guard: parent lock (same PIN dialog as cocuk.js) before the adult area, and a daily time limit. */
/* app.js bölündü: bu dosyalar sırayla yüklenir, aynı genel kapsamı paylaşır (bkz. TODO.md). */
'use strict';
const PARENT_GATE = { until: 0 };   // until: timestamp until which the gate stays open
const CHILD_ISLANDS = [['harf', 'Harf Adası'], ['hareke', 'Hareke Adası'], ['okuma', 'Okuma Adası']];   // can be switched off by the parent
const CHILD_LIMITS = [0, 15, 30, 45, 60];       // minutes per day, 0 = unlimited
const parentGateOpen = () => Date.now() < PARENT_GATE.until;
// Opens the parent lock once (a second tap while it is open does nothing)
const askParentLock = async () => document.querySelector('.modal.kilit') ? false : window.ebeveynKilidi();
// Gate screen: shown instead of the adult area while a child profile is active
EKRAN.parentGate = function () {
  app.innerHTML = `${pageHeader(t('Ebeveyn kontrolü'))}<main class="parent-gate"><section class="kart"><h2>${t('Bu bölüm büyükler için')}</h2>
    <p class="soluk">${t('Devam etmek için ebeveyn kilidini aç.')}</p><div class="satir sola"><button class="btn" id="pgOpen">🔒 ${t('Kilidi aç')}</button></div></section></main>`;
  $('#pgOpen').onclick = async () => { if (await askParentLock()) renderScreen(); };
};
// Wrap the profile screen: gate for child profiles, plus the daily-limit chooser for the parent
{
  const profileScreen = EKRAN.profil;
  EKRAN.profil = function () {
    if (isChildProfile() && !parentGateOpen()) return EKRAN.parentGate();
    const r = profileScreen.apply(this, arguments);
    if (isChildProfile()) childLimitSection();
    return r;
  };
}
const childUsedSeconds = () => ((S.cocukSn || {})[isoToday()]) || 0;
const childLimitSeconds = () => ((S.ayar.cocukLimit || 0) + (((S.cocukEk || {})[isoToday()]) || 0)) * 60;
function childLimitSection() {
  const main = app.querySelector('main'); if (!main) return;
  const cur = S.ayar.cocukLimit || 0;
  main.insertAdjacentHTML('afterbegin', `<section class="kart child-limit"><h3>${t('Çocuk için günlük süre')}</h3><p class="soluk kucukyazi">${t('Bugün kullanılan: {0} dk', Math.round(childUsedSeconds() / 60))}</p>
    <div class="satir sola">${CHILD_LIMITS.map(m => `<button class="cip ${cur === m ? 'aktif' : ''}" data-child-limit="${m}">${m ? t('{0} dk', m) : t('Sınırsız')}</button>`).join('')}</div>
    <h3 style="margin-top:16px">${t('Harf yolculuğu bölümleri')}</h3><p class="soluk kucukyazi">${t('Çocuk bir bölümü zaten biliyorsa kapat; yolculukta görünmez ve sonraki bölümler açılır.')}</p>
    <div class="satir sola">${CHILD_ISLANDS.map(([id, ad]) => { const off = !!((S.cocuk || {}).kapali || {})[id]; return `<button class="cip ${off ? '' : 'aktif'}" data-child-island="${id}" aria-pressed="${!off}">${off ? '✗' : '✓'} ${t(ad)}</button>`; }).join('')}</div></section>`);
  main.querySelectorAll('[data-child-island]').forEach(b => b.onclick = () => { S.cocuk = S.cocuk || { d: {}, gun: {} }; S.cocuk.kapali = S.cocuk.kapali || {}; const id = b.dataset.childIsland; if (S.cocuk.kapali[id]) delete S.cocuk.kapali[id]; else S.cocuk.kapali[id] = true; saveState(); renderScreen(); });
  main.querySelectorAll('[data-child-limit]').forEach(b => b.onclick = () => { S.ayar.cocukLimit = +b.dataset.childLimit; saveState(); childLimitCheck(); renderScreen(); });
}
// Time accounting: counts only while the child profile is active and the page is visible; saved once a minute
let childTickCount = 0;
function childGuardTick() {
  if (!isChildProfile() || document.hidden) return;
  S.cocukSn = S.cocukSn || {}; const day = isoToday(); S.cocukSn[day] = (S.cocukSn[day] || 0) + 10;
  Object.keys(S.cocukSn).sort().slice(0, -14).forEach(k => delete S.cocukSn[k]);   // keep two weeks
  if (++childTickCount % 6 === 0) saveState();
  childLimitCheck();
}
function childLimitCheck() {
  const limit = childLimitSeconds(), over = isChildProfile() && (S.ayar.cocukLimit || 0) > 0 && childUsedSeconds() >= limit;
  let box = document.getElementById('childLimit');
  if (!over) { if (box) box.remove(); return; }
  if (box) return;
  box = document.createElement('div'); box.id = 'childLimit'; box.className = 'child-limit-overlay'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
  box.innerHTML = `<div class="child-limit-kutu"><div class="child-limit-ikon" aria-hidden="true">🌙</div><h2>${t('Bugünlük yeterli!')}</h2><p>${t('Yarın yine birlikte öğreniriz. Allah razı olsun.')}</p>
    <details class="child-limit-ebeveyn"><summary>${t('Ebeveyn: süreyi uzat')}</summary><button class="btn kucuk" id="clOk">🔒 ${t('10 dakika ekle')}</button></details></div>`;
  document.body.appendChild(box);
  box.querySelector('#clOk').onclick = async () => { window.ebeveynPin.kilitle(); const opened = await askParentLock(); window.ebeveynPin.kilitle(); PARENT_GATE.until = 0; if (!opened) return;   // always ask here, and lock again: extra time must not open the adult area
    S.cocukEk = S.cocukEk || {}; S.cocukEk[isoToday()] = (S.cocukEk[isoToday()] || 0) + 10; saveState(); box.remove(); };
}
setInterval(childGuardTick, 10000);
