// What grows round the pond, drawn by the mountains' rules (js/vale.js): each shape whole and
// outlined, in a few stepped tones from its shade to its lit side, with little marked inside.
// plant() works out the cells each thing covers, back to front, before js/route.js lights them
export const hs = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const sm = (t) => t * t * (3 - 2 * t);
export const vn = (x, y) => {
  const xi = Math.floor(x), yi = Math.floor(y), xf = sm(x - xi), yf = sm(y - yi);
  const a = hs(xi, yi), b = hs(xi + 1, yi), c = hs(xi, yi + 1), d = hs(xi + 1, yi + 1);
  return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
};
export const clamp01 = (t) => (t < 0 ? 0 : t > 1 ? 1 : t);
export const mix = (a, b, t) => { t = clamp01(t); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };

// (cells are two to a character's height, as in the skies and the mountains: a cell's width over its height)
const A = 1.1, INK = [10, 26, 26];
// Leaves from shade to full light
const GREEN = [[20, 66, 56], [34, 94, 64], [60, 128, 70], [106, 166, 76], [162, 208, 96]];
const FRESH = [[48, 98, 62], [76, 134, 72], [114, 170, 84], [158, 202, 104], [202, 228, 142]];
const BLOOM = [[150, 86, 120], [194, 118, 152], [228, 152, 182], [247, 188, 208], [255, 222, 232]];
const RUST = [[108, 48, 32], [156, 72, 34], [204, 104, 40], [234, 146, 56], [250, 190, 96]];
const RED = [[94, 34, 36], [140, 46, 38], [186, 66, 44], [218, 100, 60], [242, 148, 92]];
const GOLD = [[122, 80, 32], [166, 112, 38], [210, 152, 50], [238, 190, 76], [252, 220, 124]];
const FIR = [[20, 46, 56], [32, 68, 76], [54, 96, 102], [90, 136, 136], [136, 176, 170]];
// (Austin's: live oaks, dark and dusty and green all year, the odd redbud in spring, and in fall only the
// cedar elms and red oaks turn. In winter they, and the pecans, are bare twigs among the oaks)
const LIVE = [[34, 56, 38], [52, 78, 46], [78, 106, 56], [112, 138, 72], [156, 174, 102]];
const REDBUD = [[122, 48, 92], [160, 70, 118], [196, 98, 148], [222, 136, 178], [242, 182, 208]];
const TWIG = [[84, 70, 62], [108, 92, 80], [134, 116, 100], [160, 142, 122], [188, 172, 150]];
const LEAVES = { spring: [FRESH, BLOOM, FRESH, BLOOM], summer: [GREEN], fall: [RUST, GOLD, RED, RUST], winter: [FIR], txspring: [LIVE, FRESH, LIVE, REDBUD, FRESH], txsummer: [LIVE], txfall: [LIVE, LIVE, GOLD, LIVE, RED], txwinter: [LIVE, LIVE, TWIG, LIVE] };
const BARK = [[58, 40, 36], [88, 62, 48], [124, 90, 64], [166, 126, 88]];
// A crown is a pile of clumps, the back ones first: across, down and how big, in crown widths
const BIG = [
  [0.02, -0.72, 0.4], [-0.42, -0.5, 0.42], [0.46, -0.54, 0.42], [-0.74, -0.1, 0.38], [0.8, -0.12, 0.38],
  [0.02, -0.3, 0.46], [-0.98, 0.3, 0.28], [1, 0.28, 0.3], [-0.42, 0.02, 0.4], [0.5, -0.02, 0.4],
  [-0.68, 0.42, 0.32], [0.74, 0.42, 0.32], [0.06, 0.26, 0.4], [-0.28, 0.54, 0.26], [0.38, 0.56, 0.26],
];
const SMALL = [[0, -0.42, 0.56], [-0.5, 0.02, 0.5], [0.52, 0.04, 0.5], [0.04, 0.22, 0.56]];

export function plant(S, shoreX) {
  const { cols, rows, W, C } = S, over = new Map(), shade = new Float32Array(cols * Math.max(rows, W + 1));
  const winter = !!S.s.pine, broad = S.s.leaves ? 1.24 : 1, sets = S.s.leaves ? LEAVES[S.s.leaves] : winter ? LEAVES.winter : S.s.blossom ? LEAVES.spring : S.s.leafGlyph ? LEAVES.fall : LEAVES.summer;
  const water = (x, y) => S.lake && y >= W && x > shoreX(y - W, S.bankEnd);
  const set = (x, y, mat, bg, g = " ", col = null, dist = 0.02, lit = 0) => {
    if (x < 0 || y < 0 || x >= cols || y >= Math.max(rows, W)) return;
    over.set(y * cols + x, { mat, bg, g, col, dist, lit });
  };
  const dim = (x, y, a) => { if (x >= 0 && x < cols && y >= 0 && y < Math.max(rows, W) && !water(x, y)) shade[y * cols + x] = Math.max(shade[y * cols + x], a); };
  // (the shadow lying round its foot, away from the light)
  const foot = (x, y, half, deep = 1) => { for (let k = 0; k < deep * 2; k++) for (let q = Math.floor(-half * 1.4 + k); q <= half * 0.8 - k; q++) dim(Math.round(x) + q, y + k, k < 2 ? 0.4 : 0.3); };
  const far = (rank) => [0.52, 0.2, 0][rank], away = (rank) => [0.9, 0.6, 0.25][rank];

  const crown = (cx, cy, R, rank, seed) => {
    const list = rank === 2 && R > 9 ? BIG : SMALL;
    list.forEach(([a, b, r], n) => {
      const x0 = cx + a * R * broad, y0 = cy + b * R * A, rx = Math.max(1.4, r * R * broad), ry = Math.max(2, r * R * A * 0.95), tones = S.s.leaves && R > 9 ? LIVE : sets[Math.floor(hs(S.s.leaves ? seed : seed + n * 3, 9) * sets.length)];
      const inside = (x, y) => ((x - x0) / rx) ** 2 + ((y - y0) / ry) ** 2 < 1 + (vn(x * 0.55 + seed, y * 0.45 + n) - 0.5) * (R > 9 ? 0.6 : 0.3);
      for (let y = Math.floor(y0 - ry * 1.2); y <= y0 + ry * 1.2; y++) for (let x = Math.floor(x0 - rx * 1.2); x <= x0 + rx * 1.2; x++) {
        if (!inside(x, y)) continue;
        const l = !inside(x - 1, y), q = !inside(x + 1, y), up = !inside(x, y - 1), low = !inside(x, y + 1);
        let lit = 0.48 + 0.3 * ((x - x0) / rx) * 0.45 - 0.34 * ((y - y0) / ry) + 0.13 * a - 0.17 * b;
        if (low) lit -= 0.24;
        const k = Math.round(clamp01(lit) * 4), bg = mix(tones[k], C.haze, far(rank)), h = hs(x, y);
        set(x, y, "tree", bg, l ? "(" : q ? ")" : rank && h > 0.985 && k > 2 ? "*" : " ", mix(bg, INK, l || q ? 0.32 : 0.2), away(rank), k / 4);
      }
    });
  };
  const oak = (cx, base, R, rank, seed) => {
    const cy = base - R * A * (rank === 2 ? 1.35 : 1.15), half = R > 9 ? 1 : R > 5.5 ? 0.6 : 0.2;
    foot(cx, base, R * 0.8, rank === 2 ? 2 : 1);
    for (let y = Math.round(cy); y < base; y++) for (let x = Math.round(cx - half); x <= Math.round(cx + half); x++) { const w = mix(BARK[x < cx ? 0 : 2], C.haze, far(rank)); set(x, y, "trunk", w, " ", null, away(rank)); }
    crown(Math.round(cx), cy, R, rank, seed);
  };
  // (tiers, each flaring out then stepping in)
  const pine = (cx, base, h, rank, seed) => {
    const x0 = Math.round(cx), y0 = Math.round(base - h), half = (h * (0.24 + hs(seed, 3) * 0.06)) / A, tiers = Math.max(3, Math.min(7, Math.round(h / 7.6)));
    const width = (y) => { const k = (y - y0) / h, f = k * tiers; return Math.max(0.6, half * (0.1 + 0.9 * k) * (0.5 + 0.5 * (f - Math.floor(f)))); };
    const inside = (x, y) => y >= y0 && y < base - Math.round(hs(x >> 1, seed) * 3) && Math.abs(x - x0) < width(y);
    foot(x0, base, half * 0.9, rank === 2 ? 2 : 1);
    for (let y = base - 4; y < base + (h > 48 ? 1 : 0); y++) for (let x = x0 - (h > 48 ? 1 : 0); x <= x0 + (h > 48 ? 1 : 0); x++) { const w = mix(BARK[x < x0 ? 0 : 1], C.haze, far(rank)); set(x, y, "trunk", w, " ", null, away(rank)); }
    for (let y = y0; y < base; y++) for (let x = Math.floor(x0 - half); x <= x0 + half; x++) {
      if (!inside(x, y)) continue;
      const f = ((y - y0) / h) * tiers, k = Math.round(clamp01(0.46 + ((x - x0) / Math.max(1, width(y))) * 0.36 + 0.5 * (0.5 - (f - Math.floor(f)))) * 4), bg = mix((winter ? FIR : S.s.leafGlyph ? FIR : GREEN)[k], C.haze, far(rank));
      const l = !inside(x - 1, y), q = !inside(x + 1, y);
      set(x, y, "tree", bg, l ? "/" : q ? "\\" : " ", mix(bg, INK, 0.3), away(rank), k / 4);
    }
  };
  const bush = (cx, base, rx, rank, seed) => {
    const ry = Math.max(3, rx * A * 1.05), tones = sets[Math.floor(hs(seed, 5) * sets.length)];
    const inside = (x, y) => y < base && ((x - cx) / (rx * (1 + (hs(y >> 1, seed) - 0.5) * 0.14))) ** 2 + ((y - base + ry * 0.25) / ry) ** 2 < 1;
    foot(cx, base, rx);
    for (let y = Math.floor(base - ry * 1.3); y < base; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
      if (!inside(x, y)) continue;
      const k = Math.round(clamp01(0.12 + ((base - y) / ry) * 0.5 + ((x - cx) / rx) * 0.24) * 4), bg = mix(tones[k], C.haze, far(rank)), l = !inside(x - 1, y), q = !inside(x + 1, y);
      set(x, y, "tree", bg, l ? "(" : q ? ")" : " ", mix(bg, INK, 0.3), away(rank), k / 4);
    }
  };
  // A tuft of taller grass, fanning out from its foot
  const blade = [mix(C.tall, INK, 0.45), mix(C.near, C.tall, 0.35)];
  const tuft = (x0, base, n) => {
    // (blades of all lengths, the long ones in the middle, so it's a clump and not a fan)
    for (let a = -n; a <= n; a++) for (let j = 0, h = 2 * (n + 1.4) * (1 - (Math.abs(a) / (n + 1)) ** 1.6) * (0.65 + 0.5 * hs(a + x0, base)); j < h; j++) {
      const x = Math.round(x0 + a * (0.85 + 0.35 * (j / n / 2) ** 2)), y = base - j; if (water(x, y)) continue;
      const c = mix(blade[0], blade[1], (Math.round(clamp01(j / h + (a & 1) * 0.2) * 3) / 3) * 0.85); set(x, y, "tall", c, !a && j + 2 > h ? "'" : " ", mix(c, INK, 0.38));
    }
  };
  const stone = (cx, base, rx) => {
    const ry = Math.max(2, rx * 0.75 * A);
    for (let y = Math.floor(base - ry); y <= base; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      if (((x - cx) / rx) ** 2 + ((y - base) / ry) ** 2 > 1) continue;
      const w = mix([72, 78, 90], [206, 200, 186], Math.round(clamp01(0.2 + ((base - y) / ry) * 0.6 + ((x - cx) / rx) * 0.25) * 3) / 3);
      set(x, y, "stone", w, " ", null, 0.02, y - 1.5 < base - ry ? 1 : 0);
    }
  };
  // Reeds standing in the edge of the water, a few of them in seed
  const reeds = (x0, base, n, tall, seed) => {
    for (let i = 0; i < n; i++) {
      const h = Math.round(tall * 2 * (0.55 + 0.45 * hs(seed, i))), lean = (hs(i, seed) - 0.5) * 0.5, x1 = x0 + (i - n / 2) * 1.5, cat = hs(seed + i, 4) > 0.62;
      for (let j = 0; j < h; j++) {
        const f = j / h, x = Math.round(x1 + lean * f * f * h * 0.25), head = cat && f > 0.68 && f < 0.92, c = head ? BARK[2] : mix(blade[0], blade[1], Math.round(f * 3) / 3);
        set(x, base - j, "tall", c);
      }
    }
  };

  // The woods: along the middle hills in haze, then along the top of the field, in stands
  const stand = (u, k) => vn(u * 8 + k, 3 + k), campus = (u) => S.lake && Math.abs(u - (S.narrow ? 0.63 : 0.74)) < (S.narrow ? 0.12 : 0.13);
  const kind = (seed) => !S.s.leaves && (winter || hs(seed, 41) > 0.72), wide = Math.max(0.6, cols / 256);
  for (let i = -1, n = Math.round(cols / 4.2); i <= n; i++) {
    const x = (i / n) * cols + (hs(i, 1) - 0.5) * 3, u = x / cols, s = stand(u, 0); if (s < 0.4) continue;
    const q = Math.max(0, Math.min(cols - 1, Math.round(x))), base = S.hedge[q] + 4, R = (2 + hs(i, 2) * 1.6 + s * 2) * Math.min(1.3, wide) * (campus(u) ? 0.7 : 1);
    if (kind(i)) pine(x, base, R * 4, 0, i); else oak(x, base, R, 0, i);
  }
  for (let i = 0, n = Math.round(cols / 8); i <= n; i++) {
    const x = (i / n) * cols + (hs(i, 11) - 0.5) * 5, u = x / cols, s = stand(u, 7); if (s < (S.narrow ? 0.28 : 0.42)) continue;
    const q = Math.max(0, Math.min(cols - 1, Math.round(x))), base = Math.round((S.nearV[q] * W) / 0.6) + 2 + Math.round(hs(i, 12) * 3), R = (3.4 + hs(i, 13) * 2.4 + s * 2.6) * Math.min(1.35, wide) * (campus(u) ? 0.55 : 1);
    if (kind(i + 300)) pine(x, base, R * 4.2, 1, i + 300); else oak(x, base, R, 1, i + 300);
  }
  for (let i = 0, n = Math.round(cols / 7); i <= n; i++) {
    const x = (i / n) * cols + (hs(i, 21) - 0.5) * 6, q = Math.max(0, Math.min(cols - 1, Math.round(x))); if (hs(i, 22) < 0.3) continue;
    bush(x, Math.round((S.nearV[q] * W) / 0.6) + 4 + Math.round(hs(i, 23) * 4), (2 + hs(i, 24) * 2.6) * Math.min(1.3, wide), 1, i + 70);
  }
  for (const [u, v, r] of S.small) { const R = r * cols * 1.1, base = Math.min(W - 4, Math.round(((v + r * S.ASP + 0.012) * W) / 0.6)); if (winter) pine(u * cols, base, R * 3.8, 2, Math.floor(u * 90)); else oak(u * cols, base, R, 2, Math.floor(u * 90)); }
  if (!S.lake) return { over, shade };

  // The far shore: bushes, reeds and stones along the waterline
  const end = S.bankEnd;
  for (let i = 0, n = Math.round((cols - end) / 13); i <= n; i++) {
    const x = end + 6 + ((cols - end - 6) * (i + hs(i, 31) * 0.7)) / n, k = hs(i, 32);
    if (k < 0.3) bush(x, W, (2.4 + hs(i, 33) * 2.4) * Math.min(1.3, wide), 2, i + 140);
    else if (k < 0.55) tuft(x, W - 1, 2 + Math.round(hs(i, 33) * 2)); else if (k < 0.8) stone(x, W, 1.8 + hs(i, 33) * 2.4);
  }
  // The big tree: rooted in the shore, forking into its crown
  const T = S.tree, tx = Math.round(T.u * cols), R = T.crown * cols * 1.16, cy = (T.trunkTop * W) / 0.6 - R * A * 0.12;
  if (winter) pine(T.pineU * cols, W, ((0.6 - T.pineTop) * W) / 0.6, 2, 4);
  else {
    const top = Math.round(cy - R * A * 0.2), h = W - top, w0 = Math.max(1.6, R * 0.13);
    const mid = (y) => tx + Math.sin(((y - top) / h) * 2.4) * w0 * 0.5, half = (y) => { const k = (y - top) / h; return w0 * (0.62 + 0.4 * k + 1.5 * Math.pow(Math.max(0, k - 0.8) / 0.2, 2)); };
    foot(tx, W - 1, R * 0.8);
    for (let y = top; y < W; y++) for (let x = Math.floor(mid(y) - half(y)); x <= mid(y) + half(y); x++) {
      const k = (x - mid(y)) / half(y), grain = vn(x * 0.9 + 3, y * 0.09); if (Math.abs(k) > 1) continue;
      const w = BARK[Math.max(0, (k > 0.45 ? 3 : k > -0.1 ? 2 : k > -0.6 ? 1 : 0) - (grain > 0.68 ? 1 : 0))];
      set(x, y, "trunk", w, k < -0.8 ? "(" : k > 0.8 ? ")" : " ", mix(w, INK, 0.42), 0.25);
    }
    const limb = (dir, from, long, rise) => { for (let i = 0; i < long; i++) { const x = Math.round(tx + dir * (w0 * 0.6 + i)), y = Math.round(from - (i / long) ** 1.3 * rise); for (let q = 0; q < 4; q++) set(x, y + q, "trunk", BARK[q > 1 ? 0 : dir > 0 ? 3 : 1], " ", null, 0.25); } };
    crown(tx, cy, R, 2, 17);
    limb(-1, cy + R * A * 1.02, R * 0.42, R * A * 0.34); limb(1, cy + R * A * 1.08, R * 0.46, R * A * 0.36);
    for (const [a, b, r] of [[-0.44, 0.62, 0.24], [0.5, 0.66, 0.24]]) { const x = tx + a * R; bush(x, Math.round(cy + (b + r) * R * A), r * R, 2, Math.floor(x)); }
  }
  tuft(tx - R * 0.42, W - 1, 3); tuft(tx + R * 0.36, W - 1, 4);

  // The near bank: tufts, stones and reeds down the water's edge, thicker toward you
  const deep = Math.max(1, rows - W);
  for (let i = 0, n = Math.round(deep * 0.55); i < n; i++) {
    const d = Math.floor(hs(i, 51) * deep), sx = shoreX(d, end), t = d / deep, k = hs(i, 52);
    if (sx < 3) continue;
    if (k < 0.42) stone(sx + 1 - hs(i, 53) * 3, W + d, 1.6 + (1 + t * 2.6) * hs(i, 54) * 1.6);
    else tuft(sx - 3 - hs(i, 53) * 5, W + d, 2 + Math.round(t * 3 + hs(i, 54)));
  }
  for (let i = 0; i < Math.round(deep * end / 520); i++) { const d = hs(i, 61) * deep, x = hs(i, 62) * shoreX(d, end); if (x > 4) tuft(x, Math.round(W + d), 2 + Math.round((d / deep) * 3)); }
  reeds(end - 2, W + 1, 5, 9, 3); reeds(end + 6, W, 4, 7, 8); reeds(S.reed || cols - 8, W + 1, 5, 9, 5); reeds(cols * 0.6, W, 4, 5, 12); reeds(cols * 0.47, W, 3, 5, 14);
  return { over, shade };
}
