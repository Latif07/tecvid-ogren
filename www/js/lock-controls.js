// Pause, previous and next ayah from the lock screen, the notification shade and the headset button while the Qur'an is playing.
// The players hand over each ayah's sound with track(); stopAudio() clears it. Browsers without a media session are left alone.
// The Android app's web view has no media session, so there the MediaSession plugin (a media notification) does the same work.
(function () {
  const ms = navigator.mediaSession; let current = null;
  const set = (name, fn) => { try { ms.setActionHandler(name, fn); } catch (e) { /* this browser does not know the action */ } };
  const state = paused => { if (ms) ms.playbackState = paused ? 'paused' : 'playing'; native.state(paused ? 'paused' : 'playing'); };
  const native = (() => {
    const STOP_AFTER_MS = 4000;
    let up = false, hasSteps = null, stopTimer = null;
    const plugin = () => window.capEklenti && window.capEklenti('MediaSession');
    const call = (name, ...args) => { try { const r = plugin()[name](...args); if (r && r.catch) r.catch(() => { }); } catch (e) { /* the sound goes on without the notification */ } };
    const on = (action, fn) => fn ? call('setActionHandler', { action }, fn) : call('setActionHandler', { action });
    return {
      track(player, info) {
        // Android refuses to start the notification service while the app is in the background, and that would crash the app
        if (!plugin() || (!up && document.hidden)) return;
        clearTimeout(stopTimer); stopTimer = null;
        if (hasSteps === null) { on('play', () => current && press(false)); on('pause', () => current && press(true)); }
        const steps = !!player.next;
        if (hasSteps !== steps) { hasSteps = steps; on('nexttrack', steps && (() => current && current.next && current.next())); on('previoustrack', steps && (() => current && current.prev && current.prev())); }
        call('setMetadata', info); up = true;
      },
      state(value) { if (up && !stopTimer && plugin()) call('setPlaybackState', { playbackState: value }); },
      // Later, not at once: a service stopped before it has started crashes the app, and the next page starts again within this time
      clear() { if (!up || stopTimer) return; stopTimer = setTimeout(() => { stopTimer = null; up = false; call('setPlaybackState', { playbackState: 'none' }); }, STOP_AFTER_MS); }
    };
  })();
  const press = pause => { if (pause) current.pause(); else current.play(); state(pause); };
  // player: { title, paused(), pause(), play(), next(), prev() }
  function track(au, player) {
    current = player;
    // The system can pause too (a phone call, unplugged headphones): the player on the screen follows it
    au.onpause = () => { if (ses === au && au.paused && !au.ended && current === player && !player.paused()) { player.pause(); state(true); } };
    au.onplay = () => { if (ses === au && !au.paused && current === player && player.paused()) { player.play(); state(false); } };
    const info = { title: player.title, artist: currentReciter().ad, album: 'Kur\'an Yolum' };
    native.track(player, info); native.state(player.paused() ? 'paused' : 'playing');
    if (!ms) return;
    if (window.MediaMetadata) ms.metadata = new MediaMetadata({ ...info, artwork: [192, 512].map(s => ({ src: `icons/icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png' })) });
    state(player.paused());
    set('play', () => press(false)); set('pause', () => press(true));
    set('previoustrack', player.prev); set('nexttrack', player.next);
  }
  function clear() {
    if (!current) return; current = null; native.clear(); if (!ms) return;
    ms.metadata = null; ms.playbackState = 'none'; for (const a of ['play', 'pause', 'previoustrack', 'nexttrack']) set(a, null);
  }
  window.LockControls = { track, clear, state: paused => { if (current) state(paused); } };
})();
