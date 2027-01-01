import { WOOPER, BRAVIARY, loadCast, roll, luck, bodyOf } from "./cast.js";
import { turner } from "./shiny.js";
import { sfx } from "./sound.js";
import { createFx } from "./meadow-fx.js";
import { createActs } from "./meadow-acts.js";
import { hurt } from "./tag.js";
import { createPlay } from "./meadow-play.js";

const { sin, cos, abs, min, max, PI, random, round, floor, ceil, hypot, sign } = Math;
const TAU = PI * 2, clamp = (n, a, b) => max(a, min(b, n)), ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// Everyone who comes to the valley. gait: how they get about; turn: how they come round to face
// the other way; over: how they cross the river. pace: in body lengths a second
const cast = [
  { name: "Wooper", lv: 8, line: "used Water Gun!", sound: "bubble", c: ["#8fe3ff", "#d9f7ff"], gait: "waddle", turn: "shuffle", over: "swim", pace: 0.62 },
  { name: "Leafeon", lv: 28, line: "used Leaf Blade!", sound: "rustle", c: ["#b4ee6c", "#5fd59a"], gait: "lope", turn: "skid", over: "leap", pace: 1.35, tile: 0, hip: 0.7 },
  { name: "Shaymin", lv: 45, line: "made the meadow bloom!", sound: "hatch", c: ["#ffa9c4", "#fff0a8"], gait: "scurry", turn: "circle", over: "leap", pace: 0.95, tile: 1, hip: 0.82 },
  { name: "Celebi", lv: 50, line: "slipped through time!", sound: "shiny", c: ["#b8ffd9", "#fff6b0"], gait: "hover", turn: "twirl", over: "fly", pace: 1.05, tile: 2 },
  { name: "Bulbasaur", lv: 9, line: "used Vine Whip!", sound: "pop", c: ["#7fd06a", "#ffe27a"], gait: "plod", turn: "step", over: "swim", pace: 0.5, tile: 3, hip: 0.8 },
  { name: "Chikorita", lv: 10, line: "used Razor Leaf!", sound: "rustle", c: ["#a5e860", "#e2ffa6"], gait: "skip", turn: "skip", over: "leap", pace: 0.85, tile: 4, hip: 0.84 },
  { name: "Turtwig", lv: 12, line: "used Earthquake!", sound: "knock", c: ["#e0b578", "#a8794c"], gait: "stomp", turn: "stamp", over: "swim", pace: 0.4, tile: 5, hip: 0.82 },
  { name: "Rowlet", lv: 11, line: "looped the loop!", sound: "pop", c: ["#fff0c8", "#7fd6b4"], gait: "hop", turn: "hop", over: "fly", pace: 0.8, tile: 6, hip: 0.88, wing: { at: [0.8, 0.46], len: 0.74, c: ["#a87a5c", "#dcb48e", "#fff0d8"] } },
  { name: "Whimsicott", lv: 26, line: "used Cotton Guard!", sound: "bubble", c: ["#fffbe8", "#e6dcc0"], gait: "drift", turn: "tumble", over: "fly", pace: 0.7, tile: 7 },
  { name: "Dragonair", lv: 33, line: "called up a Whirlpool!", sound: "shiny", c: ["#9fdcff", "#f0fbff"], gait: "glide", turn: "dive", pace: 0.75, tile: 8 },
  { name: "Swanna", lv: 36, line: "used Aqua Ring!", sound: "splash", c: ["#e6faff", "#8fd0ff"], gait: "paddle", turn: "flare", pace: 0.7, tile: 9, wing: { at: [0.58, 0.55], len: 0.78, c: ["#a9c6e6", "#e2edf8", "#ffffff"] } },
  { name: "Braviary", lv: 54, line: "used Air Slash!", sound: "cry", c: ["#ffe1c4", "#ffffff"], gait: "soar", turn: "bank", pace: 0.9 },
  { name: "Noctowl", lv: 24, line: "used Hypnosis!", sound: "hoot", c: ["#ffd9ee", "#c9b0ff"], gait: "perch", turn: "swivel", pace: 1, tile: 10, wing: { at: [0.42, 0.42], len: 0.92, c: ["#5d3f3c", "#8a6158", "#dccba4"] } },
];
const LAND = [1, 2, 3, 4, 5, 6, 7, 8];
// How long each takes to come round, in ticks
const TURN = { shuffle: 9, skid: 7, circle: 9, twirl: 12, step: 11, skip: 7, stamp: 13, hop: 7, tumble: 13, dive: 20, flare: 12, bank: 15, swivel: 12 };

// Their eyelids: across, down, how wide and tall, and the colour of the skin round the eye
const LIDS = {
  1: [[0.14, 0.47, 0.045, 0.045, "#efd9a6"], [0.3, 0.47, 0.05, 0.045, "#efd9a6"]], 2: [[0.165, 0.53, 0.035, 0.07, "#eef1ee"]], 3: [[0.385, 0.69, 0.095, 0.135, "#cfe0b6"], [0.125, 0.65, 0.025, 0.085, "#cfe0b6"]],
  4: [[0.47, 0.49, 0.072, 0.105, "#7cc0a4"], [0.075, 0.47, 0.032, 0.09, "#7cc0a4"]], 5: [[0.37, 0.555, 0.07, 0.08, "#cfdca4"], [0.158, 0.57, 0.035, 0.065, "#c5d39a"]], 6: [[0.41, 0.56, 0.065, 0.085, "#b5c98c"]],
  8: [[0.365, 0.575, 0.032, 0.045, "#8a6450"], [0.555, 0.57, 0.032, 0.045, "#8a6450"]], 9: [[0.51, 0.26, 0.04, 0.05, "#5f9fd8"]],
};

// One visitor, cut from the sheet and moved by its joints: head and leaves sway, legs step, wings beat
function cut(sheet, who, id) {
  const surface = document.createElement("canvas"), g = surface.getContext("2d", { willReadFrequently: true }), W = surface.width = surface.height = 256;
  g.drawImage(sheet, (who.tile % 6) * W, floor(who.tile / 6) * W, W, W, 0, 0, W, W);
  const a = g.getImageData(0, 0, W, W).data;
  let l = W, r = 0, u = W, b = 0;
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) if (a[(y * W + x) * 4 + 3] > 90) { l = min(l, x); r = max(r, x); u = min(u, y); b = max(b, y); }
  const w = r - l + 1, h = b - u + 1;
  // Where each leg is: the runs of paint just over the ground
  const hip = who.hip ? round(h * who.hip) : h, legs = [];
  if (who.hip) {
    const y = u + round(h * 0.94), runs = [];
    for (let x = 0, from = -1; x <= w; x++) { const on = x < w && a[(y * W + l + x) * 4 + 3] > 90; if (on && from < 0) from = x; if (!on && from >= 0) { if (x - from > 3) runs.push([from, x]); from = -1; } }
    if (!runs.length) runs.push([0, w]);
    runs.forEach((run, i) => legs.push([i ? round((runs[i - 1][1] + run[0]) / 2) : 0, i < runs.length - 1 ? round((run[1] + runs[i + 1][0]) / 2) : w]));
  }
  const neck = round(h * ({ 1: 0.5, 4: 0.36, 5: 0.34, 6: 0.3, 10: 0.42, 12: 0.4 }[id] || 0));
  const def = { w, h, pad: who.wing ? 150 : 46, parts: [] }, turn = turner(who.name.toLowerCase());
  let glow = null; const inks = new Map();
  def.recolor = (copy) => { if (turn) glow ||= copy(surface, turn); };
  // (a colour that's drawn, not cut from the sheet, on a shiny one)
  const ink = (c) => {
    if (!def.shiny || !glow) return c;
    if (!inks.has(c)) inks.set(c, `rgb(${turn(...[1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))).map(round).join(" ")})`);
    return inks.get(c);
  };
  const band = (ctx, x, y, bw, bh, dx = 0, dy = 0) => { if (bw > 0 && bh > 0) ctx.drawImage((def.shiny && glow) || surface, l + x, u + y, bw, bh, x + dx, y + dy, bw, bh + 0.6); };
  // A wing: long feathers fanned from the shoulder, folding as it comes up
  const wing = (ctx, beat, open, near) => {
    const { at, len, c } = who.wing, R = h * len * open;
    if (R < 4) return;
    ctx.save(); ctx.translate(w * (near || id !== 7 ? at[0] : 1 - at[0]), h * at[1]); ctx.scale(near ? 1 : -1, 1); ctx.rotate(-0.25 - beat * 0.85);
    for (const [row, n, size] of [[0, 7, 1], [1, 6, 0.72], [2, 5, 0.46]]) {
      for (let i = n - 1; i >= 0; i--) {
        const k = i / (n - 1), q = -0.18 + k * (0.95 - beat * 0.3), L = R * size * (1 - k * 0.42);
        ctx.save(); ctx.rotate(q); ctx.beginPath(); ctx.moveTo(0, -R * 0.05); ctx.quadraticCurveTo(L * 0.6, -R * 0.13, L, 0); ctx.quadraticCurveTo(L * 0.6, R * 0.1, 0, R * 0.08); ctx.closePath();
        ctx.fillStyle = ink(near ? c[row] : c[max(0, row - 1)]); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "rgba(38, 28, 36, 0.62)"; ctx.stroke(); ctx.restore();
      }
    }
    ctx.restore();
  };
  def.draw = (ctx, st) => {
    const { phase, wind = 0, effort = 0, step, swing = 0, look = 0, fly = 0, beat = 0, blink, visible = 1 } = st;
    ctx.save();
    ctx.beginPath(); ctx.rect(-300, -300, w + 600, 300 + h * visible); ctx.clip();
    if (fly > 0.22 && who.wing) wing(ctx, beat, fly, false);
    if (id === 9) for (let y = 0; y < h; y += 3) band(ctx, 0, y, w, min(3, h - y), w * (0.045 + effort * 0.03) * sin(phase * 1.5 - (y / h) * 5) * (1 - (y / h) * 0.55));
    else {
      // Celebi's wings are a blur
      const flit = id === 3 ? [round(w * 0.58), round(h * 0.45), round(h * 0.72)] : null;
      for (let y = 0; y < neck; y += 3) {
        const k = 1 - y / neck, lean = wind * 0.06 + sin(phase * 0.9) * 0.028 + swing * 0.07 - effort * (id === 10 ? 0.14 : -0.07) + (id === 12 ? look * 0.07 : 0);
        band(ctx, 0, y, w, min(3, neck - y), k * k * w * lean);
      }
      if (flit) {
        band(ctx, 0, 0, w, flit[1]); band(ctx, 0, flit[1], flit[0], flit[2] - flit[1]); band(ctx, 0, flit[2], w, h - flit[2]);
        ctx.save(); ctx.translate(flit[0], flit[2]); ctx.rotate(-0.12 + 0.42 * sin(phase * 13)); ctx.translate(-flit[0], -flit[2]); band(ctx, flit[0], flit[1], w - flit[0], flit[2] - flit[1]); ctx.restore();
      } else band(ctx, 0, neck, w, hip - neck);
      // Each leg swings from the hip and lifts as it comes forward (all of them face left)
      if (hip < h && fly < 0.5) legs.forEach(([x0, x1], i) => {
        const q = step == null ? 0 : step + (i % 2 ? PI : 0) + (i > 1 ? 0.7 : 0), reach = step == null ? 0 : cos(q) * h * 0.075, up = step == null ? 0 : max(0, sin(q)) * h * 0.06;
        for (let y = hip; y < h; y += 2) { const k = (y - hip) / (h - hip); band(ctx, x0, y, x1 - x0, min(2, h - y), reach * k, -up * k); }
      });
    }
    if (blink && (id === 12 || id === 7)) {
      const owl = id === 12;
      for (const ex of owl ? [0.255, 0.46] : [0.245, 0.62]) {
        const x = w * ex, y = h * 0.316;
        ctx.fillStyle = ink(owl ? "#856651" : "#f2e0c7"); ctx.fillRect(x - w * 0.066, y - h * 0.075, w * 0.132, h * 0.15);
        ctx.fillStyle = "#412f30"; ctx.fillRect(x - w * 0.066, y, w * 0.132, h * 0.021);
      }
    }
    if (blink && LIDS[id]) for (const [ex, ey, rx, ry, c] of LIDS[id]) {
      const x = w * ex + (id === 9 ? w * (0.045 + effort * 0.03) * sin(phase * 1.5 - ey * 5) * (1 - ey * 0.55) : 0), y = h * ey;
      ctx.beginPath(); ctx.ellipse(x, y, w * rx, h * ry, 0, 0, TAU); ctx.fillStyle = ink(c); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x, y, w * rx * 0.95, h * ry * 0.45, 0, 0.1, PI - 0.1); ctx.lineWidth = max(3.2, h * 0.02); ctx.strokeStyle = "#33262c"; ctx.stroke();
    }
    if (fly > 0.22 && who.wing) wing(ctx, beat, fly, true);
    ctx.restore();
  };
  return def;
}
// (the pond's own puppets, kept to what's above the water)
const wade = (puppet) => Object.assign(Object.create(puppet), { root: puppet, draw(ctx, st) { ctx.save(); ctx.beginPath(); ctx.rect(-200, -300, puppet.w + 400, 300 + puppet.h * (st.visible ?? 1)); ctx.clip(); puppet.draw(ctx, st); ctx.restore(); } });

const shuffled = (list) => { const a = list.slice(); for (let j = a.length - 1; j > 0; j--) { const k = floor(random() * (j + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };

export function createMeadow(V, river) {
  const { G, A } = V, fx = createFx(), sheet = new Image(), art = [];
  sheet.src = "assets/valley-cast.webp";
  const loaded = Promise.all([loadCast([WOOPER, BRAVIARY]), sheet.decode()]).then(() => {
    art[0] = wade(WOOPER); art[11] = wade(BRAVIARY);
    cast.forEach((who, id) => { if (who.tile != null) art[id] = cut(sheet, who, id); });
    for (const m of [...residents, ...birds]) lucky(m);
  });

  // kind: on land, in the river, or up in the air. x and y are shares of the view, so a resize keeps
  // everyone's place; z is how far off the ground, in body heights
  const slot = (id, kind, x, y) => ({ id, kind, x, y, z: 0, dir: -1, box: null, phase: random() * 6, g: random() * 6, rest: 60 + random() * 480, to: null, turn: null, act: null, wet: 0, fly: 0, gone: 0, vx: 0 });
  let queue = shuffled(LAND);
  const residents = [slot(0, "land", 0.68, 0.8), slot(queue.shift(), "land", 0.24, 0.66), slot(queue.shift(), "land", 0.86, 0.68), slot(random() < 0.5 ? 9 : 10, "river", 0, 0.76)];
  const birds = [slot(11, "sky", 0.55, 0.3), slot(12, "sky", 0, 0)];
  // Now and then one of them is shiny: it glints as it turns up, and every so often after that
  let everyone = luck.all;
  const isShiny = (m) => !!(art[m.id] && bodyOf(art[m.id]).shiny);
  function lucky(m) { if (art[m.id] && roll(art[m.id])) m.glint = 60; }
  function glints(dt) {
    if (luck.all !== everyone) { everyone = luck.all; [...residents, ...birds].forEach(lucky); }
    for (const m of guests) if (m.box && isShiny(m) && !m.leaving && (m.glint = (m.glint ?? 60) - dt) <= 0) { m.glint = 110 + random() * 120; play.glint(m.box[0] + m.box[2] * (0.25 + random() * 0.5), m.box[1] + m.box[3] * (0.2 + random() * 0.4)); if (!m.told) { m.told = true; sfx("shiny"); if (!everyone) V.say(`Whoa! A shiny ${cast[m.id].name.toUpperCase()}!`); } }
  }
  let sky = [], guests = [], wait = 1500, going = null, lead = 300, pair = null, beside = null, was = 0, placed = false;

  const X = (u) => V.S.X(u) * G.cw;
  const banks = (v) => { const [mid, half] = river(v); return [X(mid - half), X(mid + half)]; };
  const midstream = (v) => { const [mid] = river(v); return X(mid); };
  const body = () => { const small = G.W / G.H < 0.84; return min(G.W * (small ? 0.2 : 0.16), G.H * 0.15, 158); };
  const deep = (y) => 0.84 + 0.4 * clamp((y - 0.6) / 0.28, 0, 1);
  const wetAt = (x, y) => { const c = floor(x / G.cw), r = floor(y / G.ch); return c >= 0 && c < G.cols && r >= 0 && r < G.rows && !!V.S.wet[r * G.cols + c]; };
  // The signpost stands on the left, over everyone: nobody walks, meets or is set down where it'd cover them.
  // post is [right edge, foot]; low is how far down somebody's feet are once their head's clear of it
  let post = [0, 0];
  const aside = (on) => document.querySelector(".side--back")?.classList.toggle("is-faint", on);
  const low = (m) => post[1] + (m.h ? m.h / (m.kind === "sky" ? 1 : deep(m.y)) * deep(0.86) : body() * 1.2) * (m.kind === "river" ? 1.34 : ["hover", "drift", "hop"].includes(cast[m.id].gait) ? 1.38 : 1.18) + 8, edge = (m) => post[0] + (m.w || body()) * 0.64 + 8;
  const signed = (m, x, y) => post[0] > 0 && x < edge(m) && y < low(m);
  const perch = () => [G.W * V.PERCH[0], G.H * V.PERCH[1]];

  function describe() {
    V.canvas.setAttribute("aria-label", (document.documentElement.dataset.town === "tx" ? "ASCII Hill Country meadow" : "ASCII river meadow") + ". On land: " + residents.slice(0, 3).map((m) => cast[m.id].name).join(", ") + ". In the river: " + cast[residents[3].id].name + ". Overhead: " + sky.map((m) => cast[m.id].name).join(" and ") + ".");
  }
  // Whether somebody at x, y would stand in front of anybody, or behind them, where they are or where they're off to
  const clash = (m, x, y, room = 1) => guests.some((o) => o !== m && o.kind !== "sky" && [[o.x, o.y], o.to || [o.x, o.y]].some(([ox, oy]) => abs(ox * G.W - x) < body() * 1.45 * room && abs(oy * G.H - y) < body() * 1.05 * room));
  // Somewhere to walk to, clear of the water, the edges and everyone else
  function ground(m, side) {
    const w = body() * 0.9;
    for (let i = 0; i < 80; i++) {
      const y = 0.625 + random() * 0.245, [l, r] = banks(y), a = side < 0 ? w * 0.6 : max(w * 0.6, r + w * 0.55), b = side < 0 ? min(G.W - w * 0.6, l - w * 0.55) : G.W - w * 0.6;
      if (b <= a) continue;
      const x = a + random() * (b - a);
      if (signed(m, x, y * G.H) || clash(m, x, y * G.H, i < 50 ? 1 : 0.66)) continue;
      return [x / G.W, y];
    }
    return null;
  }
  const sideOf = (m) => { const [l, r] = banks(clamp(m.y, 0.6, 0.9)); return m.x * G.W < (l + r) / 2 ? -1 : 1; };
  function pool(m, n = 0) {
    const y = 0.68 + random() * 0.16, [l, r] = banks(y), room = max(0, (r - l) / 2 - body() * 0.62);
    const x = clamp((midstream(y) + (random() - 0.5) * 2 * room) / G.W, 0.1, 0.92);
    return n < 30 && (signed(m, x * G.W, y * G.H) || clash(m, x * G.W, y * G.H, n < 20 ? 0.9 : 0.6)) ? pool(m, n + 1) : [x, y];
  }
  function size() {
    const time = document.documentElement.dataset.vale;
    sky = time === "day" ? [birds[0]] : time === "night" ? [birds[1]] : birds;
    guests = [...residents, ...sky];
    const sign = document.querySelector(".side--back"); post = sign?.offsetWidth ? [sign.offsetLeft + sign.offsetWidth - V.canvas.offsetLeft, sign.offsetTop + sign.offsetHeight - V.canvas.offsetTop] : [0, 0];
    part(); play.clear();
    for (const m of birds) if (!sky.includes(m)) { m.box = null; m.act = null; }
    if (!placed) { placed = true; residents.forEach((m, i) => { m.to = null; const p = i === 3 ? pool(m) : ground(m, i === 1 ? -1 : 1) || ground(m, 1); if (p) [m.x, m.y] = p; }); }
    else residents.forEach((m, i) => { m.leap = null; m.way = null; if (m.to) m.to = null; if (i === 3) m.x = midstream(m.y) / G.W; else if (wetAt(m.x * G.W, m.y * G.H) || signed(m, m.x * G.W, m.y * G.H)) { const p = ground(m, sideOf(m)); if (p) [m.x, m.y] = p; } });
    fx.clear(); describe();
  }

  const face = (m, dir) => { if (dir && dir !== m.dir && !m.turn) m.turn = { p: 0, from: m.dir, to: dir, style: cast[m.id].turn }; };
  const start = (m, name, target, long) => { if (!m?.box || V.quiet || m.held || m.toss || m.leaving || m.leap) return; m.act = { name, target, p: 0, long, n: 0, once: {}, from: [m.x, m.y], dir: m.dir }; m.to = null; };
  const LONG = [38, 30, 44, 46, 30, 32, 40, 40, 44, 46, 40, 44, 46];
  const move = (m, target) => start(m, "move", target, LONG[m.id]);

  // ---------- The acts (js/meadow-acts.js): alone, and two at a time ----------
  const acts = createActs({ fx, V, G, sfx, wetAt, splash: (...a) => splash(...a), dust: (...a) => dust(...a) });
  // ---------- Poked, carried, thrown, and a line in the river (js/meadow-play.js) ----------
  const play = createPlay({
    fx, V, G, A, sfx, wetAt, banks, perch, splash: (...a) => splash(...a), dust: (...a) => dust(...a), name: (m) => title(m), guests: () => guests,
    // (vx: which way it has to bounce, if it's come down behind the signpost)
    near(m, x, y, high) {
      const H = G.H; let gy = m.kind === "river" ? clamp(y, H * 0.68, H * 0.88) : clamp(y, H * 0.625, H * 0.9);
      // (held up over the trees, there's no telling how far off: the river, if it's under there, or the middle of the meadow)
      if (high && y < H * 0.62) { let a = 0, b = 0; for (let v = 0.68; v < 0.87; v += 0.01) if (wetAt(x, v * H)) { a ||= v; b = v; } gy = H * (a ? (a + b) / 2 : 0.7); }
      return { gy, vx: m.kind !== "sky" && signed(m, x, gy) ? 9 : 0 };
    },
    shore: (m) => ground(m, sideOf(m)) || ground(m, -sideOf(m)), home: (m) => { if (m.kind === "land" && !m.in) beside = m; },
  });
  const title = (m) => cast[m.id].name.toUpperCase();
  const free = (m) => !!m?.box && !m.act && !m.leap && !m.turn && !m.leaving && !m.held && !m.toss && !m.soaked && !m.pair && m.wet < 0.1 && m.fly < 0.3;
  // One of its two other moves. If it reaches out, it's toward the side with the room
  function solo(m, a) {
    const reach = (a.room || 0) * m.h, open = (d) => { const x = m.x * G.W + d * reach; let k = x < 20 || x > G.W - 20 || signed(m, x, m.y * G.H) ? -2 : 0; for (const o of guests) if (o !== m && o.box && abs(o.y - m.y) < 0.12 && (o.x - m.x) * d > 0 && abs(o.x * G.W - m.x * G.W) < reach) k--; if (m.kind === "river" && wetAt(x, m.y * G.H)) k += 0.5; return k; };
    start(m, "solo", null, a.long);
    if (!m.act) return;
    m.act.def = a;
    if (reach && m.kind !== "sky") { const d = open(-m.dir) > open(m.dir) ? -m.dir : m.dir; face(m, d); m.act.dir = d; }
  }
  // Each time it's asked: the next thing it knows
  function perform(m) {
    const k = m.did = ((m.did ?? -1) + 1) % (m.id === 12 ? 4 : 3), a = acts.solo[m.id][k - 1];
    if (k === 0) { move(m); return title(m) + " " + cast[m.id].line; }
    if (k === 3) { start(m, "round", null, 120); return title(m) + " went for a fly round the river."; }
    solo(m, a); return a.line;
  }
  function part(m) {
    if (!pair || (m && m !== pair.A && m !== pair.B)) return;
    for (const o of [pair.A, pair.B]) { if (o.act?.name === "duet") o.act = null; o.pair = null; o.lure = null; }
    pair = null; lead = max(lead, 300);
  }
  // Where the two of them can stand, near where they are now, with room for what they're about to do
  function meeting(def, A, B) {
    const { W, H } = G, w = (A.w + B.w) / 2; let best = null, least = 1e9;
    const other = residents.slice(0, 3).filter((o) => o !== A && o !== B && o.box), dry = (x, y) => !signed(A, x, y) && !signed(B, x, y) && x > A.w * 0.55 && x < W - A.w * 0.55 && !wetAt(x, y) && !wetAt(x - w * 0.3, y) && !wetAt(x + w * 0.3, y);
    const clear = (x0, x1, y) => !other.some((o) => abs(o.y * H - y) < w * 0.55 && o.x * W > min(x0, x1) - w && o.x * W < max(x0, x1) + w);
    for (let i = 0; i < 90; i++) {
      const y = (0.64 + random() * 0.2) * H, d = random() < 0.5 ? -1 : 1; let a, b;
      if (def.place === "river") { const [l, r] = banks(y / H); if (r - l < B.w * 0.8) continue; a = [d > 0 ? l - A.w * 0.56 : r + A.w * 0.56, y]; b = [d > 0 ? min((l + r) / 2, l + B.w * 0.62) : max((l + r) / 2, r - B.w * 0.62), y]; }
      else if (def.place === "sky") { a = [i ? clamp(A.x + (random() - 0.5) * 0.5, 0, 1) * W : A.x * W, i ? y : A.y * H]; if (B.id === 12 && abs(a[0] - B.x * W) < W * 0.1) continue; b = null; if (def.room && !dry(a[0] + (a[0] < W / 2 ? 1 : -1) * def.room * A.h, a[1])) continue; }
      else { const x = random() * W, D = def.gap * w; a = [x, y]; b = [x + d * D, y]; const e = b[0] + d * (def.room || 0) * A.h; if (!dry(...b) || !dry(e, y) || (def.room && !dry((b[0] + e) / 2, y))) continue; }
      if (!dry(...a) || !clear(a[0], b ? b[0] : a[0], a[1])) continue;
      const far = hypot(a[0] - A.x * W, a[1] - A.y * H) + (b ? hypot(b[0] - B.x * W, b[1] - B.y * H) : 0) + (b && (A.x < B.x) !== (a[0] < b[0]) ? w * 2 : 0);
      if (far < least) { least = far; best = [a, b]; }
    }
    return best;
  }
  function join(def, A, B, near) {
    part();
    const spot = meeting(def, A, B); if (!spot) return false;
    if (near && hypot(spot[0][0] - A.x * G.W, spot[0][1] - A.y * G.H) > near) return false;
    pair = { def, A, B, n: 0 }; A.pair = B.pair = pair;
    [A, B].forEach((m, i) => { const p = spot[i]; if (p) { m.to = [p[0] / G.W, p[1] / G.H]; m.keen = 1.35; } });
    return true;
  }
  // The next thing in the pack that these two, or any two who are free, can do
  let pack = shuffled(acts.duet);
  function together(m, o) {
    if (pair || V.quiet) return false;
    const ok = (list, x) => !list || list.includes(x.id);
    for (const def of pack) {
      const land = residents.slice(0, 3).filter(free), others = def.place === "river" ? [residents[3]].filter(free) : def.place === "sky" ? sky.filter(free) : land;
      const pairs = []; for (const A of land) for (const B of others) if (A !== B && ok(def.a, A) && ok(def.b, B) && (!m || ((A === m || B === m) && (!o || A === o || B === o)))) pairs.push([A, B]);
      for (const [A, B] of shuffled(pairs)) if (join(def, A, B, o && G.W * 0.3)) { pack = pack.filter((q) => q !== def).concat(def); return true; }
    }
    return false;
  }
  // They walk up to each other, turn, and off they go
  function meet() {
    const { def, A, B } = pair; if (A.act || B.act) return;
    if (++pair.n > 260) return part();
    if (A.to || B.to || A.turn || B.turn) return;
    const d = sign(B.x - A.x) || 1; let set = true;
    for (const [m, q] of [[A, d], [B, -d]]) if (m.kind !== "sky" && m.dir !== q) { face(m, q); set = false; }
    if (!set || pair.n < 4) return;
    for (const m of [A, B]) start(m, "duet", null, def.long);
    if (!A.act || !B.act) return part();
    A.act.def = def; A.act.B = B; A.act.dir = d;
    V.say(def.line(title(A), title(B), document.documentElement.dataset.vale === "night"));
  }
  // What an act is given: who's in it, how far through it is, and where they are
  function actor(m) {
    return {
      m, get x() { return m.x * G.W; }, get y() { return m.y * G.H; }, w: m.w, h: m.h * (m.kind === "river" ? 0.88 : 1), get d() { return m.dir; }, get sy() { return m.pose.sy ?? 1; },
      face: (q) => face(m, q), pose(o) { Object.assign(m.pose, o); },
      at(u, v) {
        const P = m.pose, q = P.rot || 0, H = this.h, lift = (P.up || 0) * H, X = m.dir * u * m.w * abs(P.sx ?? 1), Y = v * H * (P.sy ?? 1), mid = P.roll ? H / 2 : 0;
        return [m.x * G.W + (P.dx || 0) * m.h + X * cos(q) + (Y - mid) * sin(q), m.y * G.H - lift - mid + X * sin(q) - (Y - mid) * cos(q)];
      },
      top(u = 0, v = 0) { return this.at(u, 1 + v); },
    };
  }
  const seg = (p, a, b) => clamp((p - a) / (b - a), 0, 1), hump = (p, a, b) => sin(seg(p, a, b) * PI);
  function run(m, dt) {
    const a = m.act, { p, long, def } = a, c = a.c ||= {
      A: actor(m), B: a.B && actor(a.B), n: 0, from: a.from, dir: a.dir, night: document.documentElement.dataset.vale === "night",
      seg: (x, y) => seg(c.p, x, y), hump: (x, y) => hump(c.p, x, y), hit: hump,
      once: (k, on) => { if (!on || a.once[k]) return false; return a.once[k] = true; },
      every: (n) => { const i = floor(c.p * long / n), k = "e" + n; if (a.once[k] === i) return false; a.once[k] = i; return true; },
      memo: (k, make) => (a.once["m" + k] ??= make()),
    };
    c.p = p; c.dt = dt; c.t = V.t; c.d = c.run = c.B ? a.dir : m.kind === "sky" ? m.dir : a.dir;
    for (const o of [c.A, c.B]) if (o) { o.w = o.m.w; o.h = o.m.h * (o.m.kind === "river" ? 0.88 : 1); }
    def.run(c);
  }

  function touch(x, y, wet, moon) {
    if (V.quiet) return;
    const to = [x / G.W, y / G.H];
    if (moon && sky.includes(birds[1])) { start(birds[1], "moon", to, 90); V.say("Moonlight catches on NOCTOWL’s feathers."); sfx("hoot"); return; }
    if (play.line) { play.hook(); return; }
    if (wet) {
      play.castAt(x, y);
      // (whoever's in the river comes for a look, and keeps off the line)
      const m = residents[3], [l, r] = banks(to[1]), room = min(m.w * 0.5, (r - l) * 0.4), off = m.x * G.W < x ? -1 : 1, by = (d) => clamp(x + d * m.w * 0.95, l + room, r - room), tx = abs(by(off) - x) > m.w * 0.6 ? by(off) : by(-off);
      if (to[1] > 0.67 && !m.act && !m.held && !m.toss && !m.leaving && !m.pair && abs(tx - x) > m.w * 0.5 && !signed(m, tx, y)) m.to = [tx / G.W, clamp(to[1], 0.68, 0.88)];
      return;
    }
    if (y > 0.6 * G.H) {
      const near = residents.slice(0, 3).filter((m) => m.box && !m.held && !m.toss && !m.act && !m.leap && !m.leaving && !m.pair).sort((a, b) => hypot(a.x - to[0], a.y - to[1]) - hypot(b.x - to[0], b.y - to[1]))[0];
      if (near && !signed(near, x, y)) { near.to = [clamp(to[0], 0.05, 0.95), clamp(to[1], 0.62, 0.9)]; near.keen = 1.5; }
    } else if (y < G.H * 0.42 && sky.includes(birds[0])) { start(birds[0], "swoop", to, 46); sfx("cry", "braviary", to[0] * 2 - 1); }
  }

  // Once a minute or so somebody does something, most often two of them together. In between they mostly
  // stand about; the river's visitor and those on land change every few minutes
  function step() {
    if (V.quiet || guests.some((m) => m.held || m.toss)) return;
    // (set down next to somebody: they find something to do)
    if (beside) {
      const m = beside, o = guests.filter((q) => q !== m && free(q) && hypot((q.x - m.x) * G.W, (q.y - m.y) * G.H * 1.4) < m.w * 2.1).sort((a, b) => hypot(a.x - m.x, a.y - m.y) - hypot(b.x - m.x, b.y - m.y))[0];
      beside = null; if (o && free(m)) together(m, o);
    }
    if (pair) meet();
    const busy = pair || guests.some((m) => m.act);
    if (!busy && --lead <= 0) {
      lead = 540 + random() * 360;
      if (step.solo || !together()) {
        const list = guests.filter((m) => free(m) && m !== step.last), m = list[floor(random() * list.length)];
        if (m) { step.last = m; perform(m); } else lead = 20;
      }
      step.solo = random() < 0.36;
    }
    if (going || --wait > 0) return;
    const next = residents[1 + floor(random() * 3)];
    if (next.pair || next.act) { wait = 30; return; }
    wait = 1500 + random() * 900;
    going = next;
    going.act = null; going.leaving = true; going.gone = 0; going.away = false;
    if (going.kind === "land") { const left = sideOf(going) < 0; going.to = [left ? -0.16 : 1.16, left ? max(going.y, low(going) / G.H) : going.y]; }
  }
  function swap(m) {
    if (m.kind === "river") { m.id = m.id === 9 ? 10 : 9; const p = pool(m); [m.x, m.y] = p; }
    else {
      if (!queue.length) queue = shuffled(LAND);
      const k = max(0, queue.findIndex((id) => !residents.some((o) => o.id === id)));
      m.id = queue.splice(k, 1)[0];
      const side = random() < 0.5 ? -1 : 1, p = ground(m, side) || ground(m, 1) || [0.8, 0.8];
      m.x = side < 0 ? -0.15 : 1.15; m.y = side < 0 ? max(p[1], low(m) / G.H) : p[1]; m.to = p; m.dir = side < 0 ? 1 : -1;
    }
    m.told = false; lucky(m);
    m.away = true; m.turn = null; m.leap = null; m.way = null; m.z = 0; m.wet = 0; m.fly = 0;
    describe();
  }

  // The way there: round everybody, the signpost and as much of the river as it can
  const COLS = 46, ROWS = 14, CX = 1.5 / COLS, CY = 0.32 / ROWS;
  function route(m, tx, ty) {
    const { W, H } = G, B = body(), air = cast[m.id].over === "fly", others = guests.filter((o) => o !== m && o.kind !== "sky" && o.box && !o.held && !o.toss);
    const thick = (x, y) => { let c = signed(m, x, y) ? 40 : 0; for (const o of others) { const d = hypot((x - o.x * W) / ((m.w + o.w) * (o.kind === "river" ? 0.56 : 0.47)), (y - o.y * H) / (B * (o.kind === "river" ? 0.74 : 0.62))); if (d < 1) c += 10 + 16 * (1 - d); } return c; };
    const at = (i) => [((i % COLS + 0.5) * CX - 0.25) * W, (0.59 + (floor(i / COLS) + 0.5) * CY) * H];
    const cell = (x, y) => clamp(floor((x / W + 0.25) / CX), 0, COLS - 1) + clamp(floor((y / H - 0.59) / CY), 0, ROWS - 1) * COLS;
    const from = cell(m.x * W, m.y * H), goal = cell(tx, ty), n = COLS * ROWS, best = new Float64Array(n).fill(1e9), back = new Int16Array(n).fill(-1), done = new Uint8Array(n), open = [from], cost = [];
    const price = (i) => cost[i] ??= 1 + thick(...at(i)) + (!air && wetAt(...at(i)) ? 1.6 : 0);
    best[from] = 0;
    while (open.length) {
      let k = 0; for (let j = 1; j < open.length; j++) if (best[open[j]] < best[open[k]]) k = j;
      const i = open.splice(k, 1)[0]; if (i === goal) break; if (done[i]) continue; done[i] = 1;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const c = i % COLS + dx, r = floor(i / COLS) + dy, q = c + r * COLS; if (c < 0 || c >= COLS || r < 0 || r >= ROWS || done[q]) continue;
        const b = best[i] + hypot(dx * CX * W, dy * CY * H) * price(q); if (b < best[q]) { best[q] = b; back[q] = i; open.push(q); }
      }
    }
    const list = []; for (let i = back[goal]; i >= 0 && i !== from; i = back[i]) list.unshift(at(i)); list.push([tx, ty]);
    // (straight on wherever nothing's in the way)
    const bill = (a, b) => { const k = max(1, ceil(hypot(b[0] - a[0], b[1] - a[1]) / 14)); let c = 0; for (let i = 1; i <= k; i++) { const x = a[0] + (b[0] - a[0]) * i / k, y = a[1] + (b[1] - a[1]) * i / k; c += 14 * (1 + thick(x, y) + (!air && wetAt(x, y) ? 1.6 : 0)); } return c; };
    const way = []; let here = [m.x * W, m.y * H];
    for (let i = 0; i < list.length;) {
      let j = i, sum = bill(here, list[i]); for (let k = i + 1, c = sum; k < list.length; k++) { c += bill(list[k - 1], list[k]); if (bill(here, list[k]) <= c * 1.02) j = k; }
      way.push(here = list[j]); i = j + 1;
    }
    way.to = m.to; way.age = 0; return way;
  }
  // Over the river in bounds: off this bank, a splash or two if it's wide, and down on the other
  function spring(m) {
    const pts = [[m.x * G.W, m.y * G.H]]; let far = 0, dry = 0;
    for (const q of m.way) {
      const a = pts[pts.length - 1], d = hypot(q[0] - a[0], q[1] - a[1]), k = max(1, ceil(d / 5));
      for (let i = 1; i <= k; i++) { const x = a[0] + (q[0] - a[0]) * i / k, y = a[1] + (q[1] - a[1]) * i / k; if (wetAt(x, y)) dry = 0; else if (far && (dry += d / k) > m.w * 0.34) { pts.push([x, y]); far += d * i / k; return go(); } if (wetAt(x, y)) far ||= 1; }
      far += d; pts.push(q);
    }
    return false;
    function go() {
      const len = []; let sum = 0; for (let i = 1; i < pts.length; i++) len.push(sum += hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      const n = max(1, round(sum / (m.w * 1.75))), each = sum / n;
      m.leap = { pts, len, sum, n, k: 0, p: -0.35, long: 10 + each / m.w * 4.2, high: 0.34 + 0.2 * min(2, each / m.w) }; return true;
    }
  }
  function leaping(m, dt) {
    const J = m.leap; J.p += dt / J.long; m.going = 1;
    // (down on its haunches first)
    if (J.p < 0) { m.pose.sy = 1 - 0.2 * sin((J.p + 0.35) / 0.35 * PI / 2); return; }
    while (J.p >= 1) {
      J.p -= 1; J.k++; const x = m.x * G.W, y = m.y * G.H;
      if (J.k >= J.n) {
        [m.x, m.y] = [J.pts.at(-1)[0] / G.W, J.pts.at(-1)[1] / G.H]; m.leap = null; m.way = null; m.in = false; m.wet = 0; m.sq = 0.2; dust(m.x * G.W, m.y * G.H, m.w * 0.7, 6); sfx("pop", undefined, m.x * 2 - 1);
        if (m.after) { m.after = false; m.to = null; part(m); V.say(perform(m)); } return;
      }
      splash(x, y, m.w * 0.8, 9, 0.8); sfx("splash", 4, x / G.W * 2 - 1);
    }
    const s = (J.k + J.p) / J.n * J.sum, i = J.len.findIndex((l) => l >= s), a = J.pts[max(0, i)], b = J.pts[max(0, i) + 1], l0 = i > 0 ? J.len[i - 1] : 0, e = clamp((s - l0) / (J.len[max(0, i)] - l0 || 1), 0, 1), x = a[0] + (b[0] - a[0]) * e;
    if (!m.turn && abs(b[0] - a[0]) > 6 && sign(b[0] - a[0]) !== m.dir) m.dir = sign(b[0] - a[0]);
    m.x = x / G.W; m.y = (a[1] + (b[1] - a[1]) * e) / G.H; m.g += dt * 0.9;
    const up = 4 * J.p * (1 - J.p); m.pose = { up: J.high * up, rot: m.dir * -0.3 * (1 - 2 * J.p) * min(1, up * 3), sy: 1 + 0.1 * up, step: PI * (0.3 + J.p) };
  }

  // Getting from here to there
  function travel(m, dt, w) {
    const who = cast[m.id], air = who.over === "fly", x = m.x * G.W, y = m.y * G.H;
    if (!m.to) return;
    let [tx, ty] = [m.to[0] * G.W, m.to[1] * G.H], by = false;
    if (m.kind === "land") {
      if (!m.way || m.way.to !== m.to || (m.way.age += dt) > 34) m.way = route(m, tx, ty);
      by = m.way.length > 1; [tx, ty] = m.way[0];
    }
    const dx = tx - x, dy = ty - y, d = hypot(dx, dy) || 1, v = (w * who.pace * (m.keen || 1) * (m.leaving ? 1.35 : 1) * (1 - m.wet * (air ? -0.2 : 0.35))) / 12;
    if (by && d < v * dt + 3) { m.way.shift(); m.going = 1; return; }
    if (d < v * dt + 1.5) { m.x = tx / G.W; m.y = ty / G.H; m.to = null; m.keen = 0; m.rest = 300 + random() * 420; return; }
    if (abs(dx) > 4 && sign(dx) !== m.dir) face(m, sign(dx));
    const slow = m.turn ? (m.turn.style === "skid" ? 0.55 : m.turn.style === "bank" ? 0.8 : 0.12) : 1;
    if (who.over === "leap" && m.kind === "land" && !m.wet && !m.turn && !wetAt(x, y) && wetAt(x + dx / d * m.w * 0.24, y + dy / d * m.w * 0.24) && spring(m)) return;
    // (who hops only covers ground in the air)
    const hop = who.gait === "hop" && !m.wet ? max(0.05, sin(m.g) * 1.9) : who.gait === "stomp" ? 0.45 + 0.85 * abs(sin(m.g)) : 1;
    m.x += (dx / d) * v * dt * slow * hop / G.W; m.y += (dy / d) * v * dt * slow * hop / G.H;
    m.g += dt * slow * ({ waddle: 0.95, lope: 1.0, scurry: 1.5, hover: 0.6, plod: 0.7, skip: 0.85, stomp: 0.52, hop: 0.78, drift: 0.3, glide: 0.5, paddle: 0.6, soar: 0.5 }[who.gait] || 0.8) * (m.keen ? 1.25 : 1);
    m.going = 1;
  }
  // A round shadow lying on the ground, in two steps
  const shade = (x, y, r, a) => {
    const flat = r * 0.2, h = G.ch / 2, y0 = Math.round(y / h);
    for (let q = -Math.ceil(flat / h); q <= Math.ceil(flat / h); q++) for (let j = -r; j <= r; j += G.cw) {
      const k = (j / r) ** 2 + ((q * h) / flat) ** 2; if (k < 1) V.tint2((x + j) / G.cw, y0 + q, [9, 14, 18], a * (k < 0.55 ? 0.85 : 0.45));
    }
  };
  const dust = (x, y, w, n = 5) => fx.spray(n, (i, k, r) => ({ x: x + (k - 0.5) * w * 0.7, y: y - 2, vx: (k - 0.5) * 3.4, vy: -0.5 - r * 0.9, g: 0.09, drag: 0.9, ch: r > 0.5 ? "." : ",", c: V.dust, size: 11, life: 8 + r * 6 }));
  const splash = (x, y, w, n = 10, up = 1) => { V.ring(x / G.cw, y / G.ch); fx.spray(n, (i, k, r) => ({ x: x + (k - 0.5) * w * 0.6, y, vx: (k - 0.5) * 4.5, vy: (-2 - r * 2.6) * up, g: 0.34, ch: "o.'"[i % 3], c: i % 2 ? "#e4f8ff" : "#8fcdf2", size: 9 + r * 6, life: 14 + r * 6, floor: y + 5 })); };

  function advance(dt) {
    fx.advance(dt); play.fish(dt); glints(dt);
    const zoom = body(); fx.scale(clamp(zoom / 150, 0.6, 1.25));
    for (const m of guests) {
      const who = cast[m.id], def = art[m.id], span = zoom * (m.kind === "sky" ? 0.98 : deep(m.y)) * (m.kind === "river" ? 1.1 : m.id === 6 || m.id === 7 ? 0.86 : 1), k = span / max(def.w, def.h);
      m.w = def.w * k; m.h = def.h * k; m.k = k; m.phase += dt * 0.16; m.pose = {}; m.going = 0; if (m.lure && !m.act && (m.lure[2] *= Math.pow(0.86, dt)) < 0.02) m.lure = null;
      if (play.tick(m, dt)) { m.leap = null; m.after = false; continue; }
      if (m.turn) { m.turn.p += dt / TURN[m.turn.style]; if (m.turn.p >= 1) { m.dir = m.turn.to; m.turn = null; } }
      if (m.act) {
        m.act.p += dt / m.act.long;
        if (m.act.p >= 1 && m.act.name === "duet") {
          if (m.act.def) { const { A, B, def } = pair; if (def.swap) { [A.x, A.y, B.x, B.y] = [B.x, B.y, A.x, A.y]; } part(); lead = 540 + random() * 360; for (const o of [A, B]) o.rest = 200 + random() * 300; }
          else m.act.p = 0.9999;
        } else if (m.act.p >= 1) { if (m.act.name !== "move" && m.kind === "sky") m.rest = 60; m.act = null; }
      }
      if (m.kind === "sky") soar(m, dt);
      else {
        if (m.leaving && m.kind === "river") {
          // DRAGONAIR goes under, SWANNA flies off; whoever's next comes the same way
          m.gone += (m.away ? -1 : 1) * dt / 26;
          if (!m.away && m.gone >= 1) { swap(m); m.gone = 1; }
          if (m.away && m.gone <= 0) { m.gone = 0; m.leaving = false; going = null; splash(m.x * G.W, m.y * G.H, m.w); }
        } else if (m.leap) leaping(m, dt);
        else if (!m.act) {
          if (!m.to && !m.leaving && !m.pair && (m.rest -= dt) <= 0) {
            // (one at a time: whoever else wants to stretch their legs waits)
            if (guests.some((o) => o !== m && (o.to || o.act))) m.rest = 40 + random() * 60;
            else if (m.kind === "river") m.to = pool(m);
            else { const side = sideOf(m); m.to = ground(m, random() < 0.36 ? -side : side); if (!m.to) m.rest = 12; }
          }
          travel(m, dt, m.w);
          if (m.leaving && !m.to) { if (m.away) { m.leaving = false; going = null; } else swap(m); }
        }
        if (m.kind === "land" && !m.leap) {
          const x = m.x * G.W, y = m.y * G.H, wet = wetAt(x, y);
          if (wet !== !!m.in) { m.in = wet; if (who.over !== "fly") { splash(x, y, m.w); sfx("splash", 5, x / G.W * 2 - 1); } }
          m.wet += ((wet ? 1 : 0) - m.wet) * min(1, dt * 0.22);
          m.fly += ((wet && who.over === "fly" ? 1 : 0) - m.fly) * min(1, dt * 0.2);
          if (m.going && !wet) {
            const beat = floor(m.g / PI); if (beat !== m.beat) { m.beat = beat; if (["stomp", "skip", "hop", "lope"].includes(who.gait)) dust(x, y, m.w * 0.5, who.gait === "stomp" ? 6 : 3); if (who.gait === "scurry" && random() < 0.5) fx.add({ x, y: y - m.h * 0.3, vx: -m.dir * 0.8, vy: -1, g: 0.06, sway: 1, ch: "*", c: "#ffb3c9", size: 13, life: 18 }); }
          }
          if (m.fly > 0.5 && random() < dt * 0.12) fx.add({ x, y: y - m.h, vx: -m.dir, vy: 0.4, sway: random() * 6, ch: m.id === 3 ? "+" : m.id === 8 ? "o" : ",", c: who.c[0], size: 13, life: 20 });
        } else if (m.id === 10 && !m.leaving) m.fly += ((m.turn ? 0.8 : 0) - m.fly) * min(1, dt * 0.25);
      }
      if (m.act?.name === "move") moves[m.id](m, m.act.p, dt, m.x * G.W, m.y * G.H);
    }
    // (once everyone's where they'll be this frame)
    for (const m of guests) if (m.act?.def) run(m, dt);
  }

  // BRAVIARY rides the air over the woods; NOCTOWL keeps to its tree till it goes for a turn round the valley
  // (over Burton Tower, or on a phone beside it, where the heading's right across the sky: BRAVIARY keeps below that)
  let under = 0;
  const heading = () => { const box = document.querySelector(".vale__intro"), r = box?.offsetWidth ? box.getBoundingClientRect() : null, c = V.canvas.getBoundingClientRect(); under = r && r.width > c.width * 0.6 ? min(0.42, (r.bottom - c.top + birds[0].h * 1.25 + G.H * 0.055) / G.H) : 0; };
  function soar(m, dt) {
    const { W, H } = G, a = m.act;
    if (m.id === 11) {
      m.g += dt * 0.012; if ((V.t | 0) % 24 === 0) heading();
      const slim = W / H < 0.84; let x = slim ? 0.3 + 0.13 * sin(m.g) : 0.7 + 0.2 * sin(m.g), y = max(slim ? 0.27 : 0.225, under) + (slim ? 0.045 : 0.022) * sin(m.g * 2 + 0.6);
      if (a?.name === "swoop") { const e = sin(a.p * PI) ** 2; x += (a.target[0] - x) * e; y += (max(0.14, a.target[1]) - y) * e; if (random() < dt * 0.9) fx.add({ x: m.x * W + (random() - 0.5) * m.w, y: m.y * H - random() * m.h, vx: -m.vx * 0.3, ch: "-", c: "#ffffff", size: 13, life: 7, a: 0.7 }); }
      if (m.lure) { x += (m.lure[0] - x) * m.lure[2]; y += (m.lure[1] - y) * m.lure[2]; }
      const vx = (x - m.x) * W; m.vx = vx / max(dt, 0.01); m.x += (x - m.x) * min(1, dt * 0.3); m.y += (y - m.y) * min(1, dt * 0.3);
      if (abs(vx) > 3) face(m, sign(vx));
      // (a few strong beats, then a long glide)
      const beat = (V.t * 0.02 + m.phase * 0.1) % 1;
      m.flap = beat < 0.45 || a ? sin(V.t * 1.15) : 0.12 * sin(V.t * 0.2);
      return;
    }
    const [px, py] = perch();
    let x = px, y = py, up = 0;
    if (a?.name === "round" || a?.name === "moon") {
      const p = a.p, e = ease(min(p, 1 - p) / 0.16), q = p * TAU;
      up = clamp(min(p, 1 - p) / 0.05, 0, 1);
      const cx = a.name === "moon" ? a.target[0] * W : px - W * 0.27, cy = a.name === "moon" ? a.target[1] * H + m.h * 1.1 : py - H * 0.06;
      x = px + (cx + cos(q) * W * (a.name === "moon" ? 0.05 : 0.22) - px) * e; y = py + (cy + sin(q * 2) * H * 0.07 - py) * e;
      if (random() < dt * 0.1) fx.add({ x: m.x * W, y: m.y * H - m.h * 0.3, vy: 0.5, sway: random() * 6, ch: ",", c: "#d9c6a0", size: 13, life: 26 });
      if (p > 0.97 && a.n < 1) { a.n = 1; sfx("rustle"); fx.spray(6, (i, k, r) => ({ x: px + (k - 0.5) * m.w, y: py, vx: (k - 0.5) * 3, vy: -r, g: 0.12, ch: "'", c: V.dust, size: 12, life: 12 })); }
      if (random() < dt * 0.05) sfx("rustle", undefined, x / W * 2 - 1);
    }
    const vx = x - m.x * W; m.vx = vx; m.x = x / W; m.y = y / H; m.fly += (up - m.fly) * min(1, dt * 0.35);
    if (up && abs(vx) > 1.2) face(m, sign(vx)); else if (!a && m.dir > 0) face(m, -1);
    if (!a && !m.turn && random() < dt * 0.004) m.nod = V.t;
  }

  // ---------- Signature moves ----------
  // Each one sets how it's standing (m.pose: up, rot, sx, sy, dx, effort) and throws its characters about
  const every = (m, gap, p) => { const n = floor(p * m.act.long / gap); if (n === m.act.n) return false; m.act.n = n; return true; };
  const moves = {
    0(m, p, dt, x, y) { // Water Gun, into the river
      const [l, r] = banks(m.y), side = sideOf(m), tx = side < 0 ? l + (r - l) * 0.35 : r - (r - l) * 0.35, ty = y - 4, dir = sign(tx - x) || 1;
      face(m, dir); m.pose = { rot: -dir * 0.13 * sin(min(1, p * 5) * PI / 2) * (p < 0.8 ? 1 : (1 - p) * 5), effort: 1, happy: true };
      if (p < 0.16 || p > 0.78 || m.turn) return;
      const mx = x + dir * m.w * 0.16, my = y - m.h * 0.56, T = 9;
      fx.spray(3, (i, k, q) => ({ raw: 1, x: mx + dir * q * 14, y: my - q * 6, vx: (tx - mx) / T + (random() - 0.5) * 0.7, vy: (ty - my) / T - 0.17 * T + (random() - 0.5) * 0.5, g: 0.34, ch: "oO~"[i], c: i ? "#8edcff" : "#f2fdff", size: 11 + q * 7, life: 14, floor: ty, land: (o) => { if (random() < 0.35) splash(o.x, ty, 20, 4, 0.8); } }));
      if (every(m, 8, p)) sfx("bubble", undefined, x / G.W * 2 - 1);
    },
    1(m, p, dt, x, y) { // Leaf Blade: leaves gather, then two cuts
      const s = m.h, cy = y - s * 0.5, d = m.dir;
      if (p < 0.5) { const e = 1 - p; fx.ring(x, cy, s * (0.35 + e * 0.6), s * (0.18 + e * 0.22), 12, "/,\\'", p * 30 % 2 < 1 ? "#c8f77c" : "#6fdc9a", 15, p * 16); m.pose = { sy: 1 - 0.1 * sin(p * PI * 2), effort: p }; return; }
      const e = (p - 0.5) * 2; m.pose = { dx: d * s * 0.5 * sin(e * PI), up: 0.35 * sin(e * PI), rot: d * 0.3 * sin(e * TAU), effort: 1 };
      const c = "#f1ffd0";
      if (e < 0.5) fx.arc(x + d * s * 0.6, cy, s * 0.62, -PI / 2 - d * 1.1, -PI / 2 + d * (e * 7 - 1.1), c, 19, 6, 1.2 - e); else fx.arc(x + d * s * 0.7, cy, s * 0.55, PI / 2 + d * 1.1, PI / 2 - d * ((e - 0.5) * 7 - 1.1), "#d6ff8e", 19, 6, 2.2 - e * 2);
      if (every(m, 7, p)) { sfx("rustle"); fx.spray(12, (i, k, r) => ({ x: x + d * s * 0.6, y: cy, vx: d * (1 + r * 4), vy: (k - 0.5) * 5, drag: 0.92, g: 0.08, ch: "/|\\-", spin: 0.6, c: i % 2 ? "#b4ee6c" : "#4fc48a", size: 14, life: 20 })); }
    },
    2(m, p, dt, x, y) { // flowers opening outward over the grass
      m.pose = { sy: 1 + 0.07 * sin(p * TAU * 3), up: 0.12 * abs(sin(p * PI * 3)), effort: sin(p * PI) };
      if (p > 0.66 || !every(m, 5, p)) return;
      const R = m.w * (0.45 + m.act.n * 0.24);
      if (m.act.n % 2) sfx("hatch", undefined, x / G.W * 2 - 1);
      for (let i = 0; i < 11; i++) { const q = i / 11 * TAU + m.act.n, u = x + cos(q) * R, v = y + sin(q) * R * 0.34; if (wetAt(u, v) || v > G.H) continue; const c = ["#ff9fbe", "#fff2b0", "#ffd0e0", "#d8b4ff"][(i + m.act.n) % 4]; fx.add({ x: u, y: v + 6, ch: "|", c: "#7fcf5c", size: 12, life: 44, grow: 1 }); fx.add({ x: u, y: v - 4, ch: i % 3 ? "*" : "@", c, size: 19, life: 46, grow: 1 }); }
      fx.spray(5, (i, k, r) => ({ x: x + (r - 0.5) * m.w, y: y - m.h * 0.7, vx: (k - 0.5) * 3, vy: -1.4, g: 0.05, sway: i + 1, ch: "'", c: "#ffb7cc", size: 15, life: 30 }));
    },
    3(m, p, dt, x, y) { // a spiral of light, and it's round again the other side of a blink
      const e = sin(p * PI), q = p * TAU * 2.5, s = m.h; m.pose = { up: 0.75 * e, dx: sin(q) * s * 0.34 * e, sx: cos(q), effort: e };
      for (const o of [0, PI]) fx.add({ x: x + cos(q * 1.6 + o) * s * 0.75, y: y - s * (0.1 + p * 1.7) + sin(q * 1.6 + o) * s * 0.16, vy: 0.12, ch: "*+.", spin: 0.35, c: o ? "#fff7bb" : "#a8ffd6", size: 19, life: 17 });
      if (p > 0.45 && p < 0.7) { const R = (p - 0.45) * 4 * s; fx.ring(x, y - s * 0.95, R, R * 0.9, 18, "+.", "#d8ffe9", 14, q, 0.9 - (p - 0.45) * 3); }
      if (every(m, 9, p)) sfx("shiny", undefined, x / G.W * 2 - 1);
    },
    4(m, p, dt, x, y) { // Vine Whip: two vines lash out and crack
      const d = m.dir, s = m.h, out = p < 0.3 ? -0.18 * sin(p / 0.3 * PI) : sin(clamp((p - 0.3) / 0.6, 0, 1) * PI), R = s * 1.35 * max(0, out);
      m.pose = { rot: d * 0.12 * (p < 0.3 ? -1 : out), sy: 1 - 0.08 * out, effort: 1 };
      for (const o of [0, 1]) for (let i = 0; i < R / 7; i++) { const k = i * 7 / (s * 1.35), u = x - d * m.w * 0.1 + d * i * 7, v = y - s * 0.72 - sin(k * PI * 1.1 + o * 0.5) * s * (0.42 + o * 0.22) * out + sin(i * 0.6 - V.t * 1.3) * 5 * k + k * s * 0.35; fx.add({ x: u, y: v, ch: "#", c: i % 3 ? "#5fb04e" : "#93dc6c", size: 14, life: 0.01 }); if (i + 1 >= R / 7) fx.add({ x: u + d * 6, y: v, ch: d > 0 ? ">" : "<", c: "#c5f58d", size: 19, life: 0.01 }); }
      if (p > 0.55 && !m.act.hit) { m.act.hit = 1; const u = x + d * s * 1.3, v = y - s * 0.4; sfx("pop"); fx.spray(16, (i, k) => ({ x: u, y: v, vx: cos(k * TAU) * 4.2, vy: sin(k * TAU) * 3.2, drag: 0.86, ch: i % 2 ? "*" : "+", c: i % 2 ? "#fff3a8" : "#ffffff", size: 17, life: 12 })); }
    },
    5(m, p, dt, x, y) { // Razor Leaf, in three volleys
      const d = m.dir, s = m.h, q = p * 3 % 1; m.pose = { rot: d * 0.26 * sin(q * TAU), up: 0.16 * sin(q * PI), effort: sin(q * TAU) };
      if (p < 0.92 && every(m, 10, p)) { sfx("rustle", undefined, x / G.W * 2 - 1); fx.spray(9, (i, k, r) => ({ x: x - d * s * 0.1, y: y - s * 0.95, vx: d * (4.4 + r * 2.4), vy: (k - 0.6) * 4.2, g: 0.13, drag: 0.97, ch: d > 0 ? ")>)/" : "(<(\\", spin: 0.5, c: i % 3 ? "#a5e860" : "#e9ffb8", size: 17, life: 22, floor: y + 6 })); }
    },
    6(m, p, dt, x, y) { // Earthquake: three stamps, and everyone near leaves the ground
      const q = p * 3 % 1, s = m.h; m.pose = { up: q < 0.6 ? 0.42 * sin(q / 0.6 * PI) : 0, sy: q > 0.6 ? 0.8 + 0.2 * (q - 0.6) / 0.4 : 1, effort: 1 };
      const n = floor(p * 3 + 0.4); if (n !== m.act.n && n > 0 && n < 4) {
        m.act.n = n; sfx("knock", undefined, x / G.W * 2 - 1);
        for (const d of [-1, 1]) for (let i = 1; i < 11; i++) { const u = x + d * (m.w * 0.35 + i * 11), v = y + (i % 2 ? 3 : -3); if (!wetAt(u, v)) fx.add({ x: u, y: v, ch: i % 2 ? "\\" : "/", c: "#2a1d18", size: 16, life: 16 - i * 0.5 }); fx.add({ x: u, y: v - 4, vy: -1.6 - 1.6 * random() * (1 - i / 12), vx: d * 0.6, g: 0.2, ch: "oO.,"[i % 4], c: i % 2 ? "#c79a66" : "#8d6844", size: 15 - i * 0.5, life: 16, floor: v }); }
        for (const o of residents) if (o !== m && abs(o.x - m.x) < 0.4) o.jolt = 1;
        V.ring(midstream(m.y) / G.cw, m.y * G.rows);
      }
    },
    7(m, p, dt, x, y) { // up, round and down again
      const e = ease(min(p, 1 - p) / 0.2), q = p * TAU, s = m.h; m.fly = max(m.fly, e); m.pose = { up: 1.0 * sin(p * PI) + 0.45 * (1 - cos(q)) * 0.5 * e, dx: sin(q) * s * 0.95, rot: m.dir * q * (p > 0.25 && p < 0.75 ? 1 : 0) * 0 - m.dir * 0.45 * cos(q) * e, effort: 1 };
      if (random() < dt * 0.55) fx.add({ x: x + m.pose.dx, y: y - m.pose.up * s, vy: 0.45, sway: random() * 6, ch: "'", c: random() < 0.6 ? "#fff0c8" : "#8fe0bd", size: 16, life: 26 });
      if (every(m, 11, p)) sfx("rustle", undefined, x / G.W * 2 - 1);
    },
    8(m, p, dt, x, y) { // Cotton Guard: it swells, and the wind has the rest
      const e = sin(p * PI), s = m.h; m.pose = { up: 0.3 * e, sx: 1 + 0.2 * e * (1 + 0.2 * sin(p * 40)), sy: 1 + 0.17 * e, rot: 0.1 * sin(p * TAU * 2), effort: e, keepx: true };
      if (p < 0.75 && random() < dt * 1.3) { const q = random() * TAU; fx.add({ x: x + cos(q) * s * 0.5, y: y - s * 0.8 + sin(q) * s * 0.45, vx: cos(q) * 1.7 - 0.7, vy: sin(q) * 1.1 - 0.45, drag: 0.965, sway: q, ch: random() < 0.4 ? "@" : random() < 0.5 ? "O" : "o", c: random() < 0.7 ? "#fffbe8" : "#dbe9c8", size: 15 + random() * 13, life: 36, grow: 1 }); }
      if (every(m, 13, p)) sfx("bubble", undefined, x / G.W * 2 - 1);
    },
    9(m, p, dt, x, y) { // Whirlpool: a spout winding up round it
      const e = sin(p * PI), s = m.h; m.pose = { up: 0.14 * e, effort: e * 2, rise: e };
      for (let o = 0; o < 3; o++) for (let j = 0; j < 9; j++) { const k = j / 9, q = p * 26 + k * 7 + o * TAU / 3, R = s * (0.72 - k * 0.3) * min(1, e * 1.6); if (sin(q) < -0.15 && k > 0.3) continue; fx.add({ x: x + cos(q) * R, y: y + 4 - k * s * 1.3 * e + sin(q) * R * 0.2, ch: j % 2 ? "~" : "=", c: ["#e9fbff", "#8fd6ff", "#5aa9e6"][o], size: 16 - k * 5, life: 0.01, a: 0.95 - k * 0.5 }); }
      if (every(m, 6, p)) { V.ring(x / G.cw, y / G.ch); if (m.act.n % 2) sfx("bubble", undefined, x / G.W * 2 - 1); fx.spray(6, (i, k, r) => ({ x: x + (k - 0.5) * s, y: y - s * 1.1 * e, vx: (k - 0.5) * 4, vy: -1.5 - r, g: 0.26, ch: "*", c: "#f4fdff", size: 14, life: 20, floor: y })); }
    },
    10(m, p, dt, x, y) { // wings wide, and the water stands up on both sides
      const e = sin(p * PI), s = m.h; m.fly = max(m.fly, min(1, e * 1.7)); m.pose = { up: 0.16 * e, rot: 0.05 * sin(p * 30) * e, effort: e };
      const R = s * (0.4 + (p * 3 % 1) * 0.8); fx.ring(x, y + 2, R, R * 0.24, 22, "~o-", "#bfeaff", 14, p * 9, 1 - (p * 3 % 1));
      if (p < 0.85 && every(m, 6, p)) { V.ring(x / G.cw, y / G.ch); sfx("splash", 5, x / G.W * 2 - 1); for (const d of [-1, 1]) fx.spray(10, (i, k, r) => ({ x: x + d * s * 0.35, y, vx: d * (0.6 + k * 4), vy: -5.4 + k * 2.5, g: 0.36, ch: "o'.O"[i % 4], c: i % 2 ? "#ffffff" : "#9bd8ff", size: 10 + r * 8, life: 26, floor: y + 4 })); }
    },
    11(m, p, dt, x, y) { // Air Slash: three crescents, thrown ahead of it
      const d = m.dir, s = m.h; m.pose = { rot: d * 0.24 * sin(p * TAU * 3) };
      if (p < 0.85 && every(m, 13, p)) { m.act.at = p; sfx("cry", "braviary", x / G.W * 2 - 1); }
      const q = (p - (m.act.at || 0)) * 3.4; fx.arc(x + d * s * (0.3 + q * 1.5), y - s * 0.4, s * (0.35 + q * 0.3), (d > 0 ? 0 : PI) - 1, (d > 0 ? 0 : PI) + 1, "#ffffff", 18, 5, max(0, 1.1 - q));
    },
    12(m, p, dt, x, y) { // Hypnosis: rings from its eyes
      const s = m.h; m.pose = { rot: 0.07 * sin(p * TAU * 2), effort: 0.4 };
      for (let j = 0; j < 4; j++) { const q = p * 2.4 - j * 0.25; if (q < 0 || q > 1.2) continue; const R = s * (0.18 + q * 0.95); fx.ring(x - s * 0.1, y - s * 0.68, R, R * 0.8, round(10 + q * 16), "()", j % 2 ? "#ffc4e6" : "#cdb8ff", 16, q * 3, min(1, 1.25 - q)); }
      if (every(m, 15, p)) sfx("hoot", undefined, x / G.W * 2 - 1);
    },
  };

  function greet(m, x, y) {
    if (!m || m.leaving || !m.box) return;
    if (play.line?.state === "bite") { play.hook(); return; }
    const who = cast[m.id], busy = m.act && m.act.name !== "round";
    sfx(who.sound, who.sound === "cry" ? "braviary" : undefined, (2 * m.box[0] + m.box[2]) / G.W - 1);
    if (V.quiet) { V.say(title(m) + " " + who.line); return; }
    play.poke(m, x, y); hurt("vale" + m.id);
    if (busy || m.toss) return;
    if (m.leap) { m.after = true; return; }
    part(m); m.to = null; lead = max(lead, 420); V.say(perform(m));
  }

  // ---------- How each one goes, stands and turns ----------
  // up, dx: in body heights; rot: leaning the way it faces; sy: stretch
  function gait(m, t) {
    const who = cast[m.id], g = m.g, s = sin(g), idle = sin(m.phase * 1.7 + m.id), on = m.going || 0, P = { up: 0, rot: 0, sy: 1 + 0.014 * idle, step: null, swing: 0 };
    if (!on && !["hover", "drift", "soar"].includes(who.gait)) return P;
    switch (who.gait) {
      case "waddle": P.rot = 0.12 * s; P.up = 0.045 * abs(cos(g)); P.step = g; break;
      case "lope": P.up = 0.15 * max(0, s); P.rot = -0.1 * cos(g); P.step = g; P.sy = 1 + 0.05 * s; P.swing = -s; break;
      case "scurry": P.up = 0.028 * abs(s); P.rot = 0.045 * sin(g * 2); P.step = g * 1.2; break;
      case "hover": P.up = 0.2 + 0.07 * sin(m.phase * 2.1); P.rot = on * 0.17 + 0.03 * idle; break;
      case "plod": P.up = 0.022 * abs(s); P.rot = 0.04 * s; P.step = g; P.swing = 0.3 * s; break;
      case "skip": P.up = 0.2 * abs(s) * (floor(g / PI) % 2 ? 1 : 0.5); P.rot = 0.1 * cos(g); P.step = g; P.swing = -1.4 * cos(g); break;
      case "stomp": P.up = 0.05 * abs(s); P.rot = 0.075 * s; P.sy = 1 - 0.07 * max(0, cos(g * 2)); P.step = g; P.swing = s * 0.8; break;
      case "hop": P.up = 0.34 * abs(s); P.sy = 0.86 + 0.24 * abs(s); P.rot = 0.12 * cos(g) * (s > 0 ? 1 : -1); break;
      case "drift": P.up = 0.15 + 0.1 * sin(m.phase * 1.3) + 0.12 * on; P.rot = 0.09 * sin(m.phase * 1.1) + on * 0.12 * sin(g * 2); break;
      case "glide": P.up = 0.02 * s; P.rot = 0.05 * s; break;
      case "paddle": P.up = 0.02 * abs(s); P.rot = 0.035 * s; P.swing = 0.9 * s; break;
    }
    return P;
  }
  // s: which way it's facing and how squarely, from -1 (left) to 1
  function turning(m) {
    if (!m.turn) return { s: m.dir, up: 0, rot: 0, sy: 1, dx: 0, sink: 0, look: 0 };
    const { p, from, to, style } = m.turn, arc = sin(p * PI), e = ease(p), T = { s: from + (to - from) * e, up: 0, rot: 0, sy: 1, dx: 0, sink: 0, look: 0 };
    switch (style) {
      case "shuffle": T.s = from + (to - from) * floor(e * 4 + 0.001) / 4; T.rot = 0.16 * sin(p * TAU * 2); T.up = 0.05 * abs(sin(p * TAU * 2)); break;
      case "skid": T.rot = -0.3 * sin(min(1, p * 1.7) * PI); T.s = from + (to - from) * ease((p - 0.35) / 0.65); T.sy = 1 - 0.14 * arc; break;
      case "circle": T.dx = 0.3 * sin(p * TAU) * from; T.up = 0.05 * abs(sin(p * PI * 2)); break;
      case "twirl": T.s = from * cos(p * PI * 3); T.up = 0.22 * arc; break;
      case "step": T.rot = 0.09 * sin(p * TAU); T.sy = 1 - 0.09 * arc; T.up = 0.03 * abs(sin(p * TAU * 1.5)); break;
      case "skip": T.up = 0.3 * arc; T.rot = -0.2 * sin(p * TAU); break;
      case "stamp": T.s = p < 0.4 ? from : p < 0.7 ? from + (to - from) * 0.3 * (p < 0.55 ? 1 : 2.3) : to; T.up = 0.1 * abs(sin(p * PI * 3)); T.sy = 1 - 0.1 * abs(cos(p * PI * 3)) * arc; break;
      case "hop": T.up = 0.55 * arc; T.sy = 1 + 0.13 * arc; T.s = from + (to - from) * ease((p - 0.25) / 0.5); break;
      case "tumble": T.up = 0.34 * arc; T.rot = TAU * e; T.s = p < 0.5 ? from : to; T.sy = 1; break;
      case "dive": T.sink = min(1, arc * 1.25); T.s = p < 0.5 ? from : to; T.rot = 0.3 * sin(p * TAU); break;
      case "flare": T.up = 0.17 * arc; T.sy = 1 + 0.12 * arc; T.rot = -0.17 * arc; break;
      case "bank": T.rot = -0.42 * arc; T.up = 0.16 * arc; T.sy = 1 - 0.1 * arc; break;
      case "swivel": T.look = p < 0.4 ? sin(p / 0.4 * PI / 2) * 1.6 : 1.6 * (1 - p) / 0.6; T.s = from + (to - from) * ease((p - 0.4) / 0.6); break;
    }
    return T;
  }

  const away = new Set();
  const riders = () => ({
    wooper: { box: residents[0].box || residents[0].ghost, def: art[0] }, noctowl: art[12], art,
    list: guests.filter((m) => m.id && (away.has(m.id) ? m.ghost : m.box && !m.leaving && !m.gone && !m.held && !m.toss && !m.act && !m.leap && !m.pair && m.box[0] > 0 && m.box[0] + m.box[2] < G.W))
      .map((m) => ({ key: String(m.id), name: cast[m.id].name, def: art[m.id], box: m.box || m.ghost, dir: m.dir, lv: cast[m.id].lv, cry: { Braviary: "braviary", Celebi: "swablu" }[cast[m.id].name] || "altaria", pad: !!cast[m.id].wing })),
  });

  function draw() {
    const { W, H } = G, t = V.t, dt = clamp(t - was, 0, 3); was = t;
    if (V.quiet || !guests[0]?.pose) { const keep = V.quiet; if (keep) advance(0); else advance(max(dt, 0.001)); } else advance(dt);
    const order = [...sky, ...residents.slice().sort((a, b) => a.y - b.y)].sort((a, b) => !!(a.held || a.toss || a.pose?.front) - !!(b.held || b.toss || b.pose?.front));
    for (const m of order) {
      const who = cast[m.id], def = art[m.id], w = m.w, h = m.h, water = m.kind === "river", P = gait(m, t), T = turning(m), M = m.pose || {};
      let cx = m.x * W, foot = m.y * H, visible = water ? (m.id === 10 ? 0.8 : 0.9) : 1, up = P.up * (1 - m.wet) + T.up + (M.up || 0) - (m.jy || 0) / h, rot = P.rot + T.rot, sy = P.sy * T.sy * (M.sy || 1), s = T.s, step = M.step ?? P.step;
      if (m.wet > 0.02) {
        if (who.over !== "fly") { visible = 1 - 0.34 * m.wet; up = 0.02 * sin(t * 0.3) * m.wet; rot = 0.06 * sin(m.g) + T.rot; }
        else { up += m.fly * (0.62 + 0.08 * sin(t * 0.4)); rot += 0.13 * m.fly; }
      }
      if (water) {
        visible *= 1 - 0.92 * T.sink; if (M.rise) visible = min(1, visible + 0.12 * M.rise);
        if (m.gone) { if (m.id === 9) visible *= 1 - m.gone; else { m.fly = max(m.fly, min(1, m.gone * 5)); up += m.gone * 4.4; cx += m.dir * m.gone * m.gone * W * 0.5; visible = 1; rot += 0.12; } }
        if (m.id === 10) visible = min(1, visible + min(0.2, up));
      }
      if (m.kind === "sky" && m.id === 12 && m.fly > 0.2) rot += 0.22 * m.fly;
      if (M.sink) visible *= max(0.02, 1 - M.sink);
      cx += (m.act?.def || m.pair ? (M.dx || 0) * h : M.dx || 0) + T.dx * h;
      if (M.sx != null) s = M.keepx ? s * M.sx : (s < 0 ? -1 : 1) * M.sx;
      const hold = play.where(m); if (hold) { cx = hold.x; foot = hold.y; up = 0; visible = 1; rot = 0; s = m.dir; step = V.quiet ? null : t * 1.2; }
      sy *= 1 - (m.sq || 0); if (m.dip) visible *= clamp(1 - m.dip, 0.12, 1.1); visible = min(1, visible);
      if (m.wring > 0) rot += 0.13 * sin(t * 2.8);
      // (they come round with a hop or a lean and are facing the other way: nobody goes thin)
      const right = s > 0, sx = (M.sx != null ? max(0.8, abs(s)) : 0.93 + 0.07 * abs(s)) * (1 + 0.7 * (m.sq || 0)), lean = (right ? 1 : -1) * rot + (M.rot || 0) + (m.sw || 0);
      // (a roll goes round its middle, not its feet)
      const roll = (m.turn?.style === "tumble" && !hold) || M.roll ? h / 2 : hold ? h * 0.7 : 0, lift = up * h + (1 - cos(lean)) * roll;
      cx -= sin(lean) * roll;
      const x = cx - w / 2, y = foot - h * visible - lift;

      // (off carrying WOOPER up to the sky, or WOOPER itself: only its place is kept)
      if (away.has(m.id)) { m.ghost = [x, y, w, h * visible]; m.box = null; m.home = [cx, foot]; continue; }

      // What's under it: shade on the grass, a line of foam in the water, or the spot it'd come down on
      if (hold) { const far = clamp((hold.gy - hold.y) / (h * 3), 0, 1), r = w * (0.4 - 0.18 * far); if (m.kind !== "sky") shade(cx, hold.gy, r, 0.62 - 0.3 * far); }
      else if (water || m.wet > 0.3) {
        const swim = water ? (m.gone && m.id === 10 ? 0 : visible) : who.over !== "fly" ? 0.8 : 0.35;
        if (swim > 0.2 && who.over !== "fly") {
          const v = round(foot / G.ch);
          for (let i = -5; i <= 5; i++) if (wetAt(cx + i * w * 0.1, foot)) G.putRgb((cx + i * w * 0.1) / G.cw, v, sin(t * 0.3 + i) > 0 ? "~" : "-", 0xd6f3ff);
          // (a wake opening out behind it)
          if (m.going) for (let j = 1; j < 12; j++) for (const o of [-1, 1]) { const u = cx - m.dir * (w * 0.42 + j * G.cw * 1.4), q = foot + o * j * G.ch * 0.26; if (wetAt(u, q) && sin(t * 0.7 - j * 0.9) > -0.3) G.putRgb(u / G.cw, q / G.ch, j < 6 ? "~" : ".", 0xc9effa); }
        }
      } else if (m.kind === "land") shade(cx, foot, w * 0.44, 0.62 / (1 + up * 2.5));

      const beat = m.id === 11 ? (m.flap || 0) : sin(t * (m.id === 7 ? 1.5 : 1.05) + (hold ? t : 0));
      if (who.tile != null) def.pad = who.wing && m.fly > 0.05 ? def.h * who.wing.len * 0.8 : 14;
      A.actor(def, x, y, m.k, {
        t, visible, phase: m.phase, wind: V.wind(cx / G.cw), step: m.wet > 0.5 && who.over !== "fly" ? t * 0.8 : step, walk: m.going || hold ? (hold ? t * 1.2 : m.g) : null, swing: (P.swing || 0) + (M.swing || 0),
        look: T.look || (m.id === 12 ? sin(m.phase * 0.57) * 0.5 : 0), fly: m.fly, beat, flap: beat, effort: M.effort || 0, blink: M.sleep || (t + m.phase * 3) % 59 < 2, mood: M.sleep ? "sleep" : M.happy || hold ? "happy" : "idle",
      }, { flip: right !== (m.id === 0), rot: lean, sx, sy });
      m.box = [x, y, w, h * visible]; m.home = [cx, foot]; play.marks(m);
    }
    play.drawLine();
    for (const m of birds) if (!sky.includes(m)) m.box = null;
  }

  const at = (x, y) => guests.find((m) => { if (!m.box || m.leaving) return false; const [l, u, w, h] = m.box; return abs(x - l - w / 2) < max(22, w / 2) && abs(y - u - h / 2) < max(22, h / 2); });
  function pickup(m) {
    if (!m.box || m.leaving || play.line?.state === "bite") return false;
    part(m); m.act = null; m.to = null; m.turn = null; m.leap = null; m.back = [m.x, m.y];
    play.pickup(m); return true;
  }
  // vx, vy: how fast it's being moved, in pixels a tick
  function moveHeld(m, x, y, vx = 0, vy = 0) {
    if (!m.held) return;
    const [, , w, h] = m.box, nx = clamp(x, w / 2, G.W - w / 2);
    if (abs(nx - m.held.x) > 3) m.dir = sign(nx - m.held.x);
    Object.assign(m.held, { x: nx, y: clamp(y, h, G.H), vx, vy });
    // (carried past the signpost, it's in front: the sign goes faint)
    aside(nx - w / 2 < post[0] && m.held.y > post[1] - 92 && m.held.y - h < post[1]);
  }
  // Let go: it falls from there, as fast as it was thrown (with motion off, it's just set down)
  function release(m, cancel = false, vx = 0, vy = 0) {
    if (!m.held) return;
    aside(false);
    if (cancel) { m.held = null; [m.x, m.y] = m.back; return; }
    if (!V.quiet) { play.release(m, vx, vy); return; }
    let { x, y } = m.held; m.held = null;
    if (m.kind === "sky") { if (m.id === 11) { m.x = x / G.W; m.y = clamp(y / G.H, 0.14, 0.45); } return; }
    if (m.kind === "river") { y = clamp(y, G.H * 0.68, G.H * 0.88); const [l, r] = banks(y / G.H), room = (r - l) * 0.22; x = clamp(x, l + room, r - room); }
    else { y = clamp(y, G.H * 0.61, G.H * 0.9); if (signed(m, x, y)) { if (low(m) - y < edge(m) - x && low(m) < G.H * 0.92) y = low(m) + 1; else x = edge(m) + 1; } }
    m.x = clamp(x, m.w / 2, G.W - m.w / 2) / G.W; m.y = y / G.H; m.rest = 260;
  }
  return { riders, away, pickup, moveHeld, release, visitors: () => guests, name: (m) => cast[m.id].name, lv: (m) => cast[m.id].lv, shiny: isShiny, acts, solo, join, touch, loaded, size, step, draw, fx, greet, at, get lively() { return play.lively; }, play, boxes: () => guests.filter((m) => !m.held && !m.toss).map((m) => m.box).filter(Boolean) };
}
