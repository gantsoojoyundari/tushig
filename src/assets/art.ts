/**
 * Original placeholder pixel art, drawn in code.
 * Every function paints ONE frame on a transparent canvas of the size declared
 * in manifest.ts. Replace any of them with a PNG there; nothing else changes.
 */
export type Ctx = CanvasRenderingContext2D;

const P = {
  ink: '#33202F', plum: '#8A3A64', hot: '#D9558F', pink: '#F48FB8', soft: '#FBC3D9', panel: '#FDEAF3',
  lav: '#9B8FD6', skin: '#FFDCC8', skinS: '#F2B8A4', blush: '#F79AA8', white: '#FFFFFF', gold: '#FFD36B', goldS: '#E09A3E',
};

const R = (c: Ctx, col: string, x: number, y: number, w = 1, h = 1) => {
  c.fillStyle = col;
  c.fillRect(Math.round(x), Math.round(y), w, h);
};
/** Rows of [x0, x1] inclusive spans, starting at y. */
const S = (c: Ctx, col: string, y: number, rows: [number, number][], dx = 0) =>
  rows.forEach(([a, b], i) => R(c, col, a + dx, y + i, b - a + 1, 1));
const disc = (c: Ctx, col: string, cx: number, cy: number, rx: number, ry = rx) => {
  for (let y = -Math.ceil(ry); y <= ry; y++) {
    const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.01))));
    if (w > 0 || y === 0) R(c, col, cx - w, cy + y, w * 2 + 1, 1);
  }
};
const line = (c: Ctx, col: string, x0: number, y0: number, x1: number, y1: number, t = 1) => {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) R(c, col, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, t, t);
};
const rng = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
const map = (c: Ctx, x: number, y: number, rows: string[], pal: Record<string, string>) =>
  rows.forEach((r, j) => [...r].forEach((ch, i) => pal[ch] && R(c, pal[ch], x + i, y + j)));

/* ------------------------------------------------------------ characters */

type Pose = { a: number; b: number; la: number; lb: number; bob: number; arm: number };
const POSES: Pose[] = [
  { a: 0, b: 0, la: 0, lb: 0, bob: 0, arm: 0 },
  { a: 0, b: 0, la: 0, lb: 0, bob: 1, arm: 0 },
  { a: 3, b: -3, la: 0, lb: 1, bob: 1, arm: -2 },
  { a: 1, b: -1, la: 0, lb: 3, bob: 0, arm: 0 },
  { a: -3, b: 3, la: 1, lb: 0, bob: 1, arm: 2 },
  { a: -1, b: 1, la: 3, lb: 0, bob: 0, arm: 0 },
  { a: 2, b: -2, la: 4, lb: 1, bob: 0, arm: -3 },
  { a: 2, b: -2, la: 1, lb: 2, bob: 0, arm: -4 },
];

function face(c: Ctx, y: number, blink: boolean) {
  S(c, P.skin, 9 + y, [[11, 22], [11, 23], [11, 23], [11, 23], [11, 23], [11, 23], [12, 22], [14, 20]]);
  R(c, P.skinS, 14, 16 + y, 7);
  if (blink) {
    R(c, P.ink, 14, 13 + y, 3); R(c, P.ink, 20, 13 + y, 3);
  } else {
    for (const x of [15, 20]) {
      R(c, P.ink, x, 11 + y, 2, 3);
      R(c, P.white, x, 11 + y);
    }
  }
  R(c, P.blush, 12, 14 + y, 2); R(c, P.blush, 22, 14 + y, 2);
  R(c, P.hot, 18, 15 + y, 2);
}

/** look: 0 teal top + jeans, 1 pink dress, 2 + long pink hair, 3 + crown. */
export function drawHeroine(c: Ctx, look: number, f: number) {
  const p = POSES[f];
  const y = p.bob;
  const pinkHair = look >= 2;
  const [hair, hi, sh] = pinkHair ? ['#F273AC', '#FFB9D6', '#C9488A'] : ['#6E3B47', '#99606A', '#4C2734'];
  const sway = f === 7 ? -2 : [0, 0, -1, -2, -1, -2, 0, 0][f];

  if (pinkHair) {
    const lift = f === 7 ? 4 : f === 6 ? -1 : 0;
    const rows: [number, number][] = [];
    for (let i = 0; i < 24 - lift; i++) rows.push([7 + Math.round((sway * i) / 16) - (i > 8 && i < 19 ? 1 : 0), 14 - (i > 21 ? 2 : 0)]);
    S(c, hair, 8 + y, rows);
    for (let i = 4; i < 20 - lift; i++) R(c, i % 5 ? sh : hair, 10 + Math.round((sway * i) / 16), 8 + y + i);
    R(c, hi, 7 + Math.round(sway / 3), 14 + y, 1, 5);
  } else {
    S(c, sh, 8 + y, [[8, 13], [7, 13], [7, 13], [7, 13], [7, 13], [7, 13], [7, 13], [7, 13], [8, 13], [9, 12]]);
  }

  // back arm
  R(c, P.skinS, 11 - p.arm * 0.6, 19 + y, 2, 6);

  // legs
  const leg = (x: number, lift: number, back: boolean) => {
    if (look === 0) {
      R(c, back ? '#46619F' : '#5C7FC4', x, 26 + y, 4, 11 - lift - y);
      if (!back) R(c, '#86A5E0', x + 1, 28 + y, 1, 6 - lift);
    } else R(c, back ? P.skinS : P.skin, x, 29, 3, 8 - lift);
    R(c, look === 0 ? P.white : P.hot, x, 37 - lift, 5, 2);
  };
  leg(13 + p.b, p.lb, true);
  leg(16 + p.a, p.la, false);

  // body
  if (look === 0) {
    S(c, '#2FA79B', 17 + y, [[14, 19], [12, 21], [12, 21], [13, 21], [13, 20], [13, 20], [13, 20], [13, 20], [13, 20], [13, 20]]);
    R(c, '#63D0C2', 14, 19 + y, 1, 6);
    R(c, '#5C7FC4', 13, 26 + y, 8, 2);
  } else {
    S(c, P.pink, 17 + y, [
      [14, 19], [12, 21], [12, 21], [13, 21], [13, 20], [13, 20],
      [12, 21], [12, 21], [11, 22], [11, 22], [10, 23], [10, 23],
    ]);
    const s = Math.round(sway / 2);
    const hem = f === 7 ? 1 : 0;
    S(c, P.pink, 29 + y, [[9 + s - hem, 24], [9 + s - hem, 24], [8 + s - hem, 25], [8 + s - hem, 25]]);
    R(c, P.soft, 8 + s - hem, 33 + y, 18 + hem, 1);
    R(c, P.hot, 13, 22 + y, 8);
    for (const [x, h] of [[12, 8], [17, 9], [21, 7]]) R(c, '#E670A2', x, 24 + y, 1, h);
    R(c, P.soft, 14, 24 + y, 1, 8);
    R(c, P.white, 16, 18 + y, 2);
  }
  // front arm
  R(c, look === 0 ? '#2FA79B' : P.soft, 20 + p.arm * 0.3, 18 + y, 2, 2);
  R(c, P.skin, 20 + p.arm * 0.6, 20 + y, 2, 5);

  face(c, y, false);
  // hair cap and fringe
  S(c, hair, 3 + y, [[13, 19], [10, 21], [9, 23], [8, 24], [8, 24], [8, 24], [8, 24]]);
  S(c, hair, 10 + y, [[8, 14], [8, 13], [8, 12], [8, 11], [8, 10], [8, 10]]);
  R(c, hair, 18, 10 + y, 3); R(c, hair, 23, 10 + y, 2, 3);
  S(c, hi, 5 + y, [[12, 17], [11, 13]]);
  R(c, sh, 15, 9 + y); R(c, sh, 21, 9 + y);
  if (look < 2) R(c, P.hot, 9, 9 + y, 2, 2);

  if (look >= 3) {
    map(c, 11, y + 1, ['g..g..g..g', 'gg.gg.gg.g', 'gggrgggrgg', 'ssssssssss'], { g: P.gold, s: P.goldS, r: P.hot });
  }
}

/** Two-frame idle: 0 open eyes, 1 blink. */
export function drawBoyfriend(c: Ctx, f: number) {
  R(c, '#2B2230', 9, 18, 3, 3); R(c, P.skinS, 10, 21, 2, 6);
  R(c, '#46619F', 12, 27, 4, 10); R(c, '#5C7FC4', 17, 27, 4, 10); R(c, '#86A5E0', 18, 29, 1, 6);
  R(c, P.white, 11, 37, 5, 2); R(c, P.white, 17, 37, 5, 2);
  S(c, '#2B2230', 17, [[13, 20], [11, 22], [11, 22], [12, 21], [12, 21], [12, 21], [12, 21], [12, 21], [12, 21], [12, 21]]);
  R(c, '#54445C', 13, 19, 1, 6);
  R(c, '#2B2230', 21, 18, 3, 3); R(c, P.skin, 22, 21, 2, 6);
  face(c, 0, f === 1);
  const h = '#3A2A38';
  S(c, h, 2, [[13, 18], [10, 21], [8, 23], [8, 24], [7, 24], [8, 24], [8, 24], [8, 24]]);
  R(c, h, 8, 10, 4, 3); R(c, h, 8, 13, 2, 2); R(c, h, 14, 10, 2); R(c, h, 19, 10, 3); R(c, h, 23, 10, 2, 2);
  S(c, '#6B5068', 4, [[12, 16], [11, 13]]);
}

export function drawPortrait(c: Ctx, f: number) {
  // backdrop
  R(c, '#C9B8EC', 0, 0, 48, 48);
  disc(c, '#E9C7EA', 24, 20, 20);
  for (const [x, y] of [[4, 6], [41, 9], [6, 30], [43, 28], [38, 3]]) { R(c, P.pink, x, y, 2, 2); R(c, P.white, x + 1, y); }
  // shoulders + t-shirt
  S(c, '#2B2230', 38, [[14, 33], [10, 37], [7, 40], [6, 41], [5, 42], [5, 42], [4, 43], [4, 43], [4, 43], [4, 43]]);
  S(c, '#54445C', 41, [[8, 10], [7, 9], [7, 8], [6, 8]]);
  R(c, P.skinS, 20, 34, 8, 6); S(c, P.skin, 38, [[19, 28], [20, 27], [22, 25]]);
  // ears + face
  R(c, P.skinS, 10, 22, 3, 6); R(c, P.skinS, 35, 22, 3, 6);
  S(c, P.skin, 12, [...Array(17).fill([12, 35]), [12, 35], [13, 34], [13, 34], [14, 33], [15, 32], [17, 30], [19, 28]] as [number, number][]);
  // eyes
  for (const x of [16, 28]) {
    if (f === 1) { R(c, P.ink, x, 25, 5); R(c, P.ink, x - 1, 24); R(c, P.ink, x + 5, 24); }
    else {
      R(c, P.ink, x + 1, 21, 3, 6); R(c, P.ink, x, 22, 5, 4); R(c, '#6A4358', x + 1, 24, 3, 2);
      R(c, P.white, x + 1, 22, 1, 2); R(c, P.white, x + 3, 25);
    }
    R(c, '#4A3344', x, 18, 5);
  }
  R(c, P.blush, 13, 28, 4, 2); R(c, P.blush, 31, 28, 4, 2);
  R(c, P.skinS, 23, 27, 2);
  R(c, '#B4486B', 21, 31, 6); R(c, '#B4486B', 20, 30); R(c, '#B4486B', 27, 30);
  // hair
  const h = '#3A2A38';
  S(c, h, 3, [[19, 29], [15, 33], [12, 36], [10, 37], [9, 38], [9, 39], [8, 39], [8, 39], [8, 39], [8, 39], [8, 39], [8, 39]]);
  S(c, h, 15, [[8, 20], [8, 18], [8, 14], [8, 12], [9, 11], [9, 11], [10, 11]]);
  S(c, h, 15, [[24, 39], [27, 39], [33, 39], [35, 39], [36, 38], [36, 38], [36, 37]]);
  S(c, '#6B5068', 6, [[16, 25], [14, 20], [13, 16], [12, 14]]);
  R(c, '#6B5068', 28, 8, 5); R(c, h, 17, 2, 3); R(c, h, 26, 2, 4);
}

/* ------------------------------------------------------------- collectibles */

export function drawOrb(c: Ctx, f: number, core: string, mid: string, edge: string) {
  disc(c, edge, 8, 8, 6); disc(c, mid, 8, 8, 5); disc(c, core, 7, 7, 2 + (f % 2));
  R(c, P.white, 5, 4, 2, 2); R(c, P.white, 4, 6);
  const s = [[14, 2], [1, 12], [13, 13], [2, 3]][f];
  R(c, P.white, s[0], s[1]); R(c, core, s[0] - 1, s[1]); R(c, core, s[0] + 1, s[1]); R(c, core, s[0], s[1] - 1); R(c, core, s[0], s[1] + 1);
}

export function drawCrownSmall(c: Ctx, f: number) {
  map(c, 1, 3, [
    '......r.......', '.r....g....r..', '.g...ggg...g..', '.gg..ggg..gg..', '.ggggggggggg..', '.gwggrggbggg..', '.ggggggggggg..', '.sssssssssss..',
  ], { g: P.gold, s: P.goldS, r: P.hot, b: P.lav, w: P.white });
  const x = [3, 6, 9, 12][f];
  R(c, P.white, x, 7, 1, 3);
}

export function drawItem(c: Ctx, kind: 'dress' | 'hair' | 'crown') {
  R(c, '#F9D3E6', 0, 0, 48, 48);
  disc(c, '#FDEAF3', 24, 24, 20);
  for (const [x, y] of [[5, 7], [40, 6], [4, 38], [42, 36], [38, 42]]) { R(c, P.white, x, y - 1, 1, 3); R(c, P.white, x - 1, y, 3, 1); }
  if (kind === 'dress') {
    const rows: [number, number][] = [];
    for (let i = 0; i < 8; i++) rows.push([17 + (i > 3 ? 1 : 0), 30 - (i > 3 ? 1 : 0)]);
    for (let i = 0; i < 20; i++) rows.push([17 - Math.round(i * 0.5), 30 + Math.round(i * 0.5)]);
    S(c, P.pink, 11, rows);
    R(c, P.hot, 18, 6, 2, 5); R(c, P.hot, 28, 6, 2, 5);
    R(c, P.hot, 18, 18, 12, 2); R(c, P.plum, 23, 18, 2, 2);
    for (const [x0, x1] of [[19, 14], [24, 24], [28, 33]]) line(c, '#E670A2', x0, 21, x1, 37);
    line(c, P.soft, 21, 21, 18, 37, 2);
    for (let x = 8; x < 40; x += 4) { R(c, P.white, x, 38, 3, 2); R(c, P.soft, x + 1, 40, 1, 1); }
    R(c, P.white, 20, 12, 8, 1); R(c, P.soft, 19, 13, 1, 4);
  } else if (kind === 'hair') {
    const h = '#F273AC';
    S(c, h, 6, [[18, 29], [14, 33], [12, 35], [10, 37], [9, 38], [8, 39]]);
    for (let i = 0; i < 29; i++) {
      const w = Math.round(Math.sin(i / 4) * 1.6);
      R(c, h, 8 + w, 12 + i, 32 - (i > 24 ? 2 : 0), 1);
    }
    S(c, P.skin, 16, [[17, 30], [16, 31], [16, 31], [16, 31], [16, 31], [16, 31], [16, 31], [17, 30], [18, 29], [20, 27]]);
    R(c, P.skinS, 22, 26, 4, 3);
    R(c, P.ink, 18, 21, 3); R(c, P.ink, 27, 21, 3); R(c, P.blush, 17, 23, 2); R(c, P.blush, 29, 23, 2); R(c, P.hot, 23, 24, 2);
    R(c, h, 16, 15, 16, 2); R(c, h, 16, 17, 4, 2); R(c, h, 24, 17, 5, 1);
    for (const x of [11, 14, 33, 36]) for (let i = 0; i < 24; i++) R(c, '#C9488A', x + Math.round(Math.sin((i + 4) / 4) * 1.6), 16 + i);
    S(c, '#FFB9D6', 9, [[16, 26], [13, 18], [12, 14], [11, 13]]);
    for (let i = 0; i < 12; i++) R(c, '#FFB9D6', 9 + Math.round(Math.sin((i + 6) / 4) * 1.6), 18 + i);
  } else {
    S(c, P.gold, 14, [[23, 24], [22, 25], [22, 25], [21, 26], [21, 26], [20, 27], [20, 27], [19, 28]]);
    for (const m of [0, 1]) for (let i = 0; i < 12; i++) R(c, P.gold, m ? 38 - i * 0.2 - (i + 2) : 8 + i * 0.2, 16 + i, i + 3, 1);
    R(c, P.gold, 10, 22, 28, 12); R(c, P.goldS, 10, 32, 28, 4); R(c, '#FFF0B8', 11, 24, 26, 1);
    for (const [x, y, k] of [[24, 12, P.hot], [8, 14, P.hot], [40, 14, P.hot]] as [number, number, string][]) { disc(c, k, x, y, 2); R(c, P.white, x - 1, y - 1); }
    for (const [x, k] of [[15, P.lav], [24, P.hot], [33, P.lav]] as [number, string][]) { disc(c, k, x, 28, 2); R(c, P.white, x - 1, 27); }
  }
}

export function drawReward(c: Ctx, kind: 'dinner' | 'movie' | 'dessert' | 'photobooth') {
  if (kind === 'dinner') {
    R(c, '#FFE6A8', 5, 9, 14, 3); for (let x = 6; x < 18; x += 3) R(c, P.goldS, x, 9, 1, 3);
    R(c, '#7BBF7A', 14, 8, 3, 2); disc(c, P.white, 8, 9, 2); R(c, P.gold, 8, 9, 1, 1);
    S(c, P.hot, 12, [[2, 21], [2, 21], [3, 20], [3, 20], [4, 19], [5, 18], [7, 16]]);
    R(c, P.soft, 4, 13, 14, 1); R(c, P.plum, 8, 19, 8, 2);
    line(c, '#8A5A44', 15, 8, 21, 1); line(c, '#8A5A44', 17, 8, 23, 2);
  } else if (kind === 'photobooth') {
    // A strip of three shots of the couple
    R(c, P.white, 6, 1, 12, 22);
    [P.pink, P.lav, P.gold].forEach((bg, i) => {
      const y = 3 + i * 6;
      R(c, bg, 7, y, 10, 5);
      for (const [x, hair] of [[8, P.hot], [13, P.ink]] as [number, string][]) { R(c, hair, x, y + 1, 3, 2); R(c, P.skin, x, y + 2, 3, 2); R(c, hair, x, y + 4, 3, 1); }
    });
    R(c, P.hot, 11, 21, 2, 1);
  } else if (kind === 'movie') {
    for (const [x, y] of [[6, 6], [10, 4], [14, 5], [17, 7], [8, 8], [13, 8]]) { disc(c, '#FFF3CF', x, y, 2); R(c, P.gold, x, y + 1); }
    for (let i = 0; i < 12; i++) for (let x = 4 + (i >> 2); x < 20 - (i >> 2); x++) R(c, Math.floor((x - 4) / 3) % 2 ? P.white : P.hot, x, 10 + i);
    disc(c, P.pink, 12, 15, 2);
  } else {
    S(c, '#FFF3E6', 9, [[4, 19], [3, 20], [3, 20]]); R(c, '#F7B7CF', 3, 12, 18, 4); R(c, '#FFF3E6', 3, 15, 18, 2); R(c, '#D98BA6', 3, 17, 18, 3);
    for (let x = 4; x < 20; x += 4) R(c, P.white, x, 12, 2, 2);
    disc(c, '#E8405E', 12, 6, 3); R(c, P.white, 11, 5); R(c, '#7BBF7A', 11, 2, 3, 1);
    R(c, P.lav, 2, 20, 20, 2);
  }
}

/* --------------------------------------------------------------- world */

/** 0 left cap, 1 middle, 2 right cap */
export function drawPlatform(c: Ctx, f: number) {
  R(c, '#B9775C', 0, 2, 16, 6); R(c, '#E0A37D', 0, 2, 16, 2); R(c, '#8A4E48', 0, 7, 16, 2); R(c, '#6B3444', 0, 9, 16, 1);
  R(c, '#8A4E48', 7, 4, 1, 4); R(c, '#CC8B69', 2, 5, 3, 1); R(c, '#CC8B69', 10, 6, 4, 1);
  R(c, P.pink, 0, 0, 16, 2); R(c, P.soft, 1, 0, 5, 1); R(c, P.soft, 10, 0, 4, 1);
  for (const [x, h] of [[1, 2], [5, 1], [9, 3], [13, 1]]) R(c, P.pink, x, 2, 2, h);
  if (f === 0) { c.clearRect(0, 0, 1, 1); c.clearRect(0, 8, 2, 4); R(c, '#6B3444', 0, 2, 1, 6); R(c, '#6B3444', 4, 10, 2, 2); }
  if (f === 2) { c.clearRect(15, 0, 1, 1); c.clearRect(14, 8, 2, 4); R(c, '#6B3444', 15, 2, 1, 6); R(c, '#6B3444', 10, 10, 2, 2); }
}

/** 0 grass top, 1 fill */
export function drawGround(c: Ctx, f: number) {
  R(c, P.ink, 0, 0, 16, 16);
  if (f === 0) {
    R(c, '#8C4A78', 0, 3, 16, 3); R(c, '#5E3355', 0, 6, 16, 2);
    for (const [x, h] of [[0, 2], [2, 3], [5, 2], [7, 3], [10, 1], [12, 3], [14, 2]]) { c.clearRect(x, 0, 2, 3 - h); R(c, '#B4628F', x, 3 - h, 1, h); R(c, '#8C4A78', x + 1, 4 - h, 1, h); }
    for (const x of [4, 9, 11]) c.clearRect(x, 0, 1, 3);
    R(c, P.pink, 3, 5, 2, 1); R(c, P.soft, 12, 6, 2, 1);
  } else { R(c, '#442C3F', 3, 4, 2, 1); R(c, '#442C3F', 11, 10, 3, 1); R(c, '#291925', 7, 13, 2, 1); }
}

export function drawPetal(c: Ctx, f: number) {
  map(c, 1, 1, [
    ['.pp...', 'pwpp..', 'ppppp.', '.pppd.', '..pd..', '......'],
    ['......', '..ppp.', 'ppwppd', '.ppdd.', '......', '......'],
    ['...pp.', '..pwpp', '.ppppp', '.dppp.', '..dp..', '......'],
    ['......', '......', '.ppppd', 'pwpdd.', '......', '......'],
  ][f], { p: '#FFB3D0', w: '#FFE3EE', d: '#F07FAE' });
}

export function drawHeart(c: Ctx, f: number) {
  const o = f ? 0 : 1;
  const big = ['.hh...hh.', 'hwwh.hhhh', 'hwhhhhhhh', 'hhhhhhhhd', '.hhhhhhd.', '..hhhhd..', '...hhd...', '....d....'];
  map(c, 3, 3 + o, big, { h: '#FF6FA5', w: P.white, d: P.hot });
}

export function drawSparkle(c: Ctx, f: number) {
  const r = [1, 3, 2, 1][f];
  R(c, P.white, 3, 3 - r, 1, r * 2 + 1); R(c, P.white, 3 - r, 3, r * 2 + 1, 1);
  if (f === 1) for (const [x, y] of [[2, 2], [4, 2], [2, 4], [4, 4]]) R(c, '#FFD0E4', x, y);
}

/* ----------------------------------------------------------- backgrounds */

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** Dithered vertical ramp: chunky bands with ordered dithering between them. */
function dither(c: Ctx, w: number, y0: number, y1: number, cols: string[]) {
  const img = c.createImageData(w, y1 - y0);
  const rgb = cols.map(hex);
  for (let y = 0; y < y1 - y0; y++) {
    const t = (y / (y1 - y0)) * (cols.length - 1);
    const i = Math.min(cols.length - 2, Math.floor(t));
    const k = (t - i - 0.5) * 1.6 + 0.5;
    for (let x = 0; x < w; x++) {
      const col = rgb[k > (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16 ? i + 1 : i];
      const o = (y * w + x) * 4;
      img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = 255;
    }
  }
  c.putImageData(img, 0, y0);
}

function pagoda(c: Ctx, x: number, base: number, tiers: number, w: number, col: string, lit: string) {
  let y = base;
  for (let i = 0; i < tiers; i++) {
    const tw = Math.round(w * (1 - i * 0.14));
    const bw = Math.round(tw * 0.56);
    const wall = Math.round(w * 0.24);
    R(c, col, x - bw / 2, y - wall, bw, wall);
    for (let k = -1; k <= 1; k++) R(c, lit, x + k * Math.round(bw / 3) - 1, y - wall + 3, 2, Math.max(3, wall - 6));
    y -= wall;
    const roof = Math.round(w * 0.13);
    for (let r = 0; r < roof; r++) R(c, col, x - tw / 2 + r * 1.6, y - r, Math.round(tw - r * 3.2), 1);
    R(c, col, x - tw / 2 - 2, y - 2, 3, 2); R(c, col, x + tw / 2 - 1, y - 2, 3, 2);
    y -= roof;
  }
  R(c, col, x - 1, y - 16, 2, 17); R(c, col, x - 2, y - 6, 4, 1); R(c, col, x - 2, y - 10, 4, 1);
}

const BLOOM = ['#D9739F', '#F08DB6', '#FBB1CE', '#FFD6E6'];
function blossoms(c: Ctx, x: number, y: number, r: number, rand: () => number, pal = BLOOM) {
  pal.forEach((col, i) => {
    const n = [9, 9, 8, 7][i];
    for (let k = 0; k < n; k++) {
      const a = rand() * 6.28, d = rand() * r * (0.95 - i * 0.12);
      disc(c, col, x + Math.cos(a) * d - i, y + Math.sin(a) * d * 0.7 - i * 1.6, Math.max(1, r * (0.42 - i * 0.105)));
    }
  });
  for (let k = 0; k < r * 0.8; k++) R(c, '#FFF1F6', x + (rand() - 0.6) * r * 1.5, y + (rand() - 0.75) * r * 1.1);
}

export function drawBackground(c: Ctx) {
  const W = 240, H = 520, rand = rng(7);
  dither(c, W, 0, 400, ['#6F63B5', '#8578C8', '#9B8FD6', '#B898DA', '#D59BD2', '#F09CC4', '#F9B3C6', '#FFD0C8']);
  for (let i = 0; i < 46; i++) R(c, rand() > 0.4 ? '#D9D0FA' : '#FFFFFF', rand() * W, rand() * 150);
  disc(c, '#FFDCD6', 150, 262, 37); disc(c, '#FFEDE4', 150, 262, 33);
  for (let y = 276; y < 300; y += 6) { const w = Math.round(37 * Math.sqrt(1 - ((y - 262) / 38) ** 2)); R(c, '#F9B3C6', 150 - w, y, w * 2 + 1, 1 + Math.floor((y - 276) / 8)); }
  // mountains
  for (let x = 0; x < W; x++) {
    const a = 318 - Math.max(0, 66 - Math.abs(x - 58) * 1.05) + Math.sin(x / 9) * 2;
    R(c, '#C48BC6', x, a, 1, 120);
    if (a < 274) R(c, '#F3C6E0', x, a, 1, Math.min(9, 276 - a) + (x % 3));
    const b = 340 - 16 * Math.sin(x / 38 + 2) - 5 * Math.sin(x / 11);
    R(c, '#AC74B6', x, b, 1, 100);
  }
  pagoda(c, 196, 388, 5, 50, '#6B4A94', '#FFC48F');
  pagoda(c, 34, 396, 3, 40, '#7B559E', '#FFC48F');
  // torii
  R(c, '#94477D', 103, 356, 4, 40); R(c, '#94477D', 131, 356, 4, 40); R(c, '#94477D', 97, 352, 44, 5); R(c, '#B65C93', 95, 350, 48, 2); R(c, '#94477D', 101, 364, 36, 3);
  // orchard
  const far = ['#A95C97', '#C873A6', '#DD8AB5', '#EFA6C6'];
  for (let x = -8; x < W + 16; x += 19) blossoms(c, x, 394 + rand() * 10, 15 + rand() * 5, rand, far);
  dither(c, W, 404, H, ['#A85F93', '#94548A', '#7B477A', '#5E3862', '#47294A']);
  for (let x = 0; x < W; x++) R(c, x % 3 ? '#B86E9F' : '#CF83AD', x, 402 + Math.round(Math.sin(x / 13) * 1.5), 1, 5);
  // path narrowing to the torii
  for (let y = 404; y < H; y++) { const w = 12 + (y - 404) * 0.62; R(c, (y >> 2) % 4 ? '#C987AE' : '#D597B8', 119 - w / 2 + Math.sin(y / 26) * 6, y, Math.round(w), 1); }
  for (let i = 0; i < 240; i++) { const y = 408 + rand() * 110; R(c, BLOOM[1 + Math.floor(rand() * 3)], rand() * W, y, y > 460 ? 2 : 1, 1); }
  for (const [x, y, r] of [[4, 408, 24], [238, 410, 26], [24, 418, 14], [218, 422, 15]]) blossoms(c, x, y, r, rand);
}

export function drawCloud(c: Ctx, f: number) {
  const puffs = f ? [[14, 24, 9], [26, 18, 12], [42, 20, 11], [56, 25, 8], [68, 28, 5]] : [[12, 27, 6], [23, 23, 9], [38, 16, 13], [54, 21, 11], [67, 26, 7]];
  for (const [dy, dr, col] of [[2, 1, '#D98FC0'], [0, 0, '#F9B9D6'], [-2, -2, '#FFD9E8'], [-4, -5, '#FFF3F8']] as [number, number, string][])
    for (const [x, y, r] of puffs) if (r + dr > 1) disc(c, col, x + (dy < 0 ? -1 : 0), y + dy, r + dr, (r + dr) * 0.8);
  c.clearRect(0, 32, 80, 8); R(c, '#D98FC0', 8, 31, 62, 1); c.clearRect(0, 31, 9, 1); c.clearRect(69, 31, 11, 1);
}

export function drawBranch(c: Ctx) {
  const rand = rng(21);
  const pts = [[0, 14], [26, 20], [50, 16], [78, 28], [104, 24]];
  for (let i = 0; i < pts.length - 1; i++) {
    const t = 6 - i;
    line(c, '#4E2B40', pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], t);
    line(c, '#7A4A5E', pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], Math.max(1, t - 4));
  }
  line(c, '#4E2B40', 26, 22, 44, 48, 3); line(c, '#4E2B40', 44, 48, 48, 66, 2); line(c, '#4E2B40', 60, 20, 72, 6, 2); line(c, '#4E2B40', 0, 24, 14, 56, 3);
  for (const [x, y, r] of [[8, 8, 15], [30, 12, 13], [54, 10, 12], [74, 6, 9], [84, 26, 11], [104, 24, 8], [44, 44, 11], [49, 64, 8], [12, 40, 12], [15, 60, 9]]) blossoms(c, x, y, r, rand);
}

/** 4-frame loop: legs and spokes turn, rider bobs. Faces right. */
export function drawCyclist(c: Ctx, f: number) {
  const b = f % 2;
  const wheel = (x: number) => {
    for (let a = 0; a < 40; a++) R(c, P.ink, x + Math.cos((a / 40) * 6.28) * 9, 44 + Math.sin((a / 40) * 6.28) * 9, 2, 2);
    for (let k = 0; k < 4; k++) { const a = (k / 4) * 6.28 + (f / 4) * 1.57; line(c, '#C8A8C8', x, 44, x + Math.cos(a) * 7, 44 + Math.sin(a) * 7); }
    R(c, P.gold, x, 44, 2, 2);
  };
  wheel(13); wheel(49);
  const ang = (f / 4) * 6.28;
  const px = 29 + Math.cos(ang) * 4, py = 44 + Math.sin(ang) * 4;
  const qx = 29 - Math.cos(ang) * 4, qy = 44 - Math.sin(ang) * 4;
  const limb = (x: number, y: number, col: string) => { const kx = (24 + x) / 2 + 5, ky = (29 + y) / 2 - 2; line(c, col, 23, 29 + b, kx, ky, 4); line(c, col, kx, ky, x, y - 2, 3); R(c, P.white, x - 1, y, 6, 2); };
  limb(qx, qy, '#46619F');
  line(c, P.hot, 14, 44, 24, 33, 2); line(c, P.hot, 24, 33, 43, 32, 2); line(c, P.hot, 24, 33, 29, 44, 2); line(c, P.hot, 29, 44, 43, 33, 2); line(c, P.hot, 14, 44, 29, 44, 2);
  line(c, P.plum, 42, 27, 49, 44, 2); line(c, P.plum, 41, 27, 46, 26, 2); R(c, P.plum, 20, 31, 8, 2);
  // flower basket
  R(c, '#D9A066', 46, 28, 11, 7); R(c, '#A8703F', 46, 31, 11, 1); for (let x = 48; x < 57; x += 3) R(c, '#A8703F', x, 28, 1, 7);
  for (const [x, y, k] of [[47, 26, P.pink], [51, 24, '#FFD6E6'], [55, 26, P.hot]] as [number, number, string][]) { disc(c, k, x, y, 2); R(c, P.gold, x, y); }
  limb(px, py, '#5C7FC4');
  // rider
  c.save(); c.translate(0, b);
  for (let i = 0; i < 13; i++) R(c, '#2B2230', 20 + (12 - i) * 0.45, 17 + i, 9, 1);
  line(c, '#2B2230', 31, 19, 35, 23, 3); line(c, P.skin, 35, 23, 42, 26 - b, 2);
  c.translate(9, 1); face(c, 0, false);
  const h = '#3A2A38';
  S(c, h, 2, [[13, 18], [10, 21], [8, 23], [8, 24], [7, 24], [8, 24], [8, 24], [8, 24]]);
  R(c, h, 8, 10, 4, 3); R(c, h, 8, 13, 2, 2); R(c, h, 14, 10, 2); R(c, h, 19, 10, 3); R(c, h, 5 + b, 6, 3, 2);
  S(c, '#6B5068', 4, [[12, 16], [11, 13]]);
  c.restore();
}

/* --------------------------------------------------------------- gifts + UI */

export function drawGift(c: Ctx, f: number, box: string, shade: string, rib: string) {
  R(c, box, 5, 15, 22, 14); R(c, shade, 5, 25, 22, 4); R(c, shade, 5, 15, 22, 2); R(c, rib, 14, 15, 4, 14);
  const y = f ? -5 : 0;
  if (f) { R(c, P.ink, 6, 13, 20, 2); R(c, '#FFF3CF', 9, 11, 14, 3); }
  c.save(); c.translate(f ? 2 : 0, y);
  R(c, box, 3, 10, 26, 6); R(c, shade, 3, 14, 26, 2); R(c, P.white, 4, 11, 5, 1); R(c, rib, 14, 10, 4, 6);
  S(c, rib, 4, [[8, 12], [7, 14], [7, 15], [8, 15], [10, 15], [13, 15]]); S(c, rib, 4, [[19, 23], [17, 24], [16, 24], [16, 23], [16, 21], [16, 18]]);
  R(c, P.white, 9, 6, 2, 1); R(c, P.white, 20, 6, 2, 1); R(c, shade, 15, 7, 2, 3);
  c.restore();
}

export function drawEnvelope(c: Ctx, part: 'closed' | 'back' | 'front') {
  if (part !== 'front') { R(c, part === 'back' ? '#E9A3C2' : '#FFF4F8', 2, 20, 76, 36); }
  if (part === 'back') { for (let i = 0; i < 19; i++) R(c, '#F9C9DC', 2 + i * 2, 20 - i, 76 - i * 4, 1); return; }
  if (part === 'closed') for (let i = 0; i < 20; i++) { R(c, '#FBD3E3', 2 + i * 1.9, 20 + i, 76 - Math.round(i * 3.8), 1); R(c, P.pink, 2 + i * 1.9, 20 + i, 2, 1); R(c, P.pink, 76 - i * 1.9, 20 + i, 2, 1); }
  else for (let i = 0; i < 36; i++) { const w = Math.min(38, 4 + i * 1.5); R(c, '#FFF4F8', 2, 20 + i, w, 1); R(c, '#FFF4F8', 78 - w, 20 + i, w, 1); R(c, P.pink, 2 + w - 1, 20 + i, 1, 1); R(c, P.pink, 78 - w, 20 + i, 1, 1); }
  R(c, P.pink, 2, 54, 76, 2);
  if (part === 'closed') { disc(c, P.hot, 40, 38, 6); map(c, 36, 35, ['.ww.ww.', 'wwwwwww', '.wwwww.', '..www..', '...w...'], { w: P.white }); }
}

export function drawPhoto(c: Ctx, n: number) {
  const rand = rng(n * 97), W = 64;
  if (n === 1) {
    dither(c, W, 0, 64, ['#9B8FD6', '#C99ADA', '#F6A9C6', '#FFD0C8']);
    R(c, '#8C4A78', 0, 50, 64, 14); R(c, '#B4628F', 0, 49, 64, 2);
    line(c, '#4E2B40', 40, 50, 42, 26, 5); line(c, '#4E2B40', 42, 32, 28, 18, 3); line(c, '#4E2B40', 43, 30, 56, 18, 3);
    for (const [x, y, r] of [[26, 16, 13], [42, 12, 14], [57, 17, 11], [36, 22, 9]]) blossoms(c, x, y, r, rand);
    c.save(); c.translate(-2, 12); drawHeroine(c, 1, 0); c.translate(15, 0); c.translate(32, 0); c.scale(-1, 1); drawBoyfriend(c, 0); c.restore();
    for (let i = 0; i < 26; i++) R(c, '#FFD6E6', rand() * 64, 20 + rand() * 42, 2, 1);
  } else if (n === 2) {
    R(c, '#F7D9C4', 0, 0, 64, 40); for (let x = 0; x < 64; x += 8) R(c, '#F0C8B0', x, 0, 4, 40);
    R(c, '#C48B74', 36, 5, 24, 24); R(c, '#C9B8EC', 38, 7, 20, 20); R(c, '#C48B74', 47, 7, 2, 20); R(c, '#C48B74', 38, 16, 20, 2);
    blossoms(c, 54, 11, 6, rand);
    R(c, '#A8654F', 0, 40, 64, 24); R(c, '#C98468', 0, 40, 64, 3);
    for (const x of [18, 44]) {
      disc(c, '#FBE3EC', x, 55, 13, 4); R(c, x < 30 ? P.hot : P.lav, x - 8, 38, 16, 14); R(c, P.white, x - 6, 40, 2, 9); R(c, x < 30 ? P.hot : P.lav, x + 8, 41, 4, 2); R(c, x < 30 ? P.hot : P.lav, x + 10, 43, 2, 5); R(c, x < 30 ? P.hot : P.lav, x + 8, 47, 4, 2);
      R(c, '#7A4636', x - 7, 38, 14, 2); for (let i = 0; i < 9; i++) R(c, P.white, x - 2 + Math.sin(i / 1.6) * 2, 34 - i, 2, 1);
    }
  } else if (n === 3) {
    dither(c, W, 0, 38, ['#8578C8', '#D59BD2', '#FF9FB4', '#FFC48F', '#FFE0A8']); disc(c, '#FFF3CF', 32, 34, 11);
    dither(c, W, 36, 56, ['#C873A6', '#9A5FA8', '#6F56A0']); for (let i = 0; i < 16; i++) R(c, '#FFE0A8', 26 + rand() * 12 - i * 0.3, 37 + i, 6 + rand() * 8, 1);
    R(c, '#E9B99A', 0, 55, 64, 9); R(c, '#FFF1E4', 0, 54, 64, 1); for (let i = 0; i < 22; i++) R(c, '#D29A80', rand() * 64, 57 + rand() * 7);
    for (const x of [27, 35]) { disc(c, P.ink, x, 44, 3); R(c, P.ink, x - 3, 47, 7, 10); } R(c, P.ink, 29, 51, 5, 2);
    for (const [x, y] of [[10, 12], [17, 9], [50, 14]]) { R(c, P.plum, x, y, 2, 1); R(c, P.plum, x + 3, y, 2, 1); R(c, P.plum, x + 2, y + 1); }
  } else {
    dither(c, W, 0, 64, ['#2E2760', '#473B86', '#6F63B5', '#B07FC0']); for (let i = 0; i < 50; i++) R(c, rand() > 0.3 ? '#D9D0FA' : '#FFE9A8', rand() * 64, rand() * 44);
    disc(c, '#FFF3CF', 48, 14, 8); disc(c, '#473B86', 52, 12, 7);
    line(c, P.white, 8, 6, 20, 14); R(c, P.white, 20, 13, 2, 2);
    for (let x = 0; x < 64; x++) R(c, '#33203F', x, 50 - Math.sin(x / 14) * 4, 1, 20);
    // two cats under the moon
    for (const [x, k] of [[24, '#F7D9C4'], [36, '#1F1530']] as [number, string][]) {
      disc(c, k, x, 47, 5, 6); disc(c, k, x, 39, 4); R(c, k, x - 4, 34, 2, 3); R(c, k, x + 3, 34, 2, 3); line(c, k, x + (x < 30 ? -5 : 5), 52, x + (x < 30 ? -9 : 9), 46, 2);
    }
    map(c, 27, 26, ['.h.h.', 'hhhhh', '.hhh.', '..h..'], { h: '#FF6FA5' });
  }
}

export function drawCover(c: Ctx) {
  dither(c, 64, 0, 64, ['#6F63B5', '#B898DA', '#F48FB8', '#FFD0C8']);
  const rand = rng(5);
  disc(c, P.ink, 34, 34, 23); for (const r of [20, 16, 12]) { disc(c, '#5A3D54', 34, 34, r); disc(c, P.ink, 34, 34, r - 1); }
  disc(c, P.pink, 34, 34, 8); disc(c, P.panel, 34, 34, 2);
  line(c, '#8A6A84', 20, 24, 26, 18); line(c, '#8A6A84', 42, 50, 48, 44);
  for (const [x, y, r] of [[4, 6, 13], [20, 3, 9], [2, 24, 8], [60, 60, 11], [46, 63, 8]]) blossoms(c, x, y, r, rand);
}

/** 0 left, 1 right, 2 play, 3 pause, 4 sound on, 5 sound off, 6 back 10, 7 forward 10 */
export function drawIcon(c: Ctx, f: number) {
  const k = P.plum;
  const tri = (x: number, dir: number, h: number) => { for (let i = 0; i < h; i++) R(c, k, dir > 0 ? x + i : x - i, 8 - (h - i), 1, (h - i) * 2); };
  if (f === 0) { tri(10, -1, 7); }
  if (f === 1) { tri(5, 1, 7); }
  if (f === 2) { tri(5, 1, 7); }
  if (f === 3) { R(c, k, 4, 3, 3, 10); R(c, k, 9, 3, 3, 10); }
  if (f === 4 || f === 5) {
    R(c, k, 1, 6, 3, 4); for (let i = 0; i < 4; i++) R(c, k, 4 + i, 5 - i, 1, 6 + i * 2);
    if (f === 4) { R(c, k, 10, 6, 1, 4); R(c, k, 12, 4, 1, 8); R(c, k, 14, 2, 1, 12); }
    else { line(c, k, 10, 5, 14, 9, 2); line(c, k, 14, 5, 10, 9, 2); }
  }
  if (f === 6) { tri(7, -1, 6); tri(13, -1, 6); }
  if (f === 7) { tri(2, 1, 6); tri(8, 1, 6); }
}
