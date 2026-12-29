export function withoutMonth(codes: string[], rows: { airportCode: string; month: string }[]) {
  const newestMonth = rows.map(({ month }) => month).sort().at(-1);
  const onTime = new Set(rows.filter(({ month }) => month === newestMonth).map(({ airportCode }) => airportCode));
  const late = codes.filter((code) => !onTime.has(code));
  return { newestMonth, late, latePercent: (late.length / codes.length) * 100 };
}
