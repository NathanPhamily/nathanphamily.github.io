// The four things that sank with a project in them, drawn here with shapes and shaded into characters
// the way the Pokémon are (js/wrecks.js): a bubble with a small pond in it, a car with sonar eyes, a
// broken circuit board and the front of a theater. st: t (ticks), p (0 asleep to 1 powered up), pond (WOOPER's art, once it's in)
const { PI, sin, cos, abs, min, max, floor } = Math, TAU = PI * 2;
const noise = (i) => { const v = sin(i * 127.1) * 43758.5; return v - floor(v); };
const poly = (g, pts, fill, line, w = 4) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = w; g.lineJoin = "round"; g.stroke(); } };
const disc = (g, x, y, rx, ry, fill, line, w = 4) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = w; g.stroke(); } };
const box = (g, x, y, w, h, fill, line, lw = 4) => { g.fillStyle = fill; g.fillRect(x, y, w, h); if (line) { g.strokeStyle = line; g.lineWidth = lw; g.strokeRect(x, y, w, h); } };
const path = (g, pts, color, w) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.strokeStyle = color; g.lineWidth = w; g.lineJoin = g.lineCap = "round"; g.stroke(); };
const blend = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",")})`;

/* What grows on them */
function coral(g, x, y, s, c, n = 5) {
  for (let i = 0; i < n; i++) {
    const a = -PI / 2 + (i - (n - 1) / 2) * 0.42, L = s * (0.75 + 0.35 * noise(i + x)), ex = x + cos(a) * L, ey = y + sin(a) * L;
    path(g, [[x, y], [x + cos(a) * L * 0.5, y + sin(a) * L * 0.55], [ex, ey]], c[0], s * 0.22);
    path(g, [[x + cos(a) * L * 0.5 - 1, y + sin(a) * L * 0.55], [ex - 2, ey]], c[1], s * 0.12);
    disc(g, ex, ey, s * 0.13, s * 0.13, c[2]);
  }
}
function weed(g, x, y, h, t, c, seed = 0) {
  const pts = []; for (let i = 0; i <= 8; i++) pts.push([x + sin(i * 0.8 + t * 0.09 + seed) * i * h * 0.016, y - (h * i) / 8]);
  path(g, pts, c[0], 9); path(g, pts.map(([a, b]) => [a - 2, b]), c[1], 4);
  pts.forEach(([a, b], i) => { if (i % 2) disc(g, a + (i % 4 === 1 ? 9 : -9), b, 9, 4, c[1]); });
}
const CORAL = [["#a83f55", "#ee746c", "#ffb39a"], ["#b45a34", "#f2a054", "#ffd58c"], ["#72489a", "#b478c8", "#e4b0e6"]], GREEN = ["#1d6a58", "#57b07c"];

/* ---------- No.003: a pond of its own, kept dry in a bubble that a shell holds up ---------- */
function bubble(g, st) {
  const { t, p } = st, X = 210, Y = 178, R = 158;
  // (the shell it rests in, ribbed from its hinge out to a wavy lip: the half behind, then the half in front)
  const shell = (front) => {
    const n = 9, W = front ? 178 : 196, lip = (u) => (front ? 338 - 74 * abs(u) ** 1.7 : 262 - 22 * abs(u) ** 2), side = (u) => sin(u * 1.2) / sin(1.2) * W;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 - 1, b = ((i + 1) / n) * 2 - 1, m = (a + b) / 2, c = front ? (i % 2 ? "#f8d0ba" : "#e9a49b") : (i % 2 ? "#9c6480" : "#7f4d70");
      g.beginPath(); g.moveTo(X + a * 26, 404); g.quadraticCurveTo(X + side(a) * 0.82, 396 - 26 * abs(a), X + side(a), lip(a));
      g.quadraticCurveTo(X + side(m), lip(m) - (front ? 15 : 18), X + side(b), lip(b)); g.quadraticCurveTo(X + side(b) * 0.82, 396 - 26 * abs(b), X + b * 26, 404); g.closePath();
      g.fillStyle = c; g.fill(); g.strokeStyle = front ? "#8a4860" : "#4d2e52"; g.lineWidth = 4; g.lineJoin = "round"; g.stroke();
      if (front) path(g, [[X + side(m) * 0.96, lip(m) + 6], [X + side(m) * 0.72, lip(m) * 0.4 + 236]], i % 2 ? "#fff1e2" : "#f8c4b4", 5);
    }
    if (front) disc(g, X, 402, 34, 10, "#c97f84", "#8a4860", 4);
  };
  shell(false);
  g.save();
  g.beginPath(); g.arc(X, Y, R, 0, TAU); g.clip();
  // A warm evening over the pond, in bands
  const sky = [[58, 66, 128], [104, 88, 154], [186, 112, 146], [246, 158, 122], [255, 206, 138]];
  for (let i = 0; i < 5; i++) box(g, X - R, Y - R + i * 36, 2 * R, 37, blend(sky[i], [255, 240, 200], p * 0.12));
  disc(g, X + 62, Y - 24, 30, 30, "#ffe9a8"); disc(g, X + 62, Y - 24, 22, 22, "#fff8dc");
  for (let i = 0; i < 9; i++) disc(g, X - 130 + noise(i) * 240, Y - 140 + noise(i + 20) * 70, 2.6, 2.6, sin(t * 0.2 + i * 2) > -0.2 ? "#fff4cf" : "#c9b0d8");
  poly(g, [[X - R, Y + 26], [X - 120, Y - 34], [X - 78, Y - 6], [X - 34, Y - 50], [X + 20, Y + 4], [X + 70, Y - 16], [X + 118, Y - 40], [X + R, Y], [X + R, Y + 40], [X - R, Y + 40]], "#6d5a92");
  poly(g, [[X - R, Y + 30], [X - 96, Y + 2], [X - 30, Y + 20], [X + 40, Y + 8], [X + 104, Y + 20], [X + R, Y + 6], [X + R, Y + 50], [X - R, Y + 50]], "#4c5f7c");
  for (let i = 0; i < 9; i++) { const x = X - 150 + i * 38, h = 26 + noise(i + 7) * 24; if (i > 2 && i < 6) continue; poly(g, [[x - 13, Y + 34], [x, Y + 34 - h], [x + 13, Y + 34]], i % 2 ? "#2f6a5c" : "#275a55"); poly(g, [[x - 13, Y + 34], [x, Y + 34 - h], [x - 1, Y + 34]], "#4c8a68"); }
  // The water, and what's under it
  const wl = Y + 34, tone = ["#7fd4d4", "#4db3c4", "#2f8fae", "#256f98", "#1f557f"];
  tone.forEach((c, i) => box(g, X - R, wl + i * 22, 2 * R, 23, c));
  poly(g, [[X - R, wl + 92], [X - 60, wl + 78], [X + 40, wl + 90], [X + R, wl + 76], [X + R, wl + 140], [X - R, wl + 140]], "#c9a46c");
  poly(g, [[X - R, wl + 104], [X, wl + 98], [X + R, wl + 100], [X + R, wl + 140], [X - R, wl + 140]], "#a57f56");
  for (let i = 0; i < 11; i++) { const y = wl + 6 + (i % 4) * 14, x = X - 140 + ((noise(i) * 280 + t * (0.5 + p)) % 280); box(g, x, y, 26, 4, i % 3 ? "#a9ecea" : "#ffe4b0"); }
  // The bank on either side: grass, reeds, a few flowers
  poly(g, [[X - R, wl - 8], [X - 104, wl - 4], [X - 84, wl + 14], [X - 100, wl + 40], [X - R, wl + 60]], "#4f9a58"); poly(g, [[X - R, wl - 8], [X - 104, wl - 4], [X - 90, wl + 6], [X - R, wl + 4]], "#8fce72");
  poly(g, [[X + R, wl - 12], [X + 112, wl - 6], [X + 92, wl + 12], [X + 108, wl + 36], [X + R, wl + 56]], "#4f9a58"); poly(g, [[X + R, wl - 12], [X + 112, wl - 6], [X + 98, wl + 4], [X + R, wl + 2]], "#8fce72");
  for (let i = 0; i < 4; i++) { const x = X - 128 + i * 13, lean = sin(t * 0.07 + i) * 4; path(g, [[x, wl], [x + lean, wl - 46 - noise(i) * 18]], "#3d7d4c", 5); box(g, x + lean - 5, wl - 62 - noise(i) * 18, 10, 22, "#8a5638"); }
  for (const [x, c] of [[118, "#ff8fa8"], [134, "#ffe07a"], [148, "#ff8fa8"]]) disc(g, X + x, wl - 14, 6, 6, c);
  // WOOPER, in the middle of it
  if (st.pond?.base) {
    const w = 112, s = w / st.pond.w, bob = sin(t * 0.13) * 3;
    g.save(); g.beginPath(); g.rect(X - R, Y - R, 2 * R, wl + 20 - (Y - R)); g.clip();
    g.translate(X - w / 2 - 4, wl + 34 - st.pond.h * s + bob); g.scale(s, s);
    st.pond.draw(g, { t, blink: t % 70 < 3, mood: p > 0.5 ? "happy" : "", lift: p > 0.5 ? 0.12 : 0 }); g.restore();
  }
  for (let i = 0; i < 2; i++) { const u = (t * 0.028 + i * 0.5) % 1; g.globalAlpha = (1 - u) * (0.35 + 0.65 * p); disc(g, X - 4, wl + 22, 52 + u * 66, 8 + u * 9, null, "#e9fffb", 5); } g.globalAlpha = 1;
  disc(g, X + 78, wl + 34, 26, 8, "#3f8f58"); disc(g, X + 76, wl + 32, 20, 5, "#7cc670"); disc(g, X - 74, wl + 44, 22, 7, "#3f8f58"); disc(g, X - 76, wl + 42, 16, 4, "#7cc670"); disc(g, X + 84, wl + 26, 7, 6, "#ffb8cc");
  // (the glass is thicker at its edge)
  for (const [r, a] of [[R - 6, 0.3], [R - 18, 0.14]]) { g.globalAlpha = a; disc(g, X, Y, r, r, null, "#c9fbff", 16); } g.globalAlpha = 1;
  g.restore();
  disc(g, X, Y, R, R, null, blend([112, 206, 218], [214, 255, 250], p), 8);
  g.lineCap = "round";
  const shine = (a, b, r, w, c) => { g.beginPath(); g.arc(X, Y, r, a, b); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  shine(PI * 1.08, PI * 1.36, R - 22, 15, "#f4ffff"); shine(PI * 1.41, PI * 1.45, R - 22, 15, "#f4ffff"); shine(PI * 0.1, PI * 0.26, R - 18, 8, "#a5eef2");
  shell(true);
  weed(g, 50, 410, 92, t, GREEN, 1); weed(g, 372, 410, 76, t, GREEN, 3); coral(g, 72, 410, 40, CORAL[2]); coral(g, 344, 410, 46, CORAL[1]);
}

/* ---------- No.001: a car that went down, with ultrasonic sensors still wired to it ---------- */
const SENSORS = [[34, 232, 1], [122, 152, 0.86], [318, 63, 0.86]];
function sensor(g, x, y, s, on) {
  g.save(); g.translate(x, y); g.scale(s, s);
  box(g, -38, -20, 76, 40, "#2c62b4", "#122c5c", 5); box(g, -35, -17, 70, 6, "#5a94e0");
  for (const d of [-19, 19]) { disc(g, d, 2, 16, 16, "#d8e2ea", "#3a4a5e", 4); disc(g, d, 2, 10, 10, blend([52, 66, 88], [130, 255, 246], on)); disc(g, d - 3, -1, 3.5, 3.5, on > 0.5 ? "#ffffff" : "#8fa4ba"); }
  g.restore();
}
function car(g, st) {
  const { t, p } = st, body = ["#8d5a3a", "#cf9440", "#f0c25c", "#ffe08c"], ink = "#3c2a30";
  g.save(); g.translate(300, 200); g.rotate(-0.055); g.translate(-300, -200);
  // The far side's wheels, the shadow under it
  for (const x of [164, 482]) disc(g, x + 14, 292, 42, 42, "#1a2032");
  poly(g, [[70, 262], [560, 262], [556, 330], [80, 330]], "#1b1a2c");
  // Its body
  poly(g, [[22, 214], [34, 190], [150, 170], [226, 92], [250, 82], [446, 82], [470, 92], [536, 168], [576, 178], [584, 204], [582, 266], [566, 280], [30, 280], [18, 262]], body[1], ink, 7);
  poly(g, [[34, 192], [152, 172], [540, 172], [574, 182], [576, 198], [34, 206]], body[2]);
  poly(g, [[230, 94], [252, 86], [446, 86], [466, 94], [470, 102], [224, 102]], body[3]);
  poly(g, [[22, 246], [582, 246], [580, 266], [566, 278], [32, 278], [20, 262]], body[0]);
  // The windows: one of them is broken
  const pane = blend([28, 66, 88], [255, 214, 132], p * 0.75), pane2 = blend([64, 120, 140], [255, 240, 190], p * 0.75);
  poly(g, [[176, 168], [238, 104], [330, 104], [330, 168]], pane, ink, 6); poly(g, [[196, 164], [244, 114], [270, 114], [222, 164]], pane2);
  poly(g, [[346, 104], [440, 104], [460, 108], [512, 168], [346, 168]], "#0f2338", ink, 6);
  poly(g, [[346, 168], [346, 128], [366, 148], [382, 122], [398, 156], [424, 140], [440, 168]], pane); poly(g, [[440, 108], [458, 110], [506, 164], [480, 166], [462, 134]], pane);
  // Doors, handles, a mirror
  path(g, [[338, 104], [338, 262]], ink, 5); path(g, [[172, 172], [184, 262], [470, 262]], "#9a6236", 4); path(g, [[494, 172], [470, 262]], "#9a6236", 4);
  for (const x of [292, 440]) { box(g, x, 192, 30, 8, "#fbe7b0", ink, 3); }
  poly(g, [[176, 150], [198, 148], [198, 168], [180, 168]], body[2], ink, 4);
  // Rust, and barnacles
  for (const [x, y, w, h] of [[214, 226, 52, 26], [520, 214, 40, 34], [92, 224, 40, 20], [388, 236, 58, 22], [412, 84, 40, 12]]) { poly(g, [[x, y + h * 0.4], [x + w * 0.2, y], [x + w * 0.7, y + 3], [x + w, y + h * 0.5], [x + w * 0.76, y + h], [x + w * 0.2, y + h * 0.86]], "#93492e"); poly(g, [[x + w * 0.24, y + h * 0.4], [x + w * 0.4, y + h * 0.16], [x + w * 0.7, y + h * 0.4], [x + w * 0.5, y + h * 0.7]], "#bb6a3a"); }
  for (const [x, y] of [[236, 212], [252, 206], [246, 220], [548, 200], [560, 206], [110, 250], [124, 246]]) disc(g, x, y, 6, 5, "#e8ddc6", "#7d6c66", 2.5);
  // Bumpers, lights
  poly(g, [[10, 246], [70, 242], [70, 262], [10, 264]], "#aab4be", ink, 4); poly(g, [[538, 242], [592, 246], [592, 264], [538, 262]], "#8f9aa8", ink, 4);
  poly(g, [[30, 196], [70, 188], [72, 212], [28, 216]], blend([200, 206, 196], [255, 252, 214], p), ink, 5); poly(g, [[36, 200], [52, 197], [50, 210], [34, 212]], "#ffffff");
  poly(g, [[566, 186], [580, 190], [582, 216], [564, 214]], blend([138, 40, 48], [255, 92, 78], p), ink, 4);
  // The wheels, in their arches
  for (const [x, flat] of [[146, 0], [464, 5]]) {
    disc(g, x, 270, 56, 52, "#231d2c"); disc(g, x, 282 + flat, 45, 45 - flat, "#1c2233", "#0c101c", 5); disc(g, x - 2, 280 + flat, 36, 35 - flat, "#333c52");
    disc(g, x, 282 + flat, 22, 21, "#aeb9c4", "#3b465a", 4); for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + 0.3; disc(g, x + cos(a) * 12, 282 + flat + sin(a) * 12, 3.6, 3.6, "#56637a"); } disc(g, x - 4, 278 + flat, 6, 5, "#f2f6f8");
  }
  // The wires, from every sensor in through the windscreen
  const wire = (pts, c, y) => { path(g, pts, "#1b2036", 9); path(g, pts, c, 5); if (p > 0.05) { const u = (t * 0.05 + y) % 1 * (pts.length - 1), i = floor(u), f = u - i, a = pts[i], b = pts[i + 1]; g.globalAlpha = p; disc(g, a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, 7, 7, "#fffbe0"); g.globalAlpha = 1; } };
  wire([[60, 226], [92, 200], [120, 186], [166, 178], [204, 150]], "#ff7a5c", 0); wire([[150, 152], [176, 160], [204, 150], [236, 156]], "#ffe07a", 0.3); wire([[296, 72], [262, 78], [236, 96], [224, 128], [236, 156]], "#6fe08c", 0.6);
  for (const [x, y, s] of SENSORS) sensor(g, x + 14, y, s, p);
  g.restore();
  coral(g, 402, 66, 40, CORAL[0]); coral(g, 438, 74, 30, CORAL[2], 4); weed(g, 430, 160, 62, t, GREEN, 2);
  // Sand drifted up against it
  poly(g, [[-14, 332], [60, 306], [120, 316], [190, 326], [280, 318], [360, 326], [430, 312], [520, 300], [614, 330], [560, 342], [470, 336], [380, 348], [290, 340], [180, 349], [90, 339]], "#8f8a78");
  path(g, [[-10, 330], [60, 309], [120, 319], [190, 329], [280, 321], [360, 329], [430, 315], [520, 303], [608, 329]], "#d8cba2", 7);
  weed(g, 546, 312, 84, t, GREEN, 4); weed(g, 566, 316, 54, t, GREEN, 6); coral(g, 16, 322, 34, CORAL[1], 4);
}

/* ---------- No.002: a circuit board as big as a raft, one corner snapped off ---------- */
const TRACES = [
  [[250, 152], [250, 116], [222, 88], [150, 88]], [[270, 152], [270, 100], [292, 78], [360, 78]], [[290, 152], [290, 122], [322, 90], [388, 90]],
  [[226, 176], [180, 176], [150, 146], [96, 146]], [[226, 196], [150, 196], [130, 216], [96, 216]], [[226, 216], [190, 216], [154, 252], [96, 252]],
  [[314, 176], [352, 176], [380, 148], [420, 148]], [[314, 196], [420, 196]], [[314, 216], [348, 216], [372, 240], [404, 240]],
  [[252, 240], [252, 268], [224, 296], [170, 296]], [[274, 240], [274, 300]], [[292, 240], [292, 262], [322, 292], [340, 292]],
];
const along = (pts, u) => { let len = 0; const L = pts.slice(1).map((b, i) => Math.hypot(b[0] - pts[i][0], b[1] - pts[i][1])), all = L.reduce((a, b) => a + b, 0) * u; for (let i = 0; i < L.length; i++) { if (len + L[i] >= all) { const f = (all - len) / L[i]; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f]; } len += L[i]; } return pts.at(-1); };
function board(g, st) {
  const { t, p } = st, edge = [[62, 46], [444, 46], [444, 206], [420, 220], [428, 244], [398, 254], [402, 282], [368, 290], [360, 334], [62, 334]];
  weed(g, 60, 352, 110, t, GREEN, 5); weed(g, 470, 352, 88, t, GREEN, 1);
  g.save(); g.translate(260, 200); g.rotate(-0.13); g.translate(-260, -190);
  g.save(); g.translate(9, 13); poly(g, edge, "#6d5b34", "#1b2230", 6); g.restore(); // (its thickness)
  poly(g, edge, "#1e7a5c", "#0f3a38", 7);
  poly(g, [[66, 50], [440, 50], [440, 62], [78, 62], [78, 330], [66, 330]], "#3fa87a");
  // Copper pours under the mask, then the tracks
  poly(g, [[92, 262], [140, 262], [176, 298], [176, 324], [92, 324]], "#17664f"); poly(g, [[330, 104], [432, 104], [432, 138], [364, 138]], "#17664f"); box(g, 196, 316, 90, 12, "#17664f");
  for (const l of TRACES) { path(g, l, "#0f4d42", 10); path(g, l, blend([204, 158, 78], [255, 226, 130], p), 6); const e = l.at(-1); disc(g, e[0], e[1], 8, 8, "#f0cf82", "#5d4426", 3); disc(g, e[0], e[1], 3, 3, "#152a34"); }
  if (p > 0.04) { g.globalAlpha = p; TRACES.forEach((l, i) => { const [x, y] = along(l, (t * 0.024 + i * 0.37) % 1); disc(g, x, y, 9, 9, "#8dfff0"); disc(g, x, y, 5, 5, "#ffffff"); }); g.globalAlpha = 1; }
  // The chip in the middle, legs on all four sides
  for (let i = 0; i < 7; i++) { const a = 162 + i * 11.4; box(g, 218, a, 104, 5, "#d6dde2"); box(g, 236 + i * 10.4, 144, 5, 104, "#d6dde2"); }
  box(g, 230, 156, 80, 80, "#262c3c", "#0c101c", 5); box(g, 234, 160, 72, 7, "#4c566e"); box(g, 234, 160, 7, 72, "#3e475e"); disc(g, 250, 178, 5, 5, blend([134, 146, 166], [130, 255, 236], p)); for (const y of [192, 204, 216]) box(g, 252, y, 42 - (y % 3) * 6, 4, "#7d889e");
  // What stands on it: connectors down the side, regulators and capacitors along the top
  for (const y of [132, 202, 240]) { box(g, 70, y, 36, 28, "#ece8da", "#4b4a52", 4); for (const x of [78, 91]) box(g, x, y + 8, 7, 11, "#303a4a"); }
  for (const x of [120, 168]) { box(g, x, 70, 34, 26, "#2a3042", "#0c101c", 4); box(g, x + 4, 62, 26, 9, "#c8d0d6"); for (const d of [5, 15, 25]) box(g, x + d, 97, 5, 8, "#d6dde2"); }
  for (const [x, y, r] of [[388, 88, 20], [342, 78, 14]]) { disc(g, x, y, r, r, "#4a5a78", "#161d2e", 4); disc(g, x - 2, y - 2, r * 0.68, r * 0.68, "#c9d3de"); path(g, [[x - r * 0.4, y - 2], [x + r * 0.3, y - 2]], "#5c6a82", 4); }
  for (const [x, y] of [[200, 128], [330, 140], [344, 236], [204, 262], [380, 172]]) { box(g, x, y, 22, 12, "#cfa36a", "#4c3524", 3); box(g, x, y, 6, 12, "#e4eaee"); box(g, x + 16, y, 6, 12, "#e4eaee"); }
  for (const [x, y] of [[84, 68], [424, 68], [84, 314]]) { disc(g, x, y, 11, 11, "#f0cf82", "#5d4426", 3); disc(g, x, y, 5, 5, "#0c1c2c"); }
  // Its lights
  [[122, 300, [90, 255, 150]], [142, 306, [255, 200, 90]], [162, 312, [255, 96, 90]]].forEach(([x, y, c], i) => { const on = p > 0.2 ? (sin(t * 0.32 + i * 2.1) > -0.3 ? 1 : 0.25) : i === 0 && t % 40 < 5 ? 0.9 : 0.12; box(g, x - 7, y - 6, 14, 11, blend([58, 70, 80], c, on), "#10202a", 3); });
  // The cracks, running in from the broken corner
  path(g, [[402, 270], [376, 262], [362, 240], [338, 256], [324, 246]], "#0a2a2c", 5); path(g, [[376, 262], [358, 276], [350, 300]], "#0a2a2c", 4); path(g, [[402, 252], [420, 244]], "#d9c68c", 5);
  g.restore();
  coral(g, 432, 338, 46, CORAL[1]); coral(g, 402, 344, 32, CORAL[0], 4); coral(g, 104, 348, 36, CORAL[2]);
  poly(g, [[14, 360], [52, 344], [110, 334], [180, 346], [250, 338], [330, 348], [400, 336], [470, 344], [512, 360], [440, 370], [360, 366], [270, 374], [170, 367], [80, 371]], "#54465e");
  path(g, [[20, 358], [52, 347], [110, 337], [180, 349], [250, 341], [330, 351], [400, 339], [470, 347], [504, 357]], "#9a7d92", 6);
}

/* ---------- No.004: the front of a theater, its name still in bulbs over the doors ---------- */
const BULBS = { M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"], I: ["111", "010", "010", "010", "010", "010", "111"], C: ["0111", "1000", "1000", "1000", "1000", "1000", "0111"], H: ["1001", "1001", "1001", "1111", "1001", "1001", "1001"], L: ["1000", "1000", "1000", "1000", "1000", "1000", "1111"], O: ["0110", "1001", "1001", "1001", "1001", "1001", "0110"], N: ["10001", "11001", "11001", "10101", "10011", "10011", "10001"] };
const MARK = ["01110", "10001", "00001", "00110", "00100", "00000", "00100"];
function theater(g, st) {
  const { t, p } = st, ink = "#1a1830", lit = (a, b) => blend(a, b, p);
  weed(g, 40, 404, 150, t, GREEN, 2); weed(g, 540, 404, 120, t, GREEN, 5);
  g.save(); g.translate(290, 220); g.rotate(0.045); g.translate(-290, -220);
  // The wall behind, broken off along the top
  poly(g, [[66, 392], [66, 74], [92, 58], [118, 70], [150, 40], [204, 34], [236, 20], [330, 16], [372, 30], [420, 28], [446, 52], [470, 46], [514, 86], [514, 392]], "#6d4a5e", ink, 7);
  poly(g, [[66, 392], [66, 74], [84, 64], [84, 392]], "#94667a"); poly(g, [[494, 72], [514, 86], [514, 392], [494, 392]], "#4a3350");
  for (let y = 0; y < 5; y++) for (let x = 0; x < 9; x++) if (noise(y * 9 + x) > 0.45) box(g, 96 + x * 44 + (y % 2) * 20, 58 + y * 14, 30, 6, noise(x + y * 5) > 0.5 ? "#87596d" : "#583b50");
  // Three round-topped windows, lit from inside
  for (const x of [176, 290, 404]) {
    g.beginPath(); g.moveTo(x - 38, 96); g.arc(x, 78, 38, PI, 0); g.lineTo(x + 38, 96); g.closePath(); g.fillStyle = lit([64, 66, 92], [255, 214, 122]); g.fill(); g.strokeStyle = "#e0b36a"; g.lineWidth = 6; g.stroke();
    for (const d of [-13, 13]) path(g, [[x + d, 46], [x + d, 94]], "#a8743e", 4); disc(g, x, 66, 9, 9, "#c5574e", "#2b3a72", 4);
  }
  // The name, bulb by bulb. Asleep only a few still glow; powered up they come on along the row
  box(g, 32, 98, 516, 108, "#241a34", "#e0b36a", 7); box(g, 40, 106, 500, 8, "#3a2a4c");
  let X = 50;
  [..."MICHILLION"].forEach((c, n) => {
    const rows = BULBS[c], on = p > 0.5 ? (sin(t * 0.22 - n * 0.55) > -0.75 ? 1 : 0.55) : n === 3 ? (t % 26 < 20 ? 0.75 : 0.2) : 0.3;
    rows.forEach((row, y) => [...row].forEach((b, x) => { if (b === "1") box(g, X + x * 10, 121 + y * 10, 10.5, 10.5, blend([132, 104, 78], [255, 236, 158], on)); }));
    X += rows[0].length * 10 + 10;
  });
  // The marquee under it: tonight's question, and a light for each of the seven
  poly(g, [[20, 206], [560, 206], [572, 222], [572, 292], [556, 306], [24, 306], [8, 292], [8, 222]], lit([34, 62, 134], [36, 88, 206]), ink, 7);
  poly(g, [[24, 212], [556, 212], [564, 222], [16, 222]], lit([72, 106, 176], [110, 160, 250]));
  MARK.forEach((row, y) => [...row].forEach((b, x) => { if (b === "1") box(g, 44 + x * 9, 228 + y * 9, 9.5, 9.5, lit([206, 176, 96], [255, 224, 104])); }));
  for (const [y, w] of [[232, 250], [254, 196]]) { box(g, 112, y, w, 11, lit([170, 184, 212], [255, 255, 255])); for (let i = 1; i < 6; i++) box(g, 112 + i * 40 + (y % 3) * 6, y, 9, 11, lit([34, 62, 134], [36, 88, 206])); }
  for (let i = 0; i < 7; i++) box(g, 396 + i * 22, 234, 15, 15, p > 0.4 && i <= floor(t / 7) % 8 - 1 ? "#ffe27a" : i ? "#5f7fc4" : "#e6ecf8", "#16244e", 3);
  path(g, [[398, 270], [540, 270]], "#16244e", 9); path(g, [[398, 270], [398 + 142 * (p > 0.4 ? (t % 49) / 49 : 0.2), 270]], lit([196, 166, 92], [255, 214, 90]), 7);
  for (let i = 0; i < 26; i++) { const on = p > 0.4 ? (floor(t / 2) + i) % 3 > 0 : noise(i + 3) > 0.72; box(g, 22 + i * 20.8, 290, 10, 10, on ? "#fff3c0" : "#7a6b62"); }
  // The way in: doors, a poster on either side, two pillars, one of them snapped
  box(g, 88, 306, 404, 86, "#3a2234"); const glow = lit([92, 74, 84], [255, 200, 112]);
  for (const x of [226, 292]) { box(g, x, 314, 58, 78, "#7a4636", ink, 5); box(g, x + 9, 322, 40, 46, glow); path(g, [[x + 29, 322], [x + 29, 368]], "#7a4636", 5); disc(g, x + (x < 260 ? 48 : 10), 378, 4, 4, "#ffe08c"); }
  for (const [x, c, d] of [[132, "#2f8f86", "#d8f0c0"], [388, "#b8434e", "#ffd9a0"]]) { box(g, x, 318, 56, 62, c, "#e0b36a", 5); poly(g, [[x + 10, 368], [x + 28, 336], [x + 46, 368]], d); disc(g, x + 41, 332, 5, 5, d); }
  box(g, 94, 306, 24, 88, "#d8c6b8", ink, 5); box(g, 98, 310, 7, 80, "#f6ebdc"); poly(g, [[462, 394], [462, 346], [470, 336], [478, 344], [488, 330], [488, 394]], "#c2ad9f", ink, 5); poly(g, [[460, 306], [490, 306], [488, 320], [478, 314], [466, 322]], "#c2ad9f", ink, 4);
  g.restore();
  coral(g, 92, 74, 40, CORAL[0]); coral(g, 508, 98, 36, CORAL[1], 4); weed(g, 552, 300, 56, t, GREEN, 4);
  poly(g, [[-6, 408], [50, 388], [120, 396], [200, 390], [290, 402], [380, 398], [470, 402], [540, 392], [592, 412], [500, 420], [400, 415], [300, 422], [180, 416], [80, 420]], "#7d7a62");
  path(g, [[0, 405], [50, 391], [120, 399], [200, 393], [290, 405], [380, 401], [470, 405], [540, 395], [586, 409]], "#c4b98c", 6);
  weed(g, 24, 412, 86, t, GREEN, 6); coral(g, 66, 404, 36, CORAL[2]); coral(g, 536, 410, 42, CORAL[0], 5);
}

// w, h: the art's size; at: where on the screen it sits; from: where its hologram shines from; lamps: what glows
export const ART = {
  "this-pond": { w: 420, h: 420, wide: 208, draw: bubble, from: [210, 26], body: [44, 16, 332, 384], lamps: [[210, 178, 210, [60, 104, 108]]] },
  caleb: { w: 600, h: 340, wide: 318, draw: car, from: [330, 40], body: [14, 40, 572, 280], lamps: [[50, 208, 120, [255, 244, 190]], [330, 130, 150, [255, 206, 128]], [578, 208, 60, [255, 90, 80]]] },
  michillion: { w: 584, h: 416, wide: 304, draw: theater, from: [290, 24], body: [14, 24, 556, 372], lamps: [[290, 160, 270, [255, 206, 104]], [290, 256, 200, [70, 130, 255]]] },
  thermistordaq: { w: 520, h: 372, wide: 268, draw: board, from: [262, 44], body: [44, 40, 420, 310], lamps: [[262, 190, 260, [120, 255, 214]]] },
};
export { SENSORS, poly, disc, box, path, blend };
