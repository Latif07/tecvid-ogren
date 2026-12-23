import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatGbp, totalPence } from '../js/pricing.js';

test('formatGbp formats pence as pounds', () => {
  assert.equal(formatGbp(0), '£0.00');
  assert.equal(formatGbp(1505), '£15.05');
  assert.equal(formatGbp(1500), '£15.00');
});

test('totalPence multiplies count by price', () => {
  assert.equal(totalPence(0, 1500), 0);
  assert.equal(totalPence(3, 1500), 4500);
});
