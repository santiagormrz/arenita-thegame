import { deflateSync } from 'node:zlib';

/** Codificador PNG mínimo (RGBA 8 bits) para exportar sprites desde Node. */
export function encodePng(width: number, height: number, rgba: Uint8Array | Uint8ClampedArray): Buffer {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0; // filtro "None"
    Buffer.from(rgba.buffer, rgba.byteOffset + y * width * 4, width * 4).copy(raw, y * (width * 4 + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bits por canal
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

let table: Uint32Array | null = null;
function crc32(buf: Buffer): number {
  if (!table) {
    table = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c >>> 0;
    }
  }
  let c = 0xffffffff;
  for (const byte of buf) c = (table[(c ^ byte) & 0xff] ?? 0) ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Escala entera con vecino más cercano (para previsualizar). */
export function upscale(width: number, height: number, rgba: Uint8ClampedArray, k: number, background?: [number, number, number]) {
  const out = new Uint8ClampedArray(width * k * height * k * 4);
  for (let y = 0; y < height * k; y++) {
    for (let x = 0; x < width * k; x++) {
      const s = (Math.floor(y / k) * width + Math.floor(x / k)) * 4;
      const d = (y * width * k + x) * 4;
      const a = rgba[s + 3] ?? 0;
      if (a === 0 && background) {
        const checker = (Math.floor(x / (k * 4)) + Math.floor(y / (k * 4))) % 2 === 0 ? 0 : 12;
        out[d] = background[0] + checker;
        out[d + 1] = background[1] + checker;
        out[d + 2] = background[2] + checker;
        out[d + 3] = 255;
      } else {
        out[d] = rgba[s] ?? 0;
        out[d + 1] = rgba[s + 1] ?? 0;
        out[d + 2] = rgba[s + 2] ?? 0;
        out[d + 3] = a;
      }
    }
  }
  return { width: width * k, height: height * k, rgba: out };
}
