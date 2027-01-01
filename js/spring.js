// The dive in Austin: a Hill Country spring, the way Barton Springs, Jacob's Well and Spring Lake look from
// inside. Very clear blue-green water, pale limestone in beds with holes worn into it, long ribbons of Texas
// wild rice, red ludwigia, white sand boiling where the water comes up, and a cavern full of calcite.
// js/reef.js paints with these in place of its own reef, js/deep.js takes the names. Pure: no DOM
import { utTower } from "./towers.js";

const { sin, round, floor, ceil, abs, sqrt, min, max } = Math;
export const NAMES = ["Spring Pool", "Limestone Ledges", "Wild Rice Run", "Sunken Tower", "Sand Boils", "Crystal Cavern", "Aquifer Floor"];
export const SHORT = { 0: "Spring", 5: "Fusion cave", 6: "Aquifer" };
export const WATER = {
  light: "#e2fff2,#9deadb 13%,#55c8cd 33%,#2f9cba 52%,#1c6a94 70%,#123f68 86%,#23687c",
  dark: "#17736f,#0e5260 19%,#114561 43%,#0c2d4e 69%,#071b36 86%,#12454f",
};
// (limestone, in shadow and in light, by day and by night; warmer in the cavern)
export const ROCKS = [
  [0, [150, 162, 138], [255, 248, 224], [22, 74, 82], [150, 186, 160]],
  [0.182, [150, 142, 118], [255, 238, 202], [30, 62, 78], [156, 168, 146]],
  [0.348, [116, 126, 108], [246, 230, 188], [18, 56, 68], [130, 160, 134]],
  [0.499, [112, 118, 118], [250, 230, 192], [24, 48, 78], [142, 152, 150]],
  [0.69, [94, 92, 104], [240, 208, 162], [24, 34, 62], [150, 132, 118]],
  [0.825, [56, 48, 72], [222, 164, 112], [22, 20, 44], [158, 108, 84]],
  [1, [70, 82, 92], [232, 208, 164], [24, 52, 68], [158, 146, 118]],
];
const RED = [[138, 46, 58], [208, 78, 72], [250, 146, 112]], PLUM = [[116, 58, 96], [178, 92, 122], [236, 158, 160]], MOSS = [[44, 112, 82], [104, 168, 88], [186, 214, 112]], OCHRE = [[156, 104, 52], [214, 156, 74], [250, 212, 126]];
export const CORAL = [RED, PLUM, MOSS, OCHRE];
export const GREEN = [[[34, 116, 82], [84, 166, 82], [178, 214, 98]], [[14, 74, 66], [44, 124, 84], [126, 184, 104]]];
export const GLOW = [[126, 240, 230], [255, 238, 196], [255, 146, 66], [255, 198, 110], [160, 246, 222]];

// How the rock lies: beds of it, each a little darker or lighter than the next, with a worn seam between, and
// round holes the water has eaten into it. Added to how lit a cell is
export function bedding(x, y, seed, asp, hs, holes) {
  const q = (y + 1.7 * sin(x * 0.027 + seed) + 0.8 * sin(x * 0.09 + seed * 3)) / 7.5, b = floor(q), f = q - b;
  let o = (hs(b, seed) - 0.5) * 0.3 + (f > 0.86 ? -0.34 : f < 0.16 ? 0.2 : 0);
  if (!holes) return o;
  const i = floor(x / 26), j = floor(y / 12);
  if (hs(i * 7 + seed, j * 3 + 1) > 0.66) {
    const r = 3 + hs(i, j + seed) * 6, u = (x - i * 26 - 9 - hs(j, i) * 8) / r, v = (y - j * 12 - 4 - hs(j + 4, i) * 4) / (r * asp * 0.85), d = sqrt(u * u + v * v);
    if (d < 1) o = d > 0.72 && v < 0 ? -0.75 : -0.5 - 0.1 * (v < 0); else if (d < 1.3 && v > 0) o += 0.24;
  }
  return o;
}

// What grows, stands and hangs here, painted with js/reef.js's own tools
export function springArt({ hs, mix, halo, small, day, asp, shine, hue }) {
  const G = GREEN[day ? 0 : 1];
  // Ludwigia: a few upright stems, a pair of leaves at every joint, red towards the top
  const ludwigia = (l, x, y, h, seed = 0, more = 0) => {
    const c = (hs(seed, 5) < 0.7 ? RED : PLUM).map((v) => l.dye(y, v, more)), low = l.dye(y, G[1], more);
    for (let n = 0; n < 4; n++) {
      const X = x + n * 5 - 8, tall = round(h * (0.6 + 0.5 * hs(seed, n)));
      for (let j = 0; j < tall; j += 0.5) {
        const bx = X + round(sin(j * 0.3 + n + seed) * 0.8), up = j / tall;
        l.half(bx, y - j, c[0]);
        if ((j * 2) % 3 === 1) for (const s of [-1, 1]) { const w = up > 0.85 ? 1 : 2; for (let i = 1; i <= w; i++) l.half(bx + s * i, y - j - (i > 1 ? 0.5 : 0), up < 0.3 ? low : c[i > 1 || s < 0 ? 2 : 1]); }
      }
    }
  };
  // Fanwort: soft round tufts, one above another
  const fanwort = (l, x, y, h, seed = 0, more = 0) => {
    const c = G.map((v) => l.dye(y, v, more));
    for (let n = 0; n < 3; n++) {
      const X = x + n * 8 - 8, tall = round(h * (0.55 + 0.6 * hs(seed + 2, n)));
      for (let j = 0; j < tall; j += 0.5) l.half(X, y - j, c[0]);
      for (let j = 1.5; j <= tall; j += 2.5) { const r = 4 - (j / tall) * 1.8; for (let i = -ceil(r); i <= r; i++) for (let k = -1; k <= 0.5; k += 0.5) if ((i / r) ** 2 + (k / 1.3) ** 2 < 1 && (i + k * 2) % 3) l.half(X + i, y - j + k - abs(i) * 0.12, c[k < 0 || i < -1 ? 2 : 1]); }
    }
  };
  // A boulder off the ledge above, worn round
  const boulder = (l, x, y, r) => {
    const T = l.tones(max(0, min(l.L - 1, y))).k, h = r * asp * 1.15;
    for (let j = -0.5; j <= h; j += 0.5) for (let i = -r; i <= r; i++) { const q = (i / r) ** 2 + (max(0, j) / h) ** 2; if (q <= 1) l.half(x + i, y - j, T[max(0, min(4, round(2.1 + (j / h) * 2.2 - (i / r) * 1.1)))]); }
  };
  // A clump of wild rice, all leaning with the water
  const rice = (l, x, y, n, seed = 0, more = 0) => {
    const c = G.map((v) => l.dye(y, v, more));
    for (let i = 0; i < n; i++) { const h = 6 + floor(hs(seed + i, 2) * 12); for (let j = 0; j < h; j += 0.5) l.half(x + i * 2 + round((j / 9) ** 2 * 3 + sin(j * 0.35 + i) * 0.6), y - j, c[j > h * 0.7 ? 2 : (i + seed) & 1]); }
  };
  // Calcite: down from a ceiling (way 1) or up off a floor (way -1), some with light in them
  const spike = (l, x, y, h, w, way, seed = 0, glow = false) => {
    const c = hue(l, y, seed), T = (Y) => l.tones(max(0, min(l.L - 1, floor(Y)))).k;
    if (glow) shine(l, x, y + way * h * 0.7, w * 2.6 + 5, c);
    for (let j = 0; j <= h; j += 0.5) {
      const Y = y + way * j, u = j / h, b = max(0.5, w * (1 - u) ** 0.75 + 0.35 * sin(j * 1.7 + seed)), k = T(Y);
      for (let i = -round(b); i <= round(b); i++) { const t = k[i < -b * 0.35 ? 4 : i < b * 0.3 ? 3 : i < b * 0.75 ? 2 : 1]; l.half(x + i, Y, glow ? mix(t, c, 0.18 + 0.62 * ceil(u * 4) / 4) : (j * 2) % 7 === 0 ? k[2] : t); }
    }
  };
  // Ribbons of it, metres long, side by side
  const ribbons = (l, x, y0, y1, size, seed, more = 0, lean = 1) => {
    const n = size > 9 ? 6 : 4;
    for (let q = 0; q < n; q++) {
      const top = y0 + floor(hs(q, seed) * (y1 - y0) * 0.34), wide = size > 8 && q % 2 === 0;
      for (let y = max(0, top); y < y1; y++) {
        const up = (y1 - y) / (y1 - y0), X = round(x + (q - n / 2) * 2.4 * lean + lean * (4.2 * sin(y * 0.052 + seed + q * 0.3) + 1.3 * sin(y * 0.13 + seed * 2 + q)) + up * up * 7), c = l.dye(y, G[y - top < 7 ? 2 : (q + (y % 23 > 17 ? 1 : 0)) % 2], more);
        l.set(X, y, c); if (wide && y - top > 2) l.set(X + 1, y, l.dye(y, G[0], more));
      }
    }
  };
  const plant = (l, x, y, d, seed, more = 0, big = 1) => {
    const r = hs(seed, x); x = round(x); y = round(y);
    if (d > 0.722 && d < 0.965 && r < 0.66) return r < 0.4 ? "crystal" : spike(l, x, y, round((5 + hs(seed, 8) * 9) * big * (small ? 0.7 : 1)), 2 + hs(seed, 9) * 2.5, -1, seed, r < 0.56);
    if (d > 0.722 && d < 0.905) return;
    if (d < 0.281) r < 0.3 ? ludwigia(l, x, y, round((8 + hs(seed, 6) * 7) * big), seed, more) : r < 0.55 ? fanwort(l, x, y, round((7 + hs(seed, 7) * 7) * big), seed, more) : r < 0.78 ? rice(l, x - 5, y, round(4 + r * 7), seed, more) : boulder(l, x, y, round((4 + hs(seed, 4) * 5) * big));
    else if (d < 0.435) r < 0.75 ? rice(l, x - 5, y, round(5 + r * 7), seed, more) : ludwigia(l, x, y, 9, seed, more);
    else if (r < 0.34) boulder(l, x, y, round((3 + hs(seed, 4) * 5) * big)); else if (r < 0.62) rice(l, x - 3, y, 4, seed, more + 0.08); else if (r < 0.76) ludwigia(l, x, y, 7, seed, more + 0.08);
  };
  // Bald cypress roots, down through the surface
  const roots = (l, C) => {
    const wood = day ? [[104, 78, 62], [150, 116, 88], [202, 168, 128]] : [[50, 42, 50], [84, 66, 64], [130, 104, 86]];
    const one = (x, y, long, w, seed, lean) => { for (let j = 0; j < long; j += 0.5) { const b = w * (1 - j / long) ** 0.7, X = x + lean * j * 0.5 + 2.2 * sin(j * 0.2 + seed) * min(1, j / 8); for (let i = -round(b); i <= round(b); i++) l.half(round(X) + i, y + j, wood[i < -b * 0.3 ? 2 : i < b * 0.4 ? 1 : 0]); if (w > 2 && j > 5 && (j * 2) % 13 === 0) one(X, y + j, (long - j) * 0.55, w * 0.42, seed + j, (j * 2) % 26 ? 1.1 : -1.1); } };
    const n = small ? 4 : 7; for (let i = 0; i < n; i++) one(round(C * (0.015 + i * (small ? 0.09 : 0.043))), 0, 16 + hs(i, 71) * 24, small ? 2.6 : 3 + hs(i, 72) * 2.6, i * 2.1, (hs(i, 73) - 0.4) * 0.6);
  };
  // The UT Tower, sunk to its roof line. All lit up at night
  const tower = (l, x, y) => {
    const tall = small ? 66 : 94, base = (y + 8) * 2;
    halo(l, x, y - (small ? 18 : 29), 17, day ? [255, 246, 214] : [255, 150, 60], day ? 0.14 : 0.2, 3);
    for (let r = 0; r < tall; r++) for (let dx = -27; dx <= 27; dx++) { const c = utTower(dx, r, tall, { hands: [[0.5, -0.87], [0, 1]], glow: day ? 0 : 1 }); if (c) l.dot(x + dx, base - tall + r, l.dye(y, c.c, day ? 0.1 : 0.04)); }
  };
  // Where the spring comes up through white sand
  const boil = (l, x, y) => {
    halo(l, x, y - 4, 20, [214, 255, 242], day ? 0.2 : 0.13, 3);
    for (let j = 0; j <= 5; j += 0.5) for (let i = -19; i <= 19; i++) { const top = 5 * (1 - (abs(i) / 19) ** 1.6) - (abs(i) < 5 ? (5 - abs(i)) * 0.5 : 0); if (j <= top) l.half(x + i, y - j, l.dye(y, j > top - 1 ? [255, 250, 230] : i < 2 ? [240, 226, 192] : [206, 190, 158], day ? 0 : 0.3)); }
  };
  return { plant, ludwigia, fanwort, boulder, rice, spike, ribbons, roots, tower, boil };
}

// The sand dancing over each boil: up in the middle, out, and down again
export function sandBoil(dot, x, y, t, day) {
  const ink = day ? [0xffffff, 0xfff1cc, 0xe4cfa0] : [0xd8e6dc, 0xb4c4bc, 0x8aa0a2];
  for (let j = 0; j < 46; j++) {
    const u = (j * 0.618 + t * (0.011 + (j % 4) * 0.002)) % 1, side = sin(j * 2.4) * (0.4 + (j % 7) * 0.13), high = 8 + (j * 5) % 11;
    const X = round(x + side * (2 + u * 15)), Y = round((y - 3 - high * 4 * u * (1 - u)) * 2);
    dot(X, Y, ink[j % 3]); if (j % 5 === 0 && u < 0.6) dot(X + 1, Y, ink[1]);
  }
}
