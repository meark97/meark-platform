export interface ZipFile {
  name: string;
  content: string;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let index = 0; index < 256; index += 1) {
    let value = index;
    for (let bit = 0; bit < 8; bit += 1) {
      value = (value & 1) === 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    }
    table[index] = value >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc = (CRC_TABLE[(crc ^ byte) & 0xff] ?? 0) ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

class ByteWriter {
  private parts: Uint8Array[] = [];
  private length = 0;

  get size(): number {
    return this.length;
  }

  bytes(value: Uint8Array): void {
    this.parts.push(value);
    this.length += value.byteLength;
  }

  uint16(value: number): void {
    const buffer = new ArrayBuffer(2);
    new DataView(buffer).setUint16(0, value, true);
    this.bytes(new Uint8Array(buffer));
  }

  uint32(value: number): void {
    const buffer = new ArrayBuffer(4);
    new DataView(buffer).setUint32(0, value >>> 0, true);
    this.bytes(new Uint8Array(buffer));
  }

  toBlob(type: string): Blob {
    return new Blob(this.parts as unknown as BlobPart[], { type });
  }
}

interface PreparedFile {
  name: Uint8Array;
  data: Uint8Array;
  crc: number;
  offset: number;
}

export function createZip(files: ZipFile[]): Blob {
  const encoder = new TextEncoder();
  const writer = new ByteWriter();
  const prepared: PreparedFile[] = [];

  for (const file of files) {
    const name = encoder.encode(file.name);
    const data = encoder.encode(file.content);
    const offset = writer.size;
    const crc = crc32(data);

    writer.uint32(0x04034b50);
    writer.uint16(20);
    writer.uint16(0);
    writer.uint16(0);
    writer.uint16(0);
    writer.uint16(0);
    writer.uint32(crc);
    writer.uint32(data.byteLength);
    writer.uint32(data.byteLength);
    writer.uint16(name.byteLength);
    writer.uint16(0);
    writer.bytes(name);
    writer.bytes(data);

    prepared.push({ name, data, crc, offset });
  }

  const centralOffset = writer.size;
  for (const file of prepared) {
    writer.uint32(0x02014b50);
    writer.uint16(20);
    writer.uint16(20);
    writer.uint16(0);
    writer.uint16(0);
    writer.uint16(0);
    writer.uint16(0);
    writer.uint32(file.crc);
    writer.uint32(file.data.byteLength);
    writer.uint32(file.data.byteLength);
    writer.uint16(file.name.byteLength);
    writer.uint16(0);
    writer.uint16(0);
    writer.uint16(0);
    writer.uint16(0);
    writer.uint32(0);
    writer.uint32(file.offset);
    writer.bytes(file.name);
  }

  const centralSize = writer.size - centralOffset;
  writer.uint32(0x06054b50);
  writer.uint16(0);
  writer.uint16(0);
  writer.uint16(prepared.length);
  writer.uint16(prepared.length);
  writer.uint32(centralSize);
  writer.uint32(centralOffset);
  writer.uint16(0);

  return writer.toBlob("application/zip");
}
