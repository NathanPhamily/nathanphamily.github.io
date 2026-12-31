// The coats two Pokémon wear in Austin: each colour of the art, on its way along a ramp from dark to light.
// WOOPER's got up as Bevo, UT's longhorn: its blues turn cream white, its stripes and eyes stay as dark as they
// are, its gills go burnt orange, and it has the horns and a hat (js/hat.js)
const BEVO = [[0, 40, 30, 28], [0.25, 130, 116, 104], [0.5, 214, 202, 186], [0.72, 244, 236, 222], [1, 255, 252, 244]];
const HOOK = [[0, 60, 24, 6], [0.22, 158, 68, 0], [0.45, 204, 94, 4], [0.72, 236, 124, 30], [0.9, 250, 172, 98], [1, 255, 232, 208]];
const light = (r, g, b) => (r * 0.3 + g * 0.59 + b * 0.11) / 255, spread = (r, g, b) => Math.max(r, g, b) - Math.min(r, g, b);
function along(S, l) {
  let i = 1; while (i < S.length - 1 && S[i][0] < l) i++;
  const [a, ...p] = S[i - 1], [z, ...q] = S[i], k = Math.max(0, Math.min(1, (l - a) / (z - a)));
  return p.map((v, j) => v + (q[j] - v) * k);
}
export const hooked = (r, g, b) => (spread(r, g, b) < 24 ? [r, g, b] : along(r > g + 8 ? HOOK : BEVO, light(r, g, b))); // (the gills, pink and purple)
// And TAUROS is a longhorn: its coat burnt orange, its horns and the tufts of its tails cream
const HIDE = [[0, 34, 14, 6], [0.25, 104, 44, 6], [0.45, 172, 76, 4], [0.62, 208, 100, 14], [0.8, 240, 142, 58], [1, 255, 206, 150]];
const HORN = [[0, 30, 26, 28], [0.25, 96, 84, 78], [0.45, 190, 176, 156], [0.65, 240, 230, 210], [1, 255, 252, 244]];
export const hide = (r, g, b) => (b > r + 12 ? along(HORN, light(r, g, b) * 1.15) : r > b + 34 ? along(HIDE, light(r, g, b)) : [r, g, b]);
