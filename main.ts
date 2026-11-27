// news-image-20261126: one image summing up Thursday 26 November 2026.
// Draws a newspaper front page (1024x1024 PNG) with a 5x7 bitmap font and
// a hand-rolled PNG encoder. Node standard library only, no network, fully
// deterministic: two runs write identical bytes.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;

// ---------------------------------------------------------------- palette
type RGB = [number, number, number];
const NAVY: RGB = [14, 42, 71];
const GOLD: RGB = [232, 179, 60];
const INK: RGB = [26, 26, 26];
const GRAY: RGB = [90, 90, 90];
const BORDER: RGB = [216, 216, 216];
const WHITE: RGB = [255, 255, 255];
const TEAL: RGB = [14, 124, 123];
const ORANGE: RGB = [217, 93, 30];
const BLUE: RGB = [37, 99, 235];
const RED: RGB = [192, 57, 43];
const PURPLE: RGB = [108, 74, 182];
const SLATE: RGB = [71, 85, 105];

// ---------------------------------------------------------------- canvas
const px = new Uint8Array(W * H * 3);
px.fill(255);

function setPixel(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
}

function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let yy = y; yy < y + h; yy++)
    for (let xx = x; xx < x + w; xx++) setPixel(xx, yy, c);
}

function fillCircle(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = cy - r; y <= cy + r; y++)
    for (let x = cx - r; x <= cx + r; x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r * r) setPixel(x, y, c);
    }
}

function drawLine(x0: number, y0: number, x1: number, y1: number, c: RGB, t = 1): void {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (;;) {
    for (let a = 0; a < t; a++)
      for (let b = 0; b < t; b++) setPixel(x + a, y + b, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}

// ------------------------------------------------------------- 5x7 font
// Each glyph: 7 rows of 5 bits, "#" = on.
const FONT: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
};

function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale;
}

function drawText(s: string, x: number, y: number, scale: number, c: RGB): void {
  const up = s.toUpperCase();
  for (let ci = 0; ci < up.length; ci++) {
    const g = FONT[up[ci]];
    if (!g) continue;
    for (let r = 0; r < 7; r++)
      for (let col = 0; col < 5; col++)
        if (g[r][col] === "1")
          fillRect(x + ci * 6 * scale + col * scale, y + r * scale, scale, scale, c);
  }
}

function drawCentered(s: string, cx: number, y: number, scale: number, c: RGB): void {
  drawText(s, cx - Math.floor(textWidth(s, scale) / 2), y, scale, c);
}

function wrapText(s: string, maxW: number, scale: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const trial = cur ? cur + " " + w : w;
    if (textWidth(trial, scale) <= maxW || !cur) cur = trial;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

// ---------------------------------------------------------------- icons
// Each icon is drawn inside a 100x100 box at (ix, iy) on a tinted square.
function iconBox(ix: number, iy: number, tint: RGB): void {
  fillRect(ix, iy, 100, 100, tint);
}

function iconTariffs(ix: number, iy: number): void {
  iconBox(ix, iy, [224, 242, 241]);
  // Ascending bars.
  fillRect(ix + 18, iy + 62, 16, 22, TEAL);
  fillRect(ix + 42, iy + 46, 16, 38, NAVY);
  fillRect(ix + 66, iy + 28, 16, 56, GOLD);
  drawLine(ix + 12, iy + 84, ix + 88, iy + 84, INK, 2);
  drawText("%", ix + 62, iy + 6, 2, ORANGE);
}

function iconCairo(ix: number, iy: number): void {
  iconBox(ix, iy, [253, 232, 218]);
  // Flame above the truck, stepped into a point.
  fillRect(ix + 46, iy + 8, 8, 6, ORANGE);
  fillRect(ix + 42, iy + 14, 16, 6, ORANGE);
  fillRect(ix + 38, iy + 20, 24, 18, ORANGE);
  fillRect(ix + 44, iy + 24, 12, 10, GOLD);
  // Tanker truck.
  fillRect(ix + 12, iy + 48, 52, 22, INK);
  fillRect(ix + 64, iy + 54, 18, 16, INK);
  fillRect(ix + 16, iy + 52, 44, 6, [120, 120, 120]);
  fillCircle(ix + 26, iy + 74, 7, INK);
  fillCircle(ix + 58, iy + 74, 7, INK);
  fillCircle(ix + 26, iy + 74, 3, WHITE);
  fillCircle(ix + 58, iy + 74, 3, WHITE);
}

function iconKyiv(ix: number, iy: number): void {
  iconBox(ix, iy, [219, 231, 252]);
  // Building.
  fillRect(ix + 18, iy + 34, 44, 54, SLATE);
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++) fillRect(ix + 24 + c * 13, iy + 40 + r * 15, 7, 8, GOLD);
  // Blast starburst above the roof.
  const cx = ix + 72;
  const cy = iy + 24;
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    drawLine(cx, cy, Math.round(cx + Math.cos(a) * 18), Math.round(cy + Math.sin(a) * 18), ORANGE, 3);
  }
  fillCircle(cx, cy, 6, RED);
}

function iconEbola(ix: number, iy: number): void {
  iconBox(ix, iy, [252, 222, 222]);
  const cx = ix + 50;
  const cy = iy + 50;
  for (let k = 0; k < 10; k++) {
    const a = (k * Math.PI) / 5;
    drawLine(
      Math.round(cx + Math.cos(a) * 24),
      Math.round(cy + Math.sin(a) * 24),
      Math.round(cx + Math.cos(a) * 36),
      Math.round(cy + Math.sin(a) * 36),
      RED,
      3,
    );
  }
  fillCircle(cx, cy, 24, RED);
  fillRect(cx - 4, cy - 14, 8, 28, WHITE);
  fillRect(cx - 14, cy - 4, 28, 8, WHITE);
}

function iconOutage(ix: number, iy: number): void {
  iconBox(ix, iy, [233, 230, 250]);
  // Monitor with a big X.
  fillRect(ix + 14, iy + 16, 72, 52, NAVY);
  fillRect(ix + 20, iy + 22, 60, 40, WHITE);
  drawLine(ix + 28, iy + 30, ix + 72, iy + 54, RED, 4);
  drawLine(ix + 72, iy + 30, ix + 28, iy + 54, RED, 4);
  fillRect(ix + 44, iy + 68, 12, 10, NAVY);
  fillRect(ix + 32, iy + 78, 36, 6, NAVY);
}

function iconStorm(ix: number, iy: number): void {
  iconBox(ix, iy, [226, 232, 240]);
  // Cloud.
  fillCircle(ix + 34, iy + 38, 16, SLATE);
  fillCircle(ix + 56, iy + 32, 20, SLATE);
  fillCircle(ix + 70, iy + 44, 13, SLATE);
  fillRect(ix + 20, iy + 38, 62, 16, SLATE);
  // Rain.
  drawLine(ix + 30, iy + 62, ix + 24, iy + 80, BLUE, 3);
  drawLine(ix + 50, iy + 62, ix + 44, iy + 80, BLUE, 3);
  drawLine(ix + 70, iy + 62, ix + 64, iy + 80, BLUE, 3);
  // Small gold balloon escaping above the cloud.
  fillCircle(ix + 78, iy + 14, 8, GOLD);
  drawLine(ix + 78, iy + 22, ix + 78, iy + 30, GOLD, 2);
}

// ---------------------------------------------------------------- stories
interface Story {
  tag: string;
  accent: RGB;
  headline: string;
  sub: string;
  icon: (ix: number, iy: number) => void;
}

const STORIES: Story[] = [
  {
    tag: "WASHINGTON",
    accent: TEAL,
    headline: "US TARIFFS HIT 14 ECONOMIES",
    sub: "USTR proposes levies up to 20% on China; allies capped at 15%. Beijing and Brasilia push back at once.",
    icon: iconTariffs,
  },
  {
    tag: "CAIRO",
    accent: ORANGE,
    headline: "CAIRO TANKER FIRE KILLS 31",
    sub: "Fuel tanker overturns on Cairo ring road; fire chars 27 vehicles and kills 31. Driver held for speeding.",
    icon: iconCairo,
  },
  {
    tag: "KYIV",
    accent: BLUE,
    headline: "KYIV MALL HIT BY MISSILE",
    sub: "Russian strike wounds seven at a Kyiv mall; 113 drones launched overnight. Grain ships hit near Odesa.",
    icon: iconKyiv,
  },
  {
    tag: "CONGO",
    accent: RED,
    headline: "EBOLA PASSES 12,000 CASES",
    sub: "Congo outbreak tops 12,021 cases; nearly half have died. Violence forces some responders to evacuate.",
    icon: iconEbola,
  },
  {
    tag: "GLOBAL",
    accent: PURPLE,
    headline: "MICROSOFT OUTAGE, DAY TWO",
    sub: "Second day of a global outage strains hospitals, schools and courts in more than 70 countries.",
    icon: iconOutage,
  },
  {
    tag: "NEW YORK",
    accent: SLATE,
    headline: "STORM GROUNDS MACY PARADE",
    sub: "Thanksgiving storm cuts power to 800,000 and delays 2,200 flights. Parade moves to Saturday.",
    icon: iconStorm,
  },
];

// ---------------------------------------------------------------- layout
function drawCell(s: Story, x: number, y: number, w: number, h: number): void {
  // Border + accent bar.
  fillRect(x, y, w, 2, BORDER);
  fillRect(x, y + h - 2, w, 2, BORDER);
  fillRect(x, y, 2, h, BORDER);
  fillRect(x + w - 2, y, 2, h, BORDER);
  fillRect(x + 2, y + 2, w - 4, 8, s.accent);
  // Region tag.
  drawText(s.tag, x + 16, y + 22, 2, s.accent);
  // Icon.
  s.icon(x + 16, y + 46);
  // Headline beside the icon.
  const hl = wrapText(s.headline, w - 128 - 16, 3);
  hl.slice(0, 3).forEach((ln, i) => drawText(ln, x + 128, y + 46 + i * 25, 3, INK));
  // Subtext across the full cell width.
  const sub = wrapText(s.sub, w - 32, 2);
  sub.slice(0, 4).forEach((ln, i) => drawText(ln, x + 16, y + 168 + i * 17, 2, GRAY));
}

function draw(): void {
  // Header.
  fillRect(0, 0, W, 148, NAVY);
  drawCentered("THE WORLD IN ONE DAY", 512, 28, 4, WHITE);
  drawCentered("THURSDAY 26 NOVEMBER 2026", 512, 92, 3, GOLD);
  fillRect(0, 148, W, 6, GOLD);
  // Kicker.
  drawCentered("SIX STORIES THAT DEFINED THE DAY", 512, 164, 2, GRAY);
  // Grid: 2 columns x 3 rows.
  const colW = 490;
  const rowH = 258;
  const gx = [16, 518];
  const gy = [198, 466, 734];
  STORIES.forEach((s, i) => {
    drawCell(s, gx[i % 2], gy[Math.floor(i / 2)], colW, rowH);
  });
  // Footer.
  fillRect(0, 992, W, 32, NAVY);
  drawCentered("REPORTED ON 26 NOVEMBER 2026", 512, 1002, 2, WHITE);
}

// ---------------------------------------------------------------- PNG
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  const crc = crc32(Buffer.concat([Buffer.from(type, "ascii"), data]));
  out.writeUInt32BE(crc, 8 + data.length);
  return out;
}

function encodePNG(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------- main
draw();
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), encodePNG());
