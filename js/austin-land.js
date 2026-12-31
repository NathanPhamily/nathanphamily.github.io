// The Forty Acres, for the pond while the site's in Austin: what js/flora.js is to Ann Arbor. The trees are ones the
// university lists on its campus, each with a shape of its own and its own year; the South Mall runs down from the
// Tower between its live oaks to Littlefield Fountain; and by the bank it's the dry garden from beside the Main
// Building. Same rules as there: whole shapes, a few flat tones from shade to light. Pure: no DOM
import { hs, vn, clamp01, mix } from "./flora.js?v=1255";

const A = 1.1, INK = [10, 26, 26], { round, floor, ceil, max, min, abs, sin, cos, PI, sqrt } = Math;
// Leaves, from shade to full light
const LIVE = [[30, 54, 38], [46, 74, 44], [70, 100, 52], [102, 130, 64], [146, 166, 92]];
const NEW = [[62, 92, 44], [90, 124, 54], [124, 156, 68], [158, 186, 88], [198, 216, 126]];
const LEAF = [[32, 74, 44], [48, 102, 52], [76, 132, 62], [116, 164, 78], [164, 200, 106]];
const GOLD = [[126, 84, 30], [170, 118, 36], [212, 158, 48], [238, 192, 74], [252, 222, 128]];
const AMBER = [[110, 74, 34], [148, 104, 42], [188, 140, 56], [216, 174, 80], [238, 206, 122]];
const RUST = [[96, 46, 28], [136, 66, 34], [178, 92, 44], [208, 124, 62], [234, 164, 98]];
const RED = [[92, 30, 32], [136, 42, 38], [180, 62, 44], [212, 96, 60], [240, 146, 96]];
const PINK = [[132, 44, 88], [176, 66, 116], [214, 98, 146], [238, 142, 178], [252, 192, 212]];
const CEDAR = [[28, 56, 48], [40, 76, 60], [58, 98, 72], [86, 126, 88], [126, 160, 112]];
const POLLEN = [[58, 62, 40], [88, 86, 46], [122, 112, 56], [160, 142, 72], [198, 176, 104]]; // (a cedar in January)
const PALM = [[34, 74, 46], [50, 100, 58], [78, 130, 70], [118, 162, 90], [168, 198, 124]];
const BARK = [[56, 44, 40], [84, 68, 58], [116, 96, 80], [154, 132, 110]], PALE = [[128, 108, 92], [164, 142, 122], [198, 178, 156], [224, 208, 186]];
const ROCK = [[150, 138, 118], [196, 184, 160], [226, 216, 194], [248, 242, 226]]; // (Texas limestone)
const YEAR = {
  oak: { txspring: NEW, txsummer: LIVE, txfall: LIVE, txwinter: LIVE }, // (it drops its old leaves in March, as the new ones come)
  elm: { txspring: NEW, txsummer: LEAF, txfall: GOLD }, pecan: { txspring: NEW, txsummer: LEAF, txfall: AMBER },
  cypress: { txspring: NEW, txsummer: LEAF, txfall: RUST }, redoak: { txspring: NEW, txsummer: LEAF, txfall: RED },
  juniper: { txspring: CEDAR, txsummer: CEDAR, txfall: CEDAR, txwinter: POLLEN }, palm: { txspring: PALM, txsummer: PALM, txfall: PALM, txwinter: PALM },
  buckeye: { txspring: PINK, txsummer: LEAF, txfall: GOLD }, crape: { txspring: NEW, txsummer: PINK, txfall: RUST },
};
// Crowns, as piles of clumps, the back ones first: across, down and how big, in half-widths and half-heights
export const DOME = [[0, -0.42, 0.56], [-0.46, -0.3, 0.52], [0.48, -0.32, 0.52], [-0.78, 0.12, 0.4], [0.8, 0.1, 0.4], [0.02, 0.02, 0.56], [-0.42, 0.3, 0.44], [0.44, 0.3, 0.44], [-0.9, 0.5, 0.24], [0.92, 0.48, 0.24]];
export const OVAL = [[0, -0.62, 0.42], [-0.34, -0.3, 0.5], [0.36, -0.34, 0.5], [0, -0.04, 0.6], [-0.44, 0.26, 0.46], [0.46, 0.22, 0.46], [0, 0.46, 0.5]];
export const OPEN = [[0.06, -0.7, 0.36], [-0.44, -0.46, 0.38], [0.5, -0.4, 0.38], [-0.02, -0.2, 0.44], [-0.72, 0.04, 0.34], [0.74, 0.1, 0.34], [-0.28, 0.26, 0.4], [0.34, 0.34, 0.38], [-0.66, 0.5, 0.26], [0.7, 0.56, 0.24]];
export const GRAND = [[0.02, -0.66, 0.4], [-0.4, -0.5, 0.42], [0.44, -0.54, 0.42], [-0.7, -0.14, 0.38], [0.76, -0.16, 0.38], [0, -0.24, 0.46], [-0.42, 0.1, 0.4], [0.46, 0.06, 0.4], [-0.84, 0.36, 0.28], [0.88, 0.34, 0.28], [0.04, 0.3, 0.36], [-0.6, 0.52, 0.24], [0.64, 0.5, 0.24], [-0.98, 0.66, 0.18]];
export const SPIRE = [[0, -0.8, 0.26], [-0.16, -0.52, 0.34], [0.2, -0.46, 0.34], [-0.36, -0.14, 0.38], [0.38, -0.08, 0.38], [0, 0.04, 0.44], [-0.6, 0.34, 0.34], [0.62, 0.4, 0.34], [0, 0.44, 0.46], [-0.34, 0.62, 0.32], [0.36, 0.64, 0.32]];
export const VASE = [[0, -0.5, 0.5], [-0.52, -0.3, 0.46], [0.54, -0.32, 0.46], [-0.24, 0.14, 0.42], [0.28, 0.12, 0.42]];

// The trees, each drawn through set(x, y, mat, colour, more): where its foot is, R half its width, dim how far off it
// is (0 to 1, into the haze), and which part of the year
export function trees(set, C, year) {
  const put = (x, y, mat, w, dim, lit = 0, g = " ") => set(x, y, { mat, bg: mix(w, C.haze, dim * 0.62), g, col: mix(mix(w, C.haze, dim * 0.62), INK, 0.3), dist: 0.02 + dim * 0.9, lit });
  function crown(cx, cy, rx, ry, list, tones, dim, seed, more) {
    list.forEach(([a, b, r], n) => {
      const x0 = cx + a * rx, y0 = cy + b * ry, p = max(1.4, r * rx), q = max(1.8, r * ry * 1.06), rough = rx > 9 ? 0.5 : 0.28;
      const inside = (x, y) => ((x - x0) / p) ** 2 + ((y - y0) / q) ** 2 < 1 + (vn(x * 0.5 + seed, y * 0.42 + n) - 0.5) * rough;
      for (let y = floor(y0 - q * 1.2); y <= y0 + q * 1.2; y++) for (let x = floor(x0 - p * 1.2); x <= x0 + p * 1.2; x++) {
        if (!inside(x, y)) continue;
        let lit = 0.5 + 0.14 * ((x - x0) / p) - 0.34 * ((y - y0) / q) + 0.12 * a - 0.16 * b; if (!inside(x, y + 1)) lit -= 0.22;
        const k = round(clamp01(lit) * 4), t = more ? more(a, b, x, y) || tones : tones; put(x, y, "tree", t[k], dim, k / 4);
      }
    });
  }
  // A limb from one place to another, thick to thin, bowing to one side
  function limb(x0, y0, x1, y1, w0, w1, bow, dim, bark = BARK) {
    const n = ceil(Math.hypot(x1 - x0, y1 - y0) * 1.4) + 1;
    for (let i = 0; i <= n; i++) {
      const k = i / n, x = x0 + (x1 - x0) * k + sin(k * PI) * bow, y = y0 + (y1 - y0) * k, w = w0 + (w1 - w0) * k;
      for (let q = round(-w); q <= round(w); q++) put(round(x) + q, round(y), "trunk", bark[w < 0.8 ? 1 : q > w * 0.4 ? 3 : q > -w * 0.4 ? 2 : 0], dim);
    }
  }
  // Bare: every limb forking into thinner ones
  function bare(x, y, long, turn, w, n, dim, seed, bark, spread = 0.5) {
    const x1 = x + sin(turn) * long, y1 = y - cos(turn) * long * A; limb(x, y, x1, y1, w, w * 0.6, sin(seed * 5) * long * 0.06, dim, bark); if (!n) return;
    for (const i of [-1, 0, 1]) { const k = i ? 0.62 + 0.24 * hs(seed + i, 5) : 1; bare(x + (x1 - x) * k, y + (y1 - y) * k, long * (0.6 + 0.12 * hs(seed, i + 1)), turn * 0.9 + i * spread * 1.25 + (hs(seed + i, 7) - 0.5) * 0.2, w * 0.5, n - 1, dim, seed * 1.7 + i + 2, bark, spread); }
  }
  const tone = (k) => YEAR[k][year], forks = (R) => (R > 11 ? 3 : R > 6 ? 2 : 1);
  const T = {
    // The live oak, all over campus: wider than it's tall, on a few dark crooked limbs
    oak(x, base, R, dim = 0, seed = 1) {
      const h = R * 1.16 * A, cy = base - h * 0.64, ry = h * 0.42, w = max(0.3, R * 0.07);
      if (R > 5) { for (const [a, b] of R > 9 ? [[-0.56, 0.2], [0.02, 0], [0.54, 0.16]] : [[-0.34, 0.1], [0.32, 0]]) limb(x + a * w * 1.4, base - 1, x + a * R, cy + ry * b, w, w * 0.6, a * R * -0.16, dim); }
      else limb(x, base - 1, x, cy, w, w, 0, dim);
      crown(x, cy, R, ry, DOME, tone("oak"), dim, seed);
    },
    // Cedar elm: narrow and upright. The first to turn gold
    elm(x, base, R, dim = 0, seed = 2) {
      const h = R * 2.7 * A; if (!tone("elm")) return bare(x, base - 1, h * 0.36 / A, 0, max(0.4, R * 0.1), forks(R), dim, seed, BARK, 0.42);
      limb(x, base - 1, x, base - h * 0.5, max(0.3, R * 0.11), max(0.3, R * 0.08), 0, dim); crown(x, base - h * 0.58, R, h * 0.42, OVAL, tone("elm"), dim, seed);
    },
    // Pecan, the state tree: tall, and open between its limbs
    pecan(x, base, R, dim = 0, seed = 3) {
      const h = R * 2.3 * A, w = max(0.4, R * 0.09); if (!tone("pecan")) return bare(x, base - 1, h * 0.38 / A, 0.02, w * 1.2, forks(R), dim, seed, BARK, 0.62);
      limb(x, base - 1, x, base - h * 0.62, w * 1.2, w * 0.7, 0, dim); for (const a of [-0.5, 0.52]) limb(x, base - h * 0.34, x + a * R, base - h * 0.6, w * 0.8, w * 0.5, 0, dim);
      crown(x, base - h * 0.6, R, h * 0.42, OPEN, tone("pecan"), dim, seed);
    },
    // Bald cypress, down on Waller Creek: a soft spire on a flared foot, rust before it drops its needles
    cypress(x, base, R, dim = 0, seed = 4) {
      const h = R * 3.5 * A, top = base - h, tones = tone("cypress"), w = max(0.4, R * 0.1);
      for (let y = round(base - h * (tones ? 0.3 : 0.94)); y < base; y++) { const k = (base - y) / h, v = w * (tones ? 1 : 1 - k * 0.8) + (R > 4 ? w * 1.7 * max(0, 1 - k / 0.12) ** 2 : 0); for (let q = round(-v); q <= round(v); q++) put(round(x) + q, y, "trunk", BARK[q > v * 0.4 ? 3 : q > -v * 0.3 ? 2 : 0], dim); }
      if (!tones) { for (let i = 0, n = max(6, round(h / 4.4)); i < n; i++) { const k = 0.2 + (0.72 * i) / n, side = i % 2 ? 1 : -1; limb(x, base - h * k, x + side * R * (1.05 - k) * (0.8 + 0.3 * hs(seed, i)), base - h * (k + 0.035), 0.3, 0.2, 0, dim, [BARK[1], RUST[1], BARK[2], BARK[3]]); } return; }
      crown(x, base - h * 0.56, R, h * 0.44, SPIRE, tones, dim, seed);
    },
    redoak(x, base, R, dim = 0, seed = 5) {
      const h = R * 2 * A, w = max(0.3, R * 0.1); if (!tone("redoak")) return bare(x, base - 1, h * 0.4 / A, 0, w, forks(R), dim, seed, BARK, 0.56);
      limb(x, base - 1, x, base - h * 0.5, w, w * 0.8, 0, dim); crown(x, base - h * 0.57, R, h * 0.43, DOME, tone("redoak"), dim, seed);
    },
    // Ashe juniper, which everyone calls cedar: a dark teardrop to the ground, gold with pollen in winter
    juniper(x, base, R, dim = 0, seed = 6) {
      const h = R * 2.5 * A, tones = tone("juniper"), inside = (x1, y) => { const k = (y - base + h) / h; return k >= 0 && k < 1 && abs(x1 - x) < R * sin(PI * (k ** 1.35 * 0.76 + 0.06)) * (0.94 + 0.2 * (vn(x1 * 0.7, y * 0.4 + seed) - 0.5)); };
      limb(x, base, x, base - 2, 0.6, 0.6, 0, dim);
      for (let y = floor(base - h); y < base; y++) for (let x1 = floor(x - R - 1); x1 <= x + R + 1; x1++) if (inside(x1, y)) { const k = round(clamp01(0.52 + 0.36 * ((x1 - x) / R) - 0.44 * ((y - base + h * 0.5) / h) + (vn(x1 * 0.34 + seed, y * 0.2) - 0.5) * 0.4) * 4); put(x1, y, "tree", tones[k], dim, k / 4); }
    },
    // Texas palm: a head of fans over a skirt of old ones
    palm(x, base, R, dim = 0, seed = 7) {
      const h = R * 3.4 * A, cy = round(base - h + R * A), tones = tone("palm"), w = max(0.6, R * 0.15);
      for (let y = cy; y < base; y++) for (let q = round(-w); q <= round(w); q++) put(round(x + sin((base - y) / h * 2 + seed) * R * 0.12) + q, y, "trunk", PALE[(y >> 1) % 2 ? (q > 0 ? 2 : 1) : q > 0 ? 1 : 0], dim);
      const tx = round(x + sin((base - cy) / h * 2 + seed) * R * 0.12);
      for (let q = -round(R * 0.26); q <= R * 0.26; q++) for (let y = 0; y < R * 0.8 * A - abs(q) * 0.9; y++) put(tx + q, cy + y, "trunk", [[112, 92, 62], [138, 114, 76], [164, 138, 94]][q > 0 ? 2 : 1 - (y >> 1 & 1)], dim);
      for (let i = 0; i < 15; i++) {
        const j = i % 2 ? 14 - (i >> 1) : i >> 1, a = PI * (1.14 - (1.28 * j) / 14), long = R * (0.92 + 0.14 * hs(seed, j));
        for (let s = 0; s <= long; s += 0.5) { const k = s / long, x1 = round(tx + cos(a) * s), y1 = round(cy - sin(a) * s * A * 0.92 + k * k * R * 0.34), t = tones[round(clamp01(0.34 + 0.4 * sin(a) + 0.16 * cos(a) + (j % 2 ? 0.16 : -0.08)) * 4)]; for (let q = 0; q < (R > 6 ? 2 : 1) + (k > 0.3 && k < 0.85 ? 1 : 0); q++) put(x1, y1 + q, "tree", t, dim, 0.3 + 0.1 * (j % 4)); }
      }
    },
    // Mexican buckeye and crape myrtle: small, on a fan of pale stems; pink in spring, and in summer
    buckeye(x, base, R, dim = 0, seed = 8) { stems(x, base, R, dim, seed, "buckeye", BARK, 1.7); },
    crape(x, base, R, dim = 0, seed = 9) { stems(x, base, R, dim, seed, "crape", PALE, 2.1); },
    bush(x, base, R, dim = 0, seed = 10, tones = LIVE) {
      const ry = max(2.4, R * A), inside = (x1, y) => y < base && ((x1 - x) / R) ** 2 + ((y - base + ry * 0.25) / ry) ** 2 < 1 + (vn(x1 * 0.6 + seed, y * 0.5) - 0.5) * 0.2;
      for (let y = floor(base - ry * 1.4); y < base; y++) for (let x1 = floor(x - R - 1); x1 <= x + R + 1; x1++) if (inside(x1, y)) { const k = round(clamp01(0.14 + ((base - y) / ry) * 0.5 + ((x1 - x) / R) * 0.2) * 4); put(x1, y, "tree", tones[k], dim, k / 4); }
    },
    /* The dry garden: red yucca, sotol and prickly pear */
    yucca(x, base, R, seed = 11) {
      if (year !== "txwinter") for (const [a, h] of [[-0.3, 3], [0.42, 2.5]]) for (let y = 0; y < R * h; y++) { const x1 = round(x + a * y * 0.36); put(x1, base - y, "tall", y > R * h * 0.55 ? (y % 3 ? [226, 92, 78] : [250, 150, 120]) : [150, 84, 70], 0); if (y > R * h * 0.6 && y % 4 < 2) put(x1 + (y % 8 < 4 ? 1 : -1), base - y, "tall", [240, 122, 100], 0); }
      for (let i = 0; i < 9; i++) { const a = PI * (0.06 + (0.88 * i) / 8); for (let s = 0; s < R; s += 0.6) put(round(x + cos(a) * s), round(base - sin(a) * s * A + (s / R) ** 2 * 1.4), "tall", CEDAR[i > 5 ? 1 : i % 2 ? 3 : 4], 0); }
    },
    sotol(x, base, R, seed = 12) {
      if (year === "txsummer" || year === "txfall") for (let y = 0; y < R * 2.5; y++) for (let q = 0; q < (y > R * 1.1 && y < R * 2.2 ? 2 : 1); q++) put(round(x) + q, base - round(R * 0.7) - y, "tall", y > R * 1.1 ? [236, 218, 168] : [164, 144, 100], 0);
      for (let i = 0; i < 17; i++) { const a = PI * (-0.08 + (1.16 * i) / 16); for (let s = 0; s < R; s += 0.6) put(round(x + cos(a) * s), round(base - R * 0.5 - sin(a) * s * A * 0.9), "tall", [[86, 118, 104], [124, 156, 136], [166, 192, 166]][i % 3], 0); }
    },
    pear(x, base, R, seed = 13) {
      const pad = (cx, cy, r) => { for (let y = floor(cy - r * 1.3); y <= cy + r * 1.3; y++) for (let x1 = floor(cx - r); x1 <= cx + r; x1++) { const d = ((x1 - cx) / r) ** 2 + ((y - cy) / (r * 1.25)) ** 2; if (d <= 1) put(x1, y, "tall", d > 0.6 && x1 < cx ? [56, 92, 62] : x1 > cx + r * 0.3 ? [150, 182, 106] : [104, 142, 84], 0); } };
      const r = R * 0.42, fruit = { txspring: [250, 208, 72], txsummer: [214, 74, 96], txfall: [172, 44, 86] }[year];
      for (const [a, b, k] of [[0, 1, 1.15], [-0.72, 1.5, 0.95], [0.74, 1.4, 1], [-0.3, 2.9, 0.95], [0.5, 3.1, 0.85], [-1.1, 3, 0.75]]) { pad(x + a * R, base - b * r, r * k); if (fruit && b > 1.4) for (const q of [-0.5, 0.4]) put(round(x + a * R + q * r), round(base - b * r - r * k * 1.3), "tall", fruit, 0); }
    },
  };
  function stems(x, base, R, dim, seed, kind, bark, tall) {
    const h = R * tall * A, tones = tone(kind), w = R > 8 ? 0.5 : 0.3;
    for (const a of [-0.6, 0.04, 0.62]) tones ? limb(x + a * R * 0.3, base - 1, x + a * R * 0.86, base - h * 0.62, w, w, a * R * -0.1, dim, bark) : bare(x + a * R * 0.3, base - 1, h * 0.44 / A, a * 0.66, w, 1, dim, seed + a * 9, bark, 0.4);
    if (tones) crown(x, base - h * 0.7, R, h * 0.3, VASE, tones, dim, seed, kind === "crape" && tones === PINK ? (a, b) => (b > 0 ? LEAF : null) : null);
  }
  T.limb = (x0, y0, x1, y1, w0, w1, bow) => limb(x0, y0, x1, y1, w0, w1, bow, 0);
  // (any other kind, by its numbers: js/campus.js. No leaves: bare)
  T.any = (x, base, R, tall, shape, tones, dim, seed, bark, spread) => {
    const h = R * tall * A, w = max(0.35, R * 0.09); if (!tones) return bare(x, base - 1, h * 0.38 / A, 0.02, w * 0.85, R > 20 ? 4 : R > 4.5 ? 3 : 2, dim, seed, bark, spread);
    limb(x, base - 1, x, base - h * 0.55, w * 1.25, w * 0.7, 0, dim, bark); if (R > 7) for (const a of [-0.5, 0.52]) limb(x, base - h * 0.28, x + a * R, base - h * 0.56, w * 0.8, w * 0.5, 0, dim, bark);
    crown(x, base - h * 0.6, R, h * 0.4, shape, tones, dim, seed);
  };
  T.crown = (x, y, rx, ry) => crown(x, y, rx, ry, GRAND, tone("oak"), 0, 17);
  return T;
}

/* ---------- The campus ---------- */
export const MALL = { wide: [15, 37], narrow: [11, 22] }; // (half the lawn's width, by the Tower and by the water)
const LAWN = { txspring: [[122, 178, 78], [104, 162, 70]], txsummer: [[116, 162, 70], [98, 146, 62]], txfall: [[126, 164, 74], [108, 148, 66]], txwinter: [[150, 158, 84], [134, 144, 76]] };
// The South Mall: mown in stripes toward the Tower, a pale walk down each side of it. Answers with a colour, or
// nothing where it isn't
export function mall(S, year, x, y) {
  const mid = S.mallX, top = S.hedge[mid] + 3, k = (y - top) / (S.W - 1 - top); if (k < 0 || k > 1) return null;
  const [a, b] = S.narrow ? MALL.narrow : MALL.wide, half = a + (b - a) * k ** 1.25, walk = 1.4 + 3.4 * k, dx = x - mid, d = abs(dx);
  if (d <= half) { const n = floor(((dx + half) / (2 * half)) * 8); return mix(LAWN[year][n & 1], S.C.haze, 0.3 * (1 - k)); }
  if (d <= half + walk) return mix(d > half + walk - 1 ? ROCK[1] : ROCK[2], S.C.haze, 0.3 * (1 - k));
  return null;
}

// The hill TAUROS has to itself: a round-shouldered rise by the water, flat enough on top to walk about on
const KNOLL = {
  txspring: [[70, 112, 52], [98, 146, 62], [128, 176, 74], [164, 204, 96]], txsummer: [[118, 106, 54], [154, 138, 70], [188, 170, 90], [216, 198, 118]],
  txfall: [[104, 108, 54], [136, 138, 66], [168, 166, 82], [198, 192, 106]], txwinter: [[122, 104, 66], [158, 138, 88], [190, 170, 112], [216, 198, 142]],
};
const BLOOMS = { txspring: [[[74, 88, 186], [104, 120, 216], [232, 236, 250]], 0.34], txsummer: [[[200, 74, 48], [240, 178, 60], [240, 178, 60]], 0.05], txfall: [[[236, 190, 66], [220, 160, 50], [250, 220, 120]], 0.07] };
function knoll(S, set, u, wide, high, slab) {
  const { cols, W, year } = S, mid = u * cols, half = wide * cols, T = KNOLL[year] || KNOLL.txsummer, top = new Float32Array(cols).fill(W), bloom = BLOOMS[year];
  for (let x = max(0, floor(mid - half)); x < min(cols, mid + half); x++) { const k = 1 - abs((x - mid) / half), e = clamp01(k / 0.52), rise = e * e * (3 - 2 * e); top[x] = W - round(high * rise + (vn(x * 0.09, 6) - 0.5) * 2.4 * rise); }
  for (let x = max(0, floor(mid - half)); x < min(cols, mid + half); x++) for (let y = top[x]; y < W; y++) {
    const down = (y - top[x]) / high, roll = vn(x * 0.045 + 3, y * 0.13 + x * 0.02), side = (x - mid) / half, k = max(0, min(3, round(2.7 - down * 1.9 + side * 0.7 + (roll - 0.5) * 2.2 - (y > W - 3 ? 1 : 0)))), h = hs(x, y);
    let c = T[k]; if (y === top[x]) c = T[min(3, k + 1)]; if (bloom && y > top[x] + 1 && vn(x * 0.12 + 9, y * 0.2) > 0.42 && h < bloom[1]) c = bloom[0][h < bloom[1] * 0.12 ? 2 : (x + y) & 1];
    set(x, y, { mat: "field", bg: c, g: " ", col: null, dist: 0.02, lit: k / 3 });
  }
  for (const [a, d, n] of [[-0.62, 0.42, 5], [-0.2, 0.7, 7], [0.36, 0.55, 6], [0.7, 0.75, 5]]) { const x = round(mid + a * half); slab(x, round(top[x] + (W - top[x]) * d), n * (S.narrow ? 0.5 : 1), 2); }
  S.knoll = { x0: mid - half * 0.98, x1: mid + half * 0.98, walk: [mid - half * 0.7, mid + half * 0.7], top };
}

export function austinPlant(S, shoreX) {
  const { cols, rows, W, C, year } = S, over = new Map(), shade = new Float32Array(cols * max(rows, W + 1)), deepest = max(rows, W);
  const water = (x, y) => S.lake && y >= W && x > shoreX(y - W, S.bankEnd);
  const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < cols && y < deepest) over.set(y * cols + x, c); };
  const dim = (x, y, a) => { if (x >= 0 && x < cols && y >= 0 && y < deepest && !water(x, y)) shade[y * cols + x] = max(shade[y * cols + x], a); };
  const foot = (x, y, half, deep = 1) => { for (let k = 0; k < deep * 2; k++) for (let q = floor(-half * 1.3 + k); q <= half * 0.9 - k; q++) dim(round(x) + q, y + k, k < 2 ? 0.36 : 0.26); };
  const T = trees(set, C, year), size = S.narrow ? 0.62 : min(1.3, max(0.62, cols / 256)), at = (u) => max(0, min(cols - 1, round(u * cols)));
  const field = (u) => (S.nearV[at(u)] * W) / 0.6, mid = S.mallX = S.lake ? S.towerX : -999;
  const [half0, half1] = S.narrow ? MALL.narrow : MALL.wide;
  // (a tree by its place down the field: 0 is the top of it, in the haze, and 1 the water's edge)
  const grow = (kind, u, t, R, seed = 1) => { const base = round(field(u) + (W - field(u)) * t); if (R * size > 3) foot(u * cols, base, R * size * 0.8, t > 0.4 ? 2 : 1); T[kind](round(u * cols), base, R * size, clamp01(0.62 - t), seed); };

  // The hills: juniper and oak, low and thick in the haze
  for (let i = -1, n = round(cols / 4); i <= n; i++) {
    const x = (i / n) * cols + (hs(i, 1) - 0.5) * 3, u = x / cols; if (vn(u * 8, 3) < 0.4 || abs(x - mid) < half0 + 12) continue;
    const base = S.hedge[at(u)] + 4, R = (2.2 + hs(i, 2) * 1.8) * size; if (hs(i, 41) > 0.6) T.juniper(x, base, R * 0.8, 0.92, i); else T.oak(x, base, R * 1.15, 0.92, i);
  }
  // A band across another page: one of each, small, along the grass
  if (!S.lake) {
    const kinds = ["oak", "elm", "oak", "juniper", "redoak", "oak", "pecan", "crape", "oak", "cypress"];
    for (let i = 0, n = round(cols / 15); i <= n; i++) if (hs(i, 9) > 0.22) grow(kinds[i % 10], (i + 0.4 * hs(i, 3)) / n, 0.1 + 0.2 * hs(i, 5), 3.6 + 2 * hs(i, 4), i);
    return { over, shade };
  }

  // The halls round the Main Mall: limestone, tall arched windows, wide eaves and a red tile roof
  const lampOn = S.night || S.dusk;
  const hall = (cx, base, w, h, bays, away) => {
    const x0 = round(cx - w / 2), roof = round(h * 0.3), q = (c) => mix(c, S.C.haze, away);
    for (let y = 0; y < h; y++) for (let x = -3; x < w + 3; x++) {
      const up = h - 1 - y, low = up < h - roof; if (low ? x < 0 || x >= w : x + 3 < (up - h + roof) * 1.7 || w + 2 - x < (up - h + roof) * 1.7) continue;
      const bw = w / bays, bx = (x % bw) - bw / 2 + 0.5, wall = h - roof, arch = up > wall * 0.36 && up < wall * 0.84 && abs(bx) < bw * 0.26 && !(up > wall * 0.72 && abs(bx) > bw * 0.14), pane = up > wall * 0.1 && up < wall * 0.24 && abs(bx) < bw * 0.2;
      let c, lamp = false;
      if (!low) c = up === h - roof ? [122, 58, 42] : (x + (up & 1)) % 3 === 0 ? [168, 84, 58] : up > h - 3 ? [214, 124, 88] : [190, 100, 68];
      else if (up === wall - 1) c = ROCK[0]; else if (arch || pane) { lamp = lampOn && hs(floor(x / bw) + cx, arch ? 2 : 3) > 0.3; c = lamp ? [255, 204, 122] : [92, 98, 108]; }
      else c = up === round(wall * 0.3) || up === 0 ? ROCK[3] : x < w * 0.12 ? ROCK[1] : ROCK[2];
      set(x0 + x, base - 1 - up, { mat: "campus", bg: lamp ? c : q(c), g: " ", col: null, dist: 1.2, lit: 0, lamp });
    }
  };
  const ground = (u) => S.hedge[at(u)] + 6;
  if (S.narrow) hall(cols * 0.36, ground(0.36), 21, 15, 4, 0.2);
  else { hall(cols * 0.445, ground(0.445), round(26 * size), round(17 * size), 5, 0.3); hall(cols * 0.572, ground(0.572) + 2, round(38 * size), round(22 * size), 7, 0.14); }

  // What grows where, from the back: every kind, each with room round it
  const list = S.narrow
    ? [["juniper", 0.03, 0.02, 7], ["elm", 0.22, 0.05, 7], ["redoak", 0.5, 0.06, 6], ["oak", 0.1, 0.2, 13], ["palm", 0.31, 0.24, 8], ["crape", 0.45, 0.3, 7], ["buckeye", 0.24, 0.42, 6]]
    : [["juniper", 0.012, 0.02, 7], ["elm", 0.09, 0.02, 7], ["juniper", 0.385, 0.02, 6], ["pecan", 0.41, 0.12, 10.5], ["redoak", 0.15, 0.1, 8], ["oak", 0.055, 0.34, 17], ["crape", 0.235, 0.26, 8], ["elm", 0.3, 0.16, 8], ["palm", 0.345, 0.4, 8.5], ["palm", 0.372, 0.34, 7], ["buckeye", 0.418, 0.5, 8]];
  for (const [i, [kind, u, t, R]] of list.entries()) grow(kind, u, t, R, i + 3);
  // The Mall's live oaks, a row down each side, bigger toward you
  const top = S.hedge[mid] + 3;
  for (const k of [0.1, 0.26, 0.48, 0.78]) for (const side of [-1, 1]) {
    const x = mid + side * (half0 + (half1 - half0) * k ** 1.25 + 3 + 7 * k), base = round(top + (W - 1 - top) * k), R = (S.narrow ? 3.4 : 4.6) + (S.narrow ? 4 : 9) * k;
    foot(x, base, R * 0.8, k > 0.4 ? 2 : 1); T.oak(x, base, R * (S.narrow ? 1 : size), 0.36 * (1 - k), side + k * 9);
  }
  fountain(S, set, mid, W - (S.narrow ? 2 : 3), S.narrow ? 11 : round(15 * size));

  // The far shore: bald cypress with its feet wet, limestone ledges, a few reeds
  const end = S.bankEnd;
  const slab = (cx, base, r, h = 3) => { for (let y = 0; y < h; y++) for (let x = floor(-r + (hs(cx, y) - 0.5) * 2); x <= r + (hs(y, cx) - 0.5) * 2; x++) set(round(cx) + x, base - y, { mat: "stone", bg: ROCK[y === h - 1 ? 3 : (x + y * 3) % 7 === 0 ? 0 : y ? 2 : 1], g: " ", col: null, dist: 0.02, lit: y === h - 1 ? 1 : 0 }); };
  const blade = [mix(C.tall, INK, 0.45), mix(C.near, C.tall, 0.35)];
  const tuft = (x0, base, n) => { for (let a = -n; a <= n; a++) for (let j = 0, h = 2 * (n + 1.4) * (1 - (abs(a) / (n + 1)) ** 1.6) * (0.65 + 0.5 * hs(a + x0, base)); j < h; j++) { const x = round(x0 + a * (0.85 + 0.35 * (j / n / 2) ** 2)), y = base - j; if (!water(x, y)) set(x, y, { mat: "tall", bg: mix(blade[0], blade[1], (round(clamp01(j / h + (a & 1) * 0.2) * 3) / 3) * 0.85), g: " ", col: null, dist: 0.02, lit: 0 }); } };
  const reeds = (x0, base, n, tall, seed) => { for (let i = 0; i < n; i++) { const h = round(tall * 2 * (0.55 + 0.45 * hs(seed, i))), lean = (hs(i, seed) - 0.5) * 0.5, x1 = x0 + (i - n / 2) * 1.5; for (let j = 0; j < h; j++) { const f = j / h; set(round(x1 + lean * f * f * h * 0.25), base - j, { mat: "tall", bg: mix(blade[0], blade[1], round(f * 3) / 3), g: " ", col: null, dist: 0.02, lit: 0 }); } } };
  knoll(S, set, ...(S.narrow ? [0.235, 0.21, 11] : [0.525, 0.128, round(19 * size)]), slab);
  for (const u of S.narrow ? [0.54] : [0.43, 0.5, 0.625]) slab(u * cols, W, (3 + 3 * hs(u, 1)) * size);
  if (!S.narrow) { for (const [u, r, n] of [[0.388, 7.5, 9]]) { foot(cols * u, W - 1, 6); T.cypress(cols * u, W, r * size, 0, n); } }
  // The old live oak on the right, for the Battle Oaks: three hundred years of limbs
  const N = S.narrow, ox = round(cols * (N ? 0.93 : 0.915)), R = (N ? 15 : 31) * (N ? 1 : size), h = R * 1.3 * A;
  foot(ox, W - 1, R * 0.8, 2);
  const cy = W - h * 0.66, w = R * 0.085;
  for (const [a, b, bow] of [[-0.78, 0.34, -0.1], [0.74, 0.3, 0.1], [-0.34, -0.1, 0.08], [0.3, -0.12, -0.07]]) T.limb(ox + a * w * 1.4, W - h * 0.14, ox + a * R, cy + b * h * 0.4, w * 1.05, w * 0.5, bow * R);
  T.crown(ox, cy, R, h * 0.42);
  for (let y = W - round(h * 0.2); y < W; y++) { const k = (W - y) / (h * 0.2), v = w * (1.9 + 1.4 * (1 - k) ** 3); for (let q = round(-v); q <= v; q++) set(ox + q, y, { mat: "trunk", bg: BARK[max(0, (q > v * 0.45 ? 3 : q > -v * 0.2 ? 2 : q > -v * 0.7 ? 1 : 0) - (vn(q * 0.9 + 3, y * 0.12) > 0.66 ? 1 : 0))], g: " ", col: null, dist: 0.02, lit: 0 }); }

  // The near bank, Texas dry: ledges, and the garden from beside the Main Building
  const deep = max(1, rows - W);
  for (let i = 0, n = round(deep * 0.34); i < n; i++) { const d = floor(hs(i, 51) * deep), sx = shoreX(d, end), t = d / deep; if (sx < 5) continue; if (hs(i, 52) < 0.55) slab(sx - 1 - hs(i, 53) * 2, W + d, 2 + t * 3 * hs(i, 54), 2 + round(t)); else tuft(sx - 4 - hs(i, 53) * 5, W + d, 2 + round(t * 2)); }
  const bed = S.narrow ? [["yucca", 0.4, 0.16, 5], ["pear", 0.12, 0.2, 5]] : [["sotol", 0.6, 0.2, 7], ["yucca", 0.22, 0.24, 7], ["pear", 0.26, 0.54, 7]];
  for (const [kind, k, t, r] of bed) { const y = round(W + deep * t), x = k * shoreX(round(deep * t), end); if (x > 4) { foot(x, y, r * size, 1); T[kind](round(x), y, r * size); } }
  reeds(end + 6, W, 4, 5, 8); reeds(S.reed || cols - 8, W + 1, 5, 7, 5);
  return { over, shade };
}

// Littlefield Fountain: a wide limestone basin, the bronze horses rearing in it, and its jets
function fountain(S, set, cx, base, half) {
  // (lit from under the water after dark)
  const dark = S.night || S.dusk, put = (x, y, c, lit = 0, lamp = false) => set(cx + x, y, { mat: dark ? "campus" : "stone", bg: c, g: " ", col: null, dist: 0.02, lit, lamp: lamp && dark });
  const BRONZE = [[44, 62, 58], [72, 96, 86], [112, 138, 116]], SPRAY = S.night ? [150, 196, 226] : S.dusk ? [244, 214, 196] : [240, 250, 253], h = round(half * 0.36);
  const jet = (a, reach, tall) => { let py; for (let x = 0; x <= abs(reach) * half; x++) { const k = x / (abs(reach) * half), y = round(base - h - half * tall * 4 * k * (1 - k)); for (let q = min(y, py ?? y); q <= max(y, py ?? y); q++) put(round(a * half) + (reach > 0 ? x : -x), q, q === y ? SPRAY : mix(SPRAY, [130, 190, 210], 0.35), 0, true); py = y; } };
  for (const d of [-1, 1]) { jet(d * 0.92, d * -0.5, 0.62); jet(d * 0.62, d * -0.4, 0.86); }
  // (the group, by its outline: how far it reaches each side at each height, the figure with wings up on top)
  const top = round(half * 1.12);
  for (let y = 0; y < top; y++) { const k = y / top, w = half * (k < 0.5 ? 0.36 - 0.42 * k : k < 0.66 ? 0.09 : k < 0.86 ? 0.07 + 0.9 * (k - 0.66) : k < 0.9 ? 0.05 : 0.07); for (let x = round(-w); x <= round(w); x++) put(x, base - h - y, BRONZE[x > w * 0.3 ? 2 : x > -w * 0.4 ? 1 : 0]); }
  for (const d of [-1, 1]) for (let s = 0; s <= 1; s += 0.04) { const x = d * half * (0.16 + 0.24 * s), y = base - h - half * (0.12 + 0.44 * s), w = s > 0.8 ? 1 : 1.6 - s; for (let q = round(-w); q <= round(w); q++) put(round(x) + q, round(y), BRONZE[q * 1 > 0 ? 2 : 1]); if (s > 0.9) for (let q = 1; q <= half * 0.14; q++) put(round(x) + d * q, round(y) + (q >> 1), BRONZE[2]); }
  for (let y = 0; y < h; y++) for (let x = -half; x <= half; x++) { const k = h - 1 - y, w = half - (k < h - 2 ? 1 : 0); if (abs(x) <= w) put(x, base - k, k === h - 1 ? ROCK[3] : k === h - 2 ? ROCK[0] : x < -half * 0.6 ? ROCK[1] : x % 6 === 0 ? ROCK[1] : ROCK[2], k === h - 1 ? 1 : 0); }
  for (let x = -half + 2; x <= half - 2; x++) if (hs(x, 3) > 0.12) put(x, base - h, S.night ? (x % 5 ? [92, 150, 196] : [176, 216, 236]) : x % 5 ? [104, 188, 196] : [190, 232, 230], 0, true);
}
