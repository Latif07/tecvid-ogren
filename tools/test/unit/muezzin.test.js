// Duas and muezzin texts (steps, reading each line, rehearsal), reading practice with scores, the reading report and sending a recording to the teacher.
const { run, openPage, profile, check, assert } = require('./harness');
const fakeMedia = require('./fake-media');

const open = async (state = {}, opts = {}) => {
  const p = await openPage(Object.assign({ scripts: [fakeMedia] }, opts, { storage: Object.assign({ 'tecvid-ogren.v1': Object.assign({ ayar: { tur: 1, seviye: 'okur' }, gecmis: [], ilerleme: {} }, state) }, profile('buyuk'), opts.storage) }));
  p.page.on('dialog', d => d.accept());
  p.go = (name, ...a) => p.page.evaluate(([n, x]) => window.__TECVID.git(n, ...x), [name, a]);
  p.S = fn => p.page.evaluate(`(${fn})(window.__TECVID.S())`);
  // reading model stand-in: window.__reading is the next result
  await p.page.evaluate(() => {
    window.__reading = { soz: 95, heard: 'abc' };
    const result = () => { const r = window.__reading; if (r.fail) throw new Error(r.fail); return r; };
    window.Okuma = { modelAc: async () => { },
      metinRaporu: async () => { const r = result(); return { heard: r.heard, soz: r.soz, kelimeler: (r.wrong || []).map(i => ({ index: i, notes: [{ severity: 'jali' }] })) }; },
      kelimeRaporu: async () => { const r = result(); return { heard: r.heard, kelimeler: (r.notes || []).map(([rule, severity]) => ({ index: 0, notes: [{ rule, severity, msg: rule + ' message' }] })), puan: { yuzde: r.soz, kat: { harf: [3, 4], hareke: [2, 2], med: null, diger: [1, 3] } } }; } };
  });
  return p;
};
const toast = (page, re) => page.waitForFunction(s => new RegExp(s).test(document.body.innerText), re.source);
const readLine = async (page, i, reading) => {
  if (reading) await page.evaluate(r => { window.__reading = r; }, reading);
  await page.click(`[data-mzoku="${i}"]`); await page.waitForSelector(`[data-mzoku="${i}"].kaydediyor`);
  await page.click(`[data-mzoku="${i}"]`);
  await page.waitForFunction(i => { const b = document.querySelector(`[data-mzoku="${i}"]`); return b && !b.classList.contains('kaydediyor') && !b.disabled; }, i);
  return page.textContent('#mzSonuc' + i);
};

run(async () => {
  await check('lists and texts: every dua and muezzin text opens with its lines', async () => {
    const { page, context, go, errors } = await open();
    await go('muezzin'); await page.waitForSelector('.bolum');
    await page.click('[data-mz-sekme="dua"]'); await page.waitForSelector('[data-mz-sekme="dua"].aktif');
    const ids = await page.evaluate(() => window.MUEZZIN.M.concat(window.DUALAR.M).map(x => x.id));
    assert.ok(ids.length > 10);
    for (const id of ids) {
      await go('muezzinMetin', id);
      await page.waitForSelector('.mz-kart', { timeout: 15000 }).catch(() => { throw new Error('no lines for ' + id); });
    }
    await go('muezzinMetin', 'nope');
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('texts no teacher has approved say so to everyone, not only in the test version', async () => {
    const { page, context, go } = await open();
    assert.ok(!/TEST_SURUM/.test(await page.evaluate(() => fetch('js/muezzinlik.js').then(r => r.text())))); // localhost is a test version, so the switch itself must be gone
    await page.evaluate(() => { const m = [...DUALAR.M, ...MUEZZIN.M]; m.forEach(x => { x.onay = true; }); DUALAR.M[0].onay = false; });
    await go('muezzin', 'dua'); assert.match(await page.textContent('.mz-waiting'), /^1 metin hoca onayı bekliyor/); assert.equal(await page.locator('.bolum', { hasText: 'Hoca onaylı' }).count(), await page.locator('.bolum').count() - 1);
    await go('muezzinMetin', await page.evaluate(() => DUALAR.M[0].id)); await page.waitForSelector('.rozet.uyari');
    await page.evaluate(() => { DUALAR.M[0].onay = true; });
    await go('muezzin', 'dua'); assert.ok(!/hoca onay/i.test(await page.evaluate(() => document.querySelector('main').textContent)));
    await context.close();
  });
  await check('steps: listen, read while looking, half hidden, from memory; all lines right marks it memorised', async () => {
    const { page, context, go, S, errors } = await open();
    const id = await page.evaluate(async () => {
      let best;
      for (const x of window.MUEZZIN.M.concat(window.DUALAR.M).filter(x => x.kuran)) { for (const [s] of x.kuran) await loadSurah(s); const n = muezzinLines(x).length; if (!best || n < best[1]) best = [x.id, n]; }
      return best[0];
    });
    await go('muezzinMetin', id); await page.waitForSelector('#mzHepsi');
    await page.evaluate(() => { window.__media.autoEnd = true; }); await page.click('#mzHepsi');
    await page.click('#mzDinledim'); await page.waitForSelector('[data-mzoku="0"]');
    const n = await page.locator('[data-mzoku]').count();
    assert.match(await readLine(page, 0, { soz: 40, heard: 'abc', wrong: [0] }), /Bir daha dene[\s\S]*Dikkat et/);
    assert.match(await readLine(page, 0, { soz: 0, heard: '' }), /duyamadım/);
    assert.match(await readLine(page, 0, { fail: 'broken model' }), /broken model/);
    for (const step of [1, 2, 3]) {
      await page.waitForSelector(`[data-mzadim="${step}"].aktif`);
      if (step > 1) { assert.ok(await page.locator('.mz-kart .kelime.gizli').count() > 0); await page.click('.mz-kart .kelime.gizli >> nth=0'); }
      for (let i = 0; i < n; i++) assert.match(await readLine(page, i, { soz: 100, heard: 'abc' }), /Sözler doğru/);
    }
    await page.waitForFunction(id => (window.__TECVID.S().muezzin || {})[id]?.tam, id);
    await page.click('[data-mzadim="1"]'); await page.click('#mzEzber');
    assert.deepStrictEqual(await S(`s => [s.muezzin['${id}'].tam, s.muezzin['${id}'].kutu]`), [true, 1]);
    await page.evaluate(() => { window.__media.deny = true; }); await page.click('[data-mzoku="0"]'); await toast(page, /Mikrofon izni/);
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('a non-Qur\'an line is compared with its prepared reference, and memorising moves on to the next text', async () => {
    const { page, context, go, S } = await open({ mzAdim: {} });
    const [id, next] = await page.evaluate(() => { const l = window.MUEZZIN.M, i = l.findIndex((x, i) => x.satir && l[i + 1]); return [l[i].id, l[i + 1].id]; });
    await go('muezzinMetin', id); await page.waitForSelector('[data-mzadim="0"].aktif'); await page.click('#mzDinledim'); await page.waitForSelector('[data-mzoku="0"]');
    assert.match(await readLine(page, 0, { soz: 100, heard: 'abc' }), /Sözler doğru|değerlendirme yok/);
    await page.click('#mzEzber');
    await page.waitForFunction(n => screenStack[screenStack.length - 1][1][0] === n, next);
    assert.ok(await S(`s => s.muezzin['${id}'].vade > Date.now()`));
    await go('muezzin'); assert.match(await page.textContent('main'), /1\/\d+ metin ezberlendi/);
    await context.close();
  });

  await check('rehearsal after prayer: walk through every part and finish', async () => {
    const { page, context, go, errors } = await open();
    await go('muezzin'); await page.click('[data-git="muezzinProva|0"]');
    const n = await page.evaluate(() => window.MUEZZIN.AKIS.length);
    for (let i = 0; i < n; i++) {
      await page.waitForFunction(i => { const h = document.querySelector('main h2'); return h && h.textContent.startsWith(i + 1 + '.'); }, i, { timeout: 15000 });
      if (await page.locator('.mz-ok-gizli').count()) await page.click('.mz-ok-gizli >> nth=0');
      if (i === 1) { await page.click('#mzOnceki'); await page.waitForSelector('#mzSonraki'); await page.click('#mzSonraki'); await page.waitForFunction(() => document.querySelector('main h2').textContent.startsWith('2.')); }
      await page.click('#mzGoster'); assert.strictEqual(await page.locator('.mz-kart .kelime.gizli').count(), 0);
      if (i < n - 1) await page.click('#mzSonraki');
    }
    await page.click('#mzBitti'); await toast(page, /Allah kabul etsin/);
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('reading practice: listen, read each example, see the score and where points were lost, finish the series', async () => {
    const { page, context, go, S, errors } = await open();
    const id = await page.evaluate(() => U.find(u => pkVar(u)).id);
    await go('pekistir', id, 0); await page.waitForSelector('#pkOku');
    await page.evaluate(() => { window.__media.autoEnd = true; }); await page.click('#pkKari');
    const read = async reading => {
      await page.evaluate(r => { window.__reading = r; }, reading);
      if (await page.locator('#pkTekrar').count()) await page.click('#pkTekrar'); else await page.click('#pkOku');
      await page.waitForSelector('#pkOku.kaydediyor'); await page.click('#pkOku'); await page.waitForSelector('.pk-sonuc');
      return page.textContent('.pk-sonuc');
    };
    const rule = await page.evaluate(id => Object.entries(RULE_SECTIONS).find(([, v]) => v === id)?.[0] || 'letter', id);
    assert.match(await read({ soz: 50, heard: 'abc', notes: [[rule, 'jali'], ['vowel', 'khafi']] }), /%50[\s\S]*Nerede puan kaybettin/);
    await page.click('#pkBen'); await page.click('#pkKari2'); await page.click('#pkBen2');
    assert.match(await read({ soz: 70, heard: 'abc', notes: [['word', 'khafi']] }), /%70/);
    assert.match(await read({ soz: 100, heard: 'abc' }), /Temiz/);
    assert.match(await read({ fail: 'no model' }), /no model/);
    await read({ soz: 90, heard: 'abc' });
    await page.click('#pkDevam');
    for (let i = 0; i < 6 && await page.locator('#pkAtla').count(); i++) await page.click('#pkAtla');
    await page.waitForSelector('.pk-son'); assert.match(await page.textContent('.pk-son'), /%90/);
    assert.ok(await S(`s => Object.values(s.pekistir['${id}'].k).includes(90)`));
    await page.click('[data-pk-git="0"]'); await page.waitForSelector('#pkOku');
    await page.evaluate(() => { window.__media.deny = true; }); await page.click('#pkOku'); await toast(page, /Mikrofon izni/);
    await go('pekistir', id, 99); await page.click('[data-git-ders]'); await page.waitForFunction(() => screenStack[screenStack.length - 1][0] === 'ders');
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('reading report: coloured words, rule names, suggested lessons and the history screen', async () => {
    const { page, context, go, errors } = await open();
    const html = await page.evaluate(async () => {
      await loadSurah(112);
      const n = SURAH(112).ayet[0].split(' ').length, words = Array.from({ length: n }, (_, i) => ({ index: i, notes: [], madd: [] }));
      const clean = reportHTML(112, 1, { kelimeler: words });
      words[0].notes.push({ rule: 'qalqalah', severity: 'khafi', msg: 'small' });
      const soft = reportHTML(112, 1, { kelimeler: words });
      words[1].notes.push({ rule: 'letter', severity: 'jali', msg: 'big' }, { rule: 'MottaselMaddRule:uneven', severity: 'khafi', msg: 'uneven' }); words[2].madd.push({ rule: 'NormalMaddRule', heard: 2 });
      const bad = reportHTML(112, 1, { kelimeler: words }), other = reportHTML(112, 1, { kelimeler: words.slice(1) });
      saveReport(112, 1, { kelimeler: words });
      return [clean, soft, bad, other];
    });
    assert.match(html[0], /Hata bulunmadı/); assert.match(html[1], /🟠 1 yerde/); for (const re of [/1 açık hata/, /Duyulan medler/, /Çalışman önerilen/]) assert.match(html[2], re); assert.match(html[3], /kelime/);
    await go('okumaRaporu'); await page.waitForSelector('main');
    assert.match(await page.textContent('main'), /Düzeltilecek ayetler \(1\)/);
    assert.strictEqual(await page.evaluate(() => ruleName('MottaselMaddRule:uneven')), 'Med-i muttasıl (eşit değil)');
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('recording for the teacher survives a redraw of the same surah and is dropped on leaving it', async () => {
    const { page, context, go } = await open();
    await go('sure', 112); await page.waitForSelector('[data-ayet-cal]');
    await page.evaluate(() => { const d = document.createElement('div'); d.id = 'dinletKutu'; document.querySelector('#app').appendChild(d); d.innerHTML = listeningHTML(); bindListening(112, 4); document.querySelector('#dinletBas').click(); });
    await page.waitForSelector('#dinletDur'); const state = () => page.evaluate(() => [!!DINLET.kayitci, window.__media.recorders.at(-1).state]);
    await page.evaluate(() => { screenStack[screenStack.length - 1] = ['sure', ['112', '2']]; renderScreen(); }); assert.deepStrictEqual(await state(), [true, 'recording']);
    await go('ayarlar'); assert.deepStrictEqual(await state(), [false, 'inactive']); await context.close();
  });

  await check('recording for the teacher: record, confirm, send, with size limit and server error', async () => {
    const { page, context, errors } = await open();
    await page.evaluate(() => {
      window.__sent = []; window.__sendFails = false;
      window.__TECVID.S().siniflar = [{ kod: 'AAA', ad: 'Ali', sinifAd: 'Sınıf A' }, { kod: 'BBB', ad: 'Ali', sinifAd: 'Sınıf B' }];
      window.Bulut = { dinletGonder: async (kod, x) => { if (window.__sendFails) throw new Error('server down'); window.__sent.push([kod, x.n, x.a2, x.mime]); } };
      const d = document.createElement('div'); d.id = 'dinletKutu'; document.querySelector('#app').appendChild(d); d.innerHTML = listeningHTML(); bindListening(112, 4);
    });
    const tap = sel => page.evaluate(s => document.querySelector(s).click(), sel);
    const record = async () => { await tap('#dinletBas'); await page.waitForSelector('#dinletDur'); await tap('#dinletDur'); await page.waitForSelector('#dinletGonder'); };
    const confirm = async () => { await tap('#dinletGonder'); await page.locator('.modal button.btn:not(.ikincil)').last().click(); };
    await record(); await page.evaluate(() => document.querySelector('#dinletSil').click()); await page.waitForSelector('#dinletBas');
    await record(); await page.selectOption('#dinletSinif', 'BBB');
    await page.evaluate(() => { window.__sendFails = true; }); await confirm(); await toast(page, /server down/);
    await page.evaluate(() => { window.__sendFails = false; }); await confirm(); await toast(page, /hocana gönderildi/);
    assert.deepStrictEqual(await page.evaluate(() => window.__sent), [['BBB', 112, 4, 'audio/webm']]);
    await page.evaluate(() => { window.__media.blob = new Array(700000).fill(1); }); await record(); await confirm(); await toast(page, /Kayıt çok uzun/);
    await page.evaluate(() => { document.querySelector('#dinletSil').click(); window.__media.deny = true; document.querySelector('#dinletBas').click(); }); await toast(page, /Mikrofon izni/);
    const s = await page.evaluate(() => [listeningStatus({ puan: 'iyi' }), listeningStatus({ puan: 'tekrar' }), listeningStatus({})]);
    assert.ok(/Güzel/.test(s[0]) && /Tekrar çalış/.test(s[1]) && s[2]);
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('a prayer text without a recording: Listen comes first, someone records it line by line, then it plays from this phone', async () => {
    const { page, context, go, errors } = await open();
    const n = await page.evaluate(() => window.DUALAR.M.find(x => x.id === 'd-subhaneke').satir.length);
    const openText = async () => { await go('muezzinMetin', 'd-subhaneke'); await page.waitForSelector('.mz-kart'); };
    await openText();
    assert.ok(await page.isVisible('[data-mzadim="0"].aktif'));
    assert.match(await page.textContent('.ezber-ust'), /kaydı henüz yok[\s\S]*Kayıtsız devam et[\s\S]*Bu metne ses ekle/);
    assert.strictEqual(await page.locator('#mzHepsi, .mz-kart [data-ses], [data-kayit-bas]').count(), 0);
    await page.click('#mzAddAudio'); await page.waitForSelector('.dua-line');
    const record = async i => { const b = `[data-skayit="dua:d-subhaneke:${i}"]`; await page.click(b); await page.waitForSelector('.dua-line.kayitta'); await page.click(b); await page.waitForSelector(`[data-ssil="dua:d-subhaneke:${i}"]`); };
    await record(0);
    await page.click('[data-hses="dua:d-subhaneke:0"]'); await page.waitForFunction(() => window.__media.played.some(u => u.startsWith('blob:')));
    await record(0);   // redo
    await page.click('#duaDone'); await page.waitForSelector('#mzAddAudio');
    assert.match(await page.textContent('.ezber-ust'), new RegExp(`1/${n} satırın kaydı var`));
    assert.strictEqual(await page.textContent('#mzHepsi'), '▶ Dinle');
    assert.strictEqual(await page.locator('.mz-kart [data-ses]').count(), 1);
    await page.click('#mzAddAudio'); for (let i = 1; i < n; i++) await record(i);
    await page.click('#duaDone'); await page.waitForSelector('#mzHepsi');
    await page.reload(); await page.waitForFunction(() => window.__TECVID); await openText();   // kept on the device
    await page.evaluate(() => { window.__media.played.length = 0; window.__media.autoEnd = true; }); await page.click('#mzHepsi');
    await page.waitForFunction(n => window.__media.played.filter(u => u.startsWith('blob:')).length === n, n);
    // delete asks first and takes the line away again
    await page.click('#mzAddAudio'); await page.click('[data-ssil="dua:d-subhaneke:1"]');
    await page.waitForSelector('[data-ssil="dua:d-subhaneke:1"]', { state: 'detached' });
    await page.click('#duaDone'); await page.waitForSelector('.mz-kart');
    assert.strictEqual(await page.textContent('#mzHepsi'), '▶ Dinle');
    assert.strictEqual(await page.locator('.mz-kart [data-ses]').count(), n - 1);
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('leaving the screen while a line is being read keeps the earlier take; a child profile needs the parent lock', async () => {
    const { page, context, go, errors } = await open();
    await go('duaRecord', 'd-salli'); await page.waitForSelector('.dua-line');
    await page.click('[data-skayit="dua:d-salli:0"]'); await page.waitForSelector('.dua-line.kayitta');
    await page.click('.ust .geri'); await page.waitForTimeout(200);
    assert.strictEqual(await page.evaluate(() => HarfSes.kendi('dua:d-salli:0')), false);
    await context.close();
    const child = await open({}, { storage: profile('cocuk') });
    await child.go('muezzinMetin', 'd-salli'); await child.page.waitForSelector('#mzAddAudio'); await child.page.click('#mzAddAudio');
    await child.page.waitForSelector('.modal.kilit');
    assert.strictEqual(await child.page.locator('.dua-line').count(), 0);
    assert.deepStrictEqual(errors.concat(child.errors), []);
    await child.context.close();
  });

  await check('every part of a long ayah can be listened to, and Listen plays each ayah once, also in the rehearsal', async () => {
    const { page, context, go, errors } = await open();
    await go('muezzinMetin', 'ayetelKursi'); await page.waitForSelector('.mz-kart', { timeout: 15000 });
    const parts = await page.locator('.mz-kart').count();
    assert.ok(parts > 1);
    assert.match(await page.textContent('#mz-1'), /Parça 2\/[\s\S]*Ayetin tamamını dinle/);
    assert.strictEqual(await page.locator('.mz-kart [data-ses]').count(), parts);
    await page.evaluate(() => { window.__media.played.length = 0; window.__media.autoEnd = true; }); await page.click('#mzHepsi');
    await page.waitForTimeout(1200);
    assert.strictEqual(await page.evaluate(() => window.__media.played.length), 1);
    await go('muezzinProva', await page.evaluate(() => window.MUEZZIN.AKIS.indexOf('ayetelKursi')));
    await page.waitForSelector('#mzProvaDinle', { timeout: 15000 });
    await page.evaluate(() => { window.__media.played.length = 0; }); await page.click('#mzProvaDinle'); await page.waitForTimeout(300);
    assert.strictEqual(await page.evaluate(() => window.__media.played.length), 1);
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  const DUA = 'dua:d-salli:0';
  const lineButton = `[data-skayit="${DUA}"]`;

  await check('leaving cancels a take still being read and says so; a take stopped with ⏹ is kept and the text screen shows it', async () => {
    const { page, context, go, errors } = await open();
    await go('muezzinMetin', 'd-salli'); await page.click('#mzAddAudio'); await page.waitForSelector('.dua-line');
    await page.click(lineButton); await page.waitForSelector('.dua-line.kayitta'); await page.click('.ust .geri');
    await toast(page, /yarıda kaldı/);
    await page.click('#mzAddAudio'); await page.waitForSelector('.dua-line');
    await page.click(lineButton); await page.waitForSelector('.dua-line.kayitta');
    await page.evaluate(b => { document.querySelector(b).click(); document.querySelector('.ust .geri').click(); }, lineButton);   // ⏹ and back at once
    await page.waitForSelector('.mz-kart [data-ses^="blob:"]');
    const first = await page.getAttribute('.mz-kart [data-ses]', 'data-ses');
    // redo the same way: the screen must not keep the revoked URL
    await page.click('#mzAddAudio'); await page.waitForSelector('.dua-line'); await page.click(lineButton); await page.waitForSelector('.dua-line.kayitta');
    await page.evaluate(b => { document.querySelector(b).click(); document.querySelector('.ust .geri').click(); }, lineButton);
    await page.waitForFunction(old => { const b = document.querySelector('.mz-kart [data-ses]'); return b && b.dataset.ses !== old; }, first);
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('a line cut off by the 30 second limit warns and keeps the earlier take', async () => {
    const { page, context, go, errors } = await open({}, { init: () => { const real = window.setTimeout.bind(window); window.setTimeout = (f, ms, ...a) => real(f, ms === 30000 && window.__short ? 50 : ms, ...a); } });
    await go('duaRecord', 'd-salli'); await page.waitForSelector('.dua-line');
    await page.evaluate(k => HarfSes.kaydet(k, new Blob(['old'], { type: 'audio/webm' })), DUA);
    await page.evaluate(() => { window.__short = true; }); await page.click(lineButton);
    await page.waitForSelector('.dua-line .rec-warning');
    assert.match(await page.textContent('.dua-line .rec-warning'), /Süre doldu/);
    assert.strictEqual(await page.evaluate(async k => (await HarfSes.al(k)).text(), DUA), 'old');
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('play buttons are locked while a line is checked; Compare only for a clip that is the whole text; small buttons are 44px', async () => {
    const { page, context, go, errors } = await open({ mzAdim: { 'd-salli': 1 } });
    await go('muezzinMetin', 'd-salli'); await page.waitForSelector('#mzAddAudio');
    assert.ok((await page.locator('#mzAddAudio').boundingBox()).height >= 44);
    await page.evaluate(async () => { for (let i = 0; i < 3; i++) await HarfSes.kaydet(`dua:d-salli:${i}`, new Blob(['a'], { type: 'audio/webm' })); });
    await go('muezzinMetin', 'd-salli'); await page.waitForSelector('#mzHepsi');
    await page.click('[data-kayit-bas]'); await page.click('[data-kayit-dur]'); await page.waitForSelector('[data-kayit-paylas]');
    assert.strictEqual(await page.locator('[data-karsilastir]').count(), 0);
    await page.click('[data-mzoku="0"]'); await page.waitForSelector('[data-mzoku="0"].kaydediyor');
    assert.ok(await page.isDisabled('#mzHepsi') && await page.isDisabled('.mz-kart [data-ses] >> nth=1') && await page.isDisabled('.ezber-ust [data-ses]'));
    await page.click('[data-mzadim="2"]'); await page.waitForSelector('[data-mzadim="2"].aktif');   // redrawn during the check
    assert.ok(await page.isDisabled('#mzHepsi'));
    await page.evaluate(() => window.__media.recorders.at(-1).stop()); await page.waitForSelector('#mzHepsi:not([disabled])');
    await go('muezzinMetin', 'sehadet'); await page.evaluate(() => HarfSes.kaydet('dua:sehadet:0', new Blob(['a'], { type: 'audio/webm' })));
    await go('muezzinMetin', 'sehadet'); await page.waitForSelector('#mzHepsi');
    await page.click('[data-kayit-bas]'); await page.click('[data-kayit-dur]'); await page.waitForSelector('[data-karsilastir]');
    await go('muezzinProva', 0); await page.waitForSelector('[data-git^="muezzinMetin|"]');
    assert.ok((await page.locator('button.lejant-ac[data-git^="muezzinMetin|"]').boundingBox()).height >= 44);
    await go('gizlilik'); assert.match(await page.textContent('main'), /Dualara kendi eklediğin sesler bu cihazda kalır/);
    assert.deepStrictEqual(errors, []);
    await context.close();
  });

  await check('Listen stays on screen on every step of a text, however far it is scrolled, and in the rehearsal', async () => {
    const { page, context, go, errors } = await open();
    const onScreen = async id => { const b = await page.locator(`.mz-alt #${id}`).boundingBox(); assert.ok(b && b.height >= 48 && b.y >= 0 && b.y + b.height <= 844, id + JSON.stringify(b)); };
    await go('muezzinMetin', 'ayetelKursi'); await page.waitForSelector('#mzHepsi', { timeout: 15000 });
    for (const step of [0, 1, 2, 3]) {
      await page.click(`[data-mzadim="${step}"]`); await page.waitForSelector(`[data-mzadim="${step}"].aktif`);
      await onScreen('mzHepsi'); await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await onScreen('mzHepsi');
    }
    const last = await page.locator('main .kart').last().boundingBox(), bar = await page.locator('.mz-alt').boundingBox();
    assert.ok(last.y + last.height <= bar.y + 1, 'the bar hides the end of the page');
    await go('muezzinProva', await page.evaluate(() => window.MUEZZIN.AKIS.indexOf('ayetelKursi'))); await page.waitForSelector('#mzProvaDinle', { timeout: 15000 });
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await onScreen('mzProvaDinle');
    assert.deepStrictEqual(errors, []);
    await context.close();
  });
});

