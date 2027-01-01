/* Kur'an Yolum — child mode "I recite to a grown-up": listen, repeat, hide, recite the short surahs in the child's list,
 * and the pearl chest. A parent (behind the parent lock) approves the recitation and earns the child pearls.
 * Pearls, approvals and the reward text stay on this device, per profile, in their own localStorage key (not in the synced state S).
 *
 * Pearl rule: a pearl is given only by a parent approval, one per ayah of the recited surah, and at most once per ayah per day.
 * Listening, repeating or replaying never gives a pearl. A chest holds 30; pearls above 30 go into the next chest. */
'use strict';
const PEARLS_PER_CHEST = 30;
const RECITE_MAX_AYAHS = 20;          // "short surah": the children's memorisation list is all within this
const RECITE_REPEATS = [3, 5];        // how often each ayah is played in the listen and repeat steps (first = default)
const REWARD_MAX_LENGTH = 60;
const pearlKey = id => 'tecvid-ogren.pearls.' + id;
function loadPearls(id = PR.aktif) {
  let v = null; try { v = JSON.parse(localStorage.getItem(pearlKey(id)) || 'null'); } catch (e) { }
  return Object.assign({ total: 0, given: 0, reward: '', days: {} }, v);
}
function savePearls(v) {
  try { localStorage.setItem(pearlKey(PR.aktif), JSON.stringify(v)); return true; } catch (e) { toast(t('Kaydedilemedi: ') + e.message); return false; }
}
// Also removes the profile's Ramadan path (ramadan.js): the same device-only child data, removed at the same moments
const removePearls = id => { try { [pearlKey(id), 'tecvid-ogren.ramadan.' + id].forEach(k => localStorage.removeItem(k)); } catch (e) { } };
// Profiles deleted on another phone (or closed before the undo window ended) leave their pearls behind
(PR.silinen || []).forEach(p => removePearls(p.id));

// Gives the pearls of one approved recitation; returns how many are new, or -1 when they could not be saved
function awardPearls(n, count) {
  const v = loadPearls(), day = isoToday(); let added = 0;
  for (let a = 1; a <= count; a++) if (v.days[n + ':' + a] !== day) { v.days[n + ':' + a] = day; added++; }
  v.total += added;
  return savePearls(v) ? added : -1;
}
const chestPearls = v => v.total - v.given * PEARLS_PER_CHEST;

// The approval buttons always ask for the parent lock, and lock again so that it does not open the adult area or a later tap
async function parentConfirm() {
  window.ebeveynPin.kilitle();
  const ok = await askParentLock();
  window.ebeveynPin.kilitle(); PARENT_GATE.until = 0;
  return ok;
}

// ------------------------------------------------------------ drawings (no living beings)
const pearlIcon = (size, empty) => `<svg class="bo-pearl" width="${size}" height="${size}" viewBox="0 0 40 40" aria-hidden="true">${empty
  ? '<circle cx="20" cy="20" r="17" fill="none" stroke="currentColor" stroke-dasharray="4 3" stroke-width="2" opacity=".45"/>'
  : '<circle cx="20" cy="20" r="17" fill="#dfe4ff" stroke="#8b93c9" stroke-width="2"/><circle cx="17" cy="17" r="11" fill="#f4f7ff"/><ellipse cx="14" cy="13" rx="5" ry="3" fill="#fff" transform="rotate(-35 14 13)"/>'}</svg>`;
const chestIcon = count => {
  const at = [[45, 58], [60, 53], [76, 56], [92, 52], [105, 58], [68, 62], [86, 62]].slice(0, Math.ceil(count / PEARLS_PER_CHEST * 7));
  return `<svg class="bo-chest-art" viewBox="0 0 150 124" aria-hidden="true"><ellipse cx="75" cy="116" rx="66" ry="7" fill="#00000030"/><path d="M22 52Q20 8 75 8t53 44l-8 6H30z" fill="#b5652f" stroke="#5e2d12" stroke-width="3"/><path d="M42 16q-9 14-9 40M108 16q9 14 9 40" stroke="#ffd24a" stroke-width="8" fill="none"/><path d="M28 60q47-20 94 0z" fill="#3a1b08"/>${at.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#eef1ff" stroke="#8b93c9"/>`).join('')}<rect x="20" y="62" width="110" height="52" rx="10" fill="#9c5226" stroke="#5e2d12" stroke-width="3"/><path d="M40 63v50M110 63v50" stroke="#ffd24a" stroke-width="8"/><rect x="63" y="60" width="24" height="28" rx="6" fill="#ffd24a" stroke="#b9820a" stroke-width="3"/><circle cx="75" cy="72" r="4" fill="#5e2d12"/><path d="M75 73v8" stroke="#5e2d12" stroke-width="4"/></svg>`;
};
function chestCard() {
  const v = loadPearls(), have = chestPearls(v), shown = Math.min(PEARLS_PER_CHEST, have), full = have >= PEARLS_PER_CHEST;
  return `<section class="bo-chest" id="pearlChest">${chestIcon(shown)}<div class="bo-chest-text"><h3>${t('İnci sandığım')}</h3><p><b>${shown}</b> / ${t('{0} inci', PEARLS_PER_CHEST)}</p>
    <div class="bo-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${PEARLS_PER_CHEST}" aria-valuenow="${shown}"><div style="width:${Math.round(shown / PEARLS_PER_CHEST * 100)}%"></div></div>
    <small>${full ? t('Sandık doldu! Maşallah!') : t('{0} inci kaldı', PEARLS_PER_CHEST - shown)}</small></div>
    ${v.reward ? `<p class="bo-reward"><span aria-hidden="true">🎁</span><span><small>${t('Annemle babamın seçtiği ödül')}</small><b>${esc(v.reward)}</b></span></p>` : ''}
    ${full ? `<button class="bo-given" id="pearlGiven">🔒 ${t('Ödülü verdik (anne-baba)')}</button>` : ''}</section>`;
}
let rewardDraft = null;   // { id of the child, text } typed but not saved: the screen can be redrawn meanwhile (font or account loaded)
function bindChest() {
  const b = document.getElementById('pearlGiven'); if (!b) return;
  b.onclick = async () => {
    if (!(await parentConfirm())) return;
    const v = loadPearls(); if (chestPearls(v) < PEARLS_PER_CHEST) return;
    v.given++; if (!savePearls(v)) return;
    toast(t('Yeni sandık başladı!')); renderScreen();
  };
}

// ------------------------------------------------------------ the short surahs the child already has
const reciteList = () => Object.keys(S.ezber || {}).map(Number).filter(n => { const c = ayahCount(n); return c > 0 && c <= RECITE_MAX_AYAHS; }).sort((a, b) => b - a);
let reciteState = null;   // { n, step: 0 listen | 1 repeat | 2 hide | 3 recite }
let recitePlaying = false;   // a repeated playback owns the counter and the buttons of the drawn screen
function openRecite(n) { reciteState = null; navigateTo('reciteToElder', n || ''); }

EKRAN.reciteToElder = function (n) {
  if (recitePlaying) stopAudio();   // a redraw (e.g. after a cloud sync) would replace the counter and Stop while the audio goes on
  if (!isChildProfile()) return homePage();
  n = +n;
  const ui = CHILD_MODE.ui;
  ui.applySoundSettings();
  const title = t('Büyüğüme Okuyorum'), pill = () => `<span class="bo-pill" aria-label="${t('{0} inci', Math.min(PEARLS_PER_CHEST, chestPearls(loadPearls())))}">${pearlIcon(20)} ${Math.min(PEARLS_PER_CHEST, chestPearls(loadPearls()))}</span>`;
  if (!n) {
    const l = reciteList();
    app.innerHTML = `${pageHeader(title, true, pill())}<main class="cocuk-ekran"><p class="bo-hint">${t('Hangi sûreyi okuyacaksın?')}</p>
      ${l.length ? `<div class="c-sure-liste">${l.map(x => `<button class="c-sure-kart" data-bo-surah="${x}"><span class="c-sure-ik">⭐</span><b>${esc(surahNumberName(x))}</b><small>${t('{0} ayet', ayahCount(x))}</small></button>`).join('')}</div>`
        : `<p class="soluk">${t('Önce Sûrelerim’e kısa bir sûre ekle.')}</p>`}</main>`;
    app.querySelectorAll('[data-bo-surah]').forEach(b => b.onclick = () => openRecite(+b.dataset.boSurah));
    return;
  }
  const x = SURAH(n);
  if (!x) {
    app.innerHTML = `${pageHeader(title)}<main class="cocuk-ekran"><p class="soluk">${t('Yükleniyor…')}</p></main>`;
    loadSurah(n).then(() => { const top = screenStack[screenStack.length - 1]; if (top[0] === 'reciteToElder' && +top[1][0] === n) renderScreen(); }).catch(() => surahLoadFailed('reciteToElder', n));
    return;
  }
  if (!reciteState || reciteState.n !== n) reciteState = { n, step: 0 };
  const R = reciteState, v = loadPearls(), today = isoToday(), recite = R.step === 3, repeating = R.step < 2;
  const times = RECITE_REPEATS.includes(S.ayar.reciteRepeat) ? S.ayar.reciteRepeat : RECITE_REPEATS[0];
  const steps = [t('Dinle'), t('Tekrar et'), t('Gizle'), t('Oku')];
  const guide = [t('Dinle ve parmağınla takip et.'), t('Bir ayeti dinle, sonra sen söyle.'), t('Kelimelerin yarısı saklandı. Takılırsan kelimeye dokun.'), t('Bakmadan oku, büyüğün dinlesin.')][R.step];
  const hidden = wi => recite || (R.step === 2 && wi % 2 === 1);
  const rows = x.ayet.map((ayah, i) => {
    const a = i + 1, r = n + ':' + a; let o = 0;
    const words = ayah.split(' ').map((w, wi) => { const html = wordHTML(r, w, o); o += w.length + 1; return `<span class="kelime${hidden(wi) ? ' gizli' : ''}">${html}</span>`; }).join(' ');
    const number = recite ? `<span class="bo-no">${a}</span>`
      : `<button class="bo-no bo-play" ${repeating ? `data-bo-play="${a}"` : `data-ses="${KidsRecitation.url(r)}" data-yedek="${ayahUrl(r, RECITERS[0].klasor)}"`} aria-label="${t('{0}. ayeti dinle', a)}"><span aria-hidden="true">▶</span>${a}</button>`;
    const got = v.days[r] === today;
    return `<div class="bo-ayah">${number}<div class="bo-words ayet" dir="rtl" lang="ar">${words}</div><span class="bo-dot" role="img" aria-label="${got ? t('Bugünün incisi alındı') : t('Bu ayetin incisi bekliyor')}">${pearlIcon(28, !got)}</span></div>`;
  }).join('');
  const besmele = n !== 1 && n !== 9 ? `<p class="besmele" dir="rtl" lang="ar">${esc(trBasmala() || window.BESMELE || '')}</p>` : '';
  app.innerHTML = `${pageHeader(title, true, pill())}<main class="cocuk-ekran bo">
    <ol class="bo-steps">${steps.map((label, i) => `<li><button class="${i < R.step ? 'done' : i === R.step ? 'on' : ''}" data-bo-step="${i}" ${i === R.step ? 'aria-current="step"' : ''}><span>${i < R.step ? '✓' : i + 1}</span>${label}</button></li>`).join('')}</ol>
    <section class="bo-card"><div class="bo-head">${window.MASKOT(48)}<div><h2>${esc(surahNumberName(n))}</h2><p>${guide}</p></div><span class="ar" lang="ar" dir="rtl">${esc(x.ar)}</span></div>
      ${repeating ? `<div class="bo-repeat" role="group" aria-label="${t('Her ayet kaç kez okunsun?')}"><span>${t('Her ayet')}</span>${RECITE_REPEATS.map(k => `<button data-bo-times="${k}" aria-pressed="${k === times}">${t('{0} kez', k)}</button>`).join('')}</div>` : ''}
      ${R.step === 0 ? `<button class="btn genis c-btn" id="boPlayAll">▶ ${t('Hepsini dinle')}</button>` : ''}${besmele}${rows}
      ${recite ? `<p class="bo-peek">${t('Takılırsan:')} <button id="boHint">${t('ipucu göster')}</button></p>` : ''}</section>
    ${repeating ? `<div class="bo-now" id="boNow" hidden><b id="boCount" role="status"></b><button id="boStop">⏹ ${t('Durdur')}</button></div>` : ''}
    ${recite ? `<section class="bo-parent"><p>🔒 ${t('Bu düğmeler anne-baba için')}</p><div><button class="bo-again" id="boAgain">${t('Bir daha çalışalım')}</button><button class="bo-yes" id="boApprove">${t('Okudu, maşallah!')}</button></div></section>${chestCard()}`
      : `<button class="btn genis ${R.step === 0 ? 'ikincil' : 'c-btn'}" id="boNext">${t('Sonraki ›')}</button>`}</main>`;
  const goStep = step => { stopAudio(); R.step = step; renderScreen(); window.scrollTo(0, 0); };
  app.querySelectorAll('[data-bo-step]').forEach(b => b.onclick = () => goStep(+b.dataset.boStep));
  const next = $('#boNext'); if (next) next.onclick = () => goStep(R.step + 1);
  // Plays the given ayahs (0 = the basmala, once), each one `times` times, with a counter and a stop button
  const playRepeated = (ayahs, button) => {
    const items = ayahs.flatMap(a => a ? Array.from({ length: times }, (_, k) => ({ a, k: k + 1, r: n + ':' + a })) : [{ a: 0, r: '1:1' }]);
    const bar = $('#boNow'), count = $('#boCount');
    playSequence(items.map(it => KidsRecitation.url(it.r)), button, items.map(it => ayahUrl(it.r, RECITERS[0].klasor)), i => {
      app.querySelectorAll('.bo-ayah.playing').forEach(row => row.classList.remove('playing'));
      recitePlaying = i >= 0; bar.hidden = i < 0; if (i < 0) return;
      const it = items[i], row = it.a ? app.querySelectorAll('.bo-ayah')[it.a - 1] : null;
      count.textContent = it.a ? t('{0}. ayet · {1}/{2}', it.a, it.k, times) : t('Besmele');
      if (row) { row.classList.add('playing'); row.scrollIntoView({ behavior: 'smooth', block: 'center' }); }   // centred: the sticky counter covers the bottom edge
    });
  };
  const all = $('#boPlayAll'); if (all) all.onclick = () => playRepeated((n !== 1 && n !== 9 ? [0] : []).concat(x.ayet.map((_, i) => i + 1)), all);
  app.querySelectorAll('[data-bo-play]').forEach(b => b.onclick = () => playRepeated([+b.dataset.boPlay], b));
  const stop = $('#boStop'); if (stop) stop.onclick = () => stopAudio();
  app.querySelectorAll('[data-bo-times]').forEach(b => b.onclick = () => { stopAudio(); S.ayar.reciteRepeat = +b.dataset.boTimes; saveState(); renderScreen(); });
  app.querySelectorAll('.bo-words .kelime.gizli').forEach(w => w.onclick = () => { if (!recite) w.classList.remove('gizli'); });
  const hint = $('#boHint'); if (hint) hint.onclick = () => { const w = app.querySelector('.bo-words .kelime.gizli'); if (w) w.classList.remove('gizli'); if (!app.querySelector('.bo-words .kelime.gizli')) hint.disabled = true; };
  if (!recite) return;
  bindChest();
  const stillHere = () => reciteState === R && screenStack[screenStack.length - 1][0] === 'reciteToElder' && R.step === 3;
  $('#boAgain').onclick = async () => { if (!(await parentConfirm()) || !stillHere()) return; toast(t('Bir daha çalışalım. Sen yaparsın!')); goStep(0); };
  $('#boApprove').onclick = async () => {
    if (!(await parentConfirm()) || !stillHere()) return;
    const added = awardPearls(n, x.ayet.length); if (added < 0) return;
    renderScreen();
    toast(added ? t('Maşallah! {0} inci kazandın.', added) : t('Maşallah! Bu sûrenin bugünkü incileri zaten sandıkta.'));
    if (added) window.Konfeti.patlat($('#pearlChest'), 40);
  };
};

// ------------------------------------------------------------ entry on "Sûrelerim" and the reward text in the parent area
{
  const surahScreen = EKRAN.cocukSure;
  EKRAN.cocukSure = function () {
    const r = surahScreen.apply(this, arguments), main = app.querySelector('main'), l = reciteList(), v = loadPearls();
    if (!main) return r;
    if (l.length) {
      main.querySelector('.c-kahraman').insertAdjacentHTML('afterend', `<button class="bo-entry" id="boEntry">${pearlIcon(34)}<span><b>${t('Büyüğüme Okuyorum')}</b><small>${t('Oku, büyüğün dinlesin, inci kazan')}</small></span><span aria-hidden="true">›</span></button>`);
      $('#boEntry').onclick = () => openRecite(l.length === 1 ? l[0] : 0);
    }
    if (l.length || v.total || v.reward) { main.insertAdjacentHTML('beforeend', chestCard()); bindChest(); }
    return r;
  };
  const profileScreen = EKRAN.profil;
  EKRAN.profil = function () {
    const r = profileScreen.apply(this, arguments), limit = app.querySelector('main .child-limit');
    if (!isChildProfile() || !limit) return r;
    const v = loadPearls();
    limit.insertAdjacentHTML('afterend', `<section class="kart bo-reward-set"><h3>${t('İnci sandığı ödülü')}</h3><p class="soluk kucukyazi">${t('Sandık {0} inciyle dolar. Ödülü siz seçin; çocuk sandığın altında görür. Yalnız bu cihazda saklanır.', PEARLS_PER_CHEST)}</p>
      <label class="alan"><span>${t('Ödül')}</span><input id="pearlReward" maxlength="${REWARD_MAX_LENGTH}" value="${esc(rewardDraft && rewardDraft.id === AKTIF().id ? rewardDraft.text : v.reward)}" autocomplete="off"></label><div class="satir sola"><button class="btn" id="pearlSave">${t('Kaydet')}</button></div></section>`);
    $('#pearlReward').oninput = e => { rewardDraft = { id: AKTIF().id, text: e.target.value }; };
    $('#pearlSave').onclick = () => { const x = loadPearls(); x.reward = $('#pearlReward').value.trim().slice(0, REWARD_MAX_LENGTH); if (savePearls(x)) { rewardDraft = null; toast(t('Kaydedildi ✓')); } };
    return r;
  };
}
