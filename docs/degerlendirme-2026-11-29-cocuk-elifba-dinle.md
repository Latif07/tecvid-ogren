# Çocuk modu, Elif-Ba modu ve Kur'an Dinle: canlandırma değerlendirmesi — 29.11.2026

> Bu bir **canlandırma toplantısıdır**; gerçek veli, hoca ve tasarımcı görüşmesi değildir. Ekranlara, ekran görüntülerine ve otomatik testlere bakılarak yazıldı.

## Kur'an Dinle (kullanıcının bildirdiği hata)
- **Bulgu 1:** Dinle, sayfanın son ayetinde duruyordu; sonraki sayfaya geçmiyordu. **Düzeltildi:** son ayetten sonra sonraki sayfaya geçip çalmaya devam ediyor (mushafın sonunda durur).
- **Bulgu 2:** "Sayfada 30 saniye kalınca okunmuş sayılır" kuralı, yalnız dinlerken de işliyordu; birkaç ayetten sonra bütün sayfa "okundu" işaretleniyordu. **Düzeltildi:** dinleme sürerken süre sayılmıyor; sayfanın bütün ayetleri çalınca sayfa okunmuş sayılıyor.
- Sûre ekranındaki "Tamamını dinle" ayetleri sırayla sonuna kadar çalıyor (denetlendi, sorun yok).

## Elif-Ba (büyükler)
- **Hata:** Bütün adımlar bitince "Devam et" ilk adıma geri dönüyordu. **Düzeltildi:** ilk bitmemiş kitap sayfasını açıyor; halka adımlarla kitap sayfalarını birlikte sayıyor.
- **İyileştirme:** Yanlış cevapta sayfanın kısa kural cümlesi ipucu olarak çıkıyor ("neden yanlış" bilgisi).
- **Açık öneri:** Kitap sayfa testleri zayıf konu/tekrar listesine girmiyor. Yanlış yapılan sayfalar birkaç gün sonra yeniden sorulabilir.

## Çocuk modu
- Seçenek düğmeleri daha büyük (en az 84 px); yanlış cevapta konuşan balonda kısa kural ipucu da okunuyor.
- Harita, 12 harf ailesi ve kitap sırasıyla kısa; telefon denetiminde taşma ve küçük dokunma hedefi yok.
- **Açık öneri:** Soru ekranında alt yarı boş kalıyor; ödül animasyonu veya ilerleme maskotu için alan var.
- **Açık soru (gerçek çocukla):** Sayfa testleri 6 soru; 4–6 yaş için 4 soru yeterli mi?

## Yapılanlar
| Konu | Durum |
| --- | --- |
| Dinle: sonraki sayfaya devam, okundu işareti düzeltmesi | Yapıldı, test eklendi |
| Elif-Ba "Devam et" ve ilerleme halkası | Yapıldı, test eklendi |
| Yanlış cevapta kural ipucu (büyük ve çocuk) | Yapıldı |
| Çocuk seçenek düğmeleri büyütüldü | Yapıldı |
| Kitap sayfalarını tekrar listesine alma | Öneri |
