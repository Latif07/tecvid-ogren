// In-memory stand-in for the three Firebase modules bulut.js imports. Served instead of www/js/firebase/* so no test
// ever reaches a real service. State lives in the page: window.__fb = { docs, user, fail, calls, accounts }.
const APP = `export const initializeApp = cfg => ({ cfg });`;

const AUTH = `
const F = window.__fb || (window.__fb = {});
F.docs = F.docs || {}; F.calls = F.calls || []; F.fail = F.fail || {}; F.accounts = F.accounts || {};
F.listeners = [];
const err = code => Object.assign(new Error('Firebase: ' + code), { code });
export const __fail = name => { F.calls.push(name); const f = F.fail[name]; if (f) { if (f.once) delete F.fail[name]; throw err(f.code || f); } };
const persist = () => { try { sessionStorage.setItem('fb.user', JSON.stringify(F.user || null)); } catch (e) { } };
const emit = () => { persist(); F.listeners.forEach(l => l(F.user || null)); };
const mk = (email, provider) => ({ uid: 'uid-' + email.replace(/\\W/g, ''), email, displayName: provider === 'google.com' ? 'Test User' : null, photoURL: null, providerData: [{ providerId: provider }] });
F.signIn = (email, provider = 'password') => { F.user = mk(email, provider); emit(); return F.user; };
F.signOut = () => { F.user = null; emit(); };
export const indexedDBLocalPersistence = {}, browserLocalPersistence = {}, browserPopupRedirectResolver = {};
export const initializeAuth = () => ({});
export const onAuthStateChanged = (auth, cb) => {
  F.listeners.push(cb);
  if (F.user === undefined) { try { F.user = JSON.parse(sessionStorage.getItem('fb.user') || 'null'); } catch (e) { F.user = null; } }
  if (F.user === null && F.startUser) F.user = mk(F.startUser, F.startProvider || 'password');
  queueMicrotask(() => cb(F.user || null));
};
export const createUserWithEmailAndPassword = async (a, email, pass) => { __fail('createUser'); if (F.accounts[email]) throw err('auth/email-already-in-use'); if (pass.length < 6) throw err('auth/weak-password'); F.accounts[email] = pass; return { user: F.signIn(email) }; };
export const signInWithEmailAndPassword = async (a, email, pass) => { __fail('signIn'); if (F.accounts[email] !== pass) throw err('auth/invalid-credential'); return { user: F.signIn(email) }; };
export const sendPasswordResetEmail = async (a, email) => { __fail('reset'); F.resetSent = email; };
export class GoogleAuthProvider { static credential(t) { return { token: t }; } }
export const signInWithPopup = async () => { __fail('popup'); return { user: F.signIn('google@test.dev', 'google.com') }; };
export const reauthenticateWithPopup = async user => { __fail('reauthPopup'); return { user }; };
export const signInWithCredential = async () => { __fail('credential'); return { user: F.signIn('google@test.dev', 'google.com') }; };
export const signOut = async () => { __fail('signOut'); F.signOut(); };
export const EmailAuthProvider = { credential: (email, password) => ({ email, password }) };
export const reauthenticateWithCredential = async (user, c) => { __fail('reauth'); if (c && c.password !== undefined && F.accounts[c.email] !== c.password) throw err('auth/wrong-password'); return { user }; };
export const deleteUser = async user => { __fail('deleteUser'); delete F.accounts[user.email]; F.deletedUser = user.email; F.signOut(); };
export const reload = async () => { __fail('reload'); };
`;

const STORE = `
import { __fail } from './firebase-auth.js';
const F = window.__fb;
const clone = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
const save = () => { try { sessionStorage.setItem('fb.docs', JSON.stringify(F.docs)); } catch (e) { } };
if (!Object.keys(F.docs).length) { try { F.docs = JSON.parse(sessionStorage.getItem('fb.docs') || '{}'); } catch (e) { } }
const ref = (path) => ({ path, id: path.split('/').pop() });
export const getFirestore = () => ({});
export const doc = (db, ...seg) => ref(seg.join('/'));
export const collection = (db, ...seg) => ({ col: seg.join('/'), filters: [], max: 0 });
export const where = (field, op, value) => ({ where: [field, value] });
export const limit = n => ({ limit: n });
export const query = (c, ...cons) => { const q = { col: c.col, filters: [...c.filters], max: c.max }; cons.forEach(x => { if (x.where) q.filters.push(x.where); if (x.limit) q.max = x.limit; }); return q; };
const stamp = v => v && v.__ts ? { toMillis: () => v.__ts } : v;
const revive = d => d && Object.fromEntries(Object.entries(d).map(([k, v]) => [k, stamp(v)]));
const snap = path => ({ id: path.split('/').pop(), ref: ref(path), exists: () => path in F.docs, data: () => revive(clone(F.docs[path])) });
const list = q => {
  let out = Object.keys(F.docs).filter(p => p.startsWith(q.col + '/') && p.slice(q.col.length + 1).indexOf('/') < 0 && q.filters.every(([f, v]) => F.docs[p][f] === v));
  if (q.max) out = out.slice(0, q.max);
  return { docs: out.map(snap) };
};
export const serverTimestamp = () => ({ __ts: Date.now() });
export const getDoc = async r => { __fail('getDoc'); return snap(r.path); };
export const getDocFromServer = async r => { __fail('getDocFromServer'); return snap(r.path); };
export const getDocs = async q => { __fail('getDocs'); return list(q); };
export const getDocsFromServer = async q => { __fail('getDocsFromServer'); return list(q); };
export const setDoc = async (r, data, opt) => { __fail('setDoc'); F.docs[r.path] = Object.assign({}, opt && opt.merge ? F.docs[r.path] : {}, clone(data)); save(); };
export const updateDoc = async (r, data) => { __fail('updateDoc'); if (!(r.path in F.docs)) throw Object.assign(new Error('not-found'), { code: 'not-found' }); Object.assign(F.docs[r.path], clone(data)); save(); };
export const deleteDoc = async r => { __fail('deleteDoc'); delete F.docs[r.path]; save(); };
export const addDoc = async (c, data) => { __fail('addDoc'); const id = 'd' + (F.seq = (F.seq || 0) + 1) + Date.now().toString(36); F.docs[c.col + '/' + id] = clone(data); save(); return ref(c.col + '/' + id); };
`;

const js = body => route => route.fulfill({ contentType: 'text/javascript', body });
const routes = [['**/js/firebase/firebase-app.js', js(APP)], ['**/js/firebase/firebase-auth.js', js(AUTH)], ['**/js/firebase/firebase-firestore.js', js(STORE)]];

// init script: preset the fake before bulut.js loads. arg: { docs, startUser, startProvider, accounts, fail }
const preset = a => { window.__fb = Object.assign({ docs: {}, accounts: {}, fail: {} }, a || {}); if (!sessionStorage.getItem('fb.user')) window.__fb.user = undefined; };

// loads bulut.js (normally delayed 4 s) and waits until it is ready
async function loadCloud(page) {
  await page.evaluate(() => window.bulutYukle());
  await page.waitForFunction(() => window.Bulut && window.__fb.listeners && window.__fb.listeners.length >= 1);
  await page.waitForTimeout(100);
}

module.exports = { routes, preset, loadCloud };
