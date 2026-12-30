// A legendary's visit to the pond, on a stage of its own over it: the light goes, the legendary comes
// from far off, does what it's known for and leaves. js/pond.js says when, and what the pond makes of it.
// Drawn like the valley's moves (js/meadow-fx.js): painted, then read into characters
import { createGrid } from "./ascii.js";
import { createFx } from "./meadow-fx.js";
import { badges, BAR, fillBar } from "./tag.js";

const { sin, cos, PI, max, min, abs, floor, random, hypot, atan2 } = Math, TAU = PI * 2;
const cl = (v, a = 0, b = 1) => max(a, min(b, v)), ease = (v) => { v = cl(v); return v * v * (3 - 2 * v); };
const seg = (n, a, b) => cl((n - a) / (b - a)), hump = (n, a, b) => sin(seg(n, a, b) * PI);
const noise = (i) => { const v = sin(i * 127.1) * 43758.5; return v - floor(v); };

// Along a list of [tick, ...values], smoothly through every one
function along(keys, n) {
  let i = 0; while (i < keys.length - 2 && n > keys[i + 1][0]) i++;
  const a = keys[max(0, i - 1)], b = keys[i], c = keys[i + 1], d = keys[min(keys.length - 1, i + 2)], span = c[0] - b[0], u = cl((n - b[0]) / span), u2 = u * u, u3 = u2 * u;
  return b.slice(1).map((v, j) => {
    const k = j + 1, m0 = a === b ? 0 : ((c[k] - a[k]) / (c[0] - a[0])) * span, m1 = c === d ? 0 : ((d[k] - b[k]) / (d[0] - b[0])) * span;
    return (2 * u3 - 3 * u2 + 1) * v + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * c[k] + (u3 - u2) * m1;
  });
}

/* ---------- Their bodies: the pond's own puppets, with the parts that stream made to stream ---------- */
// warp(g, piece, st): piece copies x, y, w, h of the drawing to dx, dy (and as tall as dh)
function loose(def, warp) {
  const P = def.pad || 40, c = document.createElement("canvas"), g = c.getContext("2d");
  return Object.assign(Object.create(def), {
    pad: P,
    draw(to, st) {
      if (!c.width || c.width !== def.w + 2 * P) { c.width = def.w + 2 * P; c.height = def.h + 2 * P; }
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.translate(P, P);
      def.draw(g, st);
      warp(to, (x, y, w, h, dx = 0, dy = 0, dh = h) => { if (w > 0 && h > 0) to.drawImage(c, x + P, y + P, w, h, x + dx, y + dy, w + 0.6, dh + 0.6); }, st, P);
    },
  });
}
const BODY = {
  // its long tail rolls
  articuno: (def) => loose(def, (g, put, st, P) => {
    put(-P, -P, def.w + 2 * P, 232 + P); put(-P, 232, 205 + P, def.h + P - 232);
    for (let x = 205; x < def.w + P; x += 4) { const k = cl((x - 205) / 215); put(x, 232, 4, def.h + P - 232, 0, k * k * 34 * sin(st.t * 0.28 - x * 0.017)); }
  }),
  lugia: (def) => loose(def, (g, put, st, P) => {
    put(-P, -P, def.w + 2 * P, 268 + P); put(-P, 268, 300 + P, def.h + P - 268);
    for (let x = 300; x < def.w + P; x += 4) { const k = cl((x - 300) / 150); put(x, 268, 4, def.h + P - 268, 0, k * k * 22 * sin(st.t * 0.2 - x * 0.015)); }
  }),
  // its mane and ribbons fly, and all four legs run
  suicune: (def) => loose(def, (g, put, st, P) => {
    const { w, h } = def, run = st.run || 0, gust = 0.05 + 0.13 * (st.wind ?? 0.4), B = 185;
    put(-P, -P, 150 + P, B + P);
    for (let x = 150; x < w + P; x += 3) { const k = cl((x - 150) / 140), s = 1 + gust * k * sin(x * 0.03 - st.t * 0.62) + gust * 0.5 * k * sin(x * 0.055 - st.t * 0.9); put(x, 0, 3, B, 0, B * (1 - s), B * s); }
    // (each leg: from, to, where it's free from, how far on in the stride)
    for (const [a, b, top, off] of [[-P, 112, 262, 0], [112, 160, h, 0], [160, 212, 288, 0.7], [212, 288, 312, 3.5], [288, w + P, 268, 4.2]]) {
      const end = h + P;
      put(a, B, b - a, min(top, end) - B);
      if (top >= h) { put(a, top, b - a, end - top); continue; }
      const q = st.g + off, reach = -cos(q) * h * 0.2 * run, up = max(0, sin(q)) * h * 0.13 * run;
      for (let y = top; y < end; y += 3) { const k = cl((y - top) / (h - top)); put(a, y, b - a, 3, reach * k * sqrt(k), -up * k); }
    }
  }),
};
const { sqrt } = Math;

/* ---------- The visits ---------- */
// at(n, S): [middle x, foot y, height, lean] at tick n; act(c): what goes on round it. S: the stage, its
// right-hand part clear of the name plate (l to r), its waterline (wy) and height (H)
export const VISITS = {
  articuno: {
    long: 168, name: "ARTICUNO", lv: 50, says: "Legendary bird of ice", card: [30, 138], hit: 84,
    at: (S) => [[0, S.r - S.w * 0.05, S.H * 0.2, S.u * 0.12, 0], [22, S.l + S.w * 0.72, S.H * 0.3, S.u * 0.2, -0.1], [44, S.l + S.w * 0.36, S.H * 0.44, S.u * 0.5, 0.12], [62, S.x, S.wy - S.u * 0.16, S.u * 0.98, 0], [112, S.x, S.wy - S.u * 0.2, S.u, 0], [140, S.l + S.w * 0.2, S.H * 0.42, S.u * 1.15, 0.2], [168, S.l - S.w * 0.35, -S.H * 0.1, S.u * 1.5, 0.35]],
    act({ n, dt, S, fx, x, y, h, once, every }) {
      const cold = seg(n, 6, 40) * (1 - seg(n, 150, 168));
      // Snow over everything, driven harder while it beats its wings
      const blow = -1.2 - 5 * hump(n, 58, 122);
      if (random() < dt * 2.6 * cold) { const near = random(); fx.add({ raw: 1, x: S.l * 0.4 + random() * (S.W * 1.15), y: -10 + random() * S.H * 0.5 * (n < 60 ? 0.2 : 1), vx: blow * (0.6 + near), vy: 2.4 + near * 3.6, sway: random() * 6, ch: near > 0.6 ? "*" : near > 0.25 ? "o" : ".", c: near > 0.5 ? "#ffffff" : "#bfeaff", size: 6 + near * 9, life: 60, back: near < 0.4 }); }
      // Glitter off its tail
      if (random() < dt * 1.6) fx.add({ x: x + h * (0.2 + random() * 0.25), y: y - h * (0.1 + random() * 0.4), vy: 0.25, sway: random() * 6, ch: random() < 0.5 ? "+" : "*", c: random() < 0.5 ? "#e9fcff" : "#7fd8ff", size: 7 + 8 * h / S.u, life: 20 });
      // Icy Wind: rings of cold off its wings, long gusts, and ice standing up out of the pond
      if (n > 62 && n < 124) {
        const k = hump(n, 62, 124);
        // (crescents of cold thrown off each wing)
        for (const d of [-1, 1]) for (let i = 0; i < 2; i++) { const q = (n * 0.05 + i / 2 + (d > 0 ? 0.25 : 0)) % 1, a = d > 0 ? 0.35 : PI - 0.35; fx.arc(x + d * S.u * (0.16 + q * 0.62), y - h * 0.62 + q * S.u * 0.2, S.u * (0.16 + q * 0.3), a - 1.05, a + 1.05, i ? "#f2fdff" : "#a5e6ff", 15, 4, k * (1 - q)); }
        for (let i = 0; i < 5; i++) { const off = noise(i + 3), y0 = S.wy - S.u * (0.1 + off * 0.95), q = (n * 0.05 + noise(i + 11)) % 1; fx.path((v) => [x + S.w * 0.5 - (v + q) * S.w * 0.72, y0 + sin(v * 7 + n * 0.2 + i) * 9], 0, 0.42, i % 2 ? "#eafcff" : "#a9e4fb", 6, { a: k * 0.75 * sin(q * PI), back: i % 2 }); }
      }
      if (once("roar", n > 60)) { fx.spray(26, (i, k, r) => ({ x, y: y - h * 0.5, vx: cos(k * TAU) * (3 + r * 3), vy: sin(k * TAU) * (2 + r * 2), drag: 0.92, ch: "*+", spin: 0.3, c: i % 2 ? "#ffffff" : "#9fe3ff", size: 15, life: 26 })); }
      if (n > 82) {
        const out = (n - 82) * S.w * 0.0125, melt = 1 - seg(n, 146, 166);
        for (let i = -11; i <= 11; i++) {
          const ux = x + i * S.w * 0.052 + (noise(i + 40) - 0.5) * 16, d = abs(ux - S.x); if (d > out || ux < S.l || ux > S.W + 30) continue;
          const up = ease((out - d) / (S.w * 0.06)) * melt, wide = S.u * (0.09 + 0.1 * noise(i + 60)) * (1.15 - d / S.w * 0.7);
          if (up > 0.05) fx.now({ x: ux, y: S.wy + 5 - wide * 0.43 * up + noise(i + 20) * 9, prop: "ice", wide, c: noise(i) < 0.5 ? "#c8f2ff" : "#8fd6f7", sc: up, back: true });
        }
        if (n < 112 && every(3)) for (const d of [-1, 1]) fx.spray(4, (i, k, r) => ({ x: S.x + d * min(out, S.w * 0.55), y: S.wy, vx: d * (1 + r * 2), vy: -2.4 - r * 2, g: 0.25, ch: "+*.", spin: 0.2, c: "#f2fdff", size: 9 + r * 6, life: 18 }));
      }
      if (n > 126) for (let i = 0; i < 3; i++) if (random() < dt) fx.add({ x: x + (random() - 0.2) * h * 0.5, y: y - random() * h * 0.5, vx: 0.8, vy: 0.5, ch: "*", c: "#dff8ff", size: 12, life: 26 });
    },
    pose: (n) => ({ amp: n > 58 && n < 124 ? 1.05 : n < 44 ? 0.45 : 0.8, beat: n > 58 && n < 124 ? 0.42 : 0.3 }),
  },
  lugia: {
    long: 176, name: "LUGIA", lv: 70, says: "Guardian of the sea", card: [48, 146], hit: 92,
    at: (S) => [[0, S.x, S.wy + S.u * 1.15, S.u * 1.05, 0], [40, S.x, S.wy + S.u * 1.05, S.u * 1.05, 0.06], [58, S.x, S.wy - S.u * 0.02, S.u * 1.1, -0.1], [72, S.x, S.wy - S.u * 0.1, S.u * 1.1, 0], [126, S.x, S.wy - S.u * 0.12, S.u * 1.1, 0], [146, S.x + S.w * 0.05, S.wy - S.u * 0.34, S.u * 1.04, -0.16], [176, S.x + S.w * 0.2, -S.u * 0.6, S.u * 0.8, -0.4]],
    act({ n, dt, S, fx, x, y, h, dir, once, every }) {
      // The water turns under it before it comes
      const churn = seg(n, 4, 30) * (1 - seg(n, 118, 150));
      if (churn > 0.02) for (let i = 0; i < 4; i++) { const q = (n * 0.03 + i / 4) % 1, R = S.u * (1.05 - q * 0.8); fx.oval(S.x, S.wy + S.u * 0.07, R, R * 0.13, n * 0.12 + i, n * 0.12 + i + PI * 1.25, i % 2 ? "#f0f7ff" : "#8db4ee", 9, churn * (0.25 + q * 0.7)); }
      if (random() < dt * 1.6 * churn) fx.add({ x: S.x + (random() - 0.5) * S.u, y: S.wy + random() * 12, vy: -1.2, ch: "o", c: "#dff0ff", size: 7 + random() * 8, life: 16 });
      // Up through the surface
      if (once("burst", n > 44)) for (const d of [-1, 0, 1]) fx.spray(26, (i, k, r) => ({ x: S.x + (d * 0.3 + (k - 0.5) * 0.4) * S.u, y: S.wy, vx: (d * 1.5 + (k - 0.5) * 3), vy: -5 - r * 6.5, g: 0.33, ch: "oO.'"[i % 4], c: i % 3 ? "#e8f4ff" : "#86b8f2", size: 10 + r * 12, life: 40, floor: S.wy + 8 }));
      const wall = hump(n, 42, 78);
      if (wall > 0.02) for (const d of [-1, 1]) for (let i = 0; i < 4; i++) { const X = S.x + d * S.u * (0.34 + i * 0.14), top = S.u * (0.62 - i * 0.12) * wall; fx.path((v) => [X + d * v * v * S.u * 0.2 + sin(v * 9 - n * 0.7) * 4, S.wy + 6 - v * top], 0, 1, i % 2 ? "#cfe4ff" : "#6fa3e8", 11, { wide: i < 2 ? 1 : 0, core: "#ffffff", flow: n * 1.4, a: (v) => 0.95 * (1 - v * v) }); fx.spray(1, (_, k, r) => ({ x: X + d * S.u * 0.2 + (r - 0.5) * 20, y: S.wy - top, vx: d * r * 3, vy: -1.5 - r * 2, g: 0.3, ch: "oO"[i % 2], c: "#eef6ff", size: 9 + r * 9, life: 20, floor: S.wy + 6 })); }
      // (dripping)
      if (n > 56 && n < 100 && random() < dt * 1.5) fx.add({ x: x + (random() - 0.5) * h * 0.9, y: y - h * (0.2 + random() * 0.5), vy: 1, g: 0.3, ch: "'", c: "#cfe6ff", size: 9, life: 22, floor: S.wy });
      // Aeroblast: the air winds into its mouth, and out
      const mx = x + dir * h * 0.29, my = y - h * 0.68, a0 = 0.03;
      if (n > 78 && n < 100) { const k = seg(n, 78, 98); for (let i = 0; i < 3; i++) fx.path((v) => { const q = v * 4.4 + i * TAU / 3 - n * 0.5, R = S.u * 0.42 * (1 - v) * (1.1 - k * 0.5); return [mx + cos(q) * R, my + sin(q) * R]; }, 0.1, 1, i % 2 ? "#ffffff" : "#b7c6ff", 8, { a: k }); fx.prop("orb", mx, my, S.u * 0.2 * k * (1 + 0.1 * sin(n * 2)), "#cdd8ff", { c2: "#8fa6ff" }); }
      if (n > 98 && n < 128) {
        const k = min(seg(n, 98, 104), 1 - seg(n, 120, 128)), L = S.w * 0.95 * ease(seg(n, 98, 106)), at = (v) => [mx + dir * cos(a0) * L * v, my + sin(a0) * L * v];
        fx.path(at, 0, 1, "#8ea4ff", 15, { wide: 2, core: "#ffffff", flow: n * 2.4, a: k });
        for (let i = 0; i < 2; i++) fx.path((v) => { const [u, w] = at(v), o = sin(v * 17 - n * 1.3 + i * PI) * S.u * 0.13 * (0.4 + v); return [u - sin(a0) * o * dir, w + cos(a0) * o]; }, 0, 1, i ? "#dfe6ff" : "#b9c5ff", 8, { a: k * 0.95 });
        if (every(4)) { const [u, w] = at(1); fx.spray(8, (i, q, r) => ({ x: u, y: w, vx: cos(q * TAU) * (2 + r * 3), vy: sin(q * TAU) * (2 + r * 3), drag: 0.9, ch: "*", c: i % 2 ? "#ffffff" : "#aab8ff", size: 14, life: 14 })); }
        for (let i = 0; i < 2; i++) { const q = (n * 0.07 + i / 2) % 1; fx.oval(mx, my, S.u * q * 0.5, S.u * q * 0.5, 0, TAU, "#e9eeff", 7, k * (1 - q), { back: true }); }
      }
      // Off into the clouds, feathers behind it
      if (n > 134 && random() < dt * 0.8) fx.add({ x: x + (random() - 0.5) * h * 0.8, y: y - h * 0.4, vy: 1.1, sway: random() * 6, prop: "feather", wide: S.u * 0.07, c: "#f3f5ff", c2: "#aab4e6", vr: 0.06, rot: random() * 6, life: 44 });
      if (n > 126 && n < 150 && random() < dt * 1.4) fx.add({ raw: 1, x: S.x + (random() - 0.5) * S.w * 0.8, y: S.wy - random() * S.u, vy: 9, ch: "|", c: "#e8edff", size: 12, life: 9, a: 0.6, back: true });
    },
    pose: (n) => ({ amp: n < 58 ? 0.25 : n > 96 && n < 128 ? 0.4 : 1, beat: n > 128 ? 0.5 : 0.24 }),
  },
  suicune: {
    long: 158, name: "SUICUNE", lv: 40, says: "The north wind", card: [34, 124], hit: 74,
    at: (S) => [[0, S.W + S.u * 0.3, S.wy + 2, S.u * 0.34, 0], [26, S.l + S.w * 0.8, S.wy + S.u * 0.03, S.u * 0.46, 0], [48, S.x + S.w * 0.06, S.wy + S.u * 0.12, S.u * 0.82, 0], [58, S.x, S.wy + S.u * 0.13, S.u * 0.86, 0], [118, S.x, S.wy + S.u * 0.13, S.u * 0.86, 0], [138, S.l + S.w * 0.12, S.wy - S.u * 0.34, S.u * 1.0, 0.1], [158, S.l - S.w * 0.55, S.wy - S.u * 0.1, S.u * 1.15, -0.14]],
    act({ n, dt, S, fx, x, y, h, run, once, every }) {
      // The northern lights come with it
      const lit = seg(n, 4, 40) * (1 - seg(n, 138, 158));
      if (lit > 0.02) curtains(S, n, lit);
      // The wind off it, and two ribbons of it
      const go = max(run, hump(n, 58, 118) * 0.5);
      for (let i = 0; i < 2; i++) fx.path((v) => [x + h * (0.2 + v * 1.25), y - h * (0.62 - i * 0.2) + sin(v * 6 - n * 0.55 + i * 1.8) * h * 0.09 * (0.3 + v)], 0, go, i ? "#c39df0" : "#e9fffb", 9, { a: (v) => 0.95 * (1 - v * 0.8), back: true });
      if (random() < dt * 1.1) fx.add({ x: x + random() * h * 0.8, y: y - random() * h * 0.8, vx: 1.4 + run * 2, vy: -0.3, ch: random() < 0.5 ? "+" : "*", c: ["#e6fffb", "#9ef0ff", "#d9baff"][floor(random() * 3)], size: 10, life: 20 });
      // Every footfall leaves a ring, and a pane of clear ice to stand on
      if (run > 0.3 && n < 124 && every(4)) { const u = x - h * 0.24; fx.add({ x: u, y: y + 1, vy: 0, prop: "ice", wide: h * 0.13, c: "#c9fbff", life: 26, grow: 1, back: true }); fx.spray(8, (i, k, r) => ({ x: u, y, vx: (k - 0.5) * 4 + 1, vy: -2 - r * 2.2, g: 0.3, ch: "o'."[i % 3], c: i % 2 ? "#ffffff" : "#8fe6f2", size: 8 + r * 7, life: 18, floor: y + 5 })); rings.push([u, y, n]); }
      for (const [u, v, at] of rings) { const q = (n - at) / 22; if (q < 1) fx.oval(u, v, h * (0.08 + q * 0.4), h * (0.02 + q * 0.07), 0, TAU, "#dffcff", 6, (1 - q) * 0.9, { back: true }); }
      // Purifying the water: light goes out over the pond from where it stands
      if (once("stand", n > 60)) rings.length = 0;
      if (n > 62 && n < 122) {
        const k = hump(n, 62, 122);
        for (let i = 0; i < 4; i++) { const q = ((n - 62) * 0.026 + i / 4) % 1, R = S.w * 0.62 * q; if ((n - 62) * 0.026 + i / 4 < 1 && i) continue; fx.oval(x, y - 1, R, R * 0.17, 0, TAU, i % 2 ? "#ffffff" : "#7ff0e6", 11, (1 - q) * min(1, k * 2), { back: true }); }
        if (random() < dt * 2.4) { const q = random() * TAU, R = S.w * 0.45 * sqrt(random()); fx.add({ x: x + cos(q) * R, y: y + sin(q) * R * 0.17, vy: -1.6 - random() * 1.4, ch: "*+o"[floor(random() * 3)], c: random() < 0.5 ? "#eafffb" : "#8ff3ea", size: 9 + random() * 8, life: 30 }); }
        for (let i = 0; i < 6; i++) { const u = x + (i - 2.5) * h * 0.36 + sin(i * 9) * 8, q = (n * 0.02 + noise(i)) % 1; fx.path((v) => [u + sin(v * 3 + n * 0.1) * 5, y - v * h * (0.8 + noise(i + 5) * 0.6)], q * 0.5, q * 0.5 + 0.4, i % 2 ? "#b8fff4" : "#d8c4ff", 6, { a: k * 0.55 * sin(q * PI), back: true }); }
      }
      if (once("leap", n > 121)) fx.spray(24, (i, k, r) => ({ x, y, vx: (k - 0.5) * 7, vy: -3 - r * 4, g: 0.3, ch: "oO'*"[i % 4], c: i % 2 ? "#ffffff" : "#8fe6f2", size: 10 + r * 8, life: 30, floor: y + 8 }));
    },
    pose: (n) => ({ run: n < 58 ? 1 - ease((n - 46) / 12) : n > 116 ? 0.8 : 0, wind: n < 58 || n > 116 ? 1 : 0.5, beat: 0.72 }),
  },
};
let rings = [], stage = null;
// Curtains of light hanging in the sky, folded, brightest along the bottom hem
function curtains(S, n, lit) {
  // (soft enough to paint small, and slow enough to paint again only every other tick)
  const small = 4, tall = S.H * 0.47;
  if (abs(n - veil.at) > 1.4 || veil.w !== S.W) {
    veil.at = n; veil.w = S.W; const c = veil.pic ||= document.createElement("canvas"); c.width = S.W / small; c.height = tall / small;
    hang(c.getContext("2d"), S, n, lit, small);
  }
  const g = stage.brush; g.save(); g.globalCompositeOperation = "destination-over"; g.drawImage(veil.pic, 0, 0, S.W, tall); g.restore();
  stage.reached(0, 0, S.W, tall);
}
const veil = { at: -99 };
function hang(g, S, n, lit, small) {
  const step = 12;
  g.setTransform(1 / small, 0, 0, 1 / small, 0, 0); g.globalCompositeOperation = "destination-over";
  [["122, 246, 208", 0.4, 0.3, 0], ["146, 196, 255", 0.29, 0.26, 2.1], ["206, 156, 255", 0.2, 0.24, 4.4]].forEach(([c, foot, tall, ph]) => {
    for (let x = -step; x < S.W + step; x += step) {
      const u = x / S.W, fold = 0.5 + 0.5 * sin(u * 21 + sin(u * 6 + n * 0.03 + ph) * 3.4 + ph), glow = lit * (0.16 + 0.62 * fold * fold) * (0.6 + 0.4 * sin(u * 4 - n * 0.045 + ph));
      const b = S.H * (foot + 0.045 * sin(u * 5 + n * 0.028 + ph) + 0.02 * sin(u * 13 - n * 0.05)), t = b - S.H * tall * (0.55 + 0.45 * fold), fade = g.createLinearGradient(0, t, 0, b);
      fade.addColorStop(0, `rgba(${c}, 0)`); fade.addColorStop(0.8, `rgba(${c}, ${(glow * 0.75).toFixed(3)})`); fade.addColorStop(0.95, `rgba(240, 255, 250, ${glow.toFixed(3)})`); fade.addColorStop(1, `rgba(${c}, 0)`);
      g.fillStyle = fade; g.fillRect(x, t, step + 0.5, b - t);
    }
  });
}

/* ---------- The card: like a trainer battle's, but there's no battle ---------- */
export function legendCard(host) {
  const el = Object.assign(document.createElement("div"), { className: "legend__card" });
  el.setAttribute("aria-hidden", "true");
  host.append(el);
  let on = "";
  return {
    el,
    show(who, name, lv, says, types = name) {
      if (on === who) return; on = who;
      el.dataset.who = who;
      el.innerHTML = `<small>${says}</small><p><b>${name[0] + name.slice(1).toLowerCase()}</b><span>Lv.${lv}</span></p><div class="types">${badges(types)}</div>${BAR}`;
      fillBar(el, 0); void el.offsetWidth; el.classList.add("is-on"); fillBar(el, 1);
    },
    hit() { if (!on) return; fillBar(el, 0.72); setTimeout(() => on && fillBar(el, 1), 1300); },
    hide() { if (on) { on = ""; el.classList.remove("is-on"); } },
  };
}

/* ---------- The stage ---------- */
export function createLegends(pond) {
  const hero = pond.parentElement, el = Object.assign(document.createElement("div"), { className: "legend", hidden: true, ariaHidden: "true" });
  el.innerHTML = '<div class="legend__sky"></div><canvas class="legend__art"></canvas>';
  (hero.querySelector(".pond-wash") || pond).compareDocumentPosition(pond) & 4 ? pond.after(el) : pond.before(el);
  if (el.compareDocumentPosition(pond) & 4) pond.after(el);
  const sky = el.firstChild, G = stage = createGrid(el.lastChild, ["line"], { gl: true, crisp: true, fine: true, fontSize: (w) => (w < 520 ? 4 : w < 900 ? 4.4 : w < 1600 ? 4.8 : 5.6) }), fx = createFx(1700), card = legendCard(hero), bodies = {};
  let now = null, S = null;
  function size(l, wy) {
    G.readPalette(); G.resize();
    const W = G.W, H = G.H, narrow = W < 760;
    if (narrow) l = 0;
    const w = W - l;
    S = { W, H, l, r: W, w, wy, x: l + w * (narrow ? 0.52 : 0.5), u: min(w * (narrow ? 0.62 : 0.52), H * 0.47) };
    fx.scale(cl(S.u / 330, 0.62, 1.35));
  }
  return {
    get on() { return !!now; }, card, stage: () => S,
    // who: which; def: its art; l: where the name plate ends; wy: the waterline
    start(who, def, l, wy) {
      el.hidden = false; el.dataset.who = who; size(l, wy); fx.clear(); rings = [];
      const v = VISITS[who];
      now = { who, v, def: bodies[who] ||= BODY[who](def), keys: v.at(S), last: 0, once: {}, l, wy, ph: 0, g: 0, dir: who === "lugia" ? 1 : -1, t: 0, box: null };
    },
    resize(l, wy) { if (now) { size(l, wy); now.keys = now.v.at(S); } },
    stop() { now = null; el.hidden = true; el.classList.remove("is-dark"); fx.clear(); card.hide(); },
    // Everything as it is n ticks in; gives back where the legendary is
    draw(n, blink) {
      if (!now) return null;
      // (sixty times a second is plenty, however fast the screen is)
      const clock = performance.now(); if (clock - now.t < 13) return now.box; now.t = clock;
      const { v, def, who } = now, dt = cl(n - now.last, 0, 3); now.last = n;
      const [x, y, h, rot] = along(now.keys, n), P = v.pose(n), s = h / def.h, lift = who === "suicune" ? 0 : sin(n * 0.16) * h * 0.02;
      now.ph += (P.beat || 0.3) * dt; now.g += (P.beat || 0) * dt;
      const run = P.run || 0, bounce = run * abs(sin(now.g)) * h * 0.07, foot = y + lift - bounce;
      sky.style.opacity = (ease(n / 26) * (1 - ease((n - v.long + 26) / 26))).toFixed(3);
      el.classList.toggle("is-dark", n > 14 && n < v.long - 14);
      if (n > v.card[0] && n < v.card[1]) card.show(who, v.name, v.lv, v.says); else card.hide();
      G.clear(); fx.advance(dt);
      const once = (k, on) => { if (!on || now.once[k]) return false; return now.once[k] = true; }, every = (q) => { const i = floor(n / q), k = "e" + q; if (now.once[k] === i) return false; now.once[k] = i; return true; };
      // (rising out of the water, what's still under it isn't drawn)
      const g = G.brush; g.save();
      if (who === "lugia" && n < 60) { g.beginPath(); g.rect(-50, -400, S.W + 100, S.wy + 400 + 4); g.clip(); }
      G.actor(def, x - def.w * s / 2, foot - def.h * s, s, { t: n, ph: now.ph, amp: P.amp, g: now.g, run, wind: P.wind, blink }, { flip: now.dir > 0, mid: true, rot: rot * now.dir * -1 + run * sin(now.g + 0.6) * 0.05 });
      g.restore();
      v.act({ n, dt, S, fx, x, y: foot + bounce, h, dir: now.dir, run, once, every });
      fx.draw(G); G.sample(); G.render();
      return now.box = [x - def.w * s / 2, foot - def.h * s, def.w * s, def.h * s];
    },
  };
}
