// Pure admin helpers (no DOM, no CDN imports). Limits mirror functions/src/registration.js.
import { formatGbp } from './pricing.js';

export const MAX_STUDENTS = 10;
export const MAX_NAME = 100;
export const MAX_NOTES = 500;
export const MIN_CARD_PENCE = 30; // Stripe minimum charge in GBP

// "15.00" / "15" / "0" -> pence. Rejects negative, >2 decimals, NaN, and 0 < price < £0.30.
export function parsePricePence(text) {
  const s = String(text ?? '').trim().replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return { error: 'Ücret geçersiz (örn. 15.00; en fazla 2 ondalık, negatif olamaz).' };
  const [whole, frac = ''] = s.split('.');
  const pence = Number(whole) * 100 + Number(frac.padEnd(2, '0'));
  if (!Number.isSafeInteger(pence)) return { error: 'Ücret geçersiz.' };
  if (pence > 0 && pence < MIN_CARD_PENCE) return { error: 'Ücret £0.30\'dan az olamaz (Stripe alt sınırı); ücretsiz için 0 girin.' };
  return { value: pence };
}

// Empty -> null (no limit); otherwise a positive integer.
export function parseCapacity(text) {
  const s = String(text ?? '').trim();
  if (s === '') return { value: null };
  if (!/^\d+$/.test(s) || Number(s) < 1) return { error: 'Kapasite pozitif bir tam sayı olmalı.' };
  return { value: Number(s) };
}

// Returns an error message or null.
export function validateEdit({ guardian, students }) {
  const name = (guardian.name || '').trim();
  if (!name) return 'Veli adı boş olamaz.';
  if (name.length > MAX_NAME) return `Veli adı en fazla ${MAX_NAME} karakter olabilir.`;
  if (!/^[0-9 +\-()]{7,20}$/.test((guardian.phone || '').trim())) return 'Telefon numarası geçersiz (7-20 karakter; rakam, boşluk, +, -, parantez).';
  const email = (guardian.email || '').trim();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'E-posta adresi geçersiz.';
  if (!students.length) return 'En az bir öğrenci olmalı.';
  if (students.length > MAX_STUDENTS) return `En fazla ${MAX_STUDENTS} öğrenci olabilir.`;
  for (let i = 0; i < students.length; i++) {
    const s = students[i];
    const n = i + 1;
    const sn = (s.name || '').trim();
    if (!sn) return `${n}. öğrenci adı boş olamaz.`;
    if (sn.length > MAX_NAME) return `${n}. öğrenci adı en fazla ${MAX_NAME} karakter olabilir.`;
    if (!Number.isInteger(s.age) || s.age < 0 || s.age > 120) return `${n}. öğrencinin yaşı 0-120 arasında bir tam sayı olmalı.`;
    if ((s.notes || '').trim().length > MAX_NOTES) return `${n}. öğrenci notu en fazla ${MAX_NOTES} karakter olabilir.`;
  }
  return null;
}

export const recomputeAmount = (studentCount, pricePerStudent) => studentCount * pricePerStudent;

// Money actually received (pence); records without amountPaid count as paid in full.
export const paidAmount = (reg) => reg.amountPaid ?? reg.amount ?? 0;

// Amount cell of a registration row.
export function amountText(reg) {
  const amount = reg.amount || 0;
  if (typeof reg.amountPaid === 'number' && reg.amountPaid !== amount) {
    return `ödenen ${formatGbp(reg.amountPaid)} / tutar ${formatGbp(amount)}`;
  }
  return formatGbp(amount);
}

// Cancelled registrations are excluded from every figure.
export function summarize(regs) {
  const out = { registrations: 0, students: 0, paid: 0, unpaid: 0 };
  for (const r of regs) {
    if (r.status === 'cancelled') continue;
    out.registrations += 1;
    out.students += r.studentCount || 0;
    if (r.paymentStatus === 'paid') out.paid += paidAmount(r);
    else if (r.paymentStatus === 'unpaid') out.unpaid += r.amount || 0;
  }
  return out;
}

const lower = (s) => String(s ?? '').toLocaleLowerCase('tr');

// Guardian/student name, phone, email contains (Turkish-aware, case-insensitive).
export function matchesSearch(reg, query) {
  const q = lower(query).trim();
  if (!q) return true;
  const g = reg.guardian || {};
  const hay = [g.name, g.phone, g.email, ...(reg.students || []).map((s) => s.name)];
  return hay.some((h) => lower(h).includes(q));
}

export function activeStudentsExcept(regs, exceptId) {
  return regs.filter((r) => r.status === 'active' && r.id !== exceptId)
    .reduce((sum, r) => sum + (r.studentCount || 0), 0);
}
