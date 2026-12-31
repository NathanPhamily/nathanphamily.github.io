// The three places past the pond's signposts, while the site's in Austin. The valley's the Hill Country, with
// Enchanted Rock over a cypress river (js/vale.js); the sky over the pond has downtown coming up through the cloud,
// and the one over the hills has the McDonald Observatory, out in the Davis Mountains (both js/heights.js)
import { hs, vn, mix, clamp01 as cl } from "./flora.js?v=1254";
import { balloon } from "./austin-folk.js";
import { TAUROS, loadCast } from "./cast.js";
import { utTower, handsAt } from "./towers.js";

const { sin, cos, abs, min, max, round, floor, ceil, hypot, sqrt, random } = Math;
const st = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/* ---------- The Hill Country ---------- */
// Pink granite from shade to full light, then the cedar hills behind it the same way
export const GRANITE = {
  morning: [[122, 98, 130], [152, 114, 132], [190, 138, 140], [224, 170, 154], [244, 198, 174], [255, 226, 200], [112, 118, 132], [130, 134, 132], [152, 152, 134], [180, 174, 144]],
  day: [[134, 96, 98], [162, 116, 108], [192, 140, 124], [216, 166, 144], [232, 190, 166], [247, 216, 192], [84, 114, 98], [104, 132, 100], [126, 150, 106], [152, 170, 118]],
  evening: [[96, 60, 88], [134, 72, 84], [186, 92, 78], [226, 124, 82], [246, 160, 104], [255, 200, 144], [84, 74, 98], [104, 86, 98], [132, 104, 94], [168, 130, 92]],
  night: [[30, 32, 60], [42, 42, 74], [60, 56, 90], [84, 78, 112], [112, 106, 138], [150, 146, 172], [20, 34, 56], [26, 42, 64], [34, 52, 72], [44, 64, 84]],
};
// The grass by the season: green in spring, gold from June, straw by winter
const green = (c) => cl((c[1] - max(c[0] * 0.98, c[2] * 1.12)) / 14), straw = (k) => (c) => mix(c, [c[1] * 1.52 + 18, c[1] * 1.08 + 6, c[2] * 0.96 + 8], green(c) * k);
export const GRASS = { spring: (c) => mix(c, [c[0] * 1.02 + 6, c[1] * 1.13 + 8, c[2] * 1.02 + 6], green(c)), summer: straw(0.55), fall: straw(0.5), winter: straw(1) };
// The domes: where, how high, how wide. Enchanted Rock's the big one
const FOOT = 0.452, DOMES = [[0.585, 0.205, 0.29], [0.2, 0.335, 0.15], [0.95, 0.315, 0.17]];
const swell = (d) => Math.pow(max(0, 1 - Math.pow(d, 2.3)), 0.6);
export function rockAt(u) {
  let c = 0.402 - 0.022 * sin(u * 11 + 1) - 0.014 * sin(u * 23) + (vn(u * 50, 3) - 0.5) * 0.006, who = "hills";
  for (const p of DOMES) { const d = abs(u - p[0]) / p[2]; if (d >= 1) continue; const v = FOOT - (FOOT - p[1]) * swell(d) + (round(vn(u * 34, p[0] * 40) * 3) / 3 - 0.5) * 0.007; if (v < c) { c = v; who = p; } }
  return [c, who];
}
export function rockTone(u, v) {
  const [c, p] = rockAt(u); if (v < c) return 0;
  if (p === "hills") return 6 + max(0, min(3, round(2.3 + (vn(u * 26, v * 40) - 0.5) * 3.4 - (v - c) * 26)));
  // (it comes away in sheets, like an onion, and the rain has left dark streaks down it)
  const d = (u - p[0]) / p[2], q = cl((FOOT - v) / ((FOOT - p[1]) * max(0.02, swell(abs(d)))));
  let k = 3.9 - d * 2.4 - (1 - q) * 1.5 + (vn(d * 4 + p[0] * 9, q * 2.4) - 0.5) * 1.5;
  if (vn(d * 30 + 5, q * 1.1) > 0.74 && q > 0.35) k -= 1;
  if ((q * 5.2 + vn(d * 3, 3) * 0.7) % 1 < 0.13) k -= 1.1;
  return max(0, min(5, round(k)));
}
const CYPRESS = { spring: [[52, 98, 46], [168, 204, 102], [22, 44, 24]], summer: [[42, 84, 46], [140, 178, 88], [18, 38, 24]], fall: [[136, 62, 30], [238, 146, 70], [66, 28, 14]], winter: [[98, 82, 78], [166, 146, 130], [58, 46, 46]] };
const KIND = {
  oak: { set: [[34, 58, 36], [132, 152, 78], [14, 26, 18]], heaps: [[0, 0.62, 0.27], [-0.36, 0.52, 0.22], [0.38, 0.53, 0.23], [-0.64, 0.42, 0.16], [0.66, 0.43, 0.17], [-0.18, 0.42, 0.24], [0.2, 0.42, 0.24]], reach: 0.9, trunk: 1.8, leg: 0.36 },
  cedar: { set: [[24, 50, 44], [88, 122, 88], [10, 22, 22]], heaps: [[0, 0.2, 0.2], [-0.07, 0.4, 0.21], [0.07, 0.5, 0.19], [0, 0.68, 0.16], [0, 0.84, 0.1]], reach: 0.4, trunk: 1, leg: 0.12 },
  cypress: { heaps: [[0, 0.91, 0.09], [-0.08, 0.79, 0.11], [0.1, 0.74, 0.12], [-0.16, 0.63, 0.11], [0.03, 0.62, 0.14], [0.19, 0.56, 0.11], [-0.09, 0.5, 0.13], [0.09, 0.43, 0.12], [-0.21, 0.46, 0.08]], reach: 0.42, trunk: 1.5, leg: 0.62 },
};
const RED = { fall: [[132, 38, 28], [230, 98, 52], [70, 18, 12]], spring: [[178, 74, 124], [250, 176, 208], [112, 40, 78]] };
// Which tree goes where a pine would: live oak mostly, cedar on the dry ground, cypress at the water
export function treeOf(season, rank, seed, named) {
  const r = hs(seed, 40), kind = named || (r < 0.56 ? "oak" : r < 0.82 ? "cedar" : rank ? "cypress" : "oak"), K = KIND[kind];
  const set = kind === "cypress" ? CYPRESS[season] : kind === "oak" && RED[season] && hs(seed, 44) < (rank ? 0.22 : 0.12) ? RED[season] : K.set;
  return { ...K, set, tall: { oak: 0.74, cedar: 0.72, cypress: 1.12 }[kind] };
}
// (the tall ones along the river: where, their foot, how tall)
export const CYPRESSES = [[0.03, 0.585, 0.34], [0.115, 0.545, 0.25], [0.33, 0.53, 0.22], [0.4, 0.522, 0.17], [0.72, 0.528, 0.2], [0.775, 0.545, 0.27], [0.955, 0.575, 0.36], [1.06, 0.6, 0.4]];
// Bluebonnets, with a paintbrush here and there
export const BONNET = (x, y) => { const h = hs(x + 3, y + 9); return h < 0.05 ? [226, 92, 62] : h < 0.24 ? [232, 236, 250] : h < 0.6 ? [104, 122, 218] : [72, 88, 188]; };

// Three TAUROS on the far bank, grazing their way along it
export function herd() {
  const H = [[0.4, 0.13], [0.437, 0.115], [0.468, 0.1]].map(([u, size], i) => ({ u, size, x: 0, way: i & 1 ? -1 : 1, rest: 40 + i * 50, low: 0, ph: i * 2 }));
  let ready = false, asked = false, was = 0;
  return (A, S, G, t) => {
    if (!ready) { if (!asked) { asked = true; (TAUROS.base ? Promise.resolve() : loadCast([TAUROS])).then(() => (ready = true)); } return; }
    const dt = max(0, min(3, t - was)); was = t;
    for (const o of H) {
      const go = o.rest <= 0; if (go) { o.x += o.way * 0.00016 * dt; o.ph += 0.42 * dt; if (abs(o.x) > 0.012) { o.x = 0.012 * o.way; o.way = -o.way; o.rest = 120 + random() * 160; } } else o.rest -= dt;
      o.low += ((go ? 0.1 : sin(t * 0.02 + o.ph) > -0.5 ? 1 : 0) - o.low) * 0.08 * dt;
      const s = o.size * G.H / 900, x = S.X(o.u + o.x) * G.cw, y = 0.532 * G.H; A.actor(TAUROS, x - TAUROS.w * s / 2, y - TAUROS.h * s, s, { t: t + o.ph * 9, go: go ? 0.25 : 0, step: o.ph, low: o.low, paw: 0, blink: false }, { flip: o.way > 0 });
    }
  };
}

/* ---------- Downtown, up through the cloud ---------- */
// where, how wide, its top, what it is, its glass (shade, face, light) and how far off
const TOWERS = [
  [0.232, 0.03, 0.545, "ut", null, 0.34], [0.325, 0.12, 0.585, "capitol", [[164, 118, 108], [206, 160, 142], [236, 198, 176]], 0.24],
  [0.692, 0.036, 0.5, "box", [[70, 92, 116], [104, 130, 152], [150, 176, 192]], 0.3], [0.765, 0.044, 0.57, "box", [[120, 106, 98], [160, 144, 130], [200, 184, 166]], 0.34], [0.268, 0.032, 0.63, "box", [[96, 108, 124], [132, 146, 160], [176, 188, 198]], 0.34],
  [0.565, 0.058, 0.225, "waterline", [[42, 84, 116], [74, 128, 160], [142, 192, 214]], 0.04], [0.448, 0.056, 0.31, "sixth", [[52, 74, 98], [94, 122, 146], [176, 200, 212]], 0.08],
  [0.638, 0.066, 0.405, "sail", [[36, 92, 118], [66, 142, 164], [150, 212, 218]], 0.05], [0.505, 0.032, 0.395, "austonian", [[112, 104, 104], [158, 148, 142], [214, 204, 190]], 0.05],
  [0.394, 0.044, 0.385, "independent", [[66, 92, 124], [112, 146, 176], [200, 218, 228]], 0.03], [0.728, 0.056, 0.525, "frost", [[58, 88, 124], [96, 136, 172], [176, 208, 226]], 0.02],
  [0.355, 0.034, 0.6, "box", [[90, 84, 92], [128, 120, 124], [172, 164, 160]], 0.06], [0.532, 0.034, 0.61, "box", [[128, 96, 82], [170, 132, 110], [212, 176, 148]], 0.03], [0.6, 0.036, 0.655, "box", [[74, 96, 112], [112, 138, 150], [160, 184, 190]], 0.02], [0.678, 0.04, 0.665, "box", [[112, 104, 100], [150, 142, 134], [192, 184, 172]], 0.02], [0.8, 0.05, 0.68, "box", [[64, 90, 110], [98, 128, 146], [148, 178, 190]], 0.08], [0.425, 0.036, 0.68, "box", [[96, 110, 122], [136, 150, 160], [184, 196, 202]], 0.02], [0.185, 0.05, 0.69, "box", [[118, 98, 88], [156, 134, 118], [196, 174, 152]], 0.14],
];
// what's at k across (0 to 1) and q down: how lit it is (0 to 2), "lamp" for the lights up top, or nothing there
const SHAPE = {
  box: (k, q, seed) => (q < 0.05 && abs(k - 0.4) > 0.22 ? null : k < 0.44 ? 2 : 1),
  waterline: (k, q) => (q < (k < 0.56 ? 0.05 - k * 0.09 : 0.1 + (k - 0.56) * 0.12) ? null : abs(k - 0.56) < 0.03 ? 0 : k < 0.56 ? 2 : 1),
  sixth: (k, q) => (k > 0.62 ? (q < 0.14 ? null : 1) : k < 0.08 && q < 0.05 ? null : 2),
  independent: (k, q) => { const n = min(3, floor(q * 5)), l = q * 5 - n, a = [0.14, 0, 0.18, 0.02][n]; if (l < 0.07 && n) return k > 0.2 && k < 0.8 ? 0 : null; return k < a || k > a + 0.82 ? null : k < a + 0.4 ? 2 : 1; },
  austonian: (k, q) => (q < 0.09 ? (abs(k - 0.5) < 0.5 * sqrt(q / 0.09) ? "lamp" : null) : k < 0.5 ? 2 : 1),
  frost: (k, q) => (q < 0.3 ? (abs(k - 0.5) < 0.1 + 0.4 * floor(q / 0.075) / 3.4 + (q % 0.075) * 0.9 ? (floor(k * 6 + q * 3) & 1 ? "lamp" : 2) : null) : k < 0.46 ? 2 : 1),
  sail: (k, q) => (k < 0.74 * (1 - q) ** 2.6 ? null : k < 0.74 * (1 - q) ** 2.6 + 0.3 ? 2 : 1),
  capitol: (k, q) => { const a = abs(k - 0.5), lit = k < 0.47 ? 2 : k < 0.55 ? 1 : 0; if (q < 0.09) return a < 0.014 ? 2 : null; if (q < 0.19) return a < 0.034 ? lit : null; if (q < 0.42) return a < 0.13 * sqrt(max(0, 1 - ((0.42 - q) / 0.25) ** 2)) ? lit : null; if (q < 0.62) return a < 0.118 ? (floor(k * 60) % 3 ? lit : 0) : null; return a > (q < 0.68 ? 0.2 : 0.5) ? null : floor(q * 40) % 4 === 3 ? 0 : k < 0.5 ? 2 : 1; },
};
export function skyline(S, { X, cols, rows, hour, look, dull, fog, stars }) {
  const { W, T, set } = S, dark = look === "night", late = dark || look === "evening", hands = handsAt([10, 10]), mul = (c) => c.map((v, j) => min(255, v * hour.mul[j]));
  for (const [n, [u, wide, top, kind, glass, far]] of TOWERS.entries()) {
    const x0 = round(X(u - wide / 2) * cols), x1 = round(X(u + wide / 2) * cols), y0 = round(top * rows), y1 = round(0.88 * rows), w = x1 - x0;
    for (let x = max(0, x0); x < min(cols, x1); x++) for (let y = y0; y < y1; y++) {
      const v = y / rows, k = (x - x0 + 0.5) / w, q = (y - y0) / (y1 - y0), veil = min(0.92, far + round(st(0.46, 0.82, v) * 6) / 6 * 0.7 + fog * 0.3);
      let c, lamp = 0;
      if (kind === "ut") { const t = utTower(x - round((x0 + x1) / 2), y - y0, y1 - y0, { hands, glow: dark ? 1 : 0, night: dark ? 1 : 0 }); if (!t) continue; c = t.c; lamp = dark ? 1 : 0; }
      else {
        const s = SHAPE[kind](k, q, n); if (s == null) continue;
        const floors = (y - y0) % 4 === 3, bars = (x - x0) % 5 === 4, pane = kind !== "capitol";
        c = s === "lamp" ? (late ? [255, 238, 190] : [236, 246, 250]) : glass[s]; lamp = s === "lamp" && late ? 1 : 0;
        // (the sky lies across the glass in long slants)
        if (pane && s !== "lamp" && s) { if ((k * 0.8 + q * 2.4 + hs(n, 3)) % 0.62 < 0.09) c = mix(c, [255, 255, 255], 0.3); if (floors) c = mix(c, glass[0], 0.55); else if (bars) c = mix(c, glass[0], 0.3); }
        if (late && pane && !floors && !bars && s !== "lamp" && hs(floor((x - x0) / 5) + n * 31, floor((y - y0) / 4)) < (dark ? 0.42 : 0.2)) { c = hs(x0 + floor((x - x0) / 5), floor((y - y0) / 4) + 9) < 0.72 ? [255, 214, 134] : [214, 232, 250]; lamp = 1; }
        if (late && kind === "capitol" && q < 0.62) { c = mix(c, [255, 232, 196], 0.55); lamp = 0.8; }
      }
      c = dull(mix(lamp ? mix(mul(c), c, lamp) : mul(c), hour.haze, veil * (lamp ? 0.6 : 1))); set(x, y, c, " ");
    }
  }
  // (no stars showing through them)
  for (let i = stars.length; i--;) { const x = stars[i][0] % cols, y = floor(stars[i][0] / cols); if (TOWERS.some(([u, wide, top]) => abs(x / cols - X(u)) < (X(u + wide / 2) - X(u)) && y > top * rows)) stars.splice(i, 1); }
}
// Hot air balloons going over, on a strip of their own
export function balloons(sheet, { cols, rows, span, cw, ch, light }) {
  const P = round(cols * 1.6 + 60), h = round(rows * 0.44 / 2) * 2, S = sheet(P, h, cw, ch, 1), n = max(3, round(P / (span * 0.2)));
  const SETS = [[[191, 87, 0], [250, 246, 234], [250, 246, 234]], [[51, 63, 72], [248, 151, 31], [248, 151, 31]], [[166, 60, 72], [250, 214, 130], [250, 214, 130]], [[60, 120, 150], [244, 240, 226], [214, 104, 24]]];
  for (let i = 0; i < n; i++) {
    const def = balloon(SETS[i % 4], i % 2), size = 0.024 + 0.042 * hs(i, 5), w = max(9, round(size * span)), tall = round(w * def.h / def.w / S.asp), c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true }); c.width = w; c.height = tall;
    g.scale(w / def.w, tall / def.h); def.draw(g, { burn: 0 }); const d = g.getImageData(0, 0, w, tall).data, x0 = round(((i + 0.5 * hs(i, 6)) / n) * P), y0 = round((h - tall) * hs(i, 7));
    for (let y = 0; y < tall; y++) for (let x = 0; x < w; x++) { const j = (y * w + x) * 4; if (d[j + 3] > 120) S.set(x0 + x, y0 + y, light([d[j], d[j + 1], d[j + 2]], size), " "); }
  }
  return S;
}

/* ---------- The McDonald Observatory ---------- */
// Round-shouldered, dry mountains rather than rock and snow
export const DAVIS = [[[-0.02, 0.8], [0.12, 0.755], [0.24, 0.735], [0.36, 0.765], [0.55, 0.8], [0.78, 0.775], [1.02, 0.8]], [[-0.02, 0.9], [0.12, 0.85], [0.24, 0.785], [0.34, 0.725], [0.43, 0.7], [0.56, 0.698], [0.64, 0.735], [0.76, 0.8], [1.02, 0.9]], [[0.3, 1.1], [0.5, 0.985], [0.64, 0.86], [0.74, 0.785], [0.8, 0.768], [0.88, 0.77], [0.95, 0.745], [1.02, 0.73]]];
export const DRY = { day: [[78, 74, 70], [102, 94, 80], [130, 118, 92], [156, 142, 108], [180, 166, 126], [202, 188, 146], [222, 210, 170]], night: [[11, 13, 21], [17, 20, 31], [26, 29, 44], [38, 42, 60], [56, 62, 82], [84, 92, 112], [122, 132, 150]] };
const WHITE = [[66, 74, 108], [108, 118, 152], [164, 174, 200], [220, 226, 236]], BRIGHT = [[150, 164, 188], [196, 206, 220], [230, 236, 242], [253, 253, 250]];
function house(Z, cx, foot, r, blue, mul, kind) {
  const { asp, set } = Z, P = blue ? BRIGHT.map(mul) : WHITE, wall = round(r * (kind === "het" ? 0.75 : 0.62)), rx = r * asp;
  for (let y = foot - wall; y < foot + r * 0.4; y++) for (let x = ceil(cx - rx * 0.93); x <= cx + rx * 0.93; x++) { const k = (x - cx) / rx, ring = y < foot - wall + max(1, r * 0.09); set(x, y, ring ? P[0] : k < -0.45 ? P[3] : k < 0.2 ? P[2] : k < 0.62 ? P[1] : P[0], " "); }
  const base = foot - wall, oy = kind === "het" ? base - r * 0.42 : base;
  for (let y = floor(oy - r); y < base; y++) for (let x = floor(cx - rx); x <= cx + rx; x++) {
    const p = (x - cx) / rx, q = (y - oy) / r; if (p * p + q * q > 1) continue;
    let k = max(0, min(3, round(2.5 - p * 1.5 - q * 0.9 - (p * p + q * q > 0.86 ? 0.8 : 0))));
    // (the Hobby-Eberly's is all facets, the others have their shutters open)
    if (kind === "het") k = max(0, min(3, k + ((floor(p * 4.4 + 9) + floor(q * 4.4 + 9)) & 1 ? 0 : -1)));
    let c = P[k]; if (kind !== "het" && abs(p - 0.16 - q * 0.1) < 0.15 && q < -0.12) c = blue ? [58, 66, 86] : abs(p - 0.16 - q * 0.1) < 0.06 ? [150, 92, 60] : [44, 24, 34];
    set(x, y, c, " ");
  }
  // (a door, with the red light they work by)
  const dw = max(1, round(rx * 0.12)), dh = max(3, round(wall * 0.55)); for (let y = foot - dh; y < foot + 1; y++) for (let x = -dw; x <= dw; x++) set(round(cx - rx * 0.35) + x, y, blue ? [90, 78, 74] : [214, 62, 44], " ");
}
const PLANT = [["...y...", "...y...", "..yyy..", "..yyy..", "...y...", "...k...", "...k...", "g..k..g", ".g.k.g.", "g.ggg.g", ".ggggg."], ["g..g..g", ".g.g.g.", "g.ggg.g", ".ggggg."], ["..g....", "..g..g.", "g.g..g.", "g.ggg..", "ggg....", "..g....", "..g...."]];
export function observatory(Z, which, { X, tops, cols, rows, blue, mul, stars }) {
  const at = (u) => { const x = round(X(u) * cols); return [x, round(tops[max(0, min(cols - 1, x))] * rows)]; }, put = (x, y, c) => Z.set(x, y, c, " "), light = blue ? mul : (c) => mix(c.map((v) => v * 0.3), [30, 36, 62], 0.35), S = rows / 250;
  const plant = (u, n, tall = 1) => { const [x, y] = at(u); PLANT[n].forEach((row, j) => [...row].forEach((k, i) => k !== "." && put(x + i - 3, y + 1 - (PLANT[n].length - 1 - j) * tall, light(k === "y" ? [232, 214, 150] : k === "k" ? [140, 118, 84] : [104, 128, 92])))); };
  const scope = (u) => { const [x, y] = at(u); ["......tt", ".....tt.", "....tt..", "...tt...", "...k....", "..kkr...", "..k.k...", ".k...k.."].forEach((row, j) => [...row].forEach((k, i) => k !== "." && put(x + i - 4, y - 7 + j, k === "r" ? [255, 72, 52] : light(k === "t" ? [236, 240, 246] : [112, 114, 126])))); };
  if (which === 1) {
    for (const [u, r, kind] of [[0.445, 15, "struve"], [0.525, 25, "smith"]]) { const [x, y] = at(u); house(Z, x, y + 2, r * S, blue, mul, kind); }
    const [hx, hy] = at(0.482); for (let y = hy - round(7 * S); y < hy + 3; y++) for (let x = hx - round(9 * S); x < hx + 9 * S; x++) put(x, y, light(y < hy - 5 * S ? [150, 92, 70] : (x - hx + 90) % 5 < 2 && y > hy - 4 * S && y < hy - S ? [90, 100, 120] : [226, 218, 200])); if (!blue) for (const d of [-5, 0, 5]) put(hx + round(d * S), hy - round(2 * S), [255, 96, 64]);
    // two telescopes set up on the slope below them
    for (const u of [0.262, 0.33]) scope(u);
    for (const [u, n] of [[0.06, 0], [0.13, 1], [0.185, 0], [0.62, 1], [0.665, 2], [0.7, 0]]) plant(u, n);
  } else if (which === 2) {
    const [x, y] = at(0.845); house(Z, x, y + 2, 21 * S, blue, mul, "het");
    scope(0.768);
    for (const [u, n] of [[0.66, 0], [0.7, 1], [0.73, 2], [0.965, 0], [0.985, 1]]) plant(u, n);
  }
}

/* ---------- A live oak, close up ---------- */
// (what you walk past on the way: limbs as thick as trunks, and the leaves in heaps over your head)
export const OAK_TONES = [["#111a14", "#16221a", "#1d2c20", "#263826"], ["#17261a", "#243a22", "#3a542b", "#5a7436"], ["#0d1810", "#182a18", "#2a4422", "#4a6630"]];
export function oak(g, cw, ch, x, top, tall, wide, tones, bottom, seed) {
  const x0 = x / cw, w = wide / cw, y1 = bottom / ch, h = tall / ch, crown = top / ch + h * 0.36, asp = cw / ch, heaps = [];
  for (let i = 0; i < 11; i++) heaps.push([x0 + (i / 10 - 0.5) * 1.75 * w, crown - h * 0.09 * cos((i / 10 - 0.5) * 3) + (hs(i, seed) - 0.5) * h * 0.08, w * (0.3 + 0.13 * hs(i, seed + 3))]);
  const cell = (cx, cy, c) => { g.fillStyle = c; g.fillRect(cx * cw, cy * ch, cw + 0.6, ch + 0.6); }, bark = ["#1c1512", "#2c211b", "#41332a"];
  const limb = (ax, ay, bx, by, a, b) => { const n = ceil(hypot((bx - ax), (by - ay) / asp) * 1.5); for (let i = 0; i <= n; i++) { const k = i / n, xx = ax + (bx - ax) * k + sin(k * 3.1) * (by - ay) * 0.08, yy = ay + (by - ay) * k, r = a + (b - a) * k; for (let d = -r; d <= r; d++) cell(round(xx + d), round(yy), bark[d < -r * 0.3 ? 2 : d < r * 0.45 ? 1 : 0]); } };
  const t = max(1.6, w * 0.13), fork = crown + h * 0.3; limb(x0, y1, x0 + w * 0.05, fork, t * 1.3, t); limb(x0, fork, x0 - w * 0.62, crown, t * 0.8, t * 0.3); limb(x0, fork, x0 + w * 0.6, crown, t * 0.8, t * 0.3); limb(x0, fork, x0 + w * 0.08, crown - h * 0.1, t * 0.7, t * 0.3);
  const whose = (xx, yy) => { let who = -1, best = -9; for (let i = 0; i < heaps.length; i++) { const [a, b, r] = heaps[i], q = (xx - a) ** 2 + ((yy - b) / asp) ** 2; if (q < r * r * (0.94 + 0.14 * hs(xx >> 1, yy)) && b > best) { best = b; who = i; } } return who; };
  g.font = `700 ${round(cw / 0.6)}px "JetBrains Mono", ui-monospace, monospace`; g.textBaseline = "top";
  for (let yy = max(0, floor(crown - h * 0.5)); yy * ch < bottom && yy < crown + w * 0.5 * asp + h * 0.1; yy++) for (let xx = floor(x0 - w * 1.35); xx <= x0 + w * 1.35; xx++) {
    const i = whose(xx, yy); if (i < 0) continue; const [a, b, r] = heaps[i], lit = max(0, min(3, round(1.7 - ((xx - a) / r) * 0.8 - ((yy - b) / asp / r) * 1.5 + (hs(xx, yy) - 0.5) * 0.5))); cell(xx, yy, tones[lit]);
    const c = whose(xx - 1, yy) !== i ? "(" : whose(xx, yy + 1) < 0 ? "~" : hs(xx, yy + 7) > 0.95 ? "'" : ""; if (c) { g.fillStyle = "rgb(3 9 6 / 0.7)"; g.fillText(c, xx * cw, yy * ch); }
  }
}
