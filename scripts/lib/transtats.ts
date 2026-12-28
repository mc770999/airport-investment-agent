import { fetchAgain } from './fetch-again.ts';
import { unzipFile } from './zip.ts';

const PAGE = 'https://www.transtats.bts.gov/DL_SelectFields.aspx';

type Download = { table: string; file: string; columns: string[]; year?: number };

const attribute = (tag: string, name: string) => new RegExp(`${name}="([^"]*)"`).exec(tag)?.[1] ?? '';

export async function downloadTable({ table, file, columns, year }: Download) {
  const address = `${PAGE}?${table}`;
  const page = await fetchAgain(address);
  const html = page.body.toString('utf8');
  const offered = [...html.matchAll(/<input[^>]*type="checkbox"[^>]*>/g)].map(([tag]) => attribute(tag, 'name'));
  const missing = columns.filter((column) => !offered.includes(column));
  if (missing.length > 0) throw new Error(`${file} no longer has ${missing}`);

  const form = new URLSearchParams();
  for (const [tag] of html.matchAll(/<input[^>]*type="hidden"[^>]*>/g)) form.set(attribute(tag, 'name'), attribute(tag, 'value').replaceAll('&amp;', '&'));
  for (const [, name] of html.matchAll(/<select[^>]*name="([^"]*)"/g)) form.set(name, name === 'cboYear' && year ? String(year) : 'All');
  for (const column of columns) form.set(column, 'on');
  form.set('chkDownloadZip', 'on');
  form.set('btnDownload', 'Download');

  const cookie = page.headers.getSetCookie().map((value) => value.split(';')[0]).join('; ');
  const zip = await fetchAgain(address, { method: 'POST', headers: { cookie, referer: address }, body: form });
  return unzipFile(zip.body, file);
}
