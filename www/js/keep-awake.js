// Keeps the phone screen on while the user reads, listens or memorises. Without a touch or a playing sound for ten minutes
// the lock is given back, so a forgotten phone does not drain its battery. Browsers without the wake lock are left alone.
(function () {
  const SCREENS = new Set(['sayfa', 'sure', 'ezberCalis', 'tekrarla', 'muezzinMetin', 'muezzinProva']), IDLE_MS = 10 * 60 * 1000;
  let lock = null, pending = false, wanted = false, lastUse = Date.now();
  const playing = () => !!(ses && !ses.paused);
  const active = () => wanted && document.visibilityState === 'visible' && (playing() || Date.now() - lastUse < IDLE_MS);
  async function update() {
    if (!navigator.wakeLock || pending) return;
    if (!active()) { if (lock) { const l = lock; lock = null; l.release().catch(() => { }); } return; }
    if (lock) return;
    pending = true;
    try {
      const l = await navigator.wakeLock.request('screen'); lock = l;
      l.addEventListener('release', () => { if (lock === l) lock = null; });
    } catch (e) { /* low battery or not allowed: the screen simply behaves as usual */ }
    pending = false;
    if (lock && !active()) update();
  }
  const used = () => { lastUse = Date.now(); if (wanted && !lock) update(); };
  for (const type of ['pointerdown', 'keydown', 'scroll']) document.addEventListener(type, used, { passive: true, capture: true });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') lastUse = Date.now(); update(); });
  setInterval(() => { if (playing()) lastUse = Date.now(); update(); }, 30000);
  window.KeepAwake = { screen(name) { wanted = SCREENS.has(name); if (wanted) lastUse = Date.now(); update(); } };
})();
