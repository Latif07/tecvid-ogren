/* Kur'an Yolum — a teacher records the letter and syllable sounds on their own phone, checks them and sends them as one zip file. */
'use strict';
(() => {
  // ------------------------------------------------------------ technical check of a fresh recording
  const PROBLEMS = {
    silent: () => t('Hiç ses duyulmadı. Mikrofonu kapatmadığından emin ol ve tekrar oku.'),
    quiet: () => t('Ses çok kısık. Telefona biraz daha yaklaşıp tekrar oku.'),
    clipped: () => t('Ses patlıyor. Telefonu biraz uzaklaştırıp tekrar oku.'),
    short: () => t('Kayıt çok kısa. Okuman bitince ⏹ ile durdur ve tekrar oku.'),
  };
  // Samples are -1..1; returns '' when the recording is usable
  function checkSamples(data, rate) {
    let peak = 0, clipped = 0;
    for (let i = 0; i < data.length; i++) { const a = Math.abs(data[i]); if (a > peak) peak = a; if (a >= .99) clipped++; }
    if (peak < .02) return 'silent';
    if (peak < .08) return 'quiet';
    if (clipped > data.length * .02) return 'clipped';
    const gate = Math.max(.02, peak * .1), step = Math.max(1, Math.round(rate / 100));
    let voiced = 0;   // 10 ms windows that carry sound
    for (let i = 0; i < data.length; i += step) for (let j = i; j < i + step && j < data.length; j++) if (Math.abs(data[j]) >= gate) { voiced++; break; }
    return voiced < 10 ? 'short' : '';
  }
  // A recording this browser cannot decode is accepted: the teacher still listens to it in the review
  async function checkRecording(blob) {
    const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return '';
    let ctx;
    try { ctx = new Ctx(); const b = await ctx.decodeAudioData(await blob.arrayBuffer()); return checkSamples(b.getChannelData(0), b.sampleRate); }
    catch (e) { return ''; }
    finally { if (ctx) ctx.close().catch(() => { }); }
  }

  // ------------------------------------------------------------ the items, in recording order
  function items() {
    const D = window.HarfDers;
    return D.letters.map(h => ({ k: 'h:' + h, ar: h, label: D.letterName(h), tab: 'harf' }))
      .concat(...D.vowelLetters.map(h => [0, 1, 2].map(i => ({ k: 'hr:' + h + ':' + i, ar: h + D.marks[i], label: D.readSyllable(h, i), tab: 'hareke' }))));
  }

  // ------------------------------------------------------------ one recording at a time
  let rec = null;       // { k, r, timer }
  let starting = false, warning = null;   // { k, text }
  const onRecordingScreen = () => ['harfSesleri', 'harfKontrol'].includes(screenStack[screenStack.length - 1][0]);
  const redraw = () => { if (onRecordingScreen()) renderScreen(); };
  async function toggleRecording(k, done) {
    if (rec) { const same = rec.k === k; if (rec.r.state !== 'inactive') rec.r.stop(); if (same) return; }
    if (starting) return;
    if (!navigator.mediaDevices || !window.MediaRecorder) return toast(t('Bu cihazda ses kaydı desteklenmiyor.'));
    starting = true; HarfSes.dur();
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (e) { starting = false; return toast(t('Mikrofon izni verilmedi. Telefon ayarlarından Kur\'an Yolum için mikrofona izin ver.')); }
    const parts = [], r = new MediaRecorder(stream), me = { k, r };
    r.ondataavailable = e => { if (e.data && e.data.size) parts.push(e.data); };
    r.onstop = async () => {
      stream.getTracks().forEach(x => x.stop()); clearTimeout(me.timer); if (rec === me) rec = null;
      const blob = parts.length ? new Blob(parts, { type: r.mimeType || 'audio/webm' }) : null;
      const problem = blob ? await checkRecording(blob) : 'silent';
      let saved = false;
      if (problem) { warning = { k, text: PROBLEMS[problem]() }; toast(warning.text); }   // a bad take never replaces an earlier one
      else { try { await HarfSes.kaydet(k, blob); saved = true; warning = null; toast(t('Kaydedildi ✓')); } catch (e) { toast(t('Kaydedilemedi: ') + (e.message || e)); } }
      redraw(); if (saved && done) done();
    };
    rec = me; starting = false; warning = null; r.start(); me.timer = setTimeout(() => r.state !== 'inactive' && r.stop(), 3000);
    redraw();
  }

  // ------------------------------------------------------------ one zip file with every recording on this phone
  const CRC = Array.from({ length: 256 }, (_, n) => { for (let i = 0; i < 8; i++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const crc32 = b => { let c = -1; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  // Uncompressed zip (audio is already compressed); files: [{ name (ASCII), data: Uint8Array }]
  function buildZip(files) {
    const parts = [], central = [], DATE = 0x21;   // 1980-01-01
    let offset = 0;
    const record = (size, fields) => { const v = new DataView(new ArrayBuffer(size)); fields.forEach(([at, bytes, value]) => v['setUint' + bytes * 8](at, value, true)); return new Uint8Array(v.buffer); };
    files.forEach(f => {
      const name = new TextEncoder().encode(f.name), crc = crc32(f.data), n = f.data.length;
      const local = record(30, [[0, 4, 0x04034b50], [4, 2, 20], [12, 2, DATE], [14, 4, crc], [18, 4, n], [22, 4, n], [26, 2, name.length]]);
      parts.push(local, name, f.data);
      central.push(record(46, [[0, 4, 0x02014b50], [4, 2, 20], [6, 2, 20], [14, 2, DATE], [16, 4, crc], [20, 4, n], [24, 4, n], [28, 2, name.length], [42, 4, offset]]), name);
      offset += 30 + name.length + n;
    });
    const size = central.reduce((a, p) => a + p.length, 0);
    return new Blob([...parts, ...central, record(22, [[0, 4, 0x06054b50], [8, 2, files.length], [10, 2, files.length], [12, 4, size], [16, 4, offset]])], { type: 'application/zip' });
  }
  const extensionOf = type => /mp4|aac|m4a/.test(type) ? 'm4a' : /ogg/.test(type) ? 'ogg' : /mpeg/.test(type) ? 'mp3' : /wav/.test(type) ? 'wav' : 'webm';
  async function packRecordings() {
    const files = [], entries = [];
    for (const x of items().filter(x => HarfSes.kendi(x.k))) {
      const blob = await HarfSes.al(x.k); if (!blob) continue;
      const file = HarfSes.fileBase(x.k) + '.' + extensionOf(blob.type);
      files.push({ name: file, data: new Uint8Array(await blob.arrayBuffer()) });
      entries.push({ key: x.k, file, type: blob.type, approved: HarfSes.approved(x.k) });
    }
    files.push({ name: 'manifest.json', data: new TextEncoder().encode(JSON.stringify({ format: 'harf-kayit-1', date: isoToday(), entries }, null, 1)) });
    return { count: entries.length, name: `harf-kayitlari-${isoToday()}.zip`, blob: buildZip(files) };
  }
  const base64 = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = () => no(r.error); r.readAsDataURL(blob); });
  let sending = false;
  async function sendRecordings() {
    if (sending) return;
    sending = true;
    try {
      await HarfSes.ac();
      const pack = await packRecordings(); if (!pack.count) return toast(t('Henüz kayıt yok.'));
      const fs = FS(), share = window.capEklenti('Share');
      if (fs && share) {   // Android app: the WebView can neither share nor download a blob
        await fs.writeFile({ directory: 'CACHE', path: pack.name, data: await base64(pack.blob) });
        const { uri } = await fs.getUri({ directory: 'CACHE', path: pack.name });
        await share.share({ title: t('Harf kayıtları'), files: [uri] }).catch(e => { if (!/cancel/i.test(e && e.message)) throw e; });
        return;
      }
      const file = new File([pack.blob], pack.name, { type: 'application/zip' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file], title: t('Harf kayıtları') }); return; }
        catch (e) { if (e && e.name === 'AbortError') return; }   // otherwise fall back to a download
      }
      const url = URL.createObjectURL(pack.blob), a = document.createElement('a');
      a.href = url; a.download = pack.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
      toast(t('Dosya indirildi: {0}. Bu dosyayı bize gönder.', pack.name));
    } catch (e) { console.warn('send recordings', e); toast(t('Kayıtlar gönderilemedi.')); }
    finally { sending = false; }
  }

  // ------------------------------------------------------------ recording screen
  let jumpTo = null;   // key of the cell to scroll to after "next unrecorded"
  const counts = () => { const all = items(), mine = all.filter(x => HarfSes.kendi(x.k)); return { all, mine, approved: mine.filter(x => HarfSes.approved(x.k)).length }; };
  EKRAN.harfSesleri = function (sekme = 'harf') {
    const D = window.HarfDers, { all, mine, approved } = counts(), missing = all.filter(x => !HarfSes.kendi(x.k));
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });   // ask the browser not to evict the recordings
    const cell = x => {
      const own = HarfSes.kendi(x.k), has = HarfSes.var(x.k), busy = rec && rec.k === x.k;
      return `<div class="ses-hucre ${own ? 'var' : ''} ${busy ? 'kayitta' : ''}" data-cell="${x.k}"><span class="ar" lang="ar">${x.ar}</span><small>${esc(x.label)}${HarfSes.approved(x.k) ? ' ✓' : ''}</small>
        <div class="ses-dugmeler"><button class="ses-kaydet" data-skayit="${x.k}" aria-label="${t('Kaydet')}">${busy ? '⏹' : '●'}</button>${has ? `<button data-hses="${x.k}" aria-label="${t('Dinle')}">▶</button>` : ''}${own ? `<button data-ssil="${x.k}" aria-label="${t('Sil')}">🗑</button>` : ''}</div>
        ${warning && warning.k === x.k ? `<small class="ses-uyari">${warning.text}</small>` : ''}</div>`;
    };
    const tabCount = tab => `${all.filter(x => x.tab === tab && HarfSes.kendi(x.k)).length}/${all.filter(x => x.tab === tab).length}`;
    app.innerHTML = `${pageHeader(t('Harf seslerini kaydet'))}<main>
      <article class="kart ses-ozet"><p>${t('Harfleri ve heceleri tek tek oku: ● ile başlat, bir kez açık ve doğru mahreçle oku, ⏹ ile bitir (en fazla 3 saniye).')}</p>
        <p class="soluk kucukyazi">${t('Kayıtlar “Kayıtları gönder” diyene kadar yalnızca bu telefonda durur. İstediğin zaman bırakıp aynı telefondan, aynı tarayıcıdan devam edebilirsin.')}</p>
        <p class="ses-sayac"><b>${t('{0}/{1} kaydedildi', mine.length, all.length)}</b> · ${t('{0} onaylandı', approved)}</p><div class="bar"><div class="iyi" style="width:${Math.round(mine.length / all.length * 100)}%"></div></div>
        ${missing.length ? `<button class="btn genis" id="sesSiradaki">${t('Sıradaki kaydedilmemiş')}</button>` : ''}
        <div class="ses-eylem"><button class="btn ${missing.length ? 'ikincil' : ''}" data-git="harfKontrol" ${mine.length ? '' : 'disabled'}>✓ ${t('Kontrol et')}</button>
          <button class="btn ikincil" id="sesGonder" ${mine.length ? '' : 'disabled'}>📤 ${t('Kayıtları gönder')}</button></div></article>
      <div class="sekmeler"><button class="${sekme === 'harf' ? 'aktif' : ''}" data-ssekme="harf">${t('Harfler')} (${tabCount('harf')})</button><button class="${sekme === 'hareke' ? 'aktif' : ''}" data-ssekme="hareke">${t('Harekeli heceler')} (${tabCount('hareke')})</button></div>
      <div class="ses-izgara ${sekme}">${all.filter(x => x.tab === sekme).map(cell).join('')}</div></main>`;
    app.querySelectorAll('[data-ssekme]').forEach(b => b.onclick = () => switchScreen('harfSesleri', b.dataset.ssekme));
    app.querySelectorAll('[data-hses]').forEach(b => b.onclick = async () => { if (!(await HarfSes.playKey(b.dataset.hses, b))) toast(t('Ses çalınamadı.')); });
    app.querySelectorAll('[data-ssil]').forEach(b => b.onclick = async () => { await HarfSes.sil(b.dataset.ssil).catch(() => { }); renderScreen(); });
    app.querySelectorAll('[data-skayit]').forEach(b => b.onclick = () => toggleRecording(b.dataset.skayit));
    const send = document.getElementById('sesGonder'); send.onclick = sendRecordings;
    const next = document.getElementById('sesSiradaki');
    if (next) next.onclick = () => { jumpTo = missing[0].k; switchScreen('harfSesleri', missing[0].tab); };
    const target = jumpTo && app.querySelector(`[data-cell="${jumpTo}"]`);
    if (target) { jumpTo = null; target.classList.add('sirada'); EKRAN._scrollHandled = true; target.scrollIntoView({ block: 'center' }); }
  };

  // ------------------------------------------------------------ review: the teacher hears their own recordings one by one
  let current = null, heard = null;   // key shown; key that was last played automatically
  EKRAN.harfKontrol = function () {
    const { mine, approved } = counts();
    if (!mine.length) { app.innerHTML = `${pageHeader(t('Kontrol et'))}<main><article class="kart"><p>${t('Henüz kayıt yok.')}</p></article></main>`; return; }
    let i = mine.findIndex(x => x.k === current);
    if (i < 0) i = mine.findIndex(x => !HarfSes.approved(x.k));   // resume at the first one not yet approved
    const all = approved === mine.length && i < 0;
    if (all) {
      app.innerHTML = `${pageHeader(t('Kontrol et'))}<main><article class="kart kontrol-kart"><h2>${t('Maşallah, {0} kaydın hepsi onaylandı.', mine.length)}</h2>
        <button class="btn genis" id="sesGonder">📤 ${t('Kayıtları gönder')}</button><button class="btn ikincil genis" id="kontrolBastan">${t('Baştan dinle')}</button></article></main>`;
      document.getElementById('sesGonder').onclick = sendRecordings;
      document.getElementById('kontrolBastan').onclick = () => { current = mine[0].k; heard = null; renderScreen(); };
      return;
    }
    const x = mine[i], busy = !!rec && rec.k === x.k, ok = HarfSes.approved(x.k);
    current = x.k;
    app.innerHTML = `${pageHeader(t('Kontrol et'))}<main><article class="kart kontrol-kart">
      <p class="ses-sayac"><b>${t('{0}/{1} onaylandı', approved, mine.length)}</b> · ${i + 1}/${mine.length}</p><div class="bar"><div class="iyi" style="width:${Math.round(approved / mine.length * 100)}%"></div></div>
      <div class="ar kontrol-harf" lang="ar">${x.ar}</div><p class="kontrol-ad">${esc(x.label)} ${ok ? `<span class="rozet ok">✓ ${t('Onaylandı')}</span>` : ''}</p>
      ${warning && warning.k === x.k ? `<p class="ses-uyari">${warning.text}</p>` : ''}
      <button class="btn ikincil genis" id="kontrolDinle" ${busy ? 'disabled' : ''}>🔊 ${t('Tekrar dinle')}</button>
      <div class="ses-eylem buyuk"><button class="btn ikincil" id="kontrolKayit">${busy ? `⏹ ${t('Bitir')}` : `● ${t('Tekrar oku')}`}</button><button class="btn" id="kontrolDogru" ${busy ? 'disabled' : ''}>✓ ${t('Doğru')}</button></div>
      <div class="ses-eylem"><button class="btn ikincil" id="kontrolOnceki" ${busy || !i ? 'disabled' : ''}>‹ ${t('Önceki')}</button><button class="btn ikincil" id="kontrolSonraki" ${busy || i === mine.length - 1 ? 'disabled' : ''}>${t('Sonraki')} ›</button></div></article></main>`;
    const listen = document.getElementById('kontrolDinle');
    const play = async () => { if (!(await HarfSes.playKey(x.k, listen))) toast(t('Ses çalınamadı.')); };
    listen.onclick = play;
    document.getElementById('kontrolKayit').onclick = () => toggleRecording(x.k, () => { heard = null; redraw(); });
    document.getElementById('kontrolDogru').onclick = () => {
      HarfSes.approve(x.k);
      const next = mine.slice(i + 1).concat(mine.slice(0, i)).find(y => !HarfSes.approved(y.k));
      current = next ? next.k : null; renderScreen();
    };
    document.getElementById('kontrolOnceki').onclick = () => { current = mine[i - 1].k; renderScreen(); };
    document.getElementById('kontrolSonraki').onclick = () => { current = mine[i + 1].k; renderScreen(); };
    if (!busy && heard !== x.k) { heard = x.k; setTimeout(() => { if (document.getElementById('kontrolDinle') === listen) play(); }, 350); }
  };

  // ------------------------------------------------------------ direct link (?kayit=1) to hand the screen to a teacher
  // A child profile still passes the parent lock; a fresh install does not have to answer the welcome questions first
  function openRecordingLink() {
    if (!/[?&]kayit(=1)?(&|$)/.test(location.search)) return false;
    if (isChildProfile()) { homePage(); askParentLock().then(opened => { if (opened) navigateTo('harfSesleri'); }); return true; }
    screenStack = [[AKTIF().yas ? homeRoot() : 'hosgeldin', []], ['harfSesleri', []]]; renderScreen();
    return true;
  }

  window.HarfKayit = { checkSamples, buildZip, packRecordings, send: sendRecordings, openLink: openRecordingLink };
})();
