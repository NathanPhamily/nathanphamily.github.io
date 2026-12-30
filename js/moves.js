// Battle moves for the Pokémon in the dive, painted in among them (js/meadow-fx.js) so they're read into
// the same characters as everything else. Each gets how far through it is (p, 0 to 1) and where its user
// is, in canvas pixels: middle (x, y), size (w, h), mouth (mx, my), facing d. z is about a body's length
import { createFx } from "./meadow-fx.js";
import { sfx } from "./sound.js";

const { sin, cos, abs, min, max, PI, random, floor, sqrt, pow } = Math, TAU = PI * 2;
const cl = (n) => max(0, min(1, n)), seg = (p, a, b) => cl((p - a) / (b - a)), ease = (t) => { t = cl(t); return t * t * (3 - 2 * t); }, hump = (p, a = 0, b = 1) => sin(seg(p, a, b) * PI), mix = (a, b, k) => a + (b - a) * k;
const noise = (i) => { const v = sin(i * 127.1) * 43758.5; return v - floor(v); };
const DEEP = "#2b86dc", BLUE = "#55b4f2", PALE = "#a8e4ff", FOAM = "#f1fcff", GOLD = "#ffd23d", PINK = "#ff9fd0";

// How long each one takes, in ticks (12 a second), and the light it gives off in the dark
export const MOVES = {
  "SPLASH": [28, [170, 226, 255]], "FLAIL": [34, [255, 224, 140]], "WATER GUN": [32, [130, 210, 255]], "HYDRO PUMP": [44, [130, 210, 255]], "HYPER BEAM": [54, [255, 196, 110]],
  "BUBBLE BEAM": [46, [170, 226, 255]], "AURORA BEAM": [42, [210, 190, 255]], "TWISTER": [52, [150, 190, 255]], "WHIRLPOOL": [54, [120, 200, 255]], "AQUA RING": [54, [160, 236, 255]],
  "OCTAZOOKA": [48, [190, 150, 255]], "DISCHARGE": [34, [255, 236, 130]], "ANCIENT POWER": [56, [255, 200, 110]], "CRUNCH": [28, [255, 235, 220]], "WATER PULSE": [42, [190, 200, 255]],
  "AQUA JET": [30, [150, 220, 255]], "AQUA TAIL": [34, [150, 220, 255]], "DRAGON PULSE": [48, [170, 130, 255]], "AEROBLAST": [36, [220, 236, 255]], "WATER SPOUT": [56, [150, 220, 255]],
  "RECOVER": [42, [170, 255, 180]], "YAWN": [54, [255, 200, 224]], "SPIKE CANNON": [42, [255, 226, 160]], "CLAMP": [34, [200, 226, 255]],
};
// What each sounds like when it's called for: [sound, how far in]
const HEARD = {
  "SPLASH": [["splash", 0.05], ["bubble", 0.7]], "FLAIL": [["bubble", 0.05], ["thump", 0.4]], "WATER GUN": [["surf", 0.1]], "HYDRO PUMP": [["surf", 0.12], ["thump", 0.2]], "HYPER BEAM": [["power", 0.02], ["warp", 0.34]],
  "BUBBLE BEAM": [["bubble", 0.05], ["pop", 0.5]], "AURORA BEAM": [["shiny", 0.1]], "TWISTER": [["northwind", 0.05]], "WHIRLPOOL": [["surf", 0.05]], "AQUA RING": [["shiny", 0.1]], "OCTAZOOKA": [["pop", 0.1], ["splash", 0.32]],
  "DISCHARGE": [["thunder", 0.08]], "ANCIENT POWER": [["knock", 0.05], ["warp", 0.5], ["thump", 0.74]], "CRUNCH": [["bite", 0.4]], "WATER PULSE": [["sonar", 0.08], ["sonar", 0.4]], "AQUA JET": [["glide", 0.05]], "AQUA TAIL": [["surf", 0.2]],
  "DRAGON PULSE": [["power", 0.02], ["warp", 0.36], ["thump", 0.7]], "WATER SPOUT": [["whale", 0.02], ["splash", 0.3]], "RECOVER": [["level", 0.05]], "YAWN": [["hum", 0.1], ["pop", 0.82]], "SPIKE CANNON": [["knock", 0.12], ["knock", 0.3], ["knock", 0.48]], "CLAMP": [["knock", 0.32]],
};

// How a move carries its user along: forward and up (in its own widths and heights), turning (nose up is
// below 0) and stretching. Every one of them winds up, lets go and settles
const recoil = (p, at, end, back) => -back * ease(seg(p, at, at + 0.06)) * (1 - ease(seg(p, end, 1)));
const BODY = {
  "SPLASH": (p) => ({ y: -0.95 * hump(p, 0.08, 0.72) + 0.08 * hump(p, 0.72, 1), r: TAU * ease(seg(p, 0.1, 0.72)), sy: 1 - 0.2 * hump(p, 0, 0.14) - 0.14 * hump(p, 0.7, 0.9), sx: 1 + 0.12 * hump(p, 0, 0.14) + 0.1 * hump(p, 0.7, 0.9) }),
  "FLAIL": (p) => { const e = hump(p, 0, 1); return { x: 0.16 * sin(p * 31) * e, y: 0.14 * sin(p * 47) * e, r: 0.55 * sin(p * 38) * e, sx: 1 + 0.1 * sin(p * 60) * e, sy: 1 - 0.1 * sin(p * 60) * e }; },
  "WATER GUN": (p) => ({ x: -0.1 * hump(p, 0, 0.16) + recoil(p, 0.12, 0.6, 0.1), r: 0.12 * hump(p, 0, 0.16) - 0.1 * hump(p, 0.12, 0.8), sx: 1 + 0.12 * hump(p, 0, 0.16) - 0.06 * hump(p, 0.14, 0.7) }),
  "HYDRO PUMP": (p) => ({ x: -0.12 * hump(p, 0, 0.2) + recoil(p, 0.14, 0.62, 0.17), y: 0.008 * sin(p * 120) * hump(p, 0.14, 0.7), r: 0.16 * hump(p, 0, 0.18) - 0.09 * hump(p, 0.14, 0.75), sx: 1 + 0.08 * hump(p, 0, 0.18), sy: 1 + 0.06 * hump(p, 0, 0.18) }),
  "HYPER BEAM": (p) => ({ x: -0.1 * ease(seg(p, 0, 0.3)) * (1 - seg(p, 0.32, 0.36)) + recoil(p, 0.33, 0.72, 0.2), y: 0.012 * sin(p * 170) * hump(p, 0.1, 0.8), r: 0.14 * ease(seg(p, 0, 0.3)) * (1 - seg(p, 0.32, 0.38)) - 0.08 * hump(p, 0.33, 0.85), sx: 1 + 0.06 * hump(p, 0, 0.34) }),
  "BUBBLE BEAM": (p) => ({ x: -0.05 * hump(p, 0, 0.7) + 0.03 * sin(p * 44) * hump(p, 0, 0.6), r: -0.1 * hump(p, 0, 0.8), sx: 1 + 0.05 * sin(p * 44) * hump(p, 0, 0.6), sy: 1 - 0.05 * sin(p * 44) * hump(p, 0, 0.6) }),
  "AURORA BEAM": (p) => ({ x: recoil(p, 0.16, 0.7, 0.1), y: -0.06 * hump(p), r: -0.1 * hump(p) }),
  "TWISTER": (p) => ({ x: -0.08 * hump(p), y: -0.1 * hump(p), r: -0.24 * hump(p, 0, 0.4) + 0.12 * hump(p, 0.35, 0.9) }),
  "WHIRLPOOL": (p) => ({ x: 0.05 * sin(p * 20) * hump(p), y: 0.06 * cos(p * 20) * hump(p), r: -0.16 * hump(p) }),
  "AQUA RING": (p) => ({ y: -0.12 * hump(p), r: 0.05 * sin(p * 14) * hump(p), sy: 1 + 0.04 * hump(p) }),
  "OCTAZOOKA": (p) => ({ x: 0.08 * hump(p, 0, 0.1) - 0.2 * hump(p, 0.08, 0.5), sx: 1 + 0.16 * hump(p, 0, 0.12) - 0.14 * hump(p, 0.08, 0.3), sy: 1 - 0.1 * hump(p, 0, 0.12) + 0.12 * hump(p, 0.08, 0.3) }),
  "DISCHARGE": (p) => ({ x: 0.025 * sin(p * 130) * hump(p, 0.1, 0.9), y: 0.03 * cos(p * 110) * hump(p, 0.1, 0.9), sx: 1 - 0.14 * hump(p, 0, 0.16) + 0.1 * hump(p, 0.14, 0.5), sy: 1 - 0.14 * hump(p, 0, 0.16) + 0.1 * hump(p, 0.14, 0.5) }),
  "ANCIENT POWER": (p) => ({ y: -0.16 * ease(seg(p, 0, 0.4)) * (1 - ease(seg(p, 0.8, 1))), x: 0.12 * hump(p, 0.46, 0.7), r: -0.14 * hump(p, 0, 0.5) + 0.12 * hump(p, 0.46, 0.75) }),
  "CRUNCH": (p) => ({ x: -0.16 * hump(p, 0, 0.3) + 0.36 * hump(p, 0.24, 0.9), r: 0.18 * hump(p, 0, 0.3) - 0.14 * hump(p, 0.28, 0.7), sx: 1 + 0.1 * hump(p, 0.24, 0.6) }),
  "WATER PULSE": (p) => ({ x: -0.06 * abs(sin(p * PI * 4)) * hump(p, 0, 0.9), sx: 1 + 0.05 * sin(p * PI * 8) * hump(p, 0, 0.8), sy: 1 - 0.05 * sin(p * PI * 8) * hump(p, 0, 0.8), r: -0.08 * hump(p) }),
  "AQUA JET": (p) => ({ x: -0.2 * hump(p, 0, 0.22), r: 0.05 * sin(p * 60) * hump(p, 0.15, 0.9), sx: 1 - 0.12 * hump(p, 0, 0.2) + 0.16 * hump(p, 0.15, 0.9), sy: 1 + 0.1 * hump(p, 0, 0.2) - 0.08 * hump(p, 0.15, 0.9) }),
  "AQUA TAIL": (p) => ({ x: 0.2 * hump(p, 0.2, 0.8), y: -0.24 * hump(p, 0.1, 0.8), r: -0.3 * hump(p, 0, 0.24) + TAU * ease(seg(p, 0.18, 0.66)) }),
  "DRAGON PULSE": (p) => ({ x: -0.08 * hump(p, 0, 0.4) + recoil(p, 0.36, 0.6, 0.14), y: 0.01 * sin(p * 140) * hump(p, 0, 0.4), r: 0.14 * hump(p, 0, 0.4) - 0.12 * hump(p, 0.36, 0.7) }),
  "WATER SPOUT": (p) => ({ y: 0.05 * hump(p, 0, 0.18) - 0.03 * hump(p, 0.16, 0.9), sx: 1 + 0.1 * hump(p, 0, 0.18) - 0.05 * hump(p, 0.16, 0.8), sy: 1 - 0.1 * hump(p, 0, 0.18) + 0.06 * hump(p, 0.16, 0.8) }),
  "RECOVER": (p) => ({ y: -0.1 * abs(sin(p * PI * 3)) * hump(p), sx: 1 + 0.05 * hump(p), sy: 1 + 0.05 * hump(p) }),
  "YAWN": (p) => ({ y: 0.04 * sin(p * 12), r: -0.2 * hump(p, 0.02, 0.6) + 0.14 * hump(p, 0.55, 1), sx: 1 + 0.06 * hump(p, 0, 0.5) }),
  "SPIKE CANNON": (p) => { const q = (seg(p, 0.1, 0.72) * 5) % 1; return { x: p > 0.1 && p < 0.72 ? -0.1 * hump(q, 0, 0.7) : 0, r: 0.05 * sin(p * 50) * hump(p, 0.1, 0.8) }; },
  "CLAMP": (p) => ({ y: -0.22 * hump(p, 0.04, 0.4), sx: 1 + 0.1 * hump(p, 0, 0.36) - 0.1 * hump(p, 0.36, 0.5), sy: 1 + 0.26 * hump(p, 0, 0.36) - 0.24 * hump(p, 0.34, 0.52), r: 0.1 * sin(p * 70) * hump(p, 0.36, 0.7) }),
};
export function moveBody(name, n) { const b = BODY[name]?.(cl(n / MOVES[name][0])) || {}; return { x: b.x || 0, y: b.y || 0, r: b.r || 0, sx: b.sx || 1, sy: b.sy || 1 }; }

const hex = (c) => "#" + c.toString(16).padStart(6, "0");
export function createMoves(G) {
  const fx = createFx(760), lights = [];
  let last = 0, top0 = null;
  // Lines and rings by how wide they are to be, in pixels
  const line = (fn, a, b, c, wide, o) => fx.path(fn, a, b, c, wide / 0.55, o);
  const ring = (x, y, rx, ry, c, wide, a = 1, o = {}) => fx.oval(x, y, max(1, rx), max(1, ry), o.from || 0, o.to || TAU, c, wide / 0.55, a, o);
  const bubble = (x, y, wide, o) => fx.add({ x, y, prop: "bubble", wide, c: PALE, life: 20 + random() * 16, vy: -0.7 - random(), sway: random() * 6, grow: 1, raw: 1, ...o });
  const spray = (n, make) => { for (let i = 0; i < n; i++) fx.add(make(i, i / n, random())); };
  // Water under pressure: an even stream out of the mouth that widens as it goes, with light running along
  // it, a twist of foam round it, and a spray where it ends
  function jet(m, u, o) {
    const { p, n, x0 = u.mx, y0 = u.my } = u, { L, W, on = 0.12, off = 0.6, wave = 0.05, drop = 0.06, c = [BLUE, FOAM], twist = 1 } = o;
    const head = ease(seg(p, on, on + 0.14)), tail = seg(p, off, 0.96), z = u.z; if (p < on || tail >= 1) return null;
    const at = (k) => [x0 + u.d * L * k, y0 + sin(k * 8 - n * 0.95) * L * wave * k + L * drop * k * k], wide = (k) => W * (0.5 + 0.5 * min(1, k * 2.2)) * (1 + 0.1 * sin(k * 26 - n * 2.1)) * (1 - tail * 0.5);
    const k0 = tail * tail, k1 = head; if (k1 - k0 < 0.02) return null;
    fx.jet(at, k0, k1, wide, c[0]);
    // (streaks of light, sliding out along it)
    for (let i = 0; i < 9; i++) { const k = ((i / 9 + n * 0.055) % 1); if (k < k0 + 0.03 || k > k1 - 0.03) continue; const [x, y] = at(k), [a, b] = at(k + 0.02), r = wide(k) * 0.26 * [-1, 0.2, 0.8][i % 3]; fx.now({ x, y: y + r, ch: "-", q: Math.atan2(b - y, a - x), c: c[1], size: W * 0.7 }); }
    if (twist) for (const s of [0, PI]) line((k) => { const [x, y] = at(k); return [x, y + sin(k * 17 - n * 1.3 + s) * wide(k) * 0.72]; }, k0, k1, c[1], max(3, W * 0.13), { a: (k) => (cos(k * 17 - n * 1.3 + s) > -0.15 ? 0.95 : 0) });
    const [ex, ey] = at(k1);
    if (head > 0.96 && p < off + 0.16 && u.every(1)) spray(o.spit || 3, (i, k, r) => { const q = (r - 0.5) * 2.6 + (u.d > 0 ? 0 : PI); return { x: ex, y: ey, vx: cos(q) * z * (0.05 + random() * 0.06), vy: sin(q) * z * 0.075, drag: 0.88, ch: "Oo.o"[i % 4], c: random() < 0.5 ? c[1] : c[0], size: max(8, W * (0.35 + r * 0.4)), life: 9 + r * 8 }; });
    if (head > 0.96 && p < off + 0.2) for (const j of [0, 1]) { const q = (n * 0.13 + j / 2) % 1; ring(ex, ey, W * (0.4 + q * 0.7), W * (0.7 + q * 1.5), c[1], W * 0.14, (1 - q) * 0.9); }
    return { at, wide, k0, k1, ex, ey };
  }
  // Light drawn in to a point
  const gather = (u, x, y, c, r) => { if (u.every(1)) spray(3, () => { const q = random() * TAU, far = r * (0.8 + random() * 0.5); return { x: x + cos(q) * far, y: y + sin(q) * far, vx: -cos(q) * far * 0.11, vy: -sin(q) * far * 0.11, ch: "*o+"[floor(random() * 3)], c: c[floor(random() * c.length)], size: r * 0.15 + 5, life: 8 }; }); };
  const burst = (n, x, y, hard, make) => spray(n, (i, k, r) => ({ x, y, vx: cos(k * TAU + r * 0.4) * hard * (0.6 + r * 0.7), vy: sin(k * TAU + r * 0.4) * hard * (0.6 + r * 0.7), drag: 0.88, life: 12 + r * 10, ...make(i, k, r) }));
  // Forked lightning, new each tick
  const fork = (x0, y0, x1, y1, wide, seed) => {
    const n = 6, dx = x1 - x0, dy = y1 - y0, at = Array.from({ length: n + 1 }, (_, i) => { const o = i && i < n ? (noise(seed + i * 3.7) - 0.5) * 0.42 : 0; return [x0 + dx * i / n - dy * o, y0 + dy * i / n + dx * o]; });
    const way = (k) => { const q = min(n - 1e-6, k * n), i = floor(q), f = q - i; return [mix(at[i][0], at[i + 1][0], f), mix(at[i][1], at[i + 1][1], f)]; };
    line(way, 0, 1, GOLD, wide, { core: "#ffffff" });
    if (noise(seed) < 0.6) { const [bx, by] = at[3], s = noise(seed + 9) < 0.5 ? 0.9 : -0.9; line((k) => [bx + (dx * cos(s) - dy * sin(s)) * 0.34 * k, by + (dx * sin(s) + dy * cos(s)) * 0.34 * k], 0, 1, "#ffe884", wide * 0.6, { core: "#ffffff" }); }
  };
  const room = (u) => max(u.z * 0.9, min(G.W * 0.55, (u.d > 0 ? G.W - u.mx : u.mx) - 12)); // (how far there is to the edge)

  const DRAW = {
    "SPLASH"(m, u) {
      const { p, x, y, z, w, h } = u, base = y + h * 0.42;
      if (u.once("up", p > 0.08)) spray(14, (i, k, r) => { const q = -PI / 2 + (k - 0.5) * 2.3; return { x: x + (k - 0.5) * w * 0.8, y: base, vx: cos(q) * z * 0.1 * (0.7 + r * 0.5), vy: sin(q) * z * 0.15 * (0.6 + r * 0.6), g: z * 0.011, drag: 0.97, ch: i % 3 ? "O" : "o", c: i % 2 ? PALE : BLUE, size: z * (0.13 + r * 0.1), life: 17 + r * 6 }; });
      if (u.once("down", p > 0.7)) { spray(12, (i, k, r) => { const s = i % 2 ? 1 : -1; return { x: x + s * w * 0.3, y: base, vx: s * z * (0.05 + r * 0.08), vy: -z * 0.05 * r, g: z * 0.006, drag: 0.93, ch: "Oo~"[i % 3], c: i % 2 ? FOAM : PALE, size: z * (0.12 + r * 0.08), life: 14 }; }); for (let i = 0; i < 4; i++) bubble(x + (i - 1.5) * w * 0.2, base, z * (0.1 + random() * 0.1)); }
      // (a crown of water that opens under it, and rings running out)
      const c = hump(p, 0.08, 0.46); if (c > 0.02) for (let i = -2; i <= 2; i++) line((k) => [x + i * w * (0.17 + 0.16 * k * c), base - k * z * (0.62 - abs(i) * 0.13) * c + k * k * k * abs(i) * z * 0.12], 0, 1, i % 2 ? PALE : BLUE, z * 0.065 * (1.2 - c * 0.4), { core: FOAM });
      for (const s of [0.08, 0.2, 0.7]) { const q = seg(p, s, s + 0.4); if (q > 0 && q < 1) ring(x, base, w * (0.35 + q * 0.75), z * (0.05 + q * 0.12), s === 0.2 ? FOAM : PALE, z * 0.045, 1 - q); }
    },
    "FLAIL"(m, u) {
      const { p, x, y, z } = u;
      if (p > 0.08 && p < 0.86 && u.every(3)) { const q = random() * TAU, r = z * 0.6; burst(3, x + cos(q) * r, y + sin(q) * r * 0.8, z * 0.05, (i, k, s) => ({ prop: i ? "puff" : "star", wide: z * (i ? 0.13 + s * 0.08 : 0.24), c: i ? FOAM : "#ffe27a", c2: "#ffffff", life: 9, grow: 1 })); }
      if (p > 0.05 && p < 0.9 && u.every(2)) bubble(x + (random() - 0.5) * z, y + (random() - 0.3) * z * 0.6, z * (0.07 + random() * 0.09));
      const e = hump(p, 0.04, 0.96); for (let i = 0; i < 4; i++) { const q = i / 4 * TAU + p * 9, r = z * (0.72 + 0.08 * sin(p * 50 + i)); fx.oval(x, y, r, r * 0.8, q, q + 0.7, i % 2 ? PALE : FOAM, z * 0.05 / 0.55, e); }
    },
    "WATER GUN"(m, u) { const { z } = u; jet(m, u, { L: min(room(u), z * 2 + 90), W: z * 0.2 + 9, wave: 0.03, drop: 0.08, off: 0.56, spit: 2, twist: 0 }); if (u.p < 0.14) ring(u.mx + u.d * z * 0.06, u.my, z * 0.1, z * 0.18, FOAM, z * 0.04, 1); },
    "HYDRO PUMP"(m, u) {
      const { z, p, n } = u, L = min(room(u), z * 2.4 + 110), W = min(74, z * 0.26 + 12), j = jet(m, u, { L, W, wave: 0.02, drop: 0.02, off: 0.62, spit: 4 });
      if (p < 0.16) { gather(u, u.mx, u.my, [PALE, BLUE], z * 0.6); fx.prop("bubble", u.mx + u.d * W * 0.4, u.my, W * 1.1 * ease(p / 0.14), PALE); }
      // (collars of water where it comes out, running down it)
      if (j) for (let i = 0; i < 3; i++) { const k = (n * 0.05 + i / 3) % 1; if (k > j.k0 && k < j.k1) { const [x, y] = j.at(k); ring(x, y, W * 0.22, j.wide(k) * 0.82, i % 2 ? FOAM : PALE, W * 0.11, 0.9); } }
    },
    "HYPER BEAM"(m, u) {
      const { z, p, n } = u, L = min(room(u), z * 4), W = min(96, z * 0.3 + 14), bx = u.mx + u.d * W * 0.5, by = u.my;
      if (p < 0.34) { const c = ease(p / 0.3); gather(u, bx, by, ["#ffb04a", "#fff0b0", "#ff7a3a"], z * 0.9); fx.prop("glow", bx, by, W * 2.6 * c, "#ffb04a", { c2: "#fff3cf", rot: n * 0.2 }); fx.prop("orb", bx, by, W * 1.25 * c * (1 + 0.06 * sin(n * 2)), "#ff8a35", { c2: "#ffe9a0", rot: n * 0.3 }); for (let i = 0; i < 2; i++) fx.oval(bx, by, W * (0.95 + i * 0.2) * c, W * (0.4 + i * 0.3) * c, n * 0.7 + i * 2, n * 0.7 + i * 2 + 3, "#fff0b0", W * 0.08 / 0.55, c); return; }
      jet(m, { ...u, my: by }, { L, W, on: 0.33, off: 0.74, wave: 0.004, drop: 0, c: ["#ff9b3d", "#fff6d0"], spit: 5 });
      if (p < 0.78) { fx.prop("glow", bx, by, W * (1.5 + 0.2 * sin(n * 3)), "#ffb04a", { c2: "#ffffff", rot: n * 0.3 }); if (u.every(1)) spray(2, () => ({ x: bx + u.d * random() * L * 0.8, y: by + (random() - 0.5) * W, vx: u.d * z * 0.05, vy: (random() - 0.5) * z * 0.05, ch: "*+"[floor(random() * 2)], c: "#ffe08a", size: W * 0.3, life: 9 })); }
    },
    "BUBBLE BEAM"(m, u) {
      const { z, p, n } = u, L = min(room(u), z * 2.2 + 100), len = MOVES["BUBBLE BEAM"][0];
      for (let i = 0; i < 16; i++) {
        const f = n - i * 1.25, life = 18 + noise(i + 3) * 7; if (f <= 0 || f > life + 4 || n > len - 1) continue;
        const k = min(f, life) / 25, s = z * (0.12 + noise(i + 11) * 0.17) + 3, x = u.mx + u.d * L * (1 - pow(1 - k, 1.7)) * (0.7 + noise(i) * 0.4), y = u.my + sin(f * 0.34 + i * 1.9) * z * 0.05 * f * 0.24 + (noise(i + 5) - 0.5) * z * 1.1 * k - k * k * z * 0.25;
        if (f > life) { const q = (f - life) / 4; for (let j = 0; j < 6; j++) { const a = j / 6 * TAU + i; fx.now({ x: x + cos(a) * s * (0.5 + q * 0.5), y: y + sin(a) * s * (0.5 + q * 0.5), ch: "-", q: a, c: FOAM, size: s * 0.36, a: 1 - q }); } continue; }
        fx.prop("bubble", x, y, s * min(1, 0.3 + f / 5), i % 4 ? PALE : "#ffc9ea", { sx: 1 + 0.08 * sin(f * 0.9 + i) });
      }
      if (p < 0.5) ring(u.mx + u.d * z * 0.05, u.my, z * 0.06, z * (0.13 + 0.03 * sin(n * 2)), FOAM, z * 0.04, 0.9);
    },
    "AURORA BEAM"(m, u) {
      const { z, p, n } = u, L = min(room(u), z * 2.4 + 110), W = z * 0.42 + 10, k0 = seg(p, 0.66, 0.98), k1 = ease(seg(p, 0.14, 0.34)); if (p < 0.16) gather(u, u.mx, u.my, ["#ffb3e2", "#b8f0ff", "#fff3b8"], z * 0.5);
      if (k1 > 0 && k0 < 1) {
        ["#ff9fcf", "#ffd98a", "#b6f29a", "#8fe3ff", "#c3a8ff"].forEach((c, i) => line((k) => [u.mx + u.d * L * k, u.my + (i - 2) * W * 0.17 * min(1, 0.25 + k * 1.6) + sin(k * 7 - n * 0.6 + i * 0.35) * W * 0.16 * k], k0, k1, c, W * 0.17, { core: "#ffffff", flow: n * 1.4 }));
        if (u.every(1)) { const k = mix(k0, k1, random()); fx.add({ x: u.mx + u.d * L * k, y: u.my + (random() - 0.5) * W * 1.3, vy: 0.5, sway: random() * 6, ch: "*", c: random() < 0.5 ? "#ffffff" : "#c9f4ff", size: z * 0.13 + 5, life: 15 }); }
        const ex = u.mx + u.d * L * k1; if (k1 > 0.95 && p < 0.8) for (const j of [0, 0.5]) { const q = (n * 0.09 + j) % 1; ring(ex, u.my, W * (0.2 + q * 0.5), W * (0.4 + q * 0.7), j ? "#ffd3ee" : "#dff8ff", W * 0.07, 1 - q); }
      }
    },
    "TWISTER"(m, u) {
      const { z, p, n } = u, e = ease(seg(p, 0, 0.2)) * (1 - ease(seg(p, 0.82, 1))), S = min(z * 1.05, 170), x0 = u.mx + u.d * (S * 0.55 + S * 0.8 * p), H = S * 1.5 * e; if (e < 0.03) return;
      const R = (k) => S * (0.09 + 0.5 * pow(k, 1.3)) * e, X = (k) => x0 + sin(k * 3 + n * 0.32) * S * 0.09 * (0.4 + k), Y = (k) => u.y + H * 0.5 - k * H;
      // (a funnel of water, dark down its throat, with bands of foam winding up the outside)
      ring(X(1), Y(1), R(1), R(1) * 0.24, PALE, S * 0.05, 1, { from: PI, to: TAU, back: 1 });
      fx.jet((k) => [X(k), Y(k)], 0, 0.97, (k) => R(max(0, k)) * 1.9, DEEP, { a: 0.9, flat: 1 }); fx.jet((k) => [X(1) + (k - 0.5) * R(1) * 1.5, Y(1)], 0, 1, (k) => R(1) * 0.44 * sin(k * PI), "#1d4f96", { flat: 1 });
      for (let i = 0; i < 6; i++) { const t0 = ((i / 6 + n * 0.028) % 1) * 1.3 - 0.2; line((q) => { const k = cl(t0 + q * 0.17), a = PI - q * PI; return [X(k) + cos(a) * R(k) * 0.97, Y(k) + sin(a) * R(k) * 0.24]; }, 0, 1, i % 2 ? PALE : FOAM, S * (0.035 + 0.05 * cl(t0)), { a: (q) => (t0 + q * 0.17 > 0.02 && t0 + q * 0.17 < 0.97 ? 0.95 : 0) }); }
      ring(X(1), Y(1), R(1), R(1) * 0.24, FOAM, S * 0.055, 1, { from: 0, to: PI });
      if (u.every(1)) spray(2, (i, k, r) => { const f = random(), a = random() < 0.5 ? 1 : -1; return { x: x0 + a * S * (0.12 + 0.44 * f), y: u.y + H * 0.5 - f * H, vx: a * z * 0.03, vy: -z * 0.03, drag: 0.94, prop: r < 0.5 ? "bubble" : undefined, ch: "o", wide: S * (0.05 + r * 0.09), c: PALE, size: S * 0.09, life: 13, sway: r * 6 }; });
      if (u.every(3)) fx.add({ x: x0 + (random() - 0.5) * S * 0.5, y: u.y + H * 0.52, vx: (random() - 0.5) * z * 0.05, vy: -0.4, prop: "puff", wide: S * 0.2, c: "#cfe6f2", life: 13, grow: 1, a: 0.8 });
    },
    "WHIRLPOOL"(m, u) {
      const { z, p, n } = u, e = ease(seg(p, 0, 0.24)) * (1 - ease(seg(p, 0.8, 1))), S = min(z * 1.1 + 34, 190), x = u.mx + u.d * (S * 0.76 + S * 0.35 * p), y = u.y, R = S * 0.62 * e; if (e < 0.03) return;
      // (seen a little from the side: arms winding in to a dark middle)
      for (let r = 4; r > 0; r--) ring(x, y, R * r * 0.25, R * r * 0.21, ["#123f78", "#1c5ca4", DEEP, BLUE][r - 1], R * 0.24, 0.55);
      for (let i = 0; i < 5; i++) line((k) => { const q = i / 5 * TAU + n * 0.42 + k * 3.3, r = R * (1.06 - k * 0.94); return [x + cos(q) * r, y + sin(q) * r * 0.86]; }, 0, 1, i % 2 ? FOAM : PALE, R * 0.085, { a: (k) => 1 - k * 0.45 });
      if (u.every(1)) { const q = random() * TAU; fx.add({ x: x + cos(q) * R * 1.25, y: y + sin(q) * R * 1.1, vx: (-sin(q) * 0.13 - cos(q) * 0.1) * R, vy: (cos(q) * 0.13 - sin(q) * 0.1) * R, prop: "bubble", wide: S * (0.05 + random() * 0.07), c: PALE, life: 9 }); }
    },
    "AQUA RING"(m, u) {
      const { x, y, z, w, h, p, n } = u, c = [PALE, PINK, BLUE, "#d9f8ff"];
      for (let i = 0; i < 4; i++) { const k = seg(p, i * 0.13, i * 0.13 + 0.55); if (k <= 0 || k >= 1) continue; const a = min(1, k * 6) * min(1, (1 - k) * 3), rx = w * (0.52 + 0.16 * hump(k)), ry = rx * 0.2, yy = y + h * (0.52 - k * 1.05);
        ring(x, yy, rx, ry, c[i], z * 0.055, a, { from: PI, to: TAU, back: 1 }); ring(x, yy, rx, ry, c[i], z * 0.07, a, { from: 0, to: PI });
        for (const s of [0, 0.5]) { const q = (n * 0.05 + i * 0.2 + s) % 1 * PI; fx.now({ x: x + cos(q) * rx, y: yy + sin(q) * ry, ch: "*", c: "#ffffff", size: z * 0.13, a }); } }
      if (p < 0.8 && u.every(3)) bubble(x + (random() - 0.5) * w, y + h * 0.4, z * (0.07 + random() * 0.09), { c: random() < 0.3 ? "#ffd0ea" : PALE });
      if (p < 0.8 && u.every(4)) fx.add({ x: x + (random() - 0.5) * w, y: y + (random() - 0.2) * h, vy: -0.9, ch: "+", c: "#ffffff", size: z * 0.12, life: 14 });
    },
    "OCTAZOOKA"(m, u) {
      const { z, p, n } = u, L = min(room(u) * 0.85, z * 1.8 + 90), f = seg(p, 0.08, 0.3), at = (k) => [u.mx + u.d * L * k, u.my - sin(k * PI) * z * 0.34], R = z * 0.3 + 6;
      if (f < 1 && p > 0.08) { const [x, y] = at(f); for (let i = 1; i < 6; i++) { const k = f - i * 0.07; if (k > 0) { const [a, b] = at(k); fx.now({ x: a, y: b + sin(i * 2) * R * 0.14, ch: "O", c: i % 2 ? "#6b4fb0" : "#9a7fe0", size: R * (0.7 - i * 0.09), a: 1 - i * 0.12 }); } } fx.prop("orb", x, y, R * 1.15, "#4a3590", { c2: "#8d6fe0", rot: n * 0.5 }); }
      if (p > 0.08 && p < 0.2) { const q = seg(p, 0.08, 0.2); ring(u.mx + u.d * R * 0.2, u.my, R * (0.2 + q * 0.4), R * (0.4 + q * 0.7), "#b79cf5", R * 0.12, 1 - q); }
      const [ex, ey] = at(1);
      if (u.once("hit", f >= 1)) {
        spray(20, (i, k, r) => { const q = i * 2.4, v = R * (0.05 + r * 0.17); return { x: ex, y: ey, vx: cos(q) * v, vy: sin(q) * v - R * 0.01, drag: 0.86, prop: "ink", wide: R * (0.9 + r * 0.9), c: ["#4d3a92", "#5a45a4", "#6a53b6"][i % 3], c2: ["#513e98", "#5f49aa", "#8069cc"][i % 3], life: 18 + r * 15, grow: 1, sway: r * 6, a: 0.8 }; });
        spray(13, (i, k, r) => ({ x: ex, y: ey, vx: cos(k * TAU) * R * (0.17 + r * 0.14), vy: sin(k * TAU) * R * (0.17 + r * 0.14), drag: 0.88, g: 0.1, ch: "O", c: i % 2 ? "#5b45a4" : "#a78cf0", size: R * (0.22 + r * 0.24), life: 14 + r * 7 }));
      }
    },
    "DISCHARGE"(m, u) {
      const { x, y, z, p, n } = u, e = hump(p, 0.02, 1); if (p < 0.14) gather(u, x, y, [GOLD, "#fff7c8"], z * 0.9);
      fx.prop("glow", x, y, z * (1.5 + 0.3 * sin(n * 2.7)) * e, "#ffe27a", { c2: "#fffbe0", rot: n * 0.2, back: 1 });
      if (p > 0.12 && p < 0.86) { const s = floor(n / 1.6); for (let i = 0; i < 7; i++) { const q = i / 7 * TAU + noise(i + s * 3) * 0.7, r0 = z * 0.4, r1 = z * (0.85 + noise(i * 5 + s) * 0.65) * (0.6 + 0.4 * e); fork(x + cos(q) * r0, y + sin(q) * r0 * 0.8, x + cos(q) * r1, y + sin(q) * r1 * 0.86, z * 0.05 + 1.5, i * 17 + s * 31); } }
      if (p > 0.12 && p < 0.8 && u.every(2)) { const q = random() * TAU, r = z * (0.7 + random() * 0.5); fx.add({ x: x + cos(q) * r, y: y + sin(q) * r * 0.86, vx: cos(q) * 1.6, vy: sin(q) * 1.6, prop: random() < 0.4 ? "bolt" : undefined, wide: z * 0.13, ch: "*", c: "#ffe884", size: z * 0.16, life: 9 }); }
      const k = seg(p, 0.12, 0.5); if (k > 0 && k < 1) ring(x, y, z * (0.5 + k), z * (0.45 + k * 0.85), "#fff3a8", z * 0.05, 1 - k);
    },
    "ANCIENT POWER"(m, u) {
      const { x, y, z, w, h, p, n } = u, S = min(z * 0.32, 62), e = ease(seg(p, 0, 0.3));
      if (p < 0.8) fx.prop("glow", x, y, z * 1.6 * hump(p, 0, 0.8) * (1 + 0.05 * sin(n)), "#ffb74a", { c2: "#fff0c2", rot: n * 0.05, back: 1, a: 0.8 });
      for (let i = 0; i < 5; i++) {
        const go = seg(p, 0.46 + i * 0.05, 0.66 + i * 0.05), q = i / 5 * TAU + n * 0.13, ax = x + cos(q) * (w * 0.56 + S * 0.5), ay = y + sin(q) * (h * 0.52 + S * 0.35) + (1 - e) * z * 0.9, tx = u.mx + u.d * min(room(u), z * 1.8 + 60), ty = y + (i - 2) * S * 0.62;
        const px = mix(ax, tx, go * go), py = mix(ay, ty, ease(go));
        if (go < 1) { if (go > 0) for (let j = 0; j < 3; j++) line((k) => [px - u.d * S * (0.4 + k * 1.3), py + (j - 1) * S * 0.24], 0, 1, j === 1 ? "#ffd98a" : "#ffb04a", S * 0.09, { a: (k) => (1 - k) * 0.9 }); fx.prop("shard", px, py, S * (0.85 + noise(i) * 0.35) * min(1, 0.2 + e), "#8d7a62", { c2: "#d9c39a", rot: q * 0.7 + go * 6, back: go === 0 && sin(q) < 0 && abs(cos(q)) < 0.8 ? 1 : 0 }); if (e < 1 && u.every(3)) fx.add({ x: px + (random() - 0.5) * S, y: py + S * 0.4, vy: 1, ch: "o", c: "#c9b48c", size: S * 0.3, life: 9 }); }
        else if (u.once("hit" + i, true)) { burst(7, tx, ty, S * 0.11, (j, k, r) => ({ prop: "shard", wide: S * (0.2 + r * 0.2), c: "#a08c70", c2: "#e8d5ac", vr: 0.3, g: 0.12 })); fx.add({ x: tx, y: ty, prop: "burst", wide: S * 1.1, c: "#ffcf6a", c2: "#ffffff", life: 6 }); }
      }
    },
    "CRUNCH"(m, u) {
      const { z, p } = u, W = min(z * 0.62 + 16, 170), x = u.mx + u.d * W * 0.42, y = u.my, shut = p < 0.36 ? 1 - pow(seg(p, 0.02, 0.36), 3) : ease(seg(p, 0.62, 1)) * 0.5, a = min(1, p * 9) * (1 - seg(p, 0.76, 1)), hum = p > 0.36 && p < 0.5 ? sin(u.n * 6) * W * 0.02 : 0;
      fx.prop("jawtop", x + hum, y - W * (0.13 + shut * 0.46), W, "#e8678a", { a }); fx.prop("jawlow", x + hum, y + W * (0.13 + shut * 0.46), W, "#e8678a", { a });
      if (u.once("bite", p > 0.36)) { fx.add({ x, y, prop: "burst", wide: W * 1.25, c: "#ffffff", c2: "#ffe1e8", life: 5, rot: 0.3 }); burst(10, x, y, z * 0.09, (i, k, r) => ({ prop: i % 3 ? undefined : "star", wide: W * 0.2, ch: "*o"[i % 2], c: i % 2 ? "#ffffff" : "#ffd98a", size: W * 0.15, life: 11 })); for (let i = 0; i < 4; i++) bubble(x + (random() - 0.5) * W, y, W * (0.07 + random() * 0.08)); }
      const k = seg(p, 0.36, 0.64); if (k > 0 && k < 1) ring(x, y, W * (0.4 + k * 0.6), W * (0.36 + k * 0.5), "#ffffff", W * 0.045, 1 - k);
    },
    "WATER PULSE"(m, u) {
      const { z, p, n } = u, L = min(room(u), z * 1.9 + 100);
      for (let i = 0; i < 5; i++) { const k = seg(p, 0.04 + i * 0.1, 0.52 + i * 0.1); if (k <= 0 || k >= 1) continue; const x = u.mx + u.d * L * (1 - (1 - k) ** 1.5), r = z * (0.1 + k * 0.56), a = min(1, (1 - k) * 2.6), c = i % 2 ? PINK : BLUE;
        ring(x, u.my, r * 0.4, r, c, z * (0.09 - k * 0.03), a); ring(x + u.d * r * 0.08, u.my, r * 0.27, r * 0.74, i % 2 ? "#ffdcef" : FOAM, z * 0.032, a);
        for (let j = 0; j < 3; j++) { const q = n * 0.3 * (i % 2 ? 1 : -1) + j / 3 * TAU; fx.now({ x: x + cos(q) * r * 0.4, y: u.my + sin(q) * r, ch: "o", c: "#ffffff", size: z * 0.11, a }); } }
      if (p < 0.5) fx.prop("bubble", u.mx + u.d * z * 0.08, u.my, z * (0.16 + 0.05 * sin(n * 1.7)), PALE);
    },
    "AQUA JET"(m, u) {
      const { x, y, z, w, h, d, p, n } = u, e = ease(seg(p, 0.12, 0.3)) * (1 - ease(seg(p, 0.78, 1))); if (p < 0.14) gather(u, x, y, [PALE, BLUE], z * 0.8); if (e < 0.03) return;
      // (three streamers off its back, and the water piled up on its nose)
      for (const [o, W, c] of [[-0.3, 0.17, BLUE], [0.32, 0.17, BLUE], [0, 0.25, DEEP]]) fx.jet((k) => [x - d * w * (0.05 + k * 1.75 * e), y + h * o * (1 - k * 0.45) + sin(k * 9 + n * 1.1 + o * 9) * h * 0.07 * k], 0, 1, (k) => h * W * (1 - k) * (0.8 + 0.2 * sin(k * 20 + n * 2)) + 1, c, { back: 1 });
      for (let i = 0; i < 4; i++) { const o = (i - 1.5) * 0.24; line((k) => [x - d * w * (0.3 + k * (1 + noise(i + floor(n / 2)) * 0.7) * e), y + h * o + sin(k * 8 + n * 1.2 + i) * h * 0.04], 0, 1, FOAM, h * 0.035 + 1, { a: (k) => 1 - k, back: 1 }); }
      for (let i = 0; i < 2; i++) fx.prop("crescent", x + d * w * (0.5 + i * 0.09 + 0.02 * sin(n * 3)), y, h * (0.5 - i * 0.08) * e, i ? PALE : BLUE, { c2: FOAM, flip: d < 0, a: 0.85 - i * 0.25, back: 1 });
      if (u.every(1)) spray(2, () => ({ x: x - d * w * (0.4 + random() * 0.6), y: y + (random() - 0.5) * h * 0.8, vx: -d * z * 0.04, vy: -0.5 - random(), prop: "bubble", wide: z * (0.05 + random() * 0.09), c: PALE, life: 12, sway: random() * 6 }));
    },
    "AQUA TAIL"(m, u) {
      const { x, y, z, d, p } = u, k = seg(p, 0.2, 0.62), fade = 1 - seg(p, 0.62, 0.9);
      if (k > 0 && fade > 0) { const a0 = PI / 2 - d * 2.4, turn = d * TAU * 0.92 * ease(k), from = max(0, k - 0.62) * TAU * d; for (const [r, c] of [[1.02, DEEP], [0.9, BLUE], [0.76, FOAM]]) fx.arc(x, y, z * r, a0 + from, a0 + turn, c, z * 0.62, 0.9, fade); if (k < 1 && u.every(1)) spray(3, (i, q, r) => { const a = a0 + turn; return { x: x + cos(a) * z * 0.9, y: y + sin(a) * z * 0.9, vx: -sin(a) * d * z * 0.08 + (r - 0.5) * 3, vy: cos(a) * d * z * 0.08 + (random() - 0.5) * 3, drag: 0.9, g: 0.12, ch: "Oo"[i % 2], c: i % 2 ? FOAM : BLUE, size: z * (0.1 + r * 0.12), life: 13 }; }); }
      if (u.once("slap", p > 0.58)) burst(9, x + d * z * 0.8, y, z * 0.07, (i, q, r) => ({ prop: i % 3 ? "bubble" : "star", wide: z * (0.1 + r * 0.14), c: i % 3 ? PALE : "#ffffff", c2: PALE }));
    },
    "DRAGON PULSE"(m, u) {
      const { z, p, n } = u, L = min(room(u), z * 2 + 100), c = ease(seg(p, 0.02, 0.34)), f = seg(p, 0.36, 0.68), x = u.mx + u.d * (z * 0.2 + (L - z * 0.2) * f * f), y = u.my + sin(f * 9) * z * 0.06 * f, R = z * 0.3 + 8;
      if (p < 0.36) gather(u, x, y, ["#b18cff", "#7fd0ff", "#ff9ae0"], z * 0.8);
      if (p < 0.68) { if (f > 0) { for (const s of [0, PI]) line((k) => [x - u.d * R * (0.3 + k * 3.4 * min(1, f * 4)), y + sin(k * 8 - n * 1.2 + s) * R * 0.62 * (1 - k * 0.5)], 0, 1, s ? "#7fd0ff" : "#c08cff", R * 0.24, { a: (k) => 1 - k * 0.8, core: "#ffffff" }); }
        fx.prop("glow", x, y, R * 2.3 * c, "#a877ff", { c2: "#e9dcff", rot: n * 0.2 }); fx.prop("orb", x, y, R * 1.2 * c * (1 + 0.07 * sin(n * 2)), "#7a4fe0", { c2: "#b9a0ff", rot: n * 0.35 }); for (let i = 0; i < 2; i++) fx.oval(x, y, R * (0.9 - i * 0.3) * c, R * (0.35 + i * 0.5) * c, n * 0.8 + i * 2, n * 0.8 + i * 2 + 3.3, i ? "#ffb0ea" : "#bfeaff", R * 0.09 / 0.55, 1); }
      if (u.once("hit", p > 0.68)) { m.st.hit = [x, y + G.top0]; burst(18, x, y, z * 0.09, (i, k, r) => ({ prop: i % 3 === 0 ? "star" : i % 3 === 1 ? "bubble" : undefined, ch: "*", wide: z * (0.12 + r * 0.14), c: ["#c9a8ff", "#a8e0ff", "#ffb0ea"][i % 3], c2: "#ffffff", size: z * 0.16 })); fx.add({ x, y, prop: "burst", wide: R * 2.6, c: "#b48cff", c2: "#ffffff", life: 6 }); }
      if (m.st.hit) for (const o of [0, 0.25]) { const k = seg(p, 0.68, 1) - o; if (k > 0) ring(m.st.hit[0], m.st.hit[1] - G.top0, R * (0.6 + k * 2.6), R * (0.6 + k * 2.4), o ? "#e3d4ff" : "#9a6cf0", R * 0.12, 1 - k - o); }
    },
    "AEROBLAST"(m, u) {
      const { p, n } = u, L = room(u) + 60, W = min(120, u.z * 0.24); jet(m, u, { L, W, on: 0.04, off: 0.7, wave: 0.004, drop: 0.08, c: ["#8fb8ff", "#ffffff"], spit: 0 });
      if (p < 0.8) { fx.prop("glow", u.mx, u.my, W * (1.7 + 0.2 * sin(n * 3)), "#bcd6ff", { c2: "#ffffff", rot: n * 0.3 }); for (let i = 0; i < 5; i++) { const k = (n * 0.07 + i / 5) % 1; ring(u.mx + u.d * L * k, u.my + L * 0.08 * k * k, W * 0.2, W * (0.5 + k * 0.45), i % 2 ? "#c9bcff" : "#ffffff", W * 0.07, 0.9 * (1 - k * 0.6)); } }
    },
    "WATER SPOUT"(m, u) {
      const { x, p, n } = u, W = min(80, u.w * 0.12 + 12), y0 = u.y - u.h * 0.46, high = min(G.H * 0.42, max(120, W * 4.2)), up = ease(seg(p, 0.12, 0.34)), down = ease(seg(p, 0.74, 0.96)), H = high * up * (1 - down); if (H < 6) { if (p < 0.14 && u.every(2)) bubble(x + (random() - 0.5) * W, y0, W * 0.2); return; }
      const sway = (k) => sin(k * 5 - n * 0.5) * W * 0.1 * k; fx.jet((k) => [x + sway(k), y0 - H * k], 0, 1, (k) => W * (0.62 + 0.5 * k * k) * (1 + 0.07 * sin(k * 22 + n * 2)), BLUE);
      for (const s of [-1, 0, 1]) line((k) => [x + sway(k) + s * W * 0.24, y0 - H * k], 0.02, 0.98, s ? PALE : FOAM, W * 0.09, { a: (k) => (sin(k * 15 - n * 1.6 + s * 2) > -0.2 ? 0.95 : 0) });
      // (it opens at the top and comes down all round)
      const tx = x + sway(1), ty = y0 - H; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const r = W * (0.9 + i * 0.75) * up; fx.jet((k) => [tx + s * r * k, ty - sin(k * PI * 0.75) * W * (0.72 - i * 0.12) + k * k * W * (0.6 + i * 0.7)], 0, 1, (k) => W * 0.3 * (1 - k * 0.75) + 1, i % 2 ? PALE : BLUE); }
      if (u.every(1) && p < 0.86) spray(4, (i, k, r) => { const s = i % 2 ? 1 : -1; return { x: tx + s * W * r * 1.6, y: ty, vx: s * W * (0.02 + r * 0.09), vy: -W * (0.05 + random() * 0.09), g: W * 0.012, drag: 0.98, ch: "O", c: random() < 0.5 ? PALE : FOAM, size: W * (0.14 + r * 0.16), life: 22 }; });
    },
    "RECOVER"(m, u) {
      const { x, y, z, w, h, p, n } = u, e = hump(p, 0, 1);
      fx.prop("glow", x, y, z * 1.8 * e, "#a8ff9a", { c2: "#f0ffe8", rot: n * 0.06, back: 1, a: 0.85 });
      for (let i = 0; i < 9; i++) { const k = (p * 1.9 + noise(i)) % 1, a = min(1, k * 5) * min(1, (1 - k) * 3) * min(1, e * 2); fx.now({ x: x + (noise(i + 5) - 0.5) * w * 1.3, y: y + h * 0.55 - k * h * 1.4, ch: "+", c: i % 3 ? "#9dff9a" : "#fff6b0", size: z * (0.17 + noise(i + 2) * 0.12), a }); }
      const k = seg(p, 0.1, 0.7); if (k > 0 && k < 1) ring(x, y + h * (0.5 - k), w * 0.62, z * 0.12, "#c8ffb8", z * 0.05, hump(k));
    },
    "YAWN"(m, u) {
      const { z, p, n } = u, S = z * 0.44 + 14, k = ease(seg(p, 0.05, 0.4)), off = seg(p, 0.42, 0.8), x = u.mx + u.d * (S * 0.5 * k + off * z * 0.75), y = u.my - off * off * z * 0.5 + sin(n * 0.3) * 2;
      if (p < 0.8) { fx.prop("bubble", x, y, S * k * (1 + 0.05 * sin(n * 0.8)), "#ffc4e0", { sx: 1 + 0.05 * sin(n * 0.6) }); if (k > 0.6) fx.now({ x, y, ch: "Z", c: "#ffffff", size: S * 0.42 }); }
      if (u.once("pop", p > 0.8)) burst(9, x, y, S * 0.13, (i, q, r) => ({ ch: "*o"[i % 2], c: i % 2 ? "#ffe0f0" : "#ffffff", size: S * 0.3, life: 10 }));
      for (let i = 0; i < 3; i++) { const q = seg(p, 0.3 + i * 0.13, 0.82 + i * 0.09); if (q > 0 && q < 1) fx.now({ x: u.x - u.d * z * (0.1 + q * 0.3) + sin(q * 7 + i) * z * 0.08, y: u.y - u.h * 0.5 - q * z * 0.7, ch: "Z", c: ["#ffd3ea", "#d9ecff", "#fff0b8"][i], size: z * (0.17 + q * 0.17), a: min(1, (1 - q) * 3), rot: 0.2 * sin(q * 8) }); }
    },
    "SPIKE CANNON"(m, u) {
      const { z, p, n } = u, L = min(room(u), z * 2 + 110), S = z * 0.36 + 10;
      for (let i = 0; i < 5; i++) { const s = 0.1 + i * 0.125, f = seg(p, s, s + 0.2), ey = u.my + (i % 2 ? 1 : -1) * S * 0.7 * noise(i + 3); if (f <= 0) continue; const x = u.mx + u.d * L * f, y = mix(u.my, ey, f);
        if (f < 1) { line((k) => [x - u.d * S * (0.3 + k * 2.4), y], 0, 1, "#ffe0a0", S * 0.17, { a: (k) => (1 - k) * 0.95, core: "#ffffff" }); fx.prop("spike", x, y, S * 1.15, "#e9eef8", { c2: "#ffffff", rot: n * 0.9 }); if (f < 0.3) ring(u.mx, u.my, S * (0.2 + f), S * (0.4 + f * 1.6), "#fff0c8", S * 0.1, 1 - f * 3); }
        else if (u.once("hit" + i, true)) { fx.add({ x, y: ey, prop: "burst", wide: S * 1.5, c: "#ffd97a", c2: "#ffffff", life: 6 }); burst(5, x, ey, S * 0.16, () => ({ ch: "*", c: "#ffe9b0", size: S * 0.4, life: 9 })); } }
    },
    "CLAMP"(m, u) {
      const { x, y, z, w, h, p } = u, k = seg(p, 0.36, 0.8);
      if (p < 0.36) { const a = seg(p, 0, 0.12); for (const s of [-1, 1]) fx.prop("crescent", x + s * w * (1 - 0.45 * pow(seg(p, 0, 0.36), 2)), y - h * 0.1, h * 0.55, "#9fc8f8", { c2: "#ffffff", flip: s < 0, a }); }
      if (u.once("shut", p > 0.36)) { fx.add({ x, y: y - h * 0.1, prop: "burst", wide: z * 1.7, c: "#ffffff", c2: "#cfe6ff", life: 5 }); burst(11, x, y - h * 0.1, z * 0.09, (i, q, r) => ({ prop: i % 3 ? "bubble" : "star", wide: z * (0.12 + r * 0.14), c: i % 3 ? PALE : "#fff3b0", c2: "#ffffff" })); }
      if (k > 0 && k < 1) for (const o of [0, 0.3]) if (k > o) ring(x, y - h * 0.1, z * (0.5 + (k - o)), z * (0.42 + (k - o) * 0.8), o ? PALE : FOAM, z * 0.05, 1 - k);
    },
  };

  return {
    fx,
    // One frame of a move: m is { name, n, loud }, kept by whoever is doing it; n is the tick it's on, part ticks and all
    play(m, n, u) {
      const len = MOVES[m.name][0]; if (!(n >= 0 && n < len)) return;
      const st = (m.st ||= { t: -1, did: new Set() }), t = floor(n), fresh = t !== st.t; st.t = t;
      const p = n / len, z = sqrt(u.w * u.h);
      if (m.loud) (HEARD[m.name] || []).forEach(([name, at], i) => { if (p >= at && !st.did.has("s" + i)) { st.did.add("s" + i); sfx(name, undefined, (u.x / G.W) * 2 - 1); } });
      DRAW[m.name](m, { mx: u.x + u.d * u.w * 0.46, my: u.y, ...u, p, n, z, every: (k) => fresh && t % k === 0, once: (key, on) => on && !st.did.has(key) && !!st.did.add(key) });
      lights.push([u.x + (/BEAM|PUMP|GUN|PULSE|BLAST/.test(m.name) ? u.d * z * 0.8 : 0), u.y, z * 1.9, MOVES[m.name][1], hump(p, -0.1, 1.05)]);
    },
    // (between moves: everything in the air stays where it is in the water while the page scrolls)
    begin(t, top) { const dt = max(0, min(3, t - last)); last = t; if (top0 != null && top !== top0) fx.shift(top0 - top); top0 = G.top0 = top; lights.length = 0; fx.advance(dt); },
    draw() { if (fx.count) fx.draw(G); },
    // Down in the dark they light up the water around them
    glow(ctx, dark) {
      for (const [x, y, r, c, a] of lights) { const v = 0.34 * a * dark(y); if (v < 0.02) continue; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${c}, ${v.toFixed(3)})`); g.addColorStop(1, `rgba(${c}, 0)`); ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.globalCompositeOperation = "source-over"; }
    },
    // What a scene between two of them is drawn with (js/encounters.js); s is about how big a mark is
    kit: {
      dot(x, y, ch, c, s) {
        if (ch === "o" || ch === "@") fx.prop("bubble", x, y, s * (ch === "o" ? 1 : 1.3), hex(c));
        else if (ch === "*" && c === 0xffde61) fx.prop("star", x, y, s * 1.1, hex(c), { c2: "#ffffff" });
        else fx.now({ x, y, ch: ch === "~" || ch === "=" ? "-" : ch === "|" ? "|" : ".", c: hex(c), size: s * (ch === "." || ch === "·" ? 0.8 : 1.15) });
      },
      oval(x, y, rx, ry, c, a0, a1, s) { if (rx < 4) return; if (max(rx, ry) < s * 1.3) fx.prop("bubble", x, y, (rx + ry) * 1.1, hex(c)); else { ring(x, y, rx, ry, hex(c), s * 0.42, 0.95, { from: a0, to: a1 }); } },
      // (out it goes: a ring, with bubbles thrown off it)
      burst(x, y, u, c, r, g, s) {
        const a = 1 - u * u, k = 1 - (1 - u) * (1 - u); ring(x, y, r * 0.75 * k, r * 0.6 * k, FOAM, s * 0.4 * a, a);
        for (let i = 0; i < 13; i++) { const q = i * 2.4, f = (0.45 + 0.65 * noise(i)) * r * k, w = s * (0.6 + noise(i + 40) * 0.9) * a; fx.prop(i % 4 ? "bubble" : "star", x + cos(q) * f, y + sin(q) * f - g * r * 0.5 * u * (1 - u) * 2, w, i % 4 ? PALE : hex(c), { c2: "#ffffff" }); }
      },
      trail(at, k0, k1, c, s) { if (k1 - k0 < 0.01) return; fx.jet(at, k0, k1, (k) => s * 1.5 * (k - k0) / (k1 - k0), hex(c), { a: 0.9 }); line(at, k0 + (k1 - k0) * 0.35, k1, FOAM, s * 0.32); },
      stream(at, k0, k1, w, n) {
        if (k1 - k0 < 0.02) return; const wide = (k) => w * (0.7 + 0.35 * k + 0.1 * sin(k * 26 - n * 2));
        fx.jet(at, k0, k1, wide, BLUE); for (let i = 0; i < 8; i++) { const k = (i / 8 + n * 0.05) % 1; if (k < k0 + 0.04 || k > k1 - 0.04) continue; const [x, y] = at(k), [a, b] = at(k + 0.02); fx.now({ x, y: y + wide(k) * 0.24 * [-1, 0.2, 0.8][i % 3], ch: "-", q: Math.atan2(b - y, a - x), c: FOAM, size: w * 0.6 }); }
        const [x, y] = at(k1); ring(x, y, w * 0.5, w * 0.9, FOAM, w * 0.16, 0.9);
      },
      beam(x, y, bx, by, r, a) { fx.jet((k) => [mix(x, bx, k), mix(y, by, k)], 0, a, (k) => 8 + r * 2 * k, "#ffe588", { a: 0.4 * a, flat: 1, back: 1 }); ring(bx, by, r * a, r * 0.2 * a, "#ffe588", 4, a, { back: 1 }); },
      cloud(x, y, r, a, n) { for (let i = 0; i < 22; i++) { const q = i * 2.4 + n * 0.05, f = sqrt(i / 22) * r; fx.prop("ink", x + cos(q) * f, y + sin(q) * f * 0.75, r * (0.5 + noise(i) * 0.4), ["#4d3a92", "#5a45a4", "#6a53b6"][i % 3], { c2: ["#513e98", "#5f49aa", "#8069cc"][i % 3], a: a * 0.85 }); } },
      blade(x, y, h, sway, c) { line((k) => [x + sway * k * k, y - h * k], 0, 1, hex(c), 7); },
    },
  };
}
