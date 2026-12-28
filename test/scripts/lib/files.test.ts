import { expect, test } from 'vitest';
import { createZip } from '../../zip.ts';
import { readCsv } from '../../../scripts/lib/csv.ts';
import { readFirstSheet } from '../../../scripts/lib/xlsx.ts';
import { unzipBytes, unzipFile } from '../../../scripts/lib/zip.ts';

test('a file is found by name in a zip', () => {
  const zip = createZip({ 'first.csv': 'one', 'second.csv': 'two,é'.repeat(100) });
  expect(unzipFile(zip, 'first.csv')).toBe('one');
  expect(unzipBytes(zip, 'second.csv').toString()).toBe('two,é'.repeat(100));
  expect(() => unzipFile(zip, 'third.csv')).toThrow('third.csv is not in the zip file');
});

test('the first sheet of an xlsx file is read by column letter', () => {
  const text = (place: string, value: string) => `<x:c r="${place}" t="inlineStr"><x:is><x:t>${value}</x:t></x:is></x:c>`;
  const number = (place: string, value: number) => `<x:c r="${place}"><x:v>${value}</x:v></x:c>`;
  const rows = [text('A1', 'name') + text('B1', 'empty') + text('C1', 'far'), text('A2', 'Tom &amp; Sons ') + number('C2', 7)];
  const sheet = `<x:sheetData>${rows.map((cells, i) => `<x:row r="${i + 1}">${cells}</x:row>`).join('')}</x:sheetData>`;
  const [row] = readFirstSheet(createZip({ 'xl/worksheets/sheet1.xml': sheet }));
  expect(row).toMatchObject({ name: 'Tom & Sons', empty: '', far: '7' });
});

test('a CSV keeps commas, quotes and line ends inside quotes', () => {
  expect(readCsv('code,name\nBOS,"Boston, ""Logan""\nField"\nshort\n')).toEqual([{ code: 'BOS', name: 'Boston, "Logan"\nField' }]);
});
