/* Kur'an Yolum — child mode "Oyunlar" tab and the "İnci Dalgıcı" game: hear a letter, tap the bubble that holds it.
 * Respect for the letters: a bubble is never popped or broken; the right one rises, a wrong one only fades.
 * Gives stars through the child star system (never pearls). */
'use strict';
const DIVER_QUESTIONS = 5;
// Letters that sound alike are never offered together
const DIVER_SOUND_ALIKE = ['اع', 'سصث', 'زذظ', 'تط', 'كق', 'هحخ', 'دض', 'ضظ'];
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

const SEA_ART = `<svg viewBox="0 0 362 118" aria-hidden="true" preserveAspectRatio="xMidYMid slice"><rect width="362" height="118" fill="#2a8fc8"/><path d="M0 100q50-18 100 0t100 0 100 0 62-4v22H0z" fill="#f2d596"/>${[[70, 62, 'ب'], [180, 46, 'ت'], [292, 66, 'ث']].map(([x, y, h]) => `<circle cx="${x}" cy="${y}" r="31" fill="#fff" stroke="#c9ecff" stroke-width="4"/><text x="${x}" y="${y + 9}" text-anchor="middle" font-family="Mushaf" font-size="38" fill="#0c3b2e">${h}</text>`).join('')}</svg>`;
const childTopBar = () => `${CHILD_MODE.ui.muteButton()}${CHILD_MODE.ui.parentButton()}<span class="c-ust-yildiz">★ ${CHILD_MODE.toplamYildiz()}</span>`;

EKRAN.cocukOyun = function () {
  if (!isChildProfile()) return homePage();
  CHILD_MODE.ui.applySoundSettings();
  const best = CHILD_MODE.yildiz('diver');
  app.innerHTML = `${pageHeader(t('Oyunlar'), false, childTopBar())}<main class="cocuk-ekran">
    <article class="dv-game">${SEA_ART}<div><span><h2>${t('İnci Dalgıcı')}</h2><p>${t('Dinle, doğru harfe dokun')}</p>${best ? `<span class="dv-best" aria-label="${t('{0} yıldız', best)}">${'★'.repeat(best)}${'☆'.repeat(3 - best)}</span>` : ''}</span><button class="dv-play" id="dvStart">${t('Oyna')}</button></div></article></main>`;
  $('#dvStart').onclick = () => { diverState = newDive(); navigateTo('pearlDiver'); };
};

EKRAN.pearlDiver = function () {
  if (!isChildProfile()) return homePage();
  const ui = CHILD_MODE.ui;
  ui.applySoundSettings();
  if (!diverState) diverState = newDive();
  const G = diverState, header = pageHeader(t('İnci Dalgıcı'), true, ui.muteButton());
  if (G.done) {
    app.innerHTML = `${header}<main class="cocuk-ekran"><article class="kart c-kart c-bitti">${window.MASKOT(80, 'zipla')}<div class="c-yildizlar buyuk">${[1, 2, 3].map(k => `<span class="${k <= G.stars ? 'dolu' : ''}" style="--g:${k * .18}s">★</span>`).join('')}</div>
      <h2>${esc(ui.praise())}</h2>${G.sticker ? `<p class="c-yeni-cikartma">${t('Yeni çıkartma kazandın:')} <span>${G.sticker}</span></p>` : ''}</article>
      <div class="satir"><button class="btn ikincil" data-git="geri">${t('Oyunlara dön')}</button><button class="btn" id="dvAgain">${t('Tekrar oyna')}</button></div></main>`;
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
    setTimeout(() => {
      if (diverState !== G || G.list[G.i] !== q || screenStack[screenStack.length - 1][0] !== 'pearlDiver') return;
      G.missed = false;
      if (G.i + 1 < G.list.length) G.i++;
      else {
        // Same scale as the journey stations: young children get three stars with one mistake
        const m = G.mistakes; G.stars = ui.isYoungChild() ? (m <= 1 ? 3 : m <= 3 ? 2 : 1) : (m === 0 ? 3 : m <= 2 ? 2 : 1);
        G.sticker = CHILD_MODE.recordGame('diver', G.stars); G.done = true;
        setTimeout(() => window.Konfeti.kutla(), 200);
      }
      renderScreen();
    }, 1100);
  });
};
