// Registration form behaviour: dynamic student rows, live total, submit.
import { callCreateRegistration } from './firebase.js';
import { formatGbp, totalPence } from './pricing.js';

const MAX_STUDENTS = 10;
const CHECKOUT_PREFIX = 'https://checkout.stripe.com/';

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
  form.hidden = false;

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

    const method = data.get('method');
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
        if (typeof res.checkoutUrl === 'string' && res.checkoutUrl.startsWith(CHECKOUT_PREFIX)) {
          location.assign(res.checkoutUrl);
          return;
        }
        throw new Error('invalid-checkout-url');
      }
      location.assign(method === 'cash' ? 'sonuc.html?ok=1&cash=1' : 'sonuc.html?ok=1');
    } catch (err) {
      // Server HttpsError messages are Turkish and meant for the user.
      const known = err && err.code && err.message && !/^internal$/i.test(err.message);
      showError(known ? err.message : 'Kayıt tamamlanamadı. Lütfen tekrar deneyin.');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Kaydı tamamla';
    }
  });
}
