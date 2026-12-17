import {nursery} from './nursery.js';
// The hatchery: every finished project hatched a baby Pokémon that sits beside its entry.
// Hovering the entry makes it hop up, wave and say something about it; clicking it opens
// the project's Pokédex entry. Every baby starts each visit in its egg (a reload brings the
// eggs back): it wobbles now and then, and clicking it (or opening its entry) makes it wobble,
// crack and pop out, landing on the grass. A hatched baby can be picked up and carried
// about the page; let go, it hops back to its spot.
import { PICHU, TOGEPI, AZURILL, CLEFFA, loadCast } from "./cast.js";
import { createGrid } from "./ascii.js";
import { sfx } from "./sound.js";

const KINDS = { pichu: PICHU, togepi: TOGEPI, azurill: AZURILL, cleffa: CLEFFA };
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const TICK_MS = 1000 / 12;
const HOP = [0, -5, -8, -9, -9, -8, -5, 0];
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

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
const CRACK_AT = 6, HATCH_AT = 13; // a quick wobble, the crack runs across, then it bursts
const LAND = 9; // ticks from popping out to landing

// In the Pokédex view (js/pokedex.js, which runs first) each baby sits in the list beside its
// project's name, and choosing the project there is what hatches it
const dexMode = !!document.querySelector(".projects.is-dex");
const babies = [...document.querySelectorAll("[data-hatchling]")].flatMap((el) => {
  const def = KINDS[el.dataset.hatchling];
  if (!def) return [];
  const canvas = el.querySelector("canvas");
  const say = el.querySelector(".hatchling__say");
  // (in the Pokédex view the baby sits in the list, apart from its entry)
  const row = el.closest(".project") || document.getElementById(el.dataset.for);
  return [{
    el, def, say, line: say.textContent.trim(), row,
    G: createGrid(canvas, ["text", "mud", "grass", "line", "cream", "leaf"], { crisp: true, fontSize: (w) => (w < 65 ? 3.3 : w < 140 ? 4.5 : 5) }),
    face: -1, hop: 0, blink: 0, perk: 0, wait: rnd(30, 90), shown: 0, talking: false, bits: [],
    egg: row.id && !reduceMotion.matches ? { t: -1 } : null,
  }];
});
babies.forEach((b) => { b.say.textContent = ""; b.el.classList.toggle("is-egg", !!b.egg); });

// What each one says while it's being carried
const HELD = {
  pichu: "PICHU let off a tiny spark!",
  togepi: "TOGEPI is enjoying the ride!",
  azurill: "AZURILL is swinging its tail around!",
  cleffa: "CLEFFA can see the stars from up here!",
};
const BACK = 12; // ticks to hop home

function hatch(b) { if (b.egg && b.egg.t < 0) b.egg.t = 0; }

let tick = 0, rafId = 0, last = 0, acc = 0;

// (an open entry keeps its baby talking, except in the Pokédex, where one is always open)
const keepsTalking = (b) => b.hover || (!dexMode && b.row.classList.contains("is-open"));

/* ---------- Perking up when someone looks its way ---------- */
function perk(b) {
  if (b.egg) return;
  if (!b.talking) { b.hop = 1; b.perk = 14; }
  b.talking = true;
  b.el.classList.add("is-talking");
  // Turning toward its speech bubble (on its left, or its right on a phone)
  if (reduceMotion.matches) { b.shown = b.line.length; b.say.textContent = b.line; if (b.G.W) draw(b); }
}
function settle(b) {
  b.talking = false;
  b.el.classList.remove("is-talking");
  if (reduceMotion.matches) { b.shown = 0; b.say.textContent = ""; if (b.G.W) draw(b); }
}

// (chosen while its egg is off screen, as when a link on a phone lands on the entry below
// the list, it waits to hatch until someone can see it)
function hatchWhenSeen(b) {
  // (on arrival, after the browser has jumped to the linked entry)
  if (document.readyState !== "complete") { addEventListener("load", () => requestAnimationFrame(() => hatchWhenSeen(b)), { once: true }); return; }
  const r = b.el.getBoundingClientRect();
  if (!b.egg || (r.bottom > 0 && r.top < innerHeight) || !("IntersectionObserver" in window)) { hatch(b); return; }
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); hatch(b); } }, { threshold: 0.6 });
  io.observe(b.el);
}

for (const b of babies) {
  const hoverOn = (dexMode && b.el.closest(".dexlist__row")) || b.row;
  hoverOn.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { b.hover = true; perk(b); } });
  b.el.addEventListener("pointerenter", () => { if (b.egg && b.egg.t < 0) b.egg.idle = 7; });
  hoverOn.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { b.hover = false; if (!keepsTalking(b)) settle(b); } });
  // Its project chosen in the Pokédex: it hatches, or hops up and says its line for a while
  b.row.addEventListener("dex:select", (e) => {
    if (e.detail && e.detail.chosen) hatchWhenSeen(b);
    if (!b.egg) { perk(b); say(b, b.line, 60); }
  });
  b.row.addEventListener("dex:deselect", () => { if (!b.hover && !b.carry) settle(b); });
  b.el.addEventListener("pointerdown", (e) => {
    if (b.egg || b.land > 0 || b.back || e.button > 0) return;
    b.press = { x: e.clientX, y: e.clientY, id: e.pointerId };
  });
  b.el.addEventListener("pointermove", (e) => {
    const p = b.press;
    if (!p || p.id !== e.pointerId) return;
    if (!b.carry && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 6) pickUp(b, e);
    if (b.carry) carry(b, e);
  });
  const drop = (e) => { if (b.press && b.press.id === e.pointerId) { if (b.carry) letGo(b); b.press = null; } };
  b.el.addEventListener("pointerup", drop);
  b.el.addEventListener("pointercancel", drop);
  b.el.addEventListener("click", () => {
    // (in the Pokédex, clicking it chooses its project, which hatches it)
    if (dexMode) {
      if (b.dragged) { b.dragged = false; return; }
      b.row.dispatchEvent(new CustomEvent("dex:choose"));
      return;
    }
    // (an egg hatches when it's clicked; only that one)
    if (b.egg) { hatch(b); return; }
    // (the click that ends a carry doesn't count)
    if (b.dragged) { b.dragged = false; return; }
    // (taps that were meant for the egg don't open the entry as it lands)
    if (b.land > 0 || b.squash > 0) return;
    toggleEntry(b.row);
  });
}

/* ---------- Picking one up ---------- */
function say(b, line, hold) {
  if (!(b.hatchSay > 0)) b.saved = b.line;
  b.line = line; b.shown = 0; b.talking = true; b.el.classList.add("is-talking");
  b.hatchSay = hold;
  // (with reduced motion nothing types it out, so it's shown whole)
  if (!running()) { b.shown = line.length; b.say.textContent = line; }
  // (with reduced motion nothing counts the hold down, so a timer ends it)
  clearTimeout(b.sayTimer);
  if (!running() && hold !== Infinity) {
    b.sayTimer = setTimeout(() => {
      if (!(b.hatchSay > 0) || running()) return;
      b.hatchSay = 0; b.line = b.saved;
      if (!keepsTalking(b)) settle(b);
    }, hold * TICK_MS);
  }
}
function pickUp(b, e) {
  b.carry = { x: 0, y: 0, vx: 0, t: 0 };
  b.dragged = true;
  b.hop = 0; b.squash = 0;
  b.el.classList.add("is-carried");
  try { b.el.setPointerCapture(e.pointerId); } catch { /* already gone */ }
  say(b, HELD[b.el.dataset.hatchling] || "Wheee!", Infinity);
  sfx("pop");
}
function carry(b, e) {
  const c = b.carry, x = e.clientX - b.press.x, y = e.clientY - b.press.y;
  c.vx += (x - c.x - c.vx) * 0.5;
  c.x = x; c.y = y;
  b.el.style.translate = `${x}px ${y}px`;
  if (Math.abs(c.vx) > 1) b.face = c.vx > 0 ? 1 : -1;
  if (!running()) draw(b);
}
// Let go, it hops back to its spot and lands (straight back with reduced motion)
function letGo(b) {
  const { x, y } = b.carry;
  b.carry = null;
  b.hatchSay = 1;
  if (!running()) {
    b.el.classList.remove("is-carried");
    b.hatchSay = 0; b.line = b.saved; b.el.style.translate = "";
    if (keepsTalking(b)) { b.shown = b.line.length; b.say.textContent = b.line; } else settle(b);
    draw(b);
    return;
  }
  b.back = { x, y, t: 0 };
}
const running = () => !!rafId;

/* ---------- Opening a project's Pokédex entry (its button, or clicking its baby) ---------- */
function toggleEntry(row, open = !row.classList.contains("is-open"), quiet = false) {
  const btn = row.querySelector(".project__open"), dex = row.querySelector(".dex");
  if (!btn || !dex) return;
  row.classList.toggle("is-open", open);
  btn.setAttribute("aria-expanded", String(open));
  btn.querySelector("span").textContent = open ? "Close entry" : "Open entry";
  dex.inert = !open;
  const b = babies.find((x) => x.row === row);
  if (b) { if (open) hatch(b); open ? perk(b) : settle(b); }
  // (so the entry can be linked to)
  if (!quiet) history.replaceState(null, "", open ? "#" + row.id : location.pathname + location.search);
}
// (the Pokédex view has no open/close buttons and keeps the address itself)
if (!dexMode) for (const row of document.querySelectorAll(".project")) {
  const btn = row.querySelector(".project__open");
  if (btn) btn.addEventListener("click", () => toggleEntry(row));
}
// Arriving at #its-id opens that entry
function openFromHash() {
  const row = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (row && row.classList.contains("project")) toggleEntry(row, true, true);
}
if (!dexMode) {
  openFromHash();
  window.addEventListener("hashchange", openFromHash);
}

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
  // (rocking harder as it goes)
  e.dx = t < CRACK_AT ? [0, 1, 0, -1][t % 4] : [0, 1, 2, 1, 0, -1, -2, -1][(t * 2) % 8];
  if (t === HATCH_AT) {
    const { G } = b, cx = Math.round(G.cols * 0.44), cy = Math.floor(G.H / G.ch) - 2 - MID;
    for (let i = 0; i < 12; i++) {
      const a = Math.PI * (1.05 + Math.random() * 0.9);
      b.bits.push({ x: cx + (Math.random() - 0.5) * 8, y: cy, vx: Math.cos(a) * (0.6 + Math.random()), vy: Math.sin(a) * (0.7 + Math.random() * 0.6), c: i < 6 ? "*+."[i % 3] : "^'/\\"[i % 4], age: 0, life: 10 + rnd(0, 6), ink: i < 6 ? "text" : "line" });
    }
    b.egg = null; b.hop = 0; b.perk = 14; b.land = LAND;
    b.el.classList.remove("is-egg");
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
    if (!keepsTalking(b)) settle(b);
  }
  if (b.carry) b.carry.t++;
  if (b.back) {
    const k = b.back, u = ++k.t / BACK, ease = 1 - (1 - u) ** 2;
    const arc = -Math.sin(Math.PI * u) * Math.min(90, 30 + Math.hypot(k.x, k.y) * 0.15);
    b.el.style.translate = `${k.x * (1 - ease)}px ${k.y * (1 - ease) + arc}px`;
    if (u >= 1) { b.back = null; b.el.style.translate = ""; b.el.classList.remove("is-carried"); b.land = 1; }
  }
  // Popping out, then landing: a squash and a puff of dust
  if (b.land > 0 && --b.land === 0) {
    b.squash = 3;
    const { G } = b, cx = Math.round(G.cols * 0.44), gy = Math.floor(G.H / G.ch) - 2;
    for (const d of [-1, 1]) for (let i = 0; i < 3; i++) b.bits.push({ x: cx + d * (5 + i * 2), y: gy, vx: d * (0.5 + i * 0.3), vy: -0.35, c: "~-."[i], age: 0, life: 6 + i, ink: "mud" });
  } else if (b.squash > 0) b.squash--;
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
  // A patch of ground (on the last whole rows), and the shell it hatched from (left behind when it's carried)
  const gr = Math.floor(G.H / G.ch) - 2;
  const held = b.carry || b.back;
  const ground = gr * G.ch + G.ch * 0.55;
  const c0 = Math.round(G.cols * 0.12), c1 = Math.round(G.cols * 0.88);
  for (let x = c0; x <= c1 && !held; x++) {
    const h = (x * 37 + 11) % 13;
    G.put(x, gr + 1, h < 3 ? "," : h < 5 ? "." : "_", G.INK.mud);
    if (h === 7 || h === 11) G.put(x, gr, "\\|/"[x % 3], G.INK.grass);
  }
  const sx = Math.round(G.cols * 0.72);
  if (!b.egg && !held) { G.text(sx, gr - 1, "/\\/\\", G.INK.line); G.text(sx - 1, gr, "(____)", G.INK.line); }

  if (b.egg) {
    // Still in its egg
    const e = b.egg, ex = Math.round(G.cols * 0.44 - EGG[0].length / 2) + (e.dx || 0), ey = gr - EGG.length + 1;
    EGG.forEach((r, i) => {
      if (e.t >= CRACK_AT && i === MID) {
        const n = Math.min(CRACK.length, Math.round(((e.t - CRACK_AT + 1) / (HATCH_AT - CRACK_AT)) * CRACK.length));
        G.text(ex, ey + i, CRACK.slice(0, n) + r.slice(n), G.INK.cream);
        return;
      }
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
  let rot = st.wave && !def.wave ? Math.sin(tick * 0.5) * 0.14 : 0; // Cleffa waves by rocking
  if (b.carry) {
    // (dangling: it swings against the way it's moved, and kicks a little)
    st.startle = true;
    rot = Math.max(-0.25, Math.min(0.25, -b.carry.vx * 0.02)) + Math.sin(b.carry.t * 0.9) * 0.04;
  }
  // (out of the shell it rises a little, then drops onto the grass)
  const u = b.land > 0 ? 1 - b.land / LAND : 1;
  const air = b.land > 0 ? -Math.sin(Math.PI * (0.35 + 0.65 * u)) * 34 * k : 0;
  let sq = b.squash > 0 ? [1, 0.93, 0.86][b.squash - 1] : 1;
  // (held from the top: it hangs a little longer, and swings about its head rather than its feet)
  const lift = b.carry ? -8 * k : 0, swing = b.carry ? -h * Math.sin(rot) : 0;
  if (b.carry) sq = 1.05;
  G.actor(def, x + swing, ground - h + HOP[b.hop] * k + air + lift, s, st, { flip: b.face > 0, rot, sy: (1 + breathe) * sq, sx: (1 - breathe * 0.5) / Math.sqrt(sq) });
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
document.addEventListener("themechange", () => { for (const b of babies) { b.G.readPalette(); if (b.G.W) draw(b); } });
document.addEventListener("visibilitychange", start);
reduceMotion.addEventListener("change", start);

if (babies.length) {
  Promise.all([document.fonts.load(`10px "JetBrains Mono"`).catch(() => {}), loadCast(babies.map((b) => b.def))]).then(() => {
    for (const b of babies) b.G.readPalette();
    setupYard();
    layout();
    start();
  });
}

// The yard shares the eggs and rigged artwork with the project entries.
function setupYard(){
  const yard=document.querySelector('#daycare');
  if(!yard||!babies.length)return;
  yard.hidden=false;
  const residents=yard.querySelector('.residents');
  const scenery=nursery(yard.querySelector('.landscape'));
  const G=createGrid(residents,['text'],{crisp:true,fontSize:w=>w<450?4.5:6});
  const status=yard.querySelector('[role=status]'),count=yard.querySelector('[data-count]');
  const name=b=>b.el.dataset.hatchling.replace(/^./,s=>s.toUpperCase());
  const tools=[...yard.querySelectorAll('[data-play]')];
  const actions=tools.map(btn=>btn.dataset.play);
  const names=['Coral','Honey','Sky'];
  const states=babies.map(b=>({egg:!!b.egg,activity:'',start:0,litAt:-Infinity}));
  const care=babies.map(()=>new Set());
  const lit=()=>care.map(done=>done.size===actions.length);
  const calendar=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Detroit',year:'numeric',month:'2-digit',day:'2-digit'});
  const storageKey='lantern-cove-care-v1';
  let today=calendar.format(new Date());
  let selected=0,visible=false,quiet=false,animation=0,elapsed=0,previous=0;
  const still=()=>quiet||reduceMotion.matches;
  // Save just the checks, not the eggs or transient poses. Progress follows Ann Arbor time.
  function restore(){
    let record;
    try{record=JSON.parse(localStorage.getItem(storageKey))}catch{}
    if(record?.date!==today)return;
    babies.forEach((b,i)=>{
      const checked=record.tasks?.[b.el.dataset.hatchling];
      if(Array.isArray(checked))for(const action of actions)if(checked.includes(action))care[i].add(action);
    });
  }
  function save(){
    const tasks=Object.fromEntries(babies.map((b,i)=>[b.el.dataset.hatchling,[...care[i]]]));
    try{localStorage.setItem(storageKey,JSON.stringify({date:today,tasks}))}catch{}
  }
  function dayChanged(){
    const date=calendar.format(new Date());
    if(today===date)return;
    today=date;
    care.forEach(tasks=>tasks.clear());
    restore();update();
    status.textContent='A new day at the cove. Light the lanterns again!';
    if(visible)paint();
  }
  restore();
  const buttons=babies.map((b,i)=>{
    const key=document.createElement('button');
    key.type='button';
    key.innerHTML='<span></span>';
    yard.querySelector('.yard-babies').append(key);
    key.onclick=()=>{
      dayChanged();
      selected=i;
      if(b.egg){
        hatch(b);
        status.textContent='The '+names[i].toLowerCase()+' egg is rocking…';
        if(still())finishHatch(b);
      }else{
        act(i,'wave');
        status.textContent=care[i].size===actions.length?name(b)+'’s lantern is lit. Play again anytime.':name(b)+' is ready to play.';
      }
      update();paint();
    };
    key.onkeydown=e=>{
      const end=babies.length-1;
      const next={ArrowLeft:i===0?end:i-1,ArrowRight:i===end?0:i+1,Home:0,End:end}[e.key];
      if(next===undefined)return;
      e.preventDefault();buttons[next].focus();
    };
    return key;
  });
  function act(i,activity){
    states[i].activity=activity;
    states[i].start=elapsed-(still()?({wave:450,nap:1600,snack:1150,ball:890}[activity]||0):0);
  }
  function finishHatch(b){
    b.egg.t=HATCH_AT-1;
    stepEgg(b);
    if(b.G.W)draw(b);
  }
  function update(){
    const total=babies.filter(b=>!b.egg).length;
    count.textContent=total+' / '+babies.length+' hatched';
    const lanterns=lit();
    buttons.forEach((key,i)=>{
      const baby=babies[i], state=states[i];
      if(state.egg&&!baby.egg){
        act(i,'wave');
        if(i===selected)status.textContent=name(baby)+(lanterns[i]?' hatched! Your lantern is still glowing.':' hatched! Choose a treat, a game or a nap.');
      }
      state.egg=!!baby.egg;
      const label=baby.egg?names[i]+' egg':name(baby);
      key.firstElementChild.textContent=label+(lanterns[i]?' ★':'');
      key.setAttribute('aria-pressed',String(selected===i));
      key.setAttribute('aria-label',(baby.egg?'Hatch ':'Choose ')+label+(lanterns[i]?', lantern lit':''));
    });
    const b=babies[selected];
    yard.querySelector('[data-name]').textContent=b.egg?names[selected]+' egg':name(b);
    yard.querySelector('[data-care]').textContent=care[selected].size+' / 3 activities';
    const n=lanterns.filter(Boolean).length;
    yard.querySelector('[data-goal]').textContent=n===3?'All three lanterns are glowing! Come back tomorrow.':n+' / 3 lanterns today · Try all three activities with each hatchling.';
    for(const btn of tools){
      btn.disabled=!!b.egg;
      const done=care[selected].has(btn.dataset.play);
      btn.classList.toggle('done',done);
      btn.setAttribute('aria-label',btn.textContent.trim()+(done?', completed today':''));
    }
  }
  const answers={
    snack:[' loved the berry!',' saved a berry for later.'],
    ball:[' bounced the ball back!',' caught the ball again!'],
    nap:[' settled in for a nap.',' is dreaming by the lake.']
  };
  const iconMotion={
    snack:['none','scale(.82)','scale(1.22) rotate(-12deg)','none'],
    ball:['none','translateY(-9px) rotate(60deg)','scaleY(.86)','translateY(-4px) rotate(24deg)','none'],
    nap:['none','rotate(-24deg)','rotate(12deg)','rotate(-6deg)','none']
  };
  for(const btn of tools)btn.onclick=()=>{
    const b=babies[selected];
    if(b.egg)return;
    dayChanged();
    const action=btn.dataset.play;
    const done=care[selected],replay=done.has(action);
    act(selected,action);
    if(!still()){
      const icon=btn.querySelector('svg');
      icon.getAnimations().forEach(a=>a.cancel());
      icon.animate({transform:iconMotion[action]},{duration:action==='nap'?900:500,easing:'ease-in-out'});
    }
    done.add(action);
    const unlocked=!replay&&done.size===actions.length;
    if(unlocked){states[selected].litAt=still()?-Infinity:elapsed;sfx('stamp')}
    if(!replay)save();
    update();
    status.textContent=name(b)+answers[action][Number(replay)]+(unlocked?' A lantern lit up!':'');
    paint();
  };
  const toggle=yard.querySelector('[data-night]');
  toggle.hidden=reduceMotion.matches;
  toggle.onclick=()=>{
    quiet=!quiet;
    toggle.setAttribute('aria-pressed',String(quiet));
    toggle.textContent=quiet?'Resume motion':'Pause motion';
    syncMotion();
  };
  // Each nest keeps its own action timeline. Changing selection never cancels a toss or a nap.
  function paint(){
    const {W,H,cw,ch,cols,rows}=G;
    if(!W)return;
    const paused=still(), T=elapsed*.001;
    scenery(W,H,T,lit());
    const gr=Math.floor(rows*.79),span=W/babies.length;
    const mark=(x,y,c,color)=>G.putRgb(x,y,c,color);
    G.clear();
    const tag=span*(selected+.5)/cw;
    const caret=gr-(babies[selected].egg?EGG.length:Math.ceil(H*.4/ch))-4+Math.round(Math.sin(T*3));
    for(let j=0;j<3;j++)for(let k=j-2;k<=2-j;k++)mark(tag+k,caret+j,'#',0xffe392);
    babies.forEach((b,i)=>{
      const x=span*(i+.5),cx=Math.round(x/cw),d=b.def;
      const s=Math.min(span*.74/d.w,H*.395/d.h),h=s*d.h;
      const {start,activity,litAt}=states[i];
      const duration=activity==='wave'?900:activity==='nap'?3200:activity==='snack'?1550:1780;
      const u=Math.min(1,(elapsed-start)/duration);
      const active=u<1?activity:'',pulse=Math.sin(u*Math.PI);
      const flash=(elapsed-litAt)/1450;
      if(flash<1){
        for(let j=0;j<10;j++){
          const a=j*Math.PI*.2;
          const radius=(.16+flash*.22)*span;
          mark(cx+Math.cos(a)*radius/cw,rows*.09+Math.sin(a)*radius*.35/ch,flash<.45?'+':'.',j%2?0xffdc7d:0xfff1cc);
        }
      }
      if(b.egg){
        const dx=paused?0:b.egg.dx||0;
        for(let k=-14;k<=14;k++){
          const h=gr-Math.floor(k*k/90);
          mark(cx+k,h,'=',0xd99554);mark(cx+k,h+1,k%2?'/':'\\',0xf2c178);
        }
        for(let j=0;j<EGG.length;j++){
          const edge=EGG[j].search(/\S/);
          for(let k=edge;k<EGG[j].trimEnd().length;k++){
            const col=k>13||j>8?0xbaad8a:0xffefc4;
            mark(cx-10+dx+k,gr-EGG.length+j,k<8?'#':'+',col);
          }
        }
        EGG.forEach((line,y)=>[...(y===MID&&b.egg.t>=CRACK_AT?CRACK:line)].forEach((c,k)=>{
          if(c==='o')for(let h=-1;h<=1;h++)mark(cx-10+dx+k+h,gr-EGG.length+y,'@',[0xff6048,0xffc730,0x24c4ff][i]);else if(c!==' ')mark(cx-10+dx+k,gr-EGG.length+y,c,c==='o'?[0xff6048,0xffc730,0x24c4ff][i]:0xffffff);
        }));
        return;
      }
      const sleeping=active==='nap';
      const jump=active==='ball'?Math.max(0,1-((u-.5)/.18)**2):active==='wave'?pulse:0;
      const y=gr*ch-h-jump*h*.17;
      G.actor(d,x-d.w*s/2,y,s,{t:T*12,blink:sleeping||b.blink>0,wave:active==='wave',startle:jump>.6},{rot:sleeping?-.26*pulse:active==='snack'?.17*Math.sin(u*20)*pulse:0,sy:1-(sleeping?.19*pulse:0)+.024*Math.sin(T*3+i)});
      if(sleeping)for(let j=0;j<3;j++){
        const drift=(u*1.6+j/3)%1;
        mark(cx+5+6*drift+Math.sin(drift*6),y/ch+1-8*drift,drift>.52?'Z':'z',0xffeda6);
      }
      if(active==='ball'||active==='snack'){
        const ball=active==='ball',v=ball?Math.abs(u*2-1):Math.max(0,1-u*1.7);
        const px=cx+(i===0?1:-1)*(.05+.37*v)*span/cw;
        const py=ball?gr-(h*(1.22-.54*v)+H*.22*4*v*(1-v))/ch:gr-(h*.63+H*.21*v)/ch;
        if(ball||u<.58){for(let j=-2;j<=2;j++)for(let k=-4;k<=4;k++)if(j*j*4+k*k<=16)mark(px+k,py+j,'#',ball?(j===0?0xff694d:0xffedb1):0xff77a0);}
        else ['** **','*****',' *** ','  *'].forEach((l,j)=>[...l].forEach((c,k)=>{if(c==='*')mark(cx+k-2,y/ch-2+j-9*(u-.58),c,0xff8eb4)}));
      }
    });
    G.sample();G.render();
  }

  function animate(now){
    if(!visible||still()||document.hidden)return;
    if(now-previous>=40){
      elapsed+=Math.min(120,now-previous);
      previous=now;
      if(states.some((state,i)=>state.egg!==!!babies[i].egg))update();
      paint();
    }
    animation=requestAnimationFrame(animate);
  }
  function syncMotion(){
    cancelAnimationFrame(animation);
    if(still())for(const btn of tools)btn.querySelector('svg').getAnimations().forEach(a=>a.cancel());
    if(still())for(const b of babies)if(b.egg?.t>=0)finishHatch(b);
    if(!visible||document.hidden)return;
    previous=performance.now();
    dayChanged();update();paint();
    if(!still())animation=requestAnimationFrame(animate);
  }
  status.textContent=babies.some(b=>b.egg)?'Tap an egg to hatch it, then choose an activity.':'Choose a baby and an activity.';
  G.readPalette();update();
  new ResizeObserver(()=>{G.resize();paint()}).observe(residents);
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;syncMotion()}).observe(yard);
  yard.addEventListener('change',e=>{if(e.target.matches('[data-sky]'))requestAnimationFrame(paint)});
  document.addEventListener('visibilitychange',syncMotion);
  document.addEventListener('themechange',()=>{G.readPalette();if(visible)paint()});
  reduceMotion.addEventListener('change',()=>{toggle.hidden=reduceMotion.matches;syncMotion()});
  window.addEventListener('storage',e=>{
    if(e.key!==storageKey)return;
    restore();update();if(visible)paint();
  });
  setInterval(()=>{if(visible&&!document.hidden)dayChanged()},30000);
  if(location.hash==='#daycare')requestAnimationFrame(()=>yard.scrollIntoView({block:'start'}));
}
