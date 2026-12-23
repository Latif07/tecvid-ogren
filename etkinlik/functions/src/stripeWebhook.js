import * as defaultLogger from 'firebase-functions/logger';

// Applies a verified Stripe event to the registration it refers to.
// Idempotent: only an unpaid registration is ever changed, so a re-delivered event cannot
// undo a later refund or admin cancellation. Unknown ids/types are ignored.
export async function handleStripeEvent({ db, now = Date.now, logger = defaultLogger }, event) {
  const type = event && event.type;
  if (type !== 'checkout.session.completed' && type !== 'checkout.session.expired') return;
  const session = (event.data && event.data.object) || {};
  const id = (session.metadata && session.metadata.registrationId) || session.client_reference_id;
  if (typeof id !== 'string' || !id) return;
  const ref = db.collection('registrations').doc(id);

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) {
      logger.warn('Stripe event for unknown registration', { registrationId: id, type });
      return;
    }
    const reg = snap.data();
    const stamp = new Date(now());
    if (type === 'checkout.session.completed') {
      // Checkout sessions are card only, so 'completed' always arrives paid; anything else is ignored.
      if (session.payment_status !== 'paid') return;
      if (reg.paymentStatus !== 'unpaid') return;
      if (reg.status === 'cancelled') {
        logger.warn('Paid registration was cancelled by cleanup; reviving (capacity may be exceeded)',
          { registrationId: id });
      }
      const received = session.amount_total; // pence
      if (received !== reg.amount) {
        logger.warn('Amount received differs from the registration amount',
          { registrationId: id, amount: reg.amount, amountPaid: received });
      }
      const patch = { paymentStatus: 'paid', status: 'active', updatedAt: stamp };
      if (Number.isInteger(received)) patch.amountPaid = received;
      tx.update(ref, patch);
      return;
    }
    // checkout.session.expired
    if (reg.paymentStatus !== 'unpaid' || reg.status === 'cancelled') return;
    tx.update(ref, { status: 'cancelled', updatedAt: stamp });
  });
}
