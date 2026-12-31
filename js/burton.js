// Ann Arbor across the pond: a wide open sky, thick woods down to the water with pines among them, and Burton
// Tower off to one side over a few low roofs, for every light, season and weather.
// Painted by the route's rules (two cells to a character's height, flat tones) over its far side: see buildRoute
import { hs, vn, clamp01 as cl, mix } from "./flora.js?v=1254";

const A = 1.1, sm = (t) => t * t * (3 - 2 * t), st = (a, b, x) => sm(cl((x - a) / (b - a)));
const H = (s) => s.split(" ").map((c) => [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16)));
const WHITE = [255, 255, 255], MIST = [168, 178, 190], OVERCAST = [182, 191, 203];
// What each part is: the sky, the two hills, the town, the near trees (and how far off, in miles, for the fog)
const SKY = 0, FAR = 1, HILL = 2, TOWN = 3, NEAR = 4, MILES = [10, 2, 1.2, 0.7, 0.06], MAT = [1, 2, 3, 2, 3];

// Leaves by season, shade to light, a few kinds of tree to each
export const LEAF = {
  spring: [H("4f8f5e 6dab66 96c676 c4e08c"), H("5c9a62 7cb66c a4ce7c d0e694"), H("a8607f cf8aa8 ecb0c4 fbd6de")],
  summer: [H("2b6b50 3f8a55 63a95a 93c866"), H("266250 387f52 58a058 86be62"), H("357552 4c9458 72b25e a2d06c")],
  fall: [H("7e3a2a b05a2c dc8a36 f4b850"), H("8a5a28 bd8632 e2b040 f8d670"), H("6e2a30 9c3c34 cc5c40 ee8c58"), H("4d5a34 6d7840 959a50 bdbb68")],
  winter: [H("5b5460 766d76 948a8e b2a8a6"), H("534e5c 6d6670 8b8288 aaa0a0"), H("22484a 32605c 50807a 7ca69a")],
};
// The light: the sky from the top down, what the trees turn to by it (far hill, near hill, close by) and
// how much of their own colour is left, then the stone, brick and slate, and the windows
export const LIGHT = {
  morning: { sky: H("6a9fd2 97bede cdd3d6 f6d8b4 ffe2a8"), haze: H("f0d6bc")[0], air: [0.52, 0.26, 0.05], warm: 0.16, stone: H("8c8078 b8a692 dfcaa6 fae6c0"), brick: H("744238 985846 bc7658 dc9c76"), slate: H("4e5a6a 72808c"), pane: H("5c6880")[0], win: H("ffdf9c")[0], lit: 0.3, snow: H("a8b2cc dcd6dc fff0dc"), lake: H("5f9cb4")[0], streak: [H("e8c9c0")[0], H("ffe9cc")[0]] },
  day: { air: [0.46, 0.2, 0], warm: 0, stone: H("8f8478 b9aa94 dccfb2 f4ead0"), brick: H("7a4238 9a5644 b87058 d49274"), slate: H("4b5a68 6b7d8a"), pane: H("5a6a80")[0], win: H("5a6a80")[0], lit: 0, snow: H("a9bcd8 d4dfec f0f4fa"), lake: H("2a94b4")[0] },
  evening: { sky: H("22406a 46618f 8a78a4 dc8496 ffaa84 ffcd92 ffe2ae"), ramp: [H("8a6a8c 9a7290 ad7c92 c98c94"), H("454a68 50506e 625a72 836a76"), H("141f30 1f3038 35453e 5c5e46")], own: [0.14, 0.2, 0.18], stone: H("5e4c66 8e6c74 cc9c86 ffd0a0"), brick: H("4c3348 6e4450 95584f c07a5e"), slate: H("2d3350 485070"), win: H("ffcc72")[0], lit: 1, snow: H("7a749c c69cae f8cfc0"), lake: H("38466e")[0], bank: [[50, 46, 72], 0.26], streak: [H("44507c")[0], H("d86f8e")[0]] },
  night: { sky: H("081430 0f2046 1c3564 34508a 5f689c 8d7696"), ramp: [H("2b3a66 324472 3d5080 526894"), H("15234a 1b2c56 263866 384e7c"), H("081226 0e1c34 182a46 2a4260")], own: [0.06, 0.08, 0.08], stone: H("2f3454 565676 98869a d8bc9c"), brick: H("241f3c 3a2a46 58394c 7c5058"), slate: H("16203e 2a385e"), win: H("ffcc72")[0], lit: 1.25, snow: H("34497a 5c78a8 94aed4"), lake: H("0f2650")[0], streak: [H("0d1a38")[0], H("1f3258")[0]] },
};

// The top of the bank Wooper stands on, rolling, and dropping off toward the water
export const bankTop = (x, W, bankEnd) => W * (0.925 + 0.012 * Math.sin(x * 0.07) + 0.075 * st(bankEnd * 0.82, bankEnd * 1.1, x));

const BIG = [[0.02, -0.72, 0.4], [-0.42, -0.5, 0.42], [0.46, -0.54, 0.42], [-0.74, -0.1, 0.38], [0.8, -0.12, 0.38], [0.02, -0.3, 0.46], [-0.98, 0.3, 0.28], [1, 0.28, 0.3], [-0.42, 0.02, 0.4], [0.5, -0.02, 0.4], [-0.68, 0.42, 0.32], [0.74, 0.42, 0.32], [0.06, 0.26, 0.4], [-0.28, 0.54, 0.26], [0.38, 0.56, 0.26]];
const SMALL = [[0, -0.42, 0.56], [-0.5, 0.02, 0.5], [0.52, 0.04, 0.5], [0.04, 0.22, 0.56]];
// (one close by has leaves in bunches over its clumps)
const bunches = Array.from({ length: 44 }, (_, i) => { const a = hs(i, 91) * 6.28, d = Math.sqrt(hs(i, 92)) * 0.98; return [Math.cos(a) * d * 1.08, Math.sin(a) * d * 0.86 - 0.06, 0.15 + 0.09 * hs(i, 93)]; }).sort((a, b) => a[1] - b[1]);
export const crowns = (put, cols, rows) => (cx, cy, r, C, seed) => (r > 13 ? [...BIG, ...bunches] : r > 10 ? BIG : SMALL).forEach(([a, b, s], n) => {
  const x0 = cx + a * r, y0 = cy + b * r * A, rx = Math.max(1.4, s * r), ry = Math.max(2, rx * A * 0.95), rag = r > 9 ? 0.6 : 0.3;
  const inside = (x, y) => ((x - x0) / rx) ** 2 + ((y - y0) / ry) ** 2 < 1 + (vn(x * 0.55 + seed, y * 0.45 + n) - 0.5) * rag;
  for (let x = Math.max(0, Math.floor(x0 - rx * 1.2)); x <= Math.min(cols - 1, x0 + rx * 1.2); x++) for (let y = Math.min(rows - 1, Math.ceil(y0 + ry * 1.2)), low = false; y >= Math.max(0, y0 - ry * 1.2); y--) {
    const on = inside(x, y); if (on) { let l = 0.48 + 0.14 * ((x - x0) / rx) - 0.34 * ((y - y0) / ry) + 0.13 * a - (n > 14 ? 0.3 : 0.17) * b; if (!low) l -= 0.24; put(x, y, C[Math.round(cl(l) * 3)]); } low = on;
  }
});
// Burton Tower: three tall bays of stone, the clock, the belfry's long openings, a stepped crown. Gives back the
// clock's cells, and where it is
export function tower(put, { cx, b, tall, hw }, { stone, roof, win, glass, dark, lamp = put, pane }) {
  const top = b - tall, face = [];
  for (let y = top; y < b; y++) {
    const t = (y - top) / tall, ledge = (t >= 0.11 && t < 0.125) || (t >= 0.29 && t < 0.305) || (t >= 0.45 && t < 0.465), w = Math.round(hw * (t < 0.085 ? 0.62 * (t / 0.085) : t < 0.125 ? 0.72 : t < 0.29 ? 0.86 : t < 0.305 ? 1.08 : t < 0.45 ? 1 : t < 0.465 ? 1.14 : 1));
    for (let x = -w; x <= w; x++) { const e = x / Math.max(1, w); put(cx + x, y, t < 0.085 ? mix(roof[e < 0 ? 1 : 0], [90, 150, 136], 0.3) : stone[Math.min(3, (e < -0.62 ? 3 : e < 0.3 ? 2 : e < 0.72 ? 1 : 0) + (ledge ? 1 : 0))]); }
  }
  const bay = Math.max(2, Math.round(hw * 0.5)), bays = [-bay, 0, bay];
  for (const x of bays) for (let y = Math.round(top + tall * 0.15); y < top + tall * 0.275; y++) { for (let k = 0; k <= (hw > 8 ? 1 : 0); k++) if (dark) lamp(cx + x + k, y, win, 0.7); else put(cx + x + k, y, glass); }
  for (let y = Math.round(top + tall * 0.5); y < b - 6; y += 7) for (const x of bays) pane?.(cx + x, y, 4, 0.35, 0.8);
  const ry = tall * 0.056, cy = top + tall * 0.378; face.at = [cx, cy, ry];
  for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = -hw; x <= hw; x++) { const d = Math.hypot((x * A) / ry, (y - cy) / ry); if (d <= 1) { if (dark) lamp(cx + x, y, [255, 240, 184], 1); else put(cx + x, y, [255, 246, 218]); face.push([cx + x, y]); } else if (d < 1.28) put(cx + x, y, stone[0]); }
  return face;
}
// Whether a cell's under one of its hands, at a time
export function hands([cx, cy, ry], [hour, minute]) {
  const hand = (t, long) => { const a = t * 2 * Math.PI, dx = Math.sin(a), dy = -Math.cos(a); return (x, y) => { const s = x * dx + y * dy; return s > -0.6 && s < long * ry && Math.abs(x * dy - y * dx) < 0.62; }; };
  const h = hand((hour + minute / 60) / 12, 0.6), m = hand(minute / 60, 0.9);
  return (x, y) => { x = (x - cx) * A; y -= cy; return h(x, y) || m(x, y); };
}

// S: the scene as js/route.js sets it up (sizes, light, season, weather). R: what it painted, painted over here.
// Where Burton Tower stands, in cells: its middle, its foot, how tall, half its width (the birds fly round it, js/pond.js)
export const burton = (narrow, cols, W) => { const tall = Math.round((narrow ? 0.36 : 0.38) * W); return { cx: Math.round((narrow ? 0.49 : 0.827) * cols), b: Math.round(0.965 * W), tall, hw: Math.max(5, Math.round(tall * 0.088)) }; };
// Returns the clock: set(R, [hour, minute]) puts its hands in, so a minute going by needn't draw it all again
export function town(S, R, rows) {
  const { cols, W, bankEnd } = S, look = S.look, T = LIGHT[look], leaves = LEAF[S.season], q = Math.max(S.narrow ? 0.5 : 0.7, Math.min(1.25, cols / 381, W / 160));
  const px = new Float32Array(cols * W * 3), part = new Uint8Array(cols * W), lamps = new Map();
  const dark = S.night || look === "evening", grey = Math.max(0, S.cloud - 0.5) * 2, own = T.own || [1, 1, 1];
  let now = SKY;
  const put = (x, y, c, a = 1) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= cols || y >= W) return; const i = y * cols + x; for (let k = 0; k < 3; k++) px[i * 3 + k] += (c[k] - px[i * 3 + k]) * a; part[i] = now; };
  // (a light: it runs down the water too, s how strongly)
  const lamp = (x, y, c, s) => { put(x, y, c); x = Math.round(x); const g = lamps.get(x); if (dark && (!g || g[1] < s)) lamps.set(x, [c, s]); };

  /* ---------- The sky ---------- */
  const stops = T.sky || [S.C.skyT, mix(S.C.skyT, S.C.skyB, 0.62), S.C.skyB];
  for (let y = 0; y < W; y++) for (let x = 0, f = 0; x < cols; x++) {
    if (x % 4 === 0) f = vn(x * 0.012 + 3, y * 0.05); // (its edges are slow enough to ask every fourth)
    const k = (Math.floor(cl(y / W / 0.8 + (f - 0.5) * 0.03) * 24) / 24) * (stops.length - 1), n = Math.min(stops.length - 2, Math.floor(k));
    let c = mix(stops[n], stops[n + 1], k - n);
    if (grey) c = S.night ? mix(c, [44, 56, 88], grey * 0.4) : mix(mix(c, OVERCAST, 0.2 + 0.4 * grey), WHITE, 0.12);
    put(x, y, c);
  }
  // Long flat clouds, lit along the underside by the low sun
  const streak = (u, v, len, thick, c, lit, seed) => {
    const x0 = u * cols, y0 = v * W, L = len * cols, D = thick * W;
    for (let y = Math.floor(y0 - D); y <= y0 + D; y++) for (let x = Math.floor(x0 - L); x <= x0 + L; x++) {
      const e = (x - x0) / L, slip = y >> 1, n = (vn(x * 0.05 + seed, slip * 0.6) - 0.5) * 0.7 + (hs(slip, seed) - 0.5) * 0.34, hh = D * (1 - e * e) * (0.55 + 0.45 * vn(x * 0.035 + seed * 2, 4));
      if (Math.abs(e) + n * 0.5 < 0.95 && Math.abs(y - y0) < hh) put(x, y, (y - y0) / hh > 0.25 ? lit : c);
    }
  };
  if (T.streak && S.cloud <= 0.6) {
    const [c, lit] = T.streak;
    [[0.24, 0.15, 0.3, 0.018], [0.76, 0.1, 0.3, 0.02], [0.92, 0.24, 0.2, 0.018]].forEach(([u, v, l, t], i) => streak(u, v, l, t, c, lit, i * 7 + 3));
    if (look === "evening") [[0.3, 0.36, 0.24, 0.013], [0.86, 0.4, 0.2, 0.012], [0.55, 0.33, 0.14, 0.009]].forEach(([u, v, l, t], i) => streak(u, v, l, t, [212, 112, 142], [255, 164, 140], i * 5 + 40));
  }

  /* ---------- Trees ---------- */
  const white = S.D ? Math.min(1, S.D < 1 ? 0.25 + S.D * 0.35 : 0.72 + S.D * 0.05) : 0, snowy = (c, k) => (white && k > 0 ? mix(c, T.snow[k - 1], white * [0, 0.4, 0.85, 1][k]) : c);
  // A kind of tree's four tones, by which row of the view it's in and the light
  const tones = (set, row) => set.map((c, k) => {
    if (T.ramp) c = mix(T.ramp[row][k], c, own[row]);
    else c = mix(mix(c, [255, 214, 150], T.warm), T.haze || S.C.haze, T.air[row]);
    return snowy(c, k);
  });
  const kinds = [0, 1, 2].map((row) => leaves.map((set) => tones(set, row)));
  const kind = (row, seed) => { const K = kinds[row], h = hs(seed, 71); return K[S.season === "fall" ? Math.floor(h * K.length) : h < 0.44 ? 0 : h < 0.8 ? 1 : 2]; };
  const crown = crowns(put, cols, W);
  // A hill of them, rows stepping down it and going darker
  const grove = (crest, row, r, tall, seed) => {
    const gap = r * 1.2, many = Math.ceil((tall * W) / gap), K = kinds[row], deep = (T.ramp ? mix(T.ramp[row][0], [20, 24, 50], 0.25) : mix(K[0][0], [40, 70, 80], 0.2)), fill = mix(K[0][1], deep, 0.4);
    for (let x = 0; x < cols; x++) for (let y = Math.ceil(crest(x / cols) * W); y < W; y++) put(x, y, fill);
    for (let k = 0; k < many; k++) for (let i = 0, n = Math.round((cols * 1.02) / (r * 1.45)); i <= n; i++) {
      const u = ((i + (hs(i, seed + k) - 0.5) * 0.8) / n) * 1.02, y = crest(u) * W + k * gap + (hs(i, seed + k + 9) - 0.5) * gap * 0.5, s = i + k * 40 + seed;
      if (y < W + r) crown(u * cols, y, r * (0.75 + 0.5 * hs(i, seed + k + 4)), kind(row, s).map((c) => mix(c, deep, (k / Math.max(1, many - 1)) * 0.5)), s);
    }
  };
  const shrubs = (x0, x1, v, r, seed, gap = 5.4) => { const n = Math.max(1, Math.round(((x1 - x0) * cols) / (gap * q))); for (let i = 0; i < n; i++) crown((x0 + ((x1 - x0) * (i + hs(i, seed))) / n) * cols, v * W + 1, r * q * (0.6 + 0.8 * hs(i, seed + 3)), kind(2, seed + i), seed + i); };
  const hump = (u, a, w, h) => h * Math.exp(-(((u - a) / w) ** 2));
  const crest1 = (u) => 0.735 - hump(u, 0.2, 0.2, 0.05) - hump(u, 0.92, 0.2, 0.07) + 0.006 * Math.sin(u * 27), crest2 = (u) => 0.79 - hump(u, 0.62, 0.19, 0.055) - hump(u, 1.02, 0.12, 0.05) - hump(u, 0.3, 0.1, 0.03) + 0.005 * Math.sin(u * 31);
  const r1 = 5 * Math.max(0.75, q), r2 = 6 * Math.max(0.75, q);
  now = FAR; grove(crest1, 0, r1, 0.09, 3);
  now = HILL; grove(crest2, 1, r2, 0.2, 21);
  // White pines standing up out of the woods, green all year: tiers of branches, ragged and drooping, narrow at the top
  const pine = (cx, b, tall, seed) => {
    const C = pines[hs(seed, 5) > 0.5 ? 0 : 1], top = b - tall;
    for (let y = Math.floor(top); y <= b; y++) {
      const t = (y - top) / tall, tier = (t * (5 + tall / 9)) % 1, w = tall * 0.23 * Math.pow(t, 0.85) * (0.5 + 0.62 * tier) + 0.4;
      for (let x = Math.ceil(cx - w); x <= cx + w; x++) { const e = (x - cx) / Math.max(1, w); if (Math.abs(e) > 0.6 && hs(x + seed, y) < 0.3) continue; put(x, y, C[Math.round(cl(0.62 - e * 0.34 - tier * 0.62 + 0.1) * 3)]); }
    }
  };
  const spire = H("1f4440 2d5c50 47795c 78a072"), pines = [0, 0.2].map((k) => tones(spire, 1).map((c) => mix(c, T.ramp ? T.ramp[1][0] : spire[0], k)));
  for (let i = 0, n = Math.round(cols / 9.5); i < n; i++) { if (hs(i, 301) < 0.34) continue; const u = (i + 0.2 + 0.6 * hs(i, 303)) / n, t = (0.085 + 0.085 * hs(i, 305)) * W; pine(u * cols, (0.9 + 0.05 * hs(i, 307)) * W, t, i); }
  /* ---------- The town ---------- */
  now = TOWN;
  const { stone, brick, slate } = T, roof = slate.map((c, k) => (white ? mix(c, T.snow[k + 1], white * 0.9) : c));
  // (windows: lit by night, some still on in the morning, dark glass by day)
  const pane = (x, y, tall, s, chance = 1) => { const on = T.lit && hs(x + 5, y) < T.lit * 0.8 * chance; for (let k = 0; k < tall; k++) if (on) lamp(x, y + k, T.win, s); else if (T.pane || k === 0 && chance === 1) put(x, y + k, T.pane || mix(stone[0], T.win, 0.4)); };
  // Houses and low halls along the river road
  const halls = (u0, u1, base, size, seed) => {
    const walls = [mix(stone[1], brick[1], 0.3), brick[1], mix(stone[0], slate[1], 0.4)];
    for (let x = u0 * cols, i = 0; x < u1 * cols; i++) {
      const w = Math.round((9 + hs(i, seed) * 14) * size), h = Math.round((8 + hs(i, seed + 2) * 13) * size), b = Math.round(base * W), peak = hs(i, seed + 4) > 0.45, c = walls[Math.floor(hs(i, seed + 5) * 3)], xx = Math.round(x);
      for (let y = 0; y < h; y++) for (let k = 0; k < w; k++) put(xx + k, b - y, mix(c, k > w * 0.72 ? [20, 20, 40] : [255, 240, 210], k > w * 0.72 ? 0.22 : 0.05));
      const rh = peak ? Math.round(w * 0.32) : 2; for (let y = 0; y < rh; y++) for (let k = peak ? y : -1; k < w - (peak ? y : -1); k++) put(xx + k, b - h - y, roof[k > w * 0.6 ? 0 : 1]);
      for (let y = 3; y < h - 1; y += 4) for (let k = 2; k < w - 2; k += 3) pane(xx + k, b - y - 1, 2, 0.35, 0.7);
      x += w * (0.86 + hs(i, seed + 8) * 0.3);
    }
  };
  if (S.narrow) halls(0.36, 0.9, 0.955, 0.6 * q, 14); else halls(0.755, 0.95, 0.955, 0.8 * q, 14);
  const face = tower(put, burton(S.narrow, cols, W), { stone, roof, win: T.win, glass: T.pane, dark, lamp, pane });

  /* ---------- The near bank: trees along the water, the footbridge, the big tree by the signpost ---------- */
  now = NEAR;
  shrubs(0, bankEnd / cols * 0.96, 0.932, 3.4, 121, 11);
  if (!S.narrow) shrubs(0.775, 0.93, 0.945, 5, 81, 3.4);
  shrubs(0.34, 1.02, 0.985, 4.8, 4, 4.4);
  { const cx = 0.975 * cols, r = Math.max(9, 0.058 * cols), cy = W - r * A * 1.5, w0 = r * 0.13, bark = T.ramp ? [T.ramp[2][0], mix(T.ramp[2][1], [92, 60, 66], 0.4), mix(T.ramp[2][2], [120, 84, 80], 0.5)] : H("4a3630 6e503e 94704e");
    for (let y = Math.round(cy); y < W; y++) { const k = (y - cy) / (W - cy), hw = w0 * (0.7 + 0.4 * k + 1.3 * Math.pow(Math.max(0, k - 0.8) / 0.2, 2)); for (let x = Math.ceil(cx - hw); x <= cx + hw; x++) put(x, y, bark[x - cx > hw * 0.2 ? 2 : x - cx > -hw * 0.5 ? 1 : 0]); }
    crown(cx, cy, r, kind(2, 1), 17); }

  /* ---------- The weather over it, then the lake it all lies in ---------- */
  const fog = MILES.map((d) => (S.visMi < Infinity && S.ramp ? (1 - Math.exp((-1.2 * d) / S.visMi)) * S.ramp : 0));
  const weather = (c, p) => {
    if (p !== SKY) {
      if (grey) { const l = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; c = mix(mix(c, [l, l, l], grey * 0.25), [0, 0, 0], 0.06 * grey); }
      if (S.mist) c = mix(c, MIST, S.night ? S.mist * 0.4 : S.mist);
      if (S.sunny && !dark) { const l = (c[0] + c[1] + c[2]) / 3; c = [9, 5, -2].map((w, k) => l + (c[k] - l) * (1 + 0.16 * S.sunny) + w * S.sunny); }
    }
    return fog[p] ? mix(c, S.fogW, fog[p] * 0.95) : c;
  };
  const w2 = R.wash2, all = rows * cols, seen = (x, y) => !(bankSees(S, x, y));
  for (let i = 0; i < cols * W; i++) { const c = weather([px[i * 3], px[i * 3 + 1], px[i * 3 + 2]], part[i]); px[i * 3] = c[0]; px[i * 3 + 1] = c[1]; px[i * 3 + 2] = c[2]; }
  for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
    const j = i * 4, half = y & 1 ? (y >> 1) * cols + x : -1; let c = null;
    if (y < W && seen(x, y)) {
      c = [px[i * 3], px[i * 3 + 1], px[i * 3 + 2]]; R.sky2[i] = part[i] === SKY ? 1 : 0;
      if (half >= 0) { R.chars[half] = 0; R.mat[half] = MAT[part[i]]; R.sky[half] = R.sky2[i]; R.fade[half] = fog[part[i]]; }
    } else if (y >= W && R.lake2[i]) {
      const d = y - W, full = d / (rows - W), xs = Math.max(0, Math.min(cols - 1, Math.round(x + Math.sin(y * 0.9 + vn(x * 0.03, y * 0.2) * 5) * (0.6 + full * 3.2)))), ys = Math.max(0, Math.round(W - 1 - d * 2 - (vn(x * 0.05, y * 0.6) - 0.5) * full * 8)), k = (ys * cols + xs) * 3;
      c = mix([px[k], px[k + 1], px[k + 2]], T.lake, (dark ? 0.28 : 0.4) + full * 0.3).map((v) => v * 0.93);
      if (vn(x * 0.024 + 4, (y >> 1) * 0.8) > 0.74) c = mix(c, look === "day" ? S.C.skyB : stops[stops.length - 2], 0.3 * (1 - full * 0.5));
      if (d < 2) c = mix(c, [18, 40, 52], 0.4);
      for (let a = -1; a <= 1; a++) { const g = lamps.get(x + a); if (!g) continue; const reach = (0.25 + g[1] * 0.75) * (rows - W); if (d < reach && hs(x + a, y >> 1) > 0.36 + 0.3 * full) c = mix(c, g[0], (a ? 0.16 : 0.5) * (0.5 + g[1] * 0.6) * (1 - d / reach) * (1 - fog[TOWN])); }
      if (S.mist) c = mix(c, MIST, S.mist * 0.5);
    } else if (T.bank && y < rows) c = mix([w2[j], w2[j + 1], w2[j + 2]], ...T.bank);
    if (!c) continue;
    w2[j] = Math.min(242, c[0]); w2[j + 1] = Math.min(246, c[1]); w2[j + 2] = Math.min(251, c[2]); w2[j + 3] = 255;
    if (half >= 0 && i < all) for (let k = 0; k < 4; k++) R.wash[half * 4 + k] = w2[j + k];
  }
  const dial = weather(dark ? [255, 240, 184] : [255, 246, 218], TOWN), ink = weather([40, 46, 66], TOWN);
  return (R, time) => {
    const under = hands(face.at, time);
    for (const [x, y] of face) {
      const c = under(x, y) ? ink : dial;
      for (let k = 0; k < 3; k++) { R.wash2[(y * cols + x) * 4 + k] = c[k]; if (y & 1) R.wash[((y >> 1) * cols + x) * 4 + k] = c[k]; }
    }
  };
}
// How high the snow's drifted up on the bank at a column: rolling, and gone by its ends
export const driftAt = (S, x) => (S.snowRows ? Math.round(S.snowRows * (0.78 + 0.3 * vn(x * 0.06, 6)) * st(S.bankEnd, S.bankEnd * 0.62, x)) : 0);
// Whether the near bank is what's seen at a cell above the waterline (or the snow drifted up on it)
export const bankSees = (S, x, y) => x < S.bankEnd * 1.1 && (y >= bankTop(x, S.W, S.bankEnd) || y >= S.W - driftAt(S, x));
