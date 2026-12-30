// The six fusions' moves, for the cave (js/cave.js), painted in with them on the same grid
const { sin, cos, max, min, floor, random, PI } = Math, TAU = PI * 2, WHITE = "#ffffff";
const cl = (v, a = 0, b = 1) => max(a, min(b, v)), ease = (v) => { v = cl(v); return v * v * (3 - 2 * v); }, seg = (v, a, b) => ease((v - a) / (b - a)), lerp = (a, b, k) => a + (b - a) * k;

/* ---------- Their moves: n from 0 to 1, over the body at x, y (its middle), h tall ---------- */
export const MOVES = {
  JUDGMENT: [46, "shiny", (fx, m, n, t) => {
    const { x, h } = m, y = max(m.y, h * 1.05), k = seg(n, 0, 0.3) * (1 - seg(n, 0.86, 1)), C = ["#ffe98a", "#9df6ff", "#ff9ab8", "#b8ff9a"];
    fx.prop("glow", x, y - h * 0.62, h * 0.9 * k, "#fff3b0", { rot: t * 0.05, a: 0.7, back: true }); fx.prop("orb", x, y - h * 0.62, h * 0.34 * k, "#ffe98a", { c2: WHITE, rot: t * 0.12 });
    for (let i = 0; i < 9; i++) { const q = (n - 0.3 - i * 0.045) / 0.26; if (q <= 0 || q >= 1) continue; const a = -PI / 2 + (i - 4) * 0.42, d = h * (0.3 + 1.5 * q), X = x + cos(a) * d * 0.9, Y = y - h * 0.62 + sin(a) * d * 0.3 + q * q * h * 1.5; fx.path((v) => [X - cos(a) * h * 0.3 * v, Y - h * 0.34 * v], 0, 1, C[i % 4], h * 0.035, { a: 0.55 }); fx.prop("star", X, Y, h * 0.17, C[i % 4], { c2: WHITE, rot: t * 0.3 + i }); }
  }],
  DISCHARGE: [34, "thunder", (fx, m, n, t) => {
    const { x, y, h } = m, k = seg(n, 0.1, 0.3) * (1 - seg(n, 0.8, 1)), f = floor(t * 0.7);
    for (let i = 0; i < 9; i++) { if ((i + f) % 3 === 0 || k < 0.05) continue; const a = (i / 9) * TAU + f * 0.7, L = h * (0.75 + 0.35 * sin(i * 5 + f)) * k, jag = [0, 1, 2, 3, 4].map((j) => ((sin(i * 31 + j * 17 + f * 3) * 43758.5) % 1) * h * 0.1); fx.path((v) => { const j = min(3, floor(v * 4)), w = lerp(jag[j], jag[j + 1], v * 4 - j); return [x + cos(a) * (h * 0.36 + L * v) - sin(a) * w, y + sin(a) * (h * 0.36 + L * v) + cos(a) * w]; }, 0, 1, i % 2 ? "#5ae0ff" : "#fff27a", h * 0.12, { core: WHITE }); }
    fx.prop("glow", x, y, h * 1.5 * k, "#9df0ff", { a: 0.35 + 0.2 * (f % 2), rot: t * 0.1, back: true });
  }],
  "SAND TOMB": [44, "rustle", (fx, m, n, t) => {
    const { x, y, h } = m, k = seg(n, 0, 0.25) * (1 - seg(n, 0.8, 1));
    for (let j = 0; j < 6; j++) { const v = j / 5, r = h * (0.36 + 0.26 * v) * k, q = t * (0.5 - v * 0.12) + j * 1.1; if (r > 3) { fx.oval(x, y + h * (0.5 - v * 1.02), r, r * 0.26, q, q + 3.6, j % 2 ? "#e8c27a" : "#c8955a", h * 0.055, 0.95, { back: sin(q + 1.8) < 0 }); } }
    if (k > 0.3) fx.spray(2, (i, u, r) => ({ x: x + (random() - 0.5) * h, y: y + h * 0.45, vx: (random() - 0.5) * 2, vy: -1.4 - r * 1.6, g: 0.18, life: 13, ch: r > 0.5 ? "." : "o", c: r > 0.5 ? "#f0d59a" : "#c8955a", size: h * 0.06 }));
  }],
  "WATER SPOUT": [44, "surf", (fx, m, n, t) => {
    const { x, y, h } = m, up = seg(n, 0.12, 0.34) * (1 - seg(n, 0.78, 0.96)), top = h * 1.15 * up; if (top < 4) return;
    const Y = y - h * 0.44; fx.jet((v) => [x + sin(v * 5 - t * 0.9) * h * 0.02, Y - top * v], 0, 1, (v) => h * (0.17 + 0.05 * sin(v * 9 - t * 1.6)), "#69c2f4");
    for (const s of [-1, 1]) fx.jet((v) => [x + s * h * 0.62 * v, Y - top - sin(v * 2.6) * h * 0.16 + v * v * h * 0.62], 0, 1, (v) => h * (0.13 - 0.07 * v), "#8fd6fa");
    fx.spray(2, (i, u, r) => ({ x, y: Y - top, vx: (random() - 0.5) * 3.4, vy: -r * 1.8, g: 0.26, life: 15, ch: "'", c: r > 0.5 ? "#d8f6ff" : "#69c2f4", size: h * 0.08 }));
  }],
  "MEGA PUNCH": [30, "knock", (fx, m, n, t) => {
    const { x, y, h } = m, k = seg(n, 0, 0.4), hit = cl((n - 0.45) / 0.4), d = m.x < m.W / 2 ? 1 : -1, X = x + d * h * 0.86, Y = y - h * 0.05;
    if (n < 0.45) { fx.prop("glow", x + d * h * 0.3, y + h * 0.1, h * 0.7 * k, "#9dfff0", { rot: t * 0.1, a: 0.8 }); fx.ring(x + d * h * 0.3, y + h * 0.1, h * (0.7 - 0.5 * k), h * (0.7 - 0.5 * k), 8, "+.", "#d8fff8", h * 0.09, t * 0.2); }
    else { fx.prop("burst", X, Y, h * (0.4 + 0.75 * ease(hit * 2)), "#ffd45e", { c2: WHITE, a: 1 - seg(hit, 0.5, 1), rot: 0.2 }); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; fx.path((v) => [X + cos(a) * h * (0.4 + hit * 0.6 + v * 0.16), Y + sin(a) * h * (0.36 + hit * 0.5 + v * 0.14)], 0, 1, WHITE, h * 0.07, { a: 1 - hit }); } }
  }],
  "MUDDY WATER": [44, "splash", (fx, m, n, t) => {
    const { x, y, h } = m, k = seg(n, 0.05, 0.3) * (1 - seg(n, 0.78, 1)), go = h * 1.5 * seg(n, 0.1, 0.8); if (k < 0.04) return;
    // (a wave rolling out each way: low behind, piling up at the front and curling over)
    const pile = (v) => h * k * (0.1 + 0.42 * v ** 2.2 + 0.03 * sin(v * 14 - t * 1.1)), foot = y + h * 0.5;
    for (const s of [-1, 1]) {
      const X = (v) => x + s * (h * 0.1 + go * v); fx.jet((v) => [X(v), foot - pile(v) / 2], 0, 1, pile, "#8a6242"); fx.jet((v) => [X(v), foot - pile(v) * 0.3], 0, 0.94, (v) => pile(v) * 0.5, "#a9825a");
      fx.path((v) => [X(v), foot - pile(v)], 0.1, 1, "#ecd3a4", h * 0.06); fx.path((v) => [X(1) + s * sin(v * PI * 0.9) * h * 0.16 * k, foot - pile(1) + (1 - cos(v * PI * 0.9)) * h * 0.1 * k], 0, 1, "#ecd3a4", h * 0.06);
    }
    fx.spray(2, (i, u, r) => ({ x: x + (random() < 0.5 ? -1 : 1) * (h * 0.2 + go * random()), y: y + h * 0.2, vx: (random() - 0.5) * 2, vy: -1 - r * 1.4, g: 0.2, life: 13, ch: r > 0.5 ? "o" : "'", c: r > 0.5 ? "#8a6242" : "#8fd6fa", size: h * 0.07 }));
  }],
};
