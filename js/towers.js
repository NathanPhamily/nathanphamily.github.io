// The two towers, a small square cell at a time: Burton Tower in Ann Arbor and the UT Tower in Austin.
// Each is asked for the cell dx across from its middle and r down from its top, and answers with a
// colour (null where it isn't). js/route.js stands the UT Tower on the pond's ridge, and
// js/evolve-town.js turns one into the other. Pure: no DOM
import { mix } from "./flora.js?v=1253";

const STONE = [[176, 158, 132], [214, 199, 170], [236, 224, 198], [250, 242, 222]]; // (shade to lit: Texas limestone)
const GLASS = [74, 72, 84], GOLD = [222, 172, 74], FACE = [248, 240, 218], HAND = [40, 36, 40], TILE = [178, 92, 62];
export const ORANGE = [191, 87, 0]; // (burnt orange, #bf5700)
const BLAZE = [255, 150, 54], LAMP = [255, 236, 178];

// The hands for a time of day, as directions
export const handsAt = ([hour, minute]) => [(hour + minute / 60) / 12, minute / 60].map((t) => [Math.sin(t * 2 * Math.PI), -Math.cos(t * 2 * Math.PI)]);
const onHand = (hands, x, y, long) => hands.some(([sx, sy], i) => { const along = x * sx + y * sy, across = x * sy - y * sx; return along >= -0.3 && along <= long * (i ? 1 : 0.66) && Math.abs(across) < 0.62; });

// Main Building, measured off photographs with its shaft 16 cells wide. From the top: a flat cap, the belfry
// where the carillon hangs behind four columns, the clocks, the observation deck, then a plain limestone
// shaft with three columns of windows up its middle, and the wide old building with its low tiled roof.
// `tall` is how many cells there are in all; the shaft takes up the slack.
// glow: how far its orange lights have climbed, from 0 (off) to 1. All orange with the class year in the
// windows is how the university lit it for the Class of 2028, in August 2024
export const UT = { cap: 2, cornice: 4, bells: 6, plinth: 13, clock: 19, deck: 24, shaft: 27, foot: 16, half: 8, wide: 27 };
const YEAR = ["111", "001", "111", "100", "111", "000", "111", "101", "111", "101", "111"];
export function utTower(dx, r, tall, { hands = handsAt([12, 0]), glow = 0, night = 0 } = {}) {
  if (r < 0 || r >= tall) return null;
  // (an even number of cells across, so its middle falls between two)
  const X = dx + 0.5, a = Math.abs(X), left = X < 0, foot = tall - Math.min(UT.foot, Math.max(6, tall - UT.shaft - 24));
  const lights = glow > 0 && r > tall * (1 - glow) - 1;
  let tone = left ? 1 : 2, c = null, lamp = false, year = false;
  const edge = (w) => { if (a > w - 1) tone = left ? 0 : 3; };
  if (r < UT.cap) { if (X !== 0.5 || r < 0) return null; c = [150, 150, 158]; }
  else if (r < UT.cornice) { if (a > 4) return null; tone = r === UT.cap ? 3 : tone; edge(4); }
  else if (r < UT.bells) { if (a > 5) return null; tone = r === UT.cornice ? 3 : 0; }
  else if (r < UT.plinth) {
    if (a > 5) return null;
    if (a > 4) tone = 0; else if (a < 1 || a === 2.5) { c = GLASS; lamp = true; } else tone = left ? 1 : 3;
  } else if (r < UT.deck) {
    const y = r - 19, d = Math.hypot(X, y), stage = r >= UT.clock + 1;
    if (a > (stage ? 7 : 5) && !(a === 6.5 && r > UT.clock - 2)) return null;
    if (d < 4.3) { c = d > 3.3 ? GOLD : onHand(hands, X, y, 3) ? HAND : FACE; if (c === HAND) return { c, lamp: false }; lamp = c === FACE; }
    else if (r === UT.plinth || r === UT.clock + 1) tone = 3; else edge(stage ? 7 : 5);
  } else if (r < UT.shaft) {
    if (a > 9) return null;
    tone = r === UT.deck ? 3 : r === UT.shaft - 1 ? 0 : tone;
  } else if (r < foot + 1 || (a < UT.half && r < foot + 5)) {
    if (a > UT.half) return null;
    const pitch = foot - UT.shaft >= 34 ? 3 : 2, k = r - UT.shaft - 1, row = Math.floor(k / pitch), col = X > -4 && X < -2 ? 0 : a < 1 || X === -0.5 ? 1 : X > 2 && X < 4 ? 2 : -1;
    if (col >= 0 && k >= 0 && k % pitch < pitch - 1 && r < foot - 1) { c = GLASS; year = true; lamp = YEAR[row]?.[col] === "1"; }
    else edge(UT.half);
  } else {
    // (the hipped roof, its eaves, the loggia, then the tall windows)
    const d = r - foot; if (a > Math.min(UT.wide, 14 + d * 4)) return null;
    if (d < 4) c = mix(TILE, [0, 0, 0], left ? 0.12 : d === 1 ? -0 : 0.04);
    else if (d === 4) tone = 3; else if (d === 5) tone = 0;
    else if (a % 4 === 1.5 && d % 6 < 4) { c = GLASS; lamp = !year && (Math.floor(a) + r) % 3 === 0; }
  }
  const stone = !c; c = c || STONE[tone];
  if (night) c = mix(c, [30, 32, 62], (stone ? 0.62 : 0.7) * night);
  if (lights) return { c: lamp ? LAMP : year ? [96, 40, 12] : stone ? mix(mix(BLAZE, ORANGE, 0.72 - tone * 0.2), STONE[tone], 0.08) : mix(c, ORANGE, 0.5), lamp: true };
  return { c: lamp && night && !year ? mix(c, LAMP, 0.9 * night) : c, lamp: lamp && night > 0.5 && !year };
}

// Burton Tower, as js/route.js has it: a peaked roof, open belfry, the clock, and tall slits below
export const BURTON = { half: 7 };
export function burtonTower(dx, r, tall, { hands = handsAt([12, 0]), night = 0 } = {}) {
  const a = Math.abs(dx), left = dx < 0; if (r < 0 || r >= tall || a > 7 || (r < 10 && a > r * 0.7)) return null;
  let c = left ? [161, 146, 136] : [193, 177, 155], lamp = false;
  if (r < 10) { c = left ? [148, 128, 116] : [186, 160, 136]; }
  else if (r === 10 || r === 20 || r === 33) c = [226, 208, 178];
  else if (r < 20) { if (a % 3 === 0) { c = [96, 88, 98]; lamp = true; } }
  else if (r < 33) { const y = r - 26.5, d = Math.hypot(dx, y); if (d < 5) { if (onHand(hands, dx, y, 3.6)) return { c: HAND, lamp: false }; c = [246, 206, 120]; lamp = true; } }
  else if (a === 3 && r % 8 < 4) { c = [96, 92, 104]; lamp = true; }
  if (night) c = mix(c, [30, 34, 66], (lamp ? 0 : 0.6) * night);
  return { c: lamp && night ? mix(c, [255, 206, 118], 0.85 * night) : c, lamp: lamp && night > 0.5 };
}
