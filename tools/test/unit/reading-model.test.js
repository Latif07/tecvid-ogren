// Reading report engine (okuma.js): model loading, audio decoding, decoding of model output, mistake rules and scoring.
// The neural network is replaced by a fake runtime that "hears" the phonetic text in window.__hear.
const fs = require('fs'), path = require('path');
const { run, openPage, profile, check, assert, ROOT } = require('./harness');

const PHON = JSON.parse(fs.readFileSync(path.join(ROOT, 'js/okuma.js'), 'utf8').match(/const PHON = (\[.*?\]);/)[1]);
const fakeRuntime = `window.ort = { env: { wasm: {} }, Tensor: class { constructor(t, data, dims) { this.data = data; this.dims = dims; } },
  InferenceSession: { create: async () => ({ run: async feeds => {
    window.__feeds = feeds.mel.dims;
    const P = ${JSON.stringify(PHON)}, chars = Array.from(window.__hear || ''), V = P.length + 1, T = chars.length * 2 + 2, lp = new Float32Array(T * V).fill(-20);
    for (let t = 0; t < T; t++) { const c = t % 2 ? chars[(t - 1) / 2] : null; lp[t * V + (c ? P.indexOf(c) + 1 : 0)] = Math.log(window.__prob || 0.99); }
    return { logprobs: { data: lp, dims: [1, T, V] } };
  } }) } };`;
const routes = [
  ['**/js/ort/ort.wasm.min.js', r => r.fulfill({ contentType: 'application/javascript', body: fakeRuntime })],
  ['**/model/tajweed-v2-int8.onnx', r => r.fulfill({ contentType: 'application/octet-stream', body: Buffer.alloc(64) })]
];

// p/sp from words, units as [word, offset, length, kind, golden, allowed, rule, char]
const reference = `(words, units = []) => { let p = ''; const sp = words.map(w => { const a = p.length; p += w; return [a, p.length]; });
  return { p, sp, words: words.length, u: units.map(([w, o, len, kind, golden, allowed, rule, ch]) => [sp[w][0] + o, sp[w][0] + o + len, kind, w, golden, allowed, rule, ch]) }; }`;

const open = async () => {
  const p = await openPage({ storage: Object.assign({ 'tecvid-ogren.v1': { ayar: { tur: 1, readingLevel: 'hafiz' } } }, profile('buyuk')), routes });
  await p.page.evaluate(() => prepareReading().then(() => { }));   // the engine is loaded on first use
  // returns the rule names noted per word when "heard" is heard instead of the reference
  p.listen = (words, units, heard, opt) => p.page.evaluate(`(${reference}, window.Okuma.listen((${reference})(${JSON.stringify(words)}, ${JSON.stringify(units)}), ${JSON.stringify(heard)}, [], null, ${JSON.stringify(opt || {})}).map(w => w.notes.map(n => n.rule + ':' + n.severity)))`);
  return p;
};

run(async () => {
  await check('model: loads once with progress, decodes audio and returns what it heard', async () => {
    const { page, context, errors } = await open();
    const r = await page.evaluate(async () => {
      const O = window.Okuma, progress = [], before = O.hazir();
      await Promise.all([O.modelAc(p => progress.push(p)), O.modelAc(() => { throw new Error('listener'); })]);
      await O.modelAc();
      // one second of a 440 Hz tone as a WAV file
      const n = 16000, b = new DataView(new ArrayBuffer(44 + n * 2)), str = (o, s) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
      str(0, 'RIFF'); b.setUint32(4, 36 + n * 2, true); str(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, n, true); b.setUint32(28, n * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); str(36, 'data'); b.setUint32(40, n * 2, true);
      for (let i = 0; i < n; i++) b.setInt16(44 + i * 2, Math.sin(2 * Math.PI * 440 * i / n) * 20000, true);
      const audio = await O.sesCoz(new Blob([b.buffer], { type: 'audio/wav' }));
      const mel = O.logMel(audio);
      window.__hear = 'بَببَ';
      const d = await O.dinle(audio);
      return { ready: [before, O.hazir()], progress, samples: audio.length, mel: [mel.kare, mel.veri.length, Math.max(...mel.veri) - Math.min(...mel.veri)], heard: d.heard, times: d.times.length, probs: d.probs.length, dims: window.__feeds };
    });
    assert.deepStrictEqual(r.ready, [false, true]);
    assert.strictEqual(r.progress[r.progress.length - 1], 1);
    assert.strictEqual(r.samples, 16000);
    assert.deepStrictEqual(r.mel.slice(0, 2), [100, 8000]);
    assert.ok(r.mel[2] > 0 && r.mel[2] <= 2.001, 'values are clipped to an 8 dB window: ' + r.mel[2]);
    assert.strictEqual(r.heard, 'بَببَ'); assert.strictEqual(r.times, r.heard.length + 1); assert.strictEqual(r.probs, r.heard.length);
    assert.deepStrictEqual(r.dims.slice(0, 2), [1, 80]);
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('model: a failed download is reported and can be retried', async () => {
    let fail = true;
    const { page, context } = await open();
    await page.route('**/model/tajweed-v2-int8.onnx', r => fail ? r.fulfill({ status: 503, body: '' }) : r.fallback());
    assert.match(await page.evaluate(() => window.Okuma.modelAc().then(() => 'ok', e => e.message)), /HTTP 503/);
    fail = false;
    assert.strictEqual(await page.evaluate(() => window.Okuma.modelAc().then(() => 'ok', e => e.message)), 'ok');
    await context.close();
  });

  await check('alignment: edit operations and grouped opcodes', async () => {
    const { page, context } = await open();
    const r = await page.evaluate(() => [window.Okuma.editops(['a', 'b', 'c'], ['a', 'x', 'c']), window.Okuma.opcodes(Array.from('abcdef'), Array.from('abXXcef')), window.Okuma.opcodes([], ['a']), window.Okuma.opcodes(['a'], [])]);
    assert.deepStrictEqual(r[0], [['replace', 1, 1]]);
    assert.deepStrictEqual(r[1].map(o => o[0]), ['equal', 'insert', 'equal', 'delete', 'equal']);
    assert.deepStrictEqual(r.slice(2), [[['insert', 0, 0, 0, 1]], [['delete', 0, 1, 0, 0]]]);
    await context.close();
  });

  await check('rules: letters, vowels, dropped and extra sounds, unheard words', async () => {
    const { context, listen } = await open();
    const w = ['قَلَمَ', 'كَتَبَ'];
    assert.deepStrictEqual(await listen(w, [], 'قَلَمَكَتَبَ'), [[], []]);
    assert.deepStrictEqual(await listen(w, [], 'قَلَمَكَسَبَ'), [[], ['letter:jali']]);
    assert.deepStrictEqual(await listen(w, [], 'قَلَمَكَتِبَ'), [[], ['vowel:jali']]);
    assert.deepStrictEqual(await listen(w, [], 'قَلَمَكَتَ'), [[], ['dropped:jali']]);
    assert.deepStrictEqual(await listen(w, [], 'قَلَمَكَتَسبَ'), [[], ['added:jali']]);
    assert.deepStrictEqual(await listen(w, [], 'قَلَمَ'), [[], ['word:jali']]);
    await context.close();
  });

  await check('rules: a vowel drawn out where there is no madd is noted', async () => {
    const { context, listen } = await open();
    const got = await listen(['قَلَمَ', 'كَتَبَ'], [], 'قَلَمَكَتَااابَ');
    await context.close();
    assert.deepStrictEqual(got, [[], []]); // a hint, not a mistake
  });

  await check('rules: madd length, qalqalah, ikhfa, iqlab, ghunnah, idgham and shadda', async () => {
    const { context, listen } = await open();
    const one = async (word, unit, heard) => (await listen(['بَتَ', word], [[1, ...unit]], 'بَتَ' + heard))[1];
    const madd = [2, 4, 'madd', 4, [4], 'MottaselMaddRule', 'ا'];
    assert.deepStrictEqual(await one('جَااااءَ', madd, 'جَااااءَ'), []);
    assert.deepStrictEqual(await one('جَااااءَ', madd, 'جَااءَ'), ['MottaselMaddRule:khafi']);
    assert.deepStrictEqual(await one('جَااااءَ', madd, 'جَءَ'), ['MottaselMaddRule:jali']);
    assert.deepStrictEqual(await one('جَااَ', [2, 2, 'madd', 2, [2], 'NormalMaddRule', 'ا'], 'جَااااااَ'), ['NormalMaddRule:khafi']);
    assert.deepStrictEqual(await one('جَبڇءَ', [3, 1, 'qalqalah', 0, null, 'Qalqalah', 'ڇ'], 'جَبءَ'), ['qalqalah:khafi']);
    assert.deepStrictEqual(await one('مِںںںتَ', [2, 3, 'ikhfa', 3, null, 'Ikhfa', 'ں'], 'مِنتَ'), ['ikhfa:khafi']);
    assert.deepStrictEqual(await one('مِںںںتَ', [2, 3, 'ikhfa', 3, null, 'Ikhfa', 'ں'], 'مِںتَ'), ['ikhfa:khafi']);
    assert.deepStrictEqual(await one('مِ۾۾بَ', [2, 2, 'iqlab', 2, null, 'Iqlab', '۾'], 'مِبَ'), ['iqlab:khafi']);
    assert.deepStrictEqual(await one('ءِننننَ', [2, 4, 'ghunnah', 4, null, 'Ghunnah', 'ن'], 'ءِنَ'), ['shadda:jali']); // the shaddah itself is gone
    assert.deepStrictEqual(await one('ءِننننَ', [2, 4, 'ghunnah', 4, null, 'Ghunnah', 'ن'], 'ءِننَ'), ['ghunnah:khafi']);
    assert.deepStrictEqual(await one('مَييييَ', [2, 4, 'idgham_ghunnah', 4, null, 'Idgham', 'ي'], 'مَيَ'), ['idgham_ghunnah:khafi']);
    assert.ok((await one('مَييَ', [2, 2, 'idgham_ghunnah', 2, null, 'Idgham', 'ي'], 'مَنييَ')).includes('idgham:khafi'));
    assert.ok((await one('مِررَ', [2, 2, 'idgham', 2, null, 'Idgham', 'ر'], 'مِنررَ')).includes('idgham:khafi'));
    assert.deepStrictEqual(await one('رَببَ', [2, 2, 'shadda', 2, null, 'Shadda', 'ب'], 'رَبَ'), ['shadda:jali']);
    // the same madd held for different lengths in one recitation
    const uneven = await listen(['جَااااءَ', 'سَااااءَ'], [[0, ...madd], [1, ...madd]], 'جَااااءَسَااااااءَ');
    assert.ok(uneven.flat().some(x => x.startsWith('MottaselMaddRule:uneven')), JSON.stringify(uneven));
    await context.close();
  });

  await check('report: āyah, single word and prepared text recordings are scored', async () => {
    const { page, context, errors } = await open();
    const r = await page.evaluate(async () => {
      const O = window.Okuma, F = await O.fonetik(112), audio = new Float32Array(16000);
      const fails = async (f) => f().then(() => 'ok', e => e.message);
      window.__hear = F[0].p; const good = await O.ayetRaporu(112, 1, audio);
      window.__hear = ''; const silent = await O.ayetRaporu(112, 1, audio);
      const one = F[1].p.slice(F[1].sp[0][0], F[1].sp[0][1]);
      window.__hear = one; const word = await O.kelimeRaporu(112, 2, [1], audio, { ilkKelime: 'ٱللَّهُ' });
      window.__hear = F[1].p; const last = await O.kelimeRaporu(112, 2, [2], audio, { ilkKelime: 'ٱلصَّمَدُ' });
      window.__hear = F[0].p; const text = await O.metinRaporu(F[0], audio);
      const part = await O.metinRaporu(null, audio, { n: 112, a: 1, w0: 1, w1: 2, ilk: 'هُوَ', son: 'ٱللَّهُ' });
      return { good: [good.kelimeler.every(w => !w.notes.length), good.sure, O.puanla(F[0], good.kelimeler, F[0].p).yuzde], silent: [silent.kelimeler.every(w => w.notes.length), O.puanla(F[0], silent.kelimeler, '').yuzde],
        word: [word.puan.yuzde, word.kelimeler.length], last: last.kelimeler.length, text: text.soz, part: part.kelimeler.length,
        errors: [await fails(() => O.ayetRaporu(112, 9, audio)), await fails(() => O.ayetRaporu(112, 1, new Float32Array(100))), await fails(() => O.ayetRaporu(112, 1, new Float32Array(16000 * 31))),
          await fails(() => O.kelimeRaporu(112, 9, [1], audio)), await fails(() => O.kelimeRaporu(112, 1, [1], new Float32Array(100))), await fails(() => O.kelimeRaporu(112, 1, [1], new Float32Array(16000 * 16))),
          await fails(() => O.metinRaporu(null, audio)), await fails(() => O.metinRaporu(null, audio, { n: 112, a: 9, w0: 0, w1: 0 })), await fails(() => O.metinRaporu(F[0], new Float32Array(100))), await fails(() => O.metinRaporu(F[0], new Float32Array(16000 * 31)))] };
    });
    assert.deepStrictEqual(r.good, [true, 1, 100]);
    assert.deepStrictEqual(r.silent, [true, r.silent[1]]); assert.ok(r.silent[1] < 40, 'silence scores low: ' + r.silent[1]);
    assert.ok(r.word[0] >= 90 && r.word[1] === 1, JSON.stringify(r.word));
    assert.strictEqual(r.last, 1); assert.strictEqual(r.text, 100); assert.strictEqual(r.part, 2);
    assert.ok(r.errors.every(m => /fonetik yok|çok kısa|30 saniyeden|çok uzun/.test(m)), r.errors.join(' | '));
    assert.deepStrictEqual(errors, []);
    await context.close();
  });
});
