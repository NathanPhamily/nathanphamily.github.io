// The hidden cave behind the sunken door: its rock, pool and crystals, drawn once onto a sheet of cells the
// way the two skies are (js/heights.js), and the fusion machine, drawn with shapes like the sunken projects
import { sheet } from "./heights.js?v=1258";
import { hs, vn, mix, clamp01 as cl } from "./flora.js?v=1258";
import { poly, disc, box, path, blend } from "./wreck-art.js";

const { sin, cos, abs, max, min, round, floor, ceil, hypot, PI } = Math, TAU = PI * 2;
const st = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }, step = (v, n) => round(cl(v) * n) / n;
const ramp = (list, k) => list[max(0, min(list.length - 1, round(cl(k) * (list.length - 1))))];

const WALL = [[13, 17, 42], [17, 25, 56], [22, 36, 72], [28, 50, 88], [38, 68, 106], [54, 92, 126], [82, 124, 148], [126, 164, 174]];
const POOL = [[12, 46, 92], [14, 62, 112], [18, 84, 132], [26, 110, 150], [40, 140, 166], [70, 174, 184], [122, 210, 204], [190, 240, 226]];
const STONE = [[24, 32, 62], [34, 46, 80], [48, 64, 98], [68, 88, 118], [98, 120, 142], [138, 158, 168]], MOSS = [[26, 92, 88], [44, 128, 104], [84, 166, 118], [146, 204, 142]];
const GEMS = { violet: [[66, 44, 128], [116, 80, 196], [172, 134, 240], [232, 208, 255]], rose: [[112, 42, 104], [184, 74, 144], [240, 134, 182], [255, 212, 228]], sea: [[20, 84, 128], [40, 144, 178], [102, 208, 214], [212, 255, 246]] };
// Old drawings on the walls: somebody's gills, a spiral, a wave
const MARKS = {
  face: ["1..1.......1..1", ".1.1.11111.1.1.", "..11.......11..", "111.1.1.1.1.111", "..1.........1..", "..1.1111111.1..", "...1.......1...", "....1111111...."],
  curl: ["..11111..", ".1.....1.", "1..111..1", "1.1...1.1", "1.1.1.1.1", "1..11..1.", ".1.......", "..11111.."],
  wave: ["..11.....11.....11..", ".1..1...1..1...1..1.", "1....111....111....1"],
};
// Where the ground is, in fractions of the view's height: the far shore, the banks and how far in from each side
// they come (across the view), and the island: its middle, how wide and how deep
export const lie = (W, H) => (W < 760 ? { shore: 0.45, bank: 0.6, reach: 0.15, isle: 0.555, rx: min(0.2, 0.36 * W / H), ry: 0.03 } : { shore: 0.545, bank: 0.645, reach: min(0.29, 0.44 * H / W + 0.02), isle: 0.655, rx: min(0.3, 0.24 * W / H), ry: 0.052 });

// homes: what else is painted on the rock, in pixels (js/cave-homes.js). land: the lie of it, there; its holes: where
// the roof's open, and how far across
export function caveBack(W, H, homes, land) {
  const size = W < 520 ? 5 : W < 900 ? 5.5 : W < 1600 ? 6.5 : 7, cw = size * 0.6, ch = round(size * 1.2), cols = ceil(W / cw), rows = ceil(H / ch) * 2, S = sheet(cols, rows, cw, ch), { W: P, set } = S, R = W / H;
  const Q = (x) => (x / cols - 0.5) * R, at = (q) => (q / R + 0.5) * cols, { shore: SHORE, bank: BANK, reach, isle: IV, rx: isle, ry: IR, holes = [[0, 0.2]] } = land || lie(W, H), bank = reach * R;
  // (which of the openings q is nearest, how far from its middle, and how wide that one is)
  const under = (q) => holes.reduce((a, [m, r]) => (abs(q - m) / r < abs(a[0]) / a[1] ? [q - m, r] : a), [q - holes[0][0], holes[0][1]]);
  // the roof, hung with stone, open in the middle where the light comes in
  const teeth = (q, gap, seed) => { const i = floor(q / gap), f = q / gap - i, c = 0.3 + 0.4 * hs(i, seed); return max(0, 1 - abs(f - c) / 0.26) ** 1.5 * (0.35 + 0.65 * hs(i, seed + 1)); };
  const roof = (q) => { const [o, hole] = under(q), open = st(hole * 0.72, hole * 1.35, abs(o + 0.012 * sin(q * 30))); return -0.05 + open * (0.12 + 0.05 * vn(q * 4 + 3, 2) + 0.1 * st(0.3, 0.62, abs(o)) + 0.13 * teeth(q, 0.085, 5) + 0.06 * teeth(q + 0.03, 0.031, 9)); };
  const side = (v, s) => 0.05 + 0.05 * vn(v * 6, 4 + s) + 0.03 * vn(v * 19, 8 + s) + 0.07 * st(0.3, 0, v) + 0.05 * st(0.4, 0.62, v);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const q = Q(x), v = y / rows, edge = R / 2 - abs(q), s = q < 0 ? 0 : 1, [o, hole] = under(q);
    // the far wall, folded, lit by the shaft and from the water below
    const shaft = 1 - abs(o) / (hole * 0.62 + v * 0.13), fold = vn(q * 6 + vn(q * 3 + 9, v * 5) * 1.7, v * 2.4) * 0.62 + vn(q * 19 + 5, v * 7) * 0.38;
    let k = 0.02 + fold * 0.5 + (0.1 + hole) * Math.exp(-((o / (0.12 + hole * 1.5)) ** 2)) * (1 - v * 0.6) + 0.26 * st(0.3, SHORE, v) - 0.1 * st(0.4, 0.9, abs(o)), w = ramp(WALL, k), g = " ", c;
    if (hs(x, y) > 0.985) { g = "'"; c = mix(w, [170, 206, 214], 0.3); }
    const r = roof(q);
    if (v < r) { const d = r - v, lip = d < 0.011; w = ramp(WALL, 0.03 + (lip ? 0.3 : 0.16 * st(0.12, 0, d)) + 0.12 * (vn(q * 17, v * 20) - 0.5)); g = lip ? "v" : " "; c = mix(w, [150, 190, 206], 0.3); }
    else if (edge < side(v, s) && v < BANK + 0.04) { const d = side(v, s) - edge; w = ramp(WALL, 0.07 + (d < 0.012 ? 0.22 : 0) + 0.2 * (vn(q * 13, v * 15) - 0.35)); g = d < 0.012 ? (s ? "(" : ")") : " "; c = mix(w, [150, 190, 206], 0.3); }
    if (v > SHORE + 0.008 * vn(q * 9, 3)) {
      // the pool, lit from underneath, brightest round the island
      const d = (v - SHORE) / (1 - SHORE), far = min(hypot(q / 0.72, (v - IV) / 0.24), 0.55 + hypot(o / 0.4, (v - IV) / 0.3)), band = vn(q * 7, v * 46) * 0.6 + vn(q * 19 + 4, v * 90) * 0.4, net = abs(vn(q * 11 + v * 9, v * 40) - 0.5);
      k = 0.78 - far * 0.46 + (band - 0.5) * 0.3 - d * 0.1 + (net < 0.028 && far < 1.5 ? 0.15 : 0); w = ramp(POOL, k); g = band > 0.66 ? "~" : band < 0.26 && hs(x, y) > 0.6 ? "-" : " "; c = mix(w, [226, 255, 246], 0.4);
      if (d < 0.03) { w = mix(w, WALL[1], 0.55); g = "_"; }
    }
    set(x, y, w, g, c);
    if (shaft > 0 && v < IV) { const a = step(shaft, 5) * 0.4 * (1 - v * 0.7); P[y * cols + x] = mix(P[y * cols + x], [206, 244, 226], a); }
  }
  // the old drawings
  const draw = (art, q, v, big, ink) => art.forEach((row, j) => [...row].forEach((m, i) => { if (m !== "1") return; const x0 = round(at(q)) + (i - (row.length >> 1)) * big, y0 = round(v * rows) + j * big; for (let a = 0; a < big; a++) for (let b = 0; b < big; b++) { const n = (y0 + b) * cols + x0 + a; if (P[n] && hs(x0 + a, y0 + b) > 0.12) P[n] = mix(P[n], ink, 0.62); } }));
  const big = max(1, round(rows / 118)), out = R * 0.082;
  draw(MARKS.face, -out, SHORE - 0.24, big, [226, 170, 112]); draw(MARKS.curl, out, SHORE - 0.24, big, [226, 170, 112]); for (const s of [-1, 1]) draw(MARKS.wave, s * out, SHORE - 0.12, big, [214, 146, 108]);
  // the island the machine is on, and a bank to each side
  for (let y = floor((IV - 0.07) * rows); y < min(rows, (IV + 0.14) * rows); y++) for (let x = floor(at(-isle - 0.04)); x < at(isle + 0.04); x++) {
    const q = Q(x), v = y / rows, e = isle * (1 + 0.05 * (vn(q * 24, 6) - 0.5)), top = hypot(q / e, (v - IV) / IR), low = IV + IR * Math.sqrt(max(0, 1 - (q / e) ** 2)) + 0.034 + 0.012 * vn(q * 30, 2);
    if (top < 1) { const f = 0.66 - top * 0.12 + (vn(q * 16, v * 60) - 0.5) * 0.4 - abs(q) * 0.5; set(x, y, top > 0.86 && v > IV ? MOSS[vn(q * 40, 4) > 0.5 ? 2 : 1] : ramp(STONE, f), top > 0.9 && v > IV ? "\"" : hs(x, y) > 0.97 ? "." : " "); }
    else if (abs(q) < e && v > IV && v < low) { const f = 0.42 - (v - IV) * 3 + (vn(q * 34, v * 12) - 0.5) * 0.5 - abs(q) * 0.4; set(x, y, low - v < 0.006 ? [206, 246, 236] : ramp(STONE, f), vn(q * 34, v * 12) > 0.7 ? "|" : " "); }
  }
  for (const s of [-1, 1]) for (let y = floor((BANK - 0.05) * rows); y < rows; y++) for (let x = 0; x < cols; x++) {
    const q = Q(x), v = y / rows, e = (R / 2 - s * q) / bank; if (e > 1.25) continue;
    const top = BANK - 0.018 + 0.012 * vn(q * 11, 7 + s) + 0.03 * st(0.7, 1.1, e), foot = 1 + 0.1 * (vn(v * 16, 3 + s) - 0.5) + 0.2 * (v - BANK);
    if (v < top || e > foot) continue; const d = v - top, n = vn(q * 15 + d * 6, v * 8) * 0.7 + vn(q * 40, v * 22) * 0.3;
    const w = foot - e < 0.022 ? [190, 238, 228] : d < 0.03 + 0.016 * vn(q * 30, 5) ? MOSS[max(0, min(3, round(3 - d * 60 + (vn(q * 34, 9) - 0.5) * 2)))] : ramp(STONE, 0.5 - d * 1.05 + (n - 0.5) * 0.62);
    set(x, y, w, d < 0.004 ? "^" : n > 0.7 ? "\\" : " ");
  }
  // crystals, each with its light on the rock round it, and lit mushrooms
  const glow = (q, v, r, c, a) => { for (let y = max(0, floor((v - r) * rows)); y < min(rows, (v + r) * rows); y++) for (let x = max(0, floor(at(q - r))); x < min(cols, at(q + r)); x++) { const d = hypot(Q(x) - q, y / rows - v) / r, i = y * cols + x; if (d < 1 && P[i]) P[i] = mix(P[i], c, step(1 - d, 4) * a); } };
  const gem = (q, v, tall, wide, tilt, pal) => { const n = tall * rows; for (let j = 0; j < n; j++) { const f = j / n, half = wide * rows * S.asp * (f > 0.7 ? (1 - f) / 0.3 : 0.86 + f * 0.2), cx = at(q) + tilt * j * S.asp, y = round(v * rows - j); for (let x = ceil(cx - half); x <= cx + half; x++) { const p = (x - cx) / max(1, half); set(x, y, pal[p < -0.35 ? 3 : p < 0.15 ? 2 : p < 0.6 ? 1 : 0], x - 1 < cx - half ? "/" : x + 1 > cx + half ? "\\" : f > 0.68 && f < 0.73 ? "_" : " "); } } };
  const bunch = (q, v, k, name, seed) => { const pal = GEMS[name]; glow(q, v - 0.05 * k, 0.2 * k, pal[2], 0.42); [[-0.034, 0.09, -0.34], [0.036, 0.08, 0.4], [-0.016, 0.135, -0.12], [0.014, 0.17, 0.1], [0.052, 0.045, 0.62]].forEach(([dq, h, tilt], i) => gem(q + dq * k, v + 0.008 * (i % 2), h * k * (0.8 + 0.4 * hs(i, seed)), 0.013 * k * (0.9 + 0.4 * hs(i, seed + 2)), tilt, pal)); };
  const cap = (q, v, k, c) => { glow(q, v - 0.02 * k, 0.07 * k, c, 0.4); const x0 = at(q), y0 = v * rows, r = 0.017 * k * rows; for (let j = 0; j < r * 1.7; j++) for (let i = -r * 0.24 * S.asp; i <= r * 0.24 * S.asp; i++) set(round(x0 + i), round(y0 - j), [226, 236, 214]); for (let j = 0; j < r; j++) for (let i = -r * S.asp * Math.sqrt(1 - (j / r) ** 2); i <= r * S.asp * Math.sqrt(1 - (j / r) ** 2); i++) set(round(x0 + i), round(y0 - r * 1.5 - j), hs(round(i / 3), round(j / 2)) > 0.8 ? [255, 255, 240] : mix(c, [255, 255, 255], j / r * 0.45), j < 1 ? "_" : " "); };
  const e = R / 2;
  bunch(-e + 0.1, BANK + 0.005, 1.15, "violet", 3); bunch(e - 0.09, BANK + 0.005, 1.2, "rose", 7);
  bunch(-e * 0.44, SHORE + 0.012, 0.6, "sea", 11); bunch(e * 0.44, SHORE + 0.012, 0.66, "violet", 15); bunch(-e * 0.29, SHORE + 0.01, 0.4, "rose", 31); bunch(e * 0.27, SHORE + 0.01, 0.44, "sea", 35);
  bunch(-isle * 0.93, IV + 0.03, 0.5, "sea", 19); bunch(isle * 0.86, IV + 0.024, 0.36, "rose", 23);
  for (const [q, v, k, c] of [[-e + bank * 0.62, BANK + 0.03, 1, [120, 232, 214]], [-e + bank * 0.76, BANK + 0.045, 0.7, [120, 232, 214]], [e - bank * 0.66, BANK + 0.035, 1.05, [255, 190, 120]], [e - bank * 0.52, BANK + 0.05, 0.7, [255, 190, 120]]]) cap(q, v, k, c);
  // vines down from the opening
  for (const [m, hole] of holes) for (let i = 0; i < 11; i++) {
    if (m && i > 6) break; const s = i % 2 ? 1 : -1, q0 = m + s * hole * (0.62 + 0.7 * hs(i, 30 + (m && 7))), long = 0.05 + 0.2 * hs(i, 31) ** 1.6;
    for (let j = 0; j < long * rows; j++) { const x = round(at(q0 + 0.007 * sin(j * 0.07 + i))); set(x, j, MOSS[0], "|"); if (hs(j, i) > 0.66) { const d = hs(j, i + 40) > 0.5 ? 1 : -1; for (let a = 0; a < 3; a++) { set(x + d * (a + 1), j + (a >> 1), MOSS[a ? 1 : 2]); if (a) set(x + d * a, j + 1, MOSS[1]); } } }
  }
  // and everybody's homes, laid over it cell by cell
  if (homes) {
    const k = document.createElement("canvas"), g = (k.width = cols, k.height = rows, k.getContext("2d", { willReadFrequently: true })); g.scale(1 / cw, 2 / ch); homes(g); const D = g.getImageData(0, 0, cols, rows).data;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const i = (y * cols + x) * 4; if (D[i + 3] < 120) continue; const w = [D[i], D[i + 1], D[i + 2]]; set(x, y, w, hs(x, y) > 0.985 ? "'" : " ", mix(w, [255, 255, 255], 0.3)); }
  }
  const c = S.paint(); c.style.width = "100%"; c.style.height = (rows / 2) * ch + "px"; return c;
}

/* ---------- The machine: a tank to each side, pipes up to a gate in the middle, and a lever ---------- */
// st: t; a, b: how full each tank is; ink0, ink: the light in each; flow: how far along the pipes it's got;
// mix: how far the two have gone together; lever: 0 up to 1 down
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), INK = "#131a33";
export const MACHINE = {
  w: 560, h: 440, parts: [1], pad: 20, gate: [280, 176], tanks: [[86, 262], [474, 262]],
  draw(g, st) {
    const { t, a = 0, b = 0, flow = 0, mix: whirl = 0, lever = 0 } = st, P = rgb(st.ink), SKY = rgb(st.ink0 || "#74cef4"), X = 280, Y = 176;
    // what it stands on
    poly(g, [[14, 408], [44, 356], [516, 356], [546, 408], [530, 436], [30, 436]], "#3b4a72", INK, 7); poly(g, [[44, 356], [516, 356], [526, 374], [34, 374]], "#6f86ad"); path(g, [[34, 408], [526, 408]], "#25305a", 5);
    for (let i = 0; i < 9; i++) disc(g, 76 + i * 51, 422, 5, 5, (floor(t / 3) + i) % 9 < flow * 9 ? "#fff1a8" : "#62779f");
    // pipes, and what's running through them
    [[86, SKY, 1], [474, P, -1]].forEach(([x, c, d]) => {
      const way = []; for (let i = 0; i <= 16; i++) { const k = i / 16; way.push([x + d * (92 * k * k), 158 - 92 * sin(k * PI * 0.5) + (k > 0.5 ? (k - 0.5) * 120 : 0)]); }
      path(g, way, INK, 34); path(g, way, "#8a9cc0", 22); path(g, way, "#26325c", 12);
      if (flow > 0) path(g, way.slice(0, 2 + round(flow * 15)), blend(c, [255, 255, 255], 0.3 + 0.2 * sin(t)), 11);
    });
    // the gate: a ring of old stone round deep water
    disc(g, X, Y, 130, 130, "#56678f", INK, 8); disc(g, X, Y, 119, 119, "#8fa3c4"); disc(g, X, Y, 100, 100, "#3b4a72", INK, 7);
    for (let i = 0; i < 12; i++) { const q = i / 12 * TAU + 0.13, on = whirl > 0 ? (i + floor(t * 1.4)) % 3 === 0 : flow > i / 12; g.save(); g.translate(X + cos(q) * 109, Y + sin(q) * 109); g.rotate(q); box(g, -6, -11, 12, 22, on ? "#fff1a8" : "#4c5d88"); g.restore(); }
    disc(g, X, Y, 88, 88, blend([18, 30, 74], [255, 255, 255], whirl ** 3));
    for (let i = 0; i < 5; i++) { const r = 78 - i * 15 - (t * 0.8) % 15 * 0.6; if (r < 5) continue; const q = t * (0.05 + whirl * 0.5) + i * 0.9; g.lineCap = "round"; for (const [o, c] of [[0, SKY], [PI, P]]) { g.beginPath(); g.arc(X, Y, r, q + o, q + o + 1.7 + whirl); g.strokeStyle = blend(c, whirl > 0 ? [255, 255, 255] : [22, 36, 82], whirl > 0 ? whirl * 0.6 : 0.4); g.lineWidth = 8 + whirl * 6; g.stroke(); } }
    // the tanks: WOOPER's light in one, the other's in the other
    [[86, SKY, a], [474, P, b]].forEach(([x, c, full], n) => {
      box(g, x - 46, 160, 92, 198, "#1a2650"); const top = 344 - 168 * full;
      box(g, x - 40, 172, 80, 176, blend([24, 38, 80], c, 0.22));
      if (full > 0.02) { g.fillStyle = blend([20, 34, 78], c, 0.86); g.beginPath(); g.moveTo(x - 40, 348); for (let i = 0; i <= 8; i++) g.lineTo(x - 40 + i * 10, top + sin(t * 0.4 + i * 0.9 + n) * 4); g.lineTo(x + 40, 348); g.fill(); }
      for (let i = 0; i < 6; i++) { const k = (hs(i, n) + t * (0.012 + 0.03 * full)) % 1, y = 344 - k * 160; if (full < 0.05 || y > top + 6) disc(g, x - 28 + hs(i, n + 4) * 56 + sin(t * 0.2 + i) * 3, y, 4 + 3 * hs(i, 7), 4 + 3 * hs(i, 7), blend(c, [255, 255, 255], 0.45)); }
      // (a small light waits in each)
      const y = 268 + sin(t * 0.13 + n * 2) * 10; if (full < 0.4) { disc(g, x, y, 20, 20, blend([24, 38, 80], c, 0.7)); disc(g, x, y, 13, 13, blend(c, [255, 255, 255], 0.35)); disc(g, x - 4, y - 5, 5, 5, "#ffffff"); }
      path(g, [[x - 29, 184], [x - 29, 306]], blend(c, [255, 255, 255], 0.6), 6);
      for (const [y0, h] of [[142, 26], [340, 26]]) { box(g, x - 54, y0, 108, h, "#8a9cc0", INK, 6); box(g, x - 50, y0 + 3, 100, 6, "#c7d4e6"); }
      g.strokeStyle = INK; g.lineWidth = 6; g.strokeRect(x - 46, 168, 92, 172);
    });
    // the lever
    const q = -0.75 + lever * 1.5, lx = 372 + sin(q) * 66, ly = 372 - cos(q) * 66; box(g, 344, 364, 56, 20, "#25305a", INK, 5); path(g, [[372, 372], [lx, ly]], INK, 17); path(g, [[372, 372], [lx, ly]], "#c7d4e6", 9); disc(g, lx, ly, 17, 17, "#f0525c", INK, 6); disc(g, lx - 5, ly - 6, 5, 4, "#ffc9c4");
    // moss over the stone
    for (const [x, w] of [[60, 70], [176, 50], [440, 84]]) { poly(g, [[x, 356], [x + w, 356], [x + w * 0.86, 372], [x + w * 0.6, 364], [x + w * 0.34, 380], [x + w * 0.1, 366]], "#3f9a74"); path(g, [[x + 4, 358], [x + w - 4, 358]], "#8ad69a", 5); }
    path(g, [[162, 128], [154, 150], [160, 176], [150, 198]], "#3f9a74", 8); for (const [x, y] of [[148, 146], [166, 168], [146, 190]]) disc(g, x, y, 9, 6, "#8ad69a");
  },
};
