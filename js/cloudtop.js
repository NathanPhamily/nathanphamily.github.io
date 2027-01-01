// What's up above the pond: a clean sky that matches the one over the water, a sea of cloud out to the horizon,
// and the hills with Burton Tower coming up through it, for each light and season
import { hs, vn, mix, clamp01 as cl } from "./flora.js?v=1260";
import { LEAF, LIGHT, crowns, tower } from "./burton.js";

const { abs, min, max, round, floor, ceil, sin } = Math;
const H = (s) => s.split(" ").map((c) => [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16)));

// The day's sky by season, from the top down; and what each season does to the light on a cloud
const DAY = { spring: H("5ea6dc 9ccbec d2e4ee f6e2e4"), summer: H("3f97dc 7cc0ee b8e0f2 e2f3f2"), fall: H("5a93c4 98bcd6 d6dcd6 f8e4bc"), winter: H("7e9fc4 aec4da d2dfe9 eef3f6") };
// (what the season does to the cloud, from shade to light, and to the sky when the sun's low or gone)
export const CLOUDS = { spring: [[250, 176, 206], [0.26, 0.28, 0.2, 0.06]], summer: [[255, 255, 255], [0, 0, 0, 0]], fall: [[244, 164, 84], [0.2, 0.3, 0.26, 0.12]], winter: [[158, 190, 234], [0.34, 0.36, 0.26, 0.08]] };
export const LOW = { spring: [[240, 158, 214], 0.36], fall: [[214, 98, 44], 0.26], winter: [[150, 178, 232], 0.38] };
// The air in front of what's far off, and the snow on the trees, shade to light
export const AIR = {
  morning: { snow: H("a39fc8 f0c4c4 fff0dc"), haze: H("f2d3c4")[0] }, day: { snow: H("a3bbdc d3e0ee f6fafd"), haze: H("c6deea")[0] },
  evening: { snow: H("8a86b8 e69aa0 ffd9b8"), haze: H("eaa49c")[0] }, night: { snow: H("3d5288 6480b2 9cb6dc"), haze: H("3c5288")[0] },
};

// S: the sheet it all goes on. at: { hour, air, X, U, f, dull, rest }
export function sky(S, { hour, air, U, dull }) {
  const { cols, rows, W } = S, T = LIGHT[hour], own = LOW[air.season], stops = (T.sky ? (own ? T.sky.map((c) => mix(c, own[0], own[1] * (hour === "night" ? 0.45 : 1))) : T.sky) : DAY[air.season]).map((c) => dull(c));
  for (let y = 0; y < rows; y++) for (let x = 0, f = 0; x < cols; x++) {
    if (x % 4 === 0) f = vn(x * 0.012 + 3, y * 0.05);
    const k = (floor(cl(y / rows / 0.8 + (f - 0.5) * 0.03) * 24) / 24) * (stops.length - 1), n = min(stops.length - 2, floor(k)); W[y * cols + x] = mix(stops[n], stops[n + 1], k - n);
  }
  if (air.cover > 0.6) return;
  // long flat clouds, high up, lit from under when the sun's low
  const day = hour === "day", [c, lit] = T.streak || [mix(stops[1], [255, 255, 255], 0.3), mix(stops[1], [255, 255, 255], 0.6)];
  for (const [i, [u, v, l, t]] of [[0.42, 0.1, 0.24, 0.015], [0.8, 0.075, 0.22, 0.016], [0.97, 0.19, 0.17, 0.014], ...(day ? [] : [[0.24, 0.27, 0.22, 0.012], [0.86, 0.33, 0.18, 0.012]])].entries()) for (let y = floor((v - t) * rows); y <= (v + t) * rows; y++) for (let x = 0; x < cols; x++) {
    const e = (U(x) - u) / l; if (abs(e) > 1.4) continue;
    const slip = y >> 1, n = (vn(x * 0.05 + i * 7, slip * 0.6) - 0.5) * 0.7 + (hs(slip, i * 7) - 0.5) * 0.34, h = t * rows * (1 - e * e) * (0.55 + 0.45 * vn(x * 0.035 + i * 14, 4)), d = y - v * rows;
    if (abs(e) + n * 0.5 < 0.95 && abs(d) < h) W[y * cols + x] = dull(d / h > 0.25 ? lit : c);
  }
}

// The sea of cloud, out to the horizon: rows of it, smaller and paler the further off
export async function behind(S, { hour, X, dull, rest, cloud, pal, ink, span }) {
  const { cols, rows } = S, haze = dull(AIR[hour].haze);
  for (let k = 0; k < 9; k++) {
    const t = k / 8, v = 0.585 + 0.25 * t * t + 0.02 * t, w = 0.03 + 0.085 * t, h = 0.012 + 0.05 * t, n = ceil(1.5 / w), P = pal.map((c) => mix(c, haze, 0.62 * (1 - t)));
    for (let y = floor(v * rows); y < rows; y++) for (let x = 0; x < cols; x++) S.W[y * cols + x] = P[k ? 1 : 2];
    for (let i = 0; i < n; i++) cloud(S, X(-0.25 + (1.5 * (i + 0.7 * hs(i, k + 5))) / n) * cols, (v + 0.006) * rows, w * (0.7 + 0.7 * hs(i, k + 15)) * span, h * (0.6 + 0.9 * hs(i, k + 25)) * rows, i + k * 31, P, ink, 1);
    await rest();
  }
}

// The season's trees in this light: which one, by a number
export function leaves(hour, air, away, haze, dull) {
  const T = LIGHT[hour], snow = AIR[hour].snow, white = air.lying, row = away > 0.15 ? 0 : 1;
  const K = LEAF[air.season].map((set) => set.map((c, k) => { c = T.ramp ? mix(T.ramp[row][k], c, T.own[1] + 0.26) : mix(mix(c, [255, 214, 150], T.warm), haze, away); return dull(white && k ? mix(c, snow[k - 1], [0, 0.45, 0.85, 1][k] * min(1, 0.4 + white)) : c); }));
  return (seed) => { const h = hs(seed, 71); return K[air.season === "fall" ? floor(h * K.length) : h < 0.44 ? 0 : h < 0.8 ? 1 : 2]; };
}

// The hills down there, coming up through the cloud with the season's trees on them, and Burton Tower with the
// time on it. Gives back where its clock is
export async function tops(S, { hour, air, X, U, f, dull, rest }) {
  const { cols, rows } = S, T = LIGHT[hour], K = AIR[hour], put = (x, y, c) => S.set(round(x), round(y), c), crown = crowns(put, cols, rows), slim = f < 0.7;
  const bump = (u, a, w, h) => h * Math.exp(-(((u - a) / w) ** 2)), waves = (u) => 0.006 * sin(u * 31) + (vn(u * 9, 3) - 0.5) * 0.02;
  // (r: how big a tree, in cells; from the back one forward)
  const hill = async (crest, away, r, many, seed) => {
    const kinds = leaves(hour, air, away, K.haze, dull), deep = kinds(1)[0], n = round(cols / (r * 1.45));
    for (let x = 0; x < cols; x++) for (let y = ceil(crest(U(x)) * rows); y < rows; y++) put(x, y, mix(kinds(1)[1], deep, 0.4));
    for (let k = 0; k < many; k++) { await rest(); for (let i = 0; i <= n; i++) { const x = ((i + (hs(i, k + seed) - 0.5) * 0.8) / n) * cols, s = i + k * 40 + seed; crown(x, crest(U(x)) * rows + k * r * 1.2 + (hs(i, k + seed + 9) - 0.5) * r * 0.6, r * (0.72 + 0.55 * hs(i, k + seed + 4)), kinds(s).map((c) => mix(c, deep, (k / many) * 0.45)), s); } }
  };
  const r = max(3.6, rows / 44);
  await hill((u) => 0.835 - bump(u, 0.29, 0.13, 0.115) - bump(u, 0.99, 0.12, 0.1) + waves(u), 0.34, r * 0.85, 11, 3);
  const tall = round(rows * 0.38), foot = { cx: round((slim ? 0.52 : X(0.665)) * cols), b: round(rows * 0.94), tall, hw: max(5, round(tall * 0.088)) }, tone = (set) => set.map((c) => dull(c));
  const face = tower(put, foot, { stone: tone(T.stone), roof: tone(T.slate), glass: T.pane && dull(T.pane), win: T.win, dark: T.lit > 0.9 });
  await hill((u) => 0.85 - bump(u, 0.52, 0.11, 0.055) - bump(u, 0.78, 0.09, 0.06) - bump(u, 0.08, 0.1, 0.05) + waves(u + 0.3), 0.1, r, 7, 40);
  return face;
}
