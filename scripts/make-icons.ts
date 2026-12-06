// Generates the PWA icons (public/icons/*.png): a white dumbbell on the primary colour. Run: npx tsx scripts/make-icons.ts
import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const BG = [0x6d, 0x28, 0xd9];
type Rect = [x: number, y: number, w: number, h: number, r: number]; // unit coordinates, corner radius

// Dumbbell in a 0..1 box; `scale` shrinks it around the centre (maskable icons need a safe zone).
const shapes = (scale: number): Rect[] => {
  const t = (v: number) => 0.5 + (v - 0.5) * scale;
  const s = (v: number) => v * scale;
  return [
    [t(0.2), t(0.46), s(0.6), s(0.08), s(0.02)], // bar
    [t(0.2), t(0.3), s(0.1), s(0.4), s(0.03)], // inner plates
    [t(0.7), t(0.3), s(0.1), s(0.4), s(0.03)],
    [t(0.1), t(0.36), s(0.08), s(0.28), s(0.03)], // outer plates
    [t(0.82), t(0.36), s(0.08), s(0.28), s(0.03)],
  ];
};

function inside([x, y, w, h, r]: Rect, px: number, py: number) {
  if (px < x || px > x + w || py < y || py > y + h) return false;
  const cx = Math.min(Math.max(px, x + r), x + w - r);
  const cy = Math.min(Math.max(py, y + r), y + h - r);
  return (px - cx) ** 2 + (py - cy) ** 2 <= r * r;
}

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (buf: Buffer) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type: string, data: Buffer) => {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc(body), body.length + 4);
  return out;
};

function png(size: number, scale: number) {
  const rects = shapes(scale);
  const raw = Buffer.alloc((size * 3 + 1) * size);
  const N = 3; // supersampling per axis
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      let hits = 0;
      for (let i = 0; i < N * N; i++) {
        const px = (x + ((i % N) + 0.5) / N) / size;
        const py = (y + (Math.floor(i / N) + 0.5) / N) / size;
        if (rects.some((r) => inside(r, px, py))) hits++;
      }
      const a = hits / (N * N);
      for (let c = 0; c < 3; c++) raw[y * (size * 3 + 1) + 1 + x * 3 + c] = Math.round(BG[c] + (255 - BG[c]) * a);
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 2, 0, 0, 0], 8); // 8-bit RGB
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", header), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}

mkdirSync("public/icons", { recursive: true });
writeFileSync("public/icons/icon-192.png", png(192, 1));
writeFileSync("public/icons/icon-512.png", png(512, 1));
writeFileSync("public/icons/icon-maskable-512.png", png(512, 0.7));
writeFileSync("public/icons/apple-touch-icon.png", png(180, 1));
