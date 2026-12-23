// Date helpers shared by the pages (no DOM, no CDN imports). They handle Firestore Timestamp, Date, ISO string.
export function formatDate(value) {
  const d = value && typeof value.toDate === 'function' ? value.toDate() : new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('tr-TR', { dateStyle: 'long', timeStyle: 'short' });
}

export const toMillis = (v) => (v && typeof v.toMillis === 'function' ? v.toMillis() : new Date(v).getTime() || 0);

// Upcoming events soonest first, then past events most recent first.
export function sortUpcomingFirst(events, now = Date.now()) {
  const upcoming = events.filter((e) => toMillis(e.date) >= now);
  const past = events.filter((e) => toMillis(e.date) < now);
  return [
    ...upcoming.sort((a, b) => toMillis(a.date) - toMillis(b.date)),
    ...past.sort((a, b) => toMillis(b.date) - toMillis(a.date)),
  ];
}
