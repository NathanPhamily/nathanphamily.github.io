// The hatchery: every finished project hatched a baby Pokémon that sits beside its entry.
// Hovering the entry makes it hop up, wave and say something about it; clicking it opens
// the project's Pokédex entry. A new project's baby is still an egg the first time someone
// visits: it wobbles now and then, and clicking it makes it crack and hatch.
import { PICHU, TOGEPI, AZURILL, CLEFFA, loadCast } from "./cast.js";
import { createGrid } from "./ascii.js";
import { sfx } from "./sound.js";

const KINDS = { pichu: PICHU, togepi: TOGEPI, azurill: AZURILL, cleffa: CLEFFA };
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const TICK_MS = 1000 / 12;
const HOP = [0, -5, -8, -9, -9, -8, -5, 0];
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

// Which babies this visitor has already seen hatch (kept apart from the pond's save)
const hatched = (() => { try { return JSON.parse(localStorage.getItem("hatched")) || []; } catch { return []; } })();
// (?eggs in the address shows every baby back in its egg, without touching that save)
const eggsAgain = new URLSearchParams(location.search).has("eggs");
function remember(id) {
  if (eggsAgain) return;
  if (!hatched.includes(id)) hatched.push(id);
  try { localStorage.setItem("hatched", JSON.stringify(hatched)); } catch { /* storage blocked */ }
}
// The egg, on the same grid as the hatchery egg ("o" and "." mark its spots)
const EGG = [
  "      .-\"\"\"\"\"-.      ",
  "    .'  .      '.    ",
  "   /      o   .  \\   ",
  "  /  .            \\  ",
  " |       .    o    | ",
  " |   o             | ",
  " |        .    .   | ",
  " |  .    o         | ",
  "  \\           .   /  ",
  "   \\   .  o      /   ",
  "    '.         .'    ",
  "      '-.___.-'      ",
];
const CRACK = " |/\\/\\/\\/\\/\\/\\/\\/\\/| ";
const MID = 6; // (the row it cracks along)
const HATCH_AT = 46;

const babies = [...document.querySelectorAll("[data-hatchling]")].flatMap((el) => {
  const def = KINDS[el.dataset.hatchling];
  if (!def) return [];
  const canvas = el.querySelector("canvas");
  const say = el.querySelector(".hatchling__say");
  return [{
    el, def, say, line: say.textContent.trim(), row: el.closest(".project"),
    G: createGrid(canvas, ["text", "mud", "grass", "line", "cream", "leaf"], { fontSize: (w) => (w < 140 ? 4.5 : 5) }),
    face: -1, hop: 0, blink: 0, perk: 0, wait: rnd(30, 90), shown: 0, talking: false, bits: [],
    egg: el.closest(".project").id && (eggsAgain || !hatched.includes(el.closest(".project").id)) && !reduceMotion.matches ? { t: -1 } : null,
  }];
});
babies.forEach((b) => { b.say.textContent = ""; });

let tick = 0, rafId = 0, last = 0, acc = 0;

/* ---------- Perking up when someone looks its way ---------- */
function perk(b) {
  if (b.egg) return;
  if (!b.talking) { b.hop = 1; b.perk = 14; }
  b.talking = true;
  b.el.classList.add("is-talking");
  // Turning toward its speech bubble (on its left, or its right on a phone)
  if (reduceMotion.matches) { b.shown = b.line.length; b.say.textContent = b.line; draw(b); }
}
function settle(b) {
  b.talking = false;
  b.el.classList.remove("is-talking");
  if (reduceMotion.matches) { b.shown = 0; b.say.textContent = ""; draw(b); }
}

for (const b of babies) {
  b.row.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { b.hover = true; perk(b); } });
  b.el.addEventListener("pointerenter", () => { if (b.egg && b.egg.t < 0) b.egg.idle = 7; });
  b.row.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { b.hover = false; if (!b.row.classList.contains("is-open")) settle(b); } });
  b.el.addEventListener("click", () => {
    // (an egg hatches when it's clicked; only that one)
    if (b.egg) { if (b.egg.t < 0) b.egg.t = 0; return; }
    toggleEntry(b.row);
  });
}

/* ---------- Opening a project's Pokédex entry (its button, or clicking its baby) ---------- */
function toggleEntry(row, open = !row.classList.contains("is-open"), quiet = false) {
  const btn = row.querySelector(".project__open"), dex = row.querySelector(".dex");
  if (!btn || !dex) return;
  row.classList.toggle("is-open", open);
  btn.setAttribute("aria-expanded", String(open));
  btn.querySelector("span").textContent = open ? "Close entry" : "Open entry";
  dex.inert = !open;
  const b = babies.find((x) => x.row === row);
  if (b) open ? perk(b) : settle(b);
  // (so the entry can be linked to)
  if (!quiet) history.replaceState(null, "", open ? "#" + row.id : location.pathname + location.search);
}
for (const row of document.querySelectorAll(".project")) {
  const btn = row.querySelector(".project__open");
  if (btn) btn.addEventListener("click", () => toggleEntry(row));
}
// Arriving at #its-id opens that entry
function openFromHash() {
  const row = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (row && row.classList.contains("project")) toggleEntry(row, true, true);
}
openFromHash();
window.addEventListener("hashchange", openFromHash);

/* ---------- Hatching ---------- */
// Wobbling, cracking, then the shell bursts and the baby pops out
function stepEgg(b) {
  const e = b.egg;
  // Waiting to be clicked, it wobbles a little now and then
  if (e.t < 0) {
    e.idle = (e.idle ?? rnd(10, 60)) - 1;
    e.dx = e.idle < 8 && e.idle >= 0 ? [0, 1, 0, -1][Math.floor(e.idle / 2) % 4] : 0;
    if (e.idle < 0) e.idle = rnd(40, 110);
    return;
  }
  const t = ++e.t;
  e.dx = (t < 12 || (t > 20 && t < 30) || t > 36) ? [0, 1, 0, -1][Math.floor(t / 2) % 4] : 0;
  if (t === HATCH_AT) {
    const { G } = b, cx = Math.round(G.cols * 0.44), cy = Math.floor(G.H / G.ch) - 2 - MID;
    for (let i = 0; i < 12; i++) {
      const a = Math.PI * (1.05 + Math.random() * 0.9);
      b.bits.push({ x: cx + (Math.random() - 0.5) * 8, y: cy, vx: Math.cos(a) * (0.6 + Math.random()), vy: Math.sin(a) * (0.7 + Math.random() * 0.6), c: i < 6 ? "*+."[i % 3] : "^'/\\"[i % 4], age: 0, life: 10 + rnd(0, 6), ink: i < 6 ? "text" : "line" });
    }
    b.egg = null; b.hop = 1; b.perk = 14;
    remember(b.row.id);
    // Saying so in its bubble for a little while
    const name = b.el.dataset.hatchling.toUpperCase();
    sfx("hatch");
    b.saved = b.line; b.line = `Oh? ${name} hatched!`; b.shown = 0; b.talking = true; b.el.classList.add("is-talking");
    b.hatchSay = 44;
  }
}

/* ---------- Each tick ---------- */
function step(b) {
  if (b.egg) stepEgg(b);
  for (const p of b.bits) { p.age++; p.x += p.vx; p.y += p.vy; p.vy += 0.18; }
  b.bits = b.bits.filter((p) => p.age < p.life);
  if (b.hatchSay > 0 && --b.hatchSay === 0) {
    b.line = b.saved; b.shown = 0;
    if (!b.hover && !b.row.classList.contains("is-open")) settle(b);
  }
  if (b.blink > 0) b.blink--; else if (Math.random() < 0.015) b.blink = 2;
  if (b.hop) b.hop = (b.hop + 1) % HOP.length;
  if (b.perk > 0) b.perk--;
  // Typing its line out like the game's text box, two letters a tick
  if (b.talking && b.shown < b.line.length) b.shown = Math.min(b.line.length, b.shown + 2);
  if (!b.talking && b.shown > 0) b.shown = 0;
  b.say.textContent = b.line.slice(0, b.shown);
  // Left alone, it looks around and hops now and then
  if (!b.talking && !b.egg && --b.wait <= 0) {
    const r = Math.random();
    if (r < 0.45) b.face = -b.face;
    else if (r < 0.75) b.hop = 1;
    b.wait = rnd(40, 130);
  }
}

function draw(b) {
  const { G, def } = b;
  G.clear();
  const k = G.H / 130;
  // A patch of ground (on the last whole rows), and the shell it hatched from
  const gr = Math.floor(G.H / G.ch) - 2;
  const ground = gr * G.ch + G.ch * 0.55;
  const c0 = Math.round(G.cols * 0.12), c1 = Math.round(G.cols * 0.88);
  for (let x = c0; x <= c1; x++) {
    const h = (x * 37 + 11) % 13;
    G.put(x, gr + 1, h < 3 ? "," : h < 5 ? "." : "_", G.INK.mud);
    if (h === 7 || h === 11) G.put(x, gr, "\\|/"[x % 3], G.INK.grass);
  }
  const sx = Math.round(G.cols * 0.72);
  if (!b.egg) { G.text(sx, gr - 1, "/\\/\\", G.INK.line); G.text(sx - 1, gr, "(____)", G.INK.line); }

  if (b.egg) {
    // Still in its egg
    const e = b.egg, ex = Math.round(G.cols * 0.44 - EGG[0].length / 2) + (e.dx || 0), ey = gr - EGG.length + 1;
    EGG.forEach((r, i) => {
      if (e.t > 30 && i === MID) { const n = e.t > 38 ? CRACK.length : 11; G.text(ex, ey + i, CRACK.slice(0, n) + r.slice(n), G.INK.cream); return; }
      // Outline in cream, spots in green, the inside filled in faintly
      const a = r.search(/\S/), z = r.length - 1 - [...r].reverse().join("").search(/\S/);
      for (let j = a; j <= z; j++) {
        const spot = r[j] === "o" || (r[j] === "." && i > 0 && i < EGG.length - 2);
        if (spot) G.put(ex + j, ey + i, "@", G.INK.leaf);
        else if (r[j] !== " ") G.put(ex + j, ey + i, r[j], G.INK.cream);
        else if (i > 0 && i < EGG.length - 1) G.put(ex + j, ey + i, ":", G.INK.line);
      }
    });
    G.sample(); G.render();
    return;
  }
  const s = (G.H * 0.74) / def.h;
  const w = def.w * s, h = def.h * s;
  const x = (G.W - w) / 2 - G.W * 0.06;
  const breathe = Math.sin(tick * 0.15) * 0.015;
  const st = { t: tick, blink: b.blink > 0, startle: b.perk > 8, wave: b.talking && b.perk <= 8 };
  const rot = st.wave && !def.wave ? Math.sin(tick * 0.5) * 0.14 : 0; // Cleffa waves by rocking
  G.actor(def, x, ground - h + HOP[b.hop] * k, s, st, { flip: b.face > 0, rot, sy: 1 + breathe, sx: 1 - breathe * 0.5 });
  G.sample();
  for (const p of b.bits) G.put(Math.round(p.x), Math.round(p.y), p.c, G.INK[p.ink]);
  G.render();
}

function loop(now) {
  rafId = requestAnimationFrame(loop);
  acc += now - last;
  last = now;
  if (acc > 500) acc = TICK_MS;
  let stepped = false;
  while (acc >= TICK_MS) { tick++; babies.forEach(step); acc -= TICK_MS; stepped = true; }
  if (stepped) babies.forEach(draw);
}
function start() {
  cancelAnimationFrame(rafId);
  if (reduceMotion.matches || document.hidden) return;
  last = performance.now();
  rafId = requestAnimationFrame(loop);
}

function layout() { for (const b of babies) { b.G.resize(); draw(b); } }
window.addEventListener("resize", layout);
document.addEventListener("themechange", () => { for (const b of babies) { b.G.readPalette(); draw(b); } });
document.addEventListener("visibilitychange", start);
reduceMotion.addEventListener("change", start);

if (babies.length) {
  Promise.all([document.fonts.load(`10px "JetBrains Mono"`).catch(() => {}), loadCast(babies.map((b) => b.def))]).then(() => {
    for (const b of babies) b.G.readPalette();
    layout();
    start();
  });
}
