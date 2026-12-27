// A teacher records the letter sounds: direct link, progress, technical checks, review with approval, and the zip that is sent.
const zlib = require('zlib');
const { run, openPage, profile, check, assert } = require('./harness');
const fakeMedia = require('./fake-media');

const open = async (opts = {}) => {
  const p = await openPage(Object.assign({ scripts: [fakeMedia], path: '?kayit=1' }, opts));
  p.page.on('dialog', d => d.accept());
  p.screen = () => p.page.evaluate(() => (document.querySelector('header.ust h1') || {}).textContent);
  return p;
};
const record = async (page, key) => { await page.click(`[data-skayit="${key}"]`); await page.waitForSelector('.ses-hucre.kayitta'); await page.click(`[data-skayit="${key}"]`); await page.waitForSelector(`[data-ssil="${key}"]`); };
// Reads an uncompressed zip back and checks every checksum
function unzip(buf) {
  const end = buf.length - 22, out = {};
  assert.strictEqual(buf.readUInt32LE(end), 0x06054b50);
  let at = buf.readUInt32LE(end + 16);
  for (let i = 0; i < buf.readUInt16LE(end + 10); i++) {
    assert.strictEqual(buf.readUInt32LE(at), 0x02014b50);
    const size = buf.readUInt32LE(at + 24), n = buf.readUInt16LE(at + 28), name = buf.toString('utf8', at + 46, at + 46 + n), local = buf.readUInt32LE(at + 42);
    const data = buf.subarray(local + 30 + n, local + 30 + n + size);
    assert.strictEqual(zlib.crc32(data), buf.readUInt32LE(at + 16), name);
    out[name] = data; at += 46 + n;
  }
  return out;
}

run(async () => {
  await check('a fresh install opening ?kayit=1 lands on the recording screen; progress and next unrecorded work', async () => {
    const { page, context, screen, errors } = await open();
    await page.waitForSelector('[data-skayit="h:ا"]');
    assert.strictEqual(await screen(), 'Harf seslerini kaydet');
    assert.match(await page.textContent('.rec-summary'), /0\/110 kaydedildi.*0 onaylandı/s);
    assert.ok(await page.isDisabled('#recSend') && await page.isDisabled('[data-git="letterReview"]'));
    await record(page, 'h:ا');
    assert.match(await page.textContent('.rec-summary'), /1\/110 kaydedildi/);
    await page.click('#recNext'); await page.waitForSelector('[data-cell="h:ب"].rec-target');
    await page.click('.ust .geri'); await page.waitForSelector('.hosgeldin');   // back leads to the usual welcome questions
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('a child profile opening ?kayit=1 has to pass the parent lock first', async () => {
    const { page, context, screen, errors } = await open({ storage: profile('cocuk'), init: () => { Math.random = () => 0.1; } });
    await page.waitForSelector('.modal.kilit');
    assert.strictEqual(await page.$('[data-skayit]'), null);
    await page.click('#kilitVazgec'); assert.strictEqual(await page.$('[data-skayit]'), null);
    await page.reload(); await page.waitForSelector('#kilitCevap');
    await page.fill('#kilitCevap', '280'); await page.press('#kilitCevap', 'Enter'); await page.waitForSelector('.pin-gir');
    await page.fill('#kilitCevap', '1234'); await page.waitForFunction(() => /bir kez daha/.test(document.querySelector('.modal.kilit').textContent)); await page.fill('#kilitCevap', '1234');
    await page.waitForSelector('[data-skayit="h:ا"]');
    assert.strictEqual(await screen(), 'Harf seslerini kaydet');
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('a silent, quiet, distorted or too short recording is refused and keeps the earlier one', async () => {
    const { page, context, errors } = await open();
    const r = await page.evaluate(() => {
      const rate = 8000, tone = (seconds, level) => Float32Array.from({ length: rate }, (_, i) => i < seconds * rate ? level * Math.sin(i / 3) : 0);
      return [tone(1, 0), tone(.5, .05), tone(.5, 3).map(v => Math.max(-1, Math.min(1, v))), tone(.03, .5), tone(.5, .5)].map(d => window.LetterRecording.checkSamples(d, rate));
    });
    assert.deepStrictEqual(r, ['silent', 'quiet', 'clipped', 'short', '']);
    await record(page, 'h:ا');
    await page.evaluate(() => { HarfSes.approve('h:ا'); window.AudioContext = class { decodeAudioData() { return Promise.resolve({ sampleRate: 8000, getChannelData: () => new Float32Array(8000) }); } close() { return Promise.resolve(); } }; });
    for (const key of ['h:ا', 'h:ب']) { await page.click(`[data-skayit="${key}"]`); await page.waitForSelector('.ses-hucre.kayitta'); await page.click(`[data-skayit="${key}"]`); await page.waitForSelector(`[data-cell="${key}"] .rec-warning`); }
    assert.match(await page.textContent('[data-cell="h:ب"] .rec-warning'), /tekrar oku/);
    assert.deepStrictEqual(await page.evaluate(() => [HarfSes.kendi('h:ا'), HarfSes.approved('h:ا'), HarfSes.kendi('h:ب')]), [true, true, false]);
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('review: plays each recording, approval is resumable and cleared by re-recording', async () => {
    const { page, context, errors } = await open();
    for (const k of ['h:ا', 'h:ب', 'h:ت']) await record(page, k);
    const played = () => page.evaluate(() => window.__media.played.filter(u => u.startsWith('blob:')).length);
    await page.click('[data-git="letterReview"]');
    await page.waitForFunction(() => window.__media.played.some(u => u.startsWith('blob:')));
    assert.match(await page.textContent('.review-card'), /0\/3 onaylandı · 1\/3/);
    await page.click('#reviewApprove');
    assert.match(await page.textContent('.review-card'), /1\/3 onaylandı · 2\/3.*Be/s);
    await page.waitForTimeout(500); const before = await played();
    await page.click('#reviewListen'); await page.waitForTimeout(100); assert.ok(await played() >= before);
    await page.click('#reviewPrev'); assert.match(await page.textContent('.review-name'), /Onaylandı/);
    await page.click('#reviewRecord'); await page.waitForFunction(() => /Bitir/.test(document.querySelector('#reviewRecord').textContent));
    assert.ok(await page.isDisabled('#reviewApprove') && await page.isDisabled('#reviewNext'));
    await page.click('#reviewRecord'); await page.waitForFunction(() => /0\/3 onaylandı/.test(document.querySelector('.review-card').textContent));
    await page.click('#reviewApprove');
    await page.reload(); await page.waitForSelector('[data-git="letterReview"]:not([disabled])'); await page.click('[data-git="letterReview"]');
    assert.match(await page.textContent('.review-card'), /1\/3 onaylandı · 2\/3/);   // picks up where it was left
    await page.click('#reviewApprove'); await page.click('#reviewApprove');
    assert.match(await page.textContent('.review-card'), /hepsi onaylandı/);
    await page.click('#reviewRestart'); assert.match(await page.textContent('.review-card'), /1\/3/);
    for (const step of [/2\/3.*Be/s, /3\/3.*Te/s, /hepsi onaylandı/]) { await page.click('#reviewApprove'); assert.match(await page.textContent('.review-card'), step); }
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('the direct link waits for the stored recordings before counting them, also behind the parent lock', async () => {
    // the database answers late
    const slow = () => { const open = indexedDB.open.bind(indexedDB); indexedDB.open = (...a) => { const real = open(...a), fake = {}; real.onupgradeneeded = () => { fake.result = real.result; fake.onupgradeneeded(); }; real.onsuccess = () => setTimeout(() => { fake.result = real.result; fake.onsuccess(); }, sessionStorage.getItem('slow') ? 1500 : 0); return fake; }; };
    for (const child of [false, true]) {
      const { page, context, errors } = await open(Object.assign({ init: child ? `Math.random = () => 0.1; (${slow})();` : slow }, child ? { storage: profile('cocuk') } : {}));
      if (child) await page.waitForSelector('#kilitCevap');
      await page.evaluate(() => HarfSes.kaydet('h:ا', new Blob(['a'], { type: 'audio/webm' })));
      await page.evaluate(() => sessionStorage.setItem('slow', '1')); await page.reload();
      if (child) {
        await page.fill('#kilitCevap', '280'); await page.press('#kilitCevap', 'Enter'); await page.waitForSelector('.pin-gir');
        await page.fill('#kilitCevap', '1234'); await page.waitForFunction(() => /bir kez daha/.test(document.querySelector('.modal.kilit').textContent)); await page.fill('#kilitCevap', '1234');
      }
      await page.waitForSelector('.rec-count');
      assert.match(await page.textContent('.rec-summary'), /1\/110 kaydedildi/);
      assert.deepStrictEqual(errors, []);
      await context.close();
    }
  });

  await check('only the teacher\'s own take plays, and a take that cannot play cannot be approved', async () => {
    const { page, context, errors } = await open();
    await page.evaluate(() => { window.__clips = []; const real = HarfSes.playClip; HarfSes.playClip = function (url, btn) { window.__clips.push(url); return window.__broken ? Promise.resolve(false) : real.call(this, url, btn); }; });
    await record(page, 'h:ب');
    await page.click('[data-hses="h:ب"]'); await page.waitForFunction(() => window.__clips.length === 1);
    await page.evaluate(() => { window.__broken = true; HarfSes.dur(); });
    await page.click('[data-hses="h:ب"]'); await page.waitForFunction(() => /Ses çalınamadı/.test(document.body.innerText));
    await page.click('[data-git="letterReview"]'); await page.waitForFunction(() => window.__clips.length === 3);
    await page.waitForTimeout(100);
    assert.ok(await page.isDisabled('#reviewApprove'));
    await page.evaluate(() => { HarfSes.al = async () => undefined; window.__broken = false; });   // the stored take is gone: the shipped clip must not stand in
    await page.click('#reviewListen'); await page.waitForTimeout(200);
    assert.ok(await page.isDisabled('#reviewApprove'));
    assert.ok(await page.evaluate(() => window.__clips.every(u => u.startsWith('blob:')) && !window.__media.played.some(u => u.includes('harf/'))));
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('a recorder that cannot start releases the microphone and can be tried again; recording cancels the pending autoplay', async () => {
    const { page, context, errors } = await open();
    await page.evaluate(() => {
      const Real = window.MediaRecorder; window.__stopped = 0; window.__fail = true;
      const media = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      navigator.mediaDevices.getUserMedia = async c => { const s = await media(c), tracks = s.getTracks(); tracks.forEach(x => { const stop = x.stop && x.stop.bind(x); x.stop = () => { window.__stopped++; if (stop) stop(); }; }); return { getTracks: () => tracks, real: s }; };
      window.MediaRecorder = class extends Real { constructor(s, o) { if (window.__fail) throw new Error('NotSupportedError'); super(s.real, o); } };
    });
    await page.click('[data-skayit="h:ا"]'); await page.waitForFunction(() => /Kayıt başlatılamadı/.test(document.body.innerText));
    assert.ok(await page.evaluate(() => window.__stopped > 0));
    await page.evaluate(() => { window.__fail = false; });
    await record(page, 'h:ا');
    // tap "read again" before the automatic playback has started
    await page.evaluate(() => { window.__clips = 0; HarfSes.playClip = async () => { window.__clips++; return true; }; window.__TECVID.git('letterReview'); document.getElementById('reviewRecord').click(); });
    await page.waitForTimeout(700);
    assert.strictEqual(await page.evaluate(() => window.__clips), 0);
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('send: one zip named by sound key with the approvals; downloaded on the web, shared from the Android app', async () => {
    const { page, context, errors } = await open({ context: { acceptDownloads: true } });
    await page.evaluate(async () => {
      const blob = (text, type) => new Blob([text], { type });
      await HarfSes.kaydet('h:ب', blob('be', 'audio/webm;codecs=opus')); await HarfSes.kaydet('h:لا', blob('lamelif', 'audio/mp4')); await HarfSes.kaydet('hr:ب:0', blob('ba', 'audio/ogg'));
      HarfSes.approve('h:ب'); window.__TECVID.git('harfSesleri');
    });
    const [download] = await Promise.all([page.waitForEvent('download'), page.click('#recSend')]);
    assert.match(download.suggestedFilename(), /^harf-kayitlari-\d{4}-\d\d-\d\d\.zip$/);
    const zip = unzip(require('fs').readFileSync(await download.path()));
    assert.deepStrictEqual(Object.keys(zip).sort(), ['h-0628.webm', 'h-0644-0627.m4a', 'hr-0628-0.ogg', 'manifest.json']);
    assert.strictEqual(String(zip['h-0628.webm']), 'be');
    assert.deepStrictEqual(JSON.parse(zip['manifest.json']).entries.map(e => [e.key, e.file, e.approved]), [['h:ب', 'h-0628.webm', true], ['h:لا', 'h-0644-0627.m4a', false], ['hr:ب:0', 'hr-0628-0.ogg', false]]);
    // Android: written to the app cache and handed to the system share sheet
    await page.evaluate(() => {
      window.__native = [];
      window.capEklenti = n => n === 'Filesystem' ? { writeFile: async o => { window.__native.push(['write', o.directory, o.path, atob(o.data).slice(0, 2)]); }, getUri: async o => ({ uri: 'file:///cache/' + o.path }) }
        : n === 'Share' ? { share: async o => { window.__native.push(['share', o.files[0]]); } } : null;
    });
    await page.click('#recSend'); await page.waitForFunction(() => window.__native.length === 2);
    const native = await page.evaluate(() => window.__native);
    assert.deepStrictEqual([native[0][1], native[0][3], native[1][1]], ['CACHE', 'PK', 'file:///cache/' + native[0][2]]);
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('prayer lines are recorded in their own tab, reviewed and sent with file names that match sesler/dua', async () => {
    const { page, context, errors } = await open({ context: { acceptDownloads: true } });
    await page.click('[data-ssekme="dua"]'); await page.waitForSelector('.dua-line');
    const total = await page.evaluate(() => window.DUALAR.M.concat(window.MUEZZIN.M).reduce((n, x) => n + (x.satir ? x.satir.length : 0), 0));
    assert.strictEqual(await page.locator('.dua-line').count(), total);
    assert.match(await page.textContent('.rec-summary'), new RegExp(`0/${total} kaydedildi`));
    const b = '[data-skayit="dua:d-tahiyyat:1"]';
    await page.click(b); await page.waitForSelector('.dua-line.kayitta'); await page.click(b); await page.waitForSelector('[data-ssil="dua:d-tahiyyat:1"]');
    assert.match(await page.textContent('.rec-summary'), new RegExp(`1/${total} kaydedildi`));
    // a letter take must not show up in the dua review, nor enable it
    await page.evaluate(async () => { await HarfSes.kaydet('h:ا', new Blob(['a'], { type: 'audio/webm' })); });
    await page.click('[data-git="letterReview|dua"]'); await page.waitForFunction(() => window.__media.played.some(u => u.startsWith('blob:')));
    assert.match(await page.textContent('.review-card'), /0\/1 onaylandı · 1\/1[\s\S]*Ettehiyyâtü · 2\. satır/);
    await page.click('#reviewApprove'); await page.waitForSelector('#recSend');
    const [download] = await Promise.all([page.waitForEvent('download'), page.click('#recSend')]);
    const zip = unzip(require('fs').readFileSync(await download.path()));
    assert.deepStrictEqual(Object.keys(zip).sort(), ['d-tahiyyat-1.webm', 'h-0627.webm', 'manifest.json']);
    assert.deepStrictEqual(JSON.parse(zip['manifest.json']).entries.filter(e => e.key.startsWith('dua:')), [{ key: 'dua:d-tahiyyat:1', file: 'd-tahiyyat-1.webm', type: 'audio/webm', approved: true }]);
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('each tab reviews only its own takes', async () => {
    const { page, context, errors } = await open();
    await page.evaluate(() => HarfSes.kaydet('h:ا', new Blob(['a'], { type: 'audio/webm' })));
    await page.click('[data-ssekme="dua"]'); await page.waitForSelector('.dua-line');
    assert.ok(await page.isDisabled('[data-git="letterReview|dua"]'));
    assert.ok(!(await page.isDisabled('#recSend')));
    assert.deepStrictEqual(errors, []);
    await context.close();
  });
});
