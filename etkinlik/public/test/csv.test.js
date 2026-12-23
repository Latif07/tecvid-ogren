import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toCsv, registrationsToRows, withBom, PAYMENT_LABELS, METHOD_LABELS } from '../js/csv.js';

test('toCsv quotes commas and doubles quotes', () => {
  assert.equal(toCsv([['a,b', 'c"d']]), '"a,b","c""d"');
});

test('toCsv guards formula injection', () => {
  assert.equal(toCsv([['=SUM(A1)']]), '"\'=SUM(A1)"');
  for (const c of ['+1', '-1', '@x', '\tx', '\rx']) {
    assert.ok(toCsv([[c]]).startsWith('"\''), c);
  }
  assert.equal(toCsv([['safe=1']]), '"safe=1"');
});

test('toCsv keeps newlines inside quotes and joins rows with CRLF', () => {
  assert.equal(toCsv([['a\nb'], ['c']]), '"a\nb"\r\n"c"');
});

test('toCsv of empty list is empty string and has no BOM', () => {
  assert.equal(toCsv([]), '');
  assert.notEqual(toCsv([['a']])[0], '\uFEFF');
});

test('withBom prefixes a UTF-8 BOM', () => {
  assert.equal(withBom('x'), '\uFEFFx');
});

const reg = {
  guardian: { name: 'Ali Veli', phone: '+44 7700', email: 'a@b.co' },
  students: [{ name: 'Ayşe', age: 8, notes: 'fıstık' }, { name: 'Musa', age: 10, notes: '' }],
  method: 'cash', paymentStatus: 'unpaid', status: 'active', amount: 3000, studentCount: 2,
};

test('registrationsToRows: header + one row per student', () => {
  const rows = registrationsToRows([reg], 'Yaz Kampı');
  assert.equal(rows.length, 3);
  const w = rows[0].length;
  assert.ok(rows.every((r) => r.length === w));
  assert.equal(rows[1][0], 'Yaz Kampı');
  assert.ok(rows[1].includes('Ali Veli') && rows[2].includes('Ali Veli'));
  assert.ok(rows[1].includes('Ayşe') && rows[2].includes('Musa'));
  assert.ok(rows[1].includes('£30.00'));
  assert.ok(rows[1].includes(PAYMENT_LABELS.unpaid) && rows[1].includes(METHOD_LABELS.cash));
});

test('registrationsToRows: empty list still has header', () => {
  assert.equal(registrationsToRows([], 'X').length, 1);
});

test('registrationsToRows: amount only on first student row of each registration', () => {
  const mk = (n, amount) => ({ ...reg, amount, students: Array.from({ length: n }, (_, i) => ({ name: `S${i}`, age: 5, notes: '' })) });
  const rows = registrationsToRows([mk(3, 4500), mk(1, 1500)], 'X');
  const col = rows[0].indexOf('Kayıt tutarı');
  assert.ok(col >= 0);
  const cells = rows.slice(1).map((r) => r[col]);
  assert.deepEqual(cells, ['£45.00', '', '', '£15.00']);
  const sum = cells.filter(Boolean).reduce((s, c) => s + Math.round(parseFloat(c.slice(1)) * 100), 0);
  assert.equal(sum, 6000);
});
