// The full-screen scenes, one for each place: WOOPER's dive to Projects, PELIPPER's letter to Contact, the trainer card out of
// the pond, the flight over the water into the tour, and one for each project. The stage they play on,
// and what the numbers mean, is js/scene.js. (In the head too: the next page finishes what this one began)
(() => {
const { cl, part, mix, soft, out, into, rnd, box, poly, fade, disc, swell, CARDS, SEA } = window.scenes.kit;
const TAU = 6.2832, hump = (t) => Math.sin(cl(t) * Math.PI);
const root = document.currentScript.src.replace(/js\/scenes\.js.*$/, "");
// (drawings of theirs already on the site; a scene that starts before one's here goes without it)
const pics = {}, pic = (name) => { const i = pics[name] ||= Object.assign(new Image(), { src: `${root}assets/pokemon/${name}.png` }); return i.complete && i.naturalWidth ? i : null; };
// The hole the next page shows through, and how big the page is behind it
const hole = (T, a) => 0.05 + 1.15 * into(part(T, a, 1)) + 0.14 * part(T, a, a + 0.25);
const behind = (T, a) => [T > a ? Math.min(1, 1.1 * hole(T, a)) : 1 + 0.16 * soft(part(T, 0, 0.5)), 0, 0];
// A face painted once, turned about its middle in strips, the near side bigger
function turned(g, face, x, y, w, h, angle, n = 26) {
  const c = Math.cos(angle), s = Math.sin(angle), far = w * 2.6, at = (d) => { const k = far / (far + d * s); return [x + d * c * k, k]; };
  for (let i = 0; i < n; i++) {
    const [x0, k0] = at((i / n - 0.5) * w), [x1, k1] = at(((i + 1) / n - 0.5) * w), k = (k0 + k1) / 2, left = Math.min(x0, x1);
    g.drawImage(face, (i / n) * face.width, 0, face.width / n, face.height, left - 0.2, y - (h / 2) * k, Math.abs(x1 - x0) + 0.4, h * k);
  }
}
const faces = {};
document.addEventListener("townchange", () => { for (const k in faces) delete faces[k]; });
function face(name, w, h, k, draw) {
  if (faces[name]) return faces[name];
  const c = document.createElement("canvas"), g = window.dye(c.getContext("2d")); c.width = w * k; c.height = h * k; g.scale(k, k); draw(g, w, h);
  return (faces[name] = c);
}

/* ---------- WOOPER itself, the pond's own puppet, for any scene that wants it ---------- */
// (in Austin's colours when it's wearing them. Until it's here, its picture stands in)
let puppets = null, coming = null;
const fetchWooper = () => (coming ||= import(`${root}js/cast.js`).then(async (m) => { if (!m.WOOPER.base) await m.loadCast([m.WOOPER]); puppets = m; }, () => { puppets = {}; }));
const isHere = () => { fetchWooper(); return !!puppets; };
// Standing at x, y, `size` tall. It leans and spins about its middle, and squashes down onto its feet
function wooper(g, x, y, size, { dir = 1, rot = 0, sx = 1, sy = 1, ...st } = {}) {
  const d = puppets?.WOOPER, im = d?.base ? null : pic("wooper"); if (!d?.base && !im) return;
  g.save(); g.translate(x, y - size * 0.5 * sy); g.scale(dir, 1); g.rotate(rot); g.translate(0, size * 0.5 * sy);
  if (im) { const q = (size * 1.25) / 475; g.scale(sx, sy); g.drawImage(im, -237 * q, -428 * q, 475 * q, 475 * q); }
  else { g.scale((size / d.h) * sx, (size / d.h) * sy); g.translate(-d.w * 0.52, -d.h); g.filter = "saturate(1.75)"; d.draw(g, { t: 0, ...st }); g.filter = "none"; } // (as bright as the pond's)
  g.restore();
}

/* ---------- Projects: WOOPER runs, leaps off the bank, and you follow it down to them ---------- */
const VIEW = {
  light: { sky: ["#6fb9e4", "#a9dcef", "#fff0c4"], sun: "#fff6cf", hill: ["#7fb0c4", "#5f9a86"], sea: ["#a8e2ec", "#4ea9c9", "#23709b", "#15507a"], foam: "#ffffff", bank: ["#8fc06a", "#5f8f4c", "#a87f51", "#7b5a3a"] },
  dark: { sky: ["#071427", "#12365c", "#3c6f94"], sun: "#f7edc8", hill: ["#183a58", "#0f2b3f"], sea: ["#4d9bb8", "#1b5f86", "#0d3b62", "#071f3b"], foam: "#d5f4f7", bank: ["#4f8a56", "#2f5f41", "#6d5239", "#443122"] },
};
const DEEP = { light: ["#3fb3cf", "#2585b0", "#15598a", "#0c3a66"], dark: ["#2583a6", "#125a83", "#0a3a60", "#062443"] };
// Measured in WOOPERs: x from the edge of the bank, y up from its grass. Water's a little below, the page far below
const SEAL = -0.24, BED = -6.4, IN = 0.52, DOWN = 0.8;
function dive(T) {
  const p = { x: 0, y: 0, rot: 0, sx: 1, sy: 1, walk: null, lift: 0, mood: null };
  if (T < 0.22) { const k = part(T, 0, 0.22), ph = k * TAU * 2.6; p.x = mix(-4.4, -0.42, 0.7 * k + 0.3 * k * k); p.walk = ph; p.y = Math.abs(Math.sin(ph)) * 0.1; p.rot = 0.16 + Math.sin(ph) * 0.1; p.sy = 1 + Math.sin(ph * 2) * 0.05; p.sx = 2 - p.sy; p.lift = -0.25 + Math.sin(ph * 2 - 1) * 0.2; return p; }
  if (T < 0.3) { const k = part(T, 0.22, 0.3), d = Math.sin(Math.min(1, k * 1.5) * Math.PI / 2) * (1 - part(k, 0.82, 1) * 0.5); p.x = mix(-0.42, -0.32, k); p.sy = 1 - 0.42 * d; p.sx = 1 + 0.32 * d; p.rot = -0.1 * d; p.lift = -0.35 * d; return p; }
  // (it hangs a moment at the top)
  if (T < IN) { const k = part(T, 0.3, IN), s = 2 * k - 1, u = 0.5 + 0.5 * Math.sign(s) * Math.abs(s) ** 1.45, go = 1 - part(k, 0, 0.36); p.x = mix(-0.32, 2.5, u); p.y = 4 * 2.15 * u * (1 - u) + SEAL * u; p.rot = TAU * soft(part(k, 0.3, 0.86)) + 0.3 * go * hump(part(k, 0, 0.4)); p.sy = 1 + 0.42 * go - 0.12 * part(k, 0.4, 0.8); p.sx = 1 - 0.24 * go + 0.1 * part(k, 0.4, 0.8); p.lift = mix(-0.6, 0.55, part(k, 0.2, 0.9)); return p; }
  const k = part(T, IN, DOWN), hit = hump(part(T, DOWN, 0.875));
  p.x = 2.5 + 0.12 * Math.sin(k * 7); p.y = mix(SEAL, BED, 1 - (1 - k) ** 1.4); p.rot = Math.sin(k * 9) * 0.12 * (1 - k); p.lift = T < DOWN ? 0.55 + Math.sin(k * 26) * 0.12 : 0.55 * (1 - part(T, DOWN, 0.9)) + hit * 0.3;
  p.sy = T < DOWN ? 1.1 : 1 - 0.36 * hit; p.sx = T < DOWN ? 0.95 : 1 + 0.28 * hit;
  if (T > 0.875) { const j = part(T, 0.875, 1); p.y += Math.abs(Math.sin(j * TAU)) * 0.16; p.mood = "happy"; }
  return p;
}
// The camera, for a screen `a` times as wide as it is high: how tall WOOPER is, what's in the middle, how close, and
// how far down the screen the page begins
function watch(T, a) {
  const U = Math.min(0.36, a * 0.42), p = dive(T), lag = dive(T > IN && T < DOWN ? Math.max(IN, T - 0.03) : T), z = 1 + 0.28 * soft(part(T, 0.17, 0.26)) - 0.42 * soft(part(T, 0.29, 0.4)) + 0.3 * soft(part(T, 0.44, 0.54)) - 0.16 * soft(part(T, 0.58, 0.74)), u = U * z;
  const deep = soft(part(T, 0.42, 0.56)), land = soft(part(T, 0.6, DOWN)), rest = 0.24 / u;
  let cy = Math.min(lag.y, T > DOWN ? BED : 9) * mix(0.72, 1, deep) + mix(0.42, 0.1, deep) + (rest - 0.1) * land, edge = 0.5 + (cy - BED) * u;
  if (T > 0.86) { const go = part(T, 0.86, 1); const to = mix(edge, -0.12, go * go * (3 - 2 * go) * 0.5 + go * go * 0.5); cy -= (edge - to) / u; edge = to; }
  return { p, u, cy, cx: p.x + mix(0.7, 0.05, soft(part(T, 0.24, 0.46))), edge: T >= 1 ? 0 : edge };
}
const leap = {
  ms: 2000, cut: 0.66, warm: () => { fetchWooper(); }, set: isHere,
  page: (T) => [1, 0, T <= 0.66 ? 0 : Math.min(1.4, Math.max(0, watch(T, innerWidth / innerHeight).edge))],
  paint(g, w, h, T, run, day, at, back) {
    const v = VIEW[day ? "light" : "dark"], blue = DEEP[day ? "light" : "dark"], { p, u, cx, cy, edge } = watch(T, w / h), S = u * h, tx = document.documentElement.dataset.town === "tx";
    const jolt = back ? 0 : part(T, IN, IN + 0.07), shake = jolt > 0 && jolt < 1 ? Math.sin(jolt * 34) * (1 - jolt) * h * 0.03 : 0, land = T > DOWN && T < 0.86 ? Math.sin((T - DOWN) * 260) * (0.86 - T) * h * 0.22 : 0;
    const X = (x) => w / 2 + (x - cx) * S, Y = (y) => h / 2 + (cy - y) * S + shake + land, floor = edge * h + land, top = Y(SEAL);
    g.save(); if (T < 0.12) { opening(g, w, h, at, part(T, 0, 0.12), 0.2); }
    if (top > -h * 0.2) {
      // the far side of the pond, slower the further off it is
      const far = (y, k) => h / 2 + (cy * k - y) * S * 0.9 + shake * k, hy = Math.min(top, far(0.02, 0.62));
      g.fillStyle = fade(g, 0, hy - h * 0.95, 0, hy, v.sky); g.fillRect(0, 0, w, h);
      const sx = w * 0.76 - cx * S * 0.05, sy = hy - h * 0.46; g.fillStyle = day ? "#ffe9a6" : "#24527a"; disc(g, sx, sy, h * 0.1); g.fill(); g.fillStyle = v.sun; disc(g, sx, sy, h * 0.07); g.fill();
      if (!day) for (let i = 0; i < 46; i++) { g.fillStyle = "#e9f3ff"; g.fillRect(rnd(i) * w, hy - h * (0.24 + rnd(i, 1) * 1.1), 1.6, 1.6); }
      else for (let i = 0; i < 4; i++) { const x = ((i * 0.37 + 0.1) * w * 1.4 - cx * S * 0.1 + w * 3) % (w * 1.4) - w * 0.2, y = hy - h * (0.36 + 0.13 * (i % 3)); g.fillStyle = "#ffffff"; for (const [a, b, r] of [[-1, 0, 0.7], [0, -0.35, 1], [1.1, 0, 0.75]]) { disc(g, x + a * h * 0.045, y + b * h * 0.045, r * h * 0.042); g.fill(); } g.fillRect(x - h * 0.07, y, h * 0.15, h * 0.03); }
      // hills, the tower over them, and the trees along the shore
      const slide = (k) => cx * S * k;
      g.fillStyle = v.hill[0]; g.beginPath(); g.moveTo(0, hy + 1); for (let x = 0; x <= w + 5; x += 5) { const q = (x + slide(0.12)) / h; g.lineTo(x, hy - h * (0.13 + 0.035 * Math.sin(q * 3.1) + 0.02 * Math.sin(q * 7 + 1))); } g.lineTo(w + 5, hy + 1); g.fill();
      { const x = w * 0.6 - slide(0.14), b = h * 0.026, y = hy - h * (tx ? 0.4 : 0.36), stone = day ? "#d9c7a0" : tx ? "#e08a3a" : "#8a7a68", dim = day ? "#b39c74" : tx ? "#a4540f" : "#5c5148"; g.fillStyle = stone; g.fillRect(x - b, y, b * 2, hy - y); g.fillStyle = dim; g.fillRect(x + b * 0.4, y, b * 0.6, hy - y); g.fillStyle = stone; if (tx) { g.fillRect(x - b * 0.66, y - b * 1.3, b * 1.3, b * 1.4); poly(g, [[x - b * 0.8, y - b * 1.2], [x + b * 0.8, y - b * 1.2], [x, y - b * 2.4]]); g.fill(); g.fillRect(x - b * 1.9, hy - h * 0.13, b * 3.8, h * 0.13); } else { g.fillRect(x - b * 1.15, y - b * 0.4, b * 2.3, b * 0.6); poly(g, [[x - b, y - b * 0.3], [x + b, y - b * 0.3], [x, y - b * 1.7]]); g.fillStyle = day ? "#6f8f86" : "#33504e"; g.fill(); } g.fillStyle = "#fff6cf"; disc(g, x, y + b * 1.2, b * 0.62); g.fill(); }
      for (let i = -2; i < w / (h * 0.09) + 3; i++) { const id = i + Math.floor(slide(0.24) / (h * 0.09)), x = i * h * 0.09 - (slide(0.24) % (h * 0.09)), r = h * (0.055 + rnd(id, 3) * 0.04); for (const [a, b, q] of [[-0.55, 0.45, 0.72], [0.6, 0.5, 0.66], [0, 0.95, 0.85]]) { g.fillStyle = day ? "#8cc08f" : "#2a5d63"; disc(g, x + a * r, hy - b * r, q * r); g.fill(); g.fillStyle = v.hill[1]; disc(g, x + (a + 0.1) * r, hy - (b - 0.13) * r, q * r); g.fill(); } } g.fillStyle = v.hill[1]; g.fillRect(0, hy - h * 0.022, w, h * 0.024);
      // the water, out to them
      if (top > hy) { g.fillStyle = fade(g, 0, hy, 0, top, [v.sea[1], v.sea[0]]); g.fillRect(0, hy, w, top - hy + 1); g.lineCap = "round"; for (let i = 0; i < 26; i++) { const q = rnd(i, 5), y = hy + (top - hy) * q, l = h * (0.02 + 0.07 * q), x = ((rnd(i, 6) * 1.5 * w - cx * S * (0.24 + 0.6 * q) + Math.sin(run * 3 + i) * 3) % (w * 1.3) + w * 1.3) % (w * 1.3) - w * 0.15; g.strokeStyle = i % 3 ? v.foam : v.sea[2]; g.lineWidth = 1 + q * 2; g.beginPath(); g.moveTo(x - l, y); g.lineTo(x + l, y); g.stroke(); } }
    }
    // under it: lighter at the top, and shafts of light coming down
    if (top < h) {
      const y0 = Math.max(0, top), tone = (y) => { const q = cl((SEAL - (cy - (y - h / 2) / S)) / 6.2) * 3, i = Math.min(2, Math.floor(q)), f = q - i, a = blue[i], b = blue[i + 1], c = [1, 3, 5].map((n) => Math.round(mix(parseInt(a.slice(n, n + 2), 16), parseInt(b.slice(n, n + 2), 16), f))); return `rgb(${c})`; };
      g.fillStyle = fade(g, 0, y0, 0, h, [tone(y0), tone((y0 + h) / 2), tone(h)]); g.fillRect(0, y0, w, h - y0);
      const wet = 1 - part(-p.y, 1.5, 6.4) * 0.75; for (let i = 0; i < 6; i++) { const x = w * (i / 5.2) - cx * S * 0.12 + Math.sin(run * 1.3 + i) * w * 0.02 + h * 0.3, b = h * (0.05 + rnd(i, 11) * 0.07); g.fillStyle = `rgb(190 248 255 / ${(0.17 + 0.09 * rnd(i, 12)) * wet})`; poly(g, [[x, y0], [x + b, y0], [x + b * 2.4 - h * 0.42, h], [x - h * 0.42, h]]); g.fill(); }
      // the projects, hung up on the way down
      CARDS.forEach(([, , [ink, trim], pic], i) => { const side = i % 2 ? -1 : 1, reach = Math.min(1.62, (w / S) * 0.36), x = X(2.5 + side * reach), y = Y(-1.75 - i * 1.12), k = (S / 100) * Math.min(1, (w / S) * 0.3), sway = Math.sin(run * 2.4 + i * 2) * 0.05 - side * 0.07; if (y < -S || y > h + S || y < top + S * 0.3) return;
        g.save(); g.translate(x, y); g.rotate(sway); g.scale(k, k); g.fillStyle = "#1c120b"; box(g, -48, -40, 98, 84, 4); g.fill(); g.fillStyle = "#b9814a"; box(g, -48, -42, 96, 82, 4); g.fill(); g.fillStyle = "#e0ab6b"; g.fillRect(-46, -41, 92, 4); g.fillStyle = trim; g.fillRect(-41, -35, 82, 68); g.fillStyle = ink; g.fillRect(-37, -31, 74, 60); pic(g); g.restore(); });
      // bubbles: some already there, and the ones it takes down with it
      const bubble = (x, y, r) => { if (y < top + r || y > h + r || r < 0.7) return; g.fillStyle = "#0e4c74"; disc(g, x, y, r * 1.18); g.fill(); g.fillStyle = "#a9ecf7"; disc(g, x, y, r); g.fill(); g.fillStyle = tone(cl(y / h) * h); disc(g, x + r * 0.14, y + r * 0.16, r * 0.66); g.fill(); g.fillStyle = "#ffffff"; disc(g, x - r * 0.36, y - r * 0.4, r * 0.28); g.fill(); };
      for (let i = 0; i < 44; i++) bubble(X(cx + (rnd(i, 20) - 0.5) * (w / S) * 1.1) + Math.sin(run * 3 + i) * 3, Y(SEAL - 0.4 - rnd(i, 21) * 6.6 + run * (0.5 + rnd(i, 22) * 0.5) * (back ? -1 : 1)), S * (0.018 + rnd(i, 23) ** 2 * 0.075));
      for (let i = 0; i < 46; i++) { const born = back ? DOWN - i * 0.006 : IN + i * 0.006, age = back ? born - T : T - born; if (age <= 0 || age > 0.17) continue; const q = dive(born); bubble(X(q.x + (rnd(i, 24) - 0.5) * 0.95 * (0.5 + age * 6)), Y(q.y + 0.45 + age * (back ? -3 : 5)), S * (0.03 + rnd(i, 25) * 0.085) * (1 - age * 3)); }
    }
    // the bank it goes off: grass, and what's under it
    if (X(0) > -S * 0.5 && Y(-3.4) > 0) {
      const e = X(0), y = Y(0); g.fillStyle = fade(g, 0, y, 0, Y(-3.2), [v.bank[2], v.bank[3], "#2b2019"]); g.beginPath(); g.moveTo(-5, y); g.lineTo(e - S * 0.1, y); g.quadraticCurveTo(e + S * 0.04, y + S * 0.03, e, y + S * 0.3); g.quadraticCurveTo(e - S * 0.5, y + S * 1.2, e - S * 1.5, y + S * 3.4); g.lineTo(-5, y + S * 3.4); g.fill();
      for (let i = 0; i < 16; i++) { const x = X(-0.5 - rnd(i, 31) * 5), q = y + S * (0.32 + rnd(i, 32) * 1.1); if (x > e - S * 0.55 || x < -S * 0.2) continue; g.fillStyle = i % 2 ? v.bank[2] : "#c9a878"; g.beginPath(); g.ellipse(x, q, S * (0.05 + rnd(i, 33) * 0.06), S * 0.045, 0, 0, TAU); g.fill(); }
      g.fillStyle = v.bank[1]; box(g, -5, y - S * 0.02, e + 5, S * 0.2, S * 0.05); g.fill(); g.fillStyle = v.bank[0]; g.fillRect(-5, y - S * 0.03, e + 2, S * 0.09);
      g.lineCap = "round"; for (let i = 0; i < 64; i++) { const x = X(-i * 0.095 - 0.03), t = S * (0.07 + rnd(i, 34) * 0.13); if (x < -5 || x > w + 5) continue; const near = Math.abs(-i * 0.095 - p.x) < 0.45 && p.y < 0.3 ? Math.sign(-i * 0.095 - p.x) * S * 0.08 : Math.sin(run * 3 + i) * S * 0.015; g.strokeStyle = v.bank[i % 3 ? 0 : 1]; g.lineWidth = Math.max(1, S * 0.026); g.beginPath(); g.moveTo(x, y); g.lineTo(x + near, y - t); g.stroke(); if (i % 9 === 4) { g.fillStyle = i % 2 ? "#ffd75c" : "#f6a9c4"; disc(g, x + near, y - t, S * 0.04); g.fill(); } }
      // cattails at the edge
      for (let i = 0; i < 4; i++) { const x = e + S * (0.05 + i * 0.12), t = S * (0.75 + rnd(i, 35) * 0.5), s = Math.sin(run * 2.4 + i) * S * 0.04 + (T > 0.3 && T < 0.45 ? hump(part(T, 0.3, 0.45)) * S * 0.22 : 0); g.strokeStyle = v.bank[1]; g.lineWidth = Math.max(1.2, S * 0.028); g.beginPath(); g.moveTo(x, top + S * 0.1); g.quadraticCurveTo(x, top - t * 0.5, x + s, top - t); g.stroke(); g.fillStyle = "#7a4a26"; g.beginPath(); g.ellipse(x + s, top - t, S * 0.045, S * 0.13, s / S, 0, TAU); g.fill(); }
    }
    // the top of the water
    if (top > -h * 0.1 && top < h * 1.1) { const e = Math.max(-5, X(0.02)), wave = (x) => Math.sin(x * 0.07 + run * 6) * S * 0.018 + Math.sin(x * 0.023 - run * 4) * S * 0.025; g.beginPath(); g.moveTo(e, top + S * 0.09); for (let x = e; x <= w + 6; x += 5) g.lineTo(x, top + wave(x)); g.lineTo(w + 6, top + S * 0.09); g.fillStyle = v.foam; g.fill(); }
    // where it's been, and WOOPER
    const past = back ? 1 : -1; if (T > 0.31 && T < IN + 0.03) for (const [up, long, ink] of [[0.2, 9, v.foam], [0.5, 13, "#8fdcf2"], [0.8, 9, v.foam]]) { g.strokeStyle = ink; g.lineCap = "round"; for (let i = 3; i < long; i++) { const a = T + past * i * 0.009, b = a + past * 0.009; if (Math.min(a, b) < 0.31 || Math.max(a, b) > IN) continue; const q = dive(a), r = dive(b); g.lineWidth = S * 0.055 * (1 - i / long) + 0.8; g.beginPath(); g.moveTo(X(q.x), Y(q.y + up)); g.lineTo(X(r.x), Y(r.y + up)); g.stroke(); } }
    if (T < 0.3) for (let i = 0; i < 9; i++) { const when = 0.02 + i * 0.026, a = (T - when) / 0.07; if (a <= 0 || a >= 1) continue; const q = dive(when); g.fillStyle = i % 2 ? v.bank[2] : "#e6d3a4"; for (const s of [-1, 0, 1]) { disc(g, X(q.x - 0.25 + s * 0.14 * a), Y(0.05 + a * (0.2 + 0.1 * Math.abs(s))), S * 0.07 * (1 - a)); g.fill(); } }
    const swim = back && p.y < SEAL && T < DOWN, st = { t: Math.floor(run * 12) * 4, walk: swim ? run * 26 : p.walk, lift: back && T > IN && T < DOWN ? -0.3 : p.lift, mood: p.mood };
    if (T >= 0.62 && T < DOWN) { const f = g.createRadialGradient(X(p.x), Y(p.y + 0.5), 0, X(p.x), Y(p.y + 0.5), S * 1.1); f.addColorStop(0, "rgb(150 236 255 / 0.5)"); f.addColorStop(1, "rgb(150 236 255 / 0)"); g.fillStyle = f; disc(g, X(p.x), Y(p.y + 0.5), S * 1.1); g.fill(); }
    wooper(g, X(p.x), T > DOWN ? floor - (p.y - BED) * S : Y(p.y), S, { dir: back ? -1 : 1, rot: p.rot, sx: p.sx, sy: swim ? 1.14 : p.sy, ...st });
    // in it goes: a crown of water, and what's thrown off it
    const hit = back ? part(IN + 0.02 - T, 0, 0.17) : part(T, IN - 0.005, IN + 0.16);
    if (hit > 0 && hit < 1 && top > -S * 1.5) {
      const x = X(2.5), up = hump(Math.min(1, hit * 1.15)) * S * 1.25, wide = S * (0.35 + 0.75 * out(hit));
      for (const [k, c, thin] of [[1, v.sea[1], 1], [0.84, v.sea[0], 0.7], [0.6, v.foam, 0.4]]) { g.fillStyle = c; for (let i = 0; i < 11; i++) { const s = i / 5 - 1, tall = up * k * (0.55 + 0.45 * Math.abs(s) + 0.3 * rnd(i, 45)), bx = x + s * wide * 0.8, tipx = x + s * wide * (1.25 + 0.5 * hit), b = S * 0.15 * thin, r = S * 0.075 * thin; g.beginPath(); g.moveTo(bx - b, top + S * 0.05); g.quadraticCurveTo(bx - b * 0.4 + s * S * 0.04, top - tall * 0.7, tipx - r, top - tall); g.arc(tipx, top - tall, r, Math.PI, TAU); g.quadraticCurveTo(bx + b * 0.4 + s * S * 0.08, top - tall * 0.6, bx + b, top + S * 0.05); g.fill(); } g.beginPath(); g.ellipse(x, top + S * 0.04, wide * 1.1, S * 0.13 * k, 0, 0, TAU); g.fill(); }
      for (let i = 0; i < 40; i++) { const a = (i % 2 ? 1 : -1) * (0.12 + rnd(i, 41) * 1.35), q = cl(hit * (0.9 + rnd(i, 42) * 0.5)), y = (1.4 + rnd(i, 43) * 1.6) * 4 * q * (1 - q) * 0.62, r = S * (0.03 + rnd(i, 44) ** 2 * 0.1) * (1 - q * 0.5); if (q >= 1) continue; g.fillStyle = i % 3 ? v.sea[0] : v.foam; g.beginPath(); g.ellipse(x + a * S * (0.3 + q), top - y * S, r, r * 1.35, a * 0.5, 0, TAU); g.fill(); }
    }
    // the page, coming up to meet it: sand along the top of it, weed at the sides
    if (floor < h * 1.3) {
      const sand = day ? ["#f3dca4", "#d3b071", "#a98450"] : ["#d8bd84", "#a78854", "#745a37"], thick = Math.max(h * 0.05, S * 0.16);
      g.lineCap = "round"; for (let i = 0; i < 18; i++) { const side = i % 2 ? 1 : -1, x = w / 2 + side * (w * 0.5 - (i >> 1) * S * 0.085 - S * 0.04), t = S * (0.4 + rnd(i, 51) * 0.75) * (1 - (i >> 1) * 0.06), s = Math.sin(run * 2.6 + i * 1.3) * S * 0.1; g.strokeStyle = ["#2f8f5e", "#57bd77", "#1d6a50"][i % 3]; g.lineWidth = Math.max(1.6, S * 0.045); g.beginPath(); g.moveTo(x, floor); g.quadraticCurveTo(x - s, floor - t * 0.55, x + s, floor - t); g.stroke(); }
      const puff = back ? 0 : part(T, DOWN, 0.93); if (puff > 0 && puff < 1) for (let i = 0; i < 18; i++) { const s = i % 2 ? 1 : -1; g.fillStyle = sand[i % 2]; g.globalAlpha = 1 - puff; disc(g, X(p.x) + s * S * (0.3 + out(puff) * (0.4 + rnd(i, 52) * 0.9)), floor - S * (0.05 + hump(puff) * 0.3 * rnd(i, 53)), S * (0.05 + 0.08 * rnd(i, 54))); g.fill(); } g.globalAlpha = 1;
      g.fillStyle = sand[0]; g.beginPath(); g.moveTo(-5, floor + thick); for (let x = 0; x <= w + 6; x += 6) g.lineTo(x, floor + Math.sin(x * 0.045) * thick * 0.12 + Math.sin(x * 0.017 + 2) * thick * 0.12); g.lineTo(w + 6, floor + thick); g.fill();
      g.fillStyle = sand[1]; g.fillRect(-5, floor + thick * 0.42, w + 10, thick * 0.6); g.fillStyle = sand[2]; g.fillRect(-5, floor + thick * 0.8, w + 10, thick * 0.2);
      for (let i = 0; i < 40; i++) { g.fillStyle = sand[i % 3]; g.fillRect(rnd(i, 55) * w, floor + thick * (0.25 + rnd(i, 56) * 0.5), S * 0.05, S * 0.03); }
      if (T > 0.66) g.clearRect(-5, floor + thick, w + 10, h * 2);
    }
    g.restore();
    if (T < 0.12) { const e = soft(part(T, 0, 0.12)), a = at || { x: w / 2, y: h / 2, w: 4, h: 4 }, x0 = mix(a.x - a.w, 0, e), y0 = mix(a.y - a.h, 0, e), x1 = mix(a.x + a.w, w, e), y1 = mix(a.y + a.h, h, e); g.strokeStyle = v.foam; g.lineWidth = h * 0.02; box(g, x0, y0, x1 - x0, y1 - y0, 0.2 * (1 - e) * Math.min(w, h)); g.stroke(); }
  },
};

/* ---------- PELIPPER brings the letter: down from its bill, over the screen, open, and the page is in it ---------- */
const CREAM = "#fbeecb", FOLD = "#d9bd84", INKED = "#1d3854";
function stripes(g, x, y, w, h, b) {
  g.save(); box(g, x, y, w, h); g.clip(); g.beginPath(); g.rect(x, y, w, h); g.rect(x + b, y + b, w - b * 2, h - b * 2); g.clip("evenodd");
  g.fillStyle = CREAM; g.fillRect(x, y, w, h);
  const n = b * 2.1; for (let i = -Math.ceil(h / n) - 1; i < (w + h) / n; i++) { g.fillStyle = i % 2 ? "#d8483c" : "#2f6fb3"; poly(g, [[x + i * n, y + h], [x + i * n + n * 0.52, y + h], [x + i * n + n * 0.52 + h, y], [x + i * n + h, y]]); g.fill(); }
  g.restore();
}
const LETTER = { w: 150, h: 100 };
const front = () => face("front", LETTER.w, LETTER.h, 3, (g, w, h) => {
  g.fillStyle = fade(g, 0, 0, w, h, ["#fff7dd", CREAM, "#ecd7a4"]); g.fillRect(0, 0, w, h); stripes(g, 0, 0, w, h, 6);
  g.fillStyle = "#3f8f9f"; g.fillRect(114, 14, 24, 28); g.fillStyle = "#bfe9ef"; g.fillRect(116, 16, 20, 24); g.fillStyle = "#4f9fd0"; disc(g, 126, 27, 7); g.fill(); g.fillStyle = "#f0a0b8"; g.fillRect(116.5, 25, 4, 3); g.fillRect(131.5, 25, 4, 3); g.fillStyle = INKED; disc(g, 123.5, 25, 1.2); g.fill(); disc(g, 128.5, 25, 1.2); g.fill();
  g.strokeStyle = INKED; g.lineWidth = 1.6; disc(g, 105, 26, 10); g.stroke(); for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(82, 20 + i * 6); g.lineTo(98, 20 + i * 6); g.stroke(); }
  g.fillStyle = INKED; for (const [y, l] of [[54, 62], [64, 78], [74, 46]]) g.fillRect(34, y, l, 3.4);
});
// (its back: the flap's point and the seal are in the middle)
const pocket = (g, w, h) => { poly(g, [[0, 0], [w / 2, h * 0.56], [w, 0], [w, h], [0, h]]); };
const back = () => face("back", LETTER.w, LETTER.h, 3, (g, w, h) => {
  g.fillStyle = "#f3dfae"; g.fillRect(0, 0, w, h); stripes(g, 0, 0, w, h, 6); flapless(g, w, h);
  flap(g, w, h, 1); seal(g, w / 2, h * 0.56, 11);
});
function flapless(g, w, h) {
  pocket(g, w, h); g.fillStyle = fade(g, 0, h * 0.2, 0, h, [CREAM, "#f0dba8"]); g.fill();
  g.strokeStyle = FOLD; g.lineWidth = w * 0.011; g.beginPath(); g.moveTo(0, h); g.lineTo(w / 2, h * 0.6); g.lineTo(w, h); g.stroke();
  g.strokeStyle = "#c9a767"; g.beginPath(); g.moveTo(0, 0); g.lineTo(w / 2, h * 0.56); g.lineTo(w, 0); g.stroke();
}
// (`way`: 1 shut, 0 edge on, -1 thrown right back)
function flap(g, w, h, way) {
  poly(g, [[0, 0], [w / 2, h * 0.58 * way], [w, 0]]); g.fillStyle = way > 0 ? fade(g, 0, 0, 0, h * 0.58, ["#fff4d3", "#f2dcab"]) : "#dcc18a"; g.fill(); g.strokeStyle = "#b8934f"; g.lineWidth = w * 0.013; g.stroke();
}
function seal(g, x, y, r) {
  g.fillStyle = "#8a1f28"; disc(g, x + r * 0.1, y + r * 0.14, r); g.fill(); g.fillStyle = "#cf3a3c"; disc(g, x, y, r); g.fill(); g.strokeStyle = "#f2897c"; g.lineWidth = r * 0.16; g.beginPath(); g.arc(x, y, r * 0.78, 3.3, 5); g.stroke();
  // (a drop of water pressed in it)
  g.fillStyle = "#ffd9c8"; g.beginPath(); g.moveTo(x, y - r * 0.55); g.quadraticCurveTo(x + r * 0.55, y + r * 0.05, x + r * 0.32, y + r * 0.32); g.arc(x, y + r * 0.2, r * 0.36, 0.3, 2.84); g.quadraticCurveTo(x - r * 0.55, y + r * 0.05, x, y - r * 0.55); g.fill();
}
// PELIPPER on the wing. Its drawing stands with its wings down, so they're cut off it and beaten here
const WING = [[284, 178], [336, 184], [366, 262], [408, 330], [468, 440], [380, 474], [334, 420], [288, 344], [280, 250]];
function pelipper(g, x, y, size, beat, tilt) {
  const im = pic("pelipper"), k = size / 431;
  g.save(); g.translate(x, y); g.rotate(tilt); g.scale(k, k); g.translate(-237, -200);
  const wing = (px, py, a, sx, dark) => {
    g.save(); g.translate(px, py); g.rotate(a); g.scale(sx, 1);
    g.beginPath(); g.moveTo(-34, 14); g.quadraticCurveTo(60, -86, 210, -76); g.quadraticCurveTo(330, -66, 404, -18); g.lineTo(372, 10); g.lineTo(386, 34); g.lineTo(340, 40); g.lineTo(344, 66); g.lineTo(290, 60); g.quadraticCurveTo(140, 92, -20, 66); g.closePath();
    g.fillStyle = dark ? "#b9cbd9" : "#f7fbff"; g.fill(); g.strokeStyle = "#1c2b3a"; g.lineWidth = 9; g.stroke();
    g.beginPath(); g.moveTo(262, -72); g.quadraticCurveTo(340, -58, 404, -18); g.lineTo(372, 10); g.lineTo(386, 34); g.lineTo(340, 40); g.lineTo(344, 66); g.lineTo(290, 60); g.quadraticCurveTo(250, 0, 262, -72); g.fillStyle = dark ? "#4b8fb4" : "#7cc4e4"; g.fill();
    g.strokeStyle = dark ? "#8aa4b8" : "#a9c2d4"; g.lineWidth = 7; for (const [a0, b0, a1, b1] of [[60, 20, 250, -8], [70, 48, 262, 28]]) { g.beginPath(); g.moveTo(a0, b0); g.lineTo(a1, b1); g.stroke(); }
    g.restore();
  };
  const up = -0.95 * beat - 0.35;
  wing(296, 190, up - 0.35, 0.82, true);
  if (im) {
    g.save(); g.beginPath(); g.rect(0, 0, 475, 475); WING.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath(); g.clip("evenodd"); g.drawImage(im, 0, 0, 475, 475); g.restore();
    for (const [ink, more] of [["#1c2b3a", 10], ["#eef4fa", 0]]) { g.fillStyle = ink; g.beginPath(); g.ellipse(308, 262, 38 + more, 84 + more, -0.1, 0, TAU); g.fill(); }
  }
  wing(304, 214, up, 1, false);
  g.restore();
}
const mail = {
  ms: 1400, cut: 0.6, warm: () => { pic("pelipper"); front(); back(); },
  page(T) { if (T <= 0.6) return [1, 0, 0]; const k = hole(T, 0.7); return [Math.min(1, 1.08 * k), 0, 0.5 * (1 - soft(part(T, 0.66, 0.92)))]; },
  paint(g, w, h, T, run, day, at) {
    const open = part(T, 0.6, 0.72);
    g.save();
    if (T < 0.6) {
      const v = VIEW[day ? "light" : "dark"], bank = soft(part(T, 0, 0.3)) * 0.1 - soft(part(T, 0.28, 0.6)) * 0.16, dim = 1;
      if (T < 0.12) opening(g, w, h, at, part(T, 0, 0.12), 0.2);
      // high over the pond, leaning as it turns, with the clouds going by
      g.save(); g.translate(w / 2, h / 2); g.rotate(bank); g.scale(1.2, 1.2); g.translate(-w / 2, -h / 2);
      const hy = h * 0.72; g.fillStyle = fade(g, 0, -h * 0.1, 0, hy, v.sky); g.fillRect(-w, -h, w * 3, h * 3);
      g.fillStyle = v.sun; disc(g, w * 0.2, h * 0.2, h * 0.07); g.fill(); if (!day) for (let i = 0; i < 50; i++) { g.fillStyle = "#e9f3ff"; g.fillRect(rnd(i, 1) * w, rnd(i, 2) * hy * 0.8, 1.6, 1.6); }
      for (let j = 0; j < 2; j++) { g.fillStyle = v.hill[j]; g.beginPath(); g.moveTo(-w, h * 2); for (let x = -w * 0.2; x <= w * 1.2; x += 6) { const q = (x + run * w * (0.06 + j * 0.08)) / h; g.lineTo(x, hy - h * (0.07 - j * 0.045 + 0.03 * Math.sin(q * 4 + j * 2) + 0.015 * Math.sin(q * 11 + j))); } g.lineTo(w * 2, h * 2); g.fill(); }
      g.fillStyle = fade(g, 0, hy, 0, h * 1.1, v.sea); g.fillRect(-w, hy, w * 3, h * 2); g.lineCap = "round"; for (let i = 0; i < 26; i++) { const q = rnd(i, 5), y = hy + h * 0.03 + h * 0.4 * q, l = h * (0.03 + 0.12 * q), x = w * 1.3 - ((rnd(i, 6) + run * (0.3 + q * 0.9)) % 1) * w * 1.6; g.strokeStyle = i % 3 ? v.sea[0] : v.foam; g.lineWidth = 1 + q * 2.4; g.beginPath(); g.moveTo(x - l, y); g.lineTo(x + l, y); g.stroke(); }
      for (let i = 0; i < 9; i++) { const q = (i % 3) / 2, r = h * (0.05 + q * 0.07), x = w * 1.35 - ((rnd(i, 8) + run * (0.22 + q * 0.75)) % 1) * w * 1.75, y = h * (0.1 + 0.52 * rnd(i, 9)); for (const [ink, dy] of [[day ? "#a9cfe4" : "#2a4d74", r * 0.22], [day ? "#ffffff" : "#5d86ad", 0]]) { g.fillStyle = ink; for (const [a, b, c] of [[-1.5, 0.15, 0.62], [-0.55, -0.35, 0.95], [0.6, -0.15, 0.85], [1.55, 0.2, 0.55]]) { disc(g, x + a * r, y + b * r + dy, c * r); g.fill(); } box(g, x - r * 2, y + dy, r * 4, r * 0.78, r * 0.38); g.fill(); } }
      g.restore();
      // the wind it comes in on
      g.lineCap = "round"; for (let i = 0; i < 16; i++) { const v = (rnd(i) + run * (0.9 + rnd(i, 2))) % 1, x = w * (1.2 - v * 1.6), y = h * (0.06 + 0.88 * rnd(i, 1)), l = w * (0.08 + 0.14 * rnd(i, 3)); g.strokeStyle = day ? "#ffffff" : "#5c8fb8"; g.globalAlpha = 0.7 * dim * hump(v); g.lineWidth = 1 + rnd(i, 4) * 1.8; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l * 0.5, y - 3, x + l, y); g.stroke(); }
      g.globalAlpha = 1;
    }
    // (it backs its wings to stop, and springs up when the letter's gone)
    const size = Math.min(h * 0.56, w * 0.6), come = out(part(T, 0, 0.24)), go = into(part(T, 0.3, 0.58)), beat = Math.sin(run * 21);
    const px = mix(w * 1.3, w * 0.58, come) - go * w * 1.2, py = mix(-h * 0.1, h * 0.45, come) - hump(part(T, 0.21, 0.34)) * h * 0.09 - go * h * 0.6 + beat * size * 0.05, lean = mix(0.34, 0, come) + go * 0.2;
    const drop = part(T, 0.2, 0.6);
    if (T < 0.6) {
      const push = 1 + 0.07 * beat; g.save(); g.translate(px, py); g.scale(2 - push, push); pelipper(g, 0, 0, size, beat, lean); g.restore();
      // (feathers, shaken loose)
      for (let i = 0; i < 9; i++) { const a = part(T, 0.17 + i * 0.012, 0.6); if (a <= 0 || a >= 1) continue; const x = w * (0.62 + (rnd(i, 14) - 0.5) * 0.4) - a * w * 0.25, y = h * (0.34 + rnd(i, 15) * 0.2) + a * h * 0.5, r = Math.min(h * 0.022, w * 0.026); g.save(); g.translate(x + Math.sin(a * 9 + i) * h * 0.05, y); g.rotate(Math.sin(a * 9 + i) * 0.9); g.fillStyle = "#5d86ad"; g.beginPath(); g.ellipse(0, 0, r * 2.3, r * 0.95, 0, 0, TAU); g.fill(); g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(0, -r * 0.12, r * 2, r * 0.66, 0, 0, TAU); g.fill(); g.restore(); }
    }
    // the envelope: held, let go, over and over, and on top of you
    if (T < 0.6) {
      const e = soft(drop), hx = px - size * 0.46, hy = py - size * 0.13, x = mix(hx, w / 2, out(drop)), y = mix(hy, h / 2, e) - hump(drop) * h * 0.06;
      const full = Math.max(w / LETTER.w, h / LETTER.h) * 1.02, small = (size * 0.4) / LETTER.w, k = small * (full / small) ** (cl(drop * 1.02) ** 2.1), spin = (1 - out(drop)) * -5.2 - 0, a = (1 - e) * 0.5 * Math.cos(drop * 9);
      const c = Math.cos(spin * 0.5 + Math.PI), show = c < 0 ? back() : front();
      g.save(); g.translate(x, y); g.rotate(a); if (drop > 0 && k * LETTER.w < w * 0.9) { g.fillStyle = "rgb(2 12 26 / 0.3)"; g.fillRect((-LETTER.w * k) / 2 + 2 * k, (-LETTER.h * k * Math.abs(c)) / 2 + 5 * k, LETTER.w * k, LETTER.h * k * Math.abs(c)); }
      g.drawImage(show, (-LETTER.w * k) / 2, (-LETTER.h * k * Math.abs(c)) / 2, LETTER.w * k, LETTER.h * k * Math.max(0.03, Math.abs(c)));
      if (LETTER.w * k < w * 0.8) { g.strokeStyle = "#5a4320"; g.lineWidth = 1.3; g.strokeRect((-LETTER.w * k) / 2, (-LETTER.h * k * Math.abs(c)) / 2, LETTER.w * k, LETTER.h * k * Math.abs(c)); }
      g.restore(); g.restore(); return;
    }
    g.restore();
    // open: the lining, the letter coming up out of it, and the front of it falling away
    const k = Math.max(w / LETTER.w, h / LETTER.h) * 1.02, W = LETTER.w * k, H = LETTER.h * k, away = into(part(T, 0.72, 0.96)), grow = 1 + away * 0.5;
    g.save(); g.translate(w / 2, h / 2 + away * h * 0.9); g.scale(grow, grow); g.translate(-W / 2, -H / 2);
    g.fillStyle = "#28557c"; g.fillRect(-W, -H * 2, W * 3, H * 4);
    g.strokeStyle = "#6fb1d4"; g.lineWidth = 2.4; for (let j = -22; j < 22; j++) { g.beginPath(); for (let i = -4; i < 30; i++) g[i > -4 ? "quadraticCurveTo" : "moveTo"](...(i > -4 ? [(i - 0.5) * W / 24, j * H / 14 + (i % 2 ? -5 : 5), i * W / 24, j * H / 14] : [i * W / 24, j * H / 14])); g.stroke(); }
    g.restore();
    const way = Math.cos(open * Math.PI), leaf = () => { g.save(); g.translate(w / 2, h / 2 + away * h * 1.25); g.scale(grow, grow); g.translate(-W / 2, -H / 2); flap(g, W, H, way); g.restore(); };
    if (way < 0) leaf();
    const q = hole(T, 0.7), cy = h / 2 + h * 0.5 * (1 - soft(part(T, 0.66, 0.92))), X = w * 0.52 * q * 1.04, Y = h * 0.52 * q * 1.04, b = Math.max(1.5, h * 0.012 * (0.4 + q));
    if (T > 0.64) { g.fillStyle = "rgb(4 20 40 / 0.45)"; g.fillRect(w / 2 - X - b * 0.2, cy - Y + b * 1.4, X * 2 + b * 3, Y * 2 + b * 2); g.fillStyle = "#fffaf0"; g.fillRect(w / 2 - X - b, cy - Y - b, (X + b) * 2, (Y + b) * 2); g.clearRect(w / 2 - X, cy - Y, X * 2, Y * 2); const pale = 1 - part(T, 0.68, 0.82); if (pale > 0) { g.fillStyle = `rgb(255 250 240 / ${pale})`; g.fillRect(w / 2 - X, cy - Y, X * 2, Y * 2); } }
    if (away < 1) {
      g.save(); g.translate(w / 2, h / 2 + away * h * 1.25); g.scale(grow, grow); g.translate(-W / 2, -H / 2);
      flapless(g, W, H); g.fillStyle = "#f0dba8"; g.fillRect(-W, H - 1, W * 3, H); g.fillRect(-W, 0, W + 0.5, H); g.fillRect(W - 0.5, 0, W, H);
      if (way >= 0) flap(g, W, H, way);
      if (open < 0.5) seal(g, W / 2, H * 0.56 * way, 11 * k);
      else for (const s of [-1, 1]) { const v = part(T, 0.66, 0.8); g.save(); g.translate(W / 2 + s * W * 0.2 * v, H * 0.4 + H * v * v); g.rotate(s * v * 2); g.beginPath(); g.rect(s > 0 ? 0 : -20 * k, -20 * k, 20 * k, 40 * k); g.clip(); seal(g, 0, 0, 11 * k); g.restore(); }
      g.restore();
    }
  },
};

/* ---------- The trainer card: up out of the water, once round, and down where it stays ---------- */
const CARD = { w: 184, h: 136 }, TALL = { w: 120, h: 258 }, sized = () => (innerWidth < 700 ? TALL : CARD); // (on a phone the picture's on top, and the words are under it)
const cardFrame = (g, w, h) => { g.fillStyle = "#0b2338"; box(g, 0, 0, w, h, 4); g.fill(); g.fillStyle = "#fff8e7"; box(g, 0.6, 0.6, w - 1.2, h - 1.2, 3.6); g.fill(); g.fillStyle = "#0b2338"; box(g, 1.8, 1.8, w - 3.6, h - 3.6, 2.6); g.fill(); g.fillStyle = "#06192a"; g.fillRect(2.4, 2.4, w - 4.8, 9); g.fillStyle = "#fff8e7"; g.fillRect(8, 6, 26, 2); g.fillStyle = "#f9d26d"; g.fillRect(w - 32, 6, 24, 2); };
// (the pond as it is, as the card's own picture has it: js/card.js)
function cardPond(g, x0, y0, wide, tall, from) {
  const wash = document.querySelector(".pond-wash"), water = document.querySelector("[data-pond]")?.dataset.waterRow * 2;
  g.fillStyle = "#284a78"; g.fillRect(x0, y0, wide, tall);
  if (wash?.width && water) { const sh = Math.min(water * 0.84, (wash.width * tall) / wide), sw = (wide / tall) * sh; g.imageSmoothingEnabled = false; g.drawImage(wash, Math.max(0, Math.min(wash.width - sw, from * wash.width - sw * 0.36)), from < 0.5 ? water * 1.06 - sh : water * 0.33, sw, sh, x0, y0, wide, tall); g.imageSmoothingEnabled = true; }
}
const cardFront = () => face(["cardFront", innerWidth < 700, document.documentElement.dataset.time || document.documentElement.dataset.theme, document.querySelector("[data-pond]")?.dataset.waterRow, !!window.pins].join(), sized().w, sized().h, 3, (g, w, h) => {
  const tall = w < h, im = pic("wooper"), pins = ["python", "java", "cpp", "arduino", "stm32", "logic", "altium", "none"], line = (x, y, wide, c = "#fff8e7", t = 2.4) => { g.fillStyle = c; g.fillRect(x, y, wide, t); };
  cardFrame(g, w, h);
  if (tall) {
    line(2.4, 11.4, w - 4.8, "#06192a", 6); cardPond(g, 2.4, 17.4, w - 4.8, 62.8, 0.49);
    g.fillStyle = "#5f9f52"; g.beginPath(); g.ellipse(86, 74, 29, 5.4, 0, 0, TAU); g.fill(); if (im) g.drawImage(im, 58, 23, 53, 53);
    g.fillStyle = "#0b2338"; g.fillRect(2.4, 80.2, w - 4.8, 97.6); line(8, 85.4, 90, "#fff8e7", 9.6);
    for (let i = 0; i < 5; i++) { const y = 99 + i * 16.6; line(8, y, 103, "#2b4459", 0.4); line(8, y + 4.4, 15, "#b5cbdd", 2); line(32, y + 4.2, [75, 55, 58, 52, 77][i]); if (i < 4) line(32, y + 10.6, [38, 25, 42, 47][i]); }
    line(2.4, 177.6, w - 4.8, "#06192a", h - 180); line(2.4, 177.2, w - 4.8, "#5f93b4", 0.5); line(9, 246.4, 91);
    g.imageSmoothingEnabled = false; pins.forEach((n, i) => { const x = 19.5 + (i % 4) * 27.1, y = i < 4 ? 181.6 : 211.4; if (window.pins) g.drawImage(window.pins(n), x - 6.8, y, 13.6, 13.6); line(x - 7.6, y + 16.6, 15.2, "#fff8e7", 2); }); g.imageSmoothingEnabled = true; return;
  }
  cardPond(g, 98, 11.4, w - 100.4, 83.6, 0.742);
  g.fillStyle = "#5f9f52"; g.beginPath(); g.ellipse(153, 88, 21, 4.6, 0, 0, TAU); g.fill(); if (im) g.drawImage(im, 131, 43, 46, 46);
  g.fillStyle = fade(g, 98, 0, 128, 0, ["#0b2338", "#0b233800"]); g.fillRect(98, 11.4, 30, 83.8);
  line(8, 24, 72, "#fff8e7", 7.5); for (let i = 0; i < 5; i++) { line(8, 38.4 + i * 9.2, 88, "#2b4459", 0.4); line(8, 42.4 + i * 9.2, 12, "#b5cbdd", 2); line(28, 42.2 + i * 9.2, [60, 42, 54, 52, 40][i]); }
  line(2.4, 95, w - 4.8, "#06192a", h - 97.4); line(2.4, 94.6, w - 4.8, "#5f93b4", 0.5); g.imageSmoothingEnabled = false;
  pins.forEach((n, i) => { const x = 16.6 + i * 21.5; if (window.pins) g.drawImage(window.pins(n), x - 6.5, 100, 13, 13); line(x - 6, 115, 12, "#fff8e7", 2); });
  line(8, 127, 62); g.imageSmoothingEnabled = true;
});
const cardBack = () => face("cardBack" + (innerWidth < 700), sized().w, sized().h, 3, (g, w, h) => {
  cardFrame(g, w, h);
  // (a lily pad, and the rings round it)
  const y = h / 2 + 4; g.strokeStyle = "#5f93b4"; g.lineWidth = 1.4; for (const r of [34, 45, 56]) { const k = w < h ? 0.9 : 1.25; g.beginPath(); g.ellipse(w / 2, y, r * k, r * 0.9, 0, 0, TAU); g.stroke(); }
  g.fillStyle = "#4da35a"; g.beginPath(); g.moveTo(w / 2, y); g.arc(w / 2, y, 25, -0.5, -1.2 + TAU); g.fill(); g.fillStyle = "#7fd07c"; g.beginPath(); g.moveTo(w / 2, y); g.arc(w / 2, y, 19, -0.5, -1.2 + TAU); g.fill(); g.fillStyle = "#f6a9c4"; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(w / 2 + Math.cos(i * 1.05) * 6, y + Math.sin(i * 1.05) * 6, 6, 3.4, i * 1.05, 0, TAU); g.fill(); } g.fillStyle = "#ffe48a"; disc(g, w / 2, y, 3.6); g.fill();
});
function drops(g, x, y, unit, t, n, reach, sea, key) {
  for (let i = 0; i < n; i++) {
    const v = cl(t * (1.05 + rnd(i, key) * 0.5)); if (v <= 0 || v >= 1) continue;
    const a = (i % 2 ? 1 : -1) * (0.18 + rnd(i, key + 1) * 0.95), up = 0.5 + rnd(i, key + 2) * 0.6, r = unit * (1.3 + rnd(i, key + 3) ** 2 * 4.2) * (1 - v * 0.35), dx = a * reach * v, dy = -up * reach * 3.4 * v * (1 - v), tilt = Math.atan2(-up * 3.4 * (1 - 2 * v), a), len = 1.25 + Math.abs(1 - 2 * v) * 0.9;
    g.save(); g.translate(x + dx, y + dy); g.rotate(tilt); g.fillStyle = sea[1][1]; g.beginPath(); g.ellipse(0, 0, r * len, r, 0, 0, TAU); g.fill(); g.fillStyle = i % 3 ? sea[1][0] : sea[2]; g.beginPath(); g.ellipse(r * 0.2, -r * 0.15, r * len * 0.66, r * 0.55, 0, 0, TAU); g.fill(); g.restore();
  }
}
const card = {
  set: isHere, ms: 1300, cut: 0.86, page: null, big: true, warm: () => { cardFront(); cardBack(); }, fade: (T) => 1 - part(T, 0.88, 1),
  paint(g, w, h, T, run, day, at) {
    at ||= { x: w / 2, y: h / 2, w: Math.min(w * 0.46, h * 0.56), h: Math.min(w * 0.39, h * 0.47), k: 0.33 };
    const sea = SEA[day ? "light" : "dark"], dim = 0.86 * soft(part(T, 0.02, 0.3)); if (T < 0.86) { g.fillStyle = `rgb(4 18 31 / ${dim})`; g.fillRect(0, 0, w, h); }
    const rise = part(T, 0.1, 0.46), fall = part(T, 0.46, 0.72), level = h * mix(1.14, 0.74, out(part(T, 0, 0.14))) + h * 0.55 * into(part(T, 0.52, 0.86)), high = Math.min(at.y - h * 0.09, h * 0.4);
    const size = mix(0.58, 1, soft(part(T, 0.1, 0.6))), y = T < 0.46 ? mix(h * 1.12, high, out(rise)) : mix(high, at.y, fall < 1 ? into(fall) * 0.6 + fall * 0.4 : 1), land = T > 0.72 ? hump(part(T, 0.72, 0.84)) : 0;
    const spin = (1 - soft(part(T, 0.12, 0.7))) * -TAU, lean = Math.sin(part(T, 0.1, 0.72) * Math.PI) * -0.14, W = at.w * 2 * size, H = at.h * 2 * size;
    // the pond at the back of it
    if (dim > 0.01 && T < 0.86) { const v = VIEW[day ? "light" : "dark"], on = soft(part(T, 0.02, 0.2)) * (1 - soft(part(T, 0.56, 0.84))), hy = level - h * 0.03; if (on > 0) { g.globalAlpha = on; g.fillStyle = fade(g, 0, hy - h * 0.8, 0, hy, v.sky); g.fillRect(0, 0, w, h); g.fillStyle = v.sun; disc(g, w * 0.83, hy - h * 0.5, h * 0.06); g.fill(); if (!day) for (let i = 0; i < 40; i++) { g.fillStyle = "#e9f3ff"; g.fillRect(rnd(i, 1) * w, hy - h * (0.24 + rnd(i, 2) * 0.6), 1.6, 1.6); } g.fillStyle = v.hill[0]; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w + 5; x += 5) g.lineTo(x, hy - h * (0.14 + 0.04 * Math.sin(x / h * 3) + 0.02 * Math.sin(x / h * 7))); g.lineTo(w + 5, h); g.fill(); g.fillStyle = v.hill[1]; for (let x = -h * 0.05, i = 0; x < w + h * 0.1; x += h * 0.075, i++) { disc(g, x, hy - h * 0.03, h * (0.05 + rnd(i, 3) * 0.035)); g.fill(); } g.fillRect(0, hy - h * 0.04, w, h); g.globalAlpha = 1; } }
    swell(g, w, h, level, h * 0.026, run, sea[0], sea[2], 0.9);
    // the water it drags up with it
    if (T > 0.1 && T < 0.6) { const v = part(T, 0.1, 0.6), top = y + H * 0.42, bw = W * 0.5 * (1 - v * 0.55); if (top < level) { g.fillStyle = fade(g, 0, top, 0, level, [sea[1][0], sea[1][1]]); g.globalAlpha = 1 - v * 0.75; g.beginPath(); g.moveTo(w / 2 - bw * 0.7, top); for (let i = 0; i <= 8; i++) g.lineTo(w / 2 - bw * (0.7 + (i / 8) ** 2 * 0.7) + Math.sin(i * 2 + run * 16) * 2, mix(top, level + 6, i / 8)); for (let i = 8; i >= 0; i--) g.lineTo(w / 2 + bw * (0.7 + (i / 8) ** 2 * 0.7) + Math.sin(i * 2.4 - run * 15) * 2, mix(top, level + 6, i / 8)); g.fill(); g.globalAlpha = 1; } }
    // WOOPER, who had it on its head, goes up with it and drops back in
    if (T > 0.08 && T < 0.62) { const S = Math.min(h * 0.34, w * 0.4), k = part(T, 0.1, 0.6), up = hump(Math.min(1, k * 1.06)), sq = T < 0.3 ? 1 + 0.3 * (1 - part(T, 0.1, 0.3)) : 1 - 0.1 * hump(part(T, 0.3, 0.42)); wooper(g, w / 2, level + S * 1.15 - up * S * 1.5, S, { rot: Math.sin(k * 7) * 0.12, sy: sq, sx: 2 - sq, t: Math.floor(run * 12) * 4, lift: mix(-0.5, 0.6, k), mood: k > 0.3 ? "happy" : null }); }
    drops(g, w / 2, h * 0.76, h / 210, part(T, 0.1, 0.62), 80, h * 0.62, sea, 3);
    g.save(); g.translate(at.x, y + land * at.k * 9); g.rotate(lean); g.scale(1 + land * 0.02, 1 - land * 0.035);
    const c = Math.cos(spin); g.fillStyle = "rgb(1 9 18 / 0.5)"; g.fillRect(-W / 2 * Math.abs(c) + 3, -H / 2 + 4, W * Math.abs(c), H);
    turned(g, c > 0 ? cardFront() : cardBack(), 0, 0, W, H, c > 0 ? spin : spin + Math.PI);
    // light running over it as it comes round
    if (Math.abs(c) > 0.2) { const v = (T * 3.1) % 1, sx = mix(-0.7, 0.7, v) * W; g.save(); g.beginPath(); g.rect((-W / 2) * Math.abs(c), -H / 2, W * Math.abs(c), H); g.clip(); g.fillStyle = "rgb(255 255 255 / 0.34)"; poly(g, [[sx, -H / 2], [sx + W * 0.12, -H / 2], [sx - W * 0.06, H / 2], [sx - W * 0.18, H / 2]]); g.fill(); g.restore(); }
    // and dripping
    if (T > 0.3) for (let i = 0; i < 9; i++) { const v = (T * 3.4 + rnd(i, 7)) % 1, x = (rnd(i, 8) - 0.5) * W * 0.92 * Math.max(0.1, Math.abs(c)), r = at.k * (4 + rnd(i, 9) * 4), dy = H / 2 + into(v) * h * 0.34; g.fillStyle = sea[1][0]; g.globalAlpha = 1 - part(T, 0.8, 0.98); g.beginPath(); g.ellipse(x, dy, r * 0.62, r * (1 + v * 1.4), 0, 0, TAU); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.ellipse(x - r * 0.15, dy - r * 0.2, r * 0.2, r * 0.4, 0, 0, TAU); g.fill(); }
    g.globalAlpha = 1; g.restore();
    swell(g, w, h, level + h * 0.1, h * 0.034, run + 3, sea[1], sea[2], 0.75);
    drops(g, w / 2, h * 0.92, h / 100, part(T, 0.12, 0.5), 9, h * 0.8, sea, 21);
  },
};

/* ---------- The tour: down over the water to WOOPER, the film bars close, and it's running ---------- */
const tour = {
  set: isHere, ms: 1500, cut: 0.86, warm: () => pic("wooper"), fade: (T) => 1 - part(T, 0.88, 1),
  page: (T) => [1 + 0.5 * into(part(T, 0, 0.2)) * (T < 0.3 ? 1 : 0), 0, 0],
  paint(g, w, h, T, run, day, at) {
    at ||= { x: w / 2, y: h / 2, w: Math.min(w * 0.47, 170), h: h * 0.4, k: 0.33 };
    const v = VIEW[day ? "light" : "dark"], shrink = soft(part(T, 0.66, 0.85));
    if (shrink) { g.fillStyle = `rgb(4 18 31 / ${T < 0.86 ? 0.86 * shrink : 0})`; g.fillRect(0, 0, w, h); }
    g.globalAlpha = soft(part(T, 0, 0.16));
    // the frame it's seen in: all the screen, then the tour's own
    const x0 = mix(0, at.x - at.w, shrink), x1 = mix(w, at.x + at.w, shrink), y0 = mix(0, at.y - at.h, shrink), y1 = mix(h, at.y + at.h, shrink), W = x1 - x0, H = y1 - y0;
    g.save(); box(g, x0, y0, W, H, shrink * 5); g.clip(); g.translate(x0, y0);
    const fly = part(T, 0.02, 0.78), e = out(fly), hy = H * mix(0.62, 0.4, soft(part(T, 0, 0.5)));
    g.fillStyle = fade(g, 0, 0, 0, hy, v.sky); g.fillRect(0, 0, W, hy + 2);
    const sx = W * 0.77, sy = hy - H * 0.2; const glow = g.createRadialGradient(sx, sy, 0, sx, sy, H * 0.34); glow.addColorStop(0, "rgb(255 244 200 / 0.7)"); glow.addColorStop(1, "rgb(255 244 200 / 0)"); g.fillStyle = glow; g.fillRect(0, 0, W, hy); g.fillStyle = v.sun; disc(g, sx, sy, H * 0.06); g.fill();
    if (!day) for (let i = 0; i < 40; i++) { g.fillStyle = "#e9f3ff"; g.fillRect(rnd(i) * W, rnd(i, 1) * hy * 0.7, 1.2, 1.2); }
    for (let j = 0; j < 2; j++) { g.fillStyle = v.hill[j]; g.beginPath(); g.moveTo(0, hy + 1); for (let x = 0; x <= W; x += 6) g.lineTo(x, hy - H * (0.05 + 0.055 * (Math.sin(x * 0.013 + j * 2) + 0.6 * Math.sin(x * 0.031 + j * 5)) + (j ? 0 : 0.05)) * (1 + e * 0.35)); g.lineTo(W, hy + 1); g.fill(); }
    g.fillStyle = fade(g, 0, hy, 0, H, v.sea); g.fillRect(0, hy, W, H - hy);
    // lanes of waves, coming up under you
    const D = H - hy, go = 26 * e + run * 0.5; g.lineCap = "round";
    for (let i = 40; i >= 0; i--) {
      const z = i + 1 - (go % 1), id = Math.floor(go) + i, y = hy + (D * 1.25) / z ** 0.92; if (y > H + 8) continue;
      const near = 1 / z ** 0.8, n = 7; g.lineWidth = Math.max(0.8, 5.4 * near);
      for (let q = 0; q < n; q++) { const cx = W / 2 + ((q + rnd(id, q)) / n - 0.5) * W * 3.2 * Math.max(near, 0.32), l = W * 0.12 * (0.4 + near) * (0.6 + rnd(id, q + 9)); g.strokeStyle = (id + q) % 4 ? v.sea[0] : v.foam; g.globalAlpha = Math.min(soft(part(T, 0, 0.16)), 0.35 + near); g.beginPath(); g.moveTo(cx - l, y); g.quadraticCurveTo(cx - l * 0.5, y - 4.6 * near, cx, y); g.quadraticCurveTo(cx + l * 0.5, y + 4.6 * near, cx + l, y); g.stroke(); }
    }
    g.globalAlpha = soft(part(T, 0, 0.16));
    // the sun's road on it
    g.fillStyle = day ? "#fff7d8" : "#c9d8e6"; for (let i = 0; i < 16; i++) { const y = hy + D * (i / 16) ** 1.5 + 1, l = W * (0.012 + 0.05 * (i / 16)) * (0.6 + 0.4 * Math.sin(run * 9 + i * 2)); g.fillRect(sx - l + Math.sin(i * 3 + run * 6) * 3, y, l * 2, 1 + i * 0.12); }
    // WOOPER on its bank, getting nearer
    const near = 0.13 * (0.62 / 0.13) ** (soft(fly) * 0.96 + 0.04 * part(T, 0.6, 1)), S = Math.min(H, W * 0.95) * near, bx = W * 0.5, by = hy + D * mix(0.05, 0.62, near / 0.62), hop = Math.abs(Math.sin(part(T, 0.46, 0.7) * TAU)) * S * 0.09;
    g.fillStyle = v.sea[2]; g.beginPath(); g.ellipse(bx, by + S * 0.09, S * 1.08, S * 0.2, 0, 0, TAU); g.fill();
    g.strokeStyle = v.foam; g.lineWidth = Math.max(0.8, S * 0.016); for (let i = 0; i < 2; i++) { const r = 1 + ((run * 0.9 + i * 0.5) % 1) * 0.34; g.globalAlpha *= 1; g.beginPath(); g.ellipse(bx, by + S * 0.09, S * 0.98 * r, S * 0.17 * r, 0, 0, TAU); g.stroke(); }
    g.fillStyle = v.bank[3]; g.beginPath(); g.ellipse(bx, by + S * 0.07, S * 0.92, S * 0.15, 0, 0, TAU); g.fill(); g.fillStyle = v.bank[2]; g.beginPath(); g.ellipse(bx, by + S * 0.03, S * 0.9, S * 0.14, 0, 0, TAU); g.fill(); g.fillStyle = v.bank[1]; g.beginPath(); g.ellipse(bx, by, S * 0.84, S * 0.115, 0, 0, TAU); g.fill();
    for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU, gx = bx + Math.cos(a) * S * 0.8, gy = by + Math.sin(a) * S * 0.1, t = S * (0.08 + rnd(i) * 0.1); if (Math.sin(a) > 0.2 && Math.abs(Math.cos(a)) < 0.55) continue; g.fillStyle = v.bank[i % 2]; poly(g, [[gx - S * 0.025, gy + 1], [gx + Math.sin(run * 3 + i) * S * 0.02, gy - t], [gx + S * 0.025, gy + 1]]); g.fill(); }
    g.fillStyle = "rgb(4 20 30 / 0.35)"; g.beginPath(); g.ellipse(bx, by, S * 0.3, S * 0.05, 0, 0, TAU); g.fill();
    { const air = hop / (S * 0.09), sq = 1 + (T > 0.44 && T < 0.72 ? (air - 0.45) * 0.24 : Math.sin(run * 5) * 0.015); wooper(g, bx, by + S * 0.03 - hop * 2.2, S * 0.82, { sy: sq, sx: 2 - sq, t: Math.floor(run * 12) * 4, lift: T > 0.44 ? 0.25 * air : 0, mood: T > 0.44 ? "happy" : null, tilt: T > 0.74 ? 0.1 * Math.sin(run * 6) : 0 }); }
    // the bars
    const bar = H * 0.13 * soft(part(T, 0.46, 0.66)) * (1 - 0.0 * shrink); if (bar > 0.5) { g.fillStyle = "#050c14"; g.fillRect(0, 0, W, bar); g.fillRect(0, H - bar, W, bar); g.fillStyle = "#e9dfc4"; const s = Math.max(4, W / 30), slip = (run * 60) % (s * 2); for (let x = -s * 2; x < W + s; x += s * 2) for (const y of [bar * 0.32, H - bar * 0.68]) g.fillRect(x + slip, y, s, bar * 0.36); }
    g.restore(); g.globalAlpha = 1;
    if (shrink > 0.02) { g.strokeStyle = "#fff8e7"; g.lineWidth = 1.6 * shrink; box(g, x0, y0, W, H, shrink * 5); g.stroke(); }
  },
};

/* ---------- CALEB: a wall ahead, two of three sensors say so, and the brakes ---------- */
// (the view opens out from what was pressed)
function opening(g, w, h, at, t, r) {
  const x = at ? at.x : w / 2, y = at ? at.y : h / 2, e = soft(t), a = mix(x - (at?.w || 4), 0, e), b = mix(y - (at?.h || 4), 0, e), c = mix(x + (at?.w || 4), w, e), d = mix(y + (at?.h || 4), h, e);
  box(g, a, b, c - a, d - b, r * (1 - e) * Math.min(w, h)); g.clip();
}
const lamp = (g, x, y, r, on, ink) => { g.fillStyle = "#0a0f16"; disc(g, x, y, r * 1.35); g.fill(); if (on) { const f = g.createRadialGradient(x, y, 0, x, y, r * 3.6); f.addColorStop(0, ink + "cc"); f.addColorStop(1, ink + "00"); g.fillStyle = f; disc(g, x, y, r * 3.6); g.fill(); } g.fillStyle = on ? ink : "#33414f"; disc(g, x, y, r); g.fill(); g.fillStyle = on ? "#fff" : "#6b7c8c"; disc(g, x - r * 0.3, y - r * 0.35, r * 0.3); g.fill(); };
// (one board of the wall, striped)
function board(g, x, y, w, h, flip) {
  g.save(); box(g, x, y, w, h); g.clip(); g.fillStyle = "#f7f2e6"; g.fillRect(x, y, w, h);
  const n = h * 1.25; g.fillStyle = "#d8362f"; for (let i = -2; i < w / n / 2 + 2; i++) { const a = x + i * n * 2, d = flip ? h : -h; poly(g, [[a, y], [a + n, y], [a + n + d, y + h], [a + d, y + h]]); g.fill(); }
  g.fillStyle = "rgb(255 255 255 / 0.4)"; g.fillRect(x, y, w, h * 0.12); g.fillStyle = "rgb(30 6 10 / 0.38)"; g.fillRect(x, y + h * 0.84, w, h * 0.16); g.restore();
}
const ROAD = { light: { sky: ["#6db7e6", "#bfe6f2", "#fdeec4"], land: ["#8fbf6c", "#5d9150"], road: ["#7e8791", "#565e69"], far: "#6f9c8c" }, dark: { sky: ["#070f20", "#152a4c", "#4d5a7e"], land: ["#1d3b34", "#122a27"], road: ["#3b4350", "#262c37"], far: "#1b3044" } };
const caleb = {
  set: isHere, ms: 1300, cut: 0.62, page: (T) => [T <= 0.62 ? 1 + 0.16 * soft(part(T, 0, 0.5)) : mix(0.84, 1, soft(part(T, 0.64, 0.96))), 0, 0],
  paint(g, w, h, T, run, day, at) {
    const v = ROAD[day ? "light" : "dark"], stop = part(T, 0.26, 0.56), hot = T > 0.28;
    // how far off the wall is: at speed, then the brakes
    const z = T < 0.26 ? mix(26, 9, T / 0.26) : mix(9, 1, 1 - (1 - stop) ** 2.6), gone = 26 - z, dive = hot ? Math.sin(Math.min(1, stop * 1.15) * Math.PI) * h * 0.075 : 0, shake = hot && stop < 0.8 ? Math.sin(run * 90) * h * 0.006 : 0;
    const boards = 6, bh = (h * 1.2) / boards;
    if (T <= 0.62) {
      g.save(); opening(g, w, h, at, part(T, 0, 0.13), 0.12); g.translate(0, shake - dive);
      const hy = h * 0.42, D = h * 0.72, cx = w / 2;
      g.fillStyle = fade(g, 0, -h * 0.1, 0, hy, v.sky); g.fillRect(0, -h * 0.2, w, hy + h * 0.2 + 1);
      g.fillStyle = v.far; g.beginPath(); g.moveTo(0, hy + 1); for (let x = 0; x <= w; x += 5) g.lineTo(x, hy - h * (0.05 + 0.03 * Math.sin(x * 0.03) + 0.03 * Math.sin(x * 0.011 + 1))); g.lineTo(w, hy + 1); g.fill();
      g.fillStyle = fade(g, 0, hy, 0, h, v.land); g.fillRect(0, hy, w, h);
      const yy = (q) => hy + D / q, xx = (a, q) => cx + (a * h * 0.95) / q;
      // bands in the grass, then the road with its lines
      for (let i = 30; i > 0; i--) { const a = i - (gone % 2), q0 = Math.max(0.55, a), q1 = a + 1; if (q1 < 0.55 || i % 2) continue; g.fillStyle = v.land[0]; g.globalAlpha = 0.6; g.fillRect(0, yy(q1), w, yy(q0) - yy(q1)); } g.globalAlpha = 1;
      poly(g, [[xx(-0.8, 40), yy(40)], [xx(0.8, 40), yy(40)], [xx(0.8, 0.5), yy(0.5)], [xx(-0.8, 0.5), yy(0.5)]]); g.fillStyle = fade(g, 0, hy, 0, h, v.road); g.fill();
      for (const s of [-1, 1]) { poly(g, [[xx(s * 0.74, 40), yy(40)], [xx(s * 0.69, 40), yy(40)], [xx(s * 0.69, 0.5), yy(0.5)], [xx(s * 0.74, 0.5), yy(0.5)]]); g.fillStyle = "#f3ecd8"; g.fill(); }
      for (let i = 16; i >= 0; i--) { const a = i * 2 - (gone % 2) + 0.4, q0 = Math.max(0.5, a), q1 = Math.max(0.5, a + 0.9); if (q1 <= 0.5 || a > z + 0.4) continue; poly(g, [[xx(-0.035, q0), yy(q0)], [xx(0.035, q0), yy(q0)], [xx(0.035, q1), yy(q1)], [xx(-0.035, q1), yy(q1)]]); g.fillStyle = "#ffd75c"; g.fill(); }
      // its headlights, and the pings it sends ahead coming back
      if (!day) { const f = g.createRadialGradient(cx, hy + D * 0.4, 0, cx, hy + D * 0.4, w * 0.42); f.addColorStop(0, "rgb(255 236 170 / 0.42)"); f.addColorStop(1, "rgb(255 236 170 / 0)"); g.fillStyle = f; g.fillRect(0, hy, w, h); }
      for (let i = 14; i >= 0; i--) { const a = i * 1.6 - (gone % 1.6) + 0.5; if (a < 0.5) continue; for (const s of [-1, 1]) { const x = xx(s * 0.95, a), y = yy(a), t = (h * 0.24) / a, u = Math.max(1, t * 0.12); g.fillStyle = "#f3ecd8"; g.fillRect(x - u / 2, y - t, u, t); g.fillStyle = "#d8362f"; g.fillRect(x - u / 2, y - t * 0.84, u, t * 0.26); } }
      // the wall
      const wy = yy(z), k = h * 1.2 / z, ww = w * 1.4 / z; g.fillStyle = "rgb(6 10 18 / 0.45)"; g.fillRect(cx - ww / 2, wy - 1, ww, Math.max(1, k * 0.04));
      for (let i = 0; i < boards; i++) board(g, cx - ww / 2, wy - k + (i * k) / boards, ww, k / boards + 0.4, i % 2);
      for (const s of [-0.36, 0, 0.36]) { g.fillStyle = "#3a4653"; g.fillRect(cx + s * ww - k * 0.012, wy - k * 1.02, k * 0.024, k * 1.02); if (z < 14) lamp(g, cx + s * ww, wy - k * 1.05, Math.max(0.8, k * 0.026), Math.floor(run * 9) % 2 === 0, "#ffb347"); }
      { const near = z * 0.94, S = Math.min(h * 0.62, w * 0.76) / near, scared = T > 0.27, hop = scared ? hump(part(T, 0.3, 0.4)) * 0.3 : 0, sq = 1 - 0.2 * hump(part(T, 0.4, 0.47)) + (hop > 0 ? 0.12 : 0); wooper(g, cx, wy + S * 0.04 - hop * S, S, { sy: sq, sx: 2 - sq, t: Math.floor(run * 12) * 4, lift: scared ? 0.7 + 0.12 * Math.sin(run * 40) * (1 - stop) : 0, shake: scared && stop < 0.7, tilt: stop > 0.9 ? 0.12 : 0 }); }
      if (T < 0.44) for (let i = 0; i < 3; i++) { const p = (run * 2.6 + i / 3) % 1, q = mix(1.1, Math.min(z, 12), p); g.strokeStyle = hot ? "#ff8b72" : "#8ff0dc"; g.lineWidth = Math.max(1, 4 / q); g.globalAlpha = 0.9 * (1 - p * 0.6); g.beginPath(); g.ellipse(cx, yy(q), (h * 0.62) / q, (h * 0.13) / q, 0, Math.PI, TAU); g.stroke(); } g.globalAlpha = 1;
      // smoke off the tyres
      if (hot) for (let i = 0; i < 18; i++) { const p = cl(stop * 1.7 - rnd(i) * 0.7); if (p <= 0 || p >= 1) continue; const s = i % 2 ? 1 : -1; g.fillStyle = day ? "#f4f6f7" : "#aab6c4"; g.globalAlpha = (1 - p) * 0.75; disc(g, cx + s * w * (0.27 + rnd(i, 2) * 0.2 + p * 0.12), h * (1.02 - p * 0.32 * rnd(i, 3)), h * (0.03 + p * 0.1)); g.fill(); } g.globalAlpha = 1;
      g.restore();
      // the car round you: a pillar each side, the wheel, and the three sensors' lights
      g.save(); opening(g, w, h, at, part(T, 0, 0.13), 0.12); g.translate(0, dive * 0.35 + shake + h * 0.5 * into(part(T, 0.5, 0.62)));
      g.fillStyle = "#121a24"; g.beginPath(); g.moveTo(0, h * 0.82); g.quadraticCurveTo(w / 2, h * 0.7, w, h * 0.82); g.lineTo(w, h * 1.6); g.lineTo(0, h * 1.6); g.fill(); g.strokeStyle = "#3d4d5e"; g.lineWidth = 2; g.beginPath(); g.moveTo(0, h * 0.82); g.quadraticCurveTo(w / 2, h * 0.7, w, h * 0.82); g.stroke();
      const rx = Math.min(w * 0.16, h * 0.26); g.strokeStyle = "#04070c"; g.lineWidth = h * 0.05; g.beginPath(); g.ellipse(w * 0.28, h * 1.06, rx, rx * 0.95, 0, Math.PI, TAU); g.stroke(); g.strokeStyle = "#40505f"; g.lineWidth = h * 0.012; g.beginPath(); g.ellipse(w * 0.28, h * 1.05, rx * 1.05, rx, 0, Math.PI, TAU); g.stroke();
      box(g, w * 0.5, h * 0.82, Math.min(w * 0.3, h * 0.5), h * 0.13, 3); g.fillStyle = "#060b11"; g.fill(); g.strokeStyle = "#3d4d5e"; g.lineWidth = 1.4; g.stroke();
      const bw = Math.min(w * 0.3, h * 0.5); [0.2, 0.25].forEach((a, i) => lamp(g, w * 0.5 + bw * (0.18 + i * 0.32), h * 0.885, h * 0.028, T > a, "#ff5a4a")); lamp(g, w * 0.5 + bw * 0.82, h * 0.885, h * 0.028, false, "#ff5a4a");
      g.restore();
      return;
    }
    // stopped just short. Its boards slide out of the way, one left, one right
    for (let i = 0; i < boards; i++) { const e = into(part(T, 0.65 + (i % 3) * 0.03, 0.9 + (i % 3) * 0.05)), s = i % 2 ? 1 : -1, y = i * bh - h * 0.06; if (e < 1) { if (e > 0) { g.fillStyle = "rgb(4 8 16 / 0.4)"; g.fillRect(s * e * w * 1.2 - w * 0.2, y + 4, w * 1.4, bh); } board(g, s * e * w * 1.2 - w * 0.2, y, w * 1.4, bh + 0.5, i % 2); } }
    const post = into(part(T, 0.62, 0.76)) * h * 1.2; g.fillStyle = "#3a4653"; for (const s of [-0.36, 0, 0.36]) g.fillRect(w / 2 + s * w * 1.4 - h * 0.0144, post - h * 0.1, h * 0.029, h * 1.3);
    { const k = part(T, 0.62, 0.88), S = Math.min(h * 0.66, w * 0.82), sq = k < 0.12 ? 1 - 0.25 * hump(k / 0.12) : 1.14; if (k < 1) wooper(g, w / 2 + k * w * 0.16, h * 1.0 - (k > 0.12 ? 4 * part(k, 0.12, 1) * (1 - part(k, 0.12, 1)) * h * 0.55 - part(k, 0.12, 1) * h * 0.9 : 0), S, { sy: sq, sx: 2 - sq, rot: part(k, 0.12, 1) * 1.4, lift: 0.3, mood: "happy", t: Math.floor(run * 12) * 4 }); }
  },
};

/* ---------- ThermistorDAQ: low over the board, like a city at night, and down a hole in it ---------- */
const PARTS = Array.from({ length: 64 }, (_, i) => { const r = rnd(i, 40), s = i % 2 ? 1 : -1; return { z: i * 0.62 + rnd(i, 41) * 0.3, x: s * (0.62 + rnd(i, 42) * 2.5), kind: r < 0.4 ? "chip" : r < 0.62 ? "can" : r < 0.85 ? "res" : "tall", w: 0.2 + rnd(i, 43) * 0.32, h: 0.12 + rnd(i, 44) * 0.42, d: 0.3 + rnd(i, 45) * 0.3, i }; });
const board3 = {
  ms: 1350, cut: 0.6, page: (T) => behind(T, 0.66),
  paint(g, w, h, T, run, day, at) {
    const cx = w / 2, gold = "#f4c65a", down = soft(part(T, 0.4, 0.6));
    if (T <= 0.6) {
      g.save(); opening(g, w, h, at, part(T, 0, 0.13), 0.03);
      const roll = Math.sin(part(T, 0, 0.46) * Math.PI * 2) * 0.11, go = 15 * (part(T, 0, 0.6) * 0.75 + soft(part(T, 0, 0.6)) * 0.25), hy = h * mix(0.36, -0.35, down), f = h * 0.72, tall = mix(0.72, 1.05, out(part(T, 0, 0.25))) + down * 0.1;
      g.translate(cx, h / 2); g.rotate(roll); g.scale(1.14, 1.14); g.translate(-cx, -h / 2);
      const P = (x, y, z) => [cx + (x * f) / z, hy + ((tall - y) * f) / z];
      g.fillStyle = fade(g, 0, -h * 0.2, 0, hy + 1, ["#04101a", "#0a2f3a", "#1d8a78"]); g.fillRect(-w, -h, w * 3, h + hy + 1);
      for (let i = 0; i < 50; i++) { g.fillStyle = "#c9f5e6"; g.fillRect(rnd(i, 60) * w * 1.2 - w * 0.1, hy - rnd(i, 61) * h * 0.5, 1.3, 1.3); }
      g.fillStyle = fade(g, 0, hy, 0, h * 1.1, ["#1c7f63", "#0f5c46", "#0a4334"]); g.fillRect(-w, hy, w * 3, h * 3);
      const NEAR = 0.42, strip = (x0, x1, z0, z1, ink) => { z0 = Math.max(NEAR, z0); z1 = Math.max(NEAR, z1); if (z1 <= z0) return; poly(g, [P(x0, 0, z0), P(x1, 0, z0), P(x1, 0, z1), P(x0, 0, z1)]); g.fillStyle = ink; g.fill(); };
      // copper: long runs ahead of you, some crossing over, with a signal going along each
      const TR = [-2.7, -1.9, -1.2, -0.5, -0.34, 0.34, 0.5, 1.2, 1.9, 2.7];
      TR.forEach((x, i) => strip(x - 0.035, x + 0.035, NEAR, 24, i % 3 ? "#d9a441" : gold));
      for (let i = 14; i >= 0; i--) { const z = i * 1.7 + 1 - (go % 1.7), id = Math.floor(go / 1.7) + i, a = TR[id % 5], b = TR[5 + ((id * 3) % 5)]; strip(id % 2 ? a : -4, id % 2 ? 4 : b, z, z + 0.07, "#d9a441"); for (const x of [a, b]) { const [px, py] = P(x, 0, Math.max(NEAR, z)); if (z > NEAR) { const r = (0.1 * f) / z; g.fillStyle = "#ffe9ae"; g.beginPath(); g.ellipse(px, py, r, r * 0.4 * (1 + down), 0, 0, TAU); g.fill(); g.fillStyle = "#06221b"; g.beginPath(); g.ellipse(px, py, r * 0.5, r * 0.2 * (1 + down), 0, 0, TAU); g.fill(); } } }
      TR.forEach((x, i) => { for (let j = 0; j < 3; j++) { const z = 14 * (1 - ((run * 0.9 + rnd(i, j + 50)) % 1)) + 0.5; strip(x - 0.05, x + 0.05, z, z + 0.7, i % 2 ? "#8dffe0" : "#fff6cf"); } });
      // the hole it's making for
      let via = [cx, h / 2]; const hz = 15.9 - go; if (hz > NEAR) { const [px, py] = via = P(0, 0, hz), r = (0.36 * f) / hz; for (const [m, c] of [[1.45, "#b57f2a"], [1.3, "#ffd977"], [0.92, "#a5701f"], [0.78, "#04120f"]]) { g.fillStyle = c; g.beginPath(); g.ellipse(px, py, r * m, r * m * mix(0.42, 1, down), 0, 0, TAU); g.fill(); } }
      // the parts, far to near
      for (const p of PARTS.map((q) => ({ ...q, at: ((q.z - go) % 39.7 + 39.7) % 39.7 + 0.5 })).filter((q) => q.at < 22 && q.at > 0.6).sort((a, b) => b.at - a.at)) {
        const z0 = p.at, z1 = p.at + p.d, x0 = p.x - p.w / 2, x1 = p.x + p.w / 2, H = p.kind === "tall" ? p.h * 2.3 : p.h, haze = Math.min(0.72, z0 / 26);
        const quad = (pts, ink) => { poly(g, pts); g.fillStyle = ink; g.fill(); };
        const [bodyC, topC, sideC] = p.kind === "chip" ? ["#1b2430", "#3a4a5b", "#0d141d"] : p.kind === "res" ? ["#26323e", "#dfe6ea", "#121a22"] : p.kind === "can" ? ["#a9bac6", "#e8f1f5", "#647785"] : ["#2c3c74", "#6f8be0", "#1b264d"];
        if (p.kind === "can") { const [ax, ay] = P(p.x, 0, z0 + p.w / 2), [, ty] = P(p.x, H * 1.6, z0 + p.w / 2), r = ((p.w / 2) * f) / (z0 + p.w / 2), e = r * 0.36; g.fillStyle = fade(g, ax - r, 0, ax + r, 0, [sideC, topC, bodyC, "#4e606d"]); g.beginPath(); g.ellipse(ax, ay, r, e, 0, 0, Math.PI); g.lineTo(ax - r, ty); g.ellipse(ax, ty, r, e, 0, Math.PI, 0, true); g.fill(); g.fillStyle = topC; g.beginPath(); g.ellipse(ax, ty, r, e, 0, 0, TAU); g.fill(); g.strokeStyle = sideC; g.lineWidth = Math.max(0.7, r * 0.08); g.beginPath(); g.moveTo(ax - r * 0.6, ty); g.lineTo(ax + r * 0.6, ty); g.stroke(); continue; }
        if (p.kind === "chip") for (let q = 0; q < 5; q++) { const z = z0 + ((q + 0.5) / 5) * p.d; for (const s of [-1, 1]) { const [lx, ly] = P(p.x + s * (p.w / 2 + 0.05), 0, z), l = (0.05 * f) / z; g.fillStyle = "#dfe8ec"; g.fillRect(lx - l, ly - l * 0.8, l * 2, Math.max(1, l * 0.8)); } }
        const near = p.x > 0 ? x0 : x1; quad([P(near, 0, z0), P(near, 0, z1), P(near, H, z1), P(near, H, z0)], sideC);
        if (tall > H) quad([P(x0, H, z0), P(x1, H, z0), P(x1, H, z1), P(x0, H, z1)], topC);
        quad([P(x0, 0, z0), P(x1, 0, z0), P(x1, H, z0), P(x0, H, z0)], bodyC);
        // (lit windows, on the big ones)
        if (p.kind !== "res" && z0 < 13) { const [ax, ay] = P(x0, 0, z0), [bx, by] = P(x1, H, z0), nx = 4, ny = p.kind === "tall" ? 6 : 2; for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) if (rnd(p.i * 9 + a, b) > 0.35) { g.fillStyle = rnd(p.i + a, b + 9) > 0.5 ? "#ffe08a" : "#8dffe0"; g.fillRect(ax + ((a + 0.28) / nx) * (bx - ax), by + ((b + 0.25) / ny) * (ay - by), ((bx - ax) / nx) * 0.46, ((ay - by) / ny) * 0.46); } }
        if (p.kind === "res") { quad([P(x0, 0, z0), P(x0 + p.w * 0.2, 0, z0), P(x0 + p.w * 0.2, H, z0), P(x0, H, z0)], "#e6edf0"); quad([P(x1 - p.w * 0.2, 0, z0), P(x1, 0, z0), P(x1, H, z0), P(x1 - p.w * 0.2, H, z0)], "#e6edf0"); }
        if (haze > 0.2) { g.globalAlpha = haze * 0.6; quad([P(x0, 0, z0), P(x1, 0, z0), P(x1, H, z0), P(x0, H, z0)], "#1d8a78"); g.globalAlpha = 1; }
      }
      const black = part(T, 0.52, 0.6); if (black > 0) { const e = into(black), r = Math.max((0.281 * f) / Math.max(NEAR, hz), Math.hypot(w, h) * 0.6 * e), bx = mix(via[0], cx, e), by = mix(via[1], h / 2, e); for (const [m, c] of [[1.42, "#b57f2a"], [1.28, "#ffd977"], [1.1, "#a5701f"], [1, "#04120f"]]) { g.fillStyle = c; disc(g, bx, by, r * m); g.fill(); } }
      g.restore();
      return;
    }
    // down through it: plated rings, and the page at the bottom
    g.fillStyle = "#04120f"; g.fillRect(0, 0, w, h);
    const far = Math.hypot(w, h) * 0.56, slip = (part(T, 0.6, 1) * 5 + run * 0.4) % 1, q = hole(T, 0.66);
    for (let i = 0; i < 9; i++) { const z = i + 1.4 - slip, r = far * 1.5 / z; const c = (i + Math.floor(part(T, 0.6, 1) * 5 + run * 0.4)) % 3; g.fillStyle = c === 0 ? "#7c5418" : c === 1 ? "#d9a441" : "#0e3a2e"; disc(g, cx, h / 2, r); g.fill(); g.fillStyle = c === 0 ? "#b57f2a" : c === 1 ? "#8a5d1c" : "#071d17"; disc(g, cx, h / 2, r * 0.93); g.fill(); }
    if (T > 0.64) { const r = far * q * 1.06; g.fillStyle = "#ffd977"; disc(g, cx, h / 2, r * 1.08); g.fill(); g.fillStyle = "#a5701f"; disc(g, cx, h / 2, r * 1.03); g.fill(); g.save(); disc(g, cx, h / 2, r); g.clip(); g.clearRect(0, 0, w, h); const pale = 1 - part(T, 0.68, 0.8); if (pale > 0) { g.fillStyle = `rgb(214 255 236 / ${pale})`; g.fillRect(0, 0, w, h); } g.restore(); }
  },
};

/* ---------- This Pond: so close to the water that it's nothing but characters, and through one of them ---------- */
const LAYERS = Array.from({ length: 13 }, (_, i) => Array.from({ length: 15 }, (_, j) => ({ x: (rnd(i * 31 + j, 70) - 0.5) * 3.4, y: (rnd(i * 31 + j, 71) - 0.5) * 2.4, c: "~≈o:=*+~O.%~"[Math.floor(rnd(i * 31 + j, 72) * 12)], ink: Math.floor(rnd(i * 31 + j, 73) * 7), t: (rnd(i * 31 + j, 74) - 0.5) * 0.5, s: 0.7 + rnd(i * 31 + j, 75) * 0.7 })));
const INKS = ["#8fe0ec", "#3fa0cd", "#e4fbff", "#2f7fb6", "#7fd07c", "#59c3cf", "#f4a9c2"];
const chars = {
  set: isHere, ms: 1300, cut: 0.6, page(T) { return T <= 0.6 ? [1 + 1.1 * into(part(T, 0, 0.42)), 0, 0] : behind(T, 0.64); },
  paint(g, w, h, T, run, day) {
    const cx = w / 2, cy = h / 2, deep = soft(part(T, 0.04, 0.34)), go = T * 15 + run * 0.3, u = Math.max(w * 0.62, h);
    if (T < 0.97) {
      g.globalAlpha = deep; const f = g.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(w, h) * 0.55); [["#7fd9e6", "#2c8db8", "#0f4f80"], ["#2f8fb8", "#0f4570", "#061d3a"]][day ? 0 : 1].forEach((c, i) => f.addColorStop([0, 0.45, 1][i], c)); g.fillStyle = f; g.fillRect(0, 0, w, h); g.globalAlpha = 1;
      g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
      for (let i = 12; i >= 0; i--) {
        const z = i + 1 - (go % 1), layer = LAYERS[(i + Math.floor(go)) % 13], near = 2.6 / z, on = part(T, 0.02, 0.2) * Math.min(1, (12.5 - z) / 4) * cl((z - 0.12) * 2.2); if (on <= 0.02 || near > 0.5 + 14 * part(T, 0, 0.24)) continue;
        const px = u * 0.17 * near; if (px < 2.4) continue;
        g.font = `800 ${px.toFixed(1)}px "JetBrains Mono", ui-monospace, monospace`;
        for (const q of layer) { const x = cx + q.x * u * 0.42 * near, y = cy + q.y * u * 0.36 * near; if (Math.hypot(q.x, q.y) < 0.3 || x < -px || x > w + px || y < -px || y > h + px) continue; g.save(); g.translate(x, y); g.rotate(q.t + Math.sin(run * 3 + q.x * 9) * 0.06); g.scale(q.s, q.s); g.globalAlpha = on; g.fillStyle = "#04213c"; g.fillText(q.c, px * 0.05, px * 0.06); g.fillStyle = INKS[q.ink]; g.fillText(q.c, 0, 0); g.restore(); }
      }
      g.globalAlpha = 1;
    }
    // WOOPER, swimming on ahead, and through the O
    { const k = part(T, 0.03, 0.58), S = u * mix(0.95, 0.035, out(k)), a = k * TAU * 1.5; if (T < 0.58) wooper(g, cx + Math.sin(a) * u * 0.17 * (1 - k), cy + S * 0.5 + (1 - soft(part(T, 0, 0.14))) * h * 0.9 - Math.cos(a) * u * 0.05 * (1 - k), S, { rot: Math.sin(a) * 0.45, t: Math.floor(run * 12) * 4, walk: run * 24, lift: -0.35 + 0.25 * Math.sin(run * 12) }); }
    // the O
    const r = T <= 0.6 ? Math.hypot(w, h) * 0.62 * (0.012 + 0.988 * part(T, 0.3, 0.6) ** 3.2) : Math.hypot(w, h) * (0.62 + 2 * into(part(T, 0.6, 0.86))), ring = (R, a, b) => { g.save(); g.translate(cx, cy); g.scale(0.86, 1); g.lineWidth = R * 0.34; g.strokeStyle = "#04213c"; g.beginPath(); g.ellipse(R * 0.03, R * 0.04, R, R, 0, 0, TAU); g.stroke(); g.strokeStyle = a; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.stroke(); g.strokeStyle = b; g.lineWidth = R * 0.07; g.beginPath(); g.arc(0, 0, R * 1.08, 3.3, 5.4); g.stroke(); g.restore(); };
    if (T > 0.28 && T <= 0.86) { ring(r, "#e4fbff", "#ffffff"); }
    if (T > 0.6) {
      const q = Math.hypot(w, h) * 0.56 * hole(T, 0.64), pale = 1 - part(T, 0.66, 0.8);
      g.save(); g.translate(cx, cy); g.scale(0.9, 1.06); disc(g, 0, 0, q); g.restore(); g.save(); g.clip(); g.clearRect(0, 0, w, h); if (pale > 0) { g.fillStyle = `rgb(228 251 255 / ${pale})`; g.fillRect(0, 0, w, h); } g.restore();
      if (q < Math.hypot(w, h) * 0.75) { g.save(); g.translate(cx, cy); g.scale(0.9, 1.06); g.lineWidth = Math.max(2, q * 0.12); g.strokeStyle = "#f9d26d"; g.beginPath(); g.arc(0, 0, q, 0, TAU); g.stroke(); g.lineWidth = Math.max(1, q * 0.03); g.strokeStyle = "#fff6cf"; g.beginPath(); g.arc(0, 0, q * 1.02, 3.3, 5.4); g.stroke(); g.restore(); }
    }
  },
};

/* ---------- MICHILLION: the curtain comes across, the lights find it, and it goes up on the page ---------- */
const quiz = {
  set: isHere, ms: 1400, cut: 0.62, page: (T) => (T <= 0.62 ? [1, 0, 0] : [mix(0.92, 1, soft(part(T, 0.62, 0.95))), 0, 0]),
  paint(g, w, h, T, run, day) {
    const shut = T <= 0.62 ? out(part(T, 0, 0.26)) : 1 - into(part(T, 0.66, 1)), sway = Math.sin(run * 5) * 0.012 * (1 - part(T, 0.2, 0.5)), dark = T <= 0.62 ? 0.8 * soft(part(T, 0, 0.24)) : 0.8 * (1 - part(T, 0.64, 0.86));
    g.fillStyle = `rgb(8 6 26 / ${dark})`; g.fillRect(0, 0, w, h);
    const folds = Math.max(5, Math.round(w / 34)), reach = (w / 2) * shut * 1.01;
    for (const s of [-1, 1]) {
      const edge = s < 0 ? 0 : w, n = folds, wide = reach / n; if (reach < 1) continue;
      for (let i = 0; i < n; i++) {
        const a = edge - s * wide * i, b = edge - s * wide * (i + 1), hem = h * (0.955 + 0.012 * Math.sin(i * 2 + run * 4)), bend = s * w * (sway + (1 - shut) * 0.05);
        const f = g.createLinearGradient(a, 0, b, 0); f.addColorStop(0, "#1a1550"); f.addColorStop(0.35, "#4a3bb0"); f.addColorStop(0.55, "#6a58d8"); f.addColorStop(1, "#1d1758");
        g.fillStyle = f; g.beginPath(); g.moveTo(a, 0); g.lineTo(b + (b > a ? 0.6 : -0.6), 0); g.quadraticCurveTo(b + bend, h * 0.6, b - bend + (b > a ? 0.6 : -0.6), hem); g.lineTo(a - bend, hem); g.quadraticCurveTo(a + bend, h * 0.6, a, 0); g.fill();
        g.fillStyle = i % 2 ? "#ffcb5c" : "#e09b2d"; poly(g, [[a - bend, hem - h * 0.055], [b - bend + (b > a ? 0.6 : -0.6), hem - h * 0.055], [b - bend + (b > a ? 0.6 : -0.6), hem], [(a + b) / 2 - bend, hem + h * 0.018], [a - bend, hem]]); g.fill();
      }
      // (the edge that leads, trimmed)
      const lead = edge - s * reach; g.fillStyle = "#ffcb5c"; g.fillRect(lead - (s < 0 ? 3 : 0), 0, 3, h * 0.96);
    }
    // the lights come on, one, two, three, and swing in to the middle
    const off = T > 0.62 ? 1 - part(T, 0.7, 0.92) : 1;
    [[0.24, 0.12, -1], [0.33, 0.88, 1], [0.42, 0.5, 0]].forEach(([when, x, s], i) => {
      const on = T >= when ? off * (0.82 + 0.18 * Math.min(1, (T - when) * 30)) : 0; if (on <= 0) return;
      const aim = mix(0.5 + s * 0.34 + Math.sin(run * 6 + i * 2) * 0.12, 0.5, soft(part(T, when, 0.6))) * w, sx = x * w, top = h * 0.05, spread = h * (i === 2 ? 0.34 : 0.27), ty = h * 0.6, ink = ["255 236 160", "150 226 255", "255 250 226"][i];
      const f = g.createLinearGradient(sx, top, aim, ty); f.addColorStop(0, `rgb(${ink} / ${0.85 * on})`); f.addColorStop(1, `rgb(${ink} / ${0.26 * on})`); g.fillStyle = f; poly(g, [[sx - h * 0.02, top], [sx + h * 0.02, top], [aim + spread, ty], [aim - spread, ty]]); g.fill();
      g.fillStyle = `rgb(${ink} / ${0.42 * on})`; g.beginPath(); g.ellipse(aim, ty, spread, spread * 0.42, 0, 0, TAU); g.fill();
      g.fillStyle = "#0d0a24"; g.beginPath(); g.ellipse(sx, top - h * 0.02, h * 0.05, h * 0.045, 0, 0, TAU); g.fill(); g.fillStyle = `rgb(${ink})`; disc(g, sx, top, h * 0.024); g.fill();
    });
    // and down into them drops WOOPER, who takes a bow, and is off when the curtain goes
    if (T > 0.4 && T < 0.82) {
      const S = Math.min(h * 0.42, w * 0.5), fall = part(T, 0.4, 0.47), hit = hump(part(T, 0.47, 0.53)), bow = hump(part(T, 0.53, 0.65)), go = part(T, 0.66, 0.82), y = h * 0.68 - (1 - into(fall)) * h * 1.1 - (4 * go * (1 - go) * 0.35 - go * go * 0.9) * h, sq = fall < 1 ? 1.2 : go > 0 ? 1.16 : 1 - 0.34 * hit;
      g.fillStyle = `rgb(10 6 34 / ${0.5 * fall * (1 - go)})`; g.beginPath(); g.ellipse(w / 2, h * 0.68, S * 0.42, S * 0.07, 0, 0, TAU); g.fill();
      wooper(g, w / 2, y, S, { sy: sq, sx: 2 - sq, rot: bow * 0.42 + go * 5.2, tilt: bow * 0.4, lift: fall < 1 ? 0.6 : 0.5 * hit, mood: go > 0 ? "happy" : null, t: Math.floor(run * 12) * 4 });
      if (hit > 0) for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, q = part(T, 0.47, 0.55), r = h * 0.016 * (1 - q); g.fillStyle = i % 3 ? "#fff3b8" : "#ffcb5c"; disc(g, w / 2 + s * S * (0.35 + q * (0.3 + rnd(i, 84) * 0.6)), h * 0.68 - hump(q) * h * 0.12 * rnd(i, 85), r); g.fill(); }
    }
    // a frame of bulbs, lit in a chase, that comes up past you as it opens
    const show = soft(part(T, 0.1, 0.3)), leave = 1 + into(part(T, 0.72, 1)) * 0.5, X = (w / 2 - h * 0.045) * mix(1.25, 1, show) * leave, Y = (h / 2 - h * 0.045) * mix(1.25, 1, show) * leave, b = h * 0.055;
    if (show > 0) {
      g.lineWidth = b; g.strokeStyle = "#8c1d3f"; g.strokeRect(w / 2 - X, h / 2 - Y, X * 2, Y * 2); g.lineWidth = b * 0.16; g.strokeStyle = "#ffcb5c"; for (const d of [-b / 2, b / 2]) g.strokeRect(w / 2 - X - d, h / 2 - Y - d, (X + d) * 2, (Y + d) * 2);
      const gap = h * 0.072, nx = Math.round((X * 2) / gap), ny = Math.round((Y * 2) / gap), beat = Math.floor(run * 14), all = T > 0.5 && T < 0.74;
      let i = 0; const bulb = (x, y) => { const lit = T > 0.2 && (all || (i + beat) % 3 !== 0); i++; g.fillStyle = "#4b0d22"; disc(g, x, y, b * 0.36); g.fill(); g.fillStyle = lit ? "#fff3b8" : "#a8742e"; disc(g, x, y, b * 0.28); g.fill(); };
      for (let q = 0; q < nx; q++) bulb(w / 2 - X + (q / nx) * X * 2, h / 2 - Y); for (let q = 0; q < ny; q++) bulb(w / 2 + X, h / 2 - Y + (q / ny) * Y * 2); for (let q = 0; q < nx; q++) bulb(w / 2 + X - (q / nx) * X * 2, h / 2 + Y); for (let q = 0; q < ny; q++) bulb(w / 2 - X, h / 2 + Y - (q / ny) * Y * 2);
    }
    // paper streamers when it opens
    if (T > 0.6) for (let i = 0; i < 46; i++) { const v = part(T, 0.6 + rnd(i, 80) * 0.06, 1), x = w * (0.5 + (rnd(i, 81) - 0.5) * (0.3 + v * 1.1)), y = h * (0.95 - Math.sin(Math.min(1, v * 1.2) * 2.4) * (0.5 + rnd(i, 82) * 0.6)), r = h * 0.018; g.save(); g.translate(x, y); g.rotate(v * 9 + i); g.globalAlpha = 1 - part(v, 0.7, 1); g.fillStyle = ["#ffcb5c", "#ff8f6b", "#7ee0c0", "#8fb8ff", "#fff3b8"][i % 5]; g.fillRect(-r, -r * 0.45 * Math.abs(Math.cos(v * 11 + i)), r * 2, r * 0.9 * Math.abs(Math.cos(v * 11 + i)) + 0.6); g.restore(); }
    g.globalAlpha = 1;
  },
};

Object.assign(window.scenes.kit, { pelipper, wooper });
window.scenes.kit.letter = { front, back, flapless, flap, seal };
window.scenes.add({ leap, mail, card, tour, caleb, board: board3, chars, quiz });
})();
