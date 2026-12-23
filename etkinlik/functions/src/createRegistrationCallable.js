import { onCall } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import Stripe from 'stripe';
import { handleCreateRegistration } from './createRegistration.js';

const stripeKey = defineSecret('STRIPE_SECRET_KEY');

function allowedOrigins() {
  const project = process.env.GCLOUD_PROJECT;
  const base = process.env.APP_BASE_URL || (project ? `https://${project}.web.app` : '');
  return base ? [base.replace(/\/$/, '')] : [];
}

// Thin wrapper (not unit-tested): wires real Firestore/Stripe into the handler.
export const createRegistration = onCall({ secrets: [stripeKey] }, async (request) => {
  if (!getApps().length) initializeApp();
  const allowed = allowedOrigins();
  const origin = request.rawRequest.get('origin');
  // Redirect URLs never come from an arbitrary client origin.
  const baseUrl = allowed.includes(origin) ? origin : allowed[0];
  return handleCreateRegistration(
    { db: getFirestore(), stripe: new Stripe(stripeKey.value()), now: Date.now },
    request.data, baseUrl);
});
