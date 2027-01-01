// Children's voices for the ayahs in child mode: in al-Minshawi's teaching recording the teacher reads an ayah and a group of
// children repeats it. Only the children's part is played. Cut points (seconds) were measured on the files: each cut sits in a
// silence and the voice pitch of the whole part was checked. 0: no clean children's part, so the same teacher reads that ayah.
(function () {
  const TEACHER = 'Minshawy_Teacher_128kbps', fileUrl = n => `https://download.quranicaudio.com/qdc/siddiq_minshawi/kids_repeat/${n}.mp3`;
  const CUTS = {
    1: [[3.8,8.15],[12.98,17.86],[21.2,24.41],[27.34,31.14],[36.1,41.53],[45.32,49.59],[61.62,74.34]],
    93: [[1.68,3.05],[6.42,9.74],[14.99,20.24],[26.8,33.22],[39.14,45.09],[50.92,56.7],[63.48,70.11],[76.29,82.52],[87.98,93.41],[99.59,105.91],[111.72,117.87]],
    94: [[3.67,7.49],[11.84,16.18],[21.75,27.4],[30.95,34.63],0,0,[57.7,61.61],[65.1,68.86]],
    95: [0,[9.39,11.91],[15.58,19.36],[27.95,36.53],0,[60.83,72.6],[77.75,82.71],[88.45,94.34]],
    96: [[5.27,10.49],[15.44,20.34],[24.45,28.63],[32.74,36.9],[42.89,49.25],[57.32,65.49],[68.69,72.27],0,[87.09,91.23],[94.73,98.47],[104.08,109.37],[112.81,116.42],[122.2,128.08],[134.47,141.04],0,[165.84,171.62],[174.49,177.41],[180.89,184.38],0],
    97: [[8.74,17.45],[23.96,30.43],[36.56,42.65],[55.42,68.16],[73.74,79.47]],
    98: [[14.68,29.64],[37.67,46.09],[50.36,54.9],[69.64,84.39],0,0,[194.71,207.89],0],
    99: [[5.21,10.67],[15.46,20.55],[25.39,30.51],[36.3,42.38],[47.33,52.44],[62.55,72.47],[80.49,88.47],[96.7,105.03]],
    100: [[3.68,7.19],[10.9,14.43],[18.18,21.76],[25.55,29.27],[32.97,36.81],[43.77,50.69],[56.38,62.33],[68.48,74.62],[81.67,88.63],[92.47,96.53],[104.11,111.78]],
    101: [[2.01,4.1],[6.14,8.1],0,[27.07,34.64],[41.43,48.48],[54.49,60.58],[64.79,69.55],[75.18,81.09],[84.52,88.54],[93.63,98.93],[101.35,104.12]],
    102: [[3.3,6.74],[10.58,14.76],[18.45,22.26],[27.22,32.58],[38.08,43.77],[47.3,51.0],[57.49,64.2],[72.22,80.27]],
    103: [[1.35,2.63],[7.84,12.97],[26.18,39.27]],
    104: [[4.62,9.47],[14.79,20.28],[26.08,32.22],0,[49.35,54.45],[58.19,61.73],[66.92,72.19],[77.58,83.42],[87.23,91.12]],
    105: [[6.68,13.61],[18.91,24.3],[29.71,35.38],[42.31,49.41],[54.33,59.31]],
    106: [[2.86,6.2],[13.28,20.52],[25.15,29.89],[41.26,52.62]],
    107: [[4.92,9.93],[14.77,19.44],[24.79,30.18],[33.73,37.28],[43.58,49.83],[55.12,60.2],[63.89,67.77]],
    108: [[6.37,12.9],[16.26,19.9],[24.22,28.99]],
    109: [[5.69,11.52],[16.78,21.91],[30.0,38.12],[44.4,50.81],[58.68,66.64],[70.63,74.87]],
    110: [[6.1,12.49],[21.23,30.04],0],
    111: [[6.76,13.67],[20.23,26.86],[31.42,36.11],[41.07,45.96],[51.14,56.52]],
    112: [[2.67,5.51],[7.82,10.12],[13.03,16.13],[20.37,24.92]],
    113: [[3.56,7.27],[10.47,13.8],[18.72,23.8],0,[41.16,46.17]],
    114: [[4.25,8.39],[10.95,13.71],[16.24,18.92],[24.23,29.59],[35.18,40.83],[45.17,51.86]]
  };
  const RATE = 44100, files = new Map();   // decoded surahs; only the last two are kept, a long one takes a lot of memory
  function decoded(n) {
    if (!files.has(n)) {
      const p = fetch(fileUrl(n)).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
        .then(b => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, RATE).decodeAudioData(b));
      files.set(n, p); p.catch(() => files.delete(n));
      if (files.size > 2) files.delete(files.keys().next().value);
    }
    return files.get(n);
  }
  // 16-bit mono WAV of the part between two seconds, with a 10 ms fade at both ends
  function wav(buffer, from, to) {
    const rate = buffer.sampleRate, data = buffer.getChannelData(0).subarray(Math.round(from * rate), Math.round(to * rate)), fade = rate / 100;
    const out = new DataView(new ArrayBuffer(44 + data.length * 2)), text = (at, s) => [...s].forEach((c, i) => out.setUint8(at + i, c.charCodeAt(0)));
    text(0, 'RIFF'); out.setUint32(4, 36 + data.length * 2, true); text(8, 'WAVEfmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true);
    out.setUint32(24, rate, true); out.setUint32(28, rate * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true); text(36, 'data'); out.setUint32(40, data.length * 2, true);
    data.forEach((v, i) => out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v * Math.min(1, i / fade, (data.length - i) / fade))) * 32767, true));
    return new Blob([out.buffer], { type: 'audio/wav' });
  }
  // An audio element that fetches and cuts its sound on the first play(); the players use it like any other
  function audio(ref) {
    const [n, a] = ref.split(':').map(Number), el = new Audio(), play = el.play.bind(el), pause = el.pause.bind(el);
    let ready = null, wanted = false;
    el.play = () => {
      wanted = true;
      ready = ready || decoded(n).then(b => { const rate = el.playbackRate, url = URL.createObjectURL(wav(b, ...CUTS[n][a - 1])); el.src = url; el.playbackRate = rate; el.addEventListener('ended', () => setTimeout(() => URL.revokeObjectURL(url), 1000), { once: true }); });
      return ready.then(() => wanted ? play() : undefined);
    };
    el.pause = () => { wanted = false; pause(); };
    return el;
  }
  const on = () => isChildProfile() && S.ayar.childReciter !== 'teacher';
  window.KidsRecitation = {
    on, audio,
    // The address of an ayah in child mode; outside the table, without internet (the phone may hold the reciter's files) or when
    // the family chose the teacher, a normal recording
    url(r) { const [n, a] = r.split(':').map(Number); return !on() || navigator.onLine === false || !CUTS[n] ? ayahUrl(r) : CUTS[n][a - 1] ? 'kids:' + r : ayahUrl(r, TEACHER); }
  };
})();
