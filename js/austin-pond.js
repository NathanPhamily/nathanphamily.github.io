// Who lives at the pond while the site's in Austin (js/austin.js): TAUROS on the far shore, grackles all year, and from
// spring to fall the bats that pour out at dusk. js/pond.js calls these a tick at a time, and never in Ann Arbor
import { TAUROS, loadCast } from "./cast.js";

const { sin, abs, min, max, round, floor, random } = Math;

/* ---------- Grackles: black, a blue shine on the head, a long tail and a pale eye ---------- */
const COAT = "#1c1a24", SHINE = "#34508a", BILL = "#0e0d12", EYE = "#f5e27a";
const grackle = () => ({ w: 20, h: 13, draw(g, st) {
  const r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, d = st.peck > 0.5 ? 4 : 0;
  r(13, 5, 7, 2, COAT); r(15, 4, 5, 1, COAT); r(5, 4, 9, 4, COAT); r(6, 8, 6, 1, COAT); r(8, 5, 5, 2, "#2c2836");
  r(2, 1 + d, 5, 4, SHINE); r(3, d, 3, 1, SHINE); r(-1, 3 + d, 3, 1, BILL); r(3, 2 + d, 1, 1, EYE);
  if (st.up > 0.5) { r(7, 0, 6, 4, COAT); r(9, -3, 3, 3, COAT); } else { r(7, 9, 1, 4, BILL); r(10, 9, 1, 4, BILL); }
} });

const BATS = 90;

export function austinPond({ actor, put, emote, dust }) {
  const T = { x: 0, vx: 0, face: 1, rest: 60, goal: 0, blink: 0, stomp: 0, box: null }, flock = Array.from({ length: 4 }, (_, i) => ({ def: grackle(), at: i, x: -1, y: 0, hop: 0, peck: 0, wait: 20 + i * 17, face: 1, off: 0, box: null }));
  let ready = false, asked = false, key = "";

  // Where TAUROS can walk: the far shore between the message boxes and the tower, or up on the grass on a phone
  function ground(L, W) {
    const s = (L.narrow ? 0.15 : 0.27) * L.k, w = TAUROS.w * s, x0 = W * (L.narrow ? 0.02 : 0.48), x1 = W * (L.narrow ? 0.21 : 0.63);
    return { s, w, x0, x1: max(x0 + 1, x1 - w), feet: L.narrow ? L.waterY - 72 * L.k : L.waterY + 3 };
  }
  function tauros(L, W, t, still) {
    if (!ready) { if (!asked) { asked = true; loadCast([TAUROS]).then(() => (ready = true)); } T.box = null; return; }
    const G = ground(L, W); if (key !== W + ":" + L.waterY) { key = W + ":" + L.waterY; T.x = G.x0; T.goal = G.x1; }
    if (T.stomp) T.stomp--;
    else if (T.rest > 0) { if (!still) T.rest--; }
    else {
      const gap = T.goal - T.x; T.vx += (max(-1.5, min(1.5, gap * 0.05)) * L.k - T.vx) * 0.15; T.x += T.vx;
      if (abs(gap) < 5) { T.rest = 90 + random() * 160; T.vx = 0; T.goal = G.x0 + random() * (G.x1 - G.x0); }
    }
    if (abs(T.vx) > 0.1) T.face = T.vx > 0 ? 1 : -1;
    if (T.blink > 0) T.blink--; else if (random() < 0.01) T.blink = 2;
    // (a trot: up on every step, and leaning into it. When it stomps, it's the ground that notices)
    const go = min(1, abs(T.vx) / L.k), step = abs(sin(T.x * 0.16 / L.k)) * go, kick = T.stomp ? abs(sin(T.stomp * 0.5)) : 0;
    const y = G.feet - TAUROS.h * G.s - step * 4 * L.k - kick * 7 * L.k;
    if (T.stomp && T.stomp % 6 === 0) dust?.(T.x + G.w * (T.face > 0 ? 0.75 : 0.25), G.feet - 3);
    T.box = actor(TAUROS, T.x, y, G.s, { t, go, blink: T.blink > 0 }, { flip: T.face > 0, rot: sin(T.x * 0.16 / L.k) * 0.03 * go + kick * 0.05 * -T.face });
  }
  function grackles(L, W, H, t, pointer) {
    const s = (L.narrow ? 1.15 : 1.5) * L.k;
    for (const b of flock) {
      if (L.narrow && b.at > 1) { b.box = null; continue; }
      const home = [0.03, 0.17, 0.9, 0.25][b.at], far = b.at === 2;
      if (b.x < 0 || b.W !== W) { b.x = home * W; b.W = W; }
      const foot = L.waterY - (far ? 3 : 1 + (b.at % 2) * 5) - 12 * s;
      if (!b.off && pointer.active && Math.hypot(pointer.x - b.x, pointer.y - foot) < 70 * L.k) { b.off = 1; b.dir = pointer.x < b.x ? 1 : -1; }
      if (b.off) {
        // (off it goes, and back when nobody's looking)
        b.off++; const k = b.off, back = k > 150;
        if (k > 190) { b.off = 0; b.x = home * W; b.box = null; continue; }
        if (k > 45 && !back) { b.box = null; continue; }
        const q = back ? (190 - k) / 40 : k / 45;
        b.box = actor(b.def, home * W + b.dir * q * 260 * L.k, foot - sin(min(1, q) * 1.5) * 190 * L.k, s, { up: k % 6 < 3 ? 1 : 0, peck: 0 }, { flip: back ? b.dir < 0 : b.dir > 0 }); b.x = home * W; continue;
      }
      if (b.hop > 0) { b.hop--; b.x += b.face * 1.5 * L.k; } else if (--b.wait <= 0) {
        const r = random(); b.wait = 14 + random() * 60;
        if (r < 0.45) b.peck = 7; else { b.face = abs(b.x - home * W) > 26 * L.k ? Math.sign(home * W - b.x) : r < 0.72 ? 1 : -1; b.hop = 6; }
      }
      if (b.peck > 0) b.peck--;
      b.box = actor(b.def, b.x, foot - (b.hop ? sin((b.hop / 6) * 3.1) * 5 * L.k : 0), s, { up: 0, peck: b.peck % 5 > 1 ? 1 : 0 }, { flip: b.face > 0 });
    }
  }
  return {
    // The ones that are painted
    herd(L, { W, H, t, pointer, still }) { tauros(L, W, t, still); grackles(L, W, H, t, pointer); },
    // The bats: one long ribbon out from behind the trees, over the tower and away
    bats(L, { cols, tick, ink }) {
      const y0 = L.waterRow * 0.62, high = L.waterRow * (L.narrow ? 0.5 : 0.24);
      for (let i = 0; i < BATS; i++) {
        const k = (i / BATS + tick * 0.0022) % 1, n = sin(i * 12.9898) * 43758.5453, j = n - floor(n), wide = 1 + k * 6;
        const x = cols * (0.97 - k * 0.62), y = y0 - (y0 - high) * Math.pow(k, 0.55) + sin(k * 9 + tick * 0.03) * 1.6 * k + (j - 0.5) * wide;
        put(x + sin(i * 7 + tick * 0.1) * k * 3, y, (tick + i * 3) % 6 < 3 ? "v" : "^", ink);
      }
    },
    hit: (p) => { const b = T.box; return !!b && p.x > b[0] && p.x < b[0] + b[2] && p.y > b[1] + b[3] * 0.25 && p.y < b[1] + b[3]; },
    poke() { T.stomp = 30; T.vx = 0; emote(T, "!", 18); },
    tauros: T,
  };
}
