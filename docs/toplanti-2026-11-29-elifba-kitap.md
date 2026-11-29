# Elif-Ba kitabı yolu: canlandırma toplantısı ve kapsamlı test notu — 29.11.2026

> Bu bir **canlandırma toplantısıdır**; gerçek veli, hoca ve tasarımcı görüşmesi değildir. Her rol, ürünün gerçek ekranlarına ve testlerine bakılarak yazıldı. Gerçek toplantıda doğrulanması gereken yerler "Açık soru" olarak işaretli.

## Kapsam
Kitabın 12–31. sayfaları (24 ders) hem büyükler (Elif-Ba odak ekranı) hem çocuklar (Hareke ve Okuma adaları) için eklendi. Her sayfada: kural anlatımı, örnekler, 6 soruluk sayfa testi.

## Kapsamlı test sonucu (otomatik)
- 24 sayfa × 60 rastgele test: doğru cevap seçeneklerde, seçenekler tekrarsız, metinlerde kod parçası ya da boş yer tutucu yok.
- Büyükler: 24 sayfanın hepsi açılıyor, testi çözülüyor, geçilen sayfa kaydoluyor, liste 24 sayfa gösteriyor.
- Çocuklar: 6 temsilî durak baştan sona oynatılıyor; Hareke ve Okuma adalarının sırası kitap sırasında.
- İngilizce: başlıklar, kurallar, sorular ve seçenekler çevrilmiş; seçenekler tekrarsız.
- Telefon boyutunda (390 px) denetim: yatay taşma yok, dokunma hedefleri 40 px ve üzeri.

### Testlerin yakaladığı gerçek hatalar (düzeltildi)
1. Soru metninde ders başlığı yerine fonksiyon kodu görünüyordu ("Hangisinde () => … var?"). Testlere "kod parçası var mı" denetimi eklendi.
2. 1.0.69'dan beri eklenen İngilizce çeviriler hiç yazılmıyordu (ekleme noktası bulunamıyor, hata vermeden geçiyordu). 330'dan fazla anahtar eklendi; artık bir t('…') anahtarı dil-en.js'te yoksa smoke testi başarısız oluyor.
3. Şemsî–kamerî sayfasında Arapça harf dizisi Latin metin içinde karışık görünüyordu; harfler ayrı satırlara alındı.
4. Kitabın ilk örnekleri kalın harflerle (ص ط ...) başlıyor ama üretilen örnekler yalnız ince harfliydi; üstün, esre ve ötre sayfalarına kalın harfler eklendi.

## Roller

### Veli
- Çocuğun yaşına göre yük: 25–31. sayfalar kural ağırlıklı; 4–6 yaş için ağır olabilir. **Açık soru:** küçük yaş profilinde bu duraklar gizlensin mi, yoksa sade bir anlatımla mı kalsın?
- İlerleme görünürlüğü: çocuk her sayfada geçtiğinde yıldız alıyor; veli özetinde Harf ve Okuma adası ilerlemesi sayılıyor. Sayfa sayfa dökümü henüz yok.
- Beklenti: kitapta hoca "10 kere okunacak" yazıyor. Uygulamada sayfa başına **"10 kez oku" sayacı** olursa ödev uygulamaya taşınır. (Öneri, yapılmadı.)

### Hoca
- Kural cümleleri kitaptaki anlamla uyumlu ama uygulamanın kendi cümleleri; **hocanın okuyup onaylaması gerekiyor.**
- Kitaptaki "kalın ve peltek" notları ve bütün örnek kelime listeleri henüz yok. Kelime örnekleri üretilmiş harf birleşimleri; kitabın kelimeleri yayıncı telifi olabilir. **Açık soru:** kitabın kelimelerini kullanma izni.
- Hoca kaydı: sayfa örneklerinin sesi şimdilik yok; hoca hece kayıtları varsa sayfalara bağlanabilir.
- Okunuş yazımı (e/a, i/ı, u; â/î/û) kitaptaki gösterimle uyumlu; kalın harflerde yalnız p12–p14'te var.

### UI / UX
- Sayfa akışı net: kural → örnekler → test → sonraki sayfa. Test sonunda "Sonraki sayfa" ve "Tekrar" düğmeleri var.
- Çocuk haritası uzadı: Okuma Adası 16 durak. Daha önce yapılan "yalnız şu anki ada açık" katlaması bunu hafifletiyor.
- Büyükler Elif-Ba ekranında mevcut adımların altına 24 sayfalık bölüm eklendi; gruplar başlıklı. İlerleme halkası yalnız eski adımları sayıyor; kitap sayfaları ayrı sayılıyor ("N/24").
- Uzun Arapça metin (dualar, Allah lafzı örnekleri) tek sütunda ve daha küçük yazıyla gösteriliyor.

## Karar ve sıradaki işler
| Konu | Durum |
| --- | --- |
| 12–31. sayfalar ders + test (büyük/çocuk) | Yapıldı |
| 10 kez oku sayacı (sayfa başına) | Öneri; gerçek toplantıda onay |
| Küçük yaş için 25–31 sadeleştirme | Açık soru |
| Kitap kelimeleri, "kalın ve peltek" notları | Hoca ve izin |
| Sayfa örneklerine hoca sesi | Hoca kaydı gelince |
| Kural cümlelerinin hoca onayı | Bekliyor |

## Toplantı sonuçları (uygulananlar)
- **Sayfa başına "10 kez oku" sayacı:** istenmedi, yapılmadı.
- **4–6 yaş:** bütün sayfalar kalıyor (amaç Kur'an'a geçmeden her şeyi bilmek); yalnız kural cümlesi kısa ve sade gösteriliyor. 7+ yaşta tam cümle.
- **Okunuş her yerde:** şemsî/kamerî harfler adlarıyla, bitişik yazılışta harf adı, Allah lafzı ve dua örneklerinde okunuş; üstün, esre ve ötre sayfalarında peltek harfler okunuşlarıyla.
- **Elif-Ba ekranı:** bölümler açılır-kapanır, açık bölümler hatırlanır, sayfadan dönünce kaldığı yere iner.
- **Veli özeti:** Elif-Ba kitabı ilerlemesi ve sayfa sayfa döküm.
- **Kural cümlelerinin Diyanet kontrolü:** resmi PDF'e ağ izni verilmedi; PDF yüklenirse ya da izin verilirse yapılacak. Bekliyor.
