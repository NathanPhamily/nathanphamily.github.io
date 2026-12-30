// The things that turn up in the valley's moves: clouds, leaves, hearts, a bell. Each is a little
// painting, put in among the Pokémon and read into the same characters as they are (js/ascii.js).
// Painted 100 across; h is how tall
const { PI, sin, cos, min } = Math, TAU = PI * 2, INK = "#1b2637";
// (how heavy the painting's own outlines are: only enough to part one petal from the next)
const pen = 0.55;

const poly = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
const fill = (g, c, line = 5) => { if (line) { g.lineWidth = line * pen; g.strokeStyle = INK; g.stroke(); } g.fillStyle = c; g.fill(); };
const dot = (g, x, y, r, c, line = 0, ry = r, q = 0) => { g.beginPath(); g.ellipse(x, y, r, ry, q, 0, TAU); fill(g, c, line); };
// (several rounds as one shape: every outline first, then every fill)
const lumps = (g, list, c, line = 6, ink = INK) => { for (const [x, y, r] of list) dot(g, x, y, r + line * pen / 2, ink); for (const [x, y, r] of list) dot(g, x, y, r, c); };
// (shadow, only where there's paint already)
const shade = (g, list, c) => { g.save(); g.globalCompositeOperation = "source-atop"; g.globalAlpha = 0.75; for (const [x, y, r] of list) dot(g, x, y, r, c); g.restore(); };
const petals = (g, x, y, n, far, rx, ry, c, line = 4) => { for (const pass of [1, 0]) for (let i = 0; i < n; i++) { const q = i / n * TAU - PI / 2; if (pass) dot(g, x + cos(q) * far, y + sin(q) * far, rx, INK, line, ry, q); else dot(g, x + cos(q) * far, y + sin(q) * far, rx, c, 0, ry, q); } };
const spikes = (g, x, y, n, R, r, turn = -PI / 2) => poly(g, Array.from({ length: n * 2 }, (_, i) => { const q = turn + i / n * PI, k = i % 2 ? r : R * (n > 6 && i % 4 ? 0.74 : 1); return [x + cos(q) * k, y + sin(q) * k]; }));
const heart = (g, x, y, s) => { g.beginPath(); g.moveTo(x, y + s * 0.82); g.bezierCurveTo(x - s * 1.5, y - s * 0.1, x - s * 0.85, y - s * 1.1, x, y - s * 0.38); g.bezierCurveTo(x + s * 0.85, y - s * 1.1, x + s * 1.5, y - s * 0.1, x, y + s * 0.82); g.closePath(); };
const blade = (g, x0, y0, x1, y1, w, c, line = 4) => { const dx = x1 - x0, dy = y1 - y0, mx = (x0 + x1) / 2, my = (y0 + y1) / 2; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx - dy * w, my + dx * w, x1, y1); g.quadraticCurveTo(mx + dy * w, my - dx * w, x0, y0); fill(g, c, line); };
const stroke = (g, pts, c, w) => { for (const [col, W] of [[INK, w + 5 * pen], [c, w]]) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineWidth = W; g.strokeStyle = col; g.stroke(); } };

const PROPS = {
  line: { h: 780, p(g, c) { g.beginPath(); g.moveTo(50, 780); g.quadraticCurveTo(20, 380, 70, 0); g.strokeStyle = c; g.lineWidth = 11; g.stroke(); } },
  float: { h: 104, p(g, c) { g.beginPath(); g.ellipse(50, 56, 42, 42, 0, 0, TAU); fill(g, "#fbfbf4", 9); g.beginPath(); g.arc(50, 56, 42, PI, TAU); g.closePath(); fill(g, c, 6); g.fillStyle = "#2a3444"; g.fillRect(43, 0, 14, 18); g.fillStyle = "#ffd2cc"; g.beginPath(); g.ellipse(34, 38, 9, 6, -0.6, 0, TAU); g.fill(); } },
  cloud: { h: 60, p(g, c) { lumps(g, [[20, 40, 15], [38, 27, 20], [61, 25, 21], [81, 39, 15], [50, 42, 15]], c); shade(g, [[20, 60, 17], [50, 66, 22], [80, 60, 17]], "#a9c0d8"); dot(g, 33, 18, 8, "#ffffff"); dot(g, 58, 14, 9, "#ffffff"); } },
  // (one to stand on, edged and shaded like the sky's own)
  nimbus: { h: 54, p(g, c, c2) { lumps(g, [[14, 36, 12], [32, 26, 18], [55, 22, 20], [76, 29, 16], [89, 38, 10], [50, 38, 14]], c, 5, c2); shade(g, [[14, 53, 14], [40, 58, 20], [68, 56, 18], [90, 52, 12]], c2); } },
  heartcloud: { h: 88, p(g) { lumps(g, [[27, 27, 20], [73, 27, 20], [16, 38, 11], [84, 38, 11], [40, 38, 18], [60, 38, 18], [34, 52, 17], [66, 52, 17], [50, 58, 20], [50, 74, 9]], "#ffffff", 5); shade(g, [[8, 52, 14], [92, 52, 14], [24, 68, 15], [76, 68, 15], [38, 82, 14], [62, 82, 14], [50, 92, 14]], "#b9d0e6"); } },
  sun: { h: 100, p(g, c, c2) { spikes(g, 50, 50, 12, 47, 31); fill(g, c2); dot(g, 50, 50, 28, c, 4); dot(g, 43, 42, 11, "#fff3b8"); } },
  moon: { h: 100, p(g, c) { dot(g, 50, 50, 45, c, 5); dot(g, 34, 38, 9, "#dccb8e"); dot(g, 63, 31, 6, "#dccb8e"); dot(g, 62, 63, 12, "#dccb8e"); dot(g, 34, 68, 5, "#dccb8e"); } },
  bell: { h: 104, p(g, c) { dot(g, 50, 92, 9, "#c98a2c", 5); g.beginPath(); g.moveTo(10, 82); g.quadraticCurveTo(24, 70, 25, 46); g.bezierCurveTo(26, 10, 74, 10, 75, 46); g.quadraticCurveTo(76, 70, 90, 82); g.closePath(); fill(g, c); g.fillStyle = "#e2a93a"; g.fillRect(18, 70, 64, 8); blade(g, 36, 28, 35, 62, 0.12, "#fff6cf", 0); dot(g, 50, 12, 8, c, 5); } },
  heart: { h: 92, p(g, c) { heart(g, 50, 48, 50); fill(g, c, 7); dot(g, 30, 29, 9, "#ffe3ec", 0, 6, -0.6); } },
  note: { h: 120, p(g, c) { stroke(g, [[62, 96], [62, 14]], c, 9); poly(g, [[60, 8], [92, 26], [92, 46], [60, 30]]); fill(g, c); dot(g, 42, 98, 23, c, 6, 16, -0.3); } },
  notes: { h: 90, p(g, c) { stroke(g, [[33, 72], [33, 14]], c, 6); stroke(g, [[85, 66], [85, 8]], c, 6); poly(g, [[31, 10], [87, 4], [87, 20], [31, 26]]); fill(g, c); dot(g, 20, 74, 17, c, 5, 12, -0.3); dot(g, 72, 68, 17, c, 5, 12, -0.3); } },
  burst: { h: 100, p(g, c, c2) { spikes(g, 50, 50, 10, 48, 22); fill(g, c, 4); spikes(g, 50, 50, 8, 26, 13, 0); fill(g, c2 === c ? "#ffffff" : c2, 0); } },
  star: { h: 96, p(g, c, c2) { spikes(g, 50, 52, 5, 48, 22); fill(g, c, 6); spikes(g, 50, 52, 5, 25, 11); fill(g, c2 === c ? "#ffffff" : c2, 0); } },
  mail: { h: 68, p(g, c, c2) { g.beginPath(); g.roundRect(4, 4, 92, 60, 5); fill(g, c, 7); stroke(g, [[8, 9], [50, 40], [92, 9]], "#d9d2bd", 3); heart(g, 50, 40, 15); fill(g, c2, 3); } },
  leaf: { h: 62, p(g, c, c2) { blade(g, 4, 48, 97, 10, 0.55, c, 6); stroke(g, [[4, 48], [80, 17]], c2, 1); } },
  feather: { h: 46, p(g, c, c2) { blade(g, 14, 34, 97, 8, 0.4, c, 6); for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(38 + i * 13, 26 - i * 4); g.lineTo(34 + i * 13, 38 - i * 5); g.lineWidth = 2.5; g.strokeStyle = "rgba(40,50,60,.45)"; g.stroke(); } stroke(g, [[3, 38], [84, 12]], c2, 2); } },
  blossom: { h: 100, p(g, c, c2) { petals(g, 50, 50, 5, 25, 21, 19, c, 7); dot(g, 50, 50, 14, c2, 5); } },
  bloom: { h: 82, p(g, c, c2) { blade(g, 50, 70, 6, 74, 0.35, "#6fcf6a"); blade(g, 50, 70, 94, 74, 0.35, "#6fcf6a"); petals(g, 50, 42, 8, 24, 17, 11, "#ff7da6", 5); petals(g, 50, 42, 6, 15, 12, 9, c, 3); dot(g, 50, 42, 10, c2, 4); } },
  flower: { h: 150, p(g, c) { stroke(g, [[50, 60], [48, 146]], "#5fb84f", 6); blade(g, 48, 128, 12, 100, 0.35, "#7fd86a"); blade(g, 48, 134, 88, 108, 0.35, "#7fd86a"); petals(g, 50, 42, 5, 27, 17, 13, c, 6); dot(g, 50, 42, 13, "#ffd95e", 4); } },
  bud: { h: 150, p(g) { stroke(g, [[50, 80], [50, 146]], "#5fb84f", 9); blade(g, 50, 96, 50, 6, 0.5, "#ff9fc0", 7); blade(g, 50, 102, 22, 52, 0.4, "#7fd86a", 5); blade(g, 50, 102, 78, 52, 0.4, "#7fd86a", 5); } },
  sprout: { h: 74, p(g, c, c2) { stroke(g, [[50, 72], [50, 40]], c, 7); blade(g, 50, 46, 5, 12, 0.5, c, 6); blade(g, 50, 46, 95, 12, 0.5, c2, 6); } },
  seed: { h: 100, p(g, c) { blade(g, 50, 4, 50, 97, 0.62, c, 9); dot(g, 41, 45, 8, "#f3d3a2"); } },
  berry: { h: 104, p(g, c, c2) { dot(g, 50, 62, 38, c, 7); dot(g, 36, 48, 9, "#cfe0ff"); for (const x of [18, 50, 82]) blade(g, 50, 30, x, 4, 0.35, c2, 5); } },
  half: { h: 104, p(g, c, c2) { g.save(); g.beginPath(); g.moveTo(0, 0); g.lineTo(62, 0); g.lineTo(52, 30); g.lineTo(64, 48); g.lineTo(50, 66); g.lineTo(62, 84); g.lineTo(54, 104); g.lineTo(0, 104); g.clip(); dot(g, 50, 62, 38, c, 7); dot(g, 50, 62, 26, "#d9e6ff"); g.restore(); blade(g, 46, 30, 16, 6, 0.35, c2, 5); } },
  crown: { h: 38, p(g, c, c2) { g.beginPath(); g.ellipse(50, 20, 43, 9, 0, 0, TAU); g.lineWidth = 13; g.strokeStyle = INK; g.stroke(); g.lineWidth = 8; g.strokeStyle = c; g.stroke(); [[12, 22, 9], [31, 27, 10], [50, 29, 11], [69, 27, 10], [88, 22, 9]].forEach(([x, y, r], i) => { petals(g, x, y, 5, r * 0.55, r * 0.5, r * 0.45, i % 2 ? "#fff3cf" : c2, 3); dot(g, x, y, r * 0.35, "#ffc93f"); }); } },
  tuft: { h: 78, p(g, c, c2) { for (let i = 0; i < 15; i++) { const k = i / 14, j = (i * 7) % 15 / 14; blade(g, 12 + j * 76, 80, 2 + j * 96, 6 + ((i * 5) % 7) * 6 + (j - 0.5) ** 2 * 50, 0.16, i % 3 ? c : c2, 4); } } },
  puff: { h: 72, p(g, c) { lumps(g, [[24, 42, 18], [50, 28, 23], [76, 42, 18], [50, 47, 20]], c, 7); dot(g, 42, 22, 8, "#ffffff"); } },
  ink: { h: 76, p(g, c, c2) { for (const [x, y, r] of [[24, 46, 20], [46, 30, 25], [74, 40, 22], [54, 52, 22]]) dot(g, x, y, r, c); for (const [x, y, r] of [[40, 24, 14], [70, 34, 12], [22, 42, 10]]) dot(g, x, y, r, c2); } },
  bubble: { h: 100, p(g, c) { g.globalAlpha = 0.34; dot(g, 50, 50, 45, c); g.globalAlpha = 1; for (const [w, col] of [[9, INK], [5, c]]) { g.beginPath(); g.arc(50, 50, 44, 0, TAU); g.lineWidth = w; g.strokeStyle = col; g.stroke(); } dot(g, 33, 30, 11, "#ffffff", 0, 6, -0.7); g.beginPath(); g.arc(50, 50, 33, 0.3, 1.1); g.lineWidth = 4; g.strokeStyle = "#ffffff"; g.stroke(); }, thin: 1 },
  orb: { h: 100, p(g, c, c2) { spikes(g, 50, 50, 9, 48, 33); fill(g, c, 4); dot(g, 50, 50, 29, c2); dot(g, 50, 50, 17, "#ffffff"); } },
  pane: { h: 120, p(g, c) { poly(g, [[8, 14], [92, 4], [92, 116], [8, 106]]); g.lineWidth = 11; g.strokeStyle = INK; g.stroke(); g.globalAlpha = 0.5; g.fillStyle = c; g.fill(); g.globalAlpha = 1; g.lineWidth = 6; g.strokeStyle = c; g.stroke(); poly(g, [[22, 62], [58, 14], [74, 12], [22, 84]]); g.fillStyle = "rgba(255,255,255,.75)"; g.fill(); poly(g, [[52, 98], [84, 54], [84, 66], [62, 98]]); g.fill(); }, thin: 1 },
  jawtop: { h: 44, p(g, c) { for (let i = 0; i < 5; i++) { poly(g, [[8 + i * 17, 18], [24 + i * 17, 18], [16 + i * 17, i === 0 || i === 4 ? 43 : 36]]); fill(g, "#ffffff", 4); } g.beginPath(); g.moveTo(3, 24); g.quadraticCurveTo(4, 3, 22, 3); g.lineTo(78, 3); g.quadraticCurveTo(96, 3, 97, 24); g.closePath(); fill(g, c); } },
  jawlow: { h: 44, p(g, c) { g.save(); g.translate(0, 44); g.scale(1, -1); PROPS.jawtop.p(g, c); g.restore(); } },
  sword: { h: 250, p(g, c) { poly(g, [[50, 4], [74, 44], [74, 178], [26, 178], [26, 44]]); fill(g, c, 9); poly(g, [[50, 4], [74, 44], [74, 178], [50, 178]]); g.fillStyle = "rgba(60,110,90,.35)"; g.fill(); g.beginPath(); g.rect(4, 178, 92, 17); fill(g, "#ffd95e", 8); g.beginPath(); g.rect(39, 197, 22, 36); fill(g, "#a8794c", 8); dot(g, 50, 239, 9, "#ffd95e", 6); } },
  ice: { h: 86, p(g, c) { for (const [x, w, y, q] of [[20, 13, 40, -5], [80, 14, 32, 6], [38, 14, 16, -3], [62, 15, 22, 3], [50, 18, 3, 0]]) { poly(g, [[x + q, y], [x + w, y + 22], [x + w * 0.8, 84], [x - w * 0.8, 84], [x - w, y + 22]]); fill(g, c, 4); poly(g, [[x + q, y], [x + w, y + 22], [x + w * 0.8, 84], [x + 1, 84]]); g.fillStyle = "rgba(60,140,210,.42)"; g.fill(); blade(g, x - w * 0.45, y + 26, x - w * 0.4, 72, 0.06, "#ffffff", 0); } } },
  // fire, licking up; a fork of lightning; a crescent cut in the air; a chip of rock; a steel spike
  glow: { h: 100, p(g, c, c2) { g.globalAlpha *= 0.55; spikes(g, 50, 50, 12, 50, 27); fill(g, c, 0); spikes(g, 50, 50, 12, 38, 23, 0.1); fill(g, c, 0); dot(g, 50, 50, 26, c2); g.globalAlpha = 1; } },
  rift: { h: 230, p(g, c, c2) { const lens = (k, col) => { g.beginPath(); g.moveTo(50, 115 - 113 * k); g.bezierCurveTo(50 + 62 * k, 115 - 46 * k, 50 + 62 * k, 115 + 46 * k, 50, 115 + 113 * k); g.bezierCurveTo(50 - 62 * k, 115 + 46 * k, 50 - 62 * k, 115 - 46 * k, 50, 115 - 113 * k); g.closePath(); g.fillStyle = col; g.fill(); }; lens(1, c2); lens(0.88, c); lens(0.74, "#3c1d78"); lens(0.6, "#1b0f38"); lens(0.42, "#0b0618"); for (const [x, y, r] of [[44, 78, 3], [58, 104, 4], [46, 138, 3.4], [56, 158, 2.6]]) { spikes(g, x, y, 4, r * 2, r * 0.6); fill(g, "#e9d6ff", 0); } } },
  flame: { h: 128, p(g, c, c2) { const f = (k, col, line) => { g.save(); g.translate(50, 122); g.scale(k, k); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-58, -8, -44, -58, -20, -76); g.quadraticCurveTo(-20, -56, -8, -52); g.bezierCurveTo(-14, -84, 6, -104, 12, -118); g.bezierCurveTo(14, -88, 48, -64, 40, -28); g.quadraticCurveTo(34, -4, 0, 0); g.closePath(); fill(g, col, line); g.restore(); }; f(1, c, 5); f(0.66, c2, 0); f(0.34, "#fff6cf", 0); } },
  bolt: { h: 150, p(g, c) { poly(g, [[62, 2], [16, 82], [46, 80], [28, 148], [86, 58], [54, 60], [84, 4]]); fill(g, c, 8); poly(g, [[62, 14], [32, 72], [56, 70], [44, 112], [68, 68], [46, 68], [70, 14]]); fill(g, "#fffbe0", 0); } },
  crescent: { h: 200, p(g, c, c2) { g.beginPath(); g.moveTo(14, 4); g.bezierCurveTo(112, 40, 112, 160, 14, 196); g.bezierCurveTo(66, 150, 66, 50, 14, 4); g.closePath(); fill(g, c, 6); g.beginPath(); g.moveTo(30, 24); g.bezierCurveTo(98, 60, 98, 140, 30, 176); g.bezierCurveTo(76, 140, 76, 60, 30, 24); g.closePath(); fill(g, c2, 0); } },
  shard: { h: 84, p(g, c, c2) { poly(g, [[14, 30], [48, 4], [92, 24], [80, 70], [34, 80]]); fill(g, c, 7); poly(g, [[14, 30], [48, 4], [92, 24], [52, 38]]); fill(g, c2, 0); } },
  spike: { h: 100, p(g, c, c2) { spikes(g, 50, 50, 4, 48, 13, -PI / 4); fill(g, c, 6); spikes(g, 46, 46, 4, 24, 7, -PI / 4); fill(g, c2, 0); } },
  // What's in a story
  tale0: { h: 62, p(g) { g.fillStyle = "#bfe2ff"; g.fillRect(0, 0, 100, 62); poly(g, [[4, 62], [36, 12], [66, 62]]); fill(g, "#7f92b4", 3); poly(g, [[36, 12], [46, 28], [36, 34], [27, 27]]); fill(g, "#ffffff", 0); poly(g, [[46, 62], [72, 26], [99, 62]]); fill(g, "#647aa0", 3); } },
  tale1: { h: 62, p(g) { g.fillStyle = "#58b2ec"; g.fillRect(0, 0, 100, 62); for (let y = 0; y < 3; y++) { g.beginPath(); for (let x = 0; x <= 100; x += 4) g.lineTo(x, 16 + y * 17 + sin(x * 0.19 + y * 2) * 5); g.lineWidth = 5; g.strokeStyle = "#e9f9ff"; g.stroke(); } } },
  tale2: { h: 62, p(g) { g.fillStyle = "#1c2d5c"; g.fillRect(0, 0, 100, 62); for (const [x, y, r] of [[24, 22, 13], [58, 40, 10], [80, 17, 14]]) { spikes(g, x, y, 5, r, r * 0.45); fill(g, "#ffe27a", 0); } } },
};

// A speech balloon, with a mark or one of the pictures in it
function balloon(g, say, c, c2) {
  const tale = say.startsWith("tale"), w = tale ? 100 : 70, h = tale ? 78 : 62;
  g.translate(-w / 2, -(tale ? 92 : 86) / 2);
  g.beginPath(); g.roundRect(3, 3, w - 6, h - 6, 16); g.moveTo(w * 0.36, h - 5); g.lineTo(w * 0.42, h + 14); g.lineTo(w * 0.58, h - 5); fill(g, "#fbf6e4", 5);
  g.save();
  if (tale) { g.beginPath(); g.roundRect(9, 9, w - 18, h - 18, 9); g.clip(); g.translate(9, 9); g.scale((w - 18) / 100, (h - 18) / 62); PROPS[say].p(g, c, c2); }
  else if (PROPS[say]) { const k = min((w - 26) / 100, (h - 20) / PROPS[say].h); g.translate(w / 2 - 50 * k, h / 2 - PROPS[say].h * k / 2); g.scale(k, k); PROPS[say].p(g, c, c2); }
  else { g.font = `800 ${say.length > 1 ? 40 : 52}px "JetBrains Mono", Consolas, monospace`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = c; g.fillText(say, w / 2, h / 2 + 2, w - 18); }
  g.restore();
}
// Painted about where the brush is, so many pixels wide. Gives how tall it is for its width
export function prop(g, name, wide, c, c2) {
  g.lineJoin = g.lineCap = "round";
  if (name[0] === "\"") { g.scale(wide / 70, wide / 70); balloon(g, name.slice(1), c, c2); return; }
  const P = PROPS[name]; g.scale(wide / 100, wide / 100); g.translate(-50, -P.h / 2); P.p(g, c, c2);
}
export const tallness = (name) => (name[0] === "\"" ? 1.3 : PROPS[name].h / 100);
