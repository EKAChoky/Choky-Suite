import { closeSync, openSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { crc32, deflateRawSync } from 'node:zlib';

export function listFiles(directory) {
  const entries = readdirSync(directory, { withFileTypes: true });
  entries.sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
  return entries.flatMap(entry => {
    if (/[\\:\x00-\x1f]/.test(entry.name)) throw new Error('ZIP: nombre de entrada no válido');
    if (entry.isDirectory()) return listFiles(join(directory, entry.name)).map(name => `${entry.name}/${name}`);
    if (!entry.isFile()) throw new Error(`ZIP: entrada no admitida: ${entry.name}`);
    return [entry.name];
  });
}

// ZIP32 con nombres UTF-8 y entradas Deflate. Escribe los datos de cada archivo por separado.
export function writeZip(output, directory, { prefix = '', files = listFiles(directory) } = {}) {
  if (files.length > 0xffff) throw new Error('ZIP: demasiadas entradas para ZIP32');
  const fd = openSync(output, 'wx', 0o644);
  const central = [];
  let offset = 0;
  const write = buffer => {
    writeFileSync(fd, buffer);
    offset += buffer.length;
  };
  try {
    for (const file of files) {
      const name = Buffer.from(prefix + file);
      const data = readFileSync(join(directory, file));
      const packed = deflateRawSync(data);
      if (name.length > 0xffff || data.length > 0xffffffff || offset + 30 + name.length + packed.length > 0xffffffff) {
        throw new Error('ZIP: tamaño superior al límite de ZIP32');
      }

      const local = Buffer.alloc(30);
      local.writeUInt32LE(0x04034b50, 0);
      local.writeUInt16LE(20, 4);
      local.writeUInt16LE(0x0800, 6); // UTF-8
      local.writeUInt16LE(8, 8); // Deflate
      local.writeUInt16LE(0x0021, 12); // Fecha DOS: 1980-01-01
      local.writeUInt32LE(crc32(data), 14);
      local.writeUInt32LE(packed.length, 18);
      local.writeUInt32LE(data.length, 22);
      local.writeUInt16LE(name.length, 26);

      const entry = Buffer.alloc(46);
      entry.writeUInt32LE(0x02014b50, 0);
      entry.writeUInt16LE(20, 4);
      local.copy(entry, 6, 4);
      entry.writeUInt32LE(offset, 42);
      central.push(entry, name);

      write(local);
      write(name);
      write(packed);
    }

    const centralOffset = offset;
    for (const buffer of central) write(buffer);
    if (offset > 0xffffffff) throw new Error('ZIP: tamaño superior al límite de ZIP32');
    const end = Buffer.alloc(22);
    end.writeUInt32LE(0x06054b50, 0);
    end.writeUInt16LE(files.length, 8);
    end.writeUInt16LE(files.length, 10);
    end.writeUInt32LE(offset - centralOffset, 12);
    end.writeUInt32LE(centralOffset, 16);
    write(end);
  } finally {
    closeSync(fd);
  }
}
