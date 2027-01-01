// The still pictures the evolution scene is put together from (js/evolve-town.js), in small square cells: the two
// towers, Austin at dusk and Ann Arbor in the snow. Each is painted once, in jobs short enough to fit between two
// frames, so all that's left to do while it plays is lay them on top of each other and move what moves
import { mix } from "./flora.js?v=1256";
import { utTower, burtonTower, handsAt } from "./towers.js";

const { min, max, round, floor, sin, cos, abs, PI, hypot, ceil, sqrt } = Math;
export const cl = (v, a = 0, b = 1) => max(a, min(b, v)), at = (t, a, b) => { const v = cl((t - a) / (b - a)); return v * v * (3 - 2 * v); };
export const hs = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); };
export const pack = (c) => ((255 << 24) | (round(c[2]) << 16) | (round(c[1]) << 8) | round(c[0])) >>> 0;
export const css = (c, a = 1) => `rgba(${round(c[0])}, ${round(c[1])}, ${round(c[2])}, ${a})`;
const hands = handsAt([10, 10]);
export const board = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });

/* ---------- Something to paint cells on, and then a canvas of it ---------- */
export function sheet(w, h) {
  const d = new Uint32Array(w * h);
  const run = (x0, x1, y, c) => { if (y >= 0 && y < h && x1 >= 0 && x0 < w) d.fill(c, y * w + max(0, x0), y * w + min(w, x1 + 1)); };
  return { w, h, d, run, set: (x, y, c) => run(x, x, y, c), canvas(to = board(w, h)) { to.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(d.buffer), w, h), 0, 0); return to; } };
}
const clear = (c) => c >>> 24;
// Any shape, flat, with a lit edge towards the light and a shaded one away from it. inside(x, y) says what's in it
function solid(s, x0, x1, y0, y1, inside, [tone, lit, dim], [lx, ly], [sx, sy]) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inside(x, y)) s.set(x, y, !inside(x + lx, y + ly) ? lit : !inside(x + sx, y + sy) ? dim : tone);
}
// The sky, in flat bands whose edges roll a little
function bands(s, base, tones, edge) {
  const inks = tones.map(([, c]) => pack(c)), tops = tones.map(([k]) => k * base);
  for (let x = 0; x < s.w; x++) for (let i = 0; i < inks.length; i++) {
    const y0 = i ? round(tops[i] + edge * sin(x * 0.034 + i * 1.9) + edge * 0.6 * sin(x * 0.083 + i)) : 0, y1 = i + 1 < inks.length ? round(tops[i + 1] + edge * sin(x * 0.034 + (i + 1) * 1.9) + edge * 0.6 * sin(x * 0.083 + i + 1)) : s.h;
    for (let y = max(0, y0), p = y * s.w + x; y < min(s.h, y1); y++, p += s.w) s.d[p] = inks[i];
  }
}
// Everything below a line, down to the bottom, in tones that change at the depths given
function land(s, top, tones) {
  const inks = tones.map(([, c]) => pack(c));
  for (let x = 0; x < s.w; x++) for (let y = max(0, top(x)), t = top(x), p = y * s.w + x; y < s.h; y++, p += s.w) {
    let i = 0; while (i + 1 < tones.length && y - t >= tones[i + 1][0] + 1.6 * sin(x * 0.06 + i * 2.4)) i++;
    s.d[p] = inks[i];
  }
}

/* ---------- The towers ---------- */
// A tower as it stands (or white all over), with its foot along the bottom of the canvas
export const REACH = { mi: 9, tx: 28 };
export function tower(id, tall, how = {}) {
  const w = REACH[id], s = sheet(w * 2 + 1, tall), draw = id === "tx" ? utTower : burtonTower;
  for (let y = 0; y < tall; y++) for (let x = -w; x <= w; x++) { const c = draw(x, y, tall, { hands, ...how }); if (c) s.set(x + w, y, how.white ? 0xffffffff : pack(c.c)); }
  // (and with the snow lying on it)
  if (how.snow) { const lies = pack([240, 246, 255]), was = s.d.slice(); for (let i = 0; i < s.d.length; i++) if (clear(was[i]) && (i < s.w || !clear(was[i - s.w]))) { s.d[i] = lies; if (i + s.w < s.d.length && i % 3) s.d[i + s.w] = lies; } }
  return s.canvas();
}
// Its light on the air around it: the same shape, this many cells bigger all round
export function halo(id, tall, by, c) {
  const w = REACH[id], s = sheet((w + by) * 2 + 1, tall + by), ink = pack(c), white = id === "tx" ? utTower : burtonTower;
  for (let y = 0; y < tall; y++) {
    let far = -1; for (let x = 0; x <= w; x++) if (white(x, y, tall, { hands })) far = x;
    if (far >= 0) for (let v = -by; v <= by; v++) { const r = round(sqrt(by * by - v * v)); s.run(w + by - far - 1 - r, w + by + far + r, y + by + v, ink); }
  }
  return s.canvas();
}
// Whoever comes to see, taken down to the same cells, with a clean edge
export function shrink(img, wide, flip) {
  const c = board(wide, wide), g = c.getContext("2d", { willReadFrequently: true });
  g.imageSmoothingQuality = "high"; if (flip) { g.translate(wide, 0); g.scale(-1, 1); }
  g.drawImage(img, 14, 14, 447, 447, 0, 0, wide, wide);
  const d = g.getImageData(0, 0, wide, wide), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const on = p[i + 3] > 105; for (let q = 0; q < 3; q++) p[i + q] = min(255, round(p[i + q] / 17) * 17); p[i + 3] = on ? 255 : 0; }
  g.putImageData(d, 0, 0); return c;
}

/* ---------- Austin, at dusk ---------- */
const OAK = [[-0.95, -0.9, 0.6], [-0.4, -1.3, 0.68], [0.36, -1.34, 0.7], [0.98, -0.95, 0.62], [0, -0.92, 0.8]];
function oak(s, x0, foot, r) {
  const wood = pack([58, 42, 50]); for (let y = 0; y < r; y++) { const w = y < 2 ? 2 : 1; s.run(x0 - w, x0 + w, foot - y, wood); }
  for (let n = 0; n < r * 0.7; n++) { s.run(x0 - 2 - n, x0 - 1 - n, foot - round(r * 0.45) - round(n * 0.6), wood); s.run(x0 + 1 + n, x0 + 2 + n, foot - round(r * 0.4) - round(n * 0.7), wood); }
  const inside = (x, y) => OAK.some(([cx, cy, k]) => hypot(x - x0 - cx * r, (y - foot - cy * r) * 1.25) < k * r);
  solid(s, x0 - ceil(r * 1.7), x0 + ceil(r * 1.7), foot - ceil(r * 2.1), foot - 2, inside, [[64, 82, 58], [150, 132, 74], [42, 56, 54]].map(pack), [2, -2], [-1, 3]);
}
export function texasSky(S) {
  const s = sheet(S.W, S.H);
  bands(s, S.base, [[0, [44, 40, 92]], [0.2, [64, 48, 104]], [0.36, [96, 58, 112]], [0.5, [140, 74, 110]], [0.62, [188, 94, 100]], [0.73, [226, 122, 90]], [0.83, [248, 158, 96]]], 2);
  const star = pack([226, 214, 236]); for (let n = 0; n < 16; n++) s.set(floor(hs(n, 31) * S.W), floor(hs(n, 37) * S.base * 0.34), star);
  for (const [x, y, w] of [[S.mid - 70, 0.42, 30], [S.mid + 74, 0.3, 36], [S.mid - 100, 0.2, 22], [S.mid + 38, 0.53, 20]]) {
    const top = round(y * S.base), hot = pack([240, 140, 118]), cool = pack([176, 88, 120]);
    s.run(x - round(w * 0.2), x + round(w * 0.24), top - 1, hot); s.run(x - round(w * 0.42), x + round(w * 0.36), top, hot); s.run(x - round(w * 0.5), x + round(w * 0.5), top + 1, cool); s.run(x - round(w * 0.24), x + round(w * 0.38), top + 2, cool);
  }
  return s.canvas();
}
export function texasLand(S) {
  const s = sheet(S.W, S.H), { mid, base, W, H } = S;
  land(s, (x) => base - 12 - round(4 * sin((x - mid) * 0.036 + 2.2) + 2 * sin((x - mid) * 0.09)), [[0, [118, 68, 104]]]);
  land(s, (x) => base - 5 - round(2.4 * sin((x - mid) * 0.05 + 0.4)), [[0, [80, 60, 88]]]);
  const top = (x) => base - 1 - round(1.2 * sin((x - mid) * 0.07 + 2));
  for (const [x, r] of [[-90, 13], [96, 14], [-134, 11], [140, 11]]) oak(s, mid + x, base + 1, r);
  land(s, top, [[0, [150, 140, 76]], [2, [98, 112, 62]], [9, [76, 94, 58]], [17, [58, 74, 54]]]);
  // (the walk up to it, and bluebonnets in beds on both sides)
  const walk = pack([222, 188, 150]), kerb = pack([166, 128, 112]);
  const wide = (y) => 5 + floor((y - base) * 0.5);
  for (let y = base; y < H; y++) { s.run(mid - wide(y) - 1, mid + wide(y), y, kerb); s.run(mid - wide(y), mid + wide(y) - 1, y, walk); }
  const stem = pack([58, 82, 50]), blue = pack([70, 84, 196]), pale = pack([118, 134, 232]), tip = pack([240, 242, 255]);
  for (let row = 0; base + 6 + row * 7 < H; row++) for (let n = -20; n <= 20; n++) {
    const x = mid + n * 7 + (row % 2 ? 3 : 0), y = base + 6 + row * 7 + round(1.2 * sin(n * 1.3)); if (abs(x - mid) < wide(y) + 5) continue;
    s.set(x, y, tip); s.run(x - 1, x + 1, y + 1, pale); s.run(x - 1, x + 1, y + 2, blue); s.run(x - 1, x + 1, y + 3, blue); s.run(x, x, y + 4, stem); s.run(x - 1, x, y + 5, stem);
  }
  return s.canvas();
}

/* ---------- Ann Arbor, in the snow ---------- */
function fir(s, x0, foot, h) {
  const step = max(5, floor(h / 5)), half = (y) => { const d = y - (foot - h); if (d < 0 || y > foot - 2) return -1; return 1 + floor((d % step) * 0.8 + floor(d / step) * h * 0.052); };
  s.run(x0 - 1, x0 + 1, foot - 1, pack([66, 48, 50])); s.run(x0 - 1, x0 + 1, foot, pack([66, 48, 50]));
  solid(s, x0 - h, x0 + h, foot - h, foot - 2, (x, y) => abs(x - x0) <= half(y), [[34, 70, 86], [232, 240, 252], [22, 48, 70]].map(pack), [0, -2], [2, 0]);
}
export function michiganSky(S) {
  const s = sheet(S.W, S.H);
  bands(s, S.base, [[0, [11, 20, 50]], [0.2, [17, 32, 72]], [0.38, [26, 48, 98]], [0.55, [40, 70, 126]], [0.7, [62, 98, 156]], [0.83, [94, 132, 184]]], 2);
  const star = pack([214, 226, 250]); for (let n = 0; n < 20; n++) s.set(floor(hs(n, 31) * S.W), floor(hs(n, 37) * S.base * 0.5), star);
  const mx = S.mid + round(min(66, S.W * 0.32)), my = round(S.base * 0.3), disc = (x, y) => hypot(x - mx, y - my) < 9.4;
  solid(s, mx - 10, mx + 10, my - 10, my + 10, disc, [[250, 242, 212], [255, 252, 236], [222, 212, 190]].map(pack), [-2, -2], [2, 2]);
  for (const [x, y, w] of [[-3, -3, 3], [2, 2, 2], [-5, 3, 1]]) for (let v = 0; v < w; v++) s.run(mx + x, mx + x + w, my + y + v, pack([228, 218, 194]));
  return s.canvas();
}
export function michiganLand(S) {
  const s = sheet(S.W, S.H), { mid, base } = S;
  land(s, (x) => base - 17 - round(5 * sin((x - mid) * 0.032 + 0.6) + 2 * sin((x - mid) * 0.085)), [[0, [152, 176, 214]], [2, [104, 132, 180]]]);
  land(s, (x) => base - 8 - round(3 * sin((x - mid) * 0.042 + 2.6)), [[0, [196, 212, 238]], [2, [142, 168, 208]]]);
  // (Hill Auditorium on one side, a limestone hall on the other, the lights on and snow along the roofs)
  const hall = (x0, w, h, wall, trim, porch) => {
    const x1 = x0 + w, y0 = base - h, lit = pack([255, 206, 118]), dim = pack([70, 74, 112]), white = pack([240, 246, 255]), T = pack(trim), C = pack(wall), D = pack(mix(wall, [30, 34, 80], 0.35));
    for (let y = y0; y <= base; y++) { s.run(x0, x1, y, C); s.run(x1 - 3, x1, y, D); }
    s.run(x0 + 4, x1 - 4, y0 - 4, white); s.run(x0 + 2, x1 - 2, y0 - 3, white); s.run(x0 + 1, x1 - 1, y0 - 2, D); s.run(x0 - 1, x1 + 1, y0 - 1, white); s.run(x0 - 1, x1 + 1, y0, T);
    const px = porch ? 8 : 2; if (porch) for (let y = y0 + 5; y <= base; y++) s.run(x0 + px, x1 - px, y, y < y0 + 8 ? T : pack(mix(trim, [30, 34, 80], 0.4)));
    for (let x = x0 + px + 2, i = 0; x + 2 < x1 - px; x += 5, i++) { for (let y = y0 + (porch ? 9 : 4); y < base - (porch ? 1 : 3); y++) if (porch || y !== base - 9) s.run(x, x + 1, y, hs(i, w) > 0.2 ? lit : dim); if (porch) for (let y = y0 + 8; y <= base; y++) s.run(x + 3, x + 3, y, T); }
  };
  hall(mid + 9, 46, 21, [150, 78, 70], [232, 210, 180], true); hall(mid - 56, 47, 18, [176, 160, 158], [236, 220, 196], false);
  for (const [x, h] of [[63, 30], [84, 42], [108, 34], [-64, 34], [-86, 46], [-112, 34], [132, 44]]) fir(s, mid + x, base + 1, h);
  land(s, (x) => base - 1 - round(1.4 * sin((x - mid) * 0.06 + 1.1)), [[0, [250, 252, 255]], [3, [230, 238, 250]], [10, [206, 220, 242]], [19, [180, 198, 228]]]);
  return s.canvas();
}
