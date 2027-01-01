// The dive's secrets: the three faces asleep over the ruins' door, items glinting on the reef's ledges, and the
// whirlpool LUGIA rises out of. Everything here is typed in characters except LUGIA itself
import { LUGIA, HUNTAIL, GOREBYSS, MILOTIC, CLAMPERL, FEEBAS, RELICANTH, loadCast, makeShiny } from "./cast.js";
import { MOVES } from "./moves.js";
import { twinkle } from "./mega.js";

const TAU = Math.PI * 2, clamp = (v) => Math.max(0, Math.min(1, v)), ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
const noise = (i) => { const v = Math.sin(i * 127.1) * 43758.5; return v - Math.floor(v); };
const blend = (a, b, t) => (Math.round(a[0] + (b[0] - a[0]) * t) << 16) | (Math.round(a[1] + (b[1] - a[1]) * t) << 8) | Math.round(a[2] + (b[2] - a[2]) * t);
const wants = (q) => new URLSearchParams(location.search).get(q);

// The three who wake up over the door (js/door.js draws them), and when
const REGIS = [{ id: 377, name: "REGIROCK", at: 52 }, { id: 378, name: "REGICE", at: 64 }, { id: 379, name: "REGISTEEL", at: 76 }];
const GATE_END = 110;

const ITEMS = [
  { name: "DEEP SEA TOOTH", art: ["/^|", "| /", "|/ "], rgb: 0xf4f0dc, use: [CLAMPERL, HUNTAIL], line: "CLAMPERL seems to want it..." },
  { name: "PRISM SCALE", art: [" ^ ", "<#>", " v "], rgb: 0xff9fd6, use: [FEEBAS, MILOTIC], line: "FEEBAS seems to want it..." },
  { name: "RARE CANDY", art: [" _ ", ">O<", " ~ "], rgb: 0x9fd0ff, use: [null, undefined], line: "The next Pokémon you click will evolve!" },
  { name: "DEEP SEA SCALE", art: [".-.", "(%)", "'-'"], rgb: 0xffb3c8, use: [CLAMPERL, GOREBYSS], line: "CLAMPERL seems to want it..." },
  { name: "BIG PEARL", art: [".-.", "( )", "'-'"], rgb: 0xffffff, line: "It's a big, beautiful pearl." },
];
const OPEN = 46; // (how long finding one takes, from the flare to the item fading)

const RISE = 190; // (the whirlpool's whole scene)

export function createSecrets(G, { moves, say, sfx, card, burst, light, redraw, calm, shake, shock, scare, shoals, bg, shiny, wall }) {
  let H = 1, k = 1, tick = 0, top = 0;
  const gate = { n: wants("regi") != null ? 0 : -1, relicanth: false, wailord: false, seen: false, told: false, box: null, x: 0, y: 0 };
  const balls = ITEMS.map((item) => ({ item, x: 0, wy: 0, n: -1, done: false, box: null }));
  const pool = { n: -1, wait: wants("legend") === "lugia" ? 0 : 500 + Math.random() * 900, depth: 0.478, box: null, body: null, asked: false };

  function layout(height, scale, ledges) {
    H = height; k = Math.max(0.82, scale);
    // Spread down the ledges that nobody sits on
    const free = ledges.filter((l) => !l.bed && !l.sitter && l.to - l.from >= 4).sort((a, b) => a.wy - b.wy);
    balls.forEach((b, i) => {
      const l = free.splice(Math.floor((i / balls.length) * free.length), 1)[0];
      if (l) { l.coral = null; const c = (l.from + l.to) / 2; b.x = Math.round(l.side ? G.cols - c : c); b.wy = l.wy - 1; }
      // (or on a shelf of its own, out from the rock)
      b.shelf = l ? 0 : i % 2 ? 1 : -1;
      if (!l) { b.wy = Math.round((0.285 + 0.067 * i) * H / G.ch); const c = wall(b.wy, i % 2) + 6; b.x = Math.round(i % 2 ? G.cols - 1 - c : c); }
    });
  }

  /* ---------- The three over the door: shining a light on RELICANTH and WAILORD wakes them ---------- */
  function found(who) {
    if (gate[who] || gate.n >= 0) return;
    gate[who] = true;
    if (gate.relicanth && gate.wailord) { say("Something rumbled over by the sunken ruins...", 4500); sfx("thunder"); shake(5); }
    else if (gate.seen) { say("One of the seals on the ancient door lit up!", 3500); sfx("sonar"); }
  }
  function stepGate() {
    const near = gate.box && gate.box[1] > -20 && gate.box[1] + gate.box[3] < G.H + 20;
    if (near && gate.n < 0 && gate.relicanth && gate.wailord) {
      if (calm()) { gate.n = GATE_END; say("REGIROCK, REGICE and REGISTEEL are awake over the door!", 5000); return; }
      gate.n = 0;
    }
    if (gate.n < 0 || gate.n >= GATE_END || !near) return;
    if (calm()) { gate.n = GATE_END; return; }
    const n = ++gate.n, [x, y, w, h] = gate.box;
    if (n === 2) { say("The faces over the door are waking up!", 4500); sfx("thunder"); }
    if (n > 8 && n < 44) { shake(4); if (n % 3 === 0) burst([x + Math.random() * w, y + h, 1, 1], 2, top); }
    for (const r of REGIS) if (n === r.at) { sfx("sonar"); shake(5); }
    if (n === 90) { shake(12); shock(x + w / 2, y + h / 2, 14); sfx("mega"); say("REGIROCK, REGICE and REGISTEEL woke up!", 5000); }
  }
  // (over the dark, so they shine in it)
  function glowGate(ctx, t) {
    if (!gate.box || gate.n < 8) return;
    const [x, y, w, h] = gate.box, mid = x + w / 2, show = ease((gate.n - 8) / 16) * (gate.n < GATE_END ? 1 - 0.75 * ease((gate.n - 84) / 24) : 0.25);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const warm = ctx.createRadialGradient(mid, y + h, 0, mid, y + h, w * 1.1);
    warm.addColorStop(0, `rgba(255, 196, 96, ${(0.5 * show).toFixed(3)})`); warm.addColorStop(1, "rgba(255, 160, 60, 0)");
    ctx.fillStyle = warm; ctx.fillRect(mid - w * 1.2, y + h - w * 1.2, w * 2.4, w * 1.4);
    if (gate.n < GATE_END) for (let r = 0; r < 6; r++) { // (beams through the gap)
      const a = -Math.PI * (0.16 + 0.136 * r) + Math.sin(t * 0.07 + r * 2) * 0.05, len = w * (1.5 + noise(r)), g = ctx.createLinearGradient(mid, y + h * 0.6, mid + Math.cos(a) * len, y + h * 0.6 + Math.sin(a) * len);
      g.addColorStop(0, `rgba(255, 222, 140, ${(0.34 * show).toFixed(3)})`); g.addColorStop(1, "rgba(255, 190, 90, 0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(mid, y + h * 0.7); ctx.lineTo(mid + Math.cos(a - 0.06) * len, y + h * 0.6 + Math.sin(a - 0.06) * len); ctx.lineTo(mid + Math.cos(a + 0.06) * len, y + h * 0.6 + Math.sin(a + 0.06) * len); ctx.fill();
    }
    ctx.restore();
  }

  /* ---------- Hidden items: each glints on its ledge; clicking the glint finds it ---------- */
  function openBall(b) {
    if (b.n >= 0 || b.done) return;
    sfx("pop");
    if (calm()) { b.done = true; take(b); redraw(); return; }
    b.n = 0;
  }
  function take(b) {
    const { name, use, line } = b.item;
    say(`Found a ${name}! ${line}`, 5000); sfx("caught");
    if (use) setTimeout(() => shoals.give(...use), 1600);
  }
  function stepBalls() {
    for (const b of balls) if (b.n >= 0 && !b.done) {
      b.n++;
      if (b.n === 10) { take(b); if (b.box) { burst(b.box, 10, top); shock(b.x * G.cw, b.wy * G.ch - top, 4); } }
      if (b.n >= OPEN) b.done = true;
    }
  }
  function drawBalls(t) {
    const day = light(), gold = [day ? 0x5a3c00 : 0xffffff, day ? 0x8a5a00 : 0xffe9a0, day ? 0x9a6a10 : 0xffd36e];
    for (const b of balls) {
      b.box = null;
      const y = Math.round(b.wy - top / G.ch) - 3, x = b.x;
      if (y > G.rows + 4 || y < -12) continue;
      if (b.shelf) for (let j = 0; j < 4; j++) for (let i = -6; i <= 6 - j * 3; i++) {
        const c = blend(bg(), day ? [58, 96, 112] : [70, 128, 140], j ? 0.72 : 0.95);
        G.putRgb(x - i * b.shelf * -1, y + 4 + j, j ? "#%:."[(i + 12 + j * 3) % 4] : "=", c);
      }
      if (b.done) continue;
      const n = b.n < 0 ? 0 : b.n + (t % 1), fade = clamp((OPEN - n) / 8);
      b.box = [(x - 5) * G.cw - 6, y * G.ch - 10, 11 * G.cw + 12, 4 * G.ch + 20];
      // A glint where the item lies; it flares up when it's found
      if (n < 9) { twinkle(t, x, y + 2, G.putRgb, (i) => gold[Math.min(2, i)], 1.1 + n * 0.32); continue; }
      // Light fans out of it, and the item floats up, turning
      for (let r = 0; r < 11; r++) {
        const a = -Math.PI * (0.08 + (0.84 * r) / 10) + n * 0.02, len = Math.min(16, (n - 9) * 2) * fade;
        for (let i = 3; i < len; i++) if ((i + r + Math.floor(n)) % 3) G.putRgb(x + Math.cos(a) * i * 1.8, y + 1 + Math.sin(a) * i * 0.8, i < len * 0.5 ? "*" : ".", day ? 0xb07a10 : 0xffe9a0);
      }
      const up = ease((n - 9) / 14) * 9, turn = Math.cos(n * 0.3);
      b.item.art.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== " ") G.putRgb(x + (i - 1) * (Math.abs(turn) > 0.35 ? 1 : 0), y - up + j + 1, Math.abs(turn) > 0.35 ? ch : "|", day ? blend([0, 0, 0], [b.item.rgb >> 16, (b.item.rgb >> 8) & 255, b.item.rgb & 255], 0.62) : b.item.rgb); }));
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + n * 0.13; G.putRgb(x + Math.cos(a) * 6, y - up + 2 + Math.sin(a) * 2.6, "+", day ? 0x1d6f86 : 0xffffff); }
    }
  }

  /* ---------- The whirlpool: a slow swirl hangs in the arch's water. Clicking it (or waiting
     long enough beside it) winds it up, and LUGIA rises through the middle ---------- */
  const spinAt = () => ({ x: G.W * 0.5, y: pool.depth * H - top });
  function wind() {
    if (pool.n >= 0 || pool.asked) return false;
    pool.asked = true;
    loadCast([LUGIA]).then(() => {
      pool.asked = false;
      if (!LUGIA.img.naturalWidth) { pool.wait = 1e9; say("The water settled down again.", 3000); return; }
      if (shiny() && !LUGIA.shiny) makeShiny(LUGIA);
      if (calm()) { pool.n = 120; say("LUGIA is resting in the whirlpool.", 4500); redraw(); return; }
      pool.n = 0;
      say("The water is starting to swirl...", 4000); sfx("surf"); scare();
    });
    return true;
  }
  function stepPool() {
    const { x, y } = spinAt(), near = y > G.H * 0.2 && y < G.H * 0.8;
    if (pool.n < 0) { if (near && --pool.wait <= 0) wind(); return; }
    if (calm()) return;
    const n = ++pool.n, p = strength(n);
    shoals.swirl(p > 0.05 ? { x, y, p } : null);
    if (n > 20 && n < 108 && n % 2) shake(1.5 + p * 2.5);
    if (n % 2 === 0 && n < 160) burst([x + (Math.random() - 0.5) * G.W * 0.3, y + G.H * 0.2, 1, 1], 1, top);
    if (n === 50) say("Something huge is coming up from below!", 3500);
    if (n === 96) { sfx("cry", "lugia"); say("LUGIA rose out of the whirlpool!", 4000); card("lugia", "LUGIA", 70, "Guardian of the sea"); shake(18); shock(x, y, 18); }
    if (n === 116) { say("LUGIA used AEROBLAST!", 3500); sfx("mega"); shake(10); }
    if (n === 175) card();
    if (n === 162) say("LUGIA swam up toward the light.", 4000);
    if (n >= RISE) { pool.n = -1; pool.wait = 1500; pool.body = null; shoals.swirl(null); }
  }
  const strength = (n) => ease(n / 46) * ease((RISE - 6 - n) / 34);
  // A funnel of streaks, wide at the top; its far side goes behind whoever is in it
  function funnel(t, back) {
    const { x, y } = spinAt();
    if (y < -G.H * 0.7 || y > G.H * 1.7) return;
    const p = pool.n < 0 ? 0 : calm() ? 0.6 : strength(pool.n + (t % 1)), day = light(), b = bg(), deep = day ? [22, 92, 128] : [92, 170, 246], foam = day ? [255, 255, 255] : [232, 250, 255];
    const R = (4.5 + p * Math.min(G.cols * 0.2, 44)), L = Math.round(6 + p * Math.min(G.rows * 0.62, 44));
    pool.box = p < 0.05 ? [x - R * 1.7 * G.cw, y - L * 0.6 * G.ch, R * 3.4 * G.cw, L * 1.2 * G.ch] : null;
    for (let l = 0; l < L; l++) {
      const f = l / L, r = R * (0.14 + 0.86 * (1 - f) ** 1.7) * (1 + 0.05 * Math.sin(l * 0.7 + t * 0.3)), cx = x / G.cw + Math.sin(l * 0.16 + t * 0.12) * (1 + 3 * p * f), cy = y / G.ch + (f - 0.42) * L, count = Math.ceil(r * 2.6), turn = t * (0.05 + 0.1 * p) * (1 + f * 1.6);
      for (let i = 0; i < count; i++) {
        const a = (i / count) * TAU, s = Math.sin(a);
        if (s < 0 !== back) continue;
        // (streaks, not rings: long arcs that wind down the funnel)
        const q = ((((a - turn) / TAU) * 5 + l * 0.21) % 1 + 1) % 1;
        if (q > 0.3 + 0.24 * p + (l === 0 ? 0.3 : 0)) continue;
        const bright = (1 - q * 1.6) * (back ? 0.5 : 0.95) * (0.45 + 0.55 * Math.max(p, 0.35));
        G.putRgb(cx + Math.cos(a) * r * 1.5, cy + s * r * 0.24, q < 0.07 ? "=" : q < 0.2 ? "~" : "-", blend(b, q < 0.1 ? foam : deep, clamp(bright * 1.25 + 0.2)));
      }
    }
  }
  function drawPool(sub) {
    pool.body = null;
    if (pool.n < 40 || !LUGIA.base) return;
    const { x, y } = spinAt(), n = calm() ? 120 : pool.n + sub, s = Math.min((0.5 * G.W) / LUGIA.w, (0.6 * G.H) / LUGIA.h), w = LUGIA.w * s, h = LUGIA.h * s;
    const up = ease((n - 42) / 56), off = n > 156 ? ((n - 156) / 30) ** 2.2 * G.H * 1.5 : 0, cy = y + (1 - up) * G.H * 0.85 - off + Math.sin(n * 0.11) * 6 * k * up;
    if (cy - h > G.H || cy + h < 0) return;
    const blast = n > 114 && n < 146 ? Math.sin(n * 2.6) * 2 : 0, open = n > 92 && n < 112 ? 0.35 : 1;
    pool.body = G.actor(LUGIA, x - w / 2 + (n > 114 && n < 150 ? Math.min(14, (n - 114) * 2) * k : 0) + blast, cy - h / 2, s, { t: n, amp: open, ph: n * (n > 156 ? 0.55 : 0.24) },
      { rot: n > 156 ? Math.min(0.5, (n - 156) * 0.03) : (1 - up) * 0.25, glow: Math.max(0, 1 - Math.abs(n - 97) / 8) * 0.75 });
  }
  // Everyone clears out while it's still on its way up, a wider space all the time
  const clearing = () => {
    if (pool.n < 0 || pool.n > 70 || !LUGIA.base) return null;
    const { x, y } = spinAt(), s = Math.min((0.5 * G.W) / LUGIA.w, (0.6 * G.H) / LUGIA.h) * ease(pool.n / 40), w = LUGIA.w * s, h = LUGIA.h * s;
    return [x - w / 2, y - h / 2, w, h];
  };
  let blow = { name: "AEROBLAST" };
  function blastPool(t) {
    const b = pool.body, n = pool.n + (t % 1), name = "AEROBLAST";
    if (b && !calm() && n > 114 && n < 114 + MOVES[name][0]) moves.play(blow, n - 114, { x: b[0] + b[2] / 2, y: b[1] + b[3] / 2, w: b[2], h: b[3], d: -1, mx: b[0] + b[2] * 0.19, my: b[1] + b[3] * 0.37 });
    else if (n < 114) blow = { name };
  }
  function glowPool(ctx, t) {
    const b = pool.body;
    if (!b) return;
    const x = b[0] + b[2] / 2, y = b[1] + b[3] / 2, r = b[2] * 0.75, v = 0.1 + 0.05 * Math.sin(t * 0.2) + Math.max(0, 1 - Math.abs(pool.n - 98) / 12) * 0.4, g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(214, 236, 255, ${v.toFixed(2)})`); g.addColorStop(1, "rgba(150, 196, 255, 0)");
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  const inBox = (b, p) => b && p.x >= b[0] && p.x <= b[0] + b[2] && p.y >= b[1] && p.y <= b[1] + b[3];
  return {
    layout, found, pool, clearing, gate, balls, enter() {},
    seen() { gate.seen = true; },
    step(at) { tick++; top = at; stepGate(); stepBalls(); stepPool(); },
    // (with reduced motion nothing ticks, so a door that's ready opens as it's drawn)
    still(at) { top = at; stepGate(); },
    back(at, t) { top = at; funnel(t, true); },
    body: drawPool,
    blast: blastPool,
    front(t) { funnel(t, false); drawBalls(t); },
    light() {
      const p = gate.n < 0 ? 0 : ease((gate.n - 4) / 20);
      return gate.box && p > 0.01 ? { x: gate.box[0] + gate.box[2] / 2, y: gate.box[1] + gate.box[3] / 2, r: gate.box[2] * 1.5, p: p * 0.92 } : null;
    },
    glow(ctx, t) { glowGate(ctx, t); glowPool(ctx, t); },
    // Everything else dims a little around LUGIA
    spot() {
      if (pool.n < 0 || calm()) return null;
      const { x, y } = spinAt();
      return { x, y, r: Math.min(G.W, G.H) * 0.5, p: 0.5 * strength(pool.n) };
    },
    at(p) {
      const b = balls.find((o) => o.n < 0 && !o.done && inBox(o.box, p));
      if (b) return { box: b.box, hit: () => openBall(b) };
      if (inBox(pool.body, p)) return { box: pool.body, id: 249, name: "LUGIA" };
      const face = gate.box && gate.faces.findIndex((b) => inBox(b, p));
      if (gate.box && face >= 0) return { box: gate.faces[face], ...(gate.n >= GATE_END ? REGIS[face] : { hit: () => say("Three stone faces, fast asleep. The two seals on the door are waiting for RELICANTH and WAILORD...", 5000) }) };
      if (inBox(gate.box, p)) return { box: gate.box, hit: () => this.enter() };
      if (pool.n < 0 && inBox(pool.box, p)) return { box: pool.box, hit: wind };
      return null;
    },
    relic: RELICANTH,
  };
}
