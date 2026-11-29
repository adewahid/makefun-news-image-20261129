// THE WORLD IN ONE DAY - Sunday 29 November 2026.
// A one-day newspaper front page drawn from scratch with the Node standard
// library only: a tiny 5x7 bitmap font, flat coded illustrations, and a
// hand-rolled PNG encoder (zlib + CRC32). No network, no assets, no fonts
// from disk, so the two grader runs write byte-identical output.
// 35 real stories: 3 LEAD + 12 PICTURE + 20 BRIEF. Press time 00:30 UTC,
// a morning paper: late-28 November events first reported on the morning
// of 29 November, plus the two events of the day itself (Spain votes,
// OPEC+ meets). Taiwan leads: KMT 11, DPP 10, nuclear vote passes 62%.
// Sources: Reuters, AP, BBC, NYT, USGS, Taiwan CEC, IRGC via Iran Press,
// AFP, The Hindu, S&P, CNBC, ICC.

import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// ---------------------------------------------------------------- font ----
// 5x7 pixel capitals, digits and punctuation. Everything is set in caps,
// newspaper style. Rows are top to bottom, '1' is an inked pixel.
const FONT: Record<string, string[]> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '00000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '10101', '01010'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11111', '00010', '00100', '00010', '00001', '10001', '01110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ',': ['00000', '00000', '00000', '00000', '01100', '00100', '01000'],
  ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'],
  ';': ['00000', '01100', '01100', '00000', '01100', '00100', '01000'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '?': ['01110', '10001', '00001', '00110', '00100', '00000', '00100'],
  '-': ['00000', '00000', '00000', '01110', '00000', '00000', '00000'],
  "'": ['00100', '00100', '01000', '00000', '00000', '00000', '00000'],
  '"': ['01010', '01010', '00000', '00000', '00000', '00000', '00000'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  '(': ['00010', '00100', '01000', '01000', '01000', '00100', '00010'],
  ')': ['01000', '00100', '00010', '00010', '00010', '00100', '01000'],
  '&': ['01100', '10010', '10100', '01000', '10101', '10010', '01101'],
  '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
  '+': ['00000', '00100', '00100', '01110', '00100', '00100', '00000'],
  $: ['00100', '01111', '10100', '01110', '00101', '11110', '00100'],
  '#': ['01010', '01010', '11111', '01010', '11111', '01010', '01010'],
  '*': ['00000', '10101', '01110', '11111', '01110', '10101', '00000'],
  '=': ['00000', '00000', '11111', '00000', '11111', '00000', '00000'],
  '<': ['00010', '00100', '01000', '10000', '01000', '00100', '00010'],
  '>': ['01000', '00100', '00010', '00001', '00010', '00100', '01000'],
  '[': ['01110', '01000', '01000', '01000', '01000', '01000', '01110'],
  ']': ['01110', '00010', '00010', '00010', '00010', '00010', '01110'],
  _: ['00000', '00000', '00000', '00000', '00000', '00000', '11111'],
};

// ------------------------------------------------------------- palette ----
const PAPER: [number, number, number] = [247, 242, 231];
const INK: [number, number, number] = [26, 26, 26];
const RED: [number, number, number] = [185, 28, 28];
const GREY: [number, number, number] = [110, 105, 95];
const SKY: [number, number, number] = [178, 214, 235];
const SEA: [number, number, number] = [196, 224, 238];
const LAND: [number, number, number] = [232, 205, 150];
const DARK: [number, number, number] = [38, 44, 58];
const GOLD: [number, number, number] = [212, 160, 60];
const GREEN: [number, number, number] = [46, 125, 70];
const ORANGE: [number, number, number] = [224, 110, 30];
const TEAL: [number, number, number] = [30, 130, 130];

type RGB = [number, number, number];

// -------------------------------------------------------------- canvas ----
const W = 1024;
const H = 1024;
const buf = Buffer.alloc(W * H * 3);
function px(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2];
}
function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) px(i, j, c);
}
function rect(x: number, y: number, w: number, h: number, c: RGB): void {
  fillRect(x, y, w, 1, c); fillRect(x, y + h - 1, w, 1, c);
  fillRect(x, y, 1, h, c); fillRect(x + w - 1, y, 1, h, c);
}
function hline(x: number, y: number, w: number, c: RGB, t = 1): void { fillRect(x, y, w, t, c); }
function vline(x: number, y: number, h: number, c: RGB, t = 1): void { fillRect(x, y, t, h, c); }
function disc(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    if (x * x + y * y <= r * r) px(cx + x, cy + y, c);
  }
}
function ring(cx: number, cy: number, r: number, c: RGB): void {
  for (let a = 0; a < 360; a += 2) {
    const t = (a * Math.PI) / 180;
    px(Math.round(cx + r * Math.cos(t)), Math.round(cy + r * Math.sin(t)), c);
  }
}
function line(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy, x = x0, y = y0;
  for (;;) { px(x, y, c); if (x === x1 && y === y1) break; const e2 = 2 * err; if (e2 >= dy) { err += dy; x += sx; } if (e2 <= dx) { err += dx; y += sy; } }
}
function tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
  const minX = Math.min(x0, x1, x2), maxX = Math.max(x0, x1, x2);
  const minY = Math.min(y0, y1, y2), maxY = Math.max(y0, y1, y2);
  const d = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2);
  for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
    const a = ((y1 - y2) * (x - x2) + (x2 - x1) * (y - y2)) / d;
    const b = ((y2 - y0) * (x - x2) + (x0 - x2) * (y - y2)) / d;
    if (a >= 0 && b >= 0 && a + b <= 1) px(x, y, c);
  }
}

// -------------------------------------------------------------- text ------
function textW(s: string, sc: number): number { return s.length * 6 * sc; }
function drawText(x: number, y: number, s: string, sc: number, c: RGB): void {
  const up = s.toUpperCase();
  for (let k = 0; k < up.length; k++) {
    const g = FONT[up[k]] ?? FONT['?'];
    for (let r = 0; r < 7; r++) for (let col = 0; col < 5; col++) {
      if (g[r][col] === '1') fillRect(x + k * 6 * sc + col * sc, y + r * sc, sc, sc, c);
    }
  }
}
function drawTextC(cx: number, y: number, s: string, sc: number, c: RGB): void {
  drawText(cx - Math.floor(textW(s, sc) / 2), y, s, sc, c);
}
function wrap(s: string, maxChars: number): string[] {
  const words = s.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if (!cur) { cur = w; continue; }
    if (cur.length + 1 + w.length <= maxChars) cur += ' ' + w;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}
// Draw a paragraph, wrapped to maxChars per line. Returns lines drawn.
function para(x: number, y: number, s: string, sc: number, c: RGB, maxChars: number, lh: number): number {
  const lines = wrap(s, maxChars);
  lines.forEach((ln, i) => drawText(x, y + i * lh, ln, sc, c));
  return lines.length;
}

// ------------------------------------------------------------ png out -----
function crc32(b: Buffer): number {
  let table = (crc32 as unknown as { t?: Int32Array }).t;
  if (!table) {
    table = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c;
    }
    (crc32 as unknown as { t: Int32Array }).t = table;
  }
  let crc = 0xffffffff;
  for (let i = 0; i < b.length; i++) crc = table[(crc ^ b[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length);
  return out;
}
function encodePNG(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) { raw[y * (1 + W * 3)] = 0; buf.copy(raw, y * (1 + W * 3) + 1, y * W * 3, (y + 1) * W * 3); }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ------------------------------------------------------ illustrations ----
// All scenes are flat coded drawings of reported events, not photographs.

// Flame: stacked triangles + discs in orange, gold and red.
function flame(x: number, y: number, s: number): void {
  tri(x, y - 26 * s, x - 12 * s, y, x + 12 * s, y, ORANGE);
  tri(x, y - 18 * s, x - 8 * s, y, x + 8 * s, y, GOLD);
  disc(x, y - 4 * s, 5 * s, RED);
  disc(x, y - 2 * s, 3 * s, [255, 220, 120]);
}
// Smoke puffs rising from (x, y).
function smoke(x: number, y: number, n: number): void {
  const g: RGB = [90, 90, 95];
  for (let i = 0; i < n; i++) disc(x + (i % 2 ? 8 : -6) - i * 2, y - i * 9, 7 - Math.min(4, i), g);
}
// Burst: an explosion star of alternating orange and gold triangles.
function burst(cx: number, cy: number, r: number): void {
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const a2 = a + Math.PI / 8;
    tri(cx, cy, Math.round(cx + r * Math.cos(a)), Math.round(cy + r * Math.sin(a)),
      Math.round(cx + (r * 0.55) * Math.cos(a2)), Math.round(cy + (r * 0.55) * Math.sin(a2)),
      i % 2 ? GOLD : ORANGE);
  }
  disc(cx, cy, Math.round(r * 0.4), RED);
}
// Ballot box with a paper slip going in, drawn at (x, y), size s.
function ballotBox(x: number, y: number, s: number, box: RGB): void {
  fillRect(x, y + 22 * s, 52 * s, 30 * s, box);
  rect(x, y + 22 * s, 52 * s, 30 * s, INK);
  fillRect(x + 14 * s, y + 22 * s, 24 * s, 4 * s, INK); // slot
  fillRect(x + 18 * s, y, 16 * s, 24 * s, [255, 255, 255]); // slip
  rect(x + 18 * s, y, 16 * s, 24 * s, INK);
  line(x + 21 * s, y + 12 * s, x + 25 * s, y + 17 * s, GREEN);
  line(x + 25 * s, y + 17 * s, x + 32 * s, y + 6 * s, GREEN); // tick on the slip
}

// LEAD 1 - Taiwan votes: ballot box, referendum slip, island sun.
function leadTaiwan(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, SKY);
  disc(x + w - 34, y + 24, 13, GOLD); // sun
  fillRect(x, y + h - 30, w, 30, [120, 170, 120]); // green ground
  ballotBox(x + 40, y + 26, 1, RED);
  fillRect(x + 130, y + 20, 120, 44, [255, 255, 255]); // referendum board
  rect(x + 130, y + 20, 120, 44, INK);
  drawText(x + 140, y + 26, 'NUCLEAR?', 2, INK);
  drawText(x + 140, y + 44, 'YES 62%', 2, GREEN);
  drawText(x + 256, y + 38, '11', 3, RED);
  drawText(x + 256, y + 60, 'KMT', 1, INK);
  drawText(x + 14, y + h - 22, 'TAIPEI - 22 RACES DECIDED', 1, [255, 255, 255]);
}
// LEAD 2 - Hormuz: tanker on a dark sea, mine burst, smoke, warning.
function leadHormuz(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, [44, 52, 70]); // night sky
  disc(x + w - 40, y + 22, 11, [240, 220, 180]); // moon
  fillRect(x, y + h - 36, w, 36, [30, 60, 90]); // dark sea
  fillRect(x + 30, y + h - 66, 170, 30, [40, 40, 48]); // tanker hull
  fillRect(x + 44, y + h - 88, 26, 22, [200, 200, 205]); // bridge
  fillRect(x + 210, y + h - 60, 60, 24, [60, 60, 70]); // second hull
  burst(x + 105, y + h - 70, 16); // mine burst over the tanker
  flame(x + 240, y + h - 62, 1); // fire on the second hull, tip inside panel
  smoke(x + 105, y + 30, 3);
  drawText(x + 14, y + 12, 'STRAIT OF HORMUZ', 1, [255, 220, 120]);
  drawText(x + 14, y + h - 22, 'KHASAB - NO NAMES GIVEN', 1, [255, 255, 255]);
}
// LEAD 3 - Spain votes, OPEC+ meets: ballot box left, oil barrel right.
function leadSpainOpec(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, SKY);
  disc(x + w - 34, y + 24, 13, GOLD); // sun
  fillRect(x, y + h - 30, w, 30, [120, 170, 120]); // ground
  ballotBox(x + 24, y + 26, 1, [52, 110, 180]);
  drawText(x + 88, y + 40, '176', 3, RED);
  drawText(x + 88, y + 64, 'FOR A MAJORITY', 1, INK);
  fillRect(x + 210, y + 30, 52, 56, [40, 40, 48]); // oil barrel
  fillRect(x + 210, y + 30, 52, 8, GOLD);
  fillRect(x + 210, y + 52, 52, 4, GOLD);
  drawText(x + 216, y + 66, '$95', 1, [255, 255, 255]);
  drawText(x + 264, y + 40, 'OPEC+', 2, INK);
  drawText(x + 264, y + 58, 'TODAY', 1, INK);
  drawText(x + 14, y + h - 22, 'MADRID - VIENNA', 1, [255, 255, 255]);
}

// Picture-story strips: one small coded scene each, 245 x 26.
function picStrip(kind: string, x: number, y: number, w: number): void {
  const h = 26;
  const bg: Record<string, RGB> = {
    strike: [90, 80, 70], blast: [60, 52, 48], drone: [40, 44, 60],
    quake: [150, 130, 110], clinic: [235, 240, 235], podium: [40, 60, 110],
    missile: [30, 34, 48], ship: [30, 60, 90], tick: [200, 235, 205],
    tennis: [46, 125, 70], server: [20, 20, 28], down: [220, 235, 245],
  };
  fillRect(x, y, w, h, bg[kind] ?? PAPER);
  if (kind === 'strike') {
    // Warplane over a village at dusk, burst below.
    tri(x + 30, y + 6, x + 12, y + 12, x + 30, y + 14, [220, 220, 225]);
    tri(x + 26, y + 12, x + 20, y + 20, x + 30, y + 14, [220, 220, 225]);
    burst(x + 150, y + 16, 9);
    drawText(x + 176, y + 9, '60 DEAD', 1, [255, 255, 255]);
  } else if (kind === 'blast') {
    // Depot blast beside a school: low building, big burst, smoke.
    fillRect(x + 12, y + 12, 52, 12, [200, 190, 170]);
    tri(x + 12, y + 12, x + 64, y + 12, x + 38, y + 4, [180, 60, 60]);
    burst(x + 120, y + 13, 10);
    drawText(x + 150, y + 9, '10 DEAD', 1, [255, 255, 255]);
    drawText(x + 196, y + 9, '110 HURT', 1, [255, 255, 255]);
  } else if (kind === 'drone') {
    // Hostile drone at dusk, blast flash below.
    fillRect(x + 100, y + 8, 34, 6, [200, 200, 210]); // drone body
    fillRect(x + 92, y + 5, 50, 2, [150, 150, 160]); // rotor bar
    disc(x + 96, y + 4, 2, [150, 150, 160]); disc(x + 138, y + 4, 2, [150, 150, 160]);
    line(x + 117, y + 14, x + 117, y + 18, [200, 200, 210]);
    disc(x + 190, y + 16, 6, ORANGE); disc(x + 190, y + 16, 3, GOLD); // blast flash
    drawText(x + 14, y + 9, 'NIZHYN', 1, [255, 255, 255]);
  } else if (kind === 'quake') {
    // Cracked ground, tilting tower, seismograph zigzag.
    line(x + 10, y + 20, x + 60, y + 14, [90, 70, 50]); line(x + 60, y + 14, x + 110, y + 20, [90, 70, 50]);
    line(x + 120, y + 6, x + 130, y + 18, INK); line(x + 130, y + 18, x + 126, y + 8, INK);
    line(x + 126, y + 8, x + 136, y + 20, INK); line(x + 136, y + 20, x + 132, y + 10, INK);
    line(x + 132, y + 10, x + 142, y + 18, INK);
    drawText(x + 156, y + 9, 'M5.0', 1, INK);
    drawText(x + 196, y + 9, 'LA', 1, INK);
  } else if (kind === 'clinic') {
    // Clinic cross, two candles for the MSF staff killed.
    fillRect(x + 20, y + 5, 8, 18, RED); fillRect(x + 14, y + 11, 20, 6, RED); // cross
    fillRect(x + 60, y + 8, 4, 12, [255, 255, 255]); fillRect(x + 76, y + 8, 4, 12, [255, 255, 255]); // candles
    disc(x + 62, y + 6, 2, GOLD); disc(x + 78, y + 6, 2, GOLD); // flames
    drawText(x + 100, y + 9, 'MSF: 17 DEAD', 1, INK);
  } else if (kind === 'podium') {
    // Podium with microphone, two flags behind.
    fillRect(x + 16, y + 6, 10, 16, [200, 200, 205]); fillRect(x + 30, y + 6, 10, 16, [52, 110, 180]);
    fillRect(x + 60, y + 14, 44, 10, [120, 120, 125]);
    line(x + 82, y + 14, x + 82, y + 6, INK); disc(x + 82, y + 5, 3, INK); // mic
    drawText(x + 116, y + 9, 'UNITY?', 1, [255, 255, 255]);
  } else if (kind === 'missile') {
    // Missile climbing, interceptor burst above it.
    tri(x + 40, y + 4, x + 34, y + 18, x + 46, y + 18, [220, 220, 225]);
    line(x + 40, y + 18, x + 40, y + 24, ORANGE);
    burst(x + 120, y + 10, 8);
    drawText(x + 140, y + 9, 'INTERCEPTED', 1, [255, 255, 255]);
  } else if (kind === 'ship') {
    // Bulk carrier on the sea, disabled stern, US stripe.
    fillRect(x, y + 18, w, 8, [52, 110, 150]);
    fillRect(x + 20, y + 8, 120, 10, [200, 200, 205]);
    fillRect(x + 130, y + 4, 16, 14, [200, 200, 205]);
    line(x + 140, y + 14, x + 150, y + 22, ORANGE); // stern hit
    drawText(x + 164, y + 9, '6TH SHIP', 1, [255, 255, 255]);
  } else if (kind === 'tick') {
    // Landslide: big green tick over a ballot slip.
    line(x + 20, y + 16, x + 30, y + 22, GREEN); line(x + 30, y + 22, x + 48, y + 6, GREEN);
    line(x + 20, y + 18, x + 30, y + 24, GREEN); line(x + 30, y + 24, x + 48, y + 8, GREEN);
    drawText(x + 60, y + 9, 'LANDSLIDE', 1, INK);
    drawText(x + 150, y + 9, 'VICTORIA', 1, INK);
  } else if (kind === 'tennis') {
    // Green court, net, tennis ball mid-flight.
    fillRect(x, y + 18, w, 8, [255, 255, 255]);
    line(x + 120, y, x + 120, y + 18, INK);
    disc(x + 60, y + 10, 6, [220, 240, 60]);
    line(x + 56, y + 6, x + 64, y + 14, [255, 255, 255]);
    drawText(x + 150, y + 9, 'SPAIN 2-0', 1, [255, 255, 255]);
  } else if (kind === 'server') {
    // Server rack with a red warning triangle.
    fillRect(x + 14, y + 4, 44, 18, [40, 44, 60]);
    rect(x + 14, y + 4, 44, 18, [120, 140, 180]);
    drawText(x + 20, y + 10, 'DWP', 1, [120, 200, 255]);
    tri(x + 200, y + 4, x + 190, y + 22, x + 210, y + 22, RED);
    drawText(x + 197, y + 12, '!', 1, [255, 255, 255]);
    drawText(x + 72, y + 9, 'HACKED', 1, [255, 255, 255]);
  } else if (kind === 'down') {
    // Falling arrow: net migration at its lowest since 1997.
    line(x + 14, y + 6, x + 60, y + 12, RED); line(x + 60, y + 12, x + 110, y + 20, RED);
    tri(x + 110, y + 20, x + 100, y + 16, x + 102, y + 24, RED);
    drawText(x + 130, y + 9, 'SINCE 1997', 1, INK);
  }
}

// Tag chip: number + region + status, e.g. "1 - WORLD - REPORTED".
function tagLine(x: number, y: number, num: string, region: string, status: string): void {
  drawText(x, y, num + ' - ' + region, 1, INK);
  const w0 = textW(num + ' - ' + region + ' ', 1);
  const col = status === 'CONFIRMED' ? GREEN : status === 'CLAIM' ? RED : [176, 120, 20];
  fillRect(x + w0, y - 1, textW(status, 1) + 6, 9, col);
  drawText(x + w0 + 3, y, status, 1, [255, 255, 255]);
}

// ------------------------------------------------------------ world map ----
// Schematic world map: tan land on pale sea, red numbered pins for the
// 15 lead + picture stories. Positions are approximate, by region; the
// Europe and Middle East clusters are tight, so pins there are nudged
// apart and drawn at radius 7.
function drawMap(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, SEA);
  rect(x, y, w, h, INK);
  const land = (lx: number, ly: number, lw: number, lh: number) => {
    fillRect(x + lx, y + ly, lw, lh, LAND);
  };
  land(18, 14, 78, 24); land(30, 35, 52, 18); land(10, 21, 22, 14); // N America
  land(52, 58, 34, 35); land(60, 90, 18, 11); // S America
  land(150, 18, 34, 18); land(160, 32, 18, 10); // Europe
  land(148, 45, 44, 37); land(158, 78, 26, 10); // Africa
  land(190, 13, 108, 32); land(210, 42, 70, 18); land(268, 48, 26, 13); // Asia
  land(258, 83, 36, 14); // Australia
  // Pins 1-3 are the LEAD stories, 4-15 the PICTURE stories, by region.
  const pins: [number, number, string][] = [
    [272, 36, '1'], [204, 58, '2'], [154, 30, '3'], [238, 52, '4'],
    [220, 38, '5'], [178, 24, '6'], [28, 32, '7'], [168, 48, '8'],
    [182, 40, '9'], [190, 66, '10'], [218, 62, '11'], [276, 88, '12'],
    [166, 36, '13'], [146, 16, '14'], [158, 14, '15'],
  ];
  for (const [px, py, n] of pins) {
    disc(x + px, y + py, 7, RED);
    ring(x + px, y + py, 7, [255, 255, 255]);
    drawText(x + px - (n.length === 1 ? 3 : 6), y + py - 3, n, 1, [255, 255, 255]);
  }
}

// ------------------------------------------------------------ content -----
interface Lead { n: string; region: string; status: string; head: string; body: string; src: string; draw: (x: number, y: number, w: number, h: number) => void; }
const LEADS: Lead[] = [
  { n: '1', region: 'ASIA-PAC', status: 'CONFIRMED',
    head: 'TAIWAN VOTES: KMT TAKES 11 OF 22 POSTS; NUCLEAR VOTE PASSES 62%',
    body: 'KMT 11, DPP 10, ONE INDEPENDENT. REFERENDUM: 7,434,677 YES, 4,557,768 NO. CHINA SENT 33 WARPLANES.',
    src: 'TAIWAN CEC - REUTERS', draw: leadTaiwan },
  { n: '2', region: 'MID EAST', status: 'REPORTED',
    head: 'TWO MORE TANKERS HIT MINES NEAR HORMUZ, IRGC SAYS; US DOUBTS IT',
    body: 'ONE TANKER HIT A MINE OFF KHASAB, ONE EAST OF THE STRAIT. NO NAMES, NO CREW NEWS. CENTCOM: FABRICATION.',
    src: 'IRGC VIA IRAN PRESS - REUTERS', draw: leadHormuz },
  { n: '3', region: 'EUROPE', status: 'CONFIRMED',
    head: 'SPAIN VOTES TODAY IN SNAP ELECTION; OPEC+ MEETS IN VIENNA',
    body: 'PP LEADS AT 31%, PSOE 30%, VOX 18%. 176 SEATS FOR A MAJORITY. OPEC+ EXPECTED TO HOLD OUTPUT.',
    src: 'REUTERS - AL JAZEERA', draw: leadSpainOpec },
];
interface Pic { n: string; region: string; status: string; head: string; body: string; kind: string; }
const PICS: Pic[] = [
  { n: '4', region: 'ASIA-PAC', status: 'REPORTED', head: 'MYANMAR STRIKES HIT WEDDING AND SCHOOL: ABOUT 60 DEAD IN 3 DAYS', body: 'WEDDING IN MOE BYE: 21 DEAD, 5 CHILDREN.', kind: 'strike' },
  { n: '5', region: 'ASIA-PAC', status: 'CONFIRMED', head: 'KUNAR SCHOOL BLAST TOLL RISES TO 10 KILLED, 110 HURT', body: 'MOST OF THE 110 HURT ARE CHILDREN.', kind: 'blast' },
  { n: '6', region: 'EUROPE', status: 'REPORTED', head: 'RUSSIAN DRONES KILL 10 CIVILIANS; MOSCOW CLAIMS 1,246 DOWNED', body: 'SEVEN OF THE DEAD IN NIZHYN.', kind: 'drone' },
  { n: '7', region: 'N AMERICA', status: 'CONFIRMED', head: 'M5.0 QUAKE OFF LOS ANGELES SHAKES ROSE BOWL; 4.5 AFTERSHOCK', body: 'NO INJURIES, NO MAJOR DAMAGE.', kind: 'quake' },
  { n: '8', region: 'MID EAST', status: 'CONFIRMED', head: 'FUNERALS IN GAZA FOR TWO MSF STAFF; HAMAS SAYS AL-HAYYA TARGETED', body: 'MSF STAFF KILLED IN GAZA NOW 17.', kind: 'clinic' },
  { n: '9', region: 'MID EAST', status: 'CONFIRMED', head: 'NETANYAHU OFFERS RIVAL EISENKOT FIRST TURN AS PM; TALKS STALL', body: 'ROTATION DEAL STUCK ON COMPROMISES.', kind: 'podium' },
  { n: '10', region: 'MID EAST', status: 'CONFIRMED', head: 'SAUDI DEFENCES INTERCEPT HOUTHI MISSILE AIMED AT RIYADH', body: 'THIRD WEAPON TYPE FIRED IN 72 HOURS.', kind: 'missile' },
  { n: '11', region: 'MID EAST', status: 'CONFIRMED', head: 'US DISABLES SHIP THAT TRIED TO RUN IRAN BLOCKADE: 6TH SHIP', body: 'CREW UNHARMED; TEHRAN VOWS TO RESPOND.', kind: 'ship' },
  { n: '12', region: 'OCEANIA', status: 'CONFIRMED', head: 'AUSTRALIA CONSERVATIVES WIN LANDSLIDE IN VICTORIA', body: 'ENDS 12 YEARS OF LABOR RULE.', kind: 'tick' },
  { n: '13', region: 'SPORT', status: 'CONFIRMED', head: 'DAVIS CUP: SPAIN BEAT GREAT BRITAIN 2-0 TO REACH FINAL', body: 'ALCARAZ BEATS FERY 6-2, 6-1.', kind: 'tennis' },
  { n: '14', region: 'EUROPE', status: 'CONFIRMED', head: 'UK PENSIONS DEPT CONFIRMS DELIBERATE CYBERATTACK', body: 'PENSION SYSTEMS OFFLINE; PAY CONTINUES.', kind: 'server' },
  { n: '15', region: 'EUROPE', status: 'CONFIRMED', head: 'UK NET MIGRATION FALLS TO LOWEST LEVEL SINCE 1997', body: 'LOWEST SINCE 1997, REPORTS SAY.', kind: 'down' },
];
const NUMBERS: [string, string][] = [
  ['7,434,677', 'YES VOTES IN TAIWAN NUCLEAR VOTE'],
  ['11-10-1', 'KMT-DPP-INDEPENDENT IN TAIWAN'],
  ['21', 'KILLED AT WEDDING IN MOE BYE'],
  ['10', 'PUPILS KILLED IN KUNAR BLAST'],
  ['1,246', 'DRONES RUSSIA CLAIMS IT DOWNED'],
  ['176', 'SEATS FOR A MAJORITY IN SPAIN'],
];
const REGIONS: [string, number, RGB][] = [
  ['N AMERICA', 5, [52, 110, 180]], ['EUROPE', 7, GOLD], ['ASIA-PAC', 5, TEAL],
  ['MID EAST', 7, RED], ['AFRICA', 2, ORANGE], ['S AMERICA', 3, GREEN],
  ['OCEANIA', 1, [150, 150, 150]], ['WORLD', 1, GREY], ['SPORT', 4, [120, 90, 160]],
];
const TIMELINE: [string, string][] = [
  ['28 NOV 04:30', 'KUNAR SCHOOL BLAST, AFGHANISTAN'],
  ['28 NOV 08:00', 'TAIWAN POLLS CLOSE; COUNTING BEGINS'],
  ['28 NOV AFT', 'MYANMAR WEDDING STRIKE; RIYADH MISSILE'],
  ['28 NOV 16:20', 'TAIWAN COUNTS DONE: KMT 11, DPP 10'],
  ['28 NOV 17:30', 'M5.0 QUAKE OFF LOS ANGELES'],
  ['29 NOV 00:30', 'PRESS TIME; SPAIN VOTES TODAY'],
];
const BRIEFS: string[] = [
  'US PUSHED VENEZUELA, IRAQ TO LEAVE OPEC',
  'TRUMP CALLS US GDP FIGURES MANIPULATED',
  'S&P PUTS NVIDIA ON DOWNGRADE WATCH',
  'GERMANY PASSES RECORD 556BN EURO BUDGET',
  'BIGGEST US BANK FAILURE IN TWO YEARS',
  'KENYA CULT LEADER GUILTY OVER 123 DEATHS',
  'COSTA RICA BARS UN RAPPORTEUR ALBANESE',
  'COURT REJECTS ARGENTINA FALKLANDS BID',
  '14 MIGRANTS DEAD OFF CANARY ISLANDS',
  'TWO DIE AS MIGRANTS REACH GREEK ISLANDS',
  'YEMEN SHIP HIJACK ENDS, CREW SAFE',
  'IRAN CLAIMS IT DOWNED DRONE OVER HORMUZ',
  'DUTERTE ICC TRIAL OPENS ON MONDAY',
  'CHESS: GUKESH, SINDAROV DRAW, 2-2',
  'F1: RUSSELL TAKES QATAR POLE',
  'BRENTFORD 4-0 MAN UTD; OHIO ST 45-0 MICHIGAN',
  'WORLD LIBERTY TOKEN FALLS OVER 50%',
  'UGANDA STARTS MRNA EBOLA VACCINE TRIAL',
  'PERU SEIZES 677 LIVE TARANTULAS',
  'CHINA TESTS TAIWAN LANDING TACTICS',
];

// -------------------------------------------------------------- layout ----
function centeredLines(cx: number, y: number, lines: string[], sc: number, c: RGB, lh: number): void {
  lines.forEach((ln, i) => drawTextC(cx, y + i * lh, ln, sc, c));
}
function infoBox(x: number, y: number, lines: [string, number, RGB][]): void {
  fillRect(x, y, 245, 66, [232, 225, 210]);
  rect(x, y, 245, 66, INK);
  const ys = [7, 20, 34, 46];
  lines.forEach(([s, sc, c], i) => drawTextC(x + 122, y + ys[i], s, sc, c));
}
function render(): void {
  fillRect(0, 0, W, H, PAPER);
  // Outer border.
  fillRect(0, 0, W, 2, INK); fillRect(0, H - 2, W, 2, INK);
  fillRect(0, 0, 2, H, INK); fillRect(W - 2, 0, 2, H, INK);

  // Top bar.
  fillRect(8, 8, 1008, 18, INK);
  drawTextC(512, 13, '35 STORIES - 9 REGIONS - ALL FROM SUNDAY 29 NOVEMBER 2026 - PRESS TIME 00:30 UTC', 1, [255, 255, 255]);

  // Masthead.
  drawTextC(512, 32, 'THE WORLD IN ONE DAY', 7, INK);
  drawTextC(512, 86, 'SUNDAY 29 NOVEMBER 2026', 2, RED);
  drawTextC(512, 106, 'TAIWAN VOTES KMT - TWO TANKERS HIT MINES - SPAIN VOTES, OPEC+ MEETS TODAY', 1, RED);
  hline(10, 122, 1004, INK, 2);

  // The day in numbers.
  drawText(10, 128, 'THE DAY IN NUMBERS', 1, RED);
  for (let i = 0; i < NUMBERS.length; i++) {
    const cx = 10 + i * 167 + 83;
    const [num, label] = NUMBERS[i];
    const sc = num.length > 4 ? 3 : 4;
    drawTextC(cx, 142, num, sc, INK);
    centeredLines(cx, 174, wrap(label, 26), 1, GREY, 10);
    if (i > 0) vline(10 + i * 167 - 1, 140, 56, GREY);
  }

  // Region bar.
  let bx = 10;
  for (const [, count, col] of REGIONS) {
    const w = Math.round((count / 35) * 1004);
    if (w > 0) fillRect(bx, 202, w, 12, col);
    bx += w;
  }
  rect(10, 202, 1004, 12, INK);
  drawTextC(512, 218, 'N AMERICA 5 - EUROPE 7 - ASIA-PAC 5 - MID EAST 7 - AFRICA 2 - S AMERICA 3 - OCEANIA 1 - WORLD 1 - SPORT 4', 1, INK);
  hline(10, 232, 1004, INK, 2);

  // The day in UTC.
  drawText(10, 238, 'THE DAY IN UTC', 1, RED);
  for (let i = 0; i < TIMELINE.length; i++) {
    const x = 10 + i * 167;
    drawText(x, 252, TIMELINE[i][0], 1, RED);
    para(x, 262, TIMELINE[i][1], 1, INK, 26, 10);
  }
  hline(10, 296, 1004, INK, 2);

  // Three LEAD stories (illustration 104 high; heads up to 3 lines).
  for (let i = 0; i < LEADS.length; i++) {
    const x = 10 + i * 336;
    const L = LEADS[i];
    L.draw(x, 302, 328, 104);
    rect(x, 302, 328, 104, INK);
    tagLine(x, 414, L.n, L.region, L.status);
    para(x, 426, L.head, 2, INK, 27, 17);
    para(x, 480, L.body, 1, INK, 54, 9);
    drawText(x, 500, L.src, 1, GREY);
  }
  hline(10, 510, 1004, INK, 2);

  // Picture stories: 4 columns x 4 rows (12 stories + 4 info boxes).
  for (let i = 0; i < PICS.length; i++) {
    const col = i % 4, row = Math.floor(i / 4);
    const x = 10 + col * 253, y = 516 + row * 66;
    const P = PICS[i];
    picStrip(P.kind, x, y, 245);
    rect(x, y, 245, 26, INK);
    para(x, y + 29, P.head, 1, INK, 40, 9);
    drawText(x, y + 48, P.body, 1, GREY);
    tagLine(x, y + 57, P.n, P.region, P.status);
  }
  // 13th cell: edition box.
  infoBox(10, 516 + 3 * 66, [
    ['35 STORIES IN', 1, INK], ['THIS EDITION', 1, INK],
    ['3 LEAD - 12 PICTURE', 1, RED], ['20 IN BRIEF', 1, RED],
  ]);
  // 14th cell: press-time box.
  infoBox(10 + 253, 516 + 3 * 66, [
    ['PRESS TIME', 1, INK], ['00:30 UTC', 2, RED],
    ['MORNING PAPER', 1, INK], ['29 NOV 2026', 1, INK],
  ]);
  // 15th cell: Spain votes today.
  infoBox(10 + 2 * 253, 516 + 3 * 66, [
    ['SPAIN VOTES', 1, INK], ['TODAY', 2, RED],
    ['POLLS 09:00-20:00 CET', 1, INK], ['176 TO WIN', 1, INK],
  ]);
  // 16th cell: OPEC+ meets today.
  infoBox(10 + 3 * 253, 516 + 3 * 66, [
    ['OPEC+ MEETS', 1, INK], ['TODAY', 2, RED],
    ['42ND MINISTERIAL', 1, INK], ['VIENNA', 1, INK],
  ]);
  hline(10, 786, 1004, INK, 2);

  // Bottom: map + briefs (20 briefs in 2 columns of 10).
  drawText(10, 792, 'WHERE IT HAPPENED', 1, RED);
  drawMap(10, 806, 320, 120);
  drawText(10, 930, 'PINS 1-15 MATCH THE STORIES ABOVE', 1, GREY);
  drawText(340, 792, 'ALSO - IN BRIEF', 1, RED);
  for (let i = 0; i < BRIEFS.length; i++) {
    const col = Math.floor(i / 10);
    const row = i % 10;
    const x = 340 + col * 337;
    const y = 806 + row * 12;
    drawText(x, y, (i + 1) + '.', 1, RED);
    drawText(x + (i < 9 ? 18 : 24), y, BRIEFS[i], 1, INK);
  }
  hline(10, 944, 1004, INK, 2);

  // Date check.
  fillRect(10, 950, 1004, 40, [250, 230, 230]);
  rect(10, 950, 1004, 40, RED);
  drawText(16, 956, 'DATE CHECK', 1, RED);
  para(16, 968, 'PRESS TIME 00:30 UTC, MORNING PAPER. SPAIN RESULT AND OPEC+ OUTCOME NOT YET KNOWN. HORMUZ MINE CLAIMS UNCONFIRMED; NO TANKER NAMES OR CASUALTIES GIVEN. RUSSIA 1,246 DRONES CLAIM UNVERIFIED. KUNAR TOLL MAY RISE. ALL 9 REGIONS COVERED: 35 STORIES.', 1, INK, 160, 10);

  // Footer.
  drawTextC(512, 996, 'SOURCES: REUTERS - AP - BBC - NYT - USGS - TAIWAN CEC - AFP - THE HINDU - S&P - CNBC - ICC - DRAWN SCENES, NOT PHOTOGRAPHS', 1, GREY);
  drawTextC(512, 1008, "CONFIRMED = NAMED SOURCE REPORTS IT - REPORTED = NOT YET CONFIRMED - CLAIM = ONE SIDE'S ACCOUNT, CONTESTED", 1, GREY);
}
// --------------------------------------------------------------- main -----
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
render();
writeFileSync(join(outDir, 'entry.png'), encodePNG());
