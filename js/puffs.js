// Somebody made of cloud, a heap for each part of them: for the ones that go by (js/sky-events.js), and the one
// you can rub into shape (js/sky-play.js)
import { sheet } from "./heights.js";
import { mix, hs } from "./flora.js?v=1254";

const { sin, cos, abs, max, min, PI, ceil, round, hypot } = Math, TAU = PI * 2;

// Somebody, as a cloud: a heap for each part of them, back to front, lit like the rest of the clouds.
// [across, down, how big] in heights of the whole thing, then the eyes and a smile
export const SHAPES = {
  WOOPER: { wide: 1.7, heaps: [[-0.7, -0.3, 0.055], [-0.62, -0.25, 0.06], [-0.74, -0.13, 0.055], [-0.65, -0.13, 0.06], [-0.69, 0.04, 0.055], [-0.61, -0.01, 0.06], [-0.54, -0.13, 0.07], [-0.45, -0.12, 0.08], [0.7, -0.3, 0.055], [0.62, -0.25, 0.06], [0.74, -0.13, 0.055], [0.65, -0.13, 0.06], [0.69, 0.04, 0.055], [0.61, -0.01, 0.06], [0.54, -0.13, 0.07], [0.45, -0.12, 0.08], [0.5, 0.22, 0.07], [0.45, 0.3, 0.085], [0.36, 0.36, 0.095], [0.25, 0.37, 0.1], [-0.13, 0.46, 0.075], [0.11, 0.46, 0.075], [-0.01, 0.31, 0.19], [-0.22, -0.1, 0.215], [0.22, -0.1, 0.215], [0, -0.12, 0.27]], eyes: [[-0.21, -0.13], [0.21, -0.13]], smile: [0, -0.09, 0.1] },
  WAILMER: { wide: 1.9, heaps: [[0.52, 0.02, 0.13], [0.68, -0.1, 0.11], [0.8, -0.24, 0.12], [0.62, -0.28, 0.1], [-0.12, -0.42, 0.06], [-0.24, -0.46, 0.055], [0, -0.46, 0.055], [-0.3, 0.38, 0.1], [0.18, 0.4, 0.1], [0.24, 0.06, 0.32], [-0.36, 0.07, 0.3], [-0.06, 0.04, 0.38]], eyes: [[-0.46, 0], [-0.02, 0]], smile: [-0.24, 0.02, 0.13] },
};

// The same out of any heaps, as they are just then (js/sky-play.js). foot: how low the cloud goes, flat along the bottom
export function puffed(sky, tall, { wide, heaps, eyes = [], smile, foot = 9, pal = sky.pal }) {
  const [cw, ch] = sky.cell, asp = ch / 2 / cw, cols = ceil(tall * wide * asp), rows = 2 * ceil(tall * 0.56), S = sheet(cols, rows, cw, ch), own = new Int8Array(cols * rows).fill(-1), near = 1.5 / tall;
  const lumps = heaps.map(([a, b, r, full = r], i) => Array.from({ length: full > 0.15 ? 13 : 7 }, (_, k) => { const q = (k + hs(k, i)) / (full > 0.15 ? 13 : 7) * TAU; return [a + cos(q) * r * 0.86, b + sin(q) * r * 0.86, r * (0.2 + 0.16 * hs(i, k))]; }));
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const p = (x - cols / 2) / asp / tall, q = (y - rows / 2) / tall; if (q < foot) for (let i = heaps.length; i--;) { const [a, b, r] = heaps[i]; if (hypot(p - a, q - b) > r * 1.3) continue; if (hypot(p - a, q - b) < r * 0.94 || lumps[i].some(([c, d, e]) => hypot(p - c, q - d) < e)) { own[y * cols + x] = i; break; } } }
  const at = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows ? -1 : own[y * cols + x]);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const i = at(x, y); if (i < 0) continue; const p = (x - cols / 2) / asp / tall, q = (y - rows / 2) / tall, [a, b, r] = heaps[i], k = max(0, min(3, round(4.0 - hypot((p - a) / r * 0.9 + 0.36, (q - b) / r + 0.5) * 1.62)));
    const eye = eyes.some(([c, d]) => hypot(p - c, (q - d) * 0.8) < 0.042), grin = smile && q > smile[1] && abs(hypot(p - smile[0], q - smile[1]) - smile[2]) < near && abs(p - smile[0]) < smile[2] * 0.86, l = at(x - 1, y), up = at(x, y - 1), edge = l < 0 || up < 0 || at(x + 1, y) < 0 || at(x, y + 1) < 0, w = eye || grin ? mix(pal[0], sky.ink, 0.62) : (l >= 0 && l !== i) || (up >= 0 && up !== i) ? pal[max(0, k - 1)] : pal[k];
    S.set(x, y, w, eye || grin || !edge ? " " : l < 0 ? "(" : up < 0 ? "~" : at(x + 1, y) < 0 ? ")" : "_", mix(w, sky.ink, 0.45));
  }
  return S.paint();
}
