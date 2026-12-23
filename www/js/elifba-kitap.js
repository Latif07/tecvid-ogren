/* Kur'an Yolum — Elif-Ba book path: one lesson per book page, shared by the adult Elif-Ba mode and the child journey.
   Rule texts follow the order and meaning of the Elif-Ba book pages; the examples and questions are generated here
   (own letter combinations, only letters whose reading is certain). Hoca onayı bekliyor: rule wording. */
'use strict';
const BOOK_EN = typeof DIL !== 'undefined' ? DIL === 'en' : window.DIL === 'en';
// [letter, Turkish sound, English sound]; the thin letters only, so every generated reading is certain
const BOOK_LETTERS = [['ب', 'b', 'b'], ['ت', 't', 't'], ['ث', 's', 'th'], ['ج', 'c', 'j'], ['د', 'd', 'd'], ['ذ', 'z', 'dh'], ['ز', 'z', 'z'], ['س', 's', 's'], ['ش', 'ş', 'sh'], ['ف', 'f', 'f'], ['ك', 'k', 'k'], ['ل', 'l', 'l'], ['م', 'm', 'm'], ['ن', 'n', 'n'], ['ه', 'h', 'h']];
// Thick letters (used only in the vowel pages 12–14): [letter, Turkish sound, English sound, thick]
const BOOK_THICK = [['ص', 's', 'ṣ', true], ['ط', 't', 'ṭ', true], ['ض', 'd', 'ḍ', true], ['ظ', 'z', 'ẓ', true], ['ق', 'k', 'q', true], ['خ', 'h', 'kh', true], ['غ', 'ğ', 'gh', true]];
const BOOK_JOINING = ['ب', 'ت', 'ث', 'ج', 'س', 'ش', 'ف', 'ك', 'ل', 'م', 'ن', 'ه'];   // letters that join on both sides
const BOOK_MARKS = ['َ', 'ِ', 'ُ'], BOOK_TANWIN = ['ً', 'ٍ', 'ٌ'], BOOK_SUKUN = 'ْ', BOOK_SHADDA = 'ّ', BOOK_MED = ['ا', 'ي', 'و'];
// Letters at the start of some surahs, read by their names (Turkish, English)
const BOOK_MUQATTAAT = [['الم', 'Elif Lâm Mîm', 'Alif Lām Mīm'], ['المص', 'Elif Lâm Mîm Sâd', 'Alif Lām Mīm Ṣād'], ['المر', 'Elif Lâm Mîm Râ', 'Alif Lām Mīm Rā'], ['كهيعص', 'Kâf Hâ Yâ Ayn Sâd', 'Kāf Hā Yā ʿAyn Ṣād'], ['طسم', 'Tâ Sîn Mîm', 'Ṭā Sīn Mīm'], ['طس', 'Tâ Sîn', 'Ṭā Sīn'], ['يس', 'Yâ Sîn', 'Yā Sīn'], ['حم', 'Hâ Mîm', 'Ḥā Mīm']];
// Phrases with the word Allah: the letter before the lam decides (fatha/damma: thick lam, kasra: thin lam)
const BOOK_ALLAH = [['وَٱللَّهُ', 'thick', 'vallâhu'], ['رَسُولُ ٱللَّهِ', 'thick', 'resûlullâhi'], ['مِنَ ٱللَّهِ', 'thick', 'minallâhi'], ['إِنَّ ٱللَّهَ', 'thick', 'innallâhe'], ['قُلۡ هُوَ ٱللَّهُ', 'thick', 'kul hüvallâhu'], ['بِسۡمِ ٱللَّهِ', 'thin', 'bismillâhi'], ['فِي ٱللَّهِ', 'thin', 'fillâhi'], ['بِٱللَّهِ', 'thin', 'billâhi'], ['ذِكۡرِ ٱللَّهِ', 'thin', 'zikrillâhi']];
// Prayers of the prayer (first words)
const BOOK_DUAS = [['سُبْحَانَكَ ٱللَّهُمَّ وَبِحَمْدِكَ', 'Subhâneke', 'Sübhâneke Allâhumme ve bi hamdik'], ['ٱلتَّحِيَّاتُ لِلَّهِ وَٱلصَّلَوَاتُ', 'Tahiyyât', 'Et-tahiyyâtü lillâhi ves-salevâtü'], ['ٱللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ', 'Allâhumme Salli', 'Allâhumme salli alâ Muhammed'], ['ٱللَّهُمَّ بَارِكۡ عَلَىٰ مُحَمَّدٍ', 'Allâhumme Bârik', 'Allâhumme bârik alâ Muhammed']];
const BOOK_SUN = ['ت', 'ث', 'د', 'ذ', 'ر', 'ز', 'س', 'ش', 'ص', 'ض', 'ط', 'ظ', 'ل', 'ن'], BOOK_MOON = ['ا', 'ب', 'ج', 'ح', 'خ', 'ع', 'غ', 'ف', 'ق', 'ك', 'م', 'و', 'ه', 'ي'];
// Arabic runs inside Latin text get their own right-to-left span, so the order of letters and punctuation stays correct
const bookBidi = s => String(s).replace(/<span class="kt-harf-liste">[^<]*<\/span>/g, m => m.replace('<span', '<span dir="rtl" lang="ar"')).replace(/[\u0600-\u06FF]+(?:\s[\u0600-\u06FF]+)*/g, m => `<span class="ar" lang="ar" dir="rtl">${m}</span>`);
// Letter names (Turkish from the lesson data, English here) so every letter can be shown with its reading
const BOOK_NAMES_EN = ['Alif', 'Bāʾ', 'Tāʾ', 'Thāʾ', 'Jīm', 'Ḥāʾ', 'Khāʾ', 'Dāl', 'Dhāl', 'Rāʾ', 'Zāy', 'Sīn', 'Shīn', 'Ṣād', 'Ḍād', 'Ṭāʾ', 'Ẓāʾ', 'ʿAyn', 'Ghayn', 'Fāʾ', 'Qāf', 'Kāf', 'Lām', 'Mīm', 'Nūn', 'Wāw', 'Hāʾ', 'Lām-alif', 'Yāʾ'];
const bookName = ch => { const H = (window.TC && window.TC.HARFLER) || [], i = H.findIndex(h => h[0] === ch); return i < 0 ? '' : (BOOK_EN ? BOOK_NAMES_EN[i] : H[i][1]); };
const bookChips = list => `<div class="kt-chips">${list.map(ch => `<span class="kt-chip"><span class="ar" lang="ar">${ch}</span><small>${bookName(ch)}</small></span>`).join('')}</div>`;
// extra block shown under the rule (adult and child): letter lists with their names
const bookPeltek = p => { const L = [BOOK_LETTERS.find(x => x[0] === 'ث'), BOOK_LETTERS.find(x => x[0] === 'ذ'), BOOK_THICK.find(x => x[0] === 'ظ')];
  return `<p class="kucukyazi soluk">${bookWord('Peltek harfler')}: ${bookWord('dil ucu dişlerin arasına hafifçe konur.')}</p><div class="kt-chips kt-chips3">${L.map(x => `<span class="kt-chip"><span class="ar" lang="ar">${x[0] + BOOK_MARKS[p.v]}</span><small>${bookCons(x) + bookV(x, p.v)}</small></span>`).join('')}</div>`; };
const bookExtraHTML = p => p.kind === 'vowel' ? bookPeltek(p) : p.kind === 'sun' ? `<p class="kucukyazi soluk">${bookWord('Kamerî harfler')}</p>${bookChips(BOOK_MOON)}<p class="kucukyazi soluk">${bookWord('Şemsî harfler')}</p>${bookChips(BOOK_SUN)}` : '';
const bookRnd = n => Math.floor(Math.random() * n);
const bookPick = a => a[bookRnd(a.length)];
const bookShuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = bookRnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const bookAr = (s, cls = '') => `<span class="ar ${cls}" lang="ar">${s}</span>`;
const bookCons = L => BOOK_EN ? L[2] : L[1];
const bookVowel = i => BOOK_EN ? ['a', 'i', 'u'][i] : ['e', 'i', 'u'][i];
const bookLong = i => BOOK_EN ? ['ā', 'ī', 'ū'][i] : ['â', 'î', 'û'][i];
// vowel sound of a letter: thick letters take “a / ı / u”
const bookV = (L, i) => (L[3] ? (BOOK_EN ? ['a', 'i', 'u'] : ['a', 'ı', 'u'])[i] : bookVowel(i));
const bookNasal = i => bookVowel(i) + 'n';
const BOOK_DAGGER = '\u0670';
const bookHe = () => (BOOK_EN ? 'h' : 'h');
// Tanwin word and how it is read normally / when stopping: [A+fatha][B+tanwin]; index 0 double fatha, 1 double kasra, 2 double damma
const bookStop = (A, B, k) => {
  const ar = A[0] + BOOK_MARKS[0] + B[0] + BOOK_TANWIN[k] + (k === 0 ? 'ا' : ''), head = bookCons(A) + bookVowel(0) + '-';
  return { ar, normal: head + bookCons(B) + bookNasal(k), stop: k === 0 ? head + bookCons(B) + bookLong(0) : bookCons(A) + bookVowel(0) + bookCons(B) };
};
const bookTwo = n => { const a = bookPick(BOOK_LETTERS); let b = bookPick(BOOK_LETTERS); while (b === a) b = bookPick(BOOK_LETTERS); return n === 1 ? [a] : [a, b]; };
// 3 distinct options: the correct one and distractors from the pool
const bookOptions = (correct, pool, n = 3) => bookShuffle([correct, ...bookShuffle([...new Set(pool)].filter(x => x !== correct)).slice(0, n - 1)]);
const bookWord = (key, ...a) => (typeof t === 'function' ? t(key, ...a) : key);

// ---- examples: [{ ar, read }] -------------------------------------------------
function bookExamples(p) {
  const out = [];
  if (p.kind === 'vowel') { const v = p.v, pool = BOOK_LETTERS.concat(BOOK_THICK), first = [bookPick(BOOK_THICK), ...bookShuffle(BOOK_LETTERS).slice(0, 3)]; first.forEach((L, i) => { const L2 = bookPick(pool); out.push(i < 2 ? { ar: L[0] + BOOK_MARKS[v], read: bookCons(L) + bookV(L, v) } : { ar: L[0] + BOOK_MARKS[v] + L2[0] + BOOK_MARKS[v], read: bookCons(L) + bookV(L, v) + '-' + bookCons(L2) + bookV(L2, v) }); }); }
  else if (p.kind === 'med') { for (let k = 0; k < 4; k++) { const v = p.v >= 0 ? p.v : k % 3, L = bookPick(BOOK_LETTERS); out.push({ ar: L[0] + BOOK_MARKS[v] + BOOK_MED[v], read: bookCons(L) + bookLong(v) }); } }
  else if (p.kind === 'sukun') { for (let k = 0; k < 4; k++) { const v = k % 3, [A, B] = bookTwo(2); out.push({ ar: A[0] + BOOK_MARKS[v] + B[0] + BOOK_SUKUN, read: bookCons(A) + bookVowel(v) + bookCons(B) }); } }
  else if (p.kind === 'shadda') { for (let k = 0; k < 4; k++) { const v = k % 3, w = bookRnd(3), [A, B] = bookTwo(2); out.push({ ar: A[0] + BOOK_MARKS[v] + B[0] + BOOK_SHADDA + BOOK_MARKS[w], read: bookCons(A) + bookVowel(v) + bookCons(B) + '-' + bookCons(B) + bookVowel(w) }); } }
  else if (p.kind === 'tanwin') { bookShuffle(BOOK_LETTERS).slice(0, 4).forEach(L => out.push({ ar: L[0] + BOOK_TANWIN[p.v] + (p.v === 0 ? 'ا' : ''), read: bookCons(L) + bookNasal(p.v) })); }
  else if (p.kind === 'he') { for (let k = 0; k < 4; k++) { const v = k % 3, [A, B] = bookTwo(2), heMark = v === 1 ? BOOK_MARKS[1] : BOOK_MARKS[2], long = BOOK_EN ? ['ū', 'ī'] : ['û', 'î'], sh = BOOK_EN ? ['u', 'i'] : ['u', 'i'], hi = v === 1 ? 1 : 0;
      out.push(k < 2 ? { ar: A[0] + BOOK_MARKS[v] + 'ه' + heMark, read: bookCons(A) + bookVowel(v) + bookHe() + long[hi] } : { ar: A[0] + BOOK_MARKS[v] + B[0] + BOOK_SUKUN + 'ه' + heMark, read: bookCons(A) + bookVowel(v) + bookCons(B) + bookHe() + sh[hi] }); } }
  else if (p.kind === 'hidden') { bookShuffle(BOOK_LETTERS).slice(0, 4).forEach(L => out.push({ ar: L[0] + BOOK_DAGGER, read: bookCons(L) + bookLong(0) })); }
  else if (p.kind === 'silent') { for (let k = 0; k < 3; k++) { const [A, B] = bookTwo(2); out.push({ ar: A[0] + BOOK_MARKS[0] + B[0] + BOOK_MARKS[2] + 'وا', read: bookCons(A) + bookVowel(0) + '-' + bookCons(B) + bookLong(2) }); } }
  else if (p.kind === 'sun') { const L = bookShuffle(BOOK_LETTERS); const moon = L.filter(x => BOOK_MOON.includes(x[0])).slice(0, 2), sun = L.filter(x => BOOK_SUN.includes(x[0])).slice(0, 2);
    moon.forEach(x => out.push({ ar: 'اَلْ' + x[0] + BOOK_MARKS[0], read: 'el-' + bookCons(x) + bookVowel(0) })); sun.forEach(x => out.push({ ar: 'اَل' + x[0] + BOOK_SHADDA + BOOK_MARKS[0], read: 'e' + bookCons(x) + '-' + bookCons(x) + bookVowel(0) })); }
  else if (p.kind === 'names') { bookShuffle(BOOK_MUQATTAAT).slice(0, 4).forEach(m => out.push({ ar: m[0], read: BOOK_EN ? m[2] : m[1] })); }
  else if (p.kind === 'allah') { bookShuffle(BOOK_ALLAH).slice(0, 4).forEach(a => out.push({ ar: a[0], read: a[2], note: bookWord(a[1] === 'thick' ? 'kalın lam' : 'ince lam') })); }
  else if (p.kind === 'stop') { for (let k = 0; k < 3; k++) { const [A, B] = bookTwo(2), x = bookStop(A, B, k); out.push({ ar: x.ar, read: x.normal + ' → ' + x.stop }); } }
  else if (p.kind === 'dua') { BOOK_DUAS.forEach(d => out.push({ ar: d[0], read: d[2], note: d[1] })); }
  else if (p.kind === 'forms') { bookShuffle(BOOK_LETTERS.filter(L => BOOK_JOINING.includes(L[0]))).slice(0, 3).forEach(L => out.push({ ar: L[0], name: bookName(L[0]), forms: [['alone', L[0]], ['start', L[0] + 'ـ'], ['middle', 'ـ' + L[0] + 'ـ'], ['end', 'ـ' + L[0]]] })); }
  return out;
}

// ---- rule questions written by hand (each: question, options, answer) ---------------------------
function bookRuleQuestions(p) {
  const t = bookWord, Q = (q, ok, ...bad) => ({ q: t(q), ok: t(ok), bad: bad.map(x => t(x)) });
  return {
    p12: [...(BOOK_EN ? [] : [Q('Kalın harflerde üstün hangi sesi verir?', '“a”', '“e”', '“u”')]), Q('Üstün harfin neresine gelir?', 'Üstüne', 'Altına', 'Yanına'), Q('Üstün harfi hangi sesle okutur?', '“e” veya “a”', '“i” veya “ı”', '“u”')],
    p13: [...(BOOK_EN ? [] : [Q('Kalın harflerde esre hangi sesi verir?', '“ı”', '“i”', '“a”')]), Q('Esre harfin neresine gelir?', 'Altına', 'Üstüne', 'Yanına'), Q('Esre harfi hangi sesle okutur?', '“i” veya “ı”', '“e” veya “a”', '“u”')],
    p14: [Q('Ötre harfin neresine gelir?', 'Üstüne', 'Altına', 'Yanına'), Q('Ötre harfi hangi sesle okutur?', '“u”', '“e” veya “a”', '“i” veya “ı”')],
    p15: [Q('Harfler kelimenin hangi yerlerinde şekil değiştirir?', 'Başında, ortasında ve sonunda', 'Hiçbir yerinde', 'Yalnız başında'), Q('Harfin harekesi şekil değişince ne olur?', 'Aynı kalır', 'Silinir', 'Başka harekeye döner')],
    p16: [Q('Harekesiz elif okunur mu?', 'Okunmaz, önceki harfi uzatır', 'Okunur, “e” der', 'Okunur, “u” der'), Q('Elif, üstünlü harfi nasıl okutur?', '“â” diye uzun', '“e” diye kısa', '“i” diye')],
    p17: [Q('Harekesiz ye okunur mu?', 'Okunmaz, önceki harfi uzatır', 'Okunur, “e” der', 'Okunur, “u” der'), Q('Ye, esreli harfi nasıl okutur?', '“î” diye uzun', '“â” diye uzun', '“û” diye uzun')],
    p18: [Q('Harekesiz vav okunur mu?', 'Okunmaz, önceki harfi uzatır', 'Okunur, “e” der', 'Okunur, “i” der'), Q('Vav, ötreli harfi nasıl okutur?', '“û” diye uzun', '“â” diye uzun', '“î” diye uzun')],
    p19: [Q('Üstünden sonra hangisi gelirse harf uzar?', 'Elif', 'Ye', 'Vav'), Q('Esreden sonra hangisi gelirse harf uzar?', 'Ye', 'Elif', 'Vav'), Q('Ötreden sonra hangisi gelirse harf uzar?', 'Vav', 'Elif', 'Ye')],
    p20: [Q('Cezm harfin neresine gelir?', 'Üstüne', 'Altına', 'Yanına'), Q('Cezmli harf ne yapar?', 'Önceki harfe bağlanır, tutturur', 'İki kere okunur', 'Ses çıkarmadan uzar')],
    p21: [Q('Şedde harfin neresine gelir?', 'Üstüne', 'Altına', 'Yanına'), Q('Şeddeli harf kaç kere okunur?', 'İki kere', 'Bir kere', 'Hiç okunmaz')],
    p22: [Q('Tenvin ne demektir?', 'Nunlama', 'Uzatma', 'Tutturma'), Q('Tenvin kelimenin neresinde bulunur?', 'Sonunda', 'Başında', 'Ortasında'), Q('İki üstün harfi nasıl okutur?', '“en” veya “an”', '“in”', '“un”')],
    p23: [Q('İki esre harfi nasıl okutur?', '“in”', '“en” veya “an”', '“un”'), Q('İki esre harfin neresine gelir?', 'Altına', 'Üstüne', 'Yanına')],
    p25: [Q('Harekeli bir harften sonra gelen he nasıl okunur?', 'Uzatılarak okunur', 'Uzatılmadan okunur', 'Hiç okunmaz'), Q('Harekesiz veya cezimli bir harften sonra gelen he nasıl okunur?', 'Uzatılmadan okunur', 'Uzatılarak okunur', 'Hiç okunmaz')],
    p25b: [Q('Gizli med işareti harfi nasıl okutur?', '“â” veya “î” diye uzun', 'Kısa', 'Hiç okutmaz'), Q('Gizli med işareti harfin neresine gelir?', 'Üstüne veya altına', 'Yalnız yanına', 'Yalnız altına')],
    p26: [Q('Kelime sonundaki vav harekesiz veya cezimliyse, vav’dan sonra gelen elif ne olur?', 'Okunmaz', 'Uzatılarak okunur', 'İki kere okunur'), Q('Kelime sonundaki vav harekesizse sonraki elif okunur mu?', 'Okunmaz', 'Okunur', 'Yalnız durunca okunur')],
    p26b: [Q('Bazı kelimelerde vav veya ye ne yapar?', 'Önceki harfi bir elif miktarı uzatır', 'Önceki harfi iki defa okutur', 'Hiçbir şey yapmaz'), Q('Bir elif miktarı ne demektir?', '“Elif” diyecek kadar zaman', 'İki saniye', 'Bir harf yazma süresi'), Q('Vav veya ye böyle uzatırken harf nasıl okunur?', 'Elif gibi uzatarak', 'Kısa kesilerek', 'Hiç okunmadan'), Q('Elif gibi uzatan harf hangisidir?', 'Vav veya ye', 'Yalnız he', 'Yalnız lam'), Q('Uzatma süresi ne kadardır?', 'Bir elif miktarı', 'Yarım elif miktarı', 'Beş elif miktarı'), Q('Vav ve ye bu durumda önceki harfin sesini ne yapar?', 'Uzatır', 'Kısaltır', 'Siler')],
    p26c: [Q('Harfin altında “مد” yazıyorsa harf nasıl okunur?', 'Bir elif miktarı uzatılarak', 'Uzatılmadan', 'Hiç okunmaz'), Q('Harfin altında “قصر” yazıyorsa harf nasıl okunur?', 'Uzatılmadan', 'Bir elif miktarı uzatılarak', 'İki defa'), Q('“مد” işareti ne anlama gelir?', 'Uzat', 'Kısalt', 'Dur'), Q('“قصر” işareti ne anlama gelir?', 'Uzatma, kısa oku', 'Uzat', 'Dur'), Q('Hangi işaret harfi uzatarak okutur?', 'مد', 'قصر', 'Hiçbiri'), Q('Hangi işaret harfi uzatmadan okutur?', 'قصر', 'مد', 'Hiçbiri')],
    p27: [Q('Şemsî harflerde “lam” nasıl olur?', 'Okunmaz, harf şeddeli okunur', 'Okunur', 'Uzatılarak okunur'), Q('Kamerî harflerde “lam” nasıl olur?', 'Okunur', 'Okunmaz', 'İki kere okunur')],
    p28: [Q('Med (fazla uzatma) işareti olan harf nasıl okunur?', 'Bir elif miktarından fazla uzatılır', 'Bir elif miktarı uzatılır', 'Kısa okunur'), Q('Bir elif miktarı ne demektir?', '“Elif” diyecek kadar zaman', 'İki saniye', 'Bir harf yazma süresi'), Q('Fazla uzatma işareti harfin neresindedir?', 'Üstünde', 'Altında', 'Yanında'), Q('Fazla uzatılan harf için hangisi doğrudur?', 'Elif miktarından fazla uzatılır', 'Tam bir elif miktarı uzatılır', 'Hiç uzatılmaz')],
    p28b: [Q('Kur’ân’da kaç sûrenin başında bazı harfler bulunur?', '29', '14', '114'), Q('Bu harfler nasıl okunur?', 'İsimleriyle ve uzatma işaretleriyle', 'Harekeleriyle', 'Hiç okunmaz')],
    p29: [Q('Allah kelimesinden önce üstün veya ötre varsa “lam” nasıl okunur?', 'Kalın', 'İnce', 'Okunmaz'), Q('Allah kelimesinden önce esre varsa “lam” nasıl okunur?', 'İnce', 'Kalın', 'Okunmaz')],
    p30: [Q('Âyet sonunda durulunca son harf nasıl okunur?', 'Cezimle', 'Uzatılarak', 'İki kere'), Q('İki üstünlü kelimenin sonunda durulunca ne okunur?', '“â” diye uzatılır', '“en” okunur', 'Hiç okunmaz'), Q('İki esre veya iki ötreyle biten kelimede durulunca ne olur?', 'Cezim varmış gibi okunur', '“in” veya “un” okunur', 'Uzatılır'), Q('Yuvarlak te (ة) kelime sonunda durulunca nasıl okunur?', 'Cezimli he (ه) gibi', 'Te (ت) olarak', 'Uzatılarak')],
    p31: [Q('Subhâneke duasında parantez içindeki bölüm ne zaman okunur?', 'Yalnız cenaze namazında', 'Her namazda', 'Hiçbir zaman'), Q('Hangisi namaz duasıdır?', 'Tahiyyât', 'Besmele', 'Yasin')],
    p24: [Q('İki ötre harfi nasıl okutur?', '“un”', '“en” veya “an”', '“in”'), Q('İki ötre harfin neresine gelir?', 'Üstüne', 'Altına', 'Yanına')],
  }[p.id] || [];
}

// ---- generated questions, same shape the child engine and the adult quiz both use ----------------
function bookQuestions(p, count = 6) {
  const t = bookWord, q = [], Q = o => q.push(Object.assign({ tip: 'sec' }, o));
  const readQ = (item, readings) => Q({ soru: t('Bu nasıl okunur?'), goster: bookAr(item.ar, 'dev'), dogru: item.read, secenek: bookOptions(item.read, readings) });
  const findQ = (item, arabics, text) => Q({ soru: text || t('“{0}” hangisi?', item.read), dogru: item.ar, secenek: bookOptions(item.ar, arabics), arSec: true });
  const ruleQs = bookRuleQuestions(p).map(r => ({ tip: 'sec', soru: r.q, dogru: r.ok, secenek: bookShuffle([r.ok, ...r.bad]), kural: true }));
  if (p.kind === 'vowel') {
    const pool = BOOK_LETTERS.concat(BOOK_THICK), pickL = k => (k === 0 ? bookPick(BOOK_THICK) : bookPick(pool));
    for (let k = 0; k < 2; k++) { const L = pickL(k), item = { ar: L[0] + BOOK_MARKS[p.v], read: bookCons(L) + bookV(L, p.v) }; readQ(item, [0, 1, 2].map(i => bookCons(L) + bookV(L, i))); }
    for (let k = 0; k < 2; k++) { const L = pickL(k), item = { ar: L[0] + BOOK_MARKS[p.v], read: bookCons(L) + bookV(L, p.v) }; findQ(item, [0, 1, 2].map(i => L[0] + BOOK_MARKS[i])); }
    { const L = bookPick(pool); Q({ soru: t('Hangisinde {0} var?', p.title()), dogru: L[0] + BOOK_MARKS[p.v], secenek: bookOptions(L[0] + BOOK_MARKS[p.v], [0, 1, 2].map(i => L[0] + BOOK_MARKS[i])), arSec: true }); }
  } else if (p.kind === 'forms') {
    const LL = bookShuffle(BOOK_LETTERS.filter(L => BOOK_JOINING.includes(L[0])));
    const places = [['start', t('Başta')], ['middle', t('Ortada')], ['end', t('Sonda')]];
    for (let k = 0; k < 3; k++) { const L = LL[k], [key, ad] = places[k], form = key === 'start' ? L[0] + 'ـ' : key === 'middle' ? 'ـ' + L[0] + 'ـ' : 'ـ' + L[0]; Q({ soru: t('Bu harf kelimenin neresinde yazılmış?'), goster: bookAr(form, 'dev'), dogru: ad, secenek: places.map(x => x[1]) }); }
    for (let k = 3; k < 5; k++) { const L = LL[k], form = 'ـ' + L[0] + 'ـ'; Q({ soru: t('Bu şekil hangi harfin?'), goster: bookAr(form, 'dev'), dogru: L[0], secenek: bookOptions(L[0], LL.slice(0, 5).map(x => x[0])), arSec: true }); }
  } else if (p.kind === 'med') {
    const mk = () => { const v = p.v >= 0 ? p.v : bookRnd(3), L = bookPick(BOOK_LETTERS); return { v, L, long: { ar: L[0] + BOOK_MARKS[v] + BOOK_MED[v], read: bookCons(L) + bookLong(v) }, short: { ar: L[0] + BOOK_MARKS[v], read: bookCons(L) + bookVowel(v) } }; };
    for (let k = 0; k < 2; k++) { const m = mk(); readQ(m.long, [m.long.read, m.short.read, bookCons(m.L) + bookLong((m.v + 1) % 3)]); }
    for (let k = 0; k < 2; k++) { const m = mk(); findQ(m.long, [m.long.ar, m.short.ar, m.L[0] + BOOK_MARKS[(m.v + 1) % 3] + BOOK_MED[(m.v + 1) % 3]]); }
    { const m = mk(); Q({ soru: t('Hangisi uzatılarak okunur?'), dogru: m.long.ar, secenek: bookShuffle([m.long.ar, m.short.ar]), arSec: true }); }
  } else if (p.kind === 'sukun') {
    for (let k = 0; k < 2; k++) { const v = bookRnd(3), [A, B] = bookTwo(2), it = { ar: A[0] + BOOK_MARKS[v] + B[0] + BOOK_SUKUN, read: bookCons(A) + bookVowel(v) + bookCons(B) }; readQ(it, [it.read, bookCons(A) + bookVowel(v) + '-' + bookCons(B) + bookVowel(v), bookCons(A) + bookVowel((v + 1) % 3) + bookCons(B)]); }
    for (let k = 0; k < 2; k++) { const v = bookRnd(3), [A, B] = bookTwo(2), it = { ar: A[0] + BOOK_MARKS[v] + B[0] + BOOK_SUKUN, read: bookCons(A) + bookVowel(v) + bookCons(B) }; findQ(it, [it.ar, A[0] + BOOK_MARKS[v] + B[0] + BOOK_MARKS[v], A[0] + BOOK_MARKS[(v + 1) % 3] + B[0] + BOOK_SUKUN]); }
    { const v = bookRnd(3), [A, B] = bookTwo(2); Q({ soru: t('Hangisinde cezm var?'), dogru: A[0] + BOOK_MARKS[v] + B[0] + BOOK_SUKUN, secenek: bookShuffle([A[0] + BOOK_MARKS[v] + B[0] + BOOK_SUKUN, A[0] + BOOK_MARKS[v] + B[0] + BOOK_MARKS[v]]), arSec: true }); }
  } else if (p.kind === 'shadda') {
    for (let k = 0; k < 2; k++) { const v = bookRnd(3), w = bookRnd(3), [A, B] = bookTwo(2), it = { ar: A[0] + BOOK_MARKS[v] + B[0] + BOOK_SHADDA + BOOK_MARKS[w], read: bookCons(A) + bookVowel(v) + bookCons(B) + '-' + bookCons(B) + bookVowel(w) }; readQ(it, [it.read, bookCons(A) + bookVowel(v) + '-' + bookCons(B) + bookVowel(w), bookCons(A) + bookVowel(v) + bookCons(B), bookCons(A) + bookVowel(v) + bookCons(B) + '-' + bookCons(B) + bookVowel((w + 1) % 3)]); }
    for (let k = 0; k < 2; k++) { const v = bookRnd(3), w = bookRnd(3), [A, B] = bookTwo(2), it = { ar: A[0] + BOOK_MARKS[v] + B[0] + BOOK_SHADDA + BOOK_MARKS[w], read: bookCons(A) + bookVowel(v) + bookCons(B) + '-' + bookCons(B) + bookVowel(w) }; findQ(it, [it.ar, A[0] + BOOK_MARKS[v] + B[0] + BOOK_MARKS[w], A[0] + BOOK_MARKS[v] + B[0] + BOOK_SHADDA + BOOK_MARKS[(w + 1) % 3]]); }
    { const v = bookRnd(3), w = bookRnd(3), [A, B] = bookTwo(2); Q({ soru: t('Hangisinde şedde var?'), dogru: A[0] + BOOK_MARKS[v] + B[0] + BOOK_SHADDA + BOOK_MARKS[w], secenek: bookShuffle([A[0] + BOOK_MARKS[v] + B[0] + BOOK_SHADDA + BOOK_MARKS[w], A[0] + BOOK_MARKS[v] + B[0] + BOOK_MARKS[w]]), arSec: true }); }
  } else if (p.kind === 'tanwin') {
    const mk = () => { const L = bookPick(BOOK_LETTERS); return { L, it: { ar: L[0] + BOOK_TANWIN[p.v] + (p.v === 0 ? 'ا' : ''), read: bookCons(L) + bookNasal(p.v) } }; };
    for (let k = 0; k < 2; k++) { const m = mk(); readQ(m.it, [0, 1, 2].map(i => bookCons(m.L) + bookNasal(i))); }
    for (let k = 0; k < 2; k++) { const m = mk(); findQ(m.it, [0, 1, 2].map(i => m.L[0] + BOOK_TANWIN[i] + (i === 0 ? 'ا' : ''))); }
    { const m = mk(); Q({ soru: t('Hangisinde tenvin var?'), dogru: m.it.ar, secenek: bookShuffle([m.it.ar, m.L[0] + BOOK_MARKS[p.v]]), arSec: true }); }
  }
  if (p.kind === 'he') {
    const mk = long => { const v = bookRnd(3), [A, B] = bookTwo(2), heMark = v === 1 ? BOOK_MARKS[1] : BOOK_MARKS[2], hi = v === 1 ? 1 : 0; return long ? { v, A, ar: A[0] + BOOK_MARKS[v] + 'ه' + heMark, read: bookCons(A) + bookVowel(v) + bookHe() + (BOOK_EN ? ['ū', 'ī'][hi] : ['û', 'î'][hi]), short: bookCons(A) + bookVowel(v) + bookHe() + ['u', 'i'][hi] } : { v, A, ar: A[0] + BOOK_MARKS[v] + B[0] + BOOK_SUKUN + 'ه' + heMark, read: bookCons(A) + bookVowel(v) + bookCons(B) + bookHe() + ['u', 'i'][hi], long: bookCons(A) + bookVowel(v) + bookCons(B) + bookHe() + (BOOK_EN ? ['ū', 'ī'][hi] : ['û', 'î'][hi]) }; };
    for (let k = 0; k < 2; k++) { const m = mk(true); readQ(m, [m.read, m.short]); }
    for (let k = 0; k < 2; k++) { const m = mk(false); readQ(m, [m.read, m.long]); }
    { const m = mk(true); Q({ soru: t('Sondaki he uzatılır mı?'), goster: bookAr(m.ar, 'dev'), dogru: t('Uzatılır'), secenek: [t('Uzatılır'), t('Uzatılmaz')] }); }
    { const m = mk(false); Q({ soru: t('Sondaki he uzatılır mı?'), goster: bookAr(m.ar, 'dev'), dogru: t('Uzatılmaz'), secenek: [t('Uzatılır'), t('Uzatılmaz')] }); }
  } else if (p.kind === 'hidden') {
    for (let k = 0; k < 3; k++) { const L = bookPick(BOOK_LETTERS); Q({ soru: t('Hangisinde gizli med var?'), dogru: L[0] + BOOK_DAGGER, secenek: bookOptions(L[0] + BOOK_DAGGER, [L[0] + BOOK_DAGGER, L[0] + BOOK_MARKS[0], L[0] + BOOK_MARKS[1]]), arSec: true }); }
    for (let k = 0; k < 2; k++) { const L = bookPick(BOOK_LETTERS), it = { ar: L[0] + BOOK_DAGGER, read: bookCons(L) + bookLong(0) }; readQ(it, [it.read, bookCons(L) + bookVowel(0), bookCons(L) + bookVowel(1)]); }
  } else if (p.kind === 'silent') {
    for (let k = 0; k < 2; k++) { const [A, B] = bookTwo(2), ar = A[0] + BOOK_MARKS[0] + B[0] + BOOK_MARKS[2] + 'وا'; Q({ soru: t('Sondaki elif okunur mu?'), goster: bookAr(ar, 'dev'), dogru: t('Okunmaz'), secenek: bookShuffle([t('Okunmaz'), t('Okunur')]) }); }
    for (let k = 0; k < 2; k++) { const [A, B] = bookTwo(2), it = { ar: A[0] + BOOK_MARKS[0] + B[0] + BOOK_MARKS[2] + 'وا', read: bookCons(A) + bookVowel(0) + '-' + bookCons(B) + bookLong(2) }; readQ(it, [it.read, it.read + '-' + bookLong(0), bookCons(A) + bookVowel(0) + '-' + bookCons(B) + bookVowel(2) + '-' + bookCons(B)]); }
  } else if (p.kind === 'sun') {
    for (let k = 0; k < 4; k++) { const sun = k % 2 === 0, L = bookPick(sun ? BOOK_SUN : BOOK_MOON); Q({ soru: t('Bu harf şemsî mi, kamerî mi?'), goster: bookAr(L, 'dev'), dogru: sun ? t('Şemsî') : t('Kamerî'), secenek: [t('Şemsî'), t('Kamerî')] }); }
    for (let k = 0; k < 2; k++) { const sun = k === 0, L = bookPick(BOOK_LETTERS.filter(x => (sun ? BOOK_SUN : BOOK_MOON).includes(x[0]))), ar = sun ? 'اَل' + L[0] + BOOK_SHADDA + BOOK_MARKS[0] : 'اَلْ' + L[0] + BOOK_MARKS[0], it = { ar, read: sun ? 'e' + bookCons(L) + '-' + bookCons(L) + bookVowel(0) : 'el-' + bookCons(L) + bookVowel(0) }; readQ(it, [it.read, sun ? 'el-' + bookCons(L) + bookVowel(0) : 'e' + bookCons(L) + '-' + bookCons(L) + bookVowel(0), 'el-' + bookCons(L) + '-' + bookCons(L) + bookVowel(0)]); }
  } else if (p.kind === 'names') {
    for (let k = 0; k < 4; k++) { const m = bookShuffle(BOOK_MUQATTAAT)[0], list = BOOK_MUQATTAAT.map(x => BOOK_EN ? x[2] : x[1]); readQ({ ar: m[0], read: BOOK_EN ? m[2] : m[1] }, list); }
  } else if (p.kind === 'allah') {
    for (let k = 0; k < 4; k++) { const a = bookPick(BOOK_ALLAH); Q({ soru: t('Allah lafzındaki lam nasıl okunur?'), goster: bookAr(a[0], 'dev'), dogru: a[1] === 'thick' ? t('Kalın') : t('İnce'), secenek: [t('Kalın'), t('İnce')] }); }
  } else if (p.kind === 'stop') {
    for (let k = 0; k < 3; k++) { const [A, B] = bookTwo(2), x = bookStop(A, B, k); readQ({ ar: x.ar, read: x.stop }, [x.stop, x.normal, bookCons(A) + bookVowel(0) + '-' + bookCons(B) + bookLong(k)]); q[q.length - 1].soru = t('Durunca nasıl okunur?'); }
    for (let k = 0; k < 2; k++) { const [A, B] = bookTwo(2), x = bookStop(A, B, 0); Q({ soru: t('Durunca “en/an” okunur mu?'), goster: bookAr(x.ar, 'dev'), dogru: t('Okunmaz, “â” diye uzatılır'), secenek: bookShuffle([t('Okunmaz, “â” diye uzatılır'), t('Okunur')]) }); }
  } else if (p.kind === 'dua') {
    for (let k = 0; k < 4; k++) { const d = BOOK_DUAS[k]; Q({ soru: t('Bu hangi dua?'), goster: bookAr(d[0], 'orta'), dogru: d[1], secenek: bookOptions(d[1], BOOK_DUAS.map(x => x[1])) }); }
  } else if (p.kind === 'bigmed') {
    for (let k = 0; k < 2; k++) { const L = bookPick(BOOK_LETTERS); Q({ soru: t('Hangisinde fazla uzatma işareti var?'), dogru: L[0] + 'ٓ', secenek: bookOptions(L[0] + 'ٓ', [L[0] + 'ٓ', L[0] + BOOK_MARKS[0], L[0] + BOOK_MARKS[1]]), arSec: true }); }
  }
  // 4 generated questions, then the rule questions, topped up with generated ones up to `count`
  const gen = q.slice(), out = bookShuffle(gen).slice(0, Math.max(0, count - ruleQs.length)).concat(ruleQs);
  return bookShuffle(out).slice(0, count).map(x => Object.assign({}, x, { soru: bookBidi(x.soru), ipucu: p.simple() }));
}

// ---- the pages (book order). Pages 25–31 follow in the next step. -----------------------------------
const BOOK_PAGES = [
  { id: 'p12', page: 12, group: 'marks', kind: 'vowel', v: 0, icon: 'بَ', title: () => bookWord('Üstün'), rule: () => bookWord('Üstün, harfin <b>üstüne</b> gelen küçük eğik çizgidir. Harfi <b>“e”</b> veya <b>“a”</b> sesiyle okutur. İnce harflerde “e”, kalın harflerde “a” olur.') },
  { id: 'p13', page: 13, group: 'marks', kind: 'vowel', v: 1, icon: 'بِ', title: () => bookWord('Esre'), rule: () => bookWord('Esre, harfin <b>altına</b> gelen küçük eğik çizgidir. Harfi <b>“i”</b> veya <b>“ı”</b> sesiyle okutur. İnce harflerde “i”, kalın harflerde “ı” olur.') },
  { id: 'p14', page: 14, group: 'marks', kind: 'vowel', v: 2, icon: 'بُ', title: () => bookWord('Ötre'), rule: () => bookWord('Ötre, harfin <b>üstüne</b> gelen küçük bir vav gibidir. Harfi <b>“u”</b> sesiyle okutur.') },
  { id: 'p15', page: 15, group: 'marks', kind: 'forms', icon: 'بـ', title: () => bookWord('Harflerin bitişik yazılışı'), rule: () => bookWord('Harfler kelimenin <b>başında, ortasında ve sonunda</b> yazılırken şekil değiştirir. Harekeleri ise hep aynı kalır.') },
  { id: 'p16', page: 16, group: 'med', kind: 'med', v: 0, icon: 'بَا', title: () => bookWord('Elif (ا)'), rule: () => bookWord('Elif harekesiz olursa <b>okunmaz</b>. Kendisinden önce gelen üstünlü harfi <b>“â”</b> sesiyle uzun okutur.') },
  { id: 'p17', page: 17, group: 'med', kind: 'med', v: 1, icon: 'بِي', title: () => bookWord('Ye (ي)'), rule: () => bookWord('Ye harekesiz olursa <b>okunmaz</b>. Kendisinden önce gelen esreli harfi <b>“î”</b> sesiyle uzun okutur.') },
  { id: 'p18', page: 18, group: 'med', kind: 'med', v: 2, icon: 'بُو', title: () => bookWord('Vav (و)'), rule: () => bookWord('Vav harekesiz olursa <b>okunmaz</b>. Kendisinden önce gelen ötreli harfi <b>“û”</b> sesiyle uzun okutur.') },
  { id: 'p19', page: 19, group: 'med', kind: 'med', v: -1, icon: 'بَا بِي بُو', title: () => bookWord('Uzatma harfleri: karışık'), rule: () => bookWord('Üstünden sonra <b>elif</b>, esreden sonra <b>ye</b>, ötreden sonra <b>vav</b> gelirse harf uzatılır. Hepsini karıştırarak çalışalım.') },
  { id: 'p20', page: 20, group: 'signs', kind: 'sukun', icon: 'بَتْ', title: () => bookWord('Cezm (tutar)'), rule: () => bookWord('Cezm, harfin <b>üstüne</b> gelir. Kendisinden önceki harfi, üzerinde bulunduğu harfe <b>bağlar</b>, yani tutturur: cezmli harf kendi başına ses vermez.') },
  { id: 'p21', page: 21, group: 'signs', kind: 'shadda', icon: 'بَّ', title: () => bookWord('Şedde'), rule: () => bookWord('Şedde, harfin <b>üstüne</b> gelir. Kendisinden önceki harfi, üzerinde bulunduğu harfe bağlar ve onu <b>iki defa</b> okutur: iki harf birleştirilmiş gibi okunur.') },
  { id: 'p22', page: 22, group: 'tanwin', kind: 'tanwin', v: 0, icon: 'بً', title: () => bookWord('Tenvin: iki üstün'), rule: () => bookWord('Tenvin “nunlama” demektir. Kelimelerin <b>sonunda</b> bulunan iki üstün, iki esre ve iki ötreye tenvin denir. İki üstün harfi <b>“en”</b> veya <b>“an”</b> sesiyle okutur.') },
  { id: 'p23', page: 23, group: 'tanwin', kind: 'tanwin', v: 1, icon: 'بٍ', title: () => bookWord('Tenvin: iki esre'), rule: () => bookWord('İki esre harfi <b>“in”</b> sesiyle okutur. Harfin altına gelir.') },
  { id: 'p24', page: 24, group: 'tanwin', kind: 'tanwin', v: 2, icon: 'بٌ', title: () => bookWord('Tenvin: iki ötre'), rule: () => bookWord('İki ötre harfi <b>“un”</b> sesiyle okutur. Harfin üstüne gelir.') },
  { id: 'p25', page: 25, group: 'end', kind: 'he', icon: 'لَهُ', title: () => bookWord('Kelime sonundaki he (ه)'), rule: () => bookWord('Kelime sonunda <b>zamir olan he</b> (ه), harekeli bir harften sonra gelirse <b>uzatılarak</b>; harekesiz veya cezimli bir harften sonra gelirse <b>uzatılmadan</b> okunur. Sonraki harfin durumu da okunuşu etkiler. He kelimenin aslındansa zamir gibi uzatılmaz.') },
  { id: 'p25b', page: 25, group: 'end', kind: 'hidden', icon: 'هٰ', title: () => bookWord('Gizli medler'), rule: () => bookWord('Gizli med işareti harfin <b>üstüne veya altına</b> gelir. Harfi <b>“â”</b> veya <b>“î”</b> diye uzun okutur.') },
  { id: 'p26', page: 26, group: 'silent', kind: 'silent', icon: 'وا', title: () => bookWord('Yazıldığı hâlde okunmayan harfler'), rule: () => bookWord('Bir kelimenin sonundaki vav (و) harekesiz veya cezimli ise, vav’dan sonra gelen <b>elif okunmaz</b>.') },
  { id: 'p26b', page: 26, group: 'silent', kind: 'rules', icon: 'ى', title: () => bookWord('Elif gibi uzatan vav ve ye'), rule: () => bookWord('Bazı kelimelerde vav (و) veya ye (ي), kendisinden önceki harfi <b>bir elif miktarı</b> uzatır. Bir elif miktarı, “elif” diyecek kadar olan zamandır.') },
  { id: 'p26c', page: 26, group: 'silent', kind: 'rules', icon: 'مد', title: () => bookWord('Uzatma ve kısaltma işaretleri'), rule: () => bookWord('Harfin altında <b>“med” (مد)</b> işareti varsa harf bir elif miktarı <b>uzatılarak</b>, <b>“kasr” (قصر)</b> işareti varsa <b>uzatılmadan</b> okunur.') },
  { id: 'p27', page: 27, group: 'lam', kind: 'sun', icon: 'ال', title: () => bookWord('Şemsî ve kamerî harfler'), rule: () => bookWord('<b>Kamerî harflerde</b> “elif-lâm”daki “lam” okunur. <b>Şemsî harflerde</b> “lam” okunmaz, sonraki harf şeddeli okunur.') },
  { id: 'p28', page: 28, group: 'silent', kind: 'bigmed', icon: 'آ', title: () => bookWord('Med (fazla uzatma) işareti'), rule: () => bookWord('Üzerinde med (fazla uzatma) işareti bulunan harf, bir elif miktarından <b>fazla uzatılarak</b> okunur.') },
  { id: 'p28b', page: 28, group: 'special', kind: 'names', icon: 'الم', title: () => bookWord('Adı ile okunan harfler'), rule: () => bookWord('Kur’ân-ı Kerîm’de 29 sûrenin başında bazı harfler bulunur. Bu harfler harekeleriyle değil, <b>isimleriyle</b> ve uzatma işaretleriyle okunur.') },
  { id: 'p29', page: 29, group: 'lam', kind: 'allah', icon: 'الله', title: () => bookWord('Allah kelimesinin okunuşu'), rule: () => bookWord('Allah (الله) kelimesinden önce gelen harfin harekesi <b>üstün veya ötre</b> ise “lam” <b>kalın</b>; <b>esre</b> ise “lam” <b>ince</b> okunur.') },
  { id: 'p30', page: 30, group: 'stop', kind: 'stop', icon: 'ـًا', title: () => bookWord('Kelime sonunda duruşlar'), rule: () => bookWord('Âyet sonlarında veya nefes yetmeyip durmak zorunda kalındığında son harf <b>cezimle</b> durulur. İki üstünlü kelimede dururken “en/an” yerine uzatılarak <b>“â”</b> okunur; iki esre ve iki ötre ise cezim varmış gibi okunur. Yuvarlak te (ة) durunca cezimli he (ه) gibi okunur.') },
  { id: 'p31', page: 31, group: 'stop', kind: 'dua', link: ['muezzin', 'dua'], icon: '🤲', title: () => bookWord('Namaz duaları'), rule: () => bookWord('Namazda okunan dualar: <b>Subhâneke, Tahiyyât, Allâhumme Salli, Allâhumme Bârik</b>. Duaları oku, sonra testi çöz.') },
];
const BOOK_SIMPLE = {
  p12: 'Üstün harfin <b>üstüne</b> gelir. Harfe <b>“e”</b> ya da <b>“a”</b> dedirtir.', p13: 'Esre harfin <b>altına</b> gelir. Harfe <b>“i”</b> dedirtir.', p14: 'Ötre harfin <b>üstüne</b> gelir. Harfe <b>“u”</b> dedirtir.',
  p15: 'Harfler kelimenin <b>başında, ortasında ve sonunda</b> şekil değiştirir.', p16: 'Elif okunmaz; harfi <b>uzatır</b>: <b>“â”</b>.', p17: 'Ye okunmaz; harfi <b>uzatır</b>: <b>“î”</b>.', p18: 'Vav okunmaz; harfi <b>uzatır</b>: <b>“û”</b>.',
  p19: 'Üstünden sonra <b>elif</b>, esreden sonra <b>ye</b>, ötreden sonra <b>vav</b> harfi uzatır.', p20: 'Cezmli harf kendi sesini vermez; <b>önceki harfle birlikte</b> okunur.', p21: 'Şeddeli harf <b>iki kere</b> okunur.',
  p22: 'Tenvin kelimenin <b>sonunda</b> olur ve “n” sesi ekler. İki üstün: <b>“en”</b> ya da <b>“an”</b>.', p23: 'İki esre: <b>“in”</b>.', p24: 'İki ötre: <b>“un”</b>.',
  p25: 'Harekeli harften sonra gelen he <b>uzar</b>. Harekesiz ya da cezimli harften sonra <b>uzamaz</b>.', p25b: 'Gizli med işareti harfi <b>“â”</b> ya da <b>“î”</b> diye uzatır.', p26: 'Sondaki vav’dan sonra gelen <b>elif okunmaz</b>.',
  p26b: 'Bazı kelimelerde vav ve ye harfi <b>bir elif kadar</b> uzatır.', p26c: '“مد” işareti <b>uzatır</b>, “قصر” işareti <b>uzatmaz</b>.', p27: 'Kamerî harflerde “lam” <b>okunur</b>. Şemsî harflerde “lam” <b>okunmaz</b>, harf şeddeli okunur.',
  p28: 'Med işareti olan harf <b>çok uzatılır</b>.', p28b: 'Bazı sûrelerin başındaki harfler <b>adlarıyla</b> okunur.', p29: 'Allah’tan önce üstün ya da ötre varsa “lam” <b>kalın</b>, esre varsa <b>ince</b> okunur.',
  p30: 'Durunca son harf <b>cezimli</b> okunur. İki üstünlü kelimede <b>“â”</b> okunur.', p31: 'Namaz dualarını oku: <b>Subhâneke, Tahiyyât, Allâhumme Salli, Allâhumme Bârik</b>.' };
BOOK_PAGES.forEach(p => { p.simple = () => bookBidi(bookWord(BOOK_SIMPLE[p.id] || '')); });
BOOK_PAGES.forEach(p => { const r = p.rule; p.rule = () => bookBidi(r()); });
const BOOK_GROUPS = [['marks', 'Harekeler'], ['med', 'Uzatma harfleri'], ['signs', 'Cezm ve şedde'], ['tanwin', 'Tenvin'], ['end', 'Kelime sonu ve gizli medler'], ['silent', 'Okunmayan harfler ve uzatma işaretleri'], ['lam', 'Lam kuralları'], ['special', 'Özel okunuşlar'], ['stop', 'Duruşlar ve dualar']];
window.ELIFBA_BOOK = { extra: bookExtraHTML, name: bookName, PAGES: BOOK_PAGES, GROUPS: BOOK_GROUPS, examples: bookExamples, questions: bookQuestions };
