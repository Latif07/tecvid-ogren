// Story drafts (prototype). ALL pending review by a religious advisor, pedagogue and parents.
// group: 'quran' (Quran stories, told by one narrator; prophets are not voiced as characters) or 'adab' (fictional manners tales).
// audio: set to true once recordings exist at audio/<id>/<n>.wav (n starts at 1, one per paragraph).
window.STORY_GROUPS = {
  quran: 'Kur\'an\'dan hikâyeler',
  adab: 'Güzel ahlak masalları'
};
window.STORIES = [
  {
    id: 'noah-ark', group: 'quran', emoji: '⛵', color: '#3aa6d8', audio: false, title: 'Hazreti Nuh ve Gemi', age: '3–6', minutes: 4,
    lesson: 'Sabır ve Allah\'a güven, insanı kurtarır.',
    sources: 'Hûd suresi 11/25-48',
    paragraphs: [
      'Çok uzun zaman önce Hazreti Nuh, insanlara güzel ahlakı ve Allah\'ı sevmeyi anlatırdı. Yıllarca sabırla, yumuşak bir sesle anlattı.',
      'Çok az kişi ona inandı. Ama Hazreti Nuh hiç yılmadı, çünkü Allah\'a güveniyordu.',
      'Sonra Allah ona büyük bir gemi yapmasını söyledi. Hazreti Nuh ve inananlar tahtaları birleştirip koca bir gemi yaptılar.',
      'Gemiye inananlar bindi. Her canlıdan da ikişer eş gemiye alındı: kuşlar, koyunlar, develer, daha nice canlılar.',
      'Gökten bol bol yağmur yağdı, sular yükseldi. Gemi, Allah\'ın koruması altında sakin sakin yüzdü.',
      'Sonra yağmur dindi, sular çekildi. Gemi Cudi Dağı\'nın üzerine yerleşti.',
      'Herkes gemiden indi ve Allah\'a şükretti. Tertemiz, yepyeni bir dünya onları bekliyordu.'
    ]
  },
  {
    id: 'jonah-dua', group: 'quran', emoji: '🐋', color: '#2b6f9e', audio: false, title: 'Hazreti Yunus ve Dua', age: '3–6', minutes: 4,
    lesson: 'Zor anlarda Allah\'a dua edince umut yeşerir.',
    sources: 'Enbiyâ suresi 21/87-88; Sâffât suresi 37/139-148',
    paragraphs: [
      'Hazreti Yunus bir şehrin insanlarına Allah\'ı anlatıyordu. İnsanlar dinlemeyince çok üzüldü ve şehirden ayrılıp bir gemiye bindi.',
      'Gemi denizde giderken dalgalar yükseldi. Yunus denize düştü ve Allah\'ın izniyle büyük bir balık onu yuttu.',
      'Balığın karnı karanlıktı. Yunus pişman oldu ve Allah\'a yalvardı.',
      'Şöyle dua etti: "Senden başka ilah yoktur. Seni her eksiklikten uzak tutarım. Ben kendime yazık edenlerden oldum."',
      'Allah onun duasını kabul etti ve onu sağ salim kıyıya çıkardı.',
      'Sonra Yunus şehrine döndü. Bu defa insanlar inandılar ve huzur buldular.',
      'Biz de üzüldüğümüzde Allah\'a dua ederiz. O bizi her zaman duyar.'
    ]
  },
  {
    id: 'cave-youths', group: 'quran', emoji: '⛰️', color: '#6c8e5a', audio: false, title: 'Mağaradaki Gençler', age: '6–10', minutes: 5,
    lesson: 'Allah\'a güvenen gençleri Allah korur.',
    sources: 'Kehf suresi 18/9-26',
    paragraphs: [
      'Yıllar önce bir şehirde bir grup genç yaşıyordu. Bu gençler yalnız Allah\'a inanıyorlardı. Şehirdeki insanlar ise Allah\'ı bırakıp başka şeylere tapıyordu.',
      'Gençler inançlarından vazgeçmedi. Zorluk çıkınca Allah\'a sığınıp şehirden ayrıldılar.',
      'Bir mağaraya girdiler ve şöyle dua ettiler: "Rabbimiz, bize katından bir rahmet ver ve bu işimizde bize doğru yolu göster."',
      'Allah onları mağarada derin bir uykuya yatırdı. Güneş doğdu, battı; yıllar geçti. Kur\'an\'a göre üç yüz dokuz yıl uyudular.',
      'Uyandıklarında bir gün ya da günün bir kısmı kadar uyuduklarını sandılar. İçlerinden biri yiyecek almak için şehre gitti.',
      'Şehir çok değişmişti. Artık insanlar Allah\'a inanıyordu. Böylece herkes, Allah\'ın vaadinin gerçek olduğunu anladı.',
      'Gençler Allah\'a güvenmişti. Allah da onları korumuş, onlara mucizevi bir güzellik göstermişti.'
    ]
  },
  {
    id: 'elephant-year', group: 'quran', emoji: '🐘', color: '#e0a030', audio: false, title: 'Fil Olayı: Kâbe\'yi Koruyan Kuşlar', age: '6–10', minutes: 5,
    lesson: 'Büyük güce değil, Allah\'ın korumasına güvenmeliyiz.',
    sources: 'Fîl suresi 105/1-5; olayın ayrıntıları siyer kaynaklarında rivayet olarak geçer',
    paragraphs: [
      'Mekke\'de Allah\'ın evi olan Kâbe vardı. İnsanlar oraya sevgiyle gelirdi.',
      'O zamanlar Yemen\'de Ebrehe adında bir hükümdar yaşıyordu. Kâbe\'ye gösterilen saygıyı kıskandı ve onu yıkmaya karar verdi.',
      'Büyük bir ordu ve fillerle yola çıktı. Mekke halkı bu orduya karşı koyacak güçte değildi, bu yüzden dağlara çekildiler.',
      'Rivayete göre ordu Mekke\'ye yaklaşınca fil ilerlemedi. Ne kadar zorlasalar da bir adım bile atmadı.',
      'O sırada gökyüzü kuşlarla doldu. Allah, sürü sürü küçük kuşlar gönderdi. Kuşlar ordunun üzerine küçük taşlar bıraktı.',
      'Ordu dağıldı, Kâbe zarar görmeden kaldı. Kur\'an bu olayı Fil Suresi\'nde anlatır.',
      'Gücü ve fili olan değil, Allah\'a güvenen kazandı.'
    ]
  },
  {
    id: 'fox-greeting', group: 'adab', emoji: '🦊', color: '#ff8a5c', audio: false, title: 'Tilki Tuki ve Selam', age: '3–6', minutes: 3,
    lesson: 'Selam vermek, komşuluğu güzelleştirir.',
    sources: 'Kurgu hikâye',
    paragraphs: [
      'Bir sabah küçük Tilki Tuki, ormandaki evinin kapısını açtı. Hava pırıl pırıldı.',
      'Yolda Kirpi Dikenli ile karşılaştı. Tuki başını öne eğdi ve hiçbir şey demeden yürüdü.',
      'Dikenli biraz üzüldü. "Acaba bana kızgın mı?" diye düşündü.',
      'Tuki, annesinin söylediğini hatırladı: "Selam vermek, kalbe kapı açmaktır."',
      'Hemen geri döndü ve gülümseyerek "Selamünaleyküm Dikenli!" dedi. Dikenli sevindi: "Aleykümselam Tuki!"',
      'O gün ormandaki herkese selam verdi. Orman bir başka güzel oldu.'
    ]
  },
  {
    id: 'bunny-sharing', group: 'adab', emoji: '🐰', color: '#4fb98f', audio: false, title: 'Tavşan Pamuk ve Havuç', age: '3–6', minutes: 3,
    lesson: 'Paylaşınca bereket çoğalır.',
    sources: 'Kurgu hikâye',
    paragraphs: [
      'Tavşan Pamuk bahçesinden kocaman bir havuç çıkardı. Çok mutlu oldu.',
      'Tam yiyecekken Sincap Fındık geldi. Karnı çok açtı ama hiçbir şey demedi.',
      'Pamuk bir an düşündü. Havuç onundu, ama komşusu aç duruyordu.',
      'Havucu ikiye böldü: "Gel, birlikte yiyelim Fındık."',
      'Fındık da sepetindeki cevizleri çıkardı. Sofra birden doldu, ikisi de doydu.',
      'Pamuk anladı: Paylaşınca elindekinden hiçbir şey eksilmedi, sevinç çoğaldı.'
    ]
  },
  {
    id: 'owl-honesty', group: 'adab', emoji: '🦉', color: '#7b8cff', audio: false, title: 'Baykuş Bilge ve Kırık Vazo', age: '6–10', minutes: 4,
    lesson: 'Doğru söylemek, hatadan da büyük bir erdemdir.',
    sources: 'Kurgu hikâye',
    paragraphs: [
      'Genç Baykuş Bilge, ağaç evinin rafındaki vazoyu yanlışlıkla düşürdü. Vazo kırıldı.',
      'İlk aklına gelen şey, kırık parçaları saklamak oldu. Kalbi hızla çarpıyordu.',
      'Ama içinden bir ses fısıldadı: "Doğru söylemek zor ama huzur verir."',
      'Babasının yanına gitti ve boynunu büküp anlattı: "Vazoyu ben kırdım, özür dilerim."',
      'Baba Baykuş gülümsedi: "Vazo kırılır, yenisi alınır. Ama doğruluk kırılırsa onarması zordur."',
      'O akşam Bilge, ağır bir yükten kurtulmuş gibi rahat uyudu.'
    ]
  }
];
