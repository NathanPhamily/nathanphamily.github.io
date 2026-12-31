// Moving sideways from the pond to the mountains and back: the view slides past a stand of pines
// close up, with the light shut out inside it, and opens on the other side. A signpost at each end.
// And up from either to the sky over it, on somebody's back (js/rise.js)
import { createVale } from "./vale.js";
import { sfx, ambience } from "./sound.js";
import { foldable } from "./fold.js";
import { createRise } from "./rise.js";
import { town } from "./town.js";
import { oak, OAK_TONES } from "./austin-places.js";

const hero = document.querySelector(".hero"), pond = document.querySelector(".pond"), root = document.documentElement;
const MS = 1900, calm = matchMedia("(prefers-reduced-motion: reduce)");
const cl = (t) => (t < 0 ? 0 : t > 1 ? 1 : t), ease = (t) => { t = cl(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const rnd = (n) => { const s = Math.sin(n * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
const rgb = (c, k = 1) => `rgb(${c.map((v) => Math.round(v * k)).join(" ")})`;
const el = (tag, cls, more) => Object.assign(document.createElement(tag), { className: cls }, more);
const FONT = '"JetBrains Mono", ui-monospace, monospace';

// (the same places as they're called in Austin)
const TX = {
  Mountains: "Hills", Valley: "Hills", peaks: "dome", "Walk right, to the mountains": "Walk right, to the Hill Country", "Fly up to the sky above the pond": "Fly up over downtown", "Fly up to the sky above the mountains": "Fly up to the observatory", "Fly right, to the sky above the mountains": "Fly right, to the observatory",
  "Fly left, to the sky above the pond": "Fly left, over downtown", "Go back down to the mountains": "Go back down to the hills", "Last Light Valley": "Enchanted Rock", Cloudtop: "Over Austin", "Starlight Summit": "McDonald Observatory",
}, T = (s) => (town().id === "tx" && TX[s]) || s;

/* ---------- The signposts ---------- */
// Drawn in small flat pixels: a framed picture of where it goes, the name, and an arrow
const PIX = 2;
const ICON = {
  peaks: [["oooooooooooo", "oooowwoooooo", "ooowwwdooooo", "yyylwwddyywy", "yylllddddwwd", "yllllldddldd", "llllllddlldd", "gllglllgdddg", "ggggglgggggg", "gggggggggggg"], { o: "#f5a567", y: "#ffd18a", w: "#fff6e6", l: "#a9849c", d: "#6b5474", g: "#2f5a45" }],
  dome: [["ssssssssssss", "ssssssssssss", "ssssswwsssss", "sssswllwksss", "ssswllllkkss", "sswllllllkks", "gwlllkllllkg", "ggggggglgggg", "bbbggbbbgggg", "gbbbbbbbbbgg"], { s: "#8cc6e8", w: "#ffe3cc", l: "#e0a488", k: "#b57a6c", g: "#5b8f45", b: "#3d8fb8" }],
  lily: [["bbbbbbbbbbbb", "bbrrrbbbbbbb", "bbbbbbbppbbb", "rrbbbpwppwpb", "bbllllpyypbb", "blllllgppggb", "bgglbblgggkb", "bbkggggggkbb", "bbbbkkkkbbrr", "bbrrrbbbbbbb"], { b: "#3d8fb8", r: "#8fd4e8", l: "#a5d977", g: "#6fb757", k: "#3f7f4b", p: "#f79dba", w: "#ffe3ec", y: "#ffd76a" }],
  cloud: [["ssssssssssss", "sssssswwsssp", "sssswwwwwsss", "sswwwwwwwwss", "swwwwwwwwwws", "wwwwwwwwwwww", "gwwwwwwwwwwg", "sggggggggggs", "ppssssssssss", "ssssssssppps"], { s: "#69b0e2", p: "#a5d4f0", w: "#ffffff", g: "#c3dcef" }],
  star: [["nnnnnhhnnnnn", "nsnnnhynnnsn", "nnnnhhyynnnn", "hhhhhyyyyyyy", "nhhhyyyyyyon", "nnhhyyyyyonn", "nnnhyyyyonnn", "nnhhyooyyonn", "nnhoonnooonn", "snonnnnnnonn"], { n: "#2b3a68", s: "#a9bde8", h: "#fff3b8", y: "#ffd34f", o: "#e09a34" }],
};
const ARROW = { right: ["...1...", "...11..", "111111.", "1111111", "111111.", "...11..", "...1..."], down: ["..111..", "..111..", "..111..", "1111111", ".11111.", "..111..", "...1..."] };
ARROW.left = ARROW.right.map((r) => [...r].reverse().join("")); ARROW.up = ARROW.down.slice().reverse();
const WOOD = { edge: "#2a1914", lit: "#c98d58", face: "#9a6340", low: "#8a5637", shade: "#6d422c", grain: "#7c4b31", nail: "#e8c08a" };
const POLE = ["#8f5f3e", "#74482f", "#74482f", "#55341f"];
function cells(w, h) {
  const c = el("canvas", ""), dpr = Math.min(2, Math.ceil(devicePixelRatio || 1)), g = c.getContext("2d");
  c.width = w * PIX * dpr; c.height = h * PIX * dpr; c.style.width = w * PIX + "px"; c.style.height = h * PIX + "px"; g.scale(PIX * dpr, PIX * dpr);
  return [c, (x, y, bw, bh, ink) => { g.fillStyle = ink; g.fillRect(x, y, bw, bh); }];
}
// Two planks side by side, `far(y)` cells along to the end of each row
function board(box, w, h, far, flip) {
  const row = (x, y, n, ink) => box(flip ? w - x - n : x, y, n, 1, ink), seam = Math.round(h * 0.76);
  for (let y = 0; y < h; y++) { const end = far(y), n = Math.max(end, far(y - 1), far(y + 1)); row(y === 0 || y === h - 1 ? 1 : 0, y, (y === 0 || y === h - 1 ? end - 1 : n + 1), WOOD.edge); }
  for (let y = 1; y < h - 1; y++) {
    const n = far(y) - 1, own = y === 1 || y === seam + 1 ? WOOD.lit : y === h - 2 || y === seam - 1 ? WOOD.shade : y === seam ? WOOD.edge : y < seam ? WOOD.face : WOOD.low;
    row(1, y, n, own);
  }
  // (a little grain)
  for (const [x, y, n] of [[0.42, 0.26, 0.16], [0.7, 0.34, 0.12], [0.36, 0.62, 0.12], [0.6, 0.87, 0.18]]) row(Math.round(w * x), Math.round(h * y), Math.round(w * n), WOOD.grain);
}
function picture(box, icon, x, y) {
  const [rows, inks] = ICON[T(icon)]; box(x - 2, y - 2, 16, 14, WOOD.edge); box(x - 1, y - 1, 14, 12, WOOD.nail);
  rows.forEach((r, j) => [...r].forEach((k, i) => box(x + i, y + j, 1, 1, inks[k])));
}
const point = (box, way, x, y) => { for (const [d, ink] of [[1, WOOD.edge], [0, "#ffd98a"]]) ARROW[way].forEach((r, j) => [...r].forEach((k, i) => k === "1" && box(x + i, y + j + d, 1, 1, ink))); };
const arrowed = (way) => { const [c, box] = cells(7, 8); c.className = "side__arrow"; point(box, way, 0, 0); return c; };
function button(cls, label) {
  const b = el("button", "side " + cls, { type: "button" });
  b.setAttribute("aria-label", T(label)); b.label = label;
  b.addEventListener("pointerenter", (e) => { warm(); if (e.pointerType === "mouse") sfx("cursor"); });
  b.addEventListener("focus", warm);
  return b;
}
function hang(b, wide, art, text, way, post) {
  const hung = el("span", "side__stand"), swing = el("span", "side__board"); hung.setAttribute("aria-hidden", "true");
  swing.style.width = b.style.width = wide * PIX + "px"; swing.append(art, el("span", "side__name", { textContent: T(text) }), arrowed(way));
  if (post) hung.append(post); hung.append(swing); b.replaceChildren(hung);
}
// (on a phone they're short ones, only the picture and the arrow, to keep off QUAGSIRE)
function fits(b, make, always) { b.fit = () => { const small = !always && innerWidth < 520; if (b.small !== small) { b.small = small; b.classList.toggle("side--small", small); make(small); } }; b.fit(); return b; }
function sign(cls, text, label, icon, right, foot) {
  const b = button(cls, label), H = 23;
  return fits(b, (small) => {
    const w = small ? 34 : 61, [art, box] = cells(w, H + 1), mid = (H - 1) / 2;
    board(box, w, H, (y) => w - 2 - Math.round(Math.abs(Math.max(0, Math.min(H - 1, y)) - mid) * 0.62), !right);
    picture(box, icon, right ? 4 : w - 17, 6);
    hang(b, w, art, text, right ? "right" : "left", postOf(foot));
  }, !(right || foot));
}
// A smaller one over it on the same post, for going up or down
function plank(cls, text, label, icon, way, wide) {
  const b = button("side--plank " + cls, label), H = 19;
  return fits(b, (small) => {
    const w = small ? 28 : wide, [art, box] = cells(w, H + 3), mid = w >> 1;
    POLE.forEach((ink, i) => box(mid - 2 + i, H - 1, 1, 4, ink)); box(mid - 3, H - 1, 1, 4, WOOD.edge); box(mid + 2, H - 1, 1, 4, WOOD.edge);
    board(box, w, H, () => w - 1, false); picture(box, icon, 4, 4);
    hang(b, w, art, text, way);
  });
}
// The post in its tuft of grass (or, up in the sky, of cloud)
function postOf(foot) {
  const W = 31, H = 25, [post, box] = cells(W, H), mid = 15;
  box(mid - 3, 0, 6, H - 2, WOOD.edge); POLE.forEach((ink, i) => box(mid - 2 + i, 0, 1, H - 2, ink)); box(mid - 1, 9, 1, 4, POLE[3]); box(mid, 15, 1, 3, POLE[0]);
  if (foot) {
    const puff = (x, y, r, ink) => { for (let j = -r; j <= r; j++) { const n = Math.round(Math.sqrt(r * r - j * j)); if (y + j < H) box(x - n, y + j, n * 2 + 1, 1, ink); } };
    for (const [ink, d] of [[foot[0], 0], [foot[1], -1], [foot[2], -2]]) for (const [x, y, r] of [[6, 24, 5], [14, 23, 6], [23, 24, 5]]) puff(x + (d ? -1 : 0), y - d - 1 + (d ? 0 : 1), r + (d === -2 ? -2 : d), rgb(ink));
  } else {
    for (const [i, ink] of ["#1d3a28", "#33603a", "#5b8f45"].entries()) for (let x = 2 + i * 2; x < W - 2 - i * 2; x++) { const n = Math.round((1 - Math.abs(x - mid) / 17) * (7 - i * 2) * (0.55 + 0.6 * rnd(x * 3 + i * 40))); box(x, H - n, 1, n, ink); }
    for (const x of [6, 11, 20, 25]) box(x, H - 5 - (x % 3), 1, 2, "#a9c765");
  }
  post.className = "side__post"; return post;
}

const vale = el("div", "vale"), world = el("div", "vale__world");
world.innerHTML = '<canvas class="vale__wash" aria-hidden="true"></canvas><canvas class="vale__art" role="img" aria-label="An ASCII-art mountain valley that follows the real time of day. Tall peaks stand over a wood and a river winds through the meadow. Wooper and visiting Pokémon live beside the river."></canvas>';
const go = sign("side--go", "Mountains", "Walk right, to the mountains", "peaks", true), back = sign("side--back", "Pond", "Walk left, back to the pond", "lily", false);
const valleyIntro = el("section", "vale__intro", { innerHTML:
  "<h2>Last Light Valley</h2><p>Click a Pokémon to see its moves, or pick one up and set it down beside a friend.</p>"
});
foldable(valleyIntro, "Last Light Valley box", "fold-valley");
// (over each of them on its post, the way up; and in each sky a post of its own)
const HAZE = [[150, 184, 212], [214, 230, 241], [253, 254, 254]], MIST = [[44, 53, 72], [68, 79, 101], [104, 117, 142]];
const riseP = plank("side--rise", "Sky", "Fly up to the sky above the pond", "cloud", "up", 40), riseV = plank("side--rise side--risev", "Sky", "Fly up to the sky above the mountains", "star", "up", 40);
const toStars = sign("side--stars", "Stars", "Fly right, to the sky above the mountains", "star", true, HAZE), toClouds = sign("side--clouds", "Clouds", "Fly left, to the sky above the pond", "cloud", false, MIST);
const downP = plank("side--down side--downp", "Pond", "Go back down to the pond", "lily", "down", 44), downV = plank("side--down side--downv", "Valley", "Go back down to the mountains", "peaks", "down", 52);
const above = { day: [toStars, downP], night: [toClouds, downV] }, skyIntro = {};
for (const [k, title, text] of [["day", "Cloudtop", "Click a Pokémon to see its moves, or rub the small cloud into a new shape. <span class=by-key>Press ↓</span><span class=by-hand>Swipe up</span> to ride back down."], ["night", "Starlight Summit", "Click a Pokémon to see its moves, or join up the big stars to find who's hiding there. <span class=by-key>Press ↓</span><span class=by-hand>Swipe up</span> to ride back down."]]) {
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
  const tx = town().id === "tx", key = W + "x" + H + (tx ? "tx" : "");
  if (drawn === key) return;
  drawn = key;
  // the back rank is solid from its first trunk to its last, so the join between the two views is
  // always behind it (see place); its tops are above the view, so it closes overhead too
  const half = Math.min(0.32 * H, 0.42 * W), solid = 0.8 * W;
  const rank = (i, w, cell, trees) => {
    const c = layers[i]; c.width = sizes[i] = Math.ceil(w); c.height = H + 40;
    const g = c.getContext("2d"); if (!i) { g.fillStyle = tx ? OAK_TONES[0][1] : TONES[0][1]; g.fillRect(half, 0, solid, H + 40); }
    for (const [n, [x, top, tall, wide]] of trees.entries()) if (tx) oak(g, cell, cell * 2.05, x, i ? -0.3 * H : -0.12 * H, 1.1 * H, wide, OAK_TONES[i], H + 40, n * 7 + i); else tree(g, cell, cell * 2.05, x, top * H, tall * H, wide, TONES[i], H + 40);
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
// (their names go with the town)
function names() {
  for (const b of [go, back, riseP, riseV, toStars, toClouds, downP, downV]) { b.setAttribute("aria-label", T(b.label)); b.small = null; b.fit(); }
  for (const [box, s] of [[valleyIntro, "Last Light Valley"], [skyIntro.day, "Cloudtop"], [skyIntro.night, "Starlight Summit"]]) { box.querySelector("h2").textContent = T(s); for (const e of box.querySelectorAll("[aria-label]")) { const l = (e.named ||= e.getAttribute("aria-label")); e.setAttribute("aria-label", l.replace(s, T(s))); } }
  const art = world.querySelector(".vale__art"); art.about ||= art.getAttribute("aria-label"); art.setAttribute("aria-label", town().id === "tx" ? "An ASCII-art view of the Texas Hill Country that follows the real time of day. Enchanted Rock, a pink granite dome, stands over live oaks and a river lined with cypress. Wooper and visiting Pokémon live beside the river." : art.about);
}
if (town().id === "tx") names();
document.addEventListener("townchange", () => { names(); if (drawn && root.dataset.side !== "moving") drawWood(); });
// (a refresh starts over from the pond, where WOOPER and QUAGSIRE come in)
if (here() && !calm.matches && performance.getEntriesByType("navigation")[0]?.type === "reload") history.replaceState(null, "", bare());
if (here()) {
  // (straight there; the ground under a sky is set out quietly first)
  [goal.x, goal.y] = here();
  (async () => { if (goal.x) await move(true, { now: true, quiet: goal.y }); if (!goal.y) return; height("moving"); rush = true; await warm(); if (goal.y) { await rise.up(goal.x ? "night" : "day", { now: true }); rush = false; } else { height(""); next(); } })();
}
else (window.requestIdleCallback || setTimeout)(() => setTimeout(() => warm().then(() => rise.make("day")), 2600));
// The pond tour (js/ride.js) goes the same ways, and has something going on when it gets there
document.addEventListener("tour-go", (e) => { if (here()) history.replaceState(null, "", bare()); travel(e.detail.x, e.detail.y); });
document.addEventListener("tour-show", ({ detail: k }) => {
  if (calm.matches) return;
  if (k === "valley") { const m = view.meadow, o = m.visitors().filter((v) => v.box && v.kind !== "sky" && !v.act).sort((a, b) => Math.abs(a.x - 0.5) - Math.abs(b.x - 0.5))[0]; if (o) m.touch(o.box[0] + o.box[2] / 2, o.box[1] + o.box[3] / 2, false, false); return; }
  const E = rise.skies[k === "stars" ? "night" : "day"]?.events; if (!E) return;
  if (k === "stars") E.begin("constellation", 0.21); else E.begin(E.names().includes("rainbow") ? "rainbow" : E.names()[0], 0.4);
});
window.sideAt = async (k) => { await warm(); view.start(); vale.classList.toggle("on", k > 0); cancelAnimationFrame(raf); raf = 0; zoom = 1; there = k > 0.5; state(k >= 1 ? "vale" : k <= 0 ? "pond" : "moving"); place(k); goal.x = there; settle(); };
window.skies = rise;
