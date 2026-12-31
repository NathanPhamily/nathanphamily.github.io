// The sunken ruins, down where the abyss starts: an old temple front with light behind its door. It's always
// open to a click: the two slabs slide apart and you swim through to the cave (js/cave.js). The dots over the door are braille.
// Shining a light on RELICANTH and WAILORD still lights the seals on it, and wakes the three faces up top (js/secrets.js)
import { framed } from "./signs.js";
import { poly, disc, box, path, blend } from "./wreck-art.js";
import { seats } from "./reef.js?v=1254";
import { createGrid } from "./ascii.js";
import { sfx } from "./sound.js";

const { sin, cos, max, min, round, floor, PI } = Math, TAU = PI * 2, clamp = (v, a = 0, b = 1) => max(a, min(b, v)), ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
const noise = (i) => { const v = sin(i * 127.1) * 43758.5; return v - floor(v); };
const PAD = 60, W = 520, H = 436, WIDE = 316, WAY = [146, 170, 228, 222];
// (each braille cell is 2 dots wide and 3 tall: dots 1-3 down the left, 4-6 down the right)
export const MSG = "HELLO DIVER";
const BRAILLE = { H: "125", E: "15", L: "123", O: "135", D: "145", I: "24", V: "1236", R: "1235" };
const DOTS = [...MSG].flatMap((ch, i) => [...(BRAILLE[ch] || "")].map((d) => [i * 3 + (d > 3 ? 1 : 0), (d - 1) % 3]));
// The three over the door: the dots of each one's face, and the colour they wake up in
const FACES = [[166, "#ff9e4a", [[-1, -1], [-1, 0], [-1, 1], [0, 0], [1, -1], [1, 0], [1, 1]]], [260, "#ffec80", [[0, -1.2], [0, 1.2], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0]]], [354, "#ff6256", [[-0.5, -1], [0.5, -1], [-1, 0], [0, 0], [1, 0], [-0.5, 1], [0.5, 1]]]];
const GILLS = ["1..1.......1..1", ".1.1.11111.1.1.", "..11.......11..", "111.1.1.1.1.111", "..1.........1..", "..1.1111111.1..", "...1.......1...", "....1111111...."];
const INK = "#1c2140", LIT = [150, 255, 232];

// Blocks of stone, laid in rows
function wall(g, x, y, w, h, seed, tones, high = 26) {
  box(g, x, y, w, h, tones[1]);
  for (let j = 0; j * high < h; j++) { let i = 0, X = x - (j % 2 ? 24 : 0); while (X < x + w) { const long = 44 + 22 * noise(seed + j * 9 + i), a = max(x, X), b = min(x + w, X + long), top = y + j * high, tall = min(high, y + h - top); if (b > a) { g.fillStyle = tones[noise(seed + j * 31 + i * 7) > 0.62 ? 2 : noise(seed + j * 13 + i * 3) > 0.35 ? 1 : 0]; g.fillRect(a, top, b - a, tall); g.fillStyle = tones[3]; g.fillRect(a, top, b - a, 3); g.fillStyle = INK; g.globalAlpha = 0.55; g.fillRect(b - 3, top, 3, tall); g.fillRect(a, top + tall - 3, b - a, 3); g.globalAlpha = 1; } X += long; i++; } }
}
const STONE = ["#59638a", "#6b779c", "#7f8db0", "#a3b0cb"], DARK = ["#3d466c", "#48527a", "#525e88", "#6a789f"];

// st: t (ticks), p (0 shut to 1 open), near (pointed at), seals: [is each one lit], wake (0 to 1), blink
function temple(g, st) {
  const { t, p = 0, near = 0 } = st, beat = 0.72 + 0.28 * sin(t * 0.09), glow = min(1, beat + near * 0.4 + p), lit = (k) => blend([70, 130, 150], LIT, k);
  // steps down to the sand
  for (const [x, y, w] of [[54, 388, 412], [32, 404, 456], [10, 420, 500]]) { box(g, x, y, w, 18, "#5f6c92", INK, 5); box(g, x + 4, y + 2, w - 8, 5, "#97a6c4"); }
  wall(g, 74, 146, 372, 244, 5, DARK);
  // through the doorway
  const [X, Y, A, B] = WAY; g.save(); g.beginPath(); g.rect(X, Y, A, B); g.clip();
  box(g, X, Y, A, B, "#12315a"); for (let i = 0; i < 5; i++) { g.fillStyle = blend([22, 66, 104], LIT, (i / 5) * glow); const k = 1 - i * 0.19; g.beginPath(); g.ellipse(260, Y + B + 6, A * 0.56 * k, B * 0.98 * k, 0, 0, TAU); g.fill(); }
  for (const [x, h, w, c] of [[172, 84, 20, "#a97be8"], [196, 54, 15, "#7d58c4"], [350, 92, 21, "#f08ab6"], [326, 58, 15, "#c4588e"]]) poly(g, [[x - w / 2, Y + B], [x - w / 2, Y + B - h * 0.72], [x, Y + B - h], [x + w / 2, Y + B - h * 0.72], [x + w / 2, Y + B]], c, INK, 4);
  // its two slabs, and the seal on each
  const gone = ease(p) * (A / 2 - 8);
  for (const [s, n] of [[-1, 0], [1, 1]]) {
    const x = s < 0 ? X - gone : 260 + gone, w = A / 2, mid = x + w / 2, on = st.seals?.[n];
    wall(g, x, Y, w, B, 17 + n * 40, STONE, 32); g.strokeStyle = INK; g.lineWidth = 6; g.strokeRect(x, Y, w, B);
    disc(g, mid, Y + 100, 40, 40, "#48527a", INK, 6); disc(g, mid, Y + 100, 30, 30, null, on ? "#ffd76a" : lit(glow * 0.6), 5);
    // (RELICANTH's on the left, WAILORD's on the right)
    const c = on ? "#ffe9a8" : lit(glow * 0.75); if (n) { disc(g, mid - 3, Y + 104, 17, 10, c); poly(g, [[mid + 10, Y + 102], [mid + 24, Y + 92], [mid + 22, Y + 112]], c); path(g, [[mid - 4, Y + 90], [mid - 4, Y + 82]], c, 4); } else { disc(g, mid + 2, Y + 100, 15, 10, c); poly(g, [[mid - 10, Y + 100], [mid - 24, Y + 90], [mid - 24, Y + 111]], c); poly(g, [[mid - 2, Y + 92], [mid + 6, Y + 82], [mid + 9, Y + 92]], c); }
    if (on) for (let i = 0; i < 6; i++) { const q = i / 6 * TAU + t * 0.06; disc(g, mid + cos(q) * 47, Y + 100 + sin(q) * 47, 4, 4, "#ffe9a8"); }
    path(g, [[x + (n ? 26 : w - 26), Y + 24], [x + (n ? 12 : w - 12), Y + 40], [x + (n ? 12 : w - 12), Y + B - 34], [x + (n ? 26 : w - 26), Y + B - 18]], lit(glow * 0.5), 4);
  }
  // light round the edges of the door, and down its seam
  if (p < 0.9) { box(g, 260 - gone - 3, Y, 3, B, lit(glow)); box(g, 260 + gone, Y, 3, B, lit(glow)); }
  box(g, X, Y, A, 5, lit(glow * 0.8)); box(g, X, Y + B - 6, A, 6, lit(glow));
  g.restore(); g.strokeStyle = INK; g.lineWidth = 7; g.strokeRect(X - 3, Y - 3, A + 6, B + 6);
  // pillars
  for (const x of [84, 384]) {
    box(g, x, 156, 52, 230, STONE[1], INK, 5); box(g, x + 5, 158, 8, 226, STONE[3]); box(g, x + 38, 158, 11, 226, STONE[0]); for (const v of [20, 29]) path(g, [[x + v, 190], [x + v, 352]], INK, 3);
    for (const [y, h] of [[150, 22], [364, 26]]) { box(g, x - 9, y, 70, h, STONE[2], INK, 5); box(g, x - 5, y + 2, 62, 5, "#c3cee0"); }
  }
  // the beam over the door, with its message, and the two tiers on top
  box(g, 46, 104, 428, 48, STONE[1], INK, 6); box(g, 50, 107, 420, 6, "#b7c4da"); box(g, 58, 115, 404, 34, "#2c3459");
  for (const [i, j] of DOTS) box(g, 66 + i * 12, 118 + j * 10, 8, 7, blend([150, 128, 84], [255, 226, 130], glow));
  box(g, 92, 54, 336, 52, STONE[0], INK, 6); box(g, 96, 57, 328, 6, "#97a6c4");
  FACES.forEach(([x, c, dots], i) => { const on = st.wake ? clamp(st.wake * 3 - i) * (sin(t * 0.045 + i * 2.1) > 0.96 ? 0.2 : 1) : 0; disc(g, x, 82, 38, 19, "#353e64", INK, 5); for (const [a, b] of dots) disc(g, x + a * 11, 82 + b * 9, 4.6, 4.6, on ? blend([88, 98, 136], [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16)), on) : "#7583a8"); });
  poly(g, [[174, 56], [190, 8], [330, 8], [346, 56]], STONE[1], INK, 6); path(g, [[194, 13], [326, 13]], "#b7c4da", 6);
  GILLS.forEach((row, j) => [...row].forEach((m, i) => m === "1" && box(g, 222 + i * 5, 16 + j * 4.6, 5.4, 5, lit(glow))));
  // what's come off it, and what grows on it
  poly(g, [[430, 104], [474, 104], [474, 132], [456, 126], [448, 112]], DARK[0], INK, 4); poly(g, [[470, 404], [506, 398], [512, 420], [466, 420]], STONE[1], INK, 5);
  for (const [x, y, w] of [[46, 104, 74], [300, 54, 60], [54, 388, 60], [380, 388, 80], [150, 404, 70]]) { poly(g, [[x, y - 4], [x + w, y - 4], [x + w * 0.88, y + 11], [x + w * 0.6, y + 4], [x + w * 0.35, y + 17], [x + w * 0.12, y + 6]], "#2f8a72"); path(g, [[x + 3, y - 3], [x + w - 3, y - 3]], "#7fd49a", 5); }
  for (const [x, y, h] of [[58, 404, 96], [40, 420, 60], [476, 402, 84]]) { const pts = []; for (let i = 0; i <= 7; i++) pts.push([x + sin(i * 0.8 + t * 0.08 + x) * i * h * 0.016, y - (h * i) / 7]); path(g, pts, "#1d6a58", 10); path(g, pts.map(([a, b]) => [a - 2, b]), "#57b07c", 5); }
}

export function createDoor(view, G, { calm, light, gate, say }) {
  const canvas = document.createElement("canvas"), link = document.createElement("button"); canvas.style.top = "0";
  view.querySelector(".wrecks").append(canvas);
  link.type = "button"; link.className = "wreck wreck--door"; link.dataset.door = ""; link.hidden = true; link.setAttribute("aria-label", "Fusion cave: swim through the sunken door");
  link.innerHTML = `<span class="wreck__tag" data-door-tag><small>Six Woopers inside</small><b>Fusion cave</b><em>Enter</em></span>`; link.firstChild.prepend(framed("cave")); view.append(link);
  const g = createGrid(canvas, ["line"], { letters: true, flat: true, fontSize: () => (G.W < 760 ? 3.4 : 4) }), ctx = canvas.getContext("2d");
  const door = { box: null, near: false, over: false }; let z = 1, row = 0, x0 = 0, cells = [], painted = -1e9, at = 0, going = false, p = 0, cave = null;
  const def = { w: W, h: H, parts: [1], pad: 40, draw(q, st) { temple(q, st); const a = (light() ? 0.16 : 0.24) * (1 - st.p); q.globalCompositeOperation = "source-atop"; q.fillStyle = light() ? `rgba(28, 84, 128, ${a})` : `rgba(12, 40, 80, ${a})`; q.fillRect(-40, -40, W + 80, H + 80); q.globalCompositeOperation = "source-over"; } };
  const state = (t) => ({ t, p, near: door.over || link.matches(":hover, :focus-visible") ? 1 : 0, seals: [gate.relicanth || gate.n >= 0, gate.wailord || gate.n >= 0], wake: gate.n < 0 ? 0 : clamp((gate.n - 50) / 40) });
  const fetchCave = () => (cave ||= import("./cave.js?v=1254").catch(() => (cave = null)));

  function layout(depth) {
    const small = G.W < 760, s = seats(G.cols, depth / G.ch, small, G.cw).door, scale = small ? clamp(G.W / 390, 0.85, 1.4) * 0.7 : clamp(min(G.W / 1370, G.H / 760), 0.74, 1.3);
    z = (WIDE * scale) / W; row = s.y; x0 = clamp(s.x * G.cw - W * z / 2, 4, G.W - W * z - 4);
    Object.assign(canvas.style, { width: W * z + PAD * 2 + "px", height: H * z + PAD * 2 + "px", left: x0 - PAD + "px" }); g.readPalette(); g.resize(); painted = -1e9;
    const c = document.createElement("canvas"), C = c.width = Math.ceil(W * z / G.cw) + 1, R = c.height = Math.ceil(H * z / G.ch) + 1, q = c.getContext("2d", { willReadFrequently: true });
    q.scale(z / G.cw, z / G.ch); temple(q, { t: 0 }); const d = q.getImageData(0, 0, C, R).data, col = round(x0 / G.cw);
    cells = []; for (let i = 0; i < C * R; i++) if (d[i * 4 + 3] > 110) cells.push([col + (i % C), floor(i / C) - round(H * z / G.ch)]);
  }
  function paint(t) {
    const st = state(t), v = 0.3 + 0.1 * sin(t * 0.09) + st.near * 0.12 + p * 0.3; g.clear(); g.actor(def, PAD, PAD, z, st); g.sample(); g.render();
    const X = PAD + 260 * z, Y = PAD + 290 * z, R = 240 * z, s = ctx.createRadialGradient(X, Y, 0, X, Y, R); s.addColorStop(0, `rgba(120, 255, 226, ${v})`); s.addColorStop(1, "rgba(80, 220, 220, 0)");
    ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = s; ctx.fillRect(X - R, Y - R, R * 2, R * 2); ctx.globalCompositeOperation = "source-over";
  }
  function draw(top) {
    const now = performance.now(), y = (row - round(top / G.ch)) * G.ch - H * z, seen = door.seen = y < G.H + 20 && y + H * z > -20;
    door.box = [x0, y, W * z, H * z]; gate.box = seen ? [x0 + WAY[0] * z, y + WAY[1] * z, WAY[2] * z, WAY[3] * z] : null; gate.faces = FACES.map(([x]) => [x0 + (x - 40) * z, y + 60 * z, 80 * z, 44 * z]);
    const near = seen && y > -H * z * 0.4 && y + H * z * 0.6 < G.H; if (door.near !== near) { door.near = near; link.tabIndex = near ? 0 : -1; if (near) fetchCave(); }
    const named = seen && y < G.H - 104 && y + H * z > (G.H < 500 ? 184 : G.W <= 1000 ? 124 : 74); if (link.hidden === named) link.hidden = !named;
    if (named) Object.assign(link.style, { width: W * z + "px", height: H * z + "px", transform: `translate(${round(x0)}px, ${round(y)}px)` });
    link.classList.toggle("is-low", y < (G.W <= 1000 ? 226 : 172)); canvas.style.visibility = seen ? "" : "hidden"; if (!seen) return;
    canvas.style.transform = `translateY(${round(y - PAD)}px)`;
    if (calm() ? painted < 0 || going : now - painted > (going || p > 0 || door.over ? 50 : 170)) { painted = now; paint(calm() ? 20 : now / 83); }
  }
  // The slabs slide apart, and the cave opens out from between them
  async function enter() {
    if (going || !door.box) return; going = true; const [x, y, w, h] = door.box, r = view.getBoundingClientRect(), from = [r.left + x + w / 2, r.top + y + h * 0.66], coming = fetchCave();
    if (!calm()) { sfx("thunder"); at = performance.now(); await new Promise((done) => { const f = (now) => { p = clamp((now - at) / 620); p < 1 ? requestAnimationFrame(f) : done(); }; requestAnimationFrame(f); }); sfx("warp"); }
    const m = await coming; if (!m) { going = false; p = 0; say("The door is stuck. Try it again in a moment.", 3500); return; }
    await m.enterCave({ from, back: link }); p = 0; going = false; painted = -1e9;
  }
  // (?cave goes straight in to meet them, and ?cave=roper to that one's fusing)
  const asked = new URLSearchParams(location.search).get("cave"); if (asked !== null) fetchCave().then((m) => m?.enterCave({ back: link, now: true, fuse: /^[a-z]+$/.test(asked) ? asked : "tour" }));
  link.addEventListener("click", enter); for (const e of ["pointerenter", "focus"]) link.addEventListener(e, () => { painted = -1e9; fetchCave(); });
  return { door, layout, draw, enter, stop: (deep) => (row ? (row * G.ch - H * z * (G.H < 500 ? 0.4 : 0.6)) / deep : null), body: () => [x0 + 40 * z, 0, (W - 80) * z, H * z],
    clear(top) { const base = round(top / G.ch); if (door.seen) for (const [x, y] of cells) G.put(x, row + y - base, " ", 0); },
    lights: () => (door.seen && door.box ? [{ x: door.box[0] + W * z / 2, y: door.box[1] + H * z * 0.62, r: W * z * (0.78 + p * 0.3), p: 0.9 }] : []),
    // Bubbles and motes drift out from under it
    front(now) { if (!door.seen || calm()) return; const [x, y, w, h] = door.box; for (let i = 0; i < 16; i++) { const u = (noise(i) + now / 4200) % 1, n = floor(noise(i) + now / 4200); G.putRgb((x + w * (0.3 + 0.4 * noise(i * 3 + n)) + sin(u * 6 + i) * 9) / G.cw, (y + h * (0.94 - u * 1.05)) / G.ch, u < 0.25 ? "o" : u < 0.6 ? "°" : ".", i % 3 ? 0x9ffcea : 0xffe9a0); } } };
}
