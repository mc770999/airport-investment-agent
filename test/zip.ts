import { deflateRawSync } from 'node:zlib';

export function createZip(files: Record<string, string | Buffer>) {
  const bodies: Buffer[] = [];
  const entries: Buffer[] = [];
  let offset = 0;

  for (const [name, content] of Object.entries(files)) {
    const fileName = Buffer.from(name);
    const data = deflateRawSync(Buffer.from(content));
    const header = Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50, 0);
    header.writeUInt16LE(fileName.length, 26);
    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt32LE(data.length, 20);
    entry.writeUInt16LE(fileName.length, 28);
    entry.writeUInt32LE(offset, 42);
    bodies.push(header, fileName, data);
    entries.push(entry, fileName);
    offset += header.length + fileName.length + data.length;
  }
  return Buffer.concat([...bodies, ...entries]);
}
