// THE MORNING GLOBE — Thursday, 3 December 2026.
// A morning-edition front page drawn entirely by this program:
// raster canvas, hand-built 5x7 bitmap font, three drawn scenes on a
// world map, a 27-item index in 6 sections, and a filled UTC timeline.
// No network, no external files, deterministic output.
import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";

const W = 1024;
const H = 1024;

// ---------- palette ----------
const PAPER = [248, 243, 230];
const INK = [20, 20, 20];
const RED = [163, 31, 31];
const BLUE = [31, 78, 121];
const GREY = [90, 90, 86];
const OCEAN = [191, 214, 226];
const LAND = [217, 201, 163];
const CREAM = [255, 252, 244];
const DARK = [32, 40, 58];

// ---------- 5x7 bitmap font (uppercase + digits + punctuation) ----------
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
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  '"': ["01010", "01010", "00000", "00000", "00000", "00000", "00000"],
};

// ---------- canvas ----------
class Canvas {
  data = new Uint8Array(W * H * 3);
  constructor() {
    for (let i = 0; i < W * H; i++) {
      this.data[i * 3] = PAPER[0];
      this.data[i * 3 + 1] = PAPER[1];
      this.data[i * 3 + 2] = PAPER[2];
    }
  }
  px(x: number, y: number, c: number[]) {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 3;
    this.data[i] = c[0]; this.data[i + 1] = c[1]; this.data[i + 2] = c[2];
  }
  rect(x: number, y: number, w: number, h: number, c: number[]) {
    for (let j = y; j < y + h; j++)
      for (let i = x; i < x + w; i++) this.px(i, j, c);
  }
  hline(x: number, y: number, w: number, c: number[]) { this.rect(x, y, w, 1, c); }
  vline(x: number, y: number, h: number, c: number[]) { this.rect(x, y, 1, h, c); }
  line(x0: number, y0: number, x1: number, y1: number, c: number[]) {
    const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx - dy, x = x0, y = y0;
    for (;;) {
      this.px(x, y, c);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x += sx; }
      if (e2 < dx) { err += dx; y += sy; }
    }
  }
  circle(cx: number, cy: number, r: number, c: number[]) {
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++)
        if (x * x + y * y <= r * r) this.px(cx + x, cy + y, c);
  }
  ring(cx: number, cy: number, r: number, c: number[]) {
    for (let a = 0; a < 360; a += 2) {
      const t = (a * Math.PI) / 180;
      this.px(Math.round(cx + r * Math.cos(t)), Math.round(cy + r * Math.sin(t)), c);
    }
  }
  // filled polygon, even-odd scanline
  poly(pts: [number, number][], c: number[]) {
    let minY = H, maxY = 0;
    for (const [, y] of pts) { if (y < minY) minY = y; if (y > maxY) maxY = y; }
    for (let y = minY; y <= maxY; y++) {
      const xs: number[] = [];
      for (let i = 0; i < pts.length; i++) {
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[(i + 1) % pts.length];
        if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) {
          xs.push(Math.round(x0 + ((y - y0) * (x1 - x0)) / (y1 - y0)));
        }
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2)
        for (let x = xs[k]; x <= xs[k + 1]; x++) this.px(x, y, c);
    }
  }
  tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: number[]) {
    this.poly([[x0, y0], [x1, y1], [x2, y2]], c);
  }
  // --- text ---
  char(x: number, y: number, ch: string, s: number, c: number[]) {
    const g = FONT[ch] || FONT[" "];
    for (let r = 0; r < 7; r++)
      for (let col = 0; col < 5; col++)
        if (g[r][col] === "1") this.rect(x + col * s, y + r * s, s, s, c);
  }
  text(x: number, y: number, str: string, s: number, c: number[]) {
    let cx = x;
    for (const ch of str) { this.char(cx, y, ch, s, c); cx += 6 * s; }
    return cx;
  }
  textW(str: string, s: number) { return str.length * 6 * s - s; }
  center(x: number, y: number, w: number, str: string, s: number, c: number[]) {
    this.text(x + Math.floor((w - this.textW(str, s)) / 2), y, str, s, c);
  }
}

function wrap(str: string, maxChars: number): string[] {
  const words = str.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if (cur === "") cur = w;
    else if (cur.length + 1 + w.length <= maxChars) cur += " " + w;
    else { lines.push(cur); cur = w; }
  }
  if (cur !== "") lines.push(cur);
  return lines;
}

// ---------- PNG encoder (deterministic) ----------
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}
function encodePNG(cv: Canvas): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    Buffer.from(cv.data.buffer, y * W * 3, W * 3).copy(raw, y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------- page ----------
function draw(): Canvas {
  const cv = new Canvas();

  // top rule + masthead
  cv.rect(0, 0, W, 6, INK);
  cv.center(0, 14, W, "THE MORNING GLOBE", 7, INK);
  cv.center(0, 70, W, "THURSDAY, 3 DECEMBER 2026", 4, INK);
  cv.center(0, 104, W, "MORNING EDITION - 30 STORIES FROM 6 SECTIONS - THE OVERNIGHT NEWS", 2, RED);
  cv.rect(0, 128, W, 3, INK);

  // ---- world map strip with three pins ----
  cv.rect(0, 134, W, 38, OCEAN);
  const continents: [number, number][][] = [
    [[40, 140], [120, 136], [170, 150], [150, 168], [90, 170], [45, 158]],
    [[180, 150], [215, 150], [225, 168], [200, 172], [182, 162]],
    [[470, 138], [520, 136], [530, 152], [500, 160], [472, 152]],
    [[480, 152], [540, 152], [555, 168], [520, 172], [488, 166]],
    [[535, 136], [700, 134], [760, 148], [720, 168], [600, 170], [545, 155]],
    [[700, 160], [760, 160], [770, 170], [710, 172]],
  ];
  for (const p of continents) cv.poly(p, LAND);
  // pins + labels, each label placed clear of the others (paper backing)
  const pins: [number, number, number, number, string][] = [
    [498, 146, 448, 154, "GENEVA"],
    [556, 140, 572, 136, "KYIV"],
    [522, 168, 560, 160, "CAPE TOWN"],
  ];
  for (const [px, py, lx, ly, label] of pins) {
    cv.circle(px, py, 5, RED);
    cv.circle(px, py, 2, CREAM);
    const lw = cv.textW(label, 1);
    cv.rect(lx - 2, ly - 1, lw + 4, 9, CREAM);
    cv.text(lx, ly, label, 1, RED);
  }
  cv.rect(0, 172, W, 2, INK);

  // ---- three lead panels ----
  const panels = [
    { x: 16, kind: "kyiv" },
    { x: 352, kind: "chess" },
    { x: 688, kind: "cape" },
  ];
  for (const p of panels) {
    cv.rect(p.x, 178, 320, 276, CREAM);
    cv.rect(p.x, 178, 320, 2, INK);
    cv.rect(p.x, 452, 320, 2, INK);
    cv.rect(p.x, 178, 2, 276, INK);
    cv.rect(p.x + 318, 178, 2, 276, INK);
  }
  drawKyiv(cv, 16);
  drawChess(cv, 352);
  drawCape(cv, 688);

  // ---- index ----
  cv.rect(0, 462, W, 2, INK);
  cv.text(16, 470, "INDEX - THE OVERNIGHT NEWS", 2, INK);
  const right = "30 STORIES - 6 SECTIONS";
  cv.text(W - 16 - cv.textW(right, 2), 470, right, 2, RED);
  cv.rect(0, 490, W, 1, GREY);

  type Section = { head: string; items: string[] };
  const leftSections: Section[] = [
    { head: "ASIA", items: [
      "4. INDIA: TWO AAP MLAS QUIT, JOIN BJP",
      "5. INDIA: DELIMITATION BILL PASSES",
      "6. NASA GROWS FRUIT IN SPACE-LIKE ROOM",
      "7. KIM DUE HOME AFTER BEIJING VISIT",
      "8. FAMILY WATCHES DUTERTE HEARING",
      "9. MLA'S SON ACCUSED OF WEDDING MURDER",
    ] },
    { head: "EUROPE", items: [
      "10. EU BOARDS SUSPECT RUSSIAN SHADOW SHIP",
      "11. UK-EU: YOUTH VISAS CAPPED AT 100,000",
      "12. SMART GLASSES BANNED IN PARLIAMENT",
      "13. ESTONIA SEALS RUSSIA BORDER, 6 MONTHS",
      "14. ZELENSKY OFFERS FRONT-LINE CEASEFIRE",
      "15. RUBIO WARNS UKRAINE WAR COULD SPREAD",
    ] },
    { head: "MIDDLE EAST", items: [
      "16. TRUMP, EISENKOT IN FIRST CALL ON IRAN",
      "17. EISENKOT SIGNS DEAL WITH BENNETT CAMP",
    ] },
  ];
  const rightSections: Section[] = [
    { head: "AFRICA", items: [
      "18. EBOLA DEATHS PASS 6,000 IN CONGO",
      "19. 41 ELEPHANTS DIE AFTER PUMP FAILURE",
      "20. JOSE CHAMELEONE DIES, AGED 47",
      "21. FIRE INJURES MIGRANTS DEPORTED BY US",
    ] },
    { head: "AMERICAS", items: [
      "22. US: EPSTEIN FILES BILL HEADS TO TRUMP",
      "23. US: FORD RECALLS 704,152 VEHICLES",
      "24. US: 2 CHILDREN AND AN OFFICER KILLED",
      "25. CHILE FREES ATHLETE IN GEOGLYPH CASE",
      "26. EX-FIRST LADY CHARGED OVER UENO BANK",
      "27. LA BRACES FOR DEADLY WINTER STORM",
    ] },
    { head: "GLOBAL / TECH", items: [
      "28. ANTHROPIC DELAYS NEXT MODEL 6 WEEKS",
      "29. NVIDIA TIGHTENS AI CHIP EXPORT RULES",
      "30. MARKETS: US STOCKS FALL 2ND DAY",
    ] },
  ];
  drawIndexCol(cv, 16, 496, leftSections);
  drawIndexCol(cv, 524, 496, rightSections);

  // ---- overnight UTC timeline (5 markers, filled) ----
  cv.rect(0, 892, W, 2, INK);
  cv.text(16, 898, "OVERNIGHT TIMELINE - ALL TIMES UTC", 2, INK);
  cv.hline(24, 936, 976, INK);
  const marks: [string, string[]][] = [
    ["14:53 UTC", ["CAPE TOWN", "122 BODIES", "CONFIRMED"]],
    ["19:23 UTC", ["NASA GROWS", "FRUIT IN", "SPACE ROOM"]],
    ["20:08 UTC", ["TWO AAP", "MLAS JOIN", "BJP"]],
    ["21:09 UTC", ["EMBASSY HIT", "IN KYIV;", "24 DEAD"]],
    ["21:15 UTC", ["KYIV TOLL", "CONFIRMED", "AT 24"]],
  ];
  marks.forEach(([time, lines], i) => {
    const cx = 122 + i * 195;
    cv.circle(cx, 936, 6, RED);
    cv.circle(cx, 936, 2, CREAM);
    cv.center(cx - 97, 916, 195, time, 2, RED);
    lines.forEach((ln, j) => cv.center(cx - 97, 946 + j * 16, 195, ln, 2, INK));
  });

  // footer
  cv.center(0, 1000, W, "THE MORNING GLOBE - THURSDAY, 3 DECEMBER 2026 - 30 STORIES", 1, GREY);
  cv.rect(0, 1014, W, 6, INK);
  return cv;
}

function drawIndexCol(cv: Canvas, x: number, y0: number, sections: { head: string; items: string[] }[]) {
  let y = y0;
  for (const s of sections) {
    cv.text(x, y, s.head, 2, RED);
    y += 23;
    for (const it of s.items) {
      cv.text(x, y, it, 2, INK);
      y += 23;
    }
  }
}

function panelHead(cv: Canvas, px: number, lines: string[], y: number) {
  for (const ln of lines) { cv.center(px, y, 320, ln, 3, INK); y += 23; }
  cv.rect(px + 110, y + 2, 100, 3, RED);
  return y + 10;
}
function panelBody(cv: Canvas, px: number, text: string, y: number) {
  for (const ln of wrap(text, 25)) { cv.text(px + 10, y, ln, 2, INK); y += 16; }
  return y;
}
function panelSource(cv: Canvas, px: number, src: string, y: number) {
  cv.text(px + 10, y, src, 1, GREY);
}

function drawKyiv(cv: Canvas, px: number) {
  const sy = 186;
  cv.rect(px + 8, sy, 304, 110, DARK);
  // stars
  const stars: [number, number][] = [[30, 8], [90, 20], [160, 10], [230, 26], [280, 12], [120, 34], [200, 40]];
  for (const [sx, syy] of stars) cv.rect(px + 8 + sx, sy + syy, 2, 2, CREAM);
  // skyline
  const bld: [number, number, number, number][] = [
    [20, 44, 60, 66], [90, 24, 50, 86], [150, 54, 70, 56], [230, 34, 60, 76],
  ];
  for (const [bx, by, bw, bh] of bld) cv.rect(px + 8 + bx, sy + by, bw, bh, [16, 19, 28]);
  // lit windows
  const win: [number, number][] = [[30, 54], [48, 66], [66, 54], [100, 34], [118, 50], [100, 66], [160, 64], [180, 76], [200, 64], [240, 44], [260, 58], [278, 44]];
  for (const [wx, wy] of win) cv.rect(px + 8 + wx, sy + wy, 5, 7, [245, 176, 65]);
  // smoke
  cv.circle(px + 118, sy + 18, 9, [107, 114, 128]);
  cv.circle(px + 262, sy + 26, 11, [107, 114, 128]);
  cv.circle(px + 270, sy + 14, 7, [130, 136, 148]);
  // flames at the foot of two buildings
  cv.tri(px + 158, sy + 110, px + 176, sy + 74, px + 194, sy + 110, [232, 100, 28]);
  cv.tri(px + 168, sy + 110, px + 180, sy + 84, px + 192, sy + 110, [245, 176, 65]);
  cv.tri(px + 238, sy + 110, px + 252, sy + 82, px + 266, sy + 110, [232, 100, 28]);
  cv.rect(px + 8, sy + 104, 304, 6, [58, 63, 74]);
  const y = panelHead(cv, px, ["KYIV UNDER FIRE"], 304);
  const y2 = panelBody(cv, px, "24 KILLED ACROSS UKRAINE, 8 IN KYIV. GERMAN EMBASSY DAMAGED NEAR THE OPERA HOUSE.", y);
  panelSource(cv, px, "SOURCES: BBC, WIREMINUTE", y2 + 12);
}

function drawChess(cv: Canvas, px: number) {
  const sy = 186;
  const bx = px + 16, by = sy;
  const cell = 13;
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++)
      cv.rect(bx + c * cell, by + r * cell, cell, cell, (r + c) % 2 === 0 ? [240, 217, 181] : [181, 136, 99]);
  // pieces: letter on square, white = ink on cream disc, black = cream on dark disc
  const pieces: [number, number, string, boolean][] = [
    [4, 0, "K", false], [3, 0, "Q", false], [0, 0, "R", false], [7, 0, "R", false],
    [4, 7, "K", true], [3, 7, "Q", true], [2, 7, "B", true], [5, 7, "B", true],
    [0, 1, "P", false], [1, 1, "P", false], [6, 1, "P", false],
    [0, 6, "P", true], [4, 6, "P", true], [7, 6, "P", true],
    [2, 3, "N", true], [5, 4, "N", false],
  ];
  for (const [c, r, letter, white] of pieces) {
    const cx = bx + c * cell + 6, cy = by + r * cell + 6;
    cv.circle(cx, cy, 5, white ? CREAM : [40, 40, 40]);
    cv.ring(cx, cy, 5, white ? INK : CREAM);
    cv.text(cx - 2, cy - 3, letter, 1, white ? INK : CREAM);
  }
  // clock: 8 seconds left
  const kx = px + 140, ky = sy;
  cv.rect(kx, ky, 164, 104, [255, 252, 244]);
  cv.rect(kx, ky, 164, 2, RED); cv.rect(kx, ky + 102, 164, 2, RED);
  cv.rect(kx, ky, 2, 104, RED); cv.rect(kx + 162, ky, 2, 104, RED);
  cv.center(kx, ky + 10, 164, "CLOCK", 2, GREY);
  cv.center(kx, ky + 32, 164, "0:08", 4, RED);
  cv.center(kx, ky + 66, 164, "SECONDS LEFT", 2, INK);
  cv.center(kx, ky + 86, 164, "MOVE 40", 1, GREY);
  const y = panelHead(cv, px, ["DRAW IN GENEVA"], 304);
  const y2 = panelBody(cv, px, "GAME 7 DRAWN IN 48 MOVES. SINDAROV LEADS 4.5-2.5 AND SURVIVED WITH 8 SECONDS LEFT. GAME 8 TODAY, 15:00 CET.", y);
  panelSource(cv, px, "SOURCES: CHESS.COM, CHESSBASE", y2 + 4);
}

function drawCape(cv: Canvas, px: number) {
  const sy = 186;
  cv.rect(px + 8, sy, 304, 110, [223, 232, 238]);
  // Table Mountain: flat top
  cv.poly([
    [px + 8, sy + 110], [px + 30, sy + 62], [px + 90, sy + 52], [px + 230, sy + 52],
    [px + 280, sy + 78], [px + 312, sy + 92], [px + 312, sy + 110],
  ], [125, 140, 160]);
  // funeral home: white hall with pediment + columns
  cv.tri(px + 68, sy + 78, px + 160, sy + 54, px + 252, sy + 78, CREAM);
  cv.rect(px + 68, sy + 78, 184, 32, CREAM);
  cv.rect(px + 68, sy + 78, 184, 2, INK);
  for (const cx of [84, 124, 164, 204, 236]) cv.rect(px + cx, sy + 80, 6, 30, [70, 70, 70]);
  cv.rect(px + 152, sy + 92, 16, 18, [40, 40, 40]);
  // small grave markers in the yard, two rows
  for (let i = 0; i < 8; i++) {
    cv.rect(px + 30 + i * 32, sy + 116 - 14, 12, 8, [245, 245, 240]);
    cv.rect(px + 30 + i * 32, sy + 116 - 14, 12, 2, GREY);
  }
  const y = panelHead(cv, px, ["122 BODIES IN", "CAPE TOWN"], 304);
  const y2 = panelBody(cv, px, "122 BODIES FOUND IN A FUNERAL-HOME INQUIRY. 30 IDENTIFIED. 10 IN SHALLOW GRAVES, 112 IN STORAGE.", y);
  panelSource(cv, px, "SOURCE: BBC", y2 + 4);
}

// ---------- run ----------
function main() {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "out";
  fs.mkdirSync(outDir, { recursive: true });
  const png = encodePNG(draw());
  fs.writeFileSync(path.join(outDir, "entry.png"), png);
}
main();
