/* Kur'an Yolum — child mode "Oyunlar" tab and its games. Each gives stars through the child star system (never pearls), without a timer.
 * "İnci Dalgıcı": hear a letter, tap the bubble that holds it.
 * "Ayet Treni": hear the ayahs of a short surah and hitch the wagons in order. The Qur'an text is shown as it is; a wrong wagon only bounces back.
 * "Harf Gökyüzü": tap scattered letters in Elif-Ba order; they rise into the night sky and draw a lantern or a boat.
 * "Harf Bahçesi": memory matching; turning a card says the letter, each pair opens a flower. Older children pair the initial and medial form.
 * "İkiz Harfler": hear a letter, pick it among its look-alikes that differ by their dots.
 * "Kelime Köprüsü": put the shuffled letters of a short Qur'an word in order; then the word is shown as it is and the reciter says it.
 * "Âyet Avcısı": the reciter says one word and the child finds it in a short surah.
 * Respect for the letters: nothing is popped or broken; a right one rises, a wrong one only fades or shakes. */
'use strict';
const DIVER_QUESTIONS = 5;
// Letters that sound alike are never offered together
const DIVER_SOUND_ALIKE = ['اع', 'سصث', 'زذظ', 'تط', 'كق', 'هحخ', 'دض', 'ضظ'];
// Letters that share a shape and differ by their dots
const TWIN_FAMILIES = ['بتث', 'جحخ', 'دذ', 'رز', 'سش', 'صض', 'طظ', 'عغ', 'فق'];
let diverState = null;   // { list: [{ target, options }], i, mistakes, missed, done, stars, sticker }
function diverQuestions() {
  const letters = CHILD_MODE.ui.letters.filter(h => h !== 'لا');
  const alike = (a, b) => DIVER_SOUND_ALIKE.some(g => g.includes(a) && g.includes(b));
  return shuffle(letters).slice(0, DIVER_QUESTIONS).map(target => {
    const options = [target];
    for (const h of shuffle(letters)) { if (options.length === 3) break; if (!options.some(o => o === h || alike(o, h))) options.push(h); }
    return { target, options: shuffle(options) };
  });
}
const newDive = () => ({ list: diverQuestions(), i: 0, mistakes: 0, missed: false, done: false });

// ------------------------------------------------------------ shared by the games
// Same scale as the journey stations; `young` and `other` are [mistakes allowed for three stars, for two]
function gameStars(mistakes, young = [1, 3], other = [0, 2]) {
  const [three, two] = CHILD_MODE.ui.isYoungChild() ? young : other;
  return mistakes <= three ? 3 : mistakes <= two ? 2 : 1;
}
const gameDoneHTML = G => `<article class="kart c-kart c-bitti">${window.MASKOT(80, 'zipla')}<div class="c-yildizlar buyuk">${[1, 2, 3].map(k => `<span class="${k <= G.stars ? 'dolu' : ''}" style="--g:${k * .18}s">★</span>`).join('')}</div>
  <h2>${esc(CHILD_MODE.ui.praise())}</h2>${G.sticker ? `<p class="c-yeni-cikartma">${t('Yeni çıkartma kazandın:')} <span>${G.sticker}</span></p>` : ''}</article>`;
const gameEndButtons = (again = 'gameAgain') => `<div class="satir"><button class="btn ikincil" data-git="geri">${t('Oyunlara dön')}</button><button class="btn" id="${again}">${t('Tekrar oyna')}</button></div>`;
const topScreen = () => screenStack[screenStack.length - 1][0];

const SEA_ART = `<svg viewBox="0 0 362 118" aria-hidden="true" preserveAspectRatio="xMidYMid slice"><rect width="362" height="118" fill="#2a8fc8"/><path d="M0 100q50-18 100 0t100 0 100 0 62-4v22H0z" fill="#f2d596"/>${[[70, 62, 'ب'], [180, 46, 'ت'], [292, 66, 'ث']].map(([x, y, h]) => `<circle cx="${x}" cy="${y}" r="31" fill="#fff" stroke="#c9ecff" stroke-width="4"/><text x="${x}" y="${y + 9}" text-anchor="middle" font-family="Mushaf" font-size="38" fill="#0c3b2e">${h}</text>`).join('')}</svg>`;
const childTopBar = () => `${CHILD_MODE.ui.muteButton()}${CHILD_MODE.ui.parentButton()}<span class="c-ust-yildiz">★ ${CHILD_MODE.toplamYildiz()}</span>`;

const TRAIN_ART = `<svg viewBox="0 0 362 118" aria-hidden="true" preserveAspectRatio="xMidYMid slice"><rect width="362" height="118" fill="#ffc98a"/><circle cx="315" cy="30" r="17" fill="#fff3b0"/><path d="M0 90q90-45 180 0t182-6v34H0z" fill="#63b36b"/><path d="M0 100h362" stroke="#7a4a2a" stroke-width="5"/><g><rect x="14" y="54" width="68" height="38" rx="10" fill="#d6483b"/><rect x="50" y="34" width="32" height="28" rx="6" fill="#b93428"/><rect x="58" y="40" width="16" height="14" rx="3" fill="#fff1b8"/><rect x="22" y="40" width="12" height="18" fill="#7a2a22"/></g>${[[94, '#2f86e0', '1'], [182, '#8250e0', '2'], [270, '#a8976a', '?']].map(([x, c, n]) => `<rect x="${x}" y="52" width="78" height="40" rx="10" fill="${c}"/><text x="${x + 39}" y="81" text-anchor="middle" font-size="24" font-weight="900" fill="#fff">${n}</text>`).join('')}${[30, 66, 112, 154, 200, 242, 290, 332].map(x => `<circle cx="${x}" cy="96" r="9" fill="#2b2b33" stroke="#ffd24a" stroke-width="3"/>`).join('')}</svg>`;
const skyDots = (n, w, h) => Array.from({ length: n }, (_, i) => `<circle cx="${(i * 97) % w}" cy="${(i * 53) % h}" r="1.3" fill="#fff" opacity=".6"/>`).join('');
const SKY_ART = `<svg viewBox="0 0 362 118" aria-hidden="true" preserveAspectRatio="xMidYMid slice"><rect width="362" height="118" fill="#2d2a6e"/>${skyDots(40, 362, 118)}<path d="M60 92L92 52 140 28 196 44" fill="none" stroke="#ffd24a" stroke-width="3"/><path d="M196 44L232 86 300 70" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-dasharray="4 6"/>${[[60, 92, 'ا'], [92, 52, 'ب'], [140, 28, 'ت'], [196, 44, 'ث'], [232, 86, 'ج'], [300, 70, 'ح']].map(([x, y, h], i) => `<circle cx="${x}" cy="${y}" r="19" fill="${i < 3 ? '#ffd24a' : '#fffaf0'}" stroke="#d9890b" stroke-width="2"/><text x="${x}" y="${y + 7}" text-anchor="middle" font-family="Mushaf" font-size="24" fill="#0c3b2e">${h}</text>`).join('')}</svg>`;
const FLOWER_COLORS = ['#ff6f91', '#ffb020', '#8a63e8', '#2f9be8', '#f2554a', '#ff8a3d'];
// A flower without a face, drawn around (0, 0)
const flowerHead = (color, r) => `${[0, 60, 120, 180, 240, 300].map(a => `<ellipse cx="0" cy="${-r}" rx="${r * .62}" ry="${r}" fill="${color}" stroke="#fff" stroke-width="1.5" transform="rotate(${a})"/>`).join('')}<circle r="${r * .7}" fill="#ffe066" stroke="#d9890b" stroke-width="1.5"/>`;
const GARDEN_ART = `<svg viewBox="0 0 362 118" aria-hidden="true" preserveAspectRatio="xMidYMid slice"><rect width="362" height="118" fill="#bfe9ff"/><path d="M0 92q90-24 180 0t182-4v30H0z" fill="#58b368"/>${[[40, 56, 0], [318, 50, 2], [280, 76, 4]].map(([x, y, c]) => `<path d="M${x} ${y}V104" stroke="#2f7d46" stroke-width="4"/><g transform="translate(${x} ${y})">${flowerHead(FLOWER_COLORS[c], 12)}</g>`).join('')}${[[92, -6, 'ب'], [156, 5, 'ب']].map(([x, a, h]) => `<g transform="rotate(${a} ${x + 27} 58)"><rect x="${x}" y="22" width="54" height="72" rx="10" fill="#fffaf0" stroke="#d9890b" stroke-width="3"/><text x="${x + 27}" y="68" text-anchor="middle" font-family="Mushaf" font-size="38" fill="#0c3b2e">${h}</text></g>`).join('')}<rect x="220" y="22" width="54" height="72" rx="10" fill="#1f8f62" stroke="#fff" stroke-width="3"/><g transform="translate(247 58)">${flowerHead('#8fe0b4', 9)}</g></svg>`;
const TWINS_ART = `<svg viewBox="0 0 362 118" aria-hidden="true" preserveAspectRatio="xMidYMid slice"><rect width="362" height="118" fill="#ffd9e8"/><path d="M0 96q90-26 180 0t182-4v26H0z" fill="#7cc36a"/>${[[82, 58, 'ج', 3], [181, 46, 'ح', 1], [280, 58, 'خ', 2]].map(([x, y, h, c]) => `<path d="M${x} ${y}V108" stroke="#2f7d46" stroke-width="5"/><g transform="translate(${x} ${y})">${flowerHead(FLOWER_COLORS[c], 25)}<circle r="27" fill="#fffaf0" stroke="#d9890b" stroke-width="3"/><text y="8" text-anchor="middle" font-family="Mushaf" font-size="34" fill="#0c3b2e">${h}</text></g>`).join('')}</svg>`;
const BRIDGE_ART = `<svg viewBox="0 0 362 118" aria-hidden="true" preserveAspectRatio="xMidYMid slice"><rect width="362" height="118" fill="#cdeeff"/><path d="M0 80h362v38H0z" fill="#2a8fc8"/><path d="M0 100q30-8 60 0t60 0 60 0 60 0 60 0 62 0" fill="none" stroke="#bfe6ff" stroke-width="3"/><path d="M0 66h52v52H0zM310 66h52v52h-52z" fill="#58b368"/><path d="M52 44q129-34 258 0" fill="none" stroke="#7a4a2a" stroke-width="4"/>${[[62, 62, 'ب'], [146, 55, 'ت'], [230, 62, null]].map(([x, y, h]) => h ? `<rect x="${x}" y="${y}" width="72" height="30" rx="7" fill="#c98a4b" stroke="#7a4a2a" stroke-width="3"/><circle cx="${x + 36}" cy="${y - 4}" r="21" fill="#fffaf0" stroke="#d9890b" stroke-width="3"/><text x="${x + 36}" y="${y + 3}" text-anchor="middle" font-family="Mushaf" font-size="28" fill="#0c3b2e">${h}</text>` : `<rect x="${x}" y="${y}" width="72" height="30" rx="7" fill="none" stroke="#7a4a2a" stroke-width="3" stroke-dasharray="6 6"/>`).join('')}</svg>`;
const HUNT_ART = `<svg viewBox="0 0 362 118" aria-hidden="true" preserveAspectRatio="xMidYMid slice"><rect width="362" height="118" fill="#1f7a74"/>${[[268, 20, 62], [190, 20, 66], [104, 20, 74], [28, 20, 64], [240, 66, 90], [150, 66, 78], [52, 66, 86]].map(([x, y, w], i) => `<rect x="${x}" y="${y}" width="${w}" height="32" rx="10" fill="${i === 2 ? '#ffd24a' : '#fffaf0'}"/><path d="M${x + 12} ${y + 17}h${w - 24}" stroke="${i === 2 ? '#8a5a00' : '#9bbcb5'}" stroke-width="7" stroke-linecap="round"/>`).join('')}<circle cx="141" cy="36" r="34" fill="#fff" fill-opacity=".18" stroke="#ff8a3d" stroke-width="8"/><path d="M166 61l34 34" stroke="#ff8a3d" stroke-width="13" stroke-linecap="round"/></svg>`;
const GAME_CARDS = [
  { id: 'diver', art: () => SEA_ART, title: () => t('İnci Dalgıcı'), text: () => t('Dinle, doğru harfe dokun'), button: 'dvStart', open: () => { diverState = newDive(); navigateTo('pearlDiver'); } },
  { id: 'train', art: () => TRAIN_ART, title: () => t('Ayet Treni'), text: () => t('Dinle, vagonları sıraya diz'), button: 'trainStart', open: () => { trainState = newTrain(trainState && trainState.n); navigateTo('ayahTrain'); } },
  { id: 'sky', art: () => SKY_ART, title: () => t('Harf Gökyüzü'), text: () => t('Harfleri sırayla birleştir'), button: 'skyStart', open: () => { skyState = newSky(); navigateTo('letterSky'); } },
  { id: 'garden', art: () => GARDEN_ART, title: () => t('Harf Bahçesi'), text: () => t('Kartları çevir, eşini bul'), button: 'gardenStart', open: () => { gardenState = newGarden(); navigateTo('letterGarden'); } },
  { id: 'twins', art: () => TWINS_ART, title: () => t('İkiz Harfler'), text: () => t('Dinle, doğru noktalı harfi seç'), button: 'twinStart', open: () => { twinState = newTwins(); navigateTo('twinLetters'); } },
  { id: 'bridge', art: () => BRIDGE_ART, title: () => t('Kelime Köprüsü'), text: () => t('Harfleri diz, köprüyü kur'), button: 'bridgeStart', open: () => { bridgeState = newBridge(bridgeState && bridgeState.n); navigateTo('wordBridge'); } },
  { id: 'hunt', art: () => HUNT_ART, title: () => t('Âyet Avcısı'), text: () => t('Kelimeyi dinle, sûrede bul'), button: 'huntStart', open: () => { huntState = newHunt(huntState && huntState.n); navigateTo('ayahHunt'); } }
];

EKRAN.cocukOyun = function () {
  if (!isChildProfile()) return homePage();
  CHILD_MODE.ui.applySoundSettings();
  app.innerHTML = `${pageHeader(t('Oyunlar'), false, childTopBar())}<main class="cocuk-ekran">${GAME_CARDS.map(g => {
    const best = CHILD_MODE.yildiz(g.id);
    return `<article class="dv-game ${g.id}">${g.art()}<div><span><h2>${g.title()}</h2><p>${g.text()}</p>${best ? `<span class="dv-best" aria-label="${t('{0} yıldız', best)}">${'★'.repeat(best)}${'☆'.repeat(3 - best)}</span>` : ''}</span><button class="dv-play" id="${g.button}">${t('Oyna')}</button></div></article>`;
  }).join('')}</main>`;
  GAME_CARDS.forEach(g => { $('#' + g.button).onclick = g.open; });
};

EKRAN.pearlDiver = function () {
  if (!isChildProfile()) return homePage();
  const ui = CHILD_MODE.ui;
  ui.applySoundSettings();
  if (!diverState) diverState = newDive();
  const G = diverState, header = pageHeader(t('İnci Dalgıcı'), true, ui.muteButton());
  if (G.done) {
    app.innerHTML = `${header}<main class="cocuk-ekran">${gameDoneHTML(G)}${gameEndButtons('dvAgain')}</main>`;
    $('#dvAgain').onclick = () => { diverState = newDive(); renderScreen(); };
    return;
  }
  const q = G.list[G.i];
  app.innerHTML = `${header}<main class="cocuk-ekran"><p class="dv-count">${t('Soru {0} / {1}', G.i + 1, G.list.length)}</p>
    <button class="btn genis c-btn" id="dvListen">🔊 ${t('Harfi dinle')}</button>
    <div class="dv-sea">${q.options.map((h, k) => `<button class="dv-bubble" style="--d:${k * .6}s" data-dv="${h}" aria-label="${esc(ui.letterName(h))}"><span class="ar" lang="ar">${h}</span></button>`).join('')}</div>
    <p class="dv-note" role="status"></p></main>`;
  const listen = $('#dvListen'), note = app.querySelector('.dv-note');
  const sound = () => playLetterSound(q.target, listen, true);
  listen.onclick = sound;
  if (!ui.isMuted()) setTimeout(() => { if (diverState === G && G.list[G.i] === q && document.body.contains(listen)) sound(); }, 250);
  let answered = false;
  app.querySelectorAll('[data-dv]').forEach(b => b.onclick = () => {
    if (answered) return;
    if (b.dataset.dv !== q.target) {
      if (!G.missed) { G.missed = true; G.mistakes++; }
      ui.tick(false); b.classList.add('wrong'); b.disabled = true; note.textContent = t('Bir daha dinle ve dene.');
      return;
    }
    answered = true; ui.tick(true); b.classList.add('right'); note.textContent = ui.praise(); window.Konfeti.patlat(b, 16);
    // The last result is kept at once; only the redraw waits, so leaving the screen loses nothing
    const last = G.i + 1 >= G.list.length;
    if (last) { G.done = true; G.stars = gameStars(G.mistakes); G.sticker = CHILD_MODE.recordGame('diver', G.stars); }
    setTimeout(() => {
      if (diverState !== G || G.list[G.i] !== q || topScreen() !== 'pearlDiver') return;
      if (!last) { G.missed = false; G.i++; }
      renderScreen();
      if (last) setTimeout(() => window.Konfeti.kutla(), 200);
    }, 1100);
  });
};

// ------------------------------------------------------------ Ayet Treni
const TRAIN_MIN_AYAHS = 3, TRAIN_MAX_AYAHS = 8;
const TRAIN_FALLBACK = [108, 112, 110, 113];   // built into the app, so their text never needs a download
let trainState = null;   // { n, order, placed, next, mistakes, missed, done, shown, stars, sticker }
// The child's own short surahs; `previous` is not repeated when there is another choice
function newTrain(previous) {
  const own = reciteList().filter(n => ayahCount(n) >= TRAIN_MIN_AYAHS && ayahCount(n) <= TRAIN_MAX_AYAHS);
  const list = own.length ? own : TRAIN_FALLBACK;
  return { n: shuffle(list.length > 1 ? list.filter(n => n !== previous) : list)[0], order: null, placed: [], next: 0, mistakes: 0, missed: false, done: false };
}
// Wagons never start in the solved order (compared by text: two ayahs may read the same)
function trainOrder(ayahs) {
  let order = ayahs.map((_, i) => i);
  for (let tries = 0; tries < 20 && order.every((a, k) => ayahs[a] === ayahs[k]); tries++) order = shuffle(order);
  return order;
}
const trainAyahHTML = (n, text, i) => {
  let o = 0;
  return `<span class="ayet trn-ar" dir="rtl" lang="ar">${text.split(' ').map(w => { const html = wordHTML(n + ':' + (i + 1), w, o); o += w.length + 1; return html; }).join(' ')}</span>`;
};
const locoIcon = '<svg class="trn-loco" viewBox="0 0 64 48" aria-hidden="true"><rect x="4" y="18" width="56" height="20" rx="7" fill="#d6483b"/><rect x="34" y="4" width="22" height="18" rx="4" fill="#b93428"/><rect x="39" y="8" width="12" height="9" rx="2" fill="#fff1b8"/><rect x="11" y="8" width="8" height="11" fill="#7a2a22"/><circle cx="17" cy="40" r="7" fill="#2b2b33" stroke="#ffd24a" stroke-width="2"/><circle cx="46" cy="40" r="7" fill="#2b2b33" stroke="#ffd24a" stroke-width="2"/></svg>';

EKRAN.ayahTrain = function () {
  if (!isChildProfile()) return homePage();
  const ui = CHILD_MODE.ui;
  ui.applySoundSettings();
  if (!trainState) trainState = newTrain();
  const G = trainState, header = pageHeader(t('Ayet Treni'), true, ui.muteButton()), x = SURAH(G.n);
  const here = () => trainState === G && topScreen() === 'ayahTrain';
  if (!x) {
    app.innerHTML = `${header}<main class="cocuk-ekran"><p class="soluk">${t('Yükleniyor…')}</p></main>`;
    // A surah that cannot be opened (offline) is replaced by a built-in one, so the game always starts
    loadSurah(G.n).then(() => { if (here()) renderScreen(); }).catch(() => { if (!here()) return; G.n = shuffle(TRAIN_FALLBACK)[0]; renderScreen(); });
    return;
  }
  if (!G.order) { G.order = trainOrder(x.ayet); G.placed = x.ayet.map(() => null); }
  const url = i => ayahUrl(G.n + ':' + (i + 1)), title = `<h2 class="trn-name">${esc(surahNumberName(G.n))}</h2>`;
  if (G.done && G.shown) {
    app.innerHTML = `${header}<main class="cocuk-ekran">${gameDoneHTML(G)}<section class="trn-done">${title}<button class="btn genis c-btn" id="trnPlayAll">▶ ${t('Treni dinle')}</button>
      ${x.ayet.map((a, i) => `<p><b>${i + 1}</b>${trainAyahHTML(G.n, a, i)}</p>`).join('')}</section>${gameEndButtons()}</main>`;
    $('#trnPlayAll').onclick = e => playSequence(x.ayet.map((_, i) => url(i)), e.currentTarget, x.ayet.map((_, i) => ayahUrl(G.n + ':' + (i + 1), RECITERS[0].klasor)));
    $('#gameAgain').onclick = () => { stopAudio(); trainState = newTrain(G.n); renderScreen(); window.scrollTo(0, 0); };
    return;
  }
  app.innerHTML = `${header}<main class="cocuk-ekran"><section class="trn-top">${title}
      <div class="trn-track">${locoIcon}${x.ayet.map((_, k) => `<button class="trn-slot" data-slot="${k}"></button>`).join('')}</div>
      <p class="trn-note" role="status">${t('Vagonu dinle, sonra trene tak.')}</p>
      <div class="trn-offline" role="alert" hidden><p>${t('Ses açılamadı. İnternete bağlanıp tekrar dene.')}</p><div><button id="trnRetry">${t('Tekrar dene')}</button><button data-git="geri">${t('Oyunlara dön')}</button></div></div></section>
    <div class="trn-yard">${G.order.map((i, k) => `<div class="trn-wagon" data-w="${i}"><button class="trn-listen" aria-label="${t('{0}. vagonu dinle', k + 1)}"><span class="trn-icon" aria-hidden="true">▶</span>${trainAyahHTML(G.n, x.ayet[i], i)}</button><button class="trn-put"><span aria-hidden="true">⬆</span>${t('Trene tak')}</button></div>`).join('')}</div></main>`;
  const note = app.querySelector('.trn-note'), offline = app.querySelector('.trn-offline');
  let retry = null, lockedUntil = 0;   // hitched wagons leave the list, so a double tap must not reach the next one
  const listen = (i, button) => {
    offline.hidden = true; retry = () => listen(i, button);
    cal(url(i), button, ayahUrl(G.n + ':' + (i + 1), RECITERS[0].klasor), null, () => { if (here() && document.body.contains(offline)) offline.hidden = false; });
  };
  $('#trnRetry').onclick = () => retry && retry();
  const paint = () => app.querySelectorAll('[data-slot]').forEach(b => {
    const k = +b.dataset.slot, i = G.placed[k];
    b.textContent = i === null ? (k === G.next ? '?' : '') : k + 1;
    b.className = 'trn-slot' + (i !== null ? ' full' : k === G.next ? ' next' : '');
    b.disabled = i === null;
    b.setAttribute('aria-label', i === null ? t('{0}. vagonun yeri boş', k + 1) : t('{0}. vagonu dinle', k + 1));
    if (i !== null) app.querySelector(`.trn-wagon[data-w="${i}"]`).classList.add('gone');
  });
  paint();
  app.querySelectorAll('[data-slot]').forEach(b => b.onclick = () => listen(G.placed[+b.dataset.slot], b));
  app.querySelectorAll('.trn-wagon').forEach(w => {
    const i = +w.dataset.w, button = w.querySelector('.trn-listen');
    button.onclick = () => listen(i, button);
    w.querySelector('.trn-put').onclick = () => {
      if (G.done || G.placed.includes(i) || Date.now() < lockedUntil) return;
      if (x.ayet[i] !== x.ayet[G.next]) {
        if (!G.missed) { G.missed = true; G.mistakes++; }
        ui.tick(false); note.textContent = t('Bir daha dinle ve dene.');
        w.classList.remove('bounce'); void w.offsetWidth; w.classList.add('bounce');
        return;
      }
      lockedUntil = Date.now() + 500;
      G.placed[G.next++] = i; G.missed = false; ui.tick(true); note.textContent = ui.praise();
      stopAudio(); paint();   // paint rewrites the slots and hides the wagon, so nothing may still be playing on them
      if (G.next < x.ayet.length) return;
      // The result is kept at once; only the celebration waits, so leaving the screen loses nothing
      G.done = true; G.stars = gameStars(G.mistakes); G.sticker = CHILD_MODE.recordGame('train', G.stars);
      setTimeout(() => {
        if (!here() || G.shown) return;
        G.shown = true; renderScreen(); window.scrollTo(0, 0); window.Konfeti.kutla();
      }, 900);
    };
  });
  if (G.done) { G.shown = true; renderScreen(); }   // came back before the celebration was drawn
};

// ------------------------------------------------------------ Harf Gökyüzü
const SKY_ROUND_SIZE = 7;   // 28 letters (without lam-alif) make four rounds that cover the whole alphabet
const SKY_MAX_HINTLESS = 2; // after this many wrong taps the wanted letter glows
// Seven points per shape, in a 300×220 sky; `lines` are drawn when the round is complete
const SKY_SHAPES = [
  { name: () => t('Fener'), points: [[150, 24], [96, 68], [82, 142], [112, 196], [188, 196], [218, 142], [204, 68]], lines: 'M204 68L150 24M96 68H204M112 196H188', fill: 'M150 24L204 68 218 142 188 196H112L82 142 96 68Z' },
  { name: () => t('Kayık'), points: [[38, 136], [88, 194], [212, 194], [262, 136], [150, 136], [150, 26], [232, 102]], lines: 'M38 136H262M232 102L150 136', fill: 'M38 136H262L212 194H88ZM150 26L232 102 150 136Z' }
];
let skyState = null;   // { round, next, mistakes, tries, pool, done, stars, sticker }
const skyLetters = round => CHILD_MODE.ui.letters.filter(h => h !== 'لا').slice(round * SKY_ROUND_SIZE, (round + 1) * SKY_ROUND_SIZE);
const skyRounds = () => Math.ceil(CHILD_MODE.ui.letters.filter(h => h !== 'لا').length / SKY_ROUND_SIZE);
function skyPool(round) {
  const letters = skyLetters(round);
  let pool = shuffle(letters);
  for (let tries = 0; tries < 20 && pool.join() === letters.join(); tries++) pool = shuffle(letters);
  return pool;
}
const newSky = () => ({ round: 0, next: 0, mistakes: 0, tries: 0, pool: skyPool(0), done: false });
function skySVG(G) {
  const letters = skyLetters(G.round), shape = SKY_SHAPES[G.round % SKY_SHAPES.length], p = shape.points, full = G.next >= letters.length;
  const path = list => list.map(([x, y], k) => (k ? 'L' : 'M') + x + ' ' + y).join('');
  return `<svg viewBox="0 0 300 220" role="img" aria-label="${esc(shape.name())}">${skyDots(45, 300, 220)}
    <path d="${path(p)}" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="2" stroke-dasharray="4 6"/>
    ${full ? `<path d="${shape.fill}" fill="#ffd24a" fill-opacity=".28"/>` : ''}
    ${G.next > 1 ? `<path d="${path(p.slice(0, G.next))}" fill="none" stroke="#ffd24a" stroke-width="3"/>` : ''}
    ${full ? `<path d="${shape.lines}" fill="none" stroke="#ffd24a" stroke-width="3"/>` : ''}
    ${p.map(([x, y], k) => k < G.next ? `<g class="sky-lit"><circle cx="${x}" cy="${y}" r="19" fill="#ffd24a" stroke="#d9890b" stroke-width="2"/><text x="${x}" y="${y + 7}" text-anchor="middle" font-family="Mushaf" font-size="24" fill="#0c3b2e">${letters[k]}</text></g>` : `<circle cx="${x}" cy="${y}" r="5" fill="#fff" opacity=".55"/>`).join('')}</svg>`;
}

EKRAN.letterSky = function () {
  if (!isChildProfile()) return homePage();
  const ui = CHILD_MODE.ui;
  ui.applySoundSettings();
  if (!skyState) skyState = newSky();
  const G = skyState, header = pageHeader(t('Harf Gökyüzü'), true, ui.muteButton());
  if (G.done && G.shown) {
    app.innerHTML = `${header}<main class="cocuk-ekran">${gameDoneHTML(G)}${gameEndButtons()}</main>`;
    $('#gameAgain').onclick = () => { skyState = newSky(); renderScreen(); window.scrollTo(0, 0); };
    return;
  }
  const letters = skyLetters(G.round), last = G.round + 1 >= skyRounds(), complete = () => G.next >= letters.length;
  app.innerHTML = `${header}<main class="cocuk-ekran"><p class="dv-count">${t('Tur {0} / {1}', G.round + 1, skyRounds())}</p>
    <button class="btn genis c-btn" id="skyListen">🔊 ${t('Sıradaki harfi dinle')}</button>
    <div class="sky-board">${skySVG(G)}<div class="sky-pool">${G.pool.map(h => `<button class="sky-letter${letters.indexOf(h) < G.next ? ' gone' : ''}" data-sky="${h}" aria-label="${esc(ui.letterName(h))}"><span class="ar" lang="ar">${h}</span></button>`).join('')}</div></div>
    <p class="dv-note" role="status">${t('Harflere alfabe sırasıyla dokun.')}</p>
    <button class="btn genis c-btn" id="skyNext" hidden>${last ? t('Yıldızlarımı gör') : t('Sonraki gökyüzü ›')}</button></main>`;
  const listen = $('#skyListen'), note = app.querySelector('.dv-note'), next = $('#skyNext');
  const finishRound = () => { listen.hidden = true; next.hidden = false; app.querySelector('.sky-pool').hidden = true; };
  listen.onclick = () => { if (!complete()) playLetterSound(letters[G.next], listen, true); };
  if (complete()) finishRound();
  next.onclick = () => {
    if (last) { G.shown = true; renderScreen(); window.scrollTo(0, 0); window.Konfeti.kutla(); return; }
    G.round++; G.next = 0; G.tries = 0; G.pool = skyPool(G.round); renderScreen(); window.scrollTo(0, 0);
  };
  app.querySelectorAll('[data-sky]').forEach(b => b.onclick = () => {
    const h = b.dataset.sky;
    if (complete() || letters.indexOf(h) < G.next) return;
    if (h !== letters[G.next]) {
      if (!G.tries) G.mistakes++;
      ui.tick(false); note.textContent = t('Bir daha dinle ve dene.');
      b.classList.remove('wrong'); void b.offsetWidth; b.classList.add('wrong');
      if (++G.tries >= SKY_MAX_HINTLESS) app.querySelector(`[data-sky="${letters[G.next]}"]`).classList.add('hint');
      return;
    }
    G.next++; G.tries = 0; ui.tick(true); b.classList.add('gone');
    app.querySelectorAll('.sky-letter').forEach(o => o.classList.remove('wrong', 'hint'));
    app.querySelector('.sky-board svg').outerHTML = skySVG(G);
    // Cuts what is playing or being said: a name still spoken would otherwise swallow this one (its button toggles off)
    stopAudio(); Sesli.sus();
    if (!ui.isMuted()) playLetterSound(h, null, true);
    if (!complete()) { note.textContent = ui.praise(); return; }
    note.textContent = last ? ui.praise() : t('{0} tamam!', SKY_SHAPES[G.round % SKY_SHAPES.length].name());
    if (last) { G.done = true; G.stars = gameStars(G.mistakes, [3, 8], [1, 5]); G.sticker = CHILD_MODE.recordGame('sky', G.stars); }
    finishRound();
  });
};

// ------------------------------------------------------------ Harf Bahçesi
const GARDEN_YOUNG_PAIRS = 3, GARDEN_PAIRS = 6;
const GARDEN_ONE_SIDED = 'اأدذرزولا';   // these do not join to the next letter, so they have no initial or medial shape
const GARDEN_ALIKE = DIVER_SOUND_ALIKE.concat(TWIN_FAMILIES);
const TATWEEL = '\u0640';
let gardenState = null;   // { young, cards: [{ h, form }], open, found, mistakes, done, shown, stars, sticker }
function newGarden() {
  const young = CHILD_MODE.ui.isYoungChild(), letters = shuffle(CHILD_MODE.ui.letters.filter(h => h !== 'لا'));
  const picked = [];
  // A young child never gets two letters that look or sound alike on one board
  if (young) for (const h of letters) { if (picked.length === GARDEN_YOUNG_PAIRS) break; if (!picked.some(o => GARDEN_ALIKE.some(g => g.includes(o) && g.includes(h)))) picked.push(h); }
  else picked.push(...letters.filter(h => !GARDEN_ONE_SIDED.includes(h)).slice(0, GARDEN_PAIRS));
  const cards = picked.flatMap(h => young ? [{ h, form: '' }, { h, form: '' }] : [{ h, form: 'initial' }, { h, form: 'medial' }]);
  return { young, cards: shuffle(cards), open: [], found: [], mistakes: 0, done: false };
}
const gardenGlyph = c => c.form === 'initial' ? c.h + TATWEEL : c.form === 'medial' ? TATWEEL + c.h + TATWEEL : c.h;
const gardenFormName = c => c.form === 'initial' ? t('başta') : c.form === 'medial' ? t('ortada') : '';
// One bud per pair; a found pair's bud opens
const gardenBed = G => `<div class="gb-bed" role="img" aria-label="${t('{0} / {1} çiçek açtı', G.found.length, G.cards.length / 2)}">${Array.from({ length: G.cards.length / 2 }, (_, k) => `<svg viewBox="-24 -24 48 62" class="${k < G.found.length ? 'bloom' : ''}" aria-hidden="true"><path d="M0 0V36" stroke="#1f6b39" stroke-width="3.5"/><path d="M0 26q-14 0-17-11 13-1 17 11zM0 20q12 0 15-10-12-1-15 10z" fill="#2f8f4e"/>${k < G.found.length ? `<g class="gb-flower">${flowerHead(FLOWER_COLORS[k % FLOWER_COLORS.length], 10)}</g>` : '<path d="M0-10q10 8 0 16-10-8 0-16z" fill="#7fce8d" stroke="#1f6b39" stroke-width="1.5"/>'}</svg>`).join('')}</div>`;
const gardenBack = `<svg class="gb-back" viewBox="-24 -24 48 48" aria-hidden="true">${flowerHead('#9fe6bf', 9)}</svg>`;

EKRAN.letterGarden = function () {
  if (!isChildProfile()) return homePage();
  const ui = CHILD_MODE.ui;
  ui.applySoundSettings();
  if (!gardenState) gardenState = newGarden();
  const G = gardenState, header = pageHeader(t('Harf Bahçesi'), true, ui.muteButton());
  if (G.done && G.shown) {
    app.innerHTML = `${header}<main class="cocuk-ekran">${gameDoneHTML(G)}${gardenBed(G)}${gameEndButtons()}</main>`;
    $('#gameAgain').onclick = () => { gardenState = newGarden(); renderScreen(); window.scrollTo(0, 0); };
    return;
  }
  const here = () => gardenState === G && topScreen() === 'letterGarden';
  if (G.open.length === 2) G.open = [];   // came back before a wrong pair was turned over
  app.innerHTML = `${header}<main class="cocuk-ekran">${gardenBed(G)}
    <p class="dv-note" role="status">${G.young ? t('Aynı iki harfi bul.') : t('Aynı harfin baştaki ve ortadaki halini bul.')}</p>
    <div class="gb-board${G.young ? ' young' : ''}">${G.cards.map((c, i) => `<button class="gb-card" data-card="${i}"></button>`).join('')}</div></main>`;
  const note = app.querySelector('.dv-note'), buttons = [...app.querySelectorAll('[data-card]')];
  const paint = () => buttons.forEach((b, i) => {
    const c = G.cards[i], found = G.found.includes(c.h), up = found || G.open.includes(i);
    b.className = 'gb-card' + (up ? ' up' : '') + (found ? ' found' : '');
    b.innerHTML = up ? `<span class="ar" lang="ar">${gardenGlyph(c)}</span>` : gardenBack;
    b.setAttribute('aria-label', !up ? t('{0}. kart kapalı', i + 1) : [ui.letterName(c.h), gardenFormName(c)].filter(Boolean).join(', '));
  });
  const say = h => { stopAudio(); Sesli.sus(); if (window.HarfSes && HarfSes.dur) HarfSes.dur(); if (!ui.isMuted()) playLetterSound(h, null, true); };
  paint();
  buttons.forEach((b, i) => b.onclick = () => {
    const c = G.cards[i];
    if (G.found.includes(c.h)) return say(c.h);
    if (G.open.length === 2 || G.open.includes(i)) return;
    G.open.push(i); paint(); say(c.h);
    if (G.open.length < 2) return;
    const [a, z] = G.open;
    if (G.cards[a].h !== G.cards[z].h) {
      G.mistakes++; note.textContent = t('Bir daha dene.');
      buttons[a].classList.add('wrong'); buttons[z].classList.add('wrong');
      setTimeout(() => { if (!here() || G.open[0] !== a || G.open[1] !== z) return; G.open = []; paint(); }, 1400);
      return;
    }
    G.open = []; G.found.push(c.h); ui.tick(true); note.textContent = ui.praise(); paint();
    app.querySelector('.gb-bed').outerHTML = gardenBed(G);
    window.Konfeti.patlat(b, 14);
    if (G.found.length < G.cards.length / 2) return;
    // Kept at once; only the celebration waits, so leaving the screen loses nothing. Looking for the first time is no mistake
    G.done = true; G.stars = gameStars(G.mistakes, [3, 6], [7, 12]); G.sticker = CHILD_MODE.recordGame('garden', G.stars);
    setTimeout(() => {
      if (!here() || G.shown) return;
      G.shown = true; renderScreen(); window.scrollTo(0, 0); window.Konfeti.kutla();
    }, 1200);
  });
  if (G.done) { G.shown = true; renderScreen(); }   // came back before the celebration was drawn
};

// ------------------------------------------------------------ İkiz Harfler
const TWIN_YOUNG_ROUNDS = 5;   // older children meet every family once
let twinState = null;   // { list: [{ target, options }], i, mistakes, missed, done, stars, sticker }
function newTwins() {
  const families = shuffle(TWIN_FAMILIES).slice(0, CHILD_MODE.ui.isYoungChild() ? TWIN_YOUNG_ROUNDS : TWIN_FAMILIES.length);
  // The options keep their alphabet order, so only the dots and the sound tell them apart
  return { list: families.map(f => ({ target: shuffle([...f])[0], options: [...f] })), i: 0, mistakes: 0, missed: false, done: false };
}

EKRAN.twinLetters = function () {
  if (!isChildProfile()) return homePage();
  const ui = CHILD_MODE.ui;
  ui.applySoundSettings();
  if (!twinState) twinState = newTwins();
  const G = twinState, header = pageHeader(t('İkiz Harfler'), true, ui.muteButton());
  if (G.done) {
    app.innerHTML = `${header}<main class="cocuk-ekran">${gameDoneHTML(G)}${gameEndButtons()}</main>`;
    $('#gameAgain').onclick = () => { twinState = newTwins(); renderScreen(); window.scrollTo(0, 0); };
    return;
  }
  const q = G.list[G.i];
  app.innerHTML = `${header}<main class="cocuk-ekran"><p class="dv-count">${t('Soru {0} / {1}', G.i + 1, G.list.length)}</p>
    <button class="btn genis c-btn" id="twinListen">🔊 ${t('Harfi dinle')}</button>
    <div class="tw-field">${q.options.map((h, k) => `<button class="tw-pick" data-twin="${h}" aria-label="${esc(ui.letterName(h))}"><svg viewBox="-50 -50 100 100" aria-hidden="true">${flowerHead(FLOWER_COLORS[(G.i + k) % FLOWER_COLORS.length], 25)}</svg><span class="ar" lang="ar">${h}</span></button>`).join('')}</div>
    <p class="dv-note" role="status"></p></main>`;
  const listen = $('#twinListen'), note = app.querySelector('.dv-note');
  const here = () => twinState === G && G.list[G.i] === q && topScreen() === 'twinLetters';
  const sound = () => playLetterSound(q.target, listen, true);
  listen.onclick = sound;
  if (!ui.isMuted()) setTimeout(() => { if (here() && document.body.contains(listen)) sound(); }, 250);
  let answered = false;
  app.querySelectorAll('[data-twin]').forEach(b => b.onclick = () => {
    if (answered) return;
    if (b.dataset.twin !== q.target) {
      if (!G.missed) { G.missed = true; G.mistakes++; }
      ui.tick(false); b.classList.add('wrong'); b.disabled = true; note.textContent = t('Bir daha dinle ve dene.');
      return;
    }
    answered = true; ui.tick(true); b.classList.add('right'); note.textContent = ui.praise(); window.Konfeti.patlat(b, 16);
    // The last result is kept at once; only the redraw waits, so leaving the screen loses nothing
    const last = G.i + 1 >= G.list.length;
    if (last) { G.done = true; G.stars = gameStars(G.mistakes); G.sticker = CHILD_MODE.recordGame('twins', G.stars); }
    setTimeout(() => {
      if (!here()) return;
      if (!last) { G.missed = false; G.i++; }
      renderScreen();
      if (last) setTimeout(() => window.Konfeti.kutla(), 200);
    }, 1100);
  });
};

// ------------------------------------------------------------ shared by the word games
const shortSurah = previous => newTrain(previous).n;
const gameOfflineHTML = retry => `<div class="trn-offline" role="alert" hidden><p>${t('Ses açılamadı. İnternete bağlanıp tekrar dene.')}</p><div><button id="${retry}">${t('Tekrar dene')}</button><button data-git="geri">${t('Oyunlara dön')}</button></div></div>`;
// The word of an ayah exactly as the app writes it (the chosen Qur'an script); `wi` counts from 0
function ayahWordHTML(n, ai, wi) {
  const words = SURAH(n).ayet[ai].split(' ');
  return wordHTML(n + ':' + (ai + 1), words[wi], words.slice(0, wi).reduce((o, w) => o + w.length + 1, 0));
}
// Plays the reciter's word; a failure shows the screen's own offline message with a retry
function playWord(n, ai, wi, button, screen) {
  const offline = screen.querySelector('.trn-offline');
  offline.hidden = true;
  screen.querySelector('.trn-offline button').onclick = () => playWord(n, ai, wi, button, screen);
  cal(wordUrl(n + ':' + (ai + 1), wi + 1), button, null, null, () => { if (document.body.contains(offline)) offline.hidden = false; });
}

// ------------------------------------------------------------ Kelime Köprüsü
const BRIDGE_YOUNG_WORDS = 3, BRIDGE_WORDS = 5;
const BRIDGE_MAX_HINTLESS = 2;
let bridgeState = null;   // { n, list: [{ n, ai, wi, letters, pool }], i, next, mistakes, missed, tries, done, shown, stars, sticker }
const newBridge = previous => ({ n: shortSurah(previous), list: null, i: 0, next: 0, mistakes: 0, missed: false, tries: 0, done: false });
// The letters of a word that can be spelled with plain alphabet letters, else ''. Marks are dropped; words with hamza, ta marbuta,
// superscript letters and the like are left out, so the tiles never stand for a different spelling
function bridgeLetters(word) {
  const s = word.replace(/\u06CC/g, '\u064A').replace(/\u06A9/g, '\u0643');
  if (/[\u0640\u0653-\u0655\u0670]/.test(s)) return '';
  const letters = [...s.replace(/\p{M}/gu, '')];
  if (letters.length < 3 || letters.length > 5 || letters.join('') === 'لله') return '';
  return letters.every(c => c !== 'لا' && CHILD_MODE.ui.letters.includes(c)) ? letters.join('') : '';
}
// Words of the child's surah first, topped up from the built-in ones; the written form shown must spell the same as the plain text
function bridgeWords(first) {
  const young = CHILD_MODE.ui.isYoungChild(), count = young ? BRIDGE_YOUNG_WORDS : BRIDGE_WORDS, list = [], seen = new Set();
  for (const n of [first, ...shuffle(TRAIN_FALLBACK.filter(x => x !== first))]) {
    const found = [];
    SURAH(n).ayet.forEach((a, ai) => {
      let o = 0;
      a.split(' ').forEach((w, wi) => {
        const letters = bridgeLetters(w), written = chooseTr(trParca(n + ':' + (ai + 1), o, w)) || w;
        o += w.length + 1;
        if (letters && !seen.has(letters) && bridgeLetters(written) === letters) { seen.add(letters); found.push({ n, ai, wi, letters }); }
      });
    });
    const mixed = shuffle(found);
    if (young) mixed.sort((a, b) => a.letters.length - b.letters.length);
    list.push(...mixed.slice(0, count - list.length));
    if (list.length === count) break;
  }
  return list.map(w => {
    let pool = [...w.letters];
    for (let tries = 0; tries < 20 && pool.join('') === w.letters; tries++) pool = shuffle(pool);
    return Object.assign(w, { pool });
  });
}

EKRAN.wordBridge = function () {
  if (!isChildProfile()) return homePage();
  const ui = CHILD_MODE.ui;
  ui.applySoundSettings();
  if (!bridgeState) bridgeState = newBridge();
  const G = bridgeState, header = pageHeader(t('Kelime Köprüsü'), true, ui.muteButton());
  const here = () => bridgeState === G && topScreen() === 'wordBridge';
  if (!G.list) {
    if (!SURAH(G.n)) {
      app.innerHTML = `${header}<main class="cocuk-ekran"><p class="soluk">${t('Yükleniyor…')}</p></main>`;
      loadSurah(G.n).then(() => { if (here()) renderScreen(); }).catch(() => { if (!here()) return; G.n = shuffle(TRAIN_FALLBACK)[0]; renderScreen(); });
      return;
    }
    G.list = bridgeWords(G.n);
  }
  if (G.done && G.shown) {
    app.innerHTML = `${header}<main class="cocuk-ekran">${gameDoneHTML(G)}<section class="br-done">${gameOfflineHTML('brRetry')}
      ${G.list.map((w, k) => `<button class="br-again" data-word="${k}"><span aria-hidden="true">🔊</span><span class="ayet trn-ar" dir="rtl" lang="ar">${ayahWordHTML(w.n, w.ai, w.wi)}</span></button>`).join('')}</section>${gameEndButtons()}</main>`;
    app.querySelectorAll('[data-word]').forEach(b => b.onclick = () => { const w = G.list[+b.dataset.word]; playWord(w.n, w.ai, w.wi, b, app); });
    $('#gameAgain').onclick = () => { stopAudio(); bridgeState = newBridge(G.n); renderScreen(); window.scrollTo(0, 0); };
    return;
  }
  const word = G.list[G.i], letters = [...word.letters], last = G.i + 1 >= G.list.length, complete = () => G.next >= letters.length;
  const used = new Set();   // pool tiles already on the bridge (a letter can occur twice)
  letters.slice(0, G.next).forEach(h => used.add(word.pool.findIndex((x, k) => x === h && !used.has(k))));
  app.innerHTML = `${header}<main class="cocuk-ekran"><p class="dv-count">${t('Köprü {0} / {1}', G.i + 1, G.list.length)}</p>
    <div class="br-scene"><div class="br-bridge" dir="rtl">${letters.map((h, k) => `<span class="br-plank${k < G.next ? ' laid' : k === G.next ? ' next' : ''}">${k < G.next ? `<span class="ar" lang="ar">${h}</span>` : ''}</span>`).join('')}</div></div>
    <p class="dv-note" role="status">${t('Harflere sağdan sola sırayla dokun.')}</p>
    <div class="br-pool" dir="rtl">${word.pool.map((h, k) => `<button class="br-tile${used.has(k) ? ' gone' : ''}" data-tile="${k}" aria-label="${esc(ui.letterName(h))}"><span class="ar" lang="ar">${h}</span></button>`).join('')}</div>
    <section class="br-word" hidden><p class="ayet trn-ar" dir="rtl" lang="ar">${ayahWordHTML(word.n, word.ai, word.wi)}</p><button class="btn genis c-btn" id="brListen">🔊 ${t('Kelimeyi dinle')}</button></section>
    ${gameOfflineHTML('brRetry')}
    <button class="btn genis c-btn" id="brNext" hidden>${last ? t('Yıldızlarımı gör') : t('Sonraki köprü ›')}</button></main>`;
  const note = app.querySelector('.dv-note'), next = $('#brNext'), listen = $('#brListen');
  const say = () => playWord(word.n, word.ai, word.wi, listen, app);
  const finish = () => {
    note.textContent = t('Köprü tamam!'); app.querySelector('.br-pool').hidden = true; app.querySelector('.br-word').hidden = false; next.hidden = false;
    app.querySelector('.br-scene').classList.add('whole');
  };
  listen.onclick = say;
  if (complete()) finish();
  next.onclick = () => {
    stopAudio();
    if (last) { G.shown = true; renderScreen(); window.scrollTo(0, 0); window.Konfeti.kutla(); return; }
    G.i++; G.next = 0; G.tries = 0; G.missed = false; renderScreen(); window.scrollTo(0, 0);
  };
  app.querySelectorAll('[data-tile]').forEach(b => b.onclick = () => {
    const h = word.pool[+b.dataset.tile];
    if (complete() || b.classList.contains('gone')) return;
    if (h !== letters[G.next]) {
      if (!G.missed) { G.missed = true; G.mistakes++; }
      ui.tick(false); note.textContent = t('Bir daha dene.');
      b.classList.remove('wrong'); void b.offsetWidth; b.classList.add('wrong');
      if (++G.tries >= BRIDGE_MAX_HINTLESS) app.querySelector(`[data-tile="${word.pool.findIndex((x, k) => x === letters[G.next] && !app.querySelector(`[data-tile="${k}"]`).classList.contains('gone'))}"]`).classList.add('hint');
      return;
    }
    const plank = app.querySelectorAll('.br-plank')[G.next++];
    G.tries = 0; G.missed = false; ui.tick(true); b.classList.add('gone');
    app.querySelectorAll('.br-tile').forEach(o => o.classList.remove('wrong', 'hint'));
    plank.className = 'br-plank laid'; plank.innerHTML = `<span class="ar" lang="ar">${h}</span>`;
    stopAudio(); Sesli.sus(); if (window.HarfSes && HarfSes.dur) HarfSes.dur();
    if (!complete()) {
      app.querySelectorAll('.br-plank')[G.next].classList.add('next');
      note.textContent = ui.praise();
      if (!ui.isMuted()) playLetterSound(h, null, true);
      return;
    }
    finish(); window.Konfeti.patlat(plank, 16);
    if (last) { G.done = true; G.stars = gameStars(G.mistakes); G.sticker = CHILD_MODE.recordGame('bridge', G.stars); }
    if (!ui.isMuted()) say();
  });
};

// ------------------------------------------------------------ Âyet Avcısı
const HUNT_YOUNG_ROUNDS = 3, HUNT_ROUNDS = 5;
const HUNT_MAX_HINTLESS = 2;
let huntState = null;   // { n, list: [{ ai, wi, key }], i, mistakes, missed, tries, done, shown, stars, sticker }
const newHunt = previous => ({ n: shortSurah(previous), list: null, i: 0, mistakes: 0, missed: false, tries: 0, done: false });
// Forms of the tanween marks: idgham/ikhfa writing, and a vowel with a small meem (iqlab)
const HUNT_TANWEEN = { '\u0656': '\u064D', '\u0657': '\u064B', '\u065E': '\u064C', '\u08F0': '\u064B', '\u08F1': '\u064C', '\u08F2': '\u064D', '\u064E': '\u064B', '\u064F': '\u064C', '\u0650': '\u064D' };
// Compared, never shown: the same word written differently because of its neighbours gets one key (pause signs, sukun, madda,
// tanween forms, the small meem and the shadda an idgham puts on the first letter). A sign on its own is not a word: ''
const huntKey = word => !/[\u0621-\u064A\u0671]/.test(word) ? '' : word.normalize('NFD')
  .replace(/[\u06D6-\u06DC]/g, '')
  .replace(/([\u064E-\u0650])[\u06E2\u06ED]/g, (m, v) => HUNT_TANWEEN[v])
  .replace(/[\u0656\u0657\u065E\u08F0-\u08F2]/g, m => HUNT_TANWEEN[m])
  .replace(/[\u0652\u0653\u06E1\u06E2\u06ED]/g, '')
  .replace(/^(\P{M}[\u064B-\u0650]*)\u0651/u, '$1');
function huntRounds(n) {
  const seen = new Map();
  SURAH(n).ayet.forEach((a, ai) => a.split(' ').forEach((w, wi) => { const key = huntKey(w); if (key && !seen.has(key)) seen.set(key, { ai, wi, key }); }));
  return shuffle([...seen.values()]).slice(0, CHILD_MODE.ui.isYoungChild() ? HUNT_YOUNG_ROUNDS : HUNT_ROUNDS);
}

EKRAN.ayahHunt = function () {
  if (!isChildProfile()) return homePage();
  const ui = CHILD_MODE.ui;
  ui.applySoundSettings();
  if (!huntState) huntState = newHunt();
  const G = huntState, header = pageHeader(t('Âyet Avcısı'), true, ui.muteButton()), x = SURAH(G.n);
  const here = () => huntState === G && topScreen() === 'ayahHunt';
  if (!x) {
    app.innerHTML = `${header}<main class="cocuk-ekran"><p class="soluk">${t('Yükleniyor…')}</p></main>`;
    loadSurah(G.n).then(() => { if (here()) renderScreen(); }).catch(() => { if (!here()) return; G.n = shuffle(TRAIN_FALLBACK)[0]; renderScreen(); });
    return;
  }
  if (!G.list) G.list = huntRounds(G.n);
  if (G.done && G.shown) {
    app.innerHTML = `${header}<main class="cocuk-ekran">${gameDoneHTML(G)}${gameEndButtons()}</main>`;
    $('#gameAgain').onclick = () => { stopAudio(); huntState = newHunt(G.n); renderScreen(); window.scrollTo(0, 0); };
    return;
  }
  const q = G.list[G.i];
  const words = (a, ai) => a.split(' ').map((w, wi) => huntKey(w)
    ? `<button class="ah-word" data-hunt="${ai}:${wi}" data-key="${esc(huntKey(w))}"><span class="ayet trn-ar">${ayahWordHTML(G.n, ai, wi)}</span></button>`
    : `<span class="ayet trn-ar">${esc(w)}</span>`).join('');
  app.innerHTML = `${header}<main class="cocuk-ekran"><section class="ah-top"><p class="dv-count">${t('Soru {0} / {1}', G.i + 1, G.list.length)}</p>
      <button class="btn genis c-btn" id="huntListen">🔊 ${t('Kelimeyi dinle')}</button><p class="dv-note" role="status">${t('Dinlediğin kelimeye dokun.')}</p>${gameOfflineHTML('huntRetry')}</section>
    <section class="ah-surah"><h2 class="trn-name">${esc(surahNumberName(G.n))}</h2>${x.ayet.map((a, ai) => `<div class="ah-ayah" dir="rtl" lang="ar"><b>${ai + 1}</b>${words(a, ai)}</div>`).join('')}</section></main>`;
  const listen = $('#huntListen'), note = app.querySelector('.dv-note');
  const current = () => here() && G.list[G.i] === q && document.body.contains(listen);
  const say = () => playWord(G.n, q.ai, q.wi, listen, app);
  listen.onclick = say;
  if (!G.done && !ui.isMuted()) setTimeout(() => { if (current() && !answered && !listen.classList.contains('caliyor')) say(); }, 250);
  let answered = false;
  app.querySelectorAll('[data-hunt]').forEach(b => b.onclick = () => {
    if (answered || G.done) return;
    if (b.dataset.key !== q.key) {
      if (!G.missed) { G.missed = true; G.mistakes++; }
      ui.tick(false); note.textContent = t('Bir daha dinle ve dene.');
      b.classList.remove('wrong'); void b.offsetWidth; b.classList.add('wrong');
      if (++G.tries >= HUNT_MAX_HINTLESS) app.querySelector(`[data-hunt="${q.ai}:${q.wi}"]`).classList.add('hint');
      return;
    }
    answered = true; stopAudio(); ui.tick(true); b.classList.add('right'); note.textContent = ui.praise(); window.Konfeti.patlat(b, 16);
    // The last result is kept at once; only the celebration waits, so leaving the screen loses nothing
    const last = G.i + 1 >= G.list.length;
    if (last) { G.done = true; G.stars = gameStars(G.mistakes); G.sticker = CHILD_MODE.recordGame('hunt', G.stars); }
    setTimeout(() => {
      if (!current() || G.shown) return;
      if (last) G.shown = true; else { G.i++; G.tries = 0; G.missed = false; }
      renderScreen(); if (last) { window.scrollTo(0, 0); window.Konfeti.kutla(); }
    }, 1200);
  });
  if (G.done) { G.shown = true; renderScreen(); }   // came back before the celebration was drawn
};
