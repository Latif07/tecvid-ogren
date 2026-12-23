// Firestore/Auth access for the admin panel. admin.js is UI only.
import {
  collection, query, where, getDocs, doc, addDoc, setDoc, updateDoc, serverTimestamp, Timestamp,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import {
  signInWithEmailAndPassword, signOut, getIdTokenResult, onAuthStateChanged,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { db, auth } from './firebase.js';
import { toMillis } from './dates.js';

const withId = (d) => ({ id: d.id, ...d.data() });

// Signs in and requires the admin custom claim; otherwise signs out and throws 'not-admin'.
export async function login(email, password) {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  if (!(await isAdmin(cred.user))) {
    await signOut(auth);
    const err = new Error('not-admin');
    err.code = 'not-admin';
    throw err;
  }
  return cred.user;
}

export async function isAdmin(user) {
  const res = await getIdTokenResult(user, true);
  return res.claims.admin === true;
}

export const logout = () => signOut(auth);

// Calls cb(user) or cb(null, reason); a signed-in user without the admin claim is signed out ('not-admin').
export function watchAdmin(cb) {
  return onAuthStateChanged(auth, async (user) => {
    if (!user) { cb(null); return; }
    try {
      if (await isAdmin(user)) { cb(user); return; }
    } catch (err) {
      console.error(err);
      try { await signOut(auth); } catch (e) { console.error(e); }
      cb(null, 'error');
      return;
    }
    try { await signOut(auth); } catch (e) { console.error(e); }
    cb(null, 'not-admin');
  });
}

export async function listEvents() {
  const snap = await getDocs(collection(db, 'events'));
  return snap.docs.map(withId).sort((a, b) => toMillis(b.date) - toMillis(a.date));
}

// data: { title, description, date (Date), location, pricePerStudent, capacity|null, status }
export async function saveEvent(id, data) {
  const payload = { ...data, date: Timestamp.fromDate(data.date), updatedAt: serverTimestamp() };
  if (id) {
    await setDoc(doc(db, 'events', id), payload, { merge: true });
    return id;
  }
  const ref = await addDoc(collection(db, 'events'), { ...payload, createdAt: serverTimestamp() });
  return ref.id;
}

// No orderBy (no composite index needed): sorted newest first on the client.
export async function listRegistrations(eventId) {
  const snap = await getDocs(query(collection(db, 'registrations'), where('eventId', '==', eventId)));
  return snap.docs.map(withId).sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
}

export async function updateRegistration(id, patch) {
  await updateDoc(doc(db, 'registrations', id), { ...patch, updatedAt: serverTimestamp() });
}

export const markCashPaid = (reg) =>
  updateRegistration(reg.id, { paymentStatus: 'paid', amountPaid: reg.amount || 0 });
export const cancelRegistration = (id) => updateRegistration(id, { status: 'cancelled' });
export const markRefunded = (id) => updateRegistration(id, { paymentStatus: 'refunded' });
