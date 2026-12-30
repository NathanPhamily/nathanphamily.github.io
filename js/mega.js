// The light shows for evolving and Mega Evolving, painted in among the Pokémon and so read into the
// same characters as they are. Both pages use them. Told the way an animator would: the light rushes in,
// everything squeezes down to nothing, it holds dead still for a beat, then bursts out and settles
export const EVOLVE = 52, MEGA = 54;
const CHANGE = 40; // (the tick when an evolution's new form takes over, hidden by the light)
const SQUEEZE = 18, HOLD = 22, BURST = 26; // (and a Mega Evolution's beats)
export const WANE = 16; // (where it starts from when it's wearing off)
const TAU = Math.PI * 2;
const cl = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), ease = (v) => { v = cl(v); return v * v * (3 - 2 * v); }, out = (v) => 1 - (1 - cl(v)) ** 3;
const rnd = (i, k = 0) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

// How white the Pokémon is, 0 to 1, and whether it's the new form that shows
export const glowAt = (n) => (n < CHANGE ? ease(n / 24) * (n < 24 ? 0.9 : 1) : 1 - ease((n - CHANGE - 2) / 10));
export const changed = (n) => n >= CHANGE;
// An evolution goes back and forth between the two shapes before it settles
export const evolvedShape = (n) => n >= CHANGE || (n > 20 && Math.floor((n - 20) / 4) % 2 === 1);
// Mega Evolving: how white it is, how big, whether it has changed, and whether time's standing still
export function megaPose(n) {
  if (n < 0) return { glow: 0, size: 1, changed: false, held: false };
  const u = n - BURST, held = n >= HOLD && u < 0;
  if (u >= 0) return { glow: 1 - ease((u - 1.5) / 8), size: 1 + 0.4 * Math.exp(-u * 0.3) * Math.cos(u * 0.8), changed: true, held };
  const f = ease(n / SQUEEZE), p = ease((n - SQUEEZE) / (HOLD - SQUEEZE));
  return { glow: 0.7 * f * f + 0.3 * p, size: 1 - 0.07 * f - 0.17 * p + (held ? 0 : Math.sin(n * 5) * 0.012 * f), changed: false, held };
}
// The colours each one's light is in: the brightest first
export const LIGHT = { altaria: ["#ffffff", "#8fdcff", "#ffb4dc"], gyarados: ["#ffffff", "#ff7a62", "#62b4ff"], sharpedo: ["#ffffff", "#ffd45e", "#7fa0ff"], evolve: ["#ffffff", "#8ff0ff", "#ffe08a"] };

/* ---------- The brushes ---------- */
// A sliver of light along a line out from the middle, thick at one end
function sliver(g, x, y, a, r0, r1, w0, w1, color, alpha = 1) {
  const c = Math.cos(a), s = Math.sin(a);
  g.globalAlpha = alpha; g.fillStyle = color; g.beginPath();
  g.moveTo(x + c * r0 - s * w0, y + s * r0 + c * w0); g.lineTo(x + c * r1 - s * w1, y + s * r1 + c * w1);
  g.lineTo(x + c * r1 + s * w1, y + s * r1 - c * w1); g.lineTo(x + c * r0 + s * w0, y + s * r0 - c * w0); g.fill();
}
// A four-pointed glint, swelling and closing again over f = 0..1
export function glint(g, x, y, r, f, color) {
  const k = Math.sin(cl(f) * Math.PI), turn = (f - 0.5) * 0.5;
  if (k <= 0.05) return;
  g.save(); g.globalAlpha = 1; g.fillStyle = color; g.translate(x, y); g.rotate(turn); g.beginPath();
  for (let i = 0; i < 8; i++) { const q = i % 2 ? r * 0.17 : r * (i % 4 ? 0.72 : 1), a = (i / 8) * TAU; g[i ? "lineTo" : "moveTo"](Math.sin(a) * q * k, -Math.cos(a) * q * k); }
  g.fill(); g.restore();
}
// A tuft of cotton (or, with nothing under it, a drop of light)
function tuft(g, x, y, r, [white, under], wet) {
  g.globalAlpha = 1; g.fillStyle = under;
  const blob = (dx, dy, q) => { g.beginPath(); g.arc(x + dx * r, y + dy * r, q * r, 0, TAU); g.fill(); };
  if (wet) { blob(0, 0, 0.8); g.fillStyle = white; blob(-0.2, -0.24, 0.42); return; }
  blob(-0.6, 0.24, 0.66); blob(0.62, 0.2, 0.7); blob(0, 0.3, 0.8);
  g.fillStyle = white; blob(-0.55, 0, 0.6); blob(0.5, -0.05, 0.62); blob(0, -0.34, 0.74);
}
function ring(g, x, y, r, wide, color, gone) {
  if (wide < 0.5) return;
  g.globalAlpha = 1; g.strokeStyle = color; g.lineWidth = wide;
  // (it breaks up as it goes)
  if (gone > 0) { const step = (TAU * r) / 22; g.setLineDash([step * (1 - gone), step * gone]); }
  g.beginPath(); g.ellipse(x, y, r, r * 0.86, 0, 0, TAU); g.stroke(); g.setLineDash([]);
}
// What flies out of it, u ticks after. Drawn in two goes: behind the Pokémon, and in front of it
function burst(g, u, x, y, R, c, front, wet, small) {
  if (u < 0) return;
  if (!front) {
    if (u < 5 && !small) {
      const f = u / 5, r = R * (1.5 + 0.9 * out(f));
      g.globalAlpha = 1; g.fillStyle = u < 2.5 ? c[0] : c[1]; g.beginPath();
      for (let i = 0; i < 28; i++) { const a = (i / 28) * TAU + 0.1, q = i % 2 ? r * (0.5 - 0.2 * f) : r * (0.78 + 0.34 * rnd(i, 3)); g[i ? "lineTo" : "moveTo"](x + Math.cos(a) * q, y + Math.sin(a) * q); }
      g.fill();
    }
    if (u > 1) ring(g, x, y, R * (1.5 + 1.7 * out((u - 1) / 13)), R * 0.2 * (1 - (u - 1) / 13), c[1], cl((u - 5) / 10));
    if (!small) ring(g, x, y, R * (0.8 + 1.4 * out((u - 3) / 15)), u > 3 ? R * 0.11 * (1 - (u - 3) / 15) : 0, c[2], cl((u - 7) / 11));
    if (u > 1 && u < 11) for (let i = 0; i < 16; i++) {
      const f = out((u - 1) / 10), a = (i / 16) * TAU + rnd(i) * 0.3, r0 = R * (1.75 + (1.1 + rnd(i, 2) * 0.5) * f), long = R * (0.35 + 0.6 * rnd(i, 5)) * (1 - f);
      sliver(g, x, y, a, r0, r0 + long, R * 0.07 * (1 - f * 0.6), 0, c[i % 2 ? 2 : 0]);
    }
    return;
  }
  if (u < 26) for (let i = 0; i < 13; i++) {
    const a = (i / 13) * TAU + rnd(i, 7) * 0.5, f = out(u / 15), far = R * (0.75 + (0.75 + 0.8 * rnd(i, 8)) * f);
    tuft(g, x + Math.cos(a) * far, y + Math.sin(a) * far * 0.86 + R * 0.0011 * u * u * (wet ? -0.8 : 1), R * (0.11 + 0.07 * rnd(i, 9)) * (1 - cl((u - 9) / 17)), i % 3 ? c : [c[0], c[2]], wet);
  }
  for (let i = 0; i < 4; i++) glint(g, x + R * (rnd(i, 11) - 0.5) * 1.5, y + R * (rnd(i, 12) - 0.5) * 1.1, R * 0.34, (u - 5 - i * 3.5) / 8, c[0]);
}

// Mega Evolving, n ticks in: R is half its size. `wane` when it's only wearing off
export function megaPaint(g, n, x, y, R, c, front, { wet = false, wane = false } = {}) {
  g.save();
  if (!front && !wane) {
    // light rushing in, faster the nearer it gets
    if (n < HOLD) for (let i = 0; i < 26; i++) {
      const on = n - 1 - rnd(i, 4) * 9; if (on < 0) continue;
      const f = (on * 0.085 + rnd(i, 6) * 0.2) % 1; if (n - f / 0.085 > SQUEEZE - 1) continue;
      const near = R * (2.9 - 2.05 * f * f), a = i * 2.39996 + 0.2;
      sliver(g, x, y, a, near, near + R * (0.28 + 0.85 * f), 0, R * 0.055 * (0.5 + f), c[i % 3], 1);
    }
    // and closing round it
    if (n >= SQUEEZE - 5 && n < HOLD) { const f = ease((n - SQUEEZE + 5) / 9); ring(g, x, y, R * (2.1 - 1.15 * f), R * (0.03 + 0.12 * f), c[1], 0); }
    // the beat it holds: everything points at it, and nothing moves
    if (n >= HOLD && n < BURST) for (let i = 0; i < 22; i++) {
      const a = (i / 22) * TAU + (rnd(i, 13) - 0.5) * 0.16;
      sliver(g, x, y, a, R * (1.05 + rnd(i, 14) * 0.35), R * 3.1, 0, R * (0.1 + 0.13 * rnd(i, 15)), c[i % 4 === 1 ? 1 : i % 4 === 3 ? 2 : 0]);
    }
  }
  burst(g, n - BURST, x, y, wane ? R * 0.8 : R, c, front, wet, wane);
  g.restore();
}
// Evolving: columns of light climb past it, then the same burst off the new form, smaller
export function evolvePaint(g, n, x, y, R, front) {
  const c = LIGHT.evolve; g.save();
  if (!front && n < CHANGE) for (let i = 0; i < 15; i++) {
    const f = (n * 0.05 + rnd(i, 21)) % 1; if (n < f / 0.05 || n + (1 - f) / 0.05 > CHANGE + 4) continue;
    const at = ((i + 0.5) / 15) * 2 - 1, long = R * 1.1 * Math.sin(f * Math.PI);
    sliver(g, x + at * R * 1.15, y + R * (1.2 - 1.9 * f), -Math.PI / 2, 0, long, R * 0.045, 0, c[i % 3]);
  }
  burst(g, n - CHANGE, x, y, R * 0.8, c, front, false, true);
  g.restore();
}
// While it's Mega Evolved: tufts (or bubbles of light) come off it and drift back the way it came
export function megaTrail(g, t, x, y, R, dir, c, wet) {
  g.save();
  for (let i = 0; i < 6; i++) {
    const f = (t * (0.014 + 0.003 * (i % 3)) + i * 0.618) % 1, a = i * 2.4 + Math.floor(t * (0.014 + 0.003 * (i % 3)) + i * 0.618) * 1.7;
    tuft(g, x + Math.cos(a) * R * 0.7 - dir * f * R * 1.3, y + Math.sin(a) * R * 0.6 + R * (wet ? -0.5 : 0.35) * f * f, R * 0.12 * Math.sin(Math.min(1, f * 4) * Math.PI / 2) * (1 - f), i % 2 ? c : [c[0], c[2]], wet);
  }
  g.restore();
}
// The glint one gives off now and then, to say it can be done: two, one after the other
export function hintAt(t, every = 96) { return t % every; }
export function hint(g, t, x, y, R, c, every) {
  const n = hintAt(t, every);
  glint(g, x, y, R * 0.62, n / 11, c[0]); glint(g, x - R * 0.42, y + R * 0.36, R * 0.34, (n - 6) / 9, c[1]);
}
// How far any of it gets
export const REACH = 3.3;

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
