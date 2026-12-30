// Who lives in the two skies (js/heights.js): how they fly, sit and drift, what each of them does when
// it's poked, and being picked up and thrown. And whoever carried WOOPER up, who stays with it there
import { WOOPER, TOGEPI, PELIPPER, JUMPLUFF, MANTINE, SWABLU, LUGIA, CLEFFA, ARTICUNO, BRAVIARY, loadCast } from "./cast.js";
import { sfx } from "./sound.js";
import { hurt } from "./tag.js";

const { sin, cos, abs, min, max, PI, random, floor, hypot, sign, atan2 } = Math, TAU = PI * 2;
const clamp = (n, a, b) => max(a, min(b, n)), seg = (p, a, b) => clamp((p - a) / (b - a), 0, 1), ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, hump = (p, a = 0, b = 1) => sin(seg(p, a, b) * PI);

// What it's like to ride each of them. seat: where WOOPER sits, across and down the art; tall: how tall it is
// up there, in heights of the view; how: it flies, or it's thrown up on a spout of water or a whirl of leaves
export const MOUNTS = {
  Altaria: { seat: [0.7, 0.47], tall: 0.3, how: "fly" }, "Mega Altaria": { seat: [0.66, 0.42], tall: 0.32, how: "fly" }, Swablu: { seat: [0.46, 0.27], tall: 0.19, how: "fly" }, Wingull: { seat: [0.45, 0.36], tall: 0.22, how: "fly" },
  Lapras: { seat: [0.66, 0.5], tall: 0.28, how: "spout" }, Quagsire: { seat: [0.45, 0.07], tall: 0.2, how: "spout" },
  Leafeon: { seat: [0.6, 0.5], tall: 0.23, how: "leaves" }, Shaymin: { seat: [0.55, 0.2], tall: 0.17, how: "leaves" }, Celebi: { seat: [0.47, 0.2], tall: 0.19, how: "fly" }, Bulbasaur: { seat: [0.62, 0.12], tall: 0.18, how: "leaves" },
  Chikorita: { seat: [0.6, 0.42], tall: 0.2, how: "leaves" }, Turtwig: { seat: [0.62, 0.34], tall: 0.18, how: "leaves" }, Rowlet: { seat: [0.5, 0.08], tall: 0.18, how: "fly" }, Whimsicott: { seat: [0.55, 0.12], tall: 0.2, how: "fly" },
  Dragonair: { seat: [0.74, 0.66], tall: 0.27, how: "fly" }, Swanna: { seat: [0.62, 0.5], tall: 0.25, how: "fly" }, Braviary: { seat: [0.5, 0.44], tall: 0.27, how: "fly" }, Noctowl: { seat: [0.52, 0.16], tall: 0.22, how: "fly" },
};
const RIDER = 0.12, ROAM = [0.28, 0.86, 0.26, 0.5];

const RAIN = ["#ff8f8f", "#ffc27a", "#fff08a", "#9be59a", "#8cc8ff", "#c5a5ff"];

// Pokédex heights in meters. A readable minimum and compressed scale keep small visitors legible beside the rider.
const SKY_VISITORS = {
  pond: [["Togekiss", 1.5], ["Taillow", 0.3], ["Starly", 0.3], ["Pidove", 0.3], ["Talonflame", 1.2], ["Emolga", 0.4]],
  mountains: [["Honchkrow", 0.9], ["Skarmory", 1.7], ["Dragapult", 3.0], ["Noivern", 1.5], ["Minior", 0.3], ["Corviknight", 2.2]],
};
const silhouetteScale = { Taillow: .87, Emolga: .84, Dragapult: .89 };
const visitorHeight = (name, meters) => (.105 + .15 * Math.sqrt(meters)) * (silhouetteScale[name] ?? 1);

async function visitorArt(name) {
  const image = new Image();
  image.src = new URL("../assets/sky/" + name.toLowerCase() + ".png", import.meta.url).href;
  try { await image.decode(); } catch { return null; }
  // Measure once so flying poses with wide wings do not inherit square PNG padding.
  const canvas = document.createElement("canvas");
  const width = canvas.width = image.naturalWidth, height = canvas.height = image.naturalHeight;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(image, 0, 0);
  const pixels = ctx.getImageData(0, 0, width, height).data;
  let left = width, top = height, right = -1, bottom = -1;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (pixels[(y * width + x) * 4 + 3] < 12) continue;
    left = Math.min(left, x); right = Math.max(right, x);
    top = Math.min(top, y); bottom = Math.max(bottom, y);
  }
  if (right < left) return null;
  const w = right - left + 1, h = bottom - top + 1;
  return {
    w, h, parts: [],
    draw(ctx) { ctx.drawImage(image, left, top, w, h, 0, 0, w, h); },
  };
}

export function createFlock(sky, A, fx, say, extra = {}) {
  const night = sky.night, make = (id, name, lv, def, tall, kind, more) => ({ id, name, lv, def, tall, kind, x: 0, y: 0, vx: 0, vy: 0, s: -1, dir: -1, ph: random() * 9, t0: random() * 60, amp: 0.7, rot: 0, sq: 0, vsq: 0, rest: random() * 40, pace: 0.5, pose: {}, box: null, did: -1, ...more });
  const all = night ? [
    make(110, "Cleffa", 6, CLEFFA, 0.1, "sit", { cry: "cleffa", spot: 0.525 }),
    make(111, "Noctowl", 24, extra.noctowl, 0.15, "fly", { zone: [0.06, 0.5, 0.12, 0.42], pace: 0.5, pad: 1 }),
    make(112, "Braviary", 54, BRAVIARY, 0.2, "fly", { cry: "braviary", zone: [0.5, 0.95, 0.12, 0.46], pace: 0.75 }),
    make(113, "Articuno", 50, ARTICUNO, 0.27, "fly", { cry: "articuno", zone: [0.05, 0.95, 0.14, 0.4], pace: 0.5, rare: 1 }),
  ] : [
    make(101, "Togepi", 5, TOGEPI, 0.13, "sit", { cry: "togepi", isle: 0, spot: 0.5 }),
    make(102, "Pelipper", 26, PELIPPER, 0.19, "sit", { cry: "pelipper", isle: 1, spot: 0.5 }),
    make(103, "Jumpluff", 30, JUMPLUFF, 0.13, "drift", { cry: "jumpluff", zone: [0, 1, 0.42, 0.66] }),
    make(104, "Jumpluff", 27, JUMPLUFF, 0.085, "drift", { cry: "jumpluff", zone: [0, 1, 0.3, 0.52], x0: 0.42 }),
    make(105, "Mantine", 25, MANTINE, 0.15, "fly", { cry: "mantine", zone: [0.05, 0.95, 0.12, 0.3], pace: 0.42 }),
    make(106, "Swablu", 12, SWABLU, 0.115, "fly", { cry: "swablu", zone: [0.08, 0.92, 0.7, 0.88], pace: 0.6, flap: 1 }),
    make(107, "Lugia", 70, LUGIA, 0.3, "fly", { cry: "lugia", zone: [0.08, 0.92, 0.16, 0.42], pace: 0.42, rare: 1 }),
  ];
  let here = all.filter((m) => !m.rare), pair = null, placed = false, lead = 260, rare = 520 + random() * 700, t = 0, last = null;
  let rotation = [];
  const fallback = loadCast([...new Set(all.map((m) => m.def).concat(WOOPER))].filter((d) => d?.src));
  const names = SKY_VISITORS[night ? "mountains" : "pond"];
  const ready = names.map(async ([name, meters], index) => {
    const def = await visitorArt(name);
    return def && make(120 + index, name, 20, def, visitorHeight(name, meters), "fly", {
      zone: [0.08, 0.92, 0.18, 0.55], pace: .55, visitor: true,
    });
  });
  const loaded = Promise.all([fallback, Promise.all(ready)]).then(([, visitors]) => {
    rotation = visitors.filter(Boolean);
    if (rotation.length) here = rotation.slice(0, 2);
  });
  let next = 2, dwell = 1400;


  const HEAP = night ? ["#8796b4", { back: true, c2: "#4c5a78" }] : ["#ffffff", { back: true, c2: "#a3c2de" }];
  const small = () => clamp(A.W / (A.H * 1.05), 0.5, 1);
  function fit(m) { m.h = m.tall * A.H * small() * (m.grow ?? 1); if (m.visitor) m.h = min(m.h, A.W * .38 * m.def.h / m.def.w); m.k = m.h / m.def.h; m.w = m.def.w * m.k; }
  const wide = (m) => (m === pair ? max(m.w, m.h) : m.w), reach = (m) => (wide(m) + m.h) / 4;
  const zone = (m) => { const z = m.zone, x0 = z[0] * A.W + m.w * 0.5, x1 = z[1] * A.W - m.w * 0.5; return [min(x0, x1), max(x0, x1), max(z[2] * A.H, 72 + m.h * 0.5), z[3] * A.H]; };
  // Where somebody who sits has its feet
  const ground = (m, x = m.x) => (night ? sky.crest(x) + m.h * 0.05 : (sky.islands[m.isle]?.top(x) ?? A.H * 0.8) + m.h * 0.1);
  const seatX = (m) => (night ? sky.X(m.spot) : sky.islands[m.isle].x + sky.islands[m.isle].w * m.spot);

  function size() {
    for (const m of [...(rotation.length ? here : all), pair]) if (m) {
      const ox = m.x, oy = m.y; fit(m); m.act = m.held = m.toss = m.lift = null;
      if (m.kind === "sit") { m.x = seatX(m); m.y = ground(m) - m.h / 2; }
      else if (!placed || !m.lw) { const [a, b, c, d] = zone(m); m.x = m.x0 ? m.x0 * A.W : a + random() * (b - a); m.y = c + random() * (d - c); m.to = null; }
      else { m.x = ox / m.lw * A.W; m.y = oy / m.lh * A.H; m.to = null; }
      m.lw = A.W; m.lh = A.H;
    }
    // (nobody starts out on top of anybody)
    if (!placed) for (let n = 0; n < 60; n++) for (const m of here) if (m.kind !== "sit" && here.some((o) => o !== m && near(m, o, 1.25))) { const [a, b, c, d] = zone(m); m.x = a + random() * (b - a); m.y = c + random() * (d - c); }
    placed = true;
  }
  // (never two of the same: whoever's carrying WOOPER isn't also out by itself)
  const twin = (m) => m !== pair && m.kind !== "sit" && !!pair && pair.def === m.def, out = () => here.filter((m) => !twin(m));
  const near = (m, o, k = 1) => hypot(m.x - o.x, m.y - o.y) < (reach(m) + reach(o)) * k;

  /* ---------- What each of them does ---------- */
  // c: p how far through, x, y its middle, s its height, d which way it faces, w its width
  const every = (m, n) => { const i = floor(m.act.p * m.act.long / n); if (m.act.n === i) return false; m.act.n = i; return true; };
  const once = (m, k, on) => { if (!on || m.act[k]) return false; return m.act[k] = true; };
  const pan = (m) => (m.x / A.W) * 2 - 1;
  const rainbow = (x, y, r, a, from = PI * 1.04, to = TAU - 0.12) => RAIN.forEach((c, i) => fx.oval(x, y, r * (1 - i * 0.055), r * 0.82 * (1 - i * 0.055), from, to, c, r * 0.075, a * 0.9, { band: 0.62, back: true }));
  const hose = (x, y, d, s, k0, k1, a) => fx.path((k) => [x + d * s * 1.9 * k, y - s * 1.5 * k * (1 - k) * 1.6 + s * 0.5 * k * k], k0, k1, "#6fbcf2", s * 0.09, { wide: 1, flow: t * 1.6, core: "#ffffff", a });
  const puffs = (x, y, n, s) => fx.spray(n, (i, k, r) => { const mid = 1 - abs(k - 0.5) * 1.6; return { x: x + (k - 0.5) * s * 0.9, y: y - s * 0.1 * mid * random(), vx: (k - 0.5) * 4.2, vy: -0.6 - mid * (1.4 + r * 1.6), drag: 0.9, g: 0.04, prop: "nimbus", wide: s * (0.16 + mid * 0.16 + r * 0.12), c: HEAP[0], c2: HEAP[1].c2, life: 14 + r * 14, grow: 1 }; });
  const MOVES = {
    Togepi: [
      ["used Metronome!", 46, (m, p, x, y, s) => {
        m.pose = { wave: 1, rot: 0.1 * sin(p * TAU * 4), dy: -0.05 * abs(sin(p * PI * 6)) };
        if (p < 0.5 && every(m, 5)) { sfx("select"); fx.add({ x: x + s * 0.42, y: y - s * 0.4, vx: 0.8, vy: -2.2, sway: random() * 6, prop: m.act.n % 2 ? "note" : "notes", wide: s * 0.2, c: RAIN[m.act.n % 6], life: 24, grow: 1 }); }
        if (once(m, "burst", p > 0.52)) { const what = ["star", "blossom", "heart", "bubble"][floor(random() * 4)]; sfx("hatch", undefined, pan(m)); fx.spray(16, (i, k, r) => ({ x, y: y - s * 0.2, vx: cos(k * TAU) * (3 + r * 1.6), vy: sin(k * TAU) * (3 + r) - 1, g: 0.09, drag: 0.94, vr: 0.1, prop: what, wide: s * (0.16 + r * 0.12), c: RAIN[i % 6], c2: "#ffffff", life: 28 })); }
      }],
      ["bounced on its cloud!", 54, (m, p, x, y, s) => {
        const n = min(2, floor(p * 3)), q = p * 3 - n, up = [0.7, 1.1, 1.6][n]; m.pose = { dy: -up * 4 * q * (1 - q), rot: n === 2 ? TAU * ease(q) * -m.dir : 0, sy: 1 - 0.24 * (hump(q, 0, 0.12) + hump(q, 0.9, 1)), startle: q > 0.2 && q < 0.8, mid: 1 };
        if (m.act.hop !== n) { m.act.hop = n; sfx("pop", undefined, pan(m)); sky.islands[m.isle]?.push(5 + n * 2); puffs(m.x, ground(m), 5 + n * 2, s * 1.1); }
      }],
    ],
    Pelipper: [
      ["dropped off the mail!", 60, (m, p, x, y, s, d, w) => {
        const to = here.find((o) => o.id === 101), bill = [x + d * w * 0.3, y - s * 0.12]; m.pose = { rot: -d * 0.16 * hump(p, 0, 0.35), dy: -0.05 * hump(p, 0, 0.35) };
        if (once(m, "off", p > 0.18)) { sfx("mailoff", undefined, pan(m)); m.act.end = to && to !== m && !to.held ? [to.x, to.y - to.h * 0.62] : [x + d * A.W * 0.3, y + s * 0.4]; }
        if (m.act.end && p < 0.8) { const k = ease(seg(p, 0.18, 0.76)), [ex, ey] = m.act.end; fx.prop("mail", bill[0] + (ex - bill[0]) * k, bill[1] + (ey - bill[1]) * k - sin(k * PI) * A.H * 0.16 + sin(p * 40) * 3, s * 0.24, "#fffdf2", { rot: 0.22 * sin(p * 22), c2: "#e4576e" }); }
        if (once(m, "in", p > 0.78) && to && !to.held) { sfx("tray"); to.vsq -= 0.12; fx.spray(5, (i, k) => ({ x: to.x + (k - 0.4) * to.w, y: to.y - to.h * 0.5, vx: (k - 0.4) * 1.6, vy: -1.5, sway: i + 1, prop: "heart", wide: to.h * 0.2, c: "#ff86a8", life: 26, grow: 1 })); }
      }],
      ["used Hydro Pump and made a rainbow!", 66, (m, p, x, y, s, d, w) => {
        const k = seg(p, 0.08, 0.34), a = 1 - seg(p, 0.56, 0.68); m.pose = { rot: d * 0.12 * hump(p, 0, 0.6), sx: 1 + 0.05 * sin(p * 60) * (p < 0.6) };
        if (k > 0 && a > 0) { hose(x + d * w * 0.34, y - s * 0.16, d, s, seg(p, 0.5, 0.68), k, a); if (every(m, 8)) sfx("splash", 9, pan(m)); }
        const b = min(seg(p, 0.3, 0.5), 1 - seg(p, 0.82, 1)); if (b > 0) { rainbow(x + d * s * 1.45, y + s * 0.3, s * 1.25, b); if (once(m, "shine", b > 0.9)) sfx("shiny"); }
      }],
    ],
    Jumpluff: [
      ["used Cotton Spore!", 44, (m, p, x, y, s) => {
        const e = hump(p); m.pose = { sx: 1 + 0.13 * e, sy: 1 + 0.1 * e, rot: 0.16 * sin(p * TAU * 2) };
        if (p < 0.75 && every(m, 2)) { const q = random() * TAU; fx.add({ x: x + cos(q) * s * 0.35, y: y - s * 0.1 + sin(q) * s * 0.4, vx: cos(q) * 1.8, vy: sin(q) * 1.4 - 0.4, drag: 0.95, sway: q, prop: "puff", wide: s * (0.14 + random() * 0.2), c: random() < 0.6 ? "#fffbe8" : "#f1e6b4", life: 34, grow: 1 }); if (m.act.n % 5 === 0) sfx("bubble", undefined, pan(m)); }
      }],
      ["rode the tailwind!", 58, (m, p, x, y, s, d) => {
        const q = p * TAU * 2, e = hump(p); m.pose = { dx: sin(q) * 1.1 * e, dy: -1.1 * e, rot: q, mid: 1 }; if (once(m, "go", true)) sfx("glide");
        for (const o of [0, PI]) fx.path((k) => [m.x + sin(q - k * 2.4 + o) * s * (1.1 + k * 0.4) * e, m.y - s * (1.1 * e) + (k - 0.4) * s * 1.5 + cos(q - k * 2.4 + o) * s * 0.24], 0, 1, "#e3f4ff", s * 0.06, { a: 0.75 * e });
      }],
    ],
    Mantine: [
      ["looped the loop!", 50, (m, p, x, y, s, d) => {
        const q = TAU * ease(p), r = 1.3; m.pose = { dx: d * sin(q) * r, dy: -(1 - cos(q)) * r * 0.8, rot: -d * q, mid: 1 }; if (once(m, "go", true)) sfx("glide");
        for (let i = 0; i < 3; i++) sky.streak(x, y, s * 0.12);
        if (every(m, 3)) fx.add({ x, y, vy: -0.8, sway: random() * 6, prop: "bubble", wide: s * (0.1 + random() * 0.12), c: "#cfefff", life: 30, grow: 1 });
      }],
      ["used Bubble Beam!", 44, (m, p, x, y, s, d, w) => {
        m.pose = { rot: -d * 0.12 * hump(p) };
        if (p < 0.74 && every(m, 2)) { if (m.act.n % 2) sfx("bubble", undefined, pan(m)); fx.add({ x: x + d * w * 0.34, y: y + s * 0.12, vx: d * (4.6 + random() * 2), vy: (random() - 0.4) * 1.9, drag: 0.955, sway: random() * 6, prop: "bubble", wide: s * (0.12 + random() * 0.24), c: random() < 0.5 ? "#bfe9ff" : "#e6dcff", life: 36, grow: 1 }); }
      }],
    ],
    Swablu: [
      ["sang from up in the clouds!", 56, (m, p, x, y, s, d) => {
        m.pose = { rot: 0.14 * sin(p * TAU * 3), dy: -0.12 * abs(sin(p * TAU * 1.5)) }; if (once(m, "go", true)) sfx("cry", "altaria");
        if (p < 0.8 && every(m, 5)) fx.add({ x: x + d * s * 0.55, y: y - s * 0.25, vx: d * (2.4 + random()), vy: -0.9 - random() * 1.5, sway: random() * 6, prop: m.act.n % 3 ? "note" : "notes", wide: s * 0.42, c: ["#ffd45c", "#ff8fbd", "#8fe3c4"][m.act.n % 3], life: 36, grow: 1 });
        for (const o of here) if (o.kind === "sit") o.pose.rot = (o.pose.rot || 0) + 0.07 * sin(p * TAU * 3) * hump(p);
      }],
      ["dived into the clouds and came up wearing one!", 70, (m, p, x, y, s, d, w) => {
        const far = max(1.2, (A.H * 0.99 - m.y) / s), dip = ease(seg(p, 0.05, 0.3)) - ease(seg(p, 0.4, 0.62)); m.pose = { dy: dip * far, rot: d * (0.6 * hump(p, 0.02, 0.3) - 0.5 * hump(p, 0.4, 0.62)) };
        if (once(m, "in", p > 0.27)) { sfx("splash", 4, pan(m)); puffs(m.x, A.H * 0.93, 8, s * 1.8); } if (once(m, "out", p > 0.45)) { sfx("pop"); puffs(m.x, A.H * 0.93, 8, s * 1.8); }
        if (p > 0.4 && p < 0.96) fx.prop("cloud", x - d * w * 0.04, y - s * 0.5, s * 0.72 * min(1, seg(p, 0.96, 0.88) || 1), "#ffffff", { rot: 0.08 * sin(p * 30) });
      }],
    ],
    Lugia: [["used Aeroblast!", 60, (m, p, x, y, s, d, w) => {
      m.pose = { rot: -d * 0.16 * hump(p, 0, 0.35) }; if (once(m, "go", true)) sfx("cry", "lugia"); const k = seg(p, 0.3, 0.6), a = 1 - seg(p, 0.75, 0.95);
      if (k > 0 && a > 0) for (const o of [0, PI]) fx.path((q) => [x + d * (w * 0.4 + q * A.W * 0.42), y - s * 0.16 + sin(q * 15 - t * 1.4 + o) * s * (0.05 + q * 0.2)], 0, k, o ? "#bfe4ff" : "#ffffff", s * 0.055, { wide: 1, flow: t * 2, core: "#ffffff", a });
      if (k > 0 && a > 0) for (let i = 0; i < 5; i++) sky.streak(x + d * (w * 0.4 + random() * k * A.W * 0.42), y - s * 0.16 + (random() - 0.5) * s * 0.4, s * 0.05);
    }]],
    Cleffa: [
      ["made a wish, and a star heard it!", 60, (m, p, x, y, s) => {
        m.pose = { dy: -0.06 * abs(sin(p * PI * 4)), rot: 0.08 * sin(p * TAU * 2), wave: 1 };
        if (p < 0.34) for (let i = 0; i < 6; i++) { const q = i / 6 * TAU + p * 9, r = s * (1.1 - p * 1.8); fx.now({ x: x + cos(q) * r, y: y - s * 0.1 + sin(q) * r * 0.8, prop: "star", wide: s * 0.36, c: "#ffe88a", c2: "#ffffff", rot: q }); }
        // (and one comes down to it)
        if (p > 0.6 && p < 0.86) { const q = seg(p, 0.6, 0.86), k = q * q; fx.now({ x: x + s * 1.9 * (1 - k), y: y - s * 0.62 - s * 2.4 * (1 - k), prop: "star", wide: s * 0.62, c: "#ffe88a", c2: "#ffffff", rot: p * 14 }); }
        if (once(m, "caught", p > 0.86)) { sfx("select"); m.vsq -= 0.16; fx.spray(12, (i, k, r) => ({ x, y: y - s * 0.6, vx: cos(k * TAU) * (2.2 + r), vy: sin(k * TAU) * (2.2 + r), drag: 0.93, vr: 0.12, prop: "star", wide: s * (0.18 + r * 0.14), c: ["#ffe88a", "#cfe0ff", "#ffc4e6"][i % 3], c2: "#ffffff", life: 24 })); }
        if (once(m, "wish", p > 0.36)) { sfx("shiny"); sky.shoot(m.x + A.W * 0.14, A.H * 0.2); } if (once(m, "more", p > 0.6)) { sky.shoot(m.x - A.W * 0.16, A.H * 0.14); sky.shoot(); }
      }],
      ["danced under the stars!", 60, (m, p, x, y, s) => {
        const q = p * 5 % 1, n = floor(p * 5); m.pose = { dy: -0.62 * 4 * q * (1 - q), dx: 0.35 * sin(p * TAU * 2.5) * hump(p), rot: (n % 2 ? 1 : -1) * 0.2 * sin(q * PI), sy: 1 - 0.14 * hump(q, 0, 0.16) };
        if (m.act.hop !== n) { m.act.hop = n; sfx("select"); fx.spray(7, (i, k, r) => ({ x: x + (k - 0.5) * s, y: ground(m), vx: (k - 0.5) * 3, vy: -1.4 - r, g: 0.1, vr: 0.1, prop: "star", wide: s * (0.12 + r * 0.1), c: ["#ffe88a", "#cfe0ff", "#ffc4e6"][i % 3], c2: "#ffffff", life: 24 })); }
      }],
    ],
    Noctowl: [
      ["used Hypnosis!", 50, (m, p, x, y, s) => {
        m.pose = { rot: 0.08 * sin(p * TAU * 2) };
        for (let j = 0; j < 4; j++) { const q = p * 2.4 - j * 0.26; if (q > 0 && q < 1.2) fx.oval(x, y - s * 0.16, s * (0.16 + q * 0.8), s * (0.14 + q * 0.66), 0, TAU, j % 2 ? "#ffc4e6" : "#cdb8ff", s * 0.07, min(1, 1.25 - q)); }
        if (every(m, 15)) sfx("hoot", undefined, pan(m));
      }],
      ["swept up a trail of stardust!", 60, (m, p, x, y, s, d) => {
        const q = TAU * ease(p); m.pose = { dx: d * sin(q) * 2.2, dy: 0.7 * sin(q * 2), rot: d * 0.5 * cos(q * 2) * hump(p) }; if (once(m, "go", true)) sfx("glide");
        for (let i = 0; i < 3; i++) sky.streak(x, y + s * 0.2, s * 0.1, [255, 240, 196]); if (every(m, 3)) fx.add({ x, y: y + s * 0.2, vy: 0.5, sway: random() * 6, prop: "star", wide: s * (0.08 + random() * 0.1), c: "#ffe88a", c2: "#ffffff", life: 26 });
      }],
    ],
    Braviary: [
      ["used Air Slash!", 46, (m, p, x, y, s, d) => {
        m.pose = { rot: d * 0.24 * sin(p * TAU * 3) }; if (p < 0.85 && every(m, 13)) { m.act.at = p; sfx("cry", "braviary", pan(m)); }
        const q = (p - (m.act.at || 0)) * 3.6; fx.arc(x + d * s * (0.4 + q * 1.7), y, s * (0.32 + q * 0.32), (d > 0 ? 0 : PI) - 1, (d > 0 ? 0 : PI) + 1, "#e9f4ff", 18, 5, max(0, 1.1 - q));
      }],
      ["dropped out of the sky and pulled up!", 56, (m, p, x, y, s, d) => {
        const k = ease(seg(p, 0.12, 0.45)) - ease(seg(p, 0.5, 1)); m.pose = { dy: -0.5 * hump(p, 0, 0.2) + k * 1.8, rot: d * (0.95 * hump(p, 0.1, 0.5) - 0.5 * hump(p, 0.5, 0.95)), amp: p > 0.12 && p < 0.48 ? 0 : 1 }; if (once(m, "go", p > 0.12)) sfx("sink");
        if (p > 0.14 && p < 0.7) for (let i = 0; i < 4; i++) sky.streak(x + (random() - 0.5) * s * 0.5, y - s * 0.2, s * 0.08);
      }],
    ],
    Articuno: [
      ["brought the northern lights!", 80, (m, p, x, y, s) => {
        m.pose = { rot: 0.05 * sin(p * TAU * 2), dy: -0.2 * hump(p), amp: 1 }; if (once(m, "go", true)) { sfx("northwind"); sky.veil(200); }
        if (p < 0.8 && every(m, 3)) fx.add({ x: x + (random() - 0.5) * s * 1.4, y: y + s * 0.3, vy: 0.9, sway: random() * 6, ch: "*", c: "#e2f6ff", size: 15, life: 40 });
      }],
      ["used Powder Snow!", 60, (m, p, x, y, s, d) => {
        m.pose = { rot: -d * 0.14 * hump(p), amp: 1 }; if (once(m, "go", true)) sfx("cry", "articuno");
        if (p < 0.8) fx.spray(2, (i, k, r) => ({ x: x + d * s * 0.2, y: y - s * 0.1, vx: d * (2 + r * 4), vy: (random() - 0.2) * 2.6, drag: 0.97, sway: random() * 6, ch: "*o.+"[floor(random() * 4)], c: r < 0.5 ? "#ffffff" : "#b7e4ff", size: 13 + r * 10, life: 34 }));
      }],
    ],
    // WOOPER and whoever it rides
    pair: [
      ["did a loop together!", 54, (m, p, x, y, s, d) => {
        const q = TAU * ease(p), r = 1.05; m.pose = { dx: d * sin(q) * r, dy: -(1 - cos(q)) * r * 0.62, rot: -d * q, mid: 1, amp: 1, happy: 1 }; if (once(m, "go", true)) sfx("glide");
        for (let i = 0; i < 4; i++) sky.streak(x, y + s * 0.1, s * 0.08);
      }],
      [night ? "watched the stars come down!" : "painted a rainbow!", 66, (m, p, x, y, s, d) => {
        const b = seat(m), k = seg(p, 0.08, 0.32), a = 1 - seg(p, 0.54, 0.66), u = RIDER * A.H * small(), mouth = [b.x + d * u * 0.34, b.y - u * 0.58]; m.pose = { happy: 1, rot: -d * 0.08 * hump(p, 0, 0.6), amp: 1 };
        if (k > 0 && a > 0) { hose(...mouth, d, u * 1.35, seg(p, 0.48, 0.66), k, a); if (every(m, 8)) sfx("splash", 7, pan(m)); }
        const e = min(seg(p, 0.28, 0.48), 1 - seg(p, 0.82, 1));
        if (e > 0 && !night) rainbow(mouth[0] + d * u * 1.6, mouth[1] + u * 0.6, u * 1.5, e);
        if (night && p > 0.3 && p < 0.85 && random() < 0.7) fx.add({ x: mouth[0] + d * u * (1 + random() * 2), y: mouth[1] - u * 0.6 + random() * u, vy: 1.1, vx: d * 0.5, vr: 0.12, prop: "star", wide: u * (0.12 + random() * 0.16), c: "#ffe88a", c2: "#ffffff", life: 30 });
        if (once(m, "shine", e > 0.9)) sfx("shiny");
      }],
    ],
  };
  const title = (m) => (m === pair ? "WOOPER and " : "") + m.name.toUpperCase();
  const generic = [["rode the breeze!", 32, (m) => {
    if (once(m, "puff", true)) puffs(m.x, m.y + m.h * .3, 4, m.h);
  }]];
  const moves = (m) => m === pair ? MOVES.pair : MOVES[m.name] || generic;
  function perform(m, n) {
    const list = moves(m); m.did = n ?? (m.did + 1) % list.length;
    const [line, long, run] = list[m.did]; m.act = { p: 0, long, run, n: -1 }; m.to = null; lead = 480 + random() * 420;
    return title(m) + " " + line;
  }
  function greet(m) {
    if (!m?.box || m.leaving || m.held) return;
    sfx(rotation.includes(m) ? "pop" : m.name === "Noctowl" ? "hoot" : "cry", m.cry || (rotation.includes(m) ? undefined : "wooper"), pan(m)); hurt("vale" + m.id);
    m.vsq -= 0.16;
    if (A.quiet) { say(title(m) + " " + moves(m)[0][0]); return; }
    if (m.act || m.toss || m.lift) return;
    say(perform(m));
  }

  /* ---------- Getting about ---------- */
  function travel(m, dt) {
    const [x0, x1, y0, y1] = zone(m), top = (m.pace * m.w) / 12 * 1.5;
    if (m.kind === "drift") {
      // (on the wind, from one side to the other, and round again)
      const want = m.h * 0.018 * (1 + 0.5 * sin(t * 0.02 + m.t0)), mid = (y0 + y1) / 2; m.vx += (want - m.vx) * 0.05 * dt; m.vy += ((mid + sin(t * 0.017 + m.t0) * (y1 - y0) * 0.4 - m.y) * 0.004 - m.vy * 0.12) * dt;
      if (m.x > A.W + m.w) { m.x = -m.w; m.vx = want; }
    } else if (m.leaving) { m.vx += (m.dir * top * 2.2 - m.vx) * 0.05 * dt; m.vy += (-top * 0.5 - m.vy) * 0.05 * dt; if (abs(m.x - A.W / 2) > A.W / 2 + m.w) { here = here.filter((o) => o !== m); m.leaving = false; m.box = null; } }
    else {
      if (m.to && hypot(m.to[0] - m.x, m.to[1] - m.y) < m.w * 0.3) { m.to = null; m.rest = random() < 0.55 ? 0 : 30 + random() * 70; }
      if (!m.to && (m.rest -= dt) <= 0) {
        // (somewhere it can get to without going through anybody)
        for (let i = 0; i < 24 && !m.to; i++) {
          const x = x0 + random() * (x1 - x0), y = y0 + random() * max(1, y1 - y0), L = hypot(x - m.x, y - m.y); if (L < m.w * (i < 12 ? 1.1 : 0.4) && x1 - x0 > m.w) continue;
          if (out().concat(pair || []).every((o) => { if (o === m || !o.box) return true; const k = clamp(((o.x - m.x) * (x - m.x) + (o.y - m.y) * (y - m.y)) / (L * L || 1), 0, 1); return hypot(m.x + (x - m.x) * k - o.x, m.y + (y - m.y) * k - o.y) > (reach(m) + reach(o)) * 1.05; })) m.to = [x, y];
        }
        if (!m.to) m.rest = 12;
      }
      const dx = m.to ? m.to[0] - m.x : 0, dy = m.to ? m.to[1] - m.y : sin(t * 0.07 + m.t0) * 2, L = hypot(dx, dy) || 1, go = m.to ? top * min(1, L / (m.w * 0.9) + 0.25) : 0.2;
      m.vx += ((dx / L) * go - m.vx) * 0.07 * dt; m.vy += ((dy / L) * go * 0.8 - m.vy) * 0.07 * dt;
    }
    // A moving visitor climbs on its power stroke and banks into its turn.
    // Apply acceleration to its flight path so its painted body and grab target stay together.
    if (m.visitor && !m.leaving && !A.quiet) {
      const speed = hypot(m.vx, m.vy);
      const glide = m.name === "Emolga" || m.name === "Dragapult";
      const floating = m.name === "Minior";
      const beat = m.ph * (floating ? .34 : glide ? .52 : 1);
      const lift = sin(beat) * m.h * (floating ? .0012 : .0021);
      const bank = clamp((m.vx - (m.previousVX ?? m.vx)) / max(1, top), -.4, .4);
      m.previousVX = m.vx;
      m.vy += (lift + (clamp(m.y, y0, y1) - m.y) * .035) * dt;
      m.pose.rot = bank * .42 + sin(beat) * (floating ? .09 : .024);
      m.pose.sy = 1 + sin(beat) * (glide || floating ? .006 : .019) * min(1, speed / max(1, top));
    }
    // (they give each other room)
    for (const o of out().concat(pair || [])) if (o !== m && o.box && !o.held) { const X = m.x - o.x, Y = m.y - o.y, L = hypot(X, Y) || 1, close = (reach(m) + reach(o)) * 1.12 - L; if (close > 0) { const f = min(1.6, close * 0.03) * dt; m.vx += (X / L) * f; m.vy += (Y / L) * f; } }
    m.x += m.vx * dt; m.y += m.vy * dt;
    if (!m.leaving && m.kind !== "drift") { m.x = clamp(m.x, min(x0, m.x + 1.2 * dt), max(x1, m.x - 1.2 * dt)); }
    if (abs(m.vx) > top * 0.16 && !m.turning) m.dir = sign(m.vx);
  }
  // Thrown, dropped, caught by a cloud and carried home
  function fall(m, dt) {
    const T = m.toss; T.vy += 0.9 * (A.H / 860) * dt * (m.kind === "sit" ? 1 : 0.4); T.spin *= Math.pow(0.97, dt); T.n += dt;
    m.x += T.vx * dt; m.y += T.vy * dt; m.rot += T.spin * dt;
    if (m.x < m.w / 2 || m.x > A.W - m.w / 2) { m.x = clamp(m.x, m.w / 2, A.W - m.w / 2); T.vx *= -0.6; m.vsq -= 0.12; sfx("pop"); }
    if (m.kind !== "sit") { T.vx *= Math.pow(0.95, dt); T.vy *= Math.pow(0.95, dt); if (T.n > 16) { m.toss = null; m.vx = T.vx; m.vy = T.vy; m.rest = 10; } return; }
    const foot = m.y + m.h / 2, down = T.vy > 0;
    if (!night && down) for (const [i, I] of sky.islands.entries()) { const top = I.top(m.x); if (top != null && m.x > I.x + I.w * 0.2 && m.x < I.x + I.w * 0.8 && foot >= top && foot < top + 60 && !here.some((o) => o !== m && o.kind === "sit" && o.isle === i && abs(o.x - m.x) < (o.w + m.w) * 0.5)) { m.toss = null; m.isle = i; m.spot = (m.x - I.x) / I.w; I.push(min(12, 3 + T.vy * 0.5)); m.vsq -= 0.2; sfx("pop"); puffs(m.x, top, 7, m.h); return; } }
    if (down && foot > (night ? min(A.H * 0.94, sky.crest(m.x)) : A.H * 0.9)) { m.toss = null; m.vsq -= 0.2; m.lift = { p: 0, from: [m.x, m.y] }; sfx("bubble"); say("A little cloud caught " + title(m) + "."); }
  }
  function carried(m, dt) {
    const L = m.lift; if (L.p === 0) { while (!night && here.some((o) => o !== m && o.kind === "sit" && o.isle === m.isle && abs(seatX(o) - seatX(m)) < (o.w + m.w) * 0.5)) m.isle = (m.isle + 1) % 3; }
    L.p += dt / 38; const x = seatX(m), y = ground(m, x) - m.h / 2, k = ease(L.p); m.x = L.from[0] + (x - L.from[0]) * k; m.y = L.from[1] + (y - L.from[1]) * k - sin(k * PI) * A.H * 0.12; m.dir = sign(x - L.from[0]) || 1;
    fx.prop("nimbus", m.x, m.y + m.h * 0.52, m.w * 1.5, ...HEAP);
    if (L.p >= 1) { m.lift = null; puffs(m.x, m.y + m.h / 2, 6, m.h); }
  }

  function advance(dt, now) {
    t = now;
    for (const m of out().concat(pair || [])) {
      m.pose = {};
      m.ph += dt * (m.act || m.vy < -0.4 ? 0.62 : 0.42) * (m.name === "Swablu" || m.name === "Wingull" ? 1.5 : 1);
      m.vsq += (-m.sq * 0.3 - m.vsq * 0.28) * dt; m.sq = clamp(m.sq + m.vsq * dt, -0.3, 0.3);
    }
    for (const m of out().concat(pair || [])) {
      if (m.guided) continue;
      const free = !m.held && !m.toss && !m.lift;
      if (m.held) { m.rot += (clamp(-(m.held.vx || 0) * 0.02, -0.5, 0.5) - m.rot) * min(1, 0.3 * dt); m.pose = { happy: 1, amp: 1, startle: 1 }; }
      else if (m.toss) fall(m, dt); else if (m.lift) carried(m, dt);
      else if (m.kind === "sit") { m.x = seatX(m); m.y = ground(m) - m.h / 2; m.rot *= Math.pow(0.8, dt); if ((m.rest -= dt) < 0) { m.rest = 120 + random() * 240; if (random() < 0.5) m.dir = -m.dir; m.vsq -= 0.08; } }
      else if (!m.act) travel(m, dt);
      if (free && m.kind !== "sit") { const lean = m.kind === "drift" ? 0.12 * sin(t * 0.06 + m.t0) : clamp(m.vy * 0.05, -0.3, 0.3) * m.dir; m.rot = m.rot % TAU; m.rot += (lean - m.rot) * min(1, 0.14 * dt); }
      m.s += clamp(m.dir - m.s, -0.2 * dt, 0.2 * dt); m.amp += ((m.act || m.held || m.vy < -0.3 ? 1 : 0.42 + 0.4 * sin(t * 0.02 + m.t0)) - m.amp) * 0.1 * dt;
      if (m.act) {
        m.act.p += dt / m.act.long; if (m.act.p >= 1) { m.act = null; if (m.kind !== "sit") m.rot = 0; continue; }
        const was = m.pose; m.act.run(m, m.act.p, ...middle(m), m.h, m.dir, m.w); if (m.pose === was) m.pose = { ...was };
      }
    }
    // (somebody going at any speed leaves a trail)
    for (const m of out().concat(pair || [])) if (m.kind === "fly" && !m.act && hypot(m.vx, m.vy) > m.w * 0.035 && (m === pair || m.rare || m.name === "Mantine")) sky.streak(m.x - m.dir * m.w * 0.4, m.y + m.h * 0.12, m.h * 0.035);
  }
  // About once a minute, somebody does something by itself; and somebody rare may come by
  function step() {
    if (here.some((m) => m.held || m.act) || pair?.act || pair?.held) return;
    if (--lead <= 0) { const list = out().concat(pair || []).filter((m) => m !== last && m.box && !m.toss && !m.lift && !m.leaving); last = list[floor(random() * list.length)]; if (last) perform(last); else lead = 30; }
    if (rotation.length) {
      if (here.length < Math.min(2, rotation.length)) {
        const incoming = rotation[next++ % rotation.length];
        enter(incoming);
        dwell = 1400 + random() * 500;
      } else if (rotation.length > here.length && --dwell <= 0 && !here.some(m => m.leaving)) {
        const departing = here[0];
        if (!departing.held && !departing.toss && !departing.act) {
          departing.dir = departing.x < A.W / 2 ? -1 : 1;
          departing.leaving = true;
        }
      }
      return;
    }
    const who = all.find((m) => m.rare);
    if (--rare <= 0 && who.def !== pair?.def) {
      if (here.includes(who)) { who.leaving = true; rare = 2400 + random() * 1800; } else visit();
    }
  }
  function enter(m) {
    fit(m); m.dir = random() < 0.5 ? 1 : -1; m.s = m.dir; m.x = m.dir > 0 ? -m.w * 0.7 : A.W + m.w * 0.7; m.y = A.H * 0.28; m.vx = m.vy = 0; m.to = [A.W * 0.5, A.H * 0.26]; m.leaving = false; here = here.concat(m);
  }
  function visit() {
    if (rotation.length) return;
    const m = all.find((o) => o.rare);
    if (here.includes(m) || pair?.name === m.name) return;
    rare = 700;
    enter(m);
    sfx("cry", m.cry); say("Oh! " + title(m) + (night ? " came down out of the stars!" : " came up through the clouds!"));
  }

  /* ---------- Painting them ---------- */
  function middle(m) { const P = m.pose || {}; return [m.x + (P.dx || 0) * m.h, m.y + (P.dy || 0) * m.h]; }
  function seat(m) {
    const [x, y] = middle(m), [u, v] = m.seat, q = m.rot + (m.pose.rot || 0), a = -(u - 0.5) * m.w * (m.s < 0 ? -1 : 1), b = (v - 0.5) * m.h;
    return { x: x + a * cos(q) - b * sin(q), y: y + a * sin(q) + b * cos(q), q };
  }
  const look = (m, more) => ({ t: t + m.t0, ph: m.ph, amp: m.pose.amp ?? m.amp, flap: sin(m.ph) * (m.pose.amp ?? m.amp), beat: sin(m.ph * 1.6), fly: 1, phase: t * 0.16, wind: 0.3, step: null, walk: null, swing: 0, look: 0, effort: m.act ? 0.6 : 0.2, visible: 1, wave: m.pose.wave, startle: m.pose.startle, blink: (t + m.t0) % 62 < 2, mood: m.pose.happy ? "happy" : "idle", ...more });
  function paint(m, X, Y) {
    if (!m.def || twin(m)) { m.box = null; return; }
    const P = m.pose, [x, y] = middle(m), right = m.s > 0, sit = m.kind === "sit" && !P.mid && !m.held, sq = m.sq + (m.kind === "sit" ? 0.014 * sin(t * 0.13 + m.t0) : 0);
    const sx = max(0.62, abs(m.s)) * (P.sx ?? 1) * (1 - sq * 0.7), sy = (P.sy ?? 1) * (1 + sq);
    if (m.pad) m.def.pad = m.def.h * 0.8;
    if (m === pair && m.how !== "fly" && !m.carry) fx.prop("nimbus", x + X, y + m.h * 0.5 + Y, m.w * 0.9 + m.h * 0.45, ...HEAP);
    A.actor(m.def, x - m.w / 2 + X, y - m.h / 2 + Y, m.k, look(m), { flip: right, rot: m.rot + (P.rot || 0), sx, sy, mid: !sit });
    if (m === pair && !m.alone) rider(seat(m), right, X, Y, P.happy);
    m.box = X || Y ? null : [x - (m.w * sx) / 2, y - m.h / 2 - (m === pair ? m.h * 0.2 : 0), m.w * sx, m.h * (m === pair ? 1.2 : 1)];
  }
  function rider({ x, y, q }, right, X = 0, Y = 0, happy) {
    const def = pair?.wooper || WOOPER, h = RIDER * A.H * small() * (pair?.wg ?? 1), k = h / def.h, own = def === WOOPER;
    A.actor(def, x - (def.w * k) / 2 + X, y - h * 0.96 + Y, k, { t, walk: null, mood: happy ? "happy" : "idle", blink: t % 57 < 2 }, { flip: right !== own, rot: q });
  }
  // X, Y: how far off the whole sky is, while it's coming or going
  // lagx, lag: the clouds underfoot are nearer than the sky, so they come later. only: just whoever's carrying WOOPER ("none": everyone else)
  function draw(X = 0, Y = 0, only, lagx = 0, lag = 0) {
    const d = night ? 0.2 : 0.42;
    const order = here.slice().sort((a, b) => !!a.held - !!b.held || (a.kind === "sit" ? 0 : a.name === "Swablu" ? 2 : 1) - (b.kind === "sit" ? 0 : b.name === "Swablu" ? 2 : 1));
    if (only !== true) for (const m of order) m.kind === "sit" ? paint(m, X + lagx * d, Y + lag * d) : paint(m, X, Y);
    if (pair && only === true || pair && !only && !pair.guided) paint(pair, X, Y);
  }

  function pickup(m) { if (!m.box || m.leaving) return false; m.act = m.toss = m.lift = null; m.to = null; m.held = { x: m.x, y: m.y + m.h / 2, vx: 0, vy: 0 }; m.back = [m.x, m.y]; sfx("pop"); return true; }
  function moveHeld(m, x, y, vx = 0, vy = 0) { if (!m.held) return; x = clamp(x, m.w / 2, A.W - m.w / 2); if (abs(x - m.held.x) > 2.5) m.dir = sign(x - m.held.x); Object.assign(m.held, { x, y: clamp(y, m.h, A.H), vx, vy }); m.x = m.held.x; m.y = m.held.y - m.h / 2; }
  function release(m, cancel, vx = 0, vy = 0) {
    if (!m.held) return; m.held = null; m.vx = m.vy = 0;
    if (cancel) { [m.x, m.y] = m.back; return; }
    const most = A.W * 0.035; m.toss = { vx: clamp(vx, -most, most), vy: clamp(vy, -most, most), spin: clamp(vx * 0.012, -0.3, 0.3), n: 0 };
    if (A.quiet) { m.toss = null; if (m.kind === "sit") { m.x = seatX(m); m.y = ground(m) - m.h / 2; } }
    else if (hypot(vx, vy) > 12) sfx("glide");
  }

  // Where WOOPER and whoever it's on come in to; and everybody else out of the way of there, before they do
  const spot = () => ({ x: A.W * (sky.slim ? 0.5 : night ? 0.71 : 0.6), y: A.H * (sky.slim ? (night ? 0.36 : 0.42) : night ? 0.4 : 0.5) });
  function clear(p) {
    const s = { ...spot(), w: p.w, h: p.h }, movers = here.filter((m) => m.kind !== "sit" && !m.held);
    for (const m of movers) {
      const far = (x, y) => min(hypot(x - s.x, y - s.y) / (reach(m) + max(s.w, s.h) * 0.6), ...here.filter((o) => o !== m).map((o) => hypot(x - o.x, y - o.y) / (reach(m) + reach(o)))), [a, b, c, d] = zone(m); let best = far(m.x, m.y);
      for (let i = 0; i < 40 && best < 1.3; i++) { const x = a + random() * (b - a), y = c + random() * (d - c), k = far(x, y); if (k > best) { best = k; m.x = x; m.y = y; } }
      m.to = null;
    }
  }

  return {
    sky, spot, clear, size, advance, step, draw, loaded, greet, pickup, moveHeld, release, perform, visit, rider, seat, fit, puffs,
    get pair() { return pair; }, get all() { return here; },
    // who: { name, def, wooper, lv }, whoever's brought WOOPER up
    welcome(who) {
      const M = MOUNTS[who.name] || MOUNTS.Altaria; pair = make(100, who.name, who.lv || 30, who.def, M.tall, "fly", { cry: who.cry, wooper: who.wooper, seat: M.seat, how: M.how, pad: who.pad, zone: ROAM, pace: 0.42 });
      fit(pair); Object.assign(pair, spot()); pair.rest = 90; pair.key = who.key; return pair;
    },
    take(p) { pair = p; if (p) { p.id = 100; p.to = null; p.act = null; p.zone = ROAM; fit(p); } }, leave() { const p = pair; pair = null; return p; },
    get lively() { return here.some((m) => m.held || m.toss) || !!(pair?.held || pair?.toss); },
    visitors: () => out().concat(pair || []), name: (m) => m.name, lv: (m) => m.lv,
  };
}
