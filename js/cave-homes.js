// Whose place is whose in the fusion cave (js/cave.js): a home for each of the six, painted into the rock
// once (`still`), and what moves in them, drawn over that on a small sheet of cells of its own (`live`)
import { poly, disc, box, path, blend } from "./wreck-art.js";

const { sin, cos, max, min, round, floor, abs, PI } = Math, TAU = PI * 2, INK = "#131a33";
const cl = (v, a = 0, b = 1) => max(a, min(b, v)), hash = (i) => { const v = sin(i * 127.1 + 3.7) * 43758.5; return v - floor(v); };
export const PLATES = ["#ff8a7a", "#8fd6fa", "#9fe88a", "#c99bff", "#ffd45e"], CAPS = [[-112, -6, 42, "#f08ab6"], [-62, -34, 25, "#9df6ff"], [122, -4, 36, "#c99bff"]];

// Where everything stands, in pixels. L: the lie of the land (js/cave-art.js); foot: the lowest a foot goes, over the dock
export function places(W, H, L, foot) {
  const small = W < 760, u = min(H, W * (small ? 1.29 : 0.8)) / 760, reach = L.reach * W * (small ? 1.5 : 1), y = (v, up = 0) => min(v * H, foot - up);
  const P = small
    ? { arcper: [W * 0.25, H * 0.3], roper: [W * 0.79, H * 0.3], goleper: [W * 0.15, y(0.66)], gooper: [W * 0.27, y(0.78)], krookoper: [W * 0.84, y(0.72, 24 * u)], wailper: [W * 0.6, y(0.78)] }
    : { arcper: [W * 0.235, H * 0.352], roper: [W * 0.768, H * 0.36], goleper: [max(W * 0.088, 108 * u), y(W / H < 1.35 ? 0.705 : 0.735, 60 * u)], gooper: [reach - 126 * u, y(0.88)], krookoper: [W - reach * 0.5, y(0.81, 26 * u)], wailper: [W * 0.425, y(0.875)] };
  const s = (small ? [[0.29, 0.665], [0.5, 0.69], [0.71, 0.665]] : [[0.335, 0.775], [0.555, 0.8], [0.665, 0.775]]).map(([a, b]) => [a * W, y(b, 14 * u)]);
  return { W, H, L, foot, small, u, reach, home: P, size: small ? { arcper: 0.86, roper: 0.8, krookoper: 0.86, goleper: 0.9 } : {}, stones: s, edge: [[reach - 16 * u, s[0][1] - 8 * u], [W - reach + 16 * u, s[2][1] - 8 * u]], stage: [W / 2, y(small ? 0.71 : 0.815, 64 * u), W * (small ? 0.94 : W / H < 1.35 ? 0.64 : 0.5)], fall: [W / 2, (small ? 0.11 : 0.066) * W * 0.5, L.shore * H] };
}
// Drawing in one home's own measure, about where its owner stands
const by = (g, P, id, f) => { const [x, y] = P.home[id], k = P.u * (P.size[id] || 1); g.save(); g.translate(x, y); g.scale(k, k); f(g); g.restore(); };

// A shelf of rock out from the wall, mossy on top
function shelf(g, P, id, side) {
  by(g, P, id, () => {
    const far = (side < 0 ? P.home[id][0] : P.W - P.home[id][0]) / (P.u * (P.size[id] || 1)) + 30, s = side, top = 6, pts = [[-s * 150, top]], low = [30, 40, 26, 46, 34, 58, 42, 66, 54, 78, 62];
    for (let i = 0; i <= 10; i++) { const k = i / 10; pts.push([-s * 138 + s * k * (far + 138), top + low[i] * 0.86]); } pts.push([s * far, top]);
    poly(g, pts, "#2c4674", INK, 7);
    for (let i = 0; i < 8; i++) { const x = -s * 118 + s * i * ((far + 90) / 8), w = 34 + 20 * hash(i); poly(g, [[x, top + 12], [x + s * w, top + 12], [x + s * w * 0.7, top + 26 + 8 * hash(i + 5)], [x + s * 8, top + 22]], i % 2 ? "#3b5a8c" : "#4c6ea0"); }
    const a = min(-s * 150, s * far), b = max(-s * 150, s * far); box(g, a, top - 5, b - a, 15, "#2f8a72"); box(g, a, top - 5, b - a, 6, "#8ad69a");
    for (let i = 0; i < 15; i++) { const x = a + 14 + i * ((b - a) / 15), h = 8 + 14 * hash(i + 20); poly(g, [[x, top + 8], [x + 15, top + 8], [x + 8, top + 8 + h]], "#2f8a72"); }
    for (const [d, h] of [[-104, 62], [-40, 40], [52, 74]]) { const x = -d * s; path(g, [[x, top + 14], [x + 5, top + 14 + h * 0.5], [x - 2, top + 14 + h]], "#2f8a72", 5); for (let j = 1; j < 4; j++) disc(g, x + (j % 2 ? 7 : -6), top + 12 + (h * j) / 4, 6, 4, "#57b07c"); }
  });
}
export const GOO = [0, -4, 142, 25], RINGS = [0, -92, 112];

export function still(g, P) {
  shelf(g, P, "arcper", -1); shelf(g, P, "roper", 1);
  // ARCPER's: a gold ring standing on the rock, and a step up to it
  by(g, P, "arcper", () => {
    const [x, y, r] = RINGS;
    disc(g, x, y, r, r * 0.92, null, INK, 26); disc(g, x, y, r, r * 0.92, null, "#b97a24", 17); disc(g, x, y - 1, r + 2, r * 0.92 + 2, null, "#f2bd48", 8); disc(g, x, y - 2, r + 4, r * 0.92 + 4, null, "#fff0ae", 3.4);
    box(g, -84, -7, 168, 15, "#c7d4e6", INK, 5); box(g, -80, -5, 160, 5, "#ffffff"); box(g, -56, -19, 112, 13, "#dfe8f4", INK, 5); box(g, -52, -17, 104, 5, "#ffffff");
    for (const s of [-1, 1]) { box(g, s * 124 - 13, -44, 26, 48, "#c7d4e6", INK, 5); box(g, s * 124 - 9, -41, 7, 43, "#ffffff"); box(g, s * 124 - 18, -52, 36, 11, "#f2bd48", INK, 5); }
  });
  // ROPER's: a telly, a fridge and a fan, all plugged into one another
  by(g, P, "roper", () => {
    path(g, [[-56, 2], [-20, 14], [18, 0], [60, 12], [96, 0]], INK, 9); path(g, [[-56, 2], [-20, 14], [18, 0], [60, 12], [96, 0]], "#ffd45e", 5);
    path(g, [[-108, -92], [-128, -126]], INK, 7); path(g, [[-92, -92], [-72, -130]], INK, 7); disc(g, -128, -127, 6, 6, "#ffd45e", INK, 4); disc(g, -72, -131, 6, 6, "#ffd45e", INK, 4);
    box(g, -152, -92, 104, 92, "#b9487f", INK, 7); box(g, -147, -88, 94, 8, "#f08ab6"); box(g, -142, -78, 66, 58, "#0c2038", INK, 5); for (const y of [-68, -48]) disc(g, -61, y, 7, 7, "#ffd45e", INK, 3); box(g, -67, -34, 13, 4, INK); box(g, -67, -26, 13, 4, INK);
    box(g, 82, -146, 72, 148, "#c5d6e8", INK, 7); box(g, 87, -142, 13, 140, "#f4faff"); box(g, 82, -96, 72, 6, INK); box(g, 140, -128, 6, 22, "#62779f"); box(g, 140, -84, 6, 36, "#62779f"); for (const [x, y, c] of [[108, -74, "#ff7468"], [122, -60, "#ffd45e"], [104, -52, "#7fd49a"]]) box(g, x, y, 11, 11, c, INK, 3);
  });
  // GOLEPER's workshop: an arch of clay blocks with old writing on it, and the axle of a wheel
  by(g, P, "goleper", () => {
    for (const s of [-1, 1]) for (let j = 0; j < 4; j++) { box(g, s * 74 - 20, -26 - j * 27, 40, 27, j % 2 ? "#8a7898" : "#7b6a8a", INK, 5); box(g, s * 74 - 16, -23 - j * 27, 32, 5, "#b8a6c0"); }
    poly(g, [[-104, -112], [-92, -146], [92, -146], [104, -112]], "#8a7898", INK, 6); box(g, -88, -142, 176, 6, "#c9b9d0"); poly(g, [[-104, 6], [104, 6], [96, -4], [-96, -4]], "#5c4f72", INK, 5);
    const X = P.small ? -44 : 58; poly(g, [[X - 22, -144], [X + 22, -144], [X + 8, -178], [X - 8, -178]], "#7a5238", INK, 5);
  });
  // GOOPER's: a puddle of goo with a rim
  by(g, P, "gooper", () => {
    const [x, y, a, b] = GOO; disc(g, x, y + 4, a + 5, b + 5, "#3d2a78", INK, 5); disc(g, x, y, a, b, "#7a55c8"); disc(g, x - 8, y - 3, a * 0.8, b * 0.7, "#9a76e0"); disc(g, x - 30, y - 7, a * 0.4, b * 0.3, "#bd9ff4");
    for (const [q, h] of [[-122, 18], [-86, 27], [78, 27], [112, 17]]) { box(g, x + q, y + 10, 13, h, "#7a55c8"); disc(g, x + q + 6.5, y + 10 + h, 6.5, 6, "#7a55c8"); }
  });
  // KROOKOPER's beach: sand down to the water, a towel, shells and a sandcastle
  by(g, P, "krookoper", () => {
    const [X, Y] = P.home.krookoper, z = P.u * (P.size.krookoper || 1), r = (P.W - X) / z + 20, l = min(-70, -(X - (P.W - P.reach)) / z + 4), low = (P.H - Y) / z + 10;
    poly(g, [[l + 26, -52], [l + 96, -64], [r, -66], [r, low], [l + 14, low], [l - 2, 58], [l + 12, 8]], "#c99a62"); poly(g, [[l + 34, -46], [l + 100, -58], [r, -60], [r, 52], [l + 60, 58], [l + 20, 34]], "#e2bd82"); poly(g, [[l + 52, -40], [l + 110, -52], [r, -54], [r, -8], [l + 100, 2]], "#f3dba8");
    for (let i = 0; i < 16; i++) box(g, l + 60 + ((i * 83) % max(80, r - l - 80)), -30 + ((i * 47) % 84), 7, 4, i % 3 ? "#d3a870" : "#fff0c8");
    for (const [x, h] of [[l + 44, 28], [l + 66, 36], [l + 88, 28]]) { box(g, x, -10 - h, 19, h, "#d3a870", INK, 4); box(g, x + 2, -8 - h, 6, h - 4, "#f3dba8"); box(g, x - 3, -16 - h, 7, 8, "#d3a870", INK, 3); box(g, x + 14, -16 - h, 7, 8, "#d3a870", INK, 3); } path(g, [[l + 76, -60], [l + 76, -78]], INK, 4); poly(g, [[l + 76, -79], [l + 95, -72], [l + 76, -65]], "#ff7468", INK, 3);
    // the chair
    path(g, [[-44, 4], [30, 4], [70, -46]], INK, 19); path(g, [[-44, 4], [30, 4], [70, -46]], "#3fb0c4", 12); path(g, [[-42, 1], [28, 1], [66, -46]], "#a8ecf0", 4); for (const x of [-34, 26]) path(g, [[x, 10], [x - 5, 27]], INK, 7);
  });
  // stones to cross on
  const u = P.u; for (const [x, y] of P.stones) { g.save(); g.translate(x, y); g.scale(u, u); disc(g, 0, 15, 53, 13, "#a8e6e0"); poly(g, [[-46, 0], [46, 0], [36, 20], [-34, 20]], "#3f5c88", INK, 5); disc(g, 0, 0, 46, 11, "#57b07c", INK, 5); disc(g, -5, -3, 33, 6, "#8ad69a"); g.restore(); }
}

/* ---------- What moves. S: t (ticks), and how stirred up each thing is, from 1 down to 0 ---------- */
const TINTS = ["#74cef4", "#ff9ab8", "#ffe98a", "#9fe88a", "#c99bff"];
function screen(g, S) {
  const x = -140, y = -76, w = 62, h = 54, n = S.channel % 5, t = floor(S.t / 2), c = TINTS[(S.channel + 1) % 5];
  box(g, x, y, w, h, "#0e2a4a");
  if (S.tuning > 0.5) { for (let i = 0; i < 40; i++) box(g, x + hash(i + t * 7) * (w - 6), y + hash(i * 3 + t) * (h - 5), 7, 4, i % 2 ? "#e8f6ff" : "#62779f"); return; }
  if (S.inside) { // (whoever's in there)
    box(g, x, y, w, h, "#ff9a4d"); const b = S.t % 34 < 3; for (const q of [16, 40]) box(g, x + q, y + (b ? 22 : 15), 8, b ? 4 : 13, "#0e2a4a"); path(g, [[x + 22, y + 36], [x + 32, y + 41], [x + 43, y + 36]], "#0e2a4a", 5); for (let i = 0; i < 3; i++) box(g, x + hash(i + t) * 54, y + hash(i + t + 9) * 48, 6, 3, "#9df6ff"); return;
  }
  if (n === 0) { for (let i = 0; i < 8; i++) box(g, x + 4 + i * 7, y + h - 6 - 34 * abs(sin(S.t * 0.16 + i * 0.9)), 5, 34 * abs(sin(S.t * 0.16 + i * 0.9)) + 2, TINTS[i % 5]); }
  else if (n === 1) { path(g, Array.from({ length: 13 }, (_, i) => [x + 3 + i * 4.8, y + h / 2 + sin(i * 0.8 + S.t * 0.3) * 15]), "#7fe8d2", 5); }
  else if (n === 2) { box(g, x, y + 36, w, 18, "#2f8a72"); disc(g, x + 44, y + 15, 8, 8, "#ffe98a"); poly(g, [[x + 4, y + 36], [x + 20, y + 12], [x + 38, y + 36]], "#8fa8cf"); poly(g, [[x + 14, y + 21], [x + 20, y + 12], [x + 26, y + 21]], "#ffffff"); }
  else if (n === 3) { const k = (S.t * 0.7) % 74; for (let i = 0; i < 6; i++) box(g, x + ((i * 23 + S.t * 0.2) % 56), y + ((i * 17) % 46), 4, 4, "#e8f6ff"); poly(g, [[x + k - 12, y + 24], [x + k + 4, y + 28], [x + k - 12, y + 33]], c); }
  else { for (let i = 0; i < 4; i++) { const r = ((S.t * 0.5 + i * 9) % 36); disc(g, x + 31, y + 27, r, min(26, r * 0.85), null, TINTS[(i + floor((S.t * 0.5 + i * 9) / 36)) % 5], 5); } }
  box(g, x, y + ((S.t * 1.6) % h), w, 3, "#ffffff22");
}

export function live(g, P, S) {
  const t = S.t, u = P.u, [fx, fw, fy] = P.fall;
  // the waterfall, down through the opening into the pool behind the machine
  const w = fw * (1 + 0.45 * S.fall), n = 9;
  g.fillStyle = "#2f8fb4"; g.beginPath(); g.moveTo(fx - w * 0.86, -5); for (let i = 0; i <= 8; i++) g.lineTo(fx + w * (0.86 + 0.14 * i / 8) + sin(i * 1.7 + t * 0.5) * 3 * u, (fy + 14 * u) * i / 8); for (let i = 8; i >= 0; i--) g.lineTo(fx - w * (0.86 + 0.14 * i / 8) + sin(i * 1.9 - t * 0.5) * 3 * u, (fy + 14 * u) * i / 8); g.fill();
  for (let i = 0; i < n; i++) { const x = fx - w * 0.86 + (i + 0.5) * w * 1.72 / n, sp = 9 + 5 * hash(i), long = (70 + 110 * hash(i + 3)) * u; for (let j = -1; j < 3; j++) { const gap = 300 * u, y = ((t * sp * u * (1 + S.fall) + hash(i + 7) * gap) % gap) + j * gap; const a = max(0, y), b = min(fy + 10 * u, y + long); if (b > a) box(g, x - 3 * u, a, (i % 3 ? 5 : 8) * u, b - a, i % 3 === 0 ? "#d8fbff" : i % 3 === 1 ? "#7fd2e8" : "#4fb0d0"); } }
  for (let i = 0; i < 12; i++) { const q = hash(i + floor(t / 3) * 13), x = fx + (q - 0.5) * w * 3.1, r = (5 + 9 * hash(i + t)) * u * (1 + S.fall * 0.7); disc(g, x, fy + 10 * u - r * 0.5 * abs(sin(t * 0.4 + i)), r, r * 0.72, i % 3 ? "#d8fbff" : "#ffffff"); }
  if (S.fall > 0.05) { const R = 190 * u; ["#ff8a7a", "#ffd45e", "#9fe88a", "#8fd6fa", "#c99bff"].forEach((c, i) => { g.globalAlpha = 0.62 * S.fall; g.beginPath(); g.ellipse(fx, fy, R - i * 9 * u, (R - i * 9 * u) * 0.9, 0, PI, TAU); g.lineWidth = 9 * u; g.strokeStyle = c; g.stroke(); }); g.globalAlpha = 1; }

  by(g, P, "arcper", () => {
    // light running round the ring, the plates along the step, and a flame in each lamp
    const [x, y, r] = RINGS, speed = t * (0.03 + 0.5 * S.ring), many = S.ring > 0.05 ? 7 : 2; for (let i = 0; i < many; i++) { const q = speed + (i / many) * TAU; g.beginPath(); g.ellipse(x, y - 1, r + 1, r * 0.92 + 1, 0, q, q + 0.26 + 0.2 * S.ring); g.lineWidth = 11; g.lineCap = "butt"; g.strokeStyle = S.ring > 0.05 ? TINTS[i % 5] : "#fffbe0"; g.stroke(); }
    if (S.ring > 0.05) { g.globalAlpha = 0.34 * S.ring; disc(g, x, y, r - 10, r * 0.92 - 10, "#fff3b0"); g.globalAlpha = 1; }
    PLATES.forEach((c, i) => { const on = S.plates > 0 ? cl(S.plates * 6 - i) * (0.6 + 0.4 * sin(t * 0.8 + i)) : 0.1 * (1 + sin(t * 0.07 + i)); poly(g, [[-76 + i * 32, 9], [-52 + i * 32, 9], [-49 + i * 32, 30], [-79 + i * 32, 30]], blend([1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16)), [255, 255, 255], on * 0.8), INK, 4); });
    for (const s of [-1, 1]) { const h = 17 + 4 * sin(t * 0.7 + s) + 14 * S.ring; poly(g, [[s * 124 - 11, -53], [s * 124 - 7, -53 - h * 0.6], [s * 124 + sin(t * 0.5 + s) * 3, -55 - h], [s * 124 + 8, -53 - h * 0.55], [s * 124 + 11, -53]], "#ff9a4d"); poly(g, [[s * 124 - 6, -53], [s * 124, -53 - h * 0.62], [s * 124 + 6, -53]], "#ffe98a"); }
  });
  by(g, P, "roper", () => {
    screen(g, S); const k = (t * 0.02) % 1; disc(g, -56 + 152 * k, 2 + 10 * sin(k * TAU * 1.25), 5, 5, "#fffbe0");
    if (S.fridge > 0.04) { const o = min(1, S.fridge * 2.4); box(g, 86, -88, 62, 86, "#dff6ff"); for (const y of [-62, -34]) box(g, 86, y, 62, 4, "#8fb6d0"); for (const [x, y, c] of [[96, -75, "#ff7468"], [114, -78, "#7fd49a"], [130, -73, "#ffd45e"], [98, -47, "#c99bff"], [122, -49, "#8fd6fa"], [106, -18, "#f08ab6"]]) box(g, x, y, 11, 13, c, INK, 3); poly(g, [[82, -92], [82 - 46 * o, -84], [82 - 46 * o, 8], [82, 0]], "#c5d6e8", INK, 6); }
  });
  by(g, P, "goleper", () => {
    // the wheel, and the old writing on the arch
    const q = S.turn, hot = max(S.gear, S.arch), X = P.small ? -44 : 58; for (let i = 0; i < 8; i++) { const a = q + (i / 8) * TAU; disc(g, X + cos(a) * 33, -182 + sin(a) * 33, 8, 8, "#b9803f", INK, 4); } disc(g, X, -182, 32, 32, "#c98f4a", INK, 5); disc(g, X, -182, 25, 25, "#e8b566"); for (let i = 0; i < 4; i++) { const a = q + (i / 4) * PI; path(g, [[X - cos(a) * 23, -182 - sin(a) * 23], [X + cos(a) * 23, -182 + sin(a) * 23]], "#a86f34", 6); } disc(g, X, -182, 9, 9, hot > 0.1 ? "#d8fff6" : "#7a4a2a", INK, 4);
    for (let i = 0; i < 7; i++) { const on = max(0.18 + 0.12 * sin(t * 0.06 + i), hot > 0.04 ? cl(hot * 1.6) * (0.65 + 0.35 * sin(t * 0.5 - i)) : 0), c = blend([88, 74, 106], [140, 255, 232], on), x = -66 + i * 22; box(g, x - 3, -132, 6, 16, c); if (i % 2) box(g, x - 8, -128, 16, 5, c); else box(g, x - 8, -121, 16, 5, c); }
  });
  by(g, P, "gooper", () => {
    // its mushrooms give when they're bounced on; the goo bubbles
    CAPS.forEach(([x, y, r, c], i) => { const k = S.caps[i], s = 1 - 0.42 * k * abs(cos(k * 9)), top = y - r * 0.95 * s; box(g, x - r * 0.2, top, r * 0.4, y - top, "#e4d8ee", INK, 4); g.beginPath(); g.ellipse(x, top + r * 0.12, r * (1 + 0.22 * (1 - s)), r * 0.78 * s, 0, PI, TAU); g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = "round"; g.stroke(); g.beginPath(); g.ellipse(x - r * 0.2, top + r * 0.02, r * 0.5, r * 0.5 * s, 0, PI, TAU); g.fillStyle = "#ffffff44"; g.fill(); for (const o of [-0.5, 0.02, 0.5]) disc(g, x + o * r, top - r * (o ? 0.16 : 0.4) * s, r * 0.13, r * 0.1 * s, "#fff4ff"); });
    for (let i = 0; i < 5; i++) { const k = (t * 0.021 + hash(i)) % 1, x = GOO[0] + (hash(i + floor(t * 0.021 + hash(i)) * 5) - 0.5) * GOO[2] * 1.4, r = 9 * min(1, k * 1.5) * (1 + S.goo); if (k < 0.8) { disc(g, x, GOO[1] - r * 0.4, r, r, "#b48af0", "#5a3ba0", 3); disc(g, x - r * 0.3, GOO[1] - r * 0.8, r * 0.3, r * 0.3, "#ffffff"); } }
  });
  by(g, P, "krookoper", () => {
    // the umbrella, that shuts and opens again
    const k = 1 - S.brolly, x = 96, y = -178, r = 104 * (0.16 + 0.84 * k), h = 62 + 46 * (1 - k), sway = sin(t * 0.05) * 3; path(g, [[x, 26], [x + sway, y + 8]], INK, 12); path(g, [[x, 26], [x + sway, y + 8]], "#e8dcc0", 6);
    const X = x + sway, rib = (v) => (g2) => { for (let j = 0; j <= 6; j++) { const q = ((g2 ? 6 - j : j) / 6) * PI * 0.5; g.lineTo(X + (v - X) * sin(q), y + h * (1 - cos(q))); } }; for (const i of [0, 4, 1, 3, 2]) { const a = X - r + (i * 2 * r) / 5, b = a + (2 * r) / 5; g.beginPath(); rib(a)(false); for (let j = 1; j < 5; j++) g.lineTo(a + ((b - a) * j) / 5, y + h - 9 * sin((j / 5) * PI)); rib(b)(true); g.closePath(); g.fillStyle = i % 2 ? "#fff1d8" : "#f0605a"; g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = "round"; g.stroke(); } disc(g, X, y - 2, 6, 7, "#ffd45e", INK, 4);
  });
  // the crystals that ring
  for (const [i, s] of [S.gems[0], S.gems[1]].entries()) if (s > 0.03) { const x = i ? P.W - 0.09 * P.H : 0.1 * P.H, y = (P.L.bank - 0.07) * P.H; g.globalAlpha = s * 0.8; for (const k of [0, 0.35]) if (1 - s > k) disc(g, x, y, (30 + 170 * (1 - s - k)) * u, (26 + 140 * (1 - s - k)) * u, null, i ? "#ffc4dc" : "#dcc4ff", 7 * u); g.globalAlpha = 1; }
  // the stage, up out of the pool
  if (S.stage > 0.01) {
    const [x, y, w] = P.stage, d = (1 - S.stage) * 120 * u, h = 46 * u, a = w / 2; g.save(); g.beginPath(); g.rect(0, 0, P.W, y + h * 1.5); g.clip();
    poly(g, [[x - a * 0.88, y - h * 0.62 + d], [x + a * 0.88, y - h * 0.62 + d], [x + a, y + h * 0.5 + d], [x - a, y + h * 0.5 + d]], "#4a6a9c", INK, 6 * u); poly(g, [[x - a * 0.86, y - h * 0.54 + d], [x + a * 0.86, y - h * 0.54 + d], [x + a * 0.9, y - h * 0.3 + d], [x - a * 0.9, y - h * 0.3 + d]], "#7f9fcc");
    box(g, x - a, y + h * 0.5 + d, w, h * 0.9, "#2b3f6e", INK, 6 * u); for (let i = 0; i < 13; i++) { const lit = S.show > 0.5 && (i + floor(t / 6)) % 3 === 0; disc(g, x - a + (i + 0.5) * w / 13, y + h * 0.92 + d, 7 * u, 7 * u, lit ? "#ffffff" : TINTS[i % 5], INK, 3 * u); }
    for (const [k, o] of [[-0.98, 60], [0.2, 90], [0.62, 70]]) { box(g, x + a * k, y + h * 0.42 + d, o * u, 9 * u, "#2f8a72"); box(g, x + a * k, y + h * 0.42 + d, o * u, 4 * u, "#8ad69a"); } g.restore();
    if (S.stage < 1 || S.show > 0.1) for (let i = 0; i < 16; i++) disc(g, x - a + (i + 0.5 + 0.3 * sin(t * 0.3 + i)) * w / 16, y + h * 1.45, (9 + 5 * hash(i)) * u, 5 * u, "#d8fff6");
  }
  // coloured light, down from the roof when they play
  if (S.show > 0.01) S.beams.forEach(([x, y, c, on], i) => { const top = P.W / 2 + (x - P.W / 2) * 0.35, a = (0.1 + 0.16 * on) * S.show, r = (62 + 26 * on) * u; g.globalAlpha = a; poly(g, [[top - 12 * u, 0], [top + 12 * u, 0], [x + r, y], [x - r, y]], c); disc(g, x, y, r, r * 0.24, c); g.globalAlpha = 1; });
}

// What can be clicked, and what it's called
export function spots(P) {
  const o = [], put = (id, name, x, y, w, h) => o.push({ id, name, x: x - w / 2, y: y - h / 2, w, h }), inn = (home, id, name, x, y, w, h) => { const [X, Y] = P.home[home], k = P.u * (P.size[home] || 1); put(id, name, X + x * k, Y + y * k, w * k, h * k); };
  for (const s of [0, 1]) put("gem" + s, s ? "Rose crystals" : "Violet crystals", s ? P.W - 0.07 * P.H : 0.08 * P.H, (P.L.bank - 0.09) * P.H, 0.16 * P.H, 0.16 * P.H);
  put("fall", "Waterfall", P.fall[0], P.fall[2] * 0.36, P.fall[1] * 2.4, P.fall[2] * 0.6);
  inn("arcper", "ring", "Gold ring", 0, -92, 244, 214); inn("arcper", "plates", "Colored plates", 0, 19, 170, 34);
  inn("roper", "tv", "TV", -100, -48, 108, 100); inn("roper", "fridge", "Fridge", 118, -72, 78, 150);
  inn("goleper", "gear", "Clay wheel", P.small ? -44 : 58, -184, 86, 84); inn("goleper", "arch", "Old writing", P.small ? 36 : -36, -126, 130, 40);
  CAPS.forEach(([x, y, r], i) => inn("gooper", "cap" + i, ["Pink mushroom", "Blue mushroom", "Purple mushroom"][i], x, y - r * 0.75, r * 2.2, r * 1.9));
  inn("krookoper", "brolly", "Umbrella", 96, -148, 200, 80);
  return o.map((s) => { const x = max(0, s.x), r = min(P.W, s.x + s.w), y = max(0, s.y); return { ...s, x, y, w: r - x, h: s.y + s.h - y }; });
}
