# tecvid-ogren

Tecvid öğreten Capacitor/Android uygulaması. Saf JS, derleme adımı yok. Web kodu: `www/`.

## Devir notu
- Oturuma başlarken önce `handoff.md`'yi oku. Haftada bir ve her büyük yayından sonra (ya da kullanıcı "devir notu" deyince) güncelle; kısa tut.

## Kurallar
- **Kod dili İngilizce:** değişken/fonksiyon/sınıf/dosya adları ve yorumlar İngilizce; kullanıcıya görünen metin Türkçe (`t('...')`, karşılığı `dil-en.js`). Yeni kodda Türkçe ad kullanma. `dil-en.js`'e anahtar eklemeden önce `grep -c` ile kontrol et (çift anahtar anlamı bozar).
- **Önce `docs/kod-haritasi.md`** (her dosyanın ekranları + üst düzey adları, satır no); sonra yalnız gereken aralığı `Read` ile `offset`/`limit` kullanarak oku. Büyük değişiklik/yeni dosya sonrası `node tools/build_kod_haritasi.js` ile yenile.
- Motor ~15 JS dosyasına bölünmüş; hepsi aynı genel kapsamı paylaşır ve `index.html`'de sırayla yüklenir (hepsi `sw.js` `KABUK`'ta). Ezber: `sinif-ezber.js` + `ezber-canli.js`. Kur'an: `kuran.js` + `kuran-sheet.js`. Dersler/Elif-Ba: `ders-ekranlari.js`, `elifba-kitap.js`, `elifba-alistirma.js`. Çekirdek/yönlendirme: `core.js`, `sorular-ekranlar.js`, `app.js`. Diğer: `muezzinlik.js`, `hesap-ekranlari.js`, `arama.js`, `ana-duzen.js`, `special-days.js`, `child-guard.js`. Her dosyadaki ekran/ad ayrıntısı kod-haritasında.
- Yeni üst düzey `const/let/function` adı başka dosyadaki adla çakışmamalı (SyntaxError). Yeni CSS sınıfı/ad eklemeden önce `grep` ile çakışma kontrolü. Yeni JS dosyası → `index.html` (`app.js`'ten önce) + `sw.js` `KABUK`.
- Büyük veri/ikili dosyalar (`www/kuran`, `www/model`, `www/sesler`, `www/data`, `www/js/firebase`, `www/js/ort`) okunmaz; gerekirse yalnız `head`/`jq` ile küçük kısım.
- Cevaplar kısa; istenmeyen refactor/açıklama yok. Test/log çıktısını `| tail` ile kısalt.

## Test (odaklı)
- `npm run test:smoke` (`tools/test/smoke.js`): uygulamayı açar, ekranları çizer, konsol hatası arar. Playwright `chromium.launch()` argümansız; yerel ortamda tarayıcı gerekirse geçici `executablePath` ekleyip sonra geri al.
- **Yalnız etkilenen yeri test et:** değiştirdiğin ekranın akışını çalıştır/doğrula; her küçük değişiklikte tüm smoke'u koşma. Tam smoke'u birleştirme/refactor öncesi ya da iş bitiminde **bir kez** koş. Yeni ekran eklenince `EKRANLAR` listesine ekle.

## Yayın kapısı (zorunlu)
- **Code review olmadan push yok:** push öncesi ilgili testler yeşil + code review (bulgular düzeltilmiş ya da kullanıcıya bildirilmiş).
- **UI değişikliği** tasarımcı kontrolü olmadan bitmiş sayılmaz: değişen ekranın telefon boyutunda (390x844) ekran görüntüsünü al, tasarımcı gözüyle incele (sadelik, dokunma hedefi ≥44px, hiyerarşi, ana eylem net). **Ekran görüntüsü yalnız UI'de göz kontrolü gerektiğinde**; mantık/metin değişikliğinde gerekmez.
- Kullanıcı açıkça "yayınla" demeden PR/birleştirme yok. GitHub GraphQL kapalı → PR aç/birleştir yalnız `gh api` REST.

## Yapı / Meal
- `www/js/*.js`: özellik başına modül. `tools/`: betikler. `docs/`: görseller.
- Meal ekleme: `tools/build_meal_tanzil.py` (docstring) + `sinif-ezber.js` `MEAL_KAYNAK`'a bir satır; lisansı önce kontrol et.
