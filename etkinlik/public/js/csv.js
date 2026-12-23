// Pure CSV helpers (no DOM, no CDN imports) so they can run under node --test.
import { formatGbp } from './pricing.js';

export const PAYMENT_LABELS = { unpaid: 'Ödenmedi', paid: 'Ödendi', refunded: 'İade edildi' };
export const METHOD_LABELS = { card: 'Kart', cash: 'Nakit' };
export const STATUS_LABELS = { active: 'Aktif', cancelled: 'İptal' };

const FORMULA_START = /^[=+\-@\t\r]/;

function cell(value) {
  let s = value === null || value === undefined ? '' : String(value);
  if (FORMULA_START.test(s)) s = `'${s}`; // formula-injection guard, applied before quoting
  return `"${s.replace(/"/g, '""')}"`;
}

// Every cell is quoted; rows are joined with CRLF. Empty list -> ''.
export function toCsv(rows) {
  return rows.map((r) => r.map(cell).join(',')).join('\r\n');
}

// Excel needs a BOM to read UTF-8 (Turkish characters). Only the download helper adds it.
export const withBom = (text) => `\uFEFF${text}`;

export const CSV_HEADER = [
  'Etkinlik', 'Veli adı', 'Telefon', 'E-posta', 'Öğrenci adı', 'Yaş', 'Not',
  'Ödeme yöntemi', 'Ödeme durumu', 'Kayıt durumu', 'Kayıt tutarı',
];

// Header row + one row per student; guardian and payment columns repeat per student.
// The amount column is the whole registration's amount (repeated), not a per-student share.
export function registrationsToRows(regs, eventTitle) {
  const rows = [CSV_HEADER];
  for (const r of regs) {
    const g = r.guardian || {};
    for (const s of r.students || []) {
      rows.push([
        eventTitle, g.name, g.phone, g.email, s.name, s.age, s.notes || '',
        METHOD_LABELS[r.method] || r.method || '',
        PAYMENT_LABELS[r.paymentStatus] || r.paymentStatus || '',
        STATUS_LABELS[r.status] || r.status || '',
        formatGbp(r.amount || 0),
      ]);
    }
  }
  return rows;
}
