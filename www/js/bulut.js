/* Kur'an Yolum — hesap ve bulut eşitleme (Firebase Auth + Firestore)
 * Uygulama internetsiz çalışır; veriler önce telefona yazılır, internet varken
 * kullanıcının hesabına (users/{uid}) eşitlenir. */
import { initializeApp } from './firebase/firebase-app.js';
import {
  initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, onAuthStateChanged,
  createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail,
  GoogleAuthProvider, signInWithCredential, signOut, signInWithPopup, browserPopupRedirectResolver,
  EmailAuthProvider, reauthenticateWithCredential, reauthenticateWithPopup, deleteUser, reload
} from './firebase/firebase-auth.js';
import { getFirestore, doc, getDoc, setDoc, updateDoc, deleteDoc, addDoc, collection, query, where, limit, getDocs, getDocsFromServer, getDocFromServer, serverTimestamp } from './firebase/firebase-firestore.js';
import { FIREBASE_CONFIG } from './firebase-config.js';

const authReady = FIREBASE_CONFIG && FIREBASE_CONFIG.apiKey && !FIREBASE_CONFIG.apiKey.startsWith('BURAYA');
let auth = null, db = null, currentUser = null;
const authListeners = new Set();
const emitAuthChange = () => authListeners.forEach(f => { try { f(currentUser); } catch (e) { console.error(e); } });

if (authReady) {
  const app = initializeApp(FIREBASE_CONFIG);
  auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
  auth.languageCode = window.DIL === 'en' ? 'en' : 'tr';
  db = getFirestore(app);
  onAuthStateChanged(auth, u => { currentUser = u; emitAuthChange(); });
}

const AUTH_ERRORS = {
  'auth/invalid-email': 'E-posta adresi geçersiz.',
  'auth/missing-password': 'Şifre gir.',
  'auth/weak-password': 'Şifre en az 6 karakter olmalı.',
  'auth/email-already-in-use': 'Bu e-posta ile zaten bir hesap var. Giriş yap sekmesini kullan.',
  'auth/invalid-credential': 'E-posta veya şifre hatalı.',
  'auth/wrong-password': 'E-posta veya şifre hatalı.',
  'auth/user-not-found': 'Bu e-posta ile hesap bulunamadı.',
  'auth/too-many-requests': 'Çok fazla deneme yapıldı. Biraz bekleyip tekrar dene.',
  'auth/network-request-failed': 'İnternet bağlantısı yok. Bağlanınca tekrar dene.',
  'auth/requires-recent-login': 'Güvenlik için yeniden onay gerekiyor.',
  'auth/user-mismatch': 'Başka bir Google hesabı seçtin. Bu hesapla giriş yaptığın Google hesabını seç.',
};
const AUTH_ERRORS_EN = {
  'auth/invalid-email': 'The email address is not valid.',
  'auth/missing-password': 'Enter a password.',
  'auth/weak-password': 'The password must be at least 6 characters.',
  'auth/email-already-in-use': 'An account already exists with this email. Use the Sign in tab.',
  'auth/invalid-credential': 'Wrong email or password.',
  'auth/wrong-password': 'Wrong email or password.',
  'auth/user-not-found': 'No account found with this email.',
  'auth/too-many-requests': 'Too many attempts. Wait a little and try again.',
  'auth/network-request-failed': 'No internet connection. Try again when you are online.',
  'auth/requires-recent-login': 'Please confirm again for security.',
  'auth/user-mismatch': 'You chose a different Google account. Choose the one you signed in with.',
};
const EN = window.DIL === 'en';
const normalizeText = (tr, en) => EN ? en : tr;
const turkishError = e => (EN ? AUTH_ERRORS_EN : AUTH_ERRORS)[e && e.code] || (e && e.message) || normalizeText('Bilinmeyen hata', 'Unknown error');
function isReady() { if (!authReady) throw new Error(normalizeText('Hesap sistemi henüz yapılandırılmadı.', 'The account system is not configured yet.')); }

// Google window (web) or native sheet (Android). reauth: confirm the signed-in user again instead of signing in
async function googleAuth(reauth) {
  isReady();
  const Cap = window.Capacitor;
  if (!(Cap && Cap.isNativePlatform && Cap.isNativePlatform())) {
    // Web sürümü (iPhone / tarayıcı): Google açılır penceresi
    try { return (await (reauth ? reauthenticateWithPopup(currentUser, new GoogleAuthProvider(), browserPopupRedirectResolver) : signInWithPopup(auth, new GoogleAuthProvider(), browserPopupRedirectResolver))).user; }
    catch (e) {
      if (/popup-closed|cancelled-popup/.test(e && e.code)) throw new Error(normalizeText('Google girişi iptal edildi.', 'Google sign-in was cancelled.'));
      if (/popup-blocked/.test(e && e.code)) throw new Error(normalizeText('Açılır pencere engellendi. Tarayıcı ayarlarından izin ver ya da e-postayla giriş yap.', 'The pop-up was blocked. Allow pop-ups or sign in with email.'));
      if (/unauthorized-domain/.test(e && e.code)) throw new Error(normalizeText('Google girişi bu adreste henüz açık değil. Şimdilik e-postayla giriş yap.', 'Google sign-in is not enabled on this address yet. Use email for now.'));
      throw new Error(turkishError(e));
    }
  }
  const FA = window.capEklenti('FirebaseAuthentication');
  if (!FA) throw new Error(normalizeText('Google girişi şu an kullanılamıyor.', 'Google sign-in is not available right now.'));
  let sonuc;
  // Önce Android Credential Manager; "[16] Account reauth failed" gibi bir hatada eski Google Sign-In akışıyla bir kez daha denenir
  // (@capacitor-firebase/authentication 7.2+: useCredentialManager seçeneği, varsayılan true)
  try { sonuc = await FA.signInWithGoogle(); }
  catch (e1) {
    if (/cancel/i.test(e1 && e1.message) && !/reauth/i.test(e1 && e1.message)) throw new Error(normalizeText('Google girişi iptal edildi.', 'Google sign-in was cancelled.'));
    try { sonuc = await FA.signInWithGoogle({ useCredentialManager: false }); }
    catch (e) { throw new Error(/cancel/i.test(e && e.message) ? normalizeText('Google girişi iptal edildi.', 'Google sign-in was cancelled.') : normalizeText('Google girişi başarısız: ', 'Google sign-in failed: ') + (e && e.message) + ' (' + (e1 && e1.message) + ')'); }
  }
  const idToken = sonuc && sonuc.credential && sonuc.credential.idToken;
  if (!idToken) throw new Error(normalizeText('Google girişi tamamlanamadı.', 'Google sign-in could not be completed.'));
  const credential = GoogleAuthProvider.credential(idToken);
  try { return (await (reauth ? reauthenticateWithCredential(currentUser, credential) : signInWithCredential(auth, credential))).user; } catch (e) { throw new Error(turkishError(e)); }
}

window.Bulut = {
  hazir: authReady,
  kullanici: () => currentUser,
  dinle(f) { authListeners.add(f); f(currentUser); return () => authListeners.delete(f); },
  async kayit(eposta, sifre) { isReady(); try { return (await createUserWithEmailAndPassword(auth, eposta.trim(), sifre)).user; } catch (e) { throw new Error(turkishError(e)); } },
  async giris(eposta, sifre) { isReady(); try { return (await signInWithEmailAndPassword(auth, eposta.trim(), sifre)).user; } catch (e) { throw new Error(turkishError(e)); } },
  async sifreSifirla(eposta) { isReady(); try { await sendPasswordResetEmail(auth, eposta.trim()); } catch (e) { throw new Error(turkishError(e)); } },
  googleIle: () => googleAuth(false),
  async cikis() {
    if (!auth) return;
    try { const Cap = window.Capacitor; if (Cap && Cap.isNativePlatform && Cap.isNativePlatform()) { const FA = window.capEklenti('FirebaseAuthentication'); if (FA) await FA.signOut(); } } catch (e) { /* yoksay */ }
    await signOut(auth);
  },
  // Profil verisi: ilk profil (p1) users/{uid} belgesinde, diğerleri users/{uid}/profiller/{id} altında
  async indir(pid) {
    if (!currentUser) return null;
    const s = await getDoc(profileDoc(pid));
    return s.exists() ? JSON.parse(s.data().veri || 'null') : null;
  },
  async yukle(veri, pid) {
    if (!currentUser) return;
    const v = { veri: JSON.stringify(veri), guncelleme: serverTimestamp() };
    if (!pid || pid === 'p1') v.eposta = currentUser.email || '';
    await setDoc(profileDoc(pid), v, { merge: true });
  },
  async profilIndir() {
    if (!currentUser) return null;
    const s = await getDoc(doc(db, 'users', currentUser.uid));
    return s.exists() && s.data().profiller ? { liste: JSON.parse(s.data().profiller) } : null;
  },
  async profilYukle(p) {
    if (!currentUser) return;
    await setDoc(doc(db, 'users', currentUser.uid), { profiller: JSON.stringify(p.liste) }, { merge: true });
  },
  async profilSil(pid) {
    if (!currentUser || !pid || pid === 'p1') return;
    await deleteDoc(profileDoc(pid));
  }
};
function profileDoc(pid) { return !pid || pid === 'p1' ? doc(db, 'users', currentUser.uid) : doc(db, 'users', currentUser.uid, 'profiller', pid); }

// ---------------------------------------------------------------- sınıflar (hoca–öğrenci)
// classes/{kod}: { hocaUid, ad, odev?, okuma?: { sayfa, verildi }, yildiz?, olusturma }
// classes/{kod}/ogrenciler/{uid}: { ad, ozet, guncelleme, onay? }  onay false = waiting for the teacher; no field = member
// Only the teacher may list the students; a student reads and writes their own entry only (firestore.rules)
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from({ length: 6 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
function loginRequired() { isReady(); if (!currentUser) throw new Error(normalizeText('Önce giriş yapmalısın.', 'You need to sign in first.')); }
const networkError = e => { const m = String(e && (e.code || e.message) || ''); if (/permission/i.test(m)) return new Error(normalizeText('Bu işlem için izin yok. Sınıf kodunu kontrol et.', 'Permission denied. Check the class code.')); if (/unavailable|network|offline|timeout/i.test(m)) return new Error(normalizeText('İnternet bağlantısı yok.', 'No internet connection.')); return e instanceof Error ? e : new Error(m); };
// A delete waits for the server for ever when the connection drops: give up after 20 s
const withTimeout = (p, ms = 20000) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('network timeout')), ms))]);
// Deletes a query's documents step by step. Recordings (up to 900 KB, downloaded before deleting) go one at a time with a long limit for slow links
async function eraseQuery(source, step = 10) {
  for (;;) {
    const docs = (await withTimeout(getDocsFromServer(query(source, limit(step))), 60000)).docs; if (!docs.length) return;
    await withTimeout(Promise.all(docs.map(d => deleteDoc(d.ref))));
  }
}
const entryDoc = (kod, uid) => doc(db, 'classes', kod, 'ogrenciler', uid);
// Teacher: students' entries and recordings first (the rules look at the class document), then the class itself
async function eraseClass(kod) {
  await eraseQuery(collection(db, 'classes', kod, 'dinletme'), 1);
  await eraseQuery(collection(db, 'classes', kod, 'ogrenciler'));
  await withTimeout(deleteDoc(doc(db, 'classes', kod)));
}
// Student: own recordings, then own entry
async function eraseMembership(kod) {
  await eraseQuery(query(collection(db, 'classes', kod, 'dinletme'), where('ogrUid', '==', currentUser.uid)), 1);
  await withTimeout(deleteDoc(doc(db, 'classes', kod, 'ogrenciler', currentUser.uid)));
}
Object.assign(window.Bulut, {
  // 'password' or 'google': how the user confirms who they are before deleting the account
  hesapTuru: () => currentUser && currentUser.providerData.some(p => p.providerId === 'password') ? 'password' : 'google',
  // False when the account was deleted on another device (this one is signed out then); throws without internet
  async hesapVarMi() {
    if (!currentUser) return false;
    try { await withTimeout(reload(currentUser)); return true; }
    catch (e) { if (!/user-not-found|user-token-expired|user-disabled/.test(e && e.code)) throw e; await this.cikis(); return false; }
  },
  // Confirms the signed-in user again (Firebase asks for this before a deletion)
  async hesapDogrula(password) {
    loginRequired();
    if (this.hesapTuru() !== 'password') { await googleAuth(true); return; }
    try { await reauthenticateWithCredential(currentUser, EmailAuthProvider.credential(currentUser.email, password)); }
    catch (e) { throw new Error(/invalid-credential|wrong-password/.test(e && e.code) ? normalizeText('Şifre hatalı.', 'Wrong password.') : turkishError(e)); }
  },
  // Deletes the account and everything stored for it; call hesapDogrula first. classCodes: classes known on this phone (those in
  // the cloud data are added). An error with .partial = true means some data is already gone
  async hesapSil(classCodes, password) {
    loginRequired();
    const uid = currentUser.uid, userRef = doc(db, 'users', uid); let started = false;
    try {
      const main = await withTimeout(getDocFromServer(userRef)), profiles = (await withTimeout(getDocsFromServer(collection(db, 'users', uid, 'profiller')))).docs;
      const codes = new Set(classCodes || []);
      [main, ...profiles].forEach(d => { try { const v = JSON.parse((d.data() || {}).veri || 'null') || {}; (v.joinedCodes || []).forEach(k => codes.add(k)); (v.siniflar || (v.sinif ? [v.sinif] : [])).forEach(c => c && c.kod && codes.add(c.kod)); } catch (e) { /* unreadable backup: nothing to find in it */ } });
      const own = (await withTimeout(getDocsFromServer(query(collection(db, 'classes'), where('hocaUid', '==', uid))))).docs;
      started = true;
      for (const kod of codes) await eraseMembership(kod);
      for (const c of own) await eraseClass(c.id);
      await eraseQuery(collection(db, 'users', uid, 'profiller'));
      await withTimeout(deleteDoc(userRef));
      try { await withTimeout(deleteUser(currentUser)); }
      catch (e) {   // erasing many recordings can outlast the few minutes Firebase accepts the confirmation for
        if (!(e && e.code === 'auth/requires-recent-login' && this.hesapTuru() === 'password')) throw e;
        await reauthenticateWithCredential(currentUser, EmailAuthProvider.credential(currentUser.email, password)); await withTimeout(deleteUser(currentUser));
      }
    } catch (e) { const x = /^auth\//.test(e && e.code || '') ? new Error(turkishError(e)) : networkError(e); x.partial = started; throw x; }
    try { const FA = window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform() && window.capEklenti('FirebaseAuthentication'); if (FA) await FA.signOut(); } catch (e) { /* the account is already gone */ }
  },
  async sinifOlustur(ad) {
    loginRequired();
    for (let i = 0; i < 5; i++) {
      const kod = newCode(); const ref = doc(db, 'classes', kod);
      try { if ((await getDoc(ref)).exists()) continue; } catch (e) { if (!/permission/i.test(String(e.code))) throw networkError(e); }
      try { await setDoc(ref, { hocaUid: currentUser.uid, ad: String(ad).slice(0, 60), olusturma: serverTimestamp() }); return kod; } catch (e) { throw networkError(e); }
    }
    throw new Error(normalizeText('Sınıf kodu üretilemedi, tekrar dene.', 'Could not create a class code, try again.'));
  },
  async sinifGetir(kod) {
    loginRequired();
    try { const s = await getDoc(doc(db, 'classes', kod)); return s.exists() ? Object.assign({ kod }, s.data()) : null; } catch (e) { throw networkError(e); }
  },
  async siniflarim() {
    loginRequired();
    try { const q = await withTimeout(getDocsFromServer(query(collection(db, 'classes'), where('hocaUid', '==', currentUser.uid)))); /* from the server: offline must be an error, not "no classes" */ return q.docs.map(d => Object.assign({ kod: d.id }, d.data())); } catch (e) { throw networkError(e); }
  },
  async sinifaKatil(kod, ad, ozet) {
    loginRequired();
    const s = await this.sinifGetir(kod); if (!s) throw new Error(normalizeText('Bu kodla bir sınıf bulunamadı.', 'No class found with this code.'));
    const own = { ad: String(ad).slice(0, 60), ozet: ozet || {}, guncelleme: serverTimestamp() };
    try {
      const mine = await this.uyelik(kod);   // another profile of this account may already be in the class
      if (mine) await updateDoc(entryDoc(kod, currentUser.uid), own);
      else await setDoc(entryDoc(kod, currentUser.uid), Object.assign(own, { onay: false }));
      return Object.assign(s, { bekliyor: mine ? mine.onay === false : true });
    } catch (e) { throw networkError(e); }
  },
  // Own entry in a class, or null (never joined, or removed by the teacher)
  async uyelik(kod) {
    loginRequired();
    try { const s = await getDoc(entryDoc(kod, currentUser.uid)); return s.exists() ? s.data() : null; } catch (e) { throw networkError(e); }
  },
  // Update only: a sync must never re-create an entry the teacher removed
  async ozetGonder(kod, ad, ozet) {
    if (!currentUser || !kod) return;
    try { await updateDoc(entryDoc(kod, currentUser.uid), { ad: String(ad).slice(0, 60), ozet, guncelleme: serverTimestamp() }); } catch (e) { /* sonra tekrar denenir */ }
  },
  async ogrenciOnayla(kod, uid) { loginRequired(); try { await updateDoc(entryDoc(kod, uid), { onay: true }); } catch (e) { throw networkError(e); } },
  // Class star total (no names): the teacher publishes it, child profiles see it
  async sinifYildiz(kod, yildiz) { loginRequired(); try { await updateDoc(doc(db, 'classes', kod), { yildiz }); } catch (e) { throw networkError(e); } },
  async siniftanAyril(kod) { loginRequired(); try { await eraseMembership(kod); } catch (e) { throw networkError(e); } },
  async ogrenciler(kod) {
    loginRequired();
    try { const q = await getDocs(collection(db, 'classes', kod, 'ogrenciler')); return q.docs.map(d => Object.assign({ uid: d.id }, d.data(), { guncelleme: d.data().guncelleme ? d.data().guncelleme.toMillis() : null })); } catch (e) { throw networkError(e); }
  },
  async odevVer(kod, odev) { loginRequired(); try { await updateDoc(doc(db, 'classes', kod), { odev: odev || null }); } catch (e) { throw networkError(e); } },
  // Günlük Kur'an okuma ödevi: { sayfa, verildi } ya da null
  async okumaOdevVer(kod, okuma) { loginRequired(); try { await updateDoc(doc(db, 'classes', kod), { okuma: okuma || null }); } catch (e) { throw networkError(e); } },
  async ogrenciCikar(kod, uid) { loginRequired(); try { await deleteDoc(doc(db, 'classes', kod, 'ogrenciler', uid)); } catch (e) { throw networkError(e); } },
  // Ezber dinletme: classes/{kod}/dinletme/{id} = { ogrUid, ad, n, a1, a2, ses (base64), mime, tarih, puan?, not? }
  async dinletGonder(kod, v) {
    loginRequired();
    try { await addDoc(collection(db, 'classes', kod, 'dinletme'), Object.assign({}, v, { ogrUid: currentUser.uid, tarih: Date.now() })); } catch (e) {
      if (/permission/i.test(String(e && e.code))) throw new Error(normalizeText('Gönderilemedi: hocan henüz onaylamamış ya da seni sınıftan çıkarmış olabilir.', 'Not sent: your teacher may not have approved you yet, or has removed you from the class.'));
      throw networkError(e);
    }
  },
  async dinletmelerim(kod) {
    loginRequired();
    try { const q = await getDocs(query(collection(db, 'classes', kod, 'dinletme'), where('ogrUid', '==', currentUser.uid))); return q.docs.map(d => Object.assign({ id: d.id }, d.data())).sort((a, b) => b.tarih - a.tarih); } catch (e) { throw networkError(e); }
  },
  async dinletmeler(kod) {
    loginRequired();
    try { const q = await getDocs(collection(db, 'classes', kod, 'dinletme')); return q.docs.map(d => Object.assign({ id: d.id }, d.data())).sort((a, b) => b.tarih - a.tarih); } catch (e) { throw networkError(e); }
  },
  async dinletmeDegerlendir(kod, id, puan, not) { loginRequired(); try { await updateDoc(doc(db, 'classes', kod, 'dinletme', id), { puan, not: String(not || '').slice(0, 300) }); } catch (e) { throw networkError(e); } },
  async dinletmeSil(kod, id) { loginRequired(); try { await deleteDoc(doc(db, 'classes', kod, 'dinletme', id)); } catch (e) { throw networkError(e); } },
  // A comment for the developer: write only, read in the Firebase console
  async feedbackSend({ text, name, info }) {
    try { await withTimeout(addDoc(collection(db, 'feedback'), { text: String(text).slice(0, 1500), name: String(name || '').slice(0, 60), info: String(info || '').slice(0, 2000), createdAt: serverTimestamp() })); } catch (e) {
      if (/permission/i.test(String(e && e.code))) throw new Error(normalizeText('Şu an gönderilemedi.', 'Could not send right now.'));
      throw networkError(e);
    }
  },
  async sinifSil(kod) { loginRequired(); try { await eraseClass(kod); } catch (e) { throw networkError(e); } }
});
window.dispatchEvent(new Event('bulut-hazir'));
