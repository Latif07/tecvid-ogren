/* Kur'an Yolum — a teacher records the letter, syllable and prayer line sounds on their own phone, checks them and sends them as one zip file. */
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
  // Prayer texts that are not from the Qur'an are recorded line by line
  const duaTexts = () => [window.DUALAR, window.MUEZZIN].flatMap(s => ((s && s.M) || []).filter(x => x.satir));
  const duaItems = x => x.satir.map((s, i) => ({ k: duaKey(x.id, i), ar: s.ar, label: t('{0} · {1}. satır', x.ad, i + 1), tab: 'dua', line: i, reading: s.ok }));
  function items() {
    const D = window.LetterSet;
    return D.letters.map(h => ({ k: 'h:' + h, ar: h, label: D.letterName(h), tab: 'harf' }))
      .concat(...D.vowelLetters.map(h => [0, 1, 2].map(i => ({ k: 'hr:' + h + ':' + i, ar: h + D.marks[i], label: D.readSyllable(h, i), tab: 'hareke' }))), ...duaTexts().map(duaItems));
  }

  // ------------------------------------------------------------ one recording at a time
  let rec = null;       // { k, r, timer }
  let starting = false, warning = null;   // { k, text }
  const onRecordingScreen = () => ['harfSesleri', 'letterReview', 'duaRecord'].includes(screenStack[screenStack.length - 1][0]);
  const redraw = () => { if (onRecordingScreen()) renderScreen(); };
  // A line saved after the learner already went back: the text and rehearsal screens must pick up the new take
  const redrawText = () => { if (['muezzinMetin', 'muezzinProva'].includes(screenStack[screenStack.length - 1][0])) renderScreen(); };
  async function toggleRecording(k, done) {
    if (rec) { const same = rec.k === k; if (rec.r.state !== 'inactive') rec.r.stop(); if (same) return; }
    if (starting) return;
    if (!navigator.mediaDevices || !window.MediaRecorder) return toast(t('Bu cihazda ses kaydı desteklenmiyor.'));
    starting = true; clearTimeout(autoplayTimer); HarfSes.dur();
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (e) { starting = false; return toast(t('Mikrofon izni verilmedi. Telefon ayarlarından Kur\'an Yolum için mikrofona izin ver.')); }
    const parts = [], me = { k }, isLine = k.startsWith('dua:');
    if (isLine && !onRecordingScreen()) { starting = false; return stream.getTracks().forEach(x => x.stop()); }   // left while the microphone was opening
    try {
      const r = me.r = new MediaRecorder(stream);
      r.ondataavailable = e => { if (e.data && e.data.size) parts.push(e.data); };
      r.onstop = async () => {
        stream.getTracks().forEach(x => x.stop()); clearTimeout(me.timer); if (rec === me) rec = null;
        if (me.cancelled) return;
        if (me.timedOut) { warning = { k, text: t('Süre doldu (30 saniye); bu okuma kaydedilmedi. Tekrar oku ve bitince ⏹ düğmesine dokun.') }; toast(warning.text); return redraw(); }   // a cut-off line never replaces a take
        const blob = parts.length ? new Blob(parts, { type: r.mimeType || 'audio/webm' }) : null;
        const problem = blob ? await checkRecording(blob) : 'silent';
        let saved = false;
        if (problem) { warning = { k, text: PROBLEMS[problem]() }; toast(warning.text); }   // a bad take never replaces an earlier one
        else { try { await HarfSes.kaydet(k, blob); forgetOwnDua(k); saved = true; warning = null; toast(t('Kaydedildi ✓')); } catch (e) { toast(t('Kaydedilemedi: ') + (e.message || e)); } }
        redraw(); if (saved && isLine) redrawText(); if (saved && done) done();
      };
      HarfSes.dur(); r.start();   // nothing may play into the microphone
    } catch (e) {
      starting = false; stream.getTracks().forEach(x => x.stop());
      toast(t('Kayıt başlatılamadı.')); return redraw();
    }
    rec = me; starting = false; warning = null; me.timer = setTimeout(() => { if (me.r.state === 'inactive') return; me.timedOut = isLine; me.r.stop(); }, isLine ? 30000 : 3000);   // a prayer line takes longer than a letter
    redraw();
  }

  // Leaving the screen drops a line that is still being read: half a line must not replace an earlier take
  function cancelLine() {
    if (!rec || !rec.k.startsWith('dua:') || rec.r.state === 'inactive') return;   // already stopped with ⏹: let it be saved
    rec.cancelled = true; rec.r.stop(); rec = null; toast(t('Kayıt yarıda kaldı, kaydedilmedi.'));
  }

  // ------------------------------------------------------------ the teacher's own take only, never a shipped recording
  // true: playing, false: it cannot be played, null: nothing was asked of it (stopped, or a recording started meanwhile)
  async function playOwn(k, btn) {
    if (btn && HarfSes._btn === btn) { HarfSes.dur(); return null; }   // a second tap only stops
    const blob = await HarfSes.al(k).catch(() => null);
    if (rec || starting) return null;
    return blob ? HarfSes.playClip(URL.createObjectURL(blob), btn) : false;
  }
  // The stored recordings are read from the database first; drawing before that would show 0 recorded
  let loaded = false;
  function waitForRecordings(title) {
    if (loaded) return false;
    app.innerHTML = `${pageHeader(title)}<main></main>`;
    HarfSes.ac().then(() => { loaded = true; redraw(); });
    return true;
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
    files.push({ name: 'manifest.json', data: new TextEncoder().encode(JSON.stringify({ format: 'letter-recordings-1', date: isoToday(), entries }, null, 1)) });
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

  // ------------------------------------------------------------ one prayer line: record, listen, redo, delete
  const warningHTML = k => warning && warning.k === k ? `<small class="rec-warning">${warning.text}</small>` : '';
  function lineCard(x) {
    const own = HarfSes.kendi(x.k), busy = rec && rec.k === x.k;
    return `<div class="ses-hucre dua-line ${own ? 'var' : ''} ${busy ? 'kayitta' : ''}" data-cell="${x.k}">
      <small>${t('{0}. satır', x.line + 1)}${own ? ' · ' + t('Kaydedildi ✓') : ''}${HarfSes.approved(x.k) ? ' · ' + t('Onaylandı') : ''}</small>
      <span class="ar" lang="ar" dir="rtl">${x.ar}</span><small>${esc(x.reading || '')}</small>
      <div class="ses-dugmeler"><button class="btn ${own ? 'ikincil' : ''} ses-kaydet" data-skayit="${x.k}">${busy ? `⏹ ${t('Bitir')}` : own ? `● ${t('Tekrar oku')}` : `● ${t('Kaydet')}`}</button>${own && !busy ? `<button class="btn ikincil" data-hses="${x.k}">▶ ${t('Dinle')}</button><button class="btn ikincil" data-ssil="${x.k}">🗑 ${t('Sil')}</button>` : ''}</div>
      ${warningHTML(x.k)}</div>`;
  }
  function bindCells() {
    app.querySelectorAll('[data-hses]').forEach(b => b.onclick = async () => { if (await playOwn(b.dataset.hses, b) === false) toast(t('Ses çalınamadı.')); });
    app.querySelectorAll('[data-ssil]').forEach(b => b.onclick = async () => {
      const k = b.dataset.ssil;
      if (k.startsWith('dua:') && !confirm(t('Bu kayıt silinsin mi?'))) return;   // the person who read it may be gone
      HarfSes.dur(); await HarfSes.sil(k).catch(() => { }); forgetOwnDua(k); renderScreen();
    });
    app.querySelectorAll('[data-skayit]').forEach(b => b.onclick = () => toggleRecording(b.dataset.skayit));
  }
  // Reached from a memorization text: anyone who reads it correctly can add their voice to that one text
  EKRAN.duaRecord = function (id) {
    const x = duaTexts().find(d => d.id === id); if (!x) { screenStack.pop(); return renderScreen(); }
    if (waitForRecordings(t('Ses ekle'))) return;
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });
    const list = duaItems(x), done = list.filter(y => HarfSes.kendi(y.k)).length;
    app.innerHTML = `${pageHeader(t('Ses ekle'))}<main>
      <article class="kart rec-summary"><h2>${esc(x.ad)}</h2><p>${t('Her satırı doğru okuyan biri okusun: sen, bir yakının ya da hocan. ● düğmesine dokun, satırı oku, ⏹ ile bitir.')}</p>
        <p class="soluk kucukyazi">${t('Kayıt yalnızca bu telefonda durur; internete yüklenmez.')}</p>
        <p class="rec-count"><b>${t('{0}/{1} kaydedildi', done, list.length)}</b></p><div class="bar"><div class="iyi" style="width:${Math.round(done / list.length * 100)}%"></div></div></article>
      <div class="dua-lines">${list.map(lineCard).join('')}</div>
      <button class="btn genis ${done === list.length ? '' : 'ikincil'}" id="duaDone">${done ? t('Bitti, dinlemeye geç ›') : t('Geri dön')}</button></main>`;
    bindCells();
    document.getElementById('duaDone').onclick = () => { if (done) { S.mzAdim = S.mzAdim || {}; S.mzAdim[id] = 0; saveState(); } goBack(); };
  };

  // ------------------------------------------------------------ recording screen
  let jumpTo = null;   // key of the cell to scroll to after "next unrecorded"
  // Letters (with syllables) and prayer lines are two separate jobs: progress and review cover only the open one
  const counts = dua => { const all = items().filter(x => (x.tab === 'dua') === dua), mine = all.filter(x => HarfSes.kendi(x.k)); return { all, mine, missing: all.filter(x => !HarfSes.kendi(x.k)), approved: mine.filter(x => HarfSes.approved(x.k)).length }; };
  EKRAN.harfSesleri = function (activeTab = 'harf') {
    if (waitForRecordings(t('Harf seslerini kaydet'))) return;
    const D = window.LetterSet, dua = activeTab === 'dua', { all, mine, missing, approved } = counts(dua);
    const every = items(), anyRecorded = every.some(x => HarfSes.kendi(x.k));   // the zip holds every recording on the phone
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });   // ask the browser not to evict the recordings
    const cell = x => {
      const own = HarfSes.kendi(x.k), busy = rec && rec.k === x.k;
      return `<div class="ses-hucre ${own ? 'var' : ''} ${busy ? 'kayitta' : ''}" data-cell="${x.k}"><span class="ar" lang="ar">${x.ar}</span><small>${esc(x.label)}${HarfSes.approved(x.k) ? ' ✓' : ''}</small>
        <div class="ses-dugmeler"><button class="ses-kaydet" data-skayit="${x.k}" aria-label="${t('Kaydet')}">${busy ? '⏹' : '●'}</button>${own ? `<button data-hses="${x.k}" aria-label="${t('Dinle')}">▶</button><button data-ssil="${x.k}" aria-label="${t('Sil')}">🗑</button>` : ''}</div>
        ${warning && warning.k === x.k ? `<small class="rec-warning">${warning.text}</small>` : ''}</div>`;
    };
    const tabCount = tab => `${every.filter(x => x.tab === tab && HarfSes.kendi(x.k)).length}/${every.filter(x => x.tab === tab).length}`;
    app.innerHTML = `${pageHeader(t('Harf seslerini kaydet'))}<main>
      <article class="kart rec-summary"><p>${activeTab === 'dua' ? t('Duaları satır satır oku: ● ile başlat, açık ve doğru oku, ⏹ ile bitir (en fazla 30 saniye).') : t('Harfleri ve heceleri tek tek oku: ● ile başlat, bir kez açık ve doğru mahreçle oku, ⏹ ile bitir (en fazla 3 saniye).')}</p>
        <p class="soluk kucukyazi">${PLAY_BUILD ? t('Kayıtlar yalnızca bu telefonda durur. İstediğin zaman bırakıp devam edebilirsin. Uygulama verisi silinirse kayıtlar da gider.') : t('Kayıtlar “Kayıtları gönder” diyene kadar yalnızca bu telefonda durur. İstediğin zaman bırakıp aynı telefondan, aynı tarayıcıdan devam edebilirsin. Telefon verisi silinirse kayıtlar da gider; ara ara “Kayıtları gönder” ile yedek al.')}</p>
        <p class="rec-count"><b>${t('{0}/{1} kaydedildi', mine.length, all.length)}</b> · ${t('{0} onaylandı', approved)}</p><div class="bar"><div class="iyi" style="width:${Math.round(mine.length / all.length * 100)}%"></div></div>
        ${missing.length ? `<button class="btn genis" id="recNext">${t('Sıradaki kaydedilmemiş')}</button>` : ''}
        <div class="rec-actions"><button class="btn ${missing.length ? 'ikincil' : ''}" data-git="${dua ? 'letterReview|dua' : 'letterReview'}" ${mine.length ? '' : 'disabled'}>✓ ${t('Kontrol et')}</button>
          ${PLAY_BUILD ? '' : `<button class="btn ikincil" id="recSend" ${anyRecorded ? '' : 'disabled'}>📤 ${t('Kayıtları gönder')}</button>`}</div></article>
      <div class="sekmeler rec-tabs"><button class="${activeTab === 'harf' ? 'aktif' : ''}" data-ssekme="harf">${t('Harfler')} (${tabCount('harf')})</button><button class="${activeTab === 'hareke' ? 'aktif' : ''}" data-ssekme="hareke">${t('Harekeli heceler')} (${tabCount('hareke')})</button><button class="${activeTab === 'dua' ? 'aktif' : ''}" data-ssekme="dua">${t('Dualar')} (${tabCount('dua')})</button></div>
      ${activeTab === 'dua' ? duaTexts().map(d => `<h3 class="dua-title">${esc(d.ad)}</h3><div class="dua-lines">${duaItems(d).map(lineCard).join('')}</div>`).join('')
        : `<div class="ses-izgara ${activeTab}">${all.filter(x => x.tab === activeTab).map(cell).join('')}</div>`}</main>`;
    app.querySelectorAll('[data-ssekme]').forEach(b => b.onclick = () => switchScreen('harfSesleri', b.dataset.ssekme));
    bindCells();
    const send = document.getElementById('recSend'); if (send) send.onclick = sendRecordings;
    const next = document.getElementById('recNext');
    if (next) next.onclick = () => { jumpTo = missing[0].k; switchScreen('harfSesleri', missing[0].tab); };
    const target = jumpTo && app.querySelector(`[data-cell="${jumpTo}"]`);
    if (target) { jumpTo = null; target.classList.add('rec-target'); EKRAN._scrollHandled = true; target.scrollIntoView({ block: 'center' }); }
  };

  // ------------------------------------------------------------ review: the teacher hears their own recordings one by one
  let current = null, heard = null;   // key shown; key that was last played automatically
  let playable = null, replaying = false, autoplayTimer = null;   // key that could be played; going through approved takes again
  EKRAN.letterReview = function (group) {
    clearTimeout(autoplayTimer);
    if (waitForRecordings(t('Kontrol et'))) return;
    const { mine, approved } = counts(group === 'dua');
    if (!mine.length) { app.innerHTML = `${pageHeader(t('Kontrol et'))}<main><article class="kart"><p>${t('Henüz kayıt yok.')}</p></article></main>`; return; }
    let i = mine.findIndex(x => x.k === current);
    if (i < 0) i = mine.findIndex(x => !HarfSes.approved(x.k));   // resume at the first one not yet approved
    const all = approved === mine.length && i < 0;
    if (all) {
      replaying = false;
      app.innerHTML = `${pageHeader(t('Kontrol et'))}<main><article class="kart review-card"><h2>${t('Maşallah, {0} kaydın hepsi onaylandı.', mine.length)}</h2>
        ${PLAY_BUILD ? '' : `<button class="btn genis" id="recSend">📤 ${t('Kayıtları gönder')}</button>`}<button class="btn ikincil genis" id="reviewRestart">${t('Baştan dinle')}</button></article></main>`;
      if (!PLAY_BUILD) document.getElementById('recSend').onclick = sendRecordings;
      document.getElementById('reviewRestart').onclick = () => { current = mine[0].k; heard = null; replaying = true; renderScreen(); };
      return;
    }
    const x = mine[i], busy = !!rec && rec.k === x.k, ok = HarfSes.approved(x.k);
    current = x.k;
    app.innerHTML = `${pageHeader(t('Kontrol et'))}<main><article class="kart review-card">
      <p class="rec-count"><b>${t('{0}/{1} onaylandı', approved, mine.length)}</b> · ${i + 1}/${mine.length}</p><div class="bar"><div class="iyi" style="width:${Math.round(approved / mine.length * 100)}%"></div></div>
      <div class="ar review-glyph ${x.tab === 'dua' ? 'line' : ''}" lang="ar" dir="rtl">${x.ar}</div><p class="review-name">${esc(x.label)} ${ok ? `<span class="rozet ok">✓ ${t('Onaylandı')}</span>` : ''}</p>
      ${warning && warning.k === x.k ? `<p class="rec-warning">${warning.text}</p>` : ''}
      <button class="btn ikincil genis" id="reviewListen" ${busy ? 'disabled' : ''}>🔊 ${t('Tekrar dinle')}</button>
      <div class="rec-actions big"><button class="btn ikincil" id="reviewRecord">${busy ? `⏹ ${t('Bitir')}` : `● ${t('Tekrar oku')}`}</button><button class="btn" id="reviewApprove" ${busy || playable !== x.k ? 'disabled' : ''}>✓ ${t('Doğru')}</button></div>
      <div class="rec-actions"><button class="btn ikincil" id="reviewPrev" ${busy || !i ? 'disabled' : ''}>‹ ${t('Önceki')}</button><button class="btn ikincil" id="reviewNext" ${busy || i === mine.length - 1 ? 'disabled' : ''}>${t('Sonraki')} ›</button></div></article></main>`;
    const listen = document.getElementById('reviewListen');
    const approve = document.getElementById('reviewApprove');
    const play = async () => {   // only a take that could be heard can be approved
      const played = await playOwn(x.k, listen); if (played === null) return;
      playable = played ? x.k : null; if (approve.isConnected) approve.disabled = !played;
      if (!played) toast(t('Ses çalınamadı.'));
    };
    listen.onclick = play;
    document.getElementById('reviewRecord').onclick = () => toggleRecording(x.k, () => { heard = null; playable = null; redraw(); });
    approve.onclick = () => {
      HarfSes.approve(x.k);
      const next = (replaying && mine[i + 1]) || mine.slice(i + 1).concat(mine.slice(0, i)).find(y => !HarfSes.approved(y.k));
      current = next ? next.k : null; renderScreen();
    };
    document.getElementById('reviewPrev').onclick = () => { current = mine[i - 1].k; renderScreen(); };
    document.getElementById('reviewNext').onclick = () => { current = mine[i + 1].k; renderScreen(); };
    if (!busy && !starting && heard !== x.k) { heard = x.k; autoplayTimer = setTimeout(() => { if (document.getElementById('reviewListen') === listen) play(); }, 350); }
  };

  // ------------------------------------------------------------ direct link (?kayit=1) to hand the screen to a teacher
  // A child profile still passes the parent lock; a fresh install does not have to answer the welcome questions first
  function openRecordingLink() {
    if (PLAY_BUILD || !/[?&]kayit(=1)?(&|$)/.test(location.search)) return false;
    if (isChildProfile()) { homePage(); askParentLock().then(opened => { if (opened) navigateTo('harfSesleri'); }); return true; }
    screenStack = [[AKTIF().yas ? homeRoot() : 'hosgeldin', []], ['harfSesleri', []]]; renderScreen();
    return true;
  }

  window.LetterRecording = { checkSamples, buildZip, packRecordings, send: sendRecordings, openLink: openRecordingLink, cancelLine };
})();
