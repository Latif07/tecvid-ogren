// Microphone audio graph and reading model stand-ins. window.__rec controls what the "model" hears.
// mic: window.__mic(samples, level) pushes audio into the live capture; window.__rec.heard is the phonetic text returned.
module.exports = function fakeRecitation() {
  const R = window.__rec = { heard: '', notes: () => [], reportFails: false, reports: [], level: 0.2, phon: {}, processors: [] };
  class Node { connect() { } disconnect() { } }
  window.AudioContext = class {
    constructor() { this.sampleRate = 16000; this.destination = {}; this.audioWorklet = { addModule: async () => { throw new Error('no worklet'); } }; }
    createMediaStreamSource() { return new Node(); }
    createScriptProcessor() { const n = new Node(); R.processors.push(n); return n; }
    createAnalyser() { const n = new Node(); n.fftSize = 1024; n.getFloatTimeDomainData = buf => buf.fill(R.level); return n; }
    close() { return Promise.resolve(); }
  };
  window.__mic = (samples, level = 0.2) => { const n = R.processors[R.processors.length - 1], a = new Float32Array(samples).map((_, i) => level * (i % 2 ? 1 : -1)); n.onaudioprocess({ inputBuffer: { getChannelData: () => a } }); };
  // phonetic text: every word of the surah gets its own block of 6 different characters
  const fonetik = async n => {
    const s = window.QURAN_WORDS(n); let code = 0x4e00 + n * 1000;
    return s.map(words => { let p = ''; const sp = words.map(() => { const from = p.length; for (let i = 0; i < 6; i++) p += String.fromCharCode(code++); return [from, p.length]; }); R.phon[n] = R.phon[n] || []; return { p, sp }; });
  };
  window.Okuma = {
    modelAc: async p => { if (p) p(0.5); },
    fonetik: async n => { await window.__loadSurah(n); return fonetik(n); },
    dinle: async () => ({ heard: R.heard, probs: [], times: Array.from({ length: R.heard.length }, (_, i) => (i + 1) * 0.05) }),
    ayetRaporu: async (n, a) => { R.reports.push(n + ':' + a); if (R.reportFails) throw new Error('model error'); const words = window.QURAN_WORDS(n)[a - 1]; return { heard: 'x'.repeat(20), kelimeler: words.map((_, i) => ({ index: i, notes: R.notes(n, a, i), madd: [] })) }; }
  };
  // whole phonetic text of the surah, for building what was "heard"
  R.text = async (n, from, to) => (await fonetik(n)).slice(from - 1, to).map(f => f.p).join('');
};
