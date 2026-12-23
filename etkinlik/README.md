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
5. Firebase konsolu > Proje ayarları > Uygulamalarınız > Web uygulaması > SDK kurulumu bölümündeki yapılandırmayı `public/js/config.js` içine kopyalayın (bu değerler herkese açık tanımlayıcıdır, gizli değildir).
6. `cd functions && npm install`, sonra `firebase deploy`. Bu komut Firestore dizinini de yayınlar (yalnız onu göndermek için `firebase deploy --only firestore:indexes`). Zamanlanmış temizlik bu dizine ihtiyaç duyar; dizinin oluşması birkaç dakika sürebilir.
7. Stripe panelinde Webhooks bölümüne dağıtımdan sonra çıkan `stripeWebhook` fonksiyonunun URL'sini ekleyin. Abone olunacak olaylar: `checkout.session.completed` VE `checkout.session.expired`. İmza sırrını `STRIPE_WEBHOOK_SECRET` olarak verin (adım 4).

Süreler: Stripe ödeme oturumu 35 dakika sonra sona erer; zamanlanmış temizlik ödenmemiş kartlı kaydı 40 dakika sonra iptal eder (Stripe en az 30 dakika şart koşar; 5 dakikalık pay, geç gelen ödemenin iptal edilmemesi içindir).

## Canlıya alma

- Stripe panelinde canlı moda geçin; `firebase functions:secrets:set STRIPE_SECRET_KEY` ve `STRIPE_WEBHOOK_SECRET` komutlarını canlı değerlerle yeniden çalıştırın (canlı moda ayrı webhook uç noktası eklenir, imza sırrı onun sırrıdır), sonra `firebase deploy --only functions`.
- Yönlendirme adresi (ödeme sonrası dönüş) şöyle bulunur: istek `Origin`'i izin verilen adresle eşleşirse o kullanılır; izin verilen adres `APP_BASE_URL` ortam değişkeni, yoksa `https://<proje-id>.web.app`'tir. Özel alan adı kullanıyorsanız `functions/.env` içine `APP_BASE_URL=https://alanadi.org` yazıp yeniden dağıtın.

## Canlıya almadan önce elle test listesi

Stripe TEST anahtarları ile (webhook için `stripe listen --forward-to <url>` ya da panelden uç nokta):

1. Kartlı kayıt: `4242 4242 4242 4242`, gelecek tarih, herhangi CVC. Beklenen: `sonuc.html` başarı mesajı; Firestore'da kayıt `paid`; admin panelinde "Ödendi".
2. Reddedilen kart `4000 0000 0000 0002`: ödeme hata verir, kayıt ödenmiş görünmez.
3. Vazgeçilen ödeme: Stripe sayfasında geri/iptal; `sonuc.html?cancelled=1` görünür. Kayıt yaklaşık 40 dakika sonra otomatik `cancelled` olur (ya da `expired` webhook olayıyla).
4. Nakit kayıt: admin panelinde "Nakit ödendi" işaretlenir, durum `paid` olur.
5. Kapasite dolu: son yer alındıktan sonra yeni kayıt okunur bir "kontenjan dolu" mesajı verir.
6. Kapalı etkinlik: kayıt reddedilir, mesaj gösterilir.
7. İade: Stripe panelinde yapılır; sonra admin panelinde "İade edildi" işaretlenir.
8. CSV indirme: Excel'de açın; Türkçe karakterler (ş, ğ, İ) doğru görünmeli.
9. Admin olmayan hesap: panele girince kayıtları göremez.
10. Telefonda herkese açık sayfaları (`index.html`, `e.html`, `sonuc.html`) deneyin.

## Bilinen sınırlamalar

- Onay e-postası yok.
- İadeler elle, Stripe panelinden yapılır.
- Herkese açık fonksiyonda hız sınırı / App Check yok.
- Firebase web SDK'sı Google'ın CDN'inden (gstatic) yüklenir.
- Nakit kayıtlar için bile fonksiyonların Stripe sırrı tanımlı olmalıdır.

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
