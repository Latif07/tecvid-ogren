/* Kur'an Yolum — Elif-Ba book path: one lesson per book page, shared by the adult Elif-Ba mode and the child journey.
   Rule texts follow the order and meaning of the Elif-Ba book pages; the examples and questions are generated here
   (own letter combinations, only letters whose reading is certain). Hoca onayı bekliyor: rule wording. */
'use strict';
const BOOK_EN = typeof DIL !== 'undefined' ? DIL === 'en' : window.DIL === 'en';
// [letter, Turkish sound, English sound]; the thin letters only, so every generated reading is certain
const BOOK_LETTERS = [['ب', 'b', 'b'], ['ت', 't', 't'], ['ث', 's', 'th'], ['ج', 'c', 'j'], ['د', 'd', 'd'], ['ذ', 'z', 'dh'], ['ز', 'z', 'z'], ['س', 's', 's'], ['ش', 'ş', 'sh'], ['ف', 'f', 'f'], ['ك', 'k', 'k'], ['ل', 'l', 'l'], ['م', 'm', 'm'], ['ن', 'n', 'n'], ['ه', 'h', 'h']];
const BOOK_JOINING = ['ب', 'ت', 'ث', 'ج', 'س', 'ش', 'ف', 'ك', 'ل', 'م', 'ن', 'ه'];   // letters that join on both sides
const BOOK_MARKS = ['َ', 'ِ', 'ُ'], BOOK_TANWIN = ['ً', 'ٍ', 'ٌ'], BOOK_SUKUN = 'ْ', BOOK_SHADDA = 'ّ', BOOK_MED = ['ا', 'ي', 'و'];
const bookRnd = n => Math.floor(Math.random() * n);
const bookPick = a => a[bookRnd(a.length)];
const bookShuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = bookRnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const bookAr = (s, cls = '') => `<span class="ar ${cls}" lang="ar">${s}</span>`;
const bookCons = L => BOOK_EN ? L[2] : L[1];
const bookVowel = i => BOOK_EN ? ['a', 'i', 'u'][i] : ['e', 'i', 'u'][i];
const bookLong = i => BOOK_EN ? ['ā', 'ī', 'ū'][i] : ['â', 'î', 'û'][i];
const bookNasal = i => bookVowel(i) + 'n';
const bookTwo = n => { const a = bookPick(BOOK_LETTERS); let b = bookPick(BOOK_LETTERS); while (b === a) b = bookPick(BOOK_LETTERS); return n === 1 ? [a] : [a, b]; };
// 3 distinct options: the correct one and distractors from the pool
const bookOptions = (correct, pool, n = 3) => bookShuffle([correct, ...bookShuffle([...new Set(pool)].filter(x => x !== correct)).slice(0, n - 1)]);
const bookWord = (key, ...a) => (typeof t === 'function' ? t(key, ...a) : key);

// ---- examples: [{ ar, read }] -------------------------------------------------
function bookExamples(p) {
  const out = [];
  if (p.kind === 'vowel') { const v = p.v; bookShuffle(BOOK_LETTERS).slice(0, 4).forEach((L, i) => { const L2 = bookPick(BOOK_LETTERS); out.push(i < 2 ? { ar: L[0] + BOOK_MARKS[v], read: bookCons(L) + bookVowel(v) } : { ar: L[0] + BOOK_MARKS[v] + L2[0] + BOOK_MARKS[v], read: bookCons(L) + bookVowel(v) + '-' + bookCons(L2) + bookVowel(v) }); }); }
  else if (p.kind === 'med') { for (let k = 0; k < 4; k++) { const v = p.v >= 0 ? p.v : k % 3, L = bookPick(BOOK_LETTERS); out.push({ ar: L[0] + BOOK_MARKS[v] + BOOK_MED[v], read: bookCons(L) + bookLong(v) }); } }
  else if (p.kind === 'sukun') { for (let k = 0; k < 4; k++) { const v = k % 3, [A, B] = bookTwo(2); out.push({ ar: A[0] + BOOK_MARKS[v] + B[0] + BOOK_SUKUN, read: bookCons(A) + bookVowel(v) + bookCons(B) }); } }
  else if (p.kind === 'shadda') { for (let k = 0; k < 4; k++) { const v = k % 3, w = bookRnd(3), [A, B] = bookTwo(2); out.push({ ar: A[0] + BOOK_MARKS[v] + B[0] + BOOK_SHADDA + BOOK_MARKS[w], read: bookCons(A) + bookVowel(v) + bookCons(B) + '-' + bookCons(B) + bookVowel(w) }); } }
  else if (p.kind === 'tanwin') { bookShuffle(BOOK_LETTERS).slice(0, 4).forEach(L => out.push({ ar: L[0] + BOOK_TANWIN[p.v] + (p.v === 0 ? 'ا' : ''), read: bookCons(L) + bookNasal(p.v) })); }
  else if (p.kind === 'forms') { bookShuffle(BOOK_LETTERS.filter(L => BOOK_JOINING.includes(L[0]))).slice(0, 3).forEach(L => out.push({ ar: L[0], forms: [['alone', L[0]], ['start', L[0] + 'ـ'], ['middle', 'ـ' + L[0] + 'ـ'], ['end', 'ـ' + L[0]]] })); }
  return out;
}

// ---- rule questions written by hand (each: question, options, answer) ---------------------------
function bookRuleQuestions(p) {
  const t = bookWord, Q = (q, ok, ...bad) => ({ q: t(q), ok: t(ok), bad: bad.map(x => t(x)) });
  return {
    p12: [Q('Üstün harfin neresine gelir?', 'Üstüne', 'Altına', 'Yanına'), Q('Üstün harfi hangi sesle okutur?', '“e” veya “a”', '“i” veya “ı”', '“u”')],
    p13: [Q('Esre harfin neresine gelir?', 'Altına', 'Üstüne', 'Yanına'), Q('Esre harfi hangi sesle okutur?', '“i” veya “ı”', '“e” veya “a”', '“u”')],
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
    for (let k = 0; k < 2; k++) { const L = bookPick(BOOK_LETTERS), item = { ar: L[0] + BOOK_MARKS[p.v], read: bookCons(L) + bookVowel(p.v) }; readQ(item, [0, 1, 2].map(i => bookCons(L) + bookVowel(i))); }
    for (let k = 0; k < 2; k++) { const L = bookPick(BOOK_LETTERS), item = { ar: L[0] + BOOK_MARKS[p.v], read: bookCons(L) + bookVowel(p.v) }; findQ(item, [0, 1, 2].map(i => L[0] + BOOK_MARKS[i])); }
    { const L = bookPick(BOOK_LETTERS); Q({ soru: t('Hangisinde {0} var?', p.title), dogru: L[0] + BOOK_MARKS[p.v], secenek: bookOptions(L[0] + BOOK_MARKS[p.v], [0, 1, 2].map(i => L[0] + BOOK_MARKS[i])), arSec: true }); }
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
  // 4 generated questions, then the rule questions, topped up with generated ones up to `count`
  const gen = q.slice(), out = bookShuffle(gen).slice(0, Math.max(0, count - ruleQs.length)).concat(ruleQs);
  return bookShuffle(out).slice(0, count);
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
];
const BOOK_GROUPS = [['marks', 'Harekeler'], ['med', 'Uzatma harfleri'], ['signs', 'Cezm ve şedde'], ['tanwin', 'Tenvin']];
window.ELIFBA_BOOK = { PAGES: BOOK_PAGES, GROUPS: BOOK_GROUPS, examples: bookExamples, questions: bookQuestions };
