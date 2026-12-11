// Uygulama ikonlarını (PNG) public/favicon.svg ile aynı şekillerden üretir.
// Bağımlılık yok: şekiller basit dikdörtgenler, kenarlar 4×4 örneklemeyle yumuşatılır.
// Kullanım: node scripts/make-icons.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const INK = [0x11, 0x11, 0x11];
const PAPER = [0xf7, 0xf7, 0xf4];
const RED = [0xcc, 0x33, 0x18];

// 32 birimlik tuvalde vizör köşeleri (3 birim kalınlık, köşeler gönyeli) ve ortadaki kare.
const BRACKETS = [
  [5.5, 5.5, 8.5, 13], [5.5, 5.5, 13, 8.5],
  [19, 5.5, 26.5, 8.5], [23.5, 5.5, 26.5, 13],
  [23.5, 19, 26.5, 26.5], [19, 23.5, 26.5, 26.5],
  [5.5, 23.5, 13, 26.5], [5.5, 19, 8.5, 26.5],
];
const SQUARE = [12, 12, 20, 20];

const inRect = (x, y, [x0, y0, x1, y1]) => x >= x0 && x < x1 && y >= y0 && y < y1;

function inRounded(x, y, r) {
  const cx = Math.min(Math.max(x, r), 32 - r);
  const cy = Math.min(Math.max(y, r), 32 - r);
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
}

/** (x, y) noktasının rengi; zemin dışındaysa null. scale < 1 içeriği merkeze doğru küçültür. */
function sample(x, y, { radius, scale }) {
  if (radius > 0 && !inRounded(x, y, radius)) return null;
  const u = 16 + (x - 16) / scale;
  const v = 16 + (y - 16) / scale;
  if (inRect(u, v, SQUARE)) return RED;
  if (BRACKETS.some((b) => inRect(u, v, b))) return PAPER;
  return INK;
}

function render(size, opts) {
  const SS = 4;
  const px = Buffer.alloc(size * size * 4);
  for (let py = 0; py < size; py++) {
    for (let pxx = 0; pxx < size; pxx++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const x = ((pxx + (sx + 0.5) / SS) / size) * 32;
          const y = ((py + (sy + 0.5) / SS) / size) * 32;
          const c = sample(x, y, opts);
          if (!c) continue;
          r += c[0]; g += c[1]; b += c[2]; a++;
        }
      }
      const i = (py * size + pxx) * 4;
      if (a) {
        px[i] = Math.round(r / a);
        px[i + 1] = Math.round(g / a);
        px[i + 2] = Math.round(b / a);
      }
      px[i + 3] = Math.round((a / (SS * SS)) * 255);
    }
  }
  return png(size, size, px);
}

const CRC = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
function crc32(buf) {
  let c = -1;
  for (const byte of buf) c = CRC[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(w, h, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit derinliği
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const out = new URL('../public/icons/', import.meta.url);
mkdirSync(out, { recursive: true });
const icons = {
  'icon-192.png': [192, { radius: 6, scale: 1 }],
  'icon-512.png': [512, { radius: 6, scale: 1 }],
  // Maskelenebilir: zemin kenara kadar, içerik güvenli alanda (ortadaki %80).
  'maskable-512.png': [512, { radius: 0, scale: 0.8 }],
  // iOS köşeleri kendisi yuvarlar.
  'apple-touch-icon.png': [180, { radius: 0, scale: 0.9 }],
};
for (const [name, [size, opts]] of Object.entries(icons)) {
  writeFileSync(new URL(name, out), render(size, opts));
  console.log('yazıldı:', name);
}
