// What the twelve in js/flyers.js do: two moves each, painted into the sky with them (js/meadow-fx.js).
// p: how far through; x, y: where it is; s: how tall, w: how wide; d: which way it faces
import { sfx } from "./sound.js";
import { DREEPY } from "./flyers.js";

const { sin, cos, abs, min, max, PI, random, floor, sqrt, atan2 } = Math, TAU = PI * 2;
const cl = (n) => max(0, min(1, n)), seg = (p, a, b) => cl((p - a) / (b - a)), ease = (t) => { t = cl(t); return t * t * (3 - 2 * t); }, hump = (p, a = 0, b = 1) => sin(seg(p, a, b) * PI), mix = (a, b, k) => a + (b - a) * k;
const FIRE = ["#ff5a2c", "#ff8a2e", "#ffb13b"], STEEL = ["#dfe8f5", "#a9b8d2", "#7e8fb0"], PASTEL = ["#ffd1ea", "#d8f3ff", "#fff3b8", "#d9ffd8"];

export function flyerMoves({ sky, fx: FX, A, once, every, pan, all }) {
  // (lines drawn a good deal heavier than the valley's: there's a whole sky round them)
  const fx = { ...FX, path: (fn, a, b, c, size, o) => FX.path(fn, a, b, c, size * 2.1, o), oval: (x, y, rx, ry, a, b, c, size, k, o) => FX.oval(x, y, rx, ry, a, b, c, size * 2.1, k, o) };
  const size = (s, w) => sqrt(s * w), snd = (m, k, name, on, arg) => { if (once(m, k, on)) sfx(name, arg, pan(m)); };
  // A round burst of something, all at once
  const burst = (n, x, y, hard, make) => fx.spray(n, (i, k, r) => ({ x, y, vx: cos(k * TAU + r * 0.3) * hard * (0.75 + r * 0.5), vy: sin(k * TAU + r * 0.3) * hard * (0.75 + r * 0.5), drag: 0.9, life: 16 + r * 12, ...make(i, k, r) }));
  // Forked lightning from one place to another, new every tick
  const fork = (x0, y0, x1, y1, z, a = 1, seed = 0) => {
    const n = 6, dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, at = [];
    for (let i = 0; i <= n; i++) { const off = i && i < n ? (random() - 0.5) * L * 0.34 : 0; at.push([x0 + dx * i / n - dy / L * off, y0 + dy * i / n + dx / L * off]); }
    const way = (k) => { const q = min(n - 1e-6, k * n), i = floor(q), f = q - i; return [mix(at[i][0], at[i + 1][0], f), mix(at[i][1], at[i + 1][1], f)]; };
    fx.path(way, 0, 1, "#ffcf24", z * 0.07, { core: "#ffffff", a }); void seed;
    if (random() < 0.5) { const [bx, by] = at[3], q = atan2(dy, dx) + (random() < 0.5 ? 0.8 : -0.8); fx.path((k) => [bx + cos(q) * L * 0.34 * k + (random() - 0.5) * z * 0.05, by + sin(q) * L * 0.34 * k + (random() - 0.5) * z * 0.05], 0, 1, "#ffe884", z * 0.042, { core: "#ffffff", a: a * 0.85 }); }
  };
  // Everybody near enough feels it
  const shake = (m, far, hard) => { for (const o of all()) if (o !== m && !o.held && Math.hypot(o.x - m.x, o.y - m.y) < far) { o.vsq -= hard; if (o.kind !== "sit" && !o.down) { o.vx += Math.sign(o.x - m.x || 1) * hard * 9; } } };

  return {
    Togekiss: [
      ["used Dazzling Gleam!", 56, (m, p, x, y, s, d, w) => {
        const z = size(s, w), e = hump(p, 0.1, 0.95); m.pose = { rot: -d * 0.22 * hump(p, 0, 0.8), dy: -0.3 * hump(p), amp: p < 0.3 ? 1 : 0.1, happy: 1 }; snd(m, "go", "shiny", p > 0.24);
        if (p > 0.2) for (let i = 0; i < 12; i++) { const q = i / 12 * TAU + p * 1.5, r0 = z * 0.62, r1 = z * (0.75 + (i % 2 ? 0.75 : 1.15) * e); fx.path((k) => [x + cos(q) * mix(r0, r1, k), y + sin(q) * mix(r0, r1, k) * 0.86], 0, 1, PASTEL[i % 4], z * (i % 2 ? 0.05 : 0.08), { a: (k) => e * (1 - k * 0.75), core: "#ffffff", back: 1 }); }
        if (p > 0.2) { fx.prop("glow", x, y, z * (2 + 0.12 * sin(p * 60)) * e, "#fff3cf", { c2: "#ffffff", rot: p * 2, back: 1 }); fx.oval(x, y, z * (0.7 + e), z * (0.62 + e * 0.86), 0, TAU, "#ffe3f2", z * 0.03, 0.8 * (1 - e)); }
        if (p > 0.24 && p < 0.8 && every(m, 3)) { const q = random() * TAU, r = z * (0.6 + random() * 0.9); fx.add({ x: x + cos(q) * r, y: y + sin(q) * r * 0.86, vy: -0.5, vr: 0.08, prop: random() < 0.3 ? "heart" : "star", wide: z * (0.1 + random() * 0.13), c: PASTEL[floor(random() * 4)], c2: "#ffffff", life: 22, grow: 1 }); }
      }],
      ["used Aura Sphere!", 58, (m, p, x, y, s, d, w) => {
        const z = size(s, w), c = seg(p, 0.04, 0.4), f = seg(p, 0.44, 0.76), bx = x + d * w * 0.62 + d * A.W * 0.34 * f * f, by = y - s * 0.02 - A.H * 0.05 * f; m.pose = { rot: d * (0.16 * hump(p, 0, 0.42) - 0.2 * hump(p, 0.42, 0.62)), dx: -d * (0.16 * hump(p, 0.1, 0.42) + 0.24 * hump(p, 0.42, 0.66)), amp: p < 0.4 ? 0.3 : 1 };
        if (p < 0.76) {
          const r = z * 0.42 * ease(c) * (1 + 0.06 * sin(p * 90)); snd(m, "charge", "power", true); snd(m, "off", "warp", p > 0.44);
          for (let i = 0; i < 3; i++) fx.oval(bx, by, r * (0.66 + i * 0.1), r * (0.3 + i * 0.12), p * 22 + i * 2, p * 22 + i * 2 + 3.6, ["#bfeaff", "#7fd0ff", "#e9f9ff"][i], z * 0.035, c); fx.prop("orb", bx, by, r * 1.24, "#3f8fe8", { c2: "#9ddcff", rot: p * 16 });
          if (p < 0.4 && every(m, 2)) { const q = random() * TAU; fx.add({ x: bx + cos(q) * z * 0.7, y: by + sin(q) * z * 0.7, vx: -cos(q) * z * 0.07, vy: -sin(q) * z * 0.07, ch: "o", c: "#8fdcff", size: 11, life: 9 }); }
          if (f > 0) for (let i = 0; i < 3; i++) sky.streak(bx - d * r, by + (random() - 0.5) * r, z * 0.05, [170, 220, 255]);
        }
        if (once(m, "hit", p > 0.76)) { sfx("evolved"); burst(16, bx, by, 4.4, (i, k, r) => ({ prop: i % 2 ? "star" : "bubble", wide: z * (0.12 + r * 0.14), c: i % 2 ? "#8fdcff" : "#d3f2ff", c2: "#ffffff" })); m.act.hit = [bx, by]; }
        if (m.act.hit) { const k = seg(p, 0.76, 1); for (const o of [0, 0.22]) if (k > o) fx.oval(...m.act.hit, z * (0.3 + (k - o) * 1.5), z * (0.3 + (k - o) * 1.5), 0, TAU, o ? "#e9f9ff" : "#5fb4f5", z * 0.05, 1 - k); }
      }],
    ],
    Taillow: [
      ["used Wing Attack!", 46, (m, p, x, y, s, d, w) => {
        const z = size(s, w), n = floor(p * 3), q = p * 3 - n; m.pose = { amp: 1, dx: d * (0.9 * hump(q, 0.15, 1)) * (n < 3), rot: d * (n % 2 ? -0.5 : 0.5) * hump(q, 0.1, 0.8) };
        if (m.act.cut !== n && q > 0.3 && n < 3) { m.act.cut = n; sfx("rustle", undefined, pan(m)); sfx("pop"); burst(7, x + d * z * 0.9, y, 3, (i, k, r) => ({ prop: "star", wide: z * (0.2 + r * 0.16), c: "#ffe88a", c2: "#ffffff", life: 14 })); }
        // (a white cut off the edge of each wing, crossing the last)
        if (q > 0.24 && n < 3) { const k = seg(q, 0.24, 1); fx.prop("crescent", x + d * z * (0.75 + k * 1.1), y, z * 0.95 * min(1, 0.45 + k * 4), "#a9c8f4", { c2: "#ffffff", flip: d < 0, rot: [0.75, -0.75, 0][n] * d, a: 1 - k * k }); }
      }],
      ["used Quick Attack!", 44, (m, p, x, y, s, d, w) => {
        const z = size(s, w), P = [[0, 0], [2.6, -0.9], [0.7, -1.7], [3, -2.2], [1.2, -0.5], [0, 0]], k = seg(p, 0.12, 0.92) * 5, i = min(4, floor(k)), f = ease(k - i), room = min(1, (A.W * 0.5) / (s * 3)), dx = mix(P[i][0], P[i + 1][0], f) * room * (m.act.way ||= m.x < A.W / 2 ? 1 : -1), dy = mix(P[i][1], P[i + 1][1], f);
        m.pose = { dx, dy: clampY(m, dy, s), rot: 0.25 * sin(k * PI) * d, sx: 1 + 0.2 * abs(sin(f * PI)), amp: 1 }; if (p > 0.12) m.dir = Math.sign(P[i + 1][0] - P[i][0]) * m.act.way || m.dir;
        if (m.act.leg !== i && p > 0.12) { m.act.leg = i; sfx("flip", undefined, pan(m)); fx.spray(5, (j, q, r) => ({ x, y, vx: (r - 0.5) * 3, vy: (q - 0.5) * 3, drag: 0.9, prop: "puff", wide: z * (0.2 + r * 0.2), c: "#f3f8fb", life: 12, grow: 1 })); }
        if (p > 0.12 && p < 0.92) { for (let j = 0; j < 4; j++) sky.streak(x + (random() - 0.5) * z * 0.3, y + (random() - 0.5) * z * 0.3, z * 0.09); m.pose.extra = [1, 2, 3].map((j) => { const b = max(0, k - j * 0.13), g = min(4, floor(b)), h = ease(b - g); return { x: m.x + mix(P[g][0], P[g + 1][0], h) * room * m.act.way * s, y: m.y + clampY(m, mix(P[g][1], P[g + 1][1], h), s) * s, fade: 0.42 - j * 0.11 }; }); }
      }],
    ],
    Starly: [
      ["used Whirlwind!", 60, (m, p, x, y, s, d, w) => {
        const z = size(s, w), e = hump(p, 0.02, 0.98); m.pose = { amp: 1, rot: -d * 0.3 * e, dx: -d * 0.12 * e + 0.03 * sin(p * 90) * e }; m.ph += 0.35; snd(m, "go", "northwind", p > 0.08);
        for (let i = 0; i < 5; i++) { const k = (p * 2.1 + i / 5) % 1, r = z * (0.3 + k * 0.95), a = min(1, k * 5) * min(1, (1 - k) * 2.4) * e; if (p > 0.08) fx.oval(x + d * z * (0.8 + k * 3), y + z * 0.1 * sin(k * 9 + p * 20), r * 0.4, r, p * 30 * d + i, p * 30 * d + i + 4.9, i % 2 ? "#f4faff" : "#a9d2f0", z * (0.075 + k * 0.03), a); }
        if (p > 0.1 && p < 0.84 && every(m, 2)) fx.add({ x: x + d * z * 0.6, y: y + (random() - 0.5) * z * 0.7, vx: d * z * (0.05 + random() * 0.05), vy: (random() - 0.5) * 2, sway: random() * 6, vr: 0.2, prop: random() < 0.6 ? "leaf" : "feather", wide: z * (0.24 + random() * 0.16), c: random() < 0.5 ? "#a5e07a" : "#d8c9b0", c2: "#6d8a4e", life: 30 });
      }],
      ["used Double Team!", 60, (m, p, x, y, s, d, w) => {
        const z = size(s, w), out = ease(seg(p, 0.06, 0.26)) * (1 - ease(seg(p, 0.76, 0.94))), turn = p * TAU * 1.5; m.pose = { amp: 1, dx: cos(turn) * 1.25 * out, dy: sin(turn) * 0.75 * out }; snd(m, "go", "warp", p > 0.05); snd(m, "in", "pop", p > 0.9);
        m.pose.extra = [1, 2, 3, 4, 5].map((i) => { const q = turn + i / 6 * TAU; return { x: m.x + cos(q) * 1.25 * out * s, y: m.y + sin(q) * 0.75 * out * s, fade: 0.62 * out, ph: m.ph + i, dir: i % 2 ? -m.dir : m.dir }; });
        if (out > 0.2 && every(m, 3)) { const q = random() * TAU; fx.add({ x: m.x + cos(q) * 1.25 * s, y: m.y + sin(q) * 0.75 * s, ch: "+", c: "#ffffff", size: 15, life: 10 }); }
        if (once(m, "bang", p > 0.93)) burst(9, m.x, m.y, 3, (i, k, r) => ({ prop: "puff", wide: z * (0.14 + r * 0.12), c: "#f3f8fb", grow: 1 }));
      }],
    ],
    Pidove: [
      ["used Feather Dance!", 66, (m, p, x, y, s, d, w) => {
        const z = size(s, w), e = hump(p); m.pose = { rot: 0.26 * sin(p * TAU * 2), dx: 0.35 * sin(p * TAU) * e, dy: -0.25 * e, amp: 1, happy: 1 }; snd(m, "go", "curtain", true);
        for (let i = 0; i < 9; i++) { const q = p * 8 + i / 9 * TAU, r = z * (0.75 + 0.6 * e), k = (p * 1.4 + i / 9) % 1, up = z * (0.8 - k * 1.7); fx.prop("feather", x + cos(q) * r, y - up * 0.8, z * 0.62 * e, ["#ffffff", "#d9d2ce", "#ffcfdc"][i % 3], { c2: "#8d8688", rot: sin(q * 1.4) * 0.8, flip: cos(q) < 0, back: sin(q) < 0 }); }
        if (p < 0.8 && every(m, 3)) fx.add({ x: x + (random() - 0.5) * z * 1.6, y: y - z * 0.4, vy: 1.1, sway: random() * 6, vr: 0.06, prop: "feather", wide: z * (0.26 + random() * 0.2), c: "#f4efec", c2: "#8d8688", life: 44 });
      }],
      ["used Echoed Voice!", 60, (m, p, x, y, s, d, w) => {
        const z = size(s, w), bx = x + d * z * 0.42, by = y - s * 0.16; m.pose = { sy: 1 + 0.06 * abs(sin(p * PI * 4)), rot: -d * 0.12 * abs(sin(p * PI * 4)), amp: 0.5 };
        for (let j = 0; j < 4; j++) { const q = seg(p, j * 0.19, j * 0.19 + 0.42); if (q > 0 && q < 1) for (const o of [0, 0.16]) fx.oval(bx + d * z * q * 1.3, by, z * (0.2 + (q + o) * (0.5 + j * 0.2)) * 0.42, z * (0.2 + (q + o) * (0.5 + j * 0.2)), (d > 0 ? -1 : PI - 1) * 1.05, (d > 0 ? 1 : PI + 1) * 1.05, ["#ffd45c", "#ffb0cf", "#9fe0ff", "#c9b0ff"][j], z * (0.075 + j * 0.014), 1 - q); }
        const n = floor(p / 0.19); if (m.act.sung !== n && n < 4) { m.act.sung = n; sfx("cry", ["swablu", "swablu", "gull", "altaria"][n], pan(m)); fx.spray(2 + n, (i, k, r) => ({ x: bx, y: by, vx: d * (2 + r * 2.4), vy: -1.6 + k * 2.4, sway: i, prop: i % 2 ? "note" : "notes", wide: z * (0.27 + n * 0.05), c: ["#ffd45c", "#ffb0cf", "#9fe0ff", "#c9b0ff"][n], life: 28, grow: 1 })); }
      }],
    ],
    Talonflame: [
      ["used Flare Blitz!", 66, (m, p, x, y, s, d, w) => {
        const z = size(s, w), k = seg(p, 0.24, 0.84), room = min(2.6, A.W * 0.3 / s), q = ease(k) * TAU; m.act.way ||= m.x < A.W / 2 ? 1 : -1; const g = m.act.way, vx = cos(q) * 1.2, vy = sin(q * 2) * 0.9;
        m.pose = { dx: g * (1 - cos(q)) * 0.5 * room - d * 0.2 * hump(p, 0, 0.24), dy: clampY(m, 0.95 * sin(q) * -1, s), rot: k > 0 && k < 1 ? d * vy * 0.5 : -d * 0.2 * hump(p, 0, 0.24), amp: p < 0.24 ? 1 : 0.15 }; if (k > 0.02 && k < 0.98) m.dir = Math.sign(sin(q)) * g || m.dir; void vx;
        snd(m, "light", "fizz", true); snd(m, "go", "warp", p > 0.24); const a = seg(p, 0.04, 0.22) * (1 - seg(p, 0.84, 0.95));
        // (fire all round it, streaming back off it)
        for (let i = 0; i < 11; i++) { const h = i / 11 * TAU, L = 0.8 + 0.3 * sin(p * 80 + i * 2.1); fx.prop("flame", x + cos(h) * w * 0.4 - d * w * 0.05, y + sin(h) * s * 0.42 - z * 0.08, z * 0.34 * a * L, FIRE[i % 3], { c2: "#ffd65c", rot: k > 0 && k < 1 ? -d * 1.35 + 0.2 * sin(i) : 0.2 * sin(p * 40 + i), back: i % 3 !== 0 }); }
        if (k > 0 && k < 1) fx.spray(2, (i, j, r) => ({ x: x - d * w * (0.2 + r * 0.3), y: y + (random() - 0.5) * s * 0.5, vx: -d * (1 + r), vy: -0.5, drag: 0.92, prop: "flame", wide: z * (0.14 + r * 0.2), c: FIRE[floor(r * 3)], c2: "#ffd65c", rot: -d * 0.9, life: 15 }));
        if (once(m, "end", p > 0.86)) { sfx("knock"); burst(14, x, y, 4.2, (i, j, r) => ({ prop: i % 3 ? "flame" : "star", wide: z * (0.12 + r * 0.14), c: FIRE[i % 3], c2: "#ffe28a" })); }
      }],
      ["used Fire Spin!", 64, (m, p, x, y, s, d, w) => {
        const z = size(s, w), e = hump(p, 0.02, 1), q0 = p * TAU * 3; m.pose = { dy: clampY(m, -0.5 * e, s), rot: d * 0.16 * sin(q0), amp: 1 }; snd(m, "go", "northwind", true);
        for (let i = 0; i < 34; i++) { const v = i / 34, q = v * TAU * 3 + q0 * 2, r = z * (0.3 + v * 0.7) * e, fy = y + z * (0.95 - v * 1.6); fx.prop("flame", x + cos(q) * r, fy + sin(q) * r * 0.2, z * (0.24 + v * 0.2) * e * (0.85 + 0.25 * sin(i * 3 + p * 60)), FIRE[i % 3], { c2: "#ffd65c", rot: 0.5 * -sin(q), back: sin(q) < 0 }); }
        if (p < 0.85 && every(m, 2)) fx.add({ x: x + (random() - 0.5) * z * 1.8, y: y + z * (random() - 0.6), vy: -1.6, sway: random() * 6, ch: ".", c: "#ffcf6a", size: 15, life: 20 });
      }],
    ],
    Emolga: [
      ["used Discharge!", 54, (m, p, x, y, s, d, w) => {
        const z = size(s, w), on = p > 0.2 && p < 0.82; m.pose = { sx: 1 + 0.07 * hump(p, 0, 0.2) + (on ? 0.03 * sin(p * 160) : 0), sy: 1 - 0.09 * hump(p, 0, 0.2), rot: 0.06 * sin(p * 50) * on, happy: 1, amp: 1 }; snd(m, "charge", "fizz", true); snd(m, "zap", "thunder", p > 0.2);
        if (p < 0.24) for (let i = 0; i < 5; i++) { const q = i / 5 * TAU + p * 26, r = z * (0.85 - p * 1.6); fx.now({ x: x + cos(q) * r, y: y + sin(q) * r, prop: "bolt", wide: z * 0.2, c: "#ffd83a", rot: q }); }
        if (on) { if (every(m, 2) || !m.act.legs) m.act.legs = Array.from({ length: 7 }, (_, i) => { const q = i / 7 * TAU + random() * 0.6, r = z * (1.05 + random() * 0.65); return [cos(q) * r, sin(q) * r * 0.86, q]; }); for (const [a, b, q] of m.act.legs) fork(x + cos(q) * z * 0.36, y + sin(q) * z * 0.3, x + a, y + b, z); if (random() < 0.5) { const [a, b] = m.act.legs[floor(random() * 7)]; fx.add({ x: x + a, y: y + b, prop: "burst", wide: z * 0.22, c: "#ffe24a", c2: "#ffffff", life: 5 }); } if (m.act.n % 6 === 0) sfx("select", undefined, pan(m)); }
        if (once(m, "end", p > 0.84)) burst(8, x, y, 2.6, (i, k, r) => ({ prop: "bolt", wide: z * (0.12 + r * 0.08), c: "#ffd83a", vr: 0.2 }));
      }],
      ["used Volt Switch!", 58, (m, p, x, y, s, d, w) => {
        const z = size(s, w); m.act.end ||= [(m.x < A.W / 2 ? 1 : -1) * A.W * 0.3, clampY(m, -0.7, s) * s]; const [ex, ey] = m.act.end, go = ease(seg(p, 0.2, 0.3)) - ease(seg(p, 0.7, 0.8)), zip = (p > 0.2 && p < 0.3) || (p > 0.7 && p < 0.8);
        m.pose = { dx: ex / s * go, dy: ey / s * go, amp: 1, happy: 1, fade: zip ? 0.15 : 1, rot: zip ? 0 : 0.1 * sin(p * 30), sx: zip ? 0.5 : 1 }; if (p > 0.18 && p < 0.68) m.dir = Math.sign(ex); else if (p >= 0.68) m.dir = -Math.sign(ex);
        if (zip || (p > 0.3 && p < 0.42) || p > 0.8 && p < 0.9) for (let i = 0; i < 2; i++) fork(m.x, m.y, m.x + ex, m.y + ey, z, zip ? 1 : 0.55);
        if (once(m, "a", p > 0.2)) { sfx("warp"); burst(9, m.x, m.y, 3.4, (i, k, r) => ({ prop: i % 2 ? "bolt" : "burst", wide: z * (0.1 + r * 0.08), c: "#ffd83a", c2: "#ffffff" })); } if (once(m, "b", p > 0.3)) { sfx("select"); burst(9, m.x + ex, m.y + ey, 3.4, (i, k, r) => ({ prop: i % 2 ? "bolt" : "burst", wide: z * (0.1 + r * 0.08), c: "#ffd83a", c2: "#ffffff" })); } if (once(m, "c", p > 0.8)) { sfx("select"); burst(9, m.x, m.y, 3.4, (i, k, r) => ({ prop: "star", wide: z * (0.1 + r * 0.08), c: "#ffe24a", c2: "#ffffff" })); }
      }],
    ],
    Honchkrow: [
      ["used Night Slash!", 50, (m, p, x, y, s, d, w) => {
        const z = size(s, w), n = min(2, floor(p * 3.2)), q = p * 3.2 - n; m.pose = { amp: 1, dx: d * 0.55 * hump(q, 0.1, 1), rot: d * [0.4, -0.4, 0.55][n] * hump(q, 0.05, 0.8) };
        if (m.act.cut !== n && q > 0.22) { m.act.cut = n; sfx("rustle", undefined, pan(m)); m.act.marks = (m.act.marks || []).concat([[x + d * z * 1.05, y, n, p]]); fx.spray(6, (i, k, r) => ({ x: x + d * z, y: y + (k - 0.5) * z, vx: d * (2 + r * 2), vy: (k - 0.5) * 3, drag: 0.9, ch: "*", c: "#c79bff", size: 13 + r * 6, life: 14 })); }
        for (const [mx, my, i, at] of m.act.marks || []) { const k = (p - at) * 4.4; if (k < 1) fx.prop("crescent", mx + d * z * 0.8 * k, my, z * 0.52 * min(1, 0.4 + k * 4), "#5a2f9c", { c2: "#d3a6ff", flip: d < 0, rot: [0.5, -0.5, 0][i] * d, a: 1 - k * k }); }
      }],
      ["used Dark Pulse!", 58, (m, p, x, y, s, d, w) => {
        const z = size(s, w); m.pose = { dy: -0.12 * hump(p), sy: 1 + 0.05 * sin(p * 60) * hump(p, 0, 0.8), amp: 0.7 }; snd(m, "go", "power", true);
        for (let j = 0; j < 4; j++) { const q = seg(p, 0.1 + j * 0.15, 0.55 + j * 0.15); if (q > 0 && q < 1) { fx.oval(x, y, z * (0.4 + q * 1.5), z * (0.36 + q * 1.2), 0, TAU, j % 2 ? "#3a2470" : "#7a4bd0", z * (0.09 - q * 0.03), 1 - q, { back: 1 }); for (let i = 0; i < 9; i++) { const h = i / 9 * TAU + j + q * 2; fx.now({ x: x + cos(h) * z * (0.4 + q * 1.5), y: y + sin(h) * z * (0.36 + q * 1.2), ch: "o", c: "#b48bff", size: 14, a: 1 - q }); } } }
        for (let j = 0; j < 4; j++) if (once(m, "w" + j, p > 0.1 + j * 0.15)) { sfx("thump", undefined, pan(m)); shake(m, z * 3, 0.05); }
      }],
    ],
    Skarmory: [
      ["used Steel Wing!", 50, (m, p, x, y, s, d, w) => {
        const z = size(s, w), k = ease(seg(p, 0.24, 0.72)); m.pose = { rot: d * TAU * k, mid: 1, amp: p < 0.24 ? 1 : 0.2, dx: d * 0.9 * hump(p, 0.2, 0.95) }; snd(m, "ring", "shiny", true); snd(m, "go", "brakes", p > 0.24);
        // (a gleam runs along the wing first)
        if (p < 0.26) { const g = p / 0.26; fx.now({ x: x - d * w * (0.02 + 0.42 * g), y: y - s * (0.02 + 0.36 * g), prop: "burst", wide: z * 0.3, c: "#ffffff", c2: "#d8e8ff", rot: p * 20 }); }
        if (p > 0.24 && p < 0.86) { const a = 1 - seg(p, 0.7, 0.86), q = d * TAU * k; for (const o of [0, PI]) fx.arc(x, y, z * 0.98, q + o - d * 1.5, q + o, o ? "#c2d2ea" : "#f3f8ff", z * 0.12, 3, a); if (every(m, 2)) fx.spray(3, (i, j, r) => ({ x: x + cos(q) * z, y: y + sin(q) * z, vx: cos(q + 1.4 * d) * (2 + r * 3), vy: sin(q + 1.4 * d) * (2 + r * 3), g: 0.12, ch: "+*"[i % 2], c: "#ffe9a8", size: 12 + r * 6, life: 12 })); }
        if (once(m, "end", p > 0.74)) sfx("knock");
      }],
      ["used Spikes!", 60, (m, p, x, y, s, d, w) => {
        const z = size(s, w); m.pose = { dx: d * 1.1 * sin(ease(p) * TAU) * 0.8, rot: -d * 0.14 * hump(p), amp: 1 };
        if (p > 0.08 && p < 0.72 && every(m, 3)) { sfx(m.act.n % 2 ? "knock" : "select", undefined, pan(m)); fx.add({ x: x - d * w * 0.1, y: y + s * 0.3, vx: (random() - 0.5) * 4 - d, vy: -1.4, g: 0.34, vr: 0.16, prop: "spike", wide: z * (0.28 + random() * 0.14), c: STEEL[m.act.n % 3], c2: "#ffffff", life: 34 }); }
        if (p > 0.12 && random() < 0.5) fx.add({ x: x + (random() - 0.5) * z * 1.6, y: y + z * (0.4 + random() * 0.9), ch: "+", c: "#ffffff", size: 15, life: 6 });
      }],
    ],
    Dragapult: [
      ["used Dragon Darts!", 76, (m, p, x, y, s, d, w) => {
        const z = size(s, w), from = [x + d * w * 0.08, y - s * 0.3]; m.pose = { rot: -d * 0.12 * hump(p, 0, 0.3) + d * 0.14 * (hump(p, 0.18, 0.3) + hump(p, 0.32, 0.44)), dx: -d * 0.14 * (hump(p, 0.18, 0.3) + hump(p, 0.32, 0.44)) }; m.pose.extra = [];
        for (const i of [0, 1]) {
          const t0 = 0.18 + i * 0.14, k = seg(p, t0, t0 + 0.6); if (once(m, "off" + i, p > t0)) { sfx("warp", undefined, pan(m)); fx.spray(6, (j, q, r) => ({ x: from[0], y: from[1], vx: -d * r * 2 + (q - 0.5) * 3, vy: (q - 0.5) * 3, drag: 0.88, prop: "puff", wide: z * (0.08 + r * 0.1), c: "#d8efec", life: 12, grow: 1 })); }
          if (k <= 0 || k >= 1) continue;
          // (out in a long bend, one over and one under, and home again)
          const R = min(A.W * 0.34, z * 2.2), way = (q) => { const h = ease(q) * TAU, u = i ? 1 : -1; return [from[0] + d * (1 - cos(h)) * R * 0.62, max(z * 0.2 + 60, from[1] + u * sin(h) * R * 0.42)]; }, [ax, ay] = way(k), [bx, by] = way(min(1, k + 0.02)), q = atan2(by - ay, bx - ax);
          fx.path((j) => { const [u, v] = way(max(0, k - 0.17 * (1 - j))), wob = sin(j * 14 - p * 70) * z * 0.03 * (1 - j); return [u, v + wob]; }, 0, 1, "#4fc7c0", z * 0.032, { wide: 1, core: "#e6fffb", a: (j) => j * 0.85, back: 1 });
          m.pose.extra.push({ def: DREEPY, x: ax, y: ay, h: z * 0.4, rot: q + (cos(q) < 0 ? PI : 0), dir: cos(q) < 0 ? -1 : 1 }); if (random() < 0.4) fx.add({ x: ax, y: ay, ch: "*", c: "#a6fff2", size: 13, life: 10 });
          if (once(m, "home" + i, k > 0.96)) sfx("pop", undefined, pan(m));
        }
      }],
      ["used Phantom Force!", 72, (m, p, x, y, s, d, w) => {
        const z = size(s, w), gone = ease(seg(p, 0.14, 0.32)), back = ease(seg(p, 0.6, 0.72)), end = m.act.end ||= [(m.x < A.W / 2 ? 1 : -1) * min(A.W * 0.3, s * 1.7), clampY(m, -0.25, s) * s], there = p > 0.46, home = ease(seg(p, 0.82, 1));
        m.pose = { dx: (there ? end[0] / s : 0) * (1 - home), dy: (there ? end[1] / s : 0) * (1 - home), fade: there ? max(0.02, back) : max(0.02, 1 - gone), sx: there ? 0.4 + 0.6 * back : 1 - 0.6 * gone, amp: 1 }; if (p > 0.6 && p < 0.72) m.dir = -Math.sign(end[0]);
        snd(m, "in", "unpower", p > 0.1); snd(m, "out", "warp", p > 0.56);
        // (a tear in the sky: one to go in by, one to come out of)
        for (const [rx, ry, a] of [[m.x, m.y, min(seg(p, 0.04, 0.16), 1 - seg(p, 0.34, 0.46))], [m.x + end[0], m.y + end[1], min(seg(p, 0.46, 0.58), 1 - seg(p, 0.72, 0.84))]]) if (a > 0) {
          fx.prop("rift", rx, ry, z * 0.86 * a * (1 + 0.04 * sin(p * 90)), "#8a4fe0", { c2: "#ecd6ff", back: 1, rot: 0.06 * sin(p * 40) });
          if (random() < 0.8) { const q = random() * TAU; fx.add({ x: rx + cos(q) * z * 0.9, y: ry + sin(q) * z * 0.9, vx: -cos(q) * z * 0.05, vy: -sin(q) * z * 0.05, prop: "star", wide: z * 0.09, c: "#c79bff", c2: "#ffffff", life: 13 }); }
        }
        if (once(m, "hit", p > 0.68)) { shake(m, z * 3, 0.1); burst(14, m.x + end[0], m.y + end[1], 4.4, (i, k, r) => ({ prop: i % 2 ? "star" : "puff", wide: z * (0.1 + r * 0.1), c: i % 2 ? "#c79bff" : "#8a5cd8", c2: "#ffffff" })); }
      }],
    ],
    Noivern: [
      ["used Boomburst!", 64, (m, p, x, y, s, d, w) => {
        const z = size(s, w), roar = p > 0.24 && p < 0.8; m.pose = { rot: -d * 0.24 * hump(p, 0, 0.26) + d * 0.1 * hump(p, 0.24, 0.8), dx: -d * 0.14 * hump(p, 0, 0.26) + 0.02 * sin(p * 200) * roar, sy: 1 + 0.06 * hump(p, 0, 0.26), amp: roar ? 0.15 : 1 }; if (once(m, "boom", p > 0.24)) { sfx("thunder"); sfx("cry", "lugia"); }
        const bx = x + d * w * 0.24, by = y - s * 0.12;
        for (let j = 0; j < 5; j++) { const q = seg(p, 0.24 + j * 0.09, 0.62 + j * 0.09); if (q <= 0 || q >= 1) continue; const r = z * (0.3 + q * 2.3), jag = (h) => r * (1 + 0.05 * sin(h * 14 + j)); fx.path((k) => { const h = k * TAU; return [bx + cos(h) * jag(h), by + sin(h) * jag(h) * 0.82]; }, 0, 1, j % 2 ? "#b48bff" : "#7fe6c4", z * (0.055 - q * 0.015), { a: (1 - q) * 0.95, core: "#ffffff", back: 1 }); }
        for (let j = 0; j < 3; j++) if (once(m, "s" + j, p > 0.3 + j * 0.15)) shake(m, A.W, 0.09);
      }],
      ["used Dragon Pulse!", 60, (m, p, x, y, s, d, w) => {
        const z = size(s, w), bx = x + d * w * 0.36, by = y - s * 0.16, c = seg(p, 0.02, 0.28), k = seg(p, 0.3, 0.56), off = seg(p, 0.66, 0.9), L = A.W * 0.44; m.pose = { rot: -d * 0.12 * hump(p, 0, 0.3) + d * 0.06 * hump(p, 0.3, 0.9), dx: -d * 0.2 * hump(p, 0.28, 0.9), amp: 0.7 }; snd(m, "c", "power", true); snd(m, "go", "warp", p > 0.3);
        if (p < 0.32) { fx.prop("orb", bx, by, z * 0.42 * ease(c), "#7a4bd0", { c2: "#7fe6c4", rot: p * 20 }); if (every(m, 2)) { const q = random() * TAU; fx.add({ x: bx + cos(q) * z * 0.6, y: by + sin(q) * z * 0.6, vx: -cos(q) * z * 0.06, vy: -sin(q) * z * 0.06, ch: "*", c: "#b48bff", size: 13, life: 9 }); } }
        if (k > 0 && off < 1) {
          const at = (q) => [bx + d * L * q, by + sin(q * 8 - p * 34) * z * 0.12 * q]; fx.path(at, off, k, "#6a49d8", z * 0.075, { wide: 1, flow: p * 90, core: "#c9fff0" });
          for (const o of [0, PI]) fx.path((q) => { const [u, v] = at(q); return [u, v + sin(q * 26 - p * 60 + o) * z * 0.24 * min(1, q * 4)]; }, off, k, o ? "#7fe6c4" : "#c79bff", z * 0.034, { core: "#ffffff", back: o > 0 });
          const [hx, hy] = at(k); fx.prop("burst", hx, hy, z * (0.42 + 0.06 * sin(p * 120)), "#b48bff", { c2: "#ffffff", rot: p * 30 }); if (every(m, 2)) fx.spray(2, (i, j, r) => ({ x: hx, y: hy, vx: d * r * 2, vy: (r - 0.5) * 6, drag: 0.9, prop: "star", wide: z * (0.08 + r * 0.08), c: r < 0.5 ? "#7fe6c4" : "#c79bff", c2: "#ffffff", life: 14 }));
        }
      }],
    ],
    Minior: [
      ["used Shell Smash!", 76, (m, p, x, y, s, d, w) => {
        const z = size(s, w), shiver = hump(p, 0.02, 0.26), open = ease(seg(p, 0.24, 0.36)) * (1 - ease(seg(p, 0.78, 0.92))), hue = ["#ff7d8a", "#ffb45c", "#ffe46a", "#8fe58a", "#7fc4ff", "#b79bff"]; m.act.c ??= floor(random() * 6); const c = hue[m.act.c];
        m.pose = { open, dx: 0.035 * sin(p * 260) * shiver, rot: m.act.spin ??= -(m.rot % TAU) }; m.pose.rot *= 1; if (p < 0.24 && every(m, 5)) { sfx("knock", undefined, pan(m)); fx.spray(2, (i, k, r) => ({ x: x + (r - 0.5) * w * 0.6, y: y + (random() - 0.5) * s * 0.6, vx: (r - 0.5) * 3, vy: -1, g: 0.2, prop: "shard", wide: z * 0.08, c: "#8a5f5c", c2: "#c39690", life: 14 })); }
        if (once(m, "pop", p > 0.25)) { sfx("evolved"); burst(18, x, y, 5, (i, k, r) => ({ prop: i % 3 ? "shard" : "star", wide: z * (0.08 + r * 0.12), c: i % 3 ? "#8a5f5c" : c, c2: i % 3 ? "#c39690" : "#ffffff", vr: 0.2, g: 0.08 })); }
        // (the light it keeps inside)
        if (open > 0.02) { const r = z * 0.5 * open; for (let i = 0; i < 8; i++) { const q = i / 8 * TAU + p * 4, L = r * (1.5 + 0.4 * sin(p * 50 + i * 2)); fx.path((k) => [x + cos(q) * mix(r * 0.6, L, k), y + sin(q) * mix(r * 0.6, L, k)], 0, 1, c, z * 0.04, { a: (k) => open * (1 - k), core: "#ffffff", back: 1 }); } fx.prop("star", x, y, r * 1.55 * (1 + 0.06 * sin(p * 60)), c, { c2: "#ffffff", rot: 0.25 * sin(p * 20) }); fx.oval(x, y, r * 1.05, r * 1.05, 0, TAU, "#ffffff", z * 0.03, 0.6 * open); }
        if (p > 0.36 && p < 0.78 && every(m, 3)) { const q = random() * TAU; fx.add({ x: x + cos(q) * z * 0.7, y: y + sin(q) * z * 0.7, vx: cos(q), vy: sin(q), vr: 0.1, prop: "star", wide: z * 0.1, c: hue[floor(random() * 6)], c2: "#ffffff", life: 18 }); }
        snd(m, "shut", "thump", p > 0.86);
      }],
      ["fell like a meteor!", 70, (m, p, x, y, s, d, w) => {
        const z = size(s, w), up = ease(seg(p, 0, 0.26)), k = seg(p, 0.4, 0.68), home = ease(seg(p, 0.74, 1)), g = m.act.way ||= m.x < A.W / 2 ? 1 : -1, top = -(m.y + s) / s, low = min((A.H * 0.72 - m.y) / s, 2.4); m.dir = g;
        const X0 = -g * m.x / s * (g > 0 ? 0.6 : 0) + (g < 0 ? (A.W - m.x) / s * 0.6 : 0), X1 = g * min(2.4, A.W * 0.24 / s);
        m.pose = p < 0.4 ? { dy: top * up, rot: p * 9 * g } : p < 0.74 ? { dx: mix(X0, X1, k), dy: mix(top, low, k), rot: p * 22 * g, mid: 1 } : { dx: X1 * (1 - home), dy: low * (1 - home), rot: (1 - home) * 3 * g };
        snd(m, "up", "glide", true); snd(m, "fall", "sink", p > 0.38);
        if (p > 0.38 && k < 1) { const q = atan2((low - top) * s, (X1 - X0) * s); for (let i = 0; i < 9; i++) { const j = i / 9; fx.prop("flame", x - cos(q) * z * (0.2 + j * 1.7), y - sin(q) * z * (0.2 + j * 1.7), z * (0.72 - j * 0.5) * (0.9 + 0.2 * sin(p * 90 + i)), FIRE[i % 3], { c2: "#ffd65c", rot: q - PI / 2 + PI, back: 1 }); } for (let i = 0; i < 5; i++) sky.streak(x - cos(q) * z * random() * 2, y - sin(q) * z * random() * 2, z * 0.12, [255, 214, 140]); }
        if (once(m, "hit", p > 0.68)) { sfx("knock"); sfx("thump"); shake(m, A.W * 0.5, 0.1); burst(16, x, y, 4.6, (i, j, r) => ({ prop: i % 2 ? "star" : "flame", wide: z * (0.1 + r * 0.14), c: i % 2 ? "#ffe46a" : FIRE[i % 3], c2: i % 2 ? "#ffffff" : "#ffd65c" })); }
      }],
    ],
    Corviknight: [
      ["used Brave Bird!", 66, (m, p, x, y, s, d, w) => {
        const z = size(s, w), k = seg(p, 0.26, 0.86), g = m.act.way ||= m.x < A.W / 2 ? 1 : -1, room = min(1.7, A.W * 0.3 / s), q = ease(k) * PI, on = seg(p, 0.2, 0.3) * (1 - seg(p, 0.8, 0.9)); m.pose = { dx: g * room * sin(q), dy: -0.35 * hump(p, 0, 0.28) + clampY(m, 0.75 * sin(q * 2), s, 0.86), rot: d * (0.3 * hump(p, 0.24, 0.5) - 0.24 * hump(p, 0.5, 0.86)), amp: p < 0.26 ? 1 : 0.1 }; if (k > 0.02) m.dir = k < 0.5 ? g : -g;
        snd(m, "cry", "cry", true, "braviary"); snd(m, "go", "sink", p > 0.26);
        // (a cold blue flame round it, off its beak and back past its wings)
        if (on > 0) { const nose = x + d * w * 0.72; for (let i = 0; i < 7; i++) { const v = (i - 3) / 3; fx.path((j) => [nose - d * w * (1.75 + 0.2 * sin(p * 70 + i)) * j, y + v * s * 0.62 * sqrt(j) + sin(j * 9 - p * 60 + i) * z * 0.035], 0, 1, ["#3f7fe8", "#8fc8ff", "#dff2ff"][abs(i - 3) % 3], z * 0.045, { a: (j) => on * (1 - j) * 0.95, core: "#ffffff", back: i % 2 }); } fx.arc(nose - d * z * 0.36, y, z * 0.44, (d > 0 ? 0 : PI) - 1.1, (d > 0 ? 0 : PI) + 1.1, "#e9f6ff", z * 0.1, 3, on); }
        if (once(m, "end", p > 0.86)) { sfx("knock"); burst(12, x, y, 3.6, (i, j, r) => ({ prop: i % 2 ? "feather" : "star", wide: z * (0.1 + r * 0.1), c: i % 2 ? "#565aa0" : "#bfe0ff", c2: i % 2 ? "#2a2850" : "#ffffff", vr: 0.1 })); }
      }],
      ["used Iron Defense!", 60, (m, p, x, y, s, d, w) => {
        const z = size(s, w), shut = ease(seg(p, 0.26, 0.46)), a = seg(p, 0.02, 0.14) * (1 - seg(p, 0.86, 1)), turn = p * 7 * (1 - shut * 0.75); m.pose = { sy: 1 - 0.06 * hump(p, 0.4, 0.56), amp: 0.25 }; snd(m, "go", "brakes", true); snd(m, "lock", "power", p > 0.46);
        for (let i = 0; i < 7; i++) { const q = turn + i / 7 * TAU, r = z * mix(1.25, 0.82, shut); fx.prop("pane", x + cos(q) * r, y + sin(q) * r * 0.42, z * 0.42 * a, STEEL[i % 3], { sx: 0.3 + 0.7 * abs(sin(q)), back: sin(q) < 0 }); }
        if (once(m, "clang", p > 0.46)) { sfx("knock"); shake(m, z * 2.4, 0.05); burst(14, x, y, 4, (i, k, r) => ({ ch: "+*"[i % 2], c: "#ffffff", size: 14 + r * 8, life: 12 })); }
        if (p > 0.46) { const k = seg(p, 0.46, 0.8); fx.oval(x, y, z * (0.8 + k * 0.7), z * (0.62 + k * 0.6), 0, TAU, "#e6efff", z * 0.06, 1 - k); const g = seg(p, 0.5, 0.74); if (g > 0 && g < 1) fx.now({ x: x + (g - 0.5) * w * 1.1, y: y - (g - 0.5) * s, prop: "burst", wide: z * 0.34 * hump(g), c: "#ffffff", c2: "#d8e8ff", rot: g * 4 }); }
      }],
    ],
  };
  // (kept in view: not over the top, nor down out of the bottom)
  function clampY(m, dy, s, low = 0.9) { return max((s * 0.5 + 64 - m.y) / s, min((A.H * low - s * 0.5 - m.y) / s, dy)); }
}
