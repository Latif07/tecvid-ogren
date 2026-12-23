# Etkinlik Kayıt

Cami etkinlikleri için kayıt uygulaması (Firebase Hosting, Firestore, Auth, Functions + Stripe Checkout).

## Kurulum

1. Firebase konsolunda yeni bir proje oluşturun; **Blaze** planına geçin (Cloud Functions için gerekli).
2. Authentication'da e-posta/şifre girişini açın, admin kullanıcıyı ekleyin.
3. `firebase-tools`'u global kurun (`npm i -g firebase-tools`) ya da `functions/` içinden `npx firebase` kullanın (aşağıdaki `firebase` komutları için geçerli). Ardından `firebase login` ve `firebase use <proje-id>`.
4. Gizli anahtarlar (repoya yazılmaz):
   ```
   firebase functions:secrets:set STRIPE_SECRET_KEY
   firebase functions:secrets:set STRIPE_WEBHOOK_SECRET
   ```
5. `cd functions && npm install`, sonra `firebase deploy`.
6. Stripe panelinde Webhooks bölümüne dağıtımdan sonra çıkan webhook fonksiyonunun URL'sini ekleyin (olay: `checkout.session.completed`); imza sırrını `STRIPE_WEBHOOK_SECRET` olarak verin.

## Admin yetkisi

```
cd functions
GOOGLE_APPLICATION_CREDENTIALS=anahtar.json node scripts/set-admin.js admin@ornek.com
```
Kullanıcı çıkış yapıp tekrar girmelidir.

## Test

Emülatör için Java gerekir (yerel `firebase-tools` v13 ile Java 11+ yeterlidir; `npx firebase-tools` en son sürümü çeker ve Java 25 ister, kullanmayın).

```
npm --prefix functions install
npm --prefix functions run test:emu
```
Emülatör olmadan `npm --prefix functions test` kural testlerini atlar. Stripe test kartı: `4242 4242 4242 4242` (herhangi bir gelecek tarih ve CVC).
