import { loadSettings } from './config.ts';
import { fetchAgain } from './fetch-again.ts';

export async function downloadParts(address: string) {
  const head = await fetchAgain(address, { method: 'HEAD', timeout: loadSettings.download.requestTimeoutMs });
  const size = Number(head.headers.get('content-length'));
  if (!size) throw new Error(`${address} has no size`);

  const file = Buffer.alloc(size);
  const starts = Array.from({ length: Math.ceil(size / loadSettings.download.partBytes) }, (_, i) => i * loadSettings.download.partBytes);
  const downloadNext = async () => {
    for (let start = starts.shift(); start !== undefined; start = starts.shift()) {
      const end = Math.min(start + loadSettings.download.partBytes, size);
      const part = await fetchAgain(address, { headers: { range: `bytes=${start}-${end - 1}` }, timeout: loadSettings.download.requestTimeoutMs, readBody: true });
      const bytes = Buffer.from(await part.arrayBuffer());
      if (part.status !== 206 || bytes.length !== end - start) throw new Error(`${address} sent a part of the wrong size`);
      bytes.copy(file, start);
    }
  };
  await Promise.all(Array.from({ length: loadSettings.download.parallelParts }, downloadNext));
  return file;
}
