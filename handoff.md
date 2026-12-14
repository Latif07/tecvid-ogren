# Oturum devir notu (handoff)

> Yeni oturum: önce bu dosya, sonra `CLAUDE.md` ve `docs/kod-haritasi.md`. Büyük yayından sonra ve kullanıcı "devir notu" deyince güncelle. Kısa tut. Son güncelleme: 2026-12-14, sürüm 1.0.108 (yayında).

## Hedef
Tecvid + Kur'an öğreten Türkçe uygulama (Capacitor/Android APK + PWA, saf JS, derleme yok, `www/`). Kullanıcı telefon/tablette (Samsung) deniyor; eşi gerçek kullanıcı gözlemi veriyor. Sade, kullanıcı dostu okuma/ezber/tecvid; Kur'an sesleri hep hoca kaydı (yapay ses yok).

## Son durum
- Yayında: **1.0.108** (PR #57), web CI (`web.yml`) yeşil.
- APK: 1.0.108 için derleme tetiklendi (`apk.yml`); öncesi 1.0.100. Yeniden almak için `gh api repos/Latif07/tecvid-ogren/actions/workflows/apk.yml/dispatches -X POST -f ref=main`.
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
- Flaky: son 15 web çalışmasının 5'i smoke'ta düştü; CI artık bir kez yeniden dener (`web.yml`). Kök neden açık.
- Latin okunuş (`okunus-uret.js`) kural tabanlı taslak: hamza, ihfâ, gunne, med süreleri yok; çocuk profilinde gizli. Hocaya gösterilmeli (20–30 ayet).
- VAD gerçek ortamda (hoparlör/gürültü) doğrulanmadı.
- Ses "ekran kapanınca devam" hatası: ekran kimliği belirsiz, kullanıcıdan bekliyor.
- Kelime kelime meal için lisanslı kaynak yok.

## Sıradaki adımlar
- Arayüz sadeleştirme (1.0.108'de Bugün, ilk açılış, Kur'an sekmesi bitti). Kalan: giriş/hesap 3 yerde, çocuk Yolculuk "Sesimi duyuyor musun?" kartı, Tecvid ekranı 5 kutu → 3.
- Ezber: günlük görevleri 3–5 ile sınırla; ilk 3 günde daha sık tekrar.
- Test/CI: smoke flaky kök neden, service worker çevrimdışı testi, çocuk ebeveyn kilidi testi, bulut birleştirme (`birlestir`) testi.
- Play Store hazırlığı (release keystore, gizlilik politikası, hesap); APK "yeni sürüm" kontrolü.
- Yapılacaklar tablosu (Google Sheet): 226 ve 230. satırlar eski; değiştirmeden önce kullanıcıya sor.

## Çalışma biçimi
- **Küçük, odaklı oturum:** her özellik için yeni sohbet; iş bitince kapat.
- **Odaklı test:** yalnız etkilenen ekranın akışını doğrula; tüm smoke'u yalnız birleştirme/iş bitiminde bir kez koş.
- **Ekran görüntüsü yalnız UI'de** göz kontrolü gerektiğinde; mantık/metin değişikliğinde gerekmez.
- Push kapısı: ilgili testler yeşil + (UI ise) tasarımcı kontrolü → dalı push → PR → kullanıcı onayıyla birleştir.
- Kod İngilizce, kullanıcı metni Türkçe (`t('...')`). Kısa cevap, istenmeyen refactor yok.
- Geçici betik/ekran görüntüsü scratchpad'de; Playwright + `window.__TECVID` test kancası.
