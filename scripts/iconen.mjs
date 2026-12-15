// Draws the app icons for the home screen from the ring mark of public/favicon.svg, without extra packages.
// Run: npm run icons. Writes public/icons/*.png. The shapes are those of favicon.svg (a 32-unit square):
// a ring of radius 9.5 and stroke 3.2 around (16, 16) that leaves the top-right quarter open, and an orange dot in it.
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const TEAL = [0x0a, 0x21, 0x29];
const LICHT = [0xe9, 0xef, 0xf1];
const ORANJE = [0xff, 0x6a, 0x1a];

// ---------- shapes as signed distances, in units of the 32-unit square ----------
const RING = { cx: 16, cy: 16, r: 9.5, w: 3.2 };
const STIP = { cx: 23.8, cy: 8.9, r: 2.5 };

function afstandRing(x, y) {
  const dx = x - RING.cx;
  const dy = y - RING.cy;
  // Screen angles with y down: right 0, bottom 90, left 180, top 270. The ring covers 0 up to 270.
  let hoek = (Math.atan2(dy, dx) * 180) / Math.PI;
  if (hoek < 0) hoek += 360;
  if (hoek <= 270) return Math.abs(Math.hypot(dx, dy) - RING.r) - RING.w / 2;
  // In the open quarter: the distance to the nearer round end (top and right).
  const boven = Math.hypot(x - RING.cx, y - (RING.cy - RING.r));
  const rechts = Math.hypot(x - (RING.cx + RING.r), y - RING.cy);
  return Math.min(boven, rechts) - RING.w / 2;
}
const afstandStip = (x, y) => Math.hypot(x - STIP.cx, y - STIP.cy) - STIP.r;
function afstandRondVierkant(x, y, straal) {
  const qx = Math.abs(x - 16) - (16 - straal);
  const qy = Math.abs(y - 16) - (16 - straal);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - straal;
}

// ---------- drawing ----------
/**
 * size: pixels. schaal: how large the mark is, 1 = as in the favicon. hoek: corner radius of the background in
 * units (0 = a full square, as iOS and maskable icons want).
 */
function teken(size, { schaal = 1, hoek = 0 } = {}) {
  const px = new Uint8Array(size * size * 4);
  const eenheid = 32 / size; // units per pixel
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const x = (i + 0.5) * eenheid;
      const y = (j + 0.5) * eenheid;
      // The mark is scaled around the centre.
      const mx = 16 + (x - 16) / schaal;
      const my = 16 + (y - 16) / schaal;
      const dekking = (d) => Math.min(1, Math.max(0, 0.5 - d / eenheid));
      const bg = hoek > 0 ? dekking(afstandRondVierkant(x, y, hoek)) : 1;
      const ring = dekking(afstandRing(mx, my) * schaal);
      const stip = dekking(afstandStip(mx, my) * schaal);
      let rgb = TEAL.slice();
      rgb = rgb.map((c, k) => c + (LICHT[k] - c) * ring);
      rgb = rgb.map((c, k) => c + (ORANJE[k] - c) * stip);
      const o = (j * size + i) * 4;
      px[o] = Math.round(rgb[0]);
      px[o + 1] = Math.round(rgb[1]);
      px[o + 2] = Math.round(rgb[2]);
      px[o + 3] = Math.round(255 * bg);
    }
  }
  return px;
}

// ---------- PNG ----------
const CRC = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
function crc32(buf) {
  let c = -1;
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}
function blok(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(size, px) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const rauw = Buffer.alloc(size * (size * 4 + 1));
  for (let j = 0; j < size; j++) {
    rauw[j * (size * 4 + 1)] = 0; // filter: none
    Buffer.from(px.buffer, j * size * 4, size * 4).copy(rauw, j * (size * 4 + 1) + 1);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    blok('IHDR', ihdr),
    blok('IDAT', deflateSync(rauw, { level: 9 })),
    blok('IEND', Buffer.alloc(0)),
  ]);
}

// ---------- the icons ----------
export const ICONEN = [
  // Android and desktop: the favicon as it is, with its rounded corners.
  { naam: 'icon-192.png', size: 192, opties: { hoek: 8 } },
  { naam: 'icon-512.png', size: 512, opties: { hoek: 8 } },
  // Android cuts a maskable icon to a circle or a squircle: the mark stays inside the middle 80 %.
  { naam: 'icon-maskable-512.png', size: 512, opties: { schaal: 0.8 } },
  // iOS rounds the corners itself and turns transparency black: a full square.
  { naam: 'apple-touch-icon.png', size: 180, opties: { schaal: 0.9 } },
];

const hier = dirname(fileURLToPath(import.meta.url));
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const map = join(hier, '..', 'public', 'icons');
  mkdirSync(map, { recursive: true });
  for (const { naam, size, opties } of ICONEN) {
    const bestand = png(size, teken(size, opties));
    writeFileSync(join(map, naam), bestand);
    console.log(`${naam}  ${size}x${size}  ${bestand.length} bytes`);
  }
}
