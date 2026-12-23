import { HttpsError } from 'firebase-functions/v2/https';
import { validateRegistration, calcAmount } from './registration.js';

const CHECKOUT_TTL_SECONDS = 1800; // keep in sync with the stale-registration cleanup

// All dependencies are injected so the logic is unit-testable.
// now: () => epoch milliseconds.
export async function handleCreateRegistration({ db, stripe, now }, payload, baseUrl) {
  const eventId = payload && payload.eventId;
  if (typeof eventId !== 'string' || !eventId.trim()) {
    throw new HttpsError('invalid-argument', 'Etkinlik belirtilmedi.');
  }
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
    const amount = calcAmount(students.length, price);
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
    await regRef.update({ status: 'cancelled', updatedAt: new Date(now()) });
    throw new HttpsError('internal', 'Ödeme sayfası oluşturulamadı, lütfen tekrar deneyin.');
  }
  await regRef.update({ stripeSessionId: session.id, updatedAt: new Date(now()) });
  return { registrationId: regRef.id, checkoutUrl: session.url };
}
