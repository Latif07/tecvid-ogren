// Admin panel UI. Data access lives in admin-data.js, pure logic in admin-logic.js / csv.js.
// All data is rendered with textContent only.
import * as data from './admin-data.js';
import { formatGbp } from './pricing.js';
import { formatDate } from './dates.js';
import {
  MAX_STUDENTS, parsePricePence, parseCapacity, validateEdit, recomputeAmount, summarize,
  matchesSearch, activeStudentsExcept, paidAmount, amountText,
} from './admin-logic.js';
import {
  toCsv, withBom, registrationsToRows, PAYMENT_LABELS, METHOD_LABELS, STATUS_LABELS,
} from './csv.js';

const $ = (id) => document.getElementById(id);

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  Object.assign(node, props);
  node.append(...children);
  return node;
}

const state = { events: [], event: null, regs: [], editing: null };

function showError(text) {
  const box = $('error');
  box.textContent = text;
  if (text) box.focus();
}

const SAVE_ERROR = 'İşlem tamamlanamadı. Bağlantıyı ve yetkinizi kontrol edip tekrar deneyin.';

async function run(fn) {
  showError('');
  try { return await fn(); } catch (err) {
    console.error(err);
    showError(SAVE_ERROR);
    return undefined;
  }
}

// ---- auth ----
function showLoggedOut() { $('login').hidden = false; $('panel').hidden = true; }

async function showPanel(user) {
  $('login').hidden = true;
  $('panel').hidden = false;
  $('who').textContent = user.email || '';
  await run(loadEvents);
}

$('login').addEventListener('submit', async (e) => {
  e.preventDefault();
  showError('');
  const btn = $('l-submit');
  btn.disabled = true;
  try {
    await data.login($('l-email').value.trim(), $('l-pass').value); // watchAdmin shows the panel
    $('l-pass').value = '';
  } catch (err) {
    showError(err.code === 'not-admin' ? 'Yetkiniz yok.' : 'Giriş başarısız. E-posta veya şifre hatalı.');
  } finally { btn.disabled = false; }
});

$('logout').addEventListener('click', async () => {
  try { await data.logout(); } catch (err) { console.error(err); }
  location.reload(); // drops children's data from the DOM and memory
});

// ---- events ----
async function loadEvents() {
  state.events = await data.listEvents();
  renderEvents();
}

function renderEvents() {
  const box = $('events');
  box.replaceChildren();
  if (!state.events.length) box.append(el('p', { className: 'muted' }, 'Henüz etkinlik yok.'));
  for (const ev of state.events) {
    const current = state.event && state.event.id === ev.id;
    const label = el('span', {},
      `${ev.title || ''} `,
      el('span', { className: 'badge' }, ev.status === 'open' ? 'Açık' : 'Kapalı'),
      el('span', { className: 'muted' }, ` ${formatDate(ev.date)} · ${formatGbp(ev.pricePerStudent || 0)}`));
    const regsBtn = el('button', { type: 'button', className: 'btn' }, 'Kayıtlar');
    const editBtn = el('button', { type: 'button', className: 'btn secondary' }, 'Düzenle');
    regsBtn.addEventListener('click', () => run(() => selectEvent(ev)));
    editBtn.addEventListener('click', () => openEventForm(ev));
    box.append(el('div', { className: `event-item${current ? ' current' : ''}` }, label,
      el('span', { className: 'row' }, regsBtn, editBtn)));
  }
}

const pad = (n) => String(n).padStart(2, '0');
function toLocalInput(value) {
  const d = value && typeof value.toDate === 'function' ? value.toDate() : new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

let editingEventId = null;
function openEventForm(ev) {
  editingEventId = ev ? ev.id : null;
  $('event-form-title').textContent = ev ? 'Etkinliği düzenle' : 'Yeni etkinlik';
  $('e-title').value = ev ? ev.title || '' : '';
  $('e-desc').value = ev ? ev.description || '' : '';
  $('e-date').value = ev ? toLocalInput(ev.date) : '';
  $('e-loc').value = ev ? ev.location || '' : '';
  $('e-price').value = ev ? (ev.pricePerStudent / 100).toFixed(2) : '';
  $('e-cap').value = ev && typeof ev.capacity === 'number' ? String(ev.capacity) : '';
  $('e-status').value = ev ? ev.status : 'open';
  $('event-form').hidden = false;
  $('e-title').focus();
}

$('new-event').addEventListener('click', () => openEventForm(null));
$('e-cancel').addEventListener('click', () => { $('event-form').hidden = true; });

$('event-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = $('e-submit');
  if (btn.disabled) return;
  showError('');
  const title = $('e-title').value.trim();
  if (!title) { showError('Etkinlik adı boş olamaz.'); return; }
  const date = new Date($('e-date').value);
  if (Number.isNaN(date.getTime())) { showError('Tarih geçersiz.'); return; }
  const price = parsePricePence($('e-price').value);
  if (price.error) { showError(price.error); return; }
  const cap = parseCapacity($('e-cap').value);
  if (cap.error) { showError(cap.error); return; }
  btn.disabled = true; // a double click must not create two events
  await run(async () => {
    const id = await data.saveEvent(editingEventId, {
      title, description: $('e-desc').value.trim(), date, location: $('e-loc').value.trim(),
      pricePerStudent: price.value, capacity: cap.value, status: $('e-status').value,
    });
    await loadEvents();
    $('event-form').hidden = true;
    if (state.event && state.event.id === id) await selectEvent(state.events.find((x) => x.id === id));
  }).finally(() => { btn.disabled = false; });
});

// ---- registrations ----
async function selectEvent(ev) {
  state.event = ev;
  state.regs = await data.listRegistrations(ev.id);
  $('regs-title').textContent = `Kayıtlar: ${ev.title || ''}`;
  $('regs-section').hidden = false;
  renderEvents();
  renderRegs();
}

function visibleRegs() {
  const pf = $('pf').value;
  const q = $('q').value;
  return state.regs.filter((r) => (!pf || r.paymentStatus === pf) && matchesSearch(r, q));
}

function renderSummary() {
  const s = summarize(state.regs);
  $('summary').textContent = `${s.registrations} kayıt · ${s.students} öğrenci · ödenen ${formatGbp(s.paid)} · ödenmeyen ${formatGbp(s.unpaid)}`;
}

function actionButton(text, handler, secondary = true) {
  const b = el('button', { type: 'button', className: `btn${secondary ? ' secondary' : ''}` }, text);
  b.addEventListener('click', () => run(handler));
  return b;
}

async function change(target, fn) {
  await fn(target);
  state.regs = await data.listRegistrations(state.event.id);
  renderRegs();
}

function rowActions(r) {
  const box = el('div', { className: 'actions' });
  if (r.status === 'active' && r.paymentStatus === 'unpaid' && r.method === 'cash') {
    box.append(actionButton('Nakit ödendi', async () => {
      if (!confirm('Bu kayıt nakit ödendi olarak işaretlensin mi?')) return;
      await change(r, data.markCashPaid);
    }, false));
  }
  if (r.paymentStatus === 'paid') {
    box.append(actionButton('İade edildi', async () => {
      if (!confirm('Ödeme "iade edildi" olarak işaretlensin mi?\n\nBu yalnızca kaydı günceller; iadenin kendisini Stripe panelinden yapmalısınız.')) return;
      await change(r.id, data.markRefunded);
    }));
  }
  if (r.status === 'active') {
    box.append(actionButton('İptal et', async () => {
      if (!confirm('Bu kayıt iptal edilsin mi?' + (r.paymentStatus === 'paid' ? '\n\nÖdeme alınmış; iade için ayrıca "İade edildi" işaretleyin ve Stripe panelinden iade edin.' : ''))) return;
      await change(r.id, data.cancelRegistration);
    }));
  }
  const edit = el('button', { type: 'button', className: 'btn secondary' }, 'Düzenle');
  edit.addEventListener('click', () => openEdit(r));
  box.append(edit);
  return box;
}

function td(label, ...children) {
  const c = el('td');
  c.dataset.label = label;
  c.append(...children);
  return c;
}

function renderRegs() {
  renderSummary();
  const body = $('regs').tBodies[0];
  body.replaceChildren();
  const list = visibleRegs();
  $('empty').hidden = list.length > 0;
  for (const r of list) {
    const g = r.guardian || {};
    const students = el('ul', {}, ...(r.students || []).map((s) =>
      el('li', {}, `${s.name} (${s.age})${s.notes ? ` – ${s.notes}` : ''}`)));
    const tr = el('tr', { className: r.status === 'cancelled' ? 'cancelled' : '' },
      td('Veli', el('strong', {}, g.name || ''), el('br'), g.phone || '', el('br'), g.email || ''),
      td('Öğrenciler', students),
      td('Yöntem', METHOD_LABELS[r.method] || r.method || ''),
      td('Ödeme', PAYMENT_LABELS[r.paymentStatus] || r.paymentStatus || ''),
      td('Tutar', amountText(r)),
      td('Durum', STATUS_LABELS[r.status] || r.status || ''),
      td('İşlemler', rowActions(r)));
    body.append(tr);
  }
}

$('q').addEventListener('input', renderRegs);
$('pf').addEventListener('change', renderRegs);

// CSV download (BOM so Excel reads Turkish characters).
$('csv').addEventListener('click', () => {
  if (!state.event) return;
  const text = withBom(toCsv(registrationsToRows(state.regs, state.event.title || '')));
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  const a = el('a', { href: url, download: 'kayitlar.csv' });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

// ---- edit dialog ----
function studentFieldset(s, n) {
  const name = el('input', { name: 'sname', maxLength: 100, value: s.name || '', id: `es-name-${n}` });
  const age = el('input', { name: 'sage', type: 'number', min: 0, max: 120, step: 1, inputMode: 'numeric', value: s.age ?? '', id: `es-age-${n}` });
  const notes = el('textarea', { name: 'snotes', maxLength: 500, value: s.notes || '', id: `es-notes-${n}` });
  const remove = el('button', { type: 'button', className: 'btn secondary remove' }, 'Çıkar');
  const fs = el('fieldset', {},
    el('div', { className: 'student-head' }, el('legend'), remove),
    el('label', { htmlFor: `es-name-${n}` }, 'Ad soyad'), name,
    el('label', { htmlFor: `es-age-${n}` }, 'Yaş'), age,
    el('label', { htmlFor: `es-notes-${n}` }, 'Not'), notes);
  remove.addEventListener('click', () => { fs.remove(); refreshEdit(); });
  return fs;
}

let studentCounter = 0;
const editRows = () => [...$('edit-students').querySelectorAll('fieldset')];

function refreshEdit() {
  const rows = editRows();
  rows.forEach((row, i) => {
    row.querySelector('legend').textContent = `${i + 1}. öğrenci`;
    row.querySelector('.remove').hidden = rows.length <= 1;
  });
  $('edit-add').disabled = rows.length >= MAX_STUDENTS;
  const price = state.event.pricePerStudent || 0;
  const newAmount = recomputeAmount(rows.length, price);
  const changed = rows.length !== state.editing.studentCount;
  $('edit-amount').textContent = changed
    ? `Yeni tutar: ${formatGbp(newAmount)} (öğrenci sayısı değişti; etkinliğin güncel ücreti kullanılır)`
    : `Tutar: ${formatGbp(state.editing.amount || 0)} (değişmez)`;
}

function openEdit(r) {
  state.editing = r;
  $('edit-error').textContent = '';
  const g = r.guardian || {};
  $('g-name').value = g.name || '';
  $('g-phone').value = g.phone || '';
  $('g-email').value = g.email || '';
  $('edit-students').replaceChildren(...(r.students || []).map((s) => studentFieldset(s, ++studentCounter)));
  refreshEdit();
  $('edit-dialog').showModal();
}

$('edit-add').addEventListener('click', () => {
  if (editRows().length >= MAX_STUDENTS) return;
  $('edit-students').append(studentFieldset({}, ++studentCounter));
  refreshEdit();
});
$('edit-cancel').addEventListener('click', () => $('edit-dialog').close());

$('edit-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const r = state.editing;
  const guardian = { name: $('g-name').value.trim(), phone: $('g-phone').value.trim(), email: $('g-email').value.trim() };
  const students = editRows().map((row) => {
    const ageRaw = row.querySelector('[name=sage]').value.trim();
    return {
      name: row.querySelector('[name=sname]').value.trim(),
      age: ageRaw === '' ? NaN : Number(ageRaw),
      notes: row.querySelector('[name=snotes]').value.trim(),
    };
  });
  const err = validateEdit({ guardian, students });
  $('edit-error').textContent = err || '';
  if (err) return;

  const patch = { guardian, students };
  const count = students.length;
  if (count !== r.studentCount) {
    const price = state.event.pricePerStudent || 0;
    patch.studentCount = count;
    patch.amount = recomputeAmount(count, price);
    let msg = `Öğrenci sayısı ${r.studentCount} -> ${count}. Tutar ${formatGbp(r.amount || 0)} -> ${formatGbp(patch.amount)} olarak yeniden hesaplanacak (etkinliğin güncel ücreti).`;
    const cap = state.event.capacity;
    if (typeof cap === 'number' && r.status === 'active' && activeStudentsExcept(state.regs, r.id) + count > cap) {
      msg += `\n\nUyarı: etkinlik kapasitesi (${cap}) aşılacak.`;
    }
    if (r.paymentStatus === 'paid') {
      patch.amountPaid = paidAmount(r); // pins older records that have no amountPaid yet
      msg += `\n\nBu kayıt ödenmiş; fark için ayrıca işlem yapmanız gerekebilir. Ödenen tutar (${formatGbp(patch.amountPaid)}) kayıtlı haliyle kalır.`;
    }
    if (!confirm(`${msg}\n\nDevam edilsin mi?`)) return;
  }
  try {
    await data.updateRegistration(r.id, patch);
  } catch (saveErr) {
    // The page-level error box is hidden behind the modal dialog.
    console.error(saveErr);
    $('edit-error').textContent = SAVE_ERROR;
    $('edit-error').scrollIntoView({ block: 'nearest' });
    return;
  }
  $('edit-dialog').close();
  await run(async () => {
    state.regs = await data.listRegistrations(state.event.id);
    renderRegs();
  });
});

// ---- start ----
data.watchAdmin((user, reason) => {
  if (user) { showError(''); showPanel(user); } else {
    showLoggedOut();
    if (reason === 'not-admin') showError('Yetkiniz yok.');
    if (reason === 'error') showError('Bağlantı hatası, lütfen tekrar deneyin.');
  }
});
