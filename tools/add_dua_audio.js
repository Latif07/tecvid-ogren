#!/usr/bin/env node
// Adds received recordings of non-Quran prayer texts to the app.
// Use only with recordings whose owner gave written permission to publish them.
//
//   node tools/add_dua_audio.js <folder> [--root <repo root>]
//
// <folder> holds one file per line, named <text id>-<line>.<ext> (line numbers start at 0), e.g. d-subhaneke-0.mp3.
// Non-mp3 files are converted with ffmpeg. A text is switched on only when all of its lines are there.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const args = process.argv.slice(2);
const rootAt = args.indexOf('--root');
const root = rootAt >= 0 ? path.resolve(args.splice(rootAt, 2)[1]) : path.resolve(__dirname, '..');
const source = args[0];
if (!source || !fs.existsSync(source)) {
  console.error('Usage: node tools/add_dua_audio.js <folder> [--root <repo root>]');
  process.exit(1);
}

// Line count of every text that has its own lines, read from the app's two data files.
function lineCounts() {
  const window = {};
  const sandbox = { window, self: window };
  for (const name of ['dualar.js', 'muezzin.js']) vm.runInNewContext(fs.readFileSync(path.join(root, 'www/js', name), 'utf8'), sandbox);
  const counts = new Map();
  const walk = (value, seen) => {
    if (!value || typeof value !== 'object' || seen.has(value)) return;
    seen.add(value);
    if (typeof value.id === 'string' && Array.isArray(value.satir)) counts.set(value.id, value.satir.length);
    Object.values(value).forEach(child => walk(child, seen));
  };
  walk(window, new Set());
  return counts;
}

const counts = lineCounts();
const found = new Map();   // id -> Map(line -> file)
const unknown = [];
const doubled = new Set();   // texts with two files for one line: nothing is guessed
for (const file of fs.readdirSync(source).sort()) {
  const m = /^(.+)-(\d+)\.(mp3|m4a|webm|ogg|wav|mp4)$/i.exec(file);
  if (!m) { if (file !== 'manifest.json') unknown.push(file); continue; }
  const id = m[1], line = Number(m[2]);
  if (!counts.has(id) || line >= counts.get(id)) { unknown.push(file); continue; }
  if (!found.has(id)) found.set(id, new Map());
  if (found.get(id).has(line)) doubled.add(id);
  found.get(id).set(line, path.join(source, file));
}

const appFile = path.join(root, 'www/js/muezzinlik.js');
const app = fs.readFileSync(appFile, 'utf8');
const pattern = /const DUA_SES = (\{[^}]*\});/;
if (!pattern.test(app)) { console.error('DUA_SES not found in www/js/muezzinlik.js'); process.exit(1); }
const shipped = vm.runInNewContext('(' + pattern.exec(app)[1] + ')');

const target = path.join(root, 'www/sesler/dua');
fs.mkdirSync(target, { recursive: true });
for (const [id, lines] of found) {
  if (doubled.has(id)) { console.log(`skipped ${id}: two files for one line`); continue; }
  if (lines.size < counts.get(id)) { console.log(`skipped ${id}: ${lines.size}/${counts.get(id)} lines`); continue; }
  // Convert everything first, so a failure never leaves old and new lines mixed.
  const work = fs.mkdtempSync(path.join(require('os').tmpdir(), 'dua-'));
  for (const [line, file] of lines) {
    const out = path.join(work, `${id}-${line}.mp3`);
    if (/\.mp3$/i.test(file)) fs.copyFileSync(file, out);
    else execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', file, '-ac', '1', '-b:a', '64k', out]);
  }
  for (const line of lines.keys()) fs.copyFileSync(path.join(work, `${id}-${line}.mp3`), path.join(target, `${id}-${line}.mp3`));
  fs.rmSync(work, { recursive: true, force: true });
  shipped[id] = counts.get(id);
  console.log(`added ${id}: ${counts.get(id)} lines`);
}

const entries = Object.keys(shipped).sort().map(id => `'${id}': ${shipped[id]}`).join(', ');
fs.writeFileSync(appFile, app.replace(pattern, `const DUA_SES = {${entries ? ` ${entries} ` : ''}};`));
if (unknown.length) console.log(`not used: ${unknown.join(', ')}`);
const missing = [...counts.keys()].filter(id => !shipped[id]);
console.log(`still without audio: ${missing.length} of ${counts.size} texts`);
