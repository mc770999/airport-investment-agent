type Years = [number, number, number, number];

const NEWEST_MONTH = Date.UTC(2026, 7);

const monthBefore = (back: number) => {
  const month = new Date(NEWEST_MONTH);
  month.setUTCMonth(month.getUTCMonth() - back);
  return month.toISOString().slice(0, 10);
};

export function trafficRows(code: string, passengers: Years, seatsFilled: number) {
  return Array.from({ length: 48 }, (_, back) => {
    const monthly = passengers[3 - Math.floor(back / 12)] / 12;
    return `('${code}', '${monthBefore(back)}', ${monthly}, ${Math.round(monthly / seatsFilled)})`;
  }).join(', ');
}
