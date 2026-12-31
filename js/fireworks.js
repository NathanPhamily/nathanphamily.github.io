// The light show at the UT Tower on a clear night: its windows play patterns, and fireworks go up from the roof of
// the Main Building, where the university has fired them for commencement since 1994. Built the way a real show is:
// an opener, a middle with room to breathe, a finale that isn't one, a dark pause, and then everything at once.
// js/pond.js starts it and hands it the scene; it's painted a square cell at a time between the sky and the pond
import { hs } from "./flora.js?v=1255";
import { utTower, handsAt, windowAt, YEAR } from "./towers.js";

const { sin, cos, round, floor, abs, min, max, hypot, exp, PI } = Math;
// (each from white-hot down to an ember)
const INK = {
  orange: [[255, 236, 200], [255, 158, 62], [236, 112, 14], [191, 87, 0], [104, 46, 14]],
  white: [[255, 255, 255], [255, 247, 226], [226, 214, 200], [150, 138, 146], [78, 72, 92]],
  gold: [[255, 250, 220], [255, 214, 112], [238, 168, 58], [176, 108, 36], [92, 56, 30]],
};
const DIGIT = { 3: "111001011001111", 2: "111001111100111", 1: "010110010010111" };
const TEXAS = ["111", "010", "010", "010", "010", "000", "101", "101", "010", "101", "101"];

// What the Tower does and when: [from, how it's lit, what its windows play]
const TOWER = [
  [0, "off", ""], [1.1, "off", "3"], [2, "off", "2"], [2.9, "off", "1"], [3.8, "climb", "rise"], [6.2, "on", "check"], [8.4, "on", "spin"], [10.6, "on", "bars"],
  [13.2, "on", "texas"], [15.4, "on", "spark"], [17.4, "on", "bars"], [19.4, "on", "all"], [21.6, "off", ""], [24.4, "on", "all"], [25, "on", "spark"], [29, "on", "check"], [31.2, "on", "year"],
];
// The shells: [when it bursts, what kind, how far across and how high (0 to 1), its colour, its size]
const SHELLS = [
  [4.7, "peony", .3, .5, "orange", 1], [4.7, "peony", .78, .5, "orange", 1], [5.5, "chrys", .54, .92, "white", 1.15],
  [6.9, "peony", .16, .72, "white", .8], [7.7, "chrys", .84, .74, "orange", 1], [8.7, "palm", .34, .8, "gold", 1.1], [9.6, "peony", .66, .56, "orange", .85], [10.3, "chrys", .12, .44, "orange", .8],
  // (a breath, then the star on its own)
  [12.9, "star", .27, .56, "white", 1.25],
  [15, "cross", .22, .62, "white", 1], [15.8, "cross", .8, .72, "orange", 1], [16.8, "willow", .42, .92, "gold", 1.05], [18, "palm", .88, .6, "gold", .95], [18.4, "palm", .14, .66, "orange", .95],
  // (the end, by the look of it)
  [19.6, "chrys", .3, .72, "orange", 1], [19.9, "peony", .7, .8, "white", 1], [20.2, "chrys", .5, .5, "orange", 1], [20.5, "peony", .12, .6, "orange", .9], [20.7, "chrys", .88, .56, "white", .9],
  // (it isn't)
  [25.3, "peony", .2, .5, "orange", 1], [25.3, "peony", .8, .5, "orange", 1], [25.8, "chrys", .5, .86, "white", 1.2], [26.3, "cross", .1, .8, "orange", 1], [26.6, "cross", .9, .8, "orange", 1], [27, "peony", .36, .6, "white", 1], [27.3, "peony", .66, .64, "orange", 1.05],
  [27.7, "chrys", .16, .5, "gold", 1], [28, "chrys", .84, .46, "orange", 1], [28.3, "peony", .5, .72, "white", 1.1], [28.6, "chrys", .3, .84, "orange", 1.1], [28.8, "chrys", .72, .86, "orange", 1.1],
  [29.4, "willow", .2, .84, "gold", 1.2], [29.6, "willow", .8, .84, "gold", 1.2], [29.9, "willow", .5, .98, "gold", 1.45],
];
const MINES = [3.8, 6.2, 10.6, 15.4, 19.4, 24.4, 25, 25.8, 26.6, 27.4, 28.2];
const LINES = [[0.2, "start"], [12.2, "star"], [22.2, "over"], [25, "wrong"], [33, "end"]];
export const LONG = 34.5;
const RISE = 1.05, KIND = {
  peony: { n: 84, life: 1.8, drag: 2.3, fall: 3.4, tail: .1, step: 2, fat: 1 }, chrys: { n: 52, life: 2.3, drag: 2, fall: 3.6, tail: .55, step: 13 }, willow: { n: 40, life: 4.2, drag: 1.7, fall: 7, tail: 1.35, step: 24 },
  palm: { n: 10, life: 2.6, drag: 1.7, fall: 6.4, tail: .95, step: 26, fat: 1 }, cross: { n: 14, life: 2, drag: 1.5, fall: 3.2, tail: .3, step: 8, fat: 1 }, star: { n: 110, life: 2.9, drag: 2.6, fall: 1.1, tail: 0, fat: 1 },
};
// Where a five-pointed star's edge is, a tenth of the way round at a time
const POINTS = Array.from({ length: 10 }, (_, i) => { const a = -PI / 2 + i * PI / 5, r = i % 2 ? .42 : 1; return [cos(a) * r, sin(a) * r]; });
const edge = (u) => { const q = u * 10, i = floor(q) % 10, f = q - floor(q), a = POINTS[i], b = POINTS[(i + 1) % 10]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };

export function createShow(wash, { sfx, on }) {
  const canvas = document.createElement("canvas"), g = canvas.getContext("2d");
  canvas.className = "pond-wash pond-show"; canvas.setAttribute("aria-hidden", "true");
  let t = -1, last = 0, scene = null, S = null, img = null, tower = [], land = [], heard = 0, dirty = false, open = null;

  // The Tower's own cells, in the dark and lit up, and the land about it that catches the light
  function survey(o) {
    const { cols, route } = o, H = o.waterRow * 2, tall = o.narrow ? 52 : 82, mid = floor(route.tower.x), top = round(route.tower.top * 2), hands = handsAt(o.time), W = route.wash2;
    tower = []; land = [];
    for (let r = 0; r < tall; r++) for (let dx = -27; dx <= 27; dx++) {
      const x = mid + dx, y = top + r, i = y * cols + x; if (x < 0 || x >= cols || y < 0 || route.sky2[i]) continue;
      const lit = utTower(dx, r, tall, { hands, glow: 1 }); if (!lit) continue;
      // (a tree or a hall in front of it stays in front)
      if (abs(W[i * 4] - lit.c[0]) + abs(W[i * 4 + 1] - lit.c[1]) + abs(W[i * 4 + 2] - lit.c[2]) > 12) continue;
      const w = windowAt(dx, r, tall);
      tower.push({ i, r: r / tall, w, lit: w < 0 ? lit.c : [104, 44, 8], off: w < 0 ? utTower(dx, r, tall, { hands, night: 1 }).c.map((v) => v * .72) : [22, 24, 48] });
    }
    const mine = new Set(tower.map((c) => c.i));
    for (let i = top * cols; i < H * cols; i++) if (!route.sky2[i] && !mine.has(i)) land.push(i);
    // (on a phone there's little sky below the cards, so there they're in front of the far hills too)
    open = route.sky2; if (o.narrow) { open = open.slice(); for (let i = 0; i < (top + tall - 9) * cols; i++) if (!mine.has(i)) open[i] = 1; }
    // Where they may burst: clear of the words, over the hills
    const x0 = min(o.left, mid - 30), x1 = cols - 1, y0 = o.top * 2, y1 = o.narrow ? max(y0 + 16, top + tall - 16) : max(y0 + 24, top + tall * .55);
    S = { cols, rows: o.rows * 2, H, mid, dip: min(.5, (o.rows * 2 - H - 4) / H * 1.15), roof: top + tall - (o.narrow ? 9 : 16), side: o.narrow ? 12 : 17, x0, x1, y0, y1, R: max(9, min(38, (x1 - x0) * .19, (y1 - y0) * .46)) };
    if (canvas.width !== cols || canvas.height !== S.rows) { canvas.width = cols; canvas.height = S.rows; img = null; }
    img ||= g.createImageData(cols, S.rows);
    canvas.style.width = wash.style.width; canvas.style.height = wash.style.height;
  }
  // One cell of light: in the sky, or upside down and broken up in the water
  function cell(x, y, c, a = 255) {
    x = round(x); y = round(y); if (x < 0 || y < 0 || x >= S.cols || y >= S.H) return;
    const i = y * S.cols + x, D = img.data;
    if (open[i]) { const j = i * 4; if (D[j + 3] < 200 || c[0] + c[1] + c[2] > D[j] + D[j + 1] + D[j + 2]) { D[j] = c[0]; D[j + 1] = c[1]; D[j + 2] = c[2]; D[j + 3] = a; } }
    const Y = S.H + 3 + round((S.H - y) * S.dip), X = x + round(sin(Y * .8 + t * 3.2) * 1.3); if (Y % 3 === 0 || Y >= S.rows || X < 0 || X >= S.cols || !scene.wet(X, Y >> 1)) return;
    const j = (Y * S.cols + X) * 4; if (D[j + 3] < 150) { D[j] = c[0]; D[j + 1] = c[1]; D[j + 2] = c[2]; D[j + 3] = 150; }
  }
  const glow = (x, y, r, c, a) => { for (let j = -ceil2(r); j <= r; j++) for (let i = -ceil2(r); i <= r; i++) { const d = hypot(i, j) / r; if (d > 1) continue; const X = round(x + i), Y = round(y + j); if (X < 0 || Y < 0 || X >= S.cols || Y >= S.H) continue; const k = Y * S.cols + X; if (!open[k]) continue; const D = img.data, q = k * 4, v = d < .6 ? a : a * .5; if (D[q + 3] < v) { D[q] = c[0]; D[q + 1] = c[1]; D[q + 2] = c[2]; D[q + 3] = v; } } };
  const ceil2 = (v) => Math.ceil(v);
  // Where a star thrown out at (vx, vy) has got to, slowing in the air and falling
  const fly = (K, vx, vy, s) => { const e = (1 - exp(-K.drag * s)) / K.drag; return [vx * e, vy * e + K.fall * (s - e) * 1.6]; };
  const tone = (ink, u, seed) => ink[u < .1 ? 0 : u < .42 ? 1 : u < .68 ? 2 : u < .86 ? 3 : 4];

  function shell([when, kind, u, v, ink, size], n) {
    const s = t - when, K = KIND[kind], c = INK[ink], X = S.x0 + (S.x1 - S.x0) * (.08 + .84 * u), Y = S.y1 + (S.y0 - S.y1) * v + S.R * .4, R = S.R * size;
    if (s < -RISE || s > K.life) return;
    if (s < 0) {
      // (on its way up from the roof, a tail of sparks behind it)
      const from = S.mid + (u < .5 ? -1 : 1) * (S.side - n % 3 * 4);
      for (let k = 0; k < 9; k++) { const q = 1 + s / RISE - k * .022; if (q <= 0) break; const e = 1 - (1 - q) ** 2; cell(from + (X - from) * q, S.roof + (Y - S.roof) * e, INK.gold[min(4, floor(k / 2))]); }
      return;
    }
    if (s < .7) glow(X, Y, R * (s < .12 ? .9 : 1.25), c[2], s < .12 ? 96 : s < .35 ? 58 : 28);
    if (s < .09) { const b = R < 20 ? 1 : 3; for (let j = -b; j <= b; j++) for (let i = -b; i <= b; i++) if (abs(i) + abs(j) < b * 1.6) cell(X + i, Y + j, c[0]); }
    // (small ones, on a phone, are fewer and finer, or they'd fill in)
    const fine = R < 20, few = fine && K.n > 30 ? 2 : 1;
    for (let k = 0; k < K.n; k += few) {
      let ax, ay;
      if (kind === "star") [ax, ay] = edge(k / K.n);
      else {
        const inner = kind === "palm" || kind === "cross" ? 1 : k % 5 < 3 ? 1 : k % 5 < 4 ? .66 : .36, a = k * 2.39996 + n, j = .94 + .12 * hs(k, n); ax = cos(a) * inner * j; ay = sin(a) * inner * j - (kind === "palm" ? .25 : 0);
      }
      const vx = ax * R * K.drag, vy = ay * R * K.drag, life = K.life * (.82 + .18 * hs(k + 7, n)), tail = K.tail ? K.step : 1;
      if (s > life) continue;
      if (kind === "cross" && s > .72) {
        // (each star breaks into four)
        const [bx, by] = fly(K, vx, vy, .72), z = s - .72;
        for (let d = 0; d < 4; d++) for (let q = 0; q < 8; q++) { const e = z - q * .04; if (e < 0) break; const r = R * .5 * (1 - exp(-3.2 * e)), a = d * PI / 2 + PI / 4; cell(X + bx + cos(a) * r, Y + by + sin(a) * r + e * e * 3, tone(c, s / life + q * .07)); }
        continue;
      }
      for (let q = tail - 1; q >= 0; q--) {
        const z = s - (tail > 1 ? q / tail * K.tail : 0); if (z < 0) continue;
        const [x, y] = fly(K, vx, vy, z), dim = s / life + (tail > 1 ? q / tail * .62 : 0); if (dim > 1.12) continue;
        // (the last of it twinkles out)
        if (dim > .74 && hs(k * 13 + q, floor(t * 11)) < .42) continue;
        const ink2 = kind === "palm" && q < 2 ? INK.orange : c, C = tone(ink2, dim, k); cell(X + x, Y + y, C);
        // (four cells to a bright one, till it starts to go)
        if ((K.fat || !q) && !fine && dim < .62) { cell(X + x + 1, Y + y, C); cell(X + x, Y + y + 1, C); cell(X + x + 1, Y + y + 1, C); }
      }
    }
  }
  // Low ones off the roof, both sides at once
  function mine(when, n) {
    const s = t - when; if (s < 0 || s > 1.5) return;
    for (const side of [-1, 1]) for (let k = 0; k < 9; k++) {
      const a = -PI / 2 + side * .16 + (k - 4) * .085, v = S.R * (2.5 + hs(k, n) * .9), c = n % 3 === 1 ? INK.white : INK.orange;
      for (let q = 0; q < 7; q++) { const z = s - q * .028; if (z < 0) break; const e = (1 - exp(-1.7 * z)) / 1.7; if (s > .95 && hs(k + q, floor(t * 12)) < .5) continue; cell(S.mid + side * S.side + cos(a) * v * e, S.roof + sin(a) * v * e + 16 * z * z, tone(c, s / 1.5 + q * .1)); }
    }
  }
  // Whether a window's lit: down from the top, three across
  function pane(play, w, s) {
    const row = floor(w / 3), n = w % 3, b = floor(t * 8);
    if (DIGIT[play]) return row > 2 && row < 8 && DIGIT[play][(row - 3) * 3 + n] === "1";
    switch (play) {
      case "rise": return 11 - row < s * 9 && (row + b) % 4 !== 0;
      case "check": return (row + n + floor(t * 3.4)) % 2 === 0;
      case "spin": return (row + n * 2 + b) % 6 < 3;
      case "bars": return 11 - row <= 2 + 8.6 * abs(sin(t * 3.3 + n * 1.7) * cos(t * 1.9 + n));
      case "texas": return TEXAS[row]?.[n] === "1";
      case "spark": return hs(w + 3, b) > .55;
      case "year": return YEAR[row]?.[n] === "1";
      case "all": return b % 2 === 0 || s > .5;
    }
    return false;
  }
  function lights() {
    let k = 0; while (k + 1 < TOWER.length && t >= TOWER[k + 1][0]) k++;
    const [from, how, play] = TOWER[k], s = t - from, up = how === "climb" ? s / 1.1 : how === "on" ? 2 : 0, D = img.data;
    for (const c of tower) {
      const hot = up && c.r > 1 - up, q = c.i * 4, v = c.w >= 0 && pane(play, c.w, s) ? [255, 247, 222] : hot ? c.lit : c.off;
      D[q] = v[0]; D[q + 1] = v[1]; D[q + 2] = v[2]; D[q + 3] = 255;
    }
    // (every burst lights the trees and the halls a little)
    let lit = 0; for (const e of SHELLS) { const s = t - e[0]; if (s > 0 && s < .5) lit += s < .16 ? 1 : .45; }
    const a = lit > 1.4 ? 34 : lit > .8 ? 24 : lit > .2 ? 12 : 0; if (a) for (const i of land) { const q = i * 4; D[q] = 255; D[q + 1] = 170; D[q + 2] = 92; D[q + 3] = a; }
  }
  function sounds(was) {
    const over = (at) => at > was && at <= t, side = (u) => u * 1.4 - .4;
    for (const [when, kind, u, , , size] of SHELLS) {
      if (over(when - RISE)) sfx("lift", 0, side(u));
      if (over(when + .06)) { sfx("burst", size, side(u)); on("burst", size); }
      if (over(when + (kind === "cross" ? .74 : 1.5)) && (kind === "cross" || kind === "willow")) sfx("crackle", 0, side(u));
    }
    for (const m of MINES) if (over(m)) sfx("lift", 1);
    for (const m of [1.1, 2, 2.9]) if (over(m)) sfx("note", 392);
    if (over(3.8)) sfx("note", 784);
    if (over(21.6)) sfx("stopped");
    for (const [m, line] of LINES) if (over(m)) on(line);
  }
  const wipe = () => { if (!dirty) return; dirty = false; g.clearRect(0, 0, canvas.width, canvas.height); canvas.remove(); };
  return {
    get on() { return t >= 0; }, get at() { return t; },
    start() { t = 0; last = 0; heard = -1; scene = null; },
    stop() { t = -1; wipe(); },
    // (for the tests: any moment of it)
    seek(s) { t = s; heard = s; last = 0; },
    // o: the scene as it is now. The clock only runs while it's being painted, so scrolling away holds it
    paint(now, o) {
      if (t < 0 || now - last < 21) return;
      t += last ? min(.12, (now - last) / 1000) : 0; last = now;
      if (t > LONG) { this.stop(); return; }
      if (!scene || scene.route !== o.route || scene.cols !== o.cols || scene.rows !== o.rows || abs(scene.top - o.top) > 1) { scene = o; survey(o); } scene = o;
      if (!dirty) { dirty = true; (document.querySelector(".clouds") || wash).after(canvas); }
      img.data.fill(0);
      MINES.forEach(mine); SHELLS.forEach(shell); lights();
      g.putImageData(img, 0, 0);
      sounds(heard); heard = t;
    },
  };
}
