import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parsePricePence, parseCapacity, validateEdit, summarize, matchesSearch, paidAmount, amountText,
} from '../js/admin-logic.js';

test('parsePricePence', () => {
  assert.equal(parsePricePence('15.00').value, 1500);
  assert.equal(parsePricePence('15').value, 1500);
  assert.equal(parsePricePence('0.3').value, 30);
  assert.equal(parsePricePence('0').value, 0);
  for (const bad of ['-1', '1.234', 'abc', '', '0.29', '1e3']) assert.ok(parsePricePence(bad).error, bad);
});

test('parseCapacity', () => {
  assert.equal(parseCapacity('').value, null);
  assert.equal(parseCapacity('20').value, 20);
  for (const bad of ['0', '-2', '1.5', 'x']) assert.ok(parseCapacity(bad).error, bad);
});

const ok = {
  guardian: { name: 'A', phone: '+44 7700 900', email: 'a@b.co' },
  students: [{ name: 'S', age: 8, notes: '' }],
};
test('validateEdit', () => {
  assert.equal(validateEdit(ok), null);
  assert.ok(validateEdit({ ...ok, students: [] }));
  assert.ok(validateEdit({ ...ok, students: [{ name: 'S', age: 8.5, notes: '' }] }));
  assert.ok(validateEdit({ ...ok, students: [{ name: 'S', age: 8, notes: 'x'.repeat(501) }] }));
  assert.ok(validateEdit({ ...ok, guardian: { ...ok.guardian, email: 'nope' } }));
  assert.ok(validateEdit({ ...ok, students: Array(11).fill(ok.students[0]) }));
});

test('summarize excludes cancelled', () => {
  const s = summarize([
    { status: 'active', studentCount: 2, amount: 3000, paymentStatus: 'paid' },
    { status: 'active', studentCount: 1, amount: 1500, paymentStatus: 'unpaid' },
    { status: 'cancelled', studentCount: 5, amount: 9999, paymentStatus: 'unpaid' },
  ]);
  assert.deepEqual(s, { registrations: 2, students: 3, paid: 3000, unpaid: 1500 });
});

test('summarize counts the received amount when it is recorded', () => {
  const s = summarize([
    { status: 'active', studentCount: 3, amount: 4500, amountPaid: 1500, paymentStatus: 'paid' },
    { status: 'active', studentCount: 1, amount: 1500, amountPaid: 1500, paymentStatus: 'paid' },
    { status: 'active', studentCount: 1, amount: 1500, amountPaid: 0, paymentStatus: 'paid' },
    { status: 'active', studentCount: 1, amount: 2000, paymentStatus: 'paid' },
    { status: 'active', studentCount: 1, amount: 700, paymentStatus: 'unpaid' },
  ]);
  assert.equal(s.paid, 5000);
  assert.equal(s.unpaid, 700);
});

test('paidAmount falls back to the registration amount', () => {
  assert.equal(paidAmount({ amount: 4500, amountPaid: 1500 }), 1500);
  assert.equal(paidAmount({ amount: 4500, amountPaid: 0 }), 0);
  assert.equal(paidAmount({ amount: 4500 }), 4500);
  assert.equal(paidAmount({}), 0);
});

test('amountText shows both figures only when they differ', () => {
  assert.equal(amountText({ amount: 4500, amountPaid: 1500 }), 'ödenen £15.00 / tutar £45.00');
  assert.equal(amountText({ amount: 4500, amountPaid: 4500 }), '£45.00');
  assert.equal(amountText({ amount: 4500 }), '£45.00');
  assert.equal(amountText({ amount: 4500, amountPaid: 0 }), 'ödenen £0.00 / tutar £45.00');
});

test('matchesSearch is Turkish-aware', () => {
  const r = { guardian: { name: 'IŞIK Yılmaz', phone: '0770', email: 'x@y.z' }, students: [{ name: 'İpek' }] };
  assert.ok(matchesSearch(r, 'ışık'));
  assert.ok(matchesSearch(r, 'İPEK'));
  assert.ok(matchesSearch(r, '0770'));
  assert.ok(!matchesSearch(r, 'zzz'));
});
