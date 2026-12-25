/* Kur'an Yolum — çocuk modu: Harf Yolculuğu, oyunlar, konfeti, yıldız maskot, ebeveyn kilidi.
 * app.js yüklenince window.CocukModu(api) ile bağlanır. Harflere hürmet: harfler oyunlarda
 * patlatılmaz/parçalanmaz; konfeti harfin etrafında patlar, harfler sepete özenle taşınır. */
(function () {
  'use strict';
  const DIL = window.DIL, EN = DIL === 'en';
  // Çocuk modu İngilizcede de Türk camilerinde kullanılan adlarla konuşur (üstün, esre, ötre, cezm, şedde, tenvin, med):
  // yurt dışındaki Türk camisine giden çocuklar bu adları bilir; Arapça terimler (fatḥah, sukūn…) onlara yabancı.
  const COCUK_EN = {
    'Üstün': 'Üstün', 'Esre': 'Esre', 'Ötre': 'Ötre', 'Cezm': 'Cezm', 'Tenvin': 'Tenvin', 'Şedde': 'Şedde', 'Med (uzatma)': 'Med (making it long)',
    'Hangisinde cezm var?': 'Which one has a cezm?', 'Hangisinde med (uzatma) işareti var?': 'Which one has the med (long) sign?',
    'İkisi de cezm': 'Both have cezm', 'Med işareti: uzat': 'Med sign: make it long',
    'Ötre harfin üstünde küçük bir vav gibidir.': 'Ötre looks like a tiny vav (و) on top of the letter.',
    'Harfin üstündeki küçük <b>vav</b> gibi işarete <b>ötre</b> denir. Harfe “u” sesi verir.': 'The tiny <b>vav</b>-like mark on top of a letter is called <b>ötre</b>. It gives the letter a “u” sound.',
    'Harfin üstündeki küçük yuvarlağa <b>cezm</b> denir. Cezmli harf, kendinden önceki harfle birlikte okunur.': 'The tiny circle on top of a letter is called <b>cezm</b>. A letter with cezm is read together with the letter before it.',
    'İki üstün, iki esre ya da iki ötreye <b>tenvin</b> denir. Okurken sona “n” sesi eklenir.': 'Two üstün, two esre or two ötre are called <b>tenvin</b>. You add an “n” sound at the end.',
    '{0} hangisinde?': 'Which one has {0}?',
    'harfin üstünde küçük eğik çizgi': 'a little slanted line on top of the letter', 'harfin altında küçük eğik çizgi': 'a little slanted line under the letter', 'harfin üstünde küçük vav (و) gibi': 'like a tiny vav (و) on top of the letter',
    'Üstünden sonra elif, esreden sonra ye, ötreden sonra vav gelirse ses <b>uzatılır</b>.': 'If elif comes after üstün, ye after esre or vav after ötre, the sound is made <b>long</b>.',
  };
  const t = (s, ...a) => { if (!(EN && COCUK_EN[s])) return window.t(s, ...a); let r = COCUK_EN[s]; a.forEach((x, i) => { r = r.split('{' + i + '}').join(x); }); return r; };

  // ------------------------------------------------------------ konfeti (kendi çizimimiz, internetsiz)
  const Konfeti = (function () {
    let cv = null, cx = null, parca = [], calisiyor = false;
    const RENK = ['#f2b233', '#2fae88', '#ef6f8a', '#5aa9f0', '#a77bf3', '#ffd166', '#06d6a0'];
    const azHareket = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    function hazirla() {
      if (cv && cv.isConnected) return;
      cv = document.createElement('canvas'); cv.className = 'konfeti'; cv.setAttribute('aria-hidden', 'true');
      document.body.appendChild(cv); cx = cv.getContext('2d'); boyut();
    }
    function boyut() { if (!cv) return; const d = window.devicePixelRatio || 1; cv.width = innerWidth * d; cv.height = innerHeight * d; cx.setTransform(d, 0, 0, d, 0, 0); }
    window.addEventListener('resize', boyut);
    function yildizCiz(r) { cx.beginPath(); for (let i = 0; i < 10; i++) { const a = Math.PI / 5 * i - Math.PI / 2, rr = i % 2 ? r * .45 : r; cx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } cx.closePath(); cx.fill(); }
    function dongu() {
      cx.clearRect(0, 0, innerWidth, innerHeight);
      parca = parca.filter(p => p.omur > 0 && p.y < innerHeight + 30);
      for (const p of parca) {
        p.vx *= .985; p.vy = p.vy * .985 + p.g; p.x += p.vx; p.y += p.vy; p.a += p.va; p.omur--;
        cx.save(); cx.globalAlpha = Math.min(1, p.omur / 30); cx.translate(p.x, p.y); cx.rotate(p.a); cx.fillStyle = p.renk;
        if (p.sekil === 0) cx.fillRect(-p.r, -p.r * .45, p.r * 2, p.r * .9);
        else if (p.sekil === 1) { cx.beginPath(); cx.arc(0, 0, p.r * .6, 0, 7); cx.fill(); }
        else yildizCiz(p.r);
        cx.restore();
      }
      if (parca.length) requestAnimationFrame(dongu); else { calisiyor = false; cx.clearRect(0, 0, innerWidth, innerHeight); }
    }
    function ekle(x, y, n, guc, asagi) {
      hazirla();
      for (let i = 0; i < n; i++) {
        const a = asagi ? Math.PI / 2 + (Math.random() - .5) * .6 : Math.random() * Math.PI * 2, h = guc * (.45 + Math.random() * .75);
        parca.push({ x, y, vx: Math.cos(a) * h, vy: asagi ? Math.random() * 2 + 1 : Math.sin(a) * h - guc * .55, g: .16 + Math.random() * .08, a: Math.random() * 6, va: (Math.random() - .5) * .3, r: 4 + Math.random() * 4, renk: RENK[i % RENK.length], sekil: i % 7 === 0 ? 2 : i % 3, omur: 90 + Math.random() * 60 });
      }
      if (!calisiyor) { calisiyor = true; requestAnimationFrame(dongu); }
    }
    return {
      durdur() { parca = []; clearInterval(this._z); },
      // Bir öğenin (ya da noktanın) etrafında küçük patlama
      patlat(hedef, n = 34) {
        let x = innerWidth / 2, y = innerHeight / 2;
        if (hedef && hedef.getBoundingClientRect) { const r = hedef.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; }
        else if (hedef && hedef.x != null) { x = hedef.x; y = hedef.y; }
        ekle(x, y, azHareket() ? Math.round(n / 3) : n, 7);
      },
      // Büyük kutlama: iki yandan patlama + yukarıdan yağmur
      kutla() {
        if (azHareket()) { ekle(innerWidth / 2, innerHeight / 3, 30, 7); return; }
        ekle(innerWidth * .15, innerHeight * .7, 60, 11); ekle(innerWidth * .85, innerHeight * .7, 60, 11);
        let k = 0; clearInterval(this._z); const z = this._z = setInterval(() => { for (let i = 0; i < 4; i++) ekle(Math.random() * innerWidth, -10, 6, 2, true); if (++k > 12) clearInterval(z); }, 120);
      }
    };
  })();
  window.Konfeti = Konfeti;

  // ------------------------------------------------------------ yumuşak "tık" sesi (müzik aleti yok)
  let AC = null;
  let sonTik = 0;
  function tik(iyi) {
    const n = Date.now(); if (window.__sessiz || n - sonTik < 90) return; sonTik = n;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      const o = AC.createOscillator(), g = AC.createGain(), s = AC.currentTime;
      o.type = 'sine'; o.frequency.setValueAtTime(iyi ? 520 : 260, s); o.frequency.exponentialRampToValueAtTime(iyi ? 900 : 200, s + .09);
      g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(.08, s + .015); g.gain.exponentialRampToValueAtTime(.0001, s + .14);
      o.connect(g); g.connect(AC.destination); o.start(s); o.stop(s + .16);
    } catch (e) { }
  }

  // ------------------------------------------------------------ sesli yönerge
  // Telefonda (APK) Android'in kendi konuşma motoru (TextToSpeech eklentisi); tarayıcıda Web Speech API.
  // Android WebView'de speechSynthesis yoktur; bu yüzden eklenti kullanılır.
  const Sesli = {
    acik: true,
    hiz: .9,   // speech rate, chosen by the child in the appearance panel
    soyle(metin) {
      if (!this.acik || !metin) return;
      metin = String(metin).replace(/<[^>]+>/g, '').replace(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]+/g, '')
        .replace(/\(s\.a\.v\.\)/g, EN ? '(peace be upon him)' : 'sallallahu aleyhi ve sellem')
        .replace(/[\p{Extended_Pictographic}\uFE0F\u200D▶›★☆←→]/gu, '').replace(/[‘’ʿʾ“”"]/g, '');
      // Türkçe konuşma motoru için harf adlarının okunuşu (yazıdaki ad değişmez)
      if (!EN) metin = this.okunus(metin);
      metin = metin.replace(/\s+/g, ' ').trim();
      if (!metin) return;
      // Konuşma başlarken çalan ayet/harf sesi durur (sesler üst üste binmesin)
      if (window.stopAudio && !this._sesDurdurma) window.stopAudio(); if (window.HarfSes && HarfSes.dur) HarfSes.dur();
      const lang = EN ? 'en-GB' : 'tr-TR';
      const TTS = window.capEklenti && window.capEklenti('TextToSpeech');
      const no = ++this._no, bitti = () => { if (this._no === no) { this.konusuyor = false; this._dugme && this._dugme(); this._dugme = null; } };
      this.konusuyor = true;
      // Flush: yeni konuşma öncekini keser; sıra numarası eski isteklerin sonradan başlamasını engeller
      if (TTS) { TTS.speak({ text: metin, lang, rate: Sesli.hiz, queueStrategy: 0 }).then(bitti, bitti); return; }
      try { const ss = window.speechSynthesis; if (!ss) return bitti(); ss.cancel(); const u = new SpeechSynthesisUtterance(metin); u.lang = lang; u.rate = Sesli.hiz; u.onend = bitti; u.onerror = bitti; ss.speak(u); } catch (e) { bitti(); }
    },
    // Konuşma motoru için okunuş düzeltmesi: yazıdaki â/î/û ve dinî terimler motorun doğal okuyacağı hâle getirilir (ekranda yazı değişmez)
    okunus(metin) {
      metin = String(metin).replace(/(?<!\p{L})Ğayn(?!\p{L})/gu, 'Gayın').replace(/(?<!\p{L})Ayn(?!\p{L})/gu, 'Ayın');
      metin = metin.replace(/Selâmün aleyküm/gi, m => (m[0] === 'S' ? 'Selamün aleyküm' : 'selamün aleyküm'))
        .replace(/Esselâmü aleyküm/gi, 'Es selamü aleyküm').replace(/Bârekallah/gi, 'Barekallah').replace(/Mâşâallah|Maşaallah/gi, 'Maşallah');
      return metin.replace(/â/g, 'a').replace(/Â/g, 'A').replace(/î/g, 'i').replace(/Î/g, 'İ').replace(/û/g, 'u').replace(/Û/g, 'U');
    },
    _no: 0, konusuyor: false, _dugme: null,
    // Düğmeli konuşma: konuşurken düğme ⏹ olur, tekrar dokununca susar
    dugmeyle(btn, metin) {
      if (this.konusuyor && this._btn === btn) { this.sus(); return; }
      this.sus(); const D = window.SesDugme; if (window.stopAudio) window.stopAudio(); if (window.HarfSes && HarfSes.dur) HarfSes.dur();
      const a = this.acik; this.acik = true; this._btn = btn;
      if (btn && D) D.caliyor(btn); this._dugme = () => { if (btn && D) D.birak(btn); this._btn = null; };
      this._sesDurdurma = true; this.soyle(metin); this._sesDurdurma = false; this.acik = a;
    },
    sus() { const TTS = window.capEklenti && window.capEklenti('TextToSpeech'); if (TTS) TTS.stop().catch(() => { }); try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) { }
      this._no++; this.konusuyor = false; if (this._dugme) { const f = this._dugme; this._dugme = null; f(); } }
  };
  window.Sesli = Sesli;

  // ------------------------------------------------------------ hocanın kaydettiği harf sesleri (bu telefonda, IndexedDB)
  // Anahtarlar: 'h:<harf>' (harfin okunuşu), 'hr:<harf>:<0|1|2>' (üstün/esre/ötreli hece)
  // Arabic is only ever heard from a person: a teacher's recording on this phone or in the app, else the shipped recording of
  // the letter's name (www/harf, MIT licence; single letters only, none for lam-alif or hamza). There is no synthetic fallback
  const CLIP_LETTERS = 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي';
  const letterClipUrl = k => { const [kind, h] = String(k).split(':'); return kind === 'h' && h && h.length === 1 && CLIP_LETTERS.includes(h) ? 'harf/h-' + h.codePointAt(0).toString(16).padStart(4, '0') + '.mp3' : ''; };
  const HarfSes = (function () {
    const anahtarlar = new Set(), paket = new Set(); let db = null, hazir = null, calan = null;
    // Anahtar → dosya adı: 'h:ب' → h-0628.mp3, 'hr:ب:0' → hr-0628-0.mp3, 'h:لا' → h-0644-0627.mp3
    const dosya = k => { const [tur, h, i] = k.split(':'); return 'sesler/harf/' + tur + '-' + [...h].map(c => c.codePointAt(0).toString(16).padStart(4, '0')).join('-') + (i != null ? '-' + i : '') + '.mp3'; };
    fetch('sesler/harf/liste.json').then(r => r.ok ? r.json() : []).then(l => (l || []).forEach(k => paket.add(k))).catch(() => { });
    function ac() {
      if (hazir) return hazir;
      hazir = new Promise(coz => {
        try {
          const r = indexedDB.open('husn-harf-ses', 1);
          r.onupgradeneeded = () => r.result.createObjectStore('ses');
          r.onsuccess = () => { db = r.result; const tx = db.transaction('ses').objectStore('ses').getAllKeys(); tx.onsuccess = () => { (tx.result || []).forEach(k => anahtarlar.add(k)); coz(); }; tx.onerror = () => coz(); };
          r.onerror = () => coz();
        } catch (e) { coz(); }
      });
      return hazir;
    }
    const islem = (mod, f) => ac().then(() => new Promise((ok, no) => { if (!db) return no(new Error('db')); const st = db.transaction('ses', mod).objectStore('ses'); const r = f(st); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }));
    return {
      ac, var: k => anahtarlar.has(k) || paket.has(k), kendi: k => anahtarlar.has(k), paket: k => paket.has(k), sayi: on => [...anahtarlar].filter(k => k.startsWith(on)).length,
      kaydet: (k, blob) => islem('readwrite', st => st.put(blob, k)).then(() => anahtarlar.add(k)),
      sil: k => islem('readwrite', st => st.delete(k)).then(() => anahtarlar.delete(k)),
      al: k => islem('readonly', st => st.get(k)),
      dur() { if (calan) { calan.pause(); if (calan.src.startsWith('blob:')) URL.revokeObjectURL(calan.src); calan = null; } if (this._btn && window.SesDugme) window.SesDugme.birak(this._btn); this._btn = null; },
      // Plays a letter clip shipped with the app (not a teacher recording); false when it cannot play
      async playClip(url, btn) {
        try {
          Sesli.sus(); if (window.stopAudio) window.stopAudio(); this.dur();
          const a = calan = new Audio(url);
          const release = () => { if (calan === a && this._btn && window.SesDugme) { window.SesDugme.birak(this._btn); this._btn = null; } };
          if (btn && window.SesDugme) { window.SesDugme.caliyor(btn); this._btn = btn; }
          a.onended = release;
          await a.play(); return true;
        } catch (e) { const cut = e && e.name === 'AbortError'; if (!cut && this._btn && window.SesDugme) { window.SesDugme.birak(this._btn); this._btn = null; } return cut; }   // cut off by another sound is fine
      },
      // A listen button is shown only when this is true
      hasSound(k) { return this.var(k) || !!letterClipUrl(k); },
      // 'hoca' (teacher recording), 'kayit' (shipped letter recording) or '' when nothing can play
      async playKey(k, btn) {
        if (btn && this._btn === btn && calan && !calan.ended) { this.dur(); return 'kayit'; }   // a second tap only stops
        if (this.var(k) && await this.cal(k, btn)) return 'hoca';
        const clip = letterClipUrl(k);
        return clip && await this.playClip(clip, btn) ? 'kayit' : '';
      },
      async cal(k, btn) {
        // Aynı düğmeye tekrar dokunulursa durur
        if (btn && this._btn === btn && calan && !calan.ended) { this.dur(); return false; }
        // Önce bu telefonda yapılan kayıt, yoksa uygulamayla gelen paket
        try {
          let url;
          if (anahtarlar.has(k)) { const b = await this.al(k); if (b) url = URL.createObjectURL(b); }
          if (!url && paket.has(k)) url = dosya(k);
          if (!url) return false;
          Sesli.sus(); if (window.stopAudio) window.stopAudio(); this.dur();
          const a = calan = new Audio(url);
          if (btn && window.SesDugme) { window.SesDugme.caliyor(btn); this._btn = btn; }
          a.onended = () => { if (calan === a && this._btn && window.SesDugme) { window.SesDugme.birak(this._btn); this._btn = null; } };
          await a.play(); return true;
        } catch (e) { const cut = e && e.name === 'AbortError'; if (!cut && this._btn && window.SesDugme) { window.SesDugme.birak(this._btn); this._btn = null; } return cut; }   // cut off by another sound is fine
      }
    };
  })();
  window.HarfSes = HarfSes;
  HarfSes.ac();

  // ------------------------------------------------------------ yıldız maskot (canlı tasviri yok: yüzsüz yıldız)
  const MASCOT_COLORS = { altin: ['#fff6c8', '#ffd24a', '#f2a516', '#d9890b', 0], pembe: ['#ffe3ef', '#ff8fbd', '#e5568f', '#c43d74', 10], mavi: ['#e3f2ff', '#6bb8ff', '#2f86e0', '#1f68b8', 25], yesil: ['#e2fbef', '#5fd6a0', '#22a46c', '#16804f', 45], mor: ['#f1e6ff', '#b88cff', '#8250e0', '#6337b8', 70], gece: ['#e6e9ff', '#7d8cff', '#3b4bd1', '#232f9e', 100] };
  let mascotColor = 'altin';
  const MASKOT = (boy = 72, cls = '', renk) => { const r = MASCOT_COLORS[renk || mascotColor] || MASCOT_COLORS.altin, id = 'mg-' + (renk || mascotColor); return `<svg class="maskot ${cls}" width="${boy}" height="${boy}" viewBox="0 0 100 100" aria-hidden="true">
    <defs><radialGradient id="${id}" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="${r[0]}"/><stop offset=".45" stop-color="${r[1]}"/><stop offset="1" stop-color="${r[2]}"/></radialGradient></defs>
    <path d="M50 6 L62 36 L94 38 L69 58 L77 90 L50 72 L23 90 L31 58 L6 38 L38 36 Z" fill="url(#${id})" stroke="${r[3]}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M42 30 Q50 22 58 30" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>
    <circle cx="86" cy="14" r="3" fill="${r[1]}"/><circle cx="12" cy="20" r="2.2" fill="${r[1]}"/><circle cx="90" cy="70" r="2" fill="${r[1]}"/></svg>`; };

  // ------------------------------------------------------------ ebeveyn kilidi
  // Veli 4 haneli PIN belirler (ilk kurulumda yazıyla yazılmış sayı sorulur, çocuk kendisi kuramasın).
  // Kilit açılınca 5 dakika tekrar sorulmaz. PIN unutulursa yazıyla sayı → yeni PIN.
  const PIN_KEY = 'tecvid-ogren.pin', ACIK_SURE = 5 * 60 * 1000;
  let acikKadar = 0;
  const pinOzet = p => { let h = 5381; for (const c of 'hk:' + p) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0; return h.toString(36); };
  const pinAl = () => { try { return localStorage.getItem(PIN_KEY); } catch (e) { return null; } };
  const pinYaz = p => { try { localStorage.setItem(PIN_KEY, pinOzet(p)); } catch (e) { } };
  function sayiYazi(n) {
    const yuz = Math.floor(n / 100), on = Math.floor(n / 10) % 10, bir = n % 10;
    if (EN) {
      const B = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'], O = ['', 'ten', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
      const G = ['ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
      const son = on === 1 ? G[bir] : [O[on], B[bir]].filter(Boolean).join('-');
      return [B[yuz] + ' hundred', son].filter(Boolean).join(' ');
    }
    const B = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'], O = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'];
    return [yuz === 1 ? 'yüz' : B[yuz] + ' yüz', O[on], B[bir]].filter(Boolean).join(' ');
  }
  // kip: 'gir' (PIN sor), 'yazi' (yazıyla sayı), 'yeni' (PIN belirle), 'tekrar' (PIN'i tekrar gir)
  function lockDialog(baslangic, zorla) {
    return new Promise(coz => {
      const d = document.createElement('div'); d.className = 'modal-arka';
      document.body.appendChild(d);
      let kip = baslangic, ilkPin = '', sayi = 0, sayi2 = 0;
      const bitir = v => { d.remove(); if (v) { acikKadar = Date.now() + ACIK_SURE; if (typeof PARENT_GATE !== 'undefined') PARENT_GATE.until = acikKadar; } coz(v); };   // one gate is enough: passing the lock also opens the child-profile screen
      const ciz = (hata) => {
        if (kip === 'yazi') { sayi = 100 + Math.floor(Math.random() * 400); sayi2 = 100 + Math.floor(Math.random() * 400); }   // a sum of two numbers written in words: a young child cannot do it
        const baslik = { gir: t('Büyükler için'), yazi: t('Büyükler için'), yeni: t('PIN belirle'), tekrar: t('PIN belirle') }[kip];
        const aciklama = {
          gir: t('Bu bölüm anne-baba ya da öğretmen içindir. 4 haneli PIN\'i gir.'),
          yazi: zorla === 'unuttum' ? t('Yeni PIN belirlemek için yazıyla yazılan iki sayının toplamını rakamla gir:') : t('Bu bölüm anne-baba ya da öğretmen içindir. Yazıyla yazılan iki sayının toplamını rakamla gir:'),
          yeni: t('Çocuğun bilmeyeceği 4 haneli bir PIN seç. Büyükler bölümüne her girişte sorulur; açınca 5 dakika tekrar sormaz.'),
          tekrar: t('Aynı PIN\'i bir kez daha gir.'),
        }[kip];
        d.innerHTML = `<div class="modal kart kilit" role="dialog" aria-modal="true"><h2>👨‍👩‍👧 ${baslik}</h2>
          <p>${aciklama}</p>
          ${kip === 'yazi' ? `<p class="kilit-soru"><b>${sayiYazi(sayi)} ${EN ? 'plus' : 'artı'} ${sayiYazi(sayi2)}</b></p>` : ''}
          <input ${kip === 'yazi' ? 'type="text"' : 'type="password" maxlength="4" class="pin-gir"'} inputmode="numeric" autocomplete="off" id="kilitCevap" aria-label="${t('Cevap')}">
          <p class="kirmizi kucukyazi" id="kilitHata" ${hata ? '' : 'hidden'}>${hata || ''}</p>
          <div class="satir"><button class="btn ikincil" id="kilitVazgec">${t('Vazgeç')}</button><button class="btn" id="kilitTamam">${t('Tamam')}</button></div>
          ${kip === 'gir' ? `<p class="kucukyazi" style="text-align:center"><button class="link" id="pinUnuttum">${t('PIN\'i unuttum')}</button></p>` : ''}</div>`;
        const inp = d.querySelector('#kilitCevap'); setTimeout(() => inp.focus(), 50);
        d.querySelector('#kilitVazgec').onclick = () => bitir(false);
        const un = d.querySelector('#pinUnuttum'); if (un) un.onclick = () => { kip = 'yazi'; zorla = 'unuttum'; ciz(); };
        const dene = () => {
          const v = inp.value.replace(/\D/g, '');
          if (kip === 'gir') { if (pinOzet(v) === pinAl()) return bitir(true); return ciz(t('PIN yanlış, tekrar dene.')); }
          if (kip === 'yazi') { if (+v === sayi + sayi2) { if (pinAl() && zorla !== 'unuttum') return bitir(true); kip = 'yeni'; return ciz(); } return ciz(t('Olmadı, tekrar dene.')); }
          if (v.length !== 4) return ciz(t('PIN 4 rakam olmalı.'));
          if (kip === 'yeni') { ilkPin = v; kip = 'tekrar'; return ciz(); }
          if (v !== ilkPin) { kip = 'yeni'; return ciz(t('İki PIN aynı değil, baştan gir.')); }
          pinYaz(v); bitir(true);
        };
        d.querySelector('#kilitTamam').onclick = dene;
        inp.onkeydown = e => { if (e.key === 'Enter') dene(); };
        if (kip !== 'yazi') inp.oninput = () => { if (inp.value.replace(/\D/g, '').length === 4) dene(); };
      };
      d.onclick = e => { if (e.target === d) bitir(false); };
      ciz();
    });
  }
  function ebeveynKilidi() {
    if (Date.now() < acikKadar) return Promise.resolve(true);
    return lockDialog(pinAl() ? 'gir' : 'yazi');
  }
  // Ayarlardan: PIN değiştir (önce mevcut kilit, sonra yeni PIN)
  async function pinDegistir() {
    if (pinAl() && !(await lockDialog('gir'))) return false;
    return lockDialog(pinAl() ? 'yeni' : 'yazi');
  }

  // ------------------------------------------------------------ harf bilgileri
  // [nokta sayısı, yeri, kalın mı, sessiz harf (TR), sessiz harf (EN), okunuş (TR) üstün/esre/ötre, okunuş (EN)]
  const LETTER_INFO = {
    'ا': [0, '', 0, '', '', ['e', 'i', 'u'], ['a', 'i', 'u']],
    'ب': [1, 'alt', 0, 'b', 'b'], 'ت': [2, 'ust', 0, 't', 't'], 'ث': [3, 'ust', 0, 's', 'th'], 'ج': [1, 'alt', 0, 'c', 'j'],
    'ح': [0, '', 0, 'h', 'ḥ', ['ha', 'hi', 'hu']], 'خ': [1, 'ust', 1, 'h', 'kh', ['ha', 'hı', 'hu']], 'د': [0, '', 0, 'd', 'd'], 'ذ': [1, 'ust', 0, 'z', 'dh'],
    'ر': [0, '', 0, 'r', 'r', ['ra', 'ri', 'ru']], 'ز': [1, 'ust', 0, 'z', 'z'], 'س': [0, '', 0, 's', 's'], 'ش': [3, 'ust', 0, 'ş', 'sh'],
    'ص': [0, '', 1, 's', 'ṣ'], 'ض': [1, 'ust', 1, 'd', 'ḍ'], 'ط': [0, '', 1, 't', 'ṭ'], 'ظ': [1, 'ust', 1, 'z', 'ẓ'],
    'ع': [0, '', 0, '‘', 'ʿ', ['‘a', '‘i', '‘u']], 'غ': [1, 'ust', 1, 'ğ', 'gh'], 'ف': [1, 'ust', 0, 'f', 'f'], 'ق': [2, 'ust', 1, 'k', 'q'],
    'ك': [0, '', 0, 'k', 'k'], 'ل': [0, '', 0, 'l', 'l'], 'م': [0, '', 0, 'm', 'm'], 'ن': [1, 'ust', 0, 'n', 'n'], 'و': [0, '', 0, 'v', 'w'],
    'ه': [0, '', 0, 'h', 'h'], 'لا': [0, '', 0, '', ''], 'ي': [2, 'alt', 0, 'y', 'y']
  };
  const reducedMotion = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NON_CONNECTING = new Set(['ا', 'د', 'ذ', 'ر', 'ز', 'و']);
  const SIMILAR_LETTERS = [['ب', 'ت', 'ث', 'ن', 'ي'], ['ج', 'ح', 'خ'], ['د', 'ذ'], ['ر', 'ز'], ['س', 'ش'], ['ص', 'ض'], ['ط', 'ظ'], ['ع', 'غ'], ['ف', 'ق'], ['ك', 'ل'], ['م', 'ه', 'و'], ['ا', 'لا']];
  const VOWEL_MARKS = ['َ', 'ِ', 'ُ'], TANWIN_MARKS = ['ً', 'ٍ', 'ٌ'], MADD_LETTERS = ['ا', 'ي', 'و'], SUKUN_MARK = 'ْ', SHADDA_MARK = 'ّ';
  const VOWEL_NAMES = [t('Üstün'), t('Esre'), t('Ötre')];
  // Soruda işaretin nerede olduğu da yazılır (çocuk adı unutmuş olabilir)
  const VOWEL_PLACES = () => [t('harfin üstünde küçük eğik çizgi'), t('harfin altında küçük eğik çizgi'), t('harfin üstünde küçük vav (و) gibi')];
  const THIN_LETTERS = ['ب', 'ت', 'ث', 'ج', 'د', 'ذ', 'ز', 'س', 'ش', 'ف', 'ك', 'ل', 'م', 'ن', 'و', 'ه', 'ي'];
  function readSyllable(h, i) {
    const b = LETTER_INFO[h]; if (EN) { if (h === 'ا') return b[6][i]; if (b[6]) return b[6][i]; return b[4] + ['a', 'i', 'u'][i]; }
    if (b[5]) return b[5][i]; return b[3] + (b[2] ? ['a', 'ı', 'u'] : ['e', 'i', 'u'])[i];
  }
  // Harfin harekesiz (cezmli) okunuşu. Adı 'sessiz' değil: çocuk modundaki sessize alma düğmesi aynı adı kullanıyor.
  const bareLetterSound = h => EN ? LETTER_INFO[h][4] : LETTER_INFO[h][3];
  const longVowel = i => EN ? ['ā', 'ī', 'ū'][i] : ['â', 'î', 'û'][i];

  // ------------------------------------------------------------ yardımcılar
  const randomInt = n => Math.floor(Math.random() * n);
  const pickOne = a => a[randomInt(a.length)];
  const karistir = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const arabicSpan = (s, cls = '') => `<span class="ar ${cls}" lang="ar">${s}</span>`;
  const BASMALA = 'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ';
  // Konuşma motoru Arapça sesleri (ع ح ق ص…) doğru çıkaramaz; okunuşu yazıda gösterilen sorularda yalnız yönerge söylenir
  const SPOKEN_READING = () => t('Yazılana uyan harfe dokun!');
  // Yönerge yalnızca ilk kez sesli söylenir (oturum boyunca); sonra soru sessiz açılır, 🔊 ile tekrar dinlenir
  const spokenInstruction = new Set();
  const ICON_READ = '👀 ', ICON_FIND = '🔎 ';
  // Harfin Kur'an'dan bir kelimede gerçek tilaveti (kelime kelime ses): [sûre:ayet, kelime sırası, kelime]
  const WORD_EXAMPLES = { 'ا': ['1:5', 1, 'إِيَّاكَ'], 'ب': ['1:1', 1, 'بِسۡمِ'], 'ت': ['105:1', 2, 'تَرَ'], 'ث': ['101:6', 3, 'ثَقُلَتۡ'], 'ج': ['106:4', 4, 'جُوعٖ'], 'ح': ['111:4', 2, 'حَمَّالَةَ'],
    'خ': ['106:4', 7, 'خَوۡفِۭ'], 'د': ['109:6', 2, 'دِينُكُمۡ'], 'ذ': ['111:3', 3, 'ذَاتَ'], 'ر': ['1:2', 3, 'رَبِّ'], 'ز': ['102:2', 2, 'زُرۡتُمُ'], 'س': ['105:4', 4, 'سِجِّيلٖ'], 'ش': ['108:3', 2, 'شَانِئَكَ'],
    'ص': ['1:7', 1, 'صِرَٰطَ'], 'ض': ['100:1', 2, 'ضَبۡحٗا'], 'ط': ['105:3', 3, 'طَيۡرًا'], 'ظ': ['94:3', 3, 'ظَهۡرَكَ'], 'ع': ['1:7', 4, 'عَلَيۡهِمۡ'], 'غ': ['1:7', 5, 'غَيۡرِ'], 'ف': ['105:1', 4, 'فَعَلَ'],
    'ق': ['106:1', 2, 'قُرَيۡشٍ'], 'ك': ['105:1', 3, 'كَيۡفَ'], 'ل': ['1:2', 2, 'لِلَّهِ'], 'م': ['1:4', 1, 'مَٰلِكِ'], 'ن': ['1:5', 2, 'نَعۡبُدُ'], 'و': ['1:5', 3, 'وَإِيَّاكَ'], 'ه': ['106:3', 3, 'هَٰذَا'], 'لا': ['109:2', 1, 'لَآ'], 'ي': ['1:4', 2, 'يَوۡمِ'] };
  const PRAISE = () => pickOne(EN ? ['Well done!', 'Mashallah!', 'Barakallahu feek!', 'Great job!', 'Excellent!'] : ['Aferin!', 'Maşallah!', 'Bârekallah!', 'Harikasın!', 'Çok güzel!']);

  window.CocukModu = function (api) {
    const { EKRAN, git, anaSayfa, ust, kaydet, bugun, seriGuncelle, toast } = api;
    const S = () => api.S();
    const profil = () => api.profil();
    const isYoungChild = () => profil().yas === 'kucuk';
    // Sessize al: kendiliğinden çıkan sesler (yönerge, övgü, tık, otomatik harf/ayet) susar; çocuğun bastığı Dinle düğmeleri çalar
    const isMuted = () => !!S().ayar.sessiz;
    const applySoundSettings = () => { window.__sessiz = isMuted(); Sesli.acik = !isMuted() && S().ayar.sesliYonerge !== false; Sesli.hiz = S().ayar.konusmaHizi || .9; };
    const muteButton = () => `<button class="c-sessiz ${isMuted() ? 'kapali' : ''}" data-sessiz aria-pressed="${isMuted()}" aria-label="${isMuted() ? t('Sesi aç') : t('Sessize al')}">${isMuted() ? '🔇' : '🔊'}</button>`;
    // Appearance panel for the child: theme, text size, star colour (no parent gate needed)
    const appearanceButton = () => `<button class="c-sessiz c-gorunum" data-c-gorunum aria-label="${t('Görünüm')}">🎨</button>`;
    const appearancePanel = () => {
      document.querySelectorAll('.c-gorunum-arka').forEach(x => x.remove());
      const d = document.createElement('div'); d.className = 'modal-arka c-gorunum-arka'; document.body.appendChild(d);
      const kapat = () => { d.remove(); api.ciz(); };
      const ciz_ = () => {
        const tema = S().ayar.tema || 'sistem', yazi = S().ayar.yazi || 1, top = toplamYildiz();
        d.innerHTML = `<div class="modal kart c-gorunum-panel" role="dialog" aria-modal="true"><h2>🎨 ${t('Görünüm')}</h2>
          <p class="kucukyazi soluk">${t('Ekran rengi')}</p><div class="c-gor-satir">${[['acik', '☀️', t('Açık')], ['koyu', '🌙', t('Koyu')], ['sistem', '📱', t('Telefona göre')]].map(([v, ik, ad]) => `<button class="c-gor-btn ${tema === v ? 'secili' : ''}" data-c-tema="${v}"><span>${ik}</span>${ad}</button>`).join('')}</div>
          <p class="kucukyazi soluk">${t('Yazı boyu')}</p><div class="c-gor-satir">${[[1, 'A'], [1.15, 'A+'], [1.3, 'A++']].map(([v, ad]) => `<button class="c-gor-btn ${yazi === v ? 'secili' : ''}" data-c-yazi="${v}">${ad}</button>`).join('')}</div>
          <p class="kucukyazi soluk">${t('Avatarım')}</p><div class="c-gor-satir c-avatarlar">${['🦁', '🐱', '🐰', '🐻', '🦊', '🐼', '🐯', '🐸', '🦄', '🐥', '🐢', '🐬'].map(e => `<button class="c-gor-btn c-avatar ${C().avatar === e ? 'secili' : ''}" data-c-avatar="${e}" aria-label="${e}"><span>${e}</span></button>`).join('')}</div>
          <p class="kucukyazi soluk">${t('Konuşma hızı')}</p><div class="c-gor-satir">${[[.7, '🐢', t('Yavaş')], [.9, '🙂', t('Normal')], [1.1, '🐇', t('Hızlı')]].map(([v, ik, ad]) => `<button class="c-gor-btn ${(S().ayar.konusmaHizi || .9) === v ? 'secili' : ''}" data-c-hiz="${v}"><span>${ik}</span>${ad}</button>`).join('')}</div>
          <p class="kucukyazi soluk">${t('Yıldızımın rengi')}</p><div class="c-renkler">${Object.entries(MASCOT_COLORS).map(([k, r]) => { const ac = top >= r[4]; return `<button class="c-renk ${C().renk === k || (!C().renk && k === 'altin') ? 'secili' : ''}" data-c-renk="${k}" ${ac ? '' : 'disabled'} aria-label="${k}">${MASKOT(36, '', k)}${ac ? '' : `<small>🔒 ${r[4]}★</small>`}</button>`; }).join('')}</div>
          <div class="satir"><button class="btn genis" id="cGorKapat">${t('Tamam')}</button></div></div>`;
        d.querySelectorAll('[data-c-tema]').forEach(b => b.onclick = () => { S().ayar.tema = b.dataset.cTema; if (typeof applyTheme === 'function') applyTheme(); kaydet(); ciz_(); });
        d.querySelectorAll('[data-c-yazi]').forEach(b => b.onclick = () => { S().ayar.yazi = +b.dataset.cYazi; if (typeof applyTheme === 'function') applyTheme(); kaydet(); ciz_(); });
        d.querySelectorAll('[data-c-avatar]').forEach(b => b.onclick = () => { C().avatar = b.dataset.cAvatar; kaydet(); ciz_(); });
        d.querySelectorAll('[data-c-hiz]').forEach(b => b.onclick = () => { S().ayar.konusmaHizi = +b.dataset.cHiz; Sesli.hiz = +b.dataset.cHiz; kaydet(); ciz_(); Sesli.soyle(t('Merhaba! Ben böyle konuşuyorum.')); });
        d.querySelectorAll('[data-c-renk]').forEach(b => b.onclick = () => { C().renk = b.dataset.cRenk; mascotColor = C().renk; kaydet(); ciz_(); });
        d.querySelector('#cGorKapat').onclick = kapat;
      };
      d.onclick = e => { if (e.target === d) kapat(); };
      ciz_();
    };
    document.addEventListener('click', e => { if (e.target.closest('[data-c-gorunum]')) appearancePanel(); });
    // "Büyükler" is no longer a bottom tab (kids tapped it by curiosity): a small lock in the top bar opens it behind the parent question
    const parentButton = () => `<button class="c-sessiz c-buyuk" data-c-buyuk aria-label="${t('Büyükler')}">🔒</button>`;
    document.addEventListener('click', async e => { if (e.target.closest('[data-c-buyuk]') && await ebeveynKilidi()) git('profil'); });
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-sessiz]'); if (!b) return;
      S().ayar.sessiz = !isMuted(); kaydet(); applySoundSettings();
      if (isMuted()) { Sesli.sus(); if (window.stopAudio) window.stopAudio(); HarfSes.dur(); }
      document.querySelectorAll('[data-sessiz]').forEach(x => { x.outerHTML = muteButton(); });
      toast(isMuted() ? t('🔇 Sessiz: yalnız Dinle düğmeleri çalar.') : t('🔊 Sesler açık.'));
    });
    const LETTERS = window.TC.HARFLER.map(h => h[0]);
    const LETTER_NAMES = EN ? ['Alif', 'Bāʾ', 'Tāʾ', 'Thāʾ', 'Jīm', 'Ḥāʾ', 'Khāʾ', 'Dāl', 'Dhāl', 'Rāʾ', 'Zāy', 'Sīn', 'Shīn', 'Ṣād', 'Ḍād', 'Ṭāʾ', 'Ẓāʾ', 'ʿAyn', 'Ghayn', 'Fāʾ', 'Qāf', 'Kāf', 'Lām', 'Mīm', 'Nūn', 'Wāw', 'Hāʾ', 'Lām-alif', 'Yāʾ'] : window.TC.HARFLER.map(h => h[1]);
    const letterName = h => LETTER_NAMES[LETTERS.indexOf(h)];
    const VOWELABLE = LETTERS.filter(h => h !== 'لا');                 // hareke alan harfler
    const VOWEL_LETTERS = VOWELABLE.filter(h => h !== 'ا');            // elif harekeyle hemze olur; ayrı anlatılmaz

    // ---------------------------------------------------------- duraklar
    const ISLANDS = [
      { id: 'harf', ikon: '🌴', ad: t('Harf Adası'), renk: '#2fae88' },
      { id: 'hareke', ikon: '🌙', ad: t('Hareke Adası'), renk: '#5aa9f0' },
      { id: 'okuma', ikon: '⭐', ad: t('Okuma Adası'), renk: '#f2a516' },
      { id: 'sure', ikon: '📖', ad: t('Sûreler Adası'), renk: '#a77bf3' }
    ];
    const DURAK = [];
    // Letter families: similar shapes are taught together (one station per family instead of one per letter).
    const FAMILIES = [['ا', 'ب', 'ت', 'ث'], ['ج', 'ح', 'خ'], ['د', 'ذ'], ['ر', 'ز'], ['س', 'ش'], ['ص', 'ض'], ['ط', 'ظ'], ['ع', 'غ'], ['ف', 'ق'], ['ك', 'ل'], ['م', 'ن'], ['و', 'ه', 'لا', 'ي']];
    FAMILIES[FAMILIES.length - 1].push(...LETTERS.filter(h => !FAMILIES.flat().includes(h)));   // safety: any letter not listed goes to the last family
    FAMILIES.forEach((L, i) => DURAK.push({ id: 'f' + i, ada: 'harf', tur: 'aile', harfler: L, ad: L.map(letterName).join(' · '), ikon: L.join(' ') }));
    [[0, 'k1'], [1, 'k2'], [2, 'k3']].forEach(([i, id]) => DURAK.push({ id, ada: 'hareke', tur: 'hareke', h: i, page: 12 + i, ad: VOWEL_NAMES[i], ikon: 'بَ بِ بُ'.split(' ')[i] }));
    // Book path: one station per Elif-Ba book page (rule + examples + page test), in book order: marks (pp. 12–15), long vowels (16–19), sukun and shadda (20–21), tanwin (22–24)
    const BOOK = window.ELIFBA_BOOK || { PAGES: [], questions: () => [], examples: () => [] };
    const addBookStation = (id, ada = 'hareke') => { const p = BOOK.PAGES.find(x => x.id === id); if (p) DURAK.push({ id: p.id, ada, tur: 'kitap', page: p.page, ad: p.title(), ikon: p.icon, book: p }); };
    ['p15', 'p16', 'p17', 'p18', 'p19'].forEach(id => addBookStation(id));
    [['o2', 'cezm', t('Cezm (tutar)'), 'بَتْ', 20], ['o5', 'sedde', t('Şedde'), 'بَّ', 21]].forEach(([id, k, ad, ik, page]) => DURAK.push({ id, ada: 'hareke', tur: 'okuma', k, ad, ikon: ik, page }));
    ['p22', 'p23', 'p24'].forEach(id => addBookStation(id));
    DURAK.push({ id: 'k4', ada: 'hareke', tur: 'hareke', h: -1, ad: t('Karışık'), ikon: 'بَ بِ بُ' });
    const addReadingStation = ([id, k, ad, ik]) => DURAK.push({ id, ada: 'okuma', tur: 'okuma', k, ad, ikon: ik });
    [['o1', 'hece', t('Hece'), 'بَتَ'], ['o3', 'tenvin', t('Tenvin'), 'بٌ'], ['o4', 'med', t('Med (uzatma)'), 'بَا'], ['o7', 'isaret', t('Mushaftaki işaretler'), 'بۡ']].forEach(addReadingStation);
    ['p25', 'p25b', 'p26', 'p26b', 'p26c', 'p27', 'p28', 'p28b', 'p29', 'p30', 'p31'].forEach(id => addBookStation(id, 'okuma'));   // book pages 25–31
    addReadingStation(['o6', 'karma', t('Büyük tekrar'), '🏆']);
    // Sûreler Adası: namazda en çok okunan kısa sûreler
    const getSurah = n => (window.SURELER || []).find(x => x.n === n) || (api.sure ? api.sure(n) : null);
    // Sûreler Adası: camide ve okulda verilen "Öğrenci Ezber Çizelgesi"ndeki tam sûreler, çizelgedeki sırayla.
    // Adlar her dilde Türkçe (çocuklar camide böyle duyar). Eski duraklar (s1–s4) kimliklerini korur; ilerleme kaybolmaz.
    // Uygulamaya gömülü olmayan sûreler durak açılınca yüklenir.
    const SURAH_STATIONS = [[1, 'Fâtiha', 'الفاتحة', 's1'], [108, 'Kevser', 'الكوثر'], [112, 'İhlâs', 'الإخلاص', 's2'], [106, 'Kureyş', 'قريش'], [105, 'Fîl', 'الفيل'], [110, 'Nasr', 'النصر'],
      [113, 'Felak', 'الفلق', 's3'], [114, 'Nâs', 'الناس', 's4'], [107, 'Mâûn', 'الماعون'], [109, 'Kâfirûn', 'الكافرون'], [111, 'Tebbet', 'المسد'], [103, 'Asr', 'العصر'], [95, 'Tîn', 'التين'],
      [97, 'Kadr', 'القدر'], [99, 'Zilzâl', 'الزلزلة'], [94, 'İnşirâh', 'الشرح'], [93, 'Duhâ', 'الضحى'], [104, 'Hümeze', 'الهمزة'], [102, 'Tekâsür', 'التكاثر'], [101, 'Kâria', 'القارعة'],
      [100, 'Âdiyât', 'العاديات'], [96, 'Alak', 'العلق'], [98, 'Beyyine', 'البينة']];
    // Adlar Türkçede camide söylendiği gibi, İngilizcede İngilizce (durakta Arapça ad yerine bu yazılır; çocuklar okuyabilsin)
    const SURAH_NAMES_EN = { 1: 'Al-Fatiha', 108: 'Al-Kawthar', 112: 'Al-Ikhlas', 106: 'Quraysh', 105: 'Al-Fil', 110: 'An-Nasr', 113: 'Al-Falaq', 114: 'An-Nas', 107: "Al-Ma'un", 109: 'Al-Kafirun', 111: 'Al-Masad',
      103: "Al-'Asr", 95: 'At-Tin', 97: 'Al-Qadr', 99: 'Az-Zalzalah', 94: 'Ash-Sharh', 93: 'Ad-Duha', 104: 'Al-Humazah', 102: 'At-Takathur', 101: "Al-Qari'ah", 100: "Al-'Adiyat", 96: "Al-'Alaq", 98: 'Al-Bayyinah' };
    const SURAH_NAMES_TR_FULL = { 96: 'Alak (İkra)', 94: 'İnşirâh', 111: 'Tebbet' };
    SURAH_STATIONS.forEach(([n, ad, ar_, id]) => { const yerel = EN ? SURAH_NAMES_EN[n] || ad : SURAH_NAMES_TR_FULL[n] || ad; DURAK.push({ id: id || 's' + n, ada: 'sure', tur: 'sure', n, ad: yerel, ar: ar_, ikon: yerel }); });
    // Old per-letter station ids (h0…, ht3…) still resolve to the family that now holds that letter (teacher homework, saved sessions)
    const findStation = id => DURAK.find(d => d.id === id) || (/^h\d+$/.test(id || '') ? DURAK.find(d => d.tur === 'aile' && d.harfler.includes(LETTERS[+id.slice(1)])) : /^ht\d+$/.test(id || '') ? DURAK.find(d => d.tur === 'aile' && d.harfler.includes(LETTERS[+id.slice(2)])) : undefined);
    const C = () => { const s = S(); s.cocuk = s.cocuk || { d: {}, gun: {} }; s.cocuk.d = s.cocuk.d || {}; s.cocuk.gun = s.cocuk.gun || {}; return s.cocuk; };
    // A family counts as done when it has its own stars, or when every letter of it was finished in the old per-letter path (progress is kept)
    const starsOf = id => {
      const own = (C().d[id] && C().d[id].y) || 0; if (own) return own;
      const d = DURAK.find(x => x.id === id);
      if (d && d.tur === 'aile') { const e = d.harfler.map(h => ((C().d['h' + LETTERS.indexOf(h)] || {}).y) || 0); return e.every(y => y > 0) ? Math.min(...e) : 0; }
      return 0;
    };
    const ownStars = id => (C().d[id] && C().d[id].y) || 0;
    // Sûreler Adası baştan açıktır (kısa sûreleri bilen çocuk harf yolculuğunu beklemez)
    // Yoklamayla geçilen adalar: C().gec = { harf: ts, hareke: ts, okuma: ts }. Duraklar açılır, yıldız verilmez.
    const islandClosed = ada => !!(C().kapali && C().kapali[ada]);   // switched off by the parent (child-guard.js)
    const islandPassed = ada => !!(C().gec && C().gec[ada]) || islandClosed(ada);
    const stationDone = d => starsOf(d.id) > 0 || islandPassed(d.ada);
    const stationOpen = d => { const i = DURAK.indexOf(d); return i === 0 || d.ada === 'sure' || stationDone(DURAK[i - 1]) || stationDone(d); };
    // Yoklama yıldızları (c.yk[ada] = en iyi doğru sayısı) da toplamda sayılır: bildiğini gösteren çocuk da ödüllenir
    const quizStars = () => Object.values(C().yk || {}).reduce((a, v) => a + (+v || 0), 0);
    const legacyLetterStars = () => Object.keys(C().d).filter(k => /^(h|ht)\d+$/.test(k)).reduce((a, k) => a + ownStars(k), 0);   // stars earned in the old per-letter path stay counted
    const GAMES = ['diver', 'train', 'sky', 'garden', 'twins', 'bridge', 'hunt'];   // games outside the journey; their best stars are kept like a station's (c.d[id])
    const toplamYildiz = () => DURAK.reduce((a, d) => a + ownStars(d.id), 0) + GAMES.reduce((a, id) => a + ownStars(id), 0) + legacyLetterStars() + quizStars();
    // A finished game round: the best result is kept, so replaying cannot pile up stars. Returns a newly earned sticker, if any
    function recordGame(id, y) {
      const c = C(), before = c.d[id] || { y: 0, n: 0 }, oldTotal = toplamYildiz();
      c.d[id] = { y: Math.max(before.y || 0, y), n: (before.n || 0) + 1, t: Date.now(), last: y };
      c.gun[bugun()] = (c.gun[bugun()] || 0) + Math.max(1, c.d[id].y - (before.y || 0));
      const total = Math.floor(toplamYildiz() / STICKER_STEP);
      seriGuncelle(); kaydet();
      return total > Math.floor(oldTotal / STICKER_STEP) ? STICKERS[Math.min(STICKERS.length - 1, total - 1)] : null;
    }
    // Consecutive days with at least one finished station (today may still be empty)
    const streakDays = () => { let n = 0, g = new Date(); if (!(C().gun[bugun()] > 0)) g.setDate(g.getDate() - 1); for (; ; g.setDate(g.getDate() - 1)) { if (C().gun[localDateKey(g)] > 0) n++; else break; } return n; };
    let openIslands = null;   // islands opened on the map (default: only the current one)
    const siradaki = () => DURAK.find(d => !starsOf(d.id) && !islandPassed(d.ada)) || null;
    const STICKERS = ['⭐', '🌙', '🌸', '🌷', '🌻', '🍀', '🌈', '☀️', '🕌', '📖', '🏮', '💎', '🌴', '🍎', '🍇', '🍊', '⛰️', '🌊', '❄️', '🔭', '🎈', '🧭', '🪁', '🏆'];
    const STICKER_STEP = 5;   // her 5 yıldızda bir çıkartma

    // ---------------------------------------------------------- soru üreticiler
    function similarLetters(h, n) {
      const grup = (SIMILAR_LETTERS.find(g => g.includes(h)) || []).filter(x => x !== h);
      const digerleri = karistir(LETTERS.filter(x => x !== h && !grup.includes(x)));
      return karistir(grup).concat(digerleri).slice(0, n);
    }
    const choiceQuestion = (o) => Object.assign({ tip: 'sec' }, o);
    function letterQuestion(tur, h) {
      const b = LETTER_INFO[h];
      if (tur === 'ayni') return choiceQuestion({ yk: 'ayni', soru: t('Aynısını bul!'), goster: arabicSpan(h, 'dev'), dogru: h, secenek: karistir([h, ...similarLetters(h, 2)]), arSec: true });
      if (tur === 'ad') return choiceQuestion({ soru: t('{0} harfi hangisi?', `<b>${esc(letterName(h))}</b>`), dogru: h, secenek: karistir([h, ...similarLetters(h, 2)]), arSec: true });
      if (tur === 'nokta') return choiceQuestion({ soru: h === 'لا' ? t('Lamelifin kaç noktası var?') : t('Bu harfin kaç noktası var?'), goster: arabicSpan(h, 'dev'), dogru: String(b[0]), secenek: ['0', '1', '2', '3'], ipucu: b[0] ? (b[1] === 'alt' ? t('Noktalar harfin altında.') : t('Noktalar harfin üstünde.')) : t('Dikkatli bak: hiç nokta var mı?') });
      if (tur === 'sekil') {
        const f = NON_CONNECTING.has(h) ? 'ـ' + h : 'ـ' + h + 'ـ';
        return choiceQuestion({ soru: t('Kelimenin içindeki bu şekil hangi harf?'), goster: arabicSpan(f, 'dev'), dogru: h, secenek: karistir([h, ...similarLetters(h, 2)]), arSec: true });
      }
      if (tur === 'sepet') {
        const digerleri = similarLetters(h, 6);
        return { tip: 'sepet', soru: t('{0} harflerini sepete topla!', `<span class="ar">${h}</span>`), sesli: t('{0} harflerini sepete topla!', letterName(h)), harf: h, kutular: karistir([h, h, h, ...digerleri]) };
      }
      if (tur === 'dinle') return choiceQuestion({ soru: t('Dinle ve duyduğun harfe dokun!'), ses: 'h:' + h, dogru: h, secenek: karistir([h, ...similarLetters(h, 2)]), arSec: true });
      if (tur === 'golge') return choiceQuestion({ soru: t('Bu gölge hangi harfin?'), goster: arabicSpan(h, 'dev golge'), dogru: h, secenek: karistir([h, ...similarLetters(h, 2)]), arSec: true });
      if (tur === 'dizi') {
        const i = Math.max(2, LETTERS.indexOf(h)), dizi = LETTERS.slice(i - 2, i + 1);
        return { tip: 'dizi', soru: t('Harf treni: Elif-Ba sırasıyla dokun!'), dizi, kutular: karistir(dizi) };
      }
    }
    // Hafıza kartları: kapalı kartları çevir, aynı iki harfi bul (hata sayılmaz)
    function memoryQuestion(h, havuz, cift) {
      const l = [h, ...karistir(havuz.filter(x => x !== h)).slice(0, cift - 1)];
      return { tip: 'hafiza', soru: t('Hafıza oyunu: aynı iki harfi bul!'), kartlar: karistir(l.concat(l)) };
    }
    // Harf yağmuru: yukarıdan düşen harflerden doğrusuna 3 kez dokun
    function rainQuestion(h, havuz) {
      const diger = similarLetters(h, 5).concat(havuz.filter(x => x !== h)).slice(0, 5);
      return { tip: 'yagmur', soru: t('Harf yağmuru! {0} harfine 3 kez dokun.', `<span class="ar">${h}</span>`), sesli: t('Harf yağmuru! {0} harfine üç kez dokun.', letterName(h)), harf: h, diger };
    }
    // Kelimede harf bul: kısa sûrelerden kelimeler (harekeleri ve işaretleri ayıklanarak harf aranır)
    let KELIMELER = null;
    const harfIskelet = w => w.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '').replace(/[ٱأإآ]/g, 'ا');
    function kelimeler() {
      if (KELIMELER) return KELIMELER;
      const l = new Set(); (window.SURELER || []).forEach(x => x.ayet.forEach(a => a.split(' ').forEach(w => { const i = harfIskelet(w); if (i.length >= 3 && i.length <= 6 && !/[ةىءئؤ]/.test(i)) l.add(w); })));
      return (KELIMELER = [...l]);
    }
    function inWordQuestion(h) {
      if (h === 'ا' || h === 'لا') return null;
      const L = kelimeler(), var_ = L.filter(w => harfIskelet(w).includes(h)), yok = L.filter(w => !harfIskelet(w).includes(h));
      if (!var_.length || yok.length < 2) return null;
      const dogru = pickOne(var_);
      return choiceQuestion({ soru: t('Hangi kelimede {0} var?', `<span class="ar">${h}</span>`), sesli: t('Hangi kelimede {0} harfi var?', letterName(h)), goster: arabicSpan(h, 'dev'), dogru, secenek: karistir([dogru, ...karistir(yok).slice(0, 2)]), arSec: true, uzun: true, kelime: true, ipucu: t('Harf kelimenin içinde başka şekle girer; noktalarına bak.') });
    }
    // Eşleştirme: harf ↔ adı (havuzdan 3 harf)
    function matchQuestion(h, havuz) {
      const l = [h, ...karistir(havuz.filter(x => x !== h)).slice(0, 2)];
      return { tip: 'eslestir', soru: t('Harfleri adlarıyla eşleştir!'), harfler: karistir(l), adlar: karistir(l) };
    }
    function vowelQuestion(tur, i, h) {
      h = h || pickOne(VOWEL_LETTERS);
      if (tur === 'yer') return choiceQuestion({ yk: 'yer' + i, soru: t('{0} hangisinde?', `<b>${VOWEL_NAMES[i]}</b>`) + `<small class="c-soru-acik">${VOWEL_PLACES()[i]}</small>`, sesli: t('{0} hangisinde?', VOWEL_NAMES[i]) + ' ' + VOWEL_PLACES()[i] + '.', dogru: h + VOWEL_MARKS[i], secenek: karistir(VOWEL_MARKS.map(x => h + x)), arSec: true, ipucu: [t('Üstün harfin üstünde eğik bir çizgidir.'), t('Esre harfin altında eğik bir çizgidir.'), t('Ötre harfin üstünde küçük bir vav gibidir.')][i] });
      // aynı harekeli 3 farklı harf (okunuşları birbirinden farklı olmalı)
      const harfler = [h]; for (const x of karistir(VOWEL_LETTERS)) { if (harfler.length >= 3) break; if (!harfler.some(y => readSyllable(y, i) === readSyllable(x, i))) harfler.push(x); }
      if (tur === 'oku') return choiceQuestion({ yk: 'oku', soru: ICON_READ + t('Bu nasıl okunur?'), sesli: t('Bu nasıl okunur?'), goster: arabicSpan(h + VOWEL_MARKS[i], 'dev'), dogru: readSyllable(h, i), secenek: karistir(harfler.map(x => readSyllable(x, i))) });
      if (tur === 'bul') return choiceQuestion({ yk: 'bul', soru: ICON_FIND + t('“{0}” hangisi?', readSyllable(h, i)), sesli: SPOKEN_READING(), dogru: h + VOWEL_MARKS[i], secenek: karistir(harfler.map(x => x + VOWEL_MARKS[i])), arSec: true });
      if (tur === 'okuV') return choiceQuestion({ yk: 'oku', soru: ICON_READ + t('Bu nasıl okunur?'), sesli: t('Bu nasıl okunur?'), goster: arabicSpan(h + VOWEL_MARKS[i], 'dev'), dogru: readSyllable(h, i), secenek: karistir([0, 1, 2].map(j => readSyllable(h, j))) });
      if (tur === 'dinleV') return choiceQuestion({ soru: t('Dinle: hangisini duydun?'), ses: 'hr:' + h + ':' + i, dogru: h + VOWEL_MARKS[i], secenek: karistir(VOWEL_MARKS.map(x => h + x)), arSec: true });
      if (tur === 'bulV') return choiceQuestion({ yk: 'bul', soru: ICON_FIND + t('“{0}” hangisi?', readSyllable(h, i)), sesli: SPOKEN_READING(), dogru: h + VOWEL_MARKS[i], secenek: karistir(VOWEL_MARKS.map(x => h + x)), arSec: true });
    }
    // Okuma Adası: yalnız ince harflerle hece/kelime parçaları (okunuşlar kesin)
    function readingChunk(k) {
      const a = pickOne(THIN_LETTERS), b = pickOne(THIN_LETTERS.filter(x => x !== a)), i = randomInt(3), j = randomInt(3);
      const P = (ar_, oku) => ({ ar: ar_, oku });
      if (k === 'hece') {
        const yap = (x, y) => P(a + VOWEL_MARKS[x] + b + VOWEL_MARKS[y], readSyllable(a, x) + '-' + readSyllable(b, y));
        const v = [[i, j], [(i + 1) % 3, j], [i, (j + 1) % 3], [(i + 2) % 3, (j + 2) % 3]].map(([x, y]) => yap(x, y));
        return v;
      }
      if (k === 'cezm') {
        const v = [P(a + VOWEL_MARKS[i] + b + SUKUN_MARK, readSyllable(a, i) + bareLetterSound(b)), P(a + VOWEL_MARKS[(i + 1) % 3] + b + SUKUN_MARK, readSyllable(a, (i + 1) % 3) + bareLetterSound(b)), P(a + VOWEL_MARKS[i] + b + VOWEL_MARKS[j], readSyllable(a, i) + '-' + readSyllable(b, j)), P(a + VOWEL_MARKS[(i + 2) % 3] + b + SUKUN_MARK, readSyllable(a, (i + 2) % 3) + bareLetterSound(b))];
        return v;
      }
      if (k === 'tenvin') return [i, (i + 1) % 3, (i + 2) % 3].map(x => P(a + TANWIN_MARKS[x], readSyllable(a, x) + 'n')).concat([P(a + VOWEL_MARKS[i], readSyllable(a, i))]);
      if (k === 'med') {
        const m = x => P(a + VOWEL_MARKS[x] + MADD_LETTERS[x], bareLetterSound(a) + longVowel(x));
        return [m(i), m((i + 1) % 3), P(a + VOWEL_MARKS[i], readSyllable(a, i)), m((i + 2) % 3)];
      }
      if (k === 'sedde') {
        const s = (x, y) => P(a + VOWEL_MARKS[x] + b + SHADDA_MARK + VOWEL_MARKS[y], readSyllable(a, x) + bareLetterSound(b) + '-' + readSyllable(b, y));
        return [s(i, j), s((i + 1) % 3, j), P(a + VOWEL_MARKS[i] + b + VOWEL_MARKS[j], readSyllable(a, i) + '-' + readSyllable(b, j)), s(i, (j + 1) % 3)];
      }
      return readingChunk(pickOne(['hece', 'cezm', 'tenvin', 'med', 'sedde']));
    }
    function readingQuestion(k, tur) {
      let v = readingChunk(k);
      const goruldu = new Set(); v = v.filter(x => !goruldu.has(x.oku) && goruldu.add(x.oku)).slice(0, 3);
      const d = v[0];
      if (tur === 'ayni') return choiceQuestion({ yk: 'ayni', soru: t('Aynısını bul!'), goster: arabicSpan(d.ar, 'dev'), dogru: d.ar, secenek: karistir(v.map(x => x.ar)), arSec: true });
      if (tur === 'oku') return choiceQuestion({ yk: 'okuS', soru: ICON_READ + t('Bu nasıl okunur? (sağdan sola)'), sesli: t('Bu nasıl okunur? Sağdan sola oku.'), goster: arabicSpan(d.ar, 'dev'), dogru: d.oku, secenek: karistir(v.map(x => x.oku)) });
      return choiceQuestion({ yk: 'bul', soru: ICON_FIND + t('“{0}” hangisi?', d.oku), sesli: SPOKEN_READING(), dogru: d.ar, secenek: karistir(v.map(x => x.ar)), arSec: true });
    }
    // Medine mushafındaki işaretler: cezm (ۡ), med işareti (ٓ), dik üstün (ٰ)
    const MARK_SIGNS = { cezm: '\u06E1', med: '\u0653', dik: '\u0670' };
    function signQuestion(tur) {
      const h = pickOne(THIN_LETTERS);
      return choiceQuestion({ soru: { cezm: t('Hangisinde cezm var?'), med: t('Hangisinde med (uzatma) işareti var?'), dik: t('Hangisinde dik üstün var?') }[tur], dogru: h + MARK_SIGNS[tur], secenek: karistir(Object.values(MARK_SIGNS).map(x => h + x)), arSec: true });
    }
    // Sûre oyunları: sıradaki ayet, eksik kelime, dinle-bul
    function surahQuestion(n, tur, kac, kSabit) {
      const x = getSurah(n), A0 = x.ayet, k = kSabit != null ? kSabit : randomInt(A0.length - 1);
      // seçeneklerde uzun ayetlerin yalnız başı gösterilir (okumayı yeni öğrenen çocuk için)
      const kisa = y => { const w = y.split(' '); return w.length > 4 ? w.slice(0, 3).join(' ') + ' …' : y; };
      const A = new Set(A0.map(kisa)).size === A0.length ? A0.map(kisa) : A0;
      // Aynı metinli ayetler (ör. Kâfirûn 3 ve 5) seçeneklerde iki kez çıkmaz; "sonra hangisi gelir" sorusu da onlarla sorulmaz (iki cevap olur)
      const baska = (haric, m) => { const yasak = new Set(haric.map(i => A[i])), l = []; for (const i of karistir(A.map((_, j) => j))) { if (haric.includes(i) || yasak.has(A[i])) continue; yasak.add(A[i]); l.push(i); if (l.length === m) break; } return l; };
      if (tur === 'sira') { const uygun = A0.slice(0, -1).map((_, i) => i).filter(i => A0.filter(y => y === A0[i]).length === 1); if (uygun.length) { const k2 = uygun[randomInt(uygun.length)]; if (k2 !== k) return surahQuestion(n, tur, kac, k2); } }
      if (tur === 'sira') return choiceQuestion({ soru: t('Bu ayetten sonra hangisi gelir?'), goster: arabicSpan(A0[k], 'ayet-k'), dogru: A[k + 1], secenek: karistir([A[k + 1], ...baska([k, k + 1], kac - 1).map(i => A[i])]), arSec: true, uzun: true });
      if (tur === 'eksik') {
        const w = A0[k].split(' '), j = randomInt(w.length), tum = [...new Set(A0.join(' ').split(' '))].filter(y => y !== w[j]);
        const gosterilen = w.map((y, i) => i === j ? '<span class="bosluk">ـــــ</span>' : y).join(' ');
        return choiceQuestion({ soru: t('Eksik kelime hangisi?'), goster: arabicSpan(gosterilen, 'ayet-k'), dogru: w[j], secenek: karistir([w[j], ...karistir(tum).slice(0, kac - 1)]), arSec: true });
      }
      const i = randomInt(A.length);
      return choiceQuestion({ soru: t('Dinle: hangi ayeti duydun?'), ayetSes: n + ':' + (i + 1), dogru: A[i], secenek: karistir([A[i], ...baska([i], kac - 1).map(m => A[m])]), arSec: true, uzun: true });
    }
    function prepareQuestions(d) {
      const kk = isYoungChild(); let q = [];
      const uret = (x, h, havuz) => x === 'eslestir' ? matchQuestion(h, havuz) : x === 'hafiza' ? memoryQuestion(h, havuz, kk ? 2 : 3)
        : x === 'yagmur' ? rainQuestion(h, havuz) : x === 'kelime' ? (inWordQuestion(h) || letterQuestion('golge', h)) : letterQuestion(h === 'لا' && x === 'sekil' ? 'ayni' : x, h);
      if (d.tur === 'harf') {
        const hi = LETTERS.indexOf(d.harf), havuz = LETTERS.slice(0, hi + 1);
        // son oyun duraktan durağa değişir: eşleştirme, gölge, harf treni
        const son = hi < 2 ? 'golge' : ['eslestir', 'golge', 'dizi', 'kelime'][hi % 4];
        const turler = kk ? ['ayni', 'nokta', hi % 2 ? 'sepet' : 'yagmur', hi % 2 ? 'golge' : 'ayni'] : ['ad', 'ayni', hi % 2 ? 'sepet' : 'yagmur', 'nokta', 'sekil', son];
        q = turler.map(x => uret(x, d.harf, havuz));
      } else if (d.tur === 'aile') {
        const L = d.harfler, hi = Math.max(...L.map(h => LETTERS.indexOf(h))), havuz = LETTERS.slice(0, hi + 1), ilk = kk ? 'ayni' : 'ad';
        L.slice(0, 4).forEach(h => q.push(uret(ilk, h, havuz)));
        karistir(L).slice(0, 2).forEach(h => q.push(uret('nokta', h, havuz)));
        q.push(uret(kk ? 'hafiza' : 'eslestir', L[0], havuz));
        q.push(uret('golge', pickOne(L), havuz));
        if (!kk) q.push(uret('sekil', pickOne(L.filter(h => h !== 'لا')), havuz));
      } else if (d.tur === 'tekrar') {
        const havuz = LETTERS.slice(0, d.son + 1), yeni = havuz.slice(-8);
        const turler = kk ? ['ayni', 'hafiza', 'golge', 'yagmur', 'ayni'] : ['ad', 'sekil', 'hafiza', 'eslestir', 'dizi', 'kelime', 'yagmur'];
        q = turler.map((x, i) => uret(x, pickOne(i % 3 === 2 ? havuz : yeni), havuz));
      } else if (d.tur === 'hareke') {
        const i = () => d.h >= 0 ? d.h : randomInt(3);
        const turler = kk ? ['yer', 'yer', 'yer', 'yer'] : (d.h >= 0 ? ['yer', 'yer', 'oku', 'oku', 'bul', 'bul'] : ['yer', 'okuV', 'okuV', 'okuV', 'bulV', 'bulV']);
        q = turler.map(x => vowelQuestion(x, i()));
      } else if (d.tur === 'kitap') {
        q = BOOK.questions(d.book, kk ? 4 : 6);
      } else if (d.tur === 'sure') {
        const turler = kk ? ['dinleA', 'dinleA', 'dinleA'] : ['sira', 'eksik', 'dinleA', 'sira', 'eksik', 'dinleA'];
        q = turler.map(x => surahQuestion(d.n, x, kk ? 2 : 3));
      } else if (d.k === 'isaret') {
        q = (kk ? ['cezm', 'med', 'dik', 'cezm'] : ['cezm', 'med', 'dik', 'cezm', 'med', 'dik']).map(signQuestion);
      } else {
        const turler = kk ? ['ayni', 'ayni', 'ayni', 'ayni'] : ['oku', 'oku', 'oku', 'bul', 'bul', 'bul'];
        q = turler.map(x => readingQuestion(d.k, x));
      }
      q = q.filter(Boolean);
      // Hocanın kaydettiği ses varsa "dinle ve bul" soruları eklenir
      if (d.tur === 'harf' && HarfSes.var('h:' + d.harf)) q.splice(1, 0, letterQuestion('dinle', d.harf));
      if (d.tur === 'aile') { const l = d.harfler.filter(h => HarfSes.var('h:' + h)); if (l.length) q.splice(1, 0, letterQuestion('dinle', pickOne(l))); }
      if (d.tur === 'tekrar') { const l = LETTERS.slice(0, d.son + 1).filter(h => HarfSes.var('h:' + h)); if (l.length) q.splice(1, 0, letterQuestion('dinle', pickOne(l))); }
      if (d.tur === 'hareke') { const i = d.h >= 0 ? d.h : randomInt(3); const l = VOWEL_LETTERS.filter(h => HarfSes.var('hr:' + h + ':' + i)); if (l.length) q.splice(1, 0, vowelQuestion('dinleV', i, pickOne(l))); }
      return q;
    }

    // ---------------------------------------------------------- çalışma süresi ve mola önerisi
    // Ekran açıkken çocuk modunda geçen dakikalar sayılır (veli özeti için günlük toplam).
    // 4–6 yaş: aynı oturumda 15 dakika dolunca durak sonunda nazik bir mola önerilir (kilit değil).
    let sessionMinutes = 0, hiddenAt = 0, breakShown = false;
    setInterval(() => {
      if (document.visibilityState !== 'visible' || !document.body.classList.contains('cocuk-modu')) return;
      sessionMinutes += .5; const c = C(); c.sure = c.sure || {}; c.sure[bugun()] = (c.sure[bugun()] || 0) + .5;
      if (Number.isInteger(sessionMinutes) && sessionMinutes % 2 === 0) kaydet();
    }, 30000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt > 10 * 60000) { sessionMinutes = 0; breakShown = false; }
    });
    const breakDue = () => isYoungChild() && sessionMinutes >= 15 && !breakShown;
    api.molaTest = dk => { sessionMinutes = dk; breakShown = false; };

    // ---------------------------------------------------------- durak oturumu
    let D = null;
    const SESSION_KEY = () => 'tecvid-ogren.durak.' + profil().id;
    const saveStation = () => { try { if (D && D.adim !== 'bitti') localStorage.setItem(SESSION_KEY(), JSON.stringify(D)); else localStorage.removeItem(SESSION_KEY()); } catch (e) { } };
    const unfinishedStation = () => { try { const x = JSON.parse(localStorage.getItem(SESSION_KEY()) || 'null'); return x && x.adim !== 'bitti' && findStation(x.id) ? x : null; } catch (e) { return null; } };
    const noIntro = d => d.tur === 'tekrar' || d.id === 'k4' || d.id === 'o6';
    const newSession = d => ({ id: d.id, adim: noIntro(d) ? 'oyun' : 'tanis', sorular: prepareQuestions(d), i: 0, hata: 0 });   // { id, adim: 'tanis'|'ciz'|'oyun'|'bitti', sorular, i, hata, buSoruHata }
    function startStation(id) {
      const d0 = findStation(id);
      // Gömülü olmayan sûre: önce yüklenir (sorular sûre metninden üretilir)
      if (d0 && d0.tur === 'sure' && !getSurah(d0.n) && api.sureYukle) { toast(t('Yükleniyor…')); api.sureYukle(d0.n).then(() => startStation(id)).catch(() => toast(t('Sûre açılamadı. İnternet bağlantını kontrol et.'))); return; }
      const y = unfinishedStation();
      D = y && y.id === id ? y : newSession(findStation(id));
      git('cocukDurak', id);
    }
    api.durakBaslat = startStation;

    function introHTML(d) {
      if (d.tur === 'kitap') {
        const p = d.book, ex = BOOK.examples(p);
        const kartlar = p.kind === 'forms' ? ex.map(e => `<div class="c-kitap-sekil"><p class="c-kitap-ad"><b>${esc(e.name || '')}</b></p><div class="c-sekiller">${e.forms.map(([k, f]) => `<div>${arabicSpan(f, 'buyuk')}<small>${{ alone: t('Tek'), start: t('Başta'), middle: t('Ortada'), end: t('Sonda') }[k]}</small></div>`).join('')}</div></div>`).join('')
          : ex.map(e => `<div>${arabicSpan(e.ar, 'buyuk')}<b>${esc(e.read)}</b>${e.note ? `<small>${esc(e.note)}</small>` : ''}</div>`).join('');
        return `<div class="c-tanis"><p class="kucukyazi soluk c-kitap-sayfa">${t('Kitap · sayfa {0}', p.page)}</p><h2>${esc(p.title())}</h2><p>${isYoungChild() && p.simple && p.simple() ? p.simple() : p.rule()}</p>${BOOK.extra ? BOOK.extra(p) : ''}${ex.length ? `<div class="c-ornekler ${p.kind === 'forms' ? 'c-formlar' : ''} ${['dua', 'allah', 'names'].includes(p.kind) ? 'c-uzun' : ''}">${kartlar}</div>` : ''}</div>`;
      }
      if (d.tur === 'aile') {
        const kart = h => { const b = LETTER_INFO[h], nokta = h === 'لا' ? t('Lam ile elif birleşince lamelif olur.') : b[0] === 0 ? t('Hiç noktası yok.') : t('{0} noktası var, harfin {1}.', b[0], b[1] === 'alt' ? t('altında') : t('üstünde'));
          return `<div class="c-aile-kart">${arabicSpan(h, 'dev')}<b>${esc(letterName(h))}</b><small>${nokta}</small>${HarfSes.hasSound('h:' + h) ? `<button class="c-dinle" data-hses="h:${h}">🔊 ${t('Dinle')}</button>` : ''}</div>`; };
        return `<div class="c-tanis"><h2>${d.harfler.map(h => arabicSpan(h)).join(' ')}</h2><p>${t('Bu harfleri birlikte tanıyalım. Her harfe bak, adını dinle; şekillerine ve noktalarına dikkat et!')}</p><div class="c-aile">${d.harfler.map(kart).join('')}</div></div>`;
      }
      if (d.tur === 'harf') {
        const h = d.harf, b = LETTER_INFO[h];
        // (besmele satırı EKRAN.cocukDurak içinde eklenir)
        const nokta = h === 'لا' ? t('Lam ile elif birleşince lamelif olur.') : b[0] === 0 ? t('Hiç noktası yok.') : t('{0} noktası var, harfin {1}.', b[0], b[1] === 'alt' ? t('altında') : t('üstünde'));
        const sekiller = h === 'لا' || h === 'ا' ? '' : `<div class="c-sekiller"><div>${arabicSpan(h)}<small>${t('Tek')}</small></div><div>${arabicSpan(h + (NON_CONNECTING.has(h) ? '' : 'ـ'))}<small>${t('Başta')}</small></div><div>${arabicSpan((NON_CONNECTING.has(h) ? 'ـ' + h : 'ـ' + h + 'ـ'))}<small>${t('Ortada')}</small></div><div>${arabicSpan('ـ' + h)}<small>${t('Sonda')}</small></div></div>`;
        return `<div class="c-tanis"><div class="c-dev-harf">${arabicSpan(h)}</div><h2>${esc(letterName(h))}</h2>${HarfSes.hasSound('h:' + h) ? `<button class="c-dinle" data-hses="h:${h}">🔊 ${t('Dinle')}</button>` : ''}${WORD_EXAMPLES[h] && api.kelimeCal ? `<button class="c-dinle c-kelime-dinle" data-kelime="${WORD_EXAMPLES[h][0]}|${WORD_EXAMPLES[h][1]}">🎧 ${t('Kur\'an\'dan dinle')} <span class="ar" lang="ar">${WORD_EXAMPLES[h][2]}</span></button>` : ''}<p>${nokta}</p>${isYoungChild() ? '' : sekiller}</div>`;
      }
      if (d.tur === 'hareke') {
        const i = d.h, ornek = ['ب', 'ت', 'ق'];
        const anlat = [t('Harfin <b>üstündeki</b> küçük eğik çizgiye <b>üstün</b> denir. Harfe “e” sesi verir; kalın harflerde “a” olur.'), t('Harfin <b>altındaki</b> küçük eğik çizgiye <b>esre</b> denir. Harfe “i” sesi verir; kalın harflerde “ı” olur.'), t('Harfin üstündeki küçük <b>vav</b> gibi işarete <b>ötre</b> denir. Harfe “u” sesi verir.')][i];
        return `<div class="c-tanis"><h2>${VOWEL_NAMES[i]}</h2><p>${anlat}</p><div class="c-ornekler">${ornek.map(h => `<div ${HarfSes.var('hr:' + h + ':' + i) ? `class="sesli" data-hses="hr:${h}:${i}" role="button"` : ''}>${arabicSpan(h + VOWEL_MARKS[i], 'buyuk')}<b>${readSyllable(h, i)}</b>${HarfSes.var('hr:' + h + ':' + i) ? '<small>🔊</small>' : ''}</div>`).join('')}</div></div>`;
      }
      if (d.tur === 'sure') {
        const x = getSurah(d.n), giris = { 1: t('Kur\'an\'ın ilk sûresidir; adı “açılış” demektir. Namazda okunur.'), 112: t('Allah\'ın bir olduğunu ve hiçbir şeye muhtaç olmadığını anlatır.'), 113: t('Sabahın Rabbine, her türlü kötülükten sığınmayı öğretir.'), 114: t('İnsanların Rabbine, kalbe kötü düşünce fısıldayandan sığınmayı öğretir.') }[d.n] || '';
        const ind = api.sureSes ? api.sureSes(d.n) : null;
        return `<div class="c-tanis"><div class="c-sure-ad">${arabicSpan(x.ar)}</div><h2>${esc(d.ad)}</h2><p>${giris}</p><p class="soluk">${t('{0} ayet', x.ayet.length)}</p><p>${t('Önce dinleyeceğiz, sonra her ayeti sen tekrar edeceksin.')}</p>
          ${ind ? (ind.var >= ind.toplam ? `<p class="yesil kucukyazi">${t('✓ Sesler telefonda; internetsiz de çalar.')}</p>` : `<button class="btn ikincil" id="sureIndir">${t('📥 İnternetsiz dinlemek için indir')} (${ind.var}/${ind.toplam})</button>`) : ''}</div>`;
      }
      if (d.k === 'isaret') {
        return `<div class="c-tanis"><h2>${esc(d.ad)}</h2><p>${t('Kur\'an\'da (Medine mushafında) bazı işaretler kitaptakinden biraz farklı görünür:')}</p>
          <div class="c-ornekler"><div>${arabicSpan('بْ', 'buyuk')}${arabicSpan('بۡ', 'buyuk')}<b>${t('İkisi de cezm')}</b></div><div>${arabicSpan('جَآءَ', 'buyuk')}<b>${t('Med işareti: uzat')}</b></div><div>${arabicSpan('مَٰلِكِ', 'buyuk')}<b>${t('Dik üstün: elif gibi uzar')}</b></div></div></div>`;
      }
      const O = {
        hece: [t('Harekeli harfler yan yana gelince hece olur. Sağdan sola oku!'), ['بَتَ', 'كَتَبَ', 'جَلَسَ']],
        cezm: [t('Harfin üstündeki küçük yuvarlağa <b>cezm</b> denir. Cezmli harf, kendinden önceki harfle birlikte okunur.'), ['بَتْ', 'مِنْ', 'لَمْ']],
        tenvin: [t('İki üstün, iki esre ya da iki ötreye <b>tenvin</b> denir. Okurken sona “n” sesi eklenir.'), ['بً', 'بٍ', 'بٌ']],
        med: [t('Üstünden sonra elif, esreden sonra ye, ötreden sonra vav gelirse ses <b>uzatılır</b>.'), ['بَا', 'بِي', 'بُو']],
        sedde: [t('Harfin üstündeki küçük “w” gibi işarete <b>şedde</b> denir. Şeddeli harf iki kere okunur: önce önceki heceye katılır, sonra kendi harekesiyle okunur.'), ['بَتَّ', 'مَدَّ', 'كَفَّ']]
      }[d.k];
      // Okunuşun (Latin harf) kademeli kaybolması: tenvinden itibaren okunuş gizli, dokununca görünür
      const gizle = ['tenvin', 'med', 'sedde'].includes(d.k);
      return `<div class="c-tanis"><h2>${esc(d.ad)}</h2><p>${O[0]}</p><div class="c-ornekler">${O[1].map(x => `<div>${arabicSpan(x, 'buyuk')}${gizle ? hiddenReadingButton(readingOf(x)) : `<b>${esc(readingOf(x))}</b>`}</div>`).join('')}</div>${gizle ? `<p class="soluk kucukyazi">${t('Önce kendin okumayı dene, sonra 👁 ile kontrol et.')}</p>` : ''}</div>`;
    }
    const hiddenReadingButton = m => `<button class="oku-goster" data-oku="${esc(m)}" aria-label="${t('Okunuşu göster')}">👁</button>`;
    // Harekeli bir yazının okunuşu (yalnız ince harfler için kullanılır): heceler “-” ile ayrılır
    function readingOf(s) {
      const m = [...s.matchAll(/([^\u064B-\u0652])([\u064B-\u0652]*)/g)].map(x => [x[1], x[2]]);
      const h = [];
      for (let n = 0; n < m.length; n++) {
        const [x, isr] = m[n], hi = VOWEL_MARKS.findIndex(y => isr.includes(y)), ti = TANWIN_MARKS.findIndex(y => isr.includes(y)), sonra = m[n + 1];
        if (isr.includes(SHADDA_MARK)) { if (h.length) h[h.length - 1] += bareLetterSound(x); h.push(readSyllable(x, hi)); continue; }
        if (ti >= 0) { h.push(readSyllable(x, ti) + 'n'); continue; }
        if (isr.includes(SUKUN_MARK)) { if (h.length) h[h.length - 1] += bareLetterSound(x); continue; }
        if (hi >= 0 && sonra && !sonra[1] && MADD_LETTERS[hi] === sonra[0]) { h.push(bareLetterSound(x) + longVowel(hi)); n++; continue; }
        if (hi >= 0) h.push(readSyllable(x, hi));
      }
      return h.join('-');
    }
    api._okunus = s => readingOf(s);

    // ---------- harfi parmakla çizme (kapsama ölçülür)
    function setupTracing(kap, h, bitince) {
      const W = Math.min(320, kap.clientWidth || 300), H = W, dpr = window.devicePixelRatio || 1;
      kap.innerHTML = `<canvas class="c-cizim" width="${W * dpr}" height="${H * dpr}" style="width:${W}px;height:${H}px" aria-label="${t('Çizim alanı')}"></canvas>`;
      const cv = kap.querySelector('canvas'), cx = cv.getContext('2d'); cx.scale(dpr, dpr);
      const font = `${Math.round(W * .62)}px Mushaf, serif`;
      // maske: harfin pikselleri
      const m = document.createElement('canvas'); m.width = W; m.height = H; const mx = m.getContext('2d');
      const harfCiz = (c, renk) => { c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.fillStyle = renk; c.fillText(h, W / 2, H * .5); };
      harfCiz(mx, '#000');
      const iz = document.createElement('canvas'); iz.width = W; iz.height = H; const ix = iz.getContext('2d');
      ix.lineCap = ix.lineJoin = 'round'; ix.lineWidth = W * .085; ix.strokeStyle = '#000';
      const renk = getComputedStyle(document.documentElement).getPropertyValue('--cocuk-iz').trim() || '#c9e7dc';
      // Önce yazı yönü gösterilir: harf sağdan sola doğru belirir, bir kalem noktası yolu izler
      let anim = 1, cizildi = false;
      const yeniden = () => {
        cx.clearRect(0, 0, W, H);
        if (anim < 1) { cx.save(); cx.beginPath(); cx.rect(W * (1 - anim) - 2, 0, W * anim + 4, H); cx.clip(); harfCiz(cx, renk); cx.restore(); cx.beginPath(); cx.arc(W * (1 - anim), H * .5, 9, 0, 7); cx.fillStyle = '#f2a516'; cx.fill(); }
        else harfCiz(cx, renk);
        cx.drawImage(iz, 0, 0);
      };
      const azHareket = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!azHareket) { anim = 0; const t0 = performance.now(); const adim = n => { anim = Math.min(1, (n - t0) / 1400); yeniden(); if (anim < 1) requestAnimationFrame(adim); }; requestAnimationFrame(adim); }
      const hazir = () => document.fonts && document.fonts.load ? document.fonts.load(font).catch(() => { }) : Promise.resolve();
      let piksel = null, genis = null, basla = null;
      hazir().then(() => {
        mx.clearRect(0, 0, W, H); harfCiz(mx, '#000'); const d = mx.getImageData(0, 0, W, H).data; piksel = [];
        for (let y = 0; y < H; y += 3) for (let x = 0; x < W; x += 3) if (d[(y * W + x) * 4 + 3] > 128) { piksel.push(y * W + x); if (!basla || x > basla.x + 6 || (x >= basla.x - 2 && y < basla.y)) basla = { x, y }; }
        // genişletilmiş maske: harfin çevresinde kalem kalınlığı kadar pay (taşmayı ölçmek için)
        mx.lineWidth = W * .12; mx.lineJoin = 'round'; mx.strokeStyle = '#000'; mx.font = font; mx.textAlign = 'center'; mx.textBaseline = 'middle'; mx.direction = 'rtl'; mx.strokeText(h, W / 2, H * .5);
        genis = mx.getImageData(0, 0, W, H).data; yeniden();
      });
      yeniden();
      ix.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--ana').trim() || '#0f5a47';
      let son = null, bitti = false, uyarildi = false;
      const nokta = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; };
      const olc = () => {
        if (!piksel || !piksel.length || bitti) return;
        const d = ix.getImageData(0, 0, W, H).data; let k = 0; for (const p of piksel) if (d[p * 4 + 3] > 50) k++;
        const oran = k / piksel.length; kap.dataset.oran = oran.toFixed(2);
        // taşma: çizginin harfin dışına çıkan kısmı
        let ic = 0, dis = 0; if (genis) for (let y = 0; y < H; y += 3) for (let x = 0; x < W; x += 3) { const i = (y * W + x) * 4 + 3; if (d[i] > 50) { if (genis[i] > 60) ic++; else dis++; } }
        const tasma = ic + dis ? dis / (ic + dis) : 0; kap.dataset.tasma = tasma.toFixed(2);
        if (oran >= .55 && tasma <= .45) { bitti = true; bitince(); }
        else if (oran >= .55 && !uyarildi) { uyarildi = true; speakBalloon(t('Harfin dışına çok taştın. Sil ve harfin üstünden dikkatlice geç.')); }
      };
      cv.onpointerdown = e => { e.preventDefault(); cizildi = true; cv.setPointerCapture && cv.setPointerCapture(e.pointerId); son = nokta(e); ix.beginPath(); ix.arc(son.x, son.y, ix.lineWidth / 2, 0, 7); ix.fillStyle = ix.strokeStyle; ix.fill(); yeniden(); };
      cv.onpointermove = e => { if (!son) return; const p = nokta(e); ix.beginPath(); ix.moveTo(son.x, son.y); ix.lineTo(p.x, p.y); ix.stroke(); son = p; yeniden(); };
      cv.onpointerup = cv.onpointercancel = () => { son = null; olc(); };
      return { temizle() { ix.clearRect(0, 0, W, H); bitti = false; uyarildi = false; cizildi = false; yeniden(); } };
    }

    function questionHTML(q) {
      if (q.tip === 'hafiza') return `<div class="c-hafiza n${q.kartlar.length}">${q.kartlar.map((h, i) => `<button class="c-kutu c-kart-kapali" data-hk="${i}" aria-label="${t('Kart {0}', i + 1)}"><span class="on">⭐</span><span class="arka">${arabicSpan(h)}</span></button>`).join('')}</div>`;
      if (q.tip === 'yagmur') return `<div class="c-yagmur ${reducedMotion() || isYoungChild() ? 'durgun' : ''}" aria-live="polite"><div class="c-yagmur-say"><b>0 / 3</b></div></div>`;
      if (q.tip === 'dizi') return `<p class="soluk ortala">${t('Elif-Ba\'daki sırayla: önce gelen harfe önce dokun.')}</p><div class="c-tren">${q.dizi.map(() => '<span class="c-vagon"></span>').join('')}<span class="c-lokomotif">🚂</span></div>
        <div class="c-kutular">${q.kutular.map((h, i) => `<button class="c-kutu" data-k="${i}" data-h="${h}">${arabicSpan(h)}</button>`).join('')}</div>`;
      if (q.tip === 'eslestir') return `<div class="c-eslestir"><div>${q.harfler.map(h => `<button class="c-kutu" data-eh="${h}">${arabicSpan(h)}</button>`).join('')}</div><div>${q.adlar.map(h => `<button class="c-kutu c-ad" data-ea="${h}">${esc(letterName(h))}</button>`).join('')}</div></div>`;
      if (q.tip === 'sepet') return `<div class="c-sepet-alan"><div class="c-kutular">${q.kutular.map((h, i) => `<button class="c-kutu" data-k="${i}" data-h="${h}">${arabicSpan(h)}</button>`).join('')}</div>
        <div class="c-sepet" aria-live="polite"><span class="c-sepet-ikon">🧺</span><span class="c-sepet-ic"></span><b>0 / 3</b></div></div>`;
      return `${q.ses ? `<div class="c-goster"><button class="c-dinle buyuk" data-hses="${q.ses}">🔊 ${t('Tekrar dinle')}</button></div>` : ''}${q.ayetSes ? `<div class="c-goster"><button class="c-dinle buyuk" data-ayet="${q.ayetSes}">🔊 ${t('Tekrar dinle')}</button></div>` : ''}${q.goster ? `<div class="c-goster">${q.goster}</div>` : ''}<div class="c-secenekler ${q.arSec ? 'ar-sec' : ''} ${q.uzun ? 'uzun' : ''} ${q.kelime ? 'kelime' : ''} n${q.secenek.length}">${q.secenek.map((s, i) => `<button class="c-secenek" data-i="${i}">${q.arSec ? arabicSpan(s) : esc(s)}</button>`).join('')}</div>`;
    }
    function speakBalloon(m, sesli) { const b = document.querySelector('.c-balon-yazi'); if (b) { b.innerHTML = m; const k = b.parentNode; k.classList.remove('yeni'); void k.offsetWidth; k.classList.add('yeni'); } if (sesli !== false) Sesli.soyle(sesli || m); }
    // Üst üste dokunmalar: yanlış cevaptan sonra kısa süre başka dokunuş alınmaz (ses ve hata sayısı birikmesin)
    let lockUntil = 0;
    const isLocked = () => Date.now() < lockUntil;
    // Besmeleyle başlayan yönerge: besmele gerçek tilavetten (Husarî) dinletilir, kalanı konuşma motoruyla
    function balloonSpeak(btn, metin) {
      if (Sesli.konusuyor && Sesli._btn === btn) { Sesli.sus(); return; }
      const m = /^(Bismill[^.!]*[.!])\s*/i.exec(metin || '');
      if (!m) return Sesli.dugmeyle(btn, metin);
      const kalan = metin.slice(m[0].length);   // the speech engine never reads the basmala itself
      if (!api.ayetCal) return Sesli.dugmeyle(btn, kalan);
      Sesli.sus(); api.ayetCal('1:1', btn, () => { if (document.body.contains(btn)) Sesli.dugmeyle(btn, kalan); });
    }

    const playRecorded = async (key, btn) => { if (!(await HarfSes.playKey(key, btn))) toast(t('Ses çalınamadı.')); };

    let READ_TO_ME = null;
    async function readToMe(d, i, btn) {
      if (READ_TO_ME) { if (READ_TO_ME.btn === btn) READ_TO_ME.rec.stop(); return; }
      const a = i + 1, x = getSurah(d.n), kelime = x.ayet[i].split(' ').length, kutu = document.getElementById('cOkuSonuc' + i);
      let akis; try { akis = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); } catch (e) { return toast(t('Mikrofon izni verilmedi. Bir büyüğünden telefon ayarlarından izin vermesini iste.')); }
      Sesli.sus(); if (window.stopAudio) window.stopAudio();
      const parca = [], rec = new MediaRecorder(akis); READ_TO_ME = { rec, btn };
      btn.textContent = '⏹ ' + t('Bitti'); btn.classList.add('kayitta');
      kutu.hidden = false; kutu.innerHTML = `<p>🎙️ ${t('Dinliyorum… Ayeti oku, bitince ⏹ düğmesine dokun.')}</p>`;
      const sure = Math.min(30, Math.round(kelime * 1.4 + 4)), zaman = setTimeout(() => rec.state !== 'inactive' && rec.stop(), sure * 1000);
      rec.ondataavailable = e => { if (e.data && e.data.size) parca.push(e.data); };
      rec.onstop = async () => {
        clearTimeout(zaman); akis.getTracks().forEach(z => z.stop()); READ_TO_ME = null;
        btn.textContent = '🎙️ ' + t('Bana oku'); btn.classList.remove('kayitta'); btn.disabled = true;
        kutu.innerHTML = `<p class="soluk">${t('Dinledim, bakıyorum…')}</p>`;
        try {
          const s = await api.ayetOku(d.n, a, new Blob(parca, { type: rec.mimeType || 'audio/webm' }));
          const K = s.kelimeler || [], takilan = K.map((w, j) => [w, j]).filter(([w]) => w.notes.some(z => z.severity === 'jali'));
          const duyulmadi = !s.heard || s.heard.length < 3;
          if (duyulmadi) kutu.innerHTML = `<p>${t('Sesini duyamadım. Telefonu biraz yaklaştırıp bir daha oku.')}</p>`;
          else if (!takilan.length) {
            kutu.innerHTML = `<p class="c-oku-iyi">🌟 ${esc(PRAISE())} ${t('Çok güzel okudun!')}</p>`;
            if (!D.tekrar[i]) { D.tekrar[i] = true; saveStation(); const tb = app_().querySelector(`[data-tekrar="${i}"]`); if (tb) { tb.classList.add('tamam'); tb.textContent = '✓'; tb.closest('.c-ayet').classList.add('tamam'); } }
            tik(true); Konfeti.patlat(btn, 18);
          } else {
            const l = takilan.slice(0, 3);
            kutu.innerHTML = `<p>${takilan.length <= 2 ? t('Güzel! Şu kelimeyi bir daha dinleyelim, sonra yine oku:') : t('Hadi önce ayeti bir daha dinleyelim, sonra birlikte okuyalım 🙂')}</p>
              ${takilan.length <= 2 ? `<div class="c-oku-kelimeler">${l.map(([w, j]) => `<button class="c-oku-kelime" data-okk="${j + 1}">▶ ${arabicSpan(x.ayet[i].split(' ')[j] || '')}</button>`).join('')}</div>` : `<button class="btn ikincil" data-okayet="${d.n}:${a}">▶ ${t('Ayeti dinle')}</button>`}`;
            kutu.querySelectorAll('[data-okk]').forEach(z => z.onclick = () => api.kelimeCal(`${d.n}:${a}`, +z.dataset.okk, z));
            kutu.querySelectorAll('[data-okayet]').forEach(z => z.onclick = () => api.ayetCal(z.dataset.okayet, z));
          }
        } catch (e) { kutu.innerHTML = `<p class="soluk">${t('Şimdi bakamadım. İnternet bağlantısıyla bir daha dene.')}</p>`; }
        btn.disabled = false;
      };
      rec.start();
    }
    const app_ = () => document.getElementById('app');

    EKRAN.cocukDurak = function (id) {
      const d = findStation(id);
      if (d.tur === 'sure' && !getSurah(d.n)) {   // sûre metni henüz yüklenmedi
        document.getElementById('app').innerHTML = `${ust(esc(d.ad))}<main class="cocuk-ekran"><p class="soluk">${t('Yükleniyor…')}</p></main>`;
        if (api.sureYukle) api.sureYukle(d.n).then(() => api.ciz()).catch(() => toast(t('Sûre açılamadı. İnternet bağlantını kontrol et.'))); return;
      }
      if (!D || D.id !== id) D = newSession(d);
      const app = document.getElementById('app');
      const adimlar = d.tur === 'harf' ? ['tanis', 'ciz', 'oyun', 'bitti'] : d.tur === 'sure' ? ['tanis', 'dinle', 'oyun', 'bitti'] : noIntro(d) ? ['oyun', 'bitti'] : ['tanis', 'oyun', 'bitti'];
      const onceAdim = adimlar.indexOf('oyun'), toplamAdim = onceAdim + D.sorular.length;
      const suan = D.adim === 'bitti' ? toplamAdim : D.adim === 'oyun' ? onceAdim + D.i : adimlar.indexOf(D.adim);
      const ilerle = Math.round(suan / Math.max(1, toplamAdim) * 100);
      let govde = '', balon = '';
      if (D.adim === 'tanis') {
        // Her derse besmeleyle başlanır
        // Besmele kartta Arapça yazılı ve sesli okunur (Husarî); balonda tekrar yazılmaz
        balon = d.tur === 'harf' ? t('Bu harfle tanışalım!') : d.tur === 'aile' ? t('Bu harflerle tanışalım!') : t('Yeni bir şey öğreniyoruz!');
        govde = `<article class="kart c-kart"><p class="besmele" lang="ar" dir="rtl">${BASMALA}</p>${introHTML(d)}</article><button class="btn genis c-btn" id="cIleri">${d.tur === 'harf' ? t('Hadi çizelim ✏️') : d.tur === 'sure' ? t('Dinleyelim 🎧') : t('Hadi oynayalım 🎯')}</button>`;
      }
      else if (D.adim === 'dinle') {
        const x = getSurah(d.n), OK = (window.OKUNUS || {})[EN ? 'en' : 'tr'] || {};
        D.tekrar = D.tekrar || [];
        balon = t('Her ayeti dinle, sonra sen tekrar et!');
        govde = `<article class="kart c-kart c-sure">${d.n !== 1 ? `<div class="c-ayet besmele-satir"><button class="c-oynat" data-ayet="1:1" aria-label="${t('Dinle')}">▶</button>${arabicSpan(BASMALA)}</div>` : ''}
          ${x.ayet.map((a, i) => `<div class="c-ayet ${D.tekrar[i] ? 'tamam' : ''}"><button class="c-oynat" data-ayet="${d.n}:${i + 1}" aria-label="${t('Dinle')}">▶</button>
            <div class="c-ayet-ic">${arabicSpan(a)}${OK[d.n + ':' + (i + 1)] ? hiddenReadingButton(OK[d.n + ':' + (i + 1)]) : ''}</div>
            <div class="c-ayet-dug"><button class="c-tekrar ${D.tekrar[i] ? 'tamam' : ''}" data-tekrar="${i}">${D.tekrar[i] ? '✓' : t('Tekrar ettim')}</button>${api.ayetOku && window.MediaRecorder ? `<button class="c-bana" data-bana="${i}">🎙️ ${t('Bana oku')}</button>` : ''}</div></div>
            <div class="c-oku-sonuc" id="cOkuSonuc${i}" hidden></div>`).join('')}
          <p class="soluk kucukyazi">${t('Ses için internet gerekir (ya da sesleri telefona indir). Okunuş yaklaşıktır; doğrusunu kâriden dinle.')}</p></article>
          <button class="btn genis c-btn" id="cOyuna">${t('Hadi oynayalım 🎯')}</button>`;
      }
      else if (D.adim === 'ciz') { balon = t('Parmağınla harfin üstünden geç!'); govde = `<article class="kart c-kart"><div class="c-cizim-kap" id="cizimKap"></div><p class="c-yon">${t('← Sağdan sola yazılır')}</p><p class="soluk ortala kucukyazi">${t('Harfin çoğunu boyayınca biter.')}</p></article><div class="satir"><button class="btn ikincil" id="cTemizle">${t('Sil')}</button><button class="btn" id="cAtla">${t('Oyuna geç ›')}</button></div>`; }
      else if (D.adim === 'oyun') { const q = D.sorular[D.i]; balon = q.soru; govde = `<article class="kart c-kart c-soru" data-tip="${q.tip}">${questionHTML(q)}</article>`; }
      else {
        const y = D.yildiz; const kalan = DURAK.indexOf(d) + 1 < DURAK.length ? DURAK[DURAK.indexOf(d) + 1] : null;
        const m = encouragement(DURAK.indexOf(d));
        balon = y === 3 ? t('Mükemmel! Üç yıldız!') : y === 2 ? t('Çok güzel! İki yıldız!') : t('Bitirdin, aferin! İstersen bir daha oyna, daha çok yıldız topla.');
        const mola = breakDue(); if (mola) { breakShown = true; balon = t('Bugünlük çok güzel çalıştın! Biraz dinlenelim mi?'); }
        govde = `<article class="kart c-kart c-bitti"><div class="c-yildizlar buyuk">${[1, 2, 3].map(n => `<span class="${n <= y ? 'dolu' : ''}" style="--g:${n * .18}s">★</span>`).join('')}</div>
          <h2>${y === 1 ? t('Bitirdin, aferin!') : esc(PRAISE())}</h2>${D.yeniCikartma ? `<p class="c-yeni-cikartma">${t('Yeni çıkartma kazandın:')} <span>${D.yeniCikartma}</span></p>` : ''}</article>
          <div class="satir c-bitti-dugmeler">${kalan ? `<button class="btn ikincil" data-git="ana">${t('Haritaya dön')}</button><button class="btn" id="cSonraki">${t('Sonraki durak ›')}</button>` : `<button class="btn" data-git="ana">${t('Haritaya dön')}</button>`}</div>
          ${mola ? `<article class="kart c-mola">${MASKOT(56, 'don')}<div><b>${t('Mola zamanı 🌿')}</b><p>${t('Gözlerini dinlendir, biraz su iç. İstersen yarın kaldığın yerden devam ederiz.')}</p></div></article>` : ''}
          ${m}
          ${!kalan ? `<article class="kart c-kart"><h2>${t('🎓 Harf yolculuğunu bitirdin!')}</h2><p>${t('Artık tecvid derslerine hazırsın. Bir büyüğünle birlikte derslere geçebilirsin.')}</p><button class="btn genis" id="cBuyuge">${t('📘 Tecvid derslerine geç')}</button></article>` : ''}`;
      }
      app.innerHTML = `${ust(esc(d.ad), true, muteButton())}<div class="ilerleme c-ilerleme"><div style="width:${ilerle}%"></div></div>
        <main class="cocuk-ekran"><div class="c-maskot-satir">${MASKOT(64, 'zipla')}<div class="c-balon"><span class="c-balon-yazi">${balon}</span><button class="c-hoparlor" aria-label="${t('Sesli oku')}">🔊</button></div></div>${govde}${D.adim === 'oyun' ? `<div class="c-soru-sira" aria-label="${t('Soru {0} / {1}', D.i + 1, D.sorular.length)}"><div aria-hidden="true">${D.sorular.map((_, n) => `<span class="${n < D.i ? 'dolu' : n === D.i ? 'simdi' : ''}">★</span>`).join('')}</div><small>${t('Soru {0} / {1}', D.i + 1, D.sorular.length)}</small></div>` : ''}</main>`;
      applySoundSettings();
      const sq = D.adim === 'oyun' ? D.sorular[D.i] : null;
      const mj = D.adim === 'bitti' ? app.querySelector('[data-mujde]') : null;
      const sesliMetin = sq ? (sq.sesli || sq.soru) : (D.adim === 'tanis' ? t('Bismillâhir-rahmânir-rahîm.') + ' ' : '') + balon + (mj && isYoungChild() ? ' ' + mj.dataset.mujde : '');
      if (mj) mj.onclick = () => Sesli.dugmeyle(mj, mj.dataset.mujde);
      const hop = app.querySelector('.c-hoparlor'); hop.onclick = () => { if (sq && sq.ses) playRecorded(sq.ses, hop); else if (sq && sq.ayetSes) api.ayetCal(sq.ayetSes, hop); else balloonSpeak(hop, sesliMetin); };
      app.querySelectorAll('[data-ayet]').forEach(b => b.onclick = () => api.ayetCal(b.dataset.ayet, b));
      app.querySelectorAll('[data-oku]').forEach(b => b.onclick = () => { b.outerHTML = `<b class="oku-acik">${b.dataset.oku}</b>`; });
      app.querySelectorAll('[data-tekrar]').forEach(b => b.onclick = () => { const i = +b.dataset.tekrar; D.tekrar[i] = !D.tekrar[i]; if (D.tekrar[i]) { tik(true); Konfeti.patlat(b, 14); } saveStation(); b.classList.toggle('tamam', !!D.tekrar[i]); b.textContent = D.tekrar[i] ? '✓' : t('Tekrar ettim'); b.closest('.c-ayet').classList.toggle('tamam', !!D.tekrar[i]); });
      // "Bana oku": çocuk ayeti okur, yapay zekâ dinler (telefonda; ses gönderilmez). Kırmızı yok, puan yok (Dr. Elif):
      // doğruysa övgü ve ✓, değilse takıldığı kelimeyi dinletip bir daha denemeye çağırır.
      app.querySelectorAll('[data-bana]').forEach(b => b.onclick = () => readToMe(d, +b.dataset.bana, b));
      const si = document.getElementById('sureIndir'); if (si) si.onclick = () => { api.sureSes(d.n).indir(); si.disabled = true; si.textContent = t('İndiriliyor…'); };
      const co = document.getElementById('cOyuna'); if (co) co.onclick = () => { D.adim = 'oyun'; api.ciz(); window.scrollTo(0, 0); };
      if (isMuted()) { /* kendiliğinden ses yok */ } else if (sq && sq.ses) setTimeout(() => HarfSes.playKey(sq.ses, app.querySelector('.c-goster [data-hses]') || hop), 250); else if (sq && sq.ayetSes) setTimeout(() => api.ayetCal(sq.ayetSes, app.querySelector('[data-ayet]')), 250); else if (D.sonSoylenen !== suan + D.adim && !(sq && sq.yk && spokenInstruction.has(sq.yk))) { D.sonSoylenen = suan + D.adim; if (sq && sq.yk) spokenInstruction.add(sq.yk); setTimeout(() => { if (Sesli.acik && document.body.contains(hop)) balloonSpeak(hop, sesliMetin); }, 200); }
      app.querySelectorAll('[data-hses]').forEach(b => b.onclick = () => playRecorded(b.dataset.hses, b));
      app.querySelectorAll('[data-kelime]').forEach(b => b.onclick = () => { const [r, w] = b.dataset.kelime.split('|'); Sesli.sus(); HarfSes.dur(); api.kelimeCal(r, +w, b); });
      saveStation();
      const gec = document.getElementById('cBuyuge'); if (gec) gec.onclick = () => api.buyugeGec();
      const ileri = document.getElementById('cIleri'); if (ileri) ileri.onclick = () => { D.adim = adimlar[adimlar.indexOf('tanis') + 1]; api.ciz(); window.scrollTo(0, 0); };
      if (D.adim === 'ciz') {
        const kap = document.getElementById('cizimKap');
        const c = setupTracing(kap, d.harf, () => { Konfeti.patlat(kap, 50); tik(true); speakBalloon(esc(PRAISE()) + ' 🎉'); setTimeout(() => { if (D && D.adim === 'ciz') { D.adim = 'oyun'; api.ciz(); window.scrollTo(0, 0); } }, 1100); });
        document.getElementById('cTemizle').onclick = () => c.temizle();
        document.getElementById('cAtla').onclick = () => { D.adim = 'oyun'; api.ciz(); window.scrollTo(0, 0); };
      }
      if (D.adim === 'oyun') bindGame(d);
      const sn = document.getElementById('cSonraki'); if (sn) sn.onclick = () => { const k = DURAK[DURAK.indexOf(d) + 1]; D = newSession(k); api.ekranDegistir('cocukDurak', k.id); };
    };

    function correctAnswer(el, sonra) {
      el.classList.add('dogru'); tik(true); Konfeti.patlat(el, 36); speakBalloon(esc(PRAISE()) + ' ✨');
      document.querySelectorAll('.c-secenek,.c-kutu').forEach(b => b.disabled = true);
      setTimeout(sonra, 950);
    }
    function wrongAnswer(el, ipucu, dogru, secilen) {
      if (isLocked()) return; lockUntil = Date.now() + 900;
      D.hata++;
      if (dogru && secilen && LETTERS.includes(dogru) && LETTERS.includes(secilen)) { const c = C(); c.hata = c.hata || {}; const k = dogru + '|' + secilen; c.hata[k] = (c.hata[k] || 0) + 1; countDailyMix(c, k); kaydet(); } tik(false); el.classList.remove('salla', 'yanlis'); void el.offsetWidth; el.classList.add('salla', 'yanlis'); setTimeout(() => { el.classList.remove('yanlis'); el.classList.add('soluk-sec'); }, 900);
      // İpucu yazıda hep görünür; sesle yalnızca o sorudaki ilk yanlışta söylenir
      const ilk = D.yanlisSoru !== D.i; D.yanlisSoru = D.i;
      const bal = document.querySelector('.c-balon-yazi'); if (bal && bal.dataset.soru === undefined) bal.dataset.soru = bal.innerHTML;   // keep the question on screen while the hint shows
      speakBalloon((bal && bal.dataset.soru ? bal.dataset.soru + '<br>' : '') + t('Bir daha dene 🙂') + (ipucu ? ' ' + ipucu : ''), ilk ? (t('Bir daha dene 🙂') + (ipucu ? ' ' + String(ipucu).replace(/<[^>]*>/g, '') : '')) : false);
    }
    function nextQuestion(d) {
      if (D.i + 1 < D.sorular.length) { D.i++; saveStation(); api.ciz(); return; }
      finishStation(d);
    }
    function bindGame(d) {
      const q = D.sorular[D.i];
      if (q.tip === 'sec') {
        document.querySelectorAll('.c-secenek').forEach(b => b.onclick = () => {
          if (isLocked() || b.disabled) return;
          const s = q.secenek[+b.dataset.i];
          if (s === q.dogru) correctAnswer(b, () => nextQuestion(d)); else wrongAnswer(b, q.ipucu, q.dogru, s);
        });
      } else if (q.tip === 'dizi') {
        let n = 0; const vagon = document.querySelectorAll('.c-vagon');
        document.querySelectorAll('.c-kutu').forEach(b => b.onclick = () => {
          if (isLocked()) return;
          if (b.dataset.h !== q.dizi[n]) { wrongAnswer(b, t('Elif-Ba sırasını düşün.'), q.dizi[n], b.dataset.h); return; }
          vagon[n].innerHTML = arabicSpan(b.dataset.h); vagon[n].classList.add('dolu'); b.disabled = true; b.style.visibility = 'hidden'; n++; tik(true);
          if (n === q.dizi.length) correctAnswer(document.querySelector('.c-tren'), () => nextQuestion(d));
        });
      } else if (q.tip === 'eslestir') {
        let secili = null, n = 0;
        document.querySelectorAll('[data-eh]').forEach(b => b.onclick = () => { document.querySelectorAll('[data-eh]').forEach(x => x.classList.remove('secili')); secili = b; b.classList.add('secili'); });
        document.querySelectorAll('[data-ea]').forEach(b => b.onclick = () => {
          if (isLocked()) return;
          if (!secili) { speakBalloon(t('Önce bir harf seç, sonra adını seç.')); return; }
          if (b.dataset.ea !== secili.dataset.eh) { wrongAnswer(b, '', secili.dataset.eh, b.dataset.ea); return; }
          [b, secili].forEach(x => { x.classList.remove('secili', 'soluk-sec'); x.classList.add('eslesti'); x.disabled = true; }); Konfeti.patlat(b, 12); tik(true); secili = null; n++;
          if (n === q.harfler.length) correctAnswer(document.querySelector('.c-eslestir'), () => nextQuestion(d));
        });
      } else if (q.tip === 'hafiza') {
        let acik = [], bulunan = 0, kilit = false;
        document.querySelectorAll('[data-hk]').forEach(b => b.onclick = () => {
          if (kilit || b.classList.contains('cevrildi')) return;
          b.classList.add('cevrildi'); tik(true); acik.push(b);
          if (acik.length < 2) return;
          const [x, y] = acik; acik = [];
          if (q.kartlar[+x.dataset.hk] === q.kartlar[+y.dataset.hk]) {
            [x, y].forEach(z => { z.classList.add('eslesti'); z.disabled = true; }); Konfeti.patlat(y, 14); bulunan++;
            if (bulunan * 2 === q.kartlar.length) correctAnswer(document.querySelector('.c-hafiza'), () => nextQuestion(d));
            else speakBalloon(t('Buldun! Devam et.'), false);
          } else { kilit = true; setTimeout(() => { x.classList.remove('cevrildi'); y.classList.remove('cevrildi'); kilit = false; }, 850); }
        });
      } else if (q.tip === 'yagmur') {
        const alan = document.querySelector('.c-yagmur'), say = alan.querySelector('b'); let n = 0, bitti = false;
        const durgun = alan.classList.contains('durgun');
        const harfSec = () => Math.random() < .4 ? q.harf : pickOne(q.diger);
        const damla = (i) => {
          const b = document.createElement('button'); b.className = 'c-kutu c-damla';
          const yeni = () => { const h = harfSec(); b.dataset.h = h; b.innerHTML = arabicSpan(h); b.classList.remove('soluk-sec', 'salla', 'patla');
            if (!durgun) { b.style.left = (4 + ((i * 23 + randomInt(14)) % 78)) + '%'; b.style.animationDuration = (4.2 + Math.random() * 2.4) + 's'; } };
          yeni(); if (!durgun) b.style.animationDelay = (-Math.random() * 5) + 's';
          b.addEventListener('animationiteration', yeni);
          b.onclick = () => {
            if (bitti || isLocked()) return;
            if (b.dataset.h !== q.harf) { wrongAnswer(b, t('Bu {0} değil.', esc(letterName(q.harf) || '')), q.harf, b.dataset.h); setTimeout(() => b.classList.remove('soluk-sec'), 600); return; }
            n++; tik(true); Konfeti.patlat(b, 12); say.textContent = n + ' / 3'; b.classList.add('patla');
            setTimeout(() => yeni(), 250);
            if (n === 3) { bitti = true; correctAnswer(alan, () => nextQuestion(d)); } else speakBalloon(t('Güzel! {0} tane kaldı.', 3 - n), false);
          };
          alan.appendChild(b);
        };
        for (let i = 0; i < (durgun ? 6 : 5); i++) damla(i);
        if (durgun) alan.querySelectorAll('.c-damla').forEach(b => b.addEventListener('click', () => setTimeout(() => { alan.querySelectorAll('.c-damla').forEach(x => { if (!x.classList.contains('patla')) { const h = harfSec(); x.dataset.h = h; x.innerHTML = arabicSpan(h); } }); }, 300)));
      } else if (q.tip === 'sepet') {
        let n = 0; const sepet = document.querySelector('.c-sepet'), ic = sepet.querySelector('.c-sepet-ic'), say = sepet.querySelector('b');
        document.querySelectorAll('.c-kutu').forEach(b => b.onclick = () => {
          if (isLocked()) return;
          if (b.dataset.h !== q.harf) { wrongAnswer(b, t('Bu {0} değil.', esc(letterName(q.harf) || '')), q.harf, b.dataset.h); return; }
          // harf özenle sepete taşınır
          const r1 = b.getBoundingClientRect(), r2 = sepet.getBoundingClientRect();
          b.style.setProperty('--dx', (r2.left + r2.width / 2 - r1.left - r1.width / 2) + 'px'); b.style.setProperty('--dy', (r2.top + r2.height / 2 - r1.top - r1.height / 2) + 'px');
          b.classList.add('tasindi'); b.disabled = true; n++; tik(true);
          setTimeout(() => { ic.insertAdjacentHTML('beforeend', arabicSpan(q.harf)); say.textContent = n + ' / 3'; b.style.visibility = 'hidden'; }, 420);
          if (n === 3) setTimeout(() => correctAnswer(sepet, () => nextQuestion(d)), 460);
          else speakBalloon(t('Güzel! {0} tane kaldı.', 3 - n), false);
        });
      }
    }
    // Letter mix-ups per day (two weeks kept), for the parents' weekly summary; c.hata is the all-time count
    function countDailyMix(c, pair) {
      const g = c.hataGun = c.hataGun || {}, day = g[bugun()] = g[bugun()] || {}; day[pair] = (day[pair] || 0) + 1;
      Object.keys(g).sort().slice(0, -14).forEach(k => delete g[k]);
    }
    function finishStation(d) {
      // 4–6 yaşta daha yumuşak: 1 hatayla da üç yıldız (karar: cocuk-testi-2026-11-18)
      const y = isYoungChild() ? (D.hata <= 1 ? 3 : D.hata <= 3 ? 2 : 1) : (D.hata === 0 ? 3 : D.hata <= 2 ? 2 : 1);
      const c = C(), onceki = c.d[d.id] || { y: 0, n: 0 }, oncekiToplam = toplamYildiz();
      c.d[d.id] = { y: Math.max(onceki.y || 0, y), n: (onceki.n || 0) + 1, t: Date.now(), last: y };   // y: best result, last: latest one, first: first time finished
      const first = onceki.n ? onceki.first : Date.now(); if (first) c.d[d.id].first = first;
      const ek = Math.max(0, c.d[d.id].y - (onceki.y || 0)); c.gun[bugun()] = (c.gun[bugun()] || 0) + Math.max(1, ek);
      const yeniToplam = toplamYildiz();
      D.yeniCikartma = Math.floor(yeniToplam / STICKER_STEP) > Math.floor(oncekiToplam / STICKER_STEP) ? STICKERS[Math.min(STICKERS.length - 1, Math.floor(yeniToplam / STICKER_STEP) - 1)] : null;
      seriGuncelle(); kaydet();
      D.yildiz = y; D.adim = 'bitti'; saveStation(); api.ciz(); window.scrollTo(0, 0);
      setTimeout(() => Konfeti.kutla(), 200);
    }
    function encouragement(n) {
      const l = (window.MUJDE && window.MUJDE.cocuk) || []; if (!l.length) return '';
      const m = l[n % l.length];
      return `<section class="mujde cocuk"><button class="c-hoparlor mujde-ses" data-mujde="${esc(EN ? m.en : m.tr)}" aria-label="${t('Sesli oku')}">🔊</button><p class="mujde-baslik">${m.tur === 'ayet' ? t('📖 Allah Teâlâ buyuruyor:') : t('🌹 Peygamberimiz (s.a.v.) buyuruyor:')}</p><p class="ar" dir="rtl" lang="ar">${m.ar}</p><p class="mujde-metin">“${esc(EN ? m.en : m.tr)}”</p><p class="mujde-kaynak">${esc(EN ? m.ken : m.ktr)}</p></section>`;
    }

    // ---------------------------------------------------------- yoklama: bilen çocuk adayı atlayabilir
    // 8 kısa soru, her soruya tek deneme; 6 doğru yeterli. Geçen ada ve öncekiler açılır (yıldız verilmez).
    const QUIZ_ISLANDS = ['harf', 'hareke', 'okuma'], QUIZ_COUNT = 8, QUIZ_PASS = 6;
    let Y = null;
    function quizQuestions(ada) {
      const l = [];
      if (ada === 'harf') { const h = karistir(LETTERS.filter(x => x !== 'لا')).slice(0, QUIZ_COUNT); h.forEach((x, i) => l.push(isYoungChild() || i % 3 !== 2 ? letterQuestion('ad', x) : letterQuestion('sekil', x))); }
      else if (ada === 'hareke') for (let i = 0; i < QUIZ_COUNT; i++) l.push(vowelQuestion(i % 2 ? 'okuV' : 'bulV', randomInt(3)));
      else { const k = ['hece', 'cezm', 'tenvin', 'med', 'sedde']; for (let i = 0; i < QUIZ_COUNT; i++) l.push(i === QUIZ_COUNT - 1 ? signQuestion(pickOne(['cezm', 'med', 'dik'])) : readingQuestion(k[i % k.length], i % 2 ? 'oku' : 'bul')); }
      return l.filter(Boolean).map(q => Object.assign(q, { sesli: q.sesli || (q.soru || '').replace(/<[^>]+>/g, '') }));
    }
    function startQuiz(ada) { Y = { ada, sorular: quizQuestions(ada), i: 0, dogru: 0, bitti: false }; git('cocukYoklama', ada); }
    api.yoklamaBaslat = startQuiz;
    const islandName = id => (ISLANDS.find(a => a.id === id) || {}).ad || '';
    EKRAN.cocukYoklama = function (ada) {
      if (!Y || Y.ada !== ada) Y = { ada, sorular: quizQuestions(ada), i: 0, dogru: 0, bitti: false };
      applySoundSettings();
      const app = document.getElementById('app'), n = Y.sorular.length;
      let balon, govde;
      if (Y.bitti) {
        const gecti = Y.dogru >= QUIZ_PASS, a = ISLANDS.find(x => x.id === ada);
        balon = gecti ? t('Maşallah, bunları biliyorsun!') : t('Sorun değil! Birlikte tekrar edelim.');
        const okur = gecti && ada === 'okuma' && !isYoungChild();
        const yk = Y.kazanc ? `<div class="c-yoklama-yildiz"><span>⭐ +${Y.kazanc}</span><p>${t('Her doğru cevap bir yıldız. {0} yıldız kazandın!', Y.kazanc)}</p>${Y.yeniCikartma ? `<p class="c-yeni-cikartma">${t('Yeni çıkartma kazandın:')} <span>${Y.yeniCikartma}</span></p>` : ''}</div>`
          : Y.dogru ? `<div class="c-yoklama-yildiz"><p>${t('Bu yoklamadan daha önce {0} yıldız almıştın. Daha çok doğru yaparsan yeni yıldız kazanırsın.', Y.onceki)}</p></div>` : '';
        govde = `<article class="kart c-kart c-bitti">${yk}<div class="c-yoklama-sonuc">${MASKOT(80, gecti ? 'don' : 'zipla')}<div><h2>${gecti ? t('{0} açıldı!', esc(a.ad)) : esc(a.ad)}</h2>
            <p>${gecti ? t('{0} sorudan {1} tanesini bildin. Bu adayı geçtin; istersen yine de oynayıp yıldız toplayabilirsin.', n, Y.dogru) : t('{0} sorudan {1} tanesini bildin. Bu adayı baştan, oynayarak öğrenelim; çok kolay olacak!', n, Y.dogru)}</p></div></div></article>
          ${okur ? `<article class="kart c-kart"><h2>${t('📖 Kur\'an okuyabiliyorsun!')}</h2><p>${t('Sûreler Adası seni bekliyor. İstersen bir büyüğünle birlikte tecvid derslerine de geçebilirsin.')}</p>
            <div class="satir"><button class="btn" data-git-durak="s1">${t('📖 Sûreler Adası')}</button><button class="btn ikincil" id="yTecvid">${t('📘 Tecvid derslerine geç')}</button></div></article>` : ''}
          <div class="satir"><button class="btn ${okur ? 'ikincil' : ''}" data-git="ana">${t('Haritaya dön')}</button>${!gecti ? (() => { const ilk = DURAK.find(d => d.ada === ada && !starsOf(d.id)) || DURAK.find(d => d.ada === ada), hedef = stationOpen(ilk) ? ilk : siradaki(); return hedef ? `<button class="btn" data-git-durak="${hedef.id}">${t('▶ Başlayalım')}</button>` : ''; })() : ''}</div>`;
      } else {
        const q = Y.sorular[Y.i]; balon = q.soru;
        govde = `<p class="c-yoklama-sayac">${t('Yoklama · {0}', esc(islandName(ada)))} <b>${Y.i + 1} / ${n}</b></p><article class="kart c-kart c-soru" data-tip="sec">${questionHTML(q)}</article>`;
      }
      app.innerHTML = `${ust(t('Biliyor muyum?'), true, muteButton())}<div class="ilerleme c-ilerleme"><div style="width:${Math.round((Y.bitti ? n : Y.i) / n * 100)}%"></div></div>
        <main class="cocuk-ekran"><div class="c-maskot-satir">${MASKOT(64, 'zipla')}<div class="c-balon"><span class="c-balon-yazi">${balon}</span><button class="c-hoparlor" aria-label="${t('Sesli oku')}">🔊</button></div></div>${govde}</main>`;
      const hop = app.querySelector('.c-hoparlor'), sq = Y.bitti ? null : Y.sorular[Y.i];
      hop.onclick = () => Sesli.dugmeyle(hop, sq ? sq.sesli : balon);
      if (!isMuted() && !(sq && sq.yk && spokenInstruction.has(sq.yk))) { if (sq && sq.yk) spokenInstruction.add(sq.yk); setTimeout(() => { if (document.body.contains(hop) && Sesli.acik) Sesli.dugmeyle(hop, sq ? sq.sesli : balon.replace(/<[^>]+>/g, '')); }, 200); }
      app.querySelectorAll('[data-git-durak]').forEach(b => b.onclick = () => { const id = b.dataset.gitDurak; Y = null; D = newSession(findStation(id)); api.ekranDegistir('cocukDurak', id); });
      const yt = document.getElementById('yTecvid'); if (yt) yt.onclick = () => api.buyugeGec('okur');
      if (Y.bitti) { if (Y.dogru >= QUIZ_PASS || Y.kazanc) setTimeout(() => Konfeti.kutla(), 150); return; }
      let cevaplandi = false;
      app.querySelectorAll('.c-secenek').forEach(b => b.onclick = () => {
        if (cevaplandi) return; cevaplandi = true;
        const dogru = sq.secenek[+b.dataset.i] === sq.dogru;
        app.querySelectorAll('.c-secenek').forEach(x => { x.disabled = true; if (sq.secenek[+x.dataset.i] === sq.dogru) x.classList.add('dogru'); });
        // Yanlışta: basılan seçenek kırmızı ve ✗, doğrusu yeşil; çocuk ikisini de görsün diye biraz daha beklenir
        if (dogru) { Y.dogru++; tik(true); Konfeti.patlat(b, 14); } else { tik(false); b.classList.add('yanlis'); }
        speakBalloon(dogru ? esc(PRAISE()) : t('Olmadı. Doğrusu yeşil olan, devam!'), false);
        setTimeout(() => {
          if (Y.i + 1 < n) { Y.i++; api.ciz(); return; }
          Y.bitti = true;
          const c = C();
          if (Y.dogru >= QUIZ_PASS) { c.gec = c.gec || {}; for (const x of QUIZ_ISLANDS) { c.gec[x] = c.gec[x] || Date.now(); if (x === ada) break; } }
          // Her doğru cevap bir yıldız (karar: cocuk-testi-2026-11-18, yoklama yıldızı). Ada başına en iyi sonuç tutulur;
          // aynı yoklamaya yeniden girilirse yalnız artış eklenir (yıldız biriktirmek için tekrar tekrar girilmesin).
          c.yk = c.yk || {}; const onceToplam = toplamYildiz(), onceki = c.yk[ada] || 0;
          Y.kazanc = Math.max(0, Y.dogru - onceki); Y.onceki = onceki; c.yk[ada] = Math.max(onceki, Y.dogru);
          c.gun[bugun()] = (c.gun[bugun()] || 0) + Math.max(1, Y.kazanc);
          const yeniToplam = toplamYildiz();
          Y.yeniCikartma = Math.floor(yeniToplam / STICKER_STEP) > Math.floor(onceToplam / STICKER_STEP) ? STICKERS[Math.min(STICKERS.length - 1, Math.floor(yeniToplam / STICKER_STEP) - 1)] : null;
          seriGuncelle(); kaydet();
          api.ciz(); window.scrollTo(0, 0);
        }, dogru ? 900 : 2000);
      });
    };
    // İlk açılış (çocuk profili): ne kadar biliyor?
    EKRAN.cocukSeviye = function () {
      const app = document.getElementById('app'), p = profil();
      const sec = [['yeni', '🌱', t('Yeni başlıyor'), t('Elif\'ten başlarız')], ['harf', '🔤', t('Harfleri biliyor'), t('Kısa bir harf yoklaması')], ['hareke', '✏️', t('Harekeli okuyabiliyor'), t('Kısa bir hareke yoklaması')], ['okuma', '📖', t('Kur\'an okuyabiliyor'), t('Kısa bir okuma yoklaması')]];
      app.innerHTML = `${ust(t('Nereden başlayalım?'), false)}<main class="cocuk-ekran">
        <div class="c-maskot-satir">${MASKOT(64, 'zipla')}<div class="c-balon"><span class="c-balon-yazi">${p.ad ? t('{0} ne kadar biliyor?', esc(p.ad)) : t('Ne kadar biliyorsun?')}</span></div></div>
        <div class="yas-kartlar">${sec.map(([k, ik, ad, alt]) => `<button class="yas-kart" data-cseviye="${k}"><span>${ik}</span><b>${ad}</b><small>${alt}</small></button>`).join('')}</div>
        <p class="soluk kucukyazi">${t('Yoklama 8 kısa sorudur; her doğru cevap bir yıldız kazandırır. Bilen çocuk her şeyi baştan yapmak zorunda kalmaz. Sonradan da haritadaki “⚡ Biliyorum” düğmesiyle yapılabilir.')}</p></main>`;
      app.querySelectorAll('[data-cseviye]').forEach(b => b.onclick = () => {
        C().seviye = b.dataset.cseviye; kaydet();
        if (b.dataset.cseviye === 'yeni') return anaSayfa();
        Y = { ada: b.dataset.cseviye, sorular: quizQuestions(b.dataset.cseviye), i: 0, dogru: 0, bitti: false };
        api.ekranDegistir('cocukYoklama', b.dataset.cseviye);
      });
    };

    // ---------------------------------------------------------- ana ekran: Harf Yolculuğu haritası
    const SHIFTS = [0, 58, 86, 58, 0, -58, -86, -58];
    // Once a day, when the first station of the day is done: a short celebration with the streak
    const dayCelebration = () => {
      const d = document.createElement('div'); d.className = 'modal-arka c-kutlama-arka'; const n = streakDays();
      d.innerHTML = `<div class="modal kart c-kutlama" role="dialog" aria-modal="true"><div class="c-kutlama-ikon" aria-hidden="true">🎉</div><h2>${t('Bugünkü hedef tamam!')}</h2><p>${n > 1 ? t('{0} gün üst üste çalıştın. Maşallah!', n) : t('Aferin! Yarın yine bekliyorum.')}</p>${MASKOT(70, 'zipla')}<button class="btn genis" id="cKutlaTamam">${t('Tamam')}</button></div>`;
      document.body.appendChild(d); tik(true); setTimeout(() => Konfeti.patlat(d.querySelector('.c-kutlama-ikon'), 60), 100);
      const kapat = () => d.remove(); d.querySelector('#cKutlaTamam').onclick = kapat; d.onclick = e => { if (e.target === d) kapat(); };
    };
    EKRAN.cocuk = function () {
      mascotColor = C().renk || 'altin'; applySoundSettings();
      const p = profil(), halfStep = unfinishedStation(), s = halfStep ? findStation(halfStep.id) : siradaki(), bugunY = C().gun[bugun()] || 0;
      let harita = '', k = 0;
      if (!openIslands) openIslands = new Set([s ? s.ada : 'sure']);
      let toplamD = 0, bitenD = 0;
      ISLANDS.forEach(a => {
        if (islandClosed(a.id)) return;
        const l = DURAK.filter(d => d.ada === a.id), bitti = l.filter(d => starsOf(d.id)).length;
        const gec = islandPassed(a.id), yoklamaVar = QUIZ_ISLANDS.includes(a.id) && !gec && bitti < l.length;
        toplamD += l.length; bitenD += gec ? l.length : bitti;
        harita += `<details class="c-ada-grup" data-ada="${a.id}" ${openIslands.has(a.id) ? 'open' : ''}><summary class="c-ada" style="--ada:${a.renk}"><span>${a.ikon}</span><b>${a.ad}</b><small>${gec ? t('✓ geçti') : bitti + '/' + l.length}</small></summary>
          ${yoklamaVar ? `<div class="c-ada-atla"><button class="btn ikincil kucuk" data-yoklama="${a.id}">⚡ ${t('Biliyorum, yoklamaya gir')}</button></div>` : ''}`;
        let lockedCount = 0;
        l.forEach(d => {
          const y = starsOf(d.id), ac = stationOpen(d), simdi = s && s.id === d.id;
          const locked = !y && !ac;
          if (locked) {
            // HK-2: locked stations rendered small and faded
            lockedCount++;
            harita += `<div class="c-durak-satir c-durak-gizli"><div class="c-durak-yer" style="--x:${SHIFTS[k++ % SHIFTS.length] * 0.5}px">
              <span class="c-durak c-durak-mini kilit" style="--ada:${a.renk}" aria-label="${esc(d.ad)}">
                <span class="c-durak-ic">${d.tur === 'sure' ? `<span class="c-durak-sure">${esc(d.ad)}</span>` : /[؀-ۿ]/.test(d.ikon) ? arabicSpan(d.ikon, d.ikon.length > 4 ? 'uzun-ikon' : '') : d.ikon}</span>
              </span></div></div>`;
          } else {
            harita += `<div class="c-durak-satir"><div class="c-durak-yer" style="--x:${SHIFTS[k++ % SHIFTS.length]}px">
              <button class="c-durak ${y ? 'tamam' : 'acik'} ${simdi ? 'simdi' : ''}" data-durak="${d.id}" aria-label="${esc(d.ad)}" style="--ada:${a.renk}">
                <span class="c-durak-ic">${d.tur === 'sure' ? `<span class="c-durak-sure">${esc(d.ad)}</span>` : /[؀-ۿ]/.test(d.ikon) ? arabicSpan(d.ikon, d.ikon.length > 4 ? 'uzun-ikon' : '') : d.ikon}</span>
                ${y ? `<span class="c-mini-yildiz">${'★'.repeat(y)}${'☆'.repeat(3 - y)}</span>` : islandPassed(d.ada) ? '<span class="c-atlandi">✓</span>' : ''}
              </button>${simdi ? `<div class="c-burada">${MASKOT(40, 'zipla')}</div>` : ''}</div></div>`;
          }
        });
        if (lockedCount > 0 && !gec) harita += `<p class="c-kilitli-ozet soluk kucukyazi">${t('🔒 {0} durak daha', lockedCount)}</p>`;
        harita += '</details>';
      });
      const app = document.getElementById('app');
      const ad = p.ad ? esc(p.ad) : '';
      app.innerHTML = `${ust(t('Yolculuk'), false, `${muteButton()}${appearanceButton()}${parentButton()}<span class="c-ust-yildiz">★ ${toplamYildiz()}</span>`)}<main class="cocuk-ekran">
        <section class="c-kahraman">${MASKOT(86, 'zipla')}<div><p class="c-selam">${C().avatar ? C().avatar + ' ' : ''}${ad ? t('Selâmün aleyküm {0}!', ad) : t('Selâmün aleyküm!')}</p>
          <p>${s ? t('Sıradaki durak: <b>{0}</b>', esc(s.ad)) : t('Bütün durakları bitirdin! Maşallah! 🎉')}</p>
          <div class="c-hedef"><span>${bugunY ? '✅' : '🎯'}</span>${bugunY ? t('Bugünkü hedef tamam! Yarın görüşürüz.') : t('Bugünkü hedef: 1 durak')}</div>${streakDays() > 1 ? `<div class="c-hedef c-seri"><span>🔥</span>${t('{0} gün üst üste', streakDays())}</div>` : ''}</div></section>
        ${s ? `<button class="btn genis c-btn" data-durak="${s.id}">${halfStep ? t('▶ Kaldığın yerden devam et') : t('▶ Devam et')}</button>` : ''}
        <div class="c-toplam" aria-label="${t('Yolculuk ilerlemesi')}"><div class="c-toplam-bar"><div style="width:${toplamD ? Math.round(bitenD / toplamD * 100) : 0}%"></div></div><small>${t('Yolculuk: {0}/{1} durak', bitenD, toplamD)}</small></div>
        ${S().ayar.sesKontrol || S().ayar.sesIlk ? '' : `<section class="c-ses-kontrol"><div class="c-ses-serit"><b>🔊 ${t('Sesimi duyuyor musun?')}</b><span><button class="btn ikincil kucuk" id="sesDene">${t('Dene')}</button><button class="btn kucuk" id="sesVar" aria-label="${t('Duyuyorum')}">✓</button><button class="btn ikincil kucuk" id="sesYok" aria-label="${t('Duymuyorum')}">✗</button></span></div><div id="sesYardim"></div></section>`}
        <div id="cOdev"></div>
        ${(() => { const sd = DURAK.filter(d => d.ada === 'sure'), sir = sd.find(d => !starsOf(d.id)) || sd[0]; return sir && (!s || s.ada !== 'sure') ? `<button class="btn genis ikincil c-sure-kisa" data-durak="${sir.id}">📖 ${t('Sûreler Adası: {0}', esc(sir.ad))}</button>` : ''; })()}
        <div class="c-harita">${harita}</div>
        <p class="soluk ortala kucukyazi">${t('Kısa ve sık çalışmak en iyisi: her gün bir durak yeter.')}</p>
      </main>`;
      app.querySelectorAll('[data-durak]').forEach(b => b.onclick = () => startStation(b.dataset.durak));
      app.querySelectorAll('[data-yoklama]').forEach(b => b.onclick = () => startQuiz(b.dataset.yoklama));
      if (api.odevler) api.odevler().then(l => {
        const yer = document.getElementById('cOdev'); if (!yer) return;
        yer.innerHTML = l.filter(o => findStation(o.durak)).map(o => { const d = findStation(o.durak), y = starsOf(d.id);
          return `<section class="kart c-odev ${y ? 'tamam' : ''}"><div class="c-odev-ikon">📌</div><div><b>${t('Hocanın ödevi')}</b><p>${esc(d.ad)}${o.sonStr ? ` · <small>${t('son gün: {0}', esc(o.sonStr))}</small>` : ''}</p>${o.not ? `<p class="soluk kucukyazi">“${esc(o.not)}”</p>` : ''}</div>
            ${y ? `<span class="c-mini-yildiz">${'★'.repeat(y)}</span>` : `<button class="btn" data-odev="${d.id}">${t('Başla')}</button>`}</section>`; }).join('');
        yer.querySelectorAll('[data-odev]').forEach(b => b.onclick = () => startStation(b.dataset.odev));
      });
      if (!S().ayar.sesKontrol && !S().ayar.sesIlk) { S().ayar.sesIlk = 1; kaydet(); }   // the sound-check strip shows on the first open only
      const sd = document.getElementById('sesDene'); if (sd) {
        sd.onclick = () => { Sesli.acik = true; Sesli.soyle(t('Selâmün aleyküm! Sesimi duyuyor musun?')); };
        document.getElementById('sesVar').onclick = () => { S().ayar.sesKontrol = 'var'; kaydet(); api.ciz(); };
        document.getElementById('sesYok').onclick = async () => {
          const TTS = window.capEklenti && window.capEklenti('TextToSpeech');
          let destek = null; if (TTS) { try { destek = (await TTS.isLanguageSupported({ lang: EN ? 'en-GB' : 'tr-TR' })).supported; } catch (e) { } }
          document.getElementById('sesYardim').innerHTML = `<p>${t('Telefonun ses seviyesini aç. Yine duyulmuyorsa telefonun ayarlarında “Metin okuma” (Text-to-speech) bölümünden Türkçe ses verisini yükle.')}</p>
            ${destek === false ? `<p class="kirmizi">${t('Bu telefonda Türkçe konuşma sesi yüklü görünmüyor.')}</p>` : ''}
            ${TTS ? `<button class="btn" id="sesYukle">${t('Ses verisini yükle')}</button>` : ''} <button class="btn ikincil" id="sesKapat">${t('Sessiz devam et')}</button>`;
          const y = document.getElementById('sesYukle'); if (y) y.onclick = () => TTS.openInstall().catch(() => toast(t('Ayarlar açılamadı.')));
          document.getElementById('sesKapat').onclick = () => { S().ayar.sesKontrol = 'yok'; S().ayar.sesliYonerge = false; kaydet(); api.ciz(); };
        };
      }
      app.querySelectorAll('details.c-ada-grup').forEach(d => d.addEventListener('toggle', () => { if (d.open) openIslands.add(d.dataset.ada); else openIslands.delete(d.dataset.ada); }));
      if (bugunY && C().kutlama !== bugun()) { C().kutlama = bugun(); kaydet(); dayCelebration(); }
      const sim = app.querySelector('.c-durak.simdi'); if (sim && sim.scrollIntoView && DURAK.indexOf(s) > 3) setTimeout(() => sim.scrollIntoView({ block: 'center' }), 60);
    };

    // ---------------------------------------------------------- Sûrelerim (çocuk ezber ekranı; verisi yetişkin Ezber ile aynı: S().ezber)
    EKRAN.cocukSure = function () {
      mascotColor = C().renk || 'altin';
      const l = Object.entries(S().ezber || {}).map(([n, e]) => Object.assign({ n: +n }, e)).sort((a, b) => (a.tam - b.tam) || (b.eklendi - a.eklendi));
      const gorev = memoTodayTasks().filter(g => !g.oneri).length;   // a bare suggestion (nothing added yet) is not a task for today
      const kart = e => `<button class="c-sure-kart ${e.tam ? 'tamam' : ''}" data-c-sure="${e.n}"><span class="c-sure-ik">${e.tam ? '⭐' : '🌱'}</span><b>${esc(surahNumberName(e.n))}</b><small>${e.tam ? t('Ezberde') : t('{0}/{1} ayet', e.a || 0, ayahCount(e.n) || '?')}</small></button>`;
      app.innerHTML = `${ust(t('Sûrelerim'), false, muteButton() + parentButton())}<main class="cocuk-ekran">
        <section class="c-kahraman">${MASKOT(70, 'zipla')}<div><p class="c-selam">${gorev ? t('Bugün sûrelerini tekrar edelim!') : l.length ? t('Bugün için sûre yok. Maşallah!') : t('İlk sûreni ekleyelim!')}</p></div></section>
        ${gorev ? `<button class="btn genis c-btn" id="cSureBasla">${t('▶ Bugün tekrar et')}</button>` : ''}
        ${l.length ? `<div class="c-sure-liste">${l.map(kart).join('')}</div>` : ''}
        <button class="btn genis ${l.length ? 'ikincil ' : ''}c-btn" id="cSureEkle">${t('➕ Sûre ekle').replace('➕', '➕\uFE0F')}</button></main>`;
      const b = app.querySelector('#cSureBasla'); if (b) b.onclick = startTodayMemo;
      app.querySelector('#cSureEkle').onclick = () => git('ezberEkle');
      app.querySelectorAll('[data-c-sure]').forEach(x => x.onclick = () => { memorizationChain = []; const e = (S().ezber || {})[+x.dataset.cSure]; openMemorization(+x.dataset.cSure, e && e.tam ? 'tekrar' : 'yeni'); });
    };

    // ---------------------------------------------------------- Yıldızlarım (çocuk ilerleme ekranı)
    EKRAN.cocukIlerleme = function () {
      mascotColor = C().renk || 'altin';
      const top = toplamYildiz(), c = C(), cikSay = Math.floor(top / STICKER_STEP);
      const sonraki = STICKER_STEP - top % STICKER_STEP;
      const gunler = [...Array(7)].map((_, i) => { const k = daysAgoKey(6 - i), g = new Date(k + 'T12:00:00'); return { k, ad: g.toLocaleDateString(EN ? 'en-GB' : 'tr-TR', { weekday: 'short' }), y: c.gun[k] || 0 }; });
      const adalar = ISLANDS.filter(a => !islandClosed(a.id)).map(a => { const l = DURAK.filter(d => d.ada === a.id); const b = l.filter(d => starsOf(d.id)).length; const y = l.reduce((x, d) => x + starsOf(d.id), 0); return { a, b, n: l.length, y, max: l.length * 3 }; });
      const ogrenilen = islandPassed('harf') ? LETTERS.length : LETTERS.filter((h, i) => starsOf('h' + i)).length;
      const app = document.getElementById('app');
      app.innerHTML = `${ust(t('Yıldızlarım'), false, muteButton() + parentButton())}<main class="cocuk-ekran">
        <section class="c-yildiz-kahraman">${MASKOT(110, 'don')}<div><b class="c-dev-sayi">${top}</b><span>${t('yıldız')}</span></div>
          <p>${cikSay < STICKERS.length ? t('Sonraki çıkartmaya {0} yıldız kaldı!', sonraki) : t('Bütün çıkartmaları topladın!')}</p></section>
        <div class="c-istat"><div><b>${ogrenilen}</b><small>${t('harf öğrendin')}</small></div><div><b>${DURAK.filter(d => starsOf(d.id) === 3).length}</b><small>${t('üç yıldızlı durak')}</small></div><div><b>🔥 ${S().seri.gun || 0}</b><small>${t('gün seri')}</small></div></div>
        <h2 class="baslik">${t('Adalarım')}</h2>
        ${adalar.map(x => `<article class="kart c-ada-kart" style="--ada:${x.a.renk}"><span class="c-ada-ikon">${x.a.ikon}</span><div><b>${x.a.ad}</b><div class="c-cubuk"><div style="width:${Math.round(x.b / x.n * 100)}%"></div></div><small>${t('{0}/{1} durak · {2} yıldız', x.b, x.n, x.y)}</small></div></article>`).join('')}
        <h2 class="baslik">${t('Bu hafta')}</h2>
        <div class="c-hafta">${gunler.map(g => `<div class="${g.y ? 'dolu' : ''} ${g.k === bugun() ? 'bugun' : ''}"><span>${g.y ? '★' : '·'}</span><b>${g.y || ''}</b><small>${esc(g.ad)}</small></div>`).join('')}</div>
        <h2 class="baslik">${t('Yıldızımın rengi')}</h2>
        <div class="c-renkler">${Object.entries(MASCOT_COLORS).map(([k, r]) => { const ac = top >= r[4]; return `<button class="c-renk ${C().renk === k || (!C().renk && k === 'altin') ? 'secili' : ''}" data-mrenk="${k}" ${ac ? '' : 'disabled'} aria-label="${k}">${MASKOT(44, '', k)}${ac ? '' : `<small>🔒 ${r[4]}★</small>`}</button>`; }).join('')}</div>
        <h2 class="baslik">${t('Çıkartma albümüm')}</h2>
        <div class="c-album">${STICKERS.map((e, i) => i < cikSay ? `<button class="acik" data-cik="${e}" aria-label="${t('Çıkartma {0}', i + 1)}">${e}</button>` : `<div><span>?</span><small>${(i + 1) * STICKER_STEP}★</small></div>`).join('')}</div>
        <p class="soluk ortala kucukyazi">${t('Her {0} yıldızda yeni bir çıkartma açılır.', STICKER_STEP)}</p>
      </main>`;
      app.querySelectorAll('[data-mrenk]').forEach(b => b.onclick = () => { C().renk = b.dataset.mrenk; kaydet(); Konfeti.patlat(b, 20); api.ciz(); });
      app.querySelectorAll('[data-cik]').forEach(b => b.onclick = () => {
        const d = document.createElement('div'); d.className = 'modal-arka'; d.innerHTML = `<div class="c-cik-buyuk" role="dialog">${b.dataset.cik}</div>`;
        document.body.appendChild(d); tik(true); Konfeti.patlat(d.firstChild, 30); d.onclick = () => d.remove(); setTimeout(() => d.remove(), 2200);
      });
    };

    // ---------------------------------------------------------- hoca için: harf seslerini kaydetme
    let KAYIT = null;   // { k, r }
    EKRAN.harfSesleri = function (sekme = 'harf') {
      const app = document.getElementById('app');
      const hucre = (k, arMetin, etiket) => {
        const var_ = HarfSes.var(k), kayit = KAYIT && KAYIT.k === k;
        return `<div class="ses-hucre ${var_ ? 'var' : ''} ${kayit ? 'kayitta' : ''}">${arabicSpan(arMetin)}<small>${esc(etiket)}</small>
          <div class="ses-dugmeler"><button class="ses-kaydet" data-skayit="${k}" aria-label="${t('Kaydet')}">${kayit ? '⏹' : '●'}</button>${var_ ? `<button data-hses="${k}" aria-label="${t('Dinle')}">▶</button><button data-ssil="${k}" aria-label="${t('Sil')}">🗑</button>` : ''}</div></div>`;
      };
      const izgara = sekme === 'harf' ? LETTERS.map(h => hucre('h:' + h, h, letterName(h))).join('')
        : VOWEL_LETTERS.map(h => [0, 1, 2].map(i => hucre('hr:' + h + ':' + i, h + VOWEL_MARKS[i], readSyllable(h, i))).join('')).join('');
      app.innerHTML = `${ust(t('Harf seslerini kaydet'))}<main>
        <article class="kart"><p>${t('Bir hoca ya da büyük, harflerin okunuşunu kendi sesiyle kaydeder. Çocuk modundaki “Dinle” düğmeleri ve “dinle ve bul” oyunları bu seslerle çalışır.')}</p>
          <p class="soluk kucukyazi">${t('● ile kaydı başlat, harfi bir kez açık ve doğru mahreçle oku, ⏹ ile bitir (en fazla 3 saniye). Kayıtlar yalnızca bu telefonda saklanır.')}</p></article>
        <div class="sekmeler"><button class="${sekme === 'harf' ? 'aktif' : ''}" data-ssekme="harf">${t('Harfler')} (${HarfSes.sayi('h:')}/${LETTERS.length})</button><button class="${sekme === 'hareke' ? 'aktif' : ''}" data-ssekme="hareke">${t('Harekeli heceler')} (${HarfSes.sayi('hr:')}/${VOWEL_LETTERS.length * 3})</button></div>
        <div class="ses-izgara ${sekme}">${izgara}</div></main>`;
      app.querySelectorAll('[data-ssekme]').forEach(b => b.onclick = () => api.ekranDegistir('harfSesleri', b.dataset.ssekme));
      app.querySelectorAll('[data-hses]').forEach(b => b.onclick = () => playRecorded(b.dataset.hses, b));
      app.querySelectorAll('[data-ssil]').forEach(b => b.onclick = async () => { await HarfSes.sil(b.dataset.ssil).catch(() => { }); api.ciz(); });
      app.querySelectorAll('[data-skayit]').forEach(b => b.onclick = async () => {
        const k = b.dataset.skayit;
        if (KAYIT) { const ayni = KAYIT.k === k; KAYIT.r.state !== 'inactive' && KAYIT.r.stop(); if (ayni) return; }
        if (!navigator.mediaDevices || !window.MediaRecorder) return toast(t('Bu cihazda ses kaydı desteklenmiyor.'));
        let akis; try { akis = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { return toast(t('Mikrofon izni verilmedi. Telefon ayarlarından Kur\'an Yolum için mikrofona izin ver.')); }
        const parca = []; const r = new MediaRecorder(akis); KAYIT = { k, r };
        r.ondataavailable = e => { if (e.data && e.data.size) parca.push(e.data); };
        r.onstop = async () => {
          akis.getTracks().forEach(x => x.stop()); clearTimeout(KAYIT && KAYIT.z); KAYIT = null;
          if (parca.length) { try { await HarfSes.kaydet(k, new Blob(parca, { type: r.mimeType || 'audio/webm' })); toast(t('Kaydedildi ✓')); } catch (e) { toast(t('Kaydedilemedi: ') + (e.message || e)); } }
          const ek = document.querySelector('.ses-izgara'); if (ek) api.ciz();
        };
        r.start(); KAYIT.z = setTimeout(() => r.state !== 'inactive' && r.stop(), 3000);
        api.ciz();
      });
    };

    // Yalnız yerel testte: soru üreticileri doğrudan denensin (seçeneklerde "false/undefined" var mı, doğru cevap seçenekte mi)
    if (location.hostname === 'localhost') window.__cocukY = () => Y;
    if (location.hostname === 'localhost') window.__cocukTest = { sureYukle: api.sureYukle, SR: getSurah, yoklamaBaslat: startQuiz, sorularHazirla: prepareQuestions, yoklamaSorulari: quizQuestions, DURAK, harekeSorusu: vowelQuestion, okumaSorusu: readingQuestion, isaretSorusu: signQuestion, harfSorusu: letterQuestion };
    const ui = { muteButton, parentButton, isMuted, isYoungChild, tick: tik, praise: PRAISE, letters: LETTERS, letterName,
      applySoundSettings: () => { mascotColor = C().renk || 'altin'; applySoundSettings(); } };
    return { ui, recordGame, Y: () => Y, adaKapali: islandClosed, gecildi: islandPassed, yoklamaBaslat: startQuiz, molaTest: dk => api.molaTest(dk), HarfSesSayi: () => HarfSes.sayi('h:'), DURAK, toplamYildiz, siradaki, ebeveynKilidi, MASKOT, yildiz: starsOf, D: () => D, okunus: readingOf };
  };
  window.ebeveynKilidi = ebeveynKilidi;
  window.ebeveynPin = { var: () => !!pinAl(), degistir: pinDegistir, kilitle: () => { acikKadar = 0; } };
  window.MASKOT = MASKOT;
})();
