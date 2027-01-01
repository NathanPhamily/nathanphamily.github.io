// The championship's one play (js/bowl.js paints it): where all ten WOOPERs, the ball, the cup and the camera are at t.
// x: along the field, y: up off the grass, both in WOOPERs; z: 0 at the far side of the field, 1 at the near one.
// They line up at 0, which is the 50, and the goal line's at 9
const { PI, sin, cos, min, max, abs, floor, pow } = Math, TAU = PI * 2;
const cl = (v, a = 0, b = 1) => max(a, min(b, v)), part = (t, a, b) => cl((t - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k;
const soft = (k) => k * k * (3 - 2 * k), out = (k) => 1 - (1 - k) ** 3, into = (k) => k * k, hump = (k) => sin(cl(k) * PI);

export const GOAL = 9, SNAP = 5, HIT = 5.2, LOOSE = 6.7, LEAP = 7.4, THROW = 8.62, CROUCH = 10.35, CATCH = 12.3, LAND = 13.35, CUP = 16.6, TOSS = 19.1, OFFER = 21.1, SHAKE = 22.9, GLAD = 24.5, SHOW = 26.3;
const TOP = 1.5, D = 3.35; // (D: the jump, the catch and the landing were worked out on a clock that started this much later)
// (the puppets' own clock: slow while it's slow)
export const slow = (t) => (t < CROUCH ? t : CROUCH + (min(t, 12.6) - CROUCH) * 0.24 + max(0, t - 12.6));

const still = (x = 0, z = 0.5, dir = 1) => ({ x, y: 0, z, sx: 1, sy: 1, rot: 0, dir, mouth: 0, st: {} });
// (squashed by k, and as much wider as it's shorter)
const squash = (p, k) => { p.sy = 1 - k; p.sx = 1 + k * 0.72; return p; };
// a run: a bounce to every step, down flat on each foot and long in between
export const PACE = 13.5, CHASE = 15.5;
function stride(p, t, lean, rate = PACE, big = 1) { const ph = t * rate; p.st.walk = ph; p.y = pow(abs(sin(ph)), 0.85) * 0.26 * big; p.rot = lean + sin(ph) * 0.07; return squash(p, 0.13 * cos(ph * 2) * big); }
// shaken by a knock at `at`, and settling
const wobble = (t, at, much, fast = 26) => (t > at ? much * Math.exp((at - t) * 3.4) * sin((t - at) * fast) : 0);
// Down on the line, waiting for it: breathing, a wiggle of its behind, and lower just before
function set(p, t, i) { squash(p, 0.1 + 0.03 * sin(t * 5 + i * 1.7) + 0.1 * soft(part(t, 4.3, 4.7))); p.rot = 0.1 + 0.05 * soft(part(t, 4.3, 4.7)); const w = ((t + i * 0.83) % 2.6) / 0.5; if (w < 1) p.rot += sin(w * TAU * 2) * 0.045; p.st.blink = (t + i * 0.77) % 2.3 < 0.11; return p; }
// Jumping for joy
function joy(p, t, at, i = 0, high = 1) {
  const q = (t - at) * 1.75 + i * 0.37, h = q % 1, up = part(h, 0.18, 0.86), beat = floor(q) % 2 ? 1 : -1;
  p.y = 0.4 * high * hump(up); squash(p, h < 0.18 ? 0.26 * hump(h / 0.18) : -0.14 * hump(up)); p.rot = beat * 0.16 * hump(up); p.st.mood = "happy"; return p;
}
// Sat down and sniffling: head and gills hanging, and a hiccup now and then
function blue(p, t, at, i = 0) {
  const k = soft(part(t, at, at + 0.5)), s = ((t + i * 0.61) % 1.7) / 0.34; p.st.tilt = 0.3 * k; p.st.lift = -0.62 * k; p.st.headDy = 16 * k; p.rot = 0.09 * k; squash(p, k * (0.17 + 0.02 * sin(t * 3 + i)) - (s < 1 ? 0.07 * hump(s) : 0)); p.y = 0.2 * hump(part(t, at, at + 0.3)) * (k < 1 ? 1 : 0);
  p.st.blink = (t + i) % 1.9 < 0.5; p.cry = k > 0.9 ? i + 1 : 0; return p;
}
// Cheered up, one after another
const UP = (i) => 23.3 + i * 0.28;
function mend(p, t, i) { const k = part(t, UP(i), UP(i) + 0.4); if (k < 1) { p.y = 0.34 * hump(k); return squash(p, 0.2 * hump(part(k, 0, 0.3)) - 0.16 * hump(part(k, 0.3, 1))); } return joy(p, t, UP(i) + 0.4, i); }

/* ---------- The home team ---------- */
const LANES = [0.2, 0.5, 0.86];
// Where each pair of them is pushing, back and forth
const shove = (t, i) => [0.3, 0, -0.34][i] - 0.04 - 0.22 * part(t, HIT, 8.4) + 0.1 * sin(t * 2.3 + i * 2.1) * part(t, HIT, HIT + 0.6) + 0.025 * sin(t * 17 + i);
// (and running in to join the party, each to a place of its own)
const PARTY = [[10.8, 0], [12.1, 0.05], [13, 0.3], [11.45, 0.66]];
function joins(p, t, i) { const [x, z] = PARTY[i], from = 14.2 + i * 0.16, to = 16.2 + i * 0.22; p.z = z; if (t < to) { p.x = mix(3.2, x, part(t, from, to)); return stride(p, t + i * 0.1, 0.22); } p.x = x; return joy(p, t, to, i, 1 - 0.65 * part(t, 19.8, 20.6) * (1 - part(t, SHAKE, GLAD))); }
function block(i) {
  return (t) => {
    const p = still(-0.64 - [0.36, 0, 0.4][i], LANES[i]); if (t < SNAP) return set(p, t, i); if (t > 14.2) return joins(p, t, i);
    if (t < HIT) { const k = part(t, SNAP, HIT); p.x = mix(p.x, shove(HIT, i) - 0.42, into(k)); p.rot = 0.3 * k; p.y = 0.16 * hump(k); return squash(p, -0.16 * hump(k)); }
    // (the near one's knocked flat on its back)
    if (i === 2 && t > LOOSE) { const k = part(t, LOOSE, LOOSE + 0.42); p.x = shove(LOOSE, i) - 0.42 - 0.75 * out(k); p.y = 0.42 * hump(k); p.rot = -1.5 * soft(k); p.flat = k; p.st.lift = wobble(t, LOOSE, 0.7); p.st.walk = t < 9 ? t * 9 : null; p.st.blink = t > 7.5 && (t * 2.4) % 1 < 0.2; return p; }
    p.x = shove(t, i) - 0.42; p.rot = 0.2 + 0.05 * sin(t * 9 + i * 2); p.st.walk = t * 12 + i; p.y = 0.05 * abs(sin(t * 12 + i)); return squash(p, 0.3 * hump(part(t, HIT, HIT + 0.24)) + 0.07 * sin(t * 9 + i * 2));
  };
}
const BACK = -3.15; // (where it throws from)
function passer(t) {
  const p = still(-2.75); if (t < SNAP) { set(p, t, 1); p.rot *= 0.4; if (t > 4.05 && t < 4.95) { const h = ((t - 4.05) / 0.45) % 1; p.y = 0.07 * hump(h); p.st.lift = 0.3 * hump(h); } return p; }
  if (t < 5.3) return squash(p, -0.05);
  // (it has it: back it goes, hopping, and looks for somebody)
  if (t < 6.5) { const k = part(t, 5.34, 6.5); p.x = mix(-2.75, BACK, soft(k)); stride(p, t, -0.1, 11, 0.55); if (t < 5.5) squash(p, 0.24 * hump(part(t, 5.3, 5.5))); return p; }
  p.x = BACK;
  if (t < 7.2) { const k = part(t, 6.5, 7.2); p.st.tilt = 0.14 * sin(k * TAU); p.y = 0.05 * abs(sin(t * 11)); p.st.walk = t * 11; return squash(p, 0.05 + 0.04 * sin(t * 22)); }
  // (jumps out of its skin, and down under the one that's coming)
  if (t < LEAP) { const k = part(t, 7.2, LEAP); p.y = 0.26 * hump(k); p.st.lift = 0.8 * hump(k); p.rot = -0.1 * k; return squash(p, -0.24 * hump(k)); }
  if (t < 8.02) { const d = soft(part(t, LEAP, LEAP + 0.13)) * (1 - soft(part(t, 7.84, 8.02))); p.st.lift = -0.5 * d; p.st.tilt = -0.06 * d; p.st.blink = t < 7.78; return squash(p, 0.5 * d - 0.12 * hump(part(t, 7.88, 8.02))); }
  // the wind-up, all the way back, and the throw
  if (t < 9.3) {
    const w = soft(part(t, 8.05, 8.4)), k = out(part(t, 8.48, 8.66)), back = soft(part(t, 8.92, 9.3)); p.x = BACK + 0.32 * k; p.rot = (-0.5 * w + 1.12 * k) * (1 - back); p.y = 0.36 * hump(part(t, 8.5, 8.86)); squash(p, (0.22 * w - 0.44 * k) * (1 - back)); p.st.armL = (1.15 * w - 0.5 * k) * (1 - back); p.st.armR = (0.5 * w - 0.7 * k) * (1 - back); p.st.wag = (-0.5 * w + 1.3 * k) * (1 - back); return p;
  }
  if (t < 14.68) { p.x = BACK + 0.32; p.st.tilt = -0.2 * soft(part(t, 9.3, 9.7)); return squash(p, 0.05 + 0.03 * sin(t * 6)); }
  joins(p, t, 3); // (and later on, the cup)
  if (t > TOSS + 0.6 && t < TOSS + 0.95) { p.y = 0; p.rot = 0; squash(p, 0.4 * hump(part(t, TOSS + 0.6, TOSS + 0.95))); } return p;
}
// The one it's thrown to
export function star(t) {
  const p = still();
  if (t < SNAP + 0.04) { p.x = -1.95; p.z = 0; return set(p, t, 2.4); }
  if (t < 6) { const k = part(t, SNAP + 0.04, 6); p.x = mix(-1.95, 1.05, k * (0.62 + 0.38 * k)); p.z = 0; return stride(p, t, 0.28); }
  // (one way, the other way, and gone)
  if (t < 6.95) { const a = part(t, 6, 6.42), b = part(t, 6.47, 6.9); p.x = 1.05 + 0.2 * part(t, 6, 6.95); p.z = 0.42 * soft(a) - 0.42 * soft(b); p.y = 0.34 * hump(a) + 0.34 * hump(b); p.rot = -0.26 * hump(a) + 0.34 * hump(b); p.st.walk = t * 10; return squash(p, 0.28 * (hump(part(t, 6.38, 6.52)) + hump(part(t, 6.86, 6.95))) - 0.14 * hump(a) - 0.14 * hump(b)); }
  if (t < CROUCH) { const k = part(t, 6.95, CROUCH); p.x = mix(1.25, 7.95, k * (0.8 + 0.2 * k)); p.z = 0.5 * soft(part(k, 0.1, 0.9)); stride(p, t, 0.24 + 0.1 * k); if (t > 8.9) p.st.tilt = -0.14 * soft(part(t, 8.9, 9.3)); return p; }
  const T = t - D;
  if (T < 7.65) { const k = part(T, 7, 7.18), d = soft(part(T, 7.16, 7.46)); p.x = 7.95 + 0.1 * out(k); p.rot = 0.34 * (1 - k) - 0.1 * d; squash(p, 0.46 * d + (d > 0.9 ? 0.02 * sin(T * 90) : 0)); p.st.tilt = -0.16 * d; p.st.lift = -0.4 * d; return p; }
  if (T < 8.95) { const k = part(T, 7.65, 8.95), up = out(k); p.x = mix(8.05, 8.95, k); p.y = TOP * up; squash(p, -0.52 * (1 - part(k, 0.04, 0.8)) + 0.05 * k); p.rot = 0.2 * hump(k); p.st.tilt = -0.2; p.mouth = soft(part(T, 8, 8.6)); p.st.lift = 0.25 * k; p.st.walk = T * 7; return p; }
  if (T < 9.25) { const k = part(T, 8.95, 9.25); p.x = 8.95; p.y = TOP; squash(p, 0.3 * hump(k * 1.4) - 0.14 * hump((k - 0.45) * 1.8)); p.st.tilt = -0.2 + 0.26 * k; p.mouth = 1 - part(k, 0, 0.12) * 0.42; p.st.lift = 0.25 + wobble(T, 8.95, 0.9, 34); p.st.wag = wobble(T, 8.95, 0.6, 30); return p; }
  if (T < 10) { const k = part(T, 9.25, 10); p.x = mix(8.95, 10, k); p.y = TOP * (1 - k * k); p.rot = 1.5 * soft(part(k, 0.05, 0.8)); squash(p, -0.2 * k); p.mouth = 0.58; p.st.lift = 0.3; p.st.walk = T * 18; return p; }
  // (on its front, flat as a pancake, and up off it twice)
  if (T < 11.55) { const k = part(T, 10, 10.75), a = part(T, 10.12, 10.46), b = part(T, 10.46, 10.66); p.x = 10 + 0.62 * out(k); p.rot = 1.5 + wobble(T, 10, 0.12); p.flat = 1; p.mouth = 0.58; p.y = 0.42 * hump(a) + 0.13 * hump(b); const q = 0.52 * hump(part(T, 9.98, 10.14)) + 0.26 * hump(part(T, 10.44, 10.56)) - 0.16 * hump(a); p.sx = 1 - q; p.sy = 1 + q * 0.62; p.st.lift = wobble(T, 10, 0.8, 30); p.st.wag = wobble(T, 10, 0.9, 24); return p; }
  p.x = 10.62;
  if (T < 12) { const k = part(T, 11.55, 12), c = part(k, 0, 0.3); p.rot = 1.5 * (1 - soft(part(k, 0.2, 0.9))); p.y = 0.75 * hump(part(k, 0.22, 1)); p.flat = 1 - part(k, 0.2, 0.9); return squash(p, 0.24 * hump(c) - 0.2 * hump(part(k, 0.25, 0.8))); }
  // (the cup comes down on it)
  if (t < CUP + 0.45) { squash(p, 0.34 * hump(part(T, 12, 12.2)) + 0.03 * sin(T * 7)); if (t > CUP) squash(p, 0.44 * hump(part(t, CUP, CUP + 0.25)) - 0.16 * hump(part(t, CUP + 0.21, CUP + 0.41))); return p; }
  if (t < TOSS - 0.2) return joy(p, t, CUP + 0.45);
  // (throws it to the passer, and then it sees who's sitting there)
  if (t < TOSS + 0.35) return squash(p, 0.34 * hump(part(t, TOSS - 0.2, TOSS)) - 0.3 * hump(part(t, TOSS, TOSS + 0.35)));
  if (t < 19.75) { p.dir = t > 19.6 ? -1 : 1; p.y = 0.1 * hump(part(t, 19.55, 19.72)); return p; }
  p.dir = -1;
  if (t < OFFER) { const k = part(t, 19.75, 20.85); p.x = mix(10.62, 9.72, soft(k)); if (k < 1) stride(p, t, 0.06, 9, 0.5); else squash(p, 0.1 * hump(part(t, 20.85, OFFER))); return p; }
  p.x = 9.72; if (t > GLAD) return joy(p, t, GLAD);
  // a gill held out, then the handshake
  p.reach = soft(part(t, OFFER, OFFER + 0.3)) * (1 - soft(part(t, GLAD - 0.25, GLAD))); p.rot = 0.13 * p.reach; p.st.armR = -0.35 * p.reach + pump(t); p.st.mood = t > SHAKE ? "happy" : null; squash(p, 0.05 * p.reach + 0.05 * abs(pump(t)) * 3); if (t > OFFER + 0.4 && t < 22.1) p.y = 0.05 * abs(sin((t - OFFER) * 9)); return p;
}
const pump = (t) => (t > SHAKE && t < GLAD - 0.2 ? 0.3 * sin((t - SHAKE) * 15) : 0);

/* ---------- The away team ---------- */
const SEATS = [[7.1, 0.06], [6.35, 0.8], [7.55, 0.98]];
function rush(i) {
  return (t) => {
    const p = still(0.64 + [0.4, 0, 0.36][i], LANES[i] - 0.02, -1); if (t < SNAP) return set(p, t, i + 3);
    if (t < HIT) { const k = part(t, SNAP, HIT); p.x = mix(p.x, shove(HIT, i) + 0.42, into(k)); p.rot = 0.3 * k; p.y = 0.16 * hump(k); return squash(p, -0.16 * hump(k)); }
    const [x, z] = SEATS[i];
    if (i === 2 && t > LOOSE && t < 14) {
      // (this one gets through, throws itself at the passer, and goes clean over)
      if (t < LEAP) { const k = part(t, LOOSE, LEAP); p.x = mix(shove(LOOSE, i) + 0.42, -2.05, k * (0.7 + 0.3 * k)); p.z = mix(LANES[2], 0.56, soft(k)); return stride(p, t, 0.34, CHASE); }
      const k = part(t, LEAP, 7.96), s = part(t, 7.96, 8.5); p.z = 0.56; p.x = mix(-2.05, -4.3, k) - 0.34 * out(s); p.y = 1.02 * 4 * k * (1 - k) + 0.16 * hump(part(t, 8.08, 8.34)); p.rot = 1.5 * soft(part(k, 0, 0.35)); p.flat = soft(part(k, 0, 0.4)); p.st.lift = 0.6 * (1 - k) + wobble(t, 7.96, 0.7); p.st.walk = k < 1 ? t * 9 : null; const q = k < 1 ? -0.2 * hump(k) : 0.44 * hump(part(t, 7.94, 8.1)); p.sx = 1 - q; p.sy = 1 + q * 0.6; return p;
    }
    if (t < (i === 2 ? 14 : 13)) { p.x = shove(t, i) + 0.42; p.rot = 0.2 + 0.05 * sin(t * 9 + i * 2 + 2); p.st.walk = t * 12 + i + 1; p.y = 0.05 * abs(sin(t * 12 + i + 1)); return squash(p, 0.3 * hump(part(t, HIT, HIT + 0.24)) - 0.07 * sin(t * 9 + i * 2)); }
    // (down the field after it, too late, and it sinks in)
    p.dir = 1; p.z = z; const from = [13.1, 13.3, 15.2][i], to = [15.6, 15.9, 18.3][i];
    if (t < to) { const k = part(t, from, to); p.x = mix(3, x, out(k) * 0.4 + k * 0.6); stride(p, t, i === 2 ? 0.05 : 0.16 * (1 - k), i === 2 ? 8 : 12, i === 2 ? 0.4 : 1 - 0.6 * k); if (i === 2) { p.st.tilt = 0.26; p.st.lift = -0.5; } return p; }
    p.x = x;
    // (the near one goes face down, and kicks its feet)
    if (i === 1 && t < UP(1)) { const k = part(t, to + 0.2, to + 0.6); p.rot = 1.5 * soft(k); p.flat = k; p.y = 0.3 * hump(k); const s = (t * 0.55) % 1 < 0.55; p.st.walk = k >= 1 && s ? t * 17 : null; p.st.lift = k >= 1 ? -0.3 + (s ? 0.12 * sin(t * 20) : 0) : 0; const q = 0.3 * hump(part(t, to + 0.56, to + 0.78)); p.sx = 1 - q; p.sy = 1 + q * 0.6; p.cry = k >= 1 ? 2 : 0; return p; }
    if (i === 1 && t < UP(1) + 0.4) { const k = part(t, UP(1), UP(1) + 0.4); p.rot = 1.5 * (1 - soft(k)); p.flat = 1 - k; p.y = 0.34 * hump(k); return p; }
    return t < UP(i) ? blue(p, t, to + 0.1, i) : mend(p, t, i);
  };
}
// The one that's after the star
function corner(t) {
  const p = still(2.15, 0.04, -1);
  if (t < SNAP) return set(p, t, 7);
  if (t < 6.05) { p.x = 2.15 + 0.1 * part(t, SNAP, 6); p.y = 0.08 * abs(sin(t * 12)); p.st.walk = t * 12; return squash(p, 0.12); }
  p.x = 2.25;
  // (goes the wrong way, round and round, and down it sits)
  if (t < 7.45) { const a = part(t, 6.14, 6.5), k = part(t, 6.55, 7), s = part(t, 7, 7.45); p.z = 0.04 + 0.3 * soft(a); p.y = 0.2 * hump(a) + 0.16 * hump(k); p.dir = k > 0 && k < 1 && floor(k * 5) % 2 === 0 ? 1 : s >= 1 || k >= 1 ? 1 : -1; p.rot = 0.3 * sin(k * TAU) + 0.12 * sin(s * TAU * 2) * (1 - s); p.st.lift = 0.5 * hump(k); return squash(p, 0.4 * hump(part(s, 0, 0.7)) - 0.1 * hump(k)); }
  p.dir = 1;
  if (t < CROUCH) { const k = part(t, 7.45, CROUCH); p.x = mix(2.25, 6.75, k * 0.86 + k * k * 0.14); p.z = mix(0.34, 0.44, k); return stride(p, t, 0.34, CHASE); }
  p.z = 0.44; const T = t - D;
  if (T < 7.85) { const d = soft(part(T, 7.35, 7.75)); p.x = 6.75 + 0.12 * out(part(T, 7, 7.3)); p.rot = 0.3 * (1 - part(T, 7, 7.3)); squash(p, 0.4 * d); p.st.lift = -0.3 * d; return p; }
  if (T < 9.35) { const k = part(T, 7.85, 9.35), s = part(T, 8.2, 8.7); p.x = mix(6.87, 8.1, soft(k)); p.y = 0.86 * 4 * k * (1 - k); p.rot = mix(-0.6, 0.95, soft(s)); squash(p, -0.34 * (1 - part(k, 0, 0.6))); p.st.lift = 0.7 * hump(s); p.st.walk = T * 9; return p; }
  if (t < 17.5) { const k = part(T, 9.35, 9.8), a = part(T, 9.52, 9.82); p.x = 8.1 + 0.4 * out(k); p.rot = mix(0.95, 1.5, out(part(k, 0, 0.3))); p.flat = 1; p.y = 0.24 * hump(a); const q = 0.44 * hump(part(T, 9.33, 9.52)) + 0.16 * hump(part(T, 9.8, 9.92)); p.sx = 1 - q; p.sy = 1 + q * 0.6; p.st.lift = wobble(T, 9.4, 0.7); p.st.wag = wobble(T, 9.4, 0.7, 22); if (T > 11) { p.st.tilt = -0.3 * soft(part(T, 11, 11.3)); p.st.blink = (T * 2.4) % 1 < 0.2; } return p; }
  p.x = 8.5;
  if (t < 17.9) { const k = part(t, 17.5, 17.9); p.rot = 1.5 * (1 - soft(k)); p.flat = 1 - k; p.y = 0.26 * hump(k); return p; }
  if (t < 21.55) return blue(p, t, 17.9, 0.4);
  // (looks up, has a think about it, and up it gets)
  if (t < 22.35) { const k = soft(part(t, 21.55, 21.8)); blue(p, 21.55, 17.9, 0.4); p.cry = 0; p.st.blink = (t > 21.95 && t < 22.05) || (t > 22.15 && t < 22.25); p.st.tilt = mix(0.3, -0.16, k); p.st.lift = mix(-0.62, 0, k); p.st.headDy = 16 * (1 - k); p.y = 0; return squash(p, 0.17); }
  if (t < 22.7) { const k = part(t, 22.35, 22.7); p.y = 0.34 * hump(k); return squash(p, 0.17 * (1 - k) + 0.16 * hump(part(k, 0, 0.3)) - 0.2 * hump(part(k, 0.3, 1))); }
  if (t > GLAD) return joy(p, t, GLAD, 1);
  p.reach = soft(part(t, 22.7, SHAKE)) * (1 - soft(part(t, GLAD - 0.25, GLAD))); p.rot = 0.13 * p.reach; p.st.armR = -0.35 * p.reach + pump(t); p.st.mood = t > SHAKE + 0.2 ? "happy" : null; return squash(p, 0.05 * p.reach + 0.15 * abs(pump(t)));
}
// The last one back, right underneath when the star comes down
function safety(t) {
  const p = still(3.35, 0.7, -1);
  if (t < SNAP) return set(p, t, 5);
  if (t < 9) { const k = part(t, SNAP, 9); p.x = mix(3.35, 6, k); return stride(p, t, -0.06, 10, 0.5); }
  p.z = 0.84;
  if (t < 11.2) { p.dir = 1; p.x = mix(7, 11.9, part(t, 9, 11.2)); return stride(p, t, 0.3, CHASE); }
  p.x = 11.9;
  if (t < LAND) { p.st.tilt = -0.22; p.st.lift = 0.3; p.y = 0.05 * abs(sin(t * 9)); return squash(p, 0.08 + 0.2 * part(t, 12.9, LAND)); }
  if (t < 19) { const k = part(t, LAND, 13.95); p.x = 11.9 + 1.2 * out(k); p.y = 0.85 * hump(k) + 0.14 * hump(part(t, 13.95, 14.2)); p.rot = -1.5 * soft(k); p.flat = k; p.st.lift = wobble(t, LAND, 0.9); p.st.walk = t < 15.4 ? t * 11 : null; p.st.blink = t > 15 && (t * 2.2) % 1 < 0.2; return p; }
  p.x = 13.1; if (t < 19.4) { const k = part(t, 19, 19.4); p.rot = -1.5 * (1 - soft(k)); p.flat = 1 - k; p.y = 0.26 * hump(k); return p; }
  return t < UP(3) ? blue(p, t, 19.4, 3) : mend(p, t, 3);
}
// (side: whose it is. All ten, and which one's the star)
export const ROSTER = [...[0, 1, 2].map((i) => ({ home: true, at: block(i) })), { home: true, at: passer }, { home: true, at: star, star: true }, ...[0, 1, 2].map((i) => ({ home: false, at: rush(i) })), { home: false, at: corner }, { home: false, at: safety }];

// Gills and a tail trail behind whatever the rest is doing
export function loose(at, t, p) {
  const a = at(t - 0.015), b = at(t - 0.075), v = (k) => cl((a[k] - b[k]) / 0.06, -9, 9), own = p.dir * (abs(p.rot) > 2 ? 0 : 1);
  return { flop: cl(-v("y") * 0.17, -0.65, 0.8), wag: cl(-v("y") * 0.2 + abs(v("x")) * 0.07 * abs(own), -0.7, 0.9) + (p.st.wag || 0), swing: cl(-v("rot") * 0.05, -0.45, 0.45) - 0.05 * abs(v("x")) * own };
}

/* ---------- The ball, the cup and the camera ---------- */
// Somewhere on one of them (ahead of its middle, up from its feet), wherever that is now
const on = (p, ax, ay) => { const X = ax * p.sx, Y = ay * p.sy, c = cos(p.rot), s = sin(p.rot); return [p.x + p.dir * (X * c + Y * s), p.y - X * s + Y * c]; };
export const mouthOf = (p) => [p.x + 0.09, p.y + 0.68 * p.sy];
// (tucked in, then up behind its head, then over the top)
const grip = (t) => { const p = passer(t), w = soft(part(t, 8.05, 8.4)), k = part(t, 8.48, THROW); return on(p, mix(mix(0.36, -0.42, w), 0.3, k), mix(mix(0.34, 0.9, w), 1.06, hump(k * 0.5))); };
const FROM = grip(THROW);
export function ballAt(t, top) {
  if (t < SNAP) return { x: -0.16, y: 0.13, z: 0.56, a: 0, rest: 1 };
  if (t < 5.3) { const k = part(t, SNAP, 5.3), [x, y] = grip(5.3); return { x: mix(-0.3, x, k), y: mix(0.16, y, k) + 0.12 * hump(k), z: 0.56, a: k * 0.5, spin: t * 30 }; }
  if (t < THROW) { const [x, y] = grip(t); return { x, y, z: 0.5, a: t < 8.05 ? 0.5 + 0.1 * sin(t * 9) : mix(0.5, -0.7, part(t, 8.05, 8.4)), spin: 0, tuck: t < 8.1 ? 1 : 0 }; }
  if (t >= CATCH) {
    if (t < 11.7 + D) return { held: 1 };
    const k = part(t, 11.7 + D, 12.15 + D); return { x: 10.75 - 0.5 * k, y: 0.1 + 0.5 * sin(k * PI) * (1 - k * 0.4), z: 0.9, a: k * -9.4, rest: k >= 1 };
  }
  const u = t < CROUCH ? ((t - THROW) / (CROUCH - THROW)) * 0.7 : 0.7 + 0.3 * part(t, CROUCH, CATCH), [x0, y0] = FROM, [mx, my] = mouthOf(star(CATCH)), rise = 4 * (top - 2.2);
  return { x: mix(x0, mx, u), y: mix(y0, my, u) + rise * u * (1 - u), z: 0.5, a: -Math.atan2(rise * (1 - 2 * u) + my - y0, mx - x0), spin: slow(t) * 26, fly: 1 };
}
// The cup: down onto the star, then over to the passer, and it stays on its head
const hat = (p) => on(p, 0.03, 1.05);
export function cupAt(t) {
  if (t < CUP - 0.4) return null;
  const s = star(t); if (t < CUP) { const k = into(part(t, CUP - 0.4, CUP)), [x, y] = hat(s); return { x, y: mix(4.6, y, k), z: s.z, a: 0.5 * (1 - k), sq: 1.1 }; }
  if (t < TOSS) { const [x, y] = hat(s); return { x, y, z: s.z, a: 0.16 * sin((t - CUP) * 13) * max(0, 1 - (t - CUP) * 1.2) + 0.05 + s.rot, sq: 1 - 0.24 * sin(part(t, CUP, CUP + 0.25) * PI) }; }
  const q = passer(t), k = part(t, TOSS, TOSS + 0.6), [x1, y1] = hat(q); if (k >= 1) return { x: x1, y: y1, z: q.z, a: q.rot + 0.05, sq: 1 - 0.2 * hump(part(t, TOSS + 0.6, TOSS + 0.9)) };
  const [x0, y0] = hat(star(TOSS)); return { x: mix(x0, x1, k), y: mix(y0, y1, k) + 1.1 * 4 * k * (1 - k) * 0.6, z: 0.63, a: k * TAU, sq: 1 };
}
// Each shot: when it's cut to, how long the swing over to it takes, and what it's on: [x, how high, how close].
// `low` is the height that shows the field, the sky and the water
export function eye(t, wide, low, top) {
  const h = star(t), on = (a, b) => (wide ? a : b);
  const SHOTS = [
    // both teams (on a phone, one and then the other), then down to the line
    [0, 0, () => [on(0.3, mix(2.1, -0.9, soft(part(t, 0.5, 2.7)))), low, on(mix(1, 1.05, part(t, 0, 2.6)), 1.12)]],
    [2.7, 1.3, () => [on(-0.5, -0.85), 0.74, on(1.5, 1.34)]],
    // back with the passer, in when it's in trouble, and off after the ball
    [SNAP + 0.1, 1.1, () => [on(-1.15, -1.9), 0.78, on(1.34, 1.2)]], [6.9, 0.9, () => [on(-2.5, -2.7), 0.78, on(1.72, 1.5)]],
    [THROW + 0.04, 0.95, () => { const b = ballAt(min(t, CATCH - 0.01), top), k = soft(part(t, 9, CROUCH)); return [mix(b.x + on(1.2, 0.9), h.x, k), mix(low, 1.32, 1 - part(t, 9.9, CROUCH) * 0.6), on(1.16, 1.14)]; }],
    // the crouch, and up with the jump
    [CROUCH - 0.15, 0.8, () => [h.x + 0.15, 0.62, on(2, 1.88)]], [7.65 + D, 0.5, () => [h.x + 0.12, h.y + 0.66, mix(1, 1.26, soft(part(t, 7.7 + D, CATCH))) * on(2, 1.88)]],
    [12.6, 0.75, () => [h.x + on(-0.1, 0.1), 0.5 + h.y * 0.8, on(1.88, 1.7)]], [14.05, 0.9, () => [on(10.1, 10.6), low, on(1.16, 1.2)]],
    // the cup, all of them, then over to the two that matter, and back for the end
    [CUP - 0.5, 0.9, () => [on(10.3, 10.7), 1.02, on(1.5, 1.45)]], [17.5, 1.2, () => [on(9.7, 9.5), low, on(1.06, 1.12)]],
    [19.7, 1.5, () => [9.1, 0.7, on(1.95, 1.7)]], [GLAD, 1.5, () => [on(11, 10.4), low - on(0, 1.9), 1]],
  ];
  const i = SHOTS.findLastIndex((s) => t >= s[0]), [from, swing, at] = SHOTS[max(0, i)], now = at(), k = i > 0 && swing ? soft(part(t, from, from + swing)) : 1;
  return k >= 1 ? now : SHOTS[i - 1][2]().map((v, j) => mix(v, now[j], k));
}
