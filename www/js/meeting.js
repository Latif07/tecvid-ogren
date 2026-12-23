/* Kur'an Yolum — weekly mosque meeting: attendance, agenda, decisions, info and a shareable PDF report. */
/* Data stays on the device under its own key (not part of the progress cloud sync).
 * Entry point: the Ben (profile) tab. The Settings backup text carries it too (meetingExport / meetingMerge). */
'use strict';
const MEETING_KEY = 'tecvid-ogren.meetings.v1';
const MEETING_DEFAULT_ROLES = ['Şube Başkanı', 'Şube Teşkilatlanma Başkanı & Başkan Yrd.', 'Şube Eğitim Başkanı', 'Şube İrşad Başkanı', 'Şube Dış İlişkiler Başkanı',
  'Şube Kurumsal İletişim Başkanı', 'Şube İnsani Yardım ve Sosyal Hizmetler Başkanı', 'Şube Kadınlar Teşkilatı Başkanı', 'Şube Gençlik Teşkilatı Başkanı',
  'Şube Kadınlar Gençlik Teşkilatı Başkanı', 'Şube Muhasebe Başkanı', 'Şube Sekreteri', 'Şube İdari İşler Başkanı', 'Şube Hac-Umre ve Seyahat İşleri Başkanı',
  'Şube Genel Merkez Üyelik Başkanı', 'Şube Cenaze Hizmetleri Başkanı', 'Şube Ev Sohbetleri Başkanı', 'Şube İhsan Sohbetleri Başkanı', 'Şube Basın Yayın Başkanı'];
const meetingNewId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
function meetingLoad() {
  const raw = localStorage.getItem(MEETING_KEY);
  try { const d = JSON.parse(raw || 'null'); if (d && Array.isArray(d.roles) && Array.isArray(d.reports)) return d; } catch (e) { }
  if (raw) try { localStorage.setItem(MEETING_KEY + '.broken', raw); } catch (e) { }   // never overwrite unreadable data without a copy
  return { title: 'ŞYK TOPLANTI RAPORU', lessonLabel: 'Rıdvan Dersi', logo: '', roles: MEETING_DEFAULT_ROLES.map((role, i) => ({ id: 'r' + (i + 1), role, person: '' })), reports: [] };
}
let MEETING = meetingLoad();
function meetingSave() { if (!MEETING.dirty) MEETING.dirtySince = Date.now(); MEETING.dirty = true; try { localStorage.setItem(MEETING_KEY, JSON.stringify(MEETING)); } catch (e) { toast(t('Kaydedilemedi: ') + e.message); } meetingQueueSync(false); }
const meetingFind = id => MEETING.reports.find(r => r.id === id);
const meetingPresent = r => MEETING.roles.filter(x => r.att[x.id] === 'p').length;
const meetingDateTR = k => String(k || '').split('-').reverse().join('.');
function meetingNew() {
  const r = { id: meetingNewId(), date: localDateKey(new Date()), lesson: '', att: {}, agendaTitle: 'Geçen Haftanın Değerlendirmesi', agenda: [''], decisions: [{ text: '', owner: 'SYK', due: '', done: false }], infos: [{ text: '', owner: '' }] };
  MEETING.reports.push(r); meetingSave(); return r;
}
function meetingSet(obj, path, v) { const p = path.split('.'); let o = obj; for (let i = 0; i < p.length - 1; i++) o = o[p[i]]; o[p[p.length - 1]] = v; }
const MEETING_NEW_ITEM = { agenda: () => '', decisions: () => ({ text: '', owner: 'SYK', due: '', done: false }), infos: () => ({ text: '', owner: '' }), roles: () => ({ id: meetingNewId(), role: '', person: '' }) };
// Wire inputs (data-f = path on obj), add buttons (data-add = list key) and remove buttons (data-rm = "key.index")
function meetingBind(obj) {
  app.querySelectorAll('[data-f]').forEach(el => el.oninput = () => { meetingSet(obj, el.dataset.f, el.value); meetingSave(); if (el.dataset.f.endsWith('.due') && el.value) meetingQueueSync(true); });
  app.querySelectorAll('[data-chk]').forEach(el => el.onchange = () => { meetingSet(obj, el.dataset.chk, el.checked); meetingSave(); });
  app.querySelectorAll('[data-add]').forEach(b => b.onclick = () => { obj[b.dataset.add].push(MEETING_NEW_ITEM[b.dataset.add]()); meetingSave(); renderScreen(); });
  app.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { const [k, i] = b.dataset.rm.split('.'); obj[k].splice(+i, 1); meetingSave(); renderScreen(); });
}
function meetingListHTML(key, items, kind) {   // kind: 'text' (plain strings), 'owner' (text + owner), 'role' (role + person)
  return items.map((it, i) => `<div class="mt-item"><span class="mt-no">${i + 1}</span><div class="mt-fields">
    ${kind === 'text' ? `<textarea rows="2" data-f="${key}.${i}">${esc(it)}</textarea>`
      : kind === 'owner' ? `<textarea rows="2" data-f="${key}.${i}.text">${esc(it.text)}</textarea><input data-f="${key}.${i}.owner" placeholder="${t('Sorumlu')}" value="${esc(it.owner || '')}">${key === 'decisions' ? `<div class="mt-due"><label>${t('Son tarih')} <input type="date" data-f="${key}.${i}.due" value="${esc(it.due || '')}"></label><label class="mt-chk"><input type="checkbox" data-chk="${key}.${i}.done" ${it.done ? 'checked' : ''}> ${t('Yapıldı')}</label></div>` : ''}`
        : `<input data-f="${key}.${i}.role" placeholder="${t('Görev')}" value="${esc(it.role)}"><input data-f="${key}.${i}.person" placeholder="${t('Kişi')}" value="${esc(it.person || '')}">`}
    </div><button class="link" data-rm="${key}.${i}" aria-label="${t('Sil')}">✕</button></div>`).join('') + `<button class="btn ikincil" data-add="${key}">＋ ${t('Madde ekle')}</button>`;
}

// Open (not done) decisions across all meetings, soonest deadline first; decisions without a deadline come last
function meetingOpenDecisions() {
  const out = []; MEETING.reports.forEach(r => r.decisions.forEach(d => { if ((d.text || '').trim() && !d.done) out.push({ r, d }); }));
  return out.sort((a, b) => (a.d.due || '9999').localeCompare(b.d.due || '9999') || (b.r.date || '').localeCompare(a.r.date || ''));
}
function meetingDueLabel(due) {
  if (!due) return { cls: '', text: '' };
  const n = dayDiff(localDateKey(new Date()), due), tr = meetingDateTR(due);
  return n < 0 ? { cls: 'late', text: `${t('{0} gün gecikti', -n)} · ${tr}` } : n === 0 ? { cls: 'today', text: `${t('Bugün son gün')} · ${tr}` } : { cls: n <= 3 ? 'soon' : '', text: `${t('{0} gün kaldı', n)} · ${tr}` };
}
EKRAN.meetings = function () {
  if (isChildProfile() && !parentGateOpen()) return EKRAN.parentGate();
  const l = MEETING.reports.slice().sort((a, b) => (b.date || '').localeCompare(a.date || '')), open = meetingOpenDecisions();
  const hay = r => [r.date, meetingDateTR(r.date), r.lesson, r.agendaTitle, ...r.agenda, ...r.decisions.map(d => d.text + ' ' + d.owner), ...r.infos.map(d => d.text + ' ' + d.owner)].join(' ').toLocaleLowerCase('tr');
  app.innerHTML = `${pageHeader(t('Toplantı tutanağı'))}<main>
    <p class="soluk">${t('Haftalık toplantıda yoklama al, gündem ve kararları yaz. Tutanaklar burada saklanır; istediğinde PDF olarak paylaşırsın. Veriler bu telefonda kalır.')}</p>
    ${MEETING.reports.length && MEETING.dirty ? `<p class="mt-warn">⚠️ ${MEETING.lastBackup ? t('Son yedek: {0}. Sonrasında değişiklik yaptın.', meetingDateTR(localDateKey(new Date(MEETING.lastBackup)))) : t('Henüz yedek almadın.')} <button class="link" id="mtWarnBackup">${t('Şimdi yedekle')}</button></p>` : ''}
    <div class="satir sola"><button class="btn" id="mtNew">＋ ${t('Yeni toplantı')}</button><button class="btn ikincil" data-git="meetingSetup">${t('Görevler ve logo')}</button></div>
    ${open.length ? `<h3>${t('Açık kararlar')} (${open.length})</h3><p class="soluk">${t('Son tarihi yaklaşan kararlar için bildirim gelir (bir gün önce ve gününde saat 09:00).')}</p>${open.map(({ r, d }) => { const dl = meetingDueLabel(d.due); return `<div class="mt-open ${dl.cls}"><button class="mt-mark" data-done="${r.id}|${r.decisions.indexOf(d)}" aria-label="${t('Yapıldı')}">☐</button><button class="mt-open-text" data-git="meetingEdit|${r.id}"><span>${esc(d.text.length > 110 ? d.text.slice(0, 110) + '…' : d.text)}</span><small>${esc([d.owner, dl.text].filter(Boolean).join(' · '))}</small></button></div>`; }).join('')}` : ''}
    <h3>${t('Geçmiş toplantılar')}</h3>
    ${l.length ? `<input type="search" id="mtSearch" class="not-ara" placeholder="${t('Toplantılarda ara…')}">
    ${l.map((r, i) => { const n = meetingPresent(r), dec = r.decisions.filter(d => d.text.trim());
      return `<button class="kart mt-list" data-git="meetingEdit|${r.id}" data-hay="${esc(hay(r))}"><b>${esc(meetingDateTR(r.date))}${i === 0 ? ` · ${t('Son toplantı')}` : ''}</b><small class="soluk">${t('Katılan: {0} / {1}', n, MEETING.roles.length)} · ${t('{0} karar', dec.length)}</small>${dec.slice(0, 2).map(d => `<span class="mt-summary">• ${esc(d.text.length > 80 ? d.text.slice(0, 80) + '…' : d.text)}</span>`).join('')}</button>`; }).join('')}`
      : `<p class="soluk">${t('Henüz toplantı yok.')}</p>`}
    <h3>${t('Yedek')}</h3><p class="soluk">${t('Tutanaklar yalnız bu telefonda durur. Yedek dosyasını WhatsApp, e-posta ya da Drive\'a gönder; telefon değişirse buradan geri yükle.')}</p>
    <div class="satir sola"><button class="btn ikincil" id="mtBackup">${t('Yedekle')}</button><label class="btn ikincil">${t('Yedekten geri yükle')}<input type="file" accept=".json,application/json" id="mtRestore" hidden></label></div></main>`;
  $('#mtBackup').onclick = meetingBackup; if ($('#mtWarnBackup')) $('#mtWarnBackup').onclick = meetingBackup;
  $('#mtRestore').onchange = e => { const f = e.target.files[0]; if (f) meetingRestore(f); e.target.value = ''; };
  $('#mtNew').onclick = () => { meetingQueueSync(true); navigateTo('meetingEdit', meetingNew().id); };
  app.querySelectorAll('[data-done]').forEach(b => b.onclick = () => { const [rid, i] = b.dataset.done.split('|'), r = meetingFind(rid); if (r && r.decisions[+i]) { r.decisions[+i].done = true; meetingSave(); renderScreen(); } });
  const q = $('#mtSearch'); if (q) q.oninput = () => { const k = q.value.trim().toLocaleLowerCase('tr'); app.querySelectorAll('[data-hay]').forEach(c => { c.hidden = !!k && !c.dataset.hay.includes(k); }); };
};

EKRAN.meetingSetup = function () {
  if (isChildProfile() && !parentGateOpen()) return EKRAN.parentGate();
  app.innerHTML = `${pageHeader(t('Görevler ve logo'))}<main>
    <p><b>${t('Rapor başlığı')}</b></p><input data-f="title" value="${esc(MEETING.title)}">
    <p><b>${t('Ders etiketi')}</b></p><input data-f="lessonLabel" value="${esc(MEETING.lessonLabel)}">
    <p><b>${t('Logo (PDF\'in üstünde ve altında)')}</b></p>
    ${MEETING.logo ? `<img class="mt-logo" src="${esc(MEETING.logo)}" alt="">` : ''}
    <div class="satir sola"><label class="btn ikincil">${MEETING.logo ? t('Logoyu değiştir') : t('Logo seç')}<input type="file" accept="image/*" id="mtLogo" hidden></label>${MEETING.logo ? `<button class="btn ikincil" id="mtLogoDel">${t('Logoyu kaldır')}</button>` : ''}</div>
    <p style="margin-top:16px"><b>${t('Görevler ve kişiler')}</b></p><p class="soluk">${t('Bir kişi birden fazla görevdeyse adını her görevin yanına yaz. Liste her toplantıda aynen kullanılır.')}</p>
    ${meetingListHTML('roles', MEETING.roles, 'role')}</main>`;
  meetingBind(MEETING);
  $('#mtLogo').onchange = e => {
    const f = e.target.files[0]; if (!f) return; const img = new Image(), url = URL.createObjectURL(f);
    img.onload = () => { const k = Math.min(1, 560 / img.width), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); MEETING.logo = c.toDataURL('image/png'); meetingSave(); renderScreen(); };
    img.onerror = () => toast(t('Logo okunamadı.')); img.src = url;
  };
  const del = $('#mtLogoDel'); if (del) del.onclick = () => { MEETING.logo = ''; meetingSave(); renderScreen(); };
};

const MEETING_MARK = { p: '✓', a: '–', '': '·' };
EKRAN.meetingEdit = function (id) {
  if (isChildProfile() && !parentGateOpen()) return EKRAN.parentGate();
  const r = meetingFind(id); if (!r) { app.innerHTML = `${pageHeader(t('Toplantı tutanağı'))}<main><p class="soluk">${t('Toplantı bulunamadı.')}</p></main>`; return; }
  app.innerHTML = `${pageHeader(t('Toplantı'))}<main>
    <div class="satir sola"><label>${t('Tarih')} <input type="date" data-f="date" value="${esc(r.date)}"></label></div>
    <p><b>${esc(MEETING.lessonLabel)}</b></p><input data-f="lesson" value="${esc(r.lesson || '')}">
    <h3>${t('Yoklama')}</h3><p class="soluk">${t('Dokun: ✓ geldi · – gelmedi · · işaretsiz')}</p>
    ${MEETING.roles.map(x => `<div class="mt-att"><span class="mt-who"><b>${esc(x.person || '—')}</b><small>${esc(x.role)}</small></span><button class="mt-mark" data-mark="${x.id}" aria-label="${t('Yoklama')}">${MEETING_MARK[r.att[x.id] || '']}</button></div>`).join('')}
    <p id="mtCount" class="soluk"></p>
    <h3>${t('Gündem')}</h3><input data-f="agendaTitle" placeholder="${t('Başlık')}" value="${esc(r.agendaTitle || '')}">${meetingListHTML('agenda', r.agenda, 'text')}
    <h3>${t('Kararlar')}</h3>${meetingListHTML('decisions', r.decisions, 'owner')}
    <h3>${t('Bilgilendirme')}</h3>${meetingListHTML('infos', r.infos, 'owner')}
    <div class="satir sola" style="margin-top:20px"><button class="btn" id="mtPdf">📄 ${t('PDF oluştur ve paylaş')}</button><button class="btn ikincil" id="mtDel">${t('Toplantıyı sil')}</button></div></main>`;
  const count = () => { $('#mtCount').textContent = t('Katılan: {0} / {1}', meetingPresent(r), MEETING.roles.length); }; count();
  meetingBind(r);
  app.querySelectorAll('[data-mark]').forEach(b => b.onclick = () => {
    const cur = r.att[b.dataset.mark] || '', nxt = cur === '' ? 'p' : cur === 'p' ? 'a' : '';
    if (nxt) r.att[b.dataset.mark] = nxt; else delete r.att[b.dataset.mark];
    b.textContent = MEETING_MARK[nxt]; meetingSave(); count();
  });
  $('#mtPdf').onclick = () => meetingSharePdf(r);
  $('#mtDel').onclick = async () => { if (!(await confirmDialog(t('Toplantıyı sil'), t('Bu toplantı silinsin mi?'), t('Evet, sil')))) return; MEETING.reports = MEETING.reports.filter(x => x !== r); meetingSave(); goBack(); };
};

// ------------------------------------------------------------ PDF (jsPDF + Roboto, loaded on demand, works offline)
function meetingLoadScript(src) {
  return new Promise((ok, fail) => {
    if (window.jspdf) return ok();
    const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => fail(new Error('load ' + src)); document.head.appendChild(s);
  });
}
async function meetingBase64(source) {   // Blob or fetch Response
  const bytes = new Uint8Array(await source.arrayBuffer()); let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
async function meetingBuildPdf(r) {
  await meetingLoadScript('js/jspdf.umd.min.js');
  const [reg, bold] = await Promise.all([fetch('fonts/roboto-400.ttf').then(meetingBase64), fetch('fonts/roboto-700.ttf').then(meetingBase64)]);
  const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' });
  doc.addFileToVFS('Roboto-Regular.ttf', reg); doc.addFont('Roboto-Regular.ttf', 'Roboto', 'normal');
  doc.addFileToVFS('Roboto-Bold.ttf', bold); doc.addFont('Roboto-Bold.ttf', 'Roboto', 'bold');
  doc.setLineHeightFactor(1.3);
  const W = 210, H = 297, M = 14, CW = W - 2 * M, GREEN = [11, 133, 96], PAD = 2, LH = 10 * 1.3 * 0.3528;
  let logo = null; if (MEETING.logo) { const p = doc.getImageProperties(MEETING.logo), w = 46; logo = { w, h: w * p.height / p.width }; }
  const BOTTOM = H - 14 - (logo ? logo.h : 0);
  let y = M;
  const footer = () => { if (logo) doc.addImage(MEETING.logo, 'PNG', W - M - logo.w, H - 10 - logo.h, logo.w, logo.h); };
  const newPage = () => { footer(); doc.addPage(); y = M; };
  function row(cells, minH = 9) {
    doc.setFontSize(10);
    const lines = cells.map(c => { doc.setFont('Roboto', c.bold ? 'bold' : 'normal'); return c.text ? doc.splitTextToSize(String(c.text), c.w - 2 * PAD) : []; });
    const h = Math.max(minH, ...lines.map(l => l.length * LH + 2 * PAD));
    if (y + h > BOTTOM) newPage();
    let x = M;
    cells.forEach((c, i) => {
      doc.setDrawColor(0); doc.setLineWidth(0.25); doc.rect(x, y, c.w, h);
      doc.setFont('Roboto', c.bold ? 'bold' : 'normal'); doc.setTextColor(...(c.color || [0, 0, 0]));
      const ty = y + (h - lines[i].length * LH) / 2 + LH * 0.75;
      if (lines[i].length) doc.text(lines[i], c.center ? x + c.w / 2 : x + PAD, ty, { align: c.center ? 'center' : 'left' });
      if (c.mark === 'p') { const cx = x + c.w / 2, cy = y + h / 2; doc.setLineWidth(0.5); doc.line(cx - 2.2, cy, cx - 0.7, cy + 1.8); doc.line(cx - 0.7, cy + 1.8, cx + 2.4, cy - 2.2); }
      else if (c.mark === 'a') { doc.setFont('Roboto', 'normal'); doc.text('-', x + c.w / 2, y + h / 2 + 1.2, { align: 'center' }); }
      x += c.w;
    });
    y += h;
  }
  function band(no, label) {
    if (y + 10 + 9 > BOTTOM) newPage();
    doc.setFillColor(...GREEN); doc.rect(M, y, CW, 10, 'F'); doc.setTextColor(255, 255, 255); doc.setFont('Roboto', 'bold'); doc.setFontSize(12);
    doc.text(no, M + 3, y + 6.8); doc.text(label, M + 15, y + 6.8); y += 10;
  }
  // Page 1: header + attendance
  if (logo) doc.addImage(MEETING.logo, 'PNG', W - M - logo.w, 9, logo.w, logo.h);
  y = 9 + (logo ? logo.h : 0) + 6;
  doc.setFillColor(...GREEN); doc.rect(70, y, W - 70, 24, 'F');
  doc.setTextColor(255, 255, 255); doc.setFont('Roboto', 'bold'); doc.setFontSize(15); doc.text(MEETING.title, 70 + (W - 70) / 2, y + 14.5, { align: 'center' });
  doc.setTextColor(60, 60, 60); doc.setFontSize(9); doc.setFont('Roboto', 'normal');
  doc.text(t('Tarih') + ': ', M, y + 9); doc.setFont('Roboto', 'bold'); doc.setTextColor(...GREEN); doc.text(meetingDateTR(r.date), M + 10, y + 9);
  doc.setFont('Roboto', 'normal'); doc.setTextColor(60, 60, 60); doc.text(`${MEETING.lessonLabel}: ${r.lesson || ''}`, M, y + 14.5);
  y += 30;
  MEETING.roles.forEach((x, i) => row([{ w: 10, text: i + 1, center: true, bold: true }, { w: 58, text: x.person }, { w: 92, text: x.role, bold: true, color: GREEN }, { w: 22, mark: r.att[x.id], center: true }]));
  // Page 2: agenda, decisions, info
  newPage();
  const list = (items, hasOwner) => {
    const shown = items.map(it => hasOwner ? it : { text: it }).filter(it => (it.text || '').trim());
    (shown.length ? shown : [{ text: '' }]).forEach((it, i) => row(hasOwner ? [{ w: 12, text: i + 1, center: true, bold: true }, { w: 136, text: it.text }, { w: 34, text: [it.owner, it.due ? `${t('Son tarih')}: ${meetingDateTR(it.due)}` : ''].filter(Boolean).join('\n'), center: true }]
      : [{ w: 12, text: i + 1, center: true, bold: true }, { w: 170, text: it.text }], 12));
  };
  band(t('NO'), t('GÜNDEM'));
  if ((r.agendaTitle || '').trim()) row([{ w: 12, text: '' }, { w: 170, text: r.agendaTitle, bold: true }]);
  list(r.agenda, false); y += 6;
  band(t('NO'), t('KARAR')); list(r.decisions, true); y += 6;
  band(t('NO'), t('BİLGİLENDİRME')); list(r.infos, true);
  footer();
  return doc.output('blob');
}
// Returns 'shared' | 'cancelled' | 'saved' (Android app, Documents folder) | 'downloaded'
async function meetingDeliver(blob, name) {
  const file = new File([blob], name, { type: blob.type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); return 'shared'; } catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; throw e; }
  }
  const fs = FS(), share = window.capEklenti && window.capEklenti('Share');
  if (fs && share) {   // Android app: write to the cache folder, then open the system share sheet
    try {
      const { uri } = await fs.writeFile({ directory: 'CACHE', path: name, data: await meetingBase64(blob), recursive: true });
      await share.share({ title: name, files: [uri] }); return 'shared';
    } catch (e) { if (/cancel/i.test((e && e.message) || '')) return 'cancelled'; }   // any other failure: save to Documents below
  }
  if (fs) { await fs.writeFile({ directory: 'DOCUMENTS', path: name, data: await meetingBase64(blob), recursive: true }); return 'saved'; }
  const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'downloaded';
}
async function meetingSharePdf(r) {
  toast(t('PDF hazırlanıyor…'));
  try {
    const name = `Toplanti-${r.date}.pdf`, how = await meetingDeliver(await meetingBuildPdf(r), name);
    if (how === 'saved') toast(t('Belgeler klasörüne kaydedildi: {0}', name)); else if (how === 'downloaded') toast(t('PDF indirildi.'));
  } catch (e) { window.__meetingError = e; toast(t('PDF oluşturulamadı.')); }
}

// ------------------------------------------------------------ deadline reminders (Android local notifications)
// Ids 7300–7399 are reserved for meeting reminders. All of them are cancelled and re-created on every change, app open and return to the app.
const MEETING_NOTIF_BASE = 7300, MEETING_NOTIF_MAX = 100;
let meetingSyncTimer = null, meetingSyncAsk = false;
function meetingQueueSync(ask) { meetingSyncAsk = meetingSyncAsk || ask; clearTimeout(meetingSyncTimer); meetingSyncTimer = setTimeout(async () => { const a = meetingSyncAsk; meetingSyncAsk = false; await meetingSyncReminders(a); await meetingSyncBackupReminder(a); }, 800); }
// Used when local data is erased (account deletion)
async function meetingCancelReminders() {
  clearTimeout(meetingSyncTimer);
  const ln = window.capEklenti && window.capEklenti('LocalNotifications'); if (!ln) return;
  try { await ln.cancel({ notifications: [...Array.from({ length: MEETING_NOTIF_MAX }, (_, i) => ({ id: MEETING_NOTIF_BASE + i })), { id: MEETING_BACKUP_NOTIF }] }); } catch (e) { }
}
async function meetingSyncReminders(ask) {
  const ln = window.capEklenti && window.capEklenti('LocalNotifications'); if (!ln) return false;
  try {
    await ln.cancel({ notifications: Array.from({ length: MEETING_NOTIF_MAX }, (_, i) => ({ id: MEETING_NOTIF_BASE + i })) });
    if (isChildProfile()) return true;   // decision texts must not appear while a child uses the phone
    const items = meetingOpenDecisions().filter(x => x.d.due); if (!items.length) return true;
    let perm = await ln.checkPermissions(); if (perm.display !== 'granted' && ask) perm = await ln.requestPermissions();
    if (perm.display !== 'granted') { if (ask) toast(t('Bildirim izni verilmedi. Telefon ayarlarından Kur\'an Yolum için bildirimlere izin ver.')); return false; }
    const list = []; let id = MEETING_NOTIF_BASE;
    for (const { d } of items) for (const [before, title] of [[1, t('Yarın son gün')], [0, t('Bugün son gün')]]) {
      const at = new Date(d.due + 'T09:00:00'); at.setDate(at.getDate() - before);
      if (at.getTime() <= Date.now() + 60000 || id >= MEETING_NOTIF_BASE + MEETING_NOTIF_MAX) continue;
      const body = d.text.length > 110 ? d.text.slice(0, 110) + '…' : d.text;
      list.push({ id: id++, title, body: d.owner ? `${body} — ${d.owner}` : body, schedule: { at, allowWhileIdle: true }, isExactNotification: false, extra: { git: 'meetings' } });
    }
    if (list.length) await ln.schedule({ notifications: list });
    return true;
  } catch (e) { return false; }
}
// One reminder (id 7400) 24 hours after the first change that has no backup yet; cancelled once a backup is made
const MEETING_BACKUP_NOTIF = 7400;
async function meetingSyncBackupReminder(ask) {
  const ln = window.capEklenti && window.capEklenti('LocalNotifications'); if (!ln) return;
  try {
    await ln.cancel({ notifications: [{ id: MEETING_BACKUP_NOTIF }] });
    if (isChildProfile() || !MEETING.dirty || !MEETING.dirtySince || !MEETING.reports.length) return;
    const at = new Date(MEETING.dirtySince + 24 * 3600 * 1000); if (at.getTime() <= Date.now() + 60000) return;
    let perm = await ln.checkPermissions(); if (perm.display !== 'granted' && ask) perm = await ln.requestPermissions(); if (perm.display !== 'granted') return;
    await ln.schedule({ notifications: [{ id: MEETING_BACKUP_NOTIF, title: t('Toplantı yedeği'), body: t('Son değişikliklerin yedeği alınmadı. Yedeklemek için dokun.'), schedule: { at, allowWhileIdle: true }, isExactNotification: false, extra: { git: 'meetings' } }] });
  } catch (e) { }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') meetingQueueSync(false); });
meetingQueueSync(false);

// ------------------------------------------------------------ backup / restore (one JSON file)
// The whole meeting data without the device-only backup bookkeeping
const meetingExport = () => ({ app: 'tecvid-meetings', v: 1, data: Object.assign({}, MEETING, { dirty: undefined, dirtySince: undefined, lastBackup: undefined }) });
const meetingHasData = () => localStorage.getItem(MEETING_KEY) !== null;
async function meetingBackup() {
  try {
    const name = `toplanti-yedek-${localDateKey(new Date())}.json`, how = await meetingDeliver(new Blob([JSON.stringify(meetingExport())], { type: 'application/json' }), name);
    if (how === 'cancelled') return;   // a cancelled share sheet does not count as a backup
    if (how === 'saved') toast(t('Belgeler klasörüne kaydedildi: {0}', name)); else if (how === 'downloaded') toast(t('Yedek indirildi.'));
    MEETING.lastBackup = Date.now(); MEETING.dirty = false; meetingQueueSync(false); try { localStorage.setItem(MEETING_KEY, JSON.stringify(MEETING)); } catch (e) { }
    if (document.querySelector('#mtBackup')) renderScreen();
  } catch (e) { toast(t('Yedek alınamadı.')); }
}
// Merge by meeting id: meetings already on this phone are kept as they are, missing ones are added.
// Roles, title and logo come from the backup only when this phone has no meetings yet (fresh install).
function meetingMerge(data) {
  const str = v => typeof v === 'string' ? v : '', list = v => Array.isArray(v) ? v : [], isId = v => typeof v === 'string' && /^[\w-]{1,40}$/.test(v);
  const isDate = v => /^\d{4}-\d{2}-\d{2}$/.test(str(v)) ? v : '';
  const had = new Set(MEETING.reports.map(r => r.id)), fresh = !MEETING.reports.length; let added = 0;
  for (const r of list(data.reports)) {
    if (!r || !isId(r.id) || had.has(r.id)) continue;
    had.add(r.id);
    MEETING.reports.push({ id: r.id, date: isDate(r.date), lesson: str(r.lesson), agendaTitle: str(r.agendaTitle), att: r.att && typeof r.att === 'object' ? Object.fromEntries(Object.entries(r.att).filter(([, v]) => v === 'p' || v === 'a')) : {},
      agenda: list(r.agenda).map(str), decisions: list(r.decisions).map(d => ({ text: str(d && d.text), owner: str(d && d.owner), due: isDate(d && d.due), done: !!(d && d.done) })), infos: list(r.infos).map(d => ({ text: str(d && d.text), owner: str(d && d.owner) })) }); added++;
  }
  if (fresh) {
    const roles = list(data.roles).filter(x => x && isId(x.id)).map(x => ({ id: x.id, role: str(x.role), person: str(x.person) }));
    if (roles.length) MEETING.roles = roles; if (str(data.title)) MEETING.title = data.title; if (str(data.lessonLabel)) MEETING.lessonLabel = data.lessonLabel; if (/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(str(data.logo))) MEETING.logo = data.logo;
  }
  return added;
}
async function meetingRestore(file) {
  try {
    const j = JSON.parse(await file.text()); if (!j || j.app !== 'tecvid-meetings' || !j.data) throw new Error('format');
    const added = meetingMerge(j.data); meetingSave(); toast(t('{0} toplantı geri yüklendi.', added)); renderScreen();
  } catch (e) { toast(t('Bu dosya bir toplantı yedeği değil.')); }
}
