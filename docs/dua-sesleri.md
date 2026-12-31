# Dua sesleri (Kur'an dışı namaz duaları)

Kur'an'dan olan dualar (ör. Âyetü'l-Kürsî, İhlâs, Rabbenağfirlî) seçili kâriyle okunur: ses uygulamanın Kur'an verisinden gelir.

Sübhâneke, Rükû/secde tesbihleri, Ettehiyyâtü, Salli, Bârik, Kunut, Âmentü ve müezzinlik metinleri gibi Kur'an ayeti olarak çalınmayan metinler için kâri kaydı yoktur. Yapay ses kullanılmaz.

Uygulamayla gelen kayıt yoksa ezber ekranında küçük bir "Bu metne ses ekle" seçeneği çıkar: metin satır satır kaydedilir, yalnız o cihazda durur (IndexedDB) ve "Dinle" bu kayıtları çalar. Aynı satırlar hoca kayıt ekranında da (`?kayit=1`, "Dualar" sekmesi) kaydedilip zip + `manifest.json` olarak gönderilebilir; dosya adları aşağıdaki düzene uyar (mp3'e çevrilmesi gerekir). Hocanın yayın onayı alınmalı.

## Hoca kaydı nasıl eklenir
Tek komut: `node tools/add_dua_audio.js <klasör>`. Klasörde satır başına bir dosya olur (`<dua-id>-<satır-no>.mp3`; hoca zip'indeki adlar da böyledir, başka biçimler için ffmpeg gerekir). Araç dosyaları yerine koyar ve `DUA_SES`'i günceller; yalnız bütün satırları gelen metin açılır. Yalnız yayın için yazılı izni alınmış kayıtlarla kullanın.

Elle yapmak için:
1. Her satırı ayrı ses dosyası olarak kaydet: `www/sesler/dua/<dua-id>-<satır-no>.mp3` (satır no 0'dan başlar, ör. `d-subhaneke-0.mp3`, `d-subhaneke-1.mp3`, `d-subhaneke-2.mp3`).
2. `www/js/muezzinlik.js` içindeki `DUA_SES` nesnesine dua kimliğini ve satır sayısını yaz: `const DUA_SES = { 'd-subhaneke': 3 };`
3. Bir duanın bütün satırları `DUA_SES`'te kayıtlıysa uygulama bu kayıtları çalar ("Tamamını dinle" ve satır düğmeleri) ve cihazda kayıt düğmesi çıkmaz.
4. Dosyaları `sw.js` önbelleğine eklemek gerekmez; çevrimiçi iken yüklenirler.

Metin kimlikleri: `www/js/dualar.js` (`d-...`) ve `www/js/muezzin.js`.
