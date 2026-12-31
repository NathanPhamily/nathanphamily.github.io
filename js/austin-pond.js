// Who lives at the pond while the site's in Austin (js/austin.js): TAUROS on the far shore, grackles all year, the
// turtle pond's turtles, the lucky white squirrel, and from spring to fall the bats that pour out at dusk. js/pond.js calls these a tick at a time, and never in Ann Arbor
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

/* ---------- A red-eared slider with its neck out, and the white squirrel ---------- */
const turtle = () => ({ w: 18, h: 9, draw(g, st) {
  const r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, n = st.neck > 0.5 ? 1 : 0;
  r(1, 3 - n, 4, 3, "#7f9a3e"); r(0, 4 - n, 1, 2, "#7f9a3e"); r(2, 3 - n, 1, 1, "#14181a"); r(3, 4 - n, 2, 1, "#d8402c"); r(4, 5 - n, 2, 2 + n, "#7f9a3e");
  r(8, 1, 6, 1, "#5d6b3a"); r(6, 2, 10, 2, "#4a5a34"); r(5, 4, 12, 3, "#3b4a2c"); r(8, 2, 1, 4, "#66774a"); r(12, 2, 1, 4, "#66774a"); r(5, 6, 12, 1, "#c9b052");
  r(6, 7, 3, 2, "#7f9a3e"); r(13, 7, 3, 2, "#7f9a3e");
} });
const squirrel = () => ({ w: 20, h: 15, draw(g, st) {
  const r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, W = "#f7f3ea", S = "#d3cabb", f = st.run > 0.5 ? 1 : 0;
  r(13, 1, 5, 2, W); r(15, 2, 5, 8, W); r(13, 9, 5, 3, W); r(18, 3, 2, 7, S);
  r(5, 7, 9, 5, W); r(6, 11, 8, 2, S); r(2, 4, 5, 5, W); r(1, 6, 2, 2, W); r(4, 2, 2, 2, W); r(0, 6, 1, 1, "#e58f8f"); r(3, 5, 1, 1, "#d8405a");
  r(5 - f, 12, 2, 3, W); r(11 + f, 12, 3, 3, S);
} });

const BATS = 90;

export function austinPond({ actor, put, emote, dust }) {
  const T = { x: 0, vx: 0, face: 1, rest: 60, goal: 0, blink: 0, stomp: 0, box: null }, flock = Array.from({ length: 4 }, (_, i) => ({ def: grackle(), at: i, x: -1, y: 0, hop: 0, peck: 0, wait: 20 + i * 17, face: 1, off: 0, box: null }));
  const sun = [[0.43, 0], [0.62, 0], [0.633, 1]].map(([u, i]) => ({ def: turtle(), u, i, off: 0, neck: 0, box: null })), lucky = { def: squirrel(), k: 0.2, go: 0, rest: 40, face: 1, box: null };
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
  // The turtles sun themselves on the ledges, and slip in when anyone comes near
  function turtles(L, W, cw, t, pointer) {
    const s = 1.35 * L.k;
    for (const b of L.narrow ? sun.slice(0, 1) : sun) {
      const x = W * (L.narrow ? 0.525 : b.u) + b.i * 6 * L.k, y = L.waterY - 5 * L.k - 9 * s;
      if (!b.off && pointer.active && Math.hypot(pointer.x - x - 9 * s, pointer.y - y) < 34 * L.k) { b.off = 170; L.ripples.push({ x: round((x + 9 * s) / cw), y: L.waterRow + 1, age: 2, life: 14, size: 0.8 }); }
      if (b.off) { b.off--; if (b.off < 158) { b.box = null; if (b.off) continue; } }
      if (random() < 0.012) b.neck = 30; if (b.neck) b.neck--;
      b.box = actor(b.def, x, y + (b.off ? (170 - b.off) * 1.2 * L.k : 0), s, { neck: b.neck ? 1 : 0 }, { flip: b.i === 1 });
    }
  }
  // The white squirrel keeps to the grass by the palms
  function squirrels(L, W, still) {
    const s = (L.narrow ? 1.1 : 1.45) * L.k, q = lucky, [x0, x1] = L.narrow ? [0.03, 0.2] : [0.305, 0.36];
    if (q.rest > 0) { if (!still) q.rest--; } else if (abs(q.go - q.k) < 0.03) { q.rest = 50 + random() * 120; q.go = random(); } else { q.face = q.go > q.k ? 1 : -1; q.k += q.face * 0.028; }
    const run = q.rest > 0 ? 0 : 1, hop = run ? abs(sin(q.k * 40)) * 5 * L.k : 0;
    q.box = actor(q.def, W * (x0 + (x1 - x0) * q.k), L.waterY - (L.narrow ? 34 : 4) * L.k - 15 * s - hop, s, { run: hop > 2 * L.k ? 1 : 0 }, { flip: q.face > 0 });
  }
  return {
    // The ones that are painted
    herd(L, { W, H, cw, t, pointer, still }) { turtles(L, W, cw, t, pointer); squirrels(L, W, still); tauros(L, W, t, still); grackles(L, W, H, t, pointer); },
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
    lucky(p) { const b = lucky.box; if (!b || p.x < b[0] - 6 || p.x > b[0] + b[2] + 6 || p.y < b[1] - 6 || p.y > b[1] + b[3] + 6) return false; lucky.rest = 0; lucky.go = lucky.k > 0.5 ? 0 : 1; return true; },
    poke() { T.stomp = 30; T.vx = 0; emote(T, "!", 18); },
    tauros: T,
  };
}
