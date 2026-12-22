// Generates docs/kod-haritasi.md: per engine file, the screens (EKRAN.*) and top-level functions/constants with line numbers.
// Read this map first, then Read only the needed range (offset/limit). Refresh: node tools/build_kod_haritasi.js
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'www', 'js');
const skip = /^(dil-en|data-en|ayahs|content|content-en|sureler|mushaf|okunus|soru-seviye|sozluk|ses-harita|kartlar|mujde|harfkart-kelime|firebase-config|capacitor|tecvid-renk|tr-yazim-hazir)\.js$/;
const out = ['# Kod haritası', '', 'Otomatik üretilir (`node tools/build_kod_haritasi.js`). Önce buraya bak, sonra yalnız gereken satırları `Read` ile `offset`/`limit` kullanarak oku. `ad:satır` biçimindedir.', ''];
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js') && !skip.test(f)).sort()) {
  const lines = fs.readFileSync(path.join(dir, f), 'utf8').split('\n'), screens = [], names = [];
  lines.forEach((l, i) => {
    let m;
    if ((m = /^EKRAN\.(\w+)\s*=/.exec(l))) screens.push(`${m[1]}:${i + 1}`);
    else if ((m = /^ {0,2}(?:async )?function\s+(\w+)/.exec(l)) || (m = /^ {0,2}(?:const|let)\s+(\w+)\s*=/.exec(l))) { if (m[1].length > 2) names.push(`${m[1]}:${i + 1}`); }
  });
  out.push(`## ${f} (${lines.length} satır)`);
  if (screens.length) out.push(`Ekranlar: ${screens.join(' ')}`);
  if (names.length) out.push(`Üst düzey: ${names.join(' ')}`);
  out.push('');
}
fs.writeFileSync(path.join(__dirname, '..', 'docs', 'kod-haritasi.md'), out.join('\n'));
console.log('yazıldı', out.length, 'satır');
