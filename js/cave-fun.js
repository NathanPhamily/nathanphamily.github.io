// The rest of what there is to do in the fusion cave (js/cave.js, whose helpers come in as C): the berry garden,
// the campfire, the see-saw, the boat, and the arcade (js/cave-arcade.js). The six use all of it by themselves too
import { poly, disc, box as rect, path } from "./wreck-art.js";
import { deck } from "./cave-homes.js";
import { arcade } from "./cave-arcade.js";

const { sin, cos, max, min, abs, floor, random, sign, PI } = Math, TAU = PI * 2, INK = "#131a33";
const cl = (v, a = 0, b = 1) => max(a, min(b, v)), ease = (v) => { v = cl(v); return v * v * (3 - 2 * v); }, lerp = (a, b, k) => a + (b - a) * k, some = (list) => list[floor(random() * list.length)];

export function extras(C) {
  const { S, her, list, fx, go, hop, wait, all, start, idle, say, sfx, burst, hearts, splash, ripple, berries } = C;
  const walkers = [her.goleper, her.gooper, her.krookoper], jobs = new Set(); let turn = 0, tilt = 0.16, rocking = false, watering = false, game = null;
  const plant = (p, kind) => { p.kind = kind || berries[turn++ % berries.length]; p.c = p.kind.c; return p; };
  S.pots = [1, 0.62, 0.3, 0.08].map((g) => plant({ g, wet: 0 }));
  const ripe = (p) => p.g >= 1;

  /* ---------- The garden ---------- */
  const pour = function* (i) {
    const { P } = C, u = P.u, [x, y] = P.pots[i], rest = [P.X(455), P.up, 0], from = S.can || rest, to = [x - 50 * u, y - 142 * u, 0], p = S.pots[i];
    yield* wait(9, (n, k) => { S.can = [lerp(from[0], to[0], ease(k)), lerp(from[1], to[1], ease(k)) - sin(k * PI) * 34 * u, 0]; }); sfx("drip");
    yield* wait(22, (n, k) => {
      S.can = [to[0], to[1], 0.62 * min(1, sin(k * PI) * 1.8)]; p.wet = 1; p.g = min(1, p.g + 0.02);
      if (n > 3 && n < 20) fx.spray(2, (j, q, r) => ({ x: x - 2 * u + (random() - 0.5) * 20 * u, y: y - 146 * u, vx: 0.3, vy: 0.6 + r, g: 0.3, life: 12, floor: y - 30 * u, ch: "'", c: r > 0.5 ? "#d8f6ff" : "#69c2f4", size: 11 }));
    });
    if (ripe(p)) { sfx("shiny"); burst(x, y - 124 * u, p.c, 12); }
  };
  const back = function* () { const { P } = C, a = S.can; if (!a) return; yield* wait(10, (n, k) => { S.can = [lerp(a[0], P.X(455), ease(k)), lerp(a[1], P.up, ease(k)) - sin(k * PI) * 30 * P.u, 0]; }); S.can = null; };
  const tend = function* (m) {
    const { P } = C; say(`${m.name} is watering the garden.`, true); watering = true;
    try { yield* go(m, P.X(610), P.up - 6 * P.u); m.dir = 1; m.pose.work = 0.7; for (const i of [3, 2, 1, 0]) if (S.pots[i].g < 1) yield* pour(i); yield* back(); } finally { watering = false; S.can = null; } m.pose.work = 0; m.happy = 26; yield* wait(10);
  };
  const pick = function* (m) {
    const { P } = C, i = S.pots.reduce((b, p, n) => (ripe(p) && (b < 0 || p.kind.fan === m.id) ? n : b), -1); if (i < 0) return; const p = S.pots[i], [x, y] = P.pots[i];
    yield* go(m, x, y - (m.id === "arcper" || m.id === "roper" ? 14 * P.u : 0), 1.5); if (!ripe(p)) { yield* wait(12, (n) => { m.pose.rot = 0.09 * sin(n * 1.4); }); m.pose.rot = 0; return; }
    const kind = p.kind; let bite = 0; yield* wait(5, (n, k) => { m.pose.up = sin(k * PI / 2) * m.H * 0.34; }); p.g = 0; p.wet = 0; plant(p); sfx("pop", 0, C.pan(x)); burst(x, y - 120 * P.u, "#8fe8a0", 10);
    m.bolt = () => { if (bite < 1) fx.prop("berry", m.x + m.wide * 0.02, m.y - (m.pose.up || 0) - m.H * (1.08 - 0.5 * bite), 34 * P.u * (1 - bite * 0.4), kind.c, { c2: "#57b07c" }); };
    try { yield* wait(5, (n, k) => { m.pose.up = cos(k * PI / 2) * m.H * 0.34; }); m.pose.up = 0; say(`${m.name} picked a ripe ${kind.name} Berry.`, true); yield* wait(14); yield* wait(6, (n, k) => { bite = k; }); } finally { m.bolt = null; }
    sfx("bite", 0, C.pan(x)); yield* wait(12, (n) => { m.pose.sy = 1 - 0.07 * abs(sin(n * 0.9)); }); m.pose.sy = 1; m.happy = 24; if (kind.fan === m.id) for (let n = 0; n < 4; n++) { hearts(m); yield* wait(6); }
  };

  /* ---------- The campfire, and the see-saw across the pool from it ---------- */
  // (whoever's going to the far side goes first, and nobody crosses while they're both there)
  const seats = function* (a, b, [x, y], out, d) { const { P } = C, A = () => go(a, x - out * P.u, y + d * P.u, 1.4), B = () => go(b, x + out * P.u, y + d * P.u, 1.4); yield* all(a.x < x && b.x < x ? [B(), A()] : [A(), B()]); a.dir = -1; b.dir = 1; C.hold(a); };
  const pair = (a, b) => (a.x > b.x ? [b, a] : [a, b]);
  const toast = function* (p, q) {
    const { P } = C, [a, b] = pair(p, q), [x, y] = P.fire, u = P.u; say(`${a.name} and ${b.name} are off to the campfire.`, true); yield* seats(a, b, P.fire, 105, -5); S.fire = 1; sfx("fizz"); say(`${a.name} and ${b.name} are toasting berries.`, true);
    const kinds = [some(berries), some(berries)]; let left = 1, n = 0; a.bolt = () => { if (left > 0) [a, b].forEach((m, i) => { const s = i ? -1 : 1, X = x - s * 17 * u, Y = y - (66 + 5 * sin(n * 0.14 + i * 2)) * u; fx.path((k) => [lerp(m.x + s * m.wide * 0.26, X, k), lerp(m.y - m.H * 0.34, Y, k)], 0, 1, "#c99a5c", 5); fx.prop("berry", X, Y, 25 * u, kinds[i].c, { c2: "#57b07c", rot: n * 0.08 }); }); };
    try { yield* wait(120, () => { n++; S.fire = max(S.fire, 0.55); a.pose.lean = 0.12 * sin(n * 0.09); b.pose.lean = -0.12 * sin(n * 0.09 + 1); if (n % 9 === 0) fx.add({ x: x + (random() - 0.5) * 20 * u, y: y - 60 * u, vy: -1.8, vx: (random() - 0.5) * 0.6, life: 20, ch: ".", c: "#ffd45e", size: 11 }); }); } finally { a.bolt = null; }
    left = 0; sfx("bite"); for (const m of [a, b]) { m.pose = {}; m.happy = 30; hearts(m); } yield* wait(24, (k) => { a.pose.sy = b.pose.sy = 1 - 0.06 * abs(sin(k * 0.8)); });
  };
  const rock = function* (p, q) {
    const { P } = C, [a, b] = pair(p, q), [x, y] = P.saw, u = P.u; say(`${a.name} and ${b.name} are off to the see-saw.`, true); yield* seats(a, b, P.saw, 92, 9); rocking = true;
    const sit = (m, s) => [x + s * 88 * u * cos(S.saw), y - 38 * u + s * 88 * u * sin(S.saw)];
    try {
      for (const m of [a, b]) { m.z = y + 2; m.pose.fly = true; } yield* all([hop(a, ...sit(a, -1), 7), hop(b, ...sit(b, 1), 7)]); say(`${a.name} and ${b.name} are on the see-saw!`, true); const from = S.saw; let n = 0;
      yield* wait(112, (i, k) => { n++; S.saw = lerp(from, 0.21 * sin(n * 0.2), min(1, n / 8)); [a.x, a.y] = sit(a, -1); [b.x, b.y] = sit(b, 1); const v = cos(n * 0.2); a.pose.up = max(0, sin(n * 0.2) - 0.8) * 60 * u; b.pose.up = max(0, -sin(n * 0.2) - 0.8) * 60 * u; a.pose.rot = b.pose.rot = S.saw * 0.6; a.pose.work = max(0, v); b.pose.work = max(0, -v); if (n % 16 === 8) sfx("note", n % 32 === 8 ? 523 : 659, C.pan(x)); if (n % 32 === 0) hearts(some([a, b])); });
      for (const m of [a, b]) m.pose = { fly: true }; yield* all([hop(a, x - 92 * u, y + 9 * u, 6), hop(b, x + 92 * u, y + 9 * u, 6)]);
    } finally { rocking = false; } a.happy = b.happy = 26; for (const m of [a, b]) { m.z = null; m.pose = {}; } yield* wait(12);
  };

  /* ---------- The boat, that WAILPER tows across ---------- */
  const side = () => (S.boat.x < C.W / 2 ? 0 : 1), docks = () => [C.P.X(890), C.P.X(2310)];
  // (under, and up again somewhere else)
  const dive = function* (w, x, y) { splash(w.x, w.y, w.H * 1.3); ripple(w.x, w.y, 1.5); w.pose = { hide: true }; const x0 = w.x, y0 = w.y; yield* wait(16, (n, k) => { w.x = lerp(x0, x, k); w.y = lerp(y0, y, k); if (n % 5 === 4) ripple(w.x, w.y, 0.6); }); w.x = x; w.y = y; w.pose = {}; yield* hop(w, x, y, 7, w.H * 0.5); };
  const sail = function* (b, w) {
    const { P } = C, u = P.u, t = S.boat, d = side() ? -1 : 1, [near, far] = d > 0 ? docks() : docks().reverse(), y = t.y; say(`${b.name} is going for a boat ride!`, true); t.busy = true; t.v = 0;
    try {
      yield* all([go(b, P.X(d > 0 ? 690 : 2510), P.foot - 12 * u, 1.4), go(w, near + d * 205 * u, P.foot, 1.7), (function* () { while (abs(t.x - near) > 2) { t.x += cl((near - t.x) * 0.16, -9 * u, 9 * u); yield; } })()]);
      b.pose.fly = true; b.z = y - 1; yield* hop(b, t.x, y - 20 * u, 9); b.z = y - 1; b.pose = { fly: true }; b.dir = -d; w.dir = -d; sfx("surf"); say(`${w.name} is towing ${b.name} across the pool!`, true); let v = 0, n = 0;
      w.bolt = () => fx.path((k) => [lerp(t.x + d * 80 * u, w.x - d * w.wide * 0.34, k), lerp(y - 22 * u, w.y - w.H * 0.34, k) + sin(k * PI) * 9 * u], 0, 1, "#e0b878", 5);
      const ride = () => { b.x = t.x; b.y = y - 20 * u + 2 * u * sin(n * 0.3); b.pose.rot = 0.03 * sin(n * 0.2); if (n % 5 === 0) ripple(t.x - d * 70 * u, y + 4 * u, 0.7); };
      while ((far - t.x) * d > 350 * u) { n++; v = min(12.5 * u, v + 0.7 * u); t.x += d * v; w.x += d * v; w.pose.up = abs(sin(n * 0.25)) * 5 * u; w.pose.rot = d * 0.08; w.dir = -d; ride(); if (n % 13 === 0) splash(w.x + d * w.wide * 0.3, w.y, w.H * 0.6); if (n % 40 === 20) hearts(b); yield; }
      w.bolt = null; yield* all([dive(w, ...w.home), (function* () { while (abs(far - t.x) > 1.5) { n++; t.x += d * min(abs(far - t.x), max(1.4 * u, min(v, abs(far - t.x) * 0.1))); ride(); yield; } })()]);
      b.pose = { fly: true }; yield* hop(b, P.X(d > 0 ? 2510 : 690), P.foot - 12 * u, 9); b.pose = {}; b.z = null; b.happy = w.happy = 30; yield* wait(20);
    } finally { t.busy = false; w.bolt = null; w.pose.hide = false; }
  };
  function boat(g, front) {
    const { P, A } = C, u = P.u, { x, y } = S.boat, b = 2.4 * sin(C.tick * 0.12) * u; g.save(); g.translate(x, y + b); g.scale(u, u);
    if (!front) { disc(g, 0, 7, 98, 13, "#a8e6e0"); disc(g, 0, -24, 86, 12, "#5a3420", INK, 5); }
    else { poly(g, [[-92, -28], [-74, -18], [0, -13], [74, -18], [92, -28], [70, 10], [-70, 10]], "#b0703c", INK, 5); poly(g, [[-80, -9], [80, -9], [75, 0], [-75, 0]], "#8f5630"); path(g, [[-90, -28], [-73, -18], [0, -13], [73, -18], [90, -28]], "#e8b878", 6); for (const s of [-1, 0, 1]) disc(g, s * 42, -1, 6, 6, "#ffd45e", INK, 3); }
    g.restore(); A.reached(x - 104 * u, y - 46 * u, x + 104 * u, y + 26 * u);
  }

  /* ---------- The arcade ---------- */
  const watch = function* (m, x) { const y = m.id === "krookoper" ? 0 : 16; yield* go(m, C.P.X(x), C.P.up - y * C.P.u, 2); m.dir = -1; while (game) { m.pose.up = m.cheer > 0 ? abs(sin(m.cheer * 0.6)) * m.H * 0.2 : 0; if (m.cheer > 0) { m.cheer--; m.pose.work = 0.6; if (m.cheer % 9 === 0) hearts(m); } else m.pose.work = 0; yield; } m.pose = {}; m.happy = 20; yield* wait(10); };
  const solo = function* (m) { const i = m.id === "roper" ? 0 : 1; say(`${m.name} is playing in the arcade.`, true); yield* go(m, C.P.X(2700), C.P.up - (m.id === "roper" ? 14 * C.P.u : 0), 1.4); m.dir = -1; yield* wait(96, (n) => { S.arc[i] = 1; m.pose.work = 0.5 + 0.5 * sin(n * 0.5); m.pose.rot = 0.05 * sin(n * 0.4); if (n % 14 === 6) sfx("note", some([523, 659, 784, 988]), C.pan(m.x)); }); m.pose = {}; const won = random() < 0.6; say(won ? `${m.name} got a new high score!` : `${m.name} wants another go.`, true); if (won) { sfx("caught"); m.happy = 34; } yield* wait(22, (n) => { if (won && n % 6 === 0) hearts(m); else if (!won) m.pose.rot = 0.06 * sin(n); }); };
  function play(i) {
    if (game || C.busy()) return; C.hide(); C.look(C.W); sfx("power"); say(i ? "Berry Catch: catch the berries, and mind the rocks." : "Crystal Hop: jump the crystals.");
    game = arcade(i, { box: C.box, list, face: C.face, sfx, cheer: (big) => { for (const m of list) if (m.busy?.watch) m.cheer = big ? 30 : 10; if (big && !C.calm.matches) burst(C.P.cabs[i][0], C.P.up - 190 * C.P.u, "#ffd45e", 20); }, over: (n, best) => say(best ? `${n}! That's your best yet.` : `You got ${n}.`), done: () => { game = null; say("Come back and play any time."); C.layer.querySelector(`[data-spot=cab${i}]`)?.focus({ preventScroll: true }); } });
    if (!C.calm.matches) [[her.roper, 2690], [her.krookoper, 2515]].forEach(([m, x]) => { if (idle(m)) start([m], (m) => watch(m, x)).watch = true; });
  }

  /* ---------- What the six might do next, what you've clicked, and every tick ---------- */
  const two = () => { const able = walkers.filter(idle); if (able.length < 2) return null; const a = some(able); return [a, some(able.filter((m) => m !== a))]; };
  const acts = {
    pick: (m) => { m ||= some(list.filter((m) => idle(m) && m !== her.wailper)); return m && start([m], pick); },
    water: () => idle(her.arcper) && !watering && start([her.arcper], tend),
    toast: (a, b) => { const p = b ? [a, b] : two(); return p && start(p, toast); }, rock: (a, b) => { const p = b ? [a, b] : two(); return p && start(p, rock); },
    sail: (m) => { m ||= walkers.find((m) => idle(m) && C.zone(m.x) === side() * 2); return m && !S.boat.busy && idle(her.wailper) && start([m, her.wailper], sail); },
    arcade: (m) => start([m || her.roper], solo),
  };
  function ideas() {
    const o = [], late = new Date().getHours(), p = two(), dusk = late > 17 || late < 6; if (S.pots.some(ripe)) for (const m of list) if (m !== her.wailper && idle(m)) o.push(["pick", [m], pick]);
    if (idle(her.arcper) && !watering && S.pots.filter((p) => p.g < 0.8).length > 1) o.push(["water", [her.arcper], tend]); if (p) { o.push(["toast", p, toast], ["rock", p, rock]); if (dusk) o.push(["toast", p, toast]); }
    if (!S.boat.busy && idle(her.wailper)) for (const m of walkers) if (idle(m) && C.zone(m.x) === side() * 2) o.push(["sail", [m, her.wailper], sail]);
    if (!game) for (const m of [her.roper, her.krookoper]) if (idle(m)) o.push(["arcade", [m], solo]); return o;
  }
  function poke(id) {
    const { P } = C, u = P.u, n = +id.slice(3);
    if (id.startsWith("pot")) {
      const p = S.pots[n], [x, y] = P.pots[n], b = C.feeding(); if (b) { plant(p, b); p.g = 0.02; p.wet = 0; sfx("rustle"); burst(x, y - 40 * u, "#a87c48", 9, ".o"); say(`You planted a ${b.name} Berry. Give it some water!`); return true; }
      if (ripe(p)) { const k = p.kind; plant(p); p.g = 0; p.wet = 0; sfx("pop"); say(`A ripe ${k.name} Berry! Who wants it?`); C.drop(k, x, y - 110 * u); return true; }
      if (C.calm.matches) { p.g = min(1, p.g + 0.4); say(ripe(p) ? `The ${p.kind.name} Berry's ripe.` : "It grew a little."); return true; }
      if (watering) { say("The watering can's busy. One moment!"); return true; } watering = true; say(`You're watering a ${p.kind.name} Berry.`); const g = (function* () { try { yield* pour(n); say(ripe(p) ? `The ${p.kind.name} Berry's ripe! Click it to pick it.` : "It's growing. It'd like some more."); yield* back(); } finally { watering = false; S.can = null; } })(); jobs.add(g); return true;
    }
    if (id.startsWith("cab")) return play(n), true;
    if (id === "prize") { sfx("shiny"); say("Prizes from the arcade. Pick a machine and play!"); return true; }
    if (id === "fire") { S.fire = 1; sfx("fizz"); fx.spray(16, (i, q, r) => ({ x: P.fire[0], y: P.fire[1] - 40 * u, vx: (q - 0.5) * 3, vy: -2 - r * 2, drag: 0.93, life: 18 + r * 8, ch: r > 0.5 ? "*" : ".", c: r > 0.4 ? "#ffd45e" : "#ff9a3c", size: 13 })); if (C.busy() || C.calm.matches || !acts.toast()) say("The fire's crackling."); return true; }
    if (id === "saw") { if (rocking) return true; tilt = -tilt; sfx("knock"); if (C.busy() || C.calm.matches || !acts.rock()) say("Up one side, down the other."); if (C.calm.matches) S.saw = tilt; return true; }
    if (id === "boat") { if (S.boat.busy) return true; const [a, b] = range(); S.boat.v = (S.boat.x < (a + b) / 2 ? 1 : -1) * 13 * u; sfx("surf"); ripple(S.boat.x, S.boat.y, 1.4); if (C.busy() || C.calm.matches || !acts.sail()) say("The boat's drifting off."); return true; }
    return false;
  }
  // (where it can drift to by itself: a stretch by each shore)
  const range = () => (side() ? [C.P.X(2060), docks()[1]] : [docks()[0], C.P.X(1140)]);
  let tag = null;
  function step() {
    for (const g of [...jobs]) if (g.next().done) jobs.delete(g);
    for (const p of S.pots) { p.wet = max(0, p.wet - 0.003); if (p.g < 1) p.g = min(1, p.g + (p.wet > 0 ? 0.0016 : 0.0005)); }
    S.fire *= 0.975; S.arc[0] = max(game?.i === 0 ? 1 : 0, S.arc[0] - 0.06); S.arc[1] = max(game?.i === 1 ? 1 : 0, S.arc[1] - 0.06); if (!rocking) S.saw += (tilt - S.saw) * 0.22;
    const t = S.boat; if (!t.busy) { const [a, b] = range(); t.v *= 0.93; t.x += t.v; if (t.x < a) t.x += (a - t.x) * 0.08; if (t.x > b) t.x += (b - t.x) * 0.08; if (abs(t.v) > 2 && C.tick % 5 === 0) ripple(t.x - sign(t.v) * 70 * C.P.u, t.y + 4, 0.6); }
    if (tag && C.tick % 3 === 0) tag.style.left = t.x - 90 * C.P.u + "px";
  }
  return {
    acts, ideas, poke, step, play, playing: () => !!game, quit: () => game?.quit(),
    layers: (g) => (C.seen(S.boat.x, 110 * C.P.u) ? [{ y: S.boat.y - 2, go: () => boat(g) }, { y: S.boat.y, go: () => boat(g, true) }] : []),
    // (measured again: the boat goes back where it was, and the can to its place)
    placed() {
      const { P } = C, k = S.boat ? (S.boat.x - S.boat.mid) / S.boat.u : -590; S.boat = { x: C.W / 2 + k * P.u, y: P.boat[1], v: 0, busy: false, mid: C.W / 2, u: P.u }; S.can = null; watering = rocking = false; jobs.clear();
      tag = document.createElement("button"); tag.type = "button"; tag.className = "cave__spot"; tag.dataset.spot = "boat"; tag.setAttribute("aria-label", "Boat"); Object.assign(tag.style, { left: S.boat.x - 90 * P.u + "px", top: P.boat[1] - 34 * P.u + "px", width: 180 * P.u + "px", height: 46 * P.u + "px" }); C.layer.append(tag);
    },
  };
}
