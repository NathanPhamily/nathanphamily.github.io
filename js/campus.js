// Central campus, across the pond while the site's at home: what js/austin-land.js is to the Forty Acres. Drawn from
// photos of the real ones: the Law Quad, the Michigan Union, Rackham at the head of Ingalls Mall with Cooley Fountain
// in front, and Hill Auditorium by Burton Tower, under the trees that grow there. Painted by js/burton.js, in its light
import { hs, vn, clamp01, mix } from "./flora.js?v=1259";
import { trees, DOME, OVAL, OPEN, GRAND, SPIRE, VASE } from "./austin-land.js";

const H = (s) => s.split(" ").map((c) => [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16)));
const { round, floor, max, min, abs } = Math;
const NEW = H("4d8a4c 6aa857 8cc468 b0da80 d6f0a4"), LEAF = H("1f5a40 2f7348 4a9050 74b25a a2d070");
const GOLD = H("8a5a22 b88028 dea838 f2c850 fce488"), ORANGE = H("7c3420 aa4c26 d8742e f09c44 fcc878"), RED = H("5e2028 8c2e30 b84a38 da7048 f2a070"), RUST = H("5e3828 845032 ac7040 cc9458 e6bc84");
const PINK = H("9c4c74 c4709a e498b8 f6bcd0 fde0e8"), PINE = H("16403a 225448 356c54 528a62 7cae7a");
const BARK = H("40342e 5e4c40 80685a a48c78"), BIRCH = H("8c8880 b8b4aa dcd8ce f6f4ec");
// Each kind: how tall for its width, its shape, its leaves by season (none: bare), its bark, how wide it forks
const KIND = {
  maple: [2.05, DOME, { spring: NEW, summer: LEAF, fall: ORANGE }, BARK, 0.52],
  redmaple: [2.15, DOME, { spring: NEW, summer: LEAF, fall: RED }, BARK, 0.5],
  elm: [2.35, OPEN, { spring: NEW, summer: LEAF, fall: GOLD }, BARK, 0.46],
  oak: [1.8, GRAND, { spring: NEW, summer: LEAF, fall: RUST }, BARK, 0.62],
  ginkgo: [2.9, SPIRE, { spring: NEW, summer: LEAF, fall: GOLD }, BARK, 0.34],
  birch: [2.6, OVAL, { spring: NEW, summer: LEAF, fall: GOLD }, BIRCH, 0.36],
  crab: [1.55, VASE, { spring: PINK, summer: LEAF, fall: RED }, BARK, 0.66],
};
const LAWN = { spring: H("6aa04e 82b85a 9ccc68 bade80"), summer: H("4c8c48 64a650 80bc5a a2d070"), fall: H("7c8844 969c4c b2ae58 cec46c"), winter: H("74765a 8a8a68 a29e78 bab48e") };

export function campus({ S, W, cols, q, T, put, lamp, pane, dark, stone, brick, roof, white, tower, own }) {
  const N = S.narrow, season = S.season, X = (u) => round(u * cols), Y = (v) => round(v * W), Q = (n) => max(1, round(n * q));
  const haze = T.ramp ? T.ramp[0][2] : T.haze || S.C.haze, snow = T.snow;
  // A colour out of the leaves or the grass, in this light: k from 0 in the shade to 1
  const by = (c, k, row) => {
    if (!T.ramp) return mix(c, [255, 214, 150], T.warm * 0.8);
    const R = T.ramp[row], i = min(2, floor(k * 3)); return mix(mix(R[i], R[i + 1], k * 3 - i), c, min(0.6, own[row] * (S.night ? 3 : 2.4)));
  };
  const lawn = LAWN[season].map((c, k) => { c = by(c, k / 3, 1); return white ? mix(c, snow[max(0, k - 1)], white * (k ? 0.95 : 0.8)) : c; });

  /* ---------- What grows ---------- */
  const limbs = new Set();
  const set = (x, y, o) => {
    if (x < 0 || y < 0 || x >= cols || y >= W) return;
    const row = o.dist > 0.5 ? 0 : o.dist > 0.2 ? 1 : 2, wood = o.mat === "trunk";
    let c = by(o.bg, wood ? 0.16 : o.lit, row); if (wood) limbs.add(y * cols + x); else { limbs.delete(y * cols + x); if (white && o.lit > 0.45) c = mix(c, snow[o.lit > 0.7 ? 2 : 1], white * (o.lit > 0.7 ? 0.9 : 0.6)); }
    put(x, y, c);
  };
  const G = trees(set, { haze }, season), shade = by([26, 56, 44], 0, 2);
  const foot = (x, y, half) => { for (let k = 0; k < 3; k++) for (let a = round(-half + k); a <= half - k; a++) put(x + a, y + k - 1, white ? mix(snow[0], shade, 0.12) : shade, white ? 0.7 : 0.34); };
  function grow(kind, u, base, R, dim = 0, seed = 1) {
    const x = X(u); R *= N ? q * 1.7 : q; if (R > 4) foot(x, base, R * 0.8);
    if (kind === "pine") return pine(x, base, R, dim, seed);
    const [tall, shape, year, bark, spread] = KIND[kind]; G.any(x, base, R, tall, shape, year[season], dim, seed, bark, spread);
  }
  // White pine: tiers of long soft branches, ragged, green all year
  function pine(cx, b, R, dim, seed) {
    const tall = R * 3.3, top = b - tall; G.limb(cx, b - 1, cx, b - tall * 0.3, max(0.4, R * 0.1), 0.4, 0);
    for (let y = floor(top); y < b - tall * 0.09; y++) {
      const t = (y - top) / tall, tier = (t * (4 + tall / 11)) % 1, w = R * t ** 0.8 * (0.5 + 0.58 * tier) + 0.4;
      for (let x = floor(cx - w); x <= cx + w; x++) { const e = (x - cx) / max(1, w); if (abs(e) > 0.66 && hs(x + seed, y) < 0.3) continue; const k = round(clamp01(0.7 + e * 0.24 - tier * 0.62) * 4); set(x, y, { mat: "tree", bg: mix(PINE[k], haze, dim * 0.62), dist: 0.02 + dim * 0.9, lit: k / 4 }); }
    }
  }
  // (snow along the top of every bare limb)
  const settle = () => { if (white) for (const i of limbs) if (!limbs.has(i - cols) && (limbs.has(i - 1) || limbs.has(i + 1)) && hs(i % cols, floor(i / cols)) < 0.75) put(i % cols, floor(i / cols), snow[2], white * 0.85); limbs.clear(); };

  /* ---------- The ground ---------- */
  const top = (x) => W * (0.862 + 0.006 * Math.sin(x * 0.03) + 0.004 * Math.sin(x * 0.071 + 2));
  for (let x = 0; x < cols; x++) for (let y = floor(top(x)); y < W; y++) {
    const k = (y - top(x)) / (W - top(x)), n = vn(x * 0.03 + 7, y * 0.16);
    put(x, y, lawn[max(0, min(3, round(0.8 + k * 1.3 + (n - 0.5) * 1.8 - (y > W - 3 ? 1 : 0))))]);
  }

  /* ---------- The halls ---------- */
  const block = (x0, b, w, h, C, edge = 0.1) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) put(x0 + x, b - 1 - y, C[x < w * edge ? 3 : x > w * (1 - edge * 1.5) ? 1 : 2]); };
  const bar = (x0, y, w, c, h = 1) => { for (let j = 0; j < h; j++) for (let x = 0; x < w; x++) put(x0 + x, y + j, c); };
  const glass = (x, b, w, h, seed, chance = 1) => { const on = T.lit && hs(x, seed) < T.lit * 0.75 * chance; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (on) lamp(x + i, b - j, j === h - 1 ? mix(T.win, stone[2], 0.3) : T.win, 0.4); else put(x + i, b - j, T.pane || mix(T.ramp[2][1], stone[0], 0.35)); };
  // A pitched roof seen from the front, w wide at its eaves
  const pitch = (x0, y, w, h, slope) => { for (let j = 0; j < h; j++) for (let x = round(j * slope); x < w - round(j * slope); x++) put(x0 + x, y - 1 - j, j === h - 1 || white && j > h * 0.3 ? roof[1] : roof[(x >> 1) % 5 === 0 ? 1 : 0]); };
  const gable = (cx, y, half, C) => { for (let j = 0; j <= half * 1.25; j++) { const w = round(half - j / 1.25); for (let x = -w; x <= w; x++) put(cx + x, y - j, abs(x) === w ? stone[white ? 3 : 2] : C[2]); } };

  // Rackham: a long limestone front, tall bronze windows, three doors, and a low copper roof set back
  function rackham(cx, b, w, h) {
    const x0 = cx - (w >> 1), wing = round(w * 0.2), low = round(h * 0.6), mid = w - wing * 2, bays = N ? 5 : 7;
    pitch(x0 + wing + Q(3), b - h, mid - Q(6), Q(4), 1.6);
    for (const x of [x0, x0 + w - wing]) { block(x, b, wing, low, stone); bar(x - 1, b - low, wing + 2, stone[3]); for (let i = 0; i < 3; i++) glass(x + round((i + 0.5) * wing / 3 - 1), b - round(low * 0.36), 2, round(low * 0.34), i + x); }
    block(x0 + wing, b, mid, h, stone, 0.05); bar(x0 + wing - 1, b - h, mid + 2, stone[3], 2); bar(x0 + wing, b - h + 3, mid, stone[1]); bar(x0 + wing, b - round(h * 0.26), mid, stone[1]);
    for (let i = 0; i < bays; i++) { const x = x0 + wing + round((i + 0.5) * mid / bays) - 1, door = abs(i - (bays - 1) / 2) <= 1; glass(x, b - round(h * 0.32), Q(3), round(h * 0.42), i + 3); if (door) glass(x, b - 1, Q(3), round(h * 0.18), i + 20); }
    for (let j = 0; j < 3; j++) bar(x0 + wing + round(mid * 0.18) - j * 2, b + j, round(mid * 0.64) + j * 4, stone[j & 1 ? 2 : 3]);
  }
  // Hill Auditorium: red brick, and a deep limestone porch with its columns
  function hill(cx, b, w, h) {
    const x0 = cx - (w >> 1), porch = round(w * 0.62), px = cx - (porch >> 1), ph = round(h * 0.72), n = N ? 4 : 6;
    pitch(x0 + Q(4), b - h, w - Q(8), Q(3), 1.8); block(x0, b, w, h, brick, 0.06); bar(x0 - 1, b - h, w + 2, stone[3]); bar(x0 - 1, b - h + 1, w + 2, stone[1]); bar(x0, b - h + 4, w, stone[2]); bar(x0, b - 3, w, stone[1], 3);
    for (const x of [x0 + round((w - porch) * 0.25) - 1, x0 + w - round((w - porch) * 0.25) - 1]) for (const v of [0.24, 0.52]) glass(x, b - round(h * v), Q(2), round(h * 0.15), x + v);
    block(px, b, porch, ph, [stone[0], stone[1], stone[2], stone[3]], 0.03); bar(px - 1, b - ph, porch + 2, stone[3], 2);
    const ix = px + Q(3), iw = porch - Q(6), ih = round(ph * 0.72);
    for (let j = 0; j < ih; j++) for (let x = 0; x < iw; x++) put(ix + x, b - 2 - j, stone[0]);
    for (let i = 0; i <= n; i++) { const x = ix + round(i * (iw - 1) / n); if (i < n) glass(x + round(iw / n / 2) - 1, b - 3, Q(3), round(ih * 0.74), i + 7); if (i && i < n) for (let j = 0; j < ih; j++) { put(x - 1, b - 2 - j, stone[3]); put(x, b - 2 - j, stone[2]); } }
    for (let j = 0; j < 3; j++) bar(px - j, b - 1 + j, porch + j * 2, stone[j & 1 ? 2 : 3]);
  }
  // The Michigan Union: brick gables either side of its square tower, and the flag
  function union(cx, b, w, h) {
    const x0 = cx - (w >> 1), t = round(w * 0.21), th = round(h * 1.95), tx = cx - (t >> 1), g = round(w * 0.09);
    pitch(x0 - 1, b - h, w + 2, Q(7), 0.7); block(x0, b, w, h, brick, 0.05); bar(x0, b - 3, w, stone[1], 3); bar(x0, b - round(h * 0.62), w, stone[1]);
    for (const k of [0.13, 0.3, 0.7, 0.87]) gable(x0 + round(w * k), b - h, g, brick);
    for (let i = 0, n = N ? 6 : 10; i < n; i++) for (const v of [0.24, 0.7]) { const x = x0 + round((i + 0.5) * w / n) - 1; if (abs(x + 1 - cx) > t * 0.62) { glass(x, b - round(h * v), Q(2), round(h * 0.2), i + v * 9); put(x - 1, b - round(h * v) + 1, stone[2]); bar(x, b - round(h * v) + 1, Q(2) + 1, stone[2]); } }
    block(tx, b, t, th, brick, 0.16); for (const x of [tx - 1, tx + t - 1]) block(x, b, 2, th + Q(2), brick, 0);
    bar(tx - 1, b - th, t + 2, stone[3]); for (let x = 0; x < t + 2; x += 3) bar(tx - 1 + x, b - th - 2, 2, stone[2], 2);
    const o = max(3, round(t * 0.5)); block(cx - (o >> 1), b, o, round(h * 1.1), stone, 0.1); for (const v of [0.1, 0.42, 0.78]) glass(cx - (o >> 1) + 1, b - round(h * v) - 1, o - 2, round(h * 0.22), v * 11);
    for (const s of [-1, 1]) glass(cx + s * round(t * 0.24) - (s < 0 ? 1 : 0), b - round(h * 1.36), 2, round(h * 0.3), s + 30);
    const f = b - th - Q(13); for (let y = f; y < b - th; y++) put(cx, y, stone[1]); for (let j = 0; j < Q(5); j++) for (let i = 1; i <= Q(8); i++) put(cx + i, f + j + (i > Q(4) ? 1 : 0), by(j > Q(1) && j < Q(4) && i > Q(2) && i < Q(6) ? [255, 203, 5] : [20, 52, 110], 0.7, 2));
  }
  // The Law Quad: grey stone, a great pointed window between two turrets, slate roofs with dormers
  function quad(cx, b, w, h) {
    const grey = stone.map((c, k) => mix(c, roof[0], 0.24 - k * 0.04)), x0 = cx - (w >> 1), hall = round(w * 0.24), hh = round(h * 1.3);
    pitch(x0 - 1, b - h, w + 2, Q(8), 0.6); block(x0, b, w, h, grey, 0.04);
    for (let i = 0; i < 8; i++) { const x = x0 + round((i + 0.5) * w / 8); if (abs(x - cx) < hall * 0.75) continue; glass(x - 1, b - round(h * 0.2), 2, round(h * 0.24), i); glass(x - 1, b - round(h * 0.62), 2, round(h * 0.2), i + 9); gable(x, b - h, Q(3), grey); }
    block(cx - (hall >> 1), b, hall, hh, grey, 0.1); gable(cx, b - hh, (hall >> 1) - 1, grey);
    const a = round(hall * 0.22); for (let x = -a; x <= a; x++) if (x % 3) glass(cx + x, b - round(h * 0.34), 1, round(h * 0.86 - abs(x) * 1.6), 5);
    for (const s of [-1, 1]) { const t = cx + s * (hall >> 1), r = Q(2); for (let y = 0; y < hh + Q(7); y++) for (let x = -r; x <= r; x++) put(t + x, b - 1 - y, grey[x < 0 ? 3 : x > r * 0.4 ? 1 : 2]); for (let j = 0; j <= r * 3; j++) { const v = round(r - j / 3); for (let x = -v; x <= v; x++) put(t + x, b - 1 - hh - Q(7) - j, roof[white ? 1 : 0]); } }
  }

  /* ---------- Laid out, from the back ---------- */
  const back = (u) => round(top(X(u))) + Q(3), far = [];
  if (N) far.push(["pine", 0.03, 6], ["elm", 0.37, 7], ["pine", 0.61, 6], ["redmaple", 0.97, 8]);
  else far.push(["pine", 0.015, 7], ["elm", 0.055, 9], ["maple", 0.235, 9], ["pine", 0.275, 7.5], ["oak", 0.315, 9], ["pine", 0.352, 7], ["elm", 0.498, 10], ["pine", 0.522, 6.5], ["redmaple", 0.678, 9], ["pine", 0.7, 7], ["elm", 0.9, 11], ["maple", 0.965, 11]);
  far.forEach(([kind, u, R], i) => grow(kind, u, back(u) - Q(1), R, 0.42, i + 3)); settle();
  if (N) { hill(X(0.77), back(0.77) + 2, 56 * q, 34 * q); union(X(0.2), back(0.2) + 1, 60 * q, 21 * q); }
  else { quad(X(0.142), back(0.142), Q(70), Q(17)); union(X(0.427), back(0.427), Q(56), Q(20)); rackham(X(0.592), back(0.592), Q(58), Q(21)); }
  const mid = X(0.592), y0 = back(0.592) + Q(3), half = (k) => Q(12) + (Q(30) - Q(12)) * k ** 1.25;
  if (!N) for (let y = y0; y < W; y++) {
    // Ingalls Mall: mown toward Rackham in stripes, a brick walk down each side
    const k = (y - y0) / (W - 1 - y0), h = half(k), walk = 1.6 + 4 * k;
    for (let x = floor(-h - walk); x <= h + walk; x++) { const d = abs(x); put(mid + x, y, d <= h ? lawn[floor(((x + h) / (2 * h)) * 8) & 1 ? 2 : 3] : d > h + walk - 1 || d < h + 1 ? stone[2] : mix(brick[2], stone[2], white ? 0.6 : (x + y) % 3 ? 0.12 : 0.3)); }
  }
  if (!N) hill(X(0.838), back(0.838) + Q(3), Q(62), Q(30));
  const face = tower();
  if (!N) for (const [k, R] of [[0.04, 4.4], [0.24, 5.4], [0.52, 7]]) for (const s of [-1, 1]) grow(k > 0.4 ? "maple" : "elm", (mid + s * (half(k) + Q(5 + 5 * k))) / cols, round(y0 + (W - 1 - y0) * k), R, 0.22 * (1 - k), s + k * 9);
  const near = N ? [["maple", 0.08, 0.92, 7], ["crab", 0.6, 0.95, 6], ["ginkgo", 0.93, 0.95, 6]]
    : [["birch", 0.025, 0.91, 8], ["ginkgo", 0.218, 0.905, 7], ["crab", 0.268, 0.92, 8], ["redmaple", 0.335, 0.915, 10], ["crab", 0.482, 0.925, 8.5], ["ginkgo", 0.372, 0.955, 7.5], ["oak", 0.44, 0.975, 11], ["crab", 0.712, 0.965, 8], ["birch", 0.782, 0.955, 6.5], ["redmaple", 0.893, 0.95, 10]];
  near.forEach(([kind, u, v, R], i) => grow(kind, u, Y(v), R, 0.04, i + 21));
  // The old elm by the signpost
  if (!N) { const R = 25 * q, x = X(0.972); foot(x, W - 2, R * 0.8); G.any(x, W, R, 2.05, GRAND, KIND.maple[2][season], 0, 17, BARK, 0.6); }
  settle();

  /* ---------- Cooley Fountain, and the water's edge ---------- */
  if (!N) {
    const r = Q(15), b = W - Q(3), h = max(3, Q(5)), on = season !== "winter", bronze = H("2c4440 486458 70907c").map((c, k) => by(c, k / 2, 2)), spray = S.night ? [150, 196, 226] : dark ? [244, 214, 196] : [240, 250, 253];
    const wet = dark && on ? (x, y, c) => lamp(x, y, c, 0.3) : put;
    if (on) for (const s of [-1, 1]) for (const [a, reach, tall] of [[0.94, 0.56, 0.6], [0.6, 0.4, 0.95]]) for (let i = 0, py; i <= r * reach; i++) { const k = i / (r * reach), y = round(b - h - r * tall * 4 * k * (1 - k)); for (let j = min(y, py ?? y); j <= max(y, py ?? y); j++) wet(mid + s * (round(a * r) - i), j, spray); py = y; }
    // (its bronze: two sea beasts, tails up round a shell)
    for (let y = 0; y < r * 0.95; y++) { const k = y / (r * 0.95), w = r * (k < 0.4 ? 0.34 - 0.3 * k : k < 0.7 ? 0.13 : k < 0.86 ? 0.13 + 0.7 * (k - 0.7) : 0.24 - 1.2 * (k - 0.86)); for (let x = round(-w); x <= w; x++) put(mid + x, b - h - y, white && k > 0.8 ? snow[2] : bronze[x > w * 0.3 ? 2 : x > -w * 0.4 ? 1 : 0]); }
    for (const s of [-1, 1]) for (let i = 0; i <= 1; i += 0.05) { const x = mid + s * r * (0.2 + 0.3 * Math.sin(i * 2.4)), y = b - h - r * 0.62 * i, w = i > 0.85 ? 2 : 1.6 - i; for (let a = round(-w); a <= w; a++) put(x + a, y, bronze[a > 0 ? 2 : 1]); }
    for (let y = 0; y < h; y++) for (let x = -r; x <= r; x++) { const k = h - 1 - y; if (abs(x) <= r - (k < h - 2 ? 1 : 0)) put(mid + x, b - k, white && k === h - 1 ? snow[2] : stone[k === h - 1 ? 3 : k === h - 2 ? 0 : x < -r * 0.6 || x % 6 === 0 ? 1 : 2]); }
    if (on) for (let x = -r + 2; x <= r - 2; x++) if (hs(x, 3) > 0.12) wet(mid + x, b - h, S.night ? [104, 160, 204] : x % 5 ? [104, 188, 206] : [200, 238, 240]);
  }
  // Fieldstones and tufts of grass, and beds of flowers in the warm months
  for (let i = 0, n = round(cols / 11); i < n; i++) {
    const x = round((i + hs(i, 81)) * cols / n), r = (1.6 + 3 * hs(i, 82)) * q; if (!N && abs(x - mid) < Q(18)) continue;
    if (hs(i, 83) < 0.42) { for (let y = 0; y < 3; y++) for (let a = round(-r + (y > 1 ? 1 : 0)); a <= r - (y > 1 ? 1 : 0); a++) put(x + a, W - 1 - y, y === 2 ? (white ? snow[2] : stone[3]) : mix(stone[y ? 2 : 1], [120, 126, 140], 0.35)); }
    else for (let a = -3; a <= 3; a++) for (let j = 0, t = (5 - abs(a)) * (0.7 + 0.6 * hs(a, i)); j < t; j++) put(x + a, W - 1 - j, lawn[min(3, floor(j / 2) + (white ? 1 : 0))]);
  }
  const bloom = { spring: H("fff4c0 f6bcd0 ffd84a"), summer: H("ffd84a ffffff f08050"), fall: H("c878b0 f0c040 e88040") }[season];
  if (bloom) for (let i = 0, n = round(cols * 0.5); i < n; i++) { const x = round(hs(i, 91) * cols), y = round(W * (0.92 + 0.075 * hs(i, 92))); if (vn(x * 0.06 + 5, 3) > 0.5 && (N || abs(x - mid) > half(1) + Q(8))) put(x, y, by(bloom[i % 3], 0.9, 2)); }
  return face;
}
