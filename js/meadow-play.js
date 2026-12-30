import { MAGIKARP, REMORAID, FEEBAS, makeShiny, luck, loadCast } from "./cast.js";
// Playing with the valley's visitors, by the pond's rules (js/pond.js): poked, they hop; carried, they
// swing from your fingers; let go, they fall, or fly as far as they were thrown, and land with a bump, a
// splash or a flutter. And a line to cast in the river. Speeds are in pixels a tick, 12 ticks a second
const { sin, cos, abs, min, max, PI, random, floor, ceil, hypot, sign, pow } = Math;
const clamp = (n, a, b) => max(a, min(b, n));
const spring = (o, key, to, stiff, damp, dt) => { const v = key + "V"; o[v] = ((o[v] || 0) + (to - (o[key] || 0)) * stiff * dt) * pow(damp, dt); return (o[key] = (o[key] || 0) + o[v] * dt); };
const pop = (k) => (k >= 1 ? 1 : 1 + 2.7 * pow(k - 1, 3) + 1.7 * pow(k - 1, 2));

const CARRIED = [
  "WOOPER is dangling happily.", "LEAFEON tucked its paws in.", "SHAYMIN curled up in your hand.", "CELEBI is giggling.", "Oof! BULBASAUR is heavier than it looks.",
  "CHIKORITA is kicking its feet.", "TURTWIG pulled its legs in. It weighs a lot!", "ROWLET puffed up its feathers.", "WHIMSICOTT weighs almost nothing.",
  "DRAGONAIR coiled up, dripping.", "SWANNA is honking at you!", "BRAVIARY is beating its wings!", "NOCTOWL turned its head right round to look at you.",
];
const HEAVY = [4, 6, 9], FLOATY = [3, 8];
const CATCH = [[MAGIKARP, "MAGIKARP", 0.6], [REMORAID, "REMORAID", 0.3], [FEEBAS, "FEEBAS", 0.1]], LEAP = 30;

// near(m, x, y): where on the ground, clear of the signpost; shore(m): a way out of the water;
// home(m): settled again, wherever it is
export function createPlay({ fx, V, G, A, sfx, splash, dust, wetAt, banks, name, near, shore, perch, guests, home }) {
  const pan = (x) => (x / G.W) * 2 - 1, K = () => fx.big;
  const emote = (m, mark, life = 16) => { m.emo = { mark, life, n: 0 }; };
  const drops = (x, y, n, up = 1) => fx.spray(n, (i, q, r) => ({ x, y, vx: (q - 0.5) * 7, vy: (-1.6 - r * 2.6) * up, g: 0.4, ch: "o.'"[i % 3], c: i % 2 ? "#e4f8ff" : "#8fcdf2", size: 8 + r * 5, life: 10 + r * 6 }));

  function pickup(m) {
    const [x, y, w, h] = m.box;
    m.held = { x: x + w / 2, y: y + h, vx: 0, vy: 0, lift: 0 }; m.toss = null; m.jy = m.jv = 0; m.wring = 0; m.soaked = 0; m.dip = 0;
    m.sq = -0.06; emote(m, "!", 14); V.say(CARRIED[m.id]); sfx("pop", undefined, pan(x));
  }
  // Let go, with the speed it had. Over the meadow it drops to the spot under it; higher up, all the way down
  function release(m, vx, vy) {
    const { x, y, lift, gy } = m.held, cap = 36 * K(); m.held = null;
    m.toss = { mode: m.kind === "sky" ? "flutter" : "fall", t: 0, x, y: y - lift, vx: clamp(vx, -cap, cap), vy: clamp(vy, -cap, cap), top: y - lift, gy: gy ?? near(m, x, y, 1).gy };
    if (m.kind === "sky") sfx("rustle", undefined, pan(x));
  }

  function fall(m, c, dt) {
    const k = K(), airy = FLOATY.includes(m.id) && c.vy > 0;
    c.vy = min(c.vy + (airy ? 1.1 : 4.2) * k * dt, (airy ? 9 : 60) * k);
    c.x += (c.vx + (airy ? sin(c.t * 0.5) * 3 * k : 0)) * dt; c.y += c.vy * dt; c.top = min(c.top, c.y);
    if (c.x < m.w / 2 || c.x > G.W - m.w / 2) { c.x = clamp(c.x, m.w / 2, G.W - m.w / 2); c.vx *= -0.5; }
    spring(m, "sw", clamp(c.vx * 0.02 / k, -0.4, 0.4), 0.18, 0.82, dt);
    if (abs(c.vx) > 3 * k) m.dir = sign(c.vx);
    if (c.y < c.gy) return;
    c.y = c.gy;
    // (never behind the signpost: it bounces clear)
    const at = near(m, c.x, c.gy); if (at.vx) { c.vx = at.vx * k; c.vy = -11 * k; dust(c.x, c.y, m.w, 5); return; }
    wetAt(c.x, c.gy) ? plunge(m, c) : land(m, c);
  }
  function land(m, c) {
    const k = K(), hard = c.vy > 34 * k, x = c.x;
    dust(x, c.gy, m.w, hard ? 14 : 8); sfx(hard ? "knock" : "rustle", undefined, pan(x));
    m.sqV = (m.sqV || 0) + (hard ? 0.17 : 0.09);
    if (m.kind === "river") {
      // It can't stay up here: a moment to think about it, then back in hops
      if (!c.hopped) { emote(m, "?", 18); V.say(m.id === 9 ? "DRAGONAIR is hopping back to the river." : "SWANNA is waddling back to the river."); }
      Object.assign(c, { mode: "hop", wait: c.hopped ? 3 : 14, hopped: true, vx: 0, vy: 0 });
      return;
    }
    if (hard) { m.jv = -c.vy * 0.2; emote(m, "?", 20); V.say(`${name(m)} landed with a thud! It's fine.`); } else emote(m, "note", 16);
    down(m, c);
  }
  function plunge(m, c) {
    const { W, H } = G, k = K(), x = c.x, y = c.gy, high = c.gy - c.top > max(150 * k, H * 0.22), big = min(26, 8 + floor(c.vy / k / 2));
    splash(x, y, m.w * 1.1, big, 0.8 + big / 30); sfx("splash", big, pan(x));
    if (high) for (const d of [-0.4, 0.4]) V.ring((x + d * m.w) / G.cw, y / G.ch);
    m.dipV = (m.dipV || 0) + clamp(c.vy / k * 0.012, 0.08, 0.34);
    if (m.kind === "river") {
      const [l, r] = banks(y / H), room = min(m.w * 0.5, (r - l) * 0.4); c.x = clamp(x, l + room, r - room);
      if (high) surf(m, x, y); else { V.say(`${name(m)} splashed back down.`); emote(m, "note", 18); }
    } else { m.wet = 1; m.in = true; m.soaked = 9; emote(m, "!", 12); V.say(high ? `${name(m)} cannonballed into the river!` : `Splash! ${name(m)} fell in the river.`); }
    down(m, c);
  }
  function down(m, c) { m.x = c.x / G.W; m.y = c.gy / G.H; m.toss = null; m.to = null; m.rest = 260; home(m); }
  // From up high one of the river's own makes a wave, and whoever's by the bank gets wet
  function surf(m, x, y) {
    V.say(`${name(m)} used Surf!`); sfx("surf"); emote(m, "note", 18);
    fx.spray(20, (i, q, r) => ({ x: x + (q - 0.5) * m.w * 1.6, y, vx: (q - 0.5) * 13, vy: -4 - r * 4, g: 0.5, ch: "oO.'"[i % 4], c: i % 2 ? "#eafaff" : "#7fd8ff", size: 17 + r * 13, life: 18 + r * 8, floor: y + 6 }));
    wave = { x, y, w: m.w, t: 0 };
    for (let i = -3; i <= 3; i++) V.ring((x + i * m.w * 0.6) / G.cw, (y + abs(i) * 3) / G.ch);
    V.canvas.parentElement.animate([0, -7, 6, -4, 3, -1, 0].map((d, i) => ({ transform: `translate(${d}px, ${i % 2 ? 3 : -2}px)` })), { duration: 460, easing: "ease-out", composite: "add" });
    for (const o of guests()) if (o.kind === "land" && o.box && !o.held && !o.toss && hypot(o.x * G.W - x, (o.y * G.H - y) * 1.6) < m.w * 2.4) { emote(o, "!", 14); o.wring = 12; }
  }
  function hop(m, c, dt) {
    const k = K(), [l, r] = banks(c.gy / G.H), mid = (l + r) / 2; m.dir = sign(mid - c.x) || 1;
    spring(m, "sw", 0, 0.2, 0.7, dt);
    if ((c.wait -= dt) <= 0) { c.mode = "fall"; c.vy = -14 * k; c.top = c.y; c.vx = m.dir * clamp(abs(mid - c.x) * 0.13, 4 * k, 18 * k); m.sqV = (m.sqV || 0) - 0.06; }
  }
  // A bird beats its wings hard to catch itself, and flies on (NOCTOWL back to its tree)
  function flutter(m, c, dt) {
    const { W, H } = G, k = K(), [px, py] = m.id === 12 ? perch() : [clamp(c.x, W * 0.3, W * 0.92), clamp(c.y, H * 0.2, H * 0.42)], dx = px - c.x, dy = py - c.y, d = hypot(dx, dy) || 1, go = c.t < 8 ? 0 : 1;
    const fast = min(17 * k, d * 0.2 + 2 * k);
    c.vx += ((dx / d) * fast * go - c.vx) * 0.16 * dt; c.vy += ((dy / d) * fast * go + (go ? 0 : 3 * k) - c.vy) * 0.16 * dt;
    c.x = clamp(c.x + c.vx * dt, m.w / 2, W - m.w / 2); c.y += c.vy * dt;
    if (abs(c.vx) > 2 * k) m.dir = sign(c.vx);
    m.fly = min(1, m.fly + 0.3 * dt); m.flap = sin(V.t * 1.7); m.vx = c.vx;
    spring(m, "sw", clamp(c.vx * 0.015 / k, -0.3, 0.3), 0.2, 0.75, dt);
    if (c.y > H * 0.62) {
      if (wetAt(c.x, c.y)) { splash(c.x, c.y, m.w, 9); sfx("splash", 8, pan(c.x)); if (!c.dunk) V.say(`${name(m)} took an unplanned dip.`); emote(m, "!", 14); m.wring = 10; } else dust(c.x, c.y, m.w, 6);
      c.dunk = true; c.y = H * 0.62; c.vy = -9 * k; c.t = max(c.t, 8);
    }
    if (go && d < 6 * k) { m.x = c.x / W; m.y = c.y / H; m.toss = null; m.rest = 60; if (m.id === 12) { m.x = px / W; m.y = py / H; } emote(m, "note", 16); }
  }

  // What's happening to it this tick. True while it's in your hand or in the air
  function step(m, dt) {
    const k = K();
    if (m.emo && (m.emo.n += dt) > m.emo.life) m.emo = null;
    if (m.wring > 0) { m.wring -= dt; if (random() < dt * 0.9) { const [x, y, w, h] = m.box || [0, 0, 0, 0]; drops(x + w * random(), y + h * 0.4 * (1 + random()), 2, 0.6); } }
    spring(m, "sq", m.jv ? clamp(m.jv / k * 0.006, -0.06, 0.05) : 0, 0.32, 0.7, dt);
    if (m.jv || m.jy) { m.jy = (m.jy || 0) + m.jv * dt; m.jv += 2.3 * k * dt; if (m.jy >= 0) { m.sqV = (m.sqV || 0) + min(0.12, m.jv / k * 0.012); m.jy = m.jv = 0; } }
    if (m.dip || m.dipV) { spring(m, "dip", 0, 0.12, 0.84, dt); if (abs(m.dip) + abs(m.dipV) < 0.004) m.dip = m.dipV = 0; }
    if (m.held) {
      const h = m.held, to = near(m, h.x, h.y, 1).gy; h.gy = h.gy ? h.gy + (to - h.gy) * min(1, 0.7 * dt) : to; h.lift += (m.h * 0.2 - h.lift) * min(1, 0.35 * dt);
      spring(m, "sw", clamp(h.vx / k * 0.025, -0.5, 0.5), HEAVY.includes(m.id) ? 0.1 : 0.22, 0.8, dt); h.vx *= pow(0.7, dt); h.vy *= pow(0.7, dt);
      m.fly = min(1, m.fly + 0.3 * dt) * (m.kind === "sky" || m.id === 7 || m.id === 10 ? 1 : 0); m.flap = sin(V.t * 1.4); return true;
    }
    const c = m.toss;
    if (c) { c.t += dt; ({ fall, hop, flutter })[c.mode](m, c, dt); return !!m.toss; }
    if (m.sw || m.swV) { spring(m, "sw", 0, 0.24, 0.72, dt); if (abs(m.sw) + abs(m.swV) < 0.003) m.sw = m.swV = 0; }
    if (m.soaked) {
      if (m.in) { if (m.soaked > 1 && (m.soaked = max(1, m.soaked - dt)) === 1) { m.to = shore(m); m.keen = 1.3; } }
      else if (m.wet < 0.5) { m.soaked = 0; m.wring = 14; sfx("rustle", undefined, pan(m.x * G.W)); V.say(`${name(m)} climbed out and shook itself off.`); }
    }
    return false;
  }
  // (in ticks, so a slow frame doesn't fling anybody)
  const tick = (m, dt) => { let on = false; for (let left = dt; left > 0; left -= 1) on = step(m, min(1, left)); return on; };
  // Where it is while it's off the ground, and the spot under it
  const where = (m) => (m.held ? { x: m.held.x, y: m.held.y - m.held.lift, gy: m.held.gy ?? near(m, m.held.x, m.held.y, 1).gy } : m.toss);

  function poke(m, x, y) {
    if (m.held || m.toss) return;
    if (!m.jv && !m.jy) { m.jv = -9.5 * K(); m.sqV = (m.sqV || 0) - 0.06; }
    emote(m, "note", 20); glint(x ?? m.box[0] + m.box[2] / 2, y ?? m.box[1] + m.box[3] * 0.3);
  }
  const glint = (x, y) => fx.spray(5, (i, q, r) => ({ x: x + (q - 0.5) * 26, y: y - r * 12, vx: (q - 0.5) * 2, vy: -0.6 - r, ch: i % 2 ? "+" : "*", c: i % 2 ? "#fff3b0" : "#ffffff", size: 10 + r * 7, life: 7 + r * 5, grow: 1 }));

  // ---------- Fishing: cast, wait for the bite, click in time ----------
  let line = null, ready = false, wave = null;
  function castAt(x, y) {
    if (!ready) loadCast(CATCH.map((c) => c[0])).then(() => { ready = true; });
    line = { x, y, state: "wait", t: 0, wait: 30 + random() * 45 }; splash(x, y, 20, 5, 0.7); V.say("You cast your line...");
  }
  function hook() {
    if (line.state === "leap") return;
    if (line.state === "wait") { V.say("Not even a nibble..."); line = null; return; }
    let r = random(), c = CATCH[0]; for (const q of CATCH) if ((r -= q[2]) < 0) { c = q; break; }
    const [def, who] = c, shiny = luck.all || random() < 1 / 16; if (shiny) makeShiny(def); def.shiny = shiny;
    Object.assign(line, { state: "leap", t: 0, def, who, dir: random() < 0.5 ? -1 : 1 });
    splash(line.x, line.y, 40, 14, 1.2); sfx("caught"); V.say(`You fished up a ${who}!${shiny ? " It's shiny!" : who === "FEEBAS" ? " They're hard to find." : ""}`);
    for (const m of guests()) if (m.kind === "land" && m.box && !m.act && !m.held && !m.toss) { emote(m, "!", 16); m.jv = -7 * K(); }
  }
  function fish(dt) {
    if (wave && (wave.t += dt) > 20) wave = null;
    if (!line) return;
    const f = line, was = f.t, every = (n) => floor(f.t / n) !== floor(was / n); f.t += dt;
    if (f.state === "wait") { if (every(26)) V.ring(f.x / G.cw, f.y / G.ch); if (f.t >= f.wait && ready) { f.state = "bite"; f.t = 0; V.say("Oh! A bite!"); sfx("bite"); } }
    else if (f.state === "bite") { if (every(4)) V.ring(f.x / G.cw, f.y / G.ch); if (f.t > 20) { V.say("The Pokémon got away..."); line = null; } }
    else if (f.t >= LEAP) { splash(f.x + 45 * K() * f.dir, f.y, 40, 12); sfx("splash", 8, pan(f.x)); line = null; }
  }
  function drawLine() {
    // (the wave rolling out all round, as far as the banks: dark water behind the crest, foam along it)
    if (wave) for (const [lag, tall] of [[0, 1], [0.24, 0.6]]) {
      const q = wave.t / 20 - lag; if (q <= 0) continue;
      const R = wave.w * (0.45 + q * 1.5), high = 15 * K() * tall * (1 - q), a = min(1, (1 - q) * 1.8);
      let run = [];
      const lay = (back) => { if (run.length > 2) { fx.now({ at: run, band: max(4, high), c: "#4b9ad6", a: 0.85 * a, back }); fx.now({ at: run.map(([x, y]) => [x, y - high * 0.45]), band: max(3, high * 0.42), c: "#eefaff", a, back }); } run = []; };
      for (const back of [true, false]) { for (let i = 0; i <= 28; i++) { const u = (back ? PI : 0) + i / 28 * PI, x = wave.x + cos(u) * R, y = wave.y + sin(u) * R * 0.27; if (wetAt(x, y)) run.push([x, y - high * 0.5 + sin(i * 1.7 + wave.t * 0.5) * 1.5]); else lay(back); } lay(back); }
    }
    if (!line) return;
    const f = line, k = K();
    if (f.state === "leap") {
      const u = f.t / LEAP, s = 128 * k / max(f.def.w, f.def.h), w = f.def.w * s, h = f.def.h * s, x = f.x - w / 2 + (u - 0.5) * 90 * k * f.dir, y = f.y - h * 0.6 - sin(u * PI) * 110 * k;
      A.actor(f.def, x, y, s, { t: V.t }, { flip: f.dir > 0, mid: true, rot: (u - 0.5) * 1.4 * f.dir });
      if (f.def.shiny && random() < 0.4) glint(x + w * random(), y + h * random());
      if (u < 0.35 && random() < 0.6) drops(x + w / 2, y + h, 2, 0.2);
      return;
    }
    const bite = f.state === "bite", dip = bite ? 5 + 5 * sin(f.t * 3) : 1.6 * sin(V.t * 0.3), wide = 15 * k;
    fx.now({ x: f.x, y: f.y - 66 * k + dip, prop: "line", wide, c: "#eef4f6" });
    fx.prop("float", f.x, f.y - 4 * k + dip, wide, "#e8493f", { rot: 0.16 * sin(V.t * 0.22) });
    if (bite) fx.prop('"!', f.x, f.y - 74 * k, 56 * k * pop(min(1, f.t / 4)), "#ff6a5e", { c2: "#ffffff" });
  }
  // The mark over somebody's head
  function marks(m) {
    if (!m.emo || !m.box) return;
    const { mark, n, life } = m.emo, wide = 46 * K() * pop(min(1, n / 3)) * min(1, (life - n) / 3), [x, y, w] = m.box; if (wide < 4) return;
    fx.prop('"' + mark, clamp(x + w * 0.62, 30, G.W - 30), max(34, y - wide * 0.62), wide, { "!": "#ff6a5e", "?": "#3f8fe0" }[mark] || "#3a9d6a", { c2: "#ffffff" });
  }
  return {
    pickup, release, tick, where, poke, glint, emote, marks, fish, drawLine, castAt, hook,
    get line() { return line; }, get lively() { return !!wave || line?.state === "leap" || guests().some((m) => m.held || m.toss || m.jv || m.dip || m.wring > 0); },
    clear() { line = wave = null; for (const m of guests()) { m.toss = null; m.jy = m.jv = m.dip = m.sw = m.wring = 0; } },
  };
}
