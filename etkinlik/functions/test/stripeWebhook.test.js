import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handleStripeEvent } from '../src/stripeWebhook.js';
import { expireUnpaid } from '../src/expireUnpaid.js';
import { CHECKOUT_TTL_SECONDS } from '../src/createRegistration.js';

// Small in-memory Firestore fake: doc get/update, where() with ==/< filters, transactions.
function makeDb(seed = {}) {
  const data = new Map();
  for (const [k, v] of Object.entries(seed)) data.set(k, structuredClone(v));
  const docRef = (col, id) => ({
    col, id,
    async get() {
      const d = data.get(`${col}/${id}`);
      return { exists: d !== undefined, id, ref: docRef(col, id), data: () => structuredClone(d) };
    },
    async update(patch) { data.set(`${col}/${id}`, { ...data.get(`${col}/${id}`), ...patch }); },
  });
  const query = (col, filters) => ({
    where(f, op, v) { return query(col, [...filters, [f, op, v]]); },
    async get() {
      const docs = [...data.entries()]
        .filter(([k, d]) => k.startsWith(`${col}/`) && filters.every(([f, op, v]) =>
          op === '==' ? d[f] === v : d[f] < v))
        .map(([k]) => ({ id: k.slice(col.length + 1), ref: docRef(col, k.slice(col.length + 1)),
          data: () => structuredClone(data.get(k)) }));
      return { docs, empty: docs.length === 0 };
    },
  });
  let queue = Promise.resolve();
  return {
    data,
    collection: (col) => ({ doc: (id) => docRef(col, id), where: (f, op, v) => query(col, [[f, op, v]]) }),
    runTransaction(fn) {
      const run = queue.then(() => fn({
        get: (ref) => ref.get(),
        update(ref, patch) { data.set(`${ref.col}/${ref.id}`, { ...data.get(`${ref.col}/${ref.id}`), ...patch }); },
      }));
      queue = run.catch(() => {});
      return run;
    },
  };
}

const T0 = new Date('2026-12-01T10:00:00Z');
const reg = (over = {}) => ({
  status: 'active', paymentStatus: 'unpaid', method: 'card', createdAt: T0, updatedAt: T0, ...over });
const evt = (type, id = 'r1', extra = {}) => ({
  type, data: { object: { metadata: { registrationId: id }, payment_status: 'paid', ...extra } } });
const logger = () => { const w = []; return { w, warn: (...a) => w.push(a), error() {}, info() {} }; };
const NOW = Date.parse('2026-12-01T12:00:00Z');

test('completed event marks registration paid', async () => {
  const db = makeDb({ 'registrations/r1': reg() });
  await handleStripeEvent({ db, now: () => NOW, logger: logger() }, evt('checkout.session.completed'));
  const d = db.data.get('registrations/r1');
  assert.equal(d.paymentStatus, 'paid');
  assert.equal(d.status, 'active');
});

test('completed event delivered twice is idempotent', async () => {
  const db = makeDb({ 'registrations/r1': reg() });
  const deps = { db, now: () => NOW, logger: logger() };
  await handleStripeEvent(deps, evt('checkout.session.completed'));
  const first = structuredClone(db.data.get('registrations/r1'));
  await handleStripeEvent(deps, evt('checkout.session.completed'));
  assert.deepEqual(db.data.get('registrations/r1'), first);
});

test('completed with payment_status unpaid is ignored', async () => {
  const db = makeDb({ 'registrations/r1': reg() });
  await handleStripeEvent({ db, now: () => NOW, logger: logger() },
    evt('checkout.session.completed', 'r1', { payment_status: 'unpaid' }));
  assert.equal(db.data.get('registrations/r1').paymentStatus, 'unpaid');
});

test('completed revives a registration cancelled by cleanup and warns', async () => {
  const db = makeDb({ 'registrations/r1': reg({ status: 'cancelled' }) });
  const log = logger();
  await handleStripeEvent({ db, now: () => NOW, logger: log }, evt('checkout.session.completed'));
  const d = db.data.get('registrations/r1');
  assert.equal(d.paymentStatus, 'paid');
  assert.equal(d.status, 'active');
  assert.equal(log.w.length, 1);
});

for (const [name, over] of [
  ['refunded, active', { paymentStatus: 'refunded' }],
  ['refunded, cancelled', { paymentStatus: 'refunded', status: 'cancelled' }],
  ['paid, then cancelled by the admin', { paymentStatus: 'paid', status: 'cancelled' }],
  ['paid, active', { paymentStatus: 'paid' }],
]) {
  test(`redelivered completed event leaves registration unchanged: ${name}`, async () => {
    const before = reg({ amount: 4500, amountPaid: 4500, ...over });
    const db = makeDb({ 'registrations/r1': before });
    const log = logger();
    await handleStripeEvent({ db, now: () => NOW, logger: log },
      evt('checkout.session.completed', 'r1', { amount_total: 4500 }));
    assert.deepEqual(db.data.get('registrations/r1'), before);
    assert.equal(log.w.length, 0);
  });
}

test('completed stores the received amount', async () => {
  const db = makeDb({ 'registrations/r1': reg({ amount: 4500 }) });
  const log = logger();
  await handleStripeEvent({ db, now: () => NOW, logger: log },
    evt('checkout.session.completed', 'r1', { amount_total: 4500 }));
  const d = db.data.get('registrations/r1');
  assert.equal(d.amountPaid, 4500);
  assert.equal(d.paymentStatus, 'paid');
  assert.equal(log.w.length, 0);
});

test('completed with a different amount is still paid, stores what was received and warns', async () => {
  const db = makeDb({ 'registrations/r1': reg({ amount: 4500 }) });
  const log = logger();
  await handleStripeEvent({ db, now: () => NOW, logger: log },
    evt('checkout.session.completed', 'r1', { amount_total: 1500 }));
  const d = db.data.get('registrations/r1');
  assert.equal(d.paymentStatus, 'paid');
  assert.equal(d.amount, 4500);
  assert.equal(d.amountPaid, 1500);
  assert.equal(log.w.length, 1);
  assert.deepEqual(log.w[0][1], { registrationId: 'r1', amount: 4500, amountPaid: 1500 });
});

test('registrationId falls back to client_reference_id', async () => {
  const db = makeDb({ 'registrations/r1': reg() });
  await handleStripeEvent({ db, now: () => NOW, logger: logger() }, {
    type: 'checkout.session.completed',
    data: { object: { client_reference_id: 'r1', payment_status: 'paid' } } });
  assert.equal(db.data.get('registrations/r1').paymentStatus, 'paid');
});

test('expired event cancels unpaid registration', async () => {
  const db = makeDb({ 'registrations/r1': reg() });
  await handleStripeEvent({ db, now: () => NOW, logger: logger() }, evt('checkout.session.expired'));
  assert.equal(db.data.get('registrations/r1').status, 'cancelled');
});

test('expired event never touches a paid registration', async () => {
  const db = makeDb({ 'registrations/r1': reg({ paymentStatus: 'paid' }) });
  await handleStripeEvent({ db, now: () => NOW, logger: logger() }, evt('checkout.session.expired'));
  const d = db.data.get('registrations/r1');
  assert.equal(d.status, 'active');
  assert.equal(d.paymentStatus, 'paid');
});

test('unknown registration id and unknown event type resolve without throwing', async () => {
  const db = makeDb({ 'registrations/r1': reg() });
  const deps = { db, now: () => NOW, logger: logger() };
  await handleStripeEvent(deps, evt('checkout.session.completed', 'nope'));
  await handleStripeEvent(deps, evt('charge.refunded'));
  await handleStripeEvent(deps, { type: 'checkout.session.completed', data: { object: {} } });
  assert.equal(db.data.get('registrations/r1').paymentStatus, 'unpaid');
});

test('expireUnpaid cancels only stale unpaid card registrations', async () => {
  const min = 60 * 1000;
  const ago = (m) => new Date(NOW - m * min);
  assert.equal(CHECKOUT_TTL_SECONDS, 2100);
  const db = makeDb({
    'registrations/stale': reg({ createdAt: ago(41) }),
    'registrations/fresh': reg({ createdAt: ago(39) }),
    'registrations/cash': reg({ createdAt: ago(120), method: 'cash' }),
    'registrations/paid': reg({ createdAt: ago(120), paymentStatus: 'paid' }),
    'registrations/cancelled': reg({ createdAt: ago(120), status: 'cancelled' }),
  });
  const n = await expireUnpaid({ db, now: () => NOW, logger: logger() });
  assert.equal(n, 1);
  assert.equal(db.data.get('registrations/stale').status, 'cancelled');
  for (const id of ['fresh', 'cash', 'paid']) assert.equal(db.data.get(`registrations/${id}`).status, 'active');
  assert.equal(db.data.get('registrations/paid').paymentStatus, 'paid');
});
