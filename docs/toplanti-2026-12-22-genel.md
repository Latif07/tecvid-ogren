# Genel değerlendirme (22 Aralık 2026, sürüm 1.0.113)

Not: Bu **simüle edilmiş bir toplantıdır**. Tasarımcı, UI, geliştirici, ürün sahibi, hafız hoca, aile ve öğrenci bakış açılarını Claude yazdı; gerçek kişilerin görüşü ya da hoca onayı değildir. Hatalar gerçek ölçümdür.

Yöntem: yaklaşık 70 yetişkin ekranı (açık, koyu, İngilizce, 320 px, büyük yazı) ve 8 çocuk ekranı Playwright ile çizildi; ilk açılış (4 yol), çocuk modundan çıkış ve çevrimdışı açılış denendi. Gerçek telefon, mikrofon ve ses çalma denenmedi.

## A. Hatalar

Durum: 1–4 ve 7–14 yayında (1.0.114). 15, 16, 17, 19 düzeltildi (yayın bekliyor). 18: ölçüldü, 6 kat yavaş işlemcide 0,6–0,7 sn; değişiklik gerekmedi. Açık: 5, 6.
Önemli
1. Çevrimdışı (web): uygulama açılıyor, ama önceden açılmamış sûre/sayfa "Sûre açılamadı" diyor; "internet yok" demiyor. (`sw.js`, KABUK'ta sûre verisi yok)
2. Web: her yeni sürüm eski önbelleğin tamamını siliyor; açılmış sûreler ve 23 MB okuma modeli yeniden iniyor. (`sw.js` activate)
3. Meşk ve Sûre sûre tecvid listesi: Arapça sûre adları kartın dışına taşıyor (Meşk'te 11/11).
4. Meşk ve "Sesime göre bul", Türkiye mushafı seçiliyken Medine yazısı gösteriyor.
5. Hesap silme yok, gizlilik politikası yok. Çocuk verisi ve ses kaydı olduğu için ve Play Store için gerekli.
6. İngilizcede Türkçe kalan içerik: özet kartlar, müezzinlik/dua anlamları, sürüm notları.

Orta
7. Koyu temada altın numara dairelerinde beyaz yazı okunmuyor (kontrast 1,9; gereken 4,5). Açık temada 3,2. Koyu temada seçili çip 2,8.
8. Okuma sayfası başlığında sayfa numarası kesiliyor ("Ra'd · Sayfa …"); 320 px'te hiç görünmüyor.
9. "Hap bilgi kartları" başlığı kartlar ekranında kaldı (diğer yerlerde "Özet kartlar").
10. Özet kartlar tablosu: orta sütun çok dar, kelimeler bölünüyor; Yazdır ekranı 320 px'te 16 px taşıyor.
11. İlerleme'de "tekrar bekleyen 0" yazarken Ezber'de tekrar bekleyen sûre var (yalnız soruları sayıyor).
12. Yönlendirme metinleri eski: Meşk ve Okuma raporu düğmeleri artık "⋯" altında; ilk açılışta "Profil → Profiller" diyor, sekmenin adı "Ben".
13. Çocuk haritası: kilitli küçük duraklarda üç harf daireden taşıyor.

Küçük
14. "Mülk 2. ayetler" → "Mülk 2. ayet".
15. Bitmiş Elif-Ba adımı üstü çizili; tekrar okumak zor. Başlıklar hâlâ "…" ile kesik.
16. Çocuk modunda ikinci bir zayıf kapı duruyor (7 × 6); güçlü kilitle birleştirilmeli.
17. Yenilikler ekranı 45 ekran boyu; eski sürümler katlanmalı.
18. Bakara ekranında 16.000 öğe tek seferde çiziliyor; eski telefonda yavaşlayabilir.
19. Uygulama yazı tipi (Hamdullah) her cihazda Diyanet sunucusundan geliyor; çevrimdışı ilk açılışta yedek yazı tipi çıkar.

Kapanan şüphe: 2:1, 2:2 ve 112:1'deki durak işaretleri büyük olasılıkla hata değil. Uygulama Türkiye (Diyanet) mushafını kullanıyor; bu işaretler Medine mushafından farklıdır. Basılı Diyanet mushafıyla bir kez karşılaştırılmalı.

Sorunsuz: konsol hatası yok, 390 px'te yatay kayma yok, dört ilk açılış yolu çalışıyor, taranan çocuk ekranlarından YouTube'a ya da dış bağlantıya yol bulunmadı.

## B. Masadaki görüşler (simüle)
- Tasarımcı/UI: Bugün ekranında ana iş ilk sırada olmalı; "Hoş geldin" kartı birkaç gün sonra kendiliğinden kalkmalı.
- Geliştirici: önce çevrimdışı ve önbellek.
- Ürün sahibi: yeni özellikten önce gerçek kullanıcı gözlemi ve mağaza şartları.
- Hafız hoca: yeni ders, yakın tekrar ve uzak tekrar ayrı görünsün; hocaya dinletme öne çıksın; metinler hocaya onaylatılsın.
- Aile: haftalık çocuk özeti, birlikte okuma, sesle yönlendirme.
- Öğrenci: "bugün ne yapacağım" tek düğme; takıldığım yer kolay bulunsun.

## C. Eklenebilecekler (değer/emek sırasıyla)
1. Tek dokunuşla "Kur'an'ı çevrimdışı indir" (web'de metin 16 MB).
2. Okuma sayfasında kâri kısayolu, tekrar sayacı, tam ekran.
3. Karışan ayetler (müteşâbihât) alıştırması: benzer ayet verisi zaten var (`kuran/benzer.json`).
4. Hafız düzeni: ders / yakın tekrar / uzak tekrar üç ayrı şerit, sayfa bazlı takip.
5. Aile hatmi: profiller cüzleri paylaşır, ortak ilerleme.
6. Haftalık veli özeti: ne öğrendi, neyi tekrar etmeli, birlikte 5 dakika.
7. Namaz öğreniyorum: abdest ve namaz adımları, okunan sûre/dua ile bağlantılı (hoca onayı şart).
8. Ramazan/mukabele planı: günde bir cüz, kaldığın yer.
9. Gerçek müezzin/hoca kaydı: ezan, kamet, tesbihat.
10. Kısa tefsir / kelime meali: yalnız lisanslı kaynak bulunursa.
Önerilmeyen: namaz vakti ve kıble (konum izni ister, bu işi yapan çok uygulama var), herkese açık sıralama.

## D. Sıra
1. Paket 1: A1–A4, A7–A14 (hata düzeltme).
2. Paket 2: hesap silme, gizlilik politikası, İngilizce eksikler.
3. Paket 3: C1–C3.
4. Paket 4: C4–C6; bu arada bir hoca, bir çocuk, bir yetişkinle gözlem.
