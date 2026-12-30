// The cave behind the sunken door (js/door.js): a hidden pond where WOOPER's six fusions live, round the
// machine that made them. Pick who WOOPER's crossed with and pull the lever: that fusion comes apart into its two lights, they
// fill a tank each, mix in the gate, and it steps out again. Click anyone for its move and its card
import { createGrid } from "./ascii.js";
import { loadCast, roll } from "./cast.js";
import { createFx } from "./meadow-fx.js";
import { meadowControls } from "./meadow-controls.js";
import { badges } from "./tag.js";
import { sfx } from "./sound.js";
import { FUSIONS, pageOf } from "./fusions.js";
import { caveBack, MACHINE, lie } from "./cave-art.js";

const { sin, cos, max, min, round, floor, abs, hypot, random, PI } = Math, TAU = PI * 2;
const cl = (v, a = 0, b = 1) => max(a, min(b, v)), ease = (v) => { v = cl(v); return v * v * (3 - 2 * v); }, seg = (v, a, b) => ease((v - a) / (b - a)), lerp = (a, b, k) => a + (b - a) * k;
const calm = matchMedia("(prefers-reduced-motion: reduce)"), TICK = 1000 / 12, BLUE = "#74cef4", WHITE = "#ffffff";
// Where each of them lives, across and down the view, on a wide one and on a phone's
const HOMES = { arcper: [[0.33, 0.31], [0.25, 0.35]], roper: [[0.69, 0.32], [0.78, 0.345]], goleper: [[0.075, 0.77], [0.15, 0.665]], gooper: [[0.225, 0.875], [0.22, 0.775]], krookoper: [[0.87, 0.82], [0.85, 0.68]], wailper: [[0.61, 0.855], [0.66, 0.775]] };
const FLOATS = { arcper: 0.022, roper: 0.012 }, SWIMS = { wailper: 1 };
// The fusing, in ticks
const T = { shrink: [2, 9], fly: [8, 19], fill: [17, 25], flow: [24, 34], mix: [32, 48], out: 48, hold: 88, home: 100 };

/* ---------- Their moves: n from 0 to 1, over the body at x, y (its middle), h tall ---------- */
const MOVES = {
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

let on = null;
export const inCave = () => !!on;

export async function enterCave({ from, back, fuse: first, now } = {}) {
  if (on) return;
  const box = document.createElement("dialog"); box.className = "cave"; box.setAttribute("aria-labelledby", "cave-name");
  on = box;
  box.innerHTML = `<div class="cave__back" aria-hidden="true"></div><div class="cave__stage"><canvas aria-hidden="true"></canvas></div>
    <header class="cave__top"><button type="button" class="cave__out" data-cave-out>Back to the water</button><div><h2 id="cave-name">Fusion cave</h2><p role="status">Mix WOOPER with someone. Pick, then pull the lever.</p></div></header>
    <aside class="cave__card" hidden></aside>
    <div class="cave__desk"><div class="cave__picks" role="group" aria-label="Mix WOOPER with">${FUSIONS.map((f) => `<button type="button" class="cave__pick" data-pick="${f.id}" aria-pressed="false" style="--ink:${f.ink}"><i></i><span>${f.with}</span></button>`).join("")}</div><button type="button" class="cave__pull" data-pull>Pull the lever</button></div>`;
  document.body.append(box); document.dispatchEvent(new Event("cave"));
  const q = (s) => box.querySelector(s), canvas = q("canvas"), stage = q(".cave__stage"), rear = q(".cave__back"), said = q("[role=status]"), card = q(".cave__card"), pull = q(".cave__pull");
  if (from) { box.style.setProperty("--x", from[0] + "px"); box.style.setProperty("--y", from[1] + "px"); }
  const quiet = calm.matches || now;
  if (!quiet) box.classList.add("is-in");
  box.showModal(); (first ? pull : q(".cave__out")).focus({ preventScroll: true });
  const A = createGrid(canvas, ["line"], { gl: true, fine: true, flat: true, fontSize: (w) => (w < 520 ? 4 : w < 900 ? 4.6 : w < 1600 ? 5.2 : 6), scene: () => "day" }), fx = createFx();
  const list = FUSIONS.map((f, i) => ({ ...f, i, n: floor(random() * 90), x: 0, y: 0, vx: 0, vy: 0, home: null, act: null, happy: 0, box: null, held: null, toss: null }));
  let W = 0, H = 0, L, U, tick = 0, sub = 0, raf = 0, last = 0, acc = 0, picked = null, run = null, lever = 0, quake = 0, sized = "", M = null, open = null;
  const reach = () => L.reach * W * (W < 760 ? 1.5 : 1);
  const inPool = (x, y) => x > reach() && x < W - reach() && y > L.shore * H;

  function layout() {
    W = stage.clientWidth; H = stage.clientHeight; if (!W || !H || sized === W + "," + H) return;
    sized = W + "," + H; L = lie(W, H); U = min(H, W * 1.12);
    rear.replaceChildren(caveBack(W, H)); A.readPalette(); A.resize({ width: W, height: H }); fx.scale(max(0.6, U / 760));
    const w = min(W * 0.58, H * 0.5), s = w / MACHINE.w; M = { x: W / 2 - w / 2, y: (L.isle + 0.012) * H - MACHINE.h * s, s, w, h: MACHINE.h * s }; M.gate = [M.x + MACHINE.gate[0] * s, M.y + MACHINE.gate[1] * s]; M.tanks = MACHINE.tanks.map(([a, b]) => [M.x + a * s, M.y + b * s]);
    for (const m of list) { m.H = U * m.tall; m.s = m.H / m.def.h; m.wide = m.def.w * m.s; const [a, b] = HOMES[m.id][W < 760 ? 1 : 0]; m.home = m.base = [a * W, b * H]; if (!m.toss) [m.x, m.y] = m.home; m.W = W; }
  }

  /* What's said, and the card */
  const say = (s) => { said.textContent = s; };
  function show(m) {
    open = m; card.hidden = false; card.style.setProperty("--ink", m.ink);
    card.innerHTML = `<small>No.${m.no}.194</small><p class="cave__name"><b>${m.name}</b>${m.def.shiny ? `<em title="Shiny" aria-label="Shiny">★</em>` : ""}<span>Lv.${m.lv}</span></p><div class="types">${badges(m.name)}</div>
      <p class="cave__mix"><i style="--ink:${BLUE}"></i>WOOPER <u>+</u> <i></i>${m.with}</p><p>${m.line}</p>
      <dl><div><dt>Height</dt><dd>${m.high} cm</dd></div><div><dt>Weight</dt><dd>${m.heavy} kg</dd></div><div><dt>Move</dt><dd>${m.move}</dd></div></dl>
      <a href="${pageOf(m)}" target="_blank" rel="noopener">Art by ${m.by} on FusionDex\u00a0↗</a><button type="button" class="cave__x" data-close aria-label="Close ${m.name}'s card">✕</button>`;
    card.querySelector("button").onclick = () => { hide(); q(`[data-pick="${m.id}"]`).focus(); };
    card.classList.remove("is-on"); void card.offsetWidth; card.classList.add("is-on");
  }
  const hide = () => { card.hidden = true; open = null; };
  function pick(id) { picked = list.find((m) => m.id === id); for (const b of box.querySelectorAll("[data-pick]")) b.setAttribute("aria-pressed", b.dataset.pick === id); if (!calm.matches) return; draw(); }

  /* A move, and the fusing */
  function act(m, loud = true) { if (run?.m === m || m.toss || m.held) return; m.act = { n: 0, of: MOVES[m.move][0] }; m.happy = 40; sfx(MOVES[m.move][1], 14, (m.x / W - 0.5) * 1.4); if (loud) { say(`${m.name} used ${m.move}!`); } }
  function fuse(id) {
    if (run) return; if (id) pick(id); if (!picked) pick(list[floor(random() * 6)].id);
    const m = picked; if (m.held) return; hide(); m.act = m.toss = null; pull.setAttribute("aria-disabled", "true");
    say(`WOOPER and ${m.with} are mixing...`);
    if (calm.matches) { roll(m.def); sfx("evolved"); out(m); done(m); return; }
    run = { m, n: 0, x: m.x, y: m.y - m.H * 0.5, once: {} }; sfx("toggle");
  }
  const once = (k, f) => { if (!run.once[k]) { run.once[k] = 1; f(); } };
  function out(m) { say(`${m.name} came out!${m.def.shiny ? " It's shiny!" : ""} WOOPER + ${m.with}.`); show(m); }
  function done(m) { run = null; pull.removeAttribute("aria-disabled"); [m.x, m.y] = m.home = m.base; draw(); }
  function stepRun() {
    const R = run, m = R.m, n = ++R.n;
    if (n === T.shrink[0]) sfx("evolving"); if (n >= T.fly[0]) once("fly", () => sfx("swoop")); if (n >= T.fill[0]) once("fill", () => sfx("fizz")); if (n >= T.flow[0]) once("flow", () => sfx("power")); if (n >= T.mix[0] + 3) once("mix", () => sfx("hum"));
    if (n > T.mix[0] && n < T.out) quake = (n - T.mix[0]) / (T.out - T.mix[0]) * 4;
    if (n >= T.out) once("out", () => { roll(m.def); quake = 7; sfx(m.def.shiny ? "shiny" : "evolved"); const [x, y] = M.gate; fx.spray(34, (i, u, r) => ({ x, y, vx: cos(u * TAU) * (2 + r * 4), vy: sin(u * TAU) * (2 + r * 4), drag: 0.86, life: 16 + r * 8, ch: "*+.o"[i % 4], c: [BLUE, m.ink, WHITE][i % 3], size: 15 })); m.act = null; for (const o of list) if (o !== m) o.happy = 34; });
    if (n === T.out + 8) { out(m); m.act = { n: 0, of: MOVES[m.move][0] }; sfx(MOVES[m.move][1], 14); }
    if (n === T.hold) { const [x, y] = M.gate; m.x = x; m.y = y + m.H * 0.5; m.toss = { from: [m.x, m.y], to: m.base, n: 0, of: 13 }; m.home = m.base; run = null; pull.removeAttribute("aria-disabled"); }
  }

  /* Every tick */
  function land(m) {
    const wet = inPool(m.x, m.y); if (wet && !FLOATS[m.id]) { sfx("splash", 10, (m.x / W - 0.5) * 1.4); splash(m.x, m.y, m.H); } else if (!FLOATS[m.id]) { sfx("thump"); fx.spray(7, (i, u, r) => ({ x: m.x + (u - 0.5) * m.wide * 0.6, y: m.y, vx: (u - 0.5) * 3, vy: -r * 0.8, drag: 0.86, life: 9, ch: "o", c: "#8fa3c4", size: 12 })); }
  }
  function splash(x, y, h) { fx.spray(12, (i, u, r) => ({ x: x + (u - 0.5) * h * 0.6, y: y - 2, vx: (u - 0.5) * 3.4, vy: -1.6 - r * 1.8, g: 0.3, life: 14, ch: "'", c: r > 0.4 ? "#bff0ee" : WHITE, size: 11 })); ripple(x, y); }
  const rings = []; const ripple = (x, y, k = 1) => { rings.push({ x, y, n: 0, k }); if (rings.length > 8) rings.shift(); };
  function step() {
    tick++; for (const r of rings) r.n++; while (rings[0]?.n > 22) rings.shift();
    lever = cl(lever + (run && run.n < T.out ? 0.34 : -0.12)); quake *= 0.7; if (quake < 0.3) quake = 0;
    if (run) stepRun();
    for (const m of list) {
      m.n++; m.happy = max(0, m.happy - 1); if (m.act && ++m.act.n >= m.act.of) m.act = null;
      if (m.toss) { const o = m.toss; o.n++; if (o.n >= o.of) { m.toss = null; [m.x, m.y] = o.to; land(m); if (o.then) { const go = o.then; m.toss = { from: [m.x, m.y], to: go, n: -4, of: 11 }; } } continue; }
      if (m.held || run?.m === m || m.act) continue;
      // (a short stroll now and then, on land; the swimmer drifts)
      if (!FLOATS[m.id]) {
        if (!m.walk && random() < (SWIMS[m.id] ? 0.02 : 0.008) && !calm.matches) { const far = W * (W < 760 ? 0.05 : 0.045); m.walk = { to: cl(m.base[0] + (random() * 2 - 1) * far, m.wide * 0.3, W - m.wide * 0.3), ph: 0 }; if (list.some((o) => o !== m && !FLOATS[o.id] && hypot(o.x - m.walk.to, o.y - m.y) < (o.wide + m.wide) * 0.5)) m.walk = null; }
        if (m.walk) { const d = m.walk.to - m.x, v = U * (SWIMS[m.id] ? 0.0016 : 0.0034); m.dir = d < 0 ? 1 : -1; m.walk.ph += 0.9; if (abs(d) <= v) m.walk = null; else m.x += Math.sign(d) * v; }
      } else { m.x += (m.home[0] - m.x) * 0.06; m.y += (m.home[1] - m.y) * 0.06; }
    }
    // dust in the shaft of light, a spark off a crystal, a ring where something drips
    if (tick % 5 === 0) fx.add({ x: W / 2 + (random() - 0.5) * H * 0.26, y: H * random() * 0.5, vx: (random() - 0.5) * 0.3, vy: 0.35, sway: random() * 6, life: 44, ch: ".", c: "#f4ffdc", size: 9, a: 0.8 });
    if (tick % 46 === 0) { const x = lerp(reach() + 40, W - reach() - 40, random()), y = lerp(L.isle + 0.12, 0.97, random()) * H; fx.add({ x, y: y - H * 0.5, vy: 12, life: 40, floor: y, ch: "'", c: "#d8f6ff", size: 9, land: () => { ripple(x, y, 0.5); sfx("drip"); } }); }
    if (tick % 17 === 0) { const s = random() < 0.5 ? 0.07 : 0.93; fx.add({ x: W * (s + (random() - 0.5) * 0.09), y: H * (L.bank - 0.03 - random() * 0.13), life: 9, ch: "+", c: WHITE, size: 14 }); }
  }

  /* And every frame */
  function body(m, t) {
    const o = m.toss, f = FLOATS[m.id]; let x = m.x, y = m.y, up = 0, rot = 0, st = { t: m.n + sub, happy: cl(m.happy / 12), walk: m.walk && !SWIMS[m.id] ? m.walk.ph + sub * 0.9 : null, work: 0, lean: 0 };
    if (o) { const k = cl((max(0, o.n) + (o.n >= 0 ? sub : 0)) / o.of); x = lerp(o.from[0], o.to[0], k); y = lerp(o.from[1], o.to[1], k); up = sin(k * PI) * hypot(o.from[0] - o.to[0], o.from[1] - o.to[1]) * 0.22; rot = sin(k * PI) * 0.2 * Math.sign(o.from[0] - o.to[0]); }
    if (m.held) { x = m.held.x; y = m.held.y; rot = cl(m.vx * 0.012, -0.5, 0.5); }
    else if (f) { up += sin(t * 0.09 + m.i) * f * H; rot += sin(t * 0.05 + m.i) * 0.03; }
    else if (SWIMS[m.id] && !o) { up += sin(t * 0.1) * m.H * 0.03; rot += sin(t * 0.07) * 0.05; }
    else if (m.walk) up += abs(sin(st.walk)) * m.H * 0.05;
    let sx = 1, sy = 1; const breath = sin(t * 0.13 + m.i) * 0.012; sy += breath; sx -= breath;
    if (m.act) { const k = (m.act.n + sub) / m.act.of, w = sin(cl(k) * PI); st.work = w; if (m.move === "MEGA PUNCH") { const d = x < W / 2 ? 1 : -1, z = seg(k, 0.36, 0.5) * (1 - seg(k, 0.6, 0.95)); x += d * m.H * (0.3 * z - 0.08 * seg(k, 0, 0.3) * (1 - z)); rot += d * 0.22 * z; } else if (m.move === "WATER SPOUT") { sy -= 0.1 * seg(k, 0, 0.12) * (1 - seg(k, 0.12, 0.3)); sx += 0.06 * w; } else if (m.move === "DISCHARGE") x += sin(t * 5) * m.H * 0.015 * w; else up += abs(sin(k * PI * 3)) * m.H * 0.06; }
    else if (m.happy > 14 && !m.held) up += abs(sin((m.happy - sub) * 0.45)) * m.H * 0.1;
    return { x, y, up, rot, sx, sy, st, flip: m.dir === -1 && !!m.walk };
  }
  function shown(m, P, k = 1, glow = 0) {
    const s = m.s * k, { x, y, up, rot } = P; if (k < 0.04) return;
    // a shadow on whatever's under it, or the water it's sitting in
    const g = A.brush, wet = (SWIMS[m.id] || inPool(x, y)) && !m.held && !m.toss, w = m.wide * 0.34 * k;
    if (!FLOATS[m.id] && !(run?.m === m)) { g.fillStyle = "rgba(8, 14, 38, 0.45)"; g.beginPath(); g.ellipse(x, y, w * 1.15, w * 0.22, 0, 0, TAU); g.fill(); A.reached(x - w * 1.3, y - w * 0.3, x + w * 1.3, y + w * 0.3); }
    A.actor(m.def, x - m.def.w * s / 2, y - up - m.H * k, s, P.st, { rot, sx: P.sx, sy: P.sy, flip: P.flip, glow, mid: rot !== 0 && (m.held || FLOATS[m.id]) });
    if (wet) { const q = tick * 0.12, rx = w * 1.3; for (const [d, c, a] of [[0, "#e8fffa", 3], [rx * 0.12, "#8fdcd8", 2]]) { g.strokeStyle = c; g.lineWidth = a; g.beginPath(); g.ellipse(x, y - m.H * 0.05 + d, rx + d + sin(q) * 2, rx * 0.2 + d * 0.2, 0, 0.25, PI - 0.25); g.stroke(); } A.reached(x - rx * 1.3, y - rx * 0.3, x + rx * 1.3, y + rx * 0.5); }
    m.box = [x - m.def.w * s / 2, y - up - m.H * k, m.def.w * s, m.H * k];
  }
  function draw() {
    if (!W || !list[0].def.base) return;
    const t = tick + sub, g = A.brush; A.clear();
    // light sliding over the pool
    g.lineCap = "butt"; for (let i = 0; i < 22; i++) { const v = L.shore + 0.05 + ((i * 0.618) % 1) * (0.95 - L.shore), x = W * 0.5 + sin(i * 7.3) * W * 0.32 + sin(t * 0.03 + i) * 16, w = (14 + 26 * abs(sin(i * 3.1))) * abs(sin(t * 0.045 + i * 1.7)); if (!inPool(x, v * H) || x - w < reach() || x + w > W - reach() || (v < L.isle + 0.1 && abs(x - W / 2) < L.rx * H * 1.1)) continue; g.fillStyle = i % 3 ? "#7fd8d4" : "#d8fff6"; g.fillRect(x - w / 2, v * H, w, 3); A.reached(x - w, v * H - 2, x + w, v * H + 4); }
    for (const r of rings) { const k = (r.n + sub) / 22; for (const d of [0, 0.3]) if (k > d) { const R = (k - d) * 74 * r.k + 4; g.strokeStyle = "#c8fff4"; g.globalAlpha = 1 - k; g.lineWidth = 3; g.beginPath(); g.ellipse(r.x, r.y, R, R * 0.28, 0, 0, TAU); g.stroke(); g.globalAlpha = 1; A.reached(r.x - R - 4, r.y - R * 0.3 - 4, r.x + R + 4, r.y + R * 0.3 + 4); } }
    const n = run ? run.n + sub : -1, R = run, ink = (R?.m || picked || list[0]).ink, S = { t, ink, a: 0, b: 0, flow: 0, mix: 0, lever: ease(lever) };
    if (R) { const full = seg(n, ...T.fill) * (1 - 0.85 * seg(n, T.flow[0] + 3, T.mix[1] - 4)); S.a = S.b = n > T.out + 4 ? 0 : full; S.flow = n < T.out + 6 ? cl((n - T.flow[0]) / (T.flow[1] - T.flow[0])) : 0; S.mix = n < T.out ? seg(n, ...T.mix) : 1 - seg(n, T.out, T.out + 14); }
    const shake = quake ? [sin(t * 7) * quake, cos(t * 9) * quake * 0.6] : [0, 0];
    const layers = [{ y: (L.isle + 0.01) * H, go: () => { A.actor(MACHINE, M.x + shake[0], M.y + shake[1], M.s, S); } }];
    for (const m of list) {
      if (R?.m === m) continue; m.gone = false; const P = body(m, t); layers.push({ y: FLOATS[m.id] ? 0 : m.held ? 1e6 : P.y, go: () => shown(m, P) });
    }
    layers.sort((a, b) => a.y - b.y); for (const l of layers) l.go();
    for (const m of list) if (m.act && R?.m !== m) { const P = body(m, t); MOVES[m.move][2](fx, { x: P.x, y: P.y - P.up - m.H / 2, h: m.H, W }, (m.act.n + sub) / m.act.of, t); }
    if (R) {
      const m = R.m, [gx, gy] = M.gate; m.box = null;
      if (n < T.shrink[1]) { const k = seg(n, ...T.shrink), P = body(m, t); shown(m, P, 1 - k * 0.94, cl(n / 4)); m.box = null; fx.prop("glow", R.x, R.y, m.H * (0.4 + k * 0.5), WHITE, { a: k * 0.8, rot: t * 0.1, back: true }); }
      // its two lights, off to a tank each
      if (n >= T.shrink[1] - 1 && n < T.fill[1]) [[BLUE, M.tanks[0], -1], [m.ink, M.tanks[1], 1]].forEach(([c, to, s]) => { const k = seg(n, ...T.fly), at = (v) => [lerp(R.x, to[0], v) + s * sin(v * PI) * H * 0.08, lerp(R.y, to[1], v) - sin(v * PI) * H * 0.16]; if (k >= 1) return; const [x, y] = at(k); fx.path(at, max(0, k - 0.22), k, c, 9, { a: 0.7 }); fx.prop("orb", x, y, U * 0.055, c, { c2: WHITE, rot: t * 0.3 }); });
      if (n > T.mix[0] && n < T.out + 3) { const k = seg(n, ...T.mix); for (let i = 0; i < 3; i++) { const v = (t * 0.07 + i / 3) % 1, r = M.s * 260 * (1 - v) + 20; fx.ring(gx, gy, r, r, 9, "+.", i % 2 ? BLUE : m.ink, 13, t * 0.1 + i, v * k); } }
      if (n >= T.out && n < T.out + 9) { const k = (n - T.out) / 9; fx.prop("glow", gx, gy, U * (0.3 + 0.6 * k), WHITE, { a: 1 - k, rot: t * 0.05 }); }
      if (n >= T.out) { const k = seg(n, T.out, T.out + 7), over = 1 + 0.12 * sin(cl((n - T.out) / 12) * PI), P = body(m, t); P.x = gx; P.y = gy + m.H * 0.5 * k * over; P.up = sin(t * 0.12) * 5; P.rot = 0; shown(m, P, k * over, 1 - seg(n, T.out + 3, T.out + 9)); if (m.act) MOVES[m.move][2](fx, { x: gx, y: gy, h: m.H, W }, (m.act.n + sub) / m.act.of, t); if (m.def.shiny && n < T.out + 26) fx.ring(gx, gy, m.wide * 0.55, m.H * 0.6, 7, "*+", "#fff1a8", 15, t * 0.12, 0.9); }
    }
    fx.draw(A); A.sample(); A.render(); controls.sync();
  }

  // Dragging: whoever can't fly drops to the ground under it, or in the pool, and hops out again
  const cave = {
    visitors: () => list, name: (m) => m.name, lv: (m) => m.lv, shiny: (m) => !!m.def.shiny,
    greet(m) { sfx("cry", m.id); act(m); show(m); if (!run) pick(m.id); draw(); },
    pickup(m) { if (run?.m === m || m.toss) return false; m.held = { x: m.x, y: m.y }; m.vx = 0; m.act = m.walk = null; m.happy = 30; sfx("pop"); return true; },
    moveHeld(m, x, y, vx = 0) { m.held = { x: cl(x, m.wide * 0.3, W - m.wide * 0.3), y: cl(y, m.H, H) }; m.vx = vx; },
    release(m, cancelled) {
      const h = m.held; if (!h) return; m.held = null; m.x = h.x; m.y = h.y; if (calm.matches || cancelled) { [m.x, m.y] = m.home = m.base; return; }
      if (FLOATS[m.id]) { m.home = [h.x, min(h.y, (L.isle) * H)]; setTimeout(() => { m.home = m.base; }, 5000); return; }
      const pool = h.x > reach() && h.x < W - reach(), y = cl(h.y, pool ? (L.isle + 0.12) * H : (L.bank + 0.06) * H, H * 0.96), stay = pool === !!SWIMS[m.id] && !list.some((o) => o !== m && !FLOATS[o.id] && hypot(o.x - h.x, o.y - y) < (o.wide + m.wide) * 0.36) && y < H * (W < 760 ? 0.8 : 0.9);
      m.toss = { from: [h.x, h.y], to: [h.x, y], n: 0, of: max(2, round(Math.sqrt(max(0, y - h.y) / H) * 13)), then: stay ? null : HOMES[m.id][W < 760 ? 1 : 0].map((v, i) => v * [W, H][i]) }; m.base = m.home = stay ? [h.x, y] : m.toss.then;
    },
  };
  const controls = meadowControls(canvas, cave, A, draw);

  // The lever can be pulled where it stands, and the pool splashed
  const at = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const onMachine = (x, y) => M && x > M.x && x < M.x + M.w && y > M.y && y < M.y + M.h;
  canvas.addEventListener("pointermove", (e) => { const [x, y] = at(e); canvas.style.cursor = onMachine(x, y) || inPool(x, y) ? "pointer" : ""; });
  canvas.addEventListener("click", (e) => { const [x, y] = at(e); if (onMachine(x, y)) fuse(); else if (inPool(x, y)) { ripple(x, y); splash(x, y, 40); sfx("splash", 6); if (calm.matches) draw(); } });
  box.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b?.dataset.pick) { sfx("select"); pick(b.dataset.pick); if (!run) say(`WOOPER and ${picked.with}. Pull the lever!`); } else if (b === pull) fuse(); else if (b?.hasAttribute("data-cave-out")) shut(); });

  function frame(now) {
    raf = requestAnimationFrame(frame);
    // (nearly everything in here is somebody, so it's only drawn as often as what's going on needs)
    if (now - last < (list.some((m) => m.held || m.toss) ? 14 : run || list.some((m) => m.act) ? 31 : 46)) return;
    acc += now - (last || now); if (acc > 400) acc = TICK; const due = now - last; last = now;
    while (acc >= TICK) { step(); acc -= TICK; }
    sub = acc / TICK; fx.advance(due / TICK); draw();
  }
  const onSize = () => { layout(); draw(); }, onSight = () => { cancelAnimationFrame(raf); last = 0; if (!document.hidden && !calm.matches && on === box) raf = requestAnimationFrame(frame); };
  function shut() {
    if (on !== box || box.classList.contains("is-out")) return;
    const bye = () => { cancelAnimationFrame(raf); removeEventListener("resize", onSize); document.removeEventListener("visibilitychange", onSight); box.close(); box.remove(); on = null; document.dispatchEvent(new Event("cave")); back?.focus({ preventScroll: true }); };
    sfx("back"); if (calm.matches) return bye(); box.classList.remove("is-in"); box.classList.add("is-out"); setTimeout(bye, 380);
  }
  box.addEventListener("cancel", (e) => { e.preventDefault(); if (open) hide(); else shut(); });
  addEventListener("resize", onSize); document.addEventListener("visibilitychange", onSight);
  layout(); await loadCast(list.map((m) => m.def).filter((d) => !d.base)); if (on !== box) return;
  for (const m of list) roll(m.def);
  layout(); draw(); onSight(); box.dataset.ready = "";
  if (first) fuse(first);
  // (for the address: ?cave=roper goes straight to its fusing)
  return { shut, fuse };
}
