// The other full-screen scenes, one for each place: PELIPPER's letter to Contact, the trainer card out of
// the pond, the flight over the water into the tour, and one for each project. The stage they play on,
// and what the numbers mean, is js/scene.js. (In the head too: the next page finishes what this one began)
(() => {
const { cl, part, mix, soft, out, into, rnd, box, poly, fade, disc, swell, SEA } = window.scenes.kit;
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
    g.fillStyle = "#eef4fa"; g.beginPath(); g.ellipse(312, 262, 38, 84, -0.1, 0, TAU); g.fill();
  }
  wing(304, 214, up, 1, false);
  g.restore();
}
const mail = {
  ms: 1400, cut: 0.6, warm: () => { pic("pelipper"); front(); back(); },
  page(T) { if (T <= 0.6) return [1 - 0.05 * soft(part(T, 0, 0.5)), 0, 0]; const k = hole(T, 0.7); return [Math.min(1, 1.08 * k), 0, 0.5 * (1 - soft(part(T, 0.66, 0.92)))]; },
  paint(g, w, h, T, run, day) {
    const open = part(T, 0.6, 0.72);
    if (T < 0.6) {
      const dim = soft(part(T, 0, 0.16));
      g.fillStyle = day ? `rgb(70 132 172 / ${0.5 * dim})` : `rgb(5 16 34 / ${0.66 * dim})`; g.fillRect(0, 0, w, h);
      // the wind it comes in on
      g.lineCap = "round"; for (let i = 0; i < 16; i++) { const v = (rnd(i) + run * (0.9 + rnd(i, 2))) % 1, x = w * (1.2 - v * 1.6), y = h * (0.06 + 0.88 * rnd(i, 1)), l = w * (0.08 + 0.14 * rnd(i, 3)); g.strokeStyle = day ? "#ffffff" : "#5c8fb8"; g.globalAlpha = 0.7 * dim * hump(v); g.lineWidth = 1 + rnd(i, 4) * 1.8; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l * 0.5, y - 3, x + l, y); g.stroke(); }
      g.globalAlpha = 1;
    }
    const size = Math.min(h * 0.6, w * 0.62), come = out(part(T, 0, 0.24)), go = into(part(T, 0.3, 0.58)), beat = Math.sin(run * 21);
    const px = mix(w * 1.2, w * 0.56, come) - go * w * 1.15, py = mix(h * 0.02, h * 0.36, come) - go * h * 0.42 + beat * size * 0.03, lean = mix(0.34, 0, come) + go * 0.2;
    const drop = part(T, 0.2, 0.6);
    if (T < 0.6) pelipper(g, px, py, size, beat, lean);
    // the envelope: held, let go, over and over, and on top of you
    if (T < 0.6) {
      const e = soft(drop), hx = px - size * 0.46, hy = py - size * 0.13, x = mix(hx, w / 2, out(drop)), y = mix(hy, h / 2, e) - hump(drop) * h * 0.06;
      const full = Math.max(w / LETTER.w, h / LETTER.h) * 1.02, small = (size * 0.4) / LETTER.w, k = small * (full / small) ** (cl(drop * 1.02) ** 2.1), spin = (1 - out(drop)) * -5.2 - 0, a = (1 - e) * 0.5 * Math.cos(drop * 9);
      const c = Math.cos(spin * 0.5 + Math.PI), show = c < 0 ? back() : front();
      g.save(); g.translate(x, y); g.rotate(a); if (drop > 0 && k * LETTER.w < w * 0.9) { g.fillStyle = "rgb(2 12 26 / 0.3)"; g.fillRect((-LETTER.w * k) / 2 + 2 * k, (-LETTER.h * k * Math.abs(c)) / 2 + 5 * k, LETTER.w * k, LETTER.h * k * Math.abs(c)); }
      g.drawImage(show, (-LETTER.w * k) / 2, (-LETTER.h * k * Math.abs(c)) / 2, LETTER.w * k, LETTER.h * k * Math.max(0.03, Math.abs(c)));
      if (LETTER.w * k < w * 0.8) { g.strokeStyle = "#5a4320"; g.lineWidth = 1.3; g.strokeRect((-LETTER.w * k) / 2, (-LETTER.h * k * Math.abs(c)) / 2, LETTER.w * k, LETTER.h * k * Math.abs(c)); }
      g.restore(); return;
    }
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
const CARD = { w: 184, h: 156 };
const cardFront = () => face("cardFront", CARD.w, CARD.h, 3, (g, w, h) => {
  g.fillStyle = "#0b2338"; box(g, 0, 0, w, h, 7); g.fill(); g.fillStyle = fade(g, 0, 0, w, h, ["#fff6da", "#ffeebb", "#f3d489"]); box(g, 3, 3, w - 6, h - 6, 5); g.fill();
  g.fillStyle = fade(g, 0, 0, w, 0, ["#0f4a72", "#2476a4"]); g.fillRect(3, 6, w - 6, 20); g.fillStyle = "#fff8e7"; g.fillRect(11, 13, 58, 5); g.fillRect(142, 14, 30, 3);
  g.fillStyle = "#17324a"; g.fillRect(11, 33, 62, 6); g.fillStyle = "#ffffff"; for (let i = 0; i < 4; i++) { g.fillStyle = "#fffdf4"; g.fillRect(11, 44 + i * 12, 98, 9.6); g.fillStyle = "#2476a4"; g.fillRect(14, 47 + i * 12, 16, 3.4); g.fillStyle = "#5d7283"; g.fillRect(36, 47 + i * 12, [66, 54, 60, 48][i], 3.4); }
  g.fillStyle = "#0b2338"; g.fillRect(115, 32, 60, 62); g.fillStyle = fade(g, 0, 34, 0, 92, ["#fff3c9", "#f8d58d", "#d9a45c"]); g.fillRect(117, 34, 56, 58); const im = pic("wooper"); if (im) g.drawImage(im, 118, 36, 54, 54);
  ["#4b8fe0", "#ef7d3a", "#e8679c", "#f2c230", "#ffcf3f", "#a99fd0", "#62bd52", "#c9b98e"].forEach((c, i) => { const x = 20 + i * 20.6; g.fillStyle = "#0b2338"; disc(g, x, 111, 8); g.fill(); g.fillStyle = c; disc(g, x, 111, 6.6); g.fill(); g.fillStyle = "#fff"; disc(g, x - 2, 108.6, 1.7); g.fill(); });
  g.fillStyle = "#133e5e"; g.fillRect(8, 129, w - 16, 15); g.fillStyle = "#cfe6ef"; g.fillRect(36, 135, 112, 3.4);
});
const cardBack = () => face("cardBack", CARD.w, CARD.h, 3, (g, w, h) => {
  g.fillStyle = "#fff0c0"; box(g, 0, 0, w, h, 7); g.fill(); g.fillStyle = fade(g, 0, 0, w, h, ["#1d6d98", "#0f4a72", "#0b2f50"]); box(g, 4, 4, w - 8, h - 8, 5); g.fill();
  g.strokeStyle = "#f9d26d"; g.lineWidth = 2; box(g, 10, 10, w - 20, h - 20, 4); g.stroke();
  // (a lily pad, and the rings round it)
  g.strokeStyle = "#57b4d2"; g.lineWidth = 2.4; for (const r of [36, 49, 62]) { g.beginPath(); g.ellipse(w / 2, h / 2, r * 1.2, r * 0.92, 0, 0, TAU); g.stroke(); }
  g.fillStyle = "#4da35a"; g.beginPath(); g.moveTo(w / 2, h / 2); g.arc(w / 2, h / 2, 27, -0.5, -1.2 + TAU); g.fill(); g.fillStyle = "#7fd07c"; g.beginPath(); g.moveTo(w / 2, h / 2); g.arc(w / 2, h / 2, 21, -0.5, -1.2 + TAU); g.fill(); g.fillStyle = "#f6a9c4"; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(w / 2 + Math.cos(i * 1.05) * 6, h / 2 + Math.sin(i * 1.05) * 6, 6, 3.4, i * 1.05, 0, TAU); g.fill(); } g.fillStyle = "#ffe48a"; disc(g, w / 2, h / 2, 3.6); g.fill();
});
function drops(g, x, y, unit, t, n, reach, sea, key) {
  for (let i = 0; i < n; i++) {
    const v = cl(t * (1.05 + rnd(i, key) * 0.5)); if (v <= 0 || v >= 1) continue;
    const a = (i % 2 ? 1 : -1) * (0.18 + rnd(i, key + 1) * 0.95), up = 0.5 + rnd(i, key + 2) * 0.6, r = unit * (1.3 + rnd(i, key + 3) ** 2 * 4.2) * (1 - v * 0.35), dx = a * reach * v, dy = -up * reach * 3.4 * v * (1 - v), tilt = Math.atan2(-up * 3.4 * (1 - 2 * v), a), len = 1.25 + Math.abs(1 - 2 * v) * 0.9;
    g.save(); g.translate(x + dx, y + dy); g.rotate(tilt); g.fillStyle = sea[1][1]; g.beginPath(); g.ellipse(0, 0, r * len, r, 0, 0, TAU); g.fill(); g.fillStyle = i % 3 ? sea[1][0] : sea[2]; g.beginPath(); g.ellipse(r * 0.2, -r * 0.15, r * len * 0.66, r * 0.55, 0, 0, TAU); g.fill(); g.restore();
  }
}
const card = {
  ms: 1300, cut: 0.86, page: null, warm: () => { cardFront(); cardBack(); }, fade: (T) => 1 - part(T, 0.88, 1),
  paint(g, w, h, T, run, day, at) {
    at ||= { x: w / 2, y: h / 2, w: Math.min(w * 0.46, h * 0.56), h: Math.min(w * 0.39, h * 0.47), k: 0.33 };
    const sea = SEA[day ? "light" : "dark"], dim = 0.86 * soft(part(T, 0.02, 0.3)); if (T < 0.86) { g.fillStyle = `rgb(4 18 31 / ${dim})`; g.fillRect(0, 0, w, h); }
    const rise = part(T, 0.1, 0.46), fall = part(T, 0.46, 0.72), level = h * mix(1.14, 0.74, out(part(T, 0, 0.14))) + h * 0.55 * into(part(T, 0.52, 0.86)), high = Math.min(at.y - h * 0.09, h * 0.4);
    const size = mix(0.58, 1, soft(part(T, 0.1, 0.6))), y = T < 0.46 ? mix(h * 1.12, high, out(rise)) : mix(high, at.y, fall < 1 ? into(fall) * 0.6 + fall * 0.4 : 1), land = T > 0.72 ? hump(part(T, 0.72, 0.84)) : 0;
    const spin = (1 - soft(part(T, 0.12, 0.7))) * -TAU, lean = Math.sin(part(T, 0.1, 0.72) * Math.PI) * -0.14, W = at.w * 2 * size, H = at.h * 2 * size;
    swell(g, w, h, level, h * 0.026, run, sea[0], sea[2], 0.9);
    // the water it drags up with it
    if (T > 0.1 && T < 0.6) { const v = part(T, 0.1, 0.6), top = y + H * 0.42, bw = W * 0.5 * (1 - v * 0.55); if (top < level) { g.fillStyle = fade(g, 0, top, 0, level, [sea[1][0], sea[1][1]]); g.globalAlpha = 1 - v * 0.75; g.beginPath(); g.moveTo(w / 2 - bw * 0.7, top); for (let i = 0; i <= 8; i++) g.lineTo(w / 2 - bw * (0.7 + (i / 8) ** 2 * 0.7) + Math.sin(i * 2 + run * 16) * 2, mix(top, level + 6, i / 8)); for (let i = 8; i >= 0; i--) g.lineTo(w / 2 + bw * (0.7 + (i / 8) ** 2 * 0.7) + Math.sin(i * 2.4 - run * 15) * 2, mix(top, level + 6, i / 8)); g.fill(); g.globalAlpha = 1; } }
    drops(g, w / 2, h * 0.76, h / 260, part(T, 0.1, 0.62), 70, h * 0.62, sea, 3);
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
const VIEW = {
  light: { sky: ["#6fb9e4", "#a9dcef", "#fff0c4"], sun: "#fff6cf", hill: ["#7fb0c4", "#5f9a86"], sea: ["#a8e2ec", "#4ea9c9", "#23709b", "#15507a"], foam: "#ffffff", bank: ["#8fc06a", "#5f8f4c", "#a87f51", "#7b5a3a"] },
  dark: { sky: ["#071427", "#12365c", "#3c6f94"], sun: "#f7edc8", hill: ["#183a58", "#0f2b3f"], sea: ["#4d9bb8", "#1b5f86", "#0d3b62", "#071f3b"], foam: "#d5f4f7", bank: ["#4f8a56", "#2f5f41", "#6d5239", "#443122"] },
};
const tour = {
  ms: 1500, cut: 0.86, warm: () => pic("wooper"), fade: (T) => 1 - part(T, 0.88, 1),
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
    const im = pic("wooper"); g.fillStyle = "rgb(4 20 30 / 0.35)"; g.beginPath(); g.ellipse(bx, by, S * 0.3, S * 0.05, 0, 0, TAU); g.fill();
    if (im) { const q = S / 475; g.save(); g.translate(bx - S * 0.02, by + S * 0.03 - hop); g.scale(1, 1 + Math.sin(run * 5) * 0.012); g.drawImage(im, -237 * q, -428 * q, 475 * q, 475 * q); g.restore(); }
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
  ms: 1300, cut: 0.62, page: (T) => [T <= 0.62 ? 1 + 0.16 * soft(part(T, 0, 0.5)) : mix(0.84, 1, soft(part(T, 0.64, 0.96))), 0, 0],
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
  ms: 1300, cut: 0.6, page(T) { return T <= 0.6 ? [1 + 1.1 * into(part(T, 0, 0.42)), 0, 0] : behind(T, 0.64); },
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
    // the O it goes through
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
  ms: 1400, cut: 0.62, page: (T) => (T <= 0.62 ? [1, 0, 0] : [mix(0.92, 1, soft(part(T, 0.62, 0.95))), 0, 0]),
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

window.scenes.kit.pelipper = pelipper;
window.scenes.kit.letter = { front, back, flapless, flap, seal };
window.scenes.add({ mail, card, tour, caleb, board: board3, chars, quiz });
})();
