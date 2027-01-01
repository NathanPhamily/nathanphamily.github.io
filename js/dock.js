// Contact is a landing on the pond where PELIPPER collects the mail: a mailbox on a jetty, the lake behind
// it, and the letter in the box. It's painted small and turned into characters by the same stage as the
// scenes between pages (js/scene.js), at the time of day the page has. The two Pokémon are the pond's own.
// The letter itself is js/letter.js
import { PELIPPER, WOOPER, loadCast, roll } from "./cast.js";
import { createGrid } from "./ascii.js";
import { annArbor, fakeNow } from "./weather.js";
import { airNow, onAir, dulled } from "./air.js";
import { createClouds } from "./clouds.js";
import { sfx } from "./sound.js";
import { utTower, handsAt, UT } from "./towers.js";

const root = document.documentElement, calm = matchMedia("(prefers-reduced-motion: reduce)");
const dock = document.querySelector("[data-dock]"), K = window.scenes.kit, TAU = 6.2832;
const { cl, part, mix, soft, out, into, rnd, box, poly, disc } = K;
const hump = (t) => Math.sin(cl(t) * Math.PI);
const INK = "#14202e", CREAM = "#fbeecb";

/* ---------- The light ---------- */
const LIGHT = {
  day: { sky: ["#7dbbe0", "#a9d6ea", "#dcf0ec"], far: ["#8fb7bd", "#6b9c97", "#3f7463"], pine: "#2c5c4c", sea: ["#74bccd", "#3a8fb0", "#1f668c"], dash: ["#a9dfe4", "#5cabc4", "#2b7a9f"], foam: "#ffffff", lamp: ["#fff3b8", "#ffd45e"], wood: ["#d59a5c", "#a86a3a", "#6e4022"], shade: 0 },
  morning: { sky: ["#6f97c8", "#e6a9a6", "#ffe0ae"], far: ["#a88fa6", "#7a7192", "#4b5674"], pine: "#374865", sea: ["#e2ada0", "#7b86ab", "#38567f"], dash: ["#ffd9b4", "#9d9cbd", "#4d6a94"], foam: "#fff1dc", lamp: ["#fff6cf", "#ffc970"], wood: ["#d8996a", "#a3654a", "#613a34"], shade: 0.1 },
  evening: { sky: ["#1f2f66", "#7c4a83", "#e98a5e"], far: ["#6a4672", "#463b69", "#262a50"], pine: "#1b2142", sea: ["#c9705f", "#594778", "#1f2c58"], dash: ["#ffb27a", "#8a5c86", "#34406f"], foam: "#ffe1b6", lamp: ["#ffe9a8", "#ff9b54"], wood: ["#b4774f", "#7e4a3c", "#432a33"], shade: 0.26 },
  night: { sky: ["#071229", "#0f2648", "#1f4a6b"], far: ["#1c3c58", "#142d47", "#0c1f35"], pine: "#0a1a2d", sea: ["#1f5572", "#103652", "#081f38"], dash: ["#3f8ba6", "#1f5877", "#143f5e"], foam: "#d8f1f6", lamp: ["#ffffff", "#e9e6d2"], wood: ["#8a6a52", "#5a4238", "#2c232c"], shade: 0.36 },
};
const hour = () => { const t = root.dataset.time; return t && LIGHT[t] ? t : root.dataset.theme === "light" ? "day" : "night"; };

/* ---------- Where things are, in the page's own pixels ---------- */
let W = 0, H = 0, at = {};
function measure() {
  W = dock.clientWidth; H = dock.clientHeight;
  const wide = W >= 960, tall = wide ? Math.min(H, innerHeight) : 300;
  const m = wide ? Math.min(W * 0.215, tall * 0.35, 330) : Math.min(W * 0.4, 176), deck = wide ? H - tall * 0.13 : H - 52;
  at = { wide, m, deck, x: wide ? W * 0.745 : W * 0.62, from: wide ? W * 0.485 : -20, post: m * (wide ? 0.34 : 0.2), hz: wide ? H * 0.565 : H - 214 };
  at.top = deck - at.post - m * 0.66;
  // (the pressed parts of it, over the painting)
  put(peli, at.x - m * 0.08, at.top + m * 0.07, m * 1.16); put(woop, wide ? W * 0.548 : W * 0.19, deck + (wide ? 16 : 10), m * (wide ? 0.62 : 0.66));
  Object.assign(open.style, { left: at.x - m * 0.62 + "px", top: at.top - 4 + "px", width: m * 1.24 + "px", height: m * 0.78 + "px" });
}
const put = (a, x, foot, size) => { a.size = size; const s = size * 1.24; Object.assign(a.el.style, { width: s + "px", height: s + "px", left: x - s / 2 + "px", top: foot - s * 0.97 + "px" }); };

/* ---------- What doesn't move, painted once ---------- */
// Colour that runs from one to another in a few flat steps
const steps = (g, x0, y0, x1, y1, stops, n = 5) => {
  const f = g.createLinearGradient(x0, y0, x1, y1), at_ = (t) => { const k = t * (stops.length - 1), i = Math.min(stops.length - 2, k | 0); return tint(stops[i], stops[i + 1], k - i); };
  for (let i = 0; i < n; i++) { const c = at_(n > 1 ? i / (n - 1) : 0); f.addColorStop(i / n, c); f.addColorStop((i + 1) / n, c); }
  return f;
};
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), tint = (a, b, k) => { const p = rgb(a), q = rgb(b); return "#" + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, "0")).join(""); };
// A cell of the picture is C across and down, and everything stands on that grid
const C = 4, cell = (v) => Math.round(v / C) * C;
// A row of pines, lit from the left: each a stack of skirts, a step wider every time
function pines(g, y, size, n, seed, lit, dark) {
  for (let i = 0; i < n; i++) {
    const x = cell(((i + rnd(i, seed) * 0.9) / n) * W), tall = cell(size * (0.6 + rnd(i, seed + 1) * 0.65)), foot = cell(y(x)) + C * 2, rows = tall / C, tiers = rows > 14 ? 4 : 3;
    for (let r = 0; r < rows; r++) {
      const v = r / rows, k = v * tiers, half = Math.max(0, Math.round(rows * 0.3 * (0.18 + 0.82 * v) * (0.5 + 0.5 * (k % 1))));
      g.fillStyle = dark; g.fillRect(x - half * C, foot - tall + r * C, (half * 2 + 1) * C, C);
      if (half && k % 1 > 0.24) { g.fillStyle = lit; g.fillRect(x - half * C, foot - tall + r * C, Math.max(1, Math.round(half * 0.8)) * C, C); }
    }
  }
}
// In Austin it's live oaks instead: low and wide, each a few round clumps, and the odd cypress over them
function oaks(g, y, size, n, seed, lit, dark) {
  for (let i = 0; i < n; i++) {
    const x = cell(((i + rnd(i, seed) * 0.8) / n) * W), spire = rnd(i, seed + 2) > 0.86, rx = size * (spire ? 0.26 : 0.55 + 0.3 * rnd(i, seed + 1)), ry = size * (spire ? 0.62 : 0.27 + 0.1 * rnd(i, seed + 3)), cy = cell(y(x)) - ry * 0.62;
    for (const [a, b, k] of spire ? [[0, -0.5, 0.6], [0, 0.1, 0.9], [0, 0.6, 1]] : [[0, -0.3, 0.66], [-0.52, 0.1, 0.56], [0.54, 0.06, 0.56], [0, 0.35, 0.7]]) {
      const p = rx * k, q = ry * (spire ? 0.56 : k * 1.15);
      for (let v = cell(-q); v <= q; v += C) { const half = cell(p * Math.sqrt(Math.max(0, 1 - (v / q) ** 2))); g.fillStyle = dark; g.fillRect(x + cell(a * rx) - half, cell(cy + b * ry) + v, half * 2 + C, C); if (v < -q * 0.2 && half > C) { g.fillStyle = lit; g.fillRect(x + cell(a * rx) - half, cell(cy + b * ry) + v, cell(half * 1.1), C); } }
    }
    g.fillStyle = dark; g.fillRect(x, cell(cy), C, cell(ry * 1.4) + C * 2);
  }
}
// (and over them the Tower, lit up orange once the sun's low)
function tower(g, L, y) {
  if (W < 760) return;
  const tall = 58, x0 = cell(W * 0.53), foot = cell(y(x0)) + C * 4, when = hour(), late = when === "night" ? 1 : when === "evening" ? 0.45 : 0;
  for (let r = 0; r <= tall; r++) for (let d = -UT.wide; d <= UT.wide; d++) { const t = utTower(d, r, tall, { hands: handsAt([10, 10]), glow: late ? 1 : 0, night: late }); if (t) { g.fillStyle = late ? "rgb(" + t.c.map(Math.round) + ")" : tint("#" + t.c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join(""), L.sky[2], 0.22); g.fillRect(x0 + d * C, foot - (tall - r) * C, C, C); } }
}
const RIDGE = [[104, 0.0052, 0.013, 1], [62, 0.0071, 0.019, 4], [26, 0.0093, 0.027, 8]];
const ridge = (j, u) => { const [tall, a, b, s] = RIDGE[j]; return (x) => at.hz - u * tall * (0.62 + 0.3 * Math.sin((x * a) / u + s) + 0.18 * Math.sin((x * b) / u + s * 2)); };
const scale = () => Math.max(0.55, Math.min(1.2, W / 1280));
function shore(g, L) {
  const u = scale(), { hz } = at, tx = root.dataset.town === "tx", trees = tx ? oaks : pines;
  for (let j = 0; j < 3; j++) {
    const y = ridge(j, u), base = j < 2 ? L.far[j] : L.far[2];
    if (tx && j === 1) tower(g, L, y);
    if (j) trees(g, y, u * (j === 1 ? 40 : 74), Math.round(W / (j === 1 ? 19 : 30) / u), j * 4, tint(j === 1 ? L.far[1] : L.far[2], j === 1 ? L.far[0] : L.far[1], 0.35), j === 1 ? L.far[2] : L.pine);
    for (let x = 0; x < W; x += C) {
      const top = cell(y(x)), left = y(x - 24) - y(x + 24);
      g.fillStyle = j < 2 ? base : L.pine; g.fillRect(x, top, C, hz - top + C);
      // (the side of the hill the light's on, and a paler foot where the mist lies)
      if (j < 2 && left < -3) { g.fillStyle = tint(base, L.sky[2], 0.2); g.fillRect(x, top, C, cell(Math.min(hz - top, (hz - top) * 0.55 + 6 * Math.sin(x * 0.05)))); }
      if (j < 2) { g.fillStyle = tint(base, L.sky[2], 0.3); g.fillRect(x, hz - cell((j ? 6 : 14) * u + 4 * Math.sin(x * 0.021 + j)), C, 40); }
    }
  }
}
function land(g, L) {
  const { hz } = at;
  g.fillStyle = steps(g, 0, 0, 0, hz, L.sky, 9); g.fillRect(0, 0, W, hz + 2);
  // (long thin banks of paler air, so the steps aren't ruled lines)
  for (let i = 0; i < 16; i++) { const b = 1 + Math.floor(rnd(i, 21) * 8), y = cell((b * hz) / 9), w = cell(W * (0.1 + rnd(i, 22) * 0.24)), x = cell(rnd(i, 23) * W - w / 2), c = tint(...(b < 5 ? [L.sky[0], L.sky[1], b / 4.5] : [L.sky[1], L.sky[2], (b - 4) / 4])); g.fillStyle = c; g.fillRect(x, y - C, w, C); g.fillRect(x + C * 6, y - C * 2, w * 0.5, C); }
  shore(g, L);
  // the lake: darker as it comes nearer, with the shore standing on its head in it
  g.fillStyle = steps(g, 0, hz, 0, H, L.sea, 8); g.fillRect(0, hz, W, H - hz);
  const deep = Math.min(H - hz, 150 * scale()), all = g.canvas, k = all.width / W, r = document.createElement("canvas"); r.width = all.width; r.height = Math.round(deep * k);
  const q = r.getContext("2d"); q.scale(1, -1); q.drawImage(all, 0, Math.round((hz - deep) * k), r.width, r.height, 0, -r.height, r.width, r.height);
  for (let y = 0; y < deep; y += C) { const v = y / deep, slip = cell(Math.sin(y * 0.19) * 9 * v + (rnd(y, 5) - 0.5) * 12 * v); if (v > 0.35 && rnd(y, 6) < v * 0.7) continue; g.globalAlpha = 0.46 * (1 - v * 0.75); g.drawImage(r, 0, Math.round(y * k), r.width, Math.round(C * k), slip, hz + y, W, C); }
  g.globalAlpha = 1; for (let x = 0; x < W; x += C) { const v = vnoise(x * 0.012); g.fillStyle = v > 0.62 ? tint(L.sea[0], L.foam, 0.32) : L.pine; g.fillRect(x, hz, C, v > 0.3 ? C : C * 2); }
}
const vnoise = (x) => { const i = Math.floor(x), f = x - i; return mix(rnd(i, 31), rnd(i + 1, 31), f * f * (3 - 2 * f)); };
function jetty(g, L) {
  const { from, deck, wide } = at, [lit, mid, low] = L.wood, deep = wide ? 34 : 22, end = W + 20;
  // legs, and the dark under it
  g.fillStyle = "rgb(4 14 26 / 0.42)"; g.fillRect(from + 14, deck + deep, end, H - deck);
  for (let x = from + 26; x < end; x += wide ? 128 : 92) { g.fillStyle = INK; g.fillRect(x - 3, deck + 8, 22, H - deck); g.fillStyle = steps(g, x, 0, x + 16, 0, [mid, lit, low]); g.fillRect(x, deck + 8, 16, H - deck); }
  // the boards you walk on, running away from you, then the beam along the front
  poly(g, [[from + 18, deck - 12], [end, deck - 12], [end, deck + deep * 0.62], [from, deck + deep * 0.62]]); g.fillStyle = steps(g, 0, deck - 12, 0, deck + deep * 0.62, [mid, lit]); g.fill();
  g.fillStyle = low; for (let x = cell(from + 34); x < end; x += wide ? C * 9 : C * 7) g.fillRect(x, deck - 12, C, deep * 0.62 + 12);
  g.fillStyle = INK; g.fillRect(from - 3, deck + deep * 0.6, end, deep * 0.62); g.fillStyle = steps(g, 0, deck + deep * 0.62, 0, deck + deep * 1.12, [mid, low]); g.fillRect(from, deck + deep * 0.66, end, deep * 0.48);
  g.fillStyle = lit; g.fillRect(from, deck + deep * 0.64, end, 3);
  // a mooring post, with a rope round it
  const bx = from + (wide ? 12 : 40), t = wide ? 58 : 40; g.fillStyle = INK; box(g, bx - 3, deck - t - 3, 30, t + deep + 4, 6); g.fill(); g.fillStyle = steps(g, bx, 0, bx + 24, 0, [mid, lit, low]); box(g, bx, deck - t, 24, t + deep, 5); g.fill(); g.fillStyle = "#f3e1b2"; for (let i = 0; i < 3; i++) g.fillRect(bx - 2, deck - t * 0.55 + i * 7, 28, 4.4);
}
// The box: its rounded door at the near end, and its side running back
function mailbox(g, L, open_) {
  const { x, m, top, deck, post } = at, [lit, mid, low] = L.wood, a = m * 0.42, hb = m * 0.66, x0 = x - m * 0.56, side = m * 0.72, rise = -m * 0.035, base = top + hb;
  // its post, braced
  const pw = m * 0.12, px = x + m * 0.02; g.fillStyle = INK; g.fillRect(px - pw / 2 - 3, base - 4, pw + 6, post + 12); g.fillStyle = steps(g, px - pw / 2, 0, px + pw / 2, 0, [lit, mid, low]); g.fillRect(px - pw / 2, base - 2, pw, post + 8);
  g.strokeStyle = INK; g.lineWidth = m * 0.075; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(px, base + post * 0.62); g.lineTo(px + s * m * 0.24, base + 2); g.stroke(); } g.strokeStyle = mid; g.lineWidth = m * 0.048; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(px, base + post * 0.62); g.lineTo(px + s * m * 0.24, base + 2); g.stroke(); }
  const arch = (cx, dy, w, r = 1) => { g.beginPath(); g.moveTo(cx - w / 2, base + dy); g.lineTo(cx - w / 2, top + dy + (a / 2) * r + (a - w) / 2); g.arc(cx, top + dy + a / 2, (w / 2), Math.PI, 0); g.lineTo(cx + w / 2, base + dy); g.closePath(); };
  const cx = x0 + a / 2;
  // the side and the top, back from the door
  g.beginPath(); g.moveTo(cx, top); g.lineTo(cx + side, top + rise); g.quadraticCurveTo(cx + side + a * 0.5, top + rise, cx + side + a * 0.5, top + rise + a * 0.5); g.lineTo(cx + side + a * 0.5, base + rise); g.lineTo(cx, base); g.closePath();
  g.strokeStyle = INK; g.lineWidth = 8; g.stroke(); g.fillStyle = steps(g, 0, top + rise, 0, base, ["#ff9a80", "#f0513f", "#cf2f36", "#8e1a2c"]); g.fill();
  g.save(); g.clip(); g.fillStyle = "#ffc9b2"; g.fillRect(cx, top + rise + m * 0.045, side + a, m * 0.022); g.fillStyle = "#fff1cf"; g.fillRect(cx, base - m * 0.17, side + a, m * 0.055); g.fillStyle = "#7a1526"; g.fillRect(cx, base - m * 0.05, side + a, m * 0.06);
  // an envelope, painted on it
  const ex = cx + side * 0.66, ey = top + m * 0.29, ew = m * 0.27, eh = m * 0.18; g.fillStyle = "#fff1cf"; g.fillRect(ex - ew / 2, ey - eh / 2, ew, eh); g.strokeStyle = "#b3283a"; g.lineWidth = m * 0.02; g.beginPath(); g.moveTo(ex - ew / 2, ey - eh / 2); g.lineTo(ex, ey + eh * 0.12); g.lineTo(ex + ew / 2, ey - eh / 2); g.stroke(); g.restore();
  // the mouth of it
  arch(cx, 0, a); g.strokeStyle = INK; g.lineWidth = 8; g.stroke(); g.fillStyle = "#c4303a"; g.fill(); arch(cx, 0, a * 0.8); g.fillStyle = steps(g, 0, top, 0, base, ["#2a0d1a", "#4a1524", "#1b0812"]); g.fill();
  // the letters in it
  g.save(); arch(cx, 0, a * 0.8); g.clip(); [["#cfe6ee", 0.12, 0.1], ["#ffe3ae", -0.05, 0.02]].forEach(([c, dx, r], i) => { g.save(); g.translate(cx + dx * a, base - hb * (0.42 - i * 0.05)); g.rotate(r); g.fillStyle = "#4a1524"; g.fillRect(-a * 0.32, -hb * 0.34, a * 0.64, hb); g.fillStyle = c; g.fillRect(-a * 0.29, -hb * 0.31, a * 0.58, hb); g.restore(); }); g.restore();
  // its door, let down
  const drop = open_, dw = a * 0.98; poly(g, [[cx - a / 2, base - 2], [cx + a / 2, base - 2], [cx + a / 2 - m * 0.1, base + m * 0.17 * drop], [cx - dw * 0.5 - m * 0.13, base + m * 0.17 * drop]]); g.strokeStyle = INK; g.lineWidth = 7; g.stroke(); g.fillStyle = steps(g, 0, base, 0, base + m * 0.17, ["#ff8f76", "#d8383c"]); g.fill();
}
function parcels(g) {
  const { deck, wide, m } = at; if (!wide) return;
  const x = W * 0.9, u = m / 260, put = (dx, w, h, y, c, tie, turn = 0) => { g.save(); g.translate(x + dx * u, y); g.rotate(turn); g.fillStyle = INK; g.fillRect((-w / 2) * u - 4, -h * u - 4, w * u + 8, h * u + 6); g.fillStyle = steps(g, 0, -h * u, 0, 0, c); g.fillRect((-w / 2) * u, -h * u, w * u, h * u); g.fillStyle = tie; g.fillRect(-7 * u, -h * u, 14 * u, h * u); g.fillRect((-w / 2) * u, -h * 0.6 * u, w * u, 9 * u); g.restore(); };
  put(0, 128, 88, deck + 8, ["#e2b57c", "#b07c48"], "#d8483c"); put(-14, 84, 56, deck + 8 - 90 * u, ["#9cc9d8", "#5b8ea6"], "#fff1cf", -0.04); put(92, 76, 60, deck + 14, ["#f0d49a", "#c79c5e"], "#2f6fb3");
}

/* ---------- What does ---------- */
let stage = null, still = null, wx = {}, rings = [], T = 0, said = 0, flag = 1, L = LIGHT.day, late = "", hid = false;
function backdrop() {
  const air = airNow(), O = LIGHT[(late = hour())], dull = (c, k = 0) => "#" + dulled(air, rgb(tint(c, O.sky[2], k))).map((v) => Math.round(v).toString(16).padStart(2, "0")).join(""); dock.dataset.dock = late;
  // (greyer under cloud, and in fog the far side fades into the air. No sun or moon in a wet sky)
  L = { ...O, sky: O.sky.map((c) => dull(c)), far: O.far.map((c, i) => dull(c, air.fog * (0.75 - i * 0.12))), pine: dull(O.pine, air.fog * 0.42), sea: O.sea.map((c, i) => dull(c, air.fog * (0.4 - i * 0.18))), dash: O.dash.map((c) => dull(c)) }; hid = air.cover > 0.8; { const [r, g, b] = rgb(L.sky[0]); dock.dataset.under = r * 0.3 + g * 0.59 + b * 0.11 < 118 ? "dark" : "light"; }
  still = document.createElement("canvas"); still.width = stage.w; still.height = stage.h;
  const g = still.getContext("2d"), k = stage.w / W; g.scale(k, k); land(g, L);
  still.near = document.createElement("canvas"); still.near.width = stage.w; still.near.height = stage.h;
  const n = still.near.getContext("2d"); n.scale(k, k); jetty(n, L); parcels(n); mailbox(n, L, 1);
  // clouds over it, as over the pond: behind the hills, the box and everything on the jetty
  const cols = Math.ceil(W / C), rows = Math.ceil(H / C), d = n.getImageData(0, 0, stage.w, stage.h).data, u = scale(), hills = [0, 1].map((j) => ridge(j, u)), top = [];
  for (let x = 0; x < cols; x++) top[x] = Math.min(hills[0](x * C), hills[1](x * C) - u * 46 * (0.5 + rnd(x >> 3, 9)));
  clouds.set(air, { W, H, cols, rows, cell: [C, C * 2], grid: [C, C], sky: rgb(L.sky[at.wide ? 1 : 2]), top: at.wide ? 0.05 : (at.hz - 190) / H, foot: (at.hz - 26 * u) / H, few: true, open: (x, y) => y * C < top[x] && !d[(Math.min(stage.h - 1, ((y + 0.5) * C * k) | 0) * stage.w + Math.min(stage.w - 1, ((x + 0.5) * C * k) | 0)) * 4 + 3] }, late);
}
const clouds = createClouds();
function reeds(g) {
  const n = at.wide ? 22 : 0, night = late === "night" || late === "evening", [low, mid, top] = night ? ["#0c2a30", "#17443f", "#2c6a5a"] : ["#235243", "#3c7a4d", "#6fae5c"];
  for (let i = 0; i < n; i++) {
    const x = W * 0.004 + i * 15 + rnd(i) * 9 + (i > 12 ? W * 0.21 : 0), tall = 44 + rnd(i, 2) * 74, lean = Math.sin(T * 1.1 + i * 0.7) * 6 + (rnd(i, 3) - 0.5) * 18, cat = i % 4 === 1;
    for (let h = 0; h < tall; h += C) { const v = h / tall, on = cell(x + lean * v * v), wide = v < 0.7 && !cat ? 2 : 1; g.fillStyle = low; g.fillRect(on, cell(H - h), wide * C, C); g.fillStyle = v > 0.6 ? top : mid; g.fillRect(on, cell(H - h), C, C); }
    if (cat) { const on = cell(x + lean); g.fillStyle = night ? "#4a3030" : "#7a4a2a"; g.fillRect(on - C, cell(H - tall) - C * 5, C * 2, C * 5); g.fillStyle = night ? "#6d4740" : "#a56a3c"; g.fillRect(on - C, cell(H - tall) - C * 5, C, C * 5); }
  }
}
function water(g) {
  const { hz } = at, D = H - hz, n = at.wide ? 15 : 11;
  // a few long swells, further apart the nearer they are, each lit along its top
  for (let i = 0; i < n; i++) {
    const v = ((i + 0.6) / n) ** 1.5, y = hz + 8 + D * v, len = 26 + 96 * v, gap = len * 4.2 + 60, drift = T * (3 + 11 * v) * (i % 2 ? 1 : -1), start = rnd(i) * gap + drift;
    for (let x = (((start % gap) + gap) % gap) - gap; x < W + len; x += gap) {
      const id = Math.round((x - start) / gap), l = cell(len * (0.5 + rnd(id, i) * 0.7)), breathe = Math.sin(T * 0.9 + id * 2 + i), up = cell(y + breathe * 3 * v), on = cell(x), w = cell(l * (0.75 + 0.25 * breathe));
      g.fillStyle = L.dash[1]; g.fillRect(on, up, w, C); if (v > 0.3) { g.fillStyle = L.dash[2]; g.fillRect(on + C * 3, up + C, w - C * 2, C); }
      if (rnd(id, i + 40) > 0.55) { g.fillStyle = L.dash[0]; g.fillRect(on + cell(w * 0.3), up, cell(w * 0.3), C); }
    }
  }
  // the light's road over it
  if (hid) return ripples(g);
  const lx = cell(W * (at.wide ? 0.45 : 0.82)), far = Math.min(D, 230); for (let y = C * 2; y < far; y += C) { const v = y / far, l = cell((5 + 30 * v) * (0.55 + 0.45 * Math.sin(T * 1.3 + y * 0.31 + Math.sin(y * 0.13) * 2))); if (l < C || rnd(y, 50) < v * 0.55) continue; g.fillStyle = tint(L.lamp[0], L.sea[1], 0.3 + v * 0.45); g.fillRect(lx - l + cell(Math.sin(y * 0.21 + T * 0.9) * 7 * v), hz + y, l * 2, C); }
  ripples(g);
}
// rings where it's been touched
function ripples(g) {
  rings = rings.filter((r) => T - r.t < 1.7);
  for (const r of rings) for (let j = 0; j < 3; j++) { const v = part(T - r.t, j * 0.18, 1.1 + j * 0.24); if (!v || v >= 1) continue; const R = 8 + out(v) * 92 * r.s; g.globalAlpha = (1 - v) * 0.95; g.strokeStyle = j ? L.dash[0] : L.foam; g.lineWidth = 5.4 * (1 - v * 0.6); g.beginPath(); g.ellipse(r.x, r.y, R, R * 0.3, 0, 0, TAU); g.stroke(); }
  g.globalAlpha = 1;
}
function weather(g) {
  const snow = wx.snow > 0, n = snow ? 70 : wx.rain > 0 ? 80 : 0; if (!n) return;
  g.strokeStyle = g.fillStyle = L.foam; g.lineWidth = 2.4;
  for (let i = 0; i < n; i++) { const v = (rnd(i, 7) + T * (snow ? 0.07 + rnd(i, 8) * 0.05 : 0.9 + rnd(i, 8) * 0.3)) % 1, y = v * H, x = ((rnd(i, 9) * 1.2 + (snow ? Math.sin(T + i) * 0.012 : -v * 0.05)) % 1) * W; if (snow) { const s = 3.4 + rnd(i, 4) * 3; g.fillRect(x, y, s, s); } else { g.globalAlpha = 0.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 4, y + 22); g.stroke(); g.globalAlpha = 1; } }
}
// The letter, from this far off: its flap, its seal and its striped edge
function post(g, x, y, s) {
  const h = s * 0.667, b = s * 0.055; g.save(); box(g, x, y, s, h); g.clip(); g.fillStyle = "#fff6dc"; g.fillRect(x, y, s, h);
  for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? "#d8483c" : "#2f6fb3"; g.fillRect(x + (i * s) / 14, y, s / 21, b); g.fillRect(x + (i * s) / 14, y + h - b, s / 21, b); }
  g.strokeStyle = "#b8934f"; g.lineWidth = s * 0.026; g.beginPath(); g.moveTo(x, y + b); g.lineTo(x + s / 2, y + h * 0.58); g.lineTo(x + s, y + b); g.stroke(); g.fillStyle = "#cf3a3c"; disc(g, x + s / 2, y + h * 0.56, s * 0.09); g.fill(); g.restore();
}
// PELIPPER, away with a letter: off its box, round over the lake, and back to it
let trip = null;
function flight(g) {
  if (!trip) return;
  const t = T - trip.t, size = at.m * 1.02, off = part(t, 0, 1.9), home = part(t, 3.4, 5);
  if (off < 1 && !home) { const e = into(off) * 0.6 + off * 0.4, x = mix(at.x, -size, e), y = mix(at.top - size * 0.42, H * 0.1, soft(off)) + hump(off * 1.2) * H * 0.07, b = Math.sin(t * 15); K.pelipper(g, x, y + b * 6, size * (1 - off * 0.25), b, -0.1 + 0.16 * off); g.save(); g.translate(x - size * 0.42 * (1 - off * 0.25), y - size * 0.12 + b * 6); g.rotate(-0.16); const s = size * 0.36; g.fillStyle = INK; g.fillRect(-s * 0.7 - 3, -s * 0.2 - 3, s + 6, s * 0.68 + 6); post(g, -s * 0.7, -s * 0.2, s); g.restore(); }
  else if (home > 0 && home < 1) { const e = out(home), b = Math.sin(t * 15); K.pelipper(g, mix(W + size, at.x, e), mix(-size * 0.3, at.top - size * 0.42, e) + b * 5, size, b, 0.2 * (1 - e)); }
  else if (home >= 1) { trip = null; peli.el.style.visibility = ""; peli.hop = 1; flag = 1; }
}
function paint() {
  const { g } = stage, k = stage.w / W;
  if (late !== hour()) backdrop();
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(still, 0, 0); g.setTransform(k, 0, 0, k, 0, 0);
  const sx = W * (at.wide ? 0.45 : 0.82), sy = at.wide ? H * 0.2 : at.hz - 96, r = at.wide ? 34 : 20;
  // (the hills go over what's in the sky: it's kept above them)
  if (late === "night" && !hid) for (let i = 0; i < 60; i++) { const x = rnd(i, 11) * W, y = rnd(i, 12) * at.hz * 0.68; const k = Math.abs(Math.sin(T * 0.5 + i)); g.fillStyle = tint(L.sky[1], "#e8f3ff", 0.35 + 0.6 * k * rnd(i, 13)); g.fillRect(cell(x), cell(y), C, C); if (i % 13 === 0) { g.fillStyle = tint(L.sky[1], "#e8f3ff", 0.35); g.fillRect(cell(x) - C, cell(y), C, C); g.fillRect(cell(x) + C, cell(y), C, C); g.fillRect(cell(x), cell(y) - C, C, C); g.fillRect(cell(x), cell(y) + C, C, C); } } g.globalAlpha = 1;
  if (!hid) {
    for (const [q, a] of [[3, 0.12], [2.3, 0.16], [1.65, 0.24]]) { g.globalAlpha = a * (late === "night" ? 0.7 : 1); g.fillStyle = L.lamp[0]; disc(g, sx, sy, r * q); g.fill(); } g.globalAlpha = 1;
    g.fillStyle = L.lamp[late === "day" ? 1 : 0]; disc(g, sx, sy, r); g.fill(); if (late === "night") { g.fillStyle = "#cfd4da"; for (const [a, b, c] of [[-0.3, -0.2, 0.22], [0.32, 0.24, 0.27], [0.12, -0.5, 0.14]]) { disc(g, sx + a * r, sy + b * r, c * r); g.fill(); } }
  }
  water(g); reeds(g); g.drawImage(still.near, 0, 0, W, H);
  // the flag's up while there's something to collect
  flag += ((trip || out_ ? 0 : 1) - flag) * (still_() ? 1 : 0.2); const fx = at.x + at.m * 0.5, fy = at.top + at.m * 0.36, a = mix(0.1, -Math.PI / 2, flag); g.save(); g.translate(fx, fy); g.rotate(a + (still_() ? 0 : Math.sin(T * 2.2) * 0.02)); g.fillStyle = INK; g.fillRect(-7, -9, at.m * 0.33 + 12, 18); g.fillRect(at.m * 0.2 - 4, -at.m * 0.13 - 4, at.m * 0.14 + 9, at.m * 0.14 + 8); g.fillStyle = "#f7c948"; g.fillRect(-3, -5, at.m * 0.33 + 4, 10); g.fillRect(at.m * 0.2, -at.m * 0.13, at.m * 0.14, at.m * 0.14); g.restore();
  // the letter waiting in it, nodding when it's pointed at
  if (!trip && !out_) { const m = at.m, nod = lean * 0.12 + (still_() ? 0 : Math.sin(T * 1.6) * 0.02), x = at.x - m * 0.4, y = at.top + m * (0.44 - lean * 0.05), s = m * 0.5; g.save(); g.translate(x, y); g.rotate(-0.3 - nod); g.fillStyle = INK; g.fillRect(-s * 0.62 - 4, -s * 0.33 - 4, s + 8, s * 0.667 + 8); post(g, -s * 0.62, -s * 0.33, s); g.restore(); }
  flight(g); weather(g);
  stage.show();
}
const still_ = () => calm.matches;

/* ---------- PELIPPER on its box, and WOOPER waiting for the post ---------- */
const open = dock.querySelector("[data-letter]"), actor = (sel, art) => { const el = dock.querySelector(sel); return { el, art, G: createGrid(el.querySelector("canvas"), ["line"], { gl: true, fine: true, flat: true, fontSize: () => 5.2, scene: () => (late === "evening" ? "dusk" : late || "day") }), hop: 0, look: 0, tick: 0, size: 0 }; };
const peli = actor(".peli", PELIPPER), woop = actor(".woop", WOOPER), actors = [peli, woop];
let ready = false, lean = 0, near = false, out_ = false;
function pose(a) {
  const { G, art } = a, s = (G.H * 0.8) / Math.max(art.h + (art.up || 0), art.w), w = art.w * s, h = art.h * s, up = a.hop ? hump(a.hop / 9) * G.H * 0.09 : 0, breathe = still_() ? 0 : Math.sin(a.tick * 0.16 + (a === woop ? 2 : 0)) * 0.014, squash = a.hop === 1 || a.hop === 9 ? 0.05 : 0;
  G.clear(); G.actor(art, (G.W - w) / 2, G.H * 0.97 - h - up, s, { t: a.tick }, { sy: 1 + breathe - squash, sx: 1 - breathe * 0.5 + squash, rot: a.look * 0.05 }); G.sample(); G.render();
}
const HEART = { poke(a) { if (!a.hop) a.hop = 1; a.look = a.look > 0 ? -1 : 1; sfx("cry", a === peli ? "pelipper" : "wooper"); if (still_()) pose(a); } };
for (const a of actors) a.el.addEventListener("click", () => HEART.poke(a));

let last = 0, seen = true;
function loop(now) {
  requestAnimationFrame(loop);
  if (!seen || document.hidden || calm.matches || now - last < (trip ? 32 : 66)) return;
  const d = Math.min(0.1, (now - last) / 1000); last = now; T += d; lean += ((near ? 1 : 0) - lean) * 0.3;
  paint();
  if (!ready || (said = (said + 1) % (trip ? 1 : 2))) return;
  for (const a of actors) { a.tick++; if (a.hop) a.hop = (a.hop + 1) % 10; a.look *= 0.86; if (a.el.style.visibility !== "hidden") pose(a); }
  if (Math.random() < 0.006) actors[Math.random() < 0.5 ? 0 : 1].hop ||= 1;
}
function again() {
  measure(); if (!stage || !W) return;
  stage.fit(4, W, H); backdrop(); paint();
  if (ready) for (const a of actors) { a.G.readPalette(); a.G.resize(); pose(a); }
}
stage = K.make?.(); if (stage) window.dye(stage.g, ""); // (sky, water and a mailbox: the same colours in Austin)
if (stage) {
  stage.flat(); stage.canvas.className = "dock__art"; dock.prepend(stage.canvas, clouds.box);
  new ResizeObserver(again).observe(dock); again();
  document.addEventListener("themechange", again); onAir(() => { if (!W) return; backdrop(); if (still_()) paint(); });
  requestAnimationFrame(loop);
  Promise.all([document.fonts.load(`10px "JetBrains Mono"`).catch(() => {}), loadCast([PELIPPER, WOOPER])]).then(() => { roll(PELIPPER); ready = true; again(); });
  annArbor().then((w) => { wx = (w && w.now) || fakeNow(null, location.search) || {}; if (still_()) paint(); });
  const drift = () => clouds.run(seen && !document.hidden && !calm.matches); document.addEventListener("visibilitychange", drift); drift();
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; drift(); }).observe(dock);
}
// The water answers a touch, as the pond's does
dock.addEventListener("pointerdown", (e) => {
  const r = dock.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  if (e.target.closest("button, .peli, .woop") || y < at.hz + 4 || (y > at.deck - 14 && x > at.from)) return;
  rings.push({ x, y, t: T, s: mix(0.4, 1.15, (y - at.hz) / (H - at.hz)) }); sfx("splash", 4);
});
for (const t of ["pointerenter", "focus"]) open.addEventListener(t, () => { near = true; });
for (const t of ["pointerleave", "blur"]) open.addEventListener(t, () => { near = false; });

// For the letter: where it's kept, whether it's out, and taking it away
export const slot = open;
export const taken = (is) => { out_ = is; peli.look = is ? -1 : 0; if (still_()) paint(); };
export function deliver() { if (!stage || trip || calm.matches) return; trip = { t: T }; peli.el.style.visibility = "hidden"; sfx("cry", "pelipper"); }
export const nod = () => { woop.look = 1; if (!woop.hop && Math.random() < 0.1) woop.hop = 1; };
