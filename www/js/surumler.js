// Sürüm ve yenilikler. Yeni sürümde: SURUM'u artır, LISTE'nin başına ekle.
// APK derlemesi versionName'i ve Releases notunu buradan alır; web yayını YAYIN_YER'i yayın numarasıyla değiştirir.
(function () {
  const SURUM = '1.0.151';
  const YAYIN = 'YAYIN_YER';
  const LISTE = [
    { s: '1.0.151', t: '2027-01-02', sa: '15:00', l: [
      'Günlük okuma hedefini sen seçiyorsun: ayet, sayfa, rükû\' ya da hedefsiz. Her ekranda aynı tek hedef görünür',
    ] },
    { s: '1.0.150', t: '2027-01-02', sa: '12:00', l: [
      'İlk açılıştaki uygulama turu 11 adımdan 4 adıma indi',
    ] },
    { s: '1.0.149', t: '2027-01-02', sa: '00:00', l: [
      'Alt menü artık Ezber, dersler, sûreler ve ayarların içinde de duruyor; bulunduğun bölüm yanık görünür',
    ] },
    { s: '1.0.148', t: '2027-01-01', sa: '00:00', l: [
      'Ben sekmesinin altında "Uygulama olarak ekle": simgesi ana ekranına gelir',
    ] },
    { s: '1.0.147', t: '2027-01-01', sa: '00:00', l: [
      'Çocuk modunda kısa sûrelerin âyetlerini çocuklar okuyor; istersen hocaya çevirebilirsin',
      'Çocuk modunda konuşan ses inceldi; Görünüm panelinden telefonun sesine dönebilirsin',
    ] },
    { s: '1.0.146', t: '2027-01-01', sa: '00:00', l: [
      'Kur\'an dinlerken kilit ekranından ve kulaklık düğmesinden durdurma, önceki ve sonraki âyete geçme',
      'Telefon çalınca ya da kulaklık çıkınca duran ses, ekranda da durmuş görünür ve kaldığı yerden devam eder',
      'İnci sandığına yazdığın ödül, kaydetmeden önce artık kaybolmaz',
    ] },
    { s: '1.0.145', t: '2027-01-01', sa: '17:10', l: [
      'Ses kaydı sürerken geri çıkınca mikrofon hemen kapanır; geri dönünce kayıt düğmesi ilk dokunuşta çalışır',
      'Alttaki kısa bildirimler artık altındaki düğmeye dokunmayı engellemez',
      'Bazı düğmelerde simge ile yazı arasındaki boşluk düzeltildi',
      'Tecvid: sıradaki dersin en üstte, tek büyük düğmeyle',
      'Ezber: ilk açılışta tek dokunuşla başlanan üç kısa sûre; çalışma ekranında geniş Dinle düğmesi',
      'Seviye belirleme üç kısa soruyla; uzun test isteyene',
      'Testler: tek "Teste başla" düğmesi',
      'Mahreç şemasında numaralar büyüdü; yakınına dokunman yeter',
    ] },
    { s: '1.0.144', t: '2027-01-01', sa: '11:30', l: [
      'Kur\'an okurken, dinlerken ve ezber yaparken ekran kapanmaz; on dakika dokunulmazsa telefon yine uyuyabilir',
      'Hocanın henüz onaylamadığı dua ve müezzinlik metinlerinde bunu söyleyen bir not görünür',
    ] },
    { s: '1.0.143', t: '2026-12-31', sa: '13:00', l: [
      'Geri tuşu her ekranda çalışır: önce açık pencereyi kapatır, sonra bir adım geri gider',
      'Geri dönünce listede kaldığın yer korunur',
      'Kartların kenarına dokununca da açılır; küçük düğmeler büyüdü',
      'Daha sade ve düzenli görünüm, yeni çizgi ikonlar',
      'Ben sekmesinde "Yorum yaz": görüşünü bize gönder',
    ] },
    { s: '1.0.142', t: '2026-12-27', sa: '23:00', l: [
      'Ezberin her adımında büyük Dinle düğmesi',
      'Ses kayıt ekranında yedek alma hatırlatması',
    ] },
    { s: '1.0.141', t: '2026-12-27', sa: '19:00', l: [
      'Ezber: dua ve müezzinlik metinlerinde ilk adım artık Dinle',
      'Hazır kaydı olmayan metinlere kendi telefonunda ses ekleyebilirsin',
      'Uzun âyetlerde âyetin tamamını dinleyebilirsin',
    ] },
    { s: '1.0.140', t: '2026-12-25', sa: '23:00', l: [
      'Hoca için ses kayıt ekranı: kaydet, dinleyip onayla, gönder',
      'Arapça harf ve hecelerde telefonun yapay sesi kaldırıldı; yalnız insan sesi çalar',
    ] },
    { s: '1.0.139', t: '2026-12-25', sa: '22:00', l: [
      'Çocuk oyunları: Harf Bahçesi, İkiz Harfler, Kelime Köprüsü ve Âyet Avcısı',
    ] },
    { s: '1.0.138', t: '2026-12-25', sa: '20:00', l: [
      'Harf sesleri artık telefonun yapay sesi yerine insan kaydından',
    ] },
    { s: '1.0.137', t: '2026-12-25', sa: '19:00', l: [
      'Ezber: her âyetin kaç kez okunacağı Dinle düğmesinin üstünde seçiliyor',
      'Büyüğüme Okuyorum: her âyeti 3 ya da 5 kez dinleme',
      'Toplantı tutanağı uygulamadan kaldırıldı',
    ] },
    { s: '1.0.136', t: '2026-12-25', sa: '18:00', l: [
      'Çocuk oyunları: Ayet Treni (âyetleri dinleyip sıraya diz) ve Harf Gökyüzü (harfleri sırayla birleştir)',
    ] },
    { s: '1.0.135', t: '2026-12-25', sa: '16:00', l: [
      'Ramazan Yolu: çocuk modunda her güne bir fener ve 3 güzel iş (Ramazan’a 30 gün kala açılır)',
      'Ramazan hatmi: bayramdan önce bitirmek için günlük sayfa hedefi',
    ] },
    { s: '1.0.134', t: '2026-12-25', sa: '14:00', l: [
      'Çocuk modu: Büyüğüme Okuyorum (dinle, tekrar et, gizle, oku) ve anne-babanın ödül seçtiği inci sandığı',
      'Çocuk modu: Oyunlar sekmesi ve İnci Dalgıcı oyunu',
    ] },
    { s: '1.0.133', t: '2026-12-25', sa: '13:00', l: [
      'Yeni gün artık gece yarısında başlıyor (Türkiye’de 03:00 yerine 00:00)',
      'Hatimde günlük hedef gün içinde küçülmüyor',
    ] },
    { s: '1.0.132', t: '2026-12-25', sa: '12:00', l: [
      'Web’de indirilen Kur’an dosyaları artık Ayarlar’dan silinebiliyor',
    ] },
    { s: '1.0.131', t: '2026-12-24', sa: '22:00', l: [
      'Kur’an okurken ana menü artık “Menü” düğmesiyle ya da geri kaydırınca açılıyor',
    ] },
    { s: '1.0.130', t: '2026-12-24', sa: '20:00', l: [
      'Ders sayfası sadeleşti: konu çipleri tek satırda, ikincil düğmeler “Diğer seçenekler” altında',
    ] },
    { s: '1.0.129', t: '2026-12-24', sa: '15:00', l: [
      'Yeni: okuma uyarılarında iki seviye. Normal yalnız açık hataları gösterir, Hafız bütün incelikleri de',
      'Şeddeli nûn ve mîmde şedde okunmazsa artık açık hata sayılır',
    ] },
    { s: '1.0.128', t: '2026-12-24', sa: '12:00', l: [
      'Sûrenin son ayetlerini bitirince artık tamamlama kartı görünür',
      '“Bu telefonu da sil” seçilince renk teması ve açık/koyu tercihi korunur',
    ] },
    { s: '1.0.127', t: '2026-12-23', sa: '15:00', l: [
      'Sınıf güvenliği: öğrenciler birbirinin kaydını göremez; yeni katılanı hoca onaylar',
      'Sınıf sıralaması artık yalnız hocada görünür',
      'Yeni: Gizlilik bilgisi ekranı ve hesap açarken / ses gönderirken onay adımı',
    ] },
    { s: '1.0.126', t: '2026-12-23', sa: '13:00', l: [
      'Mahreç videoları artık yalnız Diyanet Dijital (Hafız Davut Kaya) kaynağından',
    ] },
    { s: '1.0.125', t: '2026-12-23', sa: '12:30', l: [
      'Müjde âyetlerinin meâlleri resmî Diyanet meâliyle düzeltildi',
    ] },
    { s: '1.0.124', t: '2026-12-23', sa: '11:30', l: [
      'Ana sayfa yenilendi: tek büyük ders kartı ve dört geniş kısayol',
      '"Uygulamada neler var?" ve "Ana sayfayı düzenle" artık Ben sekmesinde',
    ] },
    { s: '1.0.123', t: '2026-12-23', sa: '10:00', l: [
      'İçerik düzeltmesi: kelime sonundaki zamir he kuralı, cîm durağı ve لا notu',
    ] },
    { s: '1.0.122', t: '2026-12-23', sa: '06:00', l: [
      'Yeni: Toplantı tutanağı (Ben sekmesinde): yoklama, gündem, kararlar, PDF ve yedek',
      'Elif-Ba ilk sayfasında harfler dokunulabilir kutular oldu',
    ] },
    { s: '1.0.121', t: '2026-12-23', sa: '00:00', l: [
      'Ana sayfada "Bugünkü dersim" büyük kart oldu: ilerleme halkası ve tek "Başla" düğmesi',
      'İlk açılıştaki yaş kartlarına renkli, net simgeler',
      'Düzeltme: ilk ziyaretten sonra internet kesilince harf sesleri de bulunuyor',
    ] },
    { s: '1.0.120', t: '2026-12-23', sa: '00:00', l: [
      'Ezber: "Sondan başa" ve "Zincirle" artık birlikte seçili kalmıyor',
      'Ezber halkasında hiç başlanmamış sûrede görünen nokta kaldırıldı',
    ] },
    { s: '1.0.119', t: '2026-12-22', sa: '00:00', l: [
      'Çocuk özeti artık haftalık: son 7 gün, geçen haftayla karşılaştırma, çalıştığı duraklar ve o hafta karıştırdığı harfler',
      'Çocuğun haftası tek düğmeyle metin olarak paylaşılabiliyor',
      'Düzeltme: "bu hafta" 8 gün saymıyor; iki telefon eşitlenince çalışma dakikaları kaybolmuyor',
    ] },
    { s: '1.0.118', t: '2026-12-22', sa: '00:00', l: [
      'Kur\'an dinlerken ayet tekrarı: 🔁 ile her ayet 1, 3, 5, 10 kez ya da sen ilerleyene kadar çalar',
      'Dinlerken kârinin adına dokununca kâri değişiyor; aynı ayet yeni sesle başlıyor',
      'Oynatıcı: ayet arasında geçince iki ses üst üste binmiyor, duraklatınca kendiliğinden devam etmiyor; düğmeler büyüdü',
    ] },
    { s: '1.0.117', t: '2026-12-22', sa: '00:00', l: [
      'Web: bütün Kur\'an metni ve meal tek düğmeyle cihaza iniyor, internetsiz okunuyor (Kur\'an sekmesi ya da Ayarlar → İnternetsiz Kur\'an; yaklaşık 2 MB)',
    ] },
    { s: '1.0.116', t: '2026-12-22', sa: '00:00', l: [
      'Hesabımı sil: hesap ve sunucudaki veriler uygulamadan silinebiliyor (Ayarlar → Hesap ve yedek); telefondaki ilerleme istersen kalıyor',
      'Eşitleme: okuma raporu, çalışma günleri ve çocuk süreleri birleştirmede kaybolmuyor',
      'Sınıftan ayrılınca ya da sınıf silinince gönderilen ses kayıtları da sunucudan siliniyor',
    ] },
    { s: '1.0.115', t: '2026-12-22', sa: '00:00', l: [
      'İngilizce: özet kartlar, ezan, kamet, dualar, harf kartları ve mahreç dersi artık İngilizce; okunuşlar İngilizce yazımla',
      'Çocuk modunda tek ebeveyn kilidi: süre uzatma da PIN ile açılıyor, çarpma sorusu kalktı',
      'Elif-Ba adımlarında ders başlıkları tam yazıyor; biten adımların üstü çizilmiyor',
      'Yenilikler ekranında eski sürümler katlı',
      'Web: Kur\'an yazı tipi cihazda saklanıyor, internetsizken de aynı yazı görünüyor',
    ] },
    { s: '1.0.114', t: '2026-12-22', sa: '00:00', l: [
      'İnternetsizken açılmamış sûrede açıklama ve "Tekrar dene" düğmesi çıkıyor',
      'Web: yeni sürüm gelince inmiş sûreler ve okuma modeli artık silinmiyor (bu sürümde bir kez yeniden iner)',
      'Meşk ve "Sesime göre bul" ayarda seçili mushaf yazısını gösteriyor; Meşk ve Sûre sûre tecvid listelerinde sûre adları karttan taşmıyor',
      'Okuma sayfasının başlığında sayfa numarası ayrı satırda, kesilmiyor',
      'İlerleme: "tekrar bekleyen" sayısı ezber sûrelerini de içeriyor',
      'Özet kart tabloları telefonda daha rahat okunuyor; koyu temada numaralar ve seçili sekme daha belirgin',
    ] },
    { s: '1.0.113', t: '2026-12-19', sa: '00:00', l: [
      'Kur\'an sekmesi son okunan sayfayı alt düğmeler görünür şekilde açıyor; geri oku listeye dönüyor',
      'Ebeveyn kilidi: yazıyla verilen iki sayının toplamı soruluyor',
      'Kural ara: kuralları açıklamalı listeden seç; Tecvid sekmesinden ulaşılır',
      '"Hap kartlar" artık "Özet kartlar"; Elif-Ba adım listesi daha okunaklı; bugünkü derste çift Elif-Ba kartı görünmüyor',
      'İlk açılışta isim alanı yaş kartlarının üstünde',
    ] },
    { s: '1.0.112', t: '2026-12-18', sa: '00:00', l: [
      'Kur\'an sekmesinde günlük rükû\' hedefi (1/2/3): okuma ekranının ayarlarından (ayet hedefinin yanından) seçilir, kartta "Bugün 1/2 rükû\'" ilerlemesi görünür',
      'Ezber: günlük görev sınırı dua tekrarlarını da kapsar; "Sondan başa" / "Zincirle" seçili durumu gösterir; ilk açılış düğmeleri eşit genişlikte',
    ] },
    { s: '1.0.111', t: '2026-12-16', sa: '00:00', l: [
      'Ezber ekranı yenilendi: "Şimdi" kartında tek Başla düğmesi, takıldığın ayetler için "Takıldıklarım" ve "Test hazırla" (Zorlandıklarım / Karma, 10-20-30 soru)',
      'Boş ilk açılışta yalnız "İlk sûreni ekle"; araçlar 4 karta indi, halkada ✓ ve yüzde, çalışma ekranında "Sayfa" rozeti',
      'Çalışma ekranında ikincil ayarlar tek "Ayarlar" panelinde; "Sondan başa" ve "Zincirle" yöntemleri buradan açılır',
      'Bir seferde en çok görev sınırı (3/5/8/Hepsi); ezberledikten sonraki ilk 14 gün tekrar her gün, takılınca kutu bir basamak düşer',
    ] },
    { s: '1.0.110', t: '2026-12-15', sa: '00:00', l: [
      'Rükû\' (ع) bölümleri: sayfada rükû sonunda ع işareti, ayet ekranında "Rükû\' 26/40", sûre ekranında rükû listesi (Hint-Pak usulü, 556 rükû; vakıf işareti değildir)',
      'Sayfa şeridinde ve ayet ekranında hizb; ayet ekranında iniş sırası ve okuma hızı düğmesi',
    ] },
    { s: '1.0.109', t: '2026-12-14', sa: '00:00', l: [
      'Okuma raporu: "Düzeltilecek ayetler" listesi; bir ayeti tekrar okursan son okuyuşun esas alınır, düzelen ayet listeden çıkar',
      'Ezberde ve sûre ekranında görünen kelimeye dokununca Latin okunuşu (taslak) açılır',
      'Tecvid ekranı 3 kutuya indi, Bugün ekranından giriş kartı kalktı, çocuk ekranındaki ses sorusu yalnız ilk açılışta çıkar',
      'Sürüm notlarındaki saat artık İngiltere (UK) saatiyle yazılır',
    ] },
    { s: '1.0.108', t: '2026-12-14', sa: '00:00', l: [
      'Bugün ekranı sadeleşti: günün hadisi, günün sorusu ve Tecvid/Notlar/İlerleme satırı varsayılan olarak gizli (Ana sayfayı düzenle ile açılır)',
      'İlk açılış kısaldı: hadis kaldırıldı, ad alanı yaş seçiminin altında; Kur\'an okuyabilenler doğrudan içeri giriyor',
      'Kur\'an sekmesinde tek ana eylem: Devam et; Ayet ayet oku ve İstatistik "Daha fazla" içinde, cüz listesi kapalı açılıyor',
    ] },
    { s: '1.0.107', t: '2026-12-14', sa: '00:00', l: [
      'Kelime ve ayet kartında Latin okunuş artık bütün sûrelerde (yaklaşık yazım; doğrusu için kâriyi dinle)',
      'Tek kelime ya da ayet okumak sayfayı okundu yapmaz; sayfa yalnız Okudum ile ya da tam sayfa okuma/dinleme bitince okundu sayılır',
      'Ezber ve "Ezbere ekle" aramasında sûre ve dualar Türkçe, İngilizce ve Arapça aranabiliyor; listede olmayanlar için ekle önerisi',
      'İngilizce arayüz İngiliz yazımına çevrildi (memorisation, colour…)',
    ] },
    { s: '1.0.106', t: '2026-12-10', sa: '20:30', l: [
      'Elif-Ba ilk sayfa: harf/hareke görseli büyük, kısa giriş metni ve katlanabilir detay; hikâye düğmesi öne çıktı',
      'CI düzeltmesi: eksik İngilizce çeviri anahtarları ve sürüm notları saat bilgisi eklendi',
    ] },
    { s: '1.0.104', t: '2026-12-10', sa: '18:15', l: [
      'Kur\'an okuma: sûre listesinden sûre seçildiğinde sayfa doğrudan o sûreden başlıyor (scroll yarış durumu düzeltildi)',
    ] },
    { s: '1.0.103', t: '2026-12-09', sa: '21:00', l: [
      'Çocuk modu: kilitli duraklar küçük ve soluk gösteriliyor; "🔒 X durak daha" özeti ile harita ~%30 daha kısa ve odaklı',
    ] },
    { s: '1.0.102', t: '2026-12-08', sa: '14:30', l: [
      'Ayet kartında tecvid artık kartın içinde: "Bu ayetin tecvidi" bölümünü açınca ayetteki kuralları görürsün; "Tecvidini çalış" ve "Tam ekran ayet" de orada',
      'Dualar ile Müezzinlik tek ekranda birleşti; üstteki sekmeyle aralarında geçersin',
    ] },
    { s: '1.0.101', t: '2026-12-08', sa: '10:00', l: [
      'Kur\'an sekmesi artık doğrudan kaldığın sayfayı açıyor; sûre listesine 📖 Sûreler düğmesiyle ya da sekmeye yeniden dokununca ulaşırsın',
      'Kur\'an aramasına "bakara 187" ya da "2:187" yazınca doğrudan o ayete gidersin',
      'Ezber sadeleşti: adımlar Dinle · Oku · Bağla; Oku\'da tek "Gizlilik" düğmesi (Göster / Yarısı / Gizle). Dinlerken okunan ayet kendiliğinden açılır; Dinle ve tekrar artık her adımda',
    ] },
    { s: '1.0.100', t: '2026-12-06', sa: '00:00', l: [
      'İlerleme tek ekranda: Gelişim · Okuma · Hatalar sekmeleri (İlerleme tablosu, okuma istatistikleri ve okuma raporu birleşti)',
      'Müezzinlik, Ezber ekranındaki Dualar sekmesinin altına taşındı',
    ] },
    { s: '1.0.99', t: '2026-12-06', sa: '00:00', l: [
      'Ezber artık alt menüde kendi sekmesi: Bugün · Ezber · Kur\'an · Tecvid · Ben. Ana sayfada "Bugünkü ezber" kartı tek dokunuşla başlatır',
      'Kur\'an ekranı sadeleşti: "Kaldığın yer" ve "Ayet ayet oku" önde; Ayet ara, notlar ve sayfa hedefi "Daha fazla" altında. Sûre ekranında ayet başına yalnız Dinle ve "⋯" menüsü var',
      'Çocuk modu: alt çubukta Yolculuk · Sûrelerim · Yıldızlarım; Büyükler bölümü üst çubuktaki 🔒 ile ebeveyn sorusu arkasında; düğmeler daha büyük',
      'Geçmiş ve Zayıf konular tek ekranda iki sekme oldu; ana sayfadaki hızlı erişim "Tekrarla" kutusu düzeltildi; yazılar, çipler ve alt menü etiketleri büyüdü',
    ] },
    { s: '1.0.98', t: '2026-12-05', sa: '01:00', l: [
      'Ayet kartı daha sade: Buradan dinle ve Buradan tekrarla öne çıktı; Sen oku, okudum ve not altında; "Tecvidini çalış" ile "Tam ekran ayet" küçük bağlantılara indi',
      'Ezber: "Hocadan sonra tekrar" artık Kur\'an\'daki gibi: hoca okur, "Şimdi sen oku" gösterilir ve ayet çerçevelenir; "Sesimi algıla" açıksa okumayı bitirince hemen sonraki ayete geçer',
    ] },
    { s: '1.0.97', t: '2026-12-04', sa: '02:00', l: [
      'Hocadan tekrar: "🎙️ Sesimi algıla" (isteğe bağlı, oynatıcıdan açılır). Sen okumayı bitirince uygulama bunu fark eder ve hemen sonraki ayete geçer; sessiz kalırsan süre dolunca yine geçer, konuşurken seni kesmez. Ses kaydedilmez, hiçbir yere gönderilmez',
    ] },
    { s: '1.0.96', t: '2026-12-04', sa: '01:00', l: [
      'Okuma: istediğin ayetten başla. Ayet numarasına dokun → "Buradan tekrarla" (hoca okur, sen tekrar edersin) ya da "Buradan dinle"; 30. cüzdeki kısa sûreleri ortadan başlatabilirsin',
      'Sûre bulma kolaylaştı: arama artık "maun", "mâûn", "maun suresi", "maon", Arapça yazı ve numarayı bulur; sonuçlar en alakalıdan başlayarak tek listede gelir (cüz grupları aramada gizlenir)',
      'Ayet kartı sadeleşti: Buradan dinle · Buradan tekrarla · Sen oku önde; ayrı "Ayet ekranı" düğmesi küçük "Tam ekran ayet" bağlantısına indi',
      'Ezber ekranındaki üst panel düzeltildi (düğmeler alt alta diziliyordu); "Sen de tekrar et" artık "Hocadan sonra tekrar"',
      'Kur\'an > Oku ekranında "Namaz sûreleri" kısayolları (Fâtiha ve 105–114); Ezber "Sûre ekle" ve Tekrarla listelerinde de aynı akıllı arama',
    ] },
    { s: '1.0.95', t: '2026-12-04', sa: '00:30', l: [
      'Kur\'an okuma ekranı sadeleşti: üst şeritte yalnız cüz ve günlük hedef; okuma biçimleri (Sen oku · Hocadan tekrar · Dinle) altta tek satırda, sayfa gezinme düğmeleri hemen altında; uzun açıklamalar "Bu ekran nasıl kullanılır?" başlığına katlandı',
      'Kur\'an okuma: "Hocadan tekrar" düğmesi: hoca ayeti okur, sessiz bekler ("Şimdi sen oku"), sonra sonraki ayete geçer. Bekleme süresi ayet uzunluğunun 1×, 1,5× ya da 2×\'i; oynatıcıdan açılıp kapanır, sayfa sonunda sonraki sayfada sürer',
    ] },
    { s: '1.0.94', t: '2026-12-03', sa: '23:59', l: [
      'Ezber sekmesi baştan tasarlandı: tek "Bugün" kartı (yeni ders + tekrar, sûre ve dua birlikte), Hepsi / Sûreler / Dualar listesi, namaz duaları artık Ezber sekmesinin içinde, araçlar altta kutucuklar',
    ] },
    { s: '1.0.93', t: '2026-12-03', sa: '23:40', l: [
      'Sürüm notlarındaki tarih ve saatler düzeltildi: artık gerçek yayın saatini (Türkiye saati) gösterir; yeni sürümlerde saat yayın anında otomatik yazılır',
      'İsimler sadeleşti: "Müfredat" ile "Tecvid" aynı sayfaydı; artık her yerde "Tecvid" denir (ana sayfadaki satır "Tecvid, notlar, ilerleme")',
      'Yapay sesle dinleme kaldırıldı: Müezzinlik ve namaz dualarında yapay ses yok; Kur\'an\'dan olan metinler hep seçili kâriyle, diğerleri hoca kaydı gelince dinlenir (kayıt yoksa not görünür)',
      'Uygulama turu: hedef bulma süresi uzatıldı (yavaş telefonlarda adım atlanmasın)',
    ] },
    { s: '1.0.92', t: '2026-12-03', sa: '23:09', l: [
      'Uygulama turu yenilendi: gerçek ekranlarda, dokunulacak yeri parlak çerçeve ve okla gösteriyor (ana sayfa, Tecvid, Kur\'an, okuma, Ezber, namaz duaları, Ben)',
      'Yetişkin profilde emoji ikonlar sönükleştirildi; çizgi ikonlarla uyumlu, daha ciddi görünüm (çocuk modu renkli kalır)',
      'Namaz duaları: Kur\'an dışı dualar için hoca kaydı eklenince otomatik çalacak altyapı hazır (docs/dua-sesleri.md); Kur\'an\'dan olan dualar seçili kâriyle okunur',
    ] },
    { s: '1.0.91', t: '2026-12-03', sa: '22:52', l: [
      'Kur\'an okuma: sayfanın sonunda yukarı çekince sonraki sayfa, başında aşağı çekince önceki sayfa açılır (kesintisiz okuma)',
      'Ezber: tekrarı gelen namaz duaları Bugün kartında görünür, dokununca açılır',
    ] },
    { s: '1.0.90', t: '2026-12-03', sa: '22:15', l: [
      'İlk açılışta kısa uygulama turu (6 adım, atlanabilir); sonradan ana sayfadaki "Uygulama turu" düğmesiyle tekrar açılır',
      'Mahreç: harfe dokununca harfin kendisi okunur (hoca kaydı, yoksa Arapça ses, yoksa Türkçe harf adı); Kur\'an kelimesi yalnız son çare',
      'Namaz duaları: Ezber ekranında ve ana sayfa hızlı erişimde tek dokunuşla; bekleyen tekrar sayısı görünür',
      'Dua dinleme: Arapça ses paketi yoksa uyarı yerine okunuş Türkçe sesle okunur. Kur\'an\'dan olan dualar seçili kâriyle okunmaya devam eder',
    ] },
    { s: '1.0.89', t: '2026-12-02', sa: '02:26', l: [
      'Kur\'an okuma: kelimeye dokununca ayet baştan okunmaz ve sayfa "okundu" olmaz; kelime kartı açılır (kelime, tecvid renkleri, kelimeyi/ayeti dinle, ayetin meali, kelimeyi ayetlerde ara)',
      'Kur\'an okuma: ayet numarasına dokununca alt kartta ayetin mealı hemen görünür; ‹ › ile ayetler arasında gezilir, dinle, yer imi, not ve "buradan sen oku" aynı kartta',
      'Hatalarım: "Bu ayeti tekrar oku" yalnız hatalı ayeti okutur; bitince "yine oku" veya sonraki ayetten devam seçilir',
    ] },
    { s: '1.0.88', t: '2026-12-01', sa: '14:13', l: [
      'Harf sesi: cihazda Arapça ses yoksa harfe dokununca sessiz kalmak yerine harfin adı Türkçe okunur',
    ] },
    { s: '1.0.87', t: '2026-11-30', sa: '17:14', l: [
      'Elif-Ba alıştırmaları: yeni "Sesi tanı" — harfin sesini dinle, hangi harf olduğunu seç (cihazda Arapça ses varsa görünür)',
      'Ana sayfa: hoş geldin kartı küçük bir satır olarak açılır; Elif-Ba "Başla" ilk ekranda görünür',
      'Küçük yazılar en az 13 px; mahreç şemasındaki numaralı noktalara dokunmak kolaylaştı',
    ] },
    { s: '1.0.86', t: '2026-11-29', sa: '19:13', l: [
      'Ezber: ayet seçme panelinde "Şu ayete kadar" ile istediğin ayet aralığını (ör. 3–6) çalışabilirsin',
      'Harf ve hece sesi: hoca kaydı yoksa artık cihazın Arapça sesi harfin Arapça adını (بَاء) ve heceyi okur; Arapça ses yoksa eskisi gibi Türkçe okur. Çocuk modundaki harf düğmeleri de sessiz kalmaz',
      'Ezber: "Bugün" kartında tekrar zamanı gelen sûrelerin adına dokununca o sûrenin tekrarı açılır',
    ] },
    { s: '1.0.85', t: '2026-11-29', sa: '11:47', l: [
      'Kur\'an Dinle: başka ekrana geçince çıkan oynatıcı çubuğu ekranda kalıyordu (ve hiçbir şeyi çalmıyordu); artık dinleme durunca çubuk da kapanır',
      'Elif-Ba: zamanı gelen kitap sayfaları "Tekrar zamanı" kartında çıkar; testi geçtikçe tekrar aralığı uzar (1, 3, 7, 14, 30 gün), yanlış yapılan sayfa ertesi gün yeniden sorulur',
      'Çocuk modu: soru ekranının altında ilerleme yıldızları (4–6 yaşta 4, 7+ yaşta 6 soru)',
    ] },
    { s: '1.0.84', t: '2026-11-29', sa: '11:23', l: [
      'Kur\'an Dinle: sayfanın son ayetinden sonra otomatik olarak sonraki sayfaya geçip çalmaya devam eder; yalnız dinlerken sayfa kendiliğinden "okundu" işaretlenmez, bütün ayetler çalınca işaretlenir',
      'Elif-Ba: adımlar bitince "Devam et" ilk bitmemiş kitap sayfasını açar; ilerleme halkası kitap sayfalarını da sayar; testte yanlış cevapta kısa kural ipucu çıkar',
      'Çocuk modu: seçenek düğmeleri daha büyük; yanlış cevapta kısa kural ipucu da okunur',
    ] },
    { s: '1.0.83', t: '2026-11-29', sa: '10:28', l: [
      'Elif-Ba ekranı: bölümler açılır-kapanır; yalnız şu anki bölüm açık başlar, açtığın bölüm sayfadan dönünce açık kalır ve ekran kaldığın yere iner',
      'Elif-Ba kitabı: harflerin okunuşu her yerde — şemsî/kamerî harfler adlarıyla, bitişik yazılışta harf adı, Allah lafzı ve dualarda okunuş; üstün/esre/ötre sayfalarında peltek harfler (ث ذ ظ) okunuşlarıyla',
      '4–6 yaş çocuklara kitap sayfalarında kısa ve sade kural cümlesi gösterilir; 7+ yaşta tam cümle (bütün sayfalar herkeste var)',
      'Çocuk özeti: Elif-Ba kitabı ilerlemesi ve sayfa sayfa döküm',
    ] },
    { s: '1.0.82', t: '2026-11-29', sa: '02:09', l: [
      'Elif-Ba kitabı yolu: kitabın 12–31. sayfaları (üstün, esre, ötre, bitişik yazılış, elif/ye/vav ile uzatma, cezm, şedde, tenvin, kelime sonundaki he, gizli medler, okunmayan harfler, uzatma/kısaltma işaretleri, şemsî–kamerî, adı ile okunan harfler, Allah lafzı, duruşlar, namaz duaları) her sayfa için ders metni, örnekler ve sayfa testiyle eklendi',
      'Büyükler: Elif-Ba odak ekranında "Elif-Ba kitabı" bölümü (24 ders); sayfayı oku, testi çöz (6 sorudan en az 5 doğru), geçilen sayfa kaydolur',
      'Çocuklar: Hareke Adası ve Okuma Adası kitap sırasına göre yeniden dizildi; her sayfa bir durak (tanıtım + sayfa testi)',
      'İngilizce arayüzde bazı yeni metinler Türkçe görünüyordu; 330\'dan fazla çeviri eklendi',
    ] },
    { s: '1.0.80', t: '2026-11-29', sa: '01:02', l: [
      'Çocuk Harf Adası yenilendi: 29 ayrı harf durağı yerine 12 "harf ailesi" (ا ب ت ث · ج ح خ · د ذ · ر ز …). Her durakta benzer harfler birlikte tanıtılır, adları dinlenir, sonra oyunlar ve mini sınav gelir; harita çok kısaldı',
      'Eski ilerleme korunur: eski harf duraklarını bitirmiş çocuğun ilgili ailesi bitmiş sayılır, kazandığı yıldızlar silinmez; hocanın eski harf ödevleri de ilgili aileye gider',
    ] },
    { s: '1.0.79', t: '2026-11-29', sa: '00:38', l: [
      'Çocuk modu ilk ekranı sadeleşti: "Sesimi duyuyor musun?" tek satırlık küçük şerit oldu, "Devam et" hep en üstte; genel yolculuk ilerleme çubuğu eklendi',
      'Çocuk haritası kısaldı: yalnız şu anki ada açık, diğer adalar başlığa dokununca açılır (harita yaklaşık yarıya indi)',
      'Çocuk 🎨 panelinde avatar seçimi (🦁 🐱 🐰…) ve konuşma hızı (yavaş / normal / hızlı)',
      'Günün ilk durağı bitince kutlama ve "N gün üst üste" serisi; ana ekranda 🔥 seri rozeti',
      'Durak ekranında altta kalan boş şerit giderildi',
    ] },
    { s: '1.0.78', t: '2026-11-28', sa: '15:15', l: [
      'Çocuk modu: çocuk kendi ekranından 🎨 düğmesiyle ekran rengini (açık/koyu), yazı boyunu ve yıldızının rengini değiştirebilir; ebeveyn kilidi gerekmez',
      'Çocuk modu: ebeveyn, çocuğun Harf, Hareke ve Okuma adalarını tek tek kapatabilir (çocuk Elif-Ba harflerini zaten biliyorsa); kapalı bölüm yolculukta görünmez, sonrakiler açılır',
    ] },
    { s: '1.0.77', t: '2026-11-27', sa: '02:26', l: [
      'Müfredat ekranı Tecvid sayfasıyla aynı düzene geçti: kısayol kutuları (Harf kartları, Hap kartlar, Testler…), açılır bölüm grupları ve "Şu an buradasın" işareti',
    ] },
    { s: '1.0.76', t: '2026-11-26', sa: '19:38', l: [
      'Yenilikler: sürümün tarihine dokununca yayın saati de görünür',
      'Ezber ekranı: asıl düğme artık büyük "▶ Dinle" (Sonraki küçük düğme oldu); tekrar sayısı tek satırda; üstteki araç çubuğu daha az yer kaplıyor',
      'Tekrarla: telefonda alttaki "Tekrar +" düğmesi ekrandan taşıyordu, düzeltildi',
    ] },
    { s: '1.0.75', t: '2026-11-26', sa: '17:52', durum: 'Web', l: [
      'Kelimeye dokununca artık seçtiğin kârinin sesiyle o ayet okunur; ses her yerde aynı. İstersen Ayarlar > Ses bölümünden "Yalnız o kelimeyi çal"a geçebilirsin',
      'Ezber ve Tekrarla ekranlarında "Aa" düğmesi: Arapça yazı boyutu ve sayfa rengi (açık, sepya, karanlık, galaksi…) buradan seçilir',
    ] },
    { s: '1.0.74', t: '2026-11-26', sa: '17:22', durum: 'Web', l: [
      'Ezber (dinleme adımı): ayet numarasına dokununca o ayet seçtiğin sayıda (örn. 5 kez) tekrarlanır, sonra sıradaki ayete geçip aynı şekilde devam eder; hangi ayetin kaçıncı tekrarda olduğu altta görünür',
      'Ezber dinlemesinde "🗣️ Sen de tekrar et": her ayetten sonra ayet süresi kadar sessizlik olur, sen de yüksek sesle tekrar edersin (kapatılabilir)',
      'Sûreyi yeniden açınca en son çalıştığın ayetten devam eder',
      'Yeni başlayanlar için ezber adımları kısaldı: "yarı gizli" adımı atlanır (ilk 10 ayetten sonra tüm adımlar gelir)',
    ] },
    { s: '1.0.73', t: '2026-11-26', sa: '17:00', durum: 'Web', l: [
      'Ezber: ayet numarasına (﴿٢﴾) dokununca o ayetin tamamı okunur; üstteki ‹ › düğmeleriyle önceki/sonraki ayete tek dokunuşla geçilir',
      'Ezber ve Tekrarla: "🔤 Okunuş" (Latin) ve "📖 Meal" tek dokunuşluk düğmeler olarak ekranın üstünde; ayarları açmaya gerek yok',
    ] },
    { s: '1.0.72', t: '2026-11-26', sa: '16:10', durum: 'Web', l: [
      'Sen oku: Durdur\'a basınca sayfa kendiliğinden değişmez; hatalarına bakabilir, "Sonraki sayfa ›" ile devam edebilirsin',
      'Hatalarım: ayetler aç/kapa listesi (Hepsini aç/kapat); "Listeyi temizle" ve "Kapat" düğmeleri hep görünür; pencere açıkken arkadaki sayfa kaymaz',
      'Aa görünüm menüsü sadeleşti: okuma modu ve sayfa rengi küçük, aynı boyda seçenekler; az kullanılanlar "Daha fazla ayar" altında',
      'Seçtiğin kâri artık Kur\'an ile ilgili her yerde (meşk, çocuk sûreleri dahil) okur',
    ] },
    { s: '1.0.71', t: '2026-11-26', sa: '15:37', durum: 'Web', l: [
      'Çocuk modu: "Büyükler" bölümü ebeveyn sorusuyla (küçük bir çarpma) açılır; ebeveyn, çocuğun günlük süresini seçebilir (15 / 30 / 45 / 60 dk). Süre dolunca "Bugünlük yeterli" ekranı çıkar; ebeveyn sorusuyla 10 dk eklenebilir',
      'Özel günler: Kandil, Ramazan, Bayram ve Aşure gibi günlerde (3 gün öncesinden) ana sayfada küçük kart. 2027 tarihleri Diyanet takvimine göre; her yıl yeni tarih eklenir',
      'Kendi okuyuşunu kaydedince "Paylaş": ses dosyasını hocana gönderebilirsin (paylaşım yoksa indirilir)',
      'Görünüm inceltmesi: kartlar arası boşluk, başlık boyu, satır aralığı ve Arapça kelime aralığı biraz artırıldı',
    ] },
    { s: '1.0.70', t: '2026-11-26', sa: '15:22', durum: 'Web', l: [
      'Koyu tema okunurluğu: yeşil düğmeler, ezber çipleri, "Şimdi" rozeti ve silme düğmesi artık yeterli kontrastta; Kur\'an sayfasındaki gri ve kehribar tecvid renkleri koyulaştırıldı. Açık ve koyu temada otomatik kontrast testi eklendi',
      'İlk açılış: "Nereden başlayalım?" ekranında yazı boyutu seçilir; "Hiç bilmiyorum" doğrudan Elif-Ba ekranını açar',
      'Tecvid sekmesi sadeleşti: yeni başlayanda tecvid bölümleri "Tüm tecvid bölümleri" altında katlı (görünür düğme 39 → 7); Hap kartlar girişi tekrarsız',
      'Ana sayfada saate göre selam (Hayırlı sabahlar / günler / akşamlar / geceler) ve 3, 7, 14, 30… gün serilerinde nazik kutlama kartı',
      'Ayarlar: Yüksek kontrast, Hareketi azalt ve Geri bildirim gönder (sürüm ve cihaz bilgisiyle; göndereceğin uygulamayı sen seçersin)',
    ] },
    { s: '1.0.69', t: '2026-11-26', sa: '12:29', durum: 'Web', l: [
      'Hap kartlar: kartlardaki her harfe, heceye ve kelimeye dokununca okunur (harf: hoca kaydı varsa o, yoksa harfin adı; kelime: Kur\'an\'dan gerçek kâri sesi)',
      'Düzeltme: Kur\'an sayfasının arkasındaki çizgili arka plan kalktı (okuma modu önizlemesinin stili sayfaya sızıyordu); sayfa yazıları daha okunur',
      'Tek ayeti "okudum" deyince altta çıkan bildirim yerine ayet numarasında küçük ✓ işareti',
    ] },
    { s: '1.0.68', t: '2026-11-26', sa: '10:38', durum: 'Web', l: [
      'Üç yeni hap kart: Harekeler ve işaretler, Mahreçler (17 mahreç ve harfleri), Karıştırılan harfler; kontrol modu, yazdır ve paylaş hepsinde; ilgili derslerin sayfasında "Bu konunun kartı"',
      'Çizgi ikonlar: günlük ders kartı, Tecvid kısayolları, Kur\'an sekmesi, ezber, kartlar, notlar ve paylaş/yazdır düğmelerinde emoji yerine sade ikon',
    ] },
    { s: '1.0.67', t: '2026-11-26', sa: '04:44', durum: 'Web', l: [
      'Ayet ara: Kur\'an sekmesinde 🔎 Ayet ara. Arapça (harekesiz) yazarsan kelimeyle, Türkçe yazarsan meal içinde arar; sonuca dokununca o ayetin sayfasına gidersin (ilk aramada ~1,6 MB dizin indirilir)',
      'Ezber: bugünkü plan Sabak (yeni ders), Sabakî (yakın tekrar), Münzil (uzak tekrar) adlarıyla; "Ezber raporu" ile ilerlemeni hocana paylaş ya da kopyala',
      'Ana sayfada sade çizgi ikonlar (hızlı erişim, Elif-Ba ve Kur\'an kartları, Notlarım, İlerleme)',
      'İngilizce çeviri sözlüğü yalnız İngilizce seçilince yükleniyor (Türkçede ~140 KB daha az)',
    ] },
    { s: '1.0.66', t: '2026-11-26', sa: '03:59', durum: 'Web', l: [
      'Dokunma kolaylığı: konu çipleri, süre seçici, Tekrarla düğmeleri ve onay kutuları en az 44 px; 12 px altı yazılar büyütüldü; derste harflerdeki 🔊 ikonu komşu harfin üstüne binmiyor',
      'Ders başındaki konu çipleri artık yatay kaymak yerine alt satıra sarılıyor',
      'Ezber listesi boşken tek, yönlendirici "İlk sûreni ekle" kartı',
      'Ana sayfa (Sıfırdan profil): hızlı erişimde Elif-Ba tekrarı kaldırıldı, yerine Elif-Ba alıştırma geldi',
      '"Hoca onayı bekliyor" iç notları artık yalnız test sürümünde görünüyor (hap kartlar, Elif-Ba alıştırma)',
    ] },
    { s: '1.0.65', t: '2026-11-26', sa: '03:33', durum: 'Web', l: [
      'Elif-Ba alıştırmaları (sessiz): Harfi tanı, Adı bul, Eşleştir; yanlış yaptığın harfler daha sık gelir, 3 doğru ve az hatayla harf "öğrenildi" olur (yeşil harf tablosu)',
      'Elif-Ba odak ekranında ve hızlı erişim seçeneklerinde "Alıştırma" kısayolu',
    ] },
    { s: '1.0.64', t: '2026-11-26', sa: '03:05', durum: 'Web', l: [
      'Ana sayfa kişiselleştirme: üç başlangıç profili (Sıfırdan başlıyorum, Harfleri biliyorum, Kur\'an okuyorum; ilk açılışta durumuna göre otomatik) ana sayfayı farklı dizer',
      'Ana sayfayı düzenle (sayfanın en altında): kartları aç/kapat, ↑ ↓ ile sırala, en çok kullandığın 4 şeyi hızlı erişim şeridine koy',
      'Yeni kartlar: Elif-Ba (ilerleme + Devam et), Kaldığım yer (Kur\'an), Hızlı erişim, Hızlı ayarlar (günlük hedef, Arapça yazı, renkli tecvid, durak ışıkları)',
    ] },
    { s: '1.0.63', t: '2026-11-26', sa: '02:54', durum: 'Web', l: [
      'Harf sesi: hocanın kaydettiği harf sesi varsa her yerde o çalar (Elif-Ba dersi, harf kartının büyük harfi, mahreç dersindeki harfler, mahreç şemasındaki harflerin 🔊 düğmesi); kayıt yoksa Elif-Ba\'da yedek olarak yapay ses',
    ] },
    { s: '1.0.62', t: '2026-11-26', sa: '02:46', durum: 'Web', l: [
      'Sen oku: okuma hızına uyum (hızlı okuyanda eşleştirme toleransı biraz artar) ve başladıktan 4 sn sonra mikrofon/ortam kontrolü ("ses çok kısık", "ortam gürültülü" ipucu)',
      'Tanı kaydına ortam durumu ve okuma hızı eklendi',
    ] },
    { s: '1.0.61', t: '2026-11-25', sa: '20:41', durum: 'Web', l: [
      'Notlar: ayet numarasına dokunup 📝 Not, derslerde ve Elif-Ba\'da sayfanın altında 📝 Not; yazılı ve sesli (en çok 60 sn, ses yalnız bu cihazda); notlu ayetin yanında 📝 işareti',
      'Notlarım: notlar ve yer imleri tek ekranda; filtre, arama, düzenle, sil ve "oraya git"',
      'Kur\'an sayfasında Dinle: mini oynatıcı (önceki / duraklat / sonraki ayet, hız −/+, ilerleme) ve tam ekran görünümü',
      'Okuma modu seçimi önizlemeli kartlarla; 7 sayfa teması (Yumuşak aydınlık, Saman kâğıdı, Karanlık, Galaksi, Gün batımı, Amber gece) örnek yazıyla',
      'Tekrarla: "Sessiz tekrar payı" (ayet süresinin 1×/2×/3×\'i kadar sessizlik) ve "Tekrarlar bitince"',
      'Sayfada sürüklenebilir kaydırma çubuğu',
      'Hazırlık: Kelime Meali ve Mushaf resmi görünümleri kaynak/izin gelince açılacak şekilde kodlandı (şu an görünmez)',
      'Ezber: atlanan ayetler artık ezberlenmiş sayılmıyor (1.0.60)',
    ] },
    { s: '1.0.60', t: '2026-11-25', sa: '19:55', durum: 'Web', l: [
      'Ezber: ileri bir ayetten başlayınca aradaki atlanan ayetler artık ezberlenmiş sayılmıyor; zayıf listesine girip yarın tekrarda sorulur, bitişte "Atladığım ayetleri çalış" düğmesi çıkar',
    ] },
    { s: '1.0.59', t: '2026-11-25', sa: '19:41', durum: 'Web', l: [
      'Sen oku: takılma uzadıkça eşleştirme toleransı kademeli artıyor (3, 5 ve 8 saniyede), sessizken artmıyor',
      'Sen oku: 7 saniyeden uzun takılınca "Biraz yavaş ve net oku ya da kelimeyi geç" uyarısı çıkıyor, "Bu kelimeyi geç" düğmesi büyüyüp nabız atıyor',
      'Sen oku: takılınca çıkan 🛠 düğmesiyle tek dokunuşta tanı kaydı kopyalanıyor',
    ] },
    { s: '1.0.58', t: '2026-11-25', sa: '18:55', durum: 'Web', l: [
      'Çocuk modu sesi: "Selâmün aleyküm" gibi sözler artık motorun doğal okuyacağı biçimde okunuyor (â, î, û düzeltmesi), konuşma biraz yavaşlatıldı',
    ] },
    { s: '1.0.57', t: '2026-11-25', sa: '18:15', durum: 'Web', l: [
      'Müezzinlik: kaydı olmayan metinlerde (Selâ, Ezan, Kamet…) "🔈 Dinle" ve "Tamamını dinle (yapay ses)"; cihazın Arapça sesiyle okunur, makamsızdır (insan kaydı gelene kadar)',
      'Elif-Ba: harfe dokununca artık harfin adı okunuyor (Elif, Be, Te…); önceden o harfi içeren Kur\'an kelimesi (İyyâke, Sebeben) çalıyordu',
      'Ders başlıklarının altındaki çizgi artık harflerin altında düz bir çizgi',
      'Kartları yazdır / PDF: A4 sayfaya sığıyor, kartlar alt alta tek sütun',
    ] },
    { s: '1.0.56', t: '2026-11-25', sa: '17:51', durum: 'Web', l: [
      'Tecvid sekmesinde bir derse girip geri dönünce "İleri konular" gibi açık paneller artık kapanmıyor',
      'Elif-Ba odak modu ve Hap bilgi kartları girişleri Tecvid sekmesinin en üstünde her zaman görünüyor; kart kısayolu dersin ilk sayfasında da var',
      'Durak ışıkları artık derslerde ve ders örneklerinde de renkli; Vakf dersinde işaretlerin anlamı açılır kutuda',
      'Daha sade simgeler: Kontrol modu ve "Gizle ve oku" için göz, ders simgeleri yenilendi',
      'Sen oku: kelimeyi biraz farklı okuyunca ilerlememe sorunu için yumuşak eşleme eklendi (art arda eşleşmeyince sıradaki kelime duyulanın içinde yaklaşık aranır)',
      'Ezber: "📍 Ayet seç" ile istediğin ayetten devam edebilirsin; "📖 Meal" ile ezberlerken mealin ayetin altında görünür',
    ] },
    { s: '1.0.55', t: '2026-11-25', sa: '17:34', durum: 'Web', l: [
      'Durak ışıkları: Kur\'an sayfasındaki durak işaretleri renkli (kırmızı lâzım, turuncu durmak iyi, sarı câiz, yeşil geçmek iyi, mavi muânaka, mor sekte); Aa menüsünden kapatılır, işaretlerin anlamı orada',
      'Yeni "Hap kartlar": medler, nûn sâkin ve tenvin, mîm sâkin, ğunne ve kalkale, lâm ve râ, vakf kartı (Medine ve Türk mushafı) tek bakışta',
      'Kartlarda Kontrol modu (cevaplar gizli, dokununca açılır), yazdır / PDF ve paylaş; derslerin son sayfasında ve günlük dersin sonunda kısayol',
      'Elif-Ba odak modu: Tecvid sekmesinde sıfırdan başlayanlar için sade müfredat ekranı (sesli içerik hoca kaydı bekliyor)',
      'Kart içerikleri ders metinlerinden alındı; hoca onayı bekliyor',
    ] },
    { s: '1.0.54', t: '2026-11-25', sa: '17:04', durum: 'Web', l: [
      'Kur\'an sayfasında gezinme düzeldi: › yalnız sonraki sayfaya geçer (okundu saymaz), "✓ Okudum" sayfayı okundu sayıp sonrakine geçer',
      'Sayfadayken 📍 ile her yere git: sûre ve ayet (Bakara 185), sayfa numarası ya da cüz',
      'Ayet numarasına dokununca "Bu ayeti okudum": iki ayet okuyup bırakabilirsin, hedefine sayılır',
      'Yeni görünüm "Sadece meal"; Aa menüsünde otomatik kaydırma (yavaş / orta / hızlı) ve "Bu sayfayı / sûreyi tekrarla" kısayolları',
      'Tekrarla\'da "Sondan başa" okuma yönü (basamak yönteminde son ayetten geriye doğru)',
    ] },
    { s: '1.0.53', t: '2026-11-25', sa: '15:29', durum: 'Web', l: [
      'Derslerde yeni "Tek bakışta" kartı: kuralın adı, kısa özeti ve uzatma miktarı çubuğu (kaç elif, hangisi yaygın); defter görünümlü ders kartları',
      'Dersin üstünde aynı konudaki derslerin çipleri: bitirdiklerin ✓, bulunduğun ders işaretli, dokununca o derse geçersin',
      'Ayet ekranında "Bu ayette tecvid": ayetteki kuralların renkli çipleri; dokununca açıklama ve "Dersi aç"',
      'Ayet ekranında "Paylaş": ayet, meal ve kaynak tek metin olarak paylaşılır',
    ] },
    { s: '1.0.52', t: '2026-11-24', sa: '21:28', durum: 'Web', l: [
      'Kur\'an sekmesinde günlük ayet hedefi ve cüz ilerlemesi: "Bugün 8/10 ayet", "Cüz 2/30 · %5"',
      'Yeni "Ayet ayet oku" okuma kartı: ayet, meal, oku ve tekrar; "Okudum ›" ile sonraki ayete geç, sayfanın bütün ayetleri okununca sayfa da sayılır',
      'Yeni "İstatistik": Bugün / Hafta / Son 60 gün; okunan ayet ve sayfa, okuduğun gün, seri ve haftalık çubuklar',
      'Ayet hedefi Aa menüsünden seçilir (5 / 10 / 20 / 50 / 100); sayfa hedefi ve hoca ödevi aynen çalışır',
    ] },
    { s: '1.0.51', t: '2026-11-24', sa: '16:57', durum: 'Web', l: [
      'Ezber sekmesinde yeni "Tekrarla": bir sûrenin bütün ayetlerini tekrar sayısı (99\'a kadar), bekleme süresi ve ses hızıyla dinle; oto tekrar ve oto kaydırma',
      '"Basamak yöntemi": önce 1. ayet, sonra 1–2, sonra 1–2–3… birikimli ezber',
      '"Gizle ve oku": kelimeleri gizleyip okudukça açarak ezberini dene; "Ezberlendi" kutusuyla sûreyi işaretle',
      'Günlük yeni ders için "Hepsi" seçeneği; Dinle adımında 10× ve 20× tekrar',
    ] },
    { s: '1.0.50', t: '2026-11-24', sa: '12:18', durum: 'Web', l: [
      'Kur\'an sekmesinde yeni "Git": sûre ve ayet (örn. Bakara 185), sayfa numarası ya da cüz seçip doğrudan o yere açılırsın',
      'Ayet numarasına dokununca "Ayet ekranı": ayet, sayfa ve cüz bilgisi, meal, önceki / sonraki ayet ve okuma tek ekranda',
      'Birden çok meal göstermeye hazırlandı; yeni mealler kaynağı ve lisansı doğrulanınca eklenecek',
      'Durdur düğmesi artık hemen tepki veriyor; yapay zekâ modeli ayrı çalıştığı için ekran donmuyor',
    ] },
    { s: '1.0.49', t: '2026-11-23', sa: '17:06', durum: 'Web', l: [
      'Kur\'an sayfasında "Takip" düğmesi "Sen oku" oldu; altta küçük durum etiketi (Dinliyorum / Bekliyorum / Kelimeyi eşleştiremedim) ve sayfa boyunca ilerleme çubuğu',
      'Takılırsan "Bu kelimeyi geç" ile devam edersin; ‹ › okları ile ayet ayet ilerleyebilirsin',
      'Okurken kesin hataların altı çizilir; "Hatalarımı göster" ile o oturumdaki hataları ayrıntısıyla görür, tekrar okuyabilirsin',
      'Takip sorunları için "Tanı kaydını kopyala" düğmesi eklendi (ses kaydedilmez, yalnızca metin ve sayılar)',
    ] },
    { s: '1.0.48', t: '2026-11-21', sa: '02:48', durum: 'APK', l: [
      'Profil silme düzeltildi: silinen profil artık geri gelmiyor (bulut eşitlemesi silmeyi hemen tanıyor)',
      'Geri Al: silmeyi 10 saniye içinde geri alabilirsin, profil ilerlemesiyle birlikte döner',
    ] },
    { s: '1.0.47', t: '2026-11-21', sa: '02:27', durum: 'APK', l: [
      'Profil hatası düzeltildi: hızlı çift dokunuşta aynı profil iki kez eklenmiyor',
      'Testte yanlış cevapta artık ne hata yapıldığı açıklanıyor (karıştırılan harfler ve iklâb sorularında)',
    ] },
    { s: '1.0.46', t: '2026-11-19', sa: '13:33', durum: 'Web', l: [
      '"Seni tanıyalım" yenilendi: 8 konuda 3\'er soru, kararsız kalınca 2 soru daha; tek yanlış konuyu kaybettirmez',
      'Bir konuyu bilmemek testi bitirmez; "Bu konuyu hiç görmedim, geç" ile tek dokunuşla geçilir',
      'İsteğe bağlı kısa okuma (3 ayet): iyi okuyan harekeler konusunu geçmiş sayılır. Kur\'an okuyan biri artık Elif-Ba\'ya gönderilmez',
      'Sonuç ekranı: konu konu "Biliyorsun / Çalışalım"; her konuyu kendin değiştirebilirsin. Sorular hoca onayı bekliyor',
    ] },
    { s: '1.0.45', t: '2026-11-19', sa: '05:01', durum: 'Web', l: [
      'Yeni arayüz: alt menü 4 sekme (Bugün · Tecvid · Kur\'an · Ben), çizgi ikonlar',
      'Kur\'an sekmesinde üstte Oku · Ezberle · Dinle; sûreler cüzlere göre açılır gruplar, arama ve son açtıkların',
      'Tecvid sekmesi: Harf kartları, Testler, Sûre sûre tecvid, Kural ara kısayolları; bölümler açılır gruplar',
      'Ben sekmesi: profil resmi (Google ile girişte), gruplu satırlar; Ayarlar 5 bölüm (Görünüm, Ses ve kâri, Hatırlatma, Dil, Hesap ve yedek). Çocuk modu ayarları Profiller ekranında',
    ] },
    { s: '1.0.44', t: '2026-11-19', sa: '04:45', durum: 'Web', l: [
      'Uygulamanın yeni adı: Kur\'an Yolum',
      'Kâri seçimi ve Hocamı bul tek ekranda: üstte seçili kâri, iki sekme (Listeden seç · Sesime göre bul), açılır gruplar ve arama',
    ] },
    { s: '1.0.43', t: '2026-11-19', sa: '01:11', durum: 'Web', l: [
      'Müezzinlik ve Dualar: ezber adımları (Dinle → Bakarak → Yarısı gizli → Ezberden). Her satırı 🎙️ ile okursun; sözler doğruysa satır ✓, hepsi ✓ olunca sonraki adım; son adımda ezberlenmiş sayılır. Kelimeler okurken açılmaz',
      'Âyetü\'l-Kürsî gibi uzun ayetler durak işaretlerinden parçalara bölündü; her parça ayrı kart ve ayrı okunur',
    ] },
    { s: '1.0.42', t: '2026-11-19', sa: '00:38', durum: 'Web', l: [
      'Harf kartları: 28 harf 17 mahrece göre; her harfin kartında üstün/esre/ötre hâlleri, mahreci, ağız hareketi videosu, sıfatları, karıştırılan harf, Kur\'an\'dan kelimeler (🎤 Sen oku) ve ilgili dersler. Müfredat → Mahreç ve sıfat',
      'Etkileşimli mahreç şeması: numaraya dokun, o mahrecin harflerini gör',
      'Kur\'an okuma: 🎙️ Takip. Sen okudukça okuduğun yer işaretlenir, kaldığın yer kaydedilir, sayfa bitince sonraki sayfa açılır. Ayet menüsünde "Buradan takip et"',
      'Kur\'an okuma: "Durak grupları" görünümü (Aa menüsü): vakıf işaretine kadar olan kelimeler aynı renkte altı çizili',
      'Sûre listesinden açılan sayfada başlık açılan sûrenin adı; sayfa doğrudan o sûreye kayar. Aramada "İkra", "Tebbet", "Yâsîn" gibi adlar da bulunur',
      'Dualar bölümü (Ezber → Dualar): Sübhâneke, tesbihler, Ettehiyyâtü, Salli-Bârik, Rabbenâ, kunut, Âmentü, Rabbi yessir; gizleyerek ezber',
      'Çocuk modu, Sûreler Adası: duraklarda sûre adı Türkçe (İngilizcede İngilizce); "🎙️ Bana oku": çocuk ayeti okur, uygulama dinler',
      'Ezber: "Bu ayeti tekrar oku" artık yalnız o ayeti yeniden dinliyor; diğer ayetler sıfırlanmıyor',
    ] },
    { s: '1.0.41', t: '2026-11-19', sa: '00:03', durum: 'Web', l: [
      'Okuyarak pekiştir: her dersin Örnekler bölümünün sonunda; dersin örnek kelimelerini kâriden dinle, kendin oku. Yapay zekâ yüzde, harf/hareke/med/tecvid dökümü ve "Nerede puan kaybettin?" gösterir; kâri ve senin okuyuşun yan yana dinlenir. Ses telefonda değerlendirilir, gönderilmez',
    ] },
    { s: '1.0.40', t: '2026-11-18', sa: '23:45', durum: 'Test APK', l: [
      'Google ile giriş: Android\'de "[16] Account reauth failed" hatasında eski Google giriş yöntemiyle kendiliğinden bir kez daha denenir; olmazsa iki hatanın yazısı da gösterilir',
    ] },
    { s: '1.0.39', t: '2026-11-18', sa: '21:13', durum: 'Test APK', l: [
      'Düzeltme: çocuk modunda cezm, şedde ve med sorularında okunuş yerine "false" yazıyordu',
      'Çocuk modu yanlış cevapta: basılan seçenek kırmızı ve ✗, doğrusu yeşil; "Olmadı. Doğrusu yeşil olan, devam!"',
      'Çocuk modu İngilizcede de Türk camisindeki adlarla: üstün, esre, ötre, cezm, şedde, tenvin, med; soruda işaretin yeri de yazar (ör. "harfin üstünde küçük eğik çizgi")',
      'Sûreler Adası 4 sûreden 23 sûreye çıktı: camideki öğrenci ezber çizelgesindeki sûreler, çizelgedeki sırayla (Fâtiha, Kevser, İhlâs, Kureyş, Fîl, Nasr, Felak, Nâs, Mâûn, Kâfirûn, Tebbet, Asr, Tîn, Kadr, Zilzâl, İnşirâh, Duhâ, Hümeze, Tekâsür, Kâria, Âdiyât, Alak, Beyyine); sûre adları her dilde Türkçe',
      'Zar resmi kaldırıldı ("Karışık" durağında harekeli harfler, karma testte 🔀)',
      'Yoklama ("Biliyor muyum?") yıldız kazandırır: her doğru cevap bir yıldız; aynı yoklamada yalnız daha iyi sonuç yeni yıldız getirir',
    ] },
    { s: '1.0.38', t: '2026-11-18', sa: '19:52', durum: 'Test APK', l: [
      'Ana sayfa sadeleşti: tek ana yol "Bugünkü dersim"; sıradaki adım ve Başla düğmesi kartın içinde; Müfredat ve İlerleme ince satır',
      'Sûre ekranı: ilk ayet ilk ekranda; tekrar sayısı, renkler, kâri, okunuş, meal ve kural arama ⚙️ altında',
      'Ayarlar kısaldı: bölümler açılır-kapanır',
      '"Kendini dene": ders sayfalarında soru yalnız son sayfada; ayet ayet tecvidde kurallar açık, isteyen "Kendini dene"yi açar; günün sorusu ana sayfanın altında',
      'Hoca ödevi: hoca sınıfa "her gün N sayfa Kur\'an" verir; öğrencinin günlük hedefi bundan az olamaz; okunan sayfalar sınıf ekranında ve raporda (bugün, 7 gün)',
      'Çocuk modu (çocuk testi): durak sonunda "Sonraki durak" yıldızların hemen altında; tek yıldızda "Bitirdin, aferin!"; düğmeler en az 48 px; 4–6 yaşta harf yağmuru yerinde durur ve 1 hatayla da üç yıldız; Yıldızlarım\'da yazılar büyüdü; kısa ekranda "Hadi çizelim" hep görünür',
      'Ezber: önceki sûreye bağlama. Sûrenin ilk dersinde, önceki sûre ezberdeyse Bağla adımı onun son ayetinden başlar (ör. İhlâs 4 → Felak 1–3); araya besmele okunsa da okunmasa da takip eder',
    ] },
    { s: '1.0.37', t: '2026-11-18', sa: '17:41', durum: 'Web', l: [
      'Kur\'an okuma: Kur\'an sekmesinin başında "Kaldığın yer" (sûre, ayet, sayfa, cüz) ve "Devam et"; okurken ekrandaki ayet kendiliğinden kaydedilir',
      'Günlük okuma hedefi: varsayılan 5 sayfa (1, 2, 5, 10, 20 ya da yok); "Okudum" denince ya da sayfada 30 sn kalınca sayılır; hedef dolunca tebrik',
      'Yer imleri: ayet numarasına dokun, 3 renkten birini seç; "Yer imleri" listesinden o ayete dön',
      'Üç görünüm (Mushaf, Modern, Meal ile) ve üç sayfa rengi (Açık, Sepya, Gece); Arapça yazı boyu, renkli tecvid, sayfaya git',
      'Ayet menüsü: dinle, meal, tecvidini çalış, yer imi; "Dinle" ile sayfadaki ayetler sırayla okunur; kaydırarak sayfa çevirme',
      'Bütün sûreler listesi okuma ekranını o sûrenin sayfasında açar',
      'Hocamı bul (Profil ve Kâri seç): Fâtiha\'yı oku, sesinin perdesine ve okuma hızına en yakın 3 kâri; dinle ve "Bunu kârim yap". Kadın ve çocuk sesinde oktav farkı sayılmaz. Ses telefonda ölçülür, gönderilmez, saklanmaz',
    ] },
    { s: '1.0.36', t: '2026-11-18', durum: 'Test APK', l: [
      'Uygulama olarak yükle (PWA): Android ve bilgisayarda Chrome\'da ana sayfada ve Profil\'de "Yükle" düğmesi; ana ekrana simge, tam ekran, internetsiz dersler',
      'Günlük hatırlatma: kısa bir ayet ya da hadis (kaynağıyla) ve bugünkü dersine davet; ilk açılışta bir kez sorulur, Ayarlar\'da "Deneme bildirimi gönder"',
      'Kur\'an metni Türkiye (Diyanet) mushafı yazımıyla: med işaretleri, esre-i memdûde, durak işaretleri; Hamdullah hattı. Ayarlardan Medine yazımı da seçilebilir',
      'Seviye tespiti ("Seni tanıyalım"): kısa test; bildiğin konuların bölümleri atlanır, doğru yerden başlarsın',
      'Alıştırma: 5–8 soru, basitten zora; konuyu anlayınca "Konuyu anladın" ile biter; aynı sorular tekrar gelmez; bölüm testi ders uzunluğuna göre 6/8/10 soru',
      'Mahreç dersi: bölümlü video (Hafız Davut Kaya / Diyanet Dijital ve Tevhid Medya), harfi Kur\'an\'dan dinleme, "Sen oku" ile kontrol, "Hisset" ipuçları',
      'Ders metinlerindeki Arapça örnekler dokununca gerçek kâri sesiyle çalar; kalkale harfleri kalkale yapılan kelimeden dinletilir',
      'Ezberden oku: kelimeler okudukça açılır; okurken uyarı yok, ayet bitince değerlendirilir',
      'Müezzinlik bölümü: ezan, kamet, selâ, tesbihat dahil 17 metin; sırayla ezber, gizleme, tekrar, namaz sonrası provası',
      'Çocuk modu: yönerge her soru tipinde bir kez söylenir, aynı tip sorular bir arada, ipucu sesle yalnızca ilk yanlışta',
      'Çocuk modu: seviye yoklaması ve "Biliyorum" ile ada atlama; harf tanışmada Kur\'an\'dan dinleme',
      'Çocuk sesleri: sessize al düğmesi, üst üste dokunmada seslerin binmemesi, besmele Husarî tilavetinden',
      'Bütün dinleme düğmelerinde ⏹ Durdur',
      'Türk hafızlar: Hafız Davut Kaya, Osman Şahin, Mehmet Çevik (Diyanet Kur\'an portalı kayıtları)',
      'Sürüm numarası ve bu Yenilikler sayfası',
      'Büyükler kilidi: çarpım sorusu yerine velinin belirlediği 4 haneli PIN; açınca 5 dakika tekrar sorulmaz; PIN unutulursa yazıyla sayı',
      'Profil silme: her profilin yanında 🗑️, ne kaybolacağını gösteren onay, 10 saniye "Geri al"',
      'Günün sorusu ana sayfada ince, açılır-kapanır satır; Ayarlar\'dan gizlenebilir',
      'Kullanıcı testi düzeltmeleri: ders metni ilk ekranda, ders sekmeleri küçük telefona sığıyor, düğmeler en az 44 px, alt menü yazısı büyüdü',
      'Daha hızlı ilk açılış: hesap sistemi ve İngilizce içerik yalnız gerektiğinde yükleniyor; uzun sûreler daha hızlı açılıyor',
      'Yazılar: "Mahreç", "Hazırlık" bölümü, bölüm testinde doğru soru sayısı; yeni başlayana "0 gün seri" gösterilmiyor',
      'Çocuk modu: besmele durakta bir kez (yazılı ve Husarî sesiyle); küçük telefonda "Devam et" üstte',
      'Ezber çalış: ezber artık kendi ekranında; 5 adım (Dinle, Bakarak, Yarısı gizli, Ezberden, Bağla), okudukça kelimeler açılır, sonuç aynı kartta, "Göz at"',
      'Ezber tekrarı: sûrenin ezberlenen kısmı gizli okunur; takılınan ayetler "zayıf" olur, yarın yine sorulur, tek tek çalışılabilir',
      'Ezber çalış: okuma bitince mikrofon kendiliğinden kapanır (gürültülü ortamda ve son kelimede takılınca da); hatalı ayetin altında tek dokunuşla "Bu ayeti tekrar oku", hatalar "Hataları gör" altında; mikrofonun altında durum yazısı',
      'Ezber sekmesi sadeleşti: "Bugün" kartında tek Başla (yeni ders, yakın ve uzak tekrar sırayla), ilerleme halkalı Ezberlerim; hatim ve sayfa okuma "Sayfa ve hatim" ekranında',
    ] },
    { s: '1.0.35', t: '2026-11-15', l: [
      'Sûre sûre (ayet ayet) tecvid, hikâye tarzı kısa anlatım, günün sorusu',
      'Çocuk tarafı: hafıza oyunu, harf yağmuru, kelimede harf bul; veli özeti ve haftalık hatırlatma',
      'Hoca/kurs: çocuklara durak ödevi, bütün sınıflara ödev, yazdırılabilir sınıf raporu',
      'Krem-bordo tema, hızlı tanıtım kartı, renk kontrastı düzeltmeleri',
      'Meşk modu, Sûreler Adası, çocuk sûrelerini internetsiz indirme',
      '18 yeni kâri; kâri seçimi türe göre gruplandı',
    ] },
    { s: '1.0.25', t: '2026-11-14', l: ['Sûreler Adası, yeni çocuk oyunları, mushaf işaretleri, okunuşun kademeli gizlenmesi'] },
    { s: '1.0.24', t: '2026-11-14', l: ['Bugünkü dersim (günlük plan), yarım testi sürdürme, sesli yönerge, hoca harf sesi kaydı, ebeveyn özeti, ders içi hızlı kontrol'] },
    { s: '1.0.23', t: '2026-11-14', l: ['Yaş grupları ve profiller, çocuk modu (Harf Yolculuğu, oyunlar, ebeveyn kilidi), bölüm sonu âyet/hadis müjdesi'] },
    { s: '1.0.22', t: '2026-11-14', l: ['Düzeltme: Android\'de sûre ekranı açılmıyordu'] },
    { s: '1.0.21', t: '2026-11-14', l: ['Yeni logo'] },
    { s: '1.0.20', t: '2026-11-14', l: ['Yapay zekâ okuma raporu, renk temaları, birden çok sınıf, açılışta hadis'] },
  ];
  const g = typeof window !== 'undefined' ? window : globalThis;
  g.SURUMLER = { SURUM, YAYIN: YAYIN === 'YAYIN' + '_YER' ? '' : YAYIN, LISTE };
  if (typeof module !== 'undefined') module.exports = g.SURUMLER;
})();
