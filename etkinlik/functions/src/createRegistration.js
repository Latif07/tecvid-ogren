import { HttpsError } from 'firebase-functions/v2/https';
import * as defaultLogger from 'firebase-functions/logger';
import { validateRegistration, calcAmount } from './registration.js';

// Stripe requires expires_at to be 30 min-24 h after ITS creation time; 35 min leaves
// headroom for the transaction and network latency. Cleanup must use the same value.
export const CHECKOUT_TTL_SECONDS = 2100;
const MIN_CARD_AMOUNT = 30; // Stripe minimum charge in GBP pence

// All dependencies are injected so the logic is unit-testable.
// now: () => epoch milliseconds.
export async function handleCreateRegistration({ db, stripe, now, logger = defaultLogger }, payload, baseUrl) {
  const eventId = payload && payload.eventId;
  if (typeof eventId !== 'string' || !eventId.trim()) {
    throw new HttpsError('invalid-argument', 'Etkinlik belirtilmedi.');
  }
  // A slash would turn the id into a nested Firestore path.
  if (eventId.includes('/')) throw new HttpsError('invalid-argument', 'Etkinlik adresi geçersiz.');
  const v = validateRegistration(payload);
  if (!v.ok) throw new HttpsError('invalid-argument', v.error);
  const { guardian, students, method } = v.value;

  const eventRef = db.collection('events').doc(eventId);
  const regRef = db.collection('registrations').doc();
  const nowMs = now();
  const stamp = new Date(nowMs);

  // Event read, capacity check and registration write share one transaction.
  const event = await db.runTransaction(async (tx) => {
    const evSnap = await tx.get(eventRef);
    if (!evSnap.exists) throw new HttpsError('not-found', 'Etkinlik bulunamadı.');
    const ev = evSnap.data();
    if (ev.status !== 'open') {
      throw new HttpsError('failed-precondition', 'Bu etkinlik için kayıtlar kapalı.');
    }
    if (typeof ev.capacity === 'number') {
      const active = await tx.get(
        db.collection('registrations').where('eventId', '==', eventId).where('status', '==', 'active'));
      const taken = active.docs.reduce((sum, d) => sum + (d.data().studentCount || 0), 0);
      if (taken + students.length > ev.capacity) {
        throw new HttpsError('failed-precondition', 'Etkinlikte yeterli yer kalmadı.');
      }
    }
    const price = ev.pricePerStudent;
    if (!Number.isInteger(price) || price < 0 || typeof ev.title !== 'string' || !ev.title.trim()) {
      throw new HttpsError('failed-precondition', 'Etkinlik ücreti hatalı, lütfen camiyle iletişime geçin.');
    }
    const amount = calcAmount(students.length, price);
    if (amount > 0 && amount < MIN_CARD_AMOUNT) {
      throw new HttpsError('failed-precondition', 'Etkinlik ücreti hatalı, lütfen camiyle iletişime geçin.');
    }
    tx.set(regRef, {
      eventId, guardian, students,
      studentCount: students.length,
      amount, method,
      paymentStatus: amount === 0 ? 'paid' : 'unpaid',
      status: 'active',
      createdAt: stamp, updatedAt: stamp,
    });
    return { title: ev.title, price, amount };
  });

  if (method !== 'card' || event.amount === 0) return { registrationId: regRef.id };

  let session;
  try {
    session = await stripe.checkout.sessions.create({
      mode: 'payment',
      payment_method_types: ['card'], // includes Apple Pay / Google Pay; excludes delayed methods
      line_items: [{
        quantity: students.length,
        price_data: { currency: 'gbp', unit_amount: event.price, product_data: { name: event.title } },
      }],
      metadata: { registrationId: regRef.id },
      client_reference_id: regRef.id,
      success_url: `${baseUrl}/sonuc.html?ok=1`,
      cancel_url: `${baseUrl}/sonuc.html?cancelled=1`,
      expires_at: Math.floor(nowMs / 1000) + CHECKOUT_TTL_SECONDS,
    });
  } catch (err) {
    logger.error('Stripe checkout session creation failed', { registrationId: regRef.id, error: String(err) });
    try {
      await regRef.update({ status: 'cancelled', updatedAt: new Date(now()) });
    } catch (cancelErr) {
      logger.error('Failed to cancel registration after Stripe error', { registrationId: regRef.id, error: String(cancelErr) });
    }
    throw new HttpsError('internal', 'Ödeme sayfası oluşturulamadı, lütfen tekrar deneyin.');
  }
  try {
    await regRef.update({ stripeSessionId: session.id, updatedAt: new Date(now()) });
  } catch (err) {
    // Best-effort: metadata.registrationId already links the session to the registration.
    logger.error('Failed to store stripeSessionId', { registrationId: regRef.id, sessionId: session.id, error: String(err) });
  }
  return { registrationId: regRef.id, checkoutUrl: session.url };
}
