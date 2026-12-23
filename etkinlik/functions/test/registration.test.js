import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcAmount, validateRegistration, MAX_STUDENTS } from '../src/registration.js';

const good = () => ({
  guardian: { name: '  Ayşe Yılmaz ', phone: ' +44 7700 900123 ', email: ' ayse@example.com ' },
  students: [{ name: ' Ali ', age: 7, notes: ' alerji yok ' }],
  method: 'card',
});

test('calcAmount multiplies', () => {
  assert.equal(calcAmount(3, 1500), 4500);
  assert.equal(calcAmount(1, 0), 0);
  assert.equal(MAX_STUDENTS, 10);
});

test('valid input is trimmed', () => {
  const r = validateRegistration(good());
  assert.equal(r.ok, true);
  assert.equal(r.value.guardian.name, 'Ayşe Yılmaz');
  assert.equal(r.value.guardian.phone, '+44 7700 900123');
  assert.equal(r.value.guardian.email, 'ayse@example.com');
  assert.equal(r.value.students[0].name, 'Ali');
  assert.equal(r.value.students[0].notes, 'alerji yok');
  assert.equal(r.value.method, 'card');
});

test('student count bounds', () => {
  const a = good(); a.students = [];
  assert.equal(validateRegistration(a).ok, false);
  const b = good(); b.students = Array.from({ length: 11 }, () => ({ name: 'X', age: 5 }));
  assert.equal(validateRegistration(b).ok, false);
  const c = good(); c.students = Array.from({ length: 10 }, () => ({ name: 'X', age: 5 }));
  assert.equal(validateRegistration(c).ok, true);
});

test('rejects bad guardian fields', () => {
  for (const [k, v] of [['name', ''], ['name', '   '], ['email', 'a@'], ['phone', '07abc123456'], ['phone', '123']]) {
    const x = good(); x.guardian[k] = v;
    const r = validateRegistration(x);
    assert.equal(r.ok, false, `${k}=${v}`);
    assert.equal(typeof r.error, 'string');
  }
});

test('length limits', () => {
  const a = good(); a.guardian.name = 'a'.repeat(201);
  assert.equal(validateRegistration(a).ok, false);
  const b = good(); b.students[0].name = 'a'.repeat(101);
  assert.equal(validateRegistration(b).ok, false);
  const c = good(); c.students[0].notes = 'a'.repeat(501);
  assert.equal(validateRegistration(c).ok, false);
});

test('bad method and ages', () => {
  const m = good(); m.method = 'bitcoin';
  assert.equal(validateRegistration(m).ok, false);
  for (const age of [-1, 121, 7.5, '7', NaN, null, undefined]) {
    const x = good(); x.students[0].age = age;
    assert.equal(validateRegistration(x).ok, false, String(age));
  }
  const z = good(); z.students[0].age = 0;
  assert.equal(validateRegistration(z).ok, true);
});

test('never throws on garbage', () => {
  for (const g of [null, undefined, 5, 'x', [], {}, { guardian: null }, { guardian: {}, students: 'a' },
    { guardian: { name: 'a', phone: '1234567', email: 'a@b.c' }, students: [null], method: 'cash' }]) {
    const r = validateRegistration(g);
    assert.equal(r.ok, false);
    assert.equal(typeof r.error, 'string');
  }
});

test('length limits are inclusive at the boundary', () => {
  const a = good(); a.guardian.name = 'a'.repeat(100);
  assert.equal(validateRegistration(a).ok, true);
  const b = good(); b.guardian.name = 'a'.repeat(101);
  assert.equal(validateRegistration(b).ok, false);
  const c = good(); c.students[0].name = 'a'.repeat(100);
  assert.equal(validateRegistration(c).ok, true);
  const d = good(); d.students[0].notes = 'a'.repeat(500);
  assert.equal(validateRegistration(d).ok, true);
  const e = good(); e.students[0].notes = 'a'.repeat(501);
  assert.equal(validateRegistration(e).ok, false);
  const f = good(); f.students[0].name = '  ' + 'a'.repeat(100) + '  ';
  const r = validateRegistration(f);
  assert.equal(r.ok, true);
  assert.equal(r.value.students[0].name.length, 100);
});
