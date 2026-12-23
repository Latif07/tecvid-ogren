import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sortUpcomingFirst } from '../js/dates.js';

const NOW = Date.parse('2026-12-23T12:00:00Z');
const ev = (id, iso) => ({ id, date: new Date(iso) });
const ids = (list) => list.map((e) => e.id);

test('upcoming events soonest first, then past events most recent first', () => {
  const list = [
    ev('past-old', '2026-01-01T10:00:00Z'), ev('next-year', '2027-06-01T10:00:00Z'),
    ev('past-recent', '2026-12-20T10:00:00Z'), ev('tomorrow', '2026-12-24T10:00:00Z'),
  ];
  assert.deepEqual(ids(sortUpcomingFirst(list, NOW)), ['tomorrow', 'next-year', 'past-recent', 'past-old']);
  assert.equal(list[0].id, 'past-old'); // input is not mutated
});

test('Firestore timestamps are supported; an event starting right now is upcoming; no date goes last', () => {
  const ts = (ms) => ({ toMillis: () => ms });
  const list = [{ id: 'none' }, { id: 'past', date: ts(NOW - 1) }, { id: 'now', date: ts(NOW) }];
  assert.deepEqual(ids(sortUpcomingFirst(list, NOW)), ['now', 'past', 'none']);
});
