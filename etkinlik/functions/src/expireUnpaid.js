import * as defaultLogger from 'firebase-functions/logger';
import { CHECKOUT_TTL_SECONDS } from './createRegistration.js';

// Cancels card registrations whose Stripe session has certainly expired
// (TTL + 5 min grace). Returns the number cancelled.
export async function expireUnpaid({ db, now = Date.now, logger = defaultLogger }) {
  const cutoff = new Date(now() - (CHECKOUT_TTL_SECONDS + 300) * 1000);
  const stale = await db.collection('registrations')
    .where('status', '==', 'active')
    .where('paymentStatus', '==', 'unpaid')
    .where('method', '==', 'card')
    .where('createdAt', '<', cutoff)
    .get();
  let cancelled = 0;
  for (const doc of stale.docs) {
    // Re-check inside a transaction so a concurrent payment is never overwritten.
    const done = await db.runTransaction(async (tx) => {
      const snap = await tx.get(doc.ref);
      if (!snap.exists) return false;
      const d = snap.data();
      if (d.status !== 'active' || d.paymentStatus !== 'unpaid') return false;
      tx.update(doc.ref, { status: 'cancelled', updatedAt: new Date(now()) });
      return true;
    });
    if (done) cancelled++;
  }
  if (cancelled) logger.info('Cancelled stale unpaid registrations', { count: cancelled });
  return cancelled;
}
