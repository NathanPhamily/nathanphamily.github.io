// The way from the sky over the pond up to Starlight Summit, and back: out of the top of the clouds, through a
// gold sunset and a purple dusk, past the northern lights, and on until the stars run into lines. One tall
// strip of sky, painted once, that goes by; and over it whatever moves: the lights, the wind and the stars
import { hs, vn, mix, clamp01 as cl } from "./flora.js?v=1253";
import { sheet, cloud } from "./heights.js";

const { sin, min, max, round, floor, ceil, hypot } = Math;
const seg = (t, a, b) => cl((t - a) / (b - a)), soft = (t) => { t = cl(t); return t * t * (3 - 2 * t); };
const TALL = 2.7; // (how many views high it is)
// From the bottom up. The first and the last are whatever the skies either end of it are
const BANDS = [[0, null], [0.1, [152, 194, 214]], [0.2, [252, 220, 150]], [0.31, [250, 164, 98]], [0.41, [222, 104, 116]], [0.51, [142, 70, 142]], [0.62, [74, 48, 128]], [0.74, [32, 32, 84]], [0.88, [14, 20, 48]], [1, null]];
const HEAPS = [[0.13, 0.12, 0.24, "gold"], [0.17, 0.95, 0.2, "gold"], [0.285, 0.02, 0.27, "rose"], [0.335, 0.9, 0.17, "rose"], [0.43, 0.16, 0.18, "dusk"], [0.475, 0.97, 0.24, "dusk"]];
const TINTS = { gold: [[214, 142, 116], [240, 178, 128], [255, 214, 152], [255, 242, 200]], rose: [[150, 76, 124], [198, 98, 128], [240, 142, 124], [255, 196, 146]], dusk: [[62, 40, 108], [92, 54, 130], [142, 78, 150], [204, 124, 166]] };
const LIGHTS = [[[104, 240, 178], 0, 0.42], [[116, 190, 250], 2.4, 0.3], [[206, 134, 236], 4.3, 0.5]];

// How far up it all is at p (0 to 1): off gently, faster and faster, and braking at the end
const TABLE = (() => { const n = 240, at = [0]; for (let i = 0; i < n; i++) { const p = (i + 0.5) / n; at.push(at[i] + (p < 0.7 ? 0.16 + (p / 0.7) ** 1.05 : 1.16 * (1 - soft(seg(p, 0.7, 0.97))))); } return at.map((v) => v / at[n]); })();
const far = (p) => { const x = cl(p) * (TABLE.length - 1), i = min(TABLE.length - 2, floor(x)); return TABLE[i] + (TABLE[i + 1] - TABLE[i]) * (x - i); };

export function createClimb() {
  const strip = document.createElement("canvas"), rush = document.createElement("canvas"), g = rush.getContext("2d");
  strip.className = "heights__strip"; rush.className = "heights__rush";
  let W = 0, H = 0, cw = 4, ch = 8, cols = 0, rows = 0, bars = [], motes = [];

  // low, high: the colours it joins up with. rest: a quiet moment between the parts
  async function build(w, h, cell, low, high, rest = () => {}) {
    const [a, b] = cell, C = ceil(w / a), V = ceil(h / b) * 2, R = round(V * TALL), S = sheet(C, R, a, b), { W: P } = S, span = V * S.asp * 1.78, slim = w / h < 1;
    const stops = BANDS.map(([at, c], i) => [at, c || (i ? high : low)]), LUT = Array.from({ length: 73 }, (_, i) => { const k = i / 72; let j = 0; while (j < stops.length - 2 && k > stops[j + 1][0]) j++; return mix(stops[j][1], stops[j + 1][1], (k - stops[j][0]) / (stops[j + 1][0] - stops[j][0])); });
    for (let y = 0; y < R; y++) {
      if (y % 90 === 89) await rest();
      const up = 1 - y / R, many = 0.02 * soft(seg(up, 0.42, 0.95));
      for (let x = 0; x < C; x++) {
        // (long flat edges to the colours, as in a real one)
        const k = up + (vn(x * 0.022 / S.asp, y * 0.055) - 0.5) * 0.05 + (vn(x * 0.09 / S.asp, y * 0.22) - 0.5) * 0.014, c = LUT[max(0, min(72, round(k * 72)))];
        const h1 = many && hs(x * 1.7, y * 3.3); P[y * C + x] = many && h1 < many ? mix(c, hs(x, 3) > 0.7 ? [190, 214, 255] : [255, 250, 232], h1 < many * 0.3 ? 0.95 : 0.5) : c;
      }
    }
    // the sun, just over the edge of the world
    const cx = C * (slim ? 0.72 : 0.77), cy = R * (1 - 0.262), r = V * (slim ? 0.07 : 0.1);
    for (let y = floor(cy - r * 4); y < cy + r * 4; y++) for (let x = max(0, floor(cx - r * 4 * S.asp)); x < min(C, cx + r * 4 * S.asp); x++) { const d = hypot((x - cx) / S.asp, y - cy) / r, i = y * C + x; if (d < 1) P[i] = [255, 250, 222]; else if (d < 1.16) P[i] = [255, 232, 160]; else if (d < 4) P[i] = mix(P[i], [255, 226, 150], ceil((1 - (d - 1) / 3) * 5) / 5 * 0.42); }
    await rest();
    for (const [i, [v, u, big, t]] of HEAPS.entries()) cloud(S, u * C, (1 - v) * R, big * span * (slim ? 0.72 : 0.62), big * V * 0.62, i * 5 + 3, TINTS[t], [90, 50, 110], 0.5);
    await rest();
    // (a pixel a cell: it's never still long enough for the marks to be read)
    strip.width = C; strip.height = R; strip.style.width = C * a + "px"; strip.style.height = (R / 2) * b + "px";
    const im = new ImageData(C, R), D = new Uint32Array(im.data.buffer); for (let i = 0; i < P.length; i++) { const c = P[i]; D[i] = (255 << 24) | (round(c[2]) << 16) | (round(c[1]) << 8) | round(c[0]); }
    strip.getContext("2d").putImageData(im, 0, 0);
    W = w; H = h; cw = a; ch = b; cols = C; rows = V; rush.width = C; rush.height = V; rush.style.width = C * a + "px"; rush.style.height = (V / 2) * b + "px";
    // a column of each of the lights, from its foot up
    bars = LIGHTS.map(([c]) => { const o = document.createElement("canvas"), q = o.getContext("2d"); o.width = 1; o.height = 14; for (let y = 0; y < 14; y++) { const k = (y + 1) / 14; q.fillStyle = `rgb(${mix([150, 112, 226], c, cl(k * 1.5)).map(round).join(" ")} / ${(k * k * 0.8).toFixed(2)})`; q.fillRect(0, y, 1, 1); } return o; });
    motes = Array.from({ length: slim ? 46 : 96 }, (_, i) => ({ x: floor(hs(i, 31) * C), y: hs(i, 32), z: 0.55 + hs(i, 33) * 0.9, c: hs(i, 34) > 0.72 ? "#bcd6ff" : hs(i, 34) > 0.5 ? "#ffeeb4" : "#ffffff" }));
  }

  // n: ticks. Everything but the strip itself, at p
  function paint(p, n) {
    g.clearRect(0, 0, cols, rows);
    // the northern lights
    const a = soft(seg(p, 0.46, 0.64)) * (1 - seg(p, 0.86, 0.98)), fall = (seg(p, 0.46, 0.95) - 0.35) * 0.5;
    if (a > 0.02) for (const [i, [, o, foot]] of LIGHTS.entries()) for (let x = 0; x < cols; x += 2) {
      const u = x / rows * 1.05, fold = 0.5 + 0.5 * sin(u * 21 + sin(u * 6 + n * 0.09) * 2.4 + o + n * 0.05), t = (0.16 + 0.3 * fold) * rows, f = (foot + fall + 0.06 * sin(u * 4.2 + n * 0.08 + o) + 0.025 * sin(u * 11 - n * 0.11 + o)) * rows;
      g.globalAlpha = a * ceil((0.25 + 0.75 * fold) * 5) / 5; g.drawImage(bars[i], x, round(f - t), 2, round(t));
    }
    // what goes past: the wind while it's light, and then the stars, pulled out longer the faster it goes
    const v = (far(p + 0.004) - far(p - 0.004)) / 0.008, night = seg(p, 0.44, 0.6), long = max(0, v - 0.5) * 0.075 * rows, k = min(seg(p, 0.05, 0.16), 1 - seg(p, 0.9, 0.99));
    if (k > 0) for (const [i, m] of motes.entries()) {
      if (night < 1 && i > motes.length * (0.24 + 0.76 * night)) break;
      const l = max(1, round(long * m.z * (night > 0.5 ? 1 : 0.6))), at = floor(((m.y + far(p) * TALL * (0.9 + m.z)) % 1.3) * rows - rows * 0.15), wide = m.z > 1.25 ? 2 : 1;
      g.fillStyle = night > 0.5 ? m.c : "#ffffff"; g.globalAlpha = k * (night > 0.5 ? 0.34 : 0.2); g.fillRect(m.x, at - l, wide, l); g.globalAlpha = k * (night > 0.5 ? 1 : 0.5); g.fillRect(m.x, at - ceil(l * 0.35), wide, ceil(l * 0.35));
    }
    g.globalAlpha = 1;
  }
  return {
    strip, rush, build, paint, get fits() { return W + "x" + H; },
    // how far down the sky below has gone, in pixels; and to put the strip on top of it
    drop: (p) => far(p) * (H * TALL), lay(p) { const y = far(p) * H * TALL; strip.style.transform = `translate3d(0,${round(y - parseFloat(strip.style.height))}px,0)`; return y; },
  };
}
