// Day keys follow the device's local date (not UTC), nothing is lost for data written under the old UTC keys,
// and the khatm share of the day is fixed at the start of the day.
const { run, openPage, profile, check, assert } = require('./harness');

const STATE = { ayar: { tur: 1, seviye: 'okur' }, gecmis: [], ilerleme: {} };
const open = async (timezoneId, now, state = {}) => {
  const p = await openPage({ context: { timezoneId }, storage: Object.assign({ 'tecvid-ogren.v1': Object.assign({}, STATE, state) }, profile('buyuk')) });
  p.at = iso => p.page.clock.setFixedTime(new Date(iso));
  await p.at(now);
  // studies at the given moment and returns the stored streak length
  p.study = async iso => { await p.at(iso); return p.page.evaluate(() => { updateStreak(); return window.__TECVID.S().seri.gun; }); };
  return p;
};
const close = async p => { assert.deepStrictEqual(p.errors, []); await p.context.close(); };

const IST = 'Europe/Istanbul', NY = 'America/New_York';   // UTC+3 and UTC-4 (summer time) on the dates used here

run(async () => {
  await check('today is the local date just after midnight in Istanbul and in the evening in New York', async () => {
    let p = await open(IST, '2026-03-10T00:30:00+03:00');
    assert.strictEqual(await p.page.evaluate(() => isoToday()), '2026-03-10');
    await close(p);
    p = await open(NY, '2026-03-10T21:00:00-04:00');
    assert.strictEqual(await p.page.evaluate(() => isoToday()), '2026-03-10');
    await close(p);
  });

  await check('streak: consecutive local days count at any hour, a skipped day resets', async () => {
    let p = await open(IST, '2026-03-09T23:00:00+03:00');
    assert.strictEqual(await p.study('2026-03-09T23:00:00+03:00'), 1);
    assert.strictEqual(await p.study('2026-03-10T00:30:00+03:00'), 2);
    assert.strictEqual(await p.study('2026-03-10T23:30:00+03:00'), 2);
    assert.strictEqual(await p.study('2026-03-12T01:00:00+03:00'), 1);
    await close(p);
    p = await open(NY, '2026-03-10T12:00:00-04:00');
    assert.strictEqual(await p.study('2026-03-10T12:00:00-04:00'), 1);
    assert.strictEqual(await p.study('2026-03-10T21:00:00-04:00'), 1);
    assert.strictEqual(await p.study('2026-03-11T21:00:00-04:00'), 2);
    await close(p);
  });

  await check('switch in Istanbul: a streak stored under a UTC key survives', async () => {
    // last studied 03-09 at 01:00 (stored as 03-08), now 03-10 at 01:00
    let p = await open(IST, '2026-03-10T01:00:00+03:00', { seri: { gun: 4, son: '2026-03-08' } });
    assert.strictEqual(await p.study('2026-03-10T01:00:00+03:00'), 5);
    await close(p);
    p = await open(IST, '2026-03-10T14:00:00+03:00', { seri: { gun: 4, son: '2026-03-09' } });
    assert.strictEqual(await p.study('2026-03-10T14:00:00+03:00'), 5);
    await close(p);
  });

  await check('switch in New York: an evening session stored as tomorrow does not reset the streak', async () => {
    const p = await open(NY, '2026-03-10T21:00:00-04:00', { seri: { gun: 4, son: '2026-03-11' } });
    assert.strictEqual(await p.study('2026-03-10T21:00:00-04:00'), 4);
    assert.strictEqual(await p.study('2026-03-11T21:00:00-04:00'), 5);
    await close(p);
  });

  await check('switch in New York: a streak stored as tomorrow counts as studied for the reminder', async () => {
    const p = await open(NY, '2026-03-10T20:00:00-04:00', { seri: { gun: 4, son: '2026-03-11' }, ayar: Object.assign({ hatirlat: { acik: true, saat: '21:00' } }, STATE.ayar) });
    const first = await p.page.evaluate(async () => {
      let sent = [];
      window.Capacitor = { isNativePlatform: () => true, Plugins: { LocalNotifications: { cancel: async () => { }, checkPermissions: async () => ({ display: 'granted' }), schedule: async o => { sent = o.notifications; } } } };
      await scheduleReminder(false);
      return sent.length && localDateKey(new Date(sent[0].schedule.at));
    });
    assert.strictEqual(first, '2026-03-11');
    await close(p);
  });

  await check('after the switch the old UTC rule is not applied, also after a merge; an old version writing again brings it back', async () => {
    let p = await open(IST, '2026-03-07T12:00:00+03:00');
    await p.study('2026-03-07T12:00:00+03:00'); await p.study('2026-03-08T12:00:00+03:00');
    await p.page.evaluate(() => { const s = window.__TECVID.S(); s.seri = birlestir(s, JSON.parse(JSON.stringify(s))).seri; });
    assert.strictEqual(await p.study('2026-03-10T01:00:00+03:00'), 1);   // 03-09 was skipped
    await close(p);
    p = await open(IST, '2026-03-10T01:00:00+03:00', { seri: { gun: 4, son: '2026-03-08', localSon: '2026-03-01' } });
    assert.strictEqual(await p.study('2026-03-10T01:00:00+03:00'), 5);
    await close(p);
  });

  await check('reading and child days right after midnight show up in the last seven days', async () => {
    const p = await open(IST, '2026-03-10T00:30:00+03:00');
    const got = await p.page.evaluate(() => {
      const day = isoToday(), s = window.__TECVID.S();
      s.kuran = { gun: { [day]: [1, 2] }, ay: {}, imler: [] };
      const week = childWeek({ cocuk: { gun: { [day]: 3 }, sure: {}, d: {} } });
      return { day, reading: recentReadingDays(7), last: week.days[6].k, stars: week.now.stars, label: weekDateText(week.days[6].date) };
    });
    assert.deepStrictEqual(got, { day: '2026-03-10', reading: { '2026-03-10': 2 }, last: '2026-03-10', stars: 3, label: '10 Mart' });
    await close(p);
  });

  await check('khatm: the share of the day stays the same while pages are read, and is recomputed the next day', async () => {
    const p = await open(IST, '2026-03-10T10:00:00+03:00', { hatim: { bas: '2026-03-10', gun: 30, sayfa: 0 } });
    const share = () => p.page.evaluate(() => khatmStatus().gunluk);
    assert.strictEqual(await share(), 21);
    await p.page.evaluate(() => window.__TECVID.git('sayfa', 1));
    for (let page = 1; page <= 15; page++) {
      await p.page.waitForSelector(`#koOkudum`);
      await p.page.evaluate(() => document.querySelector('#koOkudum').click());
      await p.page.waitForFunction(n => window.__TECVID.S().hatim.sayfa === n, page);
    }
    assert.strictEqual(await share(), 21);
    await p.at('2026-03-11T10:00:00+03:00');
    assert.strictEqual(await share(), Math.ceil((604 - 15) / 29));
    await close(p);
  });

  await check('khatm started under a key of tomorrow does not get an extra day', async () => {
    const p = await open(NY, '2026-03-10T21:00:00-04:00', { hatim: { bas: '2026-03-11', gun: 30, sayfa: 0 } });
    assert.strictEqual(await p.page.evaluate(() => khatmStatus().kalanGun), 30);
    await close(p);
  });
});
