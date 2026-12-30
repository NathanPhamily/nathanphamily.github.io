// The cave's band (js/cave.js): who plays what, the tune, and their instruments. The tune is this cave's own
import { poly, disc, box, path } from "./wreck-art.js";

const { sin, min, max, floor, PI } = Math, INK = "#131a33";
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
export const PARTS = { krookoper: "Drums", goleper: "Bass", gooper: "Chimes", roper: "Keys", wailper: "Horn", arcper: "Voice" };
export const BARS = 16, EIGHTH = 3; // (ticks to an eighth: 250 ms)
// Two bars' worth of chords each: G, Em, C, D
const CHORD = [[55, 59, 62], [52, 55, 59], [48, 52, 55], [50, 54, 57]];
const TUNE = [
  [[0, 74, 2], [2, 71, 1], [3, 74, 1], [4, 76, 3], [7, 74, 1]], [[0, 71, 3], [3, 69, 1], [4, 67, 4]],
  [[0, 71, 2], [2, 74, 2], [4, 79, 3], [7, 78, 1]], [[0, 76, 4], [5, 74, 1], [6, 71, 2]],
  [[0, 72, 2], [2, 76, 1], [3, 79, 1], [4, 76, 2], [6, 74, 2]], [[0, 72, 3], [3, 71, 1], [4, 72, 2], [6, 76, 2]],
  [[0, 74, 3], [3, 73, 1], [4, 74, 1], [5, 76, 1], [6, 78, 2]], [[0, 81, 4], [4, 78, 2], [6, 74, 2]],
];
const HORN = [[[0, 55, 3], [4, 62, 3]], [[0, 59, 6]], [[0, 52, 3], [4, 59, 3]], [[0, 55, 6]], [[0, 48, 3], [4, 55, 3]], [[0, 52, 6]], [[0, 50, 3], [4, 57, 3]], [[0, 62, 2], [2, 60, 2], [4, 57, 4]]];
// Who comes in when, by bar
const FROM = { krookoper: 0, goleper: 0, roper: 2, gooper: 2, wailper: 4, arcper: 6 };
// What one of them plays in a bar: [which eighth, how high, how many eighths]
export function bar(id, n) {
  if (n < FROM[id] || n >= BARS) return [];
  const c = CHORD[floor(n / 2) % 4], last = n === BARS - 1;
  if (id === "krookoper") return last ? [[0, 0, 1], [2, 1, 1], [3, 1, 1], [4, 1, 1], [5, 1, 1], [6, 0, 1]] : n % 4 === 3 ? [[0, 0, 1], [2, 1, 1], [4, 0, 1], [5, 1, 1], [6, 1, 1], [7, 1, 1]] : [[0, 0, 1], [2, 1, 1], [3, 0, 1], [4, 0, 1], [6, 1, 1]];
  if (id === "goleper") return [[0, c[0] - 12, 2], [3, c[0] - 12, 1], [4, c[2] - 12, 2], [6, c[0], 1], [7, c[2] - 12, 1]];
  if (id === "roper") return [[1, c[1] + 12, 1], [3, c[2] + 12, 1], [5, c[1] + 12, 1], [6, c[2] + 12, 2]];
  if (id === "gooper") return [0, 1, 2, 3, 4, 5, 6, 7].filter((i) => n > 7 || i % 2 === 0).map((i) => [i, c[[0, 1, 2, 1, 0, 2, 1, 2][i]] + 24, 1]);
  return (id === "wailper" ? HORN : TUNE)[n % 8];
}
// The same as sound (js/sound.js, `music`)
export function sound(id, n) {
  const q = 0.25;
  return bar(id, n).flatMap(([i, f, long]) => {
    const at = i * q;
    if (id === "krookoper") return f ? [[[5200, 1400], at, 0.13, { vol: 0.42, type: "bandpass" }], [190, at, 0.07, { type: "triangle", vol: 0.3, to: 120 }]] : [[130, at, 0.17, { type: "triangle", vol: 1, to: 44 }], [[9000, 7000], at + q / 2, 0.03, { vol: 0.12 }]];
    if (id === "goleper") return [[hz(f), at, long * q * 0.9, { type: "triangle", vol: 0.75 }]];
    if (id === "roper") return [[hz(f), at, 0.17, { vol: 0.13 }], [hz(f + 7), at, 0.15, { vol: 0.07 }]];
    if (id === "gooper") return [[hz(f), at, 0.42, { type: "sine", vol: 0.26 }], [hz(f + 12), at, 0.16, { type: "sine", vol: 0.1 }]];
    if (id === "wailper") return [[hz(f), at, long * q * 0.96, { type: "sawtooth", vol: 0.13 }], [hz(f), at, long * q, { type: "sine", vol: 0.32 }]];
    return [[hz(f), at, long * q * 1.05, { type: "sine", vol: 0.42 }], [hz(f) * 1.006, at, long * q, { type: "triangle", vol: 0.16 }]];
  });
}

// Their instruments, standing at x, y (its owner's feet). h: how tall its owner is; k: how far it's come out; hit: just played, 1 down to 0
const KEYS = ["#ff8a7a", "#ffd45e", "#9fe88a", "#8fd6fa", "#c99bff", "#ff9ab8"];
export const GEAR = {
  krookoper(g, x, y, h, k, hit, n) {
    for (const [s, r, c, d] of [[-1, 0.3, "#ff7468", 0], [1, 0.24, "#ffd45e", 1]]) { const X = x + s * h * 0.33, on = n % 2 === d ? hit : 0, t = h * 0.27 * k, Y = y + h * 0.1; box(g, X - h * r, Y - t, h * r * 2, t, c, INK, h * 0.035); box(g, X - h * r, Y - t * 0.45, h * r * 2, h * 0.04, "#fff1d8"); disc(g, X, Y - t, h * r, h * r * 0.36 * k, on > 0.4 ? "#ffffff" : "#ffeccc", INK, h * 0.035); }
  },
  goleper(g, x, y, h, k, hit, n) {
    for (const s of [-1, 1]) { const on = (n % 2 ? 1 : -1) === s ? hit : 0, X = x + s * h * 0.74, t = h * (0.82 + 0.1 * on) * k, w = h * 0.12, Y = y + h * 0.04; poly(g, [[X - w, Y], [X - w, Y - t * 0.8], [X, Y - t], [X + w, Y - t * 0.8], [X + w, Y]], on > 0.3 ? "#d8fff6" : "#3fbfb0", INK, h * 0.035); box(g, X - w * 0.55, Y - t * 0.76, w * 0.42, t * 0.7, "#c9fff4"); }
  },
  gooper(g, x, y, h, k, hit, n) {
    const w = h * 1.02 * k, Y = y + h * 0.05; path(g, [[x - w / 2, Y - h * 0.2], [x + w / 2, Y - h * 0.2]], INK, h * 0.05); for (const s of [-1, 1]) path(g, [[x + s * w * 0.42, Y - h * 0.2], [x + s * w * 0.5, Y + h * 0.05]], INK, h * 0.05);
    for (let i = 0; i < 6; i++) { const on = n % 6 === i ? hit : 0, t = h * (0.27 - i * 0.02); box(g, x - w / 2 + (i + 0.08) * w / 6, Y - h * 0.2 - t * 0.55 - on * h * 0.03, w / 6 * 0.84, t, on > 0.3 ? "#ffffff" : KEYS[i], INK, h * 0.026); }
  },
  roper(g, x, y, h, k, hit, n) {
    const w = h * 1.3 * k, t = h * 0.19, Y = y + h * 0.03; box(g, x - w / 2, Y, w, t, "#f4faff", INK, h * 0.035); box(g, x - w / 2, Y + t, w, t * 0.4, "#c4588e", INK, h * 0.03); const m = 9; for (let i = 0; i < m; i++) { const X = x - w / 2 + i * w / m; if ((i * 4 + n) % m === 0 && hit > 0.2) box(g, X, Y, w / m, t, KEYS[n % 6]); if (i) box(g, X - h * 0.012, Y, h * 0.024, t, INK); if (i && i % 4 !== 3) box(g, X - w / m * 0.28, Y, w / m * 0.56, t * 0.55, INK); }
  },
};
