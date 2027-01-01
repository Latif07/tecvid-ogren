// Pause, previous and next ayah from the lock screen, the notification shade and the headset button while the Qur'an is playing.
// The players hand over each ayah's sound with track(); stopAudio() clears it. Browsers without a media session are left alone.
(function () {
  const ms = navigator.mediaSession; let current = null;
  const set = (name, fn) => { try { ms.setActionHandler(name, fn); } catch (e) { /* this browser does not know the action */ } };
  const state = paused => { if (ms) ms.playbackState = paused ? 'paused' : 'playing'; };
  // player: { title, paused(), pause(), play(), next(), prev() }
  function track(au, player) {
    current = player;
    // The system can pause too (a phone call, unplugged headphones): the player on the screen follows it
    au.onpause = () => { if (ses === au && au.paused && !au.ended && current === player && !player.paused()) { player.pause(); state(true); } };
    au.onplay = () => { if (ses === au && !au.paused && current === player && player.paused()) { player.play(); state(false); } };
    if (!ms) return;
    if (window.MediaMetadata) ms.metadata = new MediaMetadata({ title: player.title, artist: currentReciter().ad, album: 'Kur\'an Yolum', artwork: [192, 512].map(s => ({ src: `icons/icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png' })) });
    state(player.paused());
    set('play', () => { player.play(); state(false); }); set('pause', () => { player.pause(); state(true); });
    set('previoustrack', player.prev); set('nexttrack', player.next);
  }
  function clear() {
    if (!current) return; current = null; if (!ms) return;
    ms.metadata = null; ms.playbackState = 'none'; for (const a of ['play', 'pause', 'previoustrack', 'nexttrack']) set(a, null);
  }
  window.LockControls = { track, clear, state: paused => { if (current) state(paused); } };
})();
