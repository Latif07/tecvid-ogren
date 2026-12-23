// Registration form behaviour: dynamic student rows, live total, submit.
import { callCreateRegistration } from './firebase.js';
import { formatGbp, totalPence } from './pricing.js';
import { isCheckoutUrl, saveCheckoutUrl } from './checkout-url.js';

const MAX_STUDENTS = 10;

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  Object.assign(node, props);
  node.append(...children);
  return node;
}

function field(label, id, input) {
  input.id = id;
  return [el('label', { htmlFor: id }, label), input];
}

export function initRegisterForm(ev) {
  const form = document.getElementById('form');
  const studentsBox = document.getElementById('students');
  const addBtn = document.getElementById('add');
  const totalEl = document.getElementById('total');
  const errorEl = document.getElementById('error');
  const submitBtn = document.getElementById('submit');
  const submitLabel = submitBtn.textContent;
  const isFree = ev.pricePerStudent === 0;
  let counter = 0;

  const rows = () => [...studentsBox.querySelectorAll('fieldset')];
  const showError = (text) => { errorEl.textContent = text; if (text) errorEl.focus(); };

  function refresh() {
    const list = rows();
    list.forEach((row, i) => {
      row.querySelector('legend').textContent = `${i + 1}. öğrenci`;
      const rm = row.querySelector('.remove');
      rm.hidden = list.length <= 1;
    });
    addBtn.disabled = list.length >= MAX_STUDENTS;
    totalEl.textContent = formatGbp(totalPence(list.length, ev.pricePerStudent || 0));
  }

  function addStudent() {
    if (rows().length >= MAX_STUDENTS) return;
    const n = ++counter;
    const name = el('input', { name: 'sname', autocomplete: 'off', maxLength: 100, required: true });
    const age = el('input', { name: 'sage', type: 'number', min: 0, max: 120, step: 1, inputMode: 'numeric', required: true });
    const notes = el('textarea', { name: 'snotes', maxLength: 500 });
    const remove = el('button', { type: 'button', className: 'btn secondary remove' }, 'Çıkar');
    const row = el('fieldset', {},
      el('div', { className: 'student-head' }, el('legend'), remove),
      ...field('Ad soyad', `s-name-${n}`, name),
      ...field('Yaş', `s-age-${n}`, age),
      ...field('Not (alerji vb., isteğe bağlı)', `s-notes-${n}`, notes));
    remove.addEventListener('click', () => { row.remove(); refresh(); });
    studentsBox.append(row);
    refresh();
  }

  addBtn.addEventListener('click', addStudent);
  addStudent();
  document.getElementById('method-box').hidden = isFree;
  form.hidden = false;

  const enableSubmit = () => { submitBtn.disabled = false; submitBtn.textContent = submitLabel; };
  // Back from Stripe via the back/forward cache: the page returns with the button still disabled.
  window.addEventListener('pageshow', (e) => { if (e.persisted) enableSubmit(); });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (submitBtn.disabled) return;
    showError('');
    const data = new FormData(form);
    const students = rows().map((row) => {
      const ageRaw = row.querySelector('[name=sage]').value.trim();
      return {
        name: row.querySelector('[name=sname]').value.trim(),
        age: ageRaw === '' ? NaN : Number(ageRaw),
        notes: row.querySelector('[name=snotes]').value.trim(),
      };
    });
    const bad = students.findIndex((s) => !Number.isInteger(s.age));
    if (bad >= 0) { showError(`${bad + 1}. öğrencinin yaşı tam sayı olmalı.`); return; }

    // Free events have no payment step; the server marks zero-total registrations as paid.
    const method = isFree ? 'cash' : data.get('method');
    const payload = {
      eventId: ev.id,
      guardian: {
        name: data.get('name').trim(),
        phone: data.get('phone').trim(),
        email: data.get('email').trim(),
      },
      students,
      method,
    };

    submitBtn.disabled = true;
    submitBtn.textContent = 'Gönderiliyor…';
    try {
      const res = await callCreateRegistration(payload);
      if (res.checkoutUrl) {
        if (isCheckoutUrl(res.checkoutUrl)) {
          saveCheckoutUrl(res.checkoutUrl);
          location.assign(res.checkoutUrl);
          return;
        }
        throw new Error('invalid-checkout-url');
      }
      const kind = isFree ? '&free=1' : method === 'cash' ? '&cash=1' : '';
      location.assign(`sonuc.html?ok=1${kind}`);
    } catch (err) {
      // Server HttpsError messages are Turkish and meant for the user.
      const known = err && err.code && err.message && !/^internal$/i.test(err.message);
      showError(known ? err.message : 'Kayıt tamamlanamadı. Lütfen tekrar deneyin.');
      enableSubmit();
    }
  });
}
