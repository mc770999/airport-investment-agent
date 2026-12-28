import { unzipFile } from './zip.ts';

const ENTITIES: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'" };

const plainText = (value: string) => value.replace(/&\w+;/g, (entity) => ENTITIES[entity] ?? entity).trim();
const columnOf = (letters: string) => [...letters].reduce((sum, letter) => sum * 26 + letter.charCodeAt(0) - 64, 0) - 1;

export function readFirstSheet(file: Buffer): Record<string, string>[] {
  const rows = [...unzipFile(file, 'xl/worksheets/sheet1.xml').matchAll(/<x:row [^>]*>(.*?)<\/x:row>/gs)].map(([, row]) => {
    const cells: string[] = [];
    for (const [, letters, value] of row.matchAll(/<x:c r="([A-Z]+)\d+"[^>]*>(?:<x:is>)?<x:[tv][^>]*>([^<]*)</g)) cells[columnOf(letters)] = plainText(value);
    return cells;
  });

  const [headers, ...lines] = rows;
  return lines.map((line) => Object.fromEntries(headers.map((header, i) => [header, line[i] ?? ''])));
}
