/* Kur'an Yolum — adult profiles: emoji pictographs are wrapped so CSS can tone them down (they look childish next to the line icons). Child profiles keep the colourful emoji. */
'use strict';
(function () {
  // Text symbols that work as plain glyphs stay untouched
  const KEEP = /^[▶✓✔✕✖★☆⏹➕⚠❯›‹←→↑↓⏸⏯]/u;
  const EMOJI = /\p{Extended_Pictographic}️?(?:‍\p{Extended_Pictographic}️?)*/gu;
  const SKIP = 'SCRIPT,STYLE,TEXTAREA,INPUT,OPTION,TITLE,SVG,CODE';
  // Emoji that have a line icon: from IKON (sorular-ekranlar.js) or drawn here. The rest are only toned down.
  const EXTRA = {
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9L7 7M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    speak: '<path d="M4 5h16v11H11l-5 4v-4H4z"/><path d="M8 9h8M8 12h5"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    flame: '<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 1-3-.5-6 2-9.5z"/>',
    flag: '<path d="M5 21V4M5 4h13l-3 4 3 4H5"/>',
    pin: '<path d="M12 21c4-5 7-8 7-12a7 7 0 0 0-14 0c0 4 3 7 7 12z"/><circle cx="12" cy="9" r="2.5"/>',
    bolt: '<path d="M13 2L5 14h6l-1 8 8-12h-6z"/>',
    mix: '<path d="M3 7h4l10 10h4M3 17h4l3-3M14 10l3-3h4M18 4l3 3-3 3M18 14l3 3-3 3"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
    down: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>',
    up: '<path d="M12 15V3M7 8l5-5 5 5M4 20h16"/>',
    trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 5H3c0 4 2 5 4 5M17 5h4c0 4-2 5-4 5M12 14v4M8 21h8M10 18h4"/>',
    letters: '<path d="M3 18l5-12 5 12M5 14h6"/><circle cx="17.5" cy="15" r="3"/><path d="M20.5 11.5V18"/>',
    page: '<path d="M6 3h8l5 5v13H6zM14 3v5h5M9 13h7M9 17h5"/>',
  };
  const ICON_OF = { '🎙': 'mik', '🎤': 'mik', '📖': 'kuran', '📚': 'kuran', '📘': 'kuran', '🔁': 'tekrar', '🔄': 'tekrar', '🤲': 'el', '🎯': 'target', '🔊': 'ses', '🗣': 'speak', '🧭': 'pusula', '🕌': 'minare', '🔥': 'flame', '✅': 'onay', '🌱': 'filiz', '🌿': 'filiz', '⚙': 'gear', '🏁': 'flag', '🔒': 'lock', '📤': 'up', '📥': 'down', '📲': 'down', '🧠': 'ezber', '📄': 'page', '📝': 'not', '🔍': 'ara', '🔎': 'ara', '📌': 'pin', '📍': 'pin', '📅': 'takvim', '🗓': 'takvim', '🎧': 'kulaklik', '⚡': 'bolt', '🔀': 'mix', '✏': 'alistirma', '✍': 'alistirma', '📈': 'grafik', '🏆': 'trophy', '💡': 'bulb', '👁': 'goz', '🗑': 'trash', '🔔': 'zil', '🔤': 'letters', '🔠': 'letters', '☀': 'bugun', '👤': 'ben' };
  const masks = {};
  function iconMask(emoji) {
    const key = ICON_OF[emoji.replace(/\uFE0F/g, '')]; if (!key) return null;
    if (masks[key]) return masks[key];
    const inner = EXTRA[key] || (typeof IKON !== 'undefined' && IKON[key] || '').replace(/^<svg[^>]*>|<\/svg>$/g, ''); if (!inner) return null;
    return (masks[key] = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`)}")`);
  }
  let queued = false; const pending = new Set();
  function wrap(root) {
    if (document.body.classList.contains('cocuk-modu')) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => !n.nodeValue || !/\p{Extended_Pictographic}/u.test(n.nodeValue) || (n.parentElement && (n.parentElement.closest('.emo') || SKIP.split(',').includes(n.parentElement.tagName))) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    const list = []; while (w.nextNode()) list.push(w.currentNode);
    list.forEach(n => {
      const s = n.nodeValue; EMOJI.lastIndex = 0; let last = 0, m; const frag = document.createDocumentFragment();
      while ((m = EMOJI.exec(s))) { if (KEEP.test(m[0])) continue; frag.append(s.slice(last, m.index)); const sp = document.createElement('span'); sp.className = 'emo'; sp.textContent = m[0]; const mask = iconMask(m[0]); if (mask) { sp.dataset.icon = ''; sp.style.setProperty('--emo-icon', mask); } frag.append(sp); last = m.index + m[0].length; }
      if (!last) return; frag.append(s.slice(last)); n.replaceWith(frag);
    });
  }
  const run = () => { queued = false; pending.forEach(r => { if (document.contains(r)) wrap(r); }); pending.clear(); };
  new MutationObserver(ms => { ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) pending.add(n); else if (n.nodeType === 3 && n.parentElement) pending.add(n.parentElement); })); if (!queued && pending.size) { queued = true; requestAnimationFrame(run); } }).observe(document.body, { childList: true, subtree: true });
  wrap(document.body);
})();
