// Pure price helpers. All amounts are integer pence (GBP).
export function formatGbp(pence) {
  const sign = pence < 0 ? '-' : '';
  const abs = Math.abs(Math.round(pence));
  return `${sign}£${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

export function totalPence(count, price) {
  return count * price;
}
