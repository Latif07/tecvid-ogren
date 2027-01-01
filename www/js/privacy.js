/* Kur'an Yolum — privacy screen and the consent steps (account creation, sending a voice recording).
 * The screen states only what the code does; <mark class="priv-todo"> marks what the owner still has to fill in. */
'use strict';
  const PRIVACY_OK_KEY = 'tecvid-ogren.privacyOk';   // this device has agreed once (used for Google on the sign-in tab)
  const privacyAccepted = () => { try { return localStorage.getItem(PRIVACY_OK_KEY) === '1'; } catch (e) { return false; } };
  const rememberPrivacyOk = () => { try { localStorage.setItem(PRIVACY_OK_KEY, '1'); } catch (e) { } };
  const privacyLink = () => `<button class="link" data-git="gizlilik">${t('Gizlilik bilgisini oku')}</button>`;
  const signUpConsentHTML = () => `<label class="secim-satir priv-consent"><input type="checkbox" id="privOk"> <span>${t('Gizlilik bilgisini okudum. Hesabı kendim için açıyorsam yetişkinim; bir çocuk içinse velisi ya da vasisiyim ve onay veriyorum.')}</span></label>${privacyLink()}`;
  // Returns false (and says why) while the sign-up box is not ticked
  function signUpConsentGiven(showError) {
    const box = document.getElementById('privOk'); if (box && box.checked) { rememberPrivacyOk(); return true; }
    showError(t('Devam etmek için onay kutusunu işaretle.')); if (box) box.scrollIntoView({ block: 'center' }); return false;
  }
  // Google creates the account on first use, even from the sign-in tab
  async function confirmGoogleSignIn() {
    if (privacyAccepted()) return true;
    const ok = await confirmDialog(t('Google ile devam'), t('Bu Google hesabıyla daha önce giriş yapılmadıysa yeni bir hesap açılır. Gizlilik bilgisini okudum; yetişkinim ya da hesabı kullanacak çocuğun velisi/vasisi olarak onaylıyorum.'), t('Onaylıyorum'), false);
    if (ok) rememberPrivacyOk();
    return ok;
  }
  const confirmRecordingSend = (className, forChild) => confirmDialog(t('Ses kaydı hocaya gönderilsin mi?'), t('Kayıt “{0}” sınıfının hocasına gider ve Google Firebase’de saklanır. Uygulama hocanın kimliğini doğrulamaz. Silmek için sınıftan ayrıl ya da hocadan silmesini iste.', className) + (forChild ? ' ' + t('Bu bir çocuk profili: velisi ya da vasisi olarak ses kaydının gönderilmesini onaylıyorum.') : ''), t('Onaylıyorum, gönder'), false);

  EKRAN.gizlilik = function () {
    app.innerHTML = `${pageHeader(t('Gizlilik bilgisi'))}<main class="privacy">
      <article class="kart"><h2>${t('Kim sorumlu?')}</h2><ul>
        <li>${t('Veri sorumlusu:')} Latif Türk</li>
        <li>${t('İletişim:')} mrlatifturk@gmail.com</li>
        <li>${t('Verilerin işlenmesinin hukuki dayanağı ve haklarınız:')} ${t('Verilerini rızana dayanarak işleriz. Verilerine erişme, düzeltme ve silme isteme, rızanı geri çekme hakkın vardır. Şikâyet: Birleşik Krallık’ta ICO, Türkiye’de Kişisel Verileri Koruma Kurumu.')}</li>
      </ul></article>
      <article class="kart"><h2>${t('Hesap açmadan')}</h2><ul>
        <li>${t('İlerlemen, testlerin, notların (sesli notlar dahil), profiller (ad ve yaş grubu) ve hata kaydı bu cihazda saklanır.')}</li>
        ${PLAY_BUILD ? `<li>${t('Okuma kontrolü ve ses ölçümü için aldığın kayıtlar cihazda işlenir; sunucuya gönderilmez.')}</li>` : `<li>${t('Okuma kontrolü ve ses ölçümü için aldığın kayıtlar cihazda işlenir; sunucuya gönderilmez. Sunucuya giden tek ses kaydı, “Hocama gönder” ile yolladığındır.')}</li>`}
        ${PLAY_BUILD ? `<li>${t('Dualara kendi eklediğin sesler bu cihazda kalır. Silmek için metni aç, “Ses kayıtlarını düzenle” ekranında “Sil”e dokun.')}</li>` : `<li>${t('Dualara kendi eklediğin sesler bu cihazda kalır; sen “Kayıtları gönder” ile paylaşmadıkça hiçbir yere gitmez. Silmek için metni aç, “Ses kayıtlarını düzenle” ekranında “Sil”e dokun.')}</li>`}
        <li>${t('Uygulamada reklam ya da kullanım istatistiği (analytics) kodu yok.')}</li>
      </ul></article>
      ${PLAY_BUILD ? '' : `<article class="kart"><h2>${t('Hesap açarsan (Google Firebase)')}</h2><ul>
        <li>${t('Giriş için e-posta ve şifren ya da Google hesabın (ad, e-posta, profil resmi) Google Firebase ile kullanılır.')}</li>
        <li>${t('Hesabına e-postan, profil listesi (çocukların adı ve yaş grubu dahil) ve her profilin verisi kaydedilir: ilerleme, test ve okuma geçmişi, ezber, yazılı notlar, yer imleri, ayarlar, çocuğun çalışma süresi ve ses ölçüsü sonuçları (perde, süre).')}</li>
        <li>${t('Sesli notlar hesaba yüklenmez.')}</li>
      </ul></article>`}
      ${PLAY_BUILD ? '' : `<article class="kart"><h2>${t('Sınıfa katılırsan')}</h2><ul>
        <li>${t('Sınıfı açan hoca; yazdığın adı, bölüm ve test sonuçlarını, ezberini, okuma sayılarını, serini ve çocuk profiliyse yıldızlarını görebilir. Diğer öğrenciler göremez. Bu özet her eşitlemede güncellenir.')}</li>
        <li>${t('Sınıf kodunu bilen giriş yapmış kişiler sınıfın adını, ödevini ve toplam yıldız sayısını görebilir.')}</li>
        <li>${t('Uygulama hocanın kimliğini doğrulamaz. Sınıf kodunu yalnızca tanıdığın hocadan al.')}</li>
      </ul></article>`}
      ${PLAY_BUILD ? '' : `<article class="kart"><h2>${t('Hocaya ses kaydı')}</h2><ul>
        <li>${t('Kayıt yalnızca sen “Hocama gönder” dersen gider (en fazla 2 dakika). Adın, sûre ve tarihle birlikte Google Firebase’de saklanır.')}</li>
        <li>${t('Sen ve sınıfı açan hoca erişebilir; uygulamanın Firebase projesini yönetenler de teknik olarak erişebilir.')}</li>
      </ul></article>`}
      ${PLAY_BUILD ? '' : `<article class="kart"><h2>${t('Yorum gönderirsen')}</h2><ul>
        <li>${t('Yazdığın mesaj, istersen adın, uygulama sürümü, cihaz bilgisi ve son hata kayıtları Google Firebase’e kaydedilir. Yalnız geliştirici okur.')}</li>
        <li>${t('En fazla 12 ay saklanır ve elle silinir. Daha önce silinmesini istersen e-posta gönder.')}</li>
      </ul></article>`}
      <article class="kart"><h2>${t('Dış hizmetler')}</h2><ul>
        <li>${t('Bu hizmetlere bağlanınca IP adresin ve cihaz/tarayıcı bilgin onlara ulaşır:')}</li>
        ${PLAY_BUILD ? '' : `<li>${t('Google Firebase: hesap, eşitleme, sınıf ve yorumlar.')}</li>`}
        <li>${t('everyayah.com, qurancdn.com, quranicaudio.com ve Diyanet sunucusu: Kur’an sesleri; Diyanet sunucusu ayrıca mushaf yazı tipi.')}</li>
        <li>${t('YouTube: mahreç videolarının bulunduğu sayfa açılınca önizleme resmi, oynatınca video yüklenir.')}</li>
        ${PLAY_BUILD ? '' : `<li>${t('GitHub Pages: web sürümünün yayınlandığı yer.')}</li>`}
        ${PLAY_BUILD ? `<li>${t('Geri bildirim ve yedek yalnızca sen paylaşırsan, seçtiğin uygulamaya gider. Geri bildirime cihaz bilgisi ve son hata kayıtları eklenir.')}</li>` : `<li>${t('Geri bildirim, yedek ve kayıt paylaşımı yalnızca sen paylaşırsan, seçtiğin uygulamaya gider. Geri bildirime cihaz bilgisi ve son hata kayıtları eklenir.')}</li>`}
      </ul></article>
      ${PLAY_BUILD ? '' : `<article class="kart"><h2>${t('Saklama ve silme')}</h2><ul>
        <li>${t('Saklama süresi:')} ${t('Hesap verisi ve ses kayıtları en fazla 12 ay saklanır; süresi dolanlar elle silinir.')} ${t('Uygulama bunları süre dolunca kendiliğinden silmez.')}</li>
        <li>${t('Hesabı silmek: Ben → Hesabım → Hesabımı sil. Hesap verisi, katıldığın sınıflardaki kaydın, gönderdiğin ses kayıtları ve hocası olduğun sınıflar silinir.')}</li>
        <li>${t('Sınıftan ayrılmak o sınıftaki kaydını ve ses kayıtlarını siler (aynı hesaptaki başka bir profil hâlâ sınıftaysa kalır). Hoca da kayıtları silebilir.')}</li>
        <li>${t('Bir profili silmek ya da sıfırlamak, sınıflara gönderilmiş bilgileri silmez.')}</li>
        <li>${t('Uygulamaya giremiyorsan silme isteği:')} ${t('mrlatifturk@gmail.com adresine e-posta gönder.')}</li>
      </ul></article>`}
      ${PLAY_BUILD ? '' : `<article class="kart"><h2>${t('Çocuklar')}</h2><ul>
        <li>${t('Çocuk için hesap açmak ya da sınıfa ses göndermek velinin ya da vasinin onayıyla yapılmalıdır. Uygulama yaşı ve veliliği doğrulayamaz.')}</li>
        <li>${t('Veli onayı gereken yaş sınırı:')} ${t('18 yaşından küçükler için veli ya da vasi onayı istenir.')}</li>
      </ul></article>`}
      ${PLAY_BUILD ? `<article class="kart"><h2>${t('Saklama ve silme')}</h2><ul>
        <li>${t('Verilerin bu cihazda durur. Silmek için profili sıfırla ya da sil, ya da uygulamayı kaldır.')}</li>
      </ul></article>` : ''}
    </main>`;
  };
