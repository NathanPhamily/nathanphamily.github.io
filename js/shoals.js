// The rest of the dive's neighborhood: Pokémon that live down here in groups, passing at their
// own depths between the big swimmers in deep.js. They part around the pointer and dart off
// when clicked. CORSOLA and CLAMPERL sit on the reef's ledges and the sand
import { shineAt } from "./ascii.js";
import { MAGIKARP, REMORAID, FEEBAS, WISHIWASHI, HORSEA, WAILMER, CHINCHOU, RELICANTH, CORSOLA, CLAMPERL, LANTURN, GYARADOS, SEADRA, KINGDRA, MILOTIC, OCTILLERY, HUNTAIL, GOREBYSS, SHARPEDO, MEGA_GYARADOS, MEGA_SHARPEDO, makeShiny, loadCast } from "./cast.js";
import { EVOLVE, MEGA, WANE, REACH, LIGHT, glowAt, evolvedShape, evolvePaint, megaPose, megaPaint, megaTrail, hint } from "./mega.js";
import { MOVES, moveBody } from "./moves.js";
import { nudge } from "./space.js";
import { within, onBody, frontmost } from "./grab.js";

const DEX = new Map([[MAGIKARP, [129, "MAGIKARP"]], [REMORAID, [223, "REMORAID"]], [FEEBAS, [349, "FEEBAS"]], [WISHIWASHI, [746, "WISHIWASHI"]], [HORSEA, [116, "HORSEA"]],
  [WAILMER, [320, "WAILMER"]], [CHINCHOU, [170, "CHINCHOU"]], [RELICANTH, [369, "RELICANTH"]], [CORSOLA, [222, "CORSOLA"]], [CLAMPERL, [366, "CLAMPERL"]],
  [LANTURN, [171, "LANTURN"]], [GYARADOS, [130, "GYARADOS"]], [SEADRA, [117, "SEADRA"]], [KINGDRA, [230, "KINGDRA"]], [MILOTIC, [350, "MILOTIC"]], [OCTILLERY, [224, "OCTILLERY"]],
  [HUNTAIL, [367, "HUNTAIL"]], [GOREBYSS, [368, "GOREBYSS"]], [SHARPEDO, [319, "SHARPEDO"]], [MEGA_GYARADOS, [130, "MEGA GYARADOS"]], [MEGA_SHARPEDO, [319, "MEGA SHARPEDO"]]]);
// What each grows into, and how much wider it gets
const GROWS = new Map([[MAGIKARP, [[GYARADOS], 1.9]], [REMORAID, [[OCTILLERY], 1.5]], [FEEBAS, [[MILOTIC], 1.9]], [HORSEA, [[SEADRA], 1.35]], [SEADRA, [[KINGDRA], 1.3]],
  [CHINCHOU, [[LANTURN], 1.45]], [CLAMPERL, [[HUNTAIL, GOREBYSS], 1.9]]]);
// Each one's move
const KNOWS = new Map([[MAGIKARP, ["SPLASH", "FLAIL"]], [FEEBAS, ["SPLASH", "FLAIL"]], [REMORAID, ["BUBBLE BEAM", "AURORA BEAM"]], [WISHIWASHI, ["WATER GUN", "AQUA TAIL"]], [HORSEA, ["WATER GUN", "TWISTER"]], [SEADRA, ["BUBBLE BEAM", "HYDRO PUMP"]],
  [KINGDRA, ["TWISTER", "DRAGON PULSE"]], [GYARADOS, ["HYDRO PUMP", "CRUNCH"]], [MEGA_GYARADOS, ["HYPER BEAM", "CRUNCH"]], [SHARPEDO, ["AQUA JET", "CRUNCH"]], [MEGA_SHARPEDO, ["CRUNCH", "AQUA JET"]], [MILOTIC, ["AQUA RING", "WATER PULSE"]],
  [OCTILLERY, ["OCTAZOOKA", "AURORA BEAM"]], [CHINCHOU, ["DISCHARGE", "BUBBLE BEAM"]], [LANTURN, ["DISCHARGE", "BUBBLE BEAM"]], [RELICANTH, ["ANCIENT POWER", "YAWN"]], [HUNTAIL, ["CRUNCH", "WHIRLPOOL"]], [GOREBYSS, ["WATER PULSE", "WHIRLPOOL"]],
  [WAILMER, ["HYDRO PUMP", "WATER SPOUT"]], [CORSOLA, ["RECOVER", "SPIKE CANNON"]], [CLAMPERL, ["CLAMP", "WATER GUN"]]]);
const turns = new Map(), pick = (def) => { const n = turns.get(def) || 0; turns.set(def, n + 1); return KNOWS.get(def)?.[n % 2]; };
// Where each one's mouth is on its picture: how far to the front of the middle, and how far up (1 is the edge)
const MOUTHS = new Map([[HORSEA, [0.86, 0.42]], [SEADRA, [0.9, 0.4]], [KINGDRA, [0.94, 0.42]], [GYARADOS, [0.72, 0.1]], [MEGA_GYARADOS, [0.78, -0.42]], [MILOTIC, [0.5, 0.62]], [OCTILLERY, [0.3, 0.36]], [SHARPEDO, [0.62, 0.06]], [MEGA_SHARPEDO, [0.7, 0.06]], [HUNTAIL, [0.72, -0.3]], [GOREBYSS, [0.86, 0.02]], [CORSOLA, [0.4, 0]], [CLAMPERL, [0.4, 0.1]], [LANTURN, [0.8, -0.2]]]);
// How far each body waves as it swims (a share of its width), and which hang upright
const WAVES = new Map([[GYARADOS, 0.1], [MEGA_GYARADOS, 0.09], [HUNTAIL, 0.1], [GOREBYSS, 0.1], [RELICANTH, 0.06], [SHARPEDO, 0.05], [MEGA_SHARPEDO, 0.05], [MILOTIC, 0.045], [WAILMER, 0.035]]);
const UPRIGHT = new Set([SEADRA, KINGDRA, OCTILLERY]);
// How they get along: who hunts whom, who spars, who dances, who signals with its lights. And
// how they take to somebody's pointer: the small ones keep away, the curious ones come and look
const HUNTERS = new Set([SHARPEDO, MEGA_SHARPEDO, GYARADOS, MEGA_GYARADOS, HUNTAIL]), SMALL = new Set([REMORAID, WISHIWASHI, MAGIKARP, FEEBAS]);
const FIGHTERS = new Set([...HUNTERS, KINGDRA, OCTILLERY]), DANCERS = new Set([MILOTIC, GOREBYSS, HORSEA, SEADRA]), GLOWERS = new Set([CHINCHOU, LANTURN]);
const SCENES = {
  chase: [54, (a, b) => `${a} is chasing ${b}!`], tag: [88, (a) => `The ${a} are playing tag.`], duel: [112, (a, b) => `${a} and ${b} are sparring!`],
  dance: [104, (a, b) => (a === b ? `Two ${a} are dancing together.` : `${a} and ${b} are dancing together.`)], signal: [94, (a, b) => (a === b ? `Two ${a} are flashing their lights at each other.` : `${a} and ${b} are flashing their lights at each other.`)],
  show: [90, (a, b) => (a === b ? `One ${a} is showing off for the other.` : `${a} is showing off for ${b}.`)],
};
function sceneFor(a, b) {
  if (HUNTERS.has(a) && SMALL.has(b)) return "chase";
  if (FIGHTERS.has(a) && FIGHTERS.has(b)) return "duel";
  if (GLOWERS.has(a) && GLOWERS.has(b)) return "signal";
  if (SMALL.has(a) && a === b) return "tag";
  return DANCERS.has(a) && !SMALL.has(b) && !HUNTERS.has(b) ? "dance" : "show";
}
const nameOf = (def) => DEX.get(def)[1];
// Who, how many, how deep (a share of the dive), how wide each one is, how fast, which way, how they swim
const GROUPS = [
  [MAGIKARP, 3, 0.028, 128, 0.7, -1, "flop"],
  [REMORAID, 5, 0.097, 80, 1.7, 1, "dart"],
  [WAILMER, 1, 0.12, 170, 0.45, -1, "drift"],
  [FEEBAS, 2, 0.151, 108, 0.6, 1, "drift"],
  [WISHIWASHI, 5, 0.196, 70, 1.3, -1, "dart"],
  [MAGIKARP, 3, 0.25, 120, 0.8, 1, "flop"],
  [HORSEA, 3, 0.293, 92, 0.5, -1, "drift"],
  [WAILMER, 1, 0.331, 165, 0.45, 1, "drift"],
  [WISHIWASHI, 5, 0.356, 66, 1.4, 1, "dart"],
  [GYARADOS, 1, 0.399, 300, 0.9, -1, "roam", { def: MEGA_GYARADOS, grow: 1.32, light: "gyarados" }],
  [OCTILLERY, 1, 0.409, 150, 0.6, 1, "roam"],
  [HORSEA, 2, 0.42, 96, 0.5, 1, "drift"],
  [REMORAID, 5, 0.451, 76, 1.6, -1, "dart"],
  [SHARPEDO, 1, 0.546, 200, 1.7, 1, "roam", { def: MEGA_SHARPEDO, grow: 1.3, light: "sharpedo" }],
  [CHINCHOU, 3, 0.511, 112, 0.6, 1, "drift"],
  [MILOTIC, 1, 0.609, 220, 0.6, -1, "roam"],
  [GOREBYSS, 1, 0.641, 170, 0.8, 1, "roam"],
  [RELICANTH, 2, 0.695, 176, 0.45, -1, "drift"],
  [CHINCHOU, 4, 0.747, 100, 0.5, -1, "drift"],
  [KINGDRA, 1, 0.779, 190, 0.6, 1, "roam"],
  [RELICANTH, 2, 0.81, 190, 0.4, 1, "drift"],
  [CHINCHOU, 3, 0.859, 96, 0.55, 1, "drift"],
  [RELICANTH, 1, 0.9, 170, 0.4, -1, "drift"],
];
// Who else turns up at each depth, once the ones above have swum off: from, to, how many, how wide, how fast, how
const LIVES = [
  [MAGIKARP, 0, 0.297, 3, 124, 0.75, "flop"], [WAILMER, 0.046, 0.446, 1, 165, 0.45, "drift"], [REMORAID, 0.028, 0.489, 5, 78, 1.6, "dart"], [FEEBAS, 0.055, 0.356, 2, 110, 0.65, "drift"],
  [WISHIWASHI, 0.129, 0.554, 6, 68, 1.35, "dart"], [HORSEA, 0.111, 0.467, 3, 94, 0.55, "drift"], [SEADRA, 0.254, 0.619, 1, 140, 0.8, "roam"],
  [OCTILLERY, 0.306, 0.554, 1, 150, 0.6, "roam"], [CHINCHOU, 0.424, 1, 3, 104, 0.55, "drift"], [MILOTIC, 0.446, 0.765, 1, 215, 0.65, "roam"],
  [GOREBYSS, 0.489, 0.825, 1, 170, 0.8, "roam"], [HUNTAIL, 0.533, 0.885, 1, 180, 0.85, "roam"], [RELICANTH, 0.554, 1, 2, 178, 0.45, "drift"], [KINGDRA, 0.619, 0.885, 1, 190, 0.65, "roam"],
];
const PACE = 1.6; // (how briskly the near ones swim)
const mix = (a, b, t) => a + (b - a) * t, cap = (v, most) => Math.max(-most, Math.min(most, v));

// Larking about between moves: how long, and what it does to the body (as in js/moves.js)
const bend = (p) => Math.sin(p * Math.PI), TURN = Math.PI * 2, glide = (p) => p * p * (3 - 2 * p);
const LARKS = {
  loop: [30, (p) => { const a = TURN * glide(p); return { x: Math.sin(a) * 0.55, y: -(1 - Math.cos(a)) * 0.6, r: -a }; }],
  roll: [22, (p) => ({ y: -0.12 * bend(p), sy: Math.max(0.35, Math.abs(Math.cos(p * TURN))), r: -0.12 * bend(p) })],
  wiggle: [26, (p) => ({ r: 0.24 * Math.sin(p * 34) * bend(p), x: 0.05 * Math.sin(p * 34) * bend(p) })],
  nod: [24, (p) => ({ r: 0.3 * Math.sin(p * TURN * 2) * bend(p), y: 0.06 * Math.sin(p * TURN * 2) })],
  spin: [26, (p) => ({ x: 0.3 * Math.sin(p * TURN) * bend(p), y: -0.35 * bend(p), r: 0.35 * Math.sin(p * TURN * 2) * bend(p) })],
  blow: [28, (p) => ({ r: -0.2 * bend(p), sx: 1 + 0.07 * Math.sin(p * 40) * bend(p), sy: 1 - 0.07 * Math.sin(p * 40) * bend(p) })],
};
const larkBody = ({ kind, n }, sub) => ({ x: 0, y: 0, r: 0, sx: 1, sy: 1, ...LARKS[kind][1](Math.min(1, (n + sub) / LARKS[kind][0])) });

export function createShoals(G, { moves, say, sfx, burst, redraw, calm, quiet, shake, shock, others = () => [] }) {
  let groups = [], sitters = [], H0 = 1, W = 0, k = 1, tick = 0;
  // (a shiny swimmer in deep.js shares its art with the ones here, and it should be the only one)
  const actor = (def, own, ...a) => { const was = def.shiny; def.shiny = own; const box = G.actor(def, ...a); def.shiny = was; return box; };
  const all = { shiny: false };
  // (about one in thirty down here is a shiny: it shows as it comes near, and gives off a glint now and then)
  const isLucky = (m, def) => { if (all.shiny || (m.lucky ??= Math.random() < 1 / 30)) { makeShiny(def); return true; } return false; };
  const load = () => loadCast([MAGIKARP, REMORAID, FEEBAS, WISHIWASHI]);
  // The grown ones' art is only fetched once it's nearly needed
  const asked = new Map();
  const need = (def) => {
    if (def.base) return Promise.resolve();
    if (!asked.has(def)) asked.set(def, loadCast([def]).then(() => { if (all.shiny) makeShiny(def); redraw(); }));
    return asked.get(def);
  };
  const defOf = (g, m) => m.def || g.def;
  const say2 = (line) => say(line, 4500);
  let busy = null, nextGrow = 420, megaWait = 260, nextMove = 70, duo = null, nextDuo = 40, nextCome = 1; // (one scene at a time)

  function layout(H, scale, ledges) {
    H0 = H;
    k = Math.max(0.82, scale);
    const few = G.W < 760 ? 0.6 : 1;
    share = few;
    if (!groups.length) groups = GROUPS.map(([def, n, depth, w, speed, dir, how, mega], i) => Object.assign(made(def, n, w, speed, how, dir, depth), {
      mega: mega && { ...mega, n: -1, on: false, left: 0, x: 0, y: 0, box: null }, home: depth, x: (how === "roam" ? 0.35 + ((i * 0.37) % 0.3) : (i * 0.37 + 0.22) % 1) * G.W, ph: i * 1.9,
    }));
    else for (const g of groups) { g.x *= G.W / W; g.from = null; }
    for (const g of groups) { g.wy = g.depth * H; g.each = few2(g.all); }
    W = G.W;
    // On every other free ledge, in place of its coral
    const free = ledges.filter((l) => !l.bed && l.to - l.from >= 4).filter((_, i) => i % 2 === 0);
    sitters = free.map((l, i) => {
      l.coral = null; l.sitter = true;
      const c = (l.from + l.to) / 2;
      return { def: i % 2 ? CLAMPERL : CORSOLA, x: (l.side ? G.cols - c : c) * G.cw, wy: (l.wy - 0.4) * G.ch, w: 70, face: l.side ? -1 : 1, ph: i * 2.3 };
    });
    const sand = H - 2.4 * G.ch;
    [[CORSOLA, 0.07, 92], [CLAMPERL, 0.56, 84], [CORSOLA, 0.62, 70], [CLAMPERL, 0.93, 88]].forEach(([def, x, w], i) => { if (few === 1 || i % 2 === 0) sitters.push({ def, x: x * G.W, wy: sand, w, face: x < 0.5 ? 1 : -1, ph: i * 1.7 }); });
  }

  let share = 1;
  const few2 = (all) => all.slice(0, Math.max(1, Math.round(all.length * share)));
  const one = (o) => ({ ox: 0, oy: 0, size: 1, ph: Math.random() * 6, sx: 0, sy: 0, vx: 0, vy: 0, box: null, def: null, grow: 1, n: -1, next: null, turn: 0, pitch: 0, beat: Math.random() * 6, ...o });
  // A group of them. (A loose wedge: one leads and the rest trail off either side, none quite in line.)
  // `home` is the depth whoever comes next will keep; without one, nobody takes their place
  function made(def, n, w, speed, how, dir, depth) {
    const all = Array.from({ length: n }, (_, j) => one({ ox: -Math.ceil(j / 2) * 0.95 - Math.random() * 0.35, oy: (j % 2 ? -1 : 1) * Math.ceil(j / 2) * 0.62 + (Math.random() - 0.5) * 0.3, size: 0.84 + Math.random() * 0.3, turn: dir }));
    return { def, depth, home: null, w, speed: speed * PACE, how, dir, x: 0, wy: depth * H0, v: null, turns: how === "roam" ? 1 : 0, dash: 0, ph: Math.random() * 6, emote: null, all, each: few2(all) };
  }
  // Somebody new, swimming in from one side: a kind that lives at that depth, and sooner one that isn't about already
  function arrive(depth, home = null) {
    const here = LIVES.filter(([, a, b]) => depth >= a && depth <= b);
    if (!here.length) return null;
    const about = (def) => groups.reduce((n, g) => n + (g.def === def ? (Math.abs(g.depth - depth) < 0.1 ? 3 : 1) : 0), 0);
    // (one of each big kind at a time in any one view, two schools of the small, and never more than there's room for)
    const y = depth * H0, close = groups.filter((g) => !g.leaving && Math.abs(g.wy - y) < G.H * 0.75);
    if (!roomAt(y)) return null;
    const picks = here.filter((l) => close.filter((g) => g.def === l[0]).length < (l[6] === "roam" ? 1 : 2)).map((l) => [l, 1 / (1 + about(l[0]) * 2.5)]);
    if (!picks.length) return null;
    let r = Math.random() * picks.reduce((n, p) => n + p[1], 0);
    const [def, , , n, w, speed, how] = (picks.find((p) => (r -= p[1]) <= 0) || picks[0])[0], dir = Math.random() < 0.5 ? 1 : -1;
    const g = made(def, Math.max(1, n - Math.floor(Math.random() * 2)), w * (0.9 + Math.random() * 0.2), speed, how, dir, depth);
    g.home = home; g.x = dir > 0 ? -w * k * 0.7 : G.W + w * k * 0.7;
    groups.push(g);
    return g;
  }
  // Turning round: each one keeps its place in the water, then finds its place behind the leader again
  function face(g, dir) {
    if (dir === g.dir) return;
    for (const m of g.each) { const d = 2 * g.dir * m.ox * g.w * k; m.sx += d; if (m.px != null) m.px += d; }
    g.dir = dir;
  }
  // How much is swimming in the view around a depth: how many (the small fry count for less), and the share of it they cover
  function crowdAt(y) {
    let n = 0, area = 0;
    for (const g of groups) if (!g.off && Math.abs(g.wy - y) < G.H * 0.55) { n += g.each.length * (g.w < 90 ? 0.45 : 1); area += g.each.length * (g.w * k) ** 2 * 0.75; }
    return [n, area / (G.W * G.H)];
  }
  const roomAt = (y) => { const [n, area] = crowdAt(y); return share < 1 ? n < 6 && area < 0.12 : n < 11 && area < 0.1; };
  // Everybody's middle, down the whole dive
  const middles = (top) => [
    ...groups.flatMap((g) => g.each.map((m) => [g.x + g.dir * m.ox * g.w * k + m.sx, g.wy + m.oy * g.w * k + m.sy])),
    ...others().map((b) => [b[0] + b[2] / 2, top + b[1] + b[3] / 2]),
  ];
  // The middle of the emptiest water between two heights, and how empty: 1 is half the view away from anybody
  function gap(top, from, to) {
    const near = middles(top).filter(([, y]) => y > from - G.H * 0.6 && y < to + G.H * 0.6);
    let best = { room: -1 };
    for (let i = 0; i < 7; i++) for (let j = 0; j < 6; j++) {
      const x = G.W * (0.11 + 0.13 * i), y = mix(from, to, j / 5);
      let room = 2;
      for (const [a, b] of near) room = Math.min(room, Math.hypot((a - x) / (G.W * 0.5), (b - y) / (G.H * 0.5)));
      if (room > best.room) best = { x, y, room };
    }
    return best;
  }
  const idle = (g) => !g.mega && !g.leaving && !g.held && !(busy && busy.g === g) && !(duo && (duo.a[0] === g || duo.b[0] === g)) && g.each.every((m) => !m.look && m.n < 0);
  // Nobody stays bunched up on one side: somebody new swims straight for the emptiest water in view, and the
  // water just above and below the view is filled before it's scrolled to
  function comeAndGo(top) {
    if (--nextCome > 0 || pull) return;
    nextCome = 14;
    const wide = share < 1 ? 1 : 0.6;
    // (whoever came to fill in goes again once it's well out of view, or straight away if it's crowded there)
    groups = groups.filter((g) => {
      const away = Math.abs(g.wy - top - G.H / 2);
      return !(g.extra && idle(g) && (away > G.H * 2.4 || (away > G.H && !roomAt(g.wy))));
    });
    for (const from of [top + G.H * 1.15, top - G.H * 0.95]) {
      if (from < G.H * 0.1 || from + G.H * 0.8 > H0 * 0.955) continue;
      for (let i = 0; i < 3; i++) {
        const hole = gap(top, from, from + G.H * 0.8), g = hole.room > wide && arrive(hole.y / H0);
        if (!g) break;
        g.x = hole.x; g.extra = true;
      }
    }
    const up = groups.filter((g) => g.each.some((m) => m.box)), roomy = roomAt(top + G.H / 2);
    const hole = roomy ? gap(top, top + G.H * 0.17, Math.min(top + G.H * 0.83, H0 * 0.955)) : { room: 0 };
    const g = hole.room > wide && arrive(hole.y / H0);
    if (g) {
      const dir = hole.x < G.W / 2 ? 1 : -1;
      face(g, dir); g.x = dir > 0 ? -g.w * k * 0.7 : G.W + g.w * k * 0.7; g.to = hole.x; g.extra = true;
      for (const m of g.each) { m.sx = m.sy = 0; m.turn = dir; }
      return;
    }
    // Now and then somebody heads off, from wherever it's most crowded
    // (and if more have ended up in one view than fit, one after another until they do)
    if (roomy ? up.length < 4 || Math.random() > 0.06 : up.some((g) => g.leaving)) return;
    const packed = (g) => up.reduce((n, o) => n + (o === g ? 0 : o.each.length / (1 + Math.hypot(o.x - g.x, o.wy - g.wy) / (200 * k))), 0);
    const off = up.filter((g) => idle(g) && g.to == null).sort((a, b) => packed(b) - packed(a))[0];
    if (off) { off.leaving = true; if (off.each.length < 3) face(off, off.x > G.W / 2 ? 1 : -1); }
  }

  const screenY = (g, top) => g.wy - top;
  const span = (g) => g.w * k * (Math.ceil(g.each.length / 2) + 1);

  function step(top, ptr) {
    tick++;
    scenes(top);
    comeAndGo(top);
    for (const c of sitters) {
      if (c.emote && --c.emote.t <= 0) c.emote = null;
      if (c.mv && ++c.mv.n >= MOVES[c.mv.name][0]) c.mv = null;
      if (c.def === CORSOLA && !c.held && Math.random() < 0.004) c.hopAt = tick; // (a hop on the spot)
      if (c.off) sinkBack(c);
    }
    let gone = false;
    for (const g of [...groups]) {
      const solo = g.solo, m0 = g.each[0];
      if (g.held) { handled(g, m0); continue; }
      // (one that's been carried goes on from where it was let go)
      if (solo) { g.x += m0.sx; g.wy += m0.sy; m0.sx = m0.sy = 0; }
      g.from = g.x; g.fromY = g.wy;
      // Swimming in surges: quick little darts for the small fry, long slow glides for the rest
      const beat = g.how === "dart" ? Math.max(0, Math.sin(tick * 0.16 + g.ph)) * 1.7 + 0.35 : 1 + 0.45 * Math.sin(tick * 0.07 + g.ph);
      let go = g.dir * g.speed * k * beat * (g.dash ? (g.how === "roam" ? 3.5 : 5) : g.leaving ? Math.max(1, 2.7 / g.speed) : 1) * (busy && busy.g === g ? 0.25 : g.each.some((m) => m.mv) && !g.dash ? 0.35 : 1);
      // (heading for open water: quickly at first, easing off as it gets there. And nobody dawdles along the edge)
      if (g.to != null && ((g.to - g.x) * g.dir < 30 * k || g.leaving)) g.to = null;
      const brisk = g.to != null ? Math.min(13, 1.5 + Math.abs(g.to - g.x) * 0.045) * k : !g.dash && Math.abs(g.x - G.W / 2) > G.W * 0.38 ? 2.2 * k : 0;
      if (Math.abs(go) < brisk && !g.mega && !(busy && busy.g === g) && !g.each.some((m) => m.mv)) go = g.dir * brisk;
      g.v = g.v == null ? go : g.v + (go - g.v) * (g.dash ? 0.4 : 0.14); // (picking up speed and gliding out of it, never all at once)
      g.x += g.v;
      if (g.dash) { g.dash--; if (g.dash % 3 === 1) { const b = g.each[Math.floor(Math.random() * g.each.length)].box; if (b) burst(b, 1, top); } }
      if (g.mega) { g.wy += cap((g.home * H0 - g.wy) * 0.03, 2.4 * k); }
      if (g.emote && --g.emote.t <= 0) g.emote = null;
      // (the big ones turn round at the edges once or twice first; the two that Mega Evolve always do)
      if (g.how === "roam" && (g.mega || (g.turns > 0 && !g.leaving))) {
        const edge = g.w * k * 0.55, side = g.dir > 0 ? g.x > G.W - edge : g.x < edge;
        if (side) { face(g, -g.dir); g.turns--; }
      }
      // On the way out, whoever comes next is already on the way in; and past the edge, it's gone
      const s = span(g), left = g.dir > 0 ? G.W - g.x : g.x;
      if (!g.mega) {
        if (g.home != null && left < G.W * 0.3 && !(g.how === "roam" && g.turns > 0 && !g.leaving)) { arrive(cap(g.home + (Math.random() - 0.5) * 0.03, 0.95), g.home); g.home = null; }
        if (left < -s && !(busy && busy.g === g)) { g.off = gone = true; for (const m of g.each) m.box = null; continue; }
      }
      // Parting around the pointer, then closing up again
      const y0 = screenY(g, top), close = ptr && y0 > -200 && y0 < G.H + 200;
      for (const m of g.each) {
        m.px = m.sx; m.py = m.sy; m.turn0 = m.turn; m.pitch0 = m.pitch; m.beat0 = m.beat;
        carryOn(g, m);
        // Now and then, something for the fun of it
        if (m.lark) { if (m.mv || m.n >= 0 || ++m.lark.n >= LARKS[m.lark.kind][0]) m.lark = null; else if (m.lark.kind === "blow" && m.lark.n % 4 === 2 && m.box) burst([m.box[0] + ((m.face || g.dir) > 0 ? m.box[2] * 0.7 : 0), m.box[1], m.box[2] * 0.3, m.box[3] * 0.7], 2, top); }
        else if (m.box && !m.mv && m.n < 0 && !m.goal && !g.dash && !pull && Math.random() < 0.0045) { const up = UPRIGHT.has(m.shown), of = up ? ["nod", "blow", "spin"] : ["loop", "wiggle", "nod", "blow", "roll"]; m.lark = { kind: of[Math.floor(Math.random() * of.length)], n: 0 }; }
        if (m.emote && --m.emote.t <= 0) m.emote = null;
        if (pull) spun(g, m, y0);
        const mx = g.x + g.dir * m.ox * g.w * k + m.sx, my = y0 + m.oy * g.w * k + m.sy;
        if (m.goal) { m.vx += (m.goal.x - mx) * m.goal.f; m.vy += (m.goal.y - my) * m.goal.f; const v = Math.hypot(m.vx, m.vy), most = m.goal.v * k; if (v > most) { m.vx *= most / v; m.vy *= most / v; } }
        const bold = notice(g, m, close && !pull ? ptr : null, mx, my);
        if (close && !bold) {
          const dx = g.x + g.dir * m.ox * g.w * k + m.sx - ptr.x, dy = y0 + m.oy * g.w * k + m.sy - ptr.y, d = Math.hypot(dx, dy) || 1, R = 130 * k;
          if (d < R && !m.goal) { const push = ((R - d) / R) * 7 * k; m.vx += (dx / d) * push; m.vy += (dy / d) * push; }
        }
        // (drawn back to its place in the group, but never faster than it could swim there; and none holds quite still)
        const most = pull ? 1e4 : 0.8 * k, roam = solo || pull || m.goal || g.each.length < 2 ? 0 : g.w * k * 0.34, hx = Math.sin(tick * 0.021 + m.ph * 5) * roam, hy = Math.sin(tick * 0.029 + m.ph * 2) * roam * 0.8;
        m.vx = (m.vx - (solo ? 0 : cap((m.sx - hx) * 0.02, most))) * 0.84; m.vy = (m.vy - (solo ? 0 : cap((m.sy - hy) * 0.02, most)) + Math.sin(tick * 0.045 + m.ph * 3) * (g.each.length < 2 ? 0.13 : 0.06) * k) * 0.84;
        m.sx += m.vx; m.sy += m.vy;
        poise(m, g.v + m.vx, m.vy + Math.cos(tick * 0.09 + m.ph) * 0.45 * k, m.face || g.dir, g.how === "dart" ? 0.62 : 0.3, UPRIGHT.has(m.shown) ? 0.4 : 1);
      }
    }
    if (gone) groups = groups.filter((g) => !g.off);
  }
  // How it carries itself: coming round to face the other way over a few ticks, nose up or down the way
  // it's going, and a tail that beats faster the faster it swims
  function poise(m, vx, vy, dir, beat, lean) {
    m.turn += cap(dir - m.turn, 0.3);
    m.pitch += (dir * cap(Math.atan2(vy, Math.abs(vx) + 3 * k) * 0.75, 0.42) * lean - m.pitch) * 0.22;
    m.beat += beat * (0.8 + Math.min(4, Math.hypot(vx, vy) / (2.2 * k)) * 0.24);
  }

  function draw(top, sub) {
    const t = tick + sub;
    for (const g of groups) {
      if (g.held) continue;
      const y0 = screenY(g, top) + (g.fromY != null ? (g.fromY - g.wy) * (1 - sub) : 0), x0 = g.from == null ? g.x : mix(g.from, g.x, sub);
      if (Math.abs(y0 - G.H / 2) < G.H * 1.6) need(g.def);
      for (const m of g.each) {
        m.box = null;
        // Which shape it has right now, how big and how bright
        const M = g.mega, scene = m.n >= 0 ? m.n + sub : M && M.n >= 0 ? M.n + sub : -1, was = defOf(g, m);
        let def = was, grow = m.grow, glow = 0;
        if (m.n >= 0) { glow = glowAt(scene); if (evolvedShape(scene) && m.next[0].base) { def = m.next[0]; grow *= m.next[1]; } }
        else if (M) { const mp = megaPose(M.n >= 0 ? scene : -1); glow = mp.glow; if (mp.changed !== M.on && M.def.base) { def = M.def; grow *= M.grow; } grow *= mp.size; }
        if (!def.base) continue;
        const w = g.w * k * m.size * grow, s = w / def.w, h = def.h * s, ph = t * 0.09 + m.ph;
        const flop = g.how === "flop" ? Math.abs(Math.sin(ph * 1.6)) : 0;
        const x = x0 + g.dir * m.ox * g.w * k + mix(m.px ?? m.sx, m.sx, sub) - w / 2;
        const y = y0 + m.oy * g.w * k + mix(m.py ?? m.sy, m.sy, sub) + Math.sin(ph) * 5 * k - flop * 16 * k - h / 2;
        if (y > G.H + 10 || y + h < -10 || x > G.W + 10 || x + w < -10) continue;
        // The tail's beat shows as a small squeeze along its length, and a tilt into where it's going
        const fast = g.how === "dart" || g.dash, mv = m.mv ? moveBody(m.mv.name, m.mv.n + sub) : m.lark ? larkBody(m.lark, sub) : null;
        const beat = mix(m.beat0 ?? m.beat, m.beat, sub), wave = { amt: def.w * (WAVES.get(def) ?? 0.1) * (g.dash ? 1.4 : 1), ph: beat * (def.w * s > 200 ? 0.8 : 1), up: UPRIGHT.has(def) };
        const tail = Math.sin(beat) * 0.03, turn = mix(m.turn0 ?? m.turn, m.turn, sub);
        const rot = mix(m.pitch0 ?? m.pitch, m.pitch, sub) + (mv ? mv.r * (m.face || g.dir) : 0) + (flop ? Math.sin(ph * 3.2) * 0.16 : 0) - (turn > 0 ? 1 : -1) * bank(turn);
        shine(g, m, x + w / 2, y + h / 2, t, false);
        const box = actor(def, isLucky(m, def), x + (mv ? mv.x * w * (m.face || g.dir) : 0), y + (mv ? mv.y * h : 0), s, { t, surge: 0 }, { flip: turn > 0, rot, mid: true, sx: (1 - tail) * wide(turn) * (mv ? mv.sx : 1), sy: (1 + tail * 0.5) * (mv ? mv.sy : 1), glow, wave });
        m.box = box; m.shown = def; shine(g, m, x + w / 2, y + h / 2, t, true);
        if (m.lucky && box && !calm()) shineAt((c, r, ch, ink) => G.put(c, r, ch, ink), Math.round((x + w * 0.6) / G.cw), Math.round((y + h * 0.3) / G.ch), Math.floor(((t + m.ph * 40) % 90) / 2), G.INK.cream, G.INK.gold);
      }
    }
    for (const c of sitters) {
      if (c.held) continue;
      c.box = null;
      if (!c.def.base) continue;
      const o = c.off, w = c.w * k, s = w / c.def.w, h = c.def.h * s, age = t - (c.hopAt ?? -99), hop = age < 10 ? Math.sin((age / 10) * Math.PI) * 14 * k : 0, y = c.wy - top - h - hop + (o ? mix(o.py, o.y, sub) : 0);
      if (y > G.H + 10 || y + h < -10) continue;
      const breath = Math.sin(t * 0.08 + c.ph) * 0.03;
      c.box = actor(c.def, isLucky(c, c.def), c.x - w / 2 + (o ? mix(o.px, o.x, sub) : 0), y, s, { t }, { flip: flipped(c), sx: 1 - breath, sy: 1 + breath, rot: o ? Math.sin(t * 0.35) * Math.min(0.3, Math.abs(o.y) / (300 * k)) : 0 });
    }
  }
  // The light of one that's changing, painted round it (see mega.js), behind it and then in front
  function shine(g, m, x, y, t, front) {
    const M = g.mega, sub = t % 1, first = M && m === g.each[0], def = defOf(g, m), w = g.w * k * m.size * m.grow, R = Math.max(w, (def.h * w) / def.w) * 0.5, b = G.brush, wet = { wet: true };
    let far = 0;
    if (m.n >= 0) { evolvePaint(b, m.n + sub, x, y, R, front); far = REACH * 0.8; }
    else if (first && M.n >= 0) { megaPaint(b, M.n + sub, x, y, R * 0.8, LIGHT[M.light], front, { ...wet, wane: M.on }); far = REACH * 0.8; }
    else if (first && M.on) { if (!front) { megaTrail(b, t, x, y, R, m.face || g.dir, LIGHT[M.light], true); far = 1.9; } }
    else if (first && front && !calm()) { hint(b, t, x + g.dir * R * 0.3, y - R * 0.24, Math.min(R, 90 * k), LIGHT[M.light]); far = 1; }
    if (far && front === (far !== 1.9)) G.reached(x - R * far, y - R * far, x + R * far, y + R * far);
  }
  // (coming round it leans into the turn, and is only a little narrower halfway: any thinner looks squashed)
  const wide = (turn) => 0.82 + 0.18 * Math.min(1, Math.abs(turn)), bank = (turn) => (1 - Math.min(1, Math.abs(turn))) * 0.3, flipped = (c) => (c.def.faces ? c.face < 0 : c.face > 0);

  /* ---------- Carrying one about (deep.js has the pointer): it leaves its group and comes along, in
     front of everybody. Let go and it swims on from there, the way it was thrown ---------- */
  function handled(g, m) {
    carryOn(g, m);
    if (m.emote && --m.emote.t <= 0) m.emote = null;
    m.turn0 = m.turn; m.beat0 = m.beat; m.turn += cap(g.dir - m.turn, 0.3); m.beat += 0.8;
  }
  // From front to back, for finding who's under the pointer
  const layers = () => [...[...sitters].reverse().filter((c) => c.box).map((c) => [c.def, c.box, flipped(c), { c }]),
    ...[...groups].reverse().flatMap((g) => [...g.each].reverse().filter((m) => m.box).map((m) => [m.shown, m.box, (m.face || g.dir) > 0, { g, m }]))];
  function take({ c, g, m }, hold) {
    if (c) { if (c.mv) c.mv = null; c.held = hold; c.off = null; c.emote = { mark: "!", t: 14 }; return { name: nameOf(c.def), kind: "sits" }; }
    if (m.n >= 0 || (busy && busy.m === m) || (g.mega && (g.mega.n >= 0 || (busy && busy.g === g)))) return null;
    if (duo && (duo.a[1] === m || duo.b[1] === m)) endDuo();
    if (g.each.length > 1) {
      const from = g;
      from.each = from.each.filter((o) => o !== m); from.all = from.all.filter((o) => o !== m);
      g = made(from.def, 1, from.w, from.speed / PACE, "drift", from.dir, from.depth);
      groups.push(g);
    }
    g.each = g.all = [m]; g.held = hold; g.solo = true; g.leaving = false; g.dash = 0; g.v = 0;
    Object.assign(m, { ox: 0, oy: 0, sx: 0, sy: 0, vx: 0, vy: 0, look: 0, face: 0, goal: null, pitch: 0 });
    mark(m, "!", 14);
    return { name: nameOf(m.shown), kind: HUNTERS.has(m.shown) ? "fierce" : SMALL.has(m.shown) ? "small" : "calm" };
  }
  const carried = () => groups.find((g) => g.held) || sitters.find((c) => c.held);
  // (drawn after everyone else, a touch bigger, right where the pointer has it)
  function drawHeld(top, sub) {
    const o = carried(), t = tick + sub;
    if (!o) return;
    const m = o.each?.[0], M = o.mega, big = M && M.on && M.def.base, def = !m ? o.def : big ? M.def : defOf(o, m), w0 = m ? o.w * k * m.size * m.grow * (big ? M.grow : 1) : o.w * k, h0 = (def.h * w0) / def.w, H = o.held;
    const cx = H.x + (0.5 - H.fx) * w0, cy = H.y + (0.5 - H.fy) * h0, w = w0 * H.lift, h = h0 * H.lift, rot = H.tilt + Math.sin(t * 1.1) * 0.05;
    const turn = m ? mix(m.turn0 ?? m.turn, m.turn, sub) : 0, up = UPRIGHT.has(def);
    const box = actor(def, isLucky(m || o, def), cx - w / 2, cy - h / 2, w / def.w, { t, surge: 0 }, m ? { flip: turn > 0, mid: true, rot, sx: wide(turn), wave: { amt: def.w * (WAVES.get(def) ?? 0.1) * 1.3, ph: mix(m.beat0 ?? m.beat, m.beat, sub), up } } : { flip: flipped(o), mid: true, rot });
    if (m) { m.box = box; m.shown = def; o.x = cx; o.wy = cy + top; o.from = null; o.fromY = null; if (Math.abs(H.vx) > 5 * k) o.dir = Math.sign(H.vx); } else { o.box = box; }
  }
  function drop(vx, vy, top) {
    const o = carried();
    if (!o) return;
    const H = o.held; o.held = null;
    if (!o.each) { const w = o.w * k, h = (o.def.h * w) / o.def.w, x = H.x + (0.5 - H.fx) * w - o.x, y = H.y + (0.5 - H.fy) * h + h / 2 + top - o.wy; o.off = { x, y, px: x, py: y, vx, vy }; return; }
    const m = o.each[0];
    m.vx = vx; m.vy = vy; m.px = m.py = 0; o.turns = 0;
    if (Math.abs(vx) > 1) o.dir = Math.sign(vx);
    if (Math.hypot(vx, vy) > 14 * k) { o.dash = 10; if (m.box) burst(m.box, 8, top); }
    if (!o.mega) { o.wy = Math.max(60, Math.min(H0 - 120 * k, o.wy)); o.depth = o.wy / H0; }
  }
  // CORSOLA and CLAMPERL rock their way back down to where they sit
  function sinkBack(c) {
    const o = c.off;
    o.px = o.x; o.py = o.y;
    o.x += o.vx; o.y += o.vy; o.vx *= 0.86; o.vy *= 0.86;
    o.x -= Math.sign(o.x) * Math.min(Math.abs(o.x), Math.max(1.5 * k, Math.abs(o.x) * 0.05)); o.y -= Math.sign(o.y) * Math.min(Math.abs(o.y), Math.max(2.5 * k, Math.abs(o.y) * 0.05));
    if (Math.hypot(o.x, o.y) < 1 && Math.hypot(o.vx, o.vy) < 0.5) { c.off = null; c.emote = { mark: "♪", t: 16 }; }
  }

  // Everyone near enough to matter, for keeping them apart (see space.js); y counts down the whole dive
  function bodies(top) {
    const out = [], still = (o, x, y, w, h) => out.push({ x, y, rx: w / 2, ry: h / 2, vx: 0, mass: Infinity, mind: o });
    for (const g of groups) {
      if (Math.abs(g.wy - top - G.H / 2) > G.H * 1.3) continue;
      const M = g.mega, big = M && M.def.base && (M.on || M.n >= 0);
      // (a group that has to squeeze past somebody eases off, rather than ploughing on through)
      const ease = (d) => { if (d > 4 * k && g.v) g.v *= 0.82; };
      for (const m of g.each) {
        const next = m.n >= 0 && m.next[0].base, def = next ? m.next[0] : big ? M.def : defOf(g, m);
        if (!def.base) continue;
        if (g.held) { if (m.box) still(m, m.box[0] + m.box[2] / 2, top + m.box[1] + m.box[3] / 2, m.box[2], m.box[3]); continue; }
        const w = g.w * k * m.size * m.grow * (next ? m.next[1] : big ? M.grow : 1), h = (w * def.h) / def.w, mv = m.mv ? moveBody(m.mv.name, m.mv.n) : m.lark ? larkBody(m.lark, 0) : null, ph = tick * 0.09 + m.ph;
        const x = g.x + g.dir * m.ox * g.w * k + m.sx + (mv ? mv.x * w * (m.face || g.dir) : 0); // (a leap or a lunge takes its body along)
        if (x < -w || x > G.W + w) continue;
        const up = Math.sin(ph) * 5 * k - (g.how === "flop" ? Math.abs(Math.sin(ph * 1.6)) * 16 * k : 0) + (mv ? mv.y * h : 0);
        out.push({ x, y: g.wy + m.oy * g.w * k + m.sy + up, rx: w / 2, ry: h / 2, vx: (g.v ?? g.dir * g.speed * k) + m.vx, full: def === OCTILLERY || def === CHINCHOU, mass: w * h * (m.n >= 0 || (M && M.n >= 0) ? 6 : 1), mind: m, close: duo && (duo.a[1] === m || duo.b[1] === m) ? duo : null, move: (dx, dy) => { nudge(m, "sx", "sy", dx, dy); ease(Math.hypot(dx, dy)); } });
      }
    }
    for (const c of sitters) if (c.def.base && Math.abs(c.wy - top - G.H / 2) < G.H * 1.3) { const w = c.w * k, h = (c.def.h * w) / c.def.w; if (c.held) { if (c.box) still(c, c.box[0] + w / 2, top + c.box[1] + h / 2, w, h); } else still(c, c.x + (c.off ? c.off.x : 0), c.wy - h / 2 + (c.off ? c.off.y : 0), w, h); }
    return out;
  }
  // (and where they were just drawn, and which way they're off to, for the water to go round)
  const shapes = () => groups.flatMap((g) => g.each.filter((m) => m.box).map((m) => [m.box, m.face || g.dir]));

  // Their lures, on or off, in canvas pixels: the light of the dark zones
  function lures(t) {
    const out = [];
    for (const g of groups) if (g.def === CHINCHOU) for (const m of g.each) if (m.box && m.n < 0) for (const [lx, ly] of m.shown.lures) {
      const s = m.box[2] / m.shown.w;
      out.push({ x: m.box[0] + ((m.face || g.dir) > 0 ? m.shown.w - lx : lx) * s, y: m.box[1] + ly * s, on: g.dash ? Math.floor(t) % 4 < 2 : Math.sin(t * 0.1 + lx + m.ph) > -0.3 });
    }
    return out;
  }

  const inBox = within;
  const whole = (b) => b && b[0] > 0 && b[0] + b[2] < G.W && b[1] > 0 && b[1] + b[3] < G.H;

  /* ---------- Evolving: the third click on its kind does it, and now and then one that's
     in view evolves by itself. It stays that way until it swims off ---------- */
  function evolve(g, m) {
    const was = defOf(g, m), grown = GROWS.get(was);
    if (!grown || m.n >= 0 || busy) return false;
    const next = held.get(was) || grown[0][Math.floor(Math.random() * grown[0].length)];
    held.delete(held.has(was) ? was : null);
    busy = { g, m };
    need(next).then(() => {
      if (!next.img.naturalWidth) { busy = null; return; } // (its art didn't load)
      m.next = [next, grown[1]];
      if (calm()) { settle(g, m); redraw(); return; }
      m.n = 0;
      say2(`What? ${nameOf(was)} is evolving!`); sfx("evolving");
    });
    return true;
  }
  function settle(g, m) {
    const was = nameOf(defOf(g, m));
    m.def = m.next[0]; m.grow *= m.next[1]; m.n = -1; busy = null;
    say2(`Congratulations! ${was} evolved into ${nameOf(m.def)}!`);
  }
  // CLAMPERL leaves its ledge as it evolves, and swims off as one of the crowd
  function hatchOff(c, H) {
    const g = made(CLAMPERL, 1, c.w, 0.6, "roam", c.face, 0);
    g.x = c.x; g.wy = c.wy - c.w * k * 0.5; g.depth = g.wy / H; g.each = g.all = [one({ ph: c.ph, turn: c.face })];
    if (!evolve(g, g.all[0])) return false;
    groups.push(g); sitters.splice(sitters.indexOf(c), 1);
    return true;
  }

  /* ---------- Mega Evolving: GYARADOS and SHARPEDO each give off a glint now and then.
     Clicking one sets it off (it can also happen by itself), and it wears off after half a minute ---------- */
  // The shock of it: the sea shakes, and everyone close is thrown back
  function boom(g, power) {
    const b = g.each.find((m) => m.box && (m.n >= 0 || g.mega))?.box;
    if (!b) return;
    const x = b[0] + b[2] / 2, y = b[1] + b[3] / 2;
    shake(power);
    shock(x, y, power);
    for (const o of groups) if (o !== g) for (const m of o.each) if (m.box) {
      const dx = m.box[0] + m.box[2] / 2 - x, dy = m.box[1] + m.box[3] / 2 - y, d = Math.hypot(dx, dy) || 1, f = Math.max(0, 1 - d / (620 * k)) * power * 1.7 * k;
      m.vx += (dx / d) * f; m.vy += (dy / d) * f;
    }
  }
  // Around a whirlpool (see secrets.js) they're swept along with it
  let pull = null;
  function spun(g, m, y0) {
    const dx = g.x + g.dir * m.ox * g.w * k + m.sx - pull.x, dy = y0 + m.oy * g.w * k + m.sy - pull.y, d = Math.hypot(dx, dy) || 1;
    if (d > 700 * k) return;
    m.vx += (-dy / d) * 5 * pull.p * k - (dx / d) * 0.8 * pull.p; m.vy += (dx / d) * 2.6 * pull.p * k;
  }
  /* ---------- Scenes between two of them, and noticing whoever is watching ---------- */
  const mark = (m, sign, t = 16) => { m.emote = { mark: sign, t }; };
  const perform = (m) => { const name = !m.mv && pick(m.shown); if (name) m.mv = { name, n: 0 }; };
  const mid = (m) => ({ x: m.box[0] + m.box[2] / 2, y: m.box[1] + m.box[3] / 2 });
  // True if it isn't one to shy away: it turns to look, and the friendly ones come closer
  function notice(g, m, ptr, x, y) {
    const lately = ptr && performance.now() - ptr.t < 4000, dx = lately ? ptr.x - x : 0, dy = lately ? ptr.y - y : 0, d = Math.hypot(dx, dy) || 1, def = m.shown || g.def;
    if (!lately || d > 230 * k || m.goal || !m.box) { if (m.look && !--m.look) m.face = 0; return false; }
    m.look = Math.min(60, (m.look || 0) + 1);
    if (SMALL.has(def)) { if (m.look === 3 && Math.random() < 0.4) mark(m, "!", 12); return false; }
    m.face = dx > 0 ? 1 : -1;
    if (m.look === 6) mark(m, HUNTERS.has(def) ? "!" : "♪", 18);
    if (m.look === 30 && !m.mv && Math.random() < 0.6) perform(m);
    const near = (HUNTERS.has(def) ? 190 : 100) * k, go = Math.max(-1.6, Math.min(1.2, (d - near) * 0.03)) * k;
    m.vx += (dx / d) * go; m.vy += (dy / d) * go;
    return true;
  }
  const free = () => groups.filter((g) => !g.dash && !g.held && !g.leaving && !(g.mega && g.mega.n >= 0)).flatMap((g) => g.each.filter((m) => m.n < 0 && !m.look && whole(m.box) && m.shown).map((m) => [g, m]));
  function pair(want) {
    const up = free(), pairs = [];
    for (const a of up) for (const b of up) {
      if (a === b) continue;
      const p = mid(a[1]), q = mid(b[1]), kind = sceneFor(a[1].shown, b[1].shown);
      if (Math.hypot(p.x - q.x, p.y - q.y) > 640 * k || (want && kind !== want) || (kind === "show" && KNOWS.get(a[1].shown) == null)) continue;
      for (let i = 0; i < (a[1].shown === b[1].shown ? 1 : kind === "show" ? 2 : 5); i++) pairs.push([kind, a, b]);
    }
    if (!pairs.length) return false;
    const [kind, a, b] = pairs[Math.floor(Math.random() * pairs.length)];
    duo = { kind, a, b, n: 0 };
    if (!quiet()) say(SCENES[kind][1](nameOf(a[1].shown), nameOf(b[1].shown)), 3200);
    return true;
  }
  function endDuo() {
    for (const [g, m] of [duo.a, duo.b]) for (const o of g.each) { o.goal = null; if (!o.look) o.face = 0; }
    duo = null; nextDuo = 50 + Math.random() * 90;
  }
  function stepDuo() {
    if (!duo) { if (!busy && !pull && --nextDuo <= 0 && !pair()) nextDuo = 20; return; }
    const { kind, a: [ga, a], b: [gb, b] } = duo, n = ++duo.n;
    if (!a.box || !b.box || pull || a.n >= 0 || b.n >= 0 || n > SCENES[kind][0]) { endDuo(); return; }
    const p = mid(a), q = mid(b), side = p.x < q.x ? 1 : -1, cx = Math.max(G.W * 0.2, Math.min(G.W * 0.8, (p.x + q.x) / 2)), cy = (p.y + q.y) / 2;
    const wide2 = (a.box[2] + b.box[2]) / 4 + 14 * k, tall2 = (a.box[3] + b.box[3]) / 4 + 10 * k; // (room for them both)
    const beside = (far) => { const gap = Math.max(far, wide2 / k); a.goal = { x: cx - side * gap * k, y: cy, f: 0.03, v: 11 }; b.goal = { x: cx + side * gap * k, y: cy, f: 0.03, v: 11 }; a.face = side; b.face = -side; };
    const hit = (m, dir) => { const c = mid(m); m.vx += dir * 26 * k; m.goal = null; shock(c.x, c.y, 5); shake(2.5); burst(m.box, 6, topNow); mark(m, "!", 10); };
    if (kind === "chase" || kind === "tag") {
      const swap = kind === "tag" && n > 44, [hg, h, rg, r] = swap ? [gb, b, ga, a] : [ga, a, gb, b], c = mid(h), e = mid(r), dx = e.x - c.x, dy = e.y - c.y, d = Math.hypot(dx, dy) || 1;
      if (n === 2) { mark(r, "!"); if (kind === "chase") for (const o of rg.each) mark(o, "!", 12); }
      if (n === 45 && kind === "tag") mark(h, "!");
      h.goal = { x: e.x, y: e.y, f: 0.05, v: kind === "tag" ? 9 : 13 }; h.face = dx > 0 ? 1 : -1;
      // (the whole school breaks for it, not just the one being chased)
      for (const o of kind === "tag" ? [r] : rg.each) {
        if (!o.box) continue;
        const z = mid(o), ux = z.x - c.x, uy = z.y - c.y, far = Math.hypot(ux, uy) || 1, edge = z.x < G.W * 0.08 ? 1 : z.x > G.W * 0.92 ? -1 : 0;
        o.goal = far < 330 * k ? { x: z.x + (edge || ux / far) * 190 * k, y: z.y + (uy / far) * 90 * k + Math.sin(n * 0.4 + o.ph) * 60 * k, f: 0.05, v: 10.5 } : null; o.face = edge || (ux > 0 ? 1 : -1);
      }
      if (kind === "chase" && !h.mv && n % 22 === 12) h.mv = { name: "CRUNCH", n: 0 };
      if (kind === "chase" && n === 53) mark(r, "♪", 20);
    } else if (kind === "duel") {
      if (n < 24 || (n > 46 && n < 60) || n > 84) beside(210);
      if (n === 24) perform(a);
      if (n === 36) hit(b, side);
      if (n === 60) perform(b);
      if (n === 72) hit(a, -side);
      if (n === 96) { mark(a, "♪"); mark(b, "♪"); }
    } else if (kind === "dance") {
      const w = n * 0.12, wide = Math.max(170 * k, wide2), tall = Math.max(78 * k, tall2);
      a.goal = { x: cx + Math.cos(w) * wide, y: cy + Math.sin(w) * tall, f: 0.05, v: 14 }; b.goal = { x: cx - Math.cos(w) * wide, y: cy - Math.sin(w) * tall, f: 0.05, v: 14 };
      a.face = Math.sin(w) > 0 ? -1 : 1; b.face = -a.face;
      if (n === 24 || n === 74) { mark(a, "♥", 20); mark(b, "♥", 20); }
      if (n === 48) perform(a);
    } else if (kind === "signal") {
      beside(150);
      if (n === 14 || n === 66) { perform(a); mark(a, "♪"); }
      if (n === 40 || n === 66) { perform(b); mark(b, "♪"); }
    } else {
      beside(165);
      if (n === 18) perform(a);
      if (n === 30) mark(b, "!", 14);
      if (n === 50) { mark(b, "♪", 20); perform(b); }
      if (n === 64) mark(a, "♪", 18);
    }
  }
  // (`loud` when it's been clicked. One that's still busy with its last does the next as soon as that's done)
  function act(g, m, loud) {
    if (!KNOWS.has(m.shown) || m.n >= 0 || (g.mega && g.mega.n >= 0)) return null;
    if (m.mv && m.mv.n < MOVES[m.mv.name][0] * 0.62) { if (!loud) return null; m.more ||= pick(m.shown); return m.more; }
    if (duo && (duo.a[1] === m || duo.b[1] === m)) endDuo();
    const name = m.more || pick(m.shown); m.more = null; m.look = 0; m.face = 0;
    // (towards wherever there's more room for it)
    if (loud && m.box) face(g, m.box[0] + m.box[2] / 2 < G.W / 2 ? 1 : -1);
    m.mv = { name, n: 0, loud };
    if (name === "AQUA JET") g.dash = 24;
    return name;
  }
  // One more tick of it, and off again once it's over
  function carryOn(g, m) {
    if (!m.mv || ++m.mv.n < MOVES[m.mv.name][0]) return;
    const { loud } = m.mv; m.mv = null;
    if (m.more && g) act(g, m, true); else if (loud && g && !g.held && g.how !== "roam" && g.each.length > 1) g.dash = 10;
  }
  function mega(g) {
    const M = g.mega;
    if (busy || M.n >= 0 || M.on) return false;
    busy = { g };
    need(M.def).then(() => {
      if (!M.def.img.naturalWidth) { busy = null; return; }
      if (calm()) { M.on = true; M.left = 1; busy = null; say2(`${nameOf(g.def)} Mega Evolved into ${nameOf(M.def)}!`); redraw(); return; }
      M.n = 0;
      say2(`${nameOf(g.def)} is gathering light!`); sfx("mega");
    });
    return true;
  }
  let topNow = 0;
  function scenes(top) {
    topNow = top;
    for (const g of groups) {
      const M = g.mega;
      for (const m of g.each) if (m.n >= 0 && ++m.n >= EVOLVE) { settle(g, m); if (m.box) burst(m.box, 10, top); }
        else if (m.n === 40) { sfx("evolved"); boom(g, 7); }
      if (!M) continue;
      if (M.n >= 0 && ++M.n >= MEGA) {
        M.n = -1; M.on = !M.on; busy = null; M.left = 380;
        if (!M.on) say2(`${nameOf(M.def)} turned back into ${nameOf(g.def)}.`);
      } else if (M.n === 26 && !M.on) { say2(`${nameOf(g.def)} Mega Evolved into ${nameOf(M.def)}!`); if (g.each[0].box) burst(g.each[0].box, 26, top); boom(g, 16); }
      if (M.on && M.n < 0 && --M.left <= 0 && !busy) { busy = { g }; M.n = WANE; }
      if (!M.once && !M.on && !busy && whole(g.each[0].box) && --megaWait <= 0 && Math.random() < 0.008) M.once = mega(g);
    }
    stepDuo();
    // Now and then somebody in view shows off its move
    if (!duo && !pull && --nextMove <= 0) {
      nextMove = 50 + Math.random() * 70;
      const up = groups.filter((g) => !g.held).flatMap((g) => g.each.filter((m) => whole(m.box) && KNOWS.has(m.shown)).map((m) => [g, m]));
      if (up.length) act(...up[Math.floor(Math.random() * up.length)]);
    }
    if (!busy && --nextGrow <= 0) {
      nextGrow = 480 + Math.random() * 420;
      const ready = groups.filter((g) => !g.mega && !g.held && g.each.every((m) => !m.def)).flatMap((g) => g.each.filter((m) => GROWS.has(g.def) && whole(m.box)).map((m) => [g, m]));
      if (ready.length) evolve(...ready[Math.floor(Math.random() * ready.length)]);
    }
  }
  // Their moves (js/moves.js), painted in with them
  function lights(sub) {
    const go = (o, def, b, d) => { const [f, up] = MOUTHS.get(def) || [0.88, 0.08], x = b[0] + b[2] / 2, y = b[1] + b[3] / 2; moves.play(o.mv, o.mv.n + sub, { x, y, w: b[2], h: b[3], d, mx: x + d * f * b[2] / 2, my: y - up * b[3] / 2 }); };
    for (const c of sitters) if (c.mv && c.box) go(c, c.def, c.box, c.face);
    for (const g of groups) for (const m of g.each) if (m.mv && m.box) go(m, m.shown, m.box, m.face || g.dir);
  }
  // Where everything else goes dim, so the light stands out
  function spot(sub) {
    for (const g of groups) for (const m of g.each) {
      const M = g.mega, n = m.n >= 0 ? m.n + sub : M && M.n >= 0 ? M.n + sub : -1;
      if (n < 0 || !m.box) continue;
      const p = Math.min(1, n / 14) * Math.min(1, Math.max(0, (58 - n) / 16));
      return { x: m.box[0] + m.box[2] / 2, y: m.box[1] + m.box[3] / 2, r: Math.max(m.box[2], m.box[3]) * 0.75, p: p * (m.n >= 0 ? 0.42 : 0.66) };
    }
    return null;
  }

  // Whoever is at a point: what it's called, its number, and what it does when startled
  // Clicking the same kind again and again (they dart off, so any of them counts): true if that takes the place of its Pokédex entry
  const pokes = new Map();
  function poked(def, go) {
    if (!GROWS.has(def) || busy) return false;
    if (held.has(def) || held.has(null)) return go();
    const n = (pokes.get(def) || 0) + 1;
    pokes.set(def, n);
    if (n === 2) { say2(`${nameOf(def)} is starting to glow...`); need(GROWS.get(def)[0][0]); return true; }
    if (n < 3 || !go()) return false;
    pokes.set(def, 0);
    return true;
  }
  function at(p) {
    const who = frontmost(layers(), p), sure = who && onBody(...(who.c ? [who.c.def, who.c.box, flipped(who.c)] : [who.m.shown, who.m.box, (who.m.face || who.g.dir) > 0]), p);
    if (who?.m) {
      const { g, m } = who, [id, name] = DEX.get(m.shown);
      return { id, name, box: m.box, who, sure, grow: () => m.n >= 0 || (g.mega && m === g.each[0] && !g.held ? mega(g) || g.mega.n >= 0 : poked(defOf(g, m), () => evolve(g, m))), startle() { const used = act(g, m, true); g.emote = { mark: "!", t: 14 }; g.box = m.box; g.who = m; m.vy -= 3 * k; return used; } };
    }
    if (who) {
      const { c } = who, [id, name] = DEX.get(c.def);
      return { id, name, box: c.box, who, sure, grow: () => poked(c.def, () => hatchOff(c, H0)), startle() { c.hopAt = tick; c.emote = { mark: c.def === CLAMPERL ? "!" : "♪", t: 14 }; if (!c.mv || c.mv.n > MOVES[c.mv.name][0] * 0.62) { c.face = c.x < G.W / 2 ? 1 : -1; c.mv = { name: pick(c.def), n: 0, loud: true }; } return c.mv.name; } };
    }
    return null;
  }
  // (anyone with something to say over their head)
  function talking() {
    return [...groups.filter((g) => g.emote && g.who?.box).map((g) => ({ box: g.who.box, emote: g.emote })), ...groups.flatMap((g) => g.each.filter((m) => m.emote && m.box)), ...sitters.filter((c) => c.emote && c.box)];
  }
  /* ---------- Items from secrets.js: each works on one kind of Pokémon. If one's in view it
     evolves right away, and if not the next one clicked does ---------- */
  const held = new Map();
  function give(def, next) {
    held.set(def, next);
    const c = sitters.find((o) => o.def === def && whole(o.box));
    if (c) return hatchOff(c, H0);
    for (const g of groups) for (const m of g.each) if (whole(m.box) && (def ? defOf(g, m) === def : GROWS.has(defOf(g, m)))) return evolve(g, m);
    return false;
  }
  const boxes = (def) => groups.flatMap((g) => g.each).filter((m) => m.box && m.shown === def).map((m) => m.box);
  const seen = () => groups.reduce((n, g) => n + g.each.filter((m) => m.box).length, sitters.filter((c) => c.box).length);
  return { all, load, take, drawHeld, drop, bodies, shapes, pair, scene: () => duo, layout, step, draw, lights, spot, give, boxes, swirl: (v) => { pull = v; }, show: (def) => { for (const g of groups) for (const m of g.each) if (whole(m.box) && m.shown === def) return act(g, m); return null; }, start: (what) => { const g = groups.find((o) => (what === "mega" ? o.mega && whole(o.each[0].box) : o.each.some((m) => GROWS.has(o.def) && whole(m.box)))); return !!g && (what === "mega" ? mega(g) : evolve(g, g.each.find((m) => whole(m.box)))); }, lures, at, talking, seen, defs: [...DEX.keys()] };
}
