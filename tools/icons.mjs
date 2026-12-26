// Minimalist architectural roofline + ledger check icon for Canada Rent Cap Check.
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

function distToSegment(px, py, ax, ay, bx, by) {
  const vx = bx - ax, vy = by - ay;
  const wx = px - ax, wy = py - ay;
  const len2 = vx * vx + vy * vy;
  const t = len2 ? Math.max(0, Math.min(1, (wx * vx + wy * vy) / len2)) : 0;
  const dx = px - (ax + t * vx), dy = py - (ay + t * vy);
  return Math.hypot(dx, dy);
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const stroke = n * 0.068;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const nx = (x + 0.5) / n;
      const ny = (y + 0.5) / n;
      // Clean pitched roof + house base + upward cap line
      const dRoofL = distToSegment(nx, ny, 0.24, 0.48, 0.50, 0.24);
      const dRoofR = distToSegment(nx, ny, 0.50, 0.24, 0.76, 0.48);
      const dWallL = distToSegment(nx, ny, 0.30, 0.44, 0.30, 0.74);
      const dWallR = distToSegment(nx, ny, 0.70, 0.44, 0.70, 0.74);
      const dBase  = distToSegment(nx, ny, 0.30, 0.74, 0.70, 0.74);
      const dCheck1 = distToSegment(nx, ny, 0.41, 0.58, 0.48, 0.64);
      const dCheck2 = distToSegment(nx, ny, 0.48, 0.64, 0.61, 0.50);
      const minD = Math.min(dRoofL, dRoofR, dWallL, dWallR, dBase, dCheck1, dCheck2) * n;
      const ink = minD < stroke * 0.55;
      data.writeUIntBE(ink ? 0xf5f3ec : 0x345747, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png, { flag: 'w' });
}
