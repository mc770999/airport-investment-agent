import { loadSettings } from './config.ts';
import { fetchAgain } from './fetch-again.ts';
import { unzipFile } from './zip.ts';

const PAGE = 'https://www.transtats.bts.gov/DL_SelectFields.aspx';

const attribute = (tag: string, name: string) => new RegExp(`${name}="([^"]*)"`).exec(tag)?.[1];

export async function downloadTable({ table, file, columns, year = 'All' }: { table: string; file: string; columns?: string[]; year?: string }) {
  const address = `${PAGE}?${table}`;
  const page = await fetchAgain(address, { timeout: loadSettings.transtats.requestTimeoutMs });
  const html = await page.text();
  const form = new URLSearchParams();

  for (const [tag] of html.matchAll(/<input[^>]*type="hidden"[^>]*>/g)) form.set(attribute(tag, 'name') ?? '', (attribute(tag, 'value') ?? '').replaceAll('&amp;', '&'));
  const offered = [...html.matchAll(/<input[^>]*type="checkbox"[^>]*>/g)].map(([tag]) => attribute(tag, 'name') ?? '').filter((name) => name && !name.startsWith('chk'));
  const missing = (columns ?? []).filter((column) => !offered.includes(column));
  if (missing.length > 0) throw new Error(`${file} no longer has ${missing.join(', ')}`);
  for (const column of columns ?? offered) form.set(column, 'on');
  for (const [, name] of html.matchAll(/<select[^>]*name="([^"]*)"/g)) form.set(name, name === 'cboYear' ? year : 'All');
  form.set('chkDownloadZip', 'on');
  form.set('btnDownload', 'Download');

  const cookie = page.headers.getSetCookie().map((value) => value.split(';')[0]).join('; ');
  const zip = await fetchAgain(address, { method: 'POST', headers: { cookie, referer: address }, body: form, timeout: loadSettings.transtats.requestTimeoutMs });
  return unzipFile(Buffer.from(await zip.arrayBuffer()), file);
}
