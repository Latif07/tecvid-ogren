# Etkinlik Kayıt

Cami etkinlikleri için kayıt uygulaması (Firebase Hosting, Firestore, Auth, Functions + Stripe Checkout).

## Kurulum

1. Firebase konsolunda yeni bir proje oluşturun; **Blaze** planına geçin (Cloud Functions için gerekli).
2. Authentication'da e-posta/şifre girişini açın, admin kullanıcıyı ekleyin.
3. **Dağıtımdan önce** Firestore veritabanını konsoldan `europe-west2` (Londra) konumunda oluşturun. Konum sonradan **değiştirilemez**; veriler çocukların adlarını ve alerji notlarını içerir.
4. `firebase-tools`'u global kurun (`npm i -g firebase-tools`) ya da `functions/` içinden `npx firebase` kullanın (aşağıdaki `firebase` komutları için geçerli). Ardından `firebase login` ve `firebase use <proje-id>`.
5. Gizli anahtarlar (repoya yazılmaz):
   ```
   firebase functions:secrets:set STRIPE_SECRET_KEY
   firebase functions:secrets:set STRIPE_WEBHOOK_SECRET
   ```
   `STRIPE_WEBHOOK_SECRET` için şimdilik `gecici` gibi geçici bir değer girin: dağıtım bu sırrın tanımlı olmasını ister, gerçek değer ise ancak dağıtımdan sonra, webhook uç noktası oluşturulunca belli olur (adım 8).
6. Firebase konsolu > Proje ayarları > Uygulamalarınız > Web uygulaması > SDK kurulumu bölümündeki yapılandırmayı `public/js/config.js` içine kopyalayın (bu değerler herkese açık tanımlayıcıdır, gizli değildir).
7. `cd functions && npm install`, sonra `firebase deploy`. Bu komut Firestore dizinini de yayınlar (yalnız onu göndermek için `firebase deploy --only firestore:indexes`). Zamanlanmış temizlik bu dizine ihtiyaç duyar; dizinin oluşması birkaç dakika sürebilir.
8. Webhook'u bağlayın:
   1. Stripe panelinde Webhooks bölümüne dağıtımdan sonra çıkan `stripeWebhook` fonksiyonunun URL'sini ekleyin. Abone olunacak olaylar: `checkout.session.completed` VE `checkout.session.expired`.
   2. Uç noktanın gerçek imza sırrını (`whsec_…`) verin: `firebase functions:secrets:set STRIPE_WEBHOOK_SECRET`
   3. Fonksiyonları yeniden dağıtın: `firebase deploy --only functions`
   4. Bir test ödemesi yapıp Stripe'ın webhook teslim günlüğünde **HTTP 200** görün.

   > **Uyarı:** Bu adım yapılmazsa her webhook 400 döner: veliler öder, hiçbir kayıt `paid` olmaz ve temizlik kaydı yaklaşık 40 dakika sonra iptal eder.

Sayfa adresleri: etkinlik listesi `/`, veliye gönderilecek kayıt bağlantısı `/e?id=<etkinlikId>`, yönetim paneli `/admin`, ödeme sonucu `/sonuc`. `.html` ile biten adresler de çalışır (bunlara yönlendirilir).

Bölge: Cloud Functions varsayılan `us-central1` bölgesinde çalışır; bedeli biraz daha yüksek gecikme ve verinin fonksiyonda Birleşik Krallık dışında işlenmesidir. Taşımak için `functions` içinde `setGlobalOptions({ region })` ve `public/js/firebase.js` içinde `getFunctions(app, region)` birlikte değiştirilir (webhook URL'si de değişir).

Gizlilik: Çocuk verisi toplayan bir Birleşik Krallık camisinin büyük olasılıkla bir gizlilik bildirimine/onay metnine ihtiyacı vardır; bu uygulama böyle bir metin içermez.

Süreler: Stripe ödeme oturumu 35 dakika sonra sona erer; zamanlanmış temizlik ödenmemiş kartlı kaydı 40 dakika sonra iptal eder (Stripe en az 30 dakika şart koşar; 5 dakikalık pay, geç gelen ödemenin iptal edilmemesi içindir).

## Canlıya alma

- Stripe panelinde canlı moda geçin ve canlı anahtarı verin: `firebase functions:secrets:set STRIPE_SECRET_KEY`.
- Canlı mod için ayrı bir webhook uç noktası ekleyin (aynı URL, aynı iki olay) ve onun gerçek imza sırrını verin: `firebase functions:secrets:set STRIPE_WEBHOOK_SECRET`. Sonra fonksiyonları yeniden dağıtın (`firebase deploy --only functions`) ve ilk ödemede Stripe'ın webhook teslim günlüğünde **HTTP 200** görün.

  > **Uyarı:** Bu adım yapılmazsa her webhook 400 döner: veliler öder, hiçbir kayıt `paid` olmaz ve temizlik kaydı yaklaşık 40 dakika sonra iptal eder.
- Yönlendirme adresi (ödeme sonrası dönüş) şöyle bulunur: istek `Origin`'i izin verilen adresle eşleşirse o kullanılır; izin verilen adres `APP_BASE_URL` ortam değişkeni, yoksa `https://<proje-id>.web.app`'tir. Özel alan adı kullanıyorsanız `functions/.env` içine `APP_BASE_URL=https://alanadi.org` yazıp yeniden dağıtın.

## Canlıya almadan önce elle test listesi

Stripe TEST anahtarları ile (webhook için `stripe listen --forward-to <url>` ya da panelden uç nokta). Yerel (emülatör) kart testinde Stripe'ın dönüş adresi varsayılan olarak `https://demo-etkinlik.web.app` olur; yerel sayfaya dönmek için `functions/.env.local` içine `APP_BASE_URL=http://localhost:5000` yazın (`firebase.json`'daki hosting emülatörü portu) ve siteyi bu adresten açın.

1. Kartlı kayıt: `4242 4242 4242 4242`, gelecek tarih, herhangi CVC. Beklenen: `sonuc` sayfası "Kaydınız alındı / Ödemeniz işleniyor…" der; Firestore'da `paymentStatus: paid` (`status` `active` kalır); admin panelinde "Ödendi".
2. Reddedilen kart `4000 0000 0000 0002`: ödeme hata verir, kayıt ödenmiş görünmez.
3. Vazgeçilen ödeme: Stripe sayfasında geri/iptal; `sonuc?cancelled=1` görünür, "Ödemeye devam et" bağlantısı aynı ödemeye döner. Kayıt yaklaşık 40 dakika sonra otomatik `cancelled` olur (ya da `expired` webhook olayıyla).
4. Nakit kayıt: admin panelinde "Nakit ödendi" işaretlenir, `paymentStatus: paid` olur (`status` `active` kalır).
5. Kapasite dolu: son yer alındıktan sonra yeni kayıt "Etkinlikte yeterli yer kalmadı." mesajıyla reddedilir.
6. Kapalı etkinlik: kayıt reddedilir, mesaj gösterilir.
7. İade: Stripe panelinde yapılır; sonra admin panelinde "İade edildi" işaretlenir. Yer boşalsın isteniyorsa ardından "İptal et"e de basın (iade edilmiş kayıt yerini tutmaya devam eder).
8. CSV indirme: Excel'de açın; Türkçe karakterler (ş, ğ, İ) doğru görünmeli.
9. Admin olmayan hesap: panele girmeyi deneyince "Yetkiniz yok." görür ve oturumu kapatılır.
10. Telefonda herkese açık sayfaları (`/`, `/e?id=…`, `/sonuc`) deneyin.

## Bilinen sınırlamalar

- Onay e-postası yok.
- İadeler elle, Stripe panelinden yapılır.
- Herkese açık fonksiyonda hız sınırı / App Check yok. Sahte nakit kayıtlar bir etkinliği doldurabileceği için bağlantıyı geniş kitleyle paylaşmadan önce eklenmelidir.
- Dolu etkinlik yine de formu gösterir; veli ancak gönderince reddedilir (sınırı sunucu uygular). Formu gizlemek herkese açık bir yer sayacı ister; ileride yapılacak.
- Yanıtı kaybolan bir denemenin tekrarı çift kayıt oluşturabilir (tekilleştirme anahtarı yok; ileride yapılacak).
- CSV'deki telefonlarda Excel `07…` numaralarının baştaki 0'ını atar, `+44…` numaralarının başında `'` gösterir; dosyayı Excel'in "Veri → Metinden" içe aktarmasıyla, telefon sütununu metin seçerek açın.
- Firebase web SDK'sı Google'ın CDN'inden (gstatic) yüklenir.
- Nakit kayıtlar için bile fonksiyonların Stripe sırrı tanımlı olmalıdır.

## Admin yetkisi

Komuttan önce admin kullanıcı Authentication'da oluşturulmuş olmalıdır (Kurulum, adım 2).

Firebase konsolu > Proje ayarları > Hizmet hesapları bölümünden indirdiğiniz anahtarı repo **dışında** tutun (örn. `~/anahtar.json`) ve iş bitince silin:

```
cd functions
GOOGLE_APPLICATION_CREDENTIALS=~/anahtar.json node scripts/set-admin.js admin@ornek.com
rm ~/anahtar.json
```
Kullanıcı çıkış yapıp tekrar girmelidir.

## Test

Emülatör için Java gerekir (yerel `firebase-tools` v13 ile Java 11+ yeterlidir; `npx firebase-tools` en son sürümü çeker ve Java 25 ister, kullanmayın).

```
npm --prefix functions install
npm --prefix functions run test:emu
```
Emülatör olmadan `npm --prefix functions test` kural testlerini atlar. Stripe test kartı: `4242 4242 4242 4242` (herhangi bir gelecek tarih ve CVC).
