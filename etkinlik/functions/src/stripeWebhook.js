import * as defaultLogger from 'firebase-functions/logger';

// Applies a verified Stripe event to the registration it refers to.
// Idempotent: re-delivery leaves the document unchanged. Unknown ids/types are ignored.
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
      // Delayed payment methods are not enabled; anything but 'paid' is ignored.
      if (session.payment_status !== 'paid') return;
      if (reg.paymentStatus === 'paid' && reg.status === 'active') return;
      if (reg.status === 'cancelled') {
        logger.warn('Paid registration was cancelled by cleanup; reviving (capacity may be exceeded)',
          { registrationId: id });
      }
      tx.update(ref, { paymentStatus: 'paid', status: 'active', updatedAt: stamp });
      return;
    }
    // checkout.session.expired
    if (reg.paymentStatus !== 'unpaid' || reg.status === 'cancelled') return;
    tx.update(ref, { status: 'cancelled', updatedAt: stamp });
  });
}
