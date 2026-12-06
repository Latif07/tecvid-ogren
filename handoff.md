# Oturum devir notu (handoff)

> Yeni oturum önce bu dosyayı, sonra `CLAUDE.md`'yi okur. **Haftalık güncelle** (her pazartesi): "Son durum", "Sıradaki adımlar" ve başlıktaki tarihi yenile.
> Son güncelleme: 2026-12-06

## 1. Hedef
- **A. Kıssacık** (ayrı özel depo `Latif07/kissacik`): pondipop.com'un İslami karşılığı. Ekransız/sakin, reklamsız sesli hikâye sitesi, 3–10 yaş; peygamber, Kur'an, siyer, adab ve uyku hikâyeleri. Uyku öncesi dinlenebilir.
- **B. Kıssacık ekran denetimi:** tüm ekranları kontrol et, ekran sayısını azalt, kullanıcı dostu yap. Gerekirse sayfalar baştan yazılır (büyük toplantı kararı bekliyor). **Not:** tecvid-ogren uygulaması (Kur'an/ezber) bu işin konusu DEĞİL; kullanıcı "ezber modu yanlış oldu, es geç; bu kısa hikâye uygulaması, Kur'an değil" dedi.

## 2. Son durum
**Kıssacık (çalışıyor, özel):**
- 25 hikâye, 6 kategori, 169 Piper sesli kayıt (`tr_TR-dfki`, erkek, orta kalite, **ticari kullanım yok**).
- Uyku modu, fon sesi (rüzgâr/yağmur), zamanlayıcı, kayıt stüdyosu (`record.html`).
- Ayarlar (⚙️): ses kaynağı, ses modu (Uyku/Sakin/Normal), ana sayfa düzeni, ebeveyn seçenekleri. 31 test geçiyor.
- Özel önizleme: https://claude.ai/artifact/QkHg8WkcKeuSYF8sdLjfac
- GitHub Pages **açılamadı**: depo özel + ücretsiz plan. Çözüm: depoyu public yap ya da ücretli plan. Adres 404 veriyor.

**Ekran denetimi:** başlamadı. Yanlışlıkla tecvid-ogren uygulamasına bakıldı ve bir ezber sekmesi denendi; geri alındı, depoda değişiklik yok (yalnız bu dosya ve `CLAUDE.md` bağlantısı).

## 3. İlgili dosyalar
| Yer | Ne |
|---|---|
| `Latif07/kissacik` `docs/` | Site: `index.html`, `app.js`, `settings.js`, `stories.js`, `style.css`, `record.html`, `audio/` |
| `kissacik/tools/build_audio.py` | Ses üretimi (`--engine piper\|openai`, `--enable`) |
| `kissacik/tools/test/site.js` | Playwright testi: `NODE_PATH=$(npm root -g) node tools/test/site.js` |
| `kissacik/notes/` | Tasarım notu, toplantı gündemi |
| bu depo `CLAUDE.md`, `docs/kod-haritasi.md` | Uygulama kuralları, ekran/ad haritası |
| bu depo `site/`, `docs/superpowers/specs/…islami-sesli-hikaye…`, `docs/toplanti-gundemi-sesli-hikaye.md` | Kıssacık'ın **eski** prototipi (Kıssacık deposu bunun yerine geçti; silinebilir) |

## 4. Yapılan değişiklikler (özet)
1. Pondipop incelendi; tasarım ve toplantı gündemi yazıldı.
2. Prototip site, test, kayıt stüdyosu; sonra ayrı `kissacik` deposuna taşındı.
3. 25 hikâye kategorilere ayrıldı; sakin Türkçe ses seçimi (cihaz sesi), ses yoksa sessiz not.
4. Piper ile 169 mp3 üretildi ve siteye gömüldü.
5. Uyku modu, fon sesi, zamanlayıcı; ardından Ayarlar sayfası (bu en son iş).
6. Eski prototip dalı `ccr-6d523ef7-awa5vh` yerelde silindi; uzakta proxy silmeye izin vermedi, o yüzden bu dal bu belge için yeniden kullanıldı.

## 5. Ne tutmadı / yanlış varsayımlar
- **"Cihaz sesi yeter" varsayımı yanlıştı.** Boş ortamlarda `speechSynthesis` var ama ses yok; hikâye saniyeler içinde "bitiyordu". Düzeltme: okuma süresi zamanlayıcısı (65 ms/karakter, en az 3 sn) ve yalnız Türkçe ses kullanma.
- **"Piper'da başka Türkçe ses var" varsayımı yanlıştı.** Sadece `dfki` var (erkek). Ek ses için başka motor gerekir.
- **Ücretsiz Edge-TTS** kurulumu (`pip install edge-tts`) güvenlik denetimince reddedildi; dolaşılmadı.
- **OpenAI TTS:** anahtar kayıtlı ama hesapta kredi yok (429). Anahtarı silmeyi düşün.
- **ElevenLabs** önerildi, henüz denenmedi.
- **Yanlış varsayım:** "ekranları kontrol et / ezber modu" isteğini tecvid-ogren uygulaması sandım; kullanıcı Kıssacık'tan söz ediyordu. Belirsiz isteklerde önce hangi uygulama olduğunu sor.
- GitHub Pages API'si proxy tarafından 403; Pages'i yalnız kullanıcı açabilir.
- Ses kalitesini ve Arapça kelime okunuşunu **duyamıyorum**; kullanıcı dinlemeli. Hikâyelerin dinî incelemesi yapılmadı.
- Test tuzakları: oynatıcı açıkken başka tık engellenir (önce `#p-close`); gerçek `SpeechSynthesisUtterance` düz nesne sesi reddeder (testte sınıf değiştirilir); ay simgesi ⚙️ düğmesini örtüyordu (z-index ile giderildi).
- Sandbox: `publish_files` yalnız bu depodaki ve scratchpad'deki dosyaları okur; artifact en çok 256 dosya.

## 6. Sıradaki adımlar
1. **Kıssacık ekran denetimi:** ekranlar şimdi ana sayfa, oynatıcı, ayarlar, ebeveyn sorusu, bitiş kartı, kayıt stüdyosu. Her ekranı ekran görüntüsüyle gez, gereksizi çıkar (ör. oynatıcıdaki fon sesi/zamanlayıcı ve Ayarlar tekrarını sadeleştir), kısa rapor + karar (yama mı, yeniden yazım mı).
2. Kullanıcıdan: GitHub Pages için depoyu public yapıp yapmayacağı ya da plan.
3. Ses: ElevenLabs denenecekse hesap + anahtar (`request_credential`), `api.elevenlabs.io` izni, `build_audio.py`'ye `--engine elevenlabs`, 1 paragraf örnek. Tüm hikâyeler ~13.400 karakter.
4. Kullanıcı: ses kalitesini dinle, hikâyelerin dinî incelemesini yaptır.
5. Eski prototip dalını/`site/` klasörünü ve diğer `ses-deneme*`, `test-ses` dallarını (kullanıcı karar versin) temizle.
6. Bu dosyayı güncelle.
