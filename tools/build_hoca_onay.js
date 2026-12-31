// Teacher approval list for the dua and muezzin texts that still say "Hoca onayı bekliyor".
//   node tools/build_hoca_onay.js             → docs/hoca-onay-dualar.md
//   node tools/build_hoca_onay.js list.pdf    → also a printable copy (needs Playwright)
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..');
global.window = {};
require('../www/js/dualar.js'); require('../www/js/muezzin.js');
const parts = [['Dualar', window.DUALAR], ['Müezzinlik', window.MUEZZIN]]
  .map(([title, d]) => ({ title, items: d.M.filter(x => !x.onay && x.satir), sources: d.KAYNAKLAR }));
const total = parts.reduce((n, p) => n + p.items.length, 0);
const INTRO = `Kur'an Yolum uygulamasındaki ${total} dua ve müezzinlik metni. Arapça yazılış, okunuş ve anlamı birlikte kontrol edin. Doğruysa işaretleyin, düzeltme varsa altına yazın. Kur'an'dan gelen metinler (Âyetü'l-Kürsî gibi) bu listede yok.`;
const times = l => l.n > 1 ? ` (${l.n} kez)` : '';

const md = [`# Dua ve müezzinlik metinleri: hoca onay listesi`, '', INTRO, '', '`node tools/build_hoca_onay.js` ile üretilir; elle değiştirmeyin.', ''];
for (const p of parts) {
  md.push(`## ${p.title}`, '');
  p.items.forEach((x, i) => {
    md.push(`### ${i + 1}. ${x.ad}`, '');
    if (x.not) md.push(`Not: ${x.not}`, '');
    for (const l of x.satir) md.push(`- [ ] ${l.ar}${times(l)}`, `  - Okunuş: ${l.ok}`, `  - Anlam: ${l.tr}`, ...(l.not ? [`  - Not: ${l.not}`] : []));
    md.push('', `Kaynak: ${x.kaynak || '-'}`, '');
  });
  md.push('Karşılaştırılan sayfalar:', '', ...p.sources.map(s => `- ${s[0]}: ${s[1]}`), '');
}
fs.writeFileSync(path.join(ROOT, 'docs/hoca-onay-dualar.md'), md.join('\n'));
console.log(`${total} texts written`);

const pdf = process.argv[2];
if (pdf) (async () => {
  const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const body = parts.map(p => `<h2>${p.title}</h2>` + p.items.map((x, i) => `<section><h3>${i + 1}. ${esc(x.ad)}</h3>${x.not ? `<p class="n">${esc(x.not)}</p>` : ''}
    ${x.satir.map(l => `<div class="r"><i></i><div><p class="ar" lang="ar" dir="rtl">${esc(l.ar)}</p><p><b>${esc(l.ok)}</b>${times(l)}</p><p>${esc(l.tr)}</p>${l.not ? `<p class="n">${esc(l.not)}</p>` : ''}</div></div>`).join('')}
    <p class="n">Kaynak: ${esc(x.kaynak || '-')}</p><p class="w">Düzeltme:</p></section>`).join('')).join('');
  const { serve } = require('./test/unit/harness'), { chromium } = require('playwright');
  const server = await serve(), browser = await chromium.launch(), page = await browser.newPage();
  await page.goto(server.url);
  await page.evaluate(html => { document.head.querySelectorAll('style').forEach(s => s.remove()); document.body.className = ''; document.body.innerHTML = html; }, `<style>
    html,body{background:#fff!important;color:#111!important;font-size:11pt!important;padding:0!important;margin:0!important}
    h1{font-size:17pt} h2{font-size:15pt;color:#0f5a45;border-bottom:2px solid #b8892b;margin:18pt 0 8pt} h3{font-size:12.5pt;margin:0 0 4pt} p{margin:0 0 3pt;line-height:1.45}
    section{border:1px solid #bbb;border-radius:6px;padding:9pt;margin:0 0 10pt} h3,.r{break-inside:avoid} h2,h3{break-after:avoid}
    .r{display:flex;gap:9pt;padding:6pt 0;border-top:1px solid #e3e3e3} .r>i{flex:none;width:13pt;height:13pt;border:1.2pt solid #111;border-radius:2px;margin-top:6pt} .r>div{flex:1}
    p.ar{font-size:19pt!important;line-height:1.9!important;text-align:right;color:#111!important} .n{color:#444;font-size:9.5pt} .n,.w{break-before:avoid} .w{border-bottom:1px dotted #777;padding-top:10pt;color:#444}
    </style><h1>Dua ve müezzinlik metinleri: hoca onay listesi</h1><p>${esc(INTRO)}</p>${body}`);
  await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(500);
  await page.pdf({ path: pdf, format: 'A4', printBackground: true, margin: { top: '14mm', bottom: '14mm', left: '13mm', right: '13mm' } });
  await browser.close(); await server.stop(); console.log('pdf written');
})().catch(e => { console.error(e); process.exit(1); });
