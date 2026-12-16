/**
 * Generates the PWA icons (PNG) into client/public/icons at build time, so
 * the repository stays text-only. Pure Node (zlib), no dependencies.
 * Design: navy square with the two Tribune pennants (red + paper white).
 */
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const outDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../client/public/icons");
mkdirSync(outDir, { recursive: true });

const NAVY = [27, 58, 107];
const RED = [180, 35, 47];
const PAPER = [247, 245, 241];

function crc32(buf) {
  let table = crc32.table;
  if (!table) {
    table = crc32.table = Array.from({ length: 256 }, (_, n) => {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      return c >>> 0;
    });
  }
  let crc = 0xffffffff;
  for (const byte of buf) crc = table[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function inTriangle(x, y, [x1, y1], [x2, y2], [x3, y3]) {
  const d = (y2 - y3) * (x1 - x3) + (x3 - x2) * (y1 - y3);
  const a = ((y2 - y3) * (x - x3) + (x3 - x2) * (y - y3)) / d;
  const b = ((y3 - y1) * (x - x3) + (x1 - x3) * (y - y3)) / d;
  const c = 1 - a - b;
  return a >= 0 && b >= 0 && c >= 0;
}

function png(size) {
  const s = size / 512;
  const raw = Buffer.alloc(size * (size * 3 + 1));
  let offset = 0;
  for (let y = 0; y < size; y++) {
    raw[offset++] = 0; // filter: none
    for (let x = 0; x < size; x++) {
      let rgb = NAVY;
      if (inTriangle(x, y, [120 * s, 150 * s], [120 * s, 330 * s], [300 * s, 240 * s])) rgb = RED;
      if (inTriangle(x, y, [230 * s, 150 * s], [230 * s, 330 * s], [410 * s, 240 * s])) rgb = PAPER;
      raw[offset++] = rgb[0];
      raw[offset++] = rgb[1];
      raw[offset++] = rgb[2];
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type: RGB
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

for (const [size, name] of [
  [192, "icon-192.png"],
  [512, "icon-512.png"],
  [512, "icon-maskable-512.png"],
  [180, "apple-touch-icon.png"],
]) {
  writeFileSync(path.join(outDir, name), png(size));
}
console.log("PWA icons generated in client/public/icons");
