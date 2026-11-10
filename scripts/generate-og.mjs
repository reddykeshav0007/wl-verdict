/**
 * Generates public/og.png — the static W/L share card referenced by the
 * Open Graph tags. Pure Node (zlib only) so it needs no image toolchain.
 * Run: node scripts/generate-og.mjs
 */
import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";

const W = 1200;
const H = 630;
const SS = 2; // supersample factor for smooth edges

const PAPER = [246, 244, 239];
const INK = [29, 28, 24];
const BORDER = [219, 213, 201];
const SLASH = [163, 156, 142];

const buf = Buffer.alloc(W * SS * H * SS * 3, 0);

function px(x, y, color) {
  if (x < 0 || y < 0 || x >= W * SS || y >= H * SS) return;
  const i = (y * W * SS + x) * 3;
  buf[i] = color[0];
  buf[i + 1] = color[1];
  buf[i + 2] = color[2];
}

function rect(x, y, w, h, color) {
  for (let yy = y * SS; yy < (y + h) * SS; yy += 1) {
    for (let xx = x * SS; xx < (x + w) * SS; xx += 1) px(xx, yy, color);
  }
}

function dot(cx, cy, r, color) {
  for (let yy = -r * SS; yy <= r * SS; yy += 1) {
    for (let xx = -r * SS; xx <= r * SS; xx += 1) {
      if (xx * xx + yy * yy <= r * SS * r * SS) px(cx * SS + xx, cy * SS + yy, color);
    }
  }
}

function line(x0, y0, x1, y1, thickness, color) {
  const half = (thickness * SS) / 2;
  const ax = x0 * SS;
  const ay = y0 * SS;
  const bx = x1 * SS;
  const by = y1 * SS;
  const minX = Math.floor(Math.min(ax, bx) - half);
  const maxX = Math.ceil(Math.max(ax, bx) + half);
  const minY = Math.floor(Math.min(ay, by) - half);
  const maxY = Math.ceil(Math.max(ay, by) + half);
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy || 1;
  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / lenSq));
      const nx = ax + t * dx - x;
      const ny = ay + t * dy - y;
      if (nx * nx + ny * ny <= half * half) px(x, y, color);
    }
  }
}

// Paper + inset hairline frame.
rect(0, 0, W, H, PAPER);
const inset = 34;
rect(inset, inset, W - inset * 2, 1, BORDER);
rect(inset, H - inset - 1, W - inset * 2, 1, BORDER);
rect(inset, inset, 1, H - inset * 2, BORDER);
rect(W - inset - 1, inset, 1, H - inset * 2, BORDER);

// W
const stroke = 34;
const top = 200;
const bottom = 424;
const wPoints = [
  [344, top],
  [410, bottom],
  [478, 292],
  [546, bottom],
  [612, top],
];
for (let i = 0; i < wPoints.length - 1; i += 1) {
  line(wPoints[i][0], wPoints[i][1], wPoints[i + 1][0], wPoints[i + 1][1], stroke, INK);
}
for (const point of wPoints) dot(point[0], point[1], stroke / 2, INK);

// Slash
line(650, top - 16, 704, bottom + 16, 24, SLASH);

// L
line(742, top, 742, bottom, stroke, INK);
line(742, bottom, 884, bottom, stroke, INK);
dot(742, top, stroke / 2, INK);
dot(742, bottom, stroke / 2, INK);
dot(884, bottom, stroke / 2, INK);

// Verdict marks: one green, one red, one hairline between.
rect(344, 486, 12, 12, [63, 110, 86]);
rect(370, 486, 12, 12, [164, 68, 51]);
rect(344, 516, 540, 1, BORDER);

// Downsample.
const out = Buffer.alloc(W * H * 3);
for (let y = 0; y < H; y += 1) {
  for (let x = 0; x < W; x += 1) {
    const acc = [0, 0, 0];
    for (let sy = 0; sy < SS; sy += 1) {
      for (let sx = 0; sx < SS; sx += 1) {
        const i = ((y * SS + sy) * W * SS + (x * SS + sx)) * 3;
        acc[0] += buf[i];
        acc[1] += buf[i + 1];
        acc[2] += buf[i + 2];
      }
    }
    const o = (y * W + x) * 3;
    out[o] = Math.round(acc[0] / (SS * SS));
    out[o + 1] = Math.round(acc[1] / (SS * SS));
    out[o + 2] = Math.round(acc[2] / (SS * SS));
  }
}

// Raw PNG scanlines (filter 0).
const raw = Buffer.alloc((W * 3 + 1) * H);
for (let y = 0; y < H; y += 1) {
  raw[y * (W * 3 + 1)] = 0;
  out.copy(raw, y * (W * 3 + 1) + 1, y * W * 3, (y + 1) * W * 3);
}

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(data) {
  let c = 0xffffffff;
  for (const byte of data) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 2; // truecolour
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", Buffer.alloc(0)),
]);

mkdirSync("public", { recursive: true });
writeFileSync("public/og.png", png);
console.log(`Wrote public/og.png (${png.length} bytes)`);
