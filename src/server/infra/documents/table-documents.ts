import writeExcelFile from 'write-excel-file/node';

export type Table = { columns: string[]; rows: (string | number)[][] };
type Sheet = Table & { name: string };

const COLUMN_WIDTH = { min: 10, max: 50 };
const STARTS_FORMULA = /^[=+\-@\t\r]/;

const PERCENT = /^[+-]?\d[\d,]*(\.\d+)?%$/;

const safeText = (text: string) => (STARTS_FORMULA.test(text) && !PERCENT.test(text) ? `'${text}` : text);
const csvCell = (value: string | number) => (typeof value === 'number' ? String(value) : `"${safeText(value).replaceAll('"', '""')}"`);

export function csvDocument({ columns, rows }: Table) {
  const lines = [columns, ...rows].map((row) => row.map(csvCell).join(','));
  return Buffer.from(`\uFEFF${lines.join('\r\n')}\r\n`);
}

const widthOf = (values: (string | number)[]) => Math.min(COLUMN_WIDTH.max, Math.max(COLUMN_WIDTH.min, ...values.map((value) => String(value).length + 2)));

function excelCell(value: string | number) {
  if (typeof value === 'number') return { value, type: Number };
  return PERCENT.test(value) ? { value: Number(value.replace(/[,%]/g, '')) / 100, type: Number, format: '0.0%' } : { value, type: String };
}

const excelSheet = ({ name, columns, rows }: Sheet) => ({
  sheet: name,
  data: [columns.map((value) => ({ value, type: String, fontWeight: 'bold' as const })), ...rows.map((row) => row.map(excelCell))],
  columns: columns.map((title, i) => ({ width: widthOf([title, ...rows.map((row) => row[i])]) })),
  stickyRowsCount: 1,
});

export const excelDocument = (sheets: Sheet[]): Promise<Buffer> => writeExcelFile(sheets.map(excelSheet)).toBuffer();
