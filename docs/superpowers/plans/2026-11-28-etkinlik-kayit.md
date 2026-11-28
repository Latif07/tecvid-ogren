# Etkinlik Kayıt Uygulaması Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Camii etkinlikleri için kayıt alan, ücreti Stripe (kart) veya nakit ile tahsil eden, adminin etkinlik ve kayıtları yönettiği web uygulaması.

**Architecture:** `etkinlik/` altında Firebase projesi: statik web (Hosting, saf JS ES modülleri, derleme yok), Firestore, Auth (yalnız admin) ve Cloud Functions (Node 20, ESM). Kayıt oluşturma ve tutar hesabı sunucuda (callable function); kart ödemesi Stripe Checkout (hosted), sonuç webhook ile işlenir.

**Tech Stack:** Firebase Hosting/Firestore/Auth/Functions v2, `stripe` npm paketi, Firebase JS SDK 10.x (CDN, ES module), `node:test`, `@firebase/rules-unit-testing`.

**Spec:** `docs/superpowers/specs/2026-11-28-etkinlik-kayit-design.md`

## Global Constraints

- Kod, değişken, dosya adı ve yorumlar İngilizce; kullanıcıya görünen metin Türkçe (repo `CLAUDE.md`).
- Para birimi GBP; tutarlar Firestore'da ve kodda **pence (tam sayı)**.
- Tutar yalnız sunucuda hesaplanır: `amount = studentCount * event.pricePerStudent`.
- Kart bilgisi hiçbir yerde saklanmaz/görülmez (Stripe Checkout hosted).
- Gizli anahtarlar (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`) repoya yazılmaz; `firebase functions:secrets:set` ile verilir.
- `registrations` koleksiyonunu yalnız admin okur/günceller; istemci doğrudan yazamaz.
- Yeni uygulama `www/` ve tecvid dosyalarına dokunmaz.

## Review Focus

- Sıfır öğrenci / `MAX_STUDENTS = 10`'dan fazla öğrenci → reddedilir (Task 2).
- Kapalı etkinliğe kayıt, ve kapasite dolu etkinliğe kayıt (iki eşzamanlı istek, tek yer) → biri reddedilir (Task 3).
- İstemci sahte `amount` gönderirse yok sayılır (Task 3).
- Webhook aynı olayı iki kez gönderirse kayıt bozulmaz (idempotent); imzası geçersiz istek 400 (Task 4).
- `pricePerStudent = 0` etkinlik: Stripe'a gitmeden `paid` olarak kaydolur (Task 3).
- Çok uzun/boş isim, geçersiz e-posta/telefon → okunur Türkçe hata (Task 2, 5).
- CSV'de virgül, tırnak ve `=` ile başlayan hücre (formül enjeksiyonu) kaçırılır (Task 6).

---

### Task 1: Firebase iskeleti, kurallar ve kurulum notları

**Files:**
- Create: `etkinlik/firebase.json`, `etkinlik/firestore.rules`, `etkinlik/firestore.indexes.json`, `etkinlik/.gitignore`, `etkinlik/README.md`
- Create: `etkinlik/functions/package.json` (`"type": "module"`, engines node 20, deps `firebase-admin`, `firebase-functions`, `stripe`; script `test`: `node --test`)
- Create: `etkinlik/functions/scripts/set-admin.js` (`node set-admin.js <email>` → custom claim `admin: true`)
- Test: `etkinlik/functions/test/rules.test.js`

**Interfaces:**
- Produces: koleksiyonlar `events/{id}`, `registrations/{id}`; admin = `request.auth.token.admin == true`.

- [ ] **Step 1: `rules.test.js` yaz.** Emülatörde: anonim `events` okur ✓, anonim `events` yazar ✗, anonim `registrations` okur/yazar ✗, admin claim'li kullanıcı `events` yazar ✓ ve `registrations` okur/günceller ✓.
- [ ] **Step 2: Çalıştır, kırmızı gör:** `cd etkinlik && npx firebase emulators:exec --only firestore "npm --prefix functions test"` → kural dosyası yok, FAIL.
- [ ] **Step 3: `firestore.rules` yaz** (yukarıdaki matris). `firebase.json`: hosting `public`, functions `functions`, firestore rules/indexes, emülatör portları. `README.md`: Firebase proje + Blaze planı, `firebase functions:secrets:set STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET`, webhook URL'sini Stripe paneline ekleme, `set-admin.js` kullanımı, test kartı `4242 4242 4242 4242`.
- [ ] **Step 4: Testi tekrar çalıştır → PASS.** (Ortamda Java/emülatör yoksa bunu raporda belirt, kuralları elle gözden geçir.)
- [ ] **Step 5: Commit** `feat(etkinlik): firebase iskeleti ve firestore kuralları`

### Task 2: Kayıt doğrulama ve tutar hesabı (saf mantık)

**Files:**
- Create: `etkinlik/functions/src/registration.js`
- Test: `etkinlik/functions/test/registration.test.js`

**Interfaces:**
- Produces: `MAX_STUDENTS = 10`; `calcAmount(studentCount: number, pricePerStudent: number): number`; `validateRegistration(input): { ok: true, value: Registration } | { ok: false, error: string }` — `input = { guardian: {name, phone, email}, students: [{name, age, notes?}], method: 'card'|'cash' }`; hata metni Türkçe. `value` kırpılmış alanlar içerir.

- [ ] **Step 1: Testleri yaz:** `calcAmount(3, 1500) === 4500`; 0 öğrenci → `ok:false`; 11 öğrenci → `ok:false`; boş veli adı, `"a@"` e-posta, telefonda harf → `ok:false`; 201 karakterlik isim → `ok:false`; method `'bitcoin'` → `ok:false`; geçerli girdi → `ok:true` ve alanlar `trim` edilmiş; `age` 0–120 tam sayı dışı → `ok:false`.
- [ ] **Step 2: Çalıştır:** `npm --prefix etkinlik/functions test` → FAIL.
- [ ] **Step 3: Uygula** (`registration.js`); isim ≤100, notes ≤500 karakter.
- [ ] **Step 4: Çalıştır → PASS.**
- [ ] **Step 5: Commit** `feat(etkinlik): kayıt doğrulama ve tutar hesabı`

### Task 3: `createRegistration` callable

**Files:**
- Create: `etkinlik/functions/src/createRegistration.js`, `etkinlik/functions/index.js` (export)
- Test: `etkinlik/functions/test/createRegistration.test.js`

**Interfaces:**
- Consumes: Task 2 `validateRegistration`, `calcAmount`.
- Produces: `handleCreateRegistration({ db, stripe, now }, { eventId, ...input }, baseUrl): Promise<{ registrationId: string, checkoutUrl?: string }>` (bağımlılıklar enjekte → test edilebilir); `onCall` sarmalayıcısı `createRegistration`. Firestore `registrations` alanları: `eventId, guardian, students, studentCount, amount, method, paymentStatus ('unpaid'|'paid'|'refunded'), status ('active'|'cancelled'), stripeSessionId?, createdAt, updatedAt`. Hata: `HttpsError('failed-precondition', Türkçe mesaj)`.

- [ ] **Step 1: Testleri yaz (sahte db/stripe ile):** nakit kayıt → `paymentStatus:'unpaid'`, `checkoutUrl` yok; kart kayıt → Stripe `checkout.sessions.create` bir kez, `mode:'payment'`, `currency:'gbp'`, `quantity=studentCount`, `unit_amount=pricePerStudent`, `metadata.registrationId`, `success_url`/`cancel_url` `baseUrl`'e göre; girdideki sahte `amount` yok sayılır; kapalı etkinlik → hata; kapasite dolu (aktif kayıtlardaki öğrenci sayısı toplamı + yeni > capacity) → hata; `pricePerStudent=0` → Stripe çağrılmaz, `paymentStatus:'paid'`; var olmayan etkinlik → hata.
- [ ] **Step 2: Çalıştır → FAIL.**
- [ ] **Step 3: Uygula.** Etkinlik okuma + kapasite kontrolü + kayıt yazma **tek Firestore transaction**'ında; Stripe oturumu transaction'dan sonra, `stripeSessionId` güncellenir. Stripe hata verirse kayıt `status:'cancelled'` yapılır.
- [ ] **Step 4: Çalıştır → PASS.**
- [ ] **Step 5: Commit** `feat(etkinlik): createRegistration fonksiyonu`

### Task 4: Stripe webhook ve süresi dolan kayıtlar

**Files:**
- Create: `etkinlik/functions/src/stripeWebhook.js`, `etkinlik/functions/src/expireUnpaid.js`; export `index.js`'e
- Test: `etkinlik/functions/test/stripeWebhook.test.js`

**Interfaces:**
- Consumes: Task 3 alanları (`metadata.registrationId`).
- Produces: `handleStripeEvent({ db }, event): Promise<void>`; `onRequest` sarmalayıcısı `stripeWebhook` (ham gövde + `stripe.webhooks.constructEvent` imza doğrulaması, geçersizse 400); `expireUnpaid({ db, now })` — 30 dk'dan eski, `method:'card'`, `paymentStatus:'unpaid'`, `status:'active'` kayıtları `cancelled` yapar; `onSchedule('every 30 minutes')` sarmalayıcısı.

- [ ] **Step 1: Testleri yaz:** `checkout.session.completed` → kayıt `paid`; aynı olay iki kez → hâlâ `paid`, hata yok; `checkout.session.expired` → `cancelled`; bilinmeyen `registrationId` → hata fırlatmaz (200 dönülür); `expireUnpaid`: 31 dk'lık kart kaydı iptal, 10 dk'lık kart kaydı ve 2 saatlik nakit kaydı dokunulmaz.
- [ ] **Step 2: Çalıştır → FAIL.**
- [ ] **Step 3: Uygula.** Ödenmiş kaydı `expired` olayı geri çevirmez.
- [ ] **Step 4: Çalıştır → PASS.**
- [ ] **Step 5: Commit** `feat(etkinlik): stripe webhook ve süresi dolan kayıt temizliği`

### Task 5: Veli sayfaları (liste, kayıt formu, sonuç)

**Files:**
- Create: `etkinlik/public/index.html`, `etkinlik/public/e.html`, `etkinlik/public/sonuc.html`, `etkinlik/public/css/app.css`
- Create: `etkinlik/public/js/config.js` (Firebase web config yer tutucu + açıklama), `etkinlik/public/js/firebase.js` (SDK başlatma, `listOpenEvents()`, `getEvent(id)`, `callCreateRegistration(payload)`), `etkinlik/public/js/pricing.js` (`formatGbp(pence): string`, `totalPence(count, price): number`), `etkinlik/public/js/register-form.js`
- Test: `etkinlik/public/test/pricing.test.js` (`node --test`)

**Interfaces:**
- Consumes: Task 3 callable `createRegistration` (`{eventId, guardian, students, method}` → `{registrationId, checkoutUrl?}`).
- Produces: `formatGbp(1500) === '£15.00'`; `totalPence(3, 1500) === 4500`.

- [ ] **Step 1: `pricing.test.js` yaz:** `formatGbp(0) === '£0.00'`, `formatGbp(1505) === '£15.05'`, `totalPence(0,1500) === 0`.
- [ ] **Step 2: Çalıştır:** `node --test etkinlik/public/test` → FAIL.
- [ ] **Step 3: `pricing.js` uygula → PASS.**
- [ ] **Step 4: Sayfaları yaz.** `e.html`: veli alanları, "Öğrenci ekle/çıkar" (en az 1, en çok 10), canlı toplam (`totalPence`), "Kartla öde / Nakit öde" seçimi, gönder → kart ise `checkoutUrl`'e yönlendir, nakit ise `sonuc.html?ok=1&cash=1`. Dolu/kapalı etkinlikte form gizlenir, Türkçe bilgi gösterilir. Mobilde rahat (tek sütun, büyük dokunma alanları). Sunucu hatası `HttpsError.message` olarak gösterilir.
- [ ] **Step 5: Tarayıcıda dene** (emülatör: `firebase emulators:start`): etkinlik listele → 2 öğrenciyle nakit kayıt → Firestore'da kaydı gör; kart kaydı → Stripe test sayfası açılır.
- [ ] **Step 6: Commit** `feat(etkinlik): veli sayfaları`

### Task 6: Admin paneli

**Files:**
- Create: `etkinlik/public/admin.html`, `etkinlik/public/js/admin.js`, `etkinlik/public/js/csv.js`
- Test: `etkinlik/public/test/csv.test.js`

**Interfaces:**
- Consumes: Task 1 kuralları (admin claim), Task 3 kayıt alanları.
- Produces: `toCsv(rows: string[][]): string`; `registrationsToRows(regs): string[][]` (başlık satırı + her öğrenci için bir satır: etkinlik, veli adı/telefon/e-posta, öğrenci adı/yaş/not, yöntem, ödeme durumu, tutar £).

- [ ] **Step 1: `csv.test.js` yaz:** `toCsv([['a,b','c"d']]) === '"a,b","c""d"'`; `=SUM(A1)` ile başlayan hücre başına `'` eklenir; boş liste → boş dize.
- [ ] **Step 2: Çalıştır → FAIL; Step 3: `csv.js` uygula → PASS.**
- [ ] **Step 4: `admin.html/js` yaz:** e-posta+şifre girişi; admin claim yoksa "Yetkiniz yok"; etkinlik formu (ad, açıklama, tarih, yer, kişi başı ücret £ girişi → pence'e çevrilir, kapasite, durum aç/kapat); etkinlik seçince kayıt tablosu (arama, ödeme durumu süzgeci); satırdan düzenleme (veli/öğrenci bilgileri, öğrenci sayısı değişirse `amount` yeniden hesaplanır), "Nakit ödendi" işaretle, "İptal et", "İade edildi" işaretle; "CSV indir".
- [ ] **Step 5: Elle dene:** `set-admin.js` ile admin yap, giriş, etkinlik aç, kayıt düzenle, CSV indir ve aç.
- [ ] **Step 6: Commit** `feat(etkinlik): admin paneli`

### Task 7: Uçtan uca doğrulama ve belge

**Files:**
- Modify: `etkinlik/README.md`, `CLAUDE.md` (Yapı bölümüne `etkinlik/` için tek satır)

- [ ] **Step 1: Tam test:** `npm --prefix etkinlik/functions test` ve `node --test etkinlik/public/test` → hepsi PASS.
- [ ] **Step 2: Stripe test modunda uçtan uca:** `stripe listen --forward-to` ile webhook; test kartıyla ödeme → kayıt `paid`; iptal edilen ödeme → 30 dk sonra `cancelled` (veya `expireUnpaid` elle çağrılır).
- [ ] **Step 3: README'ye canlıya alma adımlarını ekle:** `firebase deploy`, canlı Stripe anahtarı, webhook URL'si.
- [ ] **Step 4: Commit ve push** `docs(etkinlik): kurulum ve canlıya alma`
