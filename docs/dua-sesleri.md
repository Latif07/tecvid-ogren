# Dua sesleri (Kur'an dışı namaz duaları)

Kur'an'dan olan dualar (ör. Âyetü'l-Kürsî, İhlâs, Rabbenağfirlî) seçili kâriyle okunur: ses uygulamanın Kur'an verisinden gelir.

Sübhâneke, Rükû/secde tesbihleri, Ettehiyyâtü, Salli, Bârik, Rabbenâ âtinâ, Kunut, Âmentü, Rabbi yessir gibi Kur'an dışı (veya ayetin tam karşılığı olmayan) dualar için hiçbir kâri kaydı yoktur. Bu yüzden şimdilik cihazın Arapça sesi, o da yoksa okunuşun Türkçe sesle okunması kullanılır.

## Hoca kaydı nasıl eklenir
1. Her satırı ayrı ses dosyası olarak kaydet: `www/sesler/dua/<dua-id>-<satır-no>.mp3` (satır no 0'dan başlar, ör. `d-subhaneke-0.mp3`, `d-subhaneke-1.mp3`, `d-subhaneke-2.mp3`).
2. `www/js/muezzinlik.js` içindeki `DUA_SES` nesnesine dua kimliğini ve satır sayısını yaz: `const DUA_SES = { 'd-subhaneke': 3 };`
3. Bir duanın bütün satırları kayıtlıysa uygulama yapay ses yerine kaydı çalar ("Tamamını dinle" ve satır düğmeleri).
4. Dosyaları `sw.js` önbelleğine eklemek gerekmez; çevrimiçi iken yüklenirler.

Dua kimlikleri: `www/js/dualar.js` (`d-...`).
