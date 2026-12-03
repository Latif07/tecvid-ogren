/* Kur'an Yolum — adult profiles: emoji pictographs are wrapped so CSS can tone them down (they look childish next to the line icons). Child profiles keep the colourful emoji. */
'use strict';
(function () {
  // Text symbols that work as plain glyphs stay untouched
  const KEEP = /^[▶✓✔✕✖★☆⏹➕⚠❯›‹←→↑↓⏸⏯]/u;
  const EMOJI = /\p{Extended_Pictographic}️?(?:‍\p{Extended_Pictographic}️?)*/gu;
  const SKIP = 'SCRIPT,STYLE,TEXTAREA,INPUT,OPTION,TITLE,SVG,CODE';
  let queued = false; const pending = new Set();
  function wrap(root) {
    if (document.body.classList.contains('cocuk-modu')) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => !n.nodeValue || !/\p{Extended_Pictographic}/u.test(n.nodeValue) || (n.parentElement && (n.parentElement.closest('.emo') || SKIP.split(',').includes(n.parentElement.tagName))) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    const list = []; while (w.nextNode()) list.push(w.currentNode);
    list.forEach(n => {
      const s = n.nodeValue; EMOJI.lastIndex = 0; let last = 0, m; const frag = document.createDocumentFragment();
      while ((m = EMOJI.exec(s))) { if (KEEP.test(m[0])) continue; frag.append(s.slice(last, m.index)); const sp = document.createElement('span'); sp.className = 'emo'; sp.textContent = m[0]; frag.append(sp); last = m.index + m[0].length; }
      if (!last) return; frag.append(s.slice(last)); n.replaceWith(frag);
    });
  }
  const run = () => { queued = false; pending.forEach(r => { if (document.contains(r)) wrap(r); }); pending.clear(); };
  new MutationObserver(ms => { ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) pending.add(n); else if (n.nodeType === 3 && n.parentElement) pending.add(n.parentElement); })); if (!queued && pending.size) { queued = true; requestAnimationFrame(run); } }).observe(document.body, { childList: true, subtree: true });
  wrap(document.body);
})();
