// Child mode voices: the children's part of the teaching recording for the ayahs, a raised phone voice for the spoken guidance.
const { run, openPage, profile, check, assert } = require('./harness');
const fakeMedia = require('./fake-media');

// 90 seconds of 8 kHz mono WAV: second k holds the constant level k, so a cut can be recognised
const RATE = 8000, SECONDS = 90;
const wav = (() => { const n = RATE * SECONDS, b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.floor(i / RATE) * 300, 44 + i * 2); return b; })();
async function open(age, options = {}) {
  const files = [], p = await openPage(Object.assign({ scripts: [fakeMedia], storage: Object.assign({ 'tecvid-ogren.v1': { ayar: { tur: 1, seviye: 'okur', ...options.settings }, gecmis: [], ilerleme: {} } }, profile(age)) },
    { routes: [['https://download.quranicaudio.com/**', r => { files.push(r.request().url()); return options.broken ? r.abort() : r.fulfill({ body: wav, contentType: 'audio/wav', headers: { 'access-control-allow-origin': '*' } }); }]] }));
  p.files = files; p.url = r => p.page.evaluate(x => KidsRecitation.url(x), r);
  p.last = () => p.page.evaluate(() => window.__media.played[window.__media.played.length - 1] || '');
  return p;
}

run(async () => {
  await check('only child profiles hear the children; ayahs without a clean part and long surahs are read by a teacher', async () => {
    const adult = await open('buyuk'); assert.match(await adult.url('112:1'), /everyayah/); await adult.context.close();
    const p = await open('cocuk');
    assert.equal(await p.url('112:1'), 'kids:112:1'); assert.equal(await p.url('1:2'), 'kids:1:2');
    assert.match(await p.url('96:15'), /Minshawy_Teacher_128kbps\/096015\.mp3$/); assert.match(await p.url('2:5'), /everyayah.*002005\.mp3$/);
    await p.context.setOffline(true); assert.match(await p.url('112:1'), /everyayah/);
    await p.context.close();
  });
  await check('the table matches the surahs: every ayah has an entry and the parts are in order', async () => {
    const p = await open('cocuk');
    const bad = await p.page.evaluate(async () => { const src = await (await fetch('js/kids-recitation.js')).text(), cuts = new Function('return {' + src.split('const CUTS = {')[1].split('\n  };')[0] + '}')(), out = [];
      for (const n in cuts) { await loadSurah(+n); if (SURAH(+n).ayet.length !== cuts[n].length) out.push(n); let end = 0; for (const c of cuts[n]) if (c) { if (c[0] < end || c[1] - c[0] < .5) out.push(n + ' ' + c); end = c[1]; } }
      return out; });
    assert.deepEqual(bad, []); await p.context.close();
  });
  await check('the played sound is exactly the children\'s part, and a surah is downloaded once', async () => {
    const p = await open('cocuk'); const { page } = p;
    const part = await page.evaluate(async () => { const a = KidsRecitation.audio('112:1'); a.playbackRate = 1.25; await a.play(); const b = await (await fetch(a.src)).arrayBuffer(), d = new DataView(b); return { rate: d.getUint32(24, true), n: (b.byteLength - 44) / 2, mid: d.getInt16(44 + Math.floor((b.byteLength - 44) / 4) * 2, true), speed: a.playbackRate }; });
    assert.ok(Math.abs(part.n / part.rate - 2.84) < .05, 'length ' + part.n / part.rate); assert.ok(Math.abs(part.mid - 1200) < 40, 'level ' + part.mid); assert.equal(part.speed, 1.25);
    await page.evaluate(() => KidsRecitation.audio('112:2').play()); assert.equal(p.files.length, 1);
    const stopped = await page.evaluate(async () => { const n = window.__media.played.length, a = KidsRecitation.audio('113:1'), w = a.play(); a.pause(); await w; return window.__media.played.length - n; });
    assert.equal(stopped, 0, 'stopped while loading stays silent'); assert.deepEqual(p.errors, []); await p.context.close();
  });
  await check('a failed download falls back to the usual reciter', async () => {
    const p = await open('cocuk', { broken: true });
    await p.page.evaluate(() => cal(KidsRecitation.url('112:1'), null, ayahUrl('112:1', RECITERS[0].klasor)));
    await p.page.waitForFunction(() => /everyayah/.test(window.__media.played.slice(-1)[0] || '')); await p.context.close();
  });
  await check('the appearance panel chooses the speaking voice and who reads; the phone voice is raised', async () => {
    const p = await open('cocuk'), { page } = p, S = f => page.evaluate('(' + f + ')(window.__TECVID.S())');
    await page.evaluate(() => homePage()); await page.click('[data-c-gorunum]'); await page.waitForSelector('.c-gorunum-panel');
    assert.equal(await page.evaluate(() => Sesli.pitch), 1.35);
    await page.click('[data-c-voice="phone"]'); assert.equal(await page.evaluate(() => Sesli.pitch), 1); assert.equal(await S('s => s.ayar.speechVoice'), 'phone');
    await page.click('[data-c-reciter="teacher"]'); assert.match(await p.url('112:1'), /everyayah/); await page.waitForFunction(() => /everyayah/.test(window.__media.played.slice(-1)[0] || ''));
    await page.click('[data-c-reciter="kids"]'); await page.waitForFunction(() => /^blob:/.test(window.__media.played.slice(-1)[0] || ''));
    assert.deepEqual(p.errors, []); await p.context.close();
  });
});
