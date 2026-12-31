// The two towers, a small square cell at a time: Burton Tower in Ann Arbor and the UT Tower in Austin.
// Each is asked for the cell dx across from its middle and r down from its top, and answers with a
// colour (null where it isn't). js/route.js stands the UT Tower on the pond's ridge, and
// js/evolve-town.js turns one into the other. Pure: no DOM
import { mix, hs } from "./flora.js?v=1254";

const STONE = [[164, 153, 136], [203, 194, 176], [231, 223, 205], [249, 244, 230]]; // (shade to lit: Texas limestone)
const GLASS = [72, 84, 104], GOLD = [226, 176, 72], BRASS = [196, 158, 92], FACE = [244, 243, 236], HAND = [40, 36, 40], TILE = [166, 84, 58], BRICK = [196, 128, 92];
export const ORANGE = [191, 87, 0]; // (burnt orange, #bf5700)
const LAMP = [255, 236, 178];
// (all lit up: the shaded edge, the stone, the lit edge, what's dark in it, the light in its windows)
const LIT = [[150, 64, 4], [206, 94, 6], [222, 106, 14], [250, 146, 52]], DIM = [104, 44, 8], WHITE = [255, 247, 222];

// The hands for a time of day, as directions
export const handsAt = ([hour, minute]) => [(hour + minute / 60) / 12, minute / 60].map((t) => [Math.sin(t * 2 * Math.PI), -Math.cos(t * 2 * Math.PI)]);
const onHand = (hands, x, y, long) => hands.some(([sx, sy], i) => { const along = x * sx + y * sy, across = x * sy - y * sx; return along >= -0.3 && along <= long * (i ? 1 : 0.66) && Math.abs(across) < 0.62; });
// (one cell thick, for the smaller clock)
const thin = (hands, x, y, long) => hands.some(([sx, sy], i) => { for (let s = 0; s <= long * (i ? 1 : 0.6); s += 0.5) if (Math.round(sx * s) === x && Math.round(sy * s) === y) return true; return false; });

// Main Building, measured off the university's own photographs with its shaft 21 cells wide (or 17, where there's
// less room). From the top: a small flat attic, the open belfry behind its four columns, a plain block, the
// stage the clocks stand on, the observation deck, then the limestone shaft with its three columns of windows and
// the gold panels between them, and the wide old building with its low tiled roof. The shaft takes up any slack.
// glow: how far its orange lights have climbed, from 0 (off) to 1. All orange with the class year in the
// windows is how the university lit it for the Class of 2028, in August 2024
export const UT = { wide: 27 };
const BIG = { half: 10, attic: 3, bells: 4, block: 12, stage: 17, deck: 22, shaft: 26, foot: 18, top: 4, neck: 5, wing: 8, clock: 4.4, col: 4, pane: 3 };
const LITTLE = { half: 8, attic: 2, bells: 3, block: 9, stage: 13, deck: 17, shaft: 20, foot: 7, top: 3, neck: 4, wing: 6, clock: 3.5, col: 3, pane: 2.6 };
export const YEAR = ["111", "001", "111", "100", "111", "000", "111", "101", "111", "101", "111"];
export function utTower(dx, r, tall, { hands = handsAt([12, 0]), glow = 0, night = 0 } = {}) {
  if (r < 0 || r >= tall) return null;
  const T = tall < 70 ? LITTLE : BIG, pane = tall < 56 ? 2.2 : T.pane, a = Math.abs(dx), foot = tall - T.foot, up = glow > 0 && r > tall * (1 - glow) - 1;
  // tone: how lit the stone is. c: anything that isn't stone. lamp: lit from inside. white: a light of its own
  let tone = 2, c = null, lamp = false, white = false;
  const face = (w) => { if (a > w) return true; tone = dx === -w ? 0 : dx < 1 - w * 0.6 ? 1 : dx === w ? 3 : 2; };
  const y = r - T.stage, d = Math.hypot(dx, y);
  if (d < T.clock) {
    // (the clock: a gold ring round a pale face, and big enough to read)
    if (d < T.clock - 1 && thin(hands, dx, y, T.clock - 1.4)) return { c: HAND, lamp: false };
    c = d < T.clock - 1 ? FACE : GOLD; lamp = white = d < T.clock - 1;
    if (up) return { c: white ? [255, 243, 206] : [255, 205, 88], lamp: true };
  } else if (r < T.attic) { if (face(T.top)) return null; if (!r) tone = 3; }
  else if (r < T.bells) { if (a > T.neck + 1) return null; tone = 3; }
  else if (r < T.block) {
    if (face(T.neck)) return null;
    const open = T === BIG ? a < 2 || a === 3 || a === 4 : a < 2 || a === 3;
    if (r === T.bells) tone = 0; else if (r === T.block - 1) tone = 3; else if (open) { c = GLASS; lamp = true; }
  } else if (r < T.stage) { if (r === T.stage - 1 && a === T.wing) tone = dx < 0 ? 1 : 3; else if (face(T.neck)) return null; }
  else if (r < T.deck) { if (face(T.wing)) return null; if (r === T.stage) tone = 3; }
  else if (r < T.shaft) {
    if (face(T.half)) return null;
    if (r === T.deck) tone = 3; else if (r === T.shaft - 1) tone = 0; else if (r === T.shaft - 2 && (!a || a === T.col + 2)) tone = 0;
  } else if (r < foot) {
    if (face(T.half)) return null;
    const k = r - T.shaft - 2, row = Math.floor(k / pane), n = Math.round((dx + T.col) / T.col), off = Math.abs(dx - (n - 1) * T.col), on = k >= 0 && n >= 0 && n < 3 && row < YEAR.length;
    if (up && on && off < 2 && YEAR[row][n] === "1") return { c: WHITE, lamp: true };
    if (!off && a <= T.col && k >= 0 && r < foot - 2) { if (k % 3 < 2) { c = GLASS; lamp = !up && hs(row, n + 3) > 0.55; } else c = BRASS; }
  } else {
    // (the hipped roof, its eaves, the frieze of terracotta, then the tall windows)
    const n = r - foot, reach = Math.min(UT.wide, T.half + 5 + n * 4); if (a > reach) return null;
    if (n < 4) c = mix(TILE, n ? [255, 214, 170] : [0, 0, 0], n === 1 ? 0.1 : dx > 0 ? 0.04 : 0.1 * !n);
    else if (n === 4) tone = 3; else if (n === 5) tone = 0;
    else if (n < 8) { if (a % 6 > 1 && a % 6 < 5) c = BRICK; else tone = 2; }
    else if (a % 6 > 1 && a % 6 < 5 && n < 16) { c = GLASS; lamp = hs(Math.floor(a / 6), dx < 0 ? 5 : 9) > 0.4; }
  }
  const stone = !c; c = c || STONE[tone];
  if (up) return { c: stone ? LIT[tone] : lamp ? mix(LAMP, LIT[3], 0.55) : c === GLASS ? DIM : c === BRASS ? LIT[0] : mix(c, ORANGE, 0.62), lamp: true };
  if (night) c = mix(c, [30, 32, 62], (stone ? 0.62 : 0.7) * night);
  return { c: lamp && night ? mix(c, LAMP, 0.9 * night) : c, lamp: lamp && night > 0.5 };
}

// Which of the shaft's lit-up windows a cell is in, counted three to a row down from the top (js/fireworks.js); -1 for none
export function windowAt(dx, r, tall) {
  const T = tall < 70 ? LITTLE : BIG, pane = tall < 56 ? 2.2 : T.pane, k = r - T.shaft - 2, row = Math.floor(k / pane), n = Math.round((dx + T.col) / T.col);
  return k < 0 || r >= tall - T.foot || row >= YEAR.length || n < 0 || n > 2 || Math.abs(dx - (n - 1) * T.col) > 1 ? -1 : row * 3 + n;
}

// Burton Tower, by its photos: a flat crown in steps, the belfry's long openings with the clock in front of them, and
// a plain limestone shaft with small windows in three files
export const BURTON = { half: 7 };
const WARM = [[146, 128, 126], [204, 184, 158], [236, 215, 180], [252, 236, 204]];
export function burtonTower(dx, r, tall, { hands = handsAt([12, 0]), night = 0 } = {}) {
  const a = Math.abs(dx), w = r < 3 ? 3 : r < 9 ? 5 : r === 9 || r === 28 ? 8 : 7; if (r < 0 || r >= tall || a > w) return null;
  const y = r - 18, d = Math.hypot(dx, y); let c = WARM[r === 0 || r === 3 || r === 9 || r === 28 ? 3 : dx > w * 0.5 ? 0 : dx > 0 ? 1 : dx < -w * 0.55 ? 3 : 2], lamp = false;
  if (d < 5) { if (onHand(hands, dx, y, 3.6)) return { c: HAND, lamp: false }; c = FACE; lamp = true; }
  else if (d < 6) c = WARM[0];
  else if (r > 10 && r < 27 && a !== 2 && a < 6 && a !== 5 || r > 4 && r < 8 && a % 3 === 0 && a < 4 || r > 32 && r < tall - 6 && a % 4 === 0 && a < 5 && (r - 33) % 7 < 3) { c = GLASS; lamp = r < 30 || hs(r, dx + 9) > 0.25; }
  if (night) c = lamp ? mix(c, d < 5 ? [255, 240, 184] : [255, 206, 118], 0.9) : mix(c, [40, 44, 84], 0.6 * night);
  return { c, lamp: lamp && night > 0.5 };
}
