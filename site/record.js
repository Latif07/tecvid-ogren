// Narrator recording studio: records each paragraph, converts it to 22.05 kHz mono WAV, downloads a zip.
(function () {
  const $ = id => document.getElementById(id);
  const sel = $('story'), list = $('list');
  const takes = {};            // "<storyId>/<n>" -> Uint8Array (wav)
  let stream = null, rec = null;   // rec = { mr, chunks, li, key }

  window.STORIES.forEach(s => sel.add(new Option(s.title, s.id)));
  const story = () => window.STORIES.find(s => s.id === sel.value);

  function render() {
    const s = story();
    list.innerHTML = s.paragraphs.map((p, i) =>
      `<li data-n="${i + 1}"><p>${i + 1}. ${p}</p>` +
      `<button class="rec-btn rec">● Kaydet</button> <button class="play-btn" disabled>▶ Dinle</button>` +
      `<span class="st"></span></li>`).join('');
    Object.keys(takes).forEach(k => { if (k.startsWith(s.id + '/')) mark(list.children[Number(k.split('/')[1]) - 1], true); });
    count();
  }
  function mark(li, done) {
    li.classList.toggle('done', done); li.querySelector('.play-btn').disabled = !done;
    li.querySelector('.st').textContent = done ? 'Kaydedildi ✓' : '';
  }
  function count() {
    const s = story(), n = Object.keys(takes).filter(k => k.startsWith(s.id + '/')).length;
    $('count').textContent = `${n} / ${s.paragraphs.length} paragraf kaydedildi`;
  }
  function showErr(msg) { $('err').hidden = !msg; $('err').textContent = msg || ''; }

  list.addEventListener('click', async e => {
    const li = e.target.closest('li'); if (!li) return;
    const key = story().id + '/' + li.dataset.n;
    if (e.target.classList.contains('play-btn')) {
      new Audio(URL.createObjectURL(new Blob([takes[key]], { type: 'audio/wav' }))).play(); return;
    }
    if (!e.target.classList.contains('rec-btn')) return;
    if (rec && rec.li === li) { rec.mr.stop(); return; }   // stop this recording
    if (rec) return;                                       // another row is recording
    showErr('');
    try { stream = stream || await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (err) { showErr('Mikrofona erişilemedi: izin verin ve sayfayı localhost/https üzerinden açın.'); return; }
    const mr = new MediaRecorder(stream), chunks = [];
    rec = { mr, li, key };
    mr.ondataavailable = ev => chunks.push(ev.data);
    mr.onstop = async () => {
      const btn = li.querySelector('.rec-btn'); btn.textContent = '● Yeniden kaydet'; btn.classList.add('rec');
      rec = null;
      try { takes[key] = await toWav(new Blob(chunks)); mark(li, true); count(); }
      catch (err) { showErr('Kayıt çevrilemedi: ' + err.message); }
    };
    mr.start();
    const btn = li.querySelector('.rec-btn'); btn.textContent = '■ Durdur'; li.querySelector('.st').textContent = 'Kayıtta…';
  });
  sel.onchange = render;

  // Blob (webm/ogg) -> mono 22.05 kHz 16-bit WAV bytes
  async function toWav(blob) {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const dec = await ctx.decodeAudioData(await blob.arrayBuffer()); ctx.close();
    const rate = 22050, len = Math.max(1, Math.round(dec.duration * rate));
    const off = new OfflineAudioContext(1, len, rate);
    const src = off.createBufferSource(); src.buffer = dec; src.connect(off.destination); src.start();
    const f = (await off.startRendering()).getChannelData(0);
    const dv = new DataView(new ArrayBuffer(44 + f.length * 2));
    const str = (o, t) => { for (let i = 0; i < t.length; i++) dv.setUint8(o + i, t.charCodeAt(i)); };
    str(0, 'RIFF'); dv.setUint32(4, 36 + f.length * 2, true); str(8, 'WAVE'); str(12, 'fmt ');
    dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
    dv.setUint32(24, rate, true); dv.setUint32(28, rate * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true);
    str(36, 'data'); dv.setUint32(40, f.length * 2, true);
    for (let i = 0; i < f.length; i++) dv.setInt16(44 + i * 2, Math.max(-1, Math.min(1, f[i])) * 0x7fff, true);
    return new Uint8Array(dv.buffer);
  }

  // Minimal zip (store, no compression)
  const crcTable = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(b) { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = crcTable[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
  function makeZip(files) {
    const enc = new TextEncoder(), parts = [], central = []; let offset = 0;
    files.forEach(f => {
      const name = enc.encode(f.name), crc = crc32(f.data);
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true);
      lh.setUint16(10, 0, true); lh.setUint16(12, 33, true); lh.setUint32(14, crc, true);
      lh.setUint32(18, f.data.length, true); lh.setUint32(22, f.data.length, true); lh.setUint16(26, name.length, true);
      parts.push(new Uint8Array(lh.buffer), name, f.data);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true);
      ch.setUint16(12, 0, true); ch.setUint16(14, 33, true); ch.setUint32(16, crc, true);
      ch.setUint32(20, f.data.length, true); ch.setUint32(24, f.data.length, true); ch.setUint16(28, name.length, true);
      ch.setUint32(42, offset, true);
      central.push(new Uint8Array(ch.buffer), name);
      offset += 30 + name.length + f.data.length;
    });
    const cdSize = central.reduce((n, p) => n + p.length, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
    end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
    return new Blob([...parts, ...central, new Uint8Array(end.buffer)], { type: 'application/zip' });
  }

  $('zip').onclick = () => {
    const s = story();
    const files = Object.keys(takes).filter(k => k.startsWith(s.id + '/'))
      .sort((a, b) => Number(a.split('/')[1]) - Number(b.split('/')[1]))
      .map(k => ({ name: 'audio/' + k + '.wav', data: takes[k] }));
    if (!files.length) { showErr('Önce en az bir paragraf kaydedin.'); return; }
    showErr('');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(makeZip(files)); a.download = s.id + '-audio.zip'; a.click();
  };
  render();
})();
