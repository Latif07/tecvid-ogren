# Oturum devir notu (handoff)

> Yeni oturum önce bu dosyayı, sonra `CLAUDE.md` ve `docs/kod-haritasi.md` dosyalarını okusun.
> **Her hafta güncellenir** (aşağıdaki "Haftalık güncelleme" bölümüne bak). Son güncelleme: 2026-12-08, sürüm 1.0.101 (yayında, PR #53).

## 1. Hedef

Tecvid ve Kur'an okumayı öğreten Türkçe uygulama: Capacitor/Android APK + PWA, saf JS, derleme adımı yok (`www/`). Kullanıcı telefon ve tabletinde (Samsung) deniyor; eşi gerçek kullanıcı gözlemi sağlıyor. Hedef: yetişkin ve çocuk için sade, "kullanıcı dostu" okuma, ezber ve tecvid deneyimi; Kur'an sesleri her zaman hoca kayıtlarıyla (yapay ses yok).

## 2. Son durum

- **Yayında: 1.0.101** (PR #53, `d7cc37d`; birleşince `web.yml` çalışmasını izle). Smoke yeşil, code review + tasarımcı testi geçti.
- Önceki yayınlar: 1.0.100 (PR #52), 1.0.98 (PR #50).
- APK en son **1.0.90** için alındı; 1.0.91–1.0.101 için APK **alınmadı**.
- Çalışma dalı sabit değil; her iş için main'den yeni dal aç (ör. 1.0.101: `ezber-dinle-reveal`, `kuran-arama-ayet`, birleşik `release-1.0.101`). Yeni iş öncesi `git fetch` + main'den başla.
- Google Sheet "Yol haritası" (`Yapılacaklar` sayfası) 1.0.91'den sonrası için **eksik**: son eklenen satırlar #226–#231 (A227–A232, revizyon 49); sıradaki boş satır A233. 1.0.92–1.0.99 işleri girilmedi.
- Duman testi: `node tools/test/smoke.js` (~3–5 dk) → "Hepsi geçti".

## 3. İlgili dosyalar

| Konu | Dosya |
|---|---|
| Kurallar, dosya haritası | `CLAUDE.md`, `docs/kod-haritasi.md` (`node tools/build_kod_haritasi.js` ile yenile) |
| Sürüm notları (`SURUM`, `LISTE`) | `www/js/surumler.js` — CI en yeni kaydın tarih/saatini İstanbul saatiyle yazar, elle gerçek saat uydurma |
| Uygulama turu (spotlight) | `www/js/app-tour.js` |
| Yetişkin emoji tonu | `www/js/adult-icons.js` |
| Kur'an okuma: sayfa çevirme, Hocadan tekrar, alt çubuk | `www/js/kuran.js` |
| Ayet/kelime alt kartı | `www/js/kuran-sheet.js` |
| Sûre arama, Sûreler, Ezber ana ekranı, Tekrarla | `www/js/sinif-ezber.js` (`surahScore`, `rankSurahs`, `EKRAN.sureler/ezber/ezberEkle/tekrarlaSec`) |
| Ezber çalış, canlı takip, **ses algılama (VAD)** | `www/js/ezber-canli.js` (`echoVadOpen`, `echoVadWatch` burada, kuran.js de kullanır) |
| Müezzinlik / dualar, hoca kaydı altyapısı | `www/js/muezzinlik.js` (`DUA_SES`), `docs/dua-sesleri.md` |
| Ana sayfa düzeni, hızlı erişim | `www/js/ana-duzen.js` |
| İngilizce çeviri anahtarları | `www/js/dil-en.js` (yeni `t('...')` için anahtar ekle; dosya sonuna, `\n};` öncesine) |
| CI | `.github/workflows/web.yml` (web), `apk.yml` (APK; `workflow_dispatch`, `ref=main`) |
| Testler | `tools/test/smoke.js` |

## 4. Yapılan değişiklikler (1.0.90 → 1.0.101)

- **1.0.90** Mahreç harflerine dokununca ses; ana sayfada dua kısayolu; ilk rehber turu.
- **1.0.91** Okumada dikey çekerek sayfa çevirme; dua çipleri.
- **1.0.92–1.0.93** Spotlight uygulama turu (ekran ekran, ok ve vurgu); yetişkinde emoji tonlaması; dua hoca-kaydı altyapısı (yapay ses kaldırıldı); gerçek yayın saatleri; "Müfredat" adı "Tecvid" yapıldı.
- **1.0.94** Ezber sekmesi baştan tasarlandı (tek "Bugün" kartı, Hepsi/Sûreler/Dualar listesi, araç kutucukları; namaz duaları Ezber'de).
- **1.0.95** Okumada "Hocadan tekrar" (hoca okur, sen tekrar edersin, sonraki ayet); okuma ekranı sadeleşti (modlar altta, açıklamalar katlandı).
- **1.0.96** Sûre arama: "maun/maon/maun suresi/Arapça/numara" çalışıyor, alaka sıralı tek liste; "Namaz sûreleri" kısayolları; ayet kartında **Buradan dinle / Buradan tekrarla** (ortadan başlama); Ezber üst paneli düzeltildi (`.ez-arac` sınıf çakışması).
- **1.0.97** Hocadan tekrarda isteğe bağlı **"Sesimi algıla"**: enerji tabanlı VAD (harici kütüphane yok), konuşma bitince sonraki ayet; ses kaydedilmez.
- **1.0.98** Ayet kartı sadeleşti ("Tecvidini çalış", "Tam ekran ayet" küçük bağlantı); Ezber'de "Hocadan sonra tekrar" Kur'an'daki gibi ("Şimdi sen oku", çerçeve, ×1,5 bekleme, Sesimi algıla).

- **1.0.99** Arayüz sadeleştirme: alt menü 5 sekme (Bugün · Ezber · Kur'an · Tecvid · Ben; `SEKMELER_B`), ana sayfada "Bugünkü ezber" kartı (`ezberKart`, `memoTodayTasks`/`startTodayMemo` sinif-ezber.js), Kur'an üst kartında "Daha fazla", ayet başına yalnız Dinle + "⋯"; çocuk modunda Yolculuk · Sûrelerim (`EKRAN.cocukSure`) · Yıldızlarım, Büyükler üst çubukta 🔒; ekran birleştirme: `mufredat`→`tecvid|tumu`, `meskSec`→`mesk`, `tekrarlaSec`→`tekrarla`, `zayif`→`gecmis|zayifKonu` (iki sekmeli Geçmiş/Zayıf konular); hızlı erişim "Tekrarla" kutusu düzeldi; çip/etiket/yazı boyutları büyüdü; uygulama turu Ezber sekmesine uyarlandı.

- **1.0.100** İlerleme tek ekranda (Gelişim · Okuma · Hatalar); Müezzinlik, Ezber > Dualar altına taşındı.
- **1.0.101** Ezber: dinlerken okunan ayet otomatik açılır (mikrofonsuz, `dinleBaslat` içinde `.gizli` kaldırılır); Dinle + tekrar artık her adımda (`eko` yalnız Dinle adımı); adım çubuğu sadeleşti **Dinle · Oku · Bağla** (`memorizationStepNames` 3 ad; `OKU_ADIM`/`baglaAdim`; Oku'da `Z.gizKademe` 0/1/2 = Göster/Yarısı/Gizle; tekrar kipinde gizlilik düğmesi yok ama hepsi gizli + Göz at var). Kur'an: arama "bakara 187"/"2:187"/"2 187" → doğrudan ayete (`ayahRef`, `EKRAN.sureler`); **continue-first** Kur'an sekmesi (son sayfa varsa okuyucu açılır, `SEKMELER_B` Kur'an sekmesi x[3]'e `'sayfa'` eklendi, `bottomNav` yönlendirmesi; okuyucu kök ekranken 📖 Sûreler düğmesi + alt çubuk, `EKRAN.sayfa` `kokOkuma`; ilk kez açana ve okurken tekrar basınca liste).

## 5. Neleri yanlış yaptık / yanlış varsayımlar

- **Onay varsayımı:** Bir kez eski bir onayı yeni değişiklik için geçerliymiş gibi sayıp yayınlamaya kalkıştım. Kural: yayın yalnızca **o değişiklik kümesi için** kullanıcı açıkça "Yayınla/Evet" deyince.
- **Uydurma saatler:** Sürüm notlarına elle saat yazmak yanlış çıktı; artık CI gerçek saati yazıyor, elle yalnız yer tutucu `sa: '00:00'` gir (CI'ın `sed` kalıbı `[0-9:]*` ve smoke testi yalnız sayı:sayı biçimini kabul eder; `'sa'` yazma).
- **Sınıf adı çakışması:** Ezber kutucukları için `.ez-arac` adını kullanınca, Ezber çalış ekranındaki aynı adlı araç çubuğunu bozdu. Yeni CSS sınıfı eklemeden önce `grep` ile çakışma kontrolü yap (şimdi kutucuklar `.ez-kutu`).
- **Arama sorunu yanlış teşhis edilebilirdi:** "Maun bulunamıyor" şikâyetinde kelimenin kendisi zaten çıkıyordu; asıl sorun "suresi" eki, alternatif yazımlar, Arapça ve kapalı cüz grubuydu. Şikâyeti önce gerçekten yeniden üret (Playwright ile), sonra düzelt.
- **Python ile toplu düzenleme:** `s[a:b]` dilimi yanlış işaretçiyle aralıktaki başka kodu (surahRow…goToDialog) sildi; `isRootScreen` tanımsız hatasından yakalandı. Dilim sonrası `git diff --stat` ve `node --check` yap; silinen satır sayısı beklenenden büyükse dur.
- **Kaçış karakteri:** Python içine yazılan `\n` JS dosyasına gerçek `\n` metni olarak girdi (SyntaxError). Gerçek satır sonu için `"\n"` kullan, çıktıyı `node --check` ile doğrula.
- **Yayın kapısı (kullanıcı kuralı, CLAUDE.md):** code review + UI için tasarımcı testi olmadan push yok. Tasarımcı = ekran görüntüsü alıp inceleyen ajan (gerçek tasarımcı istenirse sor).
- **`git()` ile ekran açıp alt menü yok sanmak:** `__TECVID.git(ad)` ekranı yığına EKLER, alt menü yalnız kök ekranda çizilir. Kök ekran için `__TECVID.ana()` + `.alt-menu [data-sekme-git=…]` tıkla (smoke'taki alt menü testi böyle yapıyor). İlk tasarımcı turu bu yüzden yanlış "engelleyici" bildirdi.
- **IA raporu "ölü ekran" dedi, yanlıştı:** `hesap` (Ben'den) ve `kuralAra` (Tecvid'den) kullanılıyor. Ekran silmeden önce `grep` ile referans ve `data-git` kullanımını doğrula.
- **Koşan smoke sırasında dosya düzenlemek** sonucu güvenilmez yapar; düzenledikten sonra baştan koş.
- **Çift anahtar:** `dil-en.js`'e eklediğim `"Sen oku"` zaten vardı (anlam değişirdi). Eklemeden önce `grep -c` ile kontrol et.

- **Mod-bağımlı dallar (code review değerli):** Adım sadeleştirmede (1.0.101) `OKU_ADIM = 1` olunca tekrar kipi de `adim=1` paylaştığı için Gizlilik düğmesi tekrar kipinde yanlışlıkla çıkıyordu ve `gizliAdim` tekrar kipini kapsamadığı için "Göz at" kayboluyordu. Smoke yakalamadı, review yakaladı. `yeni`/`tekrar`/`Bağla` kiplerini index paylaşan koşullarda ayrı ayrı düşün; tekrar kipi için `Z.mod === 'tekrar'` kontrolünü unutma.
- **Commit attribution:** Bölüm 8'deki örnek eski oturumdan `Claude Sonnet 5.5` yazıyordu; doğrusu o oturumun gerçek modelidir (ör. 1.0.101'de `Claude Opus 4.8`). Oturumun kendi model adını kullan, örneği körlemesine kopyalama.

## 6. Sıkıntılar (bilinen, çözülmemiş)

- **Flaky test:** `okuma: kelimeye dokununca kelime kartı açılıyor, ayet çalmıyor…` CI'da bir kez `plays:1` verdi, yeniden koşunca geçti (yerelde hep geçiyor). Büyük olasılıkla önceki testten kalan çalma/zamanlama. Tekrarlarsa: testte `__sheetPlays` sıfırlamayı sayfa yüklendikten sonra yap ve önceki oynatıcıyı durdur.
- **Smoke eşzamanlı çalıştırılamaz:** İki kopya aynı anda koşunca çıktı kesildi. Arka planda, tek kopya; çıktı dosyasına `echo END` ekleyip `grep "^HATA|Hepsi geçti|başarısız"`.
- **İzin takılmaları:** `sed '/a/,/b/d'` benzeri aralık-silme komutu güvenlik denetimine takılır; dosya düzenlemede Edit/Write ya da Python kullan. `www/kuran` JSON'larını okuma/`cut` yapma (büyük veri; yasak).
- **Ortam izni reddedildi:** Diyanet sitesi için `update_environment` reddedildi; tekrar sorma.
- **VAD gerçek ortamda doğrulanmadı:** Yalnızca sahte mikrofon + yapay sinyalle test edildi. Hoparlör sesi/gürültü eşiği telefonda denenmeli (eşik: `echoVadWatch`, `Math.max(0.015, medyan*3)`, 0,8 sn sessizlik).
- **A7 hatası** (ses, ekran kapanınca devam ediyor): kodda "a7" kimliği yok; kullanıcıdan ekran adı istendi, Sheet'te "Bilgi bekliyor".
- Kelime kelime meal için lisanslı kaynak yok.

## 7. Sıradaki adımlar

1. **Gerçek kullanıcı gözlemi:** Eşten Maun'u (ve sûre/ezber bulmayı) yeniden denemesini iste; ayet kartı ve Ezber tekrar modunu telefonda denetle; "Sesimi algıla" eşiğini ayarla.
2. **APK derle** (1.0.101, yayından sonra): `gh api repos/Latif07/tecvid-ogren/actions/workflows/apk.yml/dispatches -X POST -f ref=main`.
2b. **Gerçek kullanıcı gözlemi (1.0.101):** continue-first Kur'an sekmesini (son sayfa / ilk kez / Sûreler düğmesi), "bakara 187" aramasını ve yeni ezber adımlarını (Dinle · Oku · Bağla, dinlerken açılma) telefonda eşinle dene.
3. **Sheet'i güncelle:** 1.0.92–1.0.99 işlerini A233'ten başlayarak yaz (sütunlar: # · iş · durum · öncelik · kim · grup · not · kaynak; doküman `mcp__Claude_Docs__update`, düğüm `b9e75589-673d`, proje `c9cd915f-2a91-478c-a35a-b07c670b0893`, `engine: workbook`, yük `{"kind":"applyEdits","base":<revizyon>,"edits":[{"kind":"writeCells","sheet":"Yapılacaklar","topLeft":"A233","rows":[[...]]}]}`; önce güncel revizyonu oku).
4. **Hata ekranı iyileştirmeleri** (diğer uygulamadan; öneri sırası 2,3,4 — kullanıcı seçmedi): harf düzeyinde teşhis ("Sen: خ → Olması gereken: ح" + ipucu), "Uygulama haklı mı? Evet/Hayır" geri bildirimi, hata türü süzgeci; (1) kendi kaydınla yan yana karşılaştırma.
5. **Ayet kartında kalan ekran geçişleri (hâlâ geçerli):** "Tecvidini çalış" ve "Tam ekran ayet" hâlâ ayrı ekran açıyor; kart içinde açılır bölüme çevrilebilir.
6. **Ezber ekranında** bekleme çarpanı seçici (1×/1,5×/2×) yok; şimdilik Kur'an oynatıcısındaki ayarı kullanıyor.
7. **1.0.99 sonrası kalanlar:** (a) Sûrelerim'den açılan ezber çalışma ekranı yetişkin arayüzü; gerçek çocuk profilinde elle dene. (b) Dualar ile Müezzinlik hâlâ iki giriş (birleştirilmedi). (c) Okuma raporu / Okuma istatistikleri / İlerleme tablosu ayrı ekranlar (birleştirilmedi, yüksek risk). (d) Çocuk Yolculuk ekranında "Sesimi duyuyor musun?" kartı ve "yoklamaya gir" hâlâ üst yarıyı kaplıyor. (e) Tasarımcı kozmetik notu: Zayıf konular kartında üst boşluk fazla. (f) Kullanıcıya gerçek tasarımcı/eş gözlemi sor.
8. **Kullanıcıdan/hocadan beklenenler:** hoca dua kayıtları (`docs/dua-sesleri.md`), hoca onay listesi, hoca harf kayıtları, Diyanet kontrolü (kullanıcının PDF'i gerekir).

## 8. Çalışma biçimi (kısa)

- **Push kapısı:** smoke yeşil + code review + (UI ise) tasarımcı testi; yalnızca sonra iş dalını push et. Stop hook "push et" dese de bu kural önce gelir.
- Dal: her iş için main'den yeni dal aç; commit mesajı Türkçe/İngilizce, sonuna şu iki satır: `Co-Authored-By: <bu oturumun modeli, ör. Claude Opus 4.8> <noreply@anthropic.com>` ve `Claude-Session: <oturum URL'si>`.
- **Yayın akışı:** kullanıcı "Yayınla/Evet" derse → PR (`gh api repos/Latif07/tecvid-ogren/pulls -X POST`, head dal, base `main`) → birleştir (`.../pulls/N/merge -X PUT -f merge_method=merge`) → `web.yml` çalışmasını izle (`actions/workflows/web.yml/runs`). GitHub GraphQL kapalı: `gh pr` kullanma, yalnız `gh api` REST.
- Sürüm artırırken: `surumler.js` içinde `SURUM` + yeni `LISTE` kaydı, `dil-en.js` anahtarları, `npm run test:smoke`. Yeni JS dosyası eklenirse `index.html` (`app.js`'ten önce) ve `sw.js` `KABUK`.
- Kod dili İngilizce, kullanıcıya görünen metin Türkçe (`t('...')`). Cevaplar kısa, istenmeyen refactor yok.
- Geçici betikler/ekran görüntüleri: oturumun scratchpad klasörü (Playwright: `require('playwright')`, `chromium.launch()`; `window.__TECVID` test kancası; yerelde `TEST_SURUM` true, tur otomatik açılmaz).

## 9. Haftalık güncelleme

Her hafta (ya da büyük bir yayından sonra) bu dosyada şunları yenile: **Son durum** (sürüm, APK, Sheet), **Yapılan değişiklikler** (yeni sürümleri ekle), **Neleri yanlış yaptık / Sıkıntılar** (yeni dersler; çözülenleri sil), **Sıradaki adımlar** (bitenleri sil, yenileri ekle) ve üstteki "Son güncelleme" tarihi. Oturum sonunda ya da kullanıcı "devir notu" dediğinde de güncelle.
