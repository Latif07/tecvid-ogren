// Firebase initialisation and data access for the public pages.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {
  getFirestore, connectFirestoreEmulator, collection, query, where, getDocs, doc, getDoc,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { getAuth, connectAuthEmulator } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {
  getFunctions, connectFunctionsEmulator, httpsCallable,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-functions.js';
import { firebaseConfig } from './config.js';

const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
// Emulator projects need a project id even when config.js still holds placeholders.
const config = isLocal && firebaseConfig.projectId.startsWith('YOUR_')
  ? { ...firebaseConfig, projectId: 'demo-etkinlik' }
  : firebaseConfig;

export const app = initializeApp(config);
export const db = getFirestore(app);
export const auth = getAuth(app);
const functions = getFunctions(app);

if (isLocal) {
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFunctionsEmulator(functions, '127.0.0.1', 5001);
}

const withId = (d) => ({ id: d.id, ...d.data() });
const toMillis = (v) => (v && typeof v.toMillis === 'function' ? v.toMillis() : new Date(v).getTime() || 0);

// Open events, soonest first. Sorted on the client to avoid a composite index.
export async function listOpenEvents() {
  const snap = await getDocs(query(collection(db, 'events'), where('status', '==', 'open')));
  return snap.docs.map(withId).sort((a, b) => toMillis(a.date) - toMillis(b.date));
}

export async function getEvent(id) {
  const snap = await getDoc(doc(db, 'events', id));
  return snap.exists() ? withId(snap) : null;
}

export async function callCreateRegistration(payload) {
  const res = await httpsCallable(functions, 'createRegistration')(payload);
  return res.data;
}

export { toMillis };
