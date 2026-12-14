// Checks that every script/style in index.html is in the service worker shell list (KABUK) and exists on disk.
// A file missing from KABUK is not available offline; a listed file that does not exist breaks the offline install.
const fs = require('fs'), path = require('path');
const www = path.join(__dirname, '..', 'www');
const html = fs.readFileSync(path.join(www, 'index.html'), 'utf8'), sw = fs.readFileSync(path.join(www, 'sw.js'), 'utf8');
const used = [...html.matchAll(/<(?:script|link)[^>]+(?:src|href)="([^"#?]+\.(?:js|css))"/g)].map(m => m[1]).filter(u => !/^https?:/.test(u));
const kabuk = new Set([...sw.matchAll(/'([^']+\.(?:js|css|json|html))'/g)].map(m => m[1]));
const problems = [];
used.forEach(u => { if (!kabuk.has(u)) problems.push('index.html uses ' + u + ' but sw.js KABUK does not list it'); if (!fs.existsSync(path.join(www, u))) problems.push(u + ' is in index.html but missing on disk'); });
kabuk.forEach(u => { if (!/^(https?:|\/)/.test(u) && !fs.existsSync(path.join(www, u))) problems.push('sw.js KABUK lists ' + u + ' but it is missing on disk'); });
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log('KABUK ok:', used.length, 'index files,', kabuk.size, 'shell entries');
