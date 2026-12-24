// Merges the V8 coverage dumps and computes line and byte coverage of every own script in www/.
// Usage: node tools/test/coverage/report.js <dumpDir> [--min=N]
const fs = require('fs'), path = require('path');

const WWW = path.resolve(__dirname, '../../../www');
const VENDORED = new Set(['capacitor.js', 'jspdf.umd.min.js']);
// Pure data / translation tables: reported, but also left out of the second ("logic only") figure
const DATA = new Set(['ayahs.js', 'content.js', 'content-en.js', 'data-en.js', 'dil-en.js', 'mushaf.js', 'okunus.js', 'ruku.js', 'ses-harita.js', 'soru-seviye.js', 'sureler.js', 'tecvid-renk.js', 'tr-yazim-hazir.js', 'surumler.js', 'firebase-config.js']);

// Offsets of the characters that are code (not whitespace, not on a comment-only line), grouped by line
function codeLines(source) {
  const lines = [];
  let offset = 0, block = false;
  for (const text of source.split('\n')) {
    const trimmed = text.trim();
    let code = trimmed.length > 0;
    if (block) { code = false; const end = trimmed.indexOf('*/'); if (end >= 0) { block = false; code = trimmed.slice(end + 2).trim().length > 0; } }
    else if (trimmed.startsWith('//')) code = false;
    else if (trimmed.startsWith('/*')) { const end = trimmed.indexOf('*/', 2); if (end < 0) { block = true; code = false; } else code = trimmed.slice(end + 2).trim().length > 0; }
    if (code) lines.push({ start: offset, end: offset + text.length });
    offset += text.length + 1;
  }
  return lines;
}

function coveredBytes(entry) {
  const map = new Uint8Array(entry.source.length);
  // ranges arrive outer first, so inner (more precise) ranges overwrite
  for (const f of entry.functions) for (const r of f.ranges) map.fill(r.count > 0 ? 1 : 0, r.startOffset, r.endOffset);
  return map;
}

function merge(dumpDir) {
  const files = new Map(); // key -> { source, map }
  const add = (key, source) => { if (!files.has(key)) files.set(key, { source, map: new Uint8Array(source.length) }); return files.get(key); };
  const disk = new Map();
  for (const name of fs.readdirSync(path.join(WWW, 'js'))) if (name.endsWith('.js') && !VENDORED.has(name)) disk.set('/js/' + name, fs.readFileSync(path.join(WWW, 'js', name), 'utf8'));
  disk.set('/sw.js', fs.readFileSync(path.join(WWW, 'sw.js'), 'utf8'));
  const html = fs.readFileSync(path.join(WWW, 'index.html'), 'utf8');
  const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  for (const [k, src] of disk) add(k, src);
  inline.forEach((src, i) => add(`/index.html#${i + 1}`, src));

  for (const dump of fs.readdirSync(dumpDir)) {
    for (const entry of JSON.parse(fs.readFileSync(path.join(dumpDir, dump), 'utf8'))) {
      let key = entry.url;
      if (!disk.has(key)) { const i = inline.indexOf(entry.source); if (i < 0) continue; key = `/index.html#${i + 1}`; }
      const file = files.get(key);
      if (entry.source !== file.source) continue; // a rewritten copy (mutation check) must not count
      const map = coveredBytes(entry);
      for (let i = 0; i < map.length; i++) file.map[i] |= map[i];
    }
  }
  return files;
}

function measure({ source, map }) {
  const lines = codeLines(source);
  let covered = 0, bytes = 0, hitBytes = 0;
  const missed = [];
  const starts = [0]; for (let i = 0; i < source.length; i++) if (source[i] === '\n') starts.push(i + 1);
  let n = 0;
  for (const l of lines) {
    let code = 0, hit = 0;
    for (let i = l.start; i < l.end; i++) if (!/\s/.test(source[i])) { code++; hit += map[i]; }
    bytes += code; hitBytes += hit;
    // a line counts as covered when most of its code ran (stricter than c8, which accepts any part of it)
    while (starts[n + 1] <= l.start) n++;
    if (hit * 2 >= code) covered++; else missed.push(n + 1);
  }
  return { lines: lines.length, covered, bytes, hitBytes, missed };
}

const pct = (a, b) => b ? (100 * a / b) : 100;

function report(dumpDir, min) {
  const rows = [...merge(dumpDir)].map(([name, f]) => ({ name, ...measure(f) })).sort((a, b) => (b.lines - b.covered) - (a.lines - a.covered));
  const sum = list => list.reduce((s, r) => ({ lines: s.lines + r.lines, covered: s.covered + r.covered, bytes: s.bytes + r.bytes, hitBytes: s.hitBytes + r.hitBytes }), { lines: 0, covered: 0, bytes: 0, hitBytes: 0 });
  console.log('\nfile                         lines  covered   line%  byte%');
  for (const r of rows) console.log(`${r.name.padEnd(28)} ${String(r.lines).padStart(5)}  ${String(r.covered).padStart(7)}  ${pct(r.covered, r.lines).toFixed(1).padStart(6)} ${pct(r.hitBytes, r.bytes).toFixed(1).padStart(6)}`);
  const all = sum(rows), logic = sum(rows.filter(r => !DATA.has(r.name.split('/').pop())));
  const figures = { all: { line: pct(all.covered, all.lines), byte: pct(all.hitBytes, all.bytes) }, logic: { line: pct(logic.covered, logic.lines), byte: pct(logic.hitBytes, logic.bytes) } };
  console.log(`\nTOTAL all own code     lines ${figures.all.line.toFixed(2)}% (${all.covered}/${all.lines})  bytes ${figures.all.byte.toFixed(2)}%`);
  console.log(`TOTAL without data     lines ${figures.logic.line.toFixed(2)}% (${logic.covered}/${logic.lines})  bytes ${figures.logic.byte.toFixed(2)}%`);
  if (process.env.MISSED_OUT) fs.writeFileSync(process.env.MISSED_OUT, rows.map(r => `${r.name}: ${r.missed.join(',')}`).join('\n'));
  if (min) {
    const low = Math.min(figures.all.line, figures.logic.line);
    if (low < min) { console.log(`\nCoverage ${low.toFixed(2)}% is below the required ${min}%`); return false; }
    console.log(`\nCoverage gate passed (>= ${min}% lines)`);
  }
  return true;
}

module.exports = { report };
if (require.main === module) process.exit(report(process.argv[2], Number((process.argv.find(a => a.startsWith('--min=')) || '').slice(6))) ? 0 : 1);
