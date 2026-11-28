# Etkinlik Kayıt Uygulaması — Tasarım

Tarih: 2026-11-28 · Durum: onay bekliyor

## Amaç
İngiltere'deki bir camide düzenlenen etkinlikler (kurs, gezi, yaz okulu vb.) için çevrimiçi kayıt almak, öğrenci bilgilerini toplamak ve ücreti kartla ya da nakit tahsil etmek. Admin etkinlik açar, kayıtları görür ve düzeltir. Veli kayıt olur ve öğrenci sayısına göre ödeme yapar.

## Hedefler
- Admin: etkinlik oluşturma/düzenleme/kapatma, kayıt listesi, kayıt güncelleme/iptal, nakit ödemeyi "ödendi" işaretleme, listeyi CSV indirme.
- Veli: giriş yapmadan linkten etkinliği görür, veli bilgisi + her öğrenci için bilgi girer, ödeme yöntemini seçer.
- Ödeme tutarı = öğrenci sayısı × kişi başı ücret (GBP).
- Kart: Stripe Checkout (Stripe'ın barındırdığı sayfa). Kart bilgisi bizden geçmez.
- Nakit: kayıt "ödenmedi" açılır, admin elden alınca işaretler.

## Hedef dışı
- Android/iOS uygulaması, hesap/giriş zorunluluğu (veliler için), abonelik/taksit, Gift Aid, e-posta kampanyası, çoklu cami.

## Yapılmaması gerekenler (anti-hedef)
- Kart bilgisini kendi veritabanında saklamak veya görmek.
- Gizli Stripe anahtarını repoya ya da sohbete koymak.
- Veli ekranında öğrenci bilgilerinin (özellikle çocuk verisi) herkese açık okunabilmesi.

## Yaklaşımlar
1. **Firebase (seçildi):** Auth + Firestore + Cloud Functions + Hosting. Bu repo zaten Firebase kullanıyor; bakım az, maliyet pratikte sıfır. Eksi: Functions için Blaze planı (kart tanımlı, küçük kullanımda ücretsiz), raporlama sınırlı.
2. Supabase: tablo mantığı ve raporlama iyi, ama yeni araç/hesap.
3. Kendi sunucu (Node + SQLite): tam kontrol, ama bakım/yedekleme yükü camiye düşer.

Kullanıcı Firebase'i seçti ("şimdilik, sonra değerlendiririz"); veri katmanı küçük bir modülün arkasında tutulur ki sonra taşımak kolay olsun.

## Tasarım
**Yer:** Bu repoda ayrı `etkinlik/` klasörü; tecvid uygulamasına (`www/`) dokunmaz. Saf JS web uygulaması (derleme adımı yok, repo geleneği), mobilde rahat çalışan duyarlı arayüz. Kod İngilizce, kullanıcıya görünen metin Türkçe (ilk sürümde yalnız Türkçe).

**Sayfalar**
- `/` etkinlik listesi (açık etkinlikler)
- `/e/<id>` etkinlik + kayıt formu → ödeme yöntemi seç → kart ise Stripe'a yönlendir
- `/sonuc` ödeme dönüş sayfası (başarılı / iptal)
- `/admin` giriş (Firebase Auth, e-posta+şifre) → etkinlik yönetimi ve kayıt listesi

**Veri (Firestore)**
- `events/{id}`: title, description, date, location, pricePerStudent (pence), capacity (opsiyonel), status (open/closed)
- `registrations/{id}`: eventId, guardian {name, phone, email}, students[] {name, age/birthDate, notes}, studentCount, amount, method (card/cash), paymentStatus (unpaid/paid/refunded), stripeSessionId, createdAt, updatedAt

**Akış ve güvenlik**
- Kayıt oluşturma ve Stripe oturumu Cloud Function ile yapılır; **tutar sunucuda hesaplanır** (istemciden gelen tutara güvenilmez).
- Stripe webhook (`checkout.session.completed`) kaydı "paid" yapar; imza doğrulanır.
- Firestore kuralları: kayıtlar yalnız admin okuyabilir/güncelleyebilir; etkinlikler herkese okunur, yalnız admin yazar. Admin = Firebase Auth'ta işaretli kullanıcılar (custom claim).
- Kapasite doluysa kayıt reddedilir.
- Stripe test modunda geliştirilir; canlı gizli anahtar Firebase Functions gizli ayarına kullanıcı tarafından konur.

**Test:** Stripe test kartıyla uçtan uca; nakit akışı; Firestore kuralları emülatörle; tutar hesabı için birim testi.

## Builder'a bırakılanlar (benim kararım, kontrol edin)
- Öğrenci alanları: ad, yaş/doğum tarihi, not (alerji vb.). Ek alan istenirse eklenir.
- Veli telefonu zorunlu, e-posta zorunlu (makbuz/onay için).
- Onay e-postası ilk sürümde yok; ödeme sonrası ekranda onay gösterilir.
- İade: ilk sürümde Stripe panelinden elle; uygulamada yalnız admin durumu "refunded" işaretler.
- Kart ödemesi tamamlanmayan kayıt 30 dk sonra "iptal" sayılır (kapasite tutmasın).

## Açık / sizden gerekenler
- Firebase projesi ve Blaze planı, Stripe hesabı (test + canlı anahtar) sizde.
- Etkinlik başına ücret farklı mı (evet varsayıldı), kardeş indirimi var mı (yok varsayıldı).
