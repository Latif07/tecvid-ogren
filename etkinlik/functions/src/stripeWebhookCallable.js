import { onRequest } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import * as logger from 'firebase-functions/logger';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import Stripe from 'stripe';
import { handleStripeEvent } from './stripeWebhook.js';

const stripeKey = defineSecret('STRIPE_SECRET_KEY');
const webhookSecret = defineSecret('STRIPE_WEBHOOK_SECRET');

// Thin wrapper (not unit-tested): verifies the signature, then delegates.
export const stripeWebhook = onRequest({ secrets: [stripeKey, webhookSecret] }, async (req, res) => {
  if (req.method !== 'POST') { res.status(405).send('Method Not Allowed'); return; }
  let event;
  try {
    const stripe = new Stripe(stripeKey.value());
    event = stripe.webhooks.constructEvent(req.rawBody, req.headers['stripe-signature'], webhookSecret.value());
  } catch {
    // Never log the body or the signature.
    logger.warn('Stripe webhook signature verification failed');
    res.status(400).send('Bad Request');
    return;
  }
  try {
    if (!getApps().length) initializeApp();
    await handleStripeEvent({ db: getFirestore(), now: Date.now, logger }, event);
    res.status(200).json({ received: true });
  } catch (err) {
    logger.error('Stripe webhook handling failed', { type: event.type, error: String(err) });
    res.status(500).send('Error'); // Stripe retries
  }
});
