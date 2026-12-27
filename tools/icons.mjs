// Nordic-minimalist geometric house-roof & percentage badge icon for SE ROT & RUT.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function distSegment(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const lenSq = vx * vx + vy * vy;
  if (!lenSq) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / lenSq));
  return Math.hypot(px - (ax + t * vx), py - (ay + t * vy));
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const stroke = n * 0.042;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = (x + 0.5) / n;
      const v = (y + 0.5) / n;

      // House roof + base walls (clean Nordic outline)
      const dRoofL = distSegment(x + 0.5, y + 0.5, n * 0.20, n * 0.48, n * 0.50, n * 0.22);
      const dRoofR = distSegment(x + 0.5, y + 0.5, n * 0.50, n * 0.22, n * 0.80, n * 0.48);
      const dWallL = distSegment(x + 0.5, y + 0.5, n * 0.27, n * 0.44, n * 0.27, n * 0.77);
      const dWallR = distSegment(x + 0.5, y + 0.5, n * 0.73, n * 0.44, n * 0.73, n * 0.77);
      const dFloor = distSegment(x + 0.5, y + 0.5, n * 0.27, n * 0.77, n * 0.73, n * 0.77);
      const house = Math.min(dRoofL, dRoofR, dWallL, dWallR, dFloor) < stroke;

      // Subtle "%" motif inside house in warm amber
      const dSlash = distSegment(x + 0.5, y + 0.5, n * 0.41, n * 0.66, n * 0.59, n * 0.48);
      const dDot1 = Math.hypot(u - 0.42, v - 0.49);
      const dDot2 = Math.hypot(u - 0.58, v - 0.65);
      const pct = dSlash < stroke * 0.72 || dDot1 < 0.042 || dDot2 < 0.042;

      const color = house ? 0xf5f3ec : pct ? 0xd9b24c : 0x264b42;
      data.writeUIntBE(color, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
