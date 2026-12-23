import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handleCreateRegistration, CHECKOUT_TTL_SECONDS } from '../src/createRegistration.js';

// Minimal in-memory Firestore fake: collection().doc(), where() chains,
// runTransaction (serialised through a promise queue, like a contended lock).
function makeDb(seed = {}) {
  const data = new Map(); // "col/id" -> doc
  for (const [k, v] of Object.entries(seed)) data.set(k, structuredClone(v));
  let n = 0;
  const docRef = (col, id) => ({
    col, id,
    async get() {
      const d = data.get(`${col}/${id}`);
      return { exists: d !== undefined, id, data: () => structuredClone(d) };
    },
    async update(patch) { data.set(`${col}/${id}`, { ...data.get(`${col}/${id}`), ...patch }); },
  });
  const query = (col, filters) => ({
    col, filters,
    where(f, op, v) { return query(col, [...filters, [f, v]]); },
    run() {
      const docs = [...data.entries()]
        .filter(([k, d]) => k.startsWith(`${col}/`) && filters.every(([f, v]) => d[f] === v))
        .map(([k, d]) => ({ id: k.slice(col.length + 1), data: () => structuredClone(d) }));
      return { docs, empty: docs.length === 0 };
    },
  });
  let queue = Promise.resolve();
  const db = {
    data,
    collection: (col) => ({
      doc: (id = `auto${++n}`) => docRef(col, id),
      where: (f, op, v) => query(col, [[f, v]]),
    }),
    runTransaction(fn) {
      const run = queue.then(() => fn({
        async get(x) { return x.run ? x.run() : x.get(); },
        set(ref, doc) { data.set(`${ref.col}/${ref.id}`, structuredClone(doc)); },
        update(ref, patch) { data.set(`${ref.col}/${ref.id}`, { ...data.get(`${ref.col}/${ref.id}`), ...patch }); },
      }));
      queue = run.catch(() => {});
      return run;
    },
  };
  return db;
}

function makeStripe({ fail = false } = {}) {
  const calls = [];
  return {
    calls,
    checkout: { sessions: { async create(args) {
      calls.push(args);
      if (fail) throw new Error('stripe down');
      return { id: 'cs_test_1', url: 'https://checkout.stripe.com/c/cs_test_1' };
    } } },
  };
}

const NOW = 1_700_000_000_000;
const now = () => NOW;
const BASE = 'https://app.example';
const openEvent = (over = {}) => ({ title: 'Yaz Okulu', status: 'open', pricePerStudent: 2500, capacity: 10, ...over });
const input = (over = {}) => ({
  eventId: 'ev1',
  guardian: { name: 'Ali Veli', phone: '07123 456789', email: 'ali@example.com' },
  students: [{ name: 'Ayşe', age: 8 }, { name: 'Can', age: 10 }],
  method: 'card',
  ...over,
});
const regs = (db) => [...db.data.entries()].filter(([k]) => k.startsWith('registrations/'));

async function rejects(p, code) {
  await assert.rejects(p, (e) => { assert.equal(e.code, code); assert.ok(e.message); return true; });
}

test('cash registration is unpaid and has no checkoutUrl', async () => {
  const db = makeDb({ 'events/ev1': openEvent() }); const stripe = makeStripe();
  const r = await handleCreateRegistration({ db, stripe, now }, input({ method: 'cash' }), BASE);
  assert.equal(r.checkoutUrl, undefined);
  assert.equal(stripe.calls.length, 0);
  const doc = db.data.get(`registrations/${r.registrationId}`);
  assert.equal(doc.paymentStatus, 'unpaid');
  assert.equal(doc.status, 'active');
  assert.equal(doc.amount, 5000);
  assert.equal(doc.studentCount, 2);
  assert.equal(doc.eventId, 'ev1');
});

test('card registration creates one Stripe Checkout session', async () => {
  const db = makeDb({ 'events/ev1': openEvent() }); const stripe = makeStripe();
  const r = await handleCreateRegistration({ db, stripe, now }, input(), BASE);
  assert.equal(r.checkoutUrl, 'https://checkout.stripe.com/c/cs_test_1');
  assert.equal(stripe.calls.length, 1);
  const a = stripe.calls[0];
  assert.equal(a.mode, 'payment');
  assert.deepEqual(a.payment_method_types, ['card']);
  assert.equal(a.line_items[0].quantity, 2);
  assert.equal(a.line_items[0].price_data.currency, 'gbp');
  assert.equal(a.line_items[0].price_data.unit_amount, 2500);
  assert.equal(a.line_items[0].price_data.product_data.name, 'Yaz Okulu');
  assert.equal(a.metadata.registrationId, r.registrationId);
  assert.equal(a.client_reference_id, r.registrationId);
  assert.equal(a.success_url, `${BASE}/sonuc.html?ok=1`);
  assert.equal(a.cancel_url, `${BASE}/sonuc.html?cancelled=1`);
  assert.equal(a.expires_at, NOW / 1000 + CHECKOUT_TTL_SECONDS);
  const doc = db.data.get(`registrations/${r.registrationId}`);
  assert.equal(doc.stripeSessionId, 'cs_test_1');
  assert.equal(doc.paymentStatus, 'unpaid');
});

test('client-supplied amount/paymentStatus/status are ignored', async () => {
  const db = makeDb({ 'events/ev1': openEvent() }); const stripe = makeStripe();
  const r = await handleCreateRegistration({ db, stripe, now },
    input({ amount: 1, paymentStatus: 'paid', status: 'cancelled' }), BASE);
  const doc = db.data.get(`registrations/${r.registrationId}`);
  assert.equal(doc.amount, 5000);
  assert.equal(doc.paymentStatus, 'unpaid');
  assert.equal(doc.status, 'active');
  assert.equal(stripe.calls[0].line_items[0].price_data.unit_amount, 2500);
});

test('closed event is rejected', async () => {
  const db = makeDb({ 'events/ev1': openEvent({ status: 'closed' }) }); const stripe = makeStripe();
  await rejects(handleCreateRegistration({ db, stripe, now }, input(), BASE), 'failed-precondition');
  assert.equal(regs(db).length, 0);
});

test('missing event is rejected with not-found', async () => {
  await rejects(handleCreateRegistration({ db: makeDb(), stripe: makeStripe(), now }, input(), BASE), 'not-found');
});

test('bad eventId and invalid input are rejected with invalid-argument', async () => {
  const db = makeDb({ 'events/ev1': openEvent() });
  const ctx = { db, stripe: makeStripe(), now };
  await rejects(handleCreateRegistration(ctx, input({ eventId: '' }), BASE), 'invalid-argument');
  await rejects(handleCreateRegistration(ctx, input({ eventId: 5 }), BASE), 'invalid-argument');
  await rejects(handleCreateRegistration(ctx, input({ students: [] }), BASE), 'invalid-argument');
  await rejects(handleCreateRegistration(ctx, null, BASE), 'invalid-argument');
});

test('eventId containing a slash is rejected before any Firestore access', async () => {
  const db = { collection() { throw new Error('Firestore touched'); }, runTransaction() { throw new Error('Firestore touched'); } };
  const ctx = { db, stripe: makeStripe(), now };
  for (const eventId of ['a/b', 'a/b/c', '/', 'ev1/']) {
    await rejects(handleCreateRegistration(ctx, input({ eventId }), BASE), 'invalid-argument');
  }
});

test('capacity counts only active registrations and rejects overflow', async () => {
  const db = makeDb({
    'events/ev1': openEvent({ capacity: 5 }),
    'registrations/a': { eventId: 'ev1', status: 'active', studentCount: 3 },
    'registrations/b': { eventId: 'ev1', status: 'cancelled', studentCount: 4 },
    'registrations/c': { eventId: 'other', status: 'active', studentCount: 9 },
  });
  const ctx = { db, stripe: makeStripe(), now };
  await handleCreateRegistration(ctx, input({ method: 'cash' }), BASE); // 3 + 2 = 5, fits
  await rejects(handleCreateRegistration(ctx, input({ method: 'cash', students: [{ name: 'X', age: 7 }] }), BASE), 'failed-precondition');
});

test('absent capacity means unlimited', async () => {
  const db = makeDb({ 'events/ev1': openEvent({ capacity: undefined }),
    'registrations/a': { eventId: 'ev1', status: 'active', studentCount: 500 } });
  await handleCreateRegistration({ db, stripe: makeStripe(), now }, input({ method: 'cash' }), BASE);
});

test('two concurrent attempts for the last spot: exactly one succeeds', async () => {
  // The fake serialises transactions, modelling Firestore's contention retry.
  const db = makeDb({ 'events/ev1': openEvent({ capacity: 1 }) });
  const ctx = { db, stripe: makeStripe(), now };
  const one = () => handleCreateRegistration(ctx, input({ method: 'cash', students: [{ name: 'A', age: 7 }] }), BASE);
  const results = await Promise.allSettled([one(), one()]);
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1);
  assert.equal(results.filter((r) => r.status === 'rejected').length, 1);
  assert.equal(regs(db).length, 1);
});

test('free event: no Stripe call, paymentStatus paid, no checkoutUrl', async () => {
  const db = makeDb({ 'events/ev1': openEvent({ pricePerStudent: 0 }) }); const stripe = makeStripe();
  const r = await handleCreateRegistration({ db, stripe, now }, input({ method: 'card' }), BASE);
  assert.equal(stripe.calls.length, 0);
  assert.equal(r.checkoutUrl, undefined);
  const doc = db.data.get(`registrations/${r.registrationId}`);
  assert.equal(doc.paymentStatus, 'paid');
  assert.equal(doc.amount, 0);
});

test('Stripe failure cancels the registration and throws internal', async () => {
  const db = makeDb({ 'events/ev1': openEvent() }); const stripe = makeStripe({ fail: true });
  await rejects(handleCreateRegistration({ db, stripe, now }, input(), BASE), 'internal');
  const [[, doc]] = regs(db);
  assert.equal(doc.status, 'cancelled');
});

const quiet = () => { const logs = []; return { logs, error: (...a) => logs.push(a) }; };

test('checkout TTL is 35 minutes', () => assert.equal(CHECKOUT_TTL_SECONDS, 2100));

test('failed cancel update still throws internal and logs the Stripe error', async () => {
  const db = makeDb({ 'events/ev1': openEvent() });
  const orig = db.collection;
  db.collection = (c) => { const x = orig(c); if (c !== 'registrations') return x;
    const d = x.doc; x.doc = (...a) => { const r = d(...a); r.update = async () => { throw new Error('fs down'); }; return r; }; return x; };
  const logger = quiet();
  await rejects(handleCreateRegistration({ db, stripe: makeStripe({ fail: true }), now, logger }, input(), BASE), 'internal');
  assert.ok(logger.logs.some((l) => String(l[1].error).includes('stripe down')));
});

test('stripeSessionId write failure is best-effort: URL still returned', async () => {
  const db = makeDb({ 'events/ev1': openEvent() });
  const orig = db.collection;
  db.collection = (c) => { const x = orig(c); if (c !== 'registrations') return x;
    const d = x.doc; x.doc = (...a) => { const r = d(...a); r.update = async () => { throw new Error('fs down'); }; return r; }; return x; };
  const logger = quiet();
  const r = await handleCreateRegistration({ db, stripe: makeStripe(), now, logger }, input(), BASE);
  assert.equal(r.checkoutUrl, 'https://checkout.stripe.com/c/cs_test_1');
  assert.equal(logger.logs.length, 1);
});

for (const [name, over] of [
  ['missing price', { pricePerStudent: undefined }],
  ['negative price', { pricePerStudent: -5 }],
  ['fractional price', { pricePerStudent: 10.5 }],
  ['empty title', { title: '  ' }],
  ['missing title', { title: undefined }],
  ['total below 30p', { pricePerStudent: 25 }],
]) {
  test(`bad event data rejected: ${name}`, async () => {
    const db = makeDb({ 'events/ev1': openEvent(over) });
    const s = makeStripe();
    await rejects(handleCreateRegistration({ db, stripe: s, now }, input({ method: 'cash', students: [{ name: 'A', age: 7 }] }), BASE), 'failed-precondition');
    assert.equal(regs(db).length, 0);
    assert.equal(s.calls.length, 0);
  });
}
