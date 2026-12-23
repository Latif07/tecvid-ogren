import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Guards the composite index required by expireUnpaid's query
// (3 equality filters + createdAt range; the range field must be last).
test('firestore.indexes.json has the expireUnpaid composite index', () => {
  const cfg = JSON.parse(readFileSync(new URL('../../firestore.indexes.json', import.meta.url), 'utf8'));
  assert.ok(Array.isArray(cfg.fieldOverrides));
  const idx = cfg.indexes.find((i) => i.collectionGroup === 'registrations' &&
    i.fields.map((f) => f.fieldPath).join() === 'status,paymentStatus,method,createdAt');
  assert.ok(idx, 'composite index missing');
  assert.equal(idx.queryScope, 'COLLECTION');
  assert.ok(idx.fields.every((f) => f.order === 'ASCENDING'));
});
