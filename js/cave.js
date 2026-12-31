// The cave behind the sunken door (js/door.js): where WOOPER's six fusions live, each in a home of its own
// (js/cave-homes.js), round the machine that made them. They walk, visit and get up to things by themselves;
// everything in the room does something; berries can be dropped; one can be remade in the machine, or two mixed
// for a minute; and now and then the six of them put on a show (js/cave-band.js). The room's wider than the
// view: `cam` is how far along it you're looking
import { createGrid } from "./ascii.js";
import { loadCast, roll, recoat } from "./cast.js";
import { createFx } from "./meadow-fx.js";
import { prop } from "./meadow-props.js";
import { meadowControls } from "./meadow-controls.js";
import { badges } from "./tag.js";
import { sfx as heard, music, waterDepth } from "./sound.js";
import { FUSIONS, pageOf } from "./fusions.js";
import { caveBack, MACHINE } from "./cave-art.js";
import { places, still, live, spots, deck as planks, CAPS, RINGS, GOO } from "./cave-homes.js";
import { extras } from "./cave-fun.js";
import { meet } from "./cave-meet.js";
import { MOVES } from "./cave-moves.js";
import { PARTS, BARS, EIGHTH, GEAR, bar, sound } from "./cave-band.js";

const { sin, cos, max, min, round, floor, abs, hypot, random, sign, PI } = Math, TAU = PI * 2;
const cl = (v, a = 0, b = 1) => max(a, min(b, v)), ease = (v) => { v = cl(v); return v * v * (3 - 2 * v); }, seg = (v, a, b) => ease((v - a) / (b - a)), lerp = (a, b, k) => a + (b - a) * k;
const some = (list) => list[floor(random() * list.length)], calm = matchMedia("(prefers-reduced-motion: reduce)"), TICK = 1000 / 12, BLUE = "#74cef4", WHITE = "#ffffff";
const FLOATS = { arcper: 0.02, roper: 0.012 }, SWIMS = { wailper: 1 };
const TALL = { arcper: 0.2, roper: 0.2, goleper: 0.155, gooper: 0.21, krookoper: 0.18, wailper: 0.195 };
// The fusing, in ticks. Mixing two, the second steps out `NEXT` after the first
const T = { shrink: [2, 9], fly: [8, 19], fill: [17, 25], flow: [24, 34], mix: [32, 48], out: 48, stay: 40 }, NEXT = 30, MIXED = 12 * 60;
const BERRIES = [
  { id: "sitrus", name: "Sitrus", c: "#ffd45e", fan: "arcper" }, { id: "cheri", name: "Cheri", c: "#ff6a5e", fan: "roper" }, { id: "figy", name: "Figy", c: "#ff9a4d", fan: "krookoper" },
  { id: "oran", name: "Oran", c: "#5f9cf0", fan: "wailper" }, { id: "lum", name: "Lum", c: "#6fd07f", fan: "goleper" }, { id: "wiki", name: "Wiki", c: "#a97be8", fan: "gooper" },
];
const HINTS = { fuse: "Pick one to remake it, or two to mix them. Then pull the lever.", feed: "Pick a berry, then click where it should land.", band: "Six parts. Turn any of them off, and start the show." };
const GO = { fuse: "Pull the lever", feed: "Drop a berry", band: "Start the show" };

/* ---------- Two mixed: each in the other's colours ---------- */
const MAIN = { arcper: [205, 205, 214], roper: [238, 115, 41], krookoper: [197, 82, 82], wailper: [74, 131, 180], goleper: [90, 172, 164], gooper: [196, 142, 214] };
const hsl = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const a = max(r, g, b), z = min(r, g, b), d = a - z, l = (a + z) / 2; return [d ? (((a === r ? (g - b) / d : a === g ? (b - r) / d + 2 : (r - g) / d + 4) / 6) + 1) % 1 : 0, d ? d / (1 - abs(2 * l - 1)) : 0, l]; };
const rgbOf = (h, s, l) => [0, 8, 4].map((n) => { const k = (n + h * 12) % 12; return 255 * (l - s * min(l, 1 - l) * max(-1, min(k - 3, 9 - k, 1))); });
function swap(from, to) {
  const a = hsl(MAIN[from]), b = hsl(MAIN[to]), pale = a[1] < 0.2;
  return (r, g, v) => {
    const [h, s, l] = hsl([r, g, v]); if (l < 0.12) return [r, g, v];
    const off = abs(h - a[0]), near = pale ? s < 0.2 && l > 0.25 : s > 0.08 && min(off, 1 - off) < 0.12; if (!near) return [r, g, v];
    return rgbOf(b[0], pale ? b[1] * 0.85 : b[1] < 0.2 ? s * 0.16 : cl((s / a[1]) * b[1], 0, 0.95), cl(l + (b[2] - a[2]) * 0.45, 0.06, 0.97));
  };
}

const HERE = matchMedia("(pointer: coarse)").matches ? "There's more both ways. Swipe, or tap an arrow." : "There's more both ways. Drag, scroll or click an arrow.";
let on = null;
export const inCave = () => !!on;

export async function enterCave({ from, back, fuse: first, now } = {}) {
  if (on) return;
  // (coming in, you're introduced: js/cave-meet.js, every time)
  const riding = document.documentElement.dataset.touring !== undefined, hello = !riding && !calm.matches && (first === "tour" || !now && !first); if (first === "tour") first = undefined;
  const box = document.createElement("dialog"); box.className = "cave"; box.setAttribute("aria-labelledby", "cave-name");
  on = box;
  box.innerHTML = `<div class="cave__back" aria-hidden="true"><div class="cave__room"></div></div><div class="cave__stage"><canvas aria-hidden="true"></canvas><div class="cave__spots"></div></div>
    <header class="cave__top"><button type="button" class="cave__out" data-cave-out>Back to the water</button><div class="cave__sign"><h2 id="cave-name">Fusion cave</h2><p role="status">${HERE}</p></div><div class="cave__tools"><button type="button" class="cave__again"><svg viewBox="0 0 7 9" aria-hidden="true"><path d="M0 0h2v1h2v1h2v1h1v3h-1v1h-2v1h-2v1h-2z"/></svg>Meet all six</button><label class="cave__map" title="Look around"><canvas aria-hidden="true"></canvas><span aria-hidden="true"></span><input type="range" min="0" max="1000" step="10" aria-label="Look around the cave"></label></div>${["left", "right"].map((d) => `<button type="button" class="cave__side" data-side="${d}" hidden><canvas aria-hidden="true"></canvas><svg viewBox="0 0 7 9" aria-hidden="true"><path d="M0 0h3v1h1v1h1v1h1v1h1v1h-1v1h-1v1h-1v1h-1v1h-3v-1h1v-1h1v-1h1v-1h1v-1h-1v-1h-1v-1h-1v-1h-1z"/></svg><span></span></button>`).join("")}</header>
    <div class="cave__dock"><div class="cave__modes" role="group" aria-label="What to do">${[["fuse", "Fuse"], ["feed", "Feed"], ["band", "Band"]].map(([k, n]) => `<button type="button" data-mode="${k}" aria-pressed="${k === "fuse"}">${n}</button>`).join("")}</div><div class="cave__picks" role="group"></div><button type="button" class="cave__pull" data-go="fuse">${GO.fuse}</button><aside class="cave__card" hidden></aside></div>`;
  document.body.append(box); document.dispatchEvent(new Event("cave")); const deep = waterDepth(0);
  const q = (s) => box.querySelector(s), canvas = q("canvas"), stage = q(".cave__stage"), room = q(".cave__room"), map = q(".cave__map input"), said = q("[role=status]"), card = q(".cave__card"), pull = q(".cave__pull"), chips = q(".cave__picks"), dock = q(".cave__dock"), layer = q(".cave__spots");
  if (calm.matches) { q("[data-mode=band]").remove(); q(".cave__again").remove(); }
  if (hello) box.classList.add("is-meeting");
  if (from) { box.style.setProperty("--x", from[0] + "px"); box.style.setProperty("--y", from[1] + "px"); }
  const quiet = calm.matches || now;
  if (!quiet) box.classList.add("is-in");
  box.showModal(); (first ? pull : q(".cave__out")).focus({ preventScroll: true });
  const A = createGrid(canvas, ["line"], { gl: true, fine: true, flat: true, fontSize: (w) => (w < 520 ? 4 : w < 900 ? 4.6 : w < 1600 ? 5.2 : 6), scene: () => "day" }), fx = createFx();
  const list = FUSIONS.map((f, i) => ({ ...f, i, tall: TALL[f.id], n: floor(random() * 90), x: 0, y: 0, px: 0, py: 0, vx: 0, home: null, dir: 1, pose: {}, was: {}, look: 0, happy: 0, act: null, box: null, held: null, busy: null, hit: 0, beat: 0 })), her = Object.fromEntries(list.map((m) => [m.id, m]));
  const S = { t: 0, can: null, fire: 0, saw: 0.16, arc: [0, 0], boat: null, pots: [], fall: 0, ring: 0, plates: 0, tuning: 0, channel: floor(random() * 5), inside: false, fridge: 0, turn: 0, gear: 0, arch: 0, caps: [0, 0, 0], goo: 0, bro: 0, brolly: 0, gems: [0, 0], show: 0, stage: 0, beams: [] };
  let W = 0, H = 0, L, P, U, tick = 0, sub = 0, raf = 0, last = 0, acc = 0, picks = [], run = null, lever = 0, quake = 0, sized = "", M = null, open = null, openAt = 0, mode = "fuse", berry = null, food = [], show = null, muted = new Set(), rung = 0, mouse = null, crossing = null, nextAct = 40, nextShow = 12 * 150, sheet = null, pen = null, V = 0, cam = -1, goal = 0, pull0 = null, hush = false, fun = null, slid = 0, tour = null;
  const sfx = (...a) => { if (!hush) heard(...a); };

  function layout() {
    const mid = W ? (cam + V / 2) / W : 0.5; V = stage.clientWidth; H = stage.clientHeight; const low = dock.offsetHeight ? dock.offsetTop : H * 0.86; if (!V || !H || sized === [V, H, low].join()) return;
    sized = [V, H, low].join(); P = places(V, H, low - 10); L = P.L; W = P.W; U = P.u * 760;
    for (const s of [...scenes]) end(s, true);
    const wall = caveBack(W, H, (g) => still(g, P), L); room.replaceChildren(wall); const cell = V < 520 ? 3 : V < 900 ? 3.4 : V < 1600 ? 4 : 4.4; sheet = document.createElement("canvas"); sheet.width = Math.ceil(W / cell); sheet.height = Math.ceil(H / cell); sheet.className = "cave__live"; sheet.style.width = sheet.width * cell + "px"; sheet.style.height = sheet.height * cell + "px"; pen = sheet.getContext("2d"); pen.setTransform(1 / cell, 0, 0, 1 / cell, 0, 0); room.append(sheet); room.style.width = W + "px";
    { const c = q(".cave__map canvas"); c.width = round(W / H * 88); c.height = 88; c.getContext("2d").drawImage(wall, 0, 0, c.width, c.height * parseFloat(wall.style.height) / H); c.parentElement.style.setProperty("--wide", (W / H).toFixed(3)); c.parentElement.style.setProperty("--share", (V / W).toFixed(3)); }
    A.readPalette(); A.resize({ width: V + 8, height: H }); canvas.style.width = V + 8 + "px"; fx.scale(max(0.6, U / 760));
    const w = min(V * 0.62, 350 * P.u), s = w / MACHINE.w; M = { x: W / 2 - w / 2, y: (L.isle + 0.012) * H - MACHINE.h * s, s, w, h: MACHINE.h * s }; M.gate = [M.x + MACHINE.gate[0] * s, M.y + MACHINE.gate[1] * s]; M.tanks = MACHINE.tanks.map(([a, b]) => [M.x + a * s, M.y + b * s]);
    for (const m of list) { m.H = U * m.tall; m.s = m.H / m.def.h; m.wide = m.def.w * m.s; const [x, y] = P.home[m.id]; m.home = [x, FLOATS[m.id] ? y - 16 * P.u : y]; [m.x, m.y] = [m.px, m.py] = m.home; m.W = W; }
    layer.replaceChildren(...spots(P).map((s) => { const b = document.createElement("button"); b.type = "button"; b.className = "cave__spot"; b.dataset.spot = s.id; b.title = s.name; b.setAttribute("aria-label", s.name); Object.assign(b.style, { left: s.x + "px", top: s.y + "px", width: s.w + "px", height: s.h + "px" }); return b; }));
    fun.placed(); cam = goal = cl(mid * W - V / 2, 0, W - V); aim();
  }
  /* ---------- Looking along the room ---------- */
  // (the wall and the buttons slide; what's drawn slides with them until it's next drawn)
  function aim() { room.style.transform = layer.style.transform = `translate3d(${-cam}px,0,0)`; canvas.style.transform = `translate3d(${A.pan - cam}px,0,0)`; const v = String(round(cam / max(1, W - V) * 100) * 10); if (map.value !== v) map.value = v; sides(); }
  // An arrow on each edge, with whoever's next along that way on it: there's always somewhere left to look
  const ways = [...box.querySelectorAll(".cave__side")].map((el) => ({ el, d: el.dataset.side === "left" ? -1 : 1, who: null, shown: "" }));
  // (and on the map, a little face for each of the six, wherever they've got to)
  const pins = list.map(() => ({ el: null, key: "", at: -1 }));
  function mark() {
    list.forEach((m, i) => {
      const p = pins[i], key = m.def.base ? "on" + shiny(m) : ""; if (!key) return;
      if (key !== p.key) { const el = face(m, 21); p.el ? p.el.replaceWith(el) : q(".cave__map span").append(el); p.el = el; p.key = key; p.at = -1; }
      const at = round(cl((m.held ? m.px : m.x) / W, 0.05, 0.95) * 500); if (at !== p.at) { p.at = at; p.el.style.left = at / 5 + "%"; }
    });
  }
  function sides() {
    mark();
    for (const w of ways) {
      const left = w.d < 0 ? cam : W - V - cam, off = list.filter((m) => !m.held && !m.pose.hide && !run?.who.includes(m) && (w.d < 0 ? m.x < cam + m.wide * 0.1 : m.x > cam + V - m.wide * 0.1));
      const near = off.sort((a, b) => (a.x - b.x) * w.d)[0] || null; if (!off.includes(w.who) || abs(near.x - w.who.x) > 60) w.who = near;
      const shown = left < 24 ? "" : (w.who?.id || "more") + (w.who?.def.base ? 1 : 0) + (w.who && shiny(w.who) ? "s" : ""); if (shown === w.shown) continue; w.shown = shown;
      w.el.hidden = !shown; if (!shown) continue;
      const art = w.who?.def.base ? face(w.who, 38) : Object.assign(document.createElement("canvas"), { width: 1, height: 40 }); art.setAttribute("aria-hidden", "true"); w.el.querySelector("canvas").replaceWith(art);
      w.el.querySelector("span").textContent = w.who?.name || "More room"; w.el.setAttribute("aria-label", w.who ? `Go ${w.d < 0 ? "left" : "right"} to ${w.who.name}` : `Look further ${w.d < 0 ? "left" : "right"}`);
    }
  }
  for (const w of ways) w.el.onclick = () => { const m = w.who; sfx("swoop", 0, w.d * 0.6); hide(); look(m ? m.x : w.d < 0 ? 0 : W); if (m) { m.happy = 40; say(`There's ${m.name}!`); if (!m.act && !m.busy) setTimeout(() => { if (on === box && !m.held) sfx("cry", m.id, pan(m.x)); }, 420); } if (w.el.hidden) ways.find((o) => !o.el.hidden)?.el.focus({ preventScroll: true }); };

  const look = (x) => { goal = cl(x - V / 2, 0, W - V); if (calm.matches) { cam = goal; aim(); draw(); } }, seen = (x, r = 0) => x + r > cam && x - r < cam + V;
  const find = (x, r = 0) => { if (x - r < goal || x + r > goal + V) look(x); };
  function slide_(dt) {
    const m = list.find((m) => m.held); if (m) { const e = min(90, V * 0.16), x = m.held.at, d = x < e ? x - e : x > V - e ? x - V + e : 0; if (d) goal = cam = cl(cam + d / e * dt * 0.9, 0, W - V); }
    const was = cam; if (abs(goal - cam) > 0.4) cam += (goal - cam) * (1 - Math.exp(-dt / 130)); else cam = goal; if (cam !== was || m) { slid = 3; aim(); } else slid = max(0, slid - 1);
  }

  const inPool = (x, y) => x > P.reach && x < W - P.reach && y > L.shore * H, over = (x, y) => y > L.bank * H;
  // (whether there's a ledge or a bridge under a spot, and which way up it is)
  const aloft = (x, y) => y <= planks(P, x) + 12 * P.u && [...P.ledges, ...P.spans].some(([a, b]) => x > a && x < b);

  /* ---------- What's said, the card, and what's in the dock ---------- */
  // (what they get up to by themselves is only written up, not read out)
  const say = (s, aside) => { said.setAttribute("aria-live", aside ? "off" : "polite"); said.replaceChildren(...String(s).split(/\b([A-Z]+)\b/).map((w) => { const m = list.find((m) => m.name === w); if (!m) return w; const b = document.createElement("b"); b.textContent = w; b.style.color = m.ink; return b; })); };
  const moveOf = (m) => m.lent || m.move, shiny = (m) => !!m.def.shiny && !m.def.coat;
  function display(m) {
    open = m; openAt = performance.now(); card.hidden = false; dock.classList.add("has-card"); card.style.setProperty("--ink", m.ink);
    card.innerHTML = `<div class="cave__who"><small>No.${m.no}.194 <span>Lv.${m.lv}</span></small><p class="cave__name"><b>${m.name}</b>${shiny(m) ? `<em title="Shiny" aria-label="Shiny">★</em>` : ""}</p><div class="types">${badges(m.name)}</div></div>
      <div class="cave__about"><p class="cave__mix"><i style="--ink:${BLUE}"></i>WOOPER <u>+</u> <i></i>${m.with}</p><p>${m.line}</p></div>
      <dl><div><dt>Height</dt><dd>${m.high} cm</dd></div><div><dt>Weight</dt><dd>${m.heavy} kg</dd></div><div><dt>Move</dt><dd>${moveOf(m)}</dd></div></dl>
      <a href="${pageOf(m)}" target="_blank" rel="noopener">Art by ${m.by} on FusionDex\u00a0↗</a><button type="button" class="cave__x" data-close aria-label="Close ${m.name}'s card">✕</button>`;
    card.querySelector("button").onclick = () => { hide(); (chips.querySelector(`[data-id="${m.id}"]`) || pull).focus(); };
    if (dock.contains(document.activeElement)) card.querySelector("button").focus({ preventScroll: true });
    card.classList.remove("is-on"); void card.offsetWidth; card.classList.add("is-on");
  }
  const hide = () => { if (!open) return; card.hidden = true; open = null; dock.classList.remove("has-card"); };
  const face = (m, h = 26) => { const c = document.createElement("canvas"), g = c.getContext("2d"), k = h / m.def.h; c.width = Math.ceil(m.def.w * k); c.height = h; g.imageSmoothingEnabled = false; g.drawImage(m.def.coat || (m.def.shiny && m.def.shinyBase) || m.def.base, 0, 0, m.def.w * k, h); return c; };
  const fruit = (b) => { const c = document.createElement("canvas"), g = c.getContext("2d"); c.width = c.height = 26; g.translate(13, 14); prop(g, "berry", 21, b.c, "#57b07c"); return c; };
  function deck() {
    const kind = mode + (list[0].def.base ? 1 : 0), had = chips.contains(document.activeElement) && document.activeElement.dataset.id, lit = (id) => (mode === "feed" ? berry?.id === id : mode === "band" ? !muted.has(id) : picks.includes(her[id]));
    const one = (id, name, art, ink) => { const b = document.createElement("button"); b.type = "button"; b.className = "cave__pick"; b.dataset.id = id; b.dataset.kind = mode; b.style.setProperty("--ink", ink); b.setAttribute("aria-pressed", lit(id)); if (art) { art.setAttribute("aria-hidden", "true"); b.append(art); } b.append(Object.assign(document.createElement("span"), { textContent: name })); return b; };
    if (chips.dataset.kind === kind) for (const b of chips.children) b.setAttribute("aria-pressed", lit(b.dataset.id)); else chips.dataset.kind = kind, chips.replaceChildren(...(mode === "feed" ? BERRIES.map((b) => one(b.id, b.name, fruit(b), b.c)) : list.map((m) => mode === "band" ? one(m.id, PARTS[m.id], m.def.base && face(m), m.ink) : one(m.id, m.name, m.def.base && face(m), m.ink))));
    if (had) chips.querySelector(`[data-id="${had}"]`)?.focus();
    chips.setAttribute("aria-label", { fuse: "Who goes in the machine", feed: "Which berry", band: "Who plays" }[mode]);
    for (const b of box.querySelectorAll("[data-mode]")) b.setAttribute("aria-pressed", b.dataset.mode === mode);
    pull.dataset.go = mode; pull.textContent = mode === "band" && show ? "End the show" : mode === "fuse" && picks.length === 2 ? "Mix the two" : GO[mode];
    if (mode !== "feed" && run) pull.setAttribute("aria-disabled", "true"); else pull.removeAttribute("aria-disabled");
    canvas.classList.toggle("is-feeding", mode === "feed" && !!berry); layer.classList.toggle("is-feeding", mode === "feed" && !!berry);
  }
  function turnTo(k, tell = true) { mode = k; hide(); if (k === "feed") berry ||= BERRIES[0]; deck(); if (tell) say(HINTS[k]); }

  /* ---------- Getting about. A scene is somebody (or a few of them) busy with a script, a step to a tick ---------- */
  const scenes = new Set();
  function start(who, script, done) { for (const m of who) free(m); const s = { who, done, steps: null }; for (const m of who) { m.busy = s; m.act = null; } scenes.add(s); s.steps = script(...who); return s; }
  function end(s, cut) {
    if (!scenes.delete(s)) return; if (cut) s.steps.return(); s.done?.();
    for (const m of s.who) if (m.busy === s) { m.busy = null; m.pose = {}; m.z = m.extra = null; if (crossing === m) crossing = null; m.away = tick + 6; }
  }
  const free = (m) => { if (m.busy) end(m.busy, true); }, idle = (m) => !m.busy && !m.held && !m.toss && !m.act && !(run && run.who.includes(m)) && !show;
  const wait = function* (n, f) { for (let i = 0; i < n; i++) { f?.(i, i / n); yield; } };
  const all = function* (list) { while ((list = list.filter((g) => !g.next().done)).length) yield; };
  const zone = (x, y) => (x < P.reach ? 0 : x > W - P.reach ? 2 : 1);
  // Over the water by the stones, and up to the ledges by the rocks. (one at a time on them)
  function route(m, x, y) {
    if (SWIMS[m.id]) return [[x, y]];
    // (one floating dips under the other's ledge, not through them)
    if (FLOATS[m.id]) { const o = list.find((o) => o !== m && FLOATS[o.id] && !o.busy), d = sign(x - m.x), r = 210 * P.u, v = P.up + 255 * P.u; return o && !show && (o.x - m.x) * d > r * 0.6 && (x - o.x) * d > r * 0.6 ? [[o.x - d * r, v], [o.x + d * r, v], [x, y]] : [[x, y]]; }
    const a = aloft(m.x, m.y), b = aloft(x, y), s = (v) => P.steps[v < W / 2 ? 0 : 1], way = []; if (a && b && (m.x < W / 2) === (x < W / 2)) return [[x, y, 2]];
    let from = [m.x, m.y]; if (a) { const k = s(m.x); way.push([k[3][0], P.up, 2], [...k[2], 1], [...k[1], 1], [...k[0], 1]); from = k[0]; } else if (zone(m.x) !== 1 && m.y < P.ground - 14 * P.u) { way.push([m.x, P.ground + 6 * P.u, 1]); from = [m.x, P.ground]; }
    if (!b) return [...way, ...flat(from[0], x, y)]; const k = s(x); return [...way, ...flat(from[0], ...k[0]), [...k[1], 1], [...k[2], 1], [...k[3], 1], [x, y, 2]];
  }
  function flat(x0, x, y) {
    const N = P.stones.length, a = zone(x0), b = zone(x), by = (v) => P.stones.reduce((n, s, i) => (abs(s[0] - v) < abs(P.stones[n][0] - v) ? i : n), 0); if (a === b && a !== 1) return [[x, y]];
    const i = a === 1 ? by(x0) : a ? N : -1, j = b === 1 ? by(x) : b ? N : -1, d = sign(j - i) || 1, pts = []; if (a !== 1) pts.push(P.edge[a / 2]);
    for (let n = i + d; d > 0 ? n < min(j, N) : n > max(j, -1); n += d) pts.push([P.stones[n][0], P.stones[n][1] + (P.stones[n][2] === "isle" ? 9 * P.u : 0), 1]);
    if (b === 1) pts.push([x, y, 1]); else { if (a !== 1 || i !== j) pts.push([...P.edge[b / 2], 1]); pts.push([x, y]); }
    return pts;
  }
  // On foot, whoever's standing in the way is gone round: by the back, or by the front if they're at the back
  function past(m, way) {
    if (FLOATS[m.id] || SWIMS[m.id]) return way; const out = []; let [px, py] = [m.x, m.y];
    for (const p of way) {
      const [x, y, how] = p, z = zone(x);
      if (!how && z !== 1 && (z ? px > W - P.reach - 60 * P.u : px < P.reach + 60 * P.u) && py > P.ground - 14 * P.u && y > P.ground - 14 * P.u) {
        const d = sign(x - px), x0 = px, y0 = py, there = list.filter((o) => { if (o === m || o.held || FLOATS[o.id] || o.pose.hide || (m.busy && o.busy === m.busy) || o.pose.walk != null || zone(o.x) !== z || aloft(o.x, o.y)) return false; const r = (o.wide + m.wide) * 0.36, k = (o.x - x0) / (x - x0 || 1), at = lerp(y0, y, k); return (o.x - x0) * d > r * 0.5 && (x - o.x) * d > r * 0.5 && abs(at - o.y) < max(o.H, m.H) * 0.75; }).sort((a, b) => (a.x - b.x) * d);
        for (const o of there) { const r = (o.wide + m.wide) * 0.36, v = o.y - P.ground > (P.foot - P.ground) * 0.4 ? P.ground + 4 * P.u : P.foot; for (const e of [-1, 1]) { const X = o.x + d * r * e; if ((X - px) * d > 0 && (x - X) * d > 0) out.push([X, v]); } }
      }
      out.push(p); [px, py] = p;
    }
    return out;
  }
  const hop = function* (m, x, y, of = 0, high = 0, fast = 1) {
    const x0 = m.x, y0 = m.y, far = hypot(x - x0, y - y0); of ||= round(cl(5 + far / U * 14, 5, 13) / Math.sqrt(fast)); high ||= m.H * 0.35 + far * 0.22; if (abs(x - x0) > 4) m.dir = x < x0 ? 1 : -1;
    if (inPool(x0, y0) && !SWIMS[m.id] && !onStone(x0, y0)) splash(x0, y0, m.H);
    for (let i = 1; i <= of; i++) { const k = i / of; m.x = lerp(x0, x, k); m.y = lerp(y0, y, k); m.pose.up = sin(k * PI) * high; m.pose.sy = 1 + 0.12 * cos(k * TAU) * (i < of ? 1 : -1.4); yield; }
    m.pose.up = 0; land(m); yield; m.pose.sy = 1;
  };
  const go = function* (m, x, y, fast = 1) {
    const way = route(m, x, y), wet = !show && way.some((p) => p[2] === 1); let since = 0;
    try {
      while (wet && crossing && crossing !== m) { if (!list.includes(crossing) || !crossing.busy) crossing = null; yield; } if (wet) crossing = m;
      for (const leg of way) for (const [a, b, over] of past(m, [leg])) {
        if (over === 1) { yield* hop(m, a, b, 0, 0, fast); continue; }
        const v = U * (FLOATS[m.id] ? 0.022 : SWIMS[m.id] ? 0.011 : 0.0105) * fast;
        for (let d = hypot(a - m.x, b - m.y); d > 1; d = hypot(a - m.x, b - m.y)) {
          const s = min(d, FLOATS[m.id] || SWIMS[m.id] ? max(2, min(v, d * 0.24)) : v); if (abs(a - m.x) > 3) m.dir = a < m.x ? 1 : -1;
          m.x += ((a - m.x) / d) * s; if (over) { m.y = planks(P, m.x); if (abs(a - m.x) < 1) break; } else m.y += ((b - m.y) / d) * s; if (FLOATS[m.id] || SWIMS[m.id]) m.pose.rot = cl((a - m.x) / U, -1, 1) * 0.35; else { m.pose.walk = since += 0.95 * min(1.5, fast); if (floor(since / PI) !== floor((since - 0.95) / PI)) dust(m, 2); } yield;
        }
        m.pose.walk = null; m.pose.rot = 0;
      }
    } finally { if (crossing === m) crossing = null; m.pose.walk = null; }
  };
  const home = (m) => start([m], function* () { yield* go(m, ...m.home); m.dir = 1; });
  const atHome = (m) => hypot(m.x - m.home[0], m.y - m.home[1]) < 4, onStone = (x, y) => P.stones.some((s) => hypot(s[0] - x, (s[1] - y) * 2) < (s[2] === "isle" ? 128 : 54) * P.u) || (S.stage > 0.6 && abs(x - P.stage[0]) < P.stage[2] / 2);
  // (a spot in somebody's home, in that home's own measure)
  const spot = (id, x, y) => { const k = P.u; return [P.home[id][0] + x * k, P.home[id][1] + y * k]; };

  /* ---------- Little things in the air ---------- */
  const pan = (x) => cl((x - cam) / V - 0.5, -0.7, 0.7) * 1.4, rings = [], ripple = (x, y, k = 1) => { rings.push({ x, y, n: 0, k }); if (rings.length > 8) rings.shift(); };
  function splash(x, y, h) { sfx("splash", 10, pan(x)); fx.spray(12, (i, u, r) => ({ x: x + (u - 0.5) * h * 0.6, y: y - 2, vx: (u - 0.5) * 3.4, vy: -1.6 - r * 1.8, g: 0.3, life: 14, ch: "'", c: r > 0.4 ? "#bff0ee" : WHITE, size: 11 })); ripple(x, y); }
  const dust = (m, n, c = zone(m.x) === 2 && over(0, m.y) ? "#f0d59a" : "#8fa3c4") => fx.spray(n, (i, u, r) => ({ x: m.x + (random() - 0.5) * m.wide * 0.4, y: m.y, vx: (random() - 0.5) * 2, vy: -r * 0.7, drag: 0.86, life: 8, ch: r > 0.5 ? "o" : ".", c, size: 9 }));
  const burst = (x, y, c, n = 12, marks = "*+.") => fx.spray(n, (i, u, r) => ({ x, y, vx: cos(u * TAU) * (1.2 + r * 1.6), vy: sin(u * TAU) * (1.2 + r * 1.6), drag: 0.88, life: 12 + r * 8, ch: marks[i % marks.length], c: i % 3 ? c : WHITE, size: 12 }));
  const hearts = (m) => fx.add({ x: m.x + (random() - 0.5) * m.wide * 0.6, y: m.y - (m.pose.up || 0) - m.H * 0.9, prop: "heart", wide: 15 * max(0.8, P.u), c: "#ff8ab0", vy: -1.7, sway: random() * 6, life: 20 });
  const note = (x, y, c) => fx.add({ x, y, prop: "note", wide: 17 * max(0.8, P.u), c, vx: (random() - 0.5) * 0.8, vy: -2, sway: random() * 6, life: 20 });
  function land(m) { if (FLOATS[m.id]) return; if (inPool(m.x, m.y) && !onStone(m.x, m.y) || SWIMS[m.id]) splash(m.x, m.y, m.H); else { sfx("thump", 0, pan(m.x)); dust(m, 5); } }

  /* ---------- What each does with its own things ---------- */
  const SOLO = {
    *arcper(m) { const [x, y] = m.home; S.ring = 1; sfx("shiny"); say("ARCPER is spinning its ring.", true); yield* wait(46, (i, k) => { S.ring = max(S.ring, 1 - seg(k, 0.7, 1)); const q = k * TAU * 2; m.x = x + sin(q) * 38 * P.u * sin(k * PI); m.pose.up = (1 - cos(q)) * 11 * P.u; m.pose.sx = 0.2 + 0.8 * abs(cos(k * TAU * 1.5)); m.dir = cos(k * TAU * 1.5) < 0 ? -1 : 1; m.pose.work = sin(k * PI); if (i % 5 === 0) burst(x + (random() - 0.5) * 150 * P.u, y - m.H * random(), "#ffe98a", 4); }); m.pose.sx = 1; m.dir = 1; },
    *roper(m) {
      yield* go(m, ...spot("roper", -72, -14)); const [x, y] = [m.x, m.y]; sfx("power"); yield* wait(9, (i, k) => { m.pose.sx = m.pose.sy = 1 - k * 0.92; m.pose.rot = -k * 2.4; m.x = lerp(x, spot("roper", -108, 0)[0], k); m.pose.up = k * 34 * P.u; });
      m.pose.hide = true; S.inside = true; S.tuning = 1; say("ROPER is on TV!", true); yield* wait(64, (i) => { if (i % 16 === 15) note(...spot("roper", -108, -100), "#ffe98a"); }); S.inside = false; S.channel++; S.tuning = 1; m.pose.hide = false; sfx("pop"); burst(...spot("roper", -108, -50), "#9df6ff", 16);
      yield* wait(8, (i, k) => { m.pose.sx = m.pose.sy = 0.1 + 0.9 * ease(k); m.pose.rot = (1 - k) * 2; m.x = lerp(spot("roper", -108, 0)[0], x, k); m.pose.up = (1 - k) * 34 * P.u; }); m.pose = {}; m.happy = 26;
    },
    *krookoper(m) { yield* go(m, ...m.home); say("KROOKOPER is taking a nap.", true); m.dir = 1; yield* wait(8, (i, k) => { m.pose.rot = 0.42 * ease(k); }); yield* wait(110, (i) => { m.pose.rot = 0.42 + 0.03 * sin(i * 0.14); m.pose.sy = 1 + 0.02 * sin(i * 0.28); if (i % 13 === 0) fx.add({ x: m.x + m.H * 0.4, y: m.y - m.H * 0.82, vx: 0.7, vy: -1.3, ch: i % 26 ? "z" : "Z", c: "#e8f6ff", size: i % 26 ? 12 : 17, life: 24 }); }); m.pose.rot = 0; yield* hop(m, ...m.home, 6); },
    *goleper(m) { const [x] = spot("goleper", 58, 0); say("GOLEPER is getting the old wheel going.", true); yield* go(m, x, m.home[1] + 6 * P.u); for (let i = 0; i < 3; i++) { const y = m.y; yield* wait(8, (n, k) => { m.pose.up = sin(k * PI) * 78 * P.u; m.pose.work = sin(k * PI); if (n === 4) { S.gear = 1; sfx("knock"); burst(...spot("goleper", 58, -182), "#8ffff0", 8); } }); m.pose.up = 0; m.y = y; dust(m, 3); yield* wait(4); } m.happy = 20; },
    *gooper(m) { say("GOOPER is bouncing on its mushrooms.", true); for (const i of [0, 2, 1, 2, 0]) { const [x, y, r] = CAPS[i], [a, b] = spot("gooper", x, y - r * 0.95); m.z = P.home.gooper[1] + 2; m.pose.fly = true; yield* hop(m, a, b, 8, m.H * 0.5); S.caps[i] = 1; sfx("note", [523, 659, 784][i], pan(a)); burst(a, b, CAPS[i][3], 5); } m.pose.fly = false; yield* hop(m, ...m.home, 8, m.H * 0.6); S.goo = 1; m.happy = 24; },
    *wailper(m) { say("WAILPER is leaping out of the pool.", true); for (const d of [-1, 1]) { const x = cl(m.x + d * 96 * P.u, P.reach + m.wide * 0.5, W - P.reach - m.wide * 0.5); yield* wait(5, (i, k) => { m.pose.sy = 1 - 0.14 * k; }); m.pose.sy = 1; splash(m.x, m.y, m.H); const x0 = m.x; yield* wait(14, (i, k) => { m.x = lerp(x0, x, k); m.pose.up = sin(k * PI) * m.H * 1.05; m.pose.rot = -d * lerp(-0.7, 0.7, k); }); m.pose.up = 0; m.pose.rot = 0; splash(m.x, m.y, m.H * 1.5); ripple(m.x, m.y, 1.7); yield* wait(8); } yield* go(m, ...m.home); },
  };

  /* ---------- And with one another. [who, who, script] ---------- */
  const beside = (o, s = 1) => [o.x + s * o.wide * 0.55, o.y];
  const lift = function* (w, b) {
    say(`${w.name} is giving ${b.name} a lift!`, true); const flies = FLOATS[b.id], s = P.stones[7].slice(0, 2), [x0, y0] = flies ? [b.x, b.y] : s; if (!flies) yield* go(b, ...s, 1.3); else yield* go(b, w.x + w.wide * 0.8, w.y - w.H * 0.4);
    const top = () => w.y - w.H * (0.94 + 1.02 * w.jet), from = [b.x, b.y]; w.jet = 0; b.z = w.y + 1; b.pose.fly = true;
    yield* wait(9, (n, k) => { b.x = lerp(from[0], w.x, k); b.y = lerp(from[1], top(), k); b.pose.up = sin(k * PI) * b.H * 0.6; }); b.pose.up = 0; sfx("surf");
    yield* wait(66, (n, k) => { w.jet = seg(k, 0, 0.16) * (1 - seg(k, 0.84, 1)) * (0.9 + 0.1 * sin(n * 0.5)); w.pose.work = w.jet; b.x = w.x + sin(n * 0.3) * 5 * P.u; b.y = top(); b.pose.rot = sin(n * 0.34) * 0.14; b.pose.work = 0.6; if (n % 14 === 7) hearts(b); if (n % 3 === 0) fx.spray(1, (i, u, r) => ({ x: b.x, y: b.y, vx: (random() - 0.5) * 4, vy: -r, g: 0.26, life: 14, ch: "'", c: "#d8f6ff", size: 11 })); });
    w.jet = 0; b.pose.rot = 0; if (flies) { b.pose.fly = false; } else yield* hop(b, x0, y0, 9); b.pose.fly = false; b.happy = w.happy = 26; yield* wait(16);
  };
  const slide = function* (o, b) {
    say(`${b.name} is sliding on ${o.name}'s goo!`, true); const [x, y] = spot("gooper", 0, GOO[1]), [, , a] = GOO, r = a * 0.72 * P.u; yield* all([go(b, x - r, y), go(o, x + r * 0.2, P.ground + 6 * P.u)]); o.dir = 1; o.happy = 60;
    for (let i = 0; i < 4; i++) { const d = i % 2 ? -1 : 1; S.goo = 1; sfx("swoop", 0, pan(x)); b.dir = -d; yield* wait(11, (n, k) => { b.x = x + d * lerp(-r, r, ease(k)); b.pose.rot = -d * 0.24 * sin(k * PI); b.pose.work = 1; b.pose.sy = 0.94; if (n % 2) fx.spray(1, (j, u, q) => ({ x: b.x - d * b.wide * 0.2, y: b.y, vx: -d * 2, vy: -0.8 - q, g: 0.2, life: 10, ch: "o", c: "#b48af0", size: 11 })); }); }
    b.pose = {}; b.happy = 24; yield* wait(10); yield* go(b, x - r - 62 * P.u, y);
  };
  const bury = function* (k0, b) {
    const [x, y] = [P.home.krookoper[0] - 118 * P.u, min(P.foot, P.home.krookoper[1] + 22 * P.u)]; say(`${k0.name} is burying ${b.name} in the sand!`, true); yield* go(b, x, y); yield* go(k0, min(W - k0.wide * 0.5, x + (k0.wide + b.wide) * 0.42), y - 8 * P.u); k0.dir = 1; let up = 0;
    b.extra = (g) => { if (up < 0.03) return; const w = b.wide * 0.62, h = b.H * 0.56 * up; for (const [d, c] of [[0, "#a87c48"], [0.05, "#e2bd82"], [0.2, "#f3dba8"]]) { g.fillStyle = c; g.beginPath(); g.moveTo(b.x - w * (1 - d), b.y + 7); g.quadraticCurveTo(b.x - w * (0.7 - d), b.y - h * (1.1 - d), b.x - w * d * 0.8, b.y - h * (1 - d * 0.3)); g.quadraticCurveTo(b.x + w * (0.75 - d * 1.6), b.y - h * (1.04 - d), b.x + w * (1 - d * 1.7), b.y + 7); g.fill(); } A.reached(b.x - w, b.y - h * 1.2, b.x + w, b.y + 9); };
    yield* wait(34, (n, k) => { up = k; k0.pose.rot = 0.12 * sin(n * 0.9); k0.pose.work = 0.7; if (n % 4 === 0) { sfx("rustle"); fx.spray(3, (i, u, r) => ({ x: k0.x - k0.wide * 0.4, y: k0.y - 6, vx: -1.6 - r * 1.4, vy: -1.6 - r, g: 0.24, life: 12, ch: r > 0.5 ? "." : "o", c: "#f0d59a", size: 11 })); } }); k0.pose = {}; k0.happy = 30;
    yield* wait(40, (n) => { b.pose.rot = 0.05 * sin(n * 0.6); }); yield* wait(8, (n) => { b.pose.rot = 0.12 * sin(n * 2.4); }); up = 0; b.pose.rot = 0; sfx("pop"); fx.spray(22, (i, u, r) => ({ x: b.x, y: b.y - b.H * 0.3, vx: (u - 0.5) * 5, vy: -1.6 - r * 1.8, g: 0.26, life: 15, ch: r > 0.5 ? "." : "o", c: r > 0.4 ? "#f0d59a" : "#c8955a", size: 12 })); yield* hop(b, x, y, 8, b.H * 0.8); b.happy = 30; yield* wait(18);
  };
  const charge = function* (r, b) {
    say(`${r.name} is charging up ${b.name}'s wheel!`, true); const X = 58; yield* go(r, ...spot("goleper", X + 128, -176), 1.7); r.dir = 1; sfx("thunder"); let hot = 0;
    r.bolt = () => { if (!hot) return; const [x, y] = spot("goleper", X, -182), f = tick * 3; for (let j = 0; j < 2; j++) fx.path((k) => [lerp(r.x - r.wide * 0.24, x, k), lerp(r.y - r.H * 0.5, y, k) + (k > 0.05 && k < 0.95 ? ((sin((round(k * 6) + j * 9 + f) * 91.7) * 43758.5) % 1) * 24 * P.u : 0)], 0, 1, j ? "#9df0ff" : "#fff1a8", 7); };
    try { yield* wait(34, (n) => { hot = 1; S.gear = 1; r.pose.work = 1; b.pose.up = abs(sin(n * 0.5)) * b.H * 0.16; b.pose.work = 0.6; if (n % 9 === 0) sfx("power"); }); } finally { hot = 0; r.bolt = null; } b.pose = {}; b.happy = 30; yield* wait(16);
  };
  const bless = function* (a, b) {
    say(`${a.name} is wishing ${b.name} good luck.`, true); yield* go(a, cl(b.x, a.wide * 0.5, W - a.wide * 0.5), max(a.H * 1.35, b.y - b.H * 1.25)); a.dir = 1; sfx("shiny");
    yield* wait(48, (n, k) => { a.pose.work = sin(k * PI); b.pose.up = n > 14 ? abs(sin(n * 0.42)) * b.H * 0.14 : 0; }); b.pose = {}; b.happy = 26;
  };
  const race = function* (a, r) {
    say("ARCPER and ROPER are racing round the waterfall!", true); const at = (q) => [W / 2 + cos(q) * min(V * 0.32, 330 * P.u), H * 0.31 + sin(q) * H * 0.07]; yield* all([go(a, ...at(PI)), go(r, ...at(0))]); sfx("swoop"); let u = PI, v = 0; const fast = random() < 0.5 ? a : r;
    yield* wait(78, (n) => { u += 0.17 * (fast === a ? 1.12 : 1); v += 0.17 * (fast === r ? 1.12 : 1); for (const [m, q] of [[a, u], [r, v]]) { const [x, y] = at(q); m.dir = x < m.x ? 1 : -1; m.pose.rot = cl((x - m.x) / U * 8, -0.3, 0.3); [m.x, m.y] = [x, y]; m.pose.sx = m.pose.sy = 1 + 0.12 * sin(q); m.z = sin(q) < 0 ? 0 : 1e5; m.pose.work = 0.5; if (n % 2) fx.add({ x, y: y - m.H * 0.5, ch: "*", c: m.ink, size: 13, life: 12 }); } if (n % 20 === 19) sfx("swoop"); });
    for (const m of [a, r]) m.pose = {}; fast.happy = 40; say(`${fast.name} won the race!`, true); yield* wait(20, (n) => { if (n % 6 === 0) hearts(fast); });
  };
  const cool = function* (r, k0) {
    say(`${r.name} is being a fan for ${k0.name}.`, true); yield* go(r, max(r.wide * 0.5, k0.x - 1.15 * r.wide), k0.y - k0.H * 0.7); r.dir = -1; k0.happy = 60; sfx("northwind");
    yield* wait(56, (n) => { r.pose.rot = n * 1.1 % TAU; r.pose.mid = true; if (n % 2 === 0) fx.spray(1, (i, u, q) => ({ x: r.x + r.wide * 0.25, y: r.y - r.H * (0.25 + 0.5 * random()), vx: 3 + q * 1.4, vy: (random() - 0.5) * 0.5, life: 13, ch: q > 0.6 ? "*" : "-", c: q > 0.5 ? WHITE : "#bfe8ff", size: 12 })); k0.pose.lean = 0.5 * sin(n * 0.4); }); r.pose = {}; k0.pose = {}; yield* wait(10);
  };
  const PAIRS = [["wailper", "goleper", lift], ["wailper", "gooper", lift], ["wailper", "krookoper", lift], ["wailper", "roper", lift], ["gooper", "goleper", slide], ["gooper", "krookoper", slide], ["krookoper", "goleper", bury], ["krookoper", "gooper", bury], ["roper", "goleper", charge], ["arcper", "goleper", bless], ["arcper", "wailper", bless], ["arcper", "krookoper", bless], ["arcper", "roper", race], ["roper", "krookoper", cool]];
  let before = [];
  function direct() {
    if (run || show || tick < nextAct || scenes.size > 1 || food.length || list.some((m) => m.held)) return; nextAct = tick + 40 + floor(random() * 50);
    const up = [...PAIRS.filter(([a, b]) => idle(her[a]) && idle(her[b])).map(([a, b, f]) => [a + b, [her[a], her[b]], f]), ...list.filter(idle).map((m) => [m.id, [m], SOLO[m.id]]), ...fun.ideas()].filter(([k]) => !before.includes(k)); if (!up.length) return;
    // (things in pairs come up as often as things alone)
    const two = up.filter((v) => v[1].length > 1), one = up.filter((v) => v[1].length < 2), [k, who, f] = some(two.length && (random() < 0.55 || !one.length) ? two : one); before = [...before.slice(-7), k]; start(who, f);
  }

  /* ---------- You: pointing, calling them over, and poking at things ---------- */
  // Whoever's nearest comes over to look
  function call(x, y) {
    if (show || run) return; const swim = inPool(x, y), air = !over(x, y) && !swim, able = list.filter((m) => idle(m) && (air ? FLOATS[m.id] : swim ? SWIMS[m.id] : !FLOATS[m.id] && !SWIMS[m.id])).sort((a, b) => abs(a.x - x) - abs(b.x - x)).slice(0, 2);
    able.forEach((m, i) => start([m], function* () { const tx = cl(x + (i ? m.wide * 0.9 * (x < W / 2 && zone(x) !== 1 ? 1 : -1) : 0), m.wide * 0.5, W - m.wide * 0.5), ty = air ? max(m.H * 1.1, y + m.H * 0.5) : cl(y, (swim ? L.isle + 0.12 : L.bank + 0.05) * H, P.foot); yield* go(m, zone(tx) === zone(x) ? tx : x, ty, 1.9); m.happy = 34; sfx("pop", 0, pan(m.x)); yield* wait(46); }));
    return able[0];
  }
  const NOTES = [523, 587, 659, 784, 880];
  function poke(id) {
    const cap = id.startsWith("cap") && +id[3], gem = id.startsWith("gem") && +id[3]; const on = (m, f) => { if (idle(m)) f ? start([m], f) : (m.happy = 30); }; if (fun.poke(id)) { if (calm.matches) draw(); return; }
    if (cap !== false) { S.caps[cap] = 1; sfx("note", NOTES[cap * 2]); const [x, y, r, c] = CAPS[cap]; burst(...spot("gooper", x, y - r * 1.2), c, 10); on(her.gooper); }
    else if (gem !== false) { S.gems[gem] = 1; sfx("note", gem ? 988 : 784); burst(gem ? W - 0.08 * H : 0.09 * H, (L.bank - 0.1) * H, gem ? "#ffc4dc" : "#dcc4ff", 14); if (calm.matches || show || run) return draw(); rung = rung && tick - rung.at < 100 ? { at: tick, n: rung.n + 1 } : { at: tick, n: 1 }; if (rung.n > 2) { rung = 0; perform(); } else say(rung.n === 1 ? "The crystals are ringing. Two more, and the band comes out!" : "One more!"); }
    else if (id === "fall") { S.fall = 1; sfx("surf"); say("A rainbow came out of the spray!"); on(her.wailper); }
    else if (id === "ring") { S.ring = 1; if (idle(her.arcper)) start([her.arcper], SOLO.arcper); else sfx("shiny"); }
    else if (id === "plates") { S.plates = 1; NOTES.forEach((f, i) => setTimeout(() => on_() && sfx("note", f), i * 95)); say("The plates lit up one after another."); on(her.arcper); }
    else if (id === "tv") { S.channel++; S.tuning = 1; sfx("screen"); say(["It's a music show.", "It's a wave, all on its own.", "It's a view of the mountains.", "It's a space game.", "It's just colors."][S.channel % 5]); on(her.roper); }
    else if (id === "fridge") { S.fridge = 1; sfx("tray"); const [x, y] = spot("roper", 118, -50); fx.spray(16, (i, u, r) => ({ x, y: y + (u - 0.5) * 70, vx: -1 - r * 1.6, vy: 0.3, sway: r * 6, life: 26, ch: r > 0.5 ? "*" : ".", c: r > 0.4 ? WHITE : "#bfe8ff", size: 12 })); say("Brr! It's full of snacks."); on(her.roper); }
    else if (id === "gear") { S.gear = 1; sfx("knock"); burst(...spot("goleper", 58, -182), "#8ffff0", 12); on(her.goleper, SOLO.goleper); }
    else if (id === "arch") { S.arch = 1; sfx("hum"); say("The old writing is glowing."); on(her.goleper); }
    else if (id === "brolly") { S.bro = 1; sfx("flip"); on(her.krookoper); }
    if (calm.matches) draw();
  }
  const on_ = () => on === box;

  /* ---------- Berries ---------- */
  function drop(kind, x, y) {
    if (show) return; if (food.length > 5) food.shift(); const up = y != null && aloft(x, y), isle = !up && P.stones.find((s) => s[2] === "isle" && abs(s[0] - x) < 105 * P.u && y != null && y < s[1] + 26 * P.u), pool = !up && !isle && zone(x) === 1, floor_ = up ? planks(P, x) : isle ? isle[1] + 6 * P.u : cl(y ?? 0, (pool ? L.isle + 0.13 : L.bank + 0.05) * H, P.foot - 2); sfx("pop", 0, pan(x));
    const b = { kind, x, y: y == null ? -20 : min(y, floor_) - (y > floor_ - 40 ? 90 * P.u : 0), vy: 0, floor: floor_, pool, up, n: 0, rest: false, gone: false }; food.push(b);
    if (calm.matches) { food = []; const m = pool ? her.wailper : list.find((m) => m.id === kind.fan) || her.gooper; m.happy = 20; say(`${m.name} ate the ${kind.name} Berry.`); draw(); }
  }
  // Two of them race for it (whose favourite it is hurries); the one who's late minds
  function smell(b) {
    const able = list.filter((m) => (idle(m) || (m.busy && m.busy.snack)) && (FLOATS[m.id] || (b.pool ? SWIMS[m.id] : !SWIMS[m.id]))).sort((p, q) => far(p) - far(q)).slice(0, 2); function far(m) { return hypot(m.x - b.x, m.y - b.y) * (m.id === b.kind.fan ? 0.3 : FLOATS[m.id] ? 1.6 : b.up ? 1.8 : 1); }
    b.asked = true; for (const m of able) start([m], function* () {
      const love = m.id === b.kind.fan; yield* go(m, b.x + (m.x < b.x ? -1 : 1) * m.wide * 0.2, FLOATS[m.id] ? b.floor + m.H * 0.1 : b.floor, love ? 2.5 : 1.9);
      if (b.gone) { yield* wait(12, (i) => { m.pose.rot = 0.09 * sin(i * 1.4); }); m.pose.rot = 0; return; }
      b.gone = true; sfx("bite", 0, pan(m.x)); yield* wait(12, (i) => { m.pose.sy = 1 - 0.07 * abs(sin(i * 0.9)); if (i % 3 === 0) fx.spray(3, (j, u, r) => ({ x: m.x, y: m.y - m.H * 0.4, vx: (u - 0.5) * 2.4, vy: -1 - r, g: 0.24, life: 10, ch: ".", c: b.kind.c, size: 13 })); }); m.pose.sy = 1;
      if (!love) { m.happy = 22; say(`${m.name} ate the ${b.kind.name} Berry.`); yield* wait(18); return; }
      say(`${m.name} loves ${b.kind.name} Berries!`); sfx("cry", m.id); yield* wait(44, (i, k) => { m.pose.up = abs(sin(i * 0.36)) * m.H * 0.26; m.dir = floor(i / 9) % 2 ? -1 : 1; m.pose.rot = 0.12 * sin(i * 0.36); m.pose.work = 0.7; if (i % 6 === 0) hearts(m); });
    }).snack = true;
  }

  /* ---------- A move, and the fusing: one remade, or two mixed ---------- */
  function act(m) { if (run?.who.includes(m) || m.toss || m.held || m.busy) { m.happy = 30; return false; } m.act = { n: 0, of: MOVES[moveOf(m)][0] }; m.happy = 40; sfx(MOVES[moveOf(m)][1], 14, pan(m.x)); say(`${m.name} used ${moveOf(m)}!`); return true; }
  function choose(m) { picks = picks.includes(m) ? picks.filter((o) => o !== m) : [...picks.slice(-1), m]; deck(); const [a, b] = picks; say(b ? `${a.name} and ${b.name}. They'll swap colors and moves for a minute.` : a ? `${a.name}: WOOPER and ${a.with}. Pull the lever, or pick one more.` : HINTS.fuse); }
  function fuse(id) {
    if (run || show || food.length) return; fun.quit(); if (id) picks = [her[id] || list[0]]; if (!picks.length) picks = [some(list)];
    const who = [...picks]; if (who.some((m) => m.held)) return; for (const m of who) { free(m); m.act = m.toss = null; m.pose = {}; } hide(); const two = who.length > 1;
    if (calm.matches) { who.forEach((m, i) => mixed(m, two && who[1 - i])); sfx("evolved"); say(two ? `${who[0].name} and ${who[1].name} swapped colors and moves!` : `${who[0].name} came out!`); if (!two) display(who[0]); draw(); return; }
    say(two ? `${who[0].name} and ${who[1].name} are mixing...` : `WOOPER and ${who[0].with} are mixing...`);
    run = { who, two, n: 0, from: who.map((m) => [m.x, m.y - m.H * 0.5]), inks: two ? who.map((m) => m.ink) : [BLUE, who[0].ink], outs: who.map((m, i) => ({ m, at: T.out + i * NEXT })), once: {}, over: T.out + (who.length - 1) * NEXT }; deck(); sfx("toggle"); look(W / 2);
  }
  const once = (k, f) => { if (!run.once[k]) { run.once[k] = 1; f(); } };
  function mixed(m, by) { if (by) { recoat(m.def, swap(m.id, by.id)); m.lent = by.move; m.until = tick + MIXED; if (calm.matches) setTimeout(() => { if (on_()) { own(m); draw(); } }, 60000); } else { own(m); roll(m.def); } chips.dataset.kind = ""; deck(); }
  function own(m) { if (!m.lent) return; recoat(m.def); m.lent = m.until = null; chips.dataset.kind = ""; if (on_()) deck(); }
  function stepRun() {
    const R = run, n = ++R.n, [gx, gy] = M.gate;
    if (n === T.shrink[0]) sfx("evolving"); if (n >= T.fly[0]) once("fly", () => sfx("swoop")); if (n >= T.fill[0]) once("fill", () => sfx("fizz")); if (n >= T.flow[0]) once("flow", () => sfx("power")); if (n >= T.mix[0] + 3) once("mix", () => sfx("hum"));
    if (n > T.mix[0] && n < T.out) quake = (n - T.mix[0]) / (T.out - T.mix[0]) * 4;
    R.outs.forEach(({ m, at }, i) => {
      if (n === at) { mixed(m, R.two && R.who[1 - i]); quake = 7; sfx(shiny(m) ? "shiny" : "evolved"); const ink = R.two ? R.who[1 - i].ink : m.ink; fx.spray(34, (j, u, r) => ({ x: gx, y: gy, vx: cos(u * TAU) * (2 + r * 4), vy: sin(u * TAU) * (2 + r * 4), drag: 0.86, life: 16 + r * 8, ch: "*+.o"[j % 4], c: [R.inks[0], ink, WHITE][j % 3], size: 15 })); m.act = null; for (const o of list) if (!R.who.includes(o)) o.happy = 34; }
      if (n === at + 8) { m.act = { n: 0, of: MOVES[moveOf(m)][0] }; sfx(MOVES[moveOf(m)][1], 14); if (R.two) say(i ? `${m.name} came out with ${R.who[0].name}'s colors and ${moveOf(m)}!` : `${m.name} came out with ${R.who[1].name}'s colors and ${moveOf(m)}!`); else { say(`${m.name} came out!${shiny(m) ? " It's shiny!" : ""} WOOPER + ${m.with}.`); display(m); } }
      if (n === at + (R.two && !i ? NEXT - 2 : T.stay)) { m.act = null; m.x = m.px = gx; m.y = m.py = gy + m.H * 0.5; m.toss = { from: [m.x, m.y], to: m.home, n: 0, of: 13 + round(abs(m.home[0] - gx) / U * 4) }; }
    });
    if (n > R.over + T.stay) { run = null; deck(); }
  }

  /* ---------- The show ---------- */
  function perform() {
    if (show || calm.matches) return; if (run) return say("The machine's still busy. One moment!"); fun.quit(); food = []; turnTo("band", false); look(W / 2); const [sx, sy, sw] = P.stage, f = (a, b) => [sx + a * sw, sy + b * P.u];
    const marks = { gooper: f(-0.36, 6), goleper: f(-0.13, -14), krookoper: f(0.35, 6), wailper: [sx + sw * 0.11, P.foot], arcper: [W / 2, max(H * 0.3, her.arcper.H * 1.12)], roper: [W / 2 + min(V * 0.27, 350 * P.u), H * (V < 760 ? 0.4 : 0.52)] };
    say("The band is getting together!"); sfx("curtain");
    show = start(list, function* () {
      for (const m of list) { m.inst = 0; m.hit = 0; m.pose = {}; }
      yield* all([...list.map((m, i) => (function* () { yield* wait(8 + i * 3 + (m.id === "goleper" ? 16 : 0)); yield* go(m, ...marks[m.id], 2.6); m.dir = 1; while (S.stage < 0.98) yield; yield* wait(8, (n, k) => { m.inst = ease(k + 0.13); }); m.inst = 1; })()), wait(26, (n, k) => { S.show = k; if (n === 6) sfx("surf"); })]);
      say("Click any of them for a solo!"); let bars = -1;
      for (let n = 0; n < BARS * 8 * EIGHTH; n++) {
        const b = floor(n / (8 * EIGHTH)), e = floor(n / EIGHTH) % 8; S.show = 1;
        if (b !== bars) { bars = b; music(list.filter((m) => !muted.has(m.id)).flatMap((m) => sound(m.id, b))); }
        for (const m of list) {
          m.hit *= 0.72; const it = n % EIGHTH === 0 && !muted.has(m.id) && bar(m.id, b).find(([i]) => i === e); if (it) { m.hit = 1; m.beat++; if (random() < (m.solo > tick ? 1 : m.id === "arcper" || m.id === "wailper" ? 0.8 : 0.28)) note(m.x + (random() - 0.5) * m.wide * 0.6, m.y - m.H, m.ink); }
          const q = (n / (2 * EIGHTH)) * PI, off = muted.has(m.id), big = m.solo > tick ? 2.4 : 1; m.pose.up = off ? 0 : abs(sin(q + m.i)) * m.H * 0.05 * big + m.hit * m.H * 0.04; m.pose.rot = off ? 0 : 0.05 * big * sin(q / 2 + m.i); m.pose.work = off ? 0 : m.hit * 0.9; m.happy = m.solo > tick ? 20 : 0; if (m.id === "wailper") m.jet = off ? 0 : 0.26 * m.hit * big; if (m.solo > tick && n % 4 === 0) burst(m.x, m.y - m.H * 0.6, m.ink, 7);
        }
        S.beams = [["arcper", "#ffe98a"], ["krookoper", "#ff8a7a"], ["gooper", "#c99bff"], ["roper", "#8fd6fa"], ["goleper", "#8ffff0"]].map(([id, c]) => [her[id].x, FLOATS[id] ? her[id].y + 26 * P.u : her[id].y, c, muted.has(id) ? 0 : her[id].solo > tick ? 2 : her[id].hit]); yield;
      }
      S.fall = 1; sfx("caught"); her.wailper.jet = 0; say("What a show!"); yield* wait(34, (n) => { for (const m of list) { m.pose.up = abs(sin(n * 0.4 + m.i)) * m.H * 0.24; m.pose.work = 1; } if (n % 5 === 0) burst(W / 2 + V * (random() - 0.5) * 0.6, H * (0.2 + 0.25 * random()), some(["#ff8a7a", "#ffd45e", "#9fe88a", "#8fd6fa", "#c99bff"]), 16); });
      yield* wait(8, (n, k) => { for (const m of list) m.inst = 1 - k; S.show = 1 - k; });
    }, () => { show = null; for (const m of list) { m.inst = 0; m.jet = 0; m.solo = 0; m.hit = 0; m.happy = 0; } S.beams = []; nextShow = tick + 12 * 240; nextAct = tick + 90; deck(); });
    show.on = true; deck();
  }

  /* ---------- Every tick ---------- */
  function step() {
    tick++; for (const r of rings) r.n++; while (rings[0]?.n > 22) rings.shift();
    for (const m of list) { m.px = m.x; m.py = m.y; m.was = { ...m.pose }; }
    lever = cl(lever + (run && run.n < T.out ? 0.34 : -0.12)); quake *= 0.7; if (quake < 0.3) quake = 0;
    if (run) stepRun();
    for (const s of [...scenes]) if (scenes.has(s)) { hush = !s.who.some((m) => seen(m.x, m.wide)); if (s.steps.next().done) end(s); hush = false; }
    fun.step();
    for (const m of list) {
      m.n++; m.happy = max(0, m.happy - 1); if (m.born != null && ++m.born > 10) m.born = null; if (m.act && ++m.act.n >= m.act.of) m.act = null; if (m.until && tick > m.until && !run) { own(m); burst(m.x, m.y - m.H / 2, WHITE, 18); sfx("pop"); say(`${m.name} is back to its own colors.`, true); if (open === m) display(m); }
      if (m.toss) { const o = m.toss; if (++o.n >= o.of) { m.toss = null; [m.x, m.y] = [m.px, m.py] = o.to; land(m); m.away = tick + (o.stay || 0); } continue; }
      if (idle(m) && !atHome(m) && tick > (m.away || 0)) home(m);
      // (whoever's got nothing on leans to see what you're up to)
      const to = mouse && !m.busy && !m.held ? cl((mouse[0] - m.x) / (U * 0.3), -1, 1) * (1 - cl((hypot(mouse[0] - m.x, mouse[1] - m.y + m.H / 2) - m.H) / (U * 0.42))) : 0; m.look += (to - m.look) * 0.22;
    }
    for (const b of food) { b.n++; if (!b.rest) { b.vy += 2.1 * P.u; b.y += b.vy; if (b.y >= b.floor) { b.y = b.floor; if (b.vy > 9 * P.u && !b.pool) { b.vy *= -0.36; sfx("thump", 0, pan(b.x)); } else { b.rest = true; if (b.pool) { splash(b.x, b.y, 26); } } if (!b.asked) smell(b); } } else if (b.n % 60 === 59) smell(b); if (b.n > 500) b.gone = true; }
    food = food.filter((b) => !b.gone);
    if (!show && !run && !fun.playing() && tick > nextShow && !list.some((m) => m.held) && mode !== "feed") { const was = mode; perform(); if (show) { const s = show, d = s.done; s.done = () => { d(); if (mode === "band") turnTo(was, false); }; } }
    direct();
    // the room settles
    S.t = tick; for (const k of ["fall", "ring", "plates", "gear", "arch", "fridge"]) S[k] = S[k] < 0.03 ? 0 : S[k] * { fall: 0.975, ring: 0.955, plates: 0.965, gear: 0.965, arch: 0.97, fridge: 0.972 }[k]; S.tuning *= 0.84; S.goo *= 0.95; S.caps = S.caps.map((v) => (v < 0.03 ? 0 : v * 0.86)); S.gems = S.gems.map((v) => max(0, v - 0.05)); S.turn += 0.008 + S.gear * 0.42; S.bro = max(0, S.bro - 0.026); S.brolly = ease(cl(sin(S.bro * PI) * 1.4));
    const up = show || list.some((m) => !FLOATS[m.id] && !SWIMS[m.id] && !m.toss && abs(m.x - P.stage[0]) < P.stage[2] / 2 && S.stage > 0.5 && m.busy); S.stage = cl(S.stage + (up ? 0.045 : -0.05)); if (!show) S.show = max(0, S.show - 0.08); if (up && S.stage < 0.95 && tick % 3 === 0) ripple(P.stage[0] + (random() - 0.5) * P.stage[2], P.stage[1] + 60 * P.u, 0.7);
    if (open && !card.matches(":hover, :focus-within") && performance.now() - openAt > 15000) hide();
    // dust in the light, a drip off the roof, a spark off a crystal
    if (tick % 7 === 0) fx.add({ x: some([W / 2, W / 2, P.X(700), P.X(2490)]) + (random() - 0.5) * H * 0.2, y: H * random() * 0.5, vx: (random() - 0.5) * 0.3, vy: 0.35, sway: random() * 6, life: 44, ch: ".", c: "#f4ffdc", size: 9, a: 0.8 });
    if (tick % 61 === 0 && !show) { const x = lerp(P.reach + 40, W - P.reach - 40, random()), y = lerp((L.isle + 0.12) * H, P.foot, random()); fx.add({ x, y: y - H * 0.5, vy: 12, life: 40, floor: y, ch: "'", c: "#d8f6ff", size: 9, land: () => { ripple(x, y, 0.5); sfx("drip"); } }); }
    if (tick % 23 === 0) { const s = random() < 0.5 ? 0.08 * H : W - 0.08 * H; fx.add({ x: s + (random() - 0.5) * H * 0.12, y: H * (L.bank - 0.03 - random() * 0.13), life: 9, ch: "+", c: WHITE, size: 14 }); }
    lights();
  }
  function lights() { if (!pen) return; P.view = [cam - V * 0.35, cam + V * 1.35]; pen.clearRect(0, 0, W + 9, H + 9); live(pen, P, S); }

  /* ---------- And every frame ---------- */
  function body(m, t) {
    const o = m.toss, f = FLOATS[m.id], p = (k, d = 0) => lerp(m.was[k] ?? d, m.pose[k] ?? d, sub); let x = lerp(m.px, m.x, sub), y = lerp(m.py, m.y, sub), up = p("up"), rot = p("rot"), sx = p("sx", 1), sy = p("sy", 1); const walk = m.pose.walk == null ? null : m.pose.walk + sub * 0.9;
    const st = { t: m.n + sub, happy: cl(m.happy / 12), walk, work: p("work"), lean: p("lean") - m.look * 0.8 };
    if (o) { const k = cl((o.n + sub) / o.of); x = lerp(o.from[0], o.to[0], k); y = lerp(o.from[1], o.to[1], k); up = sin(k * PI) * min(H * 0.24, hypot(o.from[0] - o.to[0], o.from[1] - o.to[1]) * 0.22); rot = sin(k * PI) * 0.2 * sign(o.from[0] - o.to[0]); }
    if (m.held) { x = m.held.x + cam; y = m.held.y; rot = cl(m.vx * 0.012, -0.5, 0.5); up = 0; }
    else if (f) { up += sin(t * 0.09 + m.i) * f * H * (show ? 0.4 : 1); rot += sin(t * 0.05 + m.i) * 0.03 + m.look * 0.08; }
    else if (SWIMS[m.id] && !o) { up += sin(t * 0.1) * m.H * 0.03; rot += sin(t * 0.07) * 0.05 + m.look * 0.05; }
    else if (walk != null) up += abs(sin(walk)) * m.H * 0.06;
    const breath = sin(t * 0.13 + m.i) * 0.012; sy += breath; sx -= breath;
    if (m.act) { const k = (m.act.n + sub) / m.act.of, w = sin(cl(k) * PI), mv = moveOf(m); st.work = w; if (mv === "MEGA PUNCH") { const d = x < W / 2 ? 1 : -1, z = seg(k, 0.36, 0.5) * (1 - seg(k, 0.6, 0.95)); x += d * m.H * (0.3 * z - 0.08 * seg(k, 0, 0.3) * (1 - z)); rot += d * 0.22 * z; } else if (mv === "WATER SPOUT") { sy -= 0.1 * seg(k, 0, 0.12) * (1 - seg(k, 0.12, 0.3)); sx += 0.06 * w; } else if (mv === "DISCHARGE") x += sin(t * 5) * m.H * 0.015 * w; else up += abs(sin(k * PI * 3)) * m.H * 0.06; }
    else if (m.happy > 14 && !m.held && !m.pose.up) up += abs(sin((m.happy - sub) * 0.45)) * m.H * 0.1;
    return { x, y, up, rot, sx, sy, st, flip: m.dir === -1 && !m.held };
  }
  function shown(m, Q, k = 1, glow = 0) {
    const s = m.s * k, { x, y, up, rot } = Q; if (k < 0.04) return; m.box = [x - m.def.w * s / 2 - cam, y - up - m.H * k, m.def.w * s, m.H * k]; if (!seen(x, m.H)) return;
    // a shadow on whatever's under it, or the water it's sitting in
    const g = A.brush, dry = onStone(x, y), wet = (SWIMS[m.id] || (inPool(x, y) && !dry)) && !m.held && !m.toss && up < m.H * 0.12, w = m.wide * 0.34 * k, fly = m.pose.fly;
    if (!FLOATS[m.id] && !run?.who.includes(m) && !fly) { g.fillStyle = "rgba(8, 14, 38, 0.45)"; g.beginPath(); g.ellipse(x, y, w * 1.15, w * 0.22, 0, 0, TAU); g.fill(); A.reached(x - w * 1.3, y - w * 0.3, x + w * 1.3, y + w * 0.3); }
    A.actor(m.def, x - m.def.w * s / 2, y - up - m.H * k, s, Q.st, { rot, sx: Q.sx, sy: Q.sy, flip: Q.flip, glow, mid: rot !== 0 && (m.held || FLOATS[m.id] || m.pose.mid) });
    if (wet && !fly) { const a0 = tick * 0.12, rx = w * 1.3; for (const [d, c, a] of [[0, "#e8fffa", 3], [rx * 0.12, "#8fdcd8", 2]]) { g.strokeStyle = c; g.lineWidth = a; g.beginPath(); g.ellipse(x, y - m.H * 0.05 + d, rx + d + sin(a0) * 2, rx * 0.2 + d * 0.2, 0, 0.25, PI - 0.25); g.stroke(); } A.reached(x - rx * 1.3, y - rx * 0.3, x + rx * 1.3, y + rx * 0.5); }
    m.extra?.(g);
    if (m.inst > 0.02 && GEAR[m.id]) { const h = m.H; GEAR[m.id](g, x, FLOATS[m.id] ? y - up : y, h, m.inst, m.hit, m.beat); A.reached(x - h, y - up - h, x + h, y + h * 0.35); }
  }
  function draw() {
    if (!W || !list[0].def.base) return; if (calm.matches) lights();
    const t = tick + sub, g = A.brush; A.pan = floor(cam / A.cw) * A.cw; A.clear(); canvas.style.transform = `translate3d(${A.pan - cam}px,0,0)`;
    // light sliding over the pool
    if (S.stage < 0.3) { g.lineCap = "butt"; for (let i = 0; i < 26; i++) { const v = lerp(L.isle + 0.11, P.foot / H, (i * 0.618) % 1), x = W * 0.5 + sin(i * 7.3) * W * 0.26 + sin(t * 0.03 + i) * 16, w = (14 + 26 * abs(sin(i * 3.1))) * abs(sin(t * 0.045 + i * 1.7)) * max(0.6, P.u); if (!inPool(x, v * H) || x - w < P.reach || x + w > W - P.reach || onStone(x, v * H)) continue; g.fillStyle = i % 3 ? "#7fd8d4" : "#d8fff6"; g.fillRect(x - w / 2, v * H, w, 3); A.reached(x - w, v * H - 2, x + w, v * H + 4); } }
    for (const r of rings) { const k = (r.n + sub) / 22; for (const d of [0, 0.3]) if (k > d) { const R = (k - d) * 74 * r.k * max(0.6, P.u) + 4; g.strokeStyle = "#c8fff4"; g.globalAlpha = max(0, 1 - k); g.lineWidth = 3; g.beginPath(); g.ellipse(r.x, r.y, R, R * 0.28, 0, 0, TAU); g.stroke(); g.globalAlpha = 1; A.reached(r.x - R - 4, r.y - R * 0.3 - 4, r.x + R + 4, r.y + R * 0.3 + 4); } }
    const R = run, n = R ? R.n + sub : -1, F = { t, ink0: R ? R.inks[0] : picks[1] ? picks[0].ink : BLUE, ink: R ? R.inks[1] : (picks[1] || picks[0] || list[0]).ink, a: 0, b: 0, flow: 0, mix: 0, lever: ease(lever) }; if (!R && S.wake) { F.a = F.b = S.wake; F.flow = S.wake; F.mix = S.wake; }
    if (R) { const full = seg(n, ...T.fill) * (1 - 0.85 * seg(n, T.flow[0] + 3, T.mix[1] - 4)); F.a = F.b = n > T.out + 4 ? 0 : full; F.flow = n < R.over + 6 ? cl((n - T.flow[0]) / (T.flow[1] - T.flow[0])) : 0; F.mix = n < T.out ? seg(n, ...T.mix) : R.two && n < R.over ? 0.35 + 0.65 * seg(n, R.over - 10, R.over) : 1 - seg(n, R.over, R.over + 14); }
    const shake = quake ? [sin(t * 7) * quake, cos(t * 9) * quake * 0.6] : [0, 0];
    const layers = [{ y: (L.isle + 0.01) * H, go: () => { A.actor(MACHINE, M.x + shake[0], M.y + shake[1], M.s, F); } }], inside = (m) => R && R.who.includes(m) && !m.toss; layers.push(...fun.layers(g));
    for (const m of list) { if (inside(m)) continue; if (m.pose.hide) { m.box = null; continue; } const Q = body(m, t); layers.push({ y: m.z ?? (FLOATS[m.id] ? (m.busy ? 1e5 : 0) : m.held ? 1e6 : Q.y), go: () => (m.born == null ? shown(m, Q) : shown(m, Q, seg(m.born + sub, 0, 5) * (1 + 0.14 * sin(cl((m.born + sub) / 9) * PI)), 1 - seg(m.born + sub, 3, 9))) }); if (m.jet > 0.02) layers.push({ y: (m.z ?? Q.y) + 0.5, go: () => MOVES["WATER SPOUT"][2](fx, { x: Q.x, y: Q.y - Q.up - m.H / 2, h: m.H * m.jet * 0.88 + m.H * 0.12, W }, 0.5, t) }); }
    layers.sort((a, b) => a.y - b.y); for (const l of layers) l.go();
    for (const b of food) fx.prop("berry", b.x, b.y - 12 * max(0.7, P.u) + (b.rest && b.pool ? sin(t * 0.3) * 3 : 0), 27 * max(0.75, P.u), b.kind.c, { c2: "#57b07c", rot: b.rest ? 0 : b.n * 0.3 });
    for (const m of list) { m.bolt?.(); if (m.act && !inside(m)) { const Q = body(m, t); MOVES[moveOf(m)][2](fx, { x: Q.x, y: Q.y - Q.up - m.H / 2, h: m.H, W }, (m.act.n + sub) / m.act.of, t); } }
    // (ARCPER's voice goes out in rings, and round whoever it's wishing well)
    const a = her.arcper; if (a.inst > 0.5 && a.hit > 0.15) fx.oval(a.x, a.y - a.H * 0.55, a.wide * (0.5 + 0.35 * (1 - a.hit)), a.H * (0.6 + 0.35 * (1 - a.hit)), 0, TAU, "#ffe98a", 6, a.hit);
    if (a.busy?.steps && a.busy.who.length === 2 && a.busy.who[0] === a && a.pose.work > 0.05 && a.busy.who[1] !== her.roper) { const b = a.busy.who[1], w = a.pose.work; for (let i = 0; i < 6; i++) { const q = t * 0.16 + (i / 6) * TAU; fx.prop("star", b.x + cos(q) * b.wide * 0.62, b.y - b.H * 0.5 + sin(q) * b.H * 0.3, 20 * w * max(0.7, P.u), ["#ff8a7a", "#ffd45e", "#9fe88a", "#8fd6fa", "#c99bff", "#ff9ab8"][i], { c2: WHITE, rot: q }); } }
    if (R) fusing(R, n, t);
    fx.draw(A); A.sample(); A.render(); controls.sync();
  }
  function fusing(R, n, t) {
    const [gx, gy] = M.gate; for (const m of R.who) if (!m.toss) m.box = null;
    if (n < T.shrink[1]) R.who.forEach((m, i) => { const k = seg(n, ...T.shrink), Q = body(m, t); shown(m, Q, 1 - k * 0.94, cl(n / 4)); m.box = null; fx.prop("glow", ...R.from[i], m.H * (0.4 + k * 0.5), WHITE, { a: k * 0.8, rot: t * 0.1, back: true }); });
    // two lights, off to a tank each
    if (n >= T.shrink[1] - 1 && n < T.fill[1]) [0, 1].forEach((i) => { const c = R.inks[i], to = M.tanks[i], s = i ? 1 : -1, [x0, y0] = R.from[R.two ? i : 0], k = seg(n, ...T.fly), at = (v) => [lerp(x0, to[0], v) + s * sin(v * PI) * H * 0.08, lerp(y0, to[1], v) - sin(v * PI) * H * 0.16]; if (k >= 1) return; const [x, y] = at(k); fx.path(at, max(0, k - 0.22), k, c, 9, { a: 0.7 }); fx.prop("orb", x, y, U * 0.055, c, { c2: WHITE, rot: t * 0.3 }); });
    if (n > T.mix[0] && n < R.over + 3) { const k = seg(n, ...T.mix); for (let i = 0; i < 3; i++) { const v = (t * 0.07 + i / 3) % 1, r = M.s * 260 * (1 - v) + 20; fx.ring(gx, gy, r, r, 9, "+.", R.inks[i % 2], 13, t * 0.1 + i, v * k); } }
    for (const { m, at } of R.outs) {
      if (m.toss || n < at || n > at + T.stay) continue; const k0 = (n - at) / 9; if (k0 < 1) fx.prop("glow", gx, gy, U * (0.3 + 0.6 * k0), WHITE, { a: 1 - k0, rot: t * 0.05 });
      const k = seg(n, at, at + 7), over = 1 + 0.12 * sin(cl((n - at) / 12) * PI), Q = body(m, t); Q.x = gx; Q.y = gy + m.H * 0.5 * k * over; Q.up = sin(t * 0.12) * 5; Q.rot = 0; Q.flip = false; shown(m, Q, k * over, 1 - seg(n, at + 3, at + 9)); if (m.act) MOVES[moveOf(m)][2](fx, { x: gx, y: gy, h: m.H, W }, (m.act.n + sub) / m.act.of, t); if (shiny(m) && n < at + 26) fx.ring(gx, gy, m.wide * 0.55, m.H * 0.6, 7, "*+", "#fff1a8", 15, t * 0.12, 0.9);
    }
  }

  /* ---------- Picking them up: they drop to the ground under them, or in the pool, and make their own way home ---------- */
  const cave = {
    visitors: () => list, name: (m) => m.name, lv: (m) => m.lv, shiny,
    greet(m) { sfx("cry", m.id); if (show) { m.solo = tick + 48; say(`${m.name} takes a solo!`); return; } if (mode === "feed" && berry) return drop(berry, m.x, m.y); act(m); display(m); draw(); },
    pickup(m) { if (run?.who.includes(m) || m.toss || show) return false; free(m); m.pose = {}; m.held = { x: m.x - cam, y: m.y, at: V / 2 }; m.vx = 0; m.act = null; m.happy = 30; sfx("pop"); return true; },
    moveHeld(m, x, y, vx = 0) { m.held = { x: cl(x, m.wide * 0.3, V - m.wide * 0.3), y: cl(y, m.H, H), at: x }; m.vx = vx; },
    release(m, cancelled) {
      if (!m.held) return; const h = { x: m.held.x + cam, y: m.held.y }; m.held = null; m.x = m.px = h.x; m.y = m.py = h.y; if (calm.matches || cancelled) { [m.x, m.y] = [m.px, m.py] = m.home; return; }
      // (onto the TV, the goo or a mushroom: straight in)
      const near = (id, x, y, r) => { const [a, b] = spot(id, x, y); return hypot(a - h.x, b - (h.y - m.H * 0.4)) < r * P.u; };
      if (m.id === "roper" && near("roper", -108, -50, 80)) return void start([m], SOLO.roper); if (m.id === "gooper" && near("gooper", -100, -40, 80)) return void start([m], SOLO.gooper);
      if (FLOATS[m.id]) { m.away = tick + 60; return; }
      const high = aloft(h.x, h.y), pool = !high && zone(h.x) === 1, dry = pool && !SWIMS[m.id] && P.stones.find((s) => s[2] === "isle" && abs(s[0] - h.x) < 100 * P.u && h.y < s[1] + 20 * P.u), y = high ? planks(P, h.x) : dry ? dry[1] + 9 * P.u : cl(h.y, (pool ? L.isle + 0.12 : L.bank + 0.05) * H, P.foot), x = pool ? h.x : h.x; m.toss = { from: [h.x, h.y], to: [x, y], n: 0, of: max(2, round(Math.sqrt(max(0, y - h.y) / H) * 13)), stay: pool && !SWIMS[m.id] ? 8 : 60 };
    },
  };
  const controls = meadowControls(canvas, cave, A, draw);

  const at = (e) => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left + cam, e.clientY - r.top]; }, onMachine = (x, y) => M && x > M.x && x < M.x + M.w && y > M.y && y < M.y + M.h;
  const feeding = () => mode === "feed" && berry && !show;
  // Dragging the room along, the wheel, the arrow keys, and the little map of it
  let dragged = false; const people = (e) => e.target.closest?.(".vale__visitors, .cave__game");
  stage.addEventListener("pointerdown", (e) => { dragged = false; if (e.button || !e.isPrimary || people(e)) return; pull0 = { id: e.pointerId, x: e.clientX, cam, v: 0, at: performance.now(), px: e.clientX }; goal = cam; });
  stage.addEventListener("pointermove", (e) => {
    const d = pull0; if (!d || d.id !== e.pointerId) return; if (!dragged) { if (abs(e.clientX - d.x) < 7) return; dragged = true; stage.setPointerCapture(d.id); stage.classList.add("is-sliding"); }
    const now = performance.now(), dt = max(1, now - d.at); d.v += ((d.px - e.clientX) / dt - d.v) * 0.4; d.px = e.clientX; d.at = now; cam = goal = cl(d.cam + d.x - e.clientX, 0, W - V); slid = 3; aim(); if (calm.matches) draw();
  });
  for (const k of ["pointerup", "pointercancel"]) stage.addEventListener(k, (e) => { const d = pull0; if (!d || d.id !== e.pointerId) return; pull0 = null; stage.classList.remove("is-sliding"); if (dragged && !calm.matches && performance.now() - d.at < 90) goal = cl(cam + d.v * 260, 0, W - V); });
  stage.addEventListener("click", (e) => { if (dragged) { e.stopPropagation(); e.preventDefault(); dragged = false; } }, true);
  stage.addEventListener("wheel", (e) => { if (people(e) && fun.playing()) return; e.preventDefault(); goal = cl(goal + (abs(e.deltaX) > abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode ? 30 : 1.3), 0, W - V); if (calm.matches) look(goal + V / 2); }, { passive: false });
  box.addEventListener("keydown", (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d || e.target === map || list.some((m) => m.held) || fun.playing()) return; e.preventDefault(); look(goal + V / 2 + d * V * 0.3); }, true);
  map.addEventListener("input", () => { tour?.stop(); if (tour) return; look(map.value / 1000 * (W - V) + V / 2); if (!calm.matches) { cam = goal; aim(); slid = 3; } });
  stage.addEventListener("focusin", (e) => { if (!e.target.matches(":focus-visible")) return; const r = e.target.getBoundingClientRect(); find(r.left + r.width / 2 + cam, r.width / 2 + 20); });
  stage.addEventListener("pointermove", (e) => { mouse = e.pointerType === "mouse" ? at(e) : null; }); stage.addEventListener("pointerleave", () => { mouse = null; });
  canvas.addEventListener("pointermove", (e) => { const [x, y] = at(e); canvas.style.cursor = feeding() || onMachine(x, y) || inPool(x, y) || over(x, y) ? "pointer" : ""; });
  canvas.addEventListener("click", (e) => {
    const [x, y] = at(e); hide(); if (feeding()) return drop(berry, x, y); if (onMachine(x, y)) { if (mode !== "fuse") turnTo("fuse", false); return fuse(); }
    if (inPool(x, y)) { ripple(x, y); splash(x, y, 40); } if (calm.matches) return draw(); if (y > L.shore * H || !zone(x) || zone(x) === 2 || y < H * 0.5) { const m = call(x, y); if (m) say(`${m.name} is coming to see what you've found.`, true); }
  });
  layer.addEventListener("click", (e) => { const b = e.target.closest("[data-spot]"); if (!b) return; if (feeding() && e.detail && !b.dataset.spot.startsWith("pot")) return drop(berry, ...at(e)); poke(b.dataset.spot); });
  dock.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.mode) { sfx("toggle"); turnTo(b.dataset.mode); }
    else if (b.dataset.id) { sfx("select"); if (mode === "fuse") { if (!run) { choose(her[b.dataset.id]); if (picks.includes(her[b.dataset.id])) find(her[b.dataset.id].x, 60 * P.u); } } else if (mode === "feed") { berry = BERRIES.find((k) => k.id === b.dataset.id); deck(); say(`${berry.name} Berry. Click where it should land.`); } else { muted.has(b.dataset.id) ? muted.delete(b.dataset.id) : muted.add(b.dataset.id); deck(); say(`${PARTS[b.dataset.id]} ${muted.has(b.dataset.id) ? "off" : "on"}.`); } if (calm.matches) draw(); }
    else if (b === pull) { if (mode === "fuse") fuse(); else if (mode === "feed") { drop(berry, cam + V * (0.2 + 0.6 * random()), null); } else if (show) { sfx("back"); end(show, true); say("The band is taking a break."); } else perform(); }
  });
  q("[data-cave-out]").onclick = shut;

  let sawn = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    // (nearly everything in here is somebody, so it's only drawn as often as what's going on needs)
    const dt = min(60, now - (sawn || now)); sawn = now; if (tour) { slid = 3; if (!tour.step(dt)) tour = null; } else slide_(dt);
    if (now - last < (list.some((m) => m.held || m.toss) ? 14 : slid ? 24 : run || scenes.size || food.length || list.some((m) => m.act) ? 31 : 46)) return;
    acc += now - (last || now); if (acc > 400) acc = TICK; const due = now - last; last = now;
    while (acc >= TICK) { step(); acc -= TICK; }
    sub = acc / TICK; fx.advance(due / TICK); draw(); sides();
  }
  // Meeting the six: each keeps out of sight until it's reached, then comes out in a flash and does its move
  function introduce() {
    if (tour || run || show || calm.matches) return; hide(); fun.quit(); for (const s of [...scenes]) end(s, true); picks = []; deck(); let cut = false, over = false;
    for (const m of list) {
      if (m.held || m.toss) { m.held = m.toss = null; } m.met = false; m.act = null; [m.x, m.y] = [m.px, m.py] = m.home;
      start([m], function* () { m.pose = { hide: true }; while (!m.met && !cut) yield; m.pose = {}; m.born = 0; if (cut) return; m.dir = 1; sfx("cry", m.id, pan(m.x)); burst(m.x, m.y - m.H / 2, m.ink, 44); if (SWIMS[m.id]) splash(m.x, m.y, 40); yield* wait(6); m.act = { n: 0, of: MOVES[moveOf(m)][0] }; m.happy = 30; while (!over && !cut) yield; });
    }
    tour = meet({ box, stage, back: q(".cave__back"), list, say, shiny, face, gate: M.gate, wake: (v) => { if (v && !S.wake) { sfx("power"); } S.wake = v; if (v) quake = max(quake, 2.4 * v); }, blast: () => { quake = 9; sfx("thunder"); burst(...M.gate, "#8fe8ff", 50); }, whoosh: (m, d) => sfx("swoop", 0, d), to: (x) => { cam = goal = x; aim(); }, cut: () => { cut = true; }, done: () => { over = true; nextAct = tick + 30; nextShow = max(nextShow, tick + 12 * 120); say(HERE); }, get cam() { return cam; }, get V() { return V; }, get W() { return W; }, get H() { return H; } });
  }
  // On the pond tour (js/ride.js) it's one look along the whole room, and each does its move as it comes into view
  function stroll() {
    let n = 0; const met = new Set(), ends = () => W - V, from = cam = goal = 0; aim(); nextAct = nextShow = tick + 400;
    tour = {
      step(dt) {
        n += dt; const u = min(1, max(0, (n - 300) / 4300)), e = u * u * (3 - 2 * u); cam = goal = from + (ends() - from) * e; aim();
        for (const m of list) if (!met.has(m) && n > 350 && m.x > cam + V * 0.08 && m.x < cam + V * (V < 700 ? 0.7 : 0.62)) { met.add(m); if (!m.act && !m.held && !m.toss && !m.busy) { m.act = { n: 0, of: MOVES[moveOf(m)][0] }; m.happy = 30; sfx("cry", m.id, pan(m.x)); } }
        return u < 1;
      }, stop() { n = 1e6; },
    };
  }
  { const b = q(".cave__again"); if (b) b.onclick = introduce; }
  const onSize = () => { tour?.stop(); layout(); draw(); }, onSight = () => { cancelAnimationFrame(raf); last = 0; if (!document.hidden && !calm.matches && on === box) raf = requestAnimationFrame(frame); };
  function shut() {
    if (on !== box || box.classList.contains("is-out")) return;
    const bye = () => { cancelAnimationFrame(raf); removeEventListener("resize", onSize); document.removeEventListener("visibilitychange", onSight); for (const m of list) own(m); box.close(); box.remove(); on = null; waterDepth(deep); document.dispatchEvent(new Event("cave")); back?.focus({ preventScroll: true }); fun.quit(); };
    sfx("back"); if (calm.matches) return bye(); box.classList.remove("is-in"); box.classList.add("is-out"); setTimeout(bye, 380);
  }
  box.addEventListener("cancel", (e) => { e.preventDefault(); if (tour) tour.stop(); else if (fun.playing()) fun.quit(); else if (open) hide(); else shut(); });
  addEventListener("resize", onSize); document.addEventListener("visibilitychange", onSight);
  fun = extras({ S, her, list, fx, A, berries: BERRIES, box, canvas, calm, go, hop, wait, all, start, idle, sfx, say, burst, hearts, splash, ripple, note, pan, face, look, seen, zone, atHome, prop, draw: () => draw(), hide, drop: (...a) => drop(...a), hold: (m) => { crossing = m; }, feeding: () => feeding() && berry, busy: () => !!(run || show), get P() { return P; }, get U() { return U; }, get tick() { return tick; }, get W() { return W; }, get V() { return V; }, get H() { return H; }, get layer() { return layer; } });
  deck(); layout(); await loadCast(list.map((m) => m.def).filter((d) => !d.base)); if (on !== box) return;
  for (const m of list) { recoat(m.def); roll(m.def); }
  deck(); layout(); lights(); draw(); onSight(); box.dataset.ready = "";
  document.addEventListener("tour-stop", () => { if (on === box) { tour?.stop(); nextAct = tick + 30; } }, { once: true });
  document.addEventListener("tour-out", () => { if (on === box) shut(); }, { once: true });
  if (riding && !calm.matches) stroll(); else if (hello) introduce(); else if (first === "concert") perform(); else if (first) fuse(first);
  // (for the address: ?cave=roper goes straight to its fusing. For trying things out: play("lift", …))
  return { shut, fuse, perform, poke, look, S, list, her, get cam() { return cam; }, get W() { return W; }, get P() { return P; }, fun, route, aheadOne: step, ahead: (n) => { while (n--) { step(); fx.advance(1); } sub = 0; draw(); }, still: (n) => { nextAct = nextShow = tick + n; }, play: (a, b) => { const f = fun.acts[a] ? null : b ? PAIRS.find((p) => p[0] === a && p[1] === b)?.[2] : SOLO[a]; if (fun.acts[a]) return !!fun.acts[a](...(b || "").split("+").filter(Boolean).map((k) => her[k])); return f && !!start(b ? [her[a], her[b]] : [her[a]], f); }, drop: (k, x, y) => drop(BERRIES.find((b) => b.id === k), x, y), mix: (a, b) => { picks = [her[a], her[b]]; fuse(); }, state: () => ({ tick, run: run?.n, show: !!show, scenes: scenes.size, food: food.length }) };
}
