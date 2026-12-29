import { expect, test } from 'vitest';
import { pdfDocument } from '@/server/infra/documents/report-document';
import { csvDocument, excelDocument } from '@/server/infra/documents/table-documents';

test('a CSV file opens as text and numbers, and never runs a formula', () => {
  const csv = csvDocument({ columns: ['Airport', 'Change'], rows: [['Boston, "Logan"', -4.5], ['=HYPERLINK("http://x")', 2]] }).toString();
  expect(csv).toBe('\uFEFF"Airport","Change"\r\n"Boston, ""Logan""",-4.5\r\n"\'=HYPERLINK(""http://x"")",2\r\n');
});

test('a percentage with a plus is not treated as a formula', () => {
  expect(csvDocument({ columns: ['A'], rows: [['+3.2%'], ['+1+1']] }).toString()).toBe('\uFEFF"A"\r\n"+3.2%"\r\n"\'+1+1"\r\n');
});

test('an Excel and a PDF file have the right format', async () => {
  expect((await excelDocument([{ name: 'One', columns: ['A'], rows: [['x'], [1]] }, { name: 'Two', columns: ['B'], rows: [['+3.2%']] }])).subarray(0, 2).toString()).toBe('PK');
  expect((await pdfDocument('Report', '# Report\n\n![photo](https://example.invalid/a.png)')).subarray(0, 5).toString()).toBe('%PDF-');
});
