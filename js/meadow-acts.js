// What everyone in the valley does: two more moves each besides the signature ones in js/meadow.js, and
// the things they do together. Every act is a function of how far through it is, p from 0 to 1, with a
// wind-up, the thing itself and a settling down. c.A is who's doing it and c.B who they're with; `at`
// gives a point on them (across, forward; up, in their own heights). `long` is in ticks, 12 a second

const { sin, cos, abs, min, max, PI, random, round, floor, sign } = Math, TAU = PI * 2;
const clamp = (n, a = 0, b = 1) => max(a, min(b, n)), ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const mix = (a, b, k) => a + (b - a) * k;
// (up a little past full size, and back)
const pop = (k) => { if (k <= 0) return 0; if (k >= 1) return 1; const q = k - 1; return 1 + 2.7 * q * q * q + 1.7 * q * q; };
const bounce = (k) => abs(sin(k * PI));

const PINK = "#ff9fc0", ROSE = "#ff7da6", GOLD = "#ffd95e", CREAM = "#fff7dc", LEAF = "#a9ea62", LIME = "#e2ffa6", FERN = "#5fc46a", AQUA = "#7fd8ff", FOAM = "#eafaff", BLUE = "#4fa8ee", MINT = "#a8ffd6", LILAC = "#d3bcff", PLUM = "#a98bff", WHITE = "#ffffff", TAN = "#d8ab74";

export function createActs({ fx, V, G, sfx, splash, dust, wetAt }) {
  const pan = (x) => (x / G.W) * 2 - 1, play = (name, x, arg) => sfx(name, arg, pan(x));
  // (how wide, in pixels)
  const art = (name, x, y, wide, c, o) => fx.prop(name, x, y, wide, c, o);
  const text = (s, x, y, size, c, o) => fx.now({ x, y, art: [s], c, size, ...o });
  const at = ([x, y], f) => f(x, y);
  const along = ([ax, ay], [bx, by], lift = 0, wave = 0, turns = 2) => (k) => [mix(ax, bx, k), mix(ay, by, k) - sin(k * PI) * lift + sin(k * PI * turns) * wave];

  // A balloon over someone's head, with a mark or a small picture in it
  function balloon(A, what, q, o = {}) {
    if (q <= 0 || q >= 1) return;
    const [x, y] = A.top(o.side ?? 0.14, 0.04), k = pop(q * 7) * (q > 0.9 ? (1 - q) * 10 : 1), wide = (what.startsWith("tale") ? 92 : 58) * fx.big * k, high = wide * (what.startsWith("tale") ? 0.92 : 1.23);
    art("\"" + what, x, y - high / 2 - 2, wide, o.c || { "!": "#ff6a5e", "?": "#3f8fe0", "...": "#5a6b80", heart: ROSE }[what] || GOLD, { c2: WHITE });
  }
  const heart = (A, q, n = 1) => { for (let i = 0; i < n; i++) { const k = q * 1.25 - i * 0.12; if (k <= 0 || k >= 1) continue; const [x, y] = A.top((i - (n - 1) / 2) * 0.3); art("heart", x + sin(k * 7 + i) * 5, y - 12 - k * A.h * 0.5, 30 * fx.big * pop(k * 5), i % 2 ? PINK : ROSE, { a: k > 0.7 ? (1 - k) / 0.3 : 1 }); } };
  const zed = (A, q, n = 3) => { for (let i = 0; i < n; i++) { const k = (q * 1.6 + i / n) % 1; const [x, y] = A.top(0.2); text(i % 2 ? "z" : "Z", x + A.d * k * A.w * 0.35 + sin(k * 6) * 6, y - k * A.h * 0.62, 12 + k * 13, i % 2 ? LILAC : WHITE, { a: clamp(min(k * 5, (1 - k) * 3)) }); } };
  // A flash where something hits
  const hit = (x, y, q, s, c = GOLD, o) => { if (q <= 0 || q >= 1) return; art("burst", x, y, s * (0.4 + pop(q * 1.6) * 0.5), c, { a: q < 0.45 ? 1 : (1 - q) / 0.55, rot: q * 0.35, c2: WHITE, ...o }); };
  const chips = (x, y, n, cs, marks, v = 3.2, g = 0.18) => fx.spray(n, (i, k, r) => ({ x, y, vx: cos(k * TAU + r) * v * (0.6 + r * 0.6), vy: sin(k * TAU + r) * v * (0.6 + r * 0.5) - 0.6, g, drag: 0.93, ch: marks[i % marks.length], c: cs[i % cs.length], size: 12 + r * 5, life: 13 + r * 8 }));
  const stars = (A, q) => { if (q <= 0 || q >= 1) return; for (let i = 0; i < 4; i++) { const a = q * 13 + i * TAU / 4, [x, y] = A.top(0); fx.now({ x: x + cos(a) * A.w * 0.4, y: y + sin(a) * A.h * 0.09 + 2, ch: i % 2 ? "*" : "+", c: i % 2 ? GOLD : WHITE, size: 15, back: sin(a) < -0.2 }); } };
  const orb = (x, y, r, c, c2, t) => art("orb", x, y, r * 2.3, c, { c2, rot: t * 0.5 });
  const gather = (c, x, y, R, cs, marks = "+*.", rate = 1.2) => { if (random() < c.dt * rate) { const q = random() * TAU, n = 9; fx.add({ x: x + cos(q) * R, y: y + sin(q) * R * 0.8, vx: -cos(q) * R / n, vy: -sin(q) * R * 0.8 / n, ch: marks[floor(random() * marks.length)], c: cs[floor(random() * cs.length)], size: 14, life: n }); } };
  const beam = (from, to, k, cs, wide, t, wave = 0) => { if (k <= 0) return; const f = along(from, to, 0, wave, 5); fx.path(f, 0, min(1, k), cs[0], 15, { wide, flow: t * 1.6, core: cs[1] }); };

  // ---------- On their own: two for each, by number ----------
  const solo = {
    0: [
      { name: "rain", line: "WOOPER used Rain Dance!", long: 96, run(c) {
        const { A, p, t, dt } = c, up = pop(p * 6) * (p > 0.9 ? (1 - p) * 10 : 1), [x, y] = [A.x, A.y - A.h * 1.72], wide = A.w * 1.45;
        A.pose({ rot: 0.17 * sin(t * 0.52), up: 0.12 * bounce(t * 0.083 * 2), step: t * 1.1, happy: true });
        if (p > 0.12 && p < 0.86) for (let i = 0; i < 15; i++) { const k = (t * 0.085 + i * 0.381) % 1, u = x + (((i * 7) % 15) / 14 - 0.5) * wide * 0.86, v = mix(y + 16, A.y + 6, k); fx.now({ x: u - k * 6, y: v, ch: k > 0.93 ? "\"" : i % 3 ? "|" : "/", c: i % 3 ? AQUA : FOAM, size: i % 2 ? 21 : 27, back: i % 3 === 0 }); if (k > 0.92 && random() < dt * 0.5) fx.add({ x: u, y: A.y + 5, vx: random() * 2 - 1, vy: -1.2, g: 0.25, ch: ".", c: FOAM, size: 20, life: 7 }); }
        art("cloud", x + sin(t * 0.12) * 7, y, wide * up, "#dceaf7", { a: up });
        if (c.every(11)) play("drip", A.x);
      } },
      { name: "yawn", line: "WOOPER used Yawn!", long: 72, run(c) {
        const { A, p, d } = c, wind = ease(p / 0.3), out = c.seg(0.3, 0.85), [mx, my] = A.at(0.2, 0.62);
        A.pose({ rot: -d * 0.2 * wind * (1 - c.seg(0.3, 0.42)) + d * 0.05 * out, sy: 1 + 0.12 * wind * (1 - c.seg(0.3, 0.44)) - 0.1 * out + 0.02 * sin(c.t * 0.4) });
        if (out > 0 && out < 1) { const x = mx + d * A.w * (0.2 + out * 1.1), y = my - out * A.h * 0.42 + sin(out * 9) * 6; art("bubble", x, y, A.w * (0.2 + pop(out * 2.2) * 0.4), PINK, { a: out > 0.92 ? (1 - out) * 12 : 1, c2: WHITE }); if (c.once("y", out > 0.9)) { chips(x, y, 8, [PINK, WHITE], ".'", 2.2); play("pop", x); } }
        if (p > 0.6) zed(A, (p - 0.6) * 1.6, 2);
        if (c.once("s", p > 0.28)) play("bubble", A.x);
      } },
    ],
    1: [
      { name: "synthesis", line: "LEAFEON used Synthesis!", long: 92, run(c) {
        const { A, p, t } = c, up = pop(p * 4) * (p > 0.88 ? (1 - p) * 8.3 : 1), x = A.x - c.d * A.w * 0.15, y = A.y - A.h * 1.72, glow = c.hump(0.2, 0.95);
        A.pose({ sy: 1 + 0.05 * sin(t * 0.32) * glow, swing: 1.1 * sin(t * 0.2), rot: -c.d * 0.05 * glow });
        for (let i = -2; i <= 2; i++) { const s = [x + i * 15, y + A.h * 0.26], e = [A.x + i * A.w * 0.24, A.y - A.h * (0.8 - abs(i) * 0.16)]; if (glow > 0.05) fx.path(along(s, e), 0, clamp(glow * 1.8), GOLD, 11, { flow: t, core: CREAM, a: 0.85 * glow, gap: 0.95 }); }
        art("sun", x, y, A.w * 0.72 * up, GOLD, { rot: 0.14 * sin(t * 0.16), c2: "#ffb648" });
        if (glow > 0.3 && random() < c.dt * 0.8) { const [u, v] = A.at(random() - 0.5, 0.1); fx.add({ x: u, y: v, vy: -A.h * 0.045, sway: random() * 6, ch: "+", c: random() < 0.5 ? LIME : LEAF, size: 16, life: 20 }); }
        if (c.every(20)) play("shiny", A.x);
      } },
      { name: "swords", line: "LEAFEON used Swords Dance!", long: 72, run(c) {
        const { A, p, t, d } = c, spin = ease(p) * TAU * 2.4, open = pop(p * 5), shut = c.seg(0.76, 0.86), R = A.w * 0.95 * open * (1 - shut * 0.85), cy = A.y - A.h * 0.62;
        A.pose({ up: 0.26 * c.hump(0.05, 0.8), sx: cos(c.seg(0.12, 0.76) * TAU * 2), sy: 1 + 0.08 * sin(p * PI) });
        if (p < 0.88) for (let i = 0; i < 6; i++) { const a = spin + i * TAU / 6, z = sin(a); art("sword", A.x + cos(a) * R, cy + z * A.h * 0.2, A.w * (0.135 + z * 0.025), z > 0 ? "#f1ffd0" : "#b4d894", { rot: cos(a) * 0.35, back: z < 0, c2: TAN, a: clamp(p * 8) }); }
        if (p > 0.84) { hit(A.x, cy, c.seg(0.84, 1), A.w * 2.1, LIME, { back: true }); fx.oval(A.x, cy, A.w * (0.4 + c.seg(0.84, 1)), A.h * (0.3 + c.seg(0.84, 1) * 0.7), 0, TAU, LIME, 14, 1 - c.seg(0.86, 1)); }
        if (c.once("s", p > 0.84)) play("shiny", A.x); if (p < 0.8 && c.every(12)) play("rustle", A.x);
      } },
    ],
    2: [
      { name: "flare", line: "SHAYMIN used Seed Flare!", long: 80, run(c) {
        const { A, p, t } = c, x = A.x, y = A.y - A.h * 0.5, q = c.seg(0.44, 1);
        if (p < 0.44) { A.pose({ sy: 1 - 0.18 * ease(p / 0.4), dx: 0.025 * sin(t * 3.4) * p * 2 }); gather(c, x, y, A.w * 1.25, [PINK, LIME, CREAM], "*+@", 2.4); const R = A.w * (1.1 - p * 1.6); fx.oval(x, y, R, R * 0.75, t * 0.3, t * 0.3 + TAU * 0.8, LIME, 13, clamp(p * 3)); return; }
        A.pose({ up: 0.62 * sin(min(1, q * 1.5) * PI), sy: 1 + 0.16 * (1 - q), rot: c.d * 0.12 * sin(q * 9) * (1 - q) });
        for (let j = 0; j < 3; j++) { const k = clamp(q * 1.5 - j * 0.17); if (k > 0 && k < 1) { const R = A.w * (0.3 + ease(k) * 1.9); fx.oval(x, A.y - A.h * 0.32, R, R * 0.52, 0, TAU, [CREAM, PINK, LEAF][j], 15, (1 - k) * 1.3); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + j * 0.4 + k; art("blossom", x + cos(a) * R, A.y - A.h * 0.32 + sin(a) * R * 0.52, (i % 2 ? 24 : 32) * fx.big, i % 2 ? CREAM : ROSE, { c2: GOLD, rot: k * 4 + i, a: clamp((1 - k) * 2) }); } } }
        if (c.once("go", true)) { play("hatch", x); chips(x, y, 22, [PINK, LEAF, CREAM, LIME], "@*,'", 5, 0.1); }
      } },
      { name: "scent", line: "SHAYMIN used Sweet Scent!", long: 88, run(c) {
        const { A, p, t } = c, on = c.hump(0, 1), [hx, hy] = A.at(-0.1, 0.82);
        A.pose({ rot: 0.08 * sin(t * 0.3), sy: 1 + 0.03 * sin(t * 0.6), swing: sin(t * 0.3) });
        for (const s of [-1, 1]) for (let j = 0; j < 2; j++) { const reach = ease(c.seg(0.05, 0.6)), f = (k) => [hx + s * k * A.w * 1.55, hy - A.h * (0.12 + j * 0.34) * k * 1.6 - 6 + sin(k * 9 - t * 0.28 + j * 2) * 11 * (0.3 + k)]; fx.path(f, 0, reach, j ? "#ffc4d8" : PINK, 13, { flow: t * 0.7, core: CREAM, a: (k) => on * (1.1 - k * 0.6) }); for (let i = 0; i < 2; i++) { const k = (t * 0.018 + i * 0.5 + j * 0.25) % 1; if (k < reach) at(f(k), (x, y) => art("blossom", x, y - 3, 27 * fx.big, ROSE, { c2: GOLD, a: on * (1 - k * 0.5) })); } }
        if (c.every(26)) play("drip", A.x);
      } },
    ],
    3: [
      { name: "bell", line: "CELEBI used Heal Bell!", long: 88, run(c) {
        const { A, p, t } = c, up = pop(p * 5) * (p > 0.9 ? (1 - p) * 10 : 1), ring = sin(t * 0.42), x = A.x, y = A.y - A.h * 1.72;
        A.pose({ up: 0.06 * sin(t * 0.21), rot: 0.13 * ring, swing: ring });
        for (let j = 0; j < 3; j++) { const k = (t * 0.045 + j / 3) % 1; if (p > 0.1 && p < 0.92) for (const s of [0, PI]) fx.oval(x, y + 6, A.w * (0.34 + k * 0.95), A.h * (0.2 + k * 0.5), s - 0.55, s + 0.55, j % 2 ? CREAM : MINT, 13, (1 - k) * 1.2); }
        art("bell", x, y, A.w * 0.46 * up, GOLD, { rot: 0.36 * ring, c2: CREAM });
        if (random() < c.dt * 0.65 && p > 0.15) fx.add({ x: x + (random() - 0.5) * A.w * 1.4, y: y + A.h * 0.3, vy: 2.2, sway: random() * 6, ch: "+*"[floor(random() * 2)], c: random() < 0.5 ? MINT : CREAM, size: 15, life: 24 });
        if (c.every(8) && p < 0.85) play("echo", x);
      } },
      { name: "future", line: "CELEBI used Future Sight!", long: 100, run(c) {
        const { A, p, t, d } = c, up = pop(p * 4), q = c.seg(0.6, 1), tx = A.x + d * A.w * 1.7, ty = A.y;
        A.pose({ up: 0.18 * c.hump(0, 0.6), rot: d * 0.1 * q * (1 - q) * 4, sy: 1 + 0.03 * sin(t * 0.5) });
        if (p < 0.64) { const x = A.x, y = A.y - A.h * 0.75, R = A.w * 0.95 * up, a = c.seg(0.56, 0.64); fx.oval(x, y, R, R, 0, TAU, LILAC, 14, 1 - a, { back: true }); for (let i = 0; i < 12; i++) { const z = i / 12 * TAU; fx.now({ x: x + cos(z) * R * 0.82, y: y + sin(z) * R * 0.82, ch: i % 3 ? "." : "+", c: CREAM, size: 15, a: 1 - a, back: true }); } for (const [v, l, col] of [[0.35, 0.68, WHITE], [0.06, 0.45, GOLD]]) { const z = -PI / 2 + t * v; fx.path(along([x, y], [x + cos(z) * R * l, y + sin(z) * R * l]), 0, 1, col, 13, { a: 1 - a, back: true }); } }
        if (p > 0.5 && p < 0.66) fx.oval(tx, ty, A.w * 0.5, A.h * 0.12, 0, TAU, PLUM, 13, c.seg(0.5, 0.56));
        if (q > 0) { const w = A.w * 0.34 * sin(min(1, q * 1.35) * PI), h0 = A.h * 1.9; for (let i = -3; i <= 3; i++) if (w > 5) fx.path(along([tx + i * w / 3, ty - h0], [tx + i * w / 3, ty]), 0, clamp(q * 6), abs(i) < 2 ? WHITE : LILAC, 14, { a: 1 - abs(i) * 0.17, flow: -t * 1.6, core: CREAM }); fx.oval(tx, ty, A.w * (0.35 + q * 0.6), A.h * (0.1 + q * 0.12), 0, TAU, PLUM, 14, 1 - q); }
        if (c.once("b", q > 0.08)) { chips(tx, ty, 14, [LILAC, WHITE, GOLD], "*+.", 3.6); play("shiny", tx); } if (p < 0.55 && c.every(12)) play("cursor", A.x);
      } },
    ],
    4: [
      { name: "solar", room: 2.6, line: "BULBASAUR used Solar Beam!", long: 96, run(c) {
        const { A, p, t, d } = c, charge = c.seg(0.04, 0.46), fire = c.seg(0.5, 0.58), end = c.seg(0.86, 0.95), [bx, by] = A.at(-0.12, 1.02), R = A.w * 0.19;
        A.pose({ rot: -d * (0.05 * charge + 0.13 * fire * (1 - end)), sy: 1 - 0.09 * charge + 0.09 * fire, dx: -d * 0.07 * fire * (1 - end) + 0.012 * sin(t * 3) * fire * (1 - end) });
        if (p < 0.5) { gather(c, bx, by, A.w * 0.85, [GOLD, LIME, WHITE], "*+", 1.6); orb(bx, by, R * pop(charge), GOLD, CREAM, t * 0.5); }
        else if (end < 1) { const to = [bx + d * A.h * 2.35, by - A.h * 0.42]; beam([bx, by], to, fire, [GOLD, WHITE], end > 0 ? 0 : 2, t); orb(bx, by, R * (1 - end * 0.8), LIME, WHITE, t); if (fire >= 1 && end < 0.5) { hit(to[0], to[1], (t * 0.2) % 0.8 + 0.1, A.w * 0.62, CREAM); if (random() < c.dt) chips(to[0], to[1], 2, [GOLD, LIME], "*+", 3); } }
        if (c.once("f", p > 0.5)) play("warp", A.x); if (p < 0.45 && c.every(12)) play("bubble", A.x);
      } },
      { name: "powder", line: "BULBASAUR used Sleep Powder!", long: 84, run(c) {
        const { A, p, t } = c, [bx, by] = A.at(-0.12, 0.98), on = p > 0.16 && p < 0.72;
        A.pose({ rot: 0.1 * sin(t * 1.5) * c.hump(0, 0.75), sy: 1 - 0.07 * c.hump(0, 0.2) + 0.03 * sin(t) * (on ? 1 : 0) });
        if (on && c.every(5)) fx.spray(2, (i, k, r) => ({ x: bx, y: by, vx: (random() - 0.4) * 6, vy: -2.6 - r * 1.4, g: 0.11, drag: 0.955, sway: r * 6, prop: "puff", wide: (20 + r * 16) * fx.big, c: i ? "#efe2ff" : LILAC, life: 36, floor: A.y + 4 }));
        if (on && c.every(3)) fx.spray(3, (i, k, r) => ({ x: bx, y: by, vx: (k - 0.38) * 5.2, vy: -3 - r * 1.3, g: 0.13, drag: 0.955, sway: r * 6, ch: "o*."[i % 3], c: [LILAC, "#efe2ff", MINT][i % 3], size: 11 + r * 7, life: 34, floor: A.y + 6 }));
        if (on) art("puff", bx, by - 5, A.w * (0.3 + 0.06 * sin(t)), LILAC);
        if (p > 0.6) zed({ ...A, top: (u) => [A.x + A.w * 0.75 * A.d + u * 20, A.y - A.h * 0.5] }, p, 2);
        if (on && c.every(12)) play("rustle", A.x);
      } },
    ],
    5: [
      { name: "screen", room: 1.4, line: "CHIKORITA used Light Screen!", long: 88, run(c) {
        const { A, p, t, d } = c, k = pop(c.seg(0.08, 0.3)) * (1 - c.seg(0.9, 1)), [x, y] = A.at(0.92, 0.55), dent = c.hump(0.56, 0.7);
        A.pose({ rot: -d * 0.12 * c.hump(0, 0.24) + d * 0.05 * k - d * 0.1 * dent, swing: -1.2 * c.hump(0, 0.3), up: 0.12 * c.hump(0.06, 0.26) });
        art("pane", x - d * dent * 9, y, A.w * 0.62 * k, dent > 0.1 ? WHITE : GOLD, { sx: 0.72, c2: CREAM, a: 0.96 }); if (k > 0.8) art("pane", x + d * 15 - d * dent * 6, y - 7, A.w * 0.5, "#ffb95e", { sx: 0.72, a: 0.6, back: true });
        const q = c.seg(0.42, 0.6), o = c.seg(0.6, 0.86); if (q > 0 && q < 1) art("star", mix(x + d * A.w * 1.05, x + d * 12, q), y - A.h * 0.4 * (1 - q), 34, AQUA, { rot: t * 0.6, c2: WHITE }); else if (o > 0 && o < 1) art("star", x + d * A.w * 0.9 * o, y - sin(o * 2.4) * A.h * 0.7, 34, AQUA, { rot: -t * 0.6, a: 1 - o, c2: WHITE });
        hit(x + d * 8, y, c.seg(0.59, 0.76), A.w * 0.75, CREAM); if (c.once("h", p > 0.59)) play("bite", x); if (c.once("o", p > 0.1)) play("shiny", x);
      } },
      { name: "magicleaf", room: 2, line: "CHIKORITA used Magical Leaf!", long: 88, run(c) {
        const { A, p, t, d } = c, n = 5, tx = A.x + d * A.h * 1.9, ty = A.y - A.h * 0.85, cy = A.y - A.h * 0.75;
        A.pose({ swing: 1.5 * sin(p * TAU * 2), rot: d * 0.2 * c.hump(0.34, 0.5) - d * 0.08 * c.hump(0, 0.3), up: 0.1 * c.hump(0.34, 0.46) });
        for (let i = 0; i < n; i++) {
          const go = c.seg(0.4 + i * 0.07, 0.6 + i * 0.07), a = t * 0.24 + i * TAU / n, R = A.w * 0.72 * pop(p * 5), sx = A.x + cos(a) * R, sy = cy + sin(a) * R * 0.36; if (go >= 1) continue;
          const f = (k) => [mix(sx, tx, k), mix(sy, ty, k) - sin(k * PI) * A.h * (0.75 - i * 0.36)], [x, y] = f(ease(go)); if (go > 0.06) fx.path(f, max(0, ease(go) - 0.24), ease(go), [LILAC, MINT, GOLD, PINK, AQUA][i], 12, { a: 0.85 });
          art("leaf", x, y, 34, LEAF, { rot: go ? t * 0.8 : a, c2: LIME, back: !go && sin(a) < 0 });
        }
        for (let i = 0; i < n; i++) { hit(tx, ty, c.seg(0.6 + i * 0.07, 0.7 + i * 0.07), A.w * 0.5, [LILAC, MINT, GOLD, PINK, AQUA][i]); if (c.once("h" + i, p > 0.6 + i * 0.07)) { chips(tx, ty, 5, [LEAF, LIME], "\\/,", 3); play("rustle", tx); } }
      } },
    ],
    6: [
      { name: "crunch", room: 1.5, line: "TURTWIG used Crunch!", long: 64, run(c) {
        const { A, p, t, d } = c, x = A.x + d * A.w * 1.05, y = A.y - A.h * 0.52, W = A.w * 0.82, a = c.seg(0.1, 0.24), n1 = c.seg(0.36, 0.42), n2 = c.seg(0.62, 0.68), o = p < 0.36 ? pop(a) : p < 0.5 ? 1 - ease(n1) : p < 0.62 ? ease(c.seg(0.5, 0.58)) : 1 - ease(n2), gap = A.h * (0.13 + 0.38 * o), fade = clamp(a * 2) * (1 - c.seg(0.84, 0.96)), shake = (n1 > 0 && p < 0.46) || (n2 > 0 && p < 0.74) ? sin(t * 3) * 4 : 0;
        A.pose({ dx: d * (-0.1 * c.hump(0.12, 0.36) + 0.3 * (c.hump(0.34, 0.5) + c.hump(0.6, 0.78))), rot: d * 0.14 * (c.hump(0.34, 0.5) + c.hump(0.6, 0.78)), sy: 1 - 0.08 * c.hump(0.12, 0.36) });
        art("jawtop", x + shake, y - gap, W, "#ff9f8a", { a: fade, c2: WHITE }); art("jawlow", x + shake, y + gap, W, "#ff9f8a", { a: fade, c2: WHITE });
        hit(x, y, c.seg(0.41, 0.54), W * 1.25); hit(x, y, c.seg(0.67, 0.86), W * 1.6); for (const [i, v] of [0.41, 0.67].entries()) if (c.once("s" + i, p > v)) { play("bite", x); chips(x, y, 10, [GOLD, WHITE, "#ff9f8a"], "*'+", 4); }
      } },
      { name: "seeds", room: 1.9, line: "TURTWIG used Leech Seed!", long: 104, run(c) {
        const { A, p, t, d } = c; A.pose({ rot: d * 0.16 * (c.hump(0.03, 0.14) + c.hump(0.13, 0.24) + c.hump(0.23, 0.34)), swing: sin(t * 0.3) });
        for (let i = 0; i < 3; i++) {
          const fly = c.seg(0.07 + i * 0.1, 0.23 + i * 0.1), x1 = A.x + d * A.w * (0.85 + i * 0.52), y1 = A.y + (i - 1) * 8, [x0, y0] = A.at(0.1, 0.95); if (wetAt(x1, y1)) continue;
          if (fly > 0 && fly < 1) art("seed", mix(x0, x1, fly), mix(y0, y1, fly) - sin(fly * PI) * A.h * 0.6, 20, TAN, { rot: t * 0.7 });
          const g = c.seg(0.25 + i * 0.1, 0.44 + i * 0.1) * (1 - c.seg(0.9, 1)); if (c.once("l" + i, fly >= 1)) { dust(x1, y1, 34, 4); play("pop", x1); }
          if (g > 0) { art("sprout", x1, y1 - 18 * pop(g), 56 * pop(g), FERN, { rot: 0.1 * sin(t * 0.3 + i), c2: LIME }); if (p > 0.55 && p < 0.92) fx.path(along([x1, y1 - 20], A.at(0.1, 0.9), A.h * 0.35), 0, clamp((p - 0.55) * 8), LEAF, 12, { flow: t * 1.1, core: LIME, a: 0.9 }); }
        }
        if (p > 0.62 && random() < c.dt * 0.5) { const [x, y] = A.at(random() - 0.5, 0.4); fx.add({ x, y, vy: -3, ch: "+", c: LIME, size: 17, life: 16 }); } if (p > 0.6 && c.every(16)) play("drip", A.x);
      } },
    ],
    7: [
      { name: "leafage", room: 1.9, line: "ROWLET used Leafage!", long: 80, run(c) {
        const { A, p, t, d } = c, wrap = c.seg(0.05, 0.55), out = c.seg(0.56, 1), lift = c.hump(0.02, 0.92);
        A.m.fly = max(A.m.fly, min(1, lift * 2)); A.pose({ up: 0.42 * lift, rot: d * (0.22 * c.hump(0.5, 0.72) - 0.1 * wrap * (1 - clamp(out * 4))), effort: 1 });
        for (let i = 0; i < 12; i++) { const h = i / 12, a = t * 0.36 + i * 1.9, R = A.w * (0.5 + h * 0.3) * pop(wrap * 3), x = A.x + cos(a) * R, y = A.y - A.h * (0.1 + h * 1.35), f = clamp(out * 1.5 - h * 0.35); if (f >= 1) continue; const u = x + d * ease(f) * A.h * 2, v = y + sin(f * 7 + i) * 15 * f; art("leaf", u, v, 26 + (i % 3) * 4, i % 3 ? LEAF : LIME, { rot: a + f * 6, c2: i % 2 ? WHITE : FERN, back: !f && sin(a) < 0, a: 1 - f * 0.6 }); }
        if (out > 0 && out < 0.8) for (let i = 0; i < 3; i++) fx.path(along([A.x + d * A.w * 0.4, A.y - A.h * (0.35 + i * 0.36)], [A.x + d * A.h * (1.5 + 0.2 * i), A.y - A.h * (0.3 + i * 0.4)], 0, 6, 3), clamp(out * 1.4 - 0.35), clamp(out * 1.7), WHITE, 11, { a: 0.75 });
        if (c.every(10)) play("rustle", A.x);
      } },
      { name: "feathers", line: "ROWLET used Feather Dance!", long: 92, run(c) {
        const { A, p, t } = c, lift = c.hump(0.02, 0.8); A.m.fly = max(A.m.fly, min(1, lift * 2)); A.pose({ up: 0.5 * lift, sx: cos(c.seg(0.1, 0.72) * TAU * 2), rot: 0.06 * sin(t * 0.5) });
        for (let i = 0; i < 9; i++) { const k = c.seg(0.08 + i * 0.045, 0.62 + i * 0.042); if (k <= 0 || k >= 1) continue; const a = i * 2.4 + k * 6.2, R = A.w * (0.28 + k * 0.72), z = sin(a); art("feather", A.x + cos(a) * R, A.y - A.h * (1.5 - k * 1.45) + z * 9, 30 + z * 4, i % 3 ? CREAM : "#9ee2c4", { rot: 0.6 * cos(a), back: z < -0.1, c2: TAN, a: min(1, (1 - k) * 5) }); }
        if (c.every(13) && p < 0.8) play("rustle", A.x);
      } },
    ],
    8: [
      { name: "moonblast", room: 2, line: "WHIMSICOTT used Moonblast!", long: 100, run(c) {
        const { A, p, t, d } = c, up = ease(c.seg(0, 0.28)), g = c.seg(0.3, 0.54), go = c.seg(0.58, 0.76), mx = A.x, my = A.y - A.h * mix(0.8, 1.75, up), hx = A.x + d * A.w * 0.3, hy = A.y - A.h * 1.05, tx = A.x + d * A.h * 1.95, ty = A.y - A.h * 0.45;
        A.pose({ rot: d * (0.2 * c.hump(0.52, 0.72) - 0.1 * g * (1 - clamp(go * 6))), up: 0.12 * sin(p * PI), sy: 1 + 0.06 * c.hump(0.5, 0.66) });
        if (p < 0.72) { const a = 1 - c.seg(0.6, 0.72); fx.oval(mx, my, A.w * 0.62 * up, A.w * 0.62 * up, 0, TAU, "#ffd3ea", 12, a * 0.7, { back: true }); art("moon", mx, my, A.w * 0.62 * up, "#fff2b8", { back: true, a }); }
        if (g > 0 && p < 0.58) { for (let i = 0; i < 3; i++) fx.path(along([mx + (i - 1) * 16, my], [hx, hy]), 0, 1, PINK, 11, { flow: -t, core: CREAM, a: 0.8, gap: 1 }); orb(hx, hy, A.w * 0.19 * pop(g), PINK, CREAM, t * 0.5); }
        if (go > 0 && go < 1) { const f = along([hx, hy], [tx, ty], A.h * 0.4), [x, y] = f(go); fx.path(f, max(0, go - 0.3), go, PINK, 13, { wide: 1, core: WHITE, a: 0.8 }); orb(x, y, A.w * 0.19, PINK, CREAM, t); }
        const b = c.seg(0.75, 1); hit(tx, ty, b, A.w * 1.35, "#ffc6e2"); if (b > 0) fx.oval(tx, ty, A.w * 0.8 * b, A.w * 0.6 * b, 0, TAU, CREAM, 14, 1 - b); if (c.once("b", b > 0)) { chips(tx, ty, 20, [PINK, CREAM, WHITE], "*+.", 4.4, 0.08); play("evolved", tx); } if (c.once("u", p > 0.05)) play("sonar", A.x);
      } },
      { name: "tailwind", line: "WHIMSICOTT used Tailwind!", long: 80, run(c) {
        const { A, p, t, d } = c, on = c.hump(0, 1); A.pose({ up: 0.2 * on, rot: d * 0.17 * on, dx: d * 0.07 * sin(t * 0.7) * on });
        for (let i = 0; i < 6; i++) { const k = ((t * 0.034 + i * 0.37) % 1) * 1.5, y0 = A.y - A.h * (0.08 + ((i * 5) % 6) * 0.25), x0 = A.x - d * A.h * 1.5, L = A.h * 3, curl = i % 2; const f = (q) => { if (q < 0.72 || !curl) return [x0 + d * L * q, y0 + sin(q * 8 + i) * 7]; const a = (q - 0.72) / 0.28 * TAU * 0.86, r = A.h * 0.13; return [x0 + d * (L * 0.72 + sin(a) * r), y0 + sin(0.72 * 8 + i) * 7 - r + cos(a) * r]; }; fx.path(f, clamp(k - 0.42), clamp(k), i % 3 ? WHITE : MINT, 13, { a: on * 1.2 * (k > 1 ? clamp((1.5 - k) * 2) : 1), back: i % 3 === 1 }); }
        if (random() < c.dt * 0.35) fx.add({ x: A.x - d * A.w * 0.4, y: A.y - A.h * random(), vx: d * A.w * 0.07, vy: -0.4, sway: random() * 6, prop: "puff", wide: 26 * fx.big, c: CREAM, life: 26 }); if (c.every(18)) play("rustle", A.x);
      } },
    ],
    9: [
      { name: "ice", room: 1.7, line: "DRAGONAIR used Ice Beam!", long: 96, run(c) {
        const { A, p, t, d } = c, fire = c.seg(0.2, 0.3), end = c.seg(0.6, 0.68), [mx, my] = A.at(0.34, 0.8), tx = A.x + d * A.h * 1.35, ty = A.y + 5;
        A.pose({ rot: -d * 0.1 * c.hump(0, 0.24) + d * 0.06 * fire * (1 - end), swing: -0.6 * c.hump(0, 0.3) });
        if (p < 0.2) { gather(c, mx, my, A.w * 0.5, [FOAM, AQUA], "*+", 1.6); orb(mx, my, A.w * 0.11 * pop(p * 5), AQUA, WHITE, t); } else if (end < 1) { beam([mx, my], [tx, ty], fire, [AQUA, WHITE], end > 0.1 ? 0 : 1, t, 4); if (fire >= 1 && random() < c.dt * 1.2) fx.add({ x: tx + (random() - 0.5) * 50, y: ty, vx: random() * 2 - 1, vy: -2.4, g: 0.12, ch: "*", c: WHITE, size: 15, life: 15 }); }
        const g = c.seg(0.28, 0.5) * (1 - c.seg(0.9, 1)); for (const [o, s, q] of [[0, 1, 0], [-0.33, 0.62, 0.15], [0.32, 0.72, 0.28]]) { const k = pop(clamp(g * 1.5 - q)); if (k > 0) art("ice", tx + o * A.w * 1.1, ty - A.w * 0.2 * k * s, A.w * 0.56 * s * k, "#bdeeff", { c2: WHITE }); }
        if (g > 0) fx.oval(tx, ty + 3, A.w * 0.8 * g, 9 * g, 0, TAU, FOAM, 12, 0.95); if (c.once("f", p > 0.2)) play("northwind", A.x); if (c.once("m", p > 0.9)) splash(tx, ty, A.w * 0.8, 12);
      } },
      { name: "pulse", room: 2.1, line: "DRAGONAIR used Dragon Pulse!", long: 80, run(c) {
        const { A, p, t, d } = c, ch = c.seg(0, 0.28), [mx, my] = A.at(0.36, 0.8), L = A.h * 2.05; A.pose({ rot: -d * 0.12 * ch * (1 - c.seg(0.28, 0.36)) + d * 0.1 * c.hump(0.28, 0.9), swing: -0.5 * ch });
        if (p < 0.8) { if (p < 0.3) gather(c, mx, my, A.w * 0.55, [PLUM, AQUA, WHITE], "*+.", 1.8); orb(mx, my, A.w * 0.13 * pop(ch) * (1 - c.seg(0.7, 0.8)), PLUM, WHITE, t * 0.7); }
        for (let i = 0; i < 5; i++) { const k = c.seg(0.28 + i * 0.09, 0.64 + i * 0.09); if (k <= 0 || k >= 1) continue; const x = mx + d * L * k, y = my - A.h * 0.12 * k + sin(k * 5) * 4, r = A.h * (0.09 + k * 0.33); fx.oval(x, y, r * 0.42, r, 0, TAU, i % 2 ? AQUA : PLUM, 16, min(1, (1 - k) * 3), { band: 0.75 }); fx.oval(x - d * 9, y, r * 0.26, r * 0.62, 0, TAU, i % 2 ? WHITE : LILAC, 12, min(1, (1 - k) * 3)); if (c.once("p" + i, true)) play("power", mx); }
      } },
    ],
    10: [
      { name: "hurricane", room: 1.6, line: "SWANNA used Hurricane!", long: 104, run(c) {
        const { A, p, t, d } = c, on = min(pop(p * 4), (1 - p) * 6), x = A.x + d * A.w * (1.25 + 0.15 * sin(t * 0.12)), y = A.y + 4, H = A.h * 1.75;
        A.m.fly = max(A.m.fly, c.hump(0, 0.95) * 1.2 > 1 ? 1 : c.hump(0, 0.95) * 1.2); A.pose({ up: 0.14 * c.hump(0, 1), rot: d * 0.07 * sin(t * 0.8), effort: 1 });
        for (let j = 0; j < 11; j++) { const k = j / 10, r = A.w * (0.1 + 0.55 * k ** 1.25) * clamp(on), yy = y - H * k * clamp(on), s = sin(t * 0.3 + k * 5) * 9 * k, q = ((t * 0.9 + k * 4.4) % PI + PI) % PI; if (r < 4) continue; fx.oval(x + s, yy, r, r * 0.23, PI, TAU, "#7fa9cf", 14, 0.55, { band: 2.1, back: true }); fx.oval(x + s, yy, r, r * 0.23, 0, PI, j % 2 ? "#a9cdea" : "#c3def2", 14, 0.8, { band: 2.3 }); fx.oval(x + s, yy, r, r * 0.23, max(0, q - 0.6), min(PI, q + 0.6), WHITE, 14, 1, { band: 0.8 }); }
        for (let i = 0; i < 5; i++) { const q = t * 0.75 + i * 1.3, k = (t * 0.03 + i / 5) % 1; fx.now({ x: x + cos(q) * A.w * (0.18 + k * 0.58), y: y - H * k + sin(q) * 8, ch: "o*'"[i % 3], c: WHITE, size: 15, a: on, back: sin(q) < 0 }); }
        if (c.every(5)) V.ring(x / G.cw, y / G.ch); if (c.every(12)) { splash(x, y, A.w * 0.5, 5); play("splash", x, 4); }
      } },
      { name: "bubbles", room: 2, line: "SWANNA used Bubble Beam!", long: 84, run(c) {
        const { A, p, t, d } = c, [mx, my] = A.at(0.36, 0.86); A.pose({ rot: -d * 0.13 * c.hump(0, 0.2) + d * 0.05 * c.hump(0.18, 0.75), swing: -0.7 * c.hump(0, 0.2) });
        for (let i = 0; i < 13; i++) { const k = c.seg(0.16 + i * 0.034, 0.52 + i * 0.036); if (k <= 0 || k >= 1) continue; const x = mx + d * A.h * 2 * k ** 0.85, y = my + sin(k * 6 + i * 1.7) * 20 * k - A.h * 0.24 * k + (i % 3 - 1) * 14 * k, w = 15 + 25 * pop(k * 1.4) * (0.65 + (i % 4) * 0.14); if (k > 0.93) art("burst", x, y, w * 1.3, FOAM, { a: (1 - k) * 13 }); else art("bubble", x, y, w, i % 3 ? AQUA : LILAC, { c2: WHITE }); }
        if (p < 0.66 && c.every(6)) play("bubble", mx);
      } },
    ],
    11: [
      { name: "whirlwind", line: "BRAVIARY used Whirlwind!", long: 84, run(c) {
        const { A, p, t, d } = c, on = c.hump(0, 1); A.m.lure = [c.from[0], c.from[1], min(1, p * 8)]; A.m.flap = sin(t * 1.7); A.pose({ rot: -d * 0.16 * on, up: 0.06 * sin(t * 1.7) });
        for (let i = 0; i < 4; i++) { const k = c.seg(0.08 + i * 0.13, 0.52 + i * 0.13); if (k <= 0 || k >= 1) continue; const x = A.x + d * A.w * (0.5 + k * 1.5), y = A.y - A.h * 0.35 + A.h * 0.75 * k + (i % 2 ? 14 : -14), R = A.h * (0.14 + k * 0.32); fx.path((q) => { const a = q * TAU * 1.9 - t * 0.55 * d, r = R * (0.15 + q * 0.85); return [x + cos(a * d) * r * 1.25, y + sin(a * d) * r * 0.72]; }, 0, 1, i % 2 ? WHITE : "#cfe6f5", 14, { a: min(1, (1 - k) * 2.4, k * 6) }); }
        if (c.every(16)) play("rustle", A.x);
      } },
      { name: "bravebird", line: "BRAVIARY used Brave Bird!", long: 76, run(c) {
        const { A, p, t } = c, left = G.W > 820 ? 0.5 : 0.1, x0 = c.from[0], y0 = c.from[1], d = x0 < left + 0.24 ? 1 : -1, k = c.seg(0.28, 0.72), w = c.seg(0, 0.28);
        const q = ease(k), x = x0 - d * 0.03 * ease(w) + d * 0.34 * sin(q * PI) * (p < 0.72 ? 1 : 0), y = y0 - 0.07 * ease(w) * (1 - k) + 0.17 * sin(q * PI);
        A.m.lure = [clamp(x, left, 0.92), clamp(y, 0.14, 0.52), 1]; A.m.flap = k > 0 && k < 1 ? 0.75 : sin(t * 1.4); const on = A.m.turn ? 0 : c.hump(0.24, 0.78), f = A.m.dir; A.pose({ rot: f * 0.26 * on, effort: 1 });
        if (on > 0.08) { const [hx, hy] = [A.x + f * A.w * 0.52, A.y - A.h * 0.4]; for (let j = 0; j < 4; j++) for (const s of [-1, 1]) fx.path(along([hx + f * (14 - j * 13), hy], [hx - f * A.w * (0.8 + j * 0.24), hy + s * A.h * (0.2 + j * 0.1)], 0, 5, 2), 0, 1, [WHITE, "#fff1a6", "#ffb14e", "#ff7a48"][j], 15, { a: on * (1.1 - j * 0.12), flow: -t * 1.5, core: CREAM, back: true }); if (random() < c.dt) fx.add({ x: hx - f * A.w * random(), y: hy + (random() - 0.5) * A.h * 0.7, vx: -f * 3, ch: "*+"[floor(random() * 2)], c: GOLD, size: 15, life: 12 }); }
        if (c.once("s", p > 0.28)) sfx("cry", "braviary", pan(A.x));
      } },
    ],
    12: [
      { name: "psychic", line: "NOCTOWL used Psychic!", long: 92, run(c) {
        const { A, p, t } = c, on = c.hump(0, 1), y = A.y - A.h * 0.55; A.pose({ rot: 0.05 * sin(t * 0.4), up: 0.1 * on, effort: 0.3 });
        for (let j = 0; j < 3; j++) { const k = (t * 0.028 + j / 3) % 1, R = A.w * (0.4 + k * 0.85); fx.path((q) => { const a = q * TAU, r = R * (1 + 0.1 * sin(a * 6 + t * 0.6)); return [A.x + cos(a) * r, y + sin(a) * r * 0.86]; }, 0, 1, j % 2 ? PINK : PLUM, 14, { a: on * (1.15 - k), back: true }); }
        for (let i = 0; i < 7; i++) { const a = t * 0.16 + i * TAU / 7, z = sin(a), h = ease(c.seg(0.05, 0.35)) * (1 - ease(c.seg(0.84, 1))); art(i % 2 ? "leaf" : "feather", A.x + cos(a) * A.w * 0.95, A.y + A.h * 0.05 - h * A.h * (0.25 + 0.12 * (i % 3)) - z * A.h * 0.1, 25, i % 2 ? LEAF : LILAC, { rot: a * 1.5, back: z < 0, a: clamp(h * 2), c2: WHITE }); }
        if (c.every(20)) play("echo", A.x);
      } },
      { name: "foresight", line: "NOCTOWL used Foresight!", long: 84, run(c) {
        const { A, p, t } = c, on = min(c.seg(0.05, 0.2), 1 - c.seg(0.86, 0.96)), sweep = sin(c.seg(0.15, 0.8) * TAU), tx = A.x - A.w * (1.15 + sweep * 0.85), ty = A.y + A.h * 1.5, rx = A.w * 0.55;
        A.pose({ rot: 0.05 * sweep, effort: 0.2 });
        for (const s of [-1, 1]) { const e = A.at(0.12 + s * 0.12, 0.72); fx.path(along(e, [tx + s * rx, ty]), 0.06, on, GOLD, 13, { flow: -t, core: CREAM, a: 0.85 }); fx.now({ x: e[0], y: e[1], ch: "O", c: GOLD, size: 17, a: on }); }
        fx.oval(tx, ty, rx * on, A.h * 0.15 * on, 0, TAU, CREAM, 14, on); if (p > 0.24 && p < 0.86) for (let i = 0; i < 5; i++) fx.now({ x: tx + cos(i * 2.4 + t * 0.1) * rx * 0.6, y: ty + sin(i * 2.4) * A.h * 0.07, ch: "+", c: WHITE, size: 12, a: 0.5 + 0.5 * sin(t * 0.7 + i) });
        balloon(A, p < 0.56 ? "?" : "!", p < 0.56 ? c.seg(0.3, 0.56) : c.seg(0.56, 0.95)); if (c.once("h", p > 0.08)) play("hoot", A.x); if (c.once("f", p > 0.57)) play("caught", A.x);
      } },
    ],
  };

  // ---------- Together ----------
  // who: which numbers can be A and B (none given, anyone on land). gap: how far apart they stand, in body widths.
  // with "river" and "sky", B is the one in the water or the air
  const GRASS = [1, 4, 5, 6, 7], duet = [
    { name: "race", gap: 0.95, long: 108, room: 2.4, line: (a, b) => `${a} and ${b} are racing!`, run(c) {
      const { A, B, p, t } = c, d = c.run, n = p < 0.3 ? floor(p * 10) : 3, k = c.seg(0.31, 0.9), mx = (A.x + B.x) / 2, my = min(A.y, B.y) - A.h * 1.35;
      if (p < 0.4) { const q = n < 3 ? (p * 10) % 1 : (p - 0.3) * 10; text(["3", "2", "1", "GO!"][n], mx, my, 34, n < 3 ? GOLD : LIME, { sc: pop(q * 3), a: min(1, (1 - q) * 4) }); if (c.once("n" + n, true)) play(n < 3 ? "pop" : "level", mx); }
      for (const [o, fast, i] of [[A, 1.09, 0], [B, 1, 1]]) {
        const q = clamp(k * fast), out = q < 0.5, x = sin(q * PI) ** 1.15 * A.h * 2.05; o.face(q > 0.5 && q < 1 ? -d : d);
        if (!q || q >= 1) { o.pose({ rot: d * 0.05, sy: q ? 1 + 0.06 * bounce(t * 0.1) : 1 - 0.1 * bounce(p * 10), up: q && !i ? 0.22 * bounce(t * 0.11) : 0 }); continue; }
        o.pose({ dx: d * x / o.h, step: t * 2.3, up: 0.1 * bounce(t * 0.36 + i * 0.3), rot: (out ? 1 : -1) * d * 0.13, effort: 0.6 }); const s = out ? 1 : -1; for (let j = 0; j < 3; j++) fx.now({ x: o.at(0, 0)[0] - s * d * (o.w * 0.55 + j * 15 + (t * 9) % 14), y: o.y - o.h * (0.2 + j * 0.25), ch: "=", c: WHITE, size: 14, a: 0.85 - j * 0.2 }); if (random() < c.dt * 0.8) dust(o.at(-0.3, 0)[0], o.y, o.w * 0.3, 2);
      }
      if (p > 0.86) balloon(A, "star", c.seg(0.86, 1)); if (c.once("w", p > 0.86)) play("caught", A.x);
    } },
    { name: "berry", gap: 1.7, long: 108, line: (a, b) => `${a} shared a berry with ${b}!`, run(c) {
      const { A, B, p, t, d } = c, a = A.at(0.42, 0.08), b = B.at(0.42, 0.08), roll = c.seg(0.2, 0.42), eat = c.seg(0.48, 0.74), back = c.seg(0.48, 0.52);
      A.pose({ rot: d * 0.22 * c.hump(0.13, 0.28), up: 0.16 * bounce(c.seg(0.78, 1) * 2) }); B.pose({ rot: -d * (0.1 * c.hump(0.36, 0.48) + 0.13 * abs(sin(eat * PI * 3))), up: 0.16 * bounce(c.seg(0.78, 1) * 2 + 0.3) * (p > 0.78 ? 1 : 0), sy: 1 - 0.06 * abs(sin(eat * PI * 3)) });
      const y = (k) => mix(a[1], b[1], k) - abs(sin(k * PI * 2.5)) * A.h * 0.2 * (1 - k), w = A.w * 0.27; if (eat < 0.66) { art(eat > 0.33 ? "half" : "berry", mix(a[0], b[0], ease(roll)), y(roll) - w * 0.3, w * pop(p * 8) * (eat > 0.33 ? 0.72 : 1), "#5c9dff", { rot: d * roll * TAU * 1.5, c2: LEAF }); }
      if (eat > 0 && eat < 0.95) for (let i = 0; i < 3; i++) { const q = eat * 3 - i; if (q > 0.35 && q < 1.2) text("nom", b[0] - d * (i - 1) * 22, b[1] - B.h * 0.2 - (q - 0.35) * 34 - (i % 2) * 12, 14, CREAM, { a: (1.2 - q) * 2.4 }); if (c.once("n" + i, eat > (i + 0.4) / 3)) { play("bite", B.x); chips(b[0], b[1] - 8, 5, ["#5c9dff", "#bcd6ff"], ".,'", 2); } }
      if (p > 0.76) { heart(A, c.seg(0.76, 1)); heart(B, c.seg(0.78, 1), 2); } if (c.once("r", p > 0.2)) play("pop", A.x); if (c.once("h", p > 0.78)) play("hatch", B.x);
    } },
    { name: "nap", gap: 1.12, long: 150, line: (a, b) => `${a} and ${b} dozed off together.`, run(c) {
      const { A, B, p, t, d } = c, wake = c.seg(0.84, 0.88);
      for (const [o, s, i] of [[A, d, 0], [B, -d, 1]]) { const down = ease(c.seg(0.1 + i * 0.12, 0.26 + i * 0.12)) * (1 - wake), stretch = c.hump(0.02 + i * 0.12, 0.14 + i * 0.12); o.pose({ sy: 1 + 0.13 * stretch - 0.17 * down + 0.03 * sin(t * 0.22 + i) * down, rot: s * (0.13 * down - 0.14 * stretch), up: 0.36 * c.hump(0.85, 0.95), sleep: down > 0.5 }); }
      if (p > 0.24 && p < 0.84) zed(A, (p - 0.24) * 1.5); if (p > 0.36 && p < 0.84) zed(B, (p - 0.36) * 1.5 + 0.4, 2);
      const b = c.seg(0.5, 0.83); if (b > 0 && p < 0.84) { const [x, y] = B.at(0.34, 0.5), r = B.w * (0.12 + 0.17 * b + 0.045 * sin(t * 0.25)); art("bubble", x - d * r * 0.5, y, r * 2, AQUA, { c2: WHITE }); }
      if (c.once("pop", p > 0.84)) { const [x, y] = B.at(0.4, 0.5); play("pop", x); chips(x, y, 12, [AQUA, FOAM], ".'o", 3); } if (p > 0.85) { balloon(A, "!", c.seg(0.85, 1)); balloon(B, "!", c.seg(0.86, 1)); }
    } },
    { name: "dance", gap: 1.35, long: 132, line: (a, b) => `${a} and ${b} started dancing!`, run(c) {
      const { A, B, p, t, d } = c, beat = t * PI / 6, spin = c.seg(0.46, 0.62), end = c.hump(0.86, 0.99);
      for (const [o, s, i] of [[A, d, 0], [B, -d, 1]]) { const f = p < 0.46 || p > 0.62; o.pose({ dx: s * 0.13 * sin(beat / 2) * (f ? 1 : 0), up: 0.17 * abs(sin(beat / 2 + (i && p < 0.46 ? PI / 2 : 0))) + 0.6 * end + 0.14 * sin(spin * PI), rot: 0.15 * sin(beat / 2 + (p > 0.62 ? 0 : i * PI)) * (f ? 1 : 0), sx: spin > 0 && spin < 1 ? cos(spin * TAU * 2) : 1, step: beat, swing: sin(beat) }); }
      if (p > 0.05 && p < 0.88 && c.every(9)) { const o = c.n++ % 2 ? A : B, [x, y] = o.top((random() - 0.5) * 0.5); fx.add({ x, y: y - 8, vx: (random() - 0.5) * 1.2, vy: -A.h * 0.03, sway: random() * 6, prop: c.n % 3 ? "note" : "notes", wide: (c.n % 3 ? 21 : 34) * fx.big, c: [GOLD, PINK, AQUA, LIME][c.n % 4], size: 15, life: 24, grow: 1 }); play("cursor", x); if (c.n % 2) play("drip", x); }
      if (p > 0.9) hit((A.x + B.x) / 2, A.y - A.h * 1.35, c.seg(0.9, 1), A.w * 1.4); if (c.once("e", p > 0.9)) play("caught", A.x);
    } },
    { name: "rally", gap: 1.9, long: 124, line: (a, b) => `${a} and ${b} are playing leaf volley!`, run(c) {
      const { A, B, p, t, d } = c, n = 6, q = clamp(p / 0.86) * n, i = min(n - 1, floor(q)), k = min(1, q - i), a = A.at(0.25, 0.98), b = B.at(0.25, 0.98), from = i % 2 ? b : a, to = i % 2 ? a : b, last = p > 0.86;
      for (const [o, s, me] of [[A, d, 0], [B, -d, 1]]) { const mine = i % 2 !== me ? c.hit(k, 0.78, 1) : c.hit(k, -0.2, 0.24); o.pose({ up: 0.32 * mine, rot: s * 0.2 * mine, step: null, swing: mine }); if (last && me) o.pose({ rot: 0.08 * sin(t * 1.4), sy: 1 - 0.06 }); }
      if (!last) { const f = along([from[0], from[1] - 10], [to[0], to[1] - 10], A.h * (0.8 - (i % 3) * 0.18)), [x, y] = f(k); fx.path(f, max(0, k - 0.2), k, LIME, 10, { a: 0.6, gap: 1.1 }); art("leaf", x, y, 42, LEAF, { rot: t * 0.5 * (i % 2 ? -1 : 1), c2: WHITE }); if (i) hit(from[0], from[1] - 10, k * 4, A.w * 0.42, CREAM); if (c.once("h" + i, true)) play("pop", from[0]); }
      else { const [x, y] = A.top(0); art("leaf", x, y - 7, 42, LEAF, { rot: 0.15 * sin(t), c2: WHITE }); balloon(B, "!", c.seg(0.86, 1)); if (c.once("z", true)) play("rustle", x); }
    } },
    { name: "bump", gap: 1.7, long: 84, line: (a, b) => `${a} and ${b} are play fighting!`, run(c) {
      const { A, B, p, t, d } = c, wind = ease(c.seg(0.05, 0.28)), go = c.seg(0.3, 0.42), off = c.seg(0.42, 0.66), D = abs(A.x - B.x) / 2, mx = (A.x + B.x) / 2, my = A.y - A.h * 0.5;
      for (const [o, s] of [[A, d], [B, -d]]) { const near = (D - o.w * 0.46) / o.h, dx = p < 0.3 ? -0.24 * wind : p < 0.42 ? mix(-0.24, near, go * go) : mix(near, 0, ease(off)); o.pose({ dx: s * dx, up: p < 0.42 ? 0.06 * bounce(go * 2) : 0.46 * sin(off * PI), rot: s * (p < 0.3 ? 0.13 * wind : p < 0.42 ? 0.22 : -0.34 * sin(off * PI)), sy: 1 - 0.1 * wind * (p < 0.3 ? 1 : 0) - 0.12 * c.hump(0.66, 0.74), step: p < 0.44 ? t * 2 : null }); if (p < 0.3 && c.every(6)) dust(o.at(-0.35, 0)[0], o.y, o.w * 0.4, 4); if (p > 0.66) stars(o, c.seg(0.66, 0.92)); }
      hit(mx, my, c.seg(0.41, 0.62), A.w * 1.5); if (c.once("b", p > 0.41)) { play("knock", mx); chips(mx, my, 16, [GOLD, WHITE, "#ffb14e"], "*+'", 4.8); }
    } },
    { name: "highfive", gap: 1.3, long: 76, line: (a, b) => `${a} and ${b} jumped for a high five!`, run(c) {
      const { A, B, p, t, d } = c, crouch = c.hump(0.06, 0.3), j = c.seg(0.3, 0.7), D = abs(A.x - B.x) / 2, mx = (A.x + B.x) / 2, my = A.y - A.h * 1.5;
      for (const [o, s] of [[A, d], [B, -d]]) o.pose({ up: 0.95 * sin(j * PI), dx: s * sin(j * PI) * max(0, D - o.w * 0.47) / o.h, rot: s * 0.2 * sin(j * PI), sy: 1 - 0.18 * crouch + 0.1 * sin(j * PI) - 0.14 * c.hump(0.7, 0.8) });
      hit(mx, my, c.seg(0.49, 0.74), A.w * 1.7); if (c.once("h", p > 0.49)) { play("shiny", mx); chips(mx, my, 18, [GOLD, PINK, AQUA, LIME], "*+", 4.6); } if (c.once("l", p > 0.7)) { dust(A.x, A.y, A.w * 0.6, 7); dust(B.x, B.y, B.w * 0.6, 7); play("rustle", mx); } if (p > 0.76) { heart(A, c.seg(0.76, 1)); heart(B, c.seg(0.76, 1)); }
    } },
    { name: "gift", gap: 1.45, long: 112, line: (a, b) => `${a} picked a flower for ${b}!`, run(c) {
      const { A, B, p, t, d } = c, grow = c.seg(0.06, 0.3), go = c.seg(0.38, 0.6), g = A.at(0.55, 0), top = B.top(0), w = A.w * 0.4;
      A.pose({ rot: d * 0.2 * (c.hump(0.02, 0.26) + c.hump(0.32, 0.48)), sy: 1 - 0.05 * c.hump(0.02, 0.26), up: 0.1 * c.hump(0.36, 0.48) }); B.pose({ rot: p > 0.6 ? 0.1 * sin(t * 0.42) : -d * 0.05 * c.hump(0.3, 0.6), up: p > 0.62 ? 0.18 * bounce(c.seg(0.62, 0.86) * 3) : 0 });
      const [x, y] = along([g[0], g[1] - w * 0.55], [top[0], top[1] - w * 0.34], A.h * 0.45)(ease(go)); art("flower", x, y, w * pop(grow) * (1 - c.seg(0.96, 1)), PINK, { rot: d * sin(go * PI) * 0.7, c2: go > 0 && go < 1 ? GOLD : LEAF });
      if (grow > 0 && grow < 1 && random() < c.dt) fx.add({ x: g[0] + (random() - 0.5) * 34, y: g[1], vy: -1.6, g: 0.14, ch: ",", c: TAN, size: 13, life: 10 }); if (p > 0.62) heart(B, c.seg(0.62, 0.92), 3); if (p > 0.72) heart(A, c.seg(0.72, 1)); if (c.once("u", p > 0.08)) play("rustle", g[0]); if (c.once("t", p > 0.6)) play("hatch", B.x);
    } },
    { name: "sneeze", gap: 1.35, long: 104, room: 1.1, line: (a, b) => `${a} sneezed, and ${b} went flying!`, run(c) {
      const { A, B, p, t, d } = c, build = c.seg(0.1, 0.42), n = A.at(0.42, 0.55), go = c.seg(0.45, 0.68), ro = c.seg(0.46, 0.72);
      A.pose({ sy: 1 + 0.17 * build * (p < 0.45 ? 1 : 0) + (p < 0.45 ? 0.05 * sin(build * PI * 4) : 0), rot: p < 0.45 ? -d * 0.22 * build : d * 0.34 * (1 - c.seg(0.45, 0.62)), dx: p > 0.45 ? -d * 0.1 * c.hump(0.45, 0.62) : 0 });
      if (p < 0.3) for (let i = 0; i < 4; i++) fx.now({ x: n[0] + d * 9 + sin(t * 0.8 + i * 2) * 13, y: n[1] + cos(t * 0.7 + i * 1.7) * 10, ch: ".*"[i % 2], c: GOLD, size: 14 });
      for (const [i, s, a, b] of [[0, "ah...", 0.12, 0.27], [1, "AH...", 0.27, 0.43]]) { const q = c.seg(a, b); if (q > 0 && q < 1) { const [x, y] = A.top(0.1); text(s, x, y - 20, 17 + i * 5, WHITE, { sc: pop(q * 4) }); } }
      if (go > 0 && go < 1) { text("CHOO!", n[0] + d * A.w * 0.55, A.y - A.h * 1.28, 29, GOLD, { sc: pop(go * 5), a: min(1, (1 - go) * 4), rot: -d * 0.08 }); for (let i = -2; i <= 2; i++) fx.path(along(n, [n[0] + d * A.w * 1.7, n[1] + i * A.h * 0.24]), clamp(go * 1.5 - 0.35), clamp(go * 2.4), i % 2 ? FOAM : WHITE, 15, { a: 1 - go }); }
      B.pose({ dx: d * 0.75 * (ease(ro) - ease(c.seg(0.86, 1))), roll: ro > 0 && ro < 1, rot: ro > 0 && ro < 1 ? d * ro * TAU : 0, up: 0.3 * sin(ro * PI), step: p > 0.86 ? t * 1.6 : null }); stars(B, c.seg(0.72, 0.88)); if (p > 0.72) balloon(A, "...", c.seg(0.72, 0.98)); if (c.once("c", p > 0.45)) { play("splash", n[0], 12); play("pop", n[0]); }
    } },
    { name: "mimic", gap: 1.5, long: 140, line: (a, b) => `${b} is copying ${a}!`, run(c) {
      const { A, B, p, t, d } = c, moves = [(q) => ({ up: 0.5 * sin(q * PI), sy: 1 + 0.08 * sin(q * PI) }), (q) => ({ sx: cos(q * TAU), up: 0.08 * sin(q * PI) }), (q) => ({ rot: 0.34 * sin(q * TAU), sy: 0.97 }), (q) => ({ sy: 1 - 0.24 * sin(q * PI) + 0.1 * sin(q * TAU) })];
      const q = clamp(p / 0.82) * 8, i = min(7, floor(q)), k = q - i, m = moves[i >> 1](ease(k)); (i % 2 ? B : A).pose(m); (i % 2 ? A : B).pose({ rot: 0.02 * sin(t * 0.4) });
      if (p < 0.82) { const o = i % 2 ? B : A; if (k > 0.1 && k < 0.8) for (const s of [-1, 1]) for (let j = 0; j < 2; j++) fx.now({ x: o.x + s * o.w * (0.62 + j * 0.1), y: o.y - o.h * (0.42 + j * 0.24), ch: s > 0 ? ")" : "(", c: i % 2 ? PINK : AQUA, size: 18, a: sin(k * PI) }); if (c.once("m" + i, true)) play(i % 2 ? "drip" : "pop", o.x); }
      else { const e = c.seg(0.82, 1); A.pose({ up: 0.4 * bounce(e * 2), sx: 1 }); B.pose({ up: 0.4 * bounce(e * 2), sx: 1 }); balloon(A, "!", e); balloon(B, "heart", e); if (c.once("e", true)) play("caught", A.x); }
    } },
    { name: "stare", gap: 1.55, long: 116, line: (a, b) => `${a} and ${b} are having a staring contest!`, run(c) {
      const { A, B, p, t, d } = c, on = ease(c.seg(0.02, 0.16)) * (1 - c.seg(0.76, 0.82)), a = A.at(0.42, 0.66), b = B.at(0.42, 0.66), shake = p > 0.4 && p < 0.76;
      A.pose({ dx: d * 0.09 * on, rot: d * 0.12 * on, up: p > 0.82 ? 0.24 * bounce(c.seg(0.82, 1) * 3) : 0 }); B.pose({ dx: -d * 0.09 * on + (shake ? 0.016 * sin(t * 3.2) : 0), rot: -d * 0.12 * on + d * 0.18 * c.hump(0.76, 0.96), sy: 1 - 0.08 * c.seg(0.78, 0.84) });
      if (on > 0.8) fx.path((k) => [mix(a[0], b[0], k), mix(a[1], b[1], k) + sin(k * 9 - t * 0.9) * (3 + 4 * p)], 0, 1, GOLD, 13, { flow: t * 1.6, core: WHITE }); if (on > 0.8) art("burst", (a[0] + b[0]) / 2, a[1], A.w * (0.36 + 0.06 * sin(t * 1.3)), GOLD, { rot: t * 0.1 });
      if (shake) for (let i = 0; i < 2; i++) { const k = (t * 0.05 + i / 2) % 1, [x, y] = B.top(-0.3 + i * 0.5); fx.now({ x, y: y + 4 + k * B.h * 0.3, ch: ",", c: AQUA, size: 18, a: 1 - k }); } if (p > 0.77) { balloon(B, "...", c.seg(0.77, 1)); balloon(A, "star", c.seg(0.8, 1)); } if (c.once("w", p > 0.78)) play("caught", A.x); if (on > 0.8 && c.every(14)) play("cursor", A.x);
    } },
    { name: "story", gap: 1.5, long: 156, line: (a, b) => `${a} is telling ${b} a story.`, run(c) {
      const { A, B, p, t, d } = c, q = clamp(p / 0.72) * 3, i = min(2, floor(q)), k = q - i;
      A.pose({ rot: d * 0.09 * sin(t * 0.55), up: 0.05 * abs(sin(t * 0.5)) }); B.pose({ rot: -d * 0.07 * sin(t * 0.2), sy: 1 + 0.02 * sin(t * 0.3), up: p > 0.76 ? 0.24 * bounce(c.seg(0.76, 1) * 3) : 0 });
      if (p < 0.72) { balloon(A, "tale" + i, k, { side: 0.05 }); if (c.once("t" + i, true)) play("bubble", A.x); } if (p > 0.3 && p < 0.5) balloon(B, "?", c.seg(0.3, 0.5)); if (p > 0.56 && p < 0.74) balloon(B, "!", c.seg(0.56, 0.74)); if (p > 0.76) { heart(B, c.seg(0.76, 1), 3); heart(A, c.seg(0.82, 1)); } if (c.once("e", p > 0.76)) play("hatch", B.x);
    } },
    { name: "hide", gap: 1.6, long: 140, line: (a, b) => `${a} is hiding from ${b}!`, run(c) {
      const { A, B, p, t, d } = c, grow = pop(c.seg(0, 0.12)) * (1 - c.seg(0.94, 1)), duck = ease(c.seg(0.12, 0.2)) * (1 - ease(c.seg(0.7, 0.75))), peek = c.hump(0.36, 0.5), up = c.hump(0.7, 0.86);
      A.pose({ sink: 0.62 * (duck - 0.32 * peek * duck), up: 0.5 * up, happy: up > 0 }); const look = p > 0.22 && p < 0.7 ? sin((p - 0.22) * 19) : 0; if (p > 0.24 && p < 0.68) B.face(look > 0 ? 1 : -1); else B.face(-d);
      B.pose({ rot: -d * 0.02 + 0.03 * look, up: 0.4 * c.hump(0.73, 0.84), dx: d * 0.22 * c.hump(0.73, 0.92), step: look ? t * 0.7 : null });
      for (const [o, s] of [[-0.33, 0.9], [0.3, 1], [0, 1.08]]) art("tuft", A.x + o * A.w, A.y + 5 - A.w * 0.17 * s * grow, A.w * 0.6 * s * grow, s === 1 ? LEAF : FERN, { rot: 0.05 * sin(t * 0.5 + o * 9) + (duck && random() < 0.05 ? 0.06 : 0), c2: LIME });
      if (p > 0.26 && p < 0.68) balloon(B, "?", c.seg(0.26, 0.68)); if (p > 0.72) { balloon(B, "!", c.seg(0.73, 0.95)); text("boo!", A.top(0)[0] + d * 6, A.top(0)[1] - 18, 22, CREAM, { sc: pop(c.seg(0.71, 0.78)), a: 1 - c.seg(0.88, 0.96) }); } if (c.once("b", p > 0.71)) { play("rustle", A.x); play("pop", A.x); chips(A.x, A.y - A.h * 0.4, 12, [LEAF, LIME], "/\\,'", 3.8); } if (c.once("r", p > 0.13)) play("rustle", A.x);
    } },
    { name: "wish", gap: 1.2, long: 124, line: (a, b, night) => (night ? `${a} and ${b} saw a shooting star!` : `${a} and ${b} found a cloud shaped like a heart!`), run(c) {
      const { A, B, p, t, d } = c, look = ease(c.seg(0.05, 0.2)) * (1 - ease(c.seg(0.86, 1))), mx = (A.x + B.x) / 2, y0 = A.y - A.h * 2.2; A.pose({ rot: -d * 0.12 * look, sy: 1 + 0.05 * look }); B.pose({ rot: d * 0.12 * look, sy: 1 + 0.05 * look });
      if (c.night) { const k = c.seg(0.18, 0.5), f = along([mx - A.h * 1.9, y0 - A.h * 0.25], [mx + A.h * 1.9, y0 + A.h * 0.45], A.h * 0.3); if (k > 0 && k < 1) { fx.path(f, max(0, k - 0.36), k, "#ffe9a0", 15, { band: 1.5, flow: t, core: WHITE, a: (q) => clamp(1 - (k - q) * 2.8) }); at(f(k), (x, y) => { art("star", x, y, 50, WHITE, { rot: t * 0.5, c2: GOLD }); if (random() < c.dt * 1.5) fx.add({ x, y, vx: random() - 0.5, vy: 0.8, ch: "+.*"[floor(random() * 3)], c: GOLD, size: 14, life: 20 }); }); } }
      else { const k = pop(c.seg(0.1, 0.34)), x = mx + A.h * 0.24 * (p - 0.5); art("heartcloud", x, y0 + A.h * 0.12, A.w * 1.7 * k, WHITE, { a: min(1, (1 - p) * 9) }); }
      if (p > 0.52) { heart(A, c.seg(0.52, 0.8)); heart(B, c.seg(0.58, 0.86)); } if (c.once("s", p > 0.18)) play("shiny", mx); if (c.once("h", p > 0.54)) play("hatch", mx);
    } },
    { name: "blowbubble", a: [0], gap: 1.75, long: 112, line: (a, b) => `${a} blew ${b} a bubble!`, run(c) {
      const { A, B, p, t, d } = c, blow = c.seg(0.08, 0.4), go = c.seg(0.42, 0.68), m = A.at(0.24, 0.62), R = A.h * 0.29 * pop(blow) * (1 + 0.03 * sin(t)), n = B.at(0.5, 0.66), x = mix(m[0] + d * R, n[0] - d * R * 0.55, ease(go)), y = mix(m[1], n[1], go) - sin(go * PI) * A.h * 0.32;
      A.pose({ rot: d * 0.1 * blow * (1 - go), sy: 1 + 0.05 * sin(t * 0.8) * (p < 0.4 ? 1 : 0), happy: p > 0.7, up: p > 0.74 ? 0.2 * bounce(c.seg(0.74, 1) * 3) : 0 }); B.pose({ rot: -d * 0.24 * c.hump(0.62, 0.74) + (p > 0.72 ? 0.08 * sin(t * 1.5) * (1 - c.seg(0.72, 1)) : 0), dx: d * 0.1 * c.hump(0.7, 0.8), up: 0.16 * c.hump(0.7, 0.8) });
      if (p < 0.69 && R > 4) art("bubble", x, y, R * 2.1, AQUA, { sx: 1 + 0.07 * sin(t * 0.9) }); const b = c.seg(0.69, 0.84); if (b > 0 && b < 1) { for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; fx.now({ x: x + cos(a) * R * (1 + b * 0.9), y: y + sin(a) * R * (1 + b * 0.9), ch: "-\\|/"[round(a / TAU * 8) % 4], c: FOAM, size: 16, a: 1 - b }); } text("pop!", x, y - R * 1.7, 20, WHITE, { sc: pop(b * 4), a: min(1, (1 - b) * 3) }); }
      if (c.once("p", p > 0.69)) { play("pop", x); chips(x, y, 12, [AQUA, FOAM, PINK], "o.'", 3.4); } if (p < 0.4 && c.every(8)) play("bubble", A.x); if (p > 0.76) heart(B, c.seg(0.76, 1), 2);
    } },
    { name: "watering", a: [0], b: [2, 4, 5, 6, 1, 7], gap: 1.7, long: 124, line: (a, b) => `${a} watered ${b}, and it bloomed!`, run(c) {
      const { A, B, p, t, d } = c, on = c.seg(0.08, 0.18), off = c.seg(0.5, 0.6), m = A.at(0.24, 0.62), top = B.top(0), f = along(m, [top[0], top[1] + 4], A.h * 0.62);
      A.pose({ rot: -d * 0.14 * on * (1 - off), sy: 1 + 0.02 * sin(t * 1.4), happy: p > 0.6, up: p > 0.72 ? 0.2 * bounce(c.seg(0.72, 1) * 3) : 0 }); B.pose({ sy: 1 - 0.05 * on * (1 - off) + 0.12 * c.hump(0.56, 0.7), rot: 0.05 * sin(t * 0.8) * on * (1 - off), up: 0.26 * bounce(c.seg(0.66, 0.96) * 2) });
      if (on > 0 && off < 1) { fx.path(f, off, on, BLUE, 14, { wide: 1, flow: t * 1.7, core: FOAM }); if (on >= 1 && random() < c.dt * 2) fx.add({ x: top[0], y: top[1], vx: (random() - 0.5) * 5, vy: -1.6, g: 0.3, ch: "o.'"[floor(random() * 3)], c: FOAM, size: 13, life: 15 }); }
      const g = c.seg(0.24, 0.66) * (1 - c.seg(0.95, 1)); if (g > 0) { const k = g < 0.4 ? 0 : g < 0.72 ? 1 : 2, w = [0.26, 0.2, 0.72][k] * B.w; art(["sprout", "bud", "bloom"][k], top[0], top[1] - w * [0.32, 0.8, 0.28][k], w * pop([g / 0.3, (g - 0.4) / 0.2, (g - 0.72) / 0.2][k]), [LEAF, LIME, PINK][k], { c2: GOLD, rot: 0.06 * sin(t * 0.4) }); }
      if (c.once("b", p > 0.54)) { play("hatch", B.x); chips(top[0], top[1] - 12, 16, [PINK, GOLD, LIME], "*+@", 3.8, 0.08); } if (p < 0.5 && c.every(9)) play("bubble", A.x); if (p > 0.7) heart(B, c.seg(0.7, 1), 2);
    } },
    { name: "vineswing", a: [4], gap: 1.6, long: 136, line: (a, b) => `${a} gave ${b} a ride on its vines!`, run(c) {
      const { A, B, p, t, d } = c, out = ease(c.seg(0.04, 0.18)) * (1 - ease(c.seg(0.9, 1))), lift = ease(c.seg(0.2, 0.32)) * (1 - ease(c.seg(0.76, 0.88))), sw = sin(c.seg(0.32, 0.76) * TAU * 2) * lift, from = A.at(-0.02, 0.72);
      A.pose({ rot: -d * 0.08 * lift + d * 0.05 * sw, sy: 1 - 0.05 * lift }); B.pose({ up: lift * (0.72 - 0.16 * cos(c.seg(0.32, 0.76) * TAU * 4)), dx: d * 0.36 * sw, rot: d * 0.26 * sw, happy: true });
      for (const s of [-0.26, 0.26]) { const e = B.at(s, 0.06), f = (k) => { const q = 1 - k; return [q * q * from[0] + 2 * q * k * mix(from[0], e[0], 0.45) + k * k * e[0], q * q * from[1] + 2 * q * k * (min(from[1], e[1]) - A.h * (0.5 + s)) + k * k * (e[1] + 4)]; }; fx.path(f, 0, out, FERN, 12, { core: LIME, band: 1.7 }); if (out > 0.95 && lift > 0.05) fx.oval(e[0], e[1] + 3, B.w * 0.12, 6, 0, TAU, LEAF, 12, 1); }
      if (lift > 0.8 && c.every(12)) { play("drip", B.x); const [x, y] = B.top(0); fx.add({ x, y, vy: -1.6, sway: 2, prop: "note", wide: 20 * fx.big, c: GOLD, life: 20 }); } if (p > 0.84) heart(B, c.seg(0.84, 1), 2); if (c.once("v", true)) play("rustle", A.x);
    } },
    { name: "leafduel", a: GRASS, b: GRASS, gap: 2, long: 108, line: (a, b) => `${a} and ${b} traded Razor Leaf!`, run(c) {
      const { A, B, p, t, d } = c, mx = (A.x + B.x) / 2, my = A.y - A.h * 0.62, n = 3; let kick = 0;
      for (let i = 0; i < n; i++) { const s = 0.06 + i * 0.25, k = c.seg(s, s + 0.15), q = c.seg(s + 0.15, s + 0.27), w = c.hump(s - 0.04, s + 0.08), y = my + (i - 1) * A.h * 0.2; kick += w - 0.6 * c.hump(s + 0.15, s + 0.24); if (k > 0 && k < 1) for (const [o, z] of [[A, d], [B, -d]]) { const x = mix(o.x + z * o.w * 0.4, mx - z * 14, k), r = A.h * (0.26 + i * 0.05); fx.arc(x - z * r * 0.6, y, r, (z > 0 ? 0 : PI) - 1.1, (z > 0 ? 0 : PI) + 1.1, o === A ? LIME : "#9ff0c0", 16, 5, 1); fx.path(along([o.x + z * o.w * 0.3, y], [x - z * 14, y]), max(0, k - 0.5), 1, WHITE, 10, { a: 0.5 }); } hit(mx, y, q, A.w * (1 + i * 0.3), i === 2 ? GOLD : CREAM); if (c.once("h" + i, q > 0)) { play(i === 2 ? "shiny" : "bite", mx); chips(mx, y, 10 + i * 5, [LEAF, LIME, "#9ff0c0"], "/\\,'", 4.2); } if (c.once("s" + i, k > 0)) play("rustle", mx); }
      A.pose({ rot: d * 0.2 * kick, dx: d * 0.09 * kick, up: 0.05 * abs(kick) }); B.pose({ rot: -d * 0.2 * kick, dx: -d * 0.09 * kick, up: 0.05 * abs(kick) }); if (p > 0.84) { A.pose({ rot: d * 0.24 * c.hump(0.84, 0.98) }); B.pose({ rot: -d * 0.24 * c.hump(0.84, 0.98) }); heart(A, c.seg(0.88, 1)); heart(B, c.seg(0.88, 1)); }
    } },
    { name: "cottonride", a: [8], gap: 1.5, long: 140, line: (a, b) => `${a} floated ${b} on a cotton cloud!`, run(c) {
      const { A, B, p, t, d } = c, grow = pop(c.seg(0.12, 0.28)) * (1 - c.seg(0.92, 0.98)), lift = ease(c.seg(0.26, 0.44)) * (1 - ease(c.seg(0.74, 0.92))), drift = sin(c.seg(0.3, 0.9) * TAU) * 0.16;
      A.pose({ up: 0.12 * sin(t * 0.3) * lift, rot: d * 0.13 * c.hump(0, 0.2) }); B.pose({ up: 0.14 * grow + 0.78 * lift + 0.04 * sin(t * 0.4) * lift, dx: drift, rot: 0.09 * sin(t * 0.25) * lift });
      if (p < 0.2) for (let i = 0; i < 4; i++) { const k = clamp(c.seg(0.02 + i * 0.025, 0.14 + i * 0.02)); if (k > 0 && k < 1) at(along(A.at(0.4, 0.5), [B.x, B.y], A.h * 0.3)(k), (x, y) => art("puff", x, y, 30, CREAM)); }
      const [x, y] = B.at(0, 0); for (const [o, v, s] of [[-0.4, 5, 0.52], [0.4, 5, 0.52], [-0.17, 12, 0.6], [0.19, 12, 0.6], [0, 0, 0.64]]) art("puff", x + o * B.w, y + v - 2, B.w * s * grow, o ? "#eef3e2" : WHITE, { rot: 0.06 * sin(t * 0.3 + o * 8) }); if (lift > 0.3 && random() < c.dt * 0.3) fx.add({ x: x + (random() - 0.5) * B.w, y: y + 14, vy: 0.9, sway: random() * 6, ch: "o", c: CREAM, size: 14, life: 22 });
      if (c.once("g", p > 0.13)) play("bubble", B.x); if (c.once("e", p > 0.92)) { play("pop", B.x); chips(B.x, B.y - 6, 16, [CREAM, WHITE], "o.O", 3.4, 0.05); } if (p > 0.5 && p < 0.8) heart(B, c.seg(0.5, 0.78), 2);
    } },
    { name: "timeswap", a: [3], gap: 1.6, long: 100, swap: true, line: (a, b) => `${a} swapped places with ${b}!`, run(c) {
      const { A, B, p, t } = c, gone = p < 0.5 ? ease(c.seg(0.24, 0.42)) : 1 - ease(c.seg(0.56, 0.74)), D = B.x - A.x, over = p >= 0.5;
      for (const [o, s] of [[A, 1], [B, -1]]) {
        o.pose({ sink: gone, dx: over ? s * D / o.h : 0, sx: gone > 0 && gone < 1 ? cos(gone * TAU) : 1, up: 0.1 * c.hump(0.8, 0.95) }); const x = o.x, k = min(pop(c.seg(0.04, 0.2)), 1 - c.seg(0.84, 0.95)), R = o.w * 0.62 * k;
        fx.oval(x, o.y, R, R * 0.24, 0, TAU, MINT, 15, k); fx.oval(x, o.y, R * 0.72, R * 0.17, t * 0.4, t * 0.4 + TAU * 0.7, GOLD, 12, k); const col = c.hump(0.2, 0.8); if (col > 0.05) for (let i = -3; i <= 3; i++) fx.path(along([x + i * R * 0.3, o.y], [x + i * R * 0.3, o.y - o.h * 1.35 * col]), 0, 1, i % 2 ? MINT : CREAM, 12, { flow: t * 1.4 + i, core: WHITE, a: 0.95 - abs(i) * 0.12, gap: 1 }); if (random() < c.dt * col * 1.4) fx.add({ x: x + (random() - 0.5) * R * 2, y: o.y, vy: -A.h * 0.07, ch: "*+."[floor(random() * 3)], c: [MINT, GOLD, WHITE][floor(random() * 3)], size: 15, life: 16 });
      }
      const f = c.seg(0.36, 0.64); if (f > 0 && f < 1) for (const s of [1, -1]) { const g = along([A.x, A.y - A.h * 0.6], [B.x, B.y - B.h * 0.6], s * A.h * 0.4), k = s > 0 ? f : 1 - f; at(g(k), (x, y) => art("star", x, y, 42, s > 0 ? MINT : GOLD, { rot: t, c2: WHITE })); }
      if (c.once("turn", over)) { A.m.dir = -c.d; B.m.dir = c.d; } if (c.once("a", p > 0.22)) play("shiny", A.x); if (c.once("b", p > 0.56)) play("evolved", B.x); if (p > 0.8) { balloon(over ? B : A, "!", c.seg(0.8, 1)); }
    } },
    { name: "rodeo", a: [7], b: [0, 1, 2, 4, 5, 6, 8], gap: 1.5, long: 148, line: (a, b) => `${a} landed on ${b}'s head!`, run(c) {
      const { A, B, p, t, d } = c, go = ease(c.seg(0.05, 0.24)), back = ease(c.seg(0.8, 0.98)), on = p > 0.24 && p < 0.8, D = (B.x - A.x) / A.h, buck = on ? sin(t * 0.75) : 0;
      const hop = on && p > 0.32 && p < 0.72 ? bounce(t * 0.125) : 0; B.pose({ up: 0.2 * hop, rot: 0.12 * buck * (p > 0.32 && p < 0.72 ? 1 : 0), dx: d * 0.05 * buck, sy: 1 - 0.08 * c.hump(0.23, 0.29) - 0.05 * hop, step: hop ? t : null });
      const ride = (B.h * 0.93 * (B.sy ?? 1)) / A.h, k = go - back, bp = B.m.pose; A.m.fly = max(A.m.fly, on ? 0.2 + 0.5 * hop : min(1, sin(k * PI) * 3)); A.pose({ dx: k * D + (on ? (bp.dx || 0) * B.h / A.h + sin(bp.rot || 0) * ride : 0), up: k * ride + 0.5 * sin(clamp(k) * PI) + (on ? 0.2 * hop * B.h / A.h + 0.05 * hop : 0) + (B.y !== A.y ? (A.y - B.y) / A.h * k : 0), rot: on ? (bp.rot || 0) * 1.2 : d * 0.2 * sin(k * PI) * (back ? -1 : 1), front: k > 0.2 });
      if (c.once("l", p > 0.24)) { play("pop", B.x); chips(B.top(0)[0], B.top(0)[1], 7, [CREAM, MINT], "',", 2.6); } if (on && p < 0.33) balloon(B, "?", c.seg(0.25, 0.4), { side: 0.95 }); if (hop && c.every(12)) play("rustle", B.x); if (p > 0.72) heart(A, c.seg(0.74, 1), 2);
    } },
    { name: "quakehop", a: [6], gap: 1.7, long: 92, line: (a, b) => `${a} stomped and sent ${b} flying!`, run(c) {
      const { A, B, p, t, d } = c, j = c.seg(0.06, 0.26), w = c.seg(0.26, 0.42), up = c.seg(0.42, 0.74); A.pose({ up: 0.5 * sin(j * PI), sy: 1 - 0.1 * c.hump(0, 0.08) - 0.22 * c.hump(0.26, 0.38), rot: d * 0.08 * sin(j * PI) });
      B.pose({ up: 1.15 * sin(up * PI), roll: up > 0 && up < 1, rot: up > 0 && up < 1 ? d * ease(up) * TAU : 0, sy: 1 - 0.2 * c.hump(0.74, 0.84) });
      if (w > 0 && w < 1) { const x = mix(A.x + d * A.w * 0.3, B.x, w); for (let i = -3; i <= 3; i++) { const h = (1 - abs(i) / 4) * A.h * 0.36; fx.path(along([x + i * 11, A.y + 3], [x + i * 11 + d * 5, A.y - h]), 0, 1, i % 2 ? TAN : "#a8794c", 16, {}); } if (random() < c.dt * 3) fx.add({ x, y: A.y, vx: d * 1.5, vy: -3.6, g: 0.34, ch: "oO.,"[floor(random() * 4)], c: TAN, size: 15, life: 16 }); }
      if (c.once("q", p > 0.26)) { play("knock", A.x); dust(A.x, A.y, A.w, 12); for (const s of [-1, 1]) for (let i = 1; i < 6; i++) fx.add({ x: A.x + s * (A.w * 0.35 + i * 11), y: A.y + (i % 2 ? 3 : -3), ch: i % 2 ? "\\" : "/", c: "#3a261c", size: 15, life: 20 }); } if (c.once("u", p > 0.42)) { play("pop", B.x); hit(B.x, B.y, 0.4, B.w); dust(B.x, B.y, B.w * 0.7, 8); } if (c.once("l", p > 0.74)) { play("knock", B.x); dust(B.x, B.y, B.w * 0.8, 9); }
      if (up > 0 && up < 1) for (const s of [-1, 0, 1]) fx.path(along([B.x + s * B.w * 0.3, B.y - B.h * 0.1], [B.x + s * B.w * 0.3, B.y - B.h * 0.9 * sin(up * PI)]), 0, 1, WHITE, 11, { a: up < 0.5 ? 0.8 : 0, gap: 1.1 }); stars(B, c.seg(0.78, 0.98)); if (p > 0.78) balloon(A, "!", c.seg(0.78, 1));
    } },
    { name: "crown", a: [2], gap: 1.6, long: 128, line: (a, b) => `${a} made ${b} a flower crown!`, run(c) {
      const { A, B, p, t, d } = c, top = B.top(0), from = A.at(0.1, 0.85), made = c.seg(0.5, 0.62); A.pose({ up: 0.08 * abs(sin(t * 0.4)) * (p < 0.55 ? 1 : 0), rot: d * 0.08 * sin(t * 0.3) }); B.pose({ rot: p > 0.62 ? 0.12 * sin(t * 0.4) : 0, up: p > 0.62 ? 0.18 * bounce(c.seg(0.62, 0.92) * 3) : 0 });
      for (let i = 0; i < 11; i++) { const k = c.seg(0.04 + i * 0.028, 0.32 + i * 0.024); if (k <= 0 || p > 0.6) continue; const a = i / 11 * TAU + t * 0.3, land = [top[0] + cos(a) * B.w * 0.33 * (1 - made * 0.4), top[1] - 6 + sin(a) * B.h * 0.09], [x, y] = k < 1 ? along(from, land, A.h * 0.55, 10, 4)(ease(k)) : land; art("blossom", x, y, 26 * fx.big, i % 3 ? PINK : CREAM, { c2: GOLD, rot: k < 1 ? k * 5 : 0, back: k >= 1 && sin(a) < -0.2, a: 1 - made }); }
      if (p > 0.52) art("crown", top[0] + (B.m.pose.rot || 0) * B.h, top[1] - B.w * 0.09, B.w * 0.6 * pop(made) * (1 - c.seg(0.97, 1)), LEAF, { c2: PINK, rot: B.m.pose.rot || 0 }); hit(top[0], top[1] - 10, c.seg(0.54, 0.72), B.w * 1.1, CREAM); if (c.once("c", p > 0.55)) { play("hatch", B.x); chips(top[0], top[1] - 10, 14, [PINK, CREAM, LIME], "*'", 3.4, 0.07); } if (p < 0.5 && c.every(9)) play("drip", A.x); if (p > 0.72) heart(B, c.seg(0.72, 1), 3);
    } },
    { name: "beamclash", a: [4], b: [0], gap: 2.5, long: 120, line: () => "BULBASAUR's Solar Beam met WOOPER's Water Gun!", run(c) {
      const { A, B, p, t, d } = c, ch = c.seg(0.03, 0.28), f = c.seg(0.3, 0.42), end = c.seg(0.76, 0.8), a = A.at(-0.05, 0.98), b = B.at(0.24, 0.62), tug = 0.5 + 0.13 * sin(t * 0.32) * c.seg(0.42, 0.55), m = [mix(a[0], b[0], tug), mix(a[1], b[1], tug)], on = p > 0.3 && end < 1, out = c.seg(0.78, 0.98);
      A.pose({ rot: -d * 0.08 * ch + (on ? 0.014 * sin(t * 3) : 0) - d * 0.22 * sin(out * PI), dx: -d * (on ? 0.06 + 0.03 * sin(t * 0.32) : 0.3 * sin(out * PI)), up: 0.2 * sin(out * PI) }); B.pose({ rot: d * 0.08 * ch + (on ? 0.014 * sin(t * 3.3) : 0) + d * 0.22 * sin(out * PI), dx: d * (on ? 0.06 - 0.03 * sin(t * 0.32) : 0.3 * sin(out * PI)), up: 0.2 * sin(out * PI), happy: p > 0.8 });
      if (p < 0.3) { gather(c, a[0], a[1], A.w * 0.7, [GOLD, LIME], "*+", 1.4); gather(c, b[0], b[1], B.w * 0.6, [AQUA, FOAM], "o.", 1.4); orb(a[0], a[1], A.w * 0.15 * pop(ch), GOLD, CREAM, t); orb(b[0], b[1], B.w * 0.13 * pop(ch), AQUA, WHITE, t); }
      if (on) { beam(a, m, f, [GOLD, WHITE], 1, t); beam(b, m, f, [BLUE, FOAM], 1, t); if (f >= 1) { art("burst", m[0], m[1], A.w * (0.62 + 0.1 * sin(t * 1.9)), GOLD, { rot: t * 0.12, c2: WHITE }); if (random() < c.dt * 2) chips(m[0], m[1], 2, [GOLD, AQUA, WHITE], "*o+", 4.2); } }
      if (out > 0) { ["#ff8f8f", "#ffc46b", "#fff08a", "#a6ec7c", "#86ccff", "#c5a5ff"].forEach((col, i) => { const R = A.w * (0.3 + 1.25 * ease(clamp(out * 1.25 - i * 0.045))); fx.oval(m[0], m[1], R, R * 0.7, 0, TAU, col, 14, (1 - out) * 1.5); }); if (c.once("x", true)) { play("evolved", m[0]); play("splash", m[0], 14); chips(m[0], m[1], 24, [GOLD, AQUA, PINK, LIME], "*+o", 5.4); } } if (c.once("f", p > 0.3)) play("warp", m[0]);
    } },
    // By the river
    { name: "splashfight", place: "river", long: 124, line: (a, b) => `${b} splashed ${a}!`, run(c) {
      const { A, B, p, t, d } = c, n = 4, q = clamp(p / 0.8) * n, i = min(n - 1, floor(q)), k = q - i, o = i % 2 ? A : B, u = i % 2 ? B : A, s = i % 2 ? d : -d, from = o.at(0.35, 0.12), to = u.at(0.1, 0.6), w = c.hit(k, 0, 0.3), g = c.hit(k, 0.55, 1), last = p > 0.8;
      if (!last) { o.pose({ rot: s * 0.3 * w, dx: s * 0.08 * w }); u.pose({ rot: s * 0.15 * g + 0.05 * sin(t * 2.6) * g, dx: s * 0.09 * g, sy: 1 - 0.08 * g }); const z = clamp((k - 0.12) / 0.48); if (z > 0 && z < 1) for (let j = -1; j <= 1; j++) { const f = along(from, [to[0], to[1] + j * u.h * 0.2], A.h * (0.5 + j * 0.16)); fx.path(f, max(0, z - 0.42), z, j ? BLUE : AQUA, 15, { band: 1.5, flow: t * 1.6, core: FOAM }); } if (c.once("s" + i, k > 0.1)) { splash(from[0], o.y, o.w * 0.5, 7); play("splash", from[0], 8); } if (c.once("h" + i, k > 0.58)) { chips(to[0], to[1], 14, [FOAM, AQUA, BLUE], "o.'O", 3.8, 0.3); play("drip", to[0]); } }
      else { const e = c.seg(0.8, 1); for (const z of [A, B]) z.pose({ rot: 0.1 * sin(t * 2.4) * (1 - e), up: z === A ? 0.24 * bounce(e * 2) : 0.05 }); if (random() < c.dt) chips(A.x, A.y - A.h * 0.6, 2, [FOAM], ".'", 3); heart(A, e); heart(B, e); }
    } },
    { name: "hoop", place: "river", b: [9], a: [0, 1, 2, 4, 5, 6, 7], long: 120, line: (a, b) => `${a} jumped through ${b}'s water ring!`, run(c) {
      const { A, B, p, t, d } = c, R = A.h * 0.66, hx = mix(A.x, B.x, 0.52), hy = A.y - A.h * 1.0, k = min(pop(c.seg(0.05, 0.22)), 1 - c.seg(0.9, 1)), D = (hx - A.x) * 1.5 / A.h, j = c.seg(0.34, 0.52), l = c.seg(0.62, 0.8);
      B.pose({ rot: -d * 0.05 * sin(t * 0.3), swing: 0.4 * sin(t * 0.3), rise: 1 }); for (const [r, col, s] of [[1, AQUA, 15], [0.86, FOAM, 12]]) for (const back of [true, false]) fx.oval(hx, hy, R * 0.42 * r * k, R * r * k, back === d > 0 ? -PI / 2 : PI / 2, back === d > 0 ? PI / 2 : PI * 1.5, col, s, 1, { back }); for (let i = 0; i < 6; i++) { const a = t * 0.4 + i * TAU / 6; fx.now({ x: hx + cos(a) * R * 0.45 * k, y: hy + sin(a) * R * 1.05 * k, ch: "o*"[i % 2], c: WHITE, size: 14, a: k }); }
      const x = p < 0.52 ? D * j : D * (1 - l); A.face(p > 0.54 && p < 0.84 ? -d : d); A.pose({ dx: d * abs(x), up: (p < 0.52 ? sin(j * PI) : p < 0.62 ? 0 : sin(l * PI)) * 0.78 + (p > 0.8 ? 0.2 * bounce(c.seg(0.8, 1) * 2) : 0), rot: (p < 0.56 ? d : -d) * (0.32 * -cos((p < 0.56 ? j : l) * PI)) * sin((p < 0.56 ? j : l) * PI), sy: 1 - 0.15 * c.hump(0.24, 0.35) - 0.1 * c.hump(0.52, 0.6), step: p > 0.24 && p < 0.34 ? t * 2 : null });
      for (const [i, v] of [0.43, 0.71].entries()) if (c.once("t" + i, p > v)) { chips(hx, hy, 14, [FOAM, AQUA], "o.'", 3.6, 0.25); play(i ? "shiny" : "splash", hx, 6); } if (c.once("w", p > 0.52)) splash(A.at(0, 0)[0], A.y, A.w * 0.7, 10); if (p > 0.82) { heart(B, c.seg(0.82, 1)); balloon(A, "star", c.seg(0.82, 1)); }
    } },
    { name: "swanride", place: "river", a: [0, 2, 4, 5, 6, 7], b: [10], long: 168, line: (a, b) => `${a} is riding on ${b}'s back!`, run(c) {
      const { A, B, p, t, d } = c, on = ease(c.seg(0.05, 0.17)), off = ease(c.seg(0.84, 0.97)), k = on - off, g = c.seg(0.2, 0.82), D = (B.x - A.x) / A.h, sx = sin(g * TAU) * 0.24 * B.h, ride = p > 0.17 && p < 0.84, small = 0.8;
      if (ride) { const f = cos(g * TAU) > 0 ? 1 : -1; B.face(f); A.face(f); } B.pose({ dx: sx / B.h, rot: 0.04 * sin(t * 0.3), sy: 1 - 0.06 * c.hump(0.16, 0.22), up: 0.03 * abs(sin(t * 0.3)), effort: 0.2 }); const back = -B.m.dir * B.w * 0.08; A.pose({ dx: k * (D + (sx + back) / A.h), up: k * (0.5 * B.h + (A.y - B.y)) / A.h + 0.42 * sin(clamp(k) * PI), rot: ride ? 0.07 * sin(t * 0.3) : d * 0.16 * sin(k * PI), happy: true, front: k > 0.1, sy: small + (1 - small) * (1 - clamp(k)), sx: small + (1 - small) * (1 - clamp(k)), keepx: true });
      if (ride && c.every(5)) V.ring((B.x + sx - B.m.dir * B.w * 0.4) / G.cw, B.y / G.ch); if (ride && c.every(17)) { const [x, y] = A.top(0); fx.add({ x, y, vy: -1.6, sway: random() * 6, prop: c.n++ % 2 ? "note" : "heart", wide: 22 * fx.big, c: c.n % 2 ? ROSE : GOLD, life: 22 }); play("drip", x); } if (c.once("s", p > 0.17)) { splash(B.x, B.y, B.w * 0.7, 9); play("splash", B.x, 5); } if (c.once("e", p > 0.97)) dust(A.x, A.y, A.w * 0.5, 6);
    } },
    { name: "rainbow", place: "river", long: 124, line: (a, b) => `${b} made a rainbow for ${a}!`, run(c) {
      const { A, B, p, t, d } = c, spray = c.hump(0.02, 0.45), k = ease(c.seg(0.2, 0.52)), fade = 1 - c.seg(0.86, 1), x0 = B.x, x1 = A.x, mx = (x0 + x1) / 2, R = abs(x1 - x0) / 2 + A.w * 0.12, base = max(A.y, B.y) - A.h * 0.72;
      B.pose({ rot: 0.05 * sin(t * 0.8) * spray, rise: spray, up: 0.05 * spray }); if (B.m.id === 10) B.m.fly = max(B.m.fly, min(1, spray * 1.6)); A.pose({ rot: -d * 0.12 * k * fade, up: p > 0.6 ? 0.2 * bounce(c.seg(0.6, 0.94) * 3) : 0 });
      ["#ff8080", "#ffb961", "#fff07c", "#9fe676", "#79c4ff", "#bf9cff"].forEach((col, i) => { const r = R - i * 11 * fx.big, a0 = d > 0 ? 0 : PI, s = d > 0 ? -1 : 1; if (r > 12 && k > 0) fx.oval(mx, base, r, r * 0.92, a0, a0 + s * PI * k, col, 16, 0.95 * fade, { band: 0.72, back: true }); }); if (spray > 0.1 && random() < c.dt * 2.4) fx.add({ x: x0 + (random() - 0.5) * B.w, y: B.y - B.h * 0.3, vx: (random() - 0.5) * 3, vy: -5 * spray, g: 0.26, ch: "o.'*"[floor(random() * 4)], c: random() < 0.5 ? FOAM : AQUA, size: 13, life: 26, floor: B.y + 4 });
      if (k > 0.5 && random() < c.dt * 0.6) { const a = -random() * PI; fx.add({ x: mx + cos(a) * R, y: base + sin(a) * R * 0.92, ch: "+*"[floor(random() * 2)], c: WHITE, size: 16, life: 12 }); } if (c.once("r", p > 0.2)) play("shiny", mx); if (c.once("s", true)) play("splash", x0, 8); if (p > 0.62) heart(A, c.seg(0.62, 0.92), 3);
    } },
    { name: "lullaby", place: "river", long: 140, line: (a, b) => `${b} is singing to ${a}.`, run(c) {
      const { A, B, p, t, d } = c, on = c.hump(0, 1) ** 0.5, a = B.at(0.34, 1.02), b = A.at(-0.3, 1.16), reach = ease(c.seg(0.05, 0.3)); B.pose({ rot: -d * 0.08 * sin(t * 0.26), swing: 0.7 * sin(t * 0.26), sy: 1 + 0.02 * sin(t * 0.52) }); A.pose({ rot: 0.13 * sin(t * 0.26), up: 0.04 * abs(sin(t * 0.26)), swing: sin(t * 0.26), happy: true });
      const lane = (j) => (k) => [mix(a[0], b[0], k), mix(a[1], b[1], k) - A.h * 0.2 * sin(k * PI) + sin(k * 6 - t * 0.26) * 6 + (j - 1) * 17 * fx.big]; for (let j = 0; j < 3; j++) fx.path(lane(j), 0.05, reach, j === 1 ? LILAC : AQUA, 11, { band: 0.5, a: (k) => on * 0.9 * min(1, (1 - k) * 5 + 0.2) }); for (let i = 0; i < 4; i++) { const k = (t * 0.017 + i / 4) % 1; if (k < reach && k > 0.05) at(lane(1)(k), (x, y) => art(i % 2 ? "note" : "notes", x, y - 9, (i % 2 ? 26 : 38) * fx.big, [GOLD, PINK, LIME, CREAM][i], { a: on * min(1, (1 - k) * 6), rot: 0.12 * sin(t * 0.3 + i) })); } if (p < 0.9 && c.every(12)) sfx(["echo", "drip"][c.n++ % 2], undefined, pan(B.x)); if (p > 0.7) heart(A, c.seg(0.7, 1), 2);
    } },
    // With whoever's overhead
    { name: "featherfall", place: "sky", b: [11], long: 144, line: (a, b) => `${b} dropped a feather for ${a}!`, run(c) {
      const { A, B, p, t, d } = c, k = c.seg(0.06, 0.62), x0 = c.memo("x", () => B.x), y0 = c.memo("y", () => B.y), hold = p > 0.62, j = c.hump(0.54, 0.7), top = A.top(0); A.pose({ up: 0.42 * j + (p > 0.76 ? 0.18 * bounce(c.seg(0.76, 1) * 3) : 0), rot: hold ? 0.09 * sin(t * 0.5) : -d * 0.1 * ease(c.seg(0, 0.15)) + 0.08 * sin(k * 12), sy: 1 - 0.1 * c.hump(0.46, 0.56), step: !hold && k > 0.1 ? t * 0.6 : null, dx: hold ? 0 : 0.08 * sin(k * 12) }); if (p < 0.1) B.pose({ up: 0.1 * c.hump(0, 0.1) });
      const x = hold ? top[0] : mix(x0, top[0], ease(k)) + sin(k * 15) * A.w * 0.42 * (1 - k * 0.7), y = hold ? top[1] - 14 : mix(y0, top[1] - 14, k) + abs(cos(k * 15)) * 10; art("feather", x, y, A.w * 0.34 * pop(p * 14), "#ff8f7a", { rot: hold ? 0.3 + 0.1 * sin(t * 0.5) : 0.8 * cos(k * 15), c2: WHITE, a: 1 - c.seg(0.95, 1) }); if (!hold && random() < c.dt * 0.3) fx.add({ x, y, vy: 0.3, ch: ".", c: CREAM, size: 13, life: 12 }); hit(x, y, c.seg(0.62, 0.74), A.w * 0.95, CREAM); if (c.once("c", hold)) play("caught", A.x); if (c.once("s", true)) sfx("cry", "braviary", pan(B.x)); if (p > 0.72) heart(A, c.seg(0.72, 1), 2);
    } },
    { name: "flyby", place: "sky", b: [11], long: 116, room: 1.1, line: (a, b) => `${b} swooped past ${a}!`, run(c) {
      const { A, B, p, t } = c, s = c.memo("s", () => (A.x < G.W * 0.5 ? 1 : -1)), k = c.seg(0.14, 0.56), wt = min(c.seg(0.02, 0.14), 1 - c.seg(0.56, 0.72)), x = A.x - s * A.h * 2.6 * cos(k * PI), y = A.y - A.h * (2.3 - 1.05 * sin(k * PI)); B.m.lure = [clamp(x / G.W, 0.05, 0.95), y / G.H, ease(wt)]; B.m.flap = k > 0.1 && k < 0.85 ? 0.6 : sin(t * 1.4); B.pose({ rot: B.m.dir * 0.18 * c.hump(0.16, 0.5) });
      const g = c.seg(0.34, 0.6), brace = c.hump(0.18, 0.36); if (g > 0 && g < 1) for (let i = 0; i < 5; i++) fx.path(along([A.x - s * A.h * 1.3, A.y - A.h * (0.15 + i * 0.28)], [A.x + s * A.h * 1.7, A.y - A.h * (0.1 + i * 0.3)], 0, 8, 4), clamp(g * 1.6 - 0.5 - i * 0.05), clamp(g * 1.6 - i * 0.05), i % 2 ? WHITE : "#cfe6f5", 14, { a: min(1, (1 - g) * 3) });
      const r = c.seg(0.38, 0.6); A.pose({ sy: 1 - 0.13 * brace, dx: s * 0.6 * (ease(r) - ease(c.seg(0.84, 1))), roll: r > 0 && r < 1, rot: r > 0 && r < 1 ? s * r * TAU : 0, up: 0.36 * sin(r * PI), step: p > 0.84 ? t * 1.6 : null }); if (c.once("w", p > 0.32)) { sfx("cry", "braviary", pan(A.x)); play("rustle", A.x); } if (r > 0 && r < 1 && random() < c.dt) dust(A.at(0, 0)[0], A.y, A.w * 0.5, 3); stars(A, c.seg(0.6, 0.8)); if (p > 0.8) heart(A, c.seg(0.8, 1), 2);
    } },
    { name: "hypnonap", place: "sky", b: [12], long: 140, line: (a, b) => `${b} used Hypnosis, and ${a} fell asleep!`, run(c) {
      const { A, B, p, t, d } = c, e = B.at(0.12, 0.72), h = A.at(0.15, 0.7), slp = ease(c.seg(0.4, 0.54)) * (1 - c.seg(0.86, 0.9)); B.pose({ rot: 0.05 * sin(t * 0.4), effort: 0.4 }); A.pose({ rot: p < 0.42 ? 0.16 * sin(t * 0.36) * c.seg(0.1, 0.3) : d * 0.13 * slp, sy: 1 - 0.18 * slp + 0.03 * sin(t * 0.22) * slp, up: 0.34 * c.hump(0.88, 0.98), sleep: slp > 0.5 });
      for (let i = 0; i < 5; i++) { const k = c.seg(0.04 + i * 0.075, 0.26 + i * 0.075); if (k <= 0 || k >= 1) continue; const x = mix(e[0], h[0], k), y = mix(e[1], h[1], k), r = A.h * (0.08 + 0.3 * k); fx.oval(x, y, r, r * 0.9, 0, TAU, i % 2 ? PINK : LILAC, 15, min(1, (1 - k) * 3)); fx.oval(x, y, r * 0.55, r * 0.5, 0, TAU, WHITE, 11, min(0.9, (1 - k) * 3)); } if (p > 0.52 && p < 0.87) zed(A, (p - 0.52) * 2); if (p < 0.4 && c.every(16)) play("hoot", B.x); if (p > 0.88) balloon(A, "!", c.seg(0.88, 1)); if (c.once("w", p > 0.88)) play("pop", A.x);
    } },
    { name: "chorus", place: "sky", b: [12], long: 140, line: (a, b) => `${a} and ${b} are calling to each other!`, run(c) {
      const { A, B, p, t, d } = c, turn = [[B, 0.04, 0.2], [A, 0.22, 0.38], [B, 0.4, 0.56], [A, 0.58, 0.74], [B, 0.77, 0.97], [A, 0.77, 0.97]]; turn.forEach(([o, a, b], i) => { const k = c.seg(a, b); if (k <= 0 || k >= 1) return; const [x, y] = o === B ? o.at(0.12, 0.66) : o.at(0.36, 0.7), to = o === B ? [A.x, A.y - A.h * 0.7] : [B.x, B.y - B.h * 0.6], q = Math.atan2(to[1] - y, to[0] - x); o.pose({ sy: 1 + 0.09 * sin(k * PI), rot: -o.m.dir * 0.12 * sin(k * PI), up: o === A ? 0.1 * sin(k * PI) : 0 }); for (let j = 0; j < 3; j++) { const z = k * 1.6 - j * 0.22; if (z > 0 && z < 1) fx.oval(x, y, o.h * (0.2 + z * 0.8), o.h * (0.2 + z * 0.8), q - 0.5, q + 0.5, o === B ? GOLD : cs(o), 16, (1 - z) * 1.5); } if (c.once("c" + i, true)) { play(o === B ? "hoot" : "drip", o.x); const [u, v] = o.top(0); fx.add({ x: u, y: v - 6, vy: -1.5, sway: i + 1, prop: i % 2 ? "note" : "notes", wide: (i % 2 ? 21 : 34) * fx.big, c: o === B ? CREAM : PINK, life: 26, grow: 1 }); } }); if (p > 0.84) heart(A, c.seg(0.84, 1), 2);
    } },
  ];
  const cs = (o) => (o.m.id === 0 ? AQUA : o.m.id === 8 ? CREAM : LIME);
  return { solo, duet };
}
export { clamp, ease };
