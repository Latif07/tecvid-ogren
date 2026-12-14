/* Latin reading of any Arabic ayah, rule based (Turkish spelling; scholarly English style for the English UI).
   Approximate by design: the reader should still listen to a reciter. Hand-written readings (okunus.js) win where they exist.
   latinOfAyah(text, lang) → { words: [one Latin token per Arabic word], text } */
'use strict';
const LATIN_CFG = {
  tr: {
    cons: { 'ب': 'b', 'ت': 't', 'ث': 's', 'ج': 'c', 'ح': 'h', 'خ': 'h', 'د': 'd', 'ذ': 'z', 'ر': 'r', 'ز': 'z', 'س': 's', 'ش': 'ş', 'ص': 's', 'ض': 'd', 'ط': 't', 'ظ': 'z', 'ع': '\'', 'غ': 'ğ', 'ف': 'f', 'ق': 'k', 'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n', 'ه': 'h', 'و': 'v', 'ي': 'y', 'ى': 'y', 'ة': 't' },
    hamza: '\'', art: 'e', long: { a: 'â', i: 'î', u: 'û' },
    vow: (L, k) => k === 'a' ? ('صضطظقخغعحر'.includes(L) ? 'a' : 'e') : k === 'i' ? ('صضطظقخغ'.includes(L) ? 'ı' : 'i') : 'u',
    lastH: 'h', initialCap: s => s.charAt(0).toLocaleUpperCase('tr') + s.slice(1),
  },
  en: {
    cons: { 'ب': 'b', 'ت': 't', 'ث': 'th', 'ج': 'j', 'ح': 'ḥ', 'خ': 'kh', 'د': 'd', 'ذ': 'dh', 'ر': 'r', 'ز': 'z', 'س': 's', 'ش': 'sh', 'ص': 'ṣ', 'ض': 'ḍ', 'ط': 'ṭ', 'ظ': 'ẓ', 'ع': 'ʿ', 'غ': 'gh', 'ف': 'f', 'ق': 'q', 'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n', 'ه': 'h', 'و': 'w', 'ي': 'y', 'ى': 'y', 'ة': 't' },
    hamza: 'ʾ', art: 'a', long: { a: 'ā', i: 'ī', u: 'ū' },
    vow: (L, k) => k,
    lastH: 'h', initialCap: s => s.charAt(0).toUpperCase() + s.slice(1),
  },
};
// Split one Arabic word into letter clusters (letter + its marks). Stop signs, tatweel and similar decoration are dropped.
function latinClusters(word) {
  const out = [];
  for (const ch of word.replace(/[\u0600-\u061A\u0640\u06D6-\u06DE\u06E9-\u06EC\u200C\u200D]/g, '')) {
    if (/[\u064B-\u065F\u0670\u06DF-\u06E8\u06ED\u08F0-\u08F2]/.test(ch)) { if (out.length) out[out.length - 1].m.add(ch); }
    else if (/[ء-يٱآٮ-ۓ]/.test(ch)) out.push({ ch, m: new Set() });
  }
  return out.map(c => {
    const g = x => c.m.has(x);
    c.v = g('\u064E') ? 'a' : g('\u0650') ? 'i' : g('\u064F') ? 'u' : '';
    c.tan = g('\u064B') || g('\u08F0') ? 'a' : g('\u064D') || g('\u0656') || g('\u08F2') ? 'i' : g('\u064C') || g('\u0657') || g('\u08F1') ? 'u' : '';   // open tanwin signs too
    c.sh = g('\u0651'); c.sk = g('\u0652') || g('\u06E1'); c.dag = g('\u0670'); c.mad = g('\u0653');
    c.silent = g('\u06DF') || g('\u06E0'); c.iq = g('\u06E2') || g('\u06ED'); c.lw = g('\u06E5'); c.ly = g('\u06E6') || g('\u06E7');
    return c;
  });
}
// o: { elide (previous word flows into this one), pause (last word of the ayah), cfg }
function latinOfWord(cl, o) {
  const cfg = o.cfg, res = [];   // pieces: { s, v: vowel kind }
  let lastV = null, silentLam = false, hyphenNext = false, sunNext = false;
  const push = (s, v) => { res.push({ s, v: v || '' }); lastV = v ? res[res.length - 1] : lastV; };
  const lengthen = () => { if (lastV && lastV.v === 'a' && !lastV.long) { lastV.s = cfg.long.a; lastV.long = true; } };
  const lengthenAs = k => { if (lastV && lastV.v === k && !lastV.long) { lastV.s = cfg.long[k]; lastV.long = true; } };
  const vowelOf = (L, k, long) => long ? cfg.long[k] : cfg.vow(L, k);
  for (let i = 0; i < cl.length; i++) {
    const c = cl[i], L = c.ch, next = cl[i + 1], prev = cl[i - 1], atStart = !res.length;
    const articleNext = next && next.ch === 'ل' && (!next.v || next.sh);
    if (L === 'ٱ') {   // alif wasl: spoken only at the start of speech
      if (i === 0 && !o.elide) {
        const u = !articleNext && cl[i + 2] && cl[i + 2].v === 'u';
        const allah = cl.length >= 4 && cl[1].ch === 'ل' && cl[2].ch === 'ل' && cl[3].ch === 'ه';
        push(allah ? 'a' : articleNext ? cfg.art : u ? 'u' : 'i', 'x');
      } else if (i === 0 && articleNext) hyphenNext = true;
      if (articleNext) silentLam = true;
      continue;
    }
    if (L === 'آ') {   // alif madda: long a after a vowelled letter, otherwise hamza + long a
      if (lastV && lastV.v === 'a' && !lastV.long) { lengthen(); continue; }
      push((atStart ? '' : cfg.hamza) + cfg.long.a, 'a'); lastV.long = true; continue;
    }
    if (L === 'ا') {   // plain alif: lengthens the vowel before it
      if (c.silent) continue;
      if (prev && prev.tan === 'a') continue;
      if (c.tan === 'a') { push(cfg.vow(prev ? prev.ch : '', 'a') + 'n', ''); continue; }
      lengthen(); continue;
    }
    if (c.silent && !c.v && !c.tan) continue;
    // Letter after a fathatan carrier (alif or alif maqsura): the tanwin is already spoken
    if (L === 'ى' && prev && prev.tan === 'a') continue;
    const isW = L === 'و', isY = L === 'ي' || L === 'ى';
    // Waw / ya carrying a dagger alif are spelling only (as-salāh, al-ḥayāh): they lengthen the vowel before
    if ((isW || isY) && c.dag && !c.v && !c.sh) { lengthen(); continue; }
    if (isW && !c.v && !c.sh && !c.tan) {
      if (lastV && lastV.v === 'u' && !c.sk) { lengthenAs('u'); continue; }
      if (lastV && lastV.v === 'u') { lengthenAs('u'); continue; }
      if (!(prev && prev.v === 'a')) continue;   // otherwise a diphthong consonant (yevm, ev)
    }
    if (isY && !c.v && !c.sh && !c.tan) {
      if (lastV && lastV.v === 'i') { lengthenAs('i'); continue; }
      if (L === 'ى' && lastV && lastV.v === 'a') { lengthen(); continue; }
      if (!(prev && prev.v === 'a') && !c.sk) continue;
    }
    // Assimilation: no vowel/sukun and the next letter is doubled (lam of the article before a sun letter, noon before shadda)
    const plain = !c.v && !c.tan && !c.sk && !c.sh && !c.dag && !c.iq;
    if (plain && next && next.sh && !isW && !isY && !c.assim) {
      if (L === 'ل' && prev && prev.ch === 'ٱ') sunNext = true;
      hyphenNext = false; continue;
    }
    let base = cfg.cons[L];
    if (base === undefined) base = ('ءأإؤئ'.includes(L)) ? (atStart || (i === 1 && 'وفبلك'.includes(prev.ch) && !c.sk) ? '' : cfg.hamza) : '';
    if (L === 'ع' && atStart && cfg === LATIN_CFG.tr) base = '';
    if (L === 'ن' && c.iq) base = 'm';
    if (c.assim) base = c.assim;
    if (L === 'ة' && o.pause && i === cl.length - 1) base = cfg.lastH;
    let s = base;
    if (c.sh && i > 0) s = sunNext && base !== 'l' ? base + '-' + base : base + base;
    sunNext = false;
    if (L === 'ل' && hyphenNext && !c.sh) { s += '-'; hyphenNext = false; }
    // vowel
    let k = c.v, long = false;
    if (c.dag && (k === 'a' || !k)) { k = 'a'; long = true; }
    if (L === 'ل' && c.sh && k === 'a' && prev && prev.ch === 'ل' && next && next.ch === 'ه') long = true;   // Allāh
    if (c.lw && k === 'u') long = true;
    if (c.ly && k === 'i') long = true;
    res.push({ s, v: '' });
    if (k) push(vowelOf(L, k, long), k), lastV.long = long;
    if (c.tan) { push(vowelOf(L, c.tan, false), ''); res.push({ s: c.iq ? 'm' : c.assim || 'n', v: '', tan: true }); res[res.length - 2].tanVowel = true; lastV = null; }
    if (!k && !c.tan) lastV = null;
    res[res.length - 1].last = i === cl.length - 1;
  }
  // Pause at the end of the ayah: short final vowel and tanwin are not spoken (fathatan becomes a long a)
  if (o.pause && res.length) {
    const e = res[res.length - 1];
    if (e.tan) { const vv = res[res.length - 2]; res.pop(); if (vv && vv.tanVowel) { if (vv.s === cfg.vow(cl[cl.length - 1].ch, 'a')) vv.s = cfg.long.a; else res.pop(); } }
    else if (e.v && !e.long && e.last) res.pop();
    else if (e.v && e.long && e.last && (cl[cl.length - 1].lw || cl[cl.length - 1].ly)) res.pop();
  }
  return res.map(p => p.s).join('');
}
// Names of the disconnected letters that open 29 surahs ("Elif lâm mîm")
const LATIN_LETTER_NAMES = {
  tr: { 'ا': 'elif', 'ل': 'lâm', 'م': 'mîm', 'ص': 'sâd', 'ر': 'râ', 'ك': 'kâf', 'ه': 'hâ', 'ي': 'yâ', 'ع': 'ayn', 'ط': 'tâ', 'س': 'sîn', 'ح': 'hâ', 'ق': 'kâf', 'ن': 'nûn' },
  en: { 'ا': 'alif', 'ل': 'lām', 'م': 'mīm', 'ص': 'ṣād', 'ر': 'rā', 'ك': 'kāf', 'ه': 'hā', 'ي': 'yā', 'ع': 'ʿayn', 'ط': 'ṭā', 'س': 'sīn', 'ح': 'ḥā', 'ق': 'qāf', 'ن': 'nūn' },
};
function latinOfAyah(text, lang) {
  const cfg = LATIN_CFG[lang === 'en' ? 'en' : 'tr'], words = String(text || '').split(' '), cls = words.map(latinClusters);
  // Opening letters (Alif Lām Mīm, Yā Sīn…): every letter stands alone, no vowel signs at all
  if (words.length <= 3 && cls.every(cl => cl.length && cl.every(c => !c.v && !c.tan && !c.sk && !c.sh && !c.dag && LATIN_LETTER_NAMES.tr[c.ch]))) {
    const names = LATIN_LETTER_NAMES[lang === 'en' ? 'en' : 'tr'], toks = cls.map(cl => cl.map(c => names[c.ch]).join(' '));
    return { words: toks, text: cfg.initialCap(toks.join(' ')) };
  }
  // Noon / tanwin sounds like the doubled letter that follows (idgham): "min rabbihim" → "mir rabbihim"
  cls.forEach((cl, i) => { const f = cl[cl.length - 1], g = cls[i + 1] && cls[i + 1][0];
    if (f && g && g.sh && 'يرملون'.includes(g.ch) && ((f.ch === 'ن' && !f.v && !f.sk && !f.sh && !f.iq && !f.tan) || (f.tan && !f.iq))) { f.assim = cfg.cons[g.ch]; g.idghamIn = true; } });
  const toks = cls.map((cl, i) => cl.length ? latinOfWord(cl, { cfg, elide: i > 0, pause: i === words.length - 1, idghamIn: !!(cl[0] && cl[0].idghamIn) }) : '');
  let out = '';
  toks.forEach((tk, i) => { if (!tk) return; const glue = out && /^(ll|l-?$)/.test(tk) === false ? false : (out && /^ll/.test(tk) && /[aeiıouâîûāīū]$/.test(out)); out += (out && !glue ? ' ' : '') + tk; });
  return { words: toks, text: out ? cfg.initialCap(out) : '' };
}
// One word read on its own (word card): starts with its own vowel and keeps its final vowel
function latinOfSingleWord(word, lang) {
  const cfg = LATIN_CFG[lang === 'en' ? 'en' : 'tr'], cl = latinClusters(word);
  return cl.length ? latinOfWord(cl, { cfg, elide: false, pause: false, idghamIn: false }) : '';
}
