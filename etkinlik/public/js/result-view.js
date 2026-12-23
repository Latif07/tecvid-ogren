// Pure content of the result page (sonuc.html). A redirect alone never proves that money arrived.
export function resultView(query, storedCheckoutUrl) {
  const view = { heading: '', text: '', linkText: 'Etkinliklere dön', resumeUrl: null };
  if (query.get('cancelled') === '1') {
    view.heading = 'Ödeme tamamlanmadı';
    view.linkText = 'Etkinliklere dön ve tekrar dene';
    if (storedCheckoutUrl) {
      view.resumeUrl = storedCheckoutUrl;
      view.text = 'Kart ödemesi tamamlanmadı, ücret alınmadı. İlk denemenizde ayrılan yer kısa bir süre '
        + 'sizin için tutulur; yeniden kayıt olmak yerine ödemeye kaldığınız yerden devam edebilirsiniz.';
    } else {
      view.text = 'Kart ödemesi iptal edildi, ücret alınmadı. Dilerseniz tekrar deneyebilirsiniz.';
    }
  } else if (query.get('ok') === '1') {
    view.heading = 'Kaydınız alındı';
    if (query.get('free') === '1') {
      view.text = 'Kaydınız alındı.';
    } else if (query.get('cash') === '1') {
      view.text = 'Kaydınız alındı. Ödemenizi etkinlikte nakit yapabilirsiniz.';
    } else {
      view.text = 'Ödemeniz işleniyor; tamamlandığında etkinlik yöneticisi kaydınızı onaylı görecektir.';
    }
  } else {
    view.heading = 'Sayfa bulunamadı';
    view.text = 'Bu sayfa doğrudan açılmamalı. Etkinlik listesine dönebilirsiniz.';
  }
  return view;
}
