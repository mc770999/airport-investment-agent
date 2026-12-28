import { inflateRawSync } from 'node:zlib';

const FILE_ENTRY = 0x02014b50;
const FILE_ENTRY_BYTES = Buffer.from('504b0102', 'hex');

export function unzipBytes(zip: Buffer, name: string) {
  let entry = zip.indexOf(FILE_ENTRY_BYTES);

  while (entry >= 0 && entry + 46 <= zip.length && zip.readUInt32LE(entry) === FILE_ENTRY) {
    const nameLength = zip.readUInt16LE(entry + 28);
    if (zip.toString('utf8', entry + 46, entry + 46 + nameLength) === name) {
      const header = zip.readUInt32LE(entry + 42);
      const start = header + 30 + zip.readUInt16LE(header + 26) + zip.readUInt16LE(header + 28);
      return inflateRawSync(zip.subarray(start, start + zip.readUInt32LE(entry + 20)));
    }
    entry += 46 + nameLength + zip.readUInt16LE(entry + 30) + zip.readUInt16LE(entry + 32);
  }
  throw new Error(`${name} is not in the zip file`);
}

export const unzipFile = (zip: Buffer, name: string) => unzipBytes(zip, name).toString('utf8');
