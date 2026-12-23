// Usage: node set-admin.js <email>
// Grants the custom claim admin=true. Needs GOOGLE_APPLICATION_CREDENTIALS
// (service account) or `gcloud auth application-default login`.
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const email = process.argv[2];
if (!email) {
  console.error('Usage: node set-admin.js <email>');
  process.exit(1);
}
initializeApp();
const auth = getAuth();
const user = await auth.getUserByEmail(email);
await auth.setCustomUserClaims(user.uid, { ...(user.customClaims || {}), admin: true });
console.log(`admin claim set for ${email} (uid ${user.uid}). Sign out and in again to refresh the token.`);
