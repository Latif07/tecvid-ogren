# Oturum devir notu (handoff)

> Yeni oturum: önce bu dosya, sonra `CLAUDE.md` ve `docs/kod-haritasi.md`. Büyük yayından sonra ve kullanıcı "devir notu" deyince güncelle. Kısa tut. Son güncelleme: 2026-12-08, sürüm 1.0.101 (yayında).

## Hedef
Tecvid + Kur'an öğreten Türkçe uygulama (Capacitor/Android APK + PWA, saf JS, derleme yok, `www/`). Kullanıcı telefon/tablette (Samsung) deniyor; eşi gerçek kullanıcı gözlemi veriyor. Sade, kullanıcı dostu okuma/ezber/tecvid; Kur'an sesleri hep hoca kaydı (yapay ses yok).

## Son durum
- Yayında: **1.0.101** (PR #53), web CI (`web.yml`) yeşil.
- APK en son **1.0.90** için alındı; 1.0.91–1.0.101 alınmadı → gerekirse `gh api repos/Latif07/tecvid-ogren/actions/workflows/apk.yml/dispatches -X POST -f ref=main`.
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
- Sürüm notu saatini elle uydurma; `sa: '00:00'` yer tutucu bırak (CI gerçek saati yazar).
- Commit sonu: `Co-Authored-By: <bu oturumun modeli> <noreply@anthropic.com>` + `Claude-Session: <URL>`.
- GitHub GraphQL kapalı → PR aç/birleştir yalnız `gh api` REST.

## Bilinen sıkıntılar
- Flaky: "kelimeye dokununca kelime kartı…" testi CI'da bir kez düştü, tekrar koşunca geçti.
- VAD gerçek ortamda (hoparlör/gürültü) doğrulanmadı.
- Ses "ekran kapanınca devam" hatası: ekran kimliği belirsiz, kullanıcıdan bekliyor.
- Kelime kelime meal için lisanslı kaynak yok.

## Sıradaki adımlar
- 1.0.101'i telefonda dene (continue-first Kur'an sekmesi, "bakara 187" arama, yeni ezber adımları) ve geri bildirim ver.
- İsteğe bağlı: 1.0.101 APK derle.
- Ayet kartında "Tecvidini çalış"/"Tam ekran ayet" hâlâ ayrı ekran; kart içi açılır bölüme çevrilebilir.
- Dualar + Müezzinlik iki ayrı giriş (birleştirilmedi).

## Çalışma biçimi
- **Küçük, odaklı oturum:** her özellik için yeni sohbet; iş bitince kapat.
- **Odaklı test:** yalnız etkilenen ekranın akışını doğrula; tüm smoke'u yalnız birleştirme/iş bitiminde bir kez koş.
- **Ekran görüntüsü yalnız UI'de** göz kontrolü gerektiğinde; mantık/metin değişikliğinde gerekmez.
- Push kapısı: ilgili testler yeşil + (UI ise) tasarımcı kontrolü → dalı push → PR → kullanıcı onayıyla birleştir.
- Kod İngilizce, kullanıcı metni Türkçe (`t('...')`). Kısa cevap, istenmeyen refactor yok.
- Geçici betik/ekran görüntüsü scratchpad'de; Playwright + `window.__TECVID` test kancası.
