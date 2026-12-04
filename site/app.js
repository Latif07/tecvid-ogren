// Audio story player prototype.
// Narration order: recorded file (audio/<id>/<n>.wav) -> speechSynthesis (tr-TR) -> timer fallback.
(function () {
  const $ = id => document.getElementById(id);
  const qs = location.search;
  const demo = /[?&]demo=1/.test(qs);
  const gateOn = /[?&]gate=1/.test(qs);          // parent gate is off by default for now
  const forceAudio = /[?&]audio=1/.test(qs);     // test hook: treat every story as recorded
  const synth = window.speechSynthesis;
  let current = null, index = 0, paused = false;
  let sleepTimer = null, demoTimer = null, audioEl = null, token = 0;
  let pending = null, gateAnswer = 0, last = null;

  const hasAudio = s => forceAudio || s.audio;

  // Story list
  $('grid').innerHTML = Object.keys(window.STORY_GROUPS).map(g =>
    `<h2 class="group">${window.STORY_GROUPS[g]}</h2>` +
    window.STORIES.filter(s => s.group === g).map(s =>
      `<article class="card" data-id="${s.id}" style="--c:${s.color}"><div class="emoji">${s.emoji}</div>` +
      `<h3>${s.title}</h3><div class="meta">${s.age} yaş · ${s.minutes} dk</div>` +
      `<button class="btn play">▶ Dinle</button></article>`).join('')
  ).join('');
  $('grid').addEventListener('click', e => {
    const card = e.target.closest('.card'); if (!card || !e.target.classList.contains('play')) return;
    const story = window.STORIES.find(s => s.id === card.dataset.id);
    if (gateOn) openGate(story); else start(story);
  });

  // Parent gate (optional)
  function openGate(story) {
    pending = story;
    const a = 3 + Math.floor(Math.random() * 7), b = 3 + Math.floor(Math.random() * 7);
    gateAnswer = a * b;
    $('gate-q').textContent = `${a} × ${b}`;
    $('gate-a').value = ''; $('gate-err').hidden = true; $('gate').hidden = false; $('gate-a').focus();
  }
  $('gate-cancel').onclick = () => { $('gate').hidden = true; pending = null; };
  $('gate-form').onsubmit = e => {
    e.preventDefault();
    if (Number($('gate-a').value) !== gateAnswer) { $('gate-err').hidden = false; return; }
    $('gate').hidden = true; start(pending); pending = null;
  };

  // Voice choice: the best Turkish voice on the device (neural/online first), changeable by the parent
  const voiceScore = v => /natural|neural|online/i.test(v.name) ? 3 : /google|premium|enhanced/i.test(v.name) ? 2 : 0;
  function trVoices() {
    return synth ? synth.getVoices().filter(v => /^tr/i.test(v.lang)).sort((a, b) => voiceScore(b) - voiceScore(a)) : [];
  }
  function savedVoice() { try { return localStorage.getItem('voice'); } catch (e) { return null; } }
  function pickVoice() { const vs = trVoices(); return vs.find(v => v.name === savedVoice()) || vs[0] || null; }
  function fillVoices() {
    const vs = trVoices(), cur = pickVoice();
    $('p-voice').innerHTML = vs.map(v => `<option${cur && cur.name === v.name ? ' selected' : ''}>${v.name}</option>`).join('');
    $('p-voice-wrap').hidden = vs.length < 2;
  }
  $('p-voice').onchange = e => { try { localStorage.setItem('voice', e.target.value); } catch (err) { /* private mode */ } };
  if (synth) { fillVoices(); synth.onvoiceschanged = fillVoices; }

  // Player
  function setTimerChip(min) {
    document.querySelectorAll('#p-timers .chip').forEach(c => c.classList.toggle('on', c.dataset.min === String(min)));
  }
  function start(story) {
    stop();
    last = story; current = story; index = 0; paused = false;
    $('p-title').textContent = story.title;
    $('p-emoji').textContent = story.emoji;
    $('player').style.setProperty('--pc', story.color);
    $('p-dots').innerHTML = story.paragraphs.map(() => '<i></i>').join('');
    $('p-end').hidden = true; $('p-toggle').hidden = false; setToggle();
    setTimerChip(0);
    $('player').hidden = false; $('player').scrollTop = 0;
    speak();
  }
  function setToggle() {
    $('p-toggle').textContent = paused ? '▶' : '⏸';
    $('p-toggle').setAttribute('aria-label', paused ? 'Devam et' : 'Duraklat');
    $('p-emoji').classList.toggle('playing', !!current && !paused);
  }
  function show() {
    $('p-text').textContent = current.paragraphs[index];
    [...$('p-dots').children].forEach((d, i) => { d.className = i < index ? 'done' : i === index ? 'now' : ''; });
  }
  function speak() {
    if (!current || paused) return;
    if (index >= current.paragraphs.length) { finish(); return; }
    show();
    const my = ++token;
    const next = () => { if (my === token && current && !paused) { index++; speak(); } };
    if (hasAudio(current)) {
      let fell = false;
      const fall = () => { if (!fell && my === token) { fell = true; fallback(next, my); } };
      const a = audioEl = new Audio(`audio/${current.id}/${index + 1}.wav`);
      a.onended = next; a.onerror = fall;
      a.play().catch(fall);
      return;
    }
    fallback(next, my);
  }
  function fallback(next, my) {
    // Reading-time fallback: ~65 ms per character, at least 3 s
    const wait = () => { demoTimer = setTimeout(next, demo ? 300 : Math.max(3000, current.paragraphs[index].length * 65)); };
    const voice = demo ? null : pickVoice();
    if (!voice) { wait(); return; }   // no Turkish voice on this device: never read Turkish with another language
    const u = new SpeechSynthesisUtterance(current.paragraphs[index]);
    u.voice = voice; u.lang = voice.lang; u.rate = 0.8; u.pitch = 1.05;   // slow, warm, calm
    u.onend = next; u.onerror = wait;
    synth.speak(u);
  }
  function finish() {
    $('p-dots').querySelectorAll('i').forEach(d => { d.className = 'done'; });
    $('p-text').textContent = '';
    $('p-lesson').textContent = 'Bugün öğrendik: ' + current.lesson;
    $('p-src').textContent = 'Kaynak: ' + current.sources;
    $('p-end').hidden = false; $('p-toggle').hidden = true;
    clearSleep(); current = null; setToggle();   // no autoplay: nothing starts next
  }
  function stop() {
    token++; clearTimeout(demoTimer);
    if (audioEl) { audioEl.onended = audioEl.onerror = null; audioEl.pause(); audioEl = null; }
    if (synth) synth.cancel();
    clearSleep();
  }
  function clearSleep() { clearTimeout(sleepTimer); sleepTimer = null; }

  $('p-toggle').onclick = () => {
    if (!current) return;
    paused = !paused;
    if (paused) {
      token++; clearTimeout(demoTimer);
      if (audioEl) audioEl.pause();
      if (synth) synth.cancel();
    } else speak();
    setToggle();
  };
  $('p-close').onclick = $('p-home').onclick = () => { stop(); current = null; setToggle(); $('player').hidden = true; };
  $('p-again').onclick = () => { if (last) start(last); };
  $('p-timers').onclick = e => {
    const chip = e.target.closest('.chip'); if (!chip) return;
    clearSleep(); const m = Number(chip.dataset.min); setTimerChip(m); if (!m || !current) return;
    sleepTimer = setTimeout(() => {
      stop(); current = null; setToggle();
      $('p-text').textContent = 'Uyku vakti geldi. İyi geceler 🌙 (zamanlayıcı doldu)';
      $('p-toggle').hidden = true;
    }, demo ? m * 100 : m * 60000);
  };
})();
