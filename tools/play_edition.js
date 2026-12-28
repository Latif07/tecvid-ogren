// Turns a copy of the project into the Google Play edition: switch on, account code and Firebase removed.
// Run on a throwaway copy only (play.yml): node tools/play_edition.js <project dir>
const fs = require('fs'), path = require('path');
const dir = process.argv[2];
if (!dir) { console.error('usage: node tools/play_edition.js <project dir>'); process.exit(1); }
const at = (...p) => path.join(dir, ...p);
const readJson = f => JSON.parse(fs.readFileSync(at(f), 'utf8'));
const writeJson = (f, v) => fs.writeFileSync(at(f), JSON.stringify(v, null, 2) + '\n');

const sw = at('www', 'js', 'edition.js'), before = fs.readFileSync(sw, 'utf8'), after = before.replace('window.PLAY_EDITION = false;', 'window.PLAY_EDITION = true;');
if (after === before) { console.error('edition switch not found in www/js/edition.js'); process.exit(1); }
fs.writeFileSync(sw, after);
for (const f of ['bulut.js', 'firebase-config.js', 'firebase']) fs.rmSync(at('www', 'js', f), { recursive: true, force: true });

const pkg = readJson('package.json');
for (const d of ['@capacitor-firebase/authentication', 'firebase']) delete pkg.dependencies[d];
writeJson('package.json', pkg);
const cap = readJson('capacitor.config.json');
delete cap.plugins.FirebaseAuthentication;
writeJson('capacitor.config.json', cap);
console.log('Play edition ready: ' + dir);
