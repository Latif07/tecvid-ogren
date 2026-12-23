import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
} from '@firebase/rules-unit-testing';

const skip = process.env.FIRESTORE_EMULATOR_HOST ? false : 'FIRESTORE_EMULATOR_HOST not set';

test('firestore rules', { skip }, async (t) => {
  const [host, port] = process.env.FIRESTORE_EMULATOR_HOST.split(':');
  const env = await initializeTestEnvironment({
    projectId: 'demo-etkinlik',
    firestore: { host, port: Number(port), rules: readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8') },
  });
  t.after(() => env.cleanup());

  const anon = env.unauthenticatedContext().firestore();
  const admin = env.authenticatedContext('admin1', { admin: true }).firestore();
  const user = env.authenticatedContext('user1').firestore();

  await t.test('anonymous can read events', async () => {
    await assertSucceeds(anon.doc('events/e1').get());
  });
  await t.test('anonymous cannot write events', async () => {
    await assertFails(anon.doc('events/e1').set({ title: 'x' }));
  });
  await t.test('non-admin user cannot write events', async () => {
    await assertFails(user.doc('events/e1').set({ title: 'x' }));
  });
  await t.test('anonymous cannot read or write registrations', async () => {
    await assertFails(anon.doc('registrations/r1').get());
    await assertFails(anon.doc('registrations/r1').set({ a: 1 }));
  });
  await t.test('admin can write events', async () => {
    await assertSucceeds(admin.doc('events/e1').set({ title: 'x' }));
  });
  await t.test('admin can read and update registrations', async () => {
    await env.withSecurityRulesDisabled((ctx) => ctx.firestore().doc('registrations/r1').set({ status: 'pending' }));
    await assertSucceeds(admin.doc('registrations/r1').get());
    await assertSucceeds(admin.doc('registrations/r1').update({ status: 'paid' }));
  });
  await t.test('admin cannot create registrations from client', async () => {
    await assertFails(admin.doc('registrations/r2').set({ status: 'pending' }));
  });
});
