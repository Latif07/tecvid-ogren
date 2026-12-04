// Audio story player prototype. Narration: speechSynthesis (tr-TR), or a timer fallback (?demo=1).
(function () {
  const $ = id => document.getElementById(id);
  const demo = /[?&]demo=1/.test(location.search);
  const gateOn = /[?&]gate=1/.test(location.search);   // parent gate is off by default for now
  const synth = window.speechSynthesis;
  let current = null;     // story being played
  let index = 0;          // paragraph index
  let paused = false;
  let sleepTimer = null;
  let demoTimer = null;
  let pendingStory = null;
  let gateAnswer = 0;

  // Story list
  $('grid').innerHTML = window.STORIES.map(s =>
    `<article class="card" data-id="${s.id}"><div class="emoji">${s.emoji}</div><h3>${s.title}</h3>` +
    `<div class="meta">${s.age} yaş · ${s.minutes} dk</div><button class="btn play">Dinle</button></article>`
  ).join('');
  $('grid').addEventListener('click', e => {
    const card = e.target.closest('.card'); if (!card || !e.target.classList.contains('play')) return;
    const story = window.STORIES.find(s => s.id === card.dataset.id);
    if (gateOn) openGate(story); else start(story);
  });

  // Parent gate
  function openGate(story) {
    pendingStory = story;
    const a = 3 + Math.floor(Math.random() * 7), b = 3 + Math.floor(Math.random() * 7);
    gateAnswer = a * b;
    $('gate-q').textContent = `${a} × ${b}`;
    $('gate-a').value = ''; $('gate-err').hidden = true; $('gate').hidden = false; $('gate-a').focus();
  }
  $('gate-cancel').onclick = () => { $('gate').hidden = true; pendingStory = null; };
  $('gate-form').onsubmit = e => {
    e.preventDefault();
    if (Number($('gate-a').value) !== gateAnswer) { $('gate-err').hidden = false; return; }
    $('gate').hidden = true; start(pendingStory); pendingStory = null;
  };

  // Player
  function start(story) {
    stop();
    current = story; index = 0; paused = false;
    $('p-title').textContent = story.title;
    $('p-end').hidden = true; $('p-toggle').hidden = false; $('p-toggle').textContent = 'Duraklat';
    $('player').hidden = false; $('player').scrollIntoView({ behavior: 'smooth' });
    $('p-timer').value = '0';
    speak();
  }
  function show() {
    $('p-text').textContent = current.paragraphs[index];
    $('p-bar').style.width = (index / current.paragraphs.length * 100) + '%';
  }
  function speak() {
    if (!current || paused) return;
    if (index >= current.paragraphs.length) { finish(); return; }
    show();
    const next = () => { if (current && !paused) { index++; speak(); } };
    if (demo || !synth) { demoTimer = setTimeout(next, demo ? 300 : 4000); return; }
    const u = new SpeechSynthesisUtterance(current.paragraphs[index]);
    u.lang = 'tr-TR'; u.rate = 0.9; u.onend = next; u.onerror = next;
    synth.speak(u);
  }
  function finish() {
    $('p-bar').style.width = '100%';
    $('p-text').textContent = '';
    $('p-lesson').textContent = 'Kazanım: ' + current.lesson;
    $('p-end').hidden = false; $('p-toggle').hidden = true;
    clearSleep(); current = null;   // no autoplay: nothing starts next
  }
  function stop() {
    clearTimeout(demoTimer); if (synth) synth.cancel(); clearSleep();
  }
  function clearSleep() { clearTimeout(sleepTimer); sleepTimer = null; }

  $('p-toggle').onclick = () => {
    if (!current) return;
    paused = !paused; $('p-toggle').textContent = paused ? 'Devam et' : 'Duraklat';
    if (paused) { clearTimeout(demoTimer); if (synth) synth.cancel(); } else speak();
  };
  $('p-close').onclick = () => { stop(); current = null; $('player').hidden = true; };
  $('p-timer').onchange = e => {
    clearSleep(); const m = Number(e.target.value); if (!m) return;
    const ms = demo ? m * 100 : m * 60000;
    sleepTimer = setTimeout(() => {
      stop(); current = null; $('p-text').textContent = 'Uyku zamanlayıcısı doldu. İyi geceler 🌙';
      $('p-toggle').hidden = true;
    }, ms);
  };
})();
