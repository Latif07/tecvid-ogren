# İslami sesli hikâye bölümü: tasarım taslağı (onay bekliyor)

Durum: **taslak**. Kod yazılmadı. Onaydan sonra uygulama planına geçilir.
Esin kaynağı: pondipop.com (3–10 yaş, ekransız sesli çizgi film hikâyeleri).

## 1. Amaç ve neden
Ebeveynlere, çocuklarına ekran açmadan dinletebilecekleri, güvenilir ve İslami değerlerle uyumlu sesli hikâyeler sunmak. Uygulamanın mevcut çocuk modu, ebeveyn kilidi ve günlük süre sınırı bu işin temelidir.
**Başarı ölçütü (öneri, toplantıda netleşecek):** bir ebeveyn bölümü seçip telefonu bırakır, bölüm kendiliğinden biter, çocuk bir davranış kazanımıyla (selam, paylaşmak, doğruluk, şükür) çıkar, ebeveyn içeriği önceden dinlemek zorunda kalmaz.

## 2. Hedef kitle
Dinleyen: 3–10 yaş. Satın alan/yöneten: ebeveyn. Ebeveyn kapısı için `child-guard.js` kullanılır.

## 3. Hedefler, hedef olmayanlar, kaçınılacaklar
- Hedef: 8–12 dk'lık tek-ders bölümler; anlatıcı, kahramanlar, ses efektleri; reklamsız; otomatik devam yok; çevrimdışı dinleme.
- Hedef değil (ilk sürüm): ayrı uygulama, canlı akış/algoritma, kullanıcı hikâyesi üretimi, video.
- Kaçınılacak: korkutma/cezalandırma dili, sahih olmayan rivayet, peygamber/melek/sahabenin sesli canlandırılması (öneri; toplantıda karara bağlanacak), din görevlisi/mezhep hassasiyetini zorlayan müzik.

## 4. İçerik ilkeleri (toplantıda onaylanacak)
1. Kahramanlar kurgusaldır (çocuklar, hayvanlar, mahalle). Dersler adab ve ahlaktır.
2. Dinî atıf (ayet/hadis/dua) kısa, kaynağı belli ve Diyanet çizgisinde doğrulanmış olur. Kaynak ebeveyn ekranında yazılır.
3. Her bölüm besmele ile açılabilir, kısa bir dua/şükür ile kapanır (isteğe bağlı).
4. Müzik: ritim, doğa ve ses efekti; çalgı konusu toplantıda karara bağlanır.
5. Korku ölçüsü: 3 yaşa uygun; çatışma çözülür, son huzurludur.
6. Her bölüm yayından önce dinî danışman + pedagog + en az 3 ebeveyn kontrolünden geçer.

## 5. Yaklaşımlar
| | A. Uygulama içi modül | B. Ayrı uygulama | C. Harici podcast (RSS) |
|---|---|---|---|
| Hız | hızlı: mevcut çocuk modu, kilit, süre sınırı hazır | yavaş: yeni hesap, mağaza, bakım | en hızlı |
| Ebeveyn kontrolü | tam (süre sınırı, otomatik bitiş) | tam | yok |
| Risk | uygulama büyür | iki ürün | kontrol kaybı, reklam |

**Seçim önerisi: A.** Bu benim önerim, onayın bekleniyor. İleride içerik büyürse B'ye ayrılabilecek şekilde `www/js/audio-stories.js` tek modül, veri ise manifest dosyası olur.

## 6. Teknik tasarım (A)
- **Modül:** `www/js/audio-stories.js` (yeni üst düzey adlar çakışmamalı; `index.html`'de `app.js`'ten önce, `sw.js` `KABUK`'a eklenir). Yeni metinler `t('...')` ile, İngilizcesi `dil-en.js`'te.
- **Ekranlar:** hikâye listesi (ebeveyn), oynatıcı (büyük oynat/duraklat, ilerleme, "bitince kapat" zamanlayıcısı), bölüm sonu (kazanım + isteğe bağlı sohbet sorusu).
- **Manifest:** `www/stories/index.json` = `{id, title, ageMin, ageMax, durationSec, lesson, sources[], audioUrl, sizeBytes, reviewedBy[], version}`. Ses dosyaları APK'ya konmaz (boyut); uzaktan indirilir.
- **Çalma:** mevcut `cal()` (`core.js:281`) tek dosya içindir ve ekran kapanınca durur. Yeni oynatıcı ayrı yazılır.
- **Ekran kapalıyken çalma (ana teknik risk):** Android WebView arka planda sesi keser. Ön plan servisi + medya oturumu veren bir Capacitor eklentisi gerekir. **Önce 1 günlük deneme (spike)** yapılır; olmazsa yerel bir Capacitor eklentisi yazılır.
- **Çevrimdışı:** `@capacitor/filesystem` zaten bağımlılık; bölüm indirilip yerelden çalınır.
- **Ebeveyn kontrolü:** `child-guard.js` süre sınırı çalma süresini de sayar; otomatik sonraki bölüm yok.
- **Üretim hattı:** `tools/` altında betik: senaryo (md) → ses → normalleştirme → manifest. Pilot için **insan anlatıcı** önerilir (kalite, telif, Türkçe telaffuz); yapay ses yalnız taslak içindir. Yapay ses kullanılacaksa lisans/ticari kullanım ve çocuk sesi politikası önce kontrol edilir.
- **Test:** `tools/test/smoke.js` `EKRANLAR` listesine yeni ekranlar eklenir; `npm run test:smoke`.
- **Gizlilik:** çocuk verisi toplanmaz; yalnız cihazda dinleme durumu.

## 7. Yol haritası
0. **Toplantı ve ilkeler** (1 hafta): bkz. `docs/toplanti-gundemi-sesli-hikaye.md`.
1. **Pilot içerik** (2 hafta): 3 senaryo, 1 anlatıcı, uzman/ebeveyn incelemesi. Paralel: arka plan ses spike'ı.
2. **Altyapı** (2 hafta): modül, manifest, indirme, oynatıcı, süre sınırı entegrasyonu, smoke test.
3. **Aile testi** (2 hafta): 8–10 aile, 3–10 yaş; gözlem + kısa görüşme.
4. **Yayın ve genişleme:** 10 bölümlük ilk sezon, ücretlendirme kararı.

## 8. Açık sorular (kullanıcıya ait)
- Ücretlendirme: tamamen ücretsiz mi, ücretsiz deneme + abonelik mi?
- Ses kaynağı: insan anlatıcı bütçesi var mı?
- İçerik sorumlusu / dinî danışman kim?
- Ana dil: yalnız Türkçe mi, İngilizce de var mı?

## 9. Uygulayıcıya bırakılanlar
Kişi/karakter adları, ekran görünümü, dosya adlandırması (İngilizce), indirme önbellek stratejisi ayrıntıları.
