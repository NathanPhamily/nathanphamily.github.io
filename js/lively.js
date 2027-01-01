// What a button does while it's pointed at (or reached with the keyboard): a small scene of its own, in
// flat pixels, painted inside it behind the words. Each task has one and no two are alike; js/press.js
// says what a press does. Under the words only the quiet tones are used, held to a readable contrast
const PX = 3, SMALL = 2, IN = 260, OUT = 130, FPS = 14;
const calm = matchMedia("(prefers-reduced-motion: reduce)"), plain = matchMedia("(forced-colors: active)"), root = document.documentElement;
const { sin, cos, abs, floor, round, max, min, PI, hypot } = Math, TAU = PI * 2;
const mod = (a, n) => ((a % n) + n) % n, rnd = (n) => { const s = sin(n * 91.7 + 3.1) * 43758.5; return s - floor(s); };

/* ---------- Colours ---------- */
const DEEP = [9, 24, 38], WHITE = [255, 255, 255];
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const light = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return r * 0.2126 + g * 0.7152 + b * 0.0722; };
const contrast = (a, b) => { a = light(a); b = light(b); return (max(a, b) + 0.05) / (min(a, b) + 0.05); };
const read = (s) => { const n = s.match(/[\d.]+/g).slice(0, 3).map(Number); return s.startsWith("color(") ? n.map((v) => v * 255) : n; };
// (a tone the words can be read on: taken darker or paler until they can)
function under(c, inks, dark) { for (let i = 0; i < 24 && inks.some((k) => contrast(c, k) < 4.7); i++) c = mix(c, dark ? [0, 0, 0] : WHITE, 0.1); return c; }

/* ---------- The brush ---------- */
// Tones: 0 the ground, 1 a little off it, 2 the scene's colour, 3 its second one, 4 pale, or a colour of its own
const rows = (S, art, x, y, k) => art.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] !== ".") S.put(x + i, y + j, typeof k === "object" ? k[row[i]] : k); });
const line = (S, x0, y0, x1, y1, k) => { const n = max(abs(x1 - x0), abs(y1 - y0), 1); for (let i = 0; i <= n; i++) S.put(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, k); };
const ring = (S, x, y, r, k, flat = 1) => { const n = max(8, round(r * 7)); for (let i = 0; i < n; i++) S.put(x + cos((i / n) * TAU) * r, y + sin((i / n) * TAU) * r * flat, k); };
const disc = (S, x, y, r, k) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (hypot(i, j) <= r + 0.2) S.put(x + i, y + j, k); };
// A path walked along: [[x, y], …], u from 0 to 1
const along = (pts, u) => { const L = pts.slice(1).map((p, i) => abs(p[0] - pts[i][0]) + abs(p[1] - pts[i][1])); let d = u * L.reduce((a, b) => a + b, 0); for (let i = 0; i < L.length; i++) { if (d <= L[i]) return [0, 1].map((j) => pts[i][j] + ((pts[i + 1][j] - pts[i][j]) * d) / (L[i] || 1)); d -= L[i]; } return pts[pts.length - 1]; };
// Round the edge, for what runs about it
const rim = (S, d) => { const a = S.w - 3, b = S.h - 3; d = mod(d, 2 * (a + b)); return d < a ? [1 + d, 1] : d < a + b ? [1 + a, 1 + d - a] : d < 2 * a + b ? [1 + a - (d - a - b), 1 + b] : [1, 1 + b - (d - 2 * a - b)]; };
const around = (S) => 2 * (S.w + S.h - 6);
// Where a picture can go: to the right of the words if there's room, or right in the middle behind them
const spot = (S, wide) => (S.free >= wide + 3 ? S.w - wide - 3 : round((S.w - wide) / 2));
const HEART = [".1.1.", "11111", "11111", ".111.", "..1.."], MAIL = ["111111111", "1a11111a1", "11a111a11", "111a1a111", "1111a1111", "111111111"], ARROW = [".111.", ".111.", ".111.", "11111", ".111.", "..1.."];
const CAR = ["....11111....", "...1b1.1b1...", ".11111111111.", "1111111111111", "1111111111111", "..22.....22.."];

/* ---------- The scenes: [colour, second colour, how it comes in, what it paints] ---------- */
const chevrons = (d) => (S) => { for (let x = -8; x < S.w + 8; x += 9) for (let y = 0; y < S.h; y++) { const k = abs(y - (S.h - 1) / 2); for (const o of [0, 1]) S.put(mod(x + d * S.t * 14 - d * k * 0.7 + o, S.w + 9) - 4, y, o ? 2 : 1); } };
const tracks = (seed, bend) => (S) => {
  for (let i = 0; i < 4; i++) {
    const y = round(2 + (i * (S.h - 5)) / 3), y2 = min(S.h - 2, max(1, y + (i % 2 ? -1 : 1) * bend)), x = round(S.w * (0.2 + 0.6 * rnd(i + seed))), pts = [[0, y], [x, y], [x + abs(y2 - y), y2], [S.w - 1 - i * 2, y2]];
    for (let j = 1; j < pts.length; j++) line(S, ...pts[j - 1], ...pts[j], 1);
    S.put(...pts[3], 3); const [a, b] = along(pts, mod(S.t * 0.55 + i * 0.27, 1)); S.box(a - 1, b, 3, 1, 2); S.put(a + 1, b, 3);
  }
};
const steps = (art, way) => (S) => { for (let i = 0; i < 2 + S.w / 14; i++) { const x = mod(i * 14 + way * S.t * 9, S.w + 14) - 8; rows(S, art, x, i % 2 ? 1 : S.h - art.length - 1, 2); } };
const lap = (way) => (S) => { const n = around(S); for (let j = 0; j < 2; j++) for (let i = 0; i < 12; i++) S.put(...rim(S, way * (S.t * 46 - i) + (j * n) / 2), i < 3 ? 3 : i < 8 ? 2 : 1); };
const lamps = (which) => (S) => { for (let i = 0; i < 3; i++) { const x = round((S.w * (i + 0.5)) / 3), on = i === which; disc(S, x, S.h - 3, 1, on ? 3 : 1); if (on) for (let r = 4; r < S.h + 6; r += 4) { const R = mod(r + S.t * 9, S.h + 6); for (let a = -0.7; a <= 0.7; a += 0.05) S.put(x + sin(a) * R, S.h - 3 - cos(a) * R, R > 9 ? 1 : 2); } } };
const words = (S, tint) => { for (let y = 1, i = 0; y < S.h - 1; y += 3, i++) { const n = 5 + rnd(i + floor(S.t / 2.4)) * (S.w * 0.55), k = min(n, mod(S.t, 2.4) * 60 - i * 9), x0 = 2 + floor(rnd(i + 5) * 3) * 3; for (let x = 0; x < k; x++) if (rnd(x * 3 + i * 17) > 0.2) S.put(x0 + x, y, x < 3 ? 3 : tint); if (k > 0 && k < n) S.box(x0 + k, y - 1, 1, 2, 4); } };
const bubbles = (S, n, up = 1, k = 2) => { for (let i = 0; i < n; i++) { const y = S.h - mod(S.t * (7 + rnd(i) * 8) * up + rnd(i + 20) * S.h * 2, S.h + 6), x = rnd(i + 40) * S.w + sin(S.t * 3 + i) * 1.2; i % 3 ? S.put(x, y, k) : ring(S, x, y, 1.3, k); } };
const range = (S, base, tall, seed, k, top) => { for (let x = 0; x < S.w; x++) { let y = 0; for (let i = 0; i < 1 + S.w / 22; i++) { const c = (i + 0.5 + (rnd(i + seed) - 0.5) * 0.6) * 22; y = max(y, tall * (0.65 + 0.35 * rnd(i + seed + 9)) - abs(x - c) * 0.7); } for (let j = 0; j < y; j++) S.put(x, base - j, top && j > y - 3 && y > tall * 0.45 ? top : k); } };
const strip = (S, k) => { for (let x = 0; x < S.w; x++) { const on = mod(x - S.t * 16, 8); if (on < 4) { S.box(x, 1, 1, 2, k); S.box(x, S.h - 3, 1, 2, k); } } };

const SCENES = {
  // Places
  pond: ["#5cc0e0", "#f7a9c0", "up", (S) => { for (let i = 0; i < 3; i++) { const r = mod(S.t * 7 + i * 7, 21); ring(S, S.m.x, S.m.y, r, r > 14 ? 1 : 2, 0.5); } const x = spot(S, 9), y = S.h - 5 + round(sin(S.t * 3) * 0.7); rows(S, ["....f....", "...fff...", ".ggggggg.", "gggggg.gg", ".ggggggg."], x, y - 1, { g: "#62b466", f: 3 }); }],
  dex: ["#57cfc4", "#ffd166", "down", (S) => { for (let y = 0; y < S.h; y += 2) S.box(0, y, S.w, 1, 1); const y = mod(S.t * 12, S.h + 5); S.box(0, y, S.w, 1, 2); const x = spot(S, 11); for (let i = 0; i < 4; i++) { const on = mod(floor(S.t * 3), 4) === i; S.box(x + (i % 2) * 6, 3 + (i > 1) * 5, 5, 4, on ? 3 : 2); } }],
  post: ["#69b2de", "#ec7368", "left", (S) => { for (let x = 0; x < S.w; x++) { const k = mod(x + S.t * 14, 12), c = k < 4 ? 3 : k < 6 ? 4 : k < 10 ? 2 : 4, k2 = mod(x - S.t * 14, 12), c2 = k2 < 4 ? 3 : k2 < 6 ? 4 : k2 < 10 ? 2 : 4; S.put(x, 0, c); S.put(x, S.h - 1, c2); } const u = mod(S.t * 0.5, 1), x = S.free > 16 ? S.w - S.free + 2 + u * (S.free - 12) : -10 + u * (S.w + 12), y = round((S.h - 6) / 2 + sin(u * 7) * 2); rows(S, MAIL, x, y, { 1: 4, a: 3 }); for (let i = 2; i < 9; i += 2) S.put(x - i, y + 3, 1); }],
  menu: ["#86aee4", "#ffd166", "blinds", (S) => { const on = mod(floor(S.t * 2.6), 4); for (let i = 0; i < 4; i++) { const y = 1 + round((i * (S.h - 3)) / 3), n = i === on ? S.w - 6 : S.w - 14 - i * 3; S.box(3, y, n, 1, i === on ? 2 : 1); if (i === on) S.put(1, y, 3); } }],
  github: ["#4fc470", "#b8f29a", "right", (S) => { for (let x = 1; x < S.w - 2; x += 4) for (let y = 1; y < S.h - 2; y += 4) { const n = rnd(x * 7 + y), on = S.t * 1.8 > n * 1.6 + (x / S.w) * 0.8; if (on) S.box(x, y, 3, 3, n > 0.8 && mod(S.t + n * 5, 2) < 1 ? 3 : n > 0.42 ? 2 : 1); } }],
  linkedin: ["#5b9ff0", "#dbeaff", "iris", (S) => { const P = [0, 1, 2, 3, 4, 5].map((i) => [round(((i + 0.5) / 6) * S.w), round(2 + rnd(i * 3 + 2) * (S.h - 5))]), n = S.t * 3.2; P.forEach((p, i) => { if (i && n > i - 1) { const k = min(1, n - i + 1), q = P[i - 1]; line(S, q[0], q[1], q[0] + (p[0] - q[0]) * k, q[1] + (p[1] - q[1]) * k, 2); } if (n > i) disc(S, ...p, mod(floor(n), 6) === i ? 2 : 1, mod(floor(n), 6) === i ? 3 : 2); }); }],
  // The ruins, and the cave behind them: a door of light, a way back up, who WOOPER can mix with, and the lever
  tunnel: ["#5cc6e8", "#e8fbff", "iris", (S) => { const x = S.w * 0.5, y = S.h * 0.5; for (let i = 0; i < 5; i++) { const u = mod(S.t * 0.55 + i / 5, 1); ring(S, x, y, 2 + u * u * S.w * 0.62, u > 0.6 ? 2 : 1, 0.55); } bubbles(S, 5, 1.4, 3); }],
  halo: ["#e8d48a", "#ffffff", "down", (S) => { const x = spot(S, 9) + 4; ring(S, x, 3 + sin(S.t * 3), 5, 3, 0.35); for (let i = 0; i < 4 + S.w / 12; i++) { const X = rnd(i) * S.w, y = mod(S.t * 9 + rnd(i + 9) * 30, S.h + 6) - 3; S.put(X, y, 3); S.put(X - 1, y, 2); S.put(X + 1, y, 2); S.put(X, y - 1, 2); S.put(X, y + 1, 2); } }],
  bolts: ["#ff9a4a", "#9df0ff", "blinds", (S) => { const f = floor(S.t * 7); for (let j = 0; j < 3; j++) { if ((f + j) % 3 === 0) continue; let x = S.w * rnd(j + f * 3), y = 0; while (y < S.h) { const X = x + (rnd(y + f + j * 7) - 0.5) * 9, Y = y + 3; line(S, x, y, X, Y, 3); line(S, x + 1, y, X + 1, Y, 2); x = X; y = Y; } } }],
  dunes: ["#e0a868", "#ff7b72", "left", (S) => { for (let x = 0; x < S.w; x++) { const a = S.h * 0.5 + sin(x * 0.17 + S.t * 1.7) * 2.2, b = S.h * 0.74 + sin(x * 0.11 - S.t * 1.3 + 2) * 2; for (let y = round(a); y < S.h; y++) S.put(x, y, y === round(a) ? 2 : y >= b ? (y === round(b) ? 3 : 0) : 1); } for (let i = 0; i < 9; i++) S.put(mod(rnd(i) * 90 + S.t * (18 + rnd(i + 3) * 14), S.w), S.h * 0.44 * rnd(i + 7), 2); }],
  spout: ["#6db6f5", "#e8fbff", "up", (S) => { const x = spot(S, 9) + 4, top = 2 + sin(S.t * 5); S.box(x - 1, top, 3, S.h, 2); S.box(x, top, 1, S.h, 4); for (let i = 0; i < 18; i++) { const u = mod(S.t * 1.3 + rnd(i), 1), s = i % 2 ? 1 : -1; S.put(x + s * u * 12 * (0.5 + rnd(i + 4)), top - sin(u * 2.6) * 2 + u * u * S.h, u < 0.4 ? 4 : 2); } S.box(0, S.h - 1, S.w, 1, 1); }],
  glyphs: ["#63d8c8", "#ffe28a", "corner", (S) => { for (let i = 0, x = 2; x < S.w - 4; i++, x += 8) for (let y = 2, j = 0; y < S.h - 4; j++, y += 7) { const on = mod(S.t * 1.6 - i * 0.35 - j * 0.5, 2.4) < 0.9, k = on ? 3 : 1; S.box(x, y, 5, 1, k); S.box(x, y + 4, 5, 1, k); S.box(x, y, 1, 5, k); S.box(x + 4, y, 1, 5, k); if (on) S.put(x + 2, y + 2, 4); } }],
  slime: ["#b69af0", "#9ff08a", "down", (S) => { for (let x = 0; x < S.w; x++) { const d = 2 + sin(x * 0.5) + (mod(x, 9) < 4 ? (1 + sin(S.t * 1.8 + floor(x / 9) * 2)) * S.h * 0.3 : 0); for (let y = 0; y < d; y++) S.put(x, y, y > d - 2 ? 3 : 2); } bubbles(S, 4, -0.6, 3); }],
  lever: ["#ffca3a", "#ff6b5a", "left", (S) => { const u = min(1, S.t * 1.5), a = -0.9 + u * 1.8 + (u === 1 ? sin(S.t * 14) * 0.06 : 0), x = spot(S, 11) + 5, y = S.h - 2, L = S.h - 5; for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, n = u * (S.w / 2 - 6); S.box(i ? S.w - n : 0, 0, n, S.h, 1); for (let k = 0; k < 4; k++) S.put(i ? S.w - n - 1 : n, rnd(k + floor(S.t * 9)) * S.h, s > 0 ? 3 : 2); } S.box(x - 4, y, 9, 2, 2); line(S, x, y, x + sin(a) * L, y - cos(a) * L, 4); disc(S, round(x + sin(a) * L), round(y - cos(a) * L), 1, 3); }],
  easel: ["#8fd0f0", "#ff9ab8", "right", (S) => { for (let i = 0; i < 4; i++) { const n = max(0, min(1, S.t * 1.5 - i * 0.3)) * S.w, y = 1 + i * (S.h / 4); for (let x = 0; x < n; x++) S.put(x, y + sin(x * 0.3 + i) * 1.2, i % 2 ? 3 : 2); } }],
  // Papers
  resume: ["#d8c48e", "#69b2de", "up", (S) => { if (S.free < 16) { const n = min(S.w - 4, mod(S.t, 2.4) * 40); for (let y = 1; y < S.h; y += 3) S.box(2, y, y > S.h - 3 ? n : S.w - 4 - (y % 4) * 3, 1, y > S.h - 3 ? 3 : 1); S.box(2 + n, S.h - 3, 1, 2, 4); return; } const w = 12, x = spot(S, w), T = mod(S.t, 2.6) * 26; S.box(x, 1, w, S.h, 4); for (let i = 0; i < 5; i++) { const n = min(w - 4, T - i * 9); if (n > 0) S.box(x + 2, 3 + i * 2, i === 4 ? n * 0.6 : n, 1, i ? 1 : 3); if (n > 0 && n < w - 4) line(S, x + 2 + n, 3 + i * 2, x + 5 + n, i * 2, 3); } }],
  save: ["#6ccaa4", "#fff1b8", "down", (S) => { for (let i = 0; i < 1 + S.w / 12; i++) rows(S, ARROW, 3 + i * 12, mod(S.t * 13 + rnd(i) * 20, S.h + 7) - 6, i % 2 ? 1 : 2); const k = mod(S.t, 1) < 0.2 ? 1 : 0; S.box(1, S.h - 1, S.w - 2, 1, 3); S.box(1, S.h - 3 + k, 1, 3, 3); S.box(S.w - 2, S.h - 3 + k, 1, 3, 3); }],
  vcard: ["#e2996a", "#fff1d8", "right", (S) => { if (S.free < 16) return void SCENES.card[3](S); const w = min(17, S.free - 3), x = S.w - w - 2, y = 2 + round(max(0, 1 - S.t * 3) * 8); S.box(x, y, w, S.h - 4, 4); disc(S, x + 4, y + 3, 1, 3); S.box(x + 2, y + 6, 5, 2, 2); for (let i = 0; i < 3; i++) S.box(x + 9, y + 2 + i * 2, min(6 - i, max(0, S.t * 12 - i * 3)), 1, i ? 1 : 2);  }],
  copy: ["#b6a0ea", "#fff6d8", "corner", (S) => { const k = round(abs(sin(S.t * 2.4)) * 4), x = round(S.w / 2) - 8, y = 1; for (const [a, c, e] of [[-3, 1, 1], [k, 2, 1]]) { S.box(x + a + 2, y + max(0, a / 2), 13, S.h - 5, e); for (let i = 0; i < 13; i++) { S.put(x + a + 2 + i, y + max(0, a / 2), c); S.put(x + a + 2 + i, y + max(0, a / 2) + S.h - 6, c); } } }],
  address: ["#f0ca68", "#fff6d8", "left", (S) => { const n = around(S), d = S.t * 34; for (let i = 0; i < n; i += 4) S.put(...rim(S, i), 1); for (let i = 4; i < 26; i += 3) S.put(...rim(S, d - i), i < 14 ? 2 : 1); for (const i of [0, 1, 2]) { const [x, y] = rim(S, d - i); S.box(x - (i ? 1 : 0), y - (i ? 1 : 0), i ? 3 : 1, i ? 3 : 1, i ? 3 : 4); } }],
  send: ["#e8757c", "#fff1d8", "right", (S) => { for (let j = 0; j < 4; j++) for (let x = 0; x < S.w * 0.6; x++) S.put(x, 2 + j * 3 + round(sin(x * 0.5 + S.t * 7)), j % 2 ? 1 : 2); ring(S, S.w - 9, S.h / 2 - 0.5, 5, 3); ring(S, S.w - 9, S.h / 2 - 0.5, 3, 2); }],
  plan: ["#6f9cf0", "#e6f0ff", "corner", (S) => { for (let x = 0; x < S.w; x += 5) S.box(x, 0, 1, S.h, 1); for (let y = 2; y < S.h; y += 5) S.box(0, y, S.w, 1, 1); const P = [[5, S.h - 4], [5, 4], [S.w * 0.4, 4], [S.w * 0.4, S.h - 6], [S.w - 6, S.h - 6], [S.w - 6, 4]], n = min(1, mod(S.t, 3) / 2); for (let i = 0; i <= n * 90; i++) S.put(...along(P, i / 90), 2); disc(S, ...along(P, n).map(round), 1, 3); }],
  // Home's own
  tour: ["#f09a5c", "#fff1d8", "left", (S) => { strip(S, 2); const n = 1 - mod(S.t, 3) / 3; S.box(0, S.h - 1, S.w * n, 1, 3); if (S.free > 14) { const x = S.w - 9, y = S.h / 2 - 0.5; ring(S, x, y, 3, 2); line(S, x, y, x + sin(S.t * 4) * 2, y - cos(S.t * 4) * 2, 3); } }],
  // A dotted way from one place to the next, and somebody walking it
  trail: ["#7fc98a", "#ffd166", "left", (S) => { const P = [[1, S.h - 4], [S.w * 0.3, S.h - 4], [S.w * 0.3, 3], [S.w * 0.62, 3], [S.w * 0.62, S.h - 4], [S.w - 4, S.h - 4]].map((p) => p.map(round)), u = min(1, mod(S.t * 0.42, 1.25)), N = 40; for (let i = 0; i <= N; i++) { const [x, y] = along(P, i / N); if (i % 2) S.put(x, y, i / N < u ? 2 : 1); } P.forEach(([x, y], i) => { if (i % 2 === 0 || i === 5) rows(S, [".1.", "111", ".1."], x - 1, y - 1, i / 5 <= u + 0.05 ? 3 : 1); }); const [x, y] = along(P, u); S.box(x - 1, y - 2 - (mod(S.t * 6, 2) < 1 ? 1 : 0), 3, 2, 3); }],
  // Four-pointed stars, coming out one after another
  twinkle: ["#ff9ec4", "#fff0a8", "iris", (S) => { const C = ["#ffd45e", "#ff9ec4", "#8fdcf0", "#c9a6ff"]; for (let i = 0; i < 9; i++) { const q = mod(S.t * 0.8 + i / 9, 1), n = floor(S.t * 0.8 + i / 9), x = round(rnd(i * 7 + n * 13) * S.w), y = round(rnd(i * 3 + n * 5 + 40) * S.h), r = round(sin(q * PI) * 3.4); for (let k = 1; k <= r; k++) for (const [a, b] of [[k, 0], [-k, 0], [0, k], [0, -k]]) S.put(x + a, y + b, k > 2 ? 1 : C[i % 4]); if (r) S.put(x, y, 4); } }],
  card: ["#d392e8", "#fff1b8", "corner", (S) => { const C = ["#e8837a", "#efc263", "#7ecb83", "#69b2de", "#b48be4"]; for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) { const k = mod(x + y - S.t * 20, 46); if (k < 15) S.put(x, y, k % 3 ? 1 : C[floor(k / 3)]); } const n = floor(S.t * 5); for (let i = 0; i < 4; i++) { const x = floor(rnd(n + i * 7) * S.w), y = floor(rnd(n + i * 3 + 50) * S.h); S.put(x, y, 4); } }],
  flip: ["#f2c45c", "#fffbe6", "doors", (S) => { const w = 9; for (let i = 0; i * w < S.w; i++) { const k = abs(cos(S.t * 3 - i * 0.55)), n = round(k * (w - 2)); S.box(i * w + (w - n) / 2, 1, n, S.h - 2, cos(S.t * 3 - i * 0.55) > 0 ? 1 : 2); } }],
  next: ["#69c6b4", "#fff1b8", "left", chevrons(1)],
  back: ["#8fabec", "#fff1b8", "right", chevrons(-1)],
  play: ["#7ccf86", "#fff1b8", "iris", (S) => { for (let i = 0; i < S.w; i += 4) { const n = 2 + abs(sin(S.t * 5 + i)) * (S.h * 0.7) * (0.4 + 0.6 * abs(sin(i))); S.box(i, S.h - n, 3, n, i % 8 ? 1 : 2); } }],
  shut: ["#de7b84", "#fff1d8", "doors", (S) => { const k = round((0.5 + 0.5 * sin(S.t * 3.4)) * (S.h / 2 - 3)); for (let y = 0; y < k + 2; y++) { S.box(0, y, S.w, 1, y === k + 1 ? 2 : 1); S.box(0, S.h - 1 - y, S.w, 1, y === k + 1 ? 2 : 1); } }],
  fold: ["#f2c45c", "#fffbe6", "blinds", (S) => { const k = floor(S.t * 6) % 3; for (let y = k; y < S.h; y += 3) S.box(0, y, S.w, 1, 1); }],
  // The water
  dive: ["#4aa8dc", "#fff1b8", "up", (S) => { for (let y = 0; y < S.h; y++) if (mod(y - S.t * 4, 5) < 1) for (let x = 0; x < S.w; x++) if (mod(x + y * 3, 9) < 5) S.put(x, y, 1); bubbles(S, 4 + S.w / 7); }],
  rise: ["#8ddcf0", "#fff1b8", "down", (S) => { for (let i = 0; i < 4; i++) { const x = ((i + 0.5) / 4) * S.w + sin(S.t + i) * 3; for (let y = 0; y < S.h; y++) S.box(x - y * 0.6, y, 2 + (i % 2), 1, 1); } for (let x = 0; x < S.w; x++) S.put(x, 1 + round(sin(x * 0.5 + S.t * 6) * 0.8), 2); bubbles(S, 5, 1.6, 4); }],
  water: ["#57d0c8", "#fff1b8", "up", (S) => { for (let j = 0; j < 3; j++) for (let x = 0; x < S.w; x++) { const y = 3 + j * 4 + sin(x * 0.28 + S.t * (4 - j) + j * 2) * 1.6; S.put(x, y, j ? 1 : 2); S.put(x, y + 1, 1); } }],
  shallows: ["#8ee6e4", "#fff1b8", "down", (S) => { for (let i = 0; i < 5; i++) for (let y = 0; y < S.h; y++) S.box(i * 9 + sin(S.t * 1.6 + i) * 2 - y * 0.5, y, 2, 1, i % 2 ? 1 : 2); }],
  kelp: ["#5fbf78", "#d8f08a", "up", (S) => { for (let i = 0; i < S.w / 6; i++) { const n = 5 + rnd(i) * (S.h - 5); for (let y = 0; y < n; y++) { const x = i * 6 + 2 + sin(S.t * 2.4 + i + y * 0.35) * (y / 5); S.put(x, S.h - 1 - y, i % 2 ? 1 : 2); if (y % 3 === 1) S.put(x + (y % 2 ? 1 : -1), S.h - 1 - y, i % 2 ? 1 : 2); } } }],
  abyss: ["#7f86e8", "#ffe08a", "iris", (S) => { const x = S.w * (0.5 + 0.38 * sin(S.t * 1.3)), y = S.h * 0.4 + sin(S.t * 2.4) * 2; ring(S, x, y, 5, 1); ring(S, x, y, 3, 2); disc(S, round(x), round(y), 1, 3); for (let i = 0; i < 5; i++) if (mod(S.t + rnd(i) * 3, 2) < 1.2) S.put(rnd(i + 3) * S.w, rnd(i + 9) * S.h, 1); }],
  seabed: ["#e2c07c", "#f79a8a", "up", (S) => { for (let x = 0; x < S.w; x++) { const n = 3 + round(sin(x * 0.22) * 1.4 + 1); S.box(x, S.h - n, 1, n, mod(x + floor(S.t * 5), 11) < 5 ? 2 : 1); } rows(S, ["..1..", "11111", ".111.", "1...1"], S.w * 0.7, S.h - 8 + round(sin(S.t * 3)), 3); }],
  // The four projects
  caleb: ["#f4b84e", "#ec7368", "left", (S) => { const wide = 13, x = S.free > 26 ? S.w - S.free + 1 : 1, y = S.h - 7, far = S.w - 5 - mod(S.t * 11, max(9, S.w - x - wide - 8)); rows(S, CAR, x, y, { 1: 2, b: 4, 2: DEEP }); S.box(x + wide, y + 3, 1, 1, 4); for (let r = 0; r < 3; r++) { const R = mod(S.t * 15 + r * 6, max(8, far - x - wide)); for (let a = -2; a <= 2; a++) S.put(x + wide + R - abs(a) * 0.5, y + 3 + a, 1); } const n = floor(S.t * 7) % 2; S.box(far, S.h - 4, 4, 2, 3); S.put(far + 1 + n, S.h - 4, 4); S.put(far - 1, S.h - 3, 4); }],
  board: ["#4fbf8a", "#ffd166", "right", tracks(3, 3)],
  ping: ["#62d8de", "#fff1b8", "iris", (S) => { for (let i = 0; i < 4; i++) { const r = mod(S.t * 16 + i * 9, 36); ring(S, S.m.x, S.m.y, r, r < 6 ? 3 : r < 20 ? 2 : 1, 0.75); } }],
  curtain: ["#f0c04a", "#ec7368", "doors", (S) => { const n = floor(around(S) / 3); for (let i = 0; i < n; i++) { const k = mod(i - floor(S.t * 7), 3); S.put(...rim(S, i * 3), k ? (k > 1 ? 1 : 2) : 4); } if (S.free > 14) rows(S, [".111.", "11.11", "...11", "..11.", ".....", "..1.."], S.w - 9, round(S.h / 2) - 3 + (mod(S.t, 1) < 0.5 ? 0 : 1), 3); }],
  // Their pages and parts
  info: ["#8fc0e8", "#fff1b8", "down", (S) => { for (let i = 0; i < 5; i++) { const n = min(S.w - 4, max(0, S.t * 46 - i * 9)) * (0.6 + 0.4 * rnd(i)); S.box(2, 1 + i * 3, n, 1, i % 2 ? 1 : 2); } }],
  cogs: ["#c6a88a", "#ffd166", "corner", (S) => { for (const [x, y, r, d] of [[5, S.h - 4, 5, 1], [15, 3, 4, -1.25], [S.w - 6, S.h - 5, 5, 1]]) { ring(S, x, y, r - 1, 2); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + S.t * 1.6 * d; S.put(x + cos(a) * r, y + sin(a) * r, 2); } S.put(x, y, 3); } }],
  ticks: ["#86d08a", "#fff1b8", "left", (S) => { for (let i = 0; i < S.w / 11; i++) if (S.t * 5 > i) { const y = i % 2 ? 2 : S.h - 6; rows(S, ["......1", ".....1.", "1...1..", ".1.1...", "..1...."], 2 + i * 11, y, mod(floor(S.t * 5), 6) === i ? 3 : 2); } }],
  look: ["#d4a86c", "#fff1b8", "iris", (S) => { const x = S.w * (0.5 + 0.36 * sin(S.t * 1.8)), y = S.h * 0.42; for (let i = 0; i < S.w; i += 4) for (let j = 1; j < S.h; j += 4) S.put(i, j, hypot(i - x, j - y) < 5 ? 3 : 1); ring(S, x, y, 5, 2); line(S, x + 4, y + 4, x + 7, y + 7, 2); }],
  layout: ["#e0a24c", "#8ce0b0", "corner", tracks(11, 5)],
  bricks: ["#d88a6a", "#fff1d8", "up", (S) => { for (let j = 0; j < S.h / 3; j++) for (let i = -1; i < S.w / 8; i++) { const n = j * 7 + i, up = min(1, max(0, S.t * 9 - j * 2 - rnd(n) * 2)); if (up > 0) S.box(i * 8 + (j % 2) * 4, S.h - 3 - j * 3 - (1 - up) * 5, 7, 2, rnd(n + 3) > 0.7 ? 2 : 1); } }],
  ask: ["#f0c04a", "#fff1d8", "doors", (S) => { for (let i = 0; i < 3 + S.w / 16; i++) { const u = mod(S.t * 0.6 + rnd(i), 1); rows(S, ["111", "..1", ".1.", "...", ".1."], rnd(i + 9) * (S.w - 4), S.h - u * (S.h + 6), u > 0.5 ? 1 : 2); } }],
  photos: ["#a9c7d8", "#fff1d8", "right", (S) => { const n = floor(S.t * 1.6); for (let i = 0; i * 13 < S.w; i++) { S.box(1 + i * 13, 1, 11, S.h - 2, 1); S.box(2 + i * 13, S.h - 5, 9, 3, 2); disc(S, 4 + i * 13, 4, 1, 3); if (mod(S.t * 1.6, 1) < 0.16 && n % 4 === i) S.box(1 + i * 13, 1, 11, S.h - 2, 4); } }],
  sensorA: ["#ee9068", "#ffe08a", "left", lamps(0)], sensorB: ["#e878a0", "#ffe08a", "iris", lamps(1)], sensorC: ["#c08ae8", "#ffe08a", "right", lamps(2)],
  undo: ["#9fb4cc", "#ffd166", "right", lap(-1)], again: ["#7fc8f0", "#fff1b8", "left", lap(1)],
  copperTop: ["#e8796c", "#ffd166", "down", tracks(21, 4)], copperBottom: ["#6f9cf0", "#ffd166", "up", tracks(34, 2)],
  power: ["#ffcf5a", "#fff6d8", "left", (S) => { const n = floor(S.t * 9); for (let j = 0; j < 2; j++) { let y = 2 + j * (S.h - 6); for (let x = 0; x < S.w; x += 3) { const z = j * (S.h - 7) + 1 + rnd(x + n * 13 + j) * 4; line(S, x, y, x + 3, z, mod(x - S.t * 60, 40) < 12 ? 3 : j ? 1 : 2); y = z; } } }],
  caps: ["#7fd0c4", "#ffe08a", "up", (S) => { for (let i = 0; i < S.w / 9; i++) { const k = mod(S.t * 0.9 - i * 0.12, 1.3), n = round(min(1, k) * (S.h - 4)); S.box(1 + i * 9, 1, 6, 1, 2); S.box(1 + i * 9, S.h - 2, 6, 1, 2); S.box(2 + i * 9, S.h - 2 - n, 4, n, k > 1 ? 3 : 1); } }],
  holes: ["#d0b080", "#69b2de", "corner", (S) => { for (let x = 3, i = 0; x < S.w; x += 7, i++) for (let y = 3; y < S.h; y += 6) { const on = S.t * 9 > i + y / 6; if (on) { ring(S, x, y, 2, 2); if (mod(floor(S.t * 9), 12) === i) S.put(x, y, 3); } else S.put(x, y, 1); } }],
  // The website's tour
  rain: ["#80a8dc", "#dcecff", "down", (S) => { for (let i = 0; i < S.w / 3; i++) { const y = mod(S.t * (26 + rnd(i) * 12) + rnd(i + 7) * 40, S.h + 6) - 3, x = i * 3 + rnd(i) * 2 - y * 0.25; S.box(x, y, 1, 3, i % 3 ? 1 : 2); if (y > S.h - 3) { S.put(x - 1, S.h - 1, 3); S.put(x + 1, S.h - 1, 3); } } }],
  mega: ["#d592ea", "#8fe8d8", "iris", (S) => { for (let x = 0; x < S.w; x++) { const a = x * 0.24 - S.t * 6, r = S.h / 2 - 2, y = S.h / 2 - 0.5; S.put(x, y + sin(a) * r, cos(a) > 0 ? 2 : 1); S.put(x, y - sin(a) * r, cos(a) > 0 ? 1 : 3); if (x % 6 === 0) line(S, x, y + sin(a) * r * 0.8, x, y - sin(a) * r * 0.8, 1); } }],
  peaks: ["#6fb757", "#d9f3fa", "up", (S) => { const u = min(1, S.t * 2.6); disc(S, round(S.w * 0.72), round(S.h * 0.62 - u * 4), 3, "#ffd98a"); for (let x = 0; x < S.w; x++) { const y = S.h - 3 - u * (4 + 1.6 * sin(x * 0.21) + 1.2 * abs(sin(x * 0.55))); for (let j = max(0, floor(y)); j < S.h; j++) S.put(x, j, j < y + 1 ? 2 : 1); for (let j = S.h - 3; j < S.h; j++) S.put(x, j, mod(x - S.t * (7 + j) + j * 5, 11) < 3 ? 3 : "#3f97c4"); } }],
  wreck: ["#e8cc6a", "#57c8d8", "left", (S) => { const x = 2, y = S.h - 7; for (let i = 0; i < S.w - 16; i++) { const r = 1 + i * 0.14, on = mod(S.t * 3, 5) > 0.3; if (on) for (let j = -r; j <= r; j++) S.put(x + 14 + i, y + 3 + j, 1); } rows(S, CAR, x, y, { 1: 2, b: 3, 2: DEEP }); bubbles(S, 5, 1, 3); }],
  gale: ["#b9cdf0", "#ffffff", "right", (S) => { for (let j = 0; j < 4; j++) { const y = 2 + j * 3.4, n = 12 + j * 3, x = S.w - mod(S.t * (30 + j * 7) + j * 23, S.w + n + 8); for (let i = 0; i < n; i++) S.put(x + i, y + sin(i * 0.3 + j) * 1.2, i < 4 ? 3 : 2); ring(S, x - 1, y - 1, 2, 1); } }],
  tidal: ["#4f7fe0", "#ec6a5c", "up", (S) => { for (let x = 0; x < S.w; x++) { const y = S.h * 0.55 - max(0, sin(x * 0.13 - S.t * 3.4)) * S.h * 0.4; for (let j = max(0, floor(y)); j < S.h; j++) S.put(x, j, j < y + 1 ? 4 : j < y + 3 ? 2 : 1); if (mod(x - S.t * 9, 17) < 2) S.put(x, S.h - 3, 3); } }],
  // What a letter's about
  stairs: ["#7cc486", "#ffd166", "left", (S) => { const n = 7, u = mod(S.t * 1.1, 1), top = floor(u * n); for (let i = 0; i < n; i++) S.box((i * S.w) / n, S.h - 2 - i * 1.6, S.w / n, S.h, i <= top ? 2 : 1); S.box((top + 0.35) * (S.w / n), S.h - 5 - top * 1.6, 2, 2, 3); }],
  typing: ["#a892ec", "#8ce0b0", "down", (S) => words(S, 2)],
  blocks: ["#eaa65c", "#69b2de", "up", (S) => { for (let i = 0; i < S.w / 6; i++) { const n = 1 + floor(rnd(i) * (S.h / 5)); for (let j = 0; j < n; j++) { const y = S.h - 4 - j * 4, f = max(0, 1 - (S.t * 4 - i * 0.25 - j * 0.6)) * -S.h; S.box(i * 6 + 1, y + f, 5, 3, (i + j) % 4 ? ((i + j) % 2 ? 1 : 2) : 3); } } }],
  hello: ["#f295b2", "#ffe08a", "iris", (S) => { for (let i = 0; i < 2 + S.w / 12; i++) { const u = mod(S.t * 0.7 + rnd(i), 1); rows(S, HEART, rnd(i + 4) * (S.w - 5) + sin(u * 8 + i), S.h - u * (S.h + 6), i % 3 ? (u > 0.5 ? 1 : 2) : 3); } }],
  // The cave's three things to do, its berries (each moves its own way), and what the big button does in each
  crossed: ["#74cef4", "#ff9a4d", "iris", (S) => { const x = S.w / 2, y = S.h / 2, r = 3 + (S.h / 2 - 3) * abs(cos(S.t * 1.6)); for (let i = 0; i < 2; i++) for (let j = 0; j < 7; j++) { const a = S.t * 5 + i * PI - j * 0.22; if (j) S.put(x + cos(a) * r * 1.8, y + sin(a) * r, i ? 3 : 2); else disc(S, round(x + cos(a) * r * 1.8), round(y + sin(a) * r), 2, i ? 3 : 2); } }],
  bitten: ["#ff8a7a", "#9fe88a", "down", (S) => { const x = round(S.w / 2), y = round(S.h / 2) + 1, n = floor(mod(S.t * 2.4, 4)); disc(S, x, y, 4, 2); S.box(x - 1, y - 6, 3, 1, 3); S.put(x, y - 5, 3); for (let i = 0; i < n; i++) disc(S, x + 5 - i * 3, y - 2 + (i % 2) * 3, 2, 0); }],
  tune: ["#c99bff", "#ffd45e", "left", (S) => { for (let i = 0; i < 4; i++) S.box(0, 3 + i * 3, S.w, 1, 1); for (let i = 0; i < S.w / 8 + 1; i++) { const x = mod(i * 8 - S.t * 12, S.w + 8) - 4, y = 5 + round(rnd(i) * (S.h - 9)); S.box(x, y, 3, 2, i % 2 ? 2 : 3); S.box(x + 2, y - 5, 1, 5, i % 2 ? 2 : 3); } }],
  sitrus: ["#ffd45e", "#9fe88a", "up", (S) => { const y = S.h - 4 - abs(sin(S.t * 4)) * (S.h - 8); disc(S, S.w - 7, round(y), 3, 2); S.put(S.w - 7, y - 4, 3); S.box(S.w - 10, S.h - 1, 7, 1, 1); }],
  cheri: ["#ff8a7a", "#9fe88a", "left", (S) => { const x = S.w - 9, a = sin(S.t * 4) * 0.5; for (const s of [-0.45, 0.45]) { const q = a + s, X = x + sin(q) * 9, Y = 1 + cos(q) * 9; line(S, x, 0, X, Y, 3); disc(S, round(X), round(Y), 2, 2); } }],
  figy: ["#ffab6a", "#9fe88a", "right", (S) => { const x = mod(S.t * 14, S.w + 10) - 5; disc(S, round(x), S.h - 5, 4, 2); S.put(x + cos(S.t * 5) * 3, S.h - 5 + sin(S.t * 5) * 3, 3); S.put(x - cos(S.t * 5) * 3, S.h - 5 - sin(S.t * 5) * 3, 3); }],
  oran: ["#7fb2ff", "#9fe88a", "doors", (S) => { const y = S.h * 0.55; disc(S, S.w - 8, round(y - 2 + sin(S.t * 3) * 2), 4, 2); for (let x = 0; x < S.w; x++) S.box(x, y + sin(x * 0.5 + S.t * 4), 1, S.h, 1); }],
  lum: ["#8fe09a", "#fff1a8", "corner", (S) => { for (let i = 0; i < 5; i++) { const u = mod(S.t * 0.7 + i / 5, 1); disc(S, round(rnd(i) * S.w), round(u * (S.h + 8) - 4), i % 2 ? 2 : 1, i % 3 ? 2 : 3); } }],
  wiki: ["#c99bff", "#9fe88a", "iris", (S) => { const x = S.w - 9, y = S.h / 2; for (let i = 0; i < 9; i++) { const a = S.t * 3 + i * 0.7, r = 1 + i * 0.75; disc(S, round(x + cos(a) * r), round(y + sin(a) * r), 1, i % 3 ? 2 : 3); } }],
  tossed: ["#ff9a4d", "#9fe88a", "left", (S) => { const u = mod(S.t * 1.1, 1), at = (v) => [S.w * v, S.h - 2 - sin(v * PI) * (S.h - 5)]; for (let i = 1; i < 6; i++) S.put(...at(max(0, u - i * 0.05)), 1); disc(S, ...at(u).map(round), 2, 2); }],
  lights: ["#ffb84d", "#c86ad8", "up", (S) => { for (let i = 0; i < 3; i++) { const x0 = ((i + 0.5) / 3) * S.w, k = sin(S.t * 3 + i * 2) * 0.9; for (let y = 0; y < S.h; y++) S.box(x0 + k * y - y * 0.25, S.h - y - 1, 1 + y * 0.5, 1, i % 2 ? 1 : 2); } }],
  // The rest
  run: ["#f4d468", "#ec7368", "left", (S) => { const x = S.w * (0.5 + 0.42 * sin(S.t * 3)); for (let y = 0; y < S.h; y++) S.box(x - 1 - y * 0.35, y, 3 + y * 0.7, 1, 1); disc(S, round(x), S.h - 2, 2, 2); }],
  hoof: ["#c89a6a", "#fff1d8", "left", steps(["1.1", "1.1", "1.1"], 1)], paw: ["#74b4cc", "#fff1d8", "up", steps(["1.1.1", ".111.", ".111."], 1)], claw: ["#b8a292", "#fff1d8", "right", steps([".1.", "111", "1.1"], -1)],
  cues: ["#8ad498", "#ffd166", "right", (S) => { for (let i = 0; i < 9; i++) { const n = 1 + abs(sin(S.t * 6 + i * 1.3)) * (S.h - 4), x = S.w - 4 - i * 4; S.box(x, (S.h - n) / 2, 2, n, i % 3 ? 2 : 3); } }],
  bars: ["#f09a5c", "#fff1d8", "left", (S) => S.box(0, 0, mod(S.t * 30, S.w + 8), S.h, 2)],
  weave: ["#6fa4e0", "#ffd166", "left", (S) => { for (let x = 0; x < S.w; x++) { S.box(x, S.h * 0.3 + sin(x * 0.4 - S.t * 5) * 3, 1, 2, 2); S.box(x, S.h * 0.75 - sin(x * 0.4 - S.t * 5) * 3, 1, 2, 3); } }],
  steam: ["#f09a5c", "#fff1d8", "up", (S) => { for (let i = 0; i < 4; i++) for (let y = 0; y < S.h; y++) if (mod(y + S.t * 12 + i * 4, 13) < 8) S.put(((i + 0.5) / 4) * S.w + sin(y * 0.55 + S.t * 3 + i) * 1.6, y, i % 2 ? 1 : 2); }],
  plus: ["#ee86b0", "#fff1d8", "corner", (S) => { for (let i = 0; i < 9; i++) { const x = rnd(i) * S.w, y = mod(rnd(i + 5) * S.h - S.t * 8, S.h + 4) - 2; rows(S, [".1.", "111", ".1."], x, y, i % 3 ? 1 : 2); } }],
  loop: ["#f2c84a", "#69b2de", "iris", (S) => { for (let i = 0; i < 60; i++) { const a = (i / 60) * TAU, x = S.w / 2 + sin(a) * (S.w / 2 - 3), y = S.h / 2 + sin(2 * a) * (S.h / 2 - 3) * 0.8; S.put(x, y, mod(i - S.t * 30, 60) < 12 ? 3 : 1); } }],
  pins: ["#ffd85a", "#8ce0b0", "blinds", (S) => { for (let i = 2; i < S.w - 2; i += 4) { const on = mod(floor(S.t * 10), S.w >> 2) === i >> 2; S.box(i, 0, 2, 3, on ? 3 : 2); S.box(S.w - i - 2, S.h - 3, 2, 3, on ? 3 : 2); } }],
  bits: ["#b0a6dc", "#8ce0b0", "down", (S) => { for (let i = 0; i < S.w / 5; i++) { const y = mod(S.t * (6 + rnd(i) * 7) + rnd(i + 3) * 30, S.h + 6) - 5; rows(S, rnd(i + floor(S.t)) > 0.5 ? ["111", "1.1", "1.1", "111"] : [".1.", "11.", ".1.", "111"], i * 5 + 1, y, i % 2 ? 1 : 2); } }],
  leaf: ["#78c868", "#ffd166", "right", tracks(47, 3)],
  blank: ["#8c9cb0", "#fff1d8", "iris", (S) => { const n = around(S); for (let i = 0; i < n; i += 4) S.put(...rim(S, i + S.t * 9), 2); }],
};

/* ---------- The small round-up of the icons: the icon itself is drawn again, and it moves ---------- */
const SPEAK = ["...1", "..11", "1111", "1111", "1111", "1111", "..11", "...1"];
const ICONS = {
  // (which sky comes next: day, dusk, or whatever it is in Ann Arbor)
  sky: ["#7fb8ec", "#ffd76a", "up", (S) => {
    const mode = root.dataset.mode || "auto", c = S.w / 2 - 0.5, u = min(1, S.t * 1.8), low = S.h - 6;
    if (mode === "auto") { const y = low - u * 6; for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + S.t, r = 6 + (floor(S.t * 4) % 2); S.put(c + cos(a) * r, y + sin(a) * r, 3); } disc(S, round(c), round(y), 3, 3); }
    else if (mode === "light") { const y = low - 7 + u * 9; disc(S, round(c - 4), round(y), 3, "#ff9d6a"); disc(S, round(c + 3), round(low - 1 - u * 6), 3, 4); disc(S, round(c + 5), round(low - 2 - u * 6), 2, 0); for (let i = 0; i < 4; i++) if (S.t > 0.4 + i * 0.12) S.put(3 + i * 4, 3 + (i % 2) * 3, 4); }
    else { ring(S, c, c, 7, 4); const a = S.t * 5; line(S, c, c, c + sin(a) * 5, c - cos(a) * 5, 3); line(S, c, c, c + sin(a / 12) * 3, c - cos(a / 12) * 3, 4); return; }
    for (let x = 0; x < S.w; x++) { S.box(x, low + 2 + round(sin(x * 0.7 + S.t * 4) * 0.6), 1, 5, 1); S.put(x, low + 2 + round(sin(x * 0.7 + S.t * 4) * 0.6), 2); }
  }],
  sound: ["#74d4b0", "#ffd76a", "left", (S) => {
    const on = S.el.getAttribute("aria-pressed") === "true", y = S.h / 2 - 4; rows(S, SPEAK, 4, y, 4);
    for (let i = 0; i < 3; i++) { const k = on ? 2 - (floor(S.t * 6) % 4) : (floor(S.t * 6) % 4) - 1; if (i > k) continue; for (let a = -0.75; a <= 0.75; a += 0.14) S.put(8 + cos(a) * (3 + i * 3), S.h / 2 - 0.5 + sin(a) * (3 + i * 3), i === 1 ? 3 : 2); }
  }],
  term: ["#6cd49a", "#fff1b8", "down", (S) => {
    S.box(2, 3, S.w - 4, S.h - 6, DEEP); S.box(2, 3, S.w - 4, 2, 2); S.put(3, 3, 3); S.put(5, 3, 4);
    const T = floor(mod(S.t, 2.4) * 14); for (let i = 0; i < 3; i++) { const n = min([9, 6, 10][i], T - i * 8); if (n < 0) continue; const y = 7 + i * 3; S.put(4, y, 3); for (let x = 0; x < n; x++) if (x !== 4) S.put(6 + x, y, "#7fe8a8"); if (n < [9, 6, 10][i] || i === 2) if (S.t % 0.6 < 0.4) S.box(6 + max(0, n), y - 1, 1, 2, 4); }
  }],
  talk: ["#f0a2c0", "#ffd76a", "corner", (S) => {
    const on = S.el.getAttribute("aria-pressed") === "true", T = mod(S.t, 1.8), k = on ? (T < 1.2 ? 1 : max(0.25, 1 - (T - 1.2) * 3)) : min(1, 0.25 + T * 4), w = round(16 * k), h = round(10 * k), x = round((S.w - w) / 2), y = round(5 + (10 - h) / 2);
    S.box(x + 1, y, w - 2, h, 4); S.box(x, y + 1, w, h - 2, 4); if (k > 0.8) { S.box(x + 4, y + h, 3, 1, 4); S.box(x + 4, y + h + 1, 1, 1, 4); for (let i = 0; i < 3; i++) S.box(x + 3 + i * 4, y + 4 - (floor(S.t * 7) % 4 === i ? 1 : 0), 2, 2, DEEP); }
  }],
  pause: ["#9cc4e8", "#ffd76a", "iris", (S) => {
    const still = S.el.getAttribute("aria-pressed") === "true", c = S.w / 2 - 0.5;
    if (still) { const k = floor(S.t * 8) % 4; for (let i = 0; i < 8; i++) S.box(7 + i + (k > 1 ? 1 : 0), 7 + i / 2, 1, 8 - i, 3); for (let i = 0; i < 2; i++) S.box(2 + ((k + i * 2) % 4), 9 + i * 3, 2, 1, 2); }
    else { const k = min(1, S.t * 4); for (let i = 0; i < 2; i++) { const r = 10 - k * 3 + i * 2.5; ring(S, c, c, r, 1); } S.box(round(c) - 4, 7, 3, 8, 3); S.box(round(c) + 2, 7, 3, 8, 3); }
  }],
};

/* ---------- Which button gets which ---------- */
const TABS = { "Play it": "play", "How it works": "cogs", "Tests": "ticks", "Explore": "look", "Tour": "photos", "How I made it": "bricks", "Ping": "ping", "Try one": "ask", "Pictures": "photos" };
const DIVE = ["shallows", "ping", "curtain", "caleb", "board", "abyss", "seabed"], PROJECTS = { caleb: "caleb", thermistordaq: "board", "this-pond": "ping", michillion: "curtain" };
const BADGES = { octagon: "weave", diamond: "steam", hexagon: "plus", circle: "loop", bolt: "pins", star: "bits", leaf: "leaf", none: "blank" }, BEASTS = { Deer: "hoof", Otter: "paw", Mink: "claw" };
const say = (el) => el.textContent.trim();
const FUSE = { arcper: "halo", roper: "bolts", krookoper: "dunes", wailper: "spout", goleper: "glyphs", gooper: "slime" };
const RULES = [
  ["[data-cave-out]", "tunnel"], [".cave__pick", (el) => FUSE[el.dataset.id] || el.dataset.id], ["[data-mode]", (el) => ({ fuse: "crossed", feed: "bitten", band: "tune" })[el.dataset.mode]], ["[data-go]", (el) => ({ fuse: "lever", feed: "tossed", band: "lights" })[el.dataset.go]], [".cave__spot", null], [".cave__card a", "easel"],
  [".skip, .side, .wreck, .treasure, .nest, .sonar, .mail, .dock__box, .board__mark, [data-name], .heights__pad button, [aria-hidden=true]", null],
  [".badge", (el) => BADGES[el.className.match(/badge--(\w+)/)?.[1]]],
  [".entry__tab", (el) => TABS[say(el)] || "info"], ["[data-try]", (el) => BEASTS[say(el)] || "paw"], ["[data-stop]", (el) => DIVE[el.dataset.stop]],
  [".fold", "fold"], ["[data-bars] button", "bars"], [".cue-toggle", "cues"], [".menuKey", "menu"], ["[data-flip]", "flip"], [".tour-open", "tour"], ["[data-ride]", "trail"], ["[data-shiny]", "twinkle"], ["[data-ride-end]", "shut"], ["[data-ride-dex]", "dex"], ["[data-ride-back]", "back"], ["[data-ride-next]", "next"], ["[data-ride-pause]", "play"], ["[data-card-open]", "card"],
  ["[data-tour-next]", "next"], [".entry__step", (el) => (/^previous/i.test(el.getAttribute("aria-label") || say(el)) ? "back" : "next")], ["[data-tour-play], .clip__pause", "play"],
  [".tour__x, .letter__shut, .term header button, dialog [type=submit], [data-close]", "shut"],
  ["[data-copy]", "copy"], [".vcf", "vcard"], ["[download]", "save"], ["#compose [type=submit]", "send"], ["[href^='mailto:']", "address"], ["[data-letter]", "post"],
  ["[data-topic='A role']", "stairs"], ["[data-topic='A hackathon']", "typing"], ["[data-topic='One of your projects']", "blocks"], ["[data-topic]", "hello"],
  ["[href*='github.com']", "github"], ["[href*='linkedin.com']", "linkedin"], ["[href*='schematic']", "plan"], ["[href$='.pdf']", "resume"],
  ["[data-sensor]", (el) => "sensor" + "ABC"[el.dataset.sensor]], [".sensor-vote button", "undo"], ["[data-again]", "again"], ["[data-ping]", "ping"],
  ["[data-layer=top]", "copperTop"], ["[data-layer=bottom]", "copperBottom"], ["[data-spot=power]", "power"], ["[data-spot=u2]", "caps"], ["[data-spot=vias]", "holes"],
  ["[data-open=play], .roll__go, [href*='#caleb']", "caleb"], ["[data-open=explore], [href*='#thermistordaq']", "board"], ["[data-trailer], [data-open=try], [href*='#michillion'], [href*='michillion.com']", "curtain"], ["[data-open=tour]", "photos"], ["[data-open=how]", "cogs"], ["[data-open=made]", "bricks"], [".fronts__go", (el) => (el.dataset.by === "back" ? "back" : "next")], ["[href*='#this-pond']", "ping"],
  [".dexlist__tab", (el) => PROJECTS[el.getAttribute("aria-controls")] || PROJECTS[el.id.replace("tab-", "")]], [".trivia__ask button", "run"],
  ["[href*='?rain']", "rain"], ["[href*='?mega']", "mega"], ["[href*='#mountains']", "peaks"], ["[href*='legend=lugia']", "gale"], ["[href*='legend=kyogre']", "tidal"], ["[href*='depth=0.6']", "wreck"],
  [".to-water", "water"], [".back-pond, .deep__up", "rise"], ["[data-dive], [href*='dive=combined']", "dive"],
  ["[href^='contact.html'], [href='/contact.html']", "post"], ["[href^='projects.html'], [href='/projects.html']", "dex"], ["[href^='index.html'], [href='/']", "pond"],
];
const ICON = [["[data-theme-toggle]", "sky"], ["[data-sound]", "sound"], ["[data-term-open]", "term"], ["[data-talk-toggle]", "talk"], ["[data-pause]", "pause"]];
export function sceneOf(el) {
  if (el.matches(".icon-btn")) { const k = ICON.find(([s]) => el.matches(s))?.[1]; return k && [k, ICONS[k], true]; }
  let k = RULES.find(([s]) => el.matches(s))?.[1]; if (typeof k === "function") k = k(el);
  return k && [k, SCENES[k], false];
}

/* ---------- Coming in, each in its own way ---------- */
const WIPE = {
  up: (x, y, S, p) => S.h - y <= p * (S.h + 3) - (x >> 1) % 3, down: (x, y, S, p) => y < p * (S.h + 3) - (x >> 1) % 3,
  left: (x, y, S, p) => x < p * (S.w + 4) - (y % 4), right: (x, y, S, p) => S.w - x < p * (S.w + 4) - (y % 4),
  iris: (x, y, S, p) => hypot(x - S.m.x, (y - S.m.y) * 1.4) < p * (S.w + S.h), doors: (x, y, S, p) => abs(x - S.w / 2) < p * (S.w / 2 + 2) - (y % 3),
  blinds: (x, y, S, p) => y % 4 < p * 4.2, corner: (x, y, S, p) => x + y * 2 < p * (S.w + S.h * 2 + 3),
};

const live = new Map(); let raf = 0;
// What's written or drawn in it already, in cells: the lively tones keep off those
function words2(S) {
  const { left, top } = S.layer.getBoundingClientRect(), k = S.zoom, mark = (r) => { if (!r.width || !r.height) return; for (let y = floor((r.top - top) / k / S.px) - 1; y <= (r.bottom - top) / k / S.px; y++) for (let x = floor((r.left - left) / k / S.px) - 1; x <= (r.right - left) / k / S.px + 1; x++) if (x >= 0 && y >= 0 && x < S.w && y < S.h) S.mask[y * S.w + x] = 1; };
  S.mask.fill(0); if (S.icon) return void (S.free = 0);
  const walk = document.createTreeWalker(S.el, NodeFilter.SHOW_TEXT), range = document.createRange(), inks = [];
  for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.data.trim()) { range.selectNodeContents(n); for (const r of range.getClientRects()) mark(r); inks.push(getComputedStyle(n.parentElement).color); }
  for (const n of S.el.querySelectorAll("img, svg, i, canvas:not(.lively canvas)")) mark(n.getBoundingClientRect());
  let last = 0; for (let i = 0; i < S.mask.length; i++) if (S.mask[i]) last = max(last, i % S.w); S.free = S.w - 1 - last;
  return [...new Set(inks)].map(read);
}
function tones(S, inks) {
  const c = hex(window.dyed(S.def[0], "gold")), a = hex(window.dyed(S.def[1], "gold")), dark = S.icon ? light(read(getComputedStyle(S.el).color)) > 0.3 : inks.length ? light(inks[0]) > 0.3 : true;
  const far = dark ? DEEP : WHITE;
  S.tone = [under(mix(c, far, dark ? 0.7 : 0.74), inks || [], dark), under(mix(c, far, dark ? 0.56 : 0.56), inks || [], dark), dark ? c : mix(c, DEEP, 0.12), dark ? a : light(a) > 0.75 ? mix(c, DEEP, 0.5) : mix(a, DEEP, 0.3), dark ? [255, 250, 236] : S.icon ? DEEP : [255, 252, 244]];
}
function paint(S, now) {
  const { w, h, g } = S, t = calm.matches ? 1.1 : (now - S.t0) / 1000; S.t = floor(t * FPS) / FPS;
  const px = S.img.data, set = (i, c) => { px[i * 4] = c[0]; px[i * 4 + 1] = c[1]; px[i * 4 + 2] = c[2]; px[i * 4 + 3] = 255; };
  for (let i = 0; i < w * h; i++) set(i, S.tone[0]);
  S.put = (x, y, k) => { x = round(x); y = round(y); if (x < 0 || y < 0 || x >= w || y >= h) return; const i = y * w + x; set(i, S.mask[i] && k !== 0 ? S.tone[1] : typeof k === "number" ? S.tone[k] : typeof k === "string" ? (S.own[k] ||= hex(window.dyed(k, "gold"))) : k); };
  S.box = (x, y, bw, bh, k) => { for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) S.put(x + i, y + j, k); };
  S.def[3](S);
  if (S.p < 1) { const on = WIPE[S.def[2]]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!on(x, y, S, S.p)) px[(y * w + x) * 4 + 3] = 0; }
  g.putImageData(S.img, 0, 0);
}
function frame(now) {
  raf = 0;
  for (const S of live.values()) {
    const dt = min(50, now - (S.last || now)); S.last = now;
    S.p = calm.matches ? (S.on ? 1 : 0) : max(0, min(1, S.p + (S.on ? dt / IN : -dt / OUT)));
    if (!S.on && !S.p || !S.el.isConnected) { drop(S); continue; }
    if (!S.layer.isConnected) { S.el.append(S.layer); S.look = 0; } // (its words were changed under it)
    // (the words may still be on their way to their own hover colour, or have just changed)
    if (S.on && S.look !== 2 && now - S.t0 > (S.look ? 420 : 170)) { S.look = (S.look || 0) + 1; tones(S, words2(S)); }
    const beat = floor((now - S.t0) / (1000 / FPS)); if (S.p < 1 || beat !== S.beat) { S.beat = beat; paint(S, now); }
  }
  // (with motion off it's one still picture)
  if (live.size && !(calm.matches && [...live.values()].every((S) => S.on && S.look === 2))) raf = requestAnimationFrame(frame);
}
function drop(S) { S.layer.remove(); S.el.classList.remove("lively-on", "lively-in", "lively-icon"); live.delete(S.el); }
function wake(el, e) {
  let S = live.get(el);
  if (!S) {
    const found = sceneOf(el); if (!found?.[1] || plain.matches || el.disabled) return;
    const layer = document.createElement("span"), canvas = document.createElement("canvas"); layer.className = "lively"; layer.setAttribute("aria-hidden", "true"); layer.append(canvas);
    if (getComputedStyle(el).position === "static") el.classList.add("lively-in");
    el.classList.add("lively-on"); if (found[2]) el.classList.add("lively-icon"); el.append(layer);
    const px = found[2] ? SMALL : PX, w = Math.ceil(layer.clientWidth / px), h = Math.ceil(layer.clientHeight / px);
    if (w < 3 || h < 3) { layer.remove(); el.classList.remove("lively-on", "lively-in", "lively-icon"); return; }
    canvas.width = w; canvas.height = h; canvas.style.width = w * px + "px"; canvas.style.height = h * px + "px";
    const box = layer.getBoundingClientRect(), g = canvas.getContext("2d");
    S = { el, layer, g, w, h, px, def: found[1], icon: found[2], name: found[0], img: g.createImageData(w, h), mask: new Uint8Array(w * h), own: {}, zoom: box.width / layer.clientWidth || 1, p: 0, t0: performance.now(), look: 0, beat: -1 };
    S.m = e?.clientX != null ? { x: (e.clientX - box.left) / S.zoom / px, y: (e.clientY - box.top) / S.zoom / px } : { x: w / 2, y: h / 2 };
    live.set(el, S); tones(S, words2(S));
  }
  S.on = true; S.last = 0; raf ||= requestAnimationFrame(frame);
}
const rest = (el) => { const S = live.get(el); if (S && !el.matches(":focus-visible") && !el.matches(":hover")) { S.on = false; S.last = 0; raf ||= requestAnimationFrame(frame); } };
const ANY = "button, a[href]", find = (e) => e.target.closest?.(ANY);
document.addEventListener("pointerover", (e) => { if (e.pointerType !== "mouse") return; const el = find(e); if (el && !el.contains(e.relatedTarget)) wake(el, e); }, { passive: true });
document.addEventListener("pointerout", (e) => { const el = find(e); if (el && !el.contains(e.relatedTarget)) rest(el); }, { passive: true });
document.addEventListener("focusin", (e) => { const el = find(e); if (el?.matches(":focus-visible")) wake(el); });
document.addEventListener("focusout", (e) => { const el = find(e); if (el) requestAnimationFrame(() => rest(el)); });
document.addEventListener("themechange", () => { for (const S of live.values()) { S.look = 0; S.t0 = performance.now(); S.own = {}; raf ||= requestAnimationFrame(frame); } });
document.addEventListener("visibilitychange", () => { if (document.hidden) for (const S of live.values()) drop(S); });
