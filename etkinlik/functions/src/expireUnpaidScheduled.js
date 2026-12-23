import { onSchedule } from 'firebase-functions/v2/scheduler';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { expireUnpaid } from './expireUnpaid.js';

// Thin wrapper (not unit-tested).
export const expireUnpaidRegistrations = onSchedule('every 30 minutes', async () => {
  if (!getApps().length) initializeApp();
  await expireUnpaid({ db: getFirestore(), now: Date.now });
});
