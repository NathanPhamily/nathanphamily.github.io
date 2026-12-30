// Moving sideways from the pond to the mountains and back: the view slides past a stand of pines
// close up, with the light shut out inside it, and opens on the other side. A signpost at each end.
// And up from either to the sky over it, on somebody's back (js/rise.js)
import { createVale } from "./vale.js";
import { sfx, ambience } from "./sound.js";
import { foldable } from "./fold.js";
import { createRise } from "./rise.js";

const hero = document.querySelector(".hero"), pond = document.querySelector(".pond"), root = document.documentElement;
const MS = 1900, CW = 3.6, CH = 7, calm = matchMedia("(prefers-reduced-motion: reduce)");
const cl = (t) => (t < 0 ? 0 : t > 1 ? 1 : t), ease = (t) => { t = cl(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const rnd = (n) => { const s = Math.sin(n * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
const rgb = (c, k = 1) => `rgb(${c.map((v) => Math.round(v * k)).join(" ")})`;
const el = (tag, cls, more) => Object.assign(document.createElement(tag), { className: cls }, more);
const FONT = '"JetBrains Mono", ui-monospace, monospace';

/* ---------- The signposts ---------- */
const ICON = {
  peaks: [["...a....", "..aab.a.", ".aabbabb", "abbccbcc"], { a: [255, 200, 132], b: [232, 128, 82], c: [96, 74, 112] }],
  lily: [["..wwfw..", ".wggwwww", "wgpgkwfw", "..wwww.."], { p: [250, 176, 196], g: [116, 184, 92], k: [70, 134, 76], w: [70, 156, 190], f: [196, 234, 236] }],
  cloud: [["...ww...", ".wwwwww.", "wwwwwwww", ".ssssss."], { w: [250, 252, 255], s: [168, 198, 222] }],
  star: [["...y....", ".yyyyy..", "..yyy..s", ".y...y.."], { y: [255, 224, 120], s: [226, 238, 255] }],
};
const WOOD = [[140, 94, 58], [118, 77, 48], [112, 72, 45], [106, 67, 42], [98, 61, 39], [78, 47, 33]], DARK = [38, 24, 22];
const WIDE = 33, SMALL = 18, ROWS = 6, POST = 7, TIP = [0, 2, 4, 4, 2, 0];
function cells(w, h) {
  const c = el("canvas", ""), dpr = Math.min(2, devicePixelRatio || 1), g = c.getContext("2d");
  c.width = Math.ceil(w * CW * dpr); c.height = Math.ceil(h * CH * dpr);
  c.style.width = w * CW + "px"; c.style.height = h * CH + "px";
  g.scale(dpr, dpr); g.font = `700 6px ${FONT}`; g.textBaseline = "top";
  return [c, (x, y, w1, ch, ink) => {
    if (w1) { g.fillStyle = rgb(w1); g.fillRect(x * CW, y * CH, CW + 0.4, CH + 0.4); }
    if (ch) { g.fillStyle = rgb(ink); g.fillText(ch, x * CW, y * CH); }
  }, g];
}
function sign(cls, text, label, icon, right, foot) {
  const b = el("button", "side " + cls, { type: "button" });
  b.setAttribute("aria-label", label);
  b.addEventListener("pointerenter", (e) => { warm(); if (e.pointerType === "mouse") sfx("cursor"); });
  b.addEventListener("focus", warm);
  // (on a phone the pond's is a short one, only the picture and the arrow, to keep off QUAGSIRE)
  b.fit = () => { const small = !!(right || foot) && innerWidth < 520; if (b.small !== small) { b.small = small; b.classList.toggle("side--small", small); b.replaceChildren(carve(small ? SMALL : WIDE, text, icon, right, foot)); } };
  b.fit();
  return b;
}
// A smaller one over it on the same post, for going up or down
const FLAT = 5;
function plank(cls, text, label, icon, arrow, wide) {
  const b = el("button", "side side--plank " + cls, { type: "button" }); b.setAttribute("aria-label", label);
  b.addEventListener("pointerenter", (e) => { warm(); if (e.pointerType === "mouse") sfx("cursor"); }); b.addEventListener("focus", warm);
  b.fit = () => {
    const small = innerWidth < 520; if (b.small === small) return; b.small = small; b.classList.toggle("side--small", small);
    const COLS = small ? 15 : wide, [board, put, g] = cells(COLS + 1, FLAT + 3);
    for (let y = FLAT; y < FLAT + 2; y++) for (let x = -1; x < 2; x++) put(Math.floor(COLS / 2) + x + 0.5, y + 0.5, [[112, 74, 48], [92, 59, 41], [66, 41, 33]][x + 1], x < 0 ? "[" : x > 0 ? "]" : "|", DARK);
    g.fillStyle = rgb(DARK); g.fillRect(0.5 * CW - 1.6, 0.5 * CH - 1.6, COLS * CW + 3.2, FLAT * CH + 3.2);
    for (let y = 0; y < FLAT; y++) for (let x = 0; x < COLS; x++) {
      const r = rnd(x * 11 + y * 37), w = WOOD[y], side = x === 0 || x === COLS - 1, knot = (x === 1 || x === COLS - 2) && y === 0;
      put(x + 0.5, y + 0.5, r > 0.86 ? w.map((v) => v * 1.1) : w, knot ? "o" : side ? "|" : y === 0 ? "-" : y === FLAT - 1 ? "_" : r < 0.16 ? "-" : "", w.map((v) => v * (y === 0 && !side ? 1.35 : 0.55)));
    }
    const [rows, inks] = ICON[icon]; rows.forEach((row, y) => [...row].forEach((k, x) => k !== "." && put(1.5 + x, y + 1, inks[k], "", null)));
    const hung = el("span", "side__stand", { ariaHidden: "true" }), swing = el("span", "side__board"); swing.style.width = b.style.width = (COLS + 1) * CW + "px";
    swing.append(board, el("span", "side__name", { textContent: text }), el("span", "side__arrow", { textContent: arrow })); hung.append(swing); b.replaceChildren(hung);
  };
  b.fit(); return b;
}
function carve(COLS, text, icon, right, foot) {
  const [board, put, g] = cells(COLS + 1, ROWS + 1), X = (x) => (right ? x : COLS - 1 - x) + 0.5;
  const ends = (y) => COLS - 5 + TIP[y];
  // a dark edge right round it, then the planks
  g.fillStyle = rgb(DARK);
  for (let y = 0; y < ROWS; y++) { const a = X(right ? 0 : ends(y)), w = ends(y) + 1; g.fillRect(a * CW - 1.6, (y + 0.5) * CH - 1.6, w * CW + 3.2, CH + 3.2); }
  for (let y = 0; y < ROWS; y++) for (let x = 0; x <= ends(y); x++) {
    const r = rnd(x * 7 + y * 31), edge = x === 0 || x === ends(y), knot = (x === 1 || x === ends(5)) && (y === 1 || y === 4);
    const w = WOOD[y], tip = y < 3 ? (right ? "\\" : "/") : right ? "/" : "\\";
    put(X(x), y + 0.5, r > 0.86 ? w.map((v) => v * 1.1) : w, knot ? "o" : x === 0 ? "|" : edge ? tip : y === 0 ? "-" : y === 5 ? "_" : r < 0.16 ? "-" : r > 0.93 ? "~" : "", w.map((v) => v * (y === 0 && !edge ? 1.35 : 0.55)));
  }
  const [rows, inks] = ICON[icon], ix = right ? 2 : COLS - 11;
  rows.forEach((row, y) => [...row].forEach((k, x) => k !== "." && put(ix + x + 0.5, y + 1.5, inks[k], "", null)));
  // the post in its tuft of grass (or, up in the sky, of cloud)
  const [post, set] = cells(17, POST), mid = 8;
  for (let y = 0; y < POST; y++) for (let x = -1; x < 2; x++) set(mid + x, y, [[112, 74, 48], [92, 59, 41], [66, 41, 33]][x + 1], x < 0 ? "[" : x > 0 ? "]" : (y * 5) % 3 ? "|" : ":", DARK);
  if (foot) for (let x = 0; x < 17; x++) for (let y = 0; y < 3; y++) { const r = Math.abs(x - mid) / 8.6, top = 3 * Math.sqrt(Math.max(0, 1 - r * r)) * (0.72 + 0.28 * Math.abs(Math.sin(x * 0.72 + 0.4))); if (y < top) set(x, POST - 1 - y, foot[Math.min(2, y)], y + 1 >= top ? "~" : "", foot[0].map((v) => v * 0.8)); }
  else for (let x = 0; x < 17; x++) {
    const tall = Math.round((1 - Math.abs(x - mid) / 9) * 2.4 + rnd(x + 60) * 1.3);
    for (let y = 0; y < tall; y++) { const top = y === tall - 1; if (rnd(x + y * 9) < 0.12) continue; set(x, POST - 1 - y, [[24, 46, 30], [38, 66, 36], [58, 88, 42], [84, 110, 50]][Math.min(3, y)], top ? "vw"[x % 2] : "\\|/"[x % 3], top ? [176, 184, 96] : [14, 28, 20]); }
  }
  const name = el("span", "side__name", { textContent: text }), arrow = el("span", "side__arrow", { textContent: right ? "→" : "←" }), swing = el("span", "side__board");
  post.className = "side__post"; swing.append(board, name, arrow);
  const hung = el("span", "side__stand"); hung.append(post, swing); hung.setAttribute("aria-hidden", "true");
  return hung;
}

const vale = el("div", "vale"), world = el("div", "vale__world");
world.innerHTML = '<canvas class="vale__wash" aria-hidden="true"></canvas><canvas class="vale__art" role="img" aria-label="An ASCII-art mountain valley at the time of day it is in Ann Arbor. Tall peaks stand over a wood and a river winds through the meadow. Wooper and visiting Pokémon live beside the river."></canvas>';
const go = sign("side--go", "Mountains", "Walk right, to the mountains", "peaks", true), back = sign("side--back", "Pond", "Walk left, back to the pond", "lily", false);
const valleyIntro = el("section", "vale__intro", { innerHTML:
  "<h2>Last Light Valley</h2><p>Click a Pokémon to see its moves, or pick one up and set it down beside a friend.</p>"
});
foldable(valleyIntro, "Last Light Valley box", "fold-valley");
// (over each of them on its post, the way up; and in each sky a post of its own)
const HAZE = [[150, 184, 212], [214, 230, 241], [253, 254, 254]], MIST = [[44, 53, 72], [68, 79, 101], [104, 117, 142]];
const riseP = plank("side--rise", "Sky", "Fly up to the sky above the pond", "cloud", "↑", 19), riseV = plank("side--rise side--risev", "Sky", "Fly up to the sky above the mountains", "star", "↑", 19);
const toStars = sign("side--stars", "Stars", "Fly right, to the sky above the mountains", "star", true, HAZE), toClouds = sign("side--clouds", "Clouds", "Fly left, to the sky above the pond", "cloud", false, MIST);
const downP = plank("side--down side--downp", "Pond", "Go back down to the pond", "lily", "↓", 21), downV = plank("side--down side--downv", "Valley", "Go back down to the mountains", "peaks", "↓", 25);
const above = { day: [toStars, downP], night: [toClouds, downV] }, skyIntro = {};
for (const [k, title, text] of [["day", "Cloudtop", "Click a Pokémon to see its moves, pick one up, or poke a cloud. <span class=by-key>Press ↓</span><span class=by-hand>Swipe up</span> to ride back down."], ["night", "Starlight Summit", "Click a Pokémon to see its moves, or click the sky to send a star falling. <span class=by-key>Press ↓</span><span class=by-hand>Swipe up</span> to ride back down."]]) {
  const box = skyIntro[k] = el("section", "vale__intro sky__intro sky__intro--" + k, { innerHTML: `<h2>${title}</h2><p>${text}</p>` });
  foldable(box, title + " box", "fold-" + k, { later: 7 }); above[k].push(box);
}
world.append(back, riseV); vale.append(world, valleyIntro);
const wood = el("div", "wood", { ariaHidden: "true" }), shade = el("div", "wood__shade"), air = el("canvas", ""), layers = [el("canvas", ""), el("canvas", ""), el("canvas", "")];
wood.append(layers[0], shade, air, layers[1], layers[2]);
const say = el("div", "textbox vale__say", { innerHTML: '<p aria-hidden="true"></p><span class="sr-only" aria-live="polite"></span>' });
hero.append(vale, go, riseP, wood, ...above.day, ...above.night, say);

/* ---------- The pines close up ---------- */
// (in the same tiers and tones as the scenery's, in bigger cells the nearer they stand)
function tree(g, cw, ch, x, top, tall, wide, tones, bottom) {
  const x0 = Math.round(x / cw), y0 = Math.round(top / ch), h = Math.round(tall / ch), w = wide / cw, tiers = Math.max(4, Math.round(h / 9));
  const half = (y) => { const k = (y - y0) / h, f = k * tiers; return k < 0 || k >= 1 ? -1 : Math.max(0.6, w * (0.12 + 0.88 * k) * (0.5 + 0.5 * (f - Math.floor(f)))); };
  g.font = `700 ${Math.round(cw / 0.6)}px ${FONT}`; g.textBaseline = "top";
  for (let y = Math.max(0, y0); y * ch < bottom; y++) {
    const r = half(y);
    if (r < 0) { g.fillStyle = "#1d1719"; g.fillRect((x0 - 1) * cw, y * ch, 3 * cw + 0.6, ch + 0.6); continue; }
    const f = ((y - y0) / h) * tiers, tier = f - Math.floor(f), under = half(y + 1);
    for (let i = Math.ceil(x0 - r); i <= x0 + r; i++) {
      const d = i - x0, lit = Math.max(0, Math.min(3, Math.round((0.42 - (d / w) * 0.42 + 0.5 * (0.5 - tier) + (rnd(i * 3 + y) - 0.5) * 0.12) * 3)));
      g.fillStyle = tones[lit]; g.fillRect(i * cw, y * ch, cw + 0.6, ch + 0.6);
      const c = d - 1 < -r ? "/" : d + 1 > r ? "\\" : Math.abs(d) > under ? "_" : rnd(i + y * 17) > 0.96 ? "'" : "";
      if (c) { g.fillStyle = "rgb(3 9 11 / 0.8)"; g.fillText(c, i * cw, y * ch); }
    }
  }
}
const TONES = [["#0a171b", "#0d1c20", "#102226", "#13272b"], ["#10242a", "#183135", "#234340", "#35534a"], ["#08130f", "#0e1f1a", "#183026", "#274434"]];
let W = 0, H = 0, sizes = [0, 0, 0], shafts = null, motes = [], drawn = "";
function drawWood() {
  W = hero.clientWidth; H = hero.clientHeight;
  if (drawn === W + "x" + H) return;
  drawn = W + "x" + H;
  // the back rank is solid from its first trunk to its last, so the join between the two views is
  // always behind it (see place); its tops are above the view, so it closes overhead too
  const half = Math.min(0.32 * H, 0.42 * W), solid = 0.8 * W;
  const rank = (i, w, cell, trees) => {
    const c = layers[i]; c.width = sizes[i] = Math.ceil(w); c.height = H + 40;
    const g = c.getContext("2d"); if (!i) { g.fillStyle = TONES[0][1]; g.fillRect(half, 0, solid, H + 40); }
    for (const [x, top, tall, wide] of trees) tree(g, cell, cell * 2.05, x, top * H, tall * H, wide, TONES[i], H + 40);
  };
  const n = Math.max(3, Math.round(solid / (half * 0.62)));
  rank(0, solid + 2 * half, 7.2, Array.from({ length: n + 1 }, (_, i) => [half + (solid * i) / n, -0.5 - rnd(i) * 0.12, 1.62, half]));
  const mw = Math.min(0.2 * H, 0.32 * W), mt = Math.max(3, Math.round((W * 1.25) / (mw * 1.5)));
  rank(1, W * 1.25 + 2 * mw, 9, Array.from({ length: mt }, (_, i) => [mw + (W * 1.25 * (i + 0.3 + rnd(i + 5) * 0.4)) / mt, rnd(i + 9) * 0.42 - 0.04, 0.95, mw * (0.68 + rnd(i + 14) * 0.32)]));
  const nw = Math.min(0.3 * H, 0.5 * W);
  rank(2, W * 1.9 + 2 * nw, 13, [0.12, 0.55, 0.98].map((u, i) => [nw + u * W * 1.9, -0.18 + rnd(i + 30) * 0.24, 1.25, nw]));
  // light coming down between them, in steps
  air.width = W; air.height = H;
  shafts = el("canvas", "", { width: Math.ceil(W * 1.3), height: H });
  const g = shafts.getContext("2d");
  for (let y = 0; y < H; y += 16) for (const [u, w, a] of [[0.2, 0.05, 0.13], [0.43, 0.09, 0.17], [0.52, 0.025, 0.12], [0.8, 0.06, 0.14]]) {
    g.fillStyle = `rgb(255 196 120 / ${(a * (1 - y / H * 0.85)).toFixed(3)})`;
    g.fillRect(Math.round((u * W * 1.3 + y * 0.42) / 8) * 8, y, Math.round((w * W + 20 + y * 0.05) / 8) * 8, 16);
  }
  motes = Array.from({ length: Math.round(16 + W / 60) }, (_, i) => ({ x: rnd(i + 200), y: rnd(i + 240), v: 0.4 + rnd(i + 280) * 0.8, c: "',~*"[i % 4], ink: ["#f2c078", "#d98a4e", "#b8b062", "#ffe0a8"][(i >> 2) % 4] }));
}

/* ---------- Where everything is, k of the way across (0 the pond, 1 the mountains) ---------- */
let at = 0, zoom = 1;
const px = (n, v) => hero.style.setProperty(n, v);
function place(k) {
  at = k;
  // (the pines come in a moment before the view starts to move, and leave a moment after)
  const p = ease((k - 0.12) / 0.76), deep = Math.sin(Math.PI * k), bob = Math.sin(k * Math.PI * 7) * deep;
  px("--pond-x", (-p * W).toFixed(1) + "px"); px("--vale-x", ((1 - p) * W).toFixed(1) + "px");
  px("--bob", (bob * 3.5).toFixed(2) + "px"); px("--lean", (1 + deep * 0.012).toFixed(4)); px("--zoom", zoom.toFixed(4));
  // (the menu's ink: the pond's own, light under the trees, then dark on the mountains' sky)
  const ink = k < 0.2 ? "pond" : k < 0.86 ? "wood" : "vale"; if (root.dataset.walk !== ink) root.dataset.walk = ink;
  wood.style.visibility = k > 0 && k < 1 ? "visible" : "hidden";
  if (!(k > 0 && k < 1)) return;
  layers.forEach((c, i) => { c.style.transform = `translate3d(${(W - k * (W + sizes[i])).toFixed(1)}px, ${(-20 + bob * (5 + i * 5)).toFixed(1)}px, 0)`; });
  const dim = ease((deep - 0.25) / 0.75);
  shade.style.opacity = (dim * 0.42).toFixed(3);
  const g = air.getContext("2d");
  g.clearRect(0, 0, W, H);
  if (!dim) return;
  g.globalAlpha = dim; g.drawImage(shafts, (0.12 - k * 0.42) * W, 0);
  g.font = `700 15px ${FONT}`;
  for (const m of motes) { g.fillStyle = m.ink; g.fillText(m.c, ((((m.x - k * m.v * 1.5) % 1) + 1) % 1) * W, ((m.y + k * 0.5 * m.v + Math.sin(k * 14 + m.x * 9) * 0.015) % 1) * H); }
  g.globalAlpha = 1;
}

/* ---------- Going ---------- */
let view = null, making = null, there = false, raf = 0;
// (in small steps while there's time for it, straight through once you've asked to go)
let rush = false;
const breath = () => rush || new Promise((r) => (window.requestIdleCallback || setTimeout)(r, { timeout: 400 }));
function warm() {
  return (making ||= (async () => {
    await document.fonts.load("7px " + FONT);
    await breath(); drawWood(); await breath();
    const z = zoom; zoom = 1; px("--zoom", 1); // (it measures itself, so at its own size)
    view = await createVale(world.children[1], world.children[0], breath);
    view.pause?.(paused()); zoom = z; place(at); await view.loaded;
  })());
}
const pauseBtn = document.querySelector("[data-pause]"), paused = () => pauseBtn?.dataset.state === "paused";
if (pauseBtn) new MutationObserver(() => { view?.pause?.(paused()); rise.pause(); }).observe(pauseBtn, { attributes: true, attributeFilter: ["data-state"] });
const rest = [document.querySelector(".intro"), document.querySelector("[data-sonar]"), go, riseP].filter(Boolean);
function state(s) { if (root.dataset.side !== s) root.dataset.side = s; }

async function move(to, how = {}) {
  if (to === there) return;
  there = to;
  const held = !how.quiet && ([go, back, riseV].includes(document.activeElement) || rest.some((e) => e.contains(document.activeElement)));
  hush();
  rush = true;
  await warm(); rush = false;
  if (there !== to) return;
  if (!how.quiet) view.start();
  vale.classList.add("on");
  if (!to) ambience(false);
  if (calm.matches || how.now) {
    zoom = 1; cancelAnimationFrame(raf); raf = 0;
    if (!how.now) { if (to) place(1); await vale.animate({ opacity: to ? [0, 1] : [1, 0] }, { duration: 260, fill: "none" }).finished.catch(() => {}); }
    if (there === to) { place(to ? 1 : 0); arrive(to, held, how.quiet); }
    return;
  }
  state("moving"); view.hurry(true); sfx("walk");
  if (raf) { landed = held; return; } // (turned round halfway: the walk below just goes the other way)
  landed = held;
  let last = performance.now(), speed = 0;
  if (to) zoom = 1.07;
  const walk = (now) => {
    const dt = Math.min(50, now - last); last = now;
    const dir = there ? 1 : -1, k = cl(at + (speed * dt) / MS);
    speed += (dir - speed) * Math.min(1, dt / 90);
    // (the mountains go on easing into place a little after you've stopped)
    if (there) zoom = 1 + (zoom - 1) * Math.exp(-dt / (k < 0.55 ? 4000 : 330));
    const done = there ? k >= 1 : k <= 0, still = done && (!there || zoom < 1.0008);
    if (still) zoom = 1;
    place(k);
    if (done && root.dataset.side === "moving") arrive(there, landed);
    raf = still ? 0 : requestAnimationFrame(walk);
  };
  raf = requestAnimationFrame(walk);
}
let landed = false;
function arrive(to, held, quiet) {
  state(to ? "vale" : "pond"); view.hurry(false); settle();
  if (held) (to ? back : go).focus({ preventScroll: true });
  if (!to) { view.stop(); vale.classList.remove("on"); }
  if (quiet) return;
  ambience(to); sfx(to ? "valley" : "pondside");
  next();
}

/* ---------- Up to the sky, and down ---------- */
const drop = (y, going) => { drop.y = y; px("--fall", calm.matches ? "0px" : y.toFixed(1) + "px"); tint(y > H * 0.03 ? rise.kind : ""); if (going) asleep(y > H * 0.03); };
const tint = (k) => { if ((root.dataset.loft || "") !== k) root.dataset.loft = k; };
const height = (s) => { if ((root.dataset.high || "") !== s) root.dataset.high = s; settle(); };
const rise = createRise(hero, {
  ground(k) { const d = { list: [] }; if (k === "night") return view ? view.meadow.riders() : d; document.dispatchEvent(new CustomEvent("riders", { detail: d })); return d; },
  hide(k, list) { if (k === "day") document.dispatchEvent(new CustomEvent("riding", { detail: list })); else if (view) { view.meadow.away.clear(); for (const key of list) if (key) view.meadow.away.add(key === "wooper" ? 0 : +key); if (paused() || calm.matches) view.draw(); } },
  place: drop, seen: tint, still: () => paused() || calm.matches, rest: () => breath(),
  say: (line) => document.dispatchEvent(new CustomEvent("vale-say", { detail: line })),
  arrived(where, k) {
    const up = where === "sky", held = keep; keep = false;
    height(up ? "sky" : ""); tint(up ? k : "");
    if (up) {
      asleep(true); if ((k === "night") !== there) move(k === "night", { now: true, quiet: true });
      ambience(false); if (held) above[k][0].focus({ preventScroll: true });
      // (the other one's got ready while you look round this one)
      setTimeout(() => (window.requestIdleCallback || setTimeout)(() => rise.make(k === "day" ? "night" : "day")), 1200);
    } else { asleep(false); ambience(there); sfx(there ? "valley" : "pondside"); if (held) (there ? riseV : riseP).focus({ preventScroll: true }); }
    next();
  },
});
let keep = false;
// The ground stops while it's going out of view
let dozing = false;
function asleep(on) { if (dozing === on) return; dozing = on; document.dispatchEvent(new CustomEvent("pond-rest", { detail: on })); if (on || !there) view?.stop(); else view?.start(); }
// Only what's in view can be tabbed to
function settle() {
  const s = root.dataset.high || "", k = root.dataset.loft;
  for (const e of rest) e.inert = there || !!s;
  for (const e of [back, riseV, valleyIntro]) e.inert = !there || !!s;
  for (const q of ["day", "night"]) for (const e of above[q]) e.inert = s !== "sky" || q !== k;
}
async function climb(k) {
  if (rise.busy) return rise.up(k);
  keep = [riseP, riseV].includes(document.activeElement); hush(); rush = true; await warm(); await rise.make(k); rush = false;
  if (rise.busy || rise.high || root.dataset.side === "moving" || !goal.y || goal.x !== there) return next();
  height("moving"); ambience(false);
  if (calm.matches) { await rise.up(k, { now: true }); rise.view.animate({ opacity: [0, 1] }, 260); } else rise.up(k);
}
async function land() {
  keep = [downP, downV].includes(document.activeElement); hush(); height("moving");
  if (calm.matches) await rise.view.animate({ opacity: [1, 0] }, 260).finished.catch(() => {});
  rise.down({ now: calm.matches });
}
async function sweep(k) { keep = above.day.concat(above.night).includes(document.activeElement); hush(); rush = true; await rise.make(k); rush = false; if (!rise.high) return; height("moving"); rise.cross(k, { now: calm.matches }); }

// Where you've asked to be, x: over in the mountains, y: up in the sky. One leg at a time, and any of them
// can be turned round halfway
const goal = { x: false, y: false };
let busy = false;
function travel(x, y, how) { goal.x = x; goal.y = y; next(how); }
function next(how) {
  const { x, y } = goal, k = x ? "night" : "day";
  if (rise.busy) {
    if (rise.wants === "over") { if (y) rise.cross(k); }
    else if (rise.kind === k || !y) { if (y !== !!rise.wants) y ? rise.up(k) : rise.down(); }
    return;
  }
  if (rise.high) { if (!y) land(); else if (rise.kind !== k) sweep(k); return; }
  if (x !== there) { move(x, how); return; }
  if (y && root.dataset.side !== "moving" && !busy) { busy = true; climb(k).finally(() => { busy = false; if (goal.y !== (rise.high || rise.busy)) next(); }); }
}

const HASH = [["", "#sky"], ["#mountains", "#stars"]], PLACE = { "#mountains": [true, false], "#sky": [false, true], "#stars": [true, true] };
const here = () => PLACE[location.hash], bare = () => location.pathname + location.search;
// (one step in the history, however far you go: Back is always back to the pond)
function visit(x, y) {
  if (x === goal.x && y === goal.y) return;
  const h = HASH[+x][+y];
  if (h) { if (here()) history.replaceState(history.state, "", h); else history.pushState({ mountains: 1 }, "", h); }
  else if (here()) { if (history.state?.mountains) history.back(); else history.replaceState(null, "", bare()); }
  travel(x, y);
}
const walkTo = (x) => visit(x, goal.y), flyTo = (y) => visit(goal.x, y);
for (const [b, act] of [[go, () => walkTo(true)], [back, () => walkTo(false)], [toStars, () => walkTo(true)], [toClouds, () => walkTo(false)], [riseP, () => flyTo(true)], [riseV, () => flyTo(true)], [downP, () => flyTo(false)], [downV, () => flyTo(false)]]) b.addEventListener("click", () => { sfx("knock"); act(); });
addEventListener("popstate", () => { const [x, y] = here() || [false, false]; travel(x, y); });
addEventListener("keydown", (e) => {
  if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || !/^Arrow(Left|Right|Up|Down)$/.test(e.key)) return;
  if (e.target.closest?.("input,textarea,select,[contenteditable],dialog,[popover],[role],[data-sonar]") || document.querySelector("dialog[open],:popover-open")) return;
  if (/Left|Right/.test(e.key)) return walkTo(e.key === "ArrowRight");
  // (up only from the top of the page; anywhere else, and down from the ground, it scrolls as ever)
  if (e.key === "ArrowUp" ? scrollY > 4 : !goal.y) return;
  e.preventDefault(); if (!e.repeat) flyTo(e.key === "ArrowUp");
});
// In the sky, scrolling down is going down
let rolled = 0, rolledAt = 0;
hero.addEventListener("wheel", (e) => {
  if (!goal.y && !root.dataset.high || e.ctrlKey || e.target.closest("dialog,[popover]")) return;
  e.preventDefault(); if (e.timeStamp - rolledAt > 300) rolled = 0; rolledAt = e.timeStamp; rolled += e.deltaY;
  if (rolled > 40 && rise.high) { rolled = 0; flyTo(false); }
}, { passive: false });
// A swipe across, but not one that starts on a Pokémon (the pond takes those) or goes up or down
let from = null;
hero.addEventListener("touchstart", (e) => {
  from = e.defaultPrevented || e.touches.length > 1 || e.target.closest("dialog,[popover]") ? null : [e.touches[0].clientX, e.touches[0].clientY, performance.now(), scrollY];
  if (from) warm();
}, { passive: true });
hero.addEventListener("touchend", (e) => {
  if (!from) return;
  const dx = e.changedTouches[0].clientX - from[0], dy = e.changedTouches[0].clientY - from[1], slow = performance.now() - from[2] > 700, top = from[3] < 4 && scrollY < 4;
  from = null;
  if (!slow && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 2) walkTo(dx < 0);
  // (pull the sky down to go up to it, push it back up to come down)
  if (!slow && Math.abs(dy) > 70 && Math.abs(dy) > Math.abs(dx) * 2 && (dy > 0 ? top : goal.y)) flyTo(dy > 0);
});
document.addEventListener("soundchange", () => ambience(root.dataset.side === "vale" && !root.dataset.high));

/* ---------- What happens there, typed out like the pond's box ---------- */
let typing = 0, gone = 0;
function hush() { clearInterval(typing); clearTimeout(gone); say.classList.remove("on"); }
document.addEventListener("vale-say", (e) => {
  if (!(there || root.dataset.high) || !e.detail) return;
  hush();
  const line = String(e.detail), p = say.firstChild;
  let n = calm.matches ? line.length : 0;
  p.textContent = line.slice(0, n); say.lastChild.textContent = line; say.classList.add("on");
  typing = setInterval(() => { p.textContent = line.slice(0, ++n); if (n % 2) sfx("text"); if (n >= line.length) clearInterval(typing); }, 32);
  gone = setTimeout(hush, 4200 + line.length * 60);
});

/* ---------- Standing on the ground ---------- */
// The pond's sign goes where its water starts on the far bank (in the pond's own rows)
function stand() {
  const w = pond.clientWidth, size = w < 520 ? 5 : w < 900 ? 5.5 : w < 1600 ? 6 : 6.5, row = +pond.dataset.waterRow;
  if (row) px("--bank", row * Math.round(size * 1.2) + "px");
}
new MutationObserver(stand).observe(pond, { attributes: true, attributeFilter: ["data-water-row"] });
let sized = 0;
addEventListener("resize", () => {
  stand(); for (const b of [go, riseP, riseV, toStars, toClouds, downP, downV]) b.fit(); clearTimeout(sized);
  sized = setTimeout(() => { if (!view) { W = hero.clientWidth; return place(at); } drawWood(); const z = zoom; zoom = 1; place(at); view.size(); zoom = z; place(at); rise.resize(); }, 120);
});
// (the page growing taller, with the window the same size)
let tall = 0;
new ResizeObserver(([e]) => { const h = e.contentRect.height; if (tall && Math.abs(h - tall) > 0.6) dispatchEvent(new Event("resize")); tall = h; }).observe(hero);
W = hero.clientWidth; H = hero.clientHeight;
stand(); state("pond"); place(0); settle();
if (here()) {
  // (straight there; the ground under a sky is set out quietly first)
  [goal.x, goal.y] = here();
  (async () => { if (goal.x) await move(true, { now: true, quiet: goal.y }); if (!goal.y) return; height("moving"); rush = true; await warm(); if (goal.y) { await rise.up(goal.x ? "night" : "day", { now: true }); rush = false; } else { height(""); next(); } })();
}
else (window.requestIdleCallback || setTimeout)(() => setTimeout(() => warm().then(() => rise.make("day")), 2600));
window.sideAt = async (k) => { await warm(); view.start(); vale.classList.toggle("on", k > 0); cancelAnimationFrame(raf); raf = 0; zoom = 1; there = k > 0.5; state(k >= 1 ? "vale" : k <= 0 ? "pond" : "moving"); place(k); goal.x = there; settle(); };
window.skies = rise;
