// Observatory Hill, up under the stars: the old Detroit Observatory with its dome open, Burton Tower with the time on
// it, the Law Quad and the Union, the woods behind. Clean flat shapes, two cells to a character's height, for each
// light and season
import { hs, vn, mix, clamp01 as cl } from "./flora.js?v=1260";
import { LIGHT, crowns, tower } from "./burton.js";
import { AIR, leaves } from "./cloudtop.js";

const { abs, max, min, round, floor, ceil, sin } = Math;
const H = (s) => s.split(" ").map((c) => [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16)));

// The ground by season, shade to light, the pines, and what's in the grass
const GROUND = { spring: H("4d8a58 78b068 b4d488"), summer: H("2f7550 4f9a58 86c266"), fall: H("8a6a30 b8923e e0be60"), winter: H("6a6c6a 8a8a80 aaa894") };
const PINE = H("17383a 22504c 346a58 5a8e6c"), BLOOM = { spring: H("f4b6d0 fff0b0 e0c4ff"), fall: H("e87848 f0b048 c84c3c") };
// at: { hour, air, X, U, f, dull, rest, sheet, lay }. sheet() starts a sheet, lay(sheet, depth) puts it up. Gives back how
// high what's there stands along it, in cells, Burton Tower's clock, and what's too tall to fly in front of: [its
// middle across and down, how wide, how tall]
export async function summit({ hour, air, X, U, f, dull, rest, sheet, lay }) {
  const Z = sheet(), { cols, rows, W } = Z, slim = f < 0.7, L = LIGHT[hour], snow = AIR[hour].snow, haze = AIR[hour].haze, white = air.lying, dark = hour === "night" || hour === "evening";
  const put = (x, y, c) => Z.set(round(x), round(y), c, " "), crown = crowns(put, cols, rows), bump = (u, a, w, h) => h * Math.exp(-(((u - a) / w) ** 2));
  const lit = (c, k, row = 1, own = 0.3) => (L.ramp ? mix(L.ramp[row][min(3, k)], c, own) : mix(c, [255, 214, 150], L.warm));
  const ground = GROUND[air.season].map((c, k) => dull(white ? mix(lit(c, k + 1, 1, 0.42), snow[k], 0.5 + white * 0.5) : lit(c, k + 1, 1, 0.42)));
  const pine = (cx, b, tall, seed, away = 0) => {
    const C = PINE.map((c, k) => dull(mix(lit(c, k, 1, 0.34), haze, away))), S = snow.map((c) => dull(mix(c, haze, away))), top = b - tall;
    for (let y = floor(top); y < b; y++) { const t = (y - top) / tall, n = 4 + round(tall / 11), tier = (t * n) % 1, w = tall * 0.24 * (0.12 + t * 0.9) * (0.5 + 0.62 * tier) + (hs(y, seed) - 0.5) * 1.2; for (let x = -round(w); x <= w; x++) { const e = x / (w + 0.5); put(cx + x, y, white && tier < 0.2 + white * 0.4 && e > -0.75 ? S[e > 0.2 ? 2 : 1] : C[tier > 0.82 ? 0 : e < -0.35 ? 1 : e < 0.4 ? 2 : 3]); } }
  };
  // Ground from an edge down, in three flat tones, the season's flowers or leaves in it
  const land = (at, from, tones, deck) => { for (let x = 0; x < cols; x++) { const c = at(U(x)) * rows; for (let y = max(0, ceil(c)); y < rows; y++) { const d = (y - c) / rows + (vn(x * 0.045 + from, y * 0.12) - 0.5) * 0.07; put(x, y, tones[d < 0.022 ? 2 : d < 0.075 ? 1 : 0]); if (deck && !white && d > 0.02 && hs(x >> 1, (y >> 1) * 3 + from) < 0.008) put(x, y, deck[floor(hs(x >> 1, y >> 1) * 3)]); } } };
  // Trees along an edge, back row first: the season's, with pines among them
  const wood = async (at, r, many, seed, away, share) => { const kinds = leaves(hour, air, away, haze, dull), n = round(cols / (r * 1.5)); for (let k = 0; k < many; k++) { await rest(); for (let i = 0; i <= n; i++) { const x = ((i + (hs(i, k + seed) - 0.5) * 0.8) / n) * cols, y = at(U(x)); if (y == null) continue; const s = i + k * 40 + seed, b = y * rows + k * r * 1.1; if (hs(i, k + seed + 7) < share) pine(x, b + r, r * (3.4 + 1.8 * hs(i, k + seed + 5)), s, away); else crown(x, b, r * (0.75 + 0.5 * hs(i, k + seed + 4)), kinds(s), s); } } };
  const bloom = BLOOM[air.season]?.map((c, k) => dull(lit(c, 2 + (k & 1), 1, 0.6))), r = max(3.4, rows / 40);

  // What it's built of, and the windows: lit once it's dark
  const tone = (set) => set.map((c) => dull(c)), stone = tone(L.stone), brick = tone(L.brick), slate = tone(white ? [mix(L.slate[0], snow[1], 0.5), snow[2]] : L.slate), pane = dark ? L.win : dull(L.pane), dim = dull(mix(L.brick[0], [20, 24, 48], 0.5));
  const box = (x0, x1, y0, y1, C) => { for (let y = round(y0); y < y1; y++) for (let x = round(x0); x <= x1; x++) { const e = (x - x0) / max(1, x1 - x0); put(x, y, C[e < 0.14 ? 3 : e < 0.62 ? 2 : e < 0.86 ? 1 : 0]); } };
  const panes = (x0, x1, y0, y1, dx, dy, wide, tall, chance, seed = 1) => { for (let y = round(y0), j = 0; y + tall <= y1; y += dy, j++) for (let x = round(x0), i = 0; x + wide - 1 <= x1; x += dx, i++) { const on = !dark || hs(i + seed * 13, j + seed) < chance; for (let q = 0; q < tall; q++) for (let p = 0; p < wide; p++) put(x + p, y + q, on ? pane : dim); } };
  const gable = (x0, x1, y, tall) => { for (let j = 0; j < tall; j++) { const k = (tall - j) * 0.9; for (let x = round(x0 + k - 1); x <= x1 - k + 1; x++) put(x, y - tall + j, slate[j < 2 || x < x0 + k + 1 ? 1 : 0]); } };
  const tall = [], q = rows / 216, at = (u) => round((slim ? 0.5 + (u - 0.5) * 0.9 : X(u)) * cols);
  // A long hall of the campus, the Law Quad's among them (its tower with a pinnacle at each corner), and the Union's brick one
  const hall = (u, b, w, h, C, seed) => { const x = at(u) - round(w * q / 2), W1 = round(w * q), H1 = round(h * q); b = round(b * rows); box(x, x + W1, b - H1, b, C); gable(x - 1, x + W1 + 1, b - H1, round(8 * q)); panes(x + 3, x + W1 - 3, b - H1 + 3, b - 2, max(4, round(5 * q)), max(6, round(8 * q)), 2, max(3, round(4 * q)), 0.72, seed); };
  const law = (u, b, long) => { hall(u, b, long, 21, stone, 4); const x = at(u) + round(12 * q), w = round(17 * q), h = round(44 * q), y = round(b * rows); tall.push([x + w / 2, y - h / 2, w, h]); box(x, x + w, y - h, y, stone); for (const e of [x, x + w - 2]) { box(e, e + 2, y - h - round(8 * q), y - h + 2, stone); put(e + 1, y - h - round(8 * q) - 1, stone[3]); } panes(x + 4, x + w - 3, y - h + round(5 * q), y - h + round(16 * q), 4, 20, 2, round(8 * q), 1, 6); panes(x + 4, x + w - 3, y - h + round(20 * q), y - 4, 4, round(9 * q), 2, 4, 0.7, 7); };
  const union = (u, b) => { hall(u, b, 66, 20, brick, 9); const x = at(u) - round(9 * q), w = round(19 * q), h = round(48 * q), y = round(b * rows); tall.push([x + w / 2, y - h / 2, w, h]); box(x, x + w, y - h, y, brick); for (const e of [x - 1, x + w - 1]) box(e, e + 2, y - h - 4, y, [stone[1], stone[1], stone[2], stone[2]]); box(x - 1, x + w + 1, y - h, y - h + 2, stone); box(x - 1, x + w + 1, y - h + round(17 * q), y - h + round(17 * q) + 2, stone); panes(x + 4, x + w - 3, y - h + round(5 * q), y - h + round(15 * q), 5, 20, 2, round(8 * q), 1, 3); panes(x + 4, x + w - 3, y - h + round(22 * q), y - 3, 5, round(8 * q), 2, 4, 0.7, 5); };
  const burton = (u, b, high) => { high = round(high * rows); tall.push([at(u), b * rows - high / 2, high * 0.2, high]); return tower(put, { cx: at(u), b: round(b * rows), tall: high, hw: max(5, round(high * 0.088)) }, { stone, roof: tone(L.slate), glass: L.pane && dull(L.pane), win: L.win, dark }); };
  // The Detroit Observatory, on its hill since 1854: a square house with a wing each side, and the dome on top open to the stars
  const observatory = (u, b, s) => {
    const cx = at(u), y = round(b * rows), k = s * q, w = round(19 * k), h = round(33 * k), wall = stone.map((c) => mix(c, stone[3], 0.12)), bw = round(19 * k), bh = round(20 * k);
    for (const d of [-1, 1]) { const a = cx + d * (w + bw / 2 + 1); box(a - bw / 2, a + bw / 2, y - bh, y, wall); box(a - bw / 2 - 1, a + bw / 2 + 1, y - bh - 2, y - bh, [stone[1], stone[2], stone[3], stone[3]]); panes(a - round(5 * k), a + round(6 * k), y - bh + round(5 * k), y - 3, round(8 * k), 40, max(2, round(3 * k)), round(9 * k), 1, 2); }
    box(cx - w, cx + w, y - h, y, wall); box(cx - w - 2, cx + w + 2, y - h - 3, y - h, [stone[1], stone[2], stone[3], stone[3]]); box(cx - w - 1, cx + w + 1, y - h, y - h + 1, [stone[0], stone[0], stone[1], stone[1]]);
    panes(cx - round(13 * k), cx + round(15 * k), y - h + round(5 * k), y - h + round(13 * k), round(12 * k), 60, max(2, round(3 * k)), round(8 * k), 1, 2); for (const d of [-1, 1]) panes(cx + d * round(12 * k) - 1, cx + d * round(12 * k) + round(2 * k), y - round(14 * k), y - 3, 20, 60, max(2, round(3 * k)), round(9 * k), 1, 2);
    box(cx - round(4 * k), cx + round(4 * k), y - round(14 * k), y, stone.map((c) => mix(c, stone[0], 0.6))); box(cx - round(2 * k), cx + round(2 * k), y - round(11 * k), y, [brick[0], brick[0], brick[1], brick[1]]);
    const r = round(15 * k), foot = y - h - 3 - round(7 * k); box(cx - r, cx + r, foot, y - h - 3, wall); box(cx - r - 1, cx + r + 1, foot - 1, foot + 1, [stone[0], stone[1], stone[2], stone[2]]);
    const metal = tone(L.ramp ? [L.slate[0], L.slate[1], mix(L.slate[1], L.stone[2], 0.45), mix(L.slate[1], L.stone[3], 0.6)] : H("6f8290 93a6b0 b8c8cc dce8e6"));
    for (let j = 0; j <= r; j++) { const wd = Math.sqrt(r * r - j * j); for (let x = -round(wd); x <= wd; x++) { const e = x / r, l = 0.5 - e * 0.55 + (j / r) * 0.22, slot = abs(x - r * 0.2 - j * 0.06) < 2.6 * k && j > r * 0.16; put(cx + x, foot - 1 - j, slot ? dark ? [255, 216, 138] : dull([44, 56, 84]) : white && j > r * 0.72 ? dull(snow[2]) : metal[l > 0.72 ? 3 : l > 0.44 ? 2 : l > 0.16 ? 1 : 0]); } }
    tall.push([cx, y - (h + 7 * k + r) / 2, (w + bw) * 2, h + 7 * k + r]);
    // (the telescope, out through it)
    for (let i = 0; i < 17 * k; i++) for (let j = -1; j <= 1; j++) put(cx + r * 0.2 + i * 0.52 + j, foot - r * 0.55 - i * 0.86, i > 14 * k ? brick[2] : j < 0 ? stone[3] : stone[1]);
  };
  // the woods behind the campus, a hill or two of them
  const behind = async (v, a = 0.045) => { const line = (u) => v - bump(u, 0.12, 0.2, a) - bump(u, 0.92, 0.2, a * 1.2) + 0.005 * sin(u * 27), c = leaves(hour, air, 0.42, haze, dull)(1); land(line, 3, [c[0], c[0], c[1]]); await wood(line, r * 0.7, 4, 3, 0.42, 0.16); };

  // (a phone has room for the observatory, Burton Tower and one hall)
  const thin = cols / rows < 0.75, size = min(1.12, (0.4 * cols) / (78 * q)), long = min(78, (0.24 * cols) / q), hill = U(at(thin ? 0.7 : 0.71)), wide = thin ? 0.09 : 0.2;
  await behind(0.79);
  if (thin) hall(0.44, 0.9, 52, 22, brick, 12); else { union(0.08, 0.9); hall(0.97, 0.89, 60, 20, brick, 12); }
  const face = burton(thin ? 0.2 : 0.26, 0.93, thin ? 0.34 : 0.4); if (!thin) law(0.42, 0.9, long);
  await wood((u) => 0.9 + 0.006 * sin(u * 24), r * 0.85, 3, 30, 0.12, 0.12); lay(Z, 0.2);
  const N = sheet(), near = (u) => 0.955 - bump(u, hill, wide, 0.15) + 0.004 * sin(u * 21); Z.set = N.set;
  land(near, 9, ground, bloom); observatory(thin ? 0.7 : 0.71, 0.822, size);
  await wood((u) => { const d = abs(u - hill) / wide; return (d > 0.95 && d < 1.3) || u < 0.05 || u > 0.97 ? near(u) - 0.01 : null; }, r * 1.35, 2, 60, 0, 0.45); lay(N, 0.34);
  for (let i = 0; i < W.length; i++) W[i] ||= N.W[i];
  return [Float32Array.from({ length: cols }, (_, x) => { for (let y = 0; y < rows; y++) if (W[y * cols + x]) return y; return rows; }), face, tall];
}
