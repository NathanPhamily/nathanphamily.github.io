// What's behind the river: the sky the other scenes have, the wooded hills along the Huron, and Burton Tower far
// off over the trees. Painted with the same sky and trees as up in the clouds (js/cloudtop.js)
import { hs, vn, mix } from "./flora.js?v=1256";
import { LIGHT, crowns, tower } from "./burton.js";
import { AIR, sky, leaves } from "./cloudtop.js";

const { sin, exp, round, max, ceil } = Math;
const bump = (u, a, w, h) => h * exp(-(((u - a) / w) ** 2));
// The hills, far to near: how high each stands along it (a share of the height down), how big its trees are and how
// far off it is
const HILLS = [
  [(u) => 0.402 - bump(u, 0.2, 0.2, 0.05) - bump(u, 0.74, 0.17, 0.062) - bump(u, 1.1, 0.14, 0.04) + 0.004 * sin(u * 31), 0.014, 0.52],
  [(u) => 0.437 - bump(u, -0.02, 0.18, 0.066) - bump(u, 0.43, 0.13, 0.034) - bump(u, 0.98, 0.17, 0.064) + 0.005 * sin(u * 23 + 1), 0.02, 0.3],
];
// Gives back a colour for every cell down to the meadow, and whether it's sky. (In steps, as in js/vale.js)
export function* huron({ cols, rows, low, X, U, air, hour, dull }) {
  const W = new Array(cols * low), open = new Uint8Array(cols * low).fill(1), R = LIGHT[hour], span = U(cols) - U(0), haze = AIR[hour].haze;
  sky({ cols, rows: round(rows * 0.56), W }, { hour, air, U, dull }); W.length = cols * low;
  yield;
  const put = (x, y, c) => { x = round(x); y = round(y); if (x < 0 || y < 0 || x >= cols || y >= low) return; W[y * cols + x] = c; open[y * cols + x] = 0; };
  const crown = crowns(put, cols, low), tone = (set, away) => set.map((c) => dull(mix(c, haze, away)));
  const late = hour === "night" || hour === "evening";
  // (its clock, too far off to read)
  const clock = ([cx, cy]) => { for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.hypot(x, y); if (d < 4.3) put(cx + x, round(cy) + y, d > 3.2 ? dull(R.stone[0]) : (!x && y < 1 && y > -3) || (!y && x > 0 && x < 3) ? [52, 44, 58] : late ? [255, 240, 184] : dull([255, 246, 218])); } };
  for (const [k, [at, size, away]] of HILLS.entries()) {
    const r = max(2.6, size * rows), trees = leaves(hour, air, away, haze, dull), mild = air.lying ? away : 0, kinds = (s) => (mild ? trees(s).map((c) => mix(c, dull(haze), mild)) : trees(s)), under = kinds(1), n = ceil((span * 1.2 * cols) / span / (r * 1.45));
    if (k) clock(tower(put, { cx: round(X(0.655)), b: round(at(0.655) * rows + 4), tall: round(rows * 0.185), hw: max(5, round(rows * 0.0165)) }, { stone: tone(R.stone, 0.2), roof: tone(R.slate, 0.2), glass: R.pane && dull(mix(R.pane, haze, 0.2)), win: R.win, dark: late }).at);
    for (let x = 0; x < cols; x++) for (let y = ceil(at(U(x)) * rows); y < low; y++) put(x, y, under[1]);
    yield;
    // (planted by where they are in the valley, so they're the same trees whatever the window's size)
    const step = (r * 1.45) / (cols / span), first = Math.floor((U(0) - 0.05) / step);
    for (let row = 0; row < 7; row++) { for (let i = first; i <= first + n; i++) { const u = (i + (hs(i, row + k * 9) - 0.5) * 0.8) * step, s = i + row * 40 + k * 300; crown(X(u), at(u) * rows + row * r * 1.05, r * (0.75 + 0.5 * hs(i, row + 4)), kinds(s), s); } yield; }
  }
  return [W, open];
}
