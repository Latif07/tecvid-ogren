/* Kur'an Yolum — Ramadan: the child's lantern path ("Ramazan Yolu") and the adult Ramadan khatm card.
 * Child: every day of Ramadan has three small tasks (one short surah, two good deeds). A parent confirms the day behind the
 * parent lock; that lights its lantern and puts 3 pearls in the existing chest, once per day. Missed days stay open and are
 * never punished; future days are locked. Progress, the parent's own deed texts and the start-date shift stay on this device,
 * per profile, outside the synced state S (removed together with the pearls, see removePearls).
 * Adult: one khatm that ends on the last day of Ramadan, built on the existing khatm (S.hatim, see sinif-ezber.js). */
'use strict';
const RAMADAN_LEAD_DAYS = 30;     // the entry cards appear this many days before the first fasting day
const RAMADAN_TAIL_DAYS = 3;      // the child's path stays this many days after the last day of Eid
const RAMADAN_PEARLS = 3;
const RAMADAN_MILESTONES = [10, 20];   // plus the last day; celebration only, no extra pearls
const RAMADAN_DEED_LENGTH = 60;
const RAMADAN_MAX_SHARE = 60;    // a khatm needing more pages a day than this is no longer offered
const RAMADAN_SURAHS = [108, 112, 113, 114, 1, 110, 106, 105, 107, 109, 111];   // short surahs shipped with the app (sureler.js)
const RAMADAN_DEEDS = [   // [id, icon, text]; no verse or hadith text, no rulings, no promised rewards, never fasting
  ['table', 'bowl', t('Sofrayı kurmaya yardım et')], ['greet', 'hand', t('Bir büyüğüne selam ver')],
  ['share', 'heart', t('Oyuncağını paylaş')], ['tidy', 'home', t('Odanı topla')],
  ['thank', 'heart', t('Birine teşekkür et')], ['call', 'hand', t('Bir büyüğünün hatırını sor')],
  ['plant', 'leaf', t('Bir çiçeği sula')], ['plate', 'bowl', t('Tabağını mutfağa götür')],
  ['kind', 'heart', t('Birine güzel bir söz söyle')], ['shoes', 'home', t('Ayakkabıları düzgünce diz')],
  ['water', 'bowl', t('Birine bir bardak su getir')], ['card', 'leaf', t('Ailen için bir kart hazırla')],
  ['help', 'hand', t('Evde bir işe yardım et')], ['turn', 'heart', t('Kardeşine ya da arkadaşına sıra ver')],
];
const ramadanKey = id => 'tecvid-ogren.ramadan.' + id;
const addDays = (key, n) => { const d = new Date(key + 'T12:00:00'); d.setDate(d.getDate() + n); return localDateKey(d); };
const ramadanCountdown = n => n === 1 ? t('Ramazan’a 1 gün') : t('Ramazan’a {0} gün', n);
const ramadanDate = key => new Date(key + 'T12:00:00').toLocaleDateString(DIL === 'en' ? 'en-GB' : 'tr-TR', { day: 'numeric', month: 'long' });

// The Ramadan whose window (30 days before … a few days after Eid) holds today, from the app's special days; null otherwise.
// shiftOf(year) is the parent's -1/0/+1 correction of the first day; it moves the days, not the window.
function ramadanSeason(today = isoToday(), shiftOf = () => 0) {
  for (const r of SPECIAL_DAYS.filter(d => d.name === 'Ramazan Başlangıcı')) {
    const eid = SPECIAL_DAYS.find(d => d.name === 'Ramazan Bayramı' && d.from > r.from); if (!eid) continue;
    const year = r.from.slice(0, 4), shift = shiftOf(year), start = addDays(r.from, shift), days = dayDiff(r.from, eid.from);
    const eidStart = addDays(eid.from, shift), eidEnd = addDays(eid.to || eid.from, shift);
    if (dayDiff(today, r.from) > RAMADAN_LEAD_DAYS || dayDiff(eid.to || eid.from, today) > RAMADAN_TAIL_DAYS) continue;
    return { year, shift, start, days, eidStart, eidEnd, day: dayDiff(start, today) + 1 };   // day ≤ 0: not started yet
  }
  return null;
}

// ------------------------------------------------------------ child data (device only, per profile)
function loadRamadan(id = PR.aktif) {
  let v = null; try { v = JSON.parse(localStorage.getItem(ramadanKey(id)) || 'null'); } catch (e) { }
  return Object.assign({ custom: {}, years: {} }, v);
}
function saveRamadan(v) {
  try { localStorage.setItem(ramadanKey(PR.aktif), JSON.stringify(v)); return true; } catch (e) { toast(t('Kaydedilemedi: ') + e.message); return false; }
}
const ramadanYear = (v, year) => v.years[year] || (v.years[year] = { shift: 0, marks: {}, done: {} });
const childSeason = () => { const v = loadRamadan(); return ramadanSeason(isoToday(), y => (v.years[y] || {}).shift || 0); };
// The three tasks of a day; a task is marked by its position (0 surah, 1 and 2 deeds)
function ramadanTasks(day) {
  const n = RAMADAN_SURAHS[(day - 1) % RAMADAN_SURAHS.length];
  return [{ surah: n, icon: 'ear' }].concat([0, 1].map(k => { const d = RAMADAN_DEEDS[(2 * (day - 1) + k) % RAMADAN_DEEDS.length]; return { id: d[0], icon: d[1], text: d[2] }; }));
}
// Confirms one day. The pearls carry their own once-per-day record, so nothing can give them twice
function finishRamadanDay(year, day) {
  const p = loadPearls(), key = year + ':' + day; p.ramadan = p.ramadan || {};
  const added = p.ramadan[key] ? 0 : RAMADAN_PEARLS;
  if (added) { p.ramadan[key] = 1; p.total += added; if (!savePearls(p)) return -1; }
  const v = loadRamadan(); ramadanYear(v, year).done[day] = 1;
  return saveRamadan(v) ? added : -1;
}

// ------------------------------------------------------------ drawings (original; no living beings apart from the app's star mascot)
const rmSvg = (size, body, cls = '') => `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
const RM_ICONS = {
  ear: '<path d="M6 10a6 6 0 1112 0c0 4-4 4-4 8a3.5 3.5 0 01-7 0" fill="none" stroke="#2f6fb8" stroke-width="2.6" stroke-linecap="round"/><circle cx="12" cy="10" r="2.5" fill="#2f6fb8"/>',
  bowl: '<path d="M3 11h18a9 7 0 01-18 0z" fill="#f2a516"/><path d="M9 8q-2-2 0-4M14 8q-2-2 0-4" stroke="#a8772a" stroke-width="2" fill="none" stroke-linecap="round"/>',
  hand: '<path d="M7 21q-4-5-3-10l3 3V5q2-2 3 0v6V4q2-2 3 0v7-5q2-2 3 0v6-3q2-2 3 0v6q0 4-3 6z" fill="#ffd9b0" stroke="#a8652a" stroke-width="1.5"/>',
  heart: '<path d="M12 21C-3 11 6-1 12 7c6-8 15 4 0 14z" fill="#e5568f"/>',
  home: '<path d="M3 11l9-8 9 8v10H3z" fill="#ffe9b0" stroke="#a8772a" stroke-width="1.8" stroke-linejoin="round"/><rect x="10" y="14" width="4" height="7" fill="#a8772a"/>',
  leaf: '<path d="M4 20C4 9 11 4 20 4c0 10-6 16-16 16z" fill="#7fce9a" stroke="#1f7a52" stroke-width="1.6"/><path d="M4 20L14 10" stroke="#1f7a52" stroke-width="1.6"/>',
};
const rmIcon = (name, size = 28) => rmSvg(size, RM_ICONS[name]);
const rmLock = size => rmSvg(size, '<rect x="4" y="10" width="16" height="11" rx="3" fill="#ffd24a"/><path d="M8 10V8a4 4 0 018 0v2" stroke="#ffd24a" stroke-width="2.5" fill="none"/>');
// state: 'done' (lit), 'open' (waiting to be lit), 'locked' (a future day)
function lanternSvg(state, width) {
  const [line, frame, glass] = state === 'done' ? ['#ffd24a', '#e8a62a', '#ffe58a'] : state === 'open' ? ['#ffd24a', '#e8a62a', '#4a5390'] : ['#8b93b8', '#5b638f', '#3d467a'];
  const flame = state === 'done' ? '<path d="M30 33q9 11 0 19q-9-8 0-19z" fill="#ff8a2a"/><path d="M30 42q4 5 0 9q-4-4 0-9z" fill="#fff3b0"/>' : '';
  return `<svg width="${width}" height="${Math.round(width * 1.3)}" viewBox="0 0 60 78" aria-hidden="true">${state === 'done' ? '<circle cx="30" cy="44" r="30" fill="#ffd24a" opacity=".22"/>' : ''}<path d="M30 2a7 7 0 017 7H23a7 7 0 017-7z" fill="none" stroke="${line}" stroke-width="3"/><path d="M14 22L30 9l16 13z" fill="${frame}"/><path d="M12 22h36l-5 40H17z" fill="${glass}" stroke="${frame}" stroke-width="3" stroke-linejoin="round"/><path d="M24 23l2 38M36 23l-2 38" stroke="${frame}" stroke-width="2"/>${flame}<path d="M15 62h30l-4 8H19z" fill="${frame}"/></svg>`;
}
const rmChest = '<svg width="44" height="38" viewBox="0 0 60 50" aria-hidden="true"><path d="M5 22q0-18 25-18t25 18z" fill="#a0522d" stroke="#ffd24a" stroke-width="3"/><rect x="5" y="22" width="50" height="24" rx="4" fill="#8a4425" stroke="#ffd24a" stroke-width="3"/><rect x="25" y="17" width="10" height="13" rx="3" fill="#ffd24a"/></svg>';
const rmMoon = '<svg width="52" height="52" viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="26" fill="#2f3a70"/><path d="M30 4a26 26 0 010 52 12 26 0 000-52z" fill="#fff1b8"/></svg>';
const RM_X = [22, 70, 34, 72, 28, 62];   // zig-zag of the path, in % of the sky width
const RM_STEP = 88;

// ------------------------------------------------------------ the child's screen
let ramadanView = { day: 0, open: false, parent: false };   // day 0: follow today; parent panel: deedDay, draft
function openRamadanPath() { ramadanView = { day: 0, open: false, parent: false }; navigateTo('ramadanPath'); }

function ramadanSky(season, data, selected) {
  const days = season.days, height = days * RM_STEP + 110, y = d => height - 62 - (d - 1) * RM_STEP, x = d => RM_X[(d - 1) % RM_X.length];
  const today = Math.min(days, season.day);
  let path = `M${x(1)} ${y(1)}`;
  for (let d = 2; d <= days; d++) path += ` C${x(d - 1)} ${y(d - 1) - 50} ${x(d)} ${y(d) + 50} ${x(d)} ${y(d)}`;
  const nodes = [];
  for (let d = 1; d <= days; d++) {
    const done = !!data.done[d], locked = d > season.day, state = done ? 'done' : locked ? 'locked' : 'open';
    const label = `${t('{0}. gün', d)}, ${done ? t('fener yandı') : locked ? t('henüz açılmadı') : t('yapılabilir')}`;
    nodes.push(`<button class="rm-node ${state}${d === today ? ' today' : ''}${d === selected ? ' on' : ''}" style="left:${x(d)}%;top:${y(d)}px" data-rm-day="${d}" aria-label="${label}"${d === selected ? ' aria-current="true"' : ''}${locked ? ' disabled' : ''}>${lanternSvg(state, d === today ? 58 : 46)}<i>${d}</i>${done ? '<s aria-hidden="true">✓</s>' : ''}</button>`);
    // On today's milestone the chest and the mascot share the free side of the row
    const gift = RAMADAN_MILESTONES.includes(d) || d === days, side = x(d) > 50 ? -1 : 1;
    if (gift) nodes.push(`<span class="rm-gift" style="left:${x(d) + side * (d === today ? 26 : 32)}%;top:${y(d)}px">${rmChest}<small>${d === days ? t('Son gün sandığı') : t('{0}. gün sandığı', d)}</small></span>`);
    if (d === today) {
      nodes.push(`<span class="rm-here" style="left:${x(d) + side * (gift ? 51 : 30)}%;top:${y(d)}px">${window.MASKOT(46)}<small>${t('Buradasın!')}</small></span>`);
    }
  }
  return `<div class="rm-scroll" id="rmSky"><div class="rm-path" style="height:${height}px"><svg viewBox="0 0 100 ${height}" preserveAspectRatio="none" width="100%" height="${height}" aria-hidden="true"><path d="${path}" fill="none" stroke="#ffe9a8" stroke-width="6" stroke-linecap="round" stroke-dasharray="1 15" vector-effect="non-scaling-stroke"/></svg>${nodes.join('')}</div></div>`;
}

function ramadanTaskSheet(season, data, day) {
  const tasks = ramadanTasks(day), done = !!data.done[day], marks = data.marks[day] || [], custom = loadRamadan().custom;
  const count = done ? 3 : tasks.filter((_, i) => marks[i]).length;
  const rows = tasks.map((task, i) => {
    const on = done || !!marks[i], title = task.surah ? t('{0} sûresini dinle ya da oku', esc(surahNumberName(task.surah))) : esc(custom[task.id] || task.text);
    const icon = task.surah ? `<button class="rm-ic rm-open" id="rmSurahOpen" aria-expanded="${ramadanView.open}" aria-label="${t('Sûreyi aç')}">${rmIcon('ear')}</button>` : `<span class="rm-ic">${rmIcon(task.icon)}</span>`;
    let panel = '';
    if (task.surah && ramadanView.open) {
      const x = SURAH(task.surah);
      panel = `<div class="rm-surah"><button class="btn genis c-btn" id="rmPlay">▶ ${t('Dinle')}</button>${task.surah !== 1 ? `<p class="besmele" dir="rtl" lang="ar">${esc(trBasmala() || window.BESMELE || '')}</p>` : ''}<p class="ayet" dir="rtl" lang="ar">${x.ayet.map((_, k) => `${esc(ayahText(task.surah + ':' + (k + 1)))} <span class="rm-no">﴿${(k + 1).toLocaleString('ar-EG')}﴾</span>`).join(' ')}</p></div>`;
    }
    return `<div class="rm-task${on ? ' ok' : ''}">${icon}<p>${title}<small>${task.surah ? t('Dinlemek için kulağa dokun') : t('Anne-baba onaylar')}</small></p><button class="rm-check" data-rm-task="${i}" aria-pressed="${on}" aria-label="${title}"${done ? ' disabled' : ''}>✓</button></div>${panel}`;
  }).join('');
  return `<h2>${day === Math.min(season.days, season.day) && season.day <= season.days ? t('Bugünün 3 güzel işi') : t('{0}. günün 3 güzel işi', day)} <em id="rmCount">${count}/3</em></h2>${rows}
    ${done ? `<p class="rm-note rm-lit">🏮 ${t('{0}. fener yandı! Maşallah!', day)}</p>`
      : `<button class="btn genis c-btn" id="rmConfirm"${count < 3 ? ' disabled' : ''}>🔒 ${t('Anne-baba onaylasın')}</button><p class="rm-note">${t('Üçü bitince {0}. fener yanar · +3 inci', day)}</p>`}`;
}

function ramadanParentPanel(season, day, draft) {
  const custom = Object.assign({}, loadRamadan().custom, draft);
  return `<h2>${t('Anne-baba bölümü')}</h2>
    <p class="rm-label">${t('İlk oruç günü: {0}', ramadanDate(season.start))}</p>
    <div class="rm-shift">${[[-1, t('1 gün erken')], [0, t('Takvimdeki gün')], [1, t('1 gün geç')]].map(([v, label]) => `<button data-rm-shift="${v}" aria-pressed="${season.shift === v}">${label}</button>`).join('')}</div>
    ${day ? `<p class="rm-label">${t('{0}. günün güzel işleri. Kendi cümlenizi yazabilirsiniz; o iş geçtiği her günde böyle görünür.', day)}</p>
      ${ramadanTasks(day).slice(1).map(task => `<label class="alan"><span>${esc(task.text)}</span><input data-rm-deed="${task.id}" maxlength="${RAMADAN_DEED_LENGTH}" value="${esc(custom[task.id] || '')}" placeholder="${esc(task.text)}" autocomplete="off"></label>`).join('')}` : ''}
    <div class="rm-actions">${day ? `<button class="btn" id="rmSave">${t('Kaydet')}</button>` : ''}<button class="btn ikincil" id="rmClose">${t('Kapat')}</button></div>`;
}

function ramadanParty(day, last) {
  const d = document.createElement('div'); d.className = 'modal-arka rm-party';
  d.innerHTML = `<div class="modal kart" role="dialog" aria-modal="true">${window.MASKOT(80, 'zipla')}<h2>${last ? t('Son gün sandığı açıldı!') : t('{0}. gün sandığı açıldı!', day)}</h2><p>${t('Maşallah! Ne güzel ilerliyorsun.')}</p><button class="btn genis">${t('Tamam')}</button></div>`;
  document.body.appendChild(d);
  d.querySelector('button').onclick = () => d.remove();
  window.Konfeti.kutla();
}

EKRAN.ramadanPath = function () {
  if (!isChildProfile()) return homePage();
  document.querySelectorAll('.rm-party').forEach(x => x.remove());
  const season = childSeason();
  if (!season) return homePage();
  const ui = CHILD_MODE.ui;
  ui.applySoundSettings();
  const data = ramadanYear(loadRamadan(), season.year), view = ramadanView;
  const today = Math.max(0, Math.min(season.days, season.day));
  const day = view.day && view.day <= today ? view.day : today;
  const oldSky = $('#rmSky'), keep = oldSky && oldSky.dataset.day === String(day) ? oldSky.scrollTop : null;
  const pearls = Math.min(PEARLS_PER_CHEST, chestPearls(loadPearls()));
  const eid = dayDiff(season.eidStart, isoToday()) >= 0;
  const headline = season.day <= 0 ? ramadanCountdown(1 - season.day) : eid ? t('İyi bayramlar!') : t('{0}. gün', today);
  const sheet = view.parent ? ramadanParentPanel(season, view.deedDay, view.draft)
    : day ? ramadanTaskSheet(season, data, day)
      : `<h2>${t('Fenerlerin seni bekliyor')}</h2><p>${t('Ramazan başlayınca her gün 3 güzel iş burada olacak. İlk gün: {0}', ramadanDate(season.start))}</p>`;
  app.innerHTML = `${pageHeader(t('Ramazan Yolu'), true, `<span class="bo-pill" aria-label="${t('{0} inci', pearls)}">${pearlIcon(20)} ${pearls}</span><button class="rm-lockbtn" id="rmParent" aria-label="${t('Anne-baba bölümü')}">${rmLock(20)}</button>`)}
    <main class="cocuk-ekran rm"><section class="rm-sky"><div class="rm-moon">${rmMoon}<span>${headline}<small>${t('{0} günün {1} feneri yandı', season.days, Object.keys(data.done).length)}</small></span></div>${ramadanSky(season, data, day)}</section>
    <section class="rm-sheet">${sheet}</section></main>`;

  const sky = $('#rmSky'); sky.dataset.day = day;
  sky.scrollTop = keep !== null ? keep : (season.days - Math.max(1, day)) * RM_STEP + 110 - sky.clientHeight / 2 - 26;
  const redraw = () => { stopAudio(); renderScreen(); };
  app.querySelectorAll('[data-rm-day]').forEach(b => b.onclick = () => { ramadanView = { day: +b.dataset.rmDay, open: false, parent: false }; redraw(); });
  const stillHere = () => ramadanView === view && screenStack[screenStack.length - 1][0] === 'ramadanPath';
  $('#rmParent').onclick = async () => { if (!(await parentConfirm()) || !stillHere()) return; view.parent = true; view.deedDay = day; view.draft = {}; redraw(); $('.rm-sheet').scrollIntoView(); };

  if (view.parent) {
    app.querySelectorAll('[data-rm-shift]').forEach(b => b.onclick = () => {
      app.querySelectorAll('[data-rm-deed]').forEach(i => { view.draft[i.dataset.rmDeed] = i.value; });
      const v = loadRamadan(); ramadanYear(v, season.year).shift = +b.dataset.rmShift;
      if (saveRamadan(v)) redraw();
    });
    const save = $('#rmSave'); if (save) save.onclick = () => {
      const v = loadRamadan();
      app.querySelectorAll('[data-rm-deed]').forEach(i => { const text = i.value.trim().slice(0, RAMADAN_DEED_LENGTH); if (text) v.custom[i.dataset.rmDeed] = text; else delete v.custom[i.dataset.rmDeed]; });
      if (saveRamadan(v)) { toast(t('Kaydedildi ✓')); view.parent = false; redraw(); }
    };
    $('#rmClose').onclick = () => { view.parent = false; redraw(); };
    return;
  }
  if (!day) return;
  const n = ramadanTasks(day)[0].surah;
  const open = $('#rmSurahOpen'); if (open) open.onclick = () => { view.open = !view.open; redraw(); };
  const play = $('#rmPlay'); if (play) play.onclick = () => playSequence((n !== 1 ? [ayahUrl('1:1')] : []).concat(SURAH(n).ayet.map((_, i) => ayahUrl(n + ':' + (i + 1)))), play);
  // Ticks are updated in place, so a surah that is playing keeps playing
  app.querySelectorAll('[data-rm-task]').forEach(b => b.onclick = () => {
    const v = loadRamadan(), y = ramadanYear(v, season.year), marks = y.marks[day] || [false, false, false], i = +b.dataset.rmTask;
    marks[i] = !marks[i]; y.marks[day] = marks;
    if (!saveRamadan(v)) return;
    const count = marks.filter(Boolean).length;
    b.setAttribute('aria-pressed', marks[i]); b.closest('.rm-task').classList.toggle('ok', marks[i]);
    $('#rmCount').textContent = count + '/3';
    const c = $('#rmConfirm'); if (c) c.disabled = count < 3;
    ui.tick(marks[i]);
  });
  const confirm_ = $('#rmConfirm'); if (confirm_) confirm_.onclick = async () => {
    if (!(await parentConfirm()) || !stillHere()) return;
    if (((ramadanYear(loadRamadan(), season.year).marks[day]) || []).filter(Boolean).length < 3) return;
    const added = finishRamadanDay(season.year, day); if (added < 0) return;
    redraw();
    toast(added ? t('Maşallah! {0} inci kazandın.', added) : t('Kaydedildi ✓'));
    if (RAMADAN_MILESTONES.includes(day) || day === season.days) ramadanParty(day, day === season.days);
    else window.Konfeti.patlat($('.rm-lit'), 40);
  };
};

// Entry card on the child's journey screen
{
  const journey = EKRAN.cocuk;
  EKRAN.cocuk = function () {
    const r = journey.apply(this, arguments), hero = app.querySelector('main .c-kahraman'), season = isChildProfile() && childSeason();
    if (!hero || !season) return r;
    const line = season.day <= 0 ? ramadanCountdown(1 - season.day) : dayDiff(season.eidStart, isoToday()) >= 0 ? t('İyi bayramlar!') : (ramadanYear(loadRamadan(), season.year).done[Math.min(season.day, season.days)] ? t('{0}. gün: fenerin yandı', season.day) : t('{0}. gün: fenerini yak', season.day));
    hero.insertAdjacentHTML('afterend', `<button class="bo-entry rm-entry" id="rmEntry">${lanternSvg('done', 34)}<span><b>${t('Ramazan Yolu')}</b><small>${line}</small></span><span aria-hidden="true">›</span></button>`);
    $('#rmEntry').onclick = openRamadanPath;
    return r;
  };
}

// ------------------------------------------------------------ adult: the Ramadan khatm
// The season in which the khatm is offered: from 30 days before until the last day of Ramadan
function ramadanKhatmSeason() {
  const s = ramadanSeason();
  return s && s.day <= s.days ? s : null;
}
const isRamadanKhatm = s => !!S.hatim && S.hatim.ramadan === s.year;
// dismissible: the home card can be put away for this year; "Sayfa ve hatim" always offers it
function ramadanKhatmCard(dismissible = true) {
  const s = ramadanKhatmSeason();
  if (!s || isChildProfile() || (dismissible && S.ayar.ramadanHidden === s.year)) return '';
  const close = dismissible ? `<button class="btn kucuk ikincil" id="rmKhatmHide">${t('Gizle')}</button>` : '';
  let body, button = '';
  if (isRamadanKhatm(s)) {
    const k = khatmStatus(), read = k.h.sayfa - (k.h.day === isoToday() ? k.h.dayStart : k.h.sayfa);
    body = k.bitti ? `<p>${t('Ramazan hatmini bitirdin. Allah kabul etsin! 🤲')}</p>`
      : `<p>${t('Bugün {0}/{1} sayfa · hatimde {2}/604', read, k.gunluk, k.h.sayfa)}</p>`;
    if (!k.bitti) button = `<button class="btn kucuk" data-git="sayfa|${k.h.sayfa + 1}">${t('Sayfayı oku')}</button>`;
  } else if (s.day <= 0) {
    body = `<p>${ramadanCountdown(1 - s.day)}. ${t('{0} günde bir hatim için günde {1} sayfa okumak yeter. İlk Ramazan günü buradan başlatabilirsin.', s.days, Math.ceil(604 / s.days))}</p>`;
  } else {
    const left = s.days - s.day + 1;
    if (Math.ceil(604 / left) > RAMADAN_MAX_SHARE) return '';
    body = `<p>${t('Bayramdan önce bitirmek için kalan {0} günde, günde {1} sayfa.', left, Math.ceil(604 / left))}</p>`;
    button = `<button class="btn kucuk" id="rmKhatmStart">${t('Ramazan hatmini başlat')}</button>`;
  }
  return `<section class="kart rm-khatm"><h2>🌙 ${t('Ramazan hatmi')}</h2>${body}${button || close ? `<div class="satir sola">${button}${close}</div>` : ''}</section>`;
}
function bindRamadanKhatm() {
  const hide = $('#rmKhatmHide'); if (hide) hide.onclick = () => { S.ayar.ramadanHidden = ramadanKhatmSeason().year; saveState(); renderScreen(); };
  const start = $('#rmKhatmStart'); if (start) start.onclick = async () => {
    // A khatm the user already has is never replaced without asking
    if (S.hatim && !(await confirmDialog(t('Ramazan hatmi başlatılsın mı?'), t('Zaten bir hatmin var ({0}/604 sayfa). Ramazan hatmi başlarsa o hatmin ilerlemesi silinir.', S.hatim.sayfa), t('Başlat')))) return;
    const s = ramadanKhatmSeason(); if (!s || s.day < 1) return;
    S.hatim = { bas: isoToday(), gun: s.days - s.day + 1, sayfa: 0, ramadan: s.year, t: nowMs() }; saveState(); renderScreen();
  };
}
{
  const khatmScreen = EKRAN.hatim;
  EKRAN.hatim = function () {
    const r = khatmScreen.apply(this, arguments), main = app.querySelector('main'), s = ramadanKhatmSeason();
    if (main && s && !isRamadanKhatm(s)) { main.insertAdjacentHTML('afterbegin', ramadanKhatmCard(false)); bindRamadanKhatm(); }
    return r;
  };
}
