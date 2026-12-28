import writeExcelFile from 'write-excel-file/node';

export type Table = { columns: string[]; rows: (string | number)[][] };

const COLUMN_WIDTH = { min: 10, max: 50 };
const STARTS_FORMULA = /^[=+\-@\t\r]/;

const safeText = (text: string) => (STARTS_FORMULA.test(text) ? `'${text}` : text);
const csvCell = (value: string | number) => (typeof value === 'number' ? String(value) : `"${safeText(value).replaceAll('"', '""')}"`);

export function csvDocument({ columns, rows }: Table) {
  const lines = [columns, ...rows].map((row) => row.map(csvCell).join(','));
  return Buffer.from(`\uFEFF${lines.join('\r\n')}\r\n`);
}

const widthOf = (values: (string | number)[]) => Math.min(COLUMN_WIDTH.max, Math.max(COLUMN_WIDTH.min, ...values.map((value) => String(value).length + 2)));

export function excelDocument({ columns, rows }: Table): Promise<Buffer> {
  const header = columns.map((value) => ({ value, type: String, fontWeight: 'bold' as const }));
  const cells = rows.map((row) => row.map((value) => (typeof value === 'number' ? { value, type: Number } : { value, type: String })));
  return writeExcelFile([header, ...cells], { columns: columns.map((title, i) => ({ width: widthOf([title, ...rows.map((row) => row[i])]) })), stickyRowsCount: 1 }).toBuffer();
}
