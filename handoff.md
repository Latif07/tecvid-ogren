# Oturum devir notu (handoff)

> Yeni oturum: önce bu dosya, sonra `CLAUDE.md` ve `docs/kod-haritasi.md`. Büyük yayından sonra ve kullanıcı "devir notu" deyince güncelle. Kısa tut. Son güncelleme: 2027-01-02, sürüm 1.0.151.

## Hedef
Tecvid + Kur'an öğreten Türkçe uygulama (Capacitor/Android APK + PWA, saf JS, derleme yok, `www/`). Kullanıcı telefon/tablette (Samsung) deniyor; eşi gerçek kullanıcı gözlemi veriyor. Sade, kullanıcı dostu okuma/ezber/tecvid; Kur'an ve Arapça harf/hecelerde yalnız insan sesi (yapay ses yok; Türkçe sesli yönergeler cihaz sesi).

## Son durum
- Yayında: **1.0.151** (web + APK, 2027-01-02). `[apk]` başlıklı birleştirme APK üretir.
- Okuma hedefi tektir: `S.kuran.goalKind` (`kuran.js` `READING_GOALS`); diğer hedef alanları 0 tutulur.
- İzin: küçük düzeltmeler testler geçince sormadan yayınlanır; yeni özellik, dinî içerik, veri ve izin işleri sorulur.
- Kilit ekranı denetimi: `lock-controls.js`; APK'da `@capgo/capacitor-media-session` eklentisi (ön plan servisi izni). Hizmet arka planda başlatılmaz ve hemen durdurulmaz, yoksa uygulama çöker.
- Sürüm/değişiklik geçmişi **`www/js/surumler.js` LISTE**'de — oraya bak.
- Smoke: `node tools/test/smoke.js`.

## Önemli dosyalar
- Kurallar/harita: `CLAUDE.md`, `docs/kod-haritasi.md` (`node tools/build_kod_haritasi.js` ile yenile).
- Ezber: `sinif-ezber.js` (arama, Sûreler, Ezber ana), `ezber-canli.js` (ezber çalış, canlı takip/VAD).
- Kur'an: `kuran.js` (okuma sayfası, alt çubuk), `kuran-sheet.js` (ayet/kelime kartı).
- Çeviri: `dil-en.js`. Sürüm: `surumler.js`. CI: `.github/workflows/web.yml`, `apk.yml`.

## Dersler (tekrarlama)
- Yayın yalnız o değişiklik için kullanıcı açıkça "yayınla" deyince.
- Yeni CSS sınıfı/üst düzey ad eklemeden önce `grep` ile çakışma kontrolü (ör. `.ez-arac`).
- `dil-en.js`'e anahtar eklemeden önce `grep -c` (çift anahtar).
- Mod paylaşan index'lerde (yeni/tekrar/Bağla) her kipi ayrı düşün (1.0.101'de tekrar kipi gizlilik düğmesi hatası review'da yakalandı).
- Şikâyeti önce Playwright ile yeniden üret, sonra düzelt.
- Sürüm notu saatini elle uydurma; `sa: '00:00'` yer tutucu bırak (CI gerçek saati **UK saatiyle** yazar; `Europe/London`, branch'te, bir sonraki yayında `main`'e girer).
- Commit sonu: `Co-Authored-By: <bu oturumun modeli> <noreply@anthropic.com>` + `Claude-Session: <URL>`.
- GitHub GraphQL kapalı → PR aç/birleştir yalnız `gh api` REST.

## Bilinen sıkıntılar
- Smoke: 2026-12-22'de 16/16 yerel koşu geçti (tek çekirdek, yavaşlatılmış CPU dahil), ara sıra düşme tekrarlanmadı; CI'daki yeniden deneme kaldırıldı. Eski düşmelerin çoğu gerçek hataydı.
- Latin okunuş (`okunus-uret.js`) kural tabanlı taslak: hamza, ihfâ, gunne, med süreleri yok; çocuk profilinde gizli. Hocaya gösterilmeli (20–30 ayet).
- VAD gerçek ortamda (hoparlör/gürültü) doğrulanmadı.
- Ses "ekran kapanınca devam" hatası: ekran kimliği belirsiz, kullanıcıdan bekliyor.
- Kelime kelime meal için lisanslı kaynak yok.

## Sıradaki adımlar
- 1.0.145 (yayınlandı): ekrandan çıkınca ses kaydı kapanır. Yeni kayıt kodu `openScreenMic(audio, düğme)` + `dropOnLeave(...)` (core.js) kullanmalı; doğrudan `getUserMedia` yok. Rapordaki sekiz tasarım önerisi de bu sürümde uygulandı (Tecvid, Ezber, Testler, seviye soruları `seviyeTespit`, uzun test `seviyeUzun`). Kalan: Bakara listesini bölüm bölüm açmak, hece kayıtları, hoca onayları, Firebase yorum kuralı.
- **Bekliyor:** `firestore.rules` içindeki `feedback` kuralı Firebase konsoluna yüklenmedi; yüklenene kadar "Yorum yaz" gönderemez ("gönderilemedi" der). Aynı kural bütün uygulamaların yorumunu alır (`app` = uygulama adı, yoksa Kur'an Yolum); okuma: Firestore → Data → `feedback`.
- 1.0.140: hoca kayıt ekranı (`letter-recording.js`, `?kayit=1`: kaydet → Kontrol et → Kayıtları gönder = zip + manifest.json). Zip gelince: onaylıları mp3'e çevir, `www/sesler/harf` + `liste.json`. Hocanın yayın onayı alınmalı. Gerçek telefonda denenmedi: APK paylaşımı, kayıt kalite eşikleri.
- Kayıt gelene kadar harekeli heceler ve lâm-elif çoğunlukla sessiz. Harf kayıtları `www/harf` (MIT, okuyan bilinmiyor, hoca sesi denmez).
- Sahibi Diyanet'ten Elif-Ba ses izni isteyecek; izin gelmeden Diyanet sesi depoya girmez (web ve APK herkese açık).
- 1.0.139: Harf Bahçesi, İkiz Harfler, Kelime Köprüsü, Âyet Avcısı (`child-games.js`); kelime sesleri gerçek telefonda denenmedi.
- 1.0.137: toplantı tutanağı kaldırıldı (kayıtlı veri `tecvid-ogren.meetings.v1` cihazda duruyor, silinmez); sahibi uygulamada yalnız Kur’an ile ilgili şeyler istiyor. Birleştirme mesajına asla "[skip ci]" girmesin (yayın çalışmaz).
- 1.0.135: Ramazan Yolu + Ramazan hatmi (`ramadan.js`; tarih `SPECIAL_DAYS`, yalnız 2027; pencere Ramazan’a 30 gün kala). 2028 tarihleri eklenmeli. 8 Şubat 2027 Diyanet sayfasından teyit edilmedi; 1–7 Şubat gerçek telefonda deneme.
- 1.0.134: Büyüğüme Okuyorum + inci sandığı (`child-recite.js`), İnci Dalgıcı (`child-games.js`). İnci/ödül/Ramazan ilerlemesi yalnız cihazda (`S` dışında). 1.0.136: Ayet Treni, Harf Gökyüzü de eklendi (gerçek telefonda ses denenmedi).
- 1.0.133: gün anahtarları yerel tarih (`localDateKey`, core.js); hatim günlük payı gün başında sabit.
- 1.0.119: haftalık veli özeti = `EKRAN.ebeveynOzet` yenilendi (`childWeek()`: son 7 gün + önceki 7 gün, çalışılanlar; durakta `last`/`first`, harf karışması günlük `cocuk.hataGun`; `childWeekText()` paylaşım metni). `birlestir` çocuk dakikalarını (`cocuk.sure`) da birleştirir.
- 1.0.118: okuma oynatıcısında ayet tekrarı (🔁 1/3/5/10/∞, `S.ayar.ayahRepeat`; ∞ kaydedilmez) ve kâri adına dokununca `reciterSheet()` (kuran-sheet.js). Oynatıcıda geçişler `cut()`/`proceed()` üzerinden (çift ses olmasın).
- 1.0.117: internetsiz Kur'an (`offline-quran.js`, yalnız web): Kur'an sekmesinde kart + Ayarlar bölümü; dosyalar `sw.js`'in `tecvid-kuran-*` önbelleğine iner (~2 MB veri), veri değişince eksikler açılışta sessizce tamamlanır.
- 1.0.116: hesap silme (`EKRAN.hesapSil`, `Bulut.hesapDogrula`/`hesapSil`). `accountDeleting` = silerken yükleme yok. `joinedCodes` = girilmiş bütün sınıf kodları (silme bunlarla kayıt bulur). `birlestir` artık tanımadığı alanı da korur. Sınıftan ayrılma/sınıf silme ses kayıtlarını da siler. Denenmedi: Google ile onay (web + Android), test hesabıyla bir kez denenmeli.
- Arayüz sadeleştirme bitti (1.0.108–1.0.109: Bugün, ilk açılış, Kur'an sekmesi, Tecvid 3 kutu, Bugün'den giriş kartı kalktı, çocuk ses şeridi yalnız ilk açılışta).
- 1.0.112: günlük rükû' hedefi (`k.rukuHedef`, okuma ekranı ayarlarından; kartta ilerleme), Ezber görev sınırı duaları da kapsar. Main'e ayrı oturumdan 'Ana sayfa ve alt çubuk görsel cila' (#61) girmişti; birleştirmede CSS çakışması elle çözüldü. Bekleyen: kâri kısayolu / tekrar sayacı / tam ekran alt çubuk (telefon izlenimine göre).
- 1.0.115: küçükler 15–19 ve İngilizce veri metinleri. `data-en.js` = kart/ezan/dua/mahreç/harf adı çevirileri (anahtar: Türkçe metnin aynısı; Türkçe metin değişirse burada da değiştir, eksik kalan `DATA_EN_MISSING`'e düşer, smoke yakalar). Tek ebeveyn kilidi `askParentLock()`. Sürüm notları İngilizcede de Türkçe.
- 1.0.114: denetim düzeltmeleri (liste ve kalanlar: `docs/toplanti-2026-12-22-genel.md`). `sw.js`'te sûre ve model önbellekleri ayrı, adları içerik karmasından (`KURAN_YER`/`MODEL_YER`, `web.yml` doldurur). `surahLoadFailed(ekran, no)` = açılamayan sûre + Tekrar dene. Sırada: gizlilik politikası (sahip adı/iletişim kullanıcıdan).
- 1.0.113: Kur'an sekmesi son sayfayı alt düğmeler görünür açar (`screenStack` = sureler+sayfa), ebeveyn kilidi iki yazılı sayının toplamı (+ `PARENT_GATE` açılır), 'Özet kartlar' adı, Kural ara listesi (Tecvid sekmesi), Elif-Ba adım listesi başlıkları, bugünkü ders Elif-Ba ise ana kart gizli, ilk açılışta isim alanı kartların üstünde. Durak işaretleri (2:1, 2:2, 112:1) büyük olasılıkla Diyanet yazımı, hata değil; basılı mushaftan bir kez bakılacak.
- 1.0.111: Ezber yenilendi (Şimdi kartı, Takıldıklarım, Test hazırla = `EKRAN.ezberTest`/`ezberTakildi`, tek Ayarlar paneli, görev sınırı `S.ayar.ezGorevSinir`, ilk 14 gün her gün tekrar). Kalanlar: görev sınırı dualara uygulanmıyor.
- 1.0.110: rükû' (ع) bölümleri (`ruku.js`, Hint-Pak 556 rükû'; vakıf işareti değildir), hizb, iniş sırası, ayet ekranı hız düğmesi. Okuma raporunda "Düzeltilecek ayetler" (son okuyuş esas), ezber/sûre ekranında kelime dokununca Latin kart.
- Kur'an sekmesi referans uygulamadan kalanlar: rükû' bazlı günlük hedef (1–3 rükû'), kâri seçimi/tekrar sayacı/tam ekran alt çubuğu, tefsir (lisanslı kaynak şart), ayet sesi indirme (sûre bazında zaten var).
- Hizb sayımı referans uygulamayla farklı (Bakara 211: biz 4, o 3); quran-meta verisini kullanıyoruz.
- Ezber: günlük görevleri 3–5 ile sınırla; ilk 3 günde daha sık tekrar.
- Test/CI: service worker çevrimdışı testi, çocuk ebeveyn kilidi testi, bulut birleştirme (`birlestir`) testi.
- Play Store hazırlığı (release keystore, gizlilik politikası, hesap); APK "yeni sürüm" kontrolü.
- Yapılacaklar tablosu (Google Sheet): 226 ve 230. satırlar eski; değiştirmeden önce kullanıcıya sor.

## Çalışma biçimi
- **Küçük, odaklı oturum:** her özellik için yeni sohbet; iş bitince kapat.
- **Odaklı test:** yalnız etkilenen ekranın akışını doğrula; tüm smoke'u yalnız birleştirme/iş bitiminde bir kez koş.
- **Ekran görüntüsü yalnız UI'de** göz kontrolü gerektiğinde; mantık/metin değişikliğinde gerekmez.
- Push kapısı: ilgili testler yeşil + (UI ise) tasarımcı kontrolü → dalı push → PR → kullanıcı onayıyla birleştir.
- Kod İngilizce, kullanıcı metni Türkçe (`t('...')`). Kısa cevap, istenmeyen refactor yok.
- Geçici betik/ekran görüntüsü scratchpad'de; Playwright + `window.__TECVID` test kancası.
