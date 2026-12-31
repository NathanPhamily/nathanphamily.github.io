// The route: an original side-view Pokémon route around a small lake, worked out cell by cell
// as a character and colour per cell, plus a soft colour wash to sit behind them. Pure: no DOM.
// The season sets what grows, the look sets the light, and the slow weather (snow on the ground,
// lake ice, cloud cover, fog) is laid over it. Falling weather is the pond's, drawn per frame.
// (the drawing rules come from the route-lake and weather mockups, where the waterline sits at
// 0.6 of the height: here rows are scaled from the waterline, so v = 0.6 at waterRow)

import { plant, hs, vn, clamp01, mix } from "./flora.js?v=1254";
import { utTower } from "./towers.js";
import { austinPlant, mall, MALL } from "./austin-land.js";

// (worked out two cells to a character's height, as the skies and the mountains are; see `whole` below)
const K = 2, shore = (d, bankEnd) => Math.round(shoreX(d / K, bankEnd));
const sm = (t) => t * t * (3 - 2 * t);
const fbm = (x, y) => vn(x, y) * 0.55 + vn(x * 2.03, y * 2.03) * 0.3 + vn(x * 4.1, y * 4.1) * 0.15;
const step = (t, n) => Math.round(clamp01(t) * n) / n;
// A map of flat patches: noise cut into a few levels, then each cell takes what most of its
// neighbours are, twice over, so the patches come out large and clean with nothing stray in them
function patches(cols, y0, y1, levels, f) {
  // (two columns to a step, and the noise, slow and smooth, asked for every sixth and drawn between)
  const w = (cols >> 1) + 1, n = Math.max(0, y1 - y0) * w;
  let a = new Uint8Array(n), b = new Uint8Array(n);
  for (let y = y0, i = 0; y < y1; y++) for (let x = 0, l = 0, m = f(0, y / K); x < w; x++, i++) {
    if (x % 3 === 0) { l = m; m = f(x * 2 + 6, y / K); }
    a[i] = Math.round(clamp01(l + ((m - l) * (x % 3)) / 3) * levels);
  }
  const count = [0, 0, 0, 0, 0, 0];
  for (let pass = 0; pass < 4; pass++) {
    b.set(a);
    for (let i = w + 1; i < n - w - 1; i++) {
      const m = a[i];
      if (a[i - 1] === m && a[i + 1] === m && a[i - w] === m && a[i + w] === m) continue;
      for (let k = 0; k <= levels; k++) count[k] = 0;
      for (let q = i - w; q <= i + w; q += w) { count[a[q - 1]]++; count[a[q]]++; count[a[q + 1]]++; }
      let best = m;
      for (let k = 0; k <= levels; k++) if (count[k] > count[best]) best = k;
      b[i] = best;
    }
    const c = a; a = b; b = c;
  }
  return (x, y) => a[(Math.max(y0, Math.min(y1 - 1, y)) - y0) * w + (Math.max(0, Math.min(cols - 1, x)) >> 1)] / levels;
}
const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
const WHITE = [255, 255, 255], BLACK = [0, 0, 0];
// Snow is blue in its shadows and never pure white; no wash cell goes brighter than #f2f6fb
const SNOW = [242, 246, 251], SHADE = [186, 203, 226], DARK = [112, 132, 162], MAX = [0xf2, 0xf6, 0xfb];
const FOG = [214, 218, 222], OVERCAST = [182, 191, 203];
const snowAt = (k) => mix(SNOW, SHADE, k);

// What grows in each season (winter is dormant tan grass and pines; snow only comes from depth)
const PAL = {
  spring: { skyT: "#78c4f0", skyB: "#d6effa", haze: "#b9d9e4", far: "#9cc4b4", mid: "#8fcf74", near: "#9bd66e", deep: "#5ea845", tall: "#3d8f35", leaf: "#5aa847", leaf2: "#f2a2c4", leafMix: 0.42, trunk: "#7a5634", stone: "#a9a49a", path: "#d9b97f", water: "#46a3dc", flowers: ["#ffffff", "#ff92c2", "#ffe066", "#b99cff"], flowerAmt: 0.07, blossom: true },
  summer: { skyT: "#3fa9ee", skyB: "#c2e9fb", haze: "#a8d3e3", far: "#8bbfa6", mid: "#6fc157", near: "#7fcf55", deep: "#3f9932", tall: "#26782a", leaf: "#2f8c37", leaf2: "#4fae42", leafMix: 0.35, trunk: "#6b4a2b", stone: "#a7a294", path: "#e0bd7d", water: "#2b98dd", flowers: ["#ffd23f", "#ff6f4a", "#ffffff"], flowerAmt: 0.05 },
  fall: { skyT: "#7db4dc", skyB: "#f0e2c6", haze: "#d8ccb0", far: "#b5ae8a", mid: "#cfa857", near: "#d7ae5c", deep: "#a2722e", tall: "#946022", leaf: "#e2772d", leaf2: "#c6412b", leaf3: "#f3b53b", leafMix: 0.45, trunk: "#5e4026", stone: "#a29b8c", path: "#b98a5c", water: "#3b8cc4", flowers: ["#c6412b", "#e2772d", "#f3b53b"], flowerAmt: 0.08, leafGlyph: true },
  winter: { skyT: "#6fa3d2", skyB: "#cfe0ee", haze: "#c3d0da", far: "#9fb0b0", mid: "#a7ab84", near: "#b3ad80", deep: "#8c8656", tall: "#7d7444", leaf: "#24553c", leaf2: "#2f6848", leafMix: 0.4, trunk: "#5a4232", stone: "#959a9c", path: "#b9a585", water: "#5b8fb8", flowers: [], flowerAmt: 0, pine: true },
};
// Austin's (js/town.js), by the same four names. Spring is bluebonnets, with paintbrush among them; summer has
// burnt the grass off; fall keeps its green with a tree here and there turned; winter is tan grass under green oaks
Object.assign(PAL, {
  txspring: { skyT: "#5fb4ee", skyB: "#d3edf8", haze: "#bcd8dc", far: "#9dbd9c", mid: "#9cc46c", near: "#a5cb68", deep: "#6c9c44", tall: "#4f8636", leaf: "#5f7f3f", leaf2: "#c46294", leafMix: 0.2, trunk: "#5f4c3e", stone: "#cfc3a8", path: "#dcc79c", water: "#3f9ccb", flowers: ["#3f4fb4", "#5a6fd6", "#3f4fb4", "#e8603c"], flowerAmt: 0.1, bonnets: true },
  txsummer: { skyT: "#3f9de8", skyB: "#dcebee", haze: "#d3d3ba", far: "#a9b38c", mid: "#b3ae66", near: "#c9b56c", deep: "#978745", tall: "#857638", leaf: "#4e6b38", leaf2: "#6f8a48", leafMix: 0.3, trunk: "#5f4c3e", stone: "#d2c6aa", path: "#e2cda0", water: "#3a94bd", flowers: ["#f2c230", "#e8823a"], flowerAmt: 0.015 },
  txfall: { skyT: "#5fa9e2", skyB: "#eee6d0", haze: "#d2cfb4", far: "#adb58e", mid: "#a9ae62", near: "#b4b464", deep: "#848641", tall: "#757a38", leaf: "#5f7a3c", leaf2: "#d79a35", leafMix: 0.25, trunk: "#5f4c3e", stone: "#cfc3a8", path: "#d9c194", water: "#3b90bf", flowers: ["#f2c230", "#d79a35", "#ffffff"], flowerAmt: 0.04 },
  txwinter: { skyT: "#69abe0", skyB: "#dde8ea", haze: "#cfccb8", far: "#a9ae92", mid: "#b7aa72", near: "#c8b57c", deep: "#a08c56", tall: "#937e48", leaf: "#58713e", leaf2: "#86745f", leafMix: 0.25, trunk: "#5f4c3e", stone: "#cdc2a9", path: "#d9c398", water: "#4a8fb4", flowers: [], flowerAmt: 0 },
});
const COLORS = {};
for (const k in PAL) {
  COLORS[k] = { flowers: PAL[k].flowers.map(hex) };
  for (const c in PAL[k]) if (typeof PAL[k][c] === "string") COLORS[k][c] = hex(PAL[k][c]);
}
// The light: its own sky, then a tint over everything (night also dims: the wash, then the glyphs)
const LOOK = {
  morning: { skyT: "#7fb0dc", skyB: "#fde3b0", tint: [255, 200, 120], amt: 0.22 },
  day: {},
  evening: { skyT: "#8fb0d2", skyB: "#ffbf8c", tint: [255, 150, 90], amt: 0.1, dusk: true },
  night: { skyT: "#2a3d6b", skyB: "#4a6090", tint: [70, 90, 150], amt: 0.4, dim: [0.3, 0.62] },
};
// What a lit face and a fold in the land lean toward in each light
const FORM = {
  morning: [[255, 236, 190], [70, 96, 110]], day: [[250, 252, 214], [34, 84, 96]],
  evening: [[255, 196, 132], [58, 34, 66]], night: [[122, 156, 214], [3, 9, 24]],
};
// ...and how far each material goes toward it
const DEPTH = { far: 0.2, mid: 0.22, field: 0.26, tall: 0.14, path: 0.16, lake: 0.16, campus: 0.16, trunk: 0.3, edge: 0.3 };
// The big tree on the right (a clump of lit blobs) and the small trees in the distance
const GROVE = [
  [0.015, 0.51, 0.033], [0.056, 0.514, 0.023], [0.095, 0.519, 0.015],
  [0.36, 0.5, 0.012], [0.382, 0.502, 0.009], [0.56, 0.49, 0.014],
  [0.586, 0.49, 0.021], [0.61, 0.49, 0.012], [0.815, 0.52, 0.026],
  [0.78, 0.518, 0.017], [0.982, 0.53, 0.033],
];
const SMALL = [[0.14, 0.515, 0.025], [0.6, 0.485, 0.015]];
const WIDE = { u: 0.902, pineU: 0.902, pineTop: 0.29, bot: 0.5, half: 0.064, lit: 4, crown: 0.061, low: 0.48 };
const NARROW = { u: 0.875, pineU: 0.88, pineTop: 0.405, bot: 0.521, half: 0.105, lit: 2.8, crown: 0.081, low: 0.505 };
const CROWN = [[0, 0, 1], [0.55, -0.35, 0.7], [-0.55, -0.25, 0.72], [0.3, -0.7, 0.6], [-0.25, -0.65, 0.58], [0.8, 0.2, 0.55], [-0.75, 0.25, 0.55]];
function bigTree(narrow, ASP) {
  const N = narrow ? NARROW : WIDE, R = N.crown, vc = N.low - 0.9 * R * ASP;
  return { ...N, blobs: CROWN.map(([du, dv, k]) => [N.u + du * R, vc + dv * R * ASP, k * R]), trunkTop: vc };
}

// The last land column d rows below the waterline: the old 5-row slope, then a curved bank
// sweeping down to the bottom-left
export function shoreX(d, bankEnd) {
  return d < 5 ? bankEnd - 8 * d : Math.max(-1, bankEnd - 40 - 3 * (d - 5));
}

// The inputs, quantised: cloud to 5%, visibility to 1 of 8 log steps (the last is "clear", 5 mi
// and up) plus how far the fog has faded in, in tenths, over the last 2.5 mi (so it doesn't jump
// at 5 mi), depth down to 0.25 in, freezing degree-days to 5. The scene is built from these alone
const VIS_LO = 330, VIS_HI = 26400;
function quant(o) {
  const vis = o.vis == null || !isFinite(+o.vis) ? Infinity : +o.vis;
  return {
    cloud: Math.max(0, Math.min(100, Math.floor((+o.cloud || 0) / 5) * 5)),
    vis: vis >= VIS_HI ? 7 : Math.max(0, Math.min(6, Math.floor((7 * Math.log(Math.max(1, vis) / VIS_LO)) / Math.log(VIS_HI / VIS_LO)))),
    ramp: vis >= VIS_HI ? 0 : Math.round(clamp01((VIS_HI - vis) / (VIS_HI / 2)) * 10),
    depth: Math.floor(Math.max(0, +o.depth || 0) * 4) / 4,
    fdd: Math.floor(Math.max(0, +o.fdd || 0) / 5) * 5,
    // (heavy rain in 4 steps from 0.3 in/hr, and how sunny in quarters)
    wet: (+o.rain || 0) < 0.3 ? 0 : o.rain < 0.6 ? 1 : o.rain < 1 ? 2 : 3,
    sunny: Math.round(clamp01(+o.sunny || 0) * 4),
  };
}
// Snow to scale on a 16 in Wooper, at least a row from 1 in, drawn no deeper than 12 in
const snowRowsOf = (depth, woopRows) => (depth >= 1 ? Math.max(1, Math.round((Math.min(depth, 12) / 16) * (woopRows || 0))) : 0);

export function routeKey(o) {
  const q = quant(o);
  return [o.town === "tx" ? "tx" : "mi", o.cols, o.rows, o.waterRow, o.bankEnd, o.narrow ? 1 : 0, o.season, o.look, o.clock, JSON.stringify(o.grass || []), (o.open || []).join("-"),
    "s" + snowRowsOf(q.depth, o.woopRows), "c" + q.cloud, "v" + q.vis + "." + q.ramp, "d" + q.depth, "f" + q.fdd,
    ...(q.wet ? ["r" + q.wet] : []), ...(q.sunny ? ["u" + q.sunny] : [])].join("|");
}

// Everything a scene needs, worked out once: W is the waterline row, lake whether there's one
function setup(o, W, lake) {
  const q = quant(o), named = (o.town === "tx" ? "tx" : "") + o.season, season = PAL[named] ? named : "summer", L = LOOK[o.look] || LOOK.day, s = PAL[season];
  const C = { ...COLORS[season] };
  if (L.skyT) { C.skyT = hex(L.skyT); C.skyB = hex(L.skyB); }
  // (the "violet crown": what they've called an Austin sunset since the 1890s)
  if (o.town === "tx" && L.dusk) { C.skyT = [112, 98, 176]; C.skyB = [255, 176, 134]; }
  const cols = o.cols, bankEnd = o.bankEnd ?? Math.round(cols * 0.36);
  const S = {
    s, C, L, W, cols, rows: o.rows, lake, bankEnd, cloud: q.cloud / 100, D: q.depth, F: q.fdd,
    night: !!L.dim, dusk: !!L.dusk, visMi: q.vis === 7 ? Infinity : (VIS_LO * Math.pow(VIS_HI / VIS_LO, (q.vis + 0.5) / 7)) / 5280, ramp: q.ramp / 10,
    ASP: (cols * 0.55 * K) / (W / 0.6), small: o.narrow ? SMALL : GROVE,
    snowRows: lake ? snowRowsOf(q.depth, o.woopRows) * K : 0, grass: lake ? o.grass || [] : [], open: lake ? o.open : null,
    form: FORM[o.look] || FORM.day, look: LOOK[o.look] ? o.look : "day", fold: new Int16Array(cols),
    wet: q.wet / 3, mist: [0, 0.1, 0.18, 0.25][q.wet], sunny: q.sunny / 4,
  };
  if (season === "summer") {
    C.mid = [81, 171, 125]; C.far = [133, 196, 189];
  } else if (s.pine) {
    C.mid = [126, 148, 175]; C.far = [180, 167, 197];
    C.near = [208, 183, 147]; C.deep = [165, 143, 132];
  }
  S.narrow = o.narrow; S.reed = o.reed; S.tx = o.town === "tx";
  const [hour, minute] = o.clock || [12, 0];
  S.hands = [(hour + minute / 60) / 12, minute / 60].map(turn =>
    [Math.sin(turn * 2 * Math.PI), -Math.cos(turn * 2 * Math.PI)]);
  S.tree = bigTree(o.narrow, S.ASP);
  S.fogW = grade(S, FOG, 0); S.fogG = grade(S, FOG, 1);
  // per column: where the far hills, middle hills and field start (as v), the hills' crest rows and the wall
  S.farV = new Float32Array(cols); S.midV = new Float32Array(cols); S.nearV = new Float32Array(cols);
  S.hedge = new Int16Array(cols); S.farRow = new Int16Array(cols); S.wall = new Int16Array(cols).fill(-99); S.wallEnd = Math.ceil(cols * 0.3) - 1;
  // (in Austin the hill's levelled where the Main Building stands, so all of it's seen on a phone too)
  const hill = (u) => 0.475 - 0.045 * (0.5 + 0.5 * Math.sin(u * 3.1 + 2.2)) - 0.019 * Math.sin(u * 9.4), flat = S.tx && S.narrow, mid = towerAt(S);
  for (let x = 0; x < cols; x++) {
    const u = x / cols;
    S.farV[x] = 0.405 - 0.03 * (0.5 + 0.5 * Math.sin(u * 5.2 + 0.4)) - 0.022 * Math.sin(u * 13);
    S.midV[x] = hill(u);
    if (flat) { const k = Math.min(1, Math.max(0, (Math.abs(x - mid) - 30) / 22)), v = hill(mid / cols); S.midV[x] = v + (S.midV[x] - v) * k * k * (3 - 2 * k); }
    S.nearV[x] = 0.535 + 0.025 * Math.sin(u * 2.6 + 1);
    S.hedge[x] = Math.ceil((S.midV[x] * W) / 0.6); S.farRow[x] = Math.ceil((S.farV[x] * W) / 0.6);
    // a nearer ridge folded into the far hills
    S.fold[x] = Math.round(S.farRow[x] + (S.hedge[x] - S.farRow[x]) * (0.36 + 0.42 * vn(x * 0.028 + 3, 2)) + (vn(x * 0.17, 8) - 0.5) * 2.4 * K);
    // (the dry-stone wall runs along the bank top, behind the tall grass, on the left 30%)
    if (lake && u < 0.3) S.wall[x] = W - 1;
  }
  const mids = [Math.floor(Math.min(...S.farRow)) - 1, Math.ceil(0.6 * W / 0.6) + 1], bottom = Math.max(o.rows, W) + 1;
  S.face = patches(cols, mids[0], mids[1], 3, (x, y) => vn((x * 0.5 + y * 0.95) * 0.1 + (y * K >= S.fold[Math.min(cols - 1, x)] ? 30 : 0), y * 0.05 - x * 0.012) * 1.5 - 0.25);
  S.plot = patches(cols, mids[0], mids[1], 3, (x, y) => vn(x * 0.021 + 20 - y * 0.03, y * 0.2) * 1.5 - 0.25);
  S.grove = patches(cols, mids[0], mids[1], 1, (x, y) => vn(x * 0.036 + 9, y * 0.17) - 0.17);
  S.lea = patches(cols, mids[0], bottom, 4, (x, y) => vn(x * 0.019 + 7, y * 0.17 + 5) * 1.5 - 0.25);
  S.wave = patches(cols, W, bottom, 3, (x, y) => vn(x * 0.013 + y * 0.06, y * 0.42) * 1.5 - 0.25);
  S.bank = patches(cols, 0, mids[1], 2, (x, y) => { const v = (y * K * 0.6) / W; return S.cloud > 0.5 || v < 0.1 ? 0 : (vn(x * 0.013 + 4, y * 0.3 + 2) * 0.75 + vn(x * 0.04, y * 0.5) * 0.25) * 1.9 * sm(clamp01((v - 0.1) / 0.1)) * (1 - 0.35 * sm(clamp01((v - 0.33) / 0.07))) - 0.78; });
  // the signpost stands right of the path, two rows above the bank (a band has neither)
  const [pc, pw] = pathAt(S, W - 2 * K, -2);
  S.signX = lake ? Math.round(pc + pw + 3) : -99;
  // ice spreads from the near bank and the far shore: how far the farthest open water is
  S.iceF = q.fdd >= 40 ? 1 : q.fdd / 40;
  S.maxD = 1; S.glass = lake ? Math.min(o.rows - W, W * 0.42) : 0;
  if (lake) for (let d = 0; W + d < o.rows; d++) S.maxD = Math.max(S.maxD, Math.min(cols - 1 - shore(d, bankEnd), d + 1));
  S.year = season; S.towerX = towerAt(S);
  Object.assign(S, S.tx ? austinPlant(S, shore) : plant(S, shore));
  return S;
}

// The light grade: tint, and at night dim (k 0 for the wash, 1 for glyphs)
function grade(S, c, k) {
  const L = S.L;
  if (L.tint) c = mix(c, mix(c, L.tint, 0.6), L.amt);
  if (L.dim) c = [c[0] * L.dim[k], c[1] * L.dim[k], c[2] * L.dim[k]];
  return c;
}

// The path winds down through the field to the bank, then follows the shore down
function pathAt(S, y, d) {
  const t = Math.max(0, ((y * 0.6) / S.W - 0.5) / 0.5);
  let pc = (0.34 - 0.29 * t + 0.03 * Math.sin(t * 3.4)) * S.cols;
  const pw = (0.003 + 0.05 * Math.pow(t, 1.35)) * S.cols;
  if (d >= 0) pc = Math.min(pc, shore(d, S.bankEnd) - 9 - pw);
  return [pc, pw];
}
const meadowAt = (S, u, v, t) => mix(mix(S.C.near, S.C.haze, 0.18 * (1 - t)), S.C.deep, step(t * 0.55 + (S.lea(Math.round(u * S.cols), Math.round((v * S.W) / 0.6)) - 0.5) * 0.46, 8));

/* ---------- Materials: each fills the cell c (glyph, glyph colour, wash colour, fog distance in miles) ---------- */

function sky(S, c, x, y, v) {
  c.mat = "sky"; c.dist = 10;
  c.bg = mix(S.C.skyT, S.C.skyB, Math.pow(v / S.farV[x], 0.8));
  c.bank = S.bank(x, y) * 2;
}
// Far hills in haze
function farHills(S, c, x, y, v) {
  const C = S.C, k = (v - S.farV[x]) / (S.midV[x] - S.farV[x]);
  c.mat = "far"; c.dist = 2;
  c.col = c.bg = mix(mix(C.far, C.haze, 0.55), C.far, k * 0.6);
  c.g = crest(S.farRow, x, y);
  // (faces that catch the light and folds that don't, a paler ridge behind a nearer one)
  const near = y >= S.fold[x], at = (x) => S.face(x, y);
  const f = at(x), top = near ? y === S.fold[x] : c.g !== " ";
  c.sh = (f - 0.5) * 2 * (1 - k * 0.35) + (near ? -0.25 : 0.1) + (top ? (S.night ? 1.1 : 0.45) : 0);
  if (c.g !== " ") c.col = mix(c.bg, BLACK, 0.12);
}
// A hill's outline along its crest row: / up, \ down, - level
function crest(row, x, y) {
  if (y !== row[x]) return " ";
  const l = row[Math.max(0, x - 1)], r = row[Math.min(row.length - 1, x + 1)];
  return r < y ? "/" : l < y ? "\\" : "-";
}
// Middle hills: plain fields, outlined along the crest
function midHills(S, c, x, y, v) {
  const C = S.C, k = (v - S.midV[x]) / (S.nearV[x] - S.midV[x]);
  c.mat = "mid"; c.dist = 0.7;
  c.col = c.bg = mix(mix(C.mid, C.haze, 0.25), C.mid, k);
  c.g = crest(S.hedge, x, y);
  const plot = S.plot, grove = (x, y) => y > S.hedge[x] + 1 && S.grove(x, y) > 0;
  const p = plot(x, y);
  c.sh = (p - 0.5) * 1.4;
  if (c.g !== " ") { c.col = mix(C.mid, BLACK, 0.2); return; }
  if (grove(x, y)) {
    const up = !grove(x, y - 2);
    c.sh = up ? -0.35 : grove(x, y + 1) ? -0.8 : -1;
  }
}
// The signpost: a board on a post, right of the path
function sign(S, c, x, y) {
  const W = S.W, sx = S.signX, r = (W - 1 - y) >> 1;
  if (r === 2 && Math.abs(x - sx) <= 1) { c.g = " "; c.bg = mix(S.C.trunk, WHITE, 0.25); }
  else if (x === sx && (r === 0 || r === 1)) { c.bg = S.C.trunk; }
  else return false;
  c.mat = "sign"; c.dist = 0.02; c.col = S.C.trunk;
  c.bg ||= meadowAt(S, x / S.cols, (y * 0.6) / W, Math.max(0, ((y * 0.6) / W - 0.5) / 0.5));
  return true;
}
// Tall grass: dark blades with lit tips (the encounter patches along the bank top, and tufts in the field)
function tallGrass(S, c, x, top, meadow, thick) {
  const C = S.C;
  c.mat = "tall"; c.bg = mix(meadow, C.tall, 0.2);
  c.col = top ? mix(C.tall, WHITE, 0.35) : mix(C.tall, BLACK, 0.3);
  if (thick) c.bg = mix(meadow, C.tall, 0.35);
}
// (how tall the blade in a column of a patch is, in cells: the pond draws the same ones over whoever's in it)
export const bladeTall = (x, x0, x1) => (x < x0 || x > x1 ? 0 : Math.min(x - x0 + 1, x1 - x + 1, 3) * K - (x % 3 === 1 ? 0 : 1 + Math.floor(hs(x, 9) * 2)));
function encounter(S, c, x, y, u, v, t) {
  const k = S.W - y;
  if (k < 1 || k > 3 * K) return false;
  for (const [x0, x1] of S.grass) {
    const tall = bladeTall(x, x0, x1); if (k > tall) continue;
    // (each blade its own height, dark at the foot and lit at the tip)
    const C = S.C; c.mat = "tall"; c.dist = 0.02; c.g = " "; c.bg = k >= tall - 1 ? mix(C.tall, WHITE, 0.3) : k > 2 ? C.tall : mix(C.tall, BLACK, 0.26); c.col = mix(c.bg, WHITE, 0.2);
    return true;
  }
  return false;
}
// The snow in front of Wooper's feet: snowRows rows up from the waterline, over the bank top
function drift(S, c, x, y) {
  const n = vn(x * 0.12, y * 0.3), top = S.W - S.snowRows;
  c.mat = "drift"; c.dist = 0.02;
  c.bg = snowAt(0.1 + step(n, 3) * 0.25 + (0.08 * (y - top)) / S.snowRows); c.col = mix(SHADE, DARK, 0.4);
  c.g = y === top && n > 0.6 ? "~" : " ";
}
// How far off a field cell is, in miles: 0.4 at the top of the field, 0.02 by the bank
const fieldDist = (S, x, y, d) => (d >= 0 ? 0.02 : 0.02 + 0.38 * Math.pow(clamp01((S.W - 1 - y) / Math.max(1, S.W - 1 - (S.nearV[x] * S.W) / 0.6)), 1.5));
// The dry-stone wall: a cap of n m over rough O o. It stands in front of the drift, so under
// snow it keeps its course and takes a cap, and banks up from 6 in
const LIMESTONE = { stone: [204, 190, 162] }; // (in Austin)
function wall(S, c, x, y, d) {
  const w = S.wall[x], r = w + 1 - y; // (four cells tall: a pale cap, then two courses of stones)
  if (r < 0 || r > 3) return false;
  const [pc, pw] = pathAt(S, y, d);
  if (Math.abs(x - pc) < pw) return false;
  const C = S.tx ? LIMESTONE : S.C, top = r === 3, joint = !top && (x + (r > 1 ? 2 : 0)) % 5 === 0;
  c.mat = top ? "walltop" : "wall"; c.dist = fieldDist(S, x, y, d);
  c.col = mix(C.stone, top ? WHITE : BLACK, 0.25); c.bg = top ? mix(C.stone, WHITE, 0.22) : mix(C.stone, BLACK, joint ? 0.42 : 0.08 + 0.18 * hs(Math.floor((x + (r > 1 ? 2 : 0)) / 5), r >> 1));
  return true;
}
// Bluebonnets: they come up in drifts, blue spikes with white tips, and here and there a paintbrush
function bonnets(S, c, x, y, t, meadow) {
  const thick = fbm(x * 0.017 + 11, y * 0.11 + 4) - 0.4;
  if (thick < 0 || hs(x, y * 1.7) > 0.3 + thick * 3.4) return false;
  const h = hs(x * 1.3, y * 2.1), tip = t > 0.12 && hs(x, (y - 1) * 1.7) > 0.3 + thick * 3.4;
  c.bg = h > 0.955 ? [226, 92, 58] : tip && h > 0.35 ? [206, 214, 246] : mix(h > 0.5 ? [44, 62, 176] : [72, 96, 214], meadow, 0.04 + 0.3 * (1 - t));
  c.sh = 0;
  return true;
}
// The near field and the bank: meadow, the path, flowers, the shore's edge
function field(S, c, x, y, u, v, t, d) {
  const { C, s, W } = S;
  const meadow = meadowAt(S, u, v, t);
  c.mat = "field"; c.bg = meadow; c.col = mix(meadow, BLACK, 0.22);
  c.dist = fieldDist(S, x, y, d);
  // the shore: a muddy lip where the next row down is water, and along the far shore
  if (S.lake && ((d >= 0 && x > shore(d + 1, S.bankEnd)) || (d === -1 && x > S.bankEnd + 1))) {
    c.mat = "edge"; c.bg = mix(C.deep, BLACK, 0.28); c.col = [255, 248, 207];
    return;
  }
  c.sh = (S.lea(x, y) - 0.5) * 1.3;
  const [pc, pw] = pathAt(S, y, d), e = Math.abs(x - pc) / pw, h = hs(x, y);
  const tallN = fbm(u * 8 + 5, v * 6 + 1) + t * 0.12;
  if (e < 1 && (d < 0 || pc > pw)) {
    c.mat = "path"; c.bg = C.path; c.col = mix(C.path, BLACK, 0.18); c.g = h > 0.992 ? "." : " ";
    // (two worn ruts, a paler crown between them, and stones)
    c.sh = Math.abs(e - 0.5) < 0.17 ? -0.6 : e > 0.8 ? -0.25 : 0.35;
  } else if (!(S.tx && d < 0) && tallN > 0.62 && v > 0.55 && [-3, 3].every((k) => fbm((x + k) / S.cols * 8 + 5, v * 6 + 1) + t * 0.12 > 0.615)) {
    const top = fbm(u * 8 + 5, (((y - 1) * 0.6) / W) * 6 + 1) + t * 0.12 < 0.59;
    tallGrass(S, c, x, top, meadow, tallN > 0.7);
    if (top) c.bg = mix(c.bg, [250, 246, 170], S.night ? 0.08 : 0.22);
    c.g = top && x % 3 === 0 && !S.night ? "v" : " ";
  } else if (s.bonnets && bonnets(S, c, x, y, t, meadow)) {
    // (bluebonnets)
  } else if (hs(x * 3.1, y * 5.7) < s.flowerAmt * 0.4 * (0.6 + 1.3 * t)) {
    c.col = C.flowers[Math.floor(hs(x, y * 2) * C.flowers.length)]; c.g = s.leafGlyph ? "%" : t > 0.5 ? "*" : ".";
  } else {
    c.g = h > 0.994 ? "'" : " ";
    // (the grass stands up along each roll of the ground)
    if (S.lea(x, y) > S.lea(x, y - 1) && t > 0.1 && vn(x * 0.09, y * 0.6) > 0.66) { c.g = x % 2 ? "v" : "w"; c.col = mix(meadow, [250, 246, 170], S.night ? 0.14 : 0.42); }
  }
}
// The lake: left empty for the pond's water, washed blue (deeper down, paler by the far shore);
// iced from the shores as the cold adds up, never in the swim lanes
function lake(S, c, x, y, d) {
  const C = S.C, far = Math.max(0, 1 - d / (0.233 * S.W)), full = d / Math.max(1, S.rows - 1 - S.W), deep = step(full + (S.wave(x, y) - 0.5) * 0.07, 10);
  const win = S.s.pine, u = x / S.cols;
  const body = mix(win ? [135, 134, 188] : [44, 181, 195], win ? [87, 98, 155] : [38, 139, 172], Math.pow(deep, 0.78));
  const sky = win && S.L === LOOK.evening ? [255, 194, 156] : mix(C.skyB, [182, 247, 218], 0.65);
  let col = mix(body, sky, far * far * far * 0.78);
  // (ripples a shade lighter or darker, and the low sun or the moon broken up down the middle)
  c.sh = (S.wave(x, y) - 0.5) * (0.35 + 0.65 * full);
  if (S.cloud <= 0.6 && (S.look === "morning" || S.night)) {
    const wide = 0.02 + 0.075 * full, off = Math.abs(u - (S.night ? 0.62 : 0.46) + (vn(3, (y >> 1) * 0.9) - 0.5) * 0.05) / wide;
    if (off < 1 && y & 2 && vn(x * 0.09 + (y >> 1) * 3, (y >> 1) * 1.7) > 0.34 + off * 0.3) c.beam = (1 - full * 0.72) * (off < 0.5 ? 1 : 0.6);
  }
  c.mat = "lake"; c.bg = col; c.dist = 0.02 + 0.3 * Math.pow(1 - deep, 1.5);
  if (!iced(S, x, y, d)) return false;
  c.mat = "ice"; c.bg = mix(mix(C.water, WHITE, 0.5), SHADE, 0.3); c.col = mix(c.bg, DARK, 0.35);
  c.g = " "; if ((x + y * 2 + Math.round(vn(x * 0.1, y * 0.2) * 9)) % 31 === 0) c.bg = mix(c.bg, WHITE, 0.45);
  if (S.D >= 4 && fbm(x * 0.1, y * 0.2) > 0.55) { c.bg = snowAt(0.15); c.g = " "; }
  return true;
}
function iced(S, x, y, d) {
  if (!S.F || (S.open && x >= S.open[0] && x <= S.open[1])) return false;
  // (a ragged edge beside the open water)
  if (S.open && Math.min(Math.abs(x - S.open[0]), Math.abs(x - S.open[1])) < 3 && hs(x * 0.7, y >> 1) < 0.5) return false;
  if (S.iceF >= 1) return true;
  const dist = Math.min(x - shore(d, S.bankEnd), d + 1);
  return dist + (fbm(x * 0.15, y * 0.25) - 0.5) * 4 < S.iceF * (S.maxD + 2);
}

/* ---------- Weather over the materials ---------- */

// Snow on the ground by depth: patchy under 1 in, the short grass gone from 1, the path a trodden
// track from 3, tall grass buried by depth / 12, the wall capped and banked from 6, the canopy's lit side
function snow(S, c, x, y, t) {
  const D = S.D, C = S.C;
  if (!D) return;
  const lay = D >= 1 || fbm(x * 0.16 + 7, y * 0.16) < 0.2 + D * 0.7, h = hs(x, y);
  const m = c.mat;
  if (m === "far" || m === "mid") {
    c.bg = mix(c.bg, snowAt(0.25), Math.min(0.9, 0.35 + D / 3)); if (c.col) c.col = mix(c.col, SHADE, 0.6);
  } else if ((m === "field" || m === "path") && lay) {
    c.bg = snowAt(0.12 + S.lea(x, y) * 0.34 + (m === "path" ? 0.18 : 0) + t * 0.05); c.col = mix(SHADE, DARK, 0.4);
    c.g = h > 0.996 ? (D < 2 ? "," : ".") : " ";
    if (D < 2 && c.g === ",") c.col = mix(C.tall, BLACK, 0.2);
  } else if (m === "edge" && lay) {
    c.bg = snowAt(0.55); c.g = " ";
  } else if (m === "tall") {
    if (vn(x * 0.5, y * 0.12) < Math.min(0.97, Math.min(D, 12) / 12)) { c.bg = snowAt(0.24); c.g = " "; }
  } else if (m === "walltop" || (m === "wall" && D >= 6 && (hs(x >> 2, 3) < (D - 4) / 8 || Math.min(x, S.wallEnd - x) < (D - 4) / 2))) {
    // (the cap always; from 6 in the snow banks up the stones, deepest at the wall's ends)
    c.bg = snowAt(0.08); c.g = " ";
  } else if ((m === "tree" && D >= 1 && c.lit > 0.8 - Math.min(0.35, D / 16)) || (m === "stone" && D >= 1 && c.lit)) {
    c.bg = mix(c.bg, SNOW, 0.78); if (c.g !== " ") c.col = DARK;
  }
}
// Cloud cover over half: the sky goes grey with a soft overcast texture, the rest greys and dims
function overcast(S, c, x, y, v) {
  const cl = S.cloud;
  if (cl <= 0.5) return;
  const k = (cl - 0.5) / 0.5;
  if (c.mat === "sky") {
    if (S.night) return;
    const soft = step(fbm(x * 0.05, y * 0.1), 5) - 0.5;
    c.bg = mix(mix(c.bg, OVERCAST, 0.16 + 0.34 * k), WHITE, 0.12 + soft * 0.15); c.g = " "; c.col = null;
    return;
  }
  const a = (cl - 0.5) * 0.5, grey = (q) => { const L = q[0] * 0.3 + q[1] * 0.59 + q[2] * 0.11; return mix(mix(q, [L, L, L], a), BLACK, 0.06 * k); };
  if (c.bg) c.bg = grey(c.bg);
  if (c.col) c.col = grey(c.col);
}

// Burton Tower and campus roofs on the ridge. Painted once with the terrain,
// behind the trees, so the same fog, snow and passing clouds frame the skyline.
function campus(S, c, x, y) {
  if (S.tx) { fortyAcres(S, c, x, y); return; }
  const dx = x - Math.round(S.cols * (S.narrow ? .63 : .74));
  const center = x - dx;
  const a = Math.abs(dx);
  if (a > (S.narrow ? 34 : 62)) return;
  const block = Math.floor((dx + 64) / 13);
  const base = Math.min(S.cols - 1, Math.max(0, center + block * 13 - 58));
  const h = Math.floor((S.hedge[base] - y) / K);
  const tower = a <= 7;
  let lit = false, edge = false, g = " ";
  if (tower) {
    const row = (y - S.hedge[center]) / K + (S.narrow ? 19 : 32), at = Math.floor(row);
    if (row < 0 || (row < 5 && a > row + 1)) return;
    if (row < 5) {
      edge = a > row;
      g = edge ? (dx < 0 ? "/" : "\\") : " ";
    } else if ([5, 10, 16].includes(at)) {
      edge = true;
    } else if (row < 10) {
      lit = a % 3 === 0;
    } else if (row < 16) {
      const r = Math.hypot(dx / 2, row - 13);
      lit = r < 2.45;
      // The glyphs are about twice as tall as they are wide.
      const hand = S.hands.some(([sx, sy], i) => {
        const along = dx / 2 * sx + (row - 13) * sy;
        const across = dx / 2 * sy - (row - 13) * sx;
        return along >= 0 && along <= 1.35 + i && Math.abs(across) < .3;
      });
      g = hand ? "+" : lit ? "." : " ";
    } else {
      lit = a === 3 && at % 4 < 2;
    }
  } else {
    const roof = 3 + Math.floor(8 * hs(block, 5));
    if (h > roof || (dx + 64) % 13 === 0) return;
    edge = h === roof;
    lit = !edge && h % 2 === 0 && a % 3 !== 0 && hs(Math.floor(a / 3), h) > (S.night ? .3 : .42);
  }
  c.mat = "campus"; c.dist = 1.6; c.g = g;
  c.bg = tower ? (dx < 0 ? [161, 146, 136] : [193, 177, 155]) : [112, 118, 149];
  if (!tower) c.bg = mix(c.bg, hs(block, 3) < 0.5 ? [146, 124, 140] : [96, 108, 142], 0.45);
  c.sh = tower ? (a === 7 ? -0.9 : a % 3 === 1 ? 0.35 : 0) : (dx + 64) % 13 === 1 ? 0.8 : (dx + 64) % 13 > 10 ? -0.8 : h % 4 === 1 ? -0.3 : 0;
  c.col = edge ? [244, 214, 165] : [86, 87, 109];
  // (windows a shade darker by day, ledges and roofs a shade lighter)
  if (edge) c.bg = mix(c.bg, [255, 236, 206], tower ? 0.42 : 0.3); else if (lit) c.bg = g === "." ? [246, 214, 138] : mix(c.bg, [52, 58, 84], tower ? 0.34 : 0.3);
  if (g === "+" || g === ".") c.g = " ";
  if (g === "+") c.bg = [32, 41, 62];
  else if (lit && (S.night || S.L === LOOK.evening || tower && g === ".")) {
    c.bg = tower ? [255, 202, 112] : [242, 172, 111];
    c.col = [255, 240, 177];
    c.lamp = true;
  }
}

const stands = (S) => (S.narrow ? 0 : 4); // (how far down behind the crest the UT Tower's foot is)
const towerAt = (S) => Math.round(S.cols * (S.narrow ? .63 : .74));
// In Austin it's the UT Tower instead (the halls round it, and the Mall below, are js/austin-land.js)
function fortyAcres(S, c, x, y) {
  const mid = towerAt(S), dx = x - mid, a = Math.abs(dx);
  if (a > (S.narrow ? 34 : 66)) return;
  const tall = S.narrow ? 52 : 82, night = S.night ? 1 : S.L === LOOK.evening ? 0.45 : 0;
  const t = utTower(dx, y - (S.hedge[mid] + stands(S) - tall), tall, { hands: S.hands, night, glow: S.night || S.L === LOOK.evening ? 1 : 0 });
  if (t) {
    c.mat = "campus"; c.dist = 1.4; c.g = " "; c.col = null; c.bg = t.c; c.sh = 0; c.lamp = t.lamp;
    return;
  }
}

/* ---------- The scene ---------- */

const pack = (q) => (Math.max(0, Math.min(255, Math.round(q[0]))) << 16) | (Math.max(0, Math.min(255, Math.round(q[1]))) << 8) | Math.max(0, Math.min(255, Math.round(q[2])));

// Heavy rain: puddles on the path, and a grey mist low over everything under the sky. A really
// sunny day: richer, warmer colours on everything under it. True for a puddle
const MIST = [168, 178, 190], PUDDLE = [150, 165, 185];
function weatherLook(S, c, x, y) {
  let wet = false;
  if (S.wet && c.mat === "path" && fbm(x * 0.3, y * 0.4) > 0.75 - S.wet * 0.15) {
    c.bg = mix(c.bg, PUDDLE, 0.5); c.g = " "; c.col = mix(c.bg, WHITE, 0.4); wet = true;
  }
  if (c.mat === "sky" || !c.bg) return wet;
  if (S.mist) { c.bg = mix(c.bg, MIST, S.mist); if (c.col) c.col = mix(c.col, MIST, S.mist * 0.6); }
  if (S.sunny) {
    const k = S.sunny, rich = (q) => { const l = (q[0] + q[1] + q[2]) / 3; return [l + (q[0] - l) * (1 + 0.22 * k) + 9 * k, l + (q[1] - l) * (1 + 0.22 * k) + 5 * k, l + (q[2] - l) * (1 + 0.22 * k) - 2 * k].map((v) => Math.max(0, Math.min(255, v))); };
    c.bg = rich(c.bg); if (c.col) c.col = rich(c.col);
  }
  return wet;
}

// Each cell's material, as a number (out.mat): 0 is none of these
export const MATS = ["", "sky", "far", "mid", "field", "path", "edge", "tall", "wall", "walltop", "tree", "trunk", "sign", "lake", "ice", "drift"];
const MAT = Object.fromEntries(MATS.map((m, i) => [m, i]));

// Draws scene rows y0 .. y0 + n - 1 into the output (with masks: the open sky, for the sun, moon
// and clouds to keep to; and the snow in front of Wooper's feet, for the pond to lay over him;
// plus each cell's material, and how far the fog has faded it, 0 to 1)
function paint(S, y0, n) {
  const { cols, W } = S, total = cols * n;
  const out = { chars: new Uint16Array(total), rgb: new Int32Array(total), wash: new Uint8ClampedArray(total * 4), ice: new Uint8Array(total), sky: new Uint8Array(total), snow: new Uint8Array(total), mat: new Uint8Array(total), fade: new Float32Array(total), puddle: new Uint8Array(total) };
  const c = {}, lit = new Uint8Array(cols * (y0 + n)); let lawn;
  for (let yo = 0; yo < n; yo++) {
    const y = y0 + yo, v = (y * 0.6) / W, t = Math.max(0, (v - 0.5) / 0.5), d = y - W;
    for (let x = 0; x < cols; x++) {
      const u = x / cols;
      c.lamp = false; c.g = " "; c.col = null; c.bg = null; c.mat = ""; c.lit = 0; c.dist = 0; c.sh = 0; c.bank = 0; c.beam = 0;
      const stood = S.over.get(y * cols + x);
      if (stood && (d >= 0 || y < W - 3 * K || x > S.bankEnd) && !(S.wall[x] + 1 - y >= 0 && S.wall[x] + 1 - y < 4)) Object.assign(c, stood);
      else if (S.lake && d >= 0 && x > shore(d, S.bankEnd)) { if (lake(S, c, x, y, d)) out.ice[yo * cols + x] = 1; }
      else if (S.lake && encounter(S, c, x, y, u, v, t)) { /* the bank's tall grass, out of any drift */ }
      else if (wall(S, c, x, y, d)) { /* the wall, standing out of any drift */ }
      else if (S.lake && d < 0 && d >= -S.snowRows && x <= S.bankEnd) drift(S, c, x, y);
      else if (S.tx && S.lake && d < 0 && (lawn = mall(S, S.year, x, y))) { c.mat = "field"; c.dist = 0.1; c.bg = c.col = lawn; }
      else if (sign(S, c, x, y)) { /* drawn */ }
      else if (v < S.farV[x]) sky(S, c, x, y, v);
      else if (v < S.midV[x]) farHills(S, c, x, y, v);
      else if (v < S.nearV[x]) midHills(S, c, x, y, v);
      else field(S, c, x, y, u, v, t, d);
      if (S.lake && (c.mat === "sky" || c.mat === "far")) campus(S, c, x, y);
      if (S.shade[y * cols + x] && !stood && c.mat !== "sky" && c.mat !== "lake") c.bg = mix(c.bg, [14, 40, 40], S.shade[y * cols + x]);
      if (c.mat !== "campus") snow(S, c, x, y, t);
      overcast(S, c, x, y, v);
      const wet = weatherLook(S, c, x, y);
      // the light, then fog by distance over it
      let w = grade(S, c.bg || S.C.skyB, 0), col = c.col && grade(S, c.col, 1);
      if (!S.night) w = mix(w, WHITE, c.mat === "lake" || c.mat === "tree" ? 0.03 : c.mat === "sky" ? 0.12 : S.narrow ? 0.2 : 0.1);
      if (S.night) {
        // Keep the overcast texture, with reflected city light just above the ridge.
        if (c.mat === "sky") {
          const horizon = Math.pow(v / .4, 2);
          const glow = Math.exp(-18 * (u - .73) ** 2);
          const haze = mix([65, 104, 167], [215, 127, 137], glow * .78);
          w = mix([10, 24, 51], haze, horizon * .94);
          w = mix(w, c.bg, .045 + S.cloud * .11 * fbm(u * 8, v * 35));
        } else if (c.mat === "campus") w = mix(w, [28, 44, 87], .62);
        else if (c.mat === "far") w = mix(w, [92, 98, 160], .56);
        else if (c.mat === "mid") w = mix(w, [38, 66, 112], .68);
        else if (c.mat === "tree") { w = mix(mix([9, 24, 38], [70, 106, 128], step(c.lit * 1.1 - 0.12, 5)), w, 0.24); if (c.dist > 0.5) w = mix(w, [40, 62, 100], 0.4); if (col) col = mix(w, c.lit > 0.6 ? [150, 184, 214] : [2, 8, 18], 0.4); }
        else if (c.mat === "lake") w = mix(w, [13, 48, 92], .56);
        else w = mix(w, [20, 46, 66], .5);
      }
      // The last of the sun: it's left the ground, so the grass and trees go dark, the hills
      // violet with a lit crest, and the lake holds the sky, burning under where the sun went
      if (S.dusk) {
        const r = hs(x, y);
        if (c.mat === "far") { const k = (v - S.farV[x]) / Math.max(0.01, S.midV[x] - S.farV[x]); w = mix(mix([255, 186, 130], [230, 170, 166], step(k * 1.8, 6)), w, 0.12); if (col) col = mix(w, [150, 84, 104], 0.5); }
        else if (c.mat === "mid") { const k = (v - S.midV[x]) / Math.max(0.01, S.nearV[x] - S.midV[x]); w = mix(mix([212, 160, 160], [104, 98, 96], step(k * 1.35 - 0.18, 6)), w, 0.14); if (col) col = mix(w, [70, 48, 70], 0.45); }
        else if (c.mat === "campus") { if (!c.lamp) w = mix(w, [92, 62, 92], 0.55); }
        else if (c.mat === "tree") { w = mix([20, 34, 30], [148, 112, 60], step(c.lit * 1.1 - 0.14, 6)); w = mix(w, c.bg, 0.22); if (c.dist > 0.5) w = mix(w, [96, 78, 88], 0.4); if (col) col = mix(w, [214, 170, 96], 0.12 + 0.2 * c.lit); }
        else if (c.mat === "trunk") { w = mix(w, [40, 28, 32], 0.72); if (col) col = mix(w, [20, 14, 18], 0.4); }
        else if (c.mat === "lake") {
          const dd = clamp01(d / (S.rows - W)), glow = Math.exp(-Math.pow((u - 0.6 + (S.wave(x, y) - 0.5) * 0.06) / (0.16 + 0.2 * dd), 2));
          w = mix(mix([226, 172, 152], [126, 128, 150], step(dd * 2.2, 8)), [44, 58, 84], step(dd * 1.15 - 0.1, 10));
          w = mix(w, [255, 158, 92], step(glow * (0.95 - 0.6 * dd) * (0.55 + 0.6 * S.wave(x, y)), 5) * 0.95); if (col) col = mix(w, [255, 226, 196], 0.4);
        } else if (c.mat !== "sky") {
          w = mix(w, c.mat === "path" ? [120, 92, 84] : c.mat === "tall" ? [16, 28, 20] : mix([98, 100, 58], [24, 38, 26], step(t * 1.7, 7)), c.mat === "path" ? 0.72 : 0.86); if (col) col = mix(w, [176, 166, 86], 0.16 + r * 0.18);
        }
      }
      // The shape of the land, in steps toward the light or the shadow (less under cloud and snow)
      if (c.sh && DEPTH[c.mat]) {
        const k = Math.max(-1, Math.min(1, c.sh)), a = Math.abs(k) * DEPTH[c.mat] * (S.night && c.mat === "field" ? 0.6 : S.dusk && k < 0 && (c.mat === "far" || c.mat === "mid") ? 0.6 : 1) * (S.cloud > 0.5 ? 0.65 : 1) * (S.D >= 1 && c.mat !== "lake" ? 0.6 : 1);
        w = mix(w, S.form[k > 0 ? 0 : 1], a); if (col) col = mix(col, S.form[k > 0 ? 0 : 1], a * 0.6);
      }
      if (c.bank) w = mix(w, S.night ? [104, 118, 172] : S.look === "evening" ? [255, 226, 200] : S.look === "morning" ? [255, 246, 226] : WHITE, c.bank * (S.night ? 0.11 : 0.2));
      if (c.beam) w = mix(w, S.night ? [186, 208, 240] : [255, 232, 176], c.beam * (S.night ? 0.32 : 0.5));
      if (c.lamp) { w = c.bg; col = c.col; lit[y * cols + x] = 1; }
      // What stands over the lake lies in it upside down, in long steps that waver and thin out toward you
      if (c.mat === "lake" && d < S.glass) {
        const ys = W - 4 - Math.floor(d * 1.5), xs = Math.max(0, Math.min(cols - 1, x + Math.round(Math.sin(y * 0.55) * 1.4 + Math.sin(y * 0.21)))), j = ((ys - y0) * cols + xs) * 4;
        if (ys >= y0) w = mix(w, [out.wash[j], out.wash[j + 1], out.wash[j + 2]], 0.58 * (1 - d / S.glass) * (lit[ys * cols + xs] ? 0.12 : 1));
      }
      if (c.mat === "lake" && S.over.get((y - 1) * cols + x) && S.over.get((y - 1) * cols + x).mat !== "lake" || c.mat === "lake" && x - shore(d, S.bankEnd) < 4) w = mix(w, [16, 44, 56], x - shore(d, S.bankEnd) < 2 ? 0.42 : 0.24);
      const i = yo * cols + x, j = i * 4;
      if (S.visMi < Infinity && S.ramp) {
        const k = (1 - Math.exp((-1.2 * c.dist) / S.visMi)) * S.ramp;
        w = mix(w, S.fogW, k * 0.95);
        if (col) col = mix(col, S.fogG, k * 0.9);
        if (k > 0.9) c.g = " ";
        out.fade[i] = k;
      }
      out.mat[i] = c.mat === "campus" ? MAT.far : MAT[c.mat] || 0;
      if (wet) out.puddle[i] = 1;
      if (c.mat === "sky") out.sky[i] = 1;
      else if (c.mat === "drift") out.snow[i] = 1;
      out.wash[j] = Math.min(MAX[0], w[0]); out.wash[j + 1] = Math.min(MAX[1], w[1]); out.wash[j + 2] = Math.min(MAX[2], w[2]); out.wash[j + 3] = 255;
      if (col && c.g !== " ") { out.chars[i] = c.g.charCodeAt(0); out.rgb[i] = pack(col); }
    }
  }
  return out;
}

// The scene as the pond uses it, a character at a time (`wash2` and `sky2` keep every cell)
function whole(S, y0, n) {
  const H = paint(S, y0 * K, n * K), { cols } = S, m = cols * n, out = { wash2: H.wash, sky2: H.sky, wash: new Uint8ClampedArray(m * 4), chars: new Uint16Array(m), rgb: new Int32Array(m) };
  const low = (i) => (((i / cols) | 0) * K + 1) * cols + i % cols;
  for (const k of ["ice", "sky", "snow", "mat", "fade", "puddle"]) { const a = out[k] = new H[k].constructor(m); for (let i = 0; i < m; i++) a[i] = H[k][low(i)]; }
  for (let i = 0; i < m; i++) {
    const b = low(i), j = H.chars[b - cols] ? b - cols : b; out.chars[i] = H.chars[j]; out.rgb[i] = H.rgb[j];
    for (let q = 0; q < 4; q++) out.wash[i * 4 + q] = H.wash[b * 4 + q];
  }
  return out;
}

// How far the fog fades something dist miles off (0 clear, 1 gone), as the scene draws it: the far
// hills are 2 mi off
export function fogFade(o, dist = 2) {
  const q = quant(o);
  if (q.vis === 7 || !q.ramp) return 0;
  const visMi = (VIS_LO * Math.pow(VIS_HI / VIS_LO, (q.vis + 0.5) / 7)) / 5280;
  return (1 - Math.exp((-1.2 * dist) / visMi)) * (q.ramp / 10);
}

// The route for Home: the whole scene with the lake below the waterline
export function buildRoute(o) {
  const S = setup({ ...o, rows: o.rows * K }, o.waterRow * K, true), out = whole(S, 0, o.rows);
  out.snowRows = S.snowRows / K;
  // (the fog's own colours, for what the pond draws over the scene each tick)
  out.fogG = pack(S.fogG); out.fogW = pack(S.fogW);
  out.mist = S.mist; out.sunny = S.sunny; out.puddles = out.puddle.reduce((s, v) => s + v, 0);
  // (where the UT Tower stands, for the birds to keep clear of: its middle, its top and its foot, in characters)
  if (S.tx) { const mid = towerAt(S), tall = S.narrow ? 52 : 82, foot = S.hedge[mid] + stands(S); out.tower = { x: mid + 0.5, half: S.narrow ? 9 : 11, top: (foot - tall) / K, foot: foot / K }; out.knoll = S.knoll; const [a, b] = S.narrow ? MALL.narrow : MALL.wide; out.mall = { x: mid, top: S.hedge[mid] + 3, foot: S.W - 1, a, b }; }
  else { const mid = towerAt(S); out.tower = { x: mid + 0.5, half: 8, top: S.hedge[mid] / K - (S.narrow ? 19 : 32), foot: S.hedge[mid] / K }; }
  out.key = routeKey(o);
  return out;
}

// The same scene for a band with no lake: o.rows rows ending in the hills, small trees
// and grass line (no big tree, to keep clear of the page's text). A short band is cut from a taller scene, so the hills keep a few rows each
export function horizon(o) {
  const W = Math.max(1, Math.min(Math.round((o.rows - 2) / 0.33), Math.max(o.rows, 18)));
  const { chars, rgb, wash2 } = whole(setup({ ...o, rows: o.rows * K }, W * K, false), W - o.rows, o.rows);
  return { chars, rgb, wash: wash2 };
}
