// init script: deterministic microphone, recorder, audio element, speech and clipboard/share. Controlled through window.__media.
module.exports = function fakeMedia() {
  const M = window.__media = { deny: false, played: [], recorders: [], spoken: [], shared: [], autoEnd: false, blob: [1, 2, 3, 4] };
  const stream = () => ({ getTracks: () => [{ stop: () => { M.stopped = (M.stopped || 0) + 1; } }], getAudioTracks: () => [] });
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: async () => { if (M.deny) throw new DOMException('denied', 'NotAllowedError'); return stream(); } } });
  window.MediaRecorder = class {
    constructor() { this.state = 'inactive'; this.mimeType = 'audio/webm'; M.recorders.push(this); }
    start() { this.state = 'recording'; }
    stop() { if (this.state === 'inactive') return; this.state = 'inactive'; setTimeout(() => { if (this.ondataavailable) this.ondataavailable({ data: new Blob([new Uint8Array(M.blob)], { type: 'audio/webm' }) }); if (this.onstop) this.onstop(); }, 0); }
    static isTypeSupported() { return true; }
  };
  window.Audio = class extends EventTarget {
    constructor(src) { super(); this.src = src || ''; this.paused = true; this.duration = 1; this.currentTime = 0; this.playbackRate = 1; this.volume = 1; this.readyState = 4; M.last = this; }
    play() { this.paused = false; M.played.push(this.src); if (M.fail) { setTimeout(() => this.onerror && this.onerror(new Event('error')), 0); return Promise.reject(new Error('no audio')); } if (M.autoEnd) setTimeout(() => this.finish(), 5); return Promise.resolve(); }
    pause() { this.paused = true; }
    load() { }
    removeAttribute() { this.src = ''; }
    finish() { this.paused = true; this.currentTime = this.duration; if (this.onended) this.onended(new Event('ended')); this.dispatchEvent(new Event('ended')); }
  };
  HTMLMediaElement.prototype.play = function () { M.played.push(this.src); return Promise.resolve(); };
  if (window.speechSynthesis) {
    window.speechSynthesis.speak = u => { M.spoken.push(u.text); setTimeout(() => u.onend && u.onend(), 5); };
    window.speechSynthesis.cancel = () => { };
    window.speechSynthesis.getVoices = () => [{ lang: 'tr-TR', name: 'tr' }, { lang: 'ar-SA', name: 'ar' }, { lang: 'en-US', name: 'en' }];
  }
};
