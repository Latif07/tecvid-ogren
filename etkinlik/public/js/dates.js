// Display helper shared by the pages. Handles Firestore Timestamp, Date, ISO string.
export function formatDate(value) {
  const d = value && typeof value.toDate === 'function' ? value.toDate() : new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('tr-TR', { dateStyle: 'long', timeStyle: 'short' });
}
