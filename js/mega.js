// The light shows for evolving and Mega Evolving, typed in characters. Both pages use them: `put`
// is the page's own (x, y, character, 0xRRGGBB), and everything here is measured in cells
export const EVOLVE = 52, MEGA = 66;
const CHANGE = 40; // (the tick when the new form takes over, hidden by the light)
const TAU = Math.PI * 2;
const ease = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };

export function rainbow(h, light) {
  const l = light ? 0.4 : 0.72, a = 0.85 * Math.min(l, 1 - l);
  const f = (n) => { const q = (n + (((h % 1) + 1) % 1) * 12) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(q - 3, 9 - q, 1)))); };
  return (f(0) << 16) | (f(8) << 8) | f(4);
}

// How white the Pokémon is, 0 to 1, and whether it's the new form that shows
export const glowAt = (n) => (n < CHANGE ? ease(n / 24) * (n < 24 ? 0.9 : 1) : 1 - ease((n - CHANGE - 2) / 10));
export const changed = (n) => n >= CHANGE;
// An evolution goes back and forth between the two shapes before it settles
export const evolvedShape = (n) => n >= CHANGE || (n > 20 && Math.floor((n - 20) / 4) % 2 === 1);

const burst = (n, cx, cy, rx, ry, put, color) => {
  const f = (n - CHANGE) / 14;
  if (f < 0 || f >= 1) return;
  // (three rings, one behind another, thinning out as they spread)
  for (let r = 0; r < 3; r++) {
    const grow = 0.8 + (1.1 - r * 0.16) * (1 - (1 - f) ** 2), count = Math.round((rx + ry) * 4);
    for (let i = 0; i < count; i++) {
      if ((i * 7 + r * 3) % 10 < f * 10) continue;
      const a = (i / count) * TAU;
      put(cx + Math.cos(a) * rx * grow, cy + Math.sin(a) * ry * grow, f < 0.35 ? "#" : f < 0.65 ? "*" : "+", color(i / count));
    }
  }
};

// Evolving: motes of light rise around it, then a ring bursts off the new form
export function evolveLight(n, cx, cy, rx, ry, put, light) {
  const white = light ? 0x1d6f86 : 0xf4ffff, blue = light ? 0x2f8f6f : 0x9fe8ff;
  if (n < CHANGE) for (let i = 0; i < 22; i++) {
    const f = (n * 0.045 + i * 0.618) % 1, a = i * 2.4;
    put(cx + Math.cos(a) * rx * (1.1 - 0.25 * f), cy + ry * (1.1 - 2.2 * f), f < 0.4 ? "." : f < 0.75 ? "+" : "*", i % 3 ? white : blue);
  }
  // Two ribbons wind up round it
  if (n > 4 && n < CHANGE + 4) for (let i = 0; i < 90; i++) {
    const f = i / 90, up = ease((n - 4) / 16);
    if (f > up) continue;
    for (const s of [0, Math.PI]) {
      const a = f * 11 - n * 0.42 + s;
      if (Math.sin(a) > -0.1) put(cx + Math.cos(a) * rx * (1.15 - 0.3 * f), cy + ry * (1.15 - 2.3 * f), i % 3 ? "=" : "*", s ? white : blue);
    }
  }
  burst(n, cx, cy, rx, ry, put, (h) => (h * 8) % 1 < 0.5 ? white : blue);
}

// While it's Mega Evolved: wisps of color stream off it, back along the way it came
export function megaAura(t, cx, cy, rx, ry, dir, put, light) {
  for (let i = 0; i < 26; i++) {
    const f = (t * (0.028 + (i % 5) * 0.004) + i * 0.618) % 1, a = i * 2.4, s = Math.sin(t * 0.2 + i) * 1.2;
    const x = cx + Math.cos(a) * rx * 0.95 - dir * f * rx * 1.3, y = cy + Math.sin(a) * ry * 0.95 - f * 4 + s;
    put(x, y, f < 0.3 ? "*" : f < 0.6 ? "~" : f < 0.85 ? "-" : ".", rainbow(i / 26 + t * 0.012, light));
    if (f < 0.6) put(x + dir, y, "~", rainbow(i / 26 + 0.06 + t * 0.012, light));
  }
}

// Mega Evolving: ribbons of light stream out of the stone, close round it, and break
export function megaLight(n, cx, cy, rx, ry, from, put, light) {
  if (from && n < 30) for (let i = 0; i < 34; i++) {
    const f = n / 18 - (i / 34) * 0.9;
    if (f < 0 || f > 1) continue;
    const side = i % 2 ? 1 : -1, wave = Math.sin(f * 9 + n * 0.35) * side * 2.4 * Math.sin(f * Math.PI);
    put(from.x + (cx - from.x) * f + wave * 1.6, from.y + (cy - from.y) * f + wave, i % 3 ? "=" : "*", rainbow(i / 34 + n * 0.02, light));
  }
  // A sphere of light closes over it from the bottom up, its bands turning
  if (n > 10 && n < CHANGE + 2) {
    const R = 1.22, X = rx * R, Y = ry * R, on = ease((n - 10) / 14);
    for (let y = -Math.floor(Y); y <= Y; y++) {
      const v = y / Y, wide = X * Math.sqrt(1 - v * v);
      if ((1 - v) / 2 > on) continue;
      for (let x = -Math.floor(wide); x <= wide; x++) {
        const u = wide < 1 ? 0 : x / wide, turn = Math.asin(u) / Math.PI + v * 0.55 + n * 0.035, q = ((turn * 3) % 1 + 1) % 1;
        const edge = wide - Math.abs(x) < 2.2;
        if (!edge && q > 0.34) continue; // (gaps between the bands, to see it inside)
        put(cx + x, cy + y, edge ? "%" : q < 0.08 || q > 0.27 ? "=" : "#", rainbow(turn + v * 0.3, light));
      }
    }
  }
  burst(n, cx, cy, rx, ry, put, (h) => rainbow(h * 2, light));
  // The mark that shows over a Mega Evolved Pokémon, for a moment
  if (from && n >= CHANGE + 4) {
    const y = Math.round(cy - ry - 4), x = Math.round(cx);
    ["  .-.  ", " / S \\ ", " \\ S / ", "  '-'  "].forEach((r, j) => [...r].forEach((c, i) => { if (c !== " ") put(x - 3 + i, y + j, c, c === "S" ? (light ? 0x222222 : 0xffffff) : rainbow(i / 7 + j / 5 + n * 0.03, light)); }));
  }
}

// A twinkle, the way a hidden item glints: rays of characters that grow and shrink, and now and then
// flare. color(i) is each step's color, from the middle out
export function twinkle(t, x, y, put, color, size = 1, quiet = false) {
  x = Math.round(x); y = Math.round(y);
  if (quiet) { put(x, y, "+", color(3)); return; }
  const beat = 0.5 + 0.5 * Math.sin(t * 0.13 + x), age = (t + x * 7) % 84, flare = age < 14 ? Math.sin((age / 14) * Math.PI) : 0, long = size * (1.7 + beat * 0.8 + flare * 2.2);
  for (let j = Math.ceil(long); j > 0; j--) {
    if (j > long + 0.4) continue;
    const c = j < long * 0.62 ? "+" : ".";
    for (const s of [-1, 1]) { put(x, y + s * j, c, color(j)); put(x + s * j * 2, y, c, color(j)); if (flare > 0.3) put(x + s * (j * 2 - 1), y, "-", color(j)); }
  }
  // (and shorter ones between them)
  if (beat > 0.45 || flare) for (const [i, j] of [[-2, -1], [2, -1], [-2, 1], [2, 1]]) { put(x + i, y + j, flare > 0.5 ? "+" : ".", color(2)); if (flare > 0.75) put(x + i * 2, y + j * 2, ".", color(4)); }
  put(x, y, "*", color(0));
}
// The Mega Stone's: every color in turn, with a few sparks round it
export function megaStone(t, x, y, put, light, dim = false) {
  const white = light ? 0x10242b : 0xffffff;
  twinkle(t, x, y, put, (i) => (dim ? (light ? 0x6d8288 : 0x5f7884) : i ? rainbow(t * 0.008 + i * 0.09, light) : white), 1.5, dim);
  if (dim) return;
  for (let i = 0; i < 4; i++) {
    const f = (t * 0.03 + i / 4) % 1, a = i * 1.9 + Math.floor(t * 0.03 + i / 4) * 2.1;
    if (f < 0.75) put(x + Math.cos(a) * (6.5 + f * 4), y + Math.sin(a) * (3.4 + f * 1.8), f < 0.3 ? "*" : f < 0.55 ? "+" : ".", rainbow(a + f, light));
  }
}
