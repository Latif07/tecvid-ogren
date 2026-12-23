// Pure registration validation and amount calculation (no I/O).
export const MAX_STUDENTS = 10;
const MAX_NAME = 100;
const MAX_NOTES = 500;
const METHODS = ['card', 'cash'];

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const fail = (error) => ({ ok: false, error });

export function calcAmount(studentCount, pricePerStudent) {
  return studentCount * pricePerStudent;
}

function cleanName(v, label) {
  if (typeof v !== 'string' || !v.trim()) return { error: `${label} boş olamaz.` };
  const s = v.trim();
  if (s.length > MAX_NAME) return { error: `${label} en fazla ${MAX_NAME} karakter olabilir.` };
  return { value: s };
}

export function validateRegistration(input) {
  if (!isObj(input)) return fail('Geçersiz kayıt bilgisi.');
  const { guardian, students, method } = input;

  if (!isObj(guardian)) return fail('Veli bilgileri eksik.');
  const gName = cleanName(guardian.name, 'Veli adı');
  if (gName.error) return fail(gName.error);

  const phone = typeof guardian.phone === 'string' ? guardian.phone.trim() : '';
  if (!/^[0-9 +\-()]{7,20}$/.test(phone)) {
    return fail('Telefon numarası geçersiz (7-20 karakter; rakam, boşluk, +, -, parantez).');
  }
  const email = typeof guardian.email === 'string' ? guardian.email.trim() : '';
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return fail('E-posta adresi geçersiz.');
  }

  if (!Array.isArray(students) || students.length < 1) return fail('En az bir öğrenci eklenmeli.');
  if (students.length > MAX_STUDENTS) return fail(`En fazla ${MAX_STUDENTS} öğrenci eklenebilir.`);

  const outStudents = [];
  for (let i = 0; i < students.length; i++) {
    const s = students[i];
    const n = i + 1;
    if (!isObj(s)) return fail(`${n}. öğrenci bilgisi geçersiz.`);
    const name = cleanName(s.name, `${n}. öğrenci adı`);
    if (name.error) return fail(name.error);
    if (!Number.isInteger(s.age) || s.age < 0 || s.age > 120) {
      return fail(`${n}. öğrencinin yaşı 0-120 arasında bir tam sayı olmalı.`);
    }
    let notes = '';
    if (s.notes !== undefined && s.notes !== null) {
      if (typeof s.notes !== 'string') return fail(`${n}. öğrenci notu geçersiz.`);
      notes = s.notes.trim();
      if (notes.length > MAX_NOTES) return fail(`${n}. öğrenci notu en fazla ${MAX_NOTES} karakter olabilir.`);
    }
    outStudents.push({ name: name.value, age: s.age, notes });
  }

  if (!METHODS.includes(method)) return fail('Ödeme yöntemi geçersiz (kart veya nakit).');

  return {
    ok: true,
    value: {
      guardian: { name: gName.value, phone, email },
      students: outStudents,
      method,
    },
  };
}
