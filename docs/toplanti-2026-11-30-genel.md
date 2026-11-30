# Genel değerlendirme toplantısı (30 Kasım 2026)

Not: Bu bir **simüle edilmiş inceleme**dir. Veli, hoca ve arayüz tasarımcısı bakış açılarını ben (Claude) yazdım; gerçek kişilerle yapılmış bir toplantı değildir. Rakip bilgileri mağaza açıklamalarına dayanır, uygulamaları kendim kullanmadım. Ekran ölçümleri telefon boyutunda (390×800) otomatik denetimle alındı.

## Rakipler (mağaza açıklamalarına göre)
| Uygulama | Güçlü yanı | Bizde durum |
|---|---|---|
| Diyanet Elifba | Resmî içerik, harf-hareke, temel kurallar, tecvid | İçerik kapsamı bizde daha geniş; resmîlik onayı bizde yok |
| Elif Ba – Kur'an Öğreniyorum (28 ders) | Sesli dersler, harfe dokununca ses, bulmaca | Aynı akış var; **gerçek ses kaydı bizde yok** (yapay Arapça ses yedeği) |
| ElifBa Oyunu | "Bul" oyunu, oyunla öğrenme | Alıştırmalar ve çocuk adaları var; oyun çeşitliliği az |
| Elifba Öğreniyorum | Çocuğa sade, renkli, reklamsız | Çocuk modu var, gerçek çocukla denenmedi |
| Memorize The Holy Quran | Otomatik tekrar, ayet arası bekleme, tekrar panosu, renkli tecvid mushafı | Hepsi var (ayet tekrarı, "Sen de tekrar et" payı, Bugün listesi, renkli tecvid) |
| Tarteel / Qara'a | Yapay zekâ ile okuyuşu dinleyip hata gösterir | "Ezberden oku" ve okuma kontrolü var; doğruluğu gerçek kullanıcıyla ölçülmedi |
| Lamalif | Alfabe + tecvid + okuma testi + ezber tek yerde | Bizde de tek yerde |
| Learn Quran Tajwid | — | Yorumlarda bozuk ses ve ücretli kilit şikâyeti; bizde ücretsiz |

## Bizim güçlü yanlarımız
- Ücretsiz, hesap gerektirmeden açılıyor, telefonda PWA ve APK.
- Elif-Ba kitabı sayfa sayfa: ders, okunuş, örnek, test, aralıklı tekrar. Yetişkin ve çocuk aynı yolu kullanır.
- Kur'an okuma, ezber, tecvid ve Elif-Ba aynı uygulamada; sınıf (hoca–öğrenci) bölümü var.
- Çocuk modu: ebeveyn kilidi, süre sınırı, ada haritası, yıldızlar.

## Eksikler ve riskler (önem sırasıyla)
1. **Gerçek ses kaydı yok.** Rakiplerin en belirgin farkı sesli harf dersi. Hoca kaydı gelene kadar yedek: cihazın Arapça sesi. Telefonda Arapça ses paketi yoksa Türkçe okur.
2. **İçerik onayı yok.** Kural cümleleri Diyanet kitabıyla karşılaştırılmadı (PDF yok, ağ erişimi yok); hoca onayı yok; kitap kelimeleri için yayıncı izni yok.
3. **Gerçek kullanıcı gözlemi yok.** Çocuk modu, Ezber ve Elif-Ba yolu hiç gerçek kullanıcıyla denenmedi. Kullanılabilirlik iddiaları ekran incelemesine dayanır.
4. **Sûreler ekranı yoğun** (ilk ölçüm). Sonradan kontrol ettim: otomatik denetim kapalı cüz gruplarını da sayıyordu; ekranda yalnız bir cüz açık, başlıklar 52 px, arama kutusu 48 px. Gerçek bir sorun bulunamadı; küçük yazılar 13 px'e çıkarıldı.
5. **Harf kartları şeması.** 48 dokunma alanı 19×19 px; parmakla isabet zor.
6. **İlk açılış.** Ana sayfada hoş geldin kartı ilk ekranı dolduruyor; asıl kart (Elif-Ba "Başla") ekranın altında kalıyor.
7. Oyun çeşitliliği az. "Adı bul" (harfi bul) alıştırması zaten vardı; dinleme alıştırması yoktu → "Sesi tanı" eklendi (1.0.87).

## Kullanıcı dostu muyuz?
- Olumlu: tek elle kullanılabilir düğmeler, büyük başlangıç düğmeleri, kısa ana sayfa kartları, koyu tema ve yazı boyutu ayarı, yatay kaydırma yok (denetlenen 7 ekranda).
- Olumsuz: yukarıdaki 4–6. maddeler. En çok gerçek kullanıcı gözlemi eksik.

## Önerilen yol haritası
1. Hoca kaydı: 28 harf + 3 hece sesi (dosya adlandırması hazır, `www/sesler/harf/`).
2. Diyanet PDF'i ile kural cümlelerini karşılaştırma; hoca onayı.
3. Sûreler ekranını sadeleştirme (küçük yazı ve dokunma alanları), harf şemasında dokunma alanını büyütme.
4. Ana sayfada ilk açılışta hoş geldin kartını kısaltma / Elif-Ba "Başla"yı yukarı alma.
5. 2–3 kişiyle (bir çocuk, bir yetişkin, bir hoca) 10'ar dakikalık gözlem.
6. Dinleyerek harfi seçme alıştırması ("Sesi tanı") — yapıldı.
