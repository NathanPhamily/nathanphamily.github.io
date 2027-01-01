import { foldable } from "./fold.js?v=1256";
import { director, stagePair, due, reserve } from "./encounters.js";
import { waterAt, createScene, seabed } from "./reef.js?v=1256";
import { town } from "./town.js";
import { NAMES as SPRINGS, SHORT as SPRING } from "./spring.js?v=1256"; // (the same water in Austin)
// An easter egg for anyone who dives in from the pond: the Projects page opens under the
// water, and scrolling down sinks past MANTINE, HORSEA, WAILMER and CHINCHOU (its lures
// glowing in the dark), then into the dark of the abyss, to the dome on the seabed. My projects sank along the way.
// Arriving any other way skips it
import { HORSEA, CHINCHOU, MANTINE, WAILMER, LANTURN, WAILORD, CLAMPERL, CORSOLA, RELICANTH, WISHIWASHI, WISHIWASHI_SCHOOL, KYOGRE, PRIMAL_KYOGRE, loadCast, makeShiny, luck } from "./cast.js";
import { createShoals } from "./shoals.js?v=1256";
import { onBody, frontmost } from "./grab.js";
import { createCove } from "./cove.js?v=1256";
import { createWrecks } from "./wrecks.js?v=1256";
import { createNest } from "./nest.js?v=1256";
import { createChest } from "./chest.js";
import { MOVES, moveBody, createMoves } from "./moves.js";
import { legendCard } from "./legends.js";
import { createSecrets } from "./secrets.js?v=1256";
import { createDoor, MSG } from "./door.js?v=1256";
import { MEGA, glowAt, changed } from "./mega.js";
import { dexEntry } from "./dex.js";
import { createGrid, SHINE, shineAt } from "./ascii.js";
import { keepApart, nudge, clear } from "./space.js";
import { createWater } from "./water.js";
import { createTides } from "./depth-events.js";
import { sfx, waterDepth } from "./sound.js";
import { framed, painted } from "./signs.js";
import { sunAt, moonAt, lightOf } from "./sky.js";
import { annArbor } from "./weather.js";

const section = document.querySelector("[data-deep]");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const TICK_MS = 1000 / 12;
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

if (section && document.documentElement.classList.contains("deep-in")) {
  section.hidden = false;
  // (?depth in the address starts partway down: at once, not when everybody's art is in)
  const startAt = Number(new URLSearchParams(location.search).get("depth"));
  if (startAt > 0) scrollTo({ top: section.offsetTop + Math.min(1, startAt) * (section.offsetHeight - section.querySelector(".deep__view").clientHeight), behavior: "instant" });
  const canvas = section.querySelector("canvas"), hint = section.querySelector(".deep__hint"), up = section.querySelector(".deep__up");
  const G = createGrid(canvas, ["text", "water", "foam", "line", "white", "leaf", "grass", "mud", "firefly", "gold"], { letters: true, gl: true, fontSize: (w) => (w < 520 ? 6 : w < 1100 ? 7 : 8), cast: (w) => (w < 520 ? 4 : w < 1100 ? 4.8 : 5.6) });

  // Who swims where: depth is a share of the whole dive, speed in pixels a tick. Each starts
  // at its own depth and wanders up and down its range, so neighbors' waters overlap
  // (CHINCHOU even goes down into the dark, lures and all)
  const swimmers = [
    { name: "MANTINE", def: MANTINE, depth: 0.06, range: [0.042, 0.183], size: 0.95, speed: 1.3, bob: 12, dir: -1 },
    { name: "HORSEA", def: HORSEA, depth: 0.43, range: [0.41, 0.45], size: 0.5, speed: 0.5, bob: 16, dir: 1 },
    { name: "WAILMER", def: WAILMER, depth: 0.268, range: [0.25, 0.29], size: 0.85, speed: 0.8, bob: 10, dir: -1 },
    { name: "CHINCHOU", def: CHINCHOU, depth: 0.576, range: [0.555, 0.6], size: 0.6, speed: 0.6, bob: 14, dir: 1 },
  ];
  for (const m of swimmers) Object.assign(m, { goal: m.depth, off: 0, dash: 0, loop: 0, jet: 0, puff: 0, strobe: 0, glint: 0, emote: null, hold: null, vx: 0, vy: 0, spin: 0, away: false, gone: 0, v: null, turn: m.dir, pitch: 0 });
  let tick = 0, rafId = 0, last = 0, acc = 0, k = 1, bubbles = [], kelp = [], sparks = [];
  let waves = [], snow = []; // (the water's sines along a row, and the marine snow, see drawWater)
  const tides = createTides(G, sfx);
  const water = createWater(G, canvas.parentElement), scene = createScene(G, canvas.parentElement);
  let around = []; // (who was just drawn, by their middles, and the way they're going)
  let ptr = null, plankton = [], beams = [], floorBits = [], bg = [0, 0, 0];
  const moves = createMoves(G);
  const shoals = createShoals(G, { moves, others: () => swimmers.map((m) => m.box).filter(Boolean), say: (...a) => say(...a), quiet: () => performance.now() < (say.until || 0), sfx, burst: (...a) => burst(...a), redraw: () => redraw(), calm: () => reduceMotion.matches, shake: (v) => { quake = Math.max(quake, v); }, shock: (x, y, power) => shocks.push({ x, wy: depthAt().top + y, t: tick, power }) }); // (everyone else who lives down here, in groups)
  // What's hidden down here (js/secrets.js), and the jolt when something big happens: the view
  // shakes, and rings run out through the water
  let quake = 0, shocks = [];
  const secrets = createSecrets(G, { moves, say: (...a) => say(...a), sfx, card: (...a) => (a.length ? card.show(...a) : card.hide()), burst: (...a) => burst(...a), light: () => isLight(), redraw: () => redraw(), calm: () => reduceMotion.matches, shake: (v) => { quake = Math.max(quake, v); }, shock: (x, y, power) => shocks.push({ x, wy: depthAt().top + y, t: tick, power }), shoals, bg: () => bg, shiny: () => allShiny, wall: (wy, side) => reefAt(wy, side),
    scare() { for (const m of swimmers) if (m.box && !m.hold) { emote(m, "!", 16); m.dash = 18; m.dir = m.box[0] + m.box[2] / 2 < G.W / 2 ? -1 : 1; } } });
  function drawShocks(top) {
    for (const s of shocks) {
      const n = tick + sub - s.t, life = 10 + s.power * 0.7, f = n / life;
      if (f <= 0 || f >= 1) continue;
      for (let r = 0; r < 2; r++) {
        const R = (1 - (1 - f) ** 2.2) * s.power * 3.4 - r * 4, count = Math.round(R * 5);
        if (R <= 1) continue;
        for (let i = 0; i < count; i++) {
          if ((i * 7 + r * 5) % 11 < f * 12) continue;
          const a = (i / count) * Math.PI * 2;
          G.putRgb(s.x / G.cw + Math.cos(a) * R * 1.8, (s.wy - top) / G.ch + Math.sin(a) * R, f < 0.4 ? "=" : f < 0.7 ? "~" : "-", mix(bg, r ? [120, 200, 255] : isLight() ? [255, 255, 255] : [240, 252, 255], 1 - f * 0.7));
        }
      }
    }
  }
  // While something evolves, the water around it goes dim
  function drawSpot(s) {
    if (!s || s.p < 0.02) return;
    const ink = isLight() ? "6, 29, 59" : "2, 6, 22", g = ctx.createRadialGradient(s.x, s.y, s.r * 0.7, s.x, s.y, s.r * 2.1);
    g.addColorStop(0, `rgba(${ink}, 0)`); g.addColorStop(1, `rgba(${ink}, ${s.p.toFixed(2)})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, G.W, G.H);
  }
  const crab = { x: null, dir: 1, rest: 0, scare: 0 };
  const view = section.querySelector(".deep__view"), gauge = section.querySelector("[data-gauge]");
  // The real sky over Ann Arbor, for the light coming down through the water
  let sun = sunAt(), moon = moonAt(), wx = null;
  annArbor().then((w) => { wx = w; }).catch(() => {});
  setInterval(() => { sun = sunAt(); moon = moonAt(); }, 60 * 1000);

  /* ---------- The abyss: past CHINCHOU it gets dark. LANTURN swims after your pointer (on a
     phone it wanders, and goes where you tap), and only what its light reaches shows:
     something enormous drifting by, and a chest on a ledge with the resume inside ---------- */
  const reefDirector=director("Reef"), abyssDirector=director("Abyss");
  let sub=0, deepPair={}, deepPoints=[], whalePose=null, lanPoseOffset=null;
  const blendPose=(m,key)=>m.prev && !m.hold && Math.abs(m[key]-m.prev[key])<G.W*.45
    ? m.prev[key]+(m[key]-m.prev[key])*sub : m[key];
  const DARK = [0.63, 0.735], LIFT = [0.955, 1]; // (where it gets dark, and light again by the seabed)
  const ctx = canvas.getContext("2d"), shade = document.createElement("canvas"), sg = shade.getContext("2d");
  const lan = { x: 0, y: 0, vx: 0, vy: 0, dir: -1, on: false, aim: null, aimT: 0, met: false };
  const whale = { depth: 0.735, x: null, dir: 1, met: false };
  // WAILORD: leave room for the tail and escort in the abyss
  function whaleBox(top, H) {
    const s = Math.min((0.87 * G.W) / WAILORD.w, (0.65 * G.H) / WAILORD.h), w = WAILORD.w * s, h = WAILORD.h * s;
    const bob=reduceMotion.matches?0:Math.sin((tick+sub)*.047)*h*.054;
    const x = whale.from != null ? whale.from + (whale.x - whale.from) * sub : whale.x ?? 0;
    return [x+(whalePose?.x||0), whale.depth*H-top-h/2+bob+(whalePose?.y||0),w,h];
  }
  const chest = { depth: 0.944, open: false, box: null, press: false };
  const RESUME = "assets/nathan-pham-resume.pdf";
  const band = (top, H) => ({ a0: DARK[0] * H - top, a1: DARK[1] * H - top, b0: LIFT[0] * H - top, b1: LIFT[1] * H - top });
  const lightR = () => Math.max(90, Math.min(170, G.W * 0.155)) * (1 + Math.sin(tick * 0.19) * 0.04 + (lanPoseOffset?.power||0)*.32);
  // LANTURN is placed so the middle of its two lures sits at lan.x, lan.y, tipping its nose
  // the way it's swimming; this is where it and its lures are drawn right now
  function lanPose() {
    const s = Math.max(96, 0.16 * Math.min(G.W, 900)) / LANTURN.w, flip = lan.dir > 0, [[ax, ay], [bx, by]] = LANTURN.lures;
    const fx = (x) => (flip ? LANTURN.w - x : x);
    const x0 = (lan.prev?blendPose(lan,"x"):lan.x)+(lanPoseOffset?.x||0) - ((fx(ax) + fx(bx)) / 2) * s, y0 = (lan.prev?blendPose(lan,"y"):lan.y)+(lanPoseOffset?.y||0) - ((ay + by) / 2) * s;
    const rot = reduceMotion.matches ? 0 : lan.dir * Math.max(-0.18, Math.min(0.18, lan.vy * 0.03));
    const px = x0 + (LANTURN.w * s) / 2, py = y0 + LANTURN.h * s, cos = Math.cos(rot), sin = Math.sin(rot);
    const lures = LANTURN.lures.map(([x, y]) => {
      const dx = x0 + fx(x) * s - px, dy = y0 + y * s - py;
      return { x: px + dx * cos - dy * sin, y: py + dx * sin + dy * cos };
    });
    return { x0, y0, s, flip, rot, lures };
  }
  // Where its light comes from, in canvas pixels
  const lure = () => { const [a, b] = lanPose().lures; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  const lit = (x, y, grow = 1) => { if (!lan.on) return false; const l = lure(); return Math.hypot(x - l.x, y - l.y) < lightR() * grow; };

  function stepAbyss(top, H) {
    const { a0, a1, b0, b1 } = band(top, H);
    const was = lan.on;
    lan.on = a1 < G.H * 0.85 && b0 > G.H * 0.15;
    if (!lan.on) { whale.from = null; return; }
    if (!was) lan.prev=null;
    const lo = Math.max(a0 + 30 * k, 40), hi = Math.min(b1 - 40 * k, G.H - 50);
    if (!was) {
      Object.assign(lan, { x: G.W * 0.5, y: Math.min(G.H + 40, hi + 80), vx: 0, vy: 0 });
      if (!lan.met) { lan.met = true; say("It's getting dark... A LANTURN swam over to light the way.", 4500); sfx("shiny"); }
    }
    // Following the pointer, or wandering about on its own
    let tx, ty;
    if (lan.aim && (lan.aimT === Infinity || lan.aimT-- > 0)) { tx = lan.aim.x; ty = lan.aim.y; }
    else { lan.aim = null; tx=G.W*(.54+.25*Math.sin(tick*.023)); ty=whale.depth*H-top+(hi-lo)*.24*Math.sin(tick*.031); }
    ty = Math.max(lo, Math.min(Math.max(lo, hi), ty));
    if (reduceMotion.matches) { if (Math.abs(tx - lan.x) > 2) lan.dir = tx > lan.x ? 1 : -1; lan.x = tx; lan.y = ty; }
    else {
      lan.vx = lan.vx * 0.8 + (tx - lan.x) * 0.045;
      lan.vy = lan.vy * 0.8 + (ty - lan.y) * 0.045;
      lan.x += lan.vx; lan.y += lan.vy;
    }
    if (Math.abs(lan.vx) > 0.6) lan.dir = lan.vx > 0 ? 1 : -1;
    if (!reduceMotion.matches && tick % 9 === 0) bubbles.push({ x: lan.x / G.cw + lan.dir * 3, y: (top + lan.y) / G.ch + 2, v: 0.3, life: 30 });
    // Something enormous, drifting across
    const span=whaleBox(top,H)[2];
    if (whale.x == null) whale.x = (G.W-span)*.42;
    whale.from = whale.x;
    // Keep the eye and most of the body in the lightable part of the viewport.
    if (!reduceMotion.matches && !kyo.on) whale.x += ((G.W-span)*.5+G.W*.21*Math.sin(tick*.012)-whale.x)*.045; // (it waits while KYOGRE passes)
    const [wx, wy, ww, wh] = whaleBox(top, H), l = lure();

    if (!whale.met && ((l.x - wx - ww / 2) / (ww * 0.45 + lightR() * 0.6)) ** 2 + ((l.y - wy - wh / 2) / (wh * 0.4 + lightR() * 0.6)) ** 2 < 1) {
      whale.met = true; say("Something enormous is drifting by in the dark...", 4500); sfx("whale");
    }
  }

  // The enormous one, only ever seen a piece at a time
  function drawWhale(top, H) {
    if (whale.x == null) return;
    const [x, y, w, h] = whaleBox(top, H);
    if (y > G.H || y + h < 0) return;
    const phase=reduceMotion.matches?0:tick+sub;
    G.actor(WAILORD,x,y,w/WAILORD.w,{t:phase},{flip:whale.dir>0,
      rot:.021*Math.sin(phase*.033)+(whalePose?.r||0)*.45, sy:1+.018*Math.sin(phase*.055)+(whalePose?.s||0)});
    if (!reduceMotion.matches) for(let j=0;j<8;j++){
      const a=(phase/47+j*.125)%1;
      G.put((x+w*.62+Math.sin(j*19+a*5)*a*30)/G.cw,(y+.13*h-a*h*.68)/G.ch,a<.45?"o":".",G.INK.foam);
    }
  }
  // KYOGRE: now and then (always with ?legend=kyogre) it passes once through the deep, under
  // WAILORD, its markings glowing faintly in the dark
  const card = legendCard(view);
  const kyo = { due: Math.random() < 1 / 6 || new URLSearchParams(location.search).get("legend") === "kyogre", on: false, done: false, x: 0, v: 0, box: null, turn: -1, primal: Math.random() < 0.5 };
  // Its Primal Reversion: clicking it brings it on, and half the time it happens by itself
  function revert() {
    if (kyo.turn >= 0) return false;
    kyo.turn = 0; kyo.primal = false;
    (PRIMAL_KYOGRE.base ? Promise.resolve() : loadCast([PRIMAL_KYOGRE])).then(() => { if (allShiny) makeShiny(PRIMAL_KYOGRE); });
    say("KYOGRE's Primal Reversion!", 3500); sfx("mega");
    return true;
  }
  const kyoSize = (H) => Math.min((0.6 * G.W) / KYOGRE.w, (0.0734 * H) / KYOGRE.h);
  function stepKyogre(top, H) {
    if (!kyo.due || kyo.done || reduceMotion.matches) return;
    const w = KYOGRE.w * kyoSize(H);
    if (!kyo.on) {
      const y = 0.893 * H - top;
      if (!lan.on || y < G.H * 0.2 || y > G.H * 0.8) return;
      Object.assign(kyo, { on: true, x: G.W + 10, v: (G.W + w + 20) / 160 });
      say("Huh? KYOGRE is passing through the deep!", 4500); sfx("cry", "kyogre"); card.show("kyogre", "KYOGRE", 70, "Lord of the sea");
      return;
    }
    if (kyo.turn >= 0) { if (++kyo.turn === MEGA - 6) say("KYOGRE reverted to its primal form!", 4500); }
    else if (kyo.primal && kyo.x < G.W * 0.62) revert();
    kyo.x -= kyo.v * (kyo.turn >= 0 && kyo.turn < MEGA ? 0.35 : 1);
    if (kyo.x < -w * 0.4) card.hide();
    if (kyo.x < -w - 10) Object.assign(kyo, { on: false, done: true, box: null });
  }
  function drawKyogre(top, H) {
    kyo.box = null;
    if (!kyo.on) return;
    const old = kyo.turn < 0 || !changed(kyo.turn) || !PRIMAL_KYOGRE.img.naturalWidth || !PRIMAL_KYOGRE.base, def = old ? KYOGRE : PRIMAL_KYOGRE;
    const s = kyoSize(H) * (old ? 1 : (KYOGRE.w / PRIMAL_KYOGRE.w) * 1.12), h = def.h * s, y = 0.893 * H - top - h / 2 + Math.sin((tick + sub) * 0.08) * 4 * k;
    if (y > G.H || y + h < 0) return;
    kyo.def = def;
    kyo.box = G.actor(def, kyo.x + kyo.v * (1 - sub), y, s, { t: tick + sub }, { glow: kyo.turn >= 0 ? glowAt(kyo.turn + sub) * 0.9 : 0 });
  }
  function glowKyogre(top, H) {
    if (!kyo.box) return;
    const [bx, by, bw, bh] = kyo.box, s = bw / kyo.def.w, pulse = 0.75 + Math.sin(tick * 0.1) * 0.25, hue = kyo.def === KYOGRE ? "255, 90, 80" : "255, 214, 110";
    const flare = kyo.turn >= 0 ? glowAt(kyo.turn + sub) : 0;
    if (flare > 0.02) {
      const x = bx + bw / 2, y = by + bh / 2, r = bw * 0.62, g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(255, 232, 170, ${(0.6 * flare).toFixed(2)})`); g.addColorStop(1, "rgba(255, 190, 90, 0)");
      ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (const [mx, my] of kyo.def.marks) {
      const x = bx + mx * s, y = by + my * s, d = darkAt(y, top, H) * pulse;
      if (d < 0.15) continue;
      const r = G.cw * (kyo.def === KYOGRE ? 3 : 7), g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${hue}, ${(0.35 * d).toFixed(2)})`); g.addColorStop(1, `rgba(${hue}, 0)`);
      ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  // Where its eye is, in canvas pixels
  const whaleEye = (top, H) => {
    const [x, y, w] = whaleBox(top, H), s = w / WAILORD.w, [ex, ey] = WAILORD.eye;
    return { x: x + (whale.dir > 0 ? WAILORD.w - ex : ex) * s, y: y + ey * s };
  };
  // The chest on its ledge (open once found): drawn over whatever swims behind it, edged in gold
  const treasure=document.createElement("button"),prize=document.createElement("a"),door=document.createElement("a");
  treasure.className="treasure";
  treasure.setAttribute("aria-label","Open treasure chest");
  treasure.innerHTML='<span class="loot" aria-hidden="true"><small>Treasure chest</small><b>What’s inside?</b><em>Open</em></span>';treasure.firstChild.prepend(framed("seabed"));
  const lid=createChest(treasure,()=>reduceMotion.matches);
  treasure.setAttribute("aria-expanded","false");
  prize.className="prize loot";prize.innerHTML="<small>You found</small><b>My résumé</b><em>Read it</em>";prize.prepend(framed("card"));prize.href=RESUME;prize.target="_blank";prize.rel="noopener";
  const cove=createCove(section);
  // The projects that sank down here (js/wrecks.js). Swimming into one leaves the water for its entry
  const wrecks = createWrecks(view, G, { calm: () => reduceMotion.matches, light: () => isLight(), leave });
  wrecks.redraw = () => redraw();
  const nest = createNest(view, G, { calm: () => reduceMotion.matches }); // (and the babies, in the dome at the bottom)
  nest.redraw = () => redraw();
  let from = null; // (the one that was last swum into)
  function leave(id) {
    from = id;
    const row = document.getElementById(id), u = new URL(location.href);
    u.hash = id;
    history.pushState(null, "", u); // (so the browser's own Back comes up in the water again)
    document.dispatchEvent(new Event("ashore"));
    if (row.parentNode.classList.contains("is-dex")) row.dispatchEvent(new CustomEvent("dex:choose"));
    else dispatchEvent(new HashChangeEvent("hashchange"));
    if (row.parentNode.classList.contains("is-dex")) scrollTo({ top: 0, behavior: "instant" }); else row.scrollIntoView({ block: "start", behavior: "instant" });
    const h2 = document.querySelector(`#front-${row.id} h2`) || row.querySelector("h2");
    h2.tabIndex = -1; h2.focus({ preventScroll: true });
  }
  door.onclick=(e)=>{if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();cove.play(document.querySelector("#projects"))};
  door.className="daydoor";door.textContent="Projects ↓";door.href="#projects";
  for(const item of [treasure,prize,door]){item.hidden=true;view.append(item)}
  treasure.onclick=()=>{
    chest.open=!chest.open;
    prize.hidden = !chest.open;
    treasure.setAttribute("aria-expanded",String(chest.open));
    treasure.setAttribute("aria-label",chest.open?"Close treasure chest":"Open treasure chest");
    lid.set(chest.open);if(chest.open)sfx("caught");
    redraw();
  };
  function drawChest(row0,H){
    const cy=Math.round(chest.depth*H/G.ch-row0),cx=Math.round(G.cols*.68);
    const x=cx*G.cw,y=cy*G.ch;
    const bottom=H-row0*G.ch;
    door.hidden=bottom>G.H+18;
    door.style.top=(bottom-G.ch*(7+Math.min(38,G.cols*.215)*.55))+"px";
    treasure.hidden=y<42||y>G.H+8;
    prize.hidden=treasure.hidden||!chest.open;
    chest.box=null;
    // (what's being said moves off the chest as it goes by, or keeps quiet where there's no room beside it)
    if(hint){const w=hint.offsetWidth,top=hint.offsetTop,by=y>top-6&&y-(chest.open?25:16)*G.ch/2<top+hint.offsetHeight+6,to=Math.min(0,x-12*G.cw-(G.W+w)/2);
      const room=(G.W-w)/2+to>10;hint.style.setProperty("--aside",(by&&room?to:0)+"px");hint.classList.toggle("is-under",by&&!room&&to<0);}
    if(cy< -10||cy>G.rows+12)return;
    treasure.style.left=prize.style.left=x+"px";
    lid.size(G.cw,G.ch);
    // (its lid and the paper come up out of it, and the plate goes over them, inside the edge of the view)
    treasure.style.top=y+"px";prize.style.top=(y-G.ch*12.5-20)+"px";
    const plate=chest.open?prize:treasure.firstElementChild.nextElementSibling,over=x+plate.offsetWidth/2+10-G.W;
    plate.style.setProperty("--in",Math.min(0,-over)+"px");
    chest.box=[x-11*G.cw,y-8*G.ch,22*G.cw,8*G.ch];
    for(let i=-12;i<=13;i++){
      G.putRgb(cx+i,cy+Math.floor(Math.abs(i)*.14),"=",0x84cdc4);
    }
    if(chest.open&&tick%5===0&&chest.lastSpark!==tick){chest.lastSpark=tick;sparks.push({x:cx+Math.random()*12-6,y:row0+cy-5,age:0})}
  }
  function drawLanturn() {
    if (!lan.on) return;
    const P = lanPose();
    G.actor(LANTURN, P.x0, P.y0, P.s, { t: tick+sub }, { flip: P.flip, rot: P.rot+(lanPoseOffset?.r||0)*.6 });
  }
  // The dark itself: a layer over everything below CHINCHOU with a hole where the light is
  let lampHole = null;
  function drawDark(top, H) {
    const { a0, a1, b0, b1 } = band(top, H);
    if (a0 > G.H || b1 < 0) return;
    const light = document.documentElement.dataset.theme === "light";
    const ink = light ? "6, 29, 59" : "3, 10, 34", most = light ? 0.75 : 0.55;
    sg.setTransform(shade.width / G.W, 0, 0, shade.height / G.H, 0, 0);
    sg.globalCompositeOperation = "source-over";
    sg.clearRect(0, 0, G.W, G.H);
    const span = b1 - a0, gr = sg.createLinearGradient(0, a0, 0, b1);
    gr.addColorStop(0, `rgba(${ink}, 0)`);
    gr.addColorStop((a1 - a0) / span, `rgba(${ink}, ${most})`);
    gr.addColorStop((b0 - a0) / span, `rgba(${ink}, ${most})`);
    gr.addColorStop(1, `rgba(${ink}, 0)`);
    sg.fillStyle = gr;
    sg.fillRect(0, 0, G.W, G.H);
    if (whale.x != null) {
      const [wx,wy,ww,wh]=whaleBox(top,H);
      sg.save(); sg.globalCompositeOperation="destination-out";
      sg.translate(wx+ww*.51,wy+wh*.48); sg.scale(ww*.68,wh*.94);
      const rim=sg.createRadialGradient(0,0,0,0,0,1);
      rim.addColorStop(0,"rgba(0,0,0,.66)");rim.addColorStop(.58,"rgba(0,0,0,.58)");rim.addColorStop(1,"transparent");
      sg.fillStyle=rim;sg.fillRect(-1,-1,2,2);sg.restore();
    }
    // (the chamber's own light, once its door opens)
    const open = secrets.light();
    if (open) {
      sg.globalCompositeOperation = "destination-out";
      const g = sg.createRadialGradient(open.x, open.y, open.r * 0.2, open.x, open.y, open.r);
      g.addColorStop(0, `rgba(0, 0, 0, ${open.p.toFixed(2)})`); g.addColorStop(1, "rgba(0, 0, 0, 0)");
      sg.fillStyle = g; sg.fillRect(0, 0, G.W, G.H);
    }
    // (and round whatever down here makes its own, breathing slowly, brighter where you point)
    const hole = lampHole ||= (() => { const c = document.createElement("canvas"); c.width = c.height = 32; const q = c.getContext("2d"); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const u = Math.hypot(x - 15.5, y - 15.5) / 16; if (u < 1) { q.fillStyle = `rgba(0, 0, 0, ${u < 0.42 ? 0.9 : u < 0.7 ? 0.5 : 0.22})`; q.fillRect(x, y, 1, 1); } } return c; })();
    sg.globalCompositeOperation = "destination-out";
    sg.imageSmoothingEnabled = false;
    for (const o of scene.lights(top)) {
      const near = ptr ? Math.max(0, 1 - Math.hypot(ptr.x - o.x, ptr.y - o.y) / (o.r * 2)) : 0, R = o.r * (1 + 0.25 * near);
      sg.globalAlpha = Math.min(1, 0.72 + 0.16 * Math.sin((tick + sub) * 0.05 + o.ph) + near * 0.3);
      sg.drawImage(hole, o.x - R, o.y - R, R * 2, R * 2);
    }
    sg.globalAlpha = 1; sg.imageSmoothingEnabled = true;
    for (const o of [...wrecks.lights(), ...ruin.lights()]) {
      sg.globalCompositeOperation = "destination-out";
      const g = sg.createRadialGradient(o.x, o.y, o.r * 0.3, o.x, o.y, o.r);
      g.addColorStop(0, `rgba(0, 0, 0, ${o.p.toFixed(2)})`); g.addColorStop(1, "rgba(0, 0, 0, 0)");
      sg.fillStyle = g; sg.fillRect(0, 0, G.W, G.H);
    }
    if (lan.on) {
      const { x, y } = lure(), R = lightR();
      sg.globalCompositeOperation = "destination-out";
      const hole = sg.createRadialGradient(x, y, R * 0.12, x, y, R);
      // (by day the page underneath is pale, so the light lets less of it through)
      const cut = light ? 0.72 : 1;
      hole.addColorStop(0, `rgba(0, 0, 0, ${cut})`); hole.addColorStop(0.45, `rgba(0, 0, 0, ${cut * 0.75})`); hole.addColorStop(1, "rgba(0, 0, 0, 0)");
      sg.fillStyle = hole;
      sg.fillRect(x - R, y - R, R * 2, R * 2);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(shade, 0, 0, canvas.width, canvas.height);
    ctx.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
    if (lan.on) {
      // its lures, glowing, with a warm haze around them
      const { x, y } = lure(), R = lightR(), glow = ctx.createRadialGradient(x, y, 0, x, y, R * 0.6);
      glow.addColorStop(0, "rgba(242, 207, 91, 0.16)"); glow.addColorStop(1, "rgba(242, 207, 91, 0)");
      ctx.fillStyle = glow; ctx.fillRect(x - R, y - R, R * 2, R * 2);
      lanPose().lures.forEach((l, i) => {
        const r = G.cw * (i ? 2.5 : 3.5), g = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, r);
        g.addColorStop(0, "rgba(255, 236, 150, 0.55)"); g.addColorStop(1, "rgba(255, 236, 150, 0)");
        ctx.fillStyle = g; ctx.fillRect(l.x - r, l.y - r, r * 2, r * 2);
        ctx.fillStyle = "#f2cf5b";
        ctx.fillText("@", Math.floor(l.x / G.cw) * G.cw, Math.floor(l.y / G.ch) * G.ch);
      });
    }
    // (the enormous one's eye catches the light now and then, even out in the dark)
    const eye = whaleEye(top, H);
    if (whale.x != null && Math.sin(tick * 0.05) > 0.92 && !lit(eye.x, eye.y, 1.1)) {
      ctx.fillStyle = light ? "#f4f1e8" : "#cfd5c8";
      ctx.fillText("o", Math.floor(eye.x / G.cw) * G.cw, Math.floor(eye.y / G.ch) * G.ch);
    }
  }

  /* ---------- The light from above: sunbeams by day, gold ones at sunset, a little silver from
     the moon at night (none on a moonless one), dulled when it's cloudy over Ann Arbor ---------- */
  const isLight = () => document.documentElement.dataset.theme === "light";
  const mix = (a, b, t) => (Math.round(a[0] + (b[0] - a[0]) * t) << 16) | (Math.round(a[1] + (b[1] - a[1]) * t) << 8) | Math.round(a[2] + (b[2] - a[2]) * t);
  function readBg() {
    sg.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim() || "#000";
    const h = sg.fillStyle.startsWith("#") ? sg.fillStyle : "#000000";
    bg = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  }
  function skyLight() {
    const w = lightOf(sun.alt), moonlit = moon.alt > 0 ? moon.lit : 0, c = [0, 0, 0];
    const parts = [[w.day, [255, 244, 210], 1], [w.gold, [255, 182, 104], 0.85], [w.blue, [150, 170, 236], 0.3], [w.night, [200, 214, 244], 0.5 * moonlit]];
    let sum = 0, s = 0;
    for (const [wt, col, str] of parts) { sum += wt; s += wt * str; col.forEach((v, i) => { c[i] += v * wt; }); }
    const dull = wx && ["cloudy", "fog", "rain", "snow", "storm"].includes(wx.kind) ? 0.6 : 1;
    // (on a pale page the light has to be darker than the page to show)
    return { c: c.map((v) => (v / (sum || 1)) * (isLight() ? 0.6 : 1)), s: (s / (sum || 1)) * dull };
  }
  const shaft = () => (sun.az < 0 ? 0.3 : -0.3);
  // Refraction shifts the focus of each shaft as the surface rolls.
  const focusAt = (b, t) => .83 + .17 * Math.sin(b.ph * 3 + t * .065);
  // (they reach further down through a spring)
  const reach = () => (town().id === "tx" ? 0.5 : 0.36);
  function drawBeams(row0, floor, t, sl) {
    if (sl.s < 0.04) return;
    const end = floor * reach(), slope = shaft();
    for (const b of beams) for (let y = 0; y < G.rows; y++) {
      const wy = row0 + y;
      if (wy < 2 || wy > end) continue;
      const fade = (1 - wy / end) ** 1.4 * sl.s * focusAt(b, t), cx = b.x + slope * wy + Math.sin(t * 0.025 + b.ph) * 2 * (wy / end);
      for (let x = Math.floor(cx - b.w); x <= cx + b.w; x++) {
        const v = fade * (1 - Math.abs(x - cx) / (b.w + 0.5));
        // Keep each mote anchored in the water as its brightness rises and falls.
        const seed = (Math.imul(x, 73856093) ^ Math.imul(Math.floor(wy), 19349663)) >>> 0;
        if (seed % 1000 > 4 + 40 * v || Math.sin(t * .075 + seed % 47) < -.2) continue;
        G.dot(x, y * 2, mix(bg, sl.c, 0.3 + 0.6 * v));
      }
    }
  }
  // (and the shafts themselves, a soft glow behind the motes)
  function drawShafts(top, H, t, sl) {
    const endRow = (H * reach()) / G.ch, endY = endRow * G.ch - top;
    if (sl.s < 0.04 || endY < 0) return;
    const slope = shaft(), day = isLight(), [r, g, b] = day ? [255, 251, 238] : sl.c.map(Math.round), y0 = G.ch - top;
    ctx.save();
    ctx.globalCompositeOperation = day ? "source-over" : "lighter";
    for (const bm of beams) {
      const sway = Math.sin(t * 0.025 + bm.ph) * 2, x0 = (bm.x + slope) * G.cw, x1 = (bm.x + slope * endRow + sway) * G.cw, w0 = bm.w * G.cw * 0.6, w1 = bm.w * G.cw * 1.6;
      const gr = ctx.createLinearGradient(0, y0, 0, endY);
      gr.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${((day ? (town().id === "tx" ? .24 : .14) : .05) * sl.s * focusAt(bm, t)).toFixed(3)})`); gr.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      ctx.fillStyle = gr;
      for (const width of [.55, 1.15, 2]) {
        ctx.beginPath();
        ctx.moveTo(x0 - width * w0, y0); ctx.lineTo(x0 + width * w0, y0);
        ctx.lineTo(x1 + width * w1, endY); ctx.lineTo(x1 - width * w1, endY);
        ctx.closePath(); ctx.fill();
      }
    }
    ctx.restore();
  }
  // Everyone in the dive keeps out of everyone else's way (see space.js), y counting down the whole dive
  function roomy(top, H) {
    const list = shoals.bodies(top), near = (y) => Math.abs(y - top - G.H / 2) < G.H * 1.3;
    const add = (mind, x, y, w, h, vx, mass, move, close = null, full = false) => { if (near(y) && x > -w && x < G.W + w) list.push({ x, y, rx: w / 2, ry: h / 2, vx, mass, move, close, full, mind }); };
    const boxed = (mind, b, vx = 0) => b && add(mind, b[0] + b[2] / 2, top + b[1] + b[3] / 2, b[2], b[3], vx, Infinity);
    for (const m of swimmers) {
      if (!m.def.base || m.gone) continue;
      const w = width(m), h = m.def.h * m.size * k, act = m.act, busy = meet && (meet.v === m || meet.h === m), big = m.loop ? Math.max(w, h) : h;
      add(m, m.x + w / 2 + (act ? act.x : 0), m.depth * H + m.off + Math.sin(m.ph) * m.bob * k + (m.hopY || 0) + (act ? act.y : 0), w, big, m.hold ? 0 : (m.v || 0) + m.vx, m.hold ? Infinity : w * h,
        (dx, dy) => { m.x += dx; m.off += dy; if (!m.away && !busy) m.give = (m.give || 0) + dy; }, busy ? meet : act ? "act" : null, m.def === CHINCHOU);
    }
    if (lan.on) {
      const P = lanPose(), w = LANTURN.w * P.s, h = LANTURN.h * P.s;
      add(lan, P.x0 + w / 2, top + P.y0 + h / 2, w, h, lan.vx, w * h, (dx, dy) => nudge(lan, "x", "y", dx, dy), "deep");
      if (whale.x != null) { const [x, y, ww, wh] = whaleBox(top, H); add(whale, x + ww / 2, top + y + wh / 2, ww, wh, 0, Infinity, null, "deep", true); }
    }
    boxed(kyo, kyo.box, -kyo.v);
    boxed(secrets.pool, secrets.pool.body || secrets.clearing());
    for (const [w, b] of wrecks.bodies()) boxed(w, b);
    boxed(ruin, ruin.door.seen ? ruin.door.box : null);
    boxed(wrecks, wrecks.card()); // (nobody swims in behind a hologram, where they couldn't be reached)
    for (const b of secrets.balls) if (!b.done) add(b, b.x * G.cw, (b.wy - 1) * G.ch, 44 * k, 40 * k, 0, Infinity);
    const S = fishy.school;
    if (S) add(S, S.x + S.w / 2, S.y + S.h / 2, S.w, S.h, S.dir * 2 * k, S.w * S.h, (dx, dy) => { S.x += dx; S.y += dy; });
    else if (!fishy.gather) for (const f of fishy.solos) add(f, f.x + soloW() / 2, f.y, soloW(), 34, f.vx, 1700, (dx, dy) => nudge(f, "x", "y", dx, dy));
    for (const m of wild) add(m, m.x + m.w / 2, m.y + m.h / 2, m.w, m.h, m.t < 12 ? 0 : m.dir * k, m.t < 12 || m.name === "CLAMPERL" ? Infinity : m.w * m.h, (dx, dy) => { m.x += dx; m.y += dy; }, null, m.name === "CHINCHOU");
    keepApart(list, k, 30, H - 3 * G.ch, !reduceMotion.matches);
  }
  // Ripples of light wobbling across the sand
  const caustic = (x, t) => Math.sin(x * 0.23 + t * 0.07) + Math.sin(x * 0.11 - t * 0.05 + 1.3) + Math.sin(x * 0.41 + t * 0.09 + 2.1);

  /* ---------- Plankton: specks all through the twilight and the dark that light up blue-green
     where the water's stirred (your pointer, LANTURN's light), then fade, leaving a trail ---------- */
  const darkAt = (y, top, H) => {
    const { a0, a1, b0, b1 } = band(top, H);
    return y < a0 ? 0 : y < a1 ? (y - a0) / (a1 - a0) : y < b0 ? 1 : y < b1 ? 1 - (y - b0) / (b1 - b0) : 0;
  };
  function stepPlankton(top) {
    const R = Math.max(48, 80 * k), stir = ptr && ptr.fresh ? ptr : null, L = lan.on ? lure() : null, LR = lightR() * 0.55;
    if (ptr) ptr.fresh = false;
    const radius = pulse ? (tick-pulse.start)*94/12+8 : 0;
    const by = around.map((b) => ({ x: b.x, y: b.y - top, rx: b.w / 2 + 26 * k, ry: b.h / 2 + 22 * k })).filter((b) => b.y > -G.H * 0.3 && b.y < G.H * 1.3);
    for (const p of plankton) {
      p.x += Math.sin(tick * 0.011 + p.ph) * 0.03; p.y += Math.cos(tick * 0.009 + p.ph) * 0.02;
      p.g *= 0.92;
      if (Math.random() < 0.0006) p.g = Math.max(p.g, 0.55); // (now and then one flickers on its own)
      const px = p.x * G.cw, py = p.y * G.ch - top;
      if (pulse && Math.abs(py - pulse.y + top) < 115 &&
          Math.abs(Math.hypot(px-pulse.x, py-pulse.y+top)-radius)<10) p.g=1;
      if (stir) { const d = Math.hypot(px - stir.x, py - stir.y); if (d < R) p.g = Math.max(p.g, 1 - (d / R) * 0.6); }
      if (py > -20 && py < G.H + 20) for (const b of by) { const u = (px - b.x) / b.rx, v = (py - b.y) / b.ry; if (u * u + v * v < 1) p.g = Math.max(p.g, 0.75 + 0.25 * Math.sin(p.ph)); }
      if (L) { const d = Math.hypot(px - L.x, py - L.y); if (d < LR) p.g = Math.max(p.g, 0.45 * (1 - d / LR)); }
    }
  }
  // (over the dark, so it shows there)
  function drawPlankton(top, H) {
    const day = isLight();
    const rows = H / G.ch, on = around.map((b) => ({ x: b.x, y: b.y - top, rx: b.w * 0.45, ry: b.h * 0.45 }));
    let was = null;
    for (const p of plankton) {
      const y = p.y * G.ch - top;
      if (y < -G.ch || y > G.H) continue;
      // (in the twilight some of it glows faintly all the time, twinkling)
      const g = Math.max(p.g, p.a * (0.55 + 0.45 * Math.sin((tick + sub) * 0.05 + p.ph * 3)) * (p.y < rows * 0.62 ? 1 : 0.35));
      if (g < 0.05 || on.some((b) => ((p.x * G.cw - b.x) / b.rx) ** 2 + ((y - b.y) / b.ry) ** 2 < 1)) continue; // (behind whoever's there)
      const tone = day && darkAt(y, top, H) < 0.5 ? "#008074" : "#82ffde";
      if (tone !== was) ctx.fillStyle = was = tone;
      ctx.globalAlpha = Math.min(1, g);
      ctx.fillRect(Math.floor(p.x) * G.cw, Math.floor(y / G.ch * 2) * G.ch / 2, g > 0.75 ? G.cw : G.cw / 2, g > 0.75 ? G.ch / 2 : G.ch / 4);
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- The little things down here: a reef of rock ledges with kelp up both sides,
     coral and shells on the sand, an old anchor, and a KRABBY. (Only Pokémon swim here) ---------- */
  const FLOOR = {
    fan: { rows: ["\\ | /", " \\|/ ", "  |  "], c: [236, 108, 92] },
    tube: { rows: ["o    ", "|| o ", "|| | "], c: [176, 126, 226] },
    weed: { rows: [" ) ", "( (", " ) "], c: [120, 190, 110] },
    star: { rows: ["*"], c: [255, 150, 80], sand: true },
    shell: { rows: ["@"], c: [234, 204, 176], sand: true },
  };
  const ANCHOR = ["  O  ", "--+--", "  |  ", "\\_|_/"];
  const KRABBY = ["(\\/)(o,,o)(\\/)", "(/\\)(o,,o)(/\\)"];
  function stepCritters(top) {
    const near = (x, y, rx, ry) => ptr && ptr.fresh && Math.abs(ptr.x / G.cw - x) < rx && Math.abs((top + ptr.y) / G.ch - y) < ry;
    // KRABBY: scuttling along the sand, stopping now and then, hurrying off if you come close
    const fy = section.offsetHeight / G.ch - 4;
    if (near(crab.x + 7, fy, 16, 4) && !crab.scare) { crab.scare = 20; crab.rest = 0; crab.dir = ptr.x / G.cw > crab.x + 7 ? -1 : 1; }
    if (crab.rest > 0) crab.rest--;
    else {
      crab.x += crab.dir * (crab.scare ? 1.1 : 0.3);
      if (crab.scare) crab.scare--;
      else if (Math.random() < 0.012) crab.rest = rnd(20, 60);
      if (Math.random() < 0.004) crab.dir = -crab.dir;
    }
    if (crab.x < 0) crab.dir = 1;
    if (crab.x > G.cols - 15) crab.dir = -1;
  }
  const stamp = (rows, x, base, c) => rows.forEach((r, i) => { for (let j = 0; j < r.length; j++) if (r[j] !== " ") G.putRgb(x + j, base - rows.length + 1 + i, r[j], c); });
  function drawCritters(row0, fy, t) {
    if (fy - 8 > G.rows) return;
    for (const b of floorBits) {
      const f = FLOOR[b.kind], c = mix(bg, f.c, 0.8);
      stamp(f.rows, b.x, f.sand ? fy - 3 : fy - 4, c);
    }
    stamp(ANCHOR, Math.round(G.cols * 0.16), fy - 4, mix(bg, [150, 160, 168], 0.7));
    stamp([KRABBY[crab.rest ? 0 : Math.floor(t / 3) % 2]], Math.round(crab.x), fy - 4, mix(bg, [236, 96, 76], 0.9));
  }

  /* ---------- The reef: rock walls up both sides through the twilight, stepping out into
     ledges, with coral on the ledges and kelp swaying up off them. Some of the kelp is in
     front of the Pokémon, so they weave through it ---------- */
  let reef = null;
  // How far the rock reaches in from one side (0 left, 1 right) at a row of the dive
  const reefAt = (wy, side) => { if (!reef) return 0; const i = Math.round(wy) - reef.r0; return i >= 0 && i < reef.w[side].length ? reef.w[side][i] : 0; };
  function buildReef() {
    const rows = section.offsetHeight / G.ch, size = [G.cols, G.rows, rows].join();
    if (reef?.size === size) return;
    const r0 = Math.round(rows * 0.244), r1 = Math.round(rows * 0.6), most = G.cols * (G.W < 760 ? 0.1 : 0.13);
    const w = [[], []], ledges = [], kelps = [];
    for (const side of [0, 1]) {
      // (terraces: a shelf holds its width for a stretch, then the rock steps out into a
      // ledge or slopes back in, with a little roughness all the way down)
      let shelf = 2, cur = 2, next = rnd(4, 10);
      for (let wy = r0; wy < r1; wy++) {
        const edge = Math.min(1, (wy - r0) / 12, (r1 - wy) / 16), cap = Math.max(2, most * edge);
        if (--next <= 0) { shelf = Math.max(2, Math.min(cap, cap * (0.3 + Math.random() * 0.7))); next = rnd(10, 22); }
        const was = cur;
        cur = shelf > cur ? shelf : Math.max(shelf, cur - 1.4);
        cur = Math.min(cap, cur);
        const now = Math.max(1, Math.round(cur + (Math.random() < 0.3 ? rnd(-1, 1) : 0)));
        if (now - Math.round(was) >= 3) ledges.push({ side, wy, from: Math.round(was), to: now });
        w[side].push(now);
      }
    }
    // (seaweed beds on the widest ledges: at least three of them)
    const wide = ledges.filter((l) => l.to - l.from >= 7).sort(() => Math.random() - 0.5);
    beds = [];
    wide.forEach((l, i) => {
      if (i >= 3 && Math.random() < 0.4) return;
      l.bed = true;
      const span = l.to - l.from - 2, x0 = l.side ? G.cols - l.to + 1 : l.from + 1;
      beds.push(makeBed(x0, span, l.wy - 1));
    });
    beds.push(makeBed(Math.round(G.cols * 0.55), Math.max(10, Math.round(G.cols * 0.05)), Math.round(rows) - 4));
    for (const l of ledges) {
      if (l.bed) continue;
      const n = Math.random() < 0.55 ? 1 : Math.random() < 0.5 ? 2 : 0, span = l.to - l.from;
      for (let i = 0; i < n; i++) {
        const off = l.from + 1 + Math.floor(Math.random() * Math.max(1, span - 2));
        kelps.push({ x: l.side ? G.cols - 1 - off : off, wy: l.wy - 1, h: rnd(14, 34), ph: Math.random() * 6, front: Math.random() < 0.4 });
      }
      l.coral = Math.random() < 0.7 ? ["fan", "tube", "weed"][rnd(0, 2)] : null;
      l.cx = l.from + Math.floor(Math.random() * Math.max(1, span - 5));
    }
    reef = { size, r0, w, ledges, kelps };
  }
  function drawKelp(row0, t, front) {
    if (!reef) return;
    const day = isLight(), tx = town().id === "tx", stem = tx ? (day ? 0x3f9a58 : 0x2f8058) : day ? 0x2c705a : 0x267464, leaf = tx ? (day ? 0xa8d468 : 0x86bc6c) : day ? 0x549e70 : 0x60b882;
    for (const kp of reef.kelps) {
      if (kp.front !== front) continue;
      const base = Math.round(kp.wy - row0);
      if (base - kp.h > G.rows || base < 0) continue;
      // A passing body folds the fronds downstream, the base stays rooted.
      const tip = (kp.wy-kp.h)*G.ch;
      const body = !reduceMotion.matches && around.find(b =>
        Math.abs(b.x-kp.x*G.cw)<b.w*.52 && Math.abs(b.y-tip)<b.h*.6);
      const drift = body ? (body.dir||1)*4*Math.cos((body.x-kp.x*G.cw)*3/body.w) : 0;
      for (let j = 1, n = kp.h * 2; j <= n; j++) {
        const x = kp.x + Math.round((Math.sin(t * 0.07 + kp.ph + j * 0.15)*3 + drift) * (j/n)), Y = base * 2 - j;
        G.dot(x, Y, j > n - 5 ? leaf : stem);
        if (tx) { if (j < n * 0.8) G.dot(x + 2, Y, j > n * 0.8 - 5 ? leaf : stem); continue; } // (wild rice: ribbons, two by two)
        // (a blade off to either side in turn, two cells and a tip)
        if (j % 8 === 4 && j < n - 4) { const s = j % 16 === 4 ? 1 : -1; G.dot(x + s, Y, leaf); G.dot(x + s * 2, Y, leaf); G.dot(x + s * 3, Y - 1, leaf); }
      }
    }
  }

  /* ---------- Under the surface: ripples of light wobbling over everything up there ---------- */
  const unpack = (n) => [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  /* ---------- The water itself: streaks of light near the surface that thin out on the way
     down, and marine snow sinking through the rest. The snow's in two depths, small faint flakes
     far off that pass slowly as you sink and brighter ones close by that pass quicker ---------- */
  function drawWater(row0, floor, t) {
    const day = isLight(), top = row0 * G.ch, bodies = around.map((b) => ({ ...b, y: b.y - top })).filter((b) => b.y + b.h > -60 && b.y - b.h < G.H + 60);
    // (the pointer parts it too, for as long as it's about)
    const here = ptr && !reduceMotion.matches ? Math.min(1, (5000 - (performance.now() - ptr.t)) / 1000) : 0;
    if (here > 0.05) bodies.push({ x: ptr.x, y: ptr.y, w: 19 * G.cw * here, h: 9 * G.ch * here, dir: 0 });
    water({ row0, floor, t, day, bodies });
    const tall = G.rows + 4, wide = G.cols;
    for (const f of snow) {
      const y = ((((f.y + t * f.v - row0 * f.par) % tall) + tall) % tall) - 2, d = (row0 + y) / floor;
      if (f.show > (d - 0.12) * 3.2) continue;
      let x = (((f.x + Math.sin(t * 0.021 + f.ph) * (f.near ? 3 : 1.6) + Math.sin(y * 0.16 + t * 0.031) * 1.2 + t * 0.012) % wide) + wide) % wide;
      // Loose grains spiral around the finger as it stirs the water.
      let lift=0;
      if (here>0 && f.near) {
        const dx=x-ptr.x/G.cw,dy=(y-ptr.y/G.ch)*2;
        const pull=Math.max(0,1-Math.hypot(dx,dy)/19)*here;
        x-=dy*pull; lift=dx*pull*.5;
      }
      // (each one catches the light as it turns over)
      const turn = Math.sin(t * 0.045 + f.ph * 5) > 0.55, pale = day && d < 0.45, dark = d > DARK[0];
      G.putRgb(x, y+lift, f.near ? (turn ? "," : "'") : ".", f.near ? (pale ? 0xf4fffb : turn || dark ? 0xc6dfe8 : 0x6f94a8) : pale ? 0xc4e9e6 : dark ? 0x7f9fb4 : 0x3d5f7c);
    }
  }
  function shimmer(row0, floor, t, sl) {
    if (sl.s < 0.04) return;
    const end = floor * 0.42, lit = isLight() ? [255, 252, 240] : sl.c, [[sa, ca], [, ], [sb, cb], [sc, cc]] = waves;
    for (let y = 0; y < G.rows; y++) {
      const wy = row0 + y;
      if (wy > end) break;
      const fade = (1 - wy / end) * sl.s;
      const a = wy * 0.37 + t * 0.12, b = -wy * 0.29 - t * 0.09, c = wy * 0.07 + t * 0.05;
      const as = Math.sin(a), ac = Math.cos(a), bs = Math.sin(b), bc = Math.cos(b), cs = Math.sin(c), cn = Math.cos(c);
      for (let x = 0; x < G.cols; x++) {
        const q = sb[x] * ac + cb[x] * as + sa[x] * bc + ca[x] * bs + sc[x] * cn + cc[x] * cs;
        if (q < 1.3) continue;
        const p = G.peek(x, y);
        if (!p || p.c === 32) continue;
        G.putRgb(x, y, String.fromCharCode(p.c), mix(unpack(p.n), lit, Math.min(0.65, (q - 1.3) * 0.7) * fade));
      }
    }
  }

  /* ---------- Seaweed: the tall grass of the sea. Beds of it grow on the reef's ledges (and
     one on the sand); brushing through a bed rustles it, and sometimes a wild Pokémon pops
     out, like in the games: mostly CLAMPERL, often CORSOLA, now and then a rare RELICANTH ---------- */
  const WILD = [[CLAMPERL, "CLAMPERL", 60, 58], [CORSOLA, "CORSOLA", 32, 66], [RELICANTH, "RELICANTH", 8, 96]];
  const WILD_LINE = {
    CLAMPERL: "A wild CLAMPERL appeared! It's peeking out of its shell.",
    CORSOLA: "A wild CORSOLA appeared!",
    RELICANTH: "Whoa! A wild RELICANTH appeared! It's said to have stayed the same for a hundred million years.",
  };
  let beds = [], wild = [];
  function makeBed(x0, w, wy) {
    return { x0, w, wy, rustle: 0, cool: 0, blades: Array.from({ length: w }, () => ({ h: rnd(3, 6), ph: Math.random() * 6 })) };
  }
  const bedTop = (b) => b.wy - 7;
  function stepSeaweed(top) {
    for (const b of beds) {
      if (b.rustle) b.rustle--;
      if (b.cool) b.cool--;
      if (!ptr || !ptr.fresh) continue;
      const px = ptr.x / G.cw, py = (top + ptr.y) / G.ch;
      if (px < b.x0 - 1 || px > b.x0 + b.w + 1 || py < bedTop(b) || py > b.wy + 1) continue;
      if (!b.rustle) sfx("splash", 2);
      b.rustle = 14;
      if (b.cool) continue;
      b.cool = 50;
      if (wild.length < 2 && !wild.some((m) => m.bed === b) && Math.random() < 0.38) meetWild(b, top);
    }
    for (const m of wild) {
      m.prev = { x: m.x, y: m.y };
      m.t++;
      if (m.emote && --m.emote.t <= 0) m.emote = null;
      if (m.flee) { m.x += m.dir * 7 * k; continue; }
      if (m.t < 12) m.y -= m.rise / 12; // (popping up out of the seaweed)
      else if (m.name === "CLAMPERL") { if (m.t > 110) m.y += 2.2 * k; }
      else { m.x += m.dir * (m.name === "RELICANTH" ? 0.55 : 0.8) * k; m.y += Math.sin(m.t * 0.05) * 0.4; }
    }
    // (gone once it's off screen, or back in the seaweed)
    wild = wild.filter((m) => m.x > -m.w - 60 && m.x < G.W + 60 && !(m.name === "CLAMPERL" && m.t > 140));
  }
  function meetWild(b, top) {
    let roll = Math.random() * 100, pick = WILD[0];
    for (const w of WILD) { if (roll < w[2]) { pick = w; break; } roll -= w[2]; }
    const [def, name, , px] = pick, wpx = Math.max(0.8, k) * px * (G.W < 760 ? 0.8 : 1), s = wpx / def.w;
    const cx = (b.x0 + b.w / 2) * G.cw, dir = cx < G.W / 2 ? 1 : -1;
    wild.push({ def, name, bed: b, s, w: wpx, h: def.h * s, x: cx - wpx / 2, y: b.wy * G.ch - def.h * s * 0.35, rise: def.h * s * 0.55, dir, t: 0, emote: { mark: "!", t: 16 }, flee: false });
    say(WILD_LINE[name], 4200);
    sfx("bite");
  }
  function drawWild(top, t) {
    for (const m of wild) {
      const flip = m.def.faces ? m.dir < 0 : m.dir > 0;
      m.box = G.actor(m.def, blendPose(m, "x"), blendPose(m, "y") - top + Math.sin(t * 0.12 + m.w) * 2, m.s, { t }, { flip, rot: Math.sin(t * 0.08) * 0.04 });
    }
  }
  function drawSeaweed(row0, t) {
    const day = isLight(), stem = day ? [40, 110, 84] : [44, 122, 98], tip = day ? [78, 162, 116] : [110, 200, 158];
    for (const b of beds) {
      const base = Math.round(b.wy - row0);
      if (base < -2 || base - 8 > G.rows) continue;
      b.blades.forEach((bl, c) => {
        const shake = b.rustle ? 1 + b.rustle / 6 : 1, n = Math.round(bl.h * 2) - (c % 2) * 3;
        for (let j = -1; j <= n; j++) {
          const sway = Math.round(Math.sin(t * (b.rustle ? 0.5 : 0.09) + bl.ph + j * 0.25) * (Math.max(0, j) / n) * shake);
          G.dot(b.x0 + c + sway, base * 2 - j, mix(bg, j >= n - 2 ? tip : stem, b.rustle ? 0.95 : c % 3 ? 0.84 : 0.66));
        }
      });
    }
  }

  /* ---------- WISHIWASHI: a few tiny ones drift around the reef. Hold still near them (or tap
     close by on a phone) and they swim together into their School form, like in the games;
     after a while, or a second click, the school breaks up again ---------- */
  const fishy = { solos: [], school: null, still: 0, at: null, gather: null };
  const soloW = () => 58 * Math.max(0.8, k);
  function makeSolos(n, cx, cy, spread) {
    return Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2 + Math.random();
      return { x: cx + Math.cos(a) * spread, y: cy + Math.sin(a) * spread * 0.5, vx: Math.cos(a) * 3 * k, vy: Math.sin(a) * 1.5 * k, ph: Math.random() * 6 };
    });
  }
  function placeFishy() {
    const H = section.offsetHeight;
    if (fishy.home && fishy.home.H === H) return;
    fishy.home = { x: G.W * (0.3 + Math.random() * 0.4), y: H * (0.38 + Math.random() * 0.12), H };
    fishy.school = null; fishy.gather = null;
    fishy.solos = makeSolos(G.W < 520 ? 4 : 6, fishy.home.x, fishy.home.y, 60 * k);
  }
  const near = (p, top) => fishy.solos.filter((f) => Math.hypot(f.x + soloW() / 2 - p.x, f.y - (top + p.y)) < 120 * Math.max(0.8, k)).length;
  function gatherFishy(p, top) {
    if (fishy.school || fishy.gather || fishy.solos.length < 3) return;
    fishy.gather = { x: p.x, y: top + p.y, t: 0 };
    // (with motion reduced nothing swims over, so the school just forms)
    if (reduceMotion.matches) { formSchool(fishy.gather); return; }
    say("The WISHIWASHI are gathering...", 2000);
  }
  function stepFishy(top) {
    const S = fishy.school;
    for (const f of fishy.solos) fishyMove(f);
    if (S) {
      fishyMove(S);
      S.prev = { x: S.x, y: S.y };
      S.t++;
      if (S.emote && --S.emote.t <= 0) S.emote = null;
      // Swimming in surges with each beat of the tail, rising and dipping as it goes; at the
      // edge (or now and then, on a whim) it squashes round to face the other way
      if (S.turn) { if (--S.turn === 6) S.dir *= -1; }
      else {
        S.x += S.dir * (0.8 + Math.max(0, Math.sin(S.t * 0.22)) * 2.6) * k;
        const edge = (S.dir < 0 && S.x < 10) || (S.dir > 0 && S.x + S.w > G.W - 10);
        if (edge || (S.t > 30 && Math.random() < 0.008)) S.turn = 12;
      }
      S.vy = Math.sin(S.t * 0.07) * 1.4 * k;
      S.y += S.vy;
      for (const f of S.ring) f.a += f.v;
      if (S.t % 6 === 0) bubbles.push({ x: (S.x + S.w * (S.dir > 0 ? 0.1 : 0.9)) / G.cw, y: (S.y + S.h * 0.45) / G.ch, v: 0.45, life: 22 });
      if (S.t > 150) scatterFishy();
      return;
    }
    // (holding still beside them: a second and a half, then they come)
    if (ptr && performance.now() - ptr.t < 4000 && near(ptr, top) >= 3) {
      fishy.still = fishy.at && Math.hypot(ptr.x - fishy.at.x, ptr.y - fishy.at.y) < 6 ? fishy.still + 1 : 0;
      fishy.at = { x: ptr.x, y: ptr.y };
      if (fishy.still >= 18) gatherFishy(ptr, top);
    } else fishy.still = 0;
    const g = fishy.gather, home = fishy.home;
    if (g) g.t++;
    home.x += Math.sin(tick * 0.004) * 0.6 * k;
    home.x = Math.max(G.W * 0.1, Math.min(G.W * 0.9, home.x));
    for (const f of fishy.solos) {
      const tx = g ? g.x : home.x + Math.sin(tick * 0.02 + f.ph) * 70 * k, ty = g ? g.y : home.y + Math.cos(tick * 0.017 + f.ph * 2) * 30 * k;
      const pull = g ? 0.06 : 0.008;
      f.vx = f.vx * 0.94 + (tx - f.x) * pull;
      f.vy = f.vy * 0.94 + (ty - f.y) * pull;
      f.x += f.vx; f.y += f.vy;
    }
    if (g && (g.t > 30 || fishy.solos.every((f) => Math.hypot(f.x - g.x, f.y - g.y) < 24 * k))) formSchool(g);
  }
  function formSchool(g) {
    const def = WISHIWASHI_SCHOOL, w = Math.min(G.W * 0.45, 300 * Math.max(0.8, k)), s = w / def.w, h = def.h * s;
    fishy.gather = null;
    fishy.solos = [];
    // (and a few stragglers keep circling it, in front and behind)
    const ring = Array.from({ length: G.W < 520 ? 5 : 8 }, (_, i) => ({ a: (i / (G.W < 520 ? 5 : 8)) * Math.PI * 2, v: (0.05 + Math.random() * 0.03) * (i % 3 ? 1 : -1), r: 0.9 + Math.random() * 0.25 }));
    fishy.school = { x: Math.max(10, Math.min(G.W - w - 10, g.x - w / 2)), y: g.y - h / 2, w, h, s, dir: g.x < G.W / 2 ? 1 : -1, t: 0, vy: 0, turn: 0, ring, hits: 0, emote: reduceMotion.matches ? null : { mark: "!", t: 18 } };
    say("The WISHIWASHI formed a school!", 3600);
    sfx("cry", "wishiwashi");
    burst([fishy.school.x, g.y - depthAt().top - h / 2, w, h], 14, depthAt().top);
  }
  function scatterFishy() {
    const S = fishy.school;
    fishy.school = null;
    fishy.solos = makeSolos(G.W < 520 ? 4 : 6, S.x + S.w / 2, S.y + S.h / 2, 30 * k);
    for (const f of fishy.solos) { f.vx *= 3; f.vy *= 3; }
    fishy.home.x = S.x + S.w / 2; fishy.home.y = S.y + S.h / 2;
    say("The school scattered!");
    sfx("bubble");
  }
  // A real Pokédex entry, once per click (not again for clicks while it's still on its way)
  const dexBusy = new Set();
  function dexSay(id, name) {
    const until = say.until || 0; // (something said while it loads isn't talked over)
    if (dexBusy.has(id)) return;
    dexBusy.add(id);
    dexEntry(id).then((t) => { dexBusy.delete(id); if ((say.until || 0) === until) say(name + ": " + t, 5200); });
  }
  // Clicked: a little one squirts and the rest scatter from it; the school blasts, and a second click breaks it up
  function clickFishy(f) {
    const S = fishy.school;
    if (reduceMotion.matches) { dexSay(746, "WISHIWASHI"); return; }
    if (S && ++S.hits >= 2) { scatterFishy(); return; }
    const c = S || f, x = S ? S.x + S.w / 2 : f.x + soloW() / 2;
    if (!c.mv || c.mv.n > MOVES[c.mv.name][0] * 0.62) { c.turnNo = (c.turnNo || 0) + 1; c.mv = { name: S ? "HYDRO PUMP" : c.turnNo % 2 ? "WATER GUN" : "AQUA TAIL", n: 0, loud: true }; used("WISHIWASHI", c.mv.name, 746); }
    const way = x < G.W / 2 ? 1 : -1;
    if (S) { if (!S.turn) S.dir = way; S.emote = { mark: "!", t: 18 }; } else { f.face = way; for (const o of fishy.solos) if (o !== f) { const d = Math.hypot(o.x - f.x, o.y - f.y) || 1; o.vx += ((o.x - f.x) / d) * 7 * k; o.vy += ((o.y - f.y) / d) * 5 * k; } }
    sfx("bubble"); burst(c.box, S ? 10 : 5, depthAt().top);
  }
  const fishyMove = (o) => { if (o.mv && ++o.mv.n >= MOVES[o.mv.name][0]) o.mv = null; };
  // One of the little ones, middle at (cx, cy)
  function littleFish(cx, cy, w, dir, t, ph, mv, pitch = 0) {
    const s = w / WISHIWASHI.w, h = WISHIWASHI.h * s, d = dir > 0 ? 1 : -1;
    return G.actor(WISHIWASHI, cx - w / 2 + (mv ? mv.x * w * d : 0), cy - h / 2 + (mv ? mv.y * h : 0), s, { t }, { flip: dir > 0, rot: pitch * d + Math.sin(t * 0.13 + ph) * 0.05 + (mv ? mv.r * d : 0), mid: true, sx: (0.82 + 0.18 * Math.abs(dir)) * (mv ? mv.sx : 1), sy: mv ? mv.sy : 1, wave: { amt: WISHIWASHI.w * 0.1, ph: t * 0.75 + ph } });
  }
  function drawFishy(top, t) {
    if (!WISHIWASHI.base) return;
    const S = fishy.school, body = (o) => o.mv && moveBody(o.mv.name, o.mv.n + (t % 1));
    if (!S) for (const f of fishy.solos) {
      const y = f.y - top;
      f.look = (f.look ?? 1) + (((f.mv && f.face) || (f.vx > 0 ? 1 : -1)) - (f.look ?? 1)) * 0.12;
      f.box = y < -60 || y > G.H + 60 ? null : littleFish(f.x + soloW() / 2, y + Math.sin(t * 0.2 + f.ph) * 2, soloW(), f.look, t, f.ph, body(f), Math.max(-0.4, Math.min(0.4, f.vy * 0.07 / k)));
    }
    const ring = (back) => { for (const f of S.ring) if (Math.sin(f.a) < 0 === back) littleFish(S.x + S.w / 2 + Math.cos(f.a) * S.w * 0.6 * f.r, S.y - top + S.h / 2 + Math.sin(f.a) * S.h * 0.55 * f.r, soloW() * 0.7, -Math.sin(f.a) * f.v > 0 ? 1 : -1, t, f.a * 3); };
    if (S) {
      ring(true);
      const mv = body(S), y = blendPose(S, "y") - top;
      // (breathing in and out; squashed thin halfway through a turn)
      const breathe = Math.sin(t * 0.18) * 0.04, turn = S.turn ? 0.8 + 0.2 * Math.abs(Math.cos((Math.PI * (12 - S.turn)) / 12)) : 1;
      const rot = Math.max(-0.12, Math.min(0.12, S.vy * 0.06)) * (S.dir > 0 ? 1 : -1);
      S.box = G.actor(WISHIWASHI_SCHOOL, blendPose(S, "x"), y, S.s, { t }, { flip: S.dir > 0, rot: rot + (mv ? mv.r * S.dir : 0), sx: (1 - breathe * 0.6) * turn * (mv ? mv.sx : 1), sy: (1 + breathe) * (mv ? mv.sy : 1) });
      ring(false);
    }
  }
  const fishyAt = (p) => [fishy.school, ...fishy.solos].find((f) => f && f.box && p.x >= f.box[0] && p.x <= f.box[0] + f.box[2] && p.y >= f.box[1] && p.y <= f.box[1] + f.box[3]);

  /* ---------- Sunken ruins, where the abyss starts: an old temple front with a cave behind it (js/door.js) ---------- */
  const ruin = createDoor(view, G, { calm: () => reduceMotion.matches, light: () => isLight(), gate: secrets.gate, say: (...a) => say(...a) });
  secrets.enter = () => ruin.enter();
  let ruinSeen = false;
  function checkRuins() {
    // (RELICANTH and WAILORD each light a seal on the door once LANTURN's light has found them)
    if (whale.met) secrets.found("wailord");
    if (!secrets.gate.relicanth && shoals.boxes(RELICANTH).some((b) => lit(b[0] + b[2] / 2, b[1] + b[3] / 2, 0.8))) secrets.found("relicanth");
    const b = ruin.door.box;
    if (ruinSeen || !ruin.door.seen || b[1] < 40 || b[1] + b[3] > G.H + 20) return;
    ruinSeen = true; secrets.seen();
    banner("Sunken Ruins");
    say(`The dots over the door read: "${MSG}". Light is coming from behind it!`, 6500);
    sfx("hatch");
  }

  /* ---------- Where you are: a sign slides in with the area's name as you swim into it,
     the way the games show it, and a dark patch marks where you dove in ---------- */
  const bannerEl = section.querySelector("[data-banner]");
  // Route 28 nods to the class of 2028. Boundaries use the same world grid as reef.js.
  const PRESS = matchMedia("(hover: none)").matches ? "Tap" : "Click", SUNK = { 1: "this-pond", 2: "michillion", 3: "caleb", 4: "thermistordaq" };
  const habitats = [
    [0, "Sunlit Shallows", .053, "Four of my projects sank down here. " + PRESS + " its picture on the map to swim to one."],
    [.12, "Fan Reef", .197, "This pond is a project too. It's drawn live, right in your browser."],
    [.272, "Kelp Forest", .348, "MICHILLION: seven questions a day about U-M and Ann Arbor. Rare answers score more."],
    [.424, "Sunken Arch", .5, "CALEB: it hears something closing in too fast, and calls the brakes."],
    [.576, "Glow Vents", .652, "ThermistorDAQ: a circuit board that keeps an eye on the temperature."],
    [.728, "Quiet Abyss", .803, PRESS + " the glowing door. There's a cave behind it."],
    [.89, "Seabed", .95, "Open the golden chest, then say hi in the dome."]
  ];
  // (each place's picture and paint, on its sign and beside what's said there: css/dive.css)
  const LOOKS = ["shallows", "fans", "kelp", "arch", "vents", "abyss", "seabed"];
  const nav = document.createElement("nav");
  nav.className = "dive-nav";
  nav.setAttribute("aria-label", "Underwater route 28");
  // The way down, as a map: every stop on one line, a diamond for each project, and a marker where you are
  const route = document.createElement("ol"), short = { 0: "Shallows", 5: "Fusion cave", 6: "Seabed" }, REEFS = habitats.map((h) => h[1]);
  const called = (i) => SUNK[i] ? wrecks.list.find((w) => w.id === SUNK[i]).name : (town().id === "tx" ? SPRING : short)[i];
  const rename = () => habitats.forEach((h, i) => { h[1] = (town().id === "tx" ? SPRINGS : REEFS)[i]; });
  rename();
  route.className = "route";
  route.append(...habitats.map(([, name], i) => {
    const li = document.createElement("li"), b = document.createElement("button"), id = SUNK[i], title = id && wrecks.list.find((w) => w.id === id).name;
    b.type = "button"; b.dataset.stop = i; if (id) b.dataset.to = id; if (i === 5) b.dataset.cave = "";
    b.setAttribute("aria-label", `Stop ${i + 1}, ${name}${title || i === 5 ? ": " + (title || short[5]) : ""}`);
    b.innerHTML = `<span>${called(i)}</span>`; b.prepend(framed(id || (i === 5 ? "cave" : LOOKS[i])));
    b.onclick = () => { if (id) wrecks.wake(id); swimTo(i); };
    li.append(b);
    return li;
  }));
  const stops = [...route.querySelectorAll("button")];
  document.addEventListener("townchange", () => {
    rename(); lastGauge = "";
    stops.forEach((b, i) => {
      b.firstElementChild.nextElementSibling.textContent = called(i); b.setAttribute("aria-label", `Stop ${i + 1}, ${habitats[i][1]}${SUNK[i] || i === 5 ? ": " + called(i) : ""}`);
      if (!SUNK[i] && i !== 5) b.querySelector("canvas").replaceWith(framed(LOOKS[i]));
    });
  });
  const projects = document.createElement("a");
  projects.href = "projects.html";
  projects.textContent = "Projects →";
  projects.onclick = (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); cove.go(document.querySelector("#projects")); };
  if (up) { up.textContent = "↑ Pond"; up.className = "back-pond"; nav.append(up); }
  const resume = document.createElement("a");
  resume.href = RESUME;
  resume.textContent = "Résumé ↗";
  resume.target = "_blank";
  resume.rel = "noopener";
  resume.setAttribute("aria-label", "Résumé (PDF, opens in a new tab)");
  nav.append(route, projects, resume);
  view.append(nav);
  // Each of these folds down to a tab, to have the water to yourself. The map does it by itself, once seen
  foldable(nav, "map", "fold-map", { tab: "Map", later: 7 });
  if (hint) foldable(hint, "message box", "fold-says", { tab: "Messages" });
  if (gauge) foldable(gauge, "depth meter", "fold-depth", { tab: "Depth" });
  for (const [box, name] of [[nav, "map"], [hint, "talk"], [gauge, "tube"], [up, "lily"]]) box?.style.setProperty("--pic", painted(name));
  // How far down the middle of the view is at each stop
  const stopAt = (stop, H, height) => Math.max(0, Math.min(H-height, stop === 0 ? 0 : ((stop===5?ruin.stop(H):SUNK[stop]&&wrecks.stop(SUNK[stop],H))||habitats[stop][2])*H-height/2));
  function swimTo(stop) {
    const {H} = depthAt(), height = G.H || view.clientHeight;
    window.scrollTo({top: section.offsetTop + (stop === habitats.length - 1 ? H - height : stopAt(stop, H, height)), behavior: reduceMotion.matches ? "instant" : "smooth"});
  }
  // The pond tour (js/ride.js) swims down the same stops at its own pace, and in at the door
  let gliding = 0;
  document.addEventListener("tour-still", () => cancelAnimationFrame(gliding));
  document.addEventListener("tour-door", () => ruin.enter());
  document.addEventListener("tour-swim", ({ detail: d }) => {
    if (!initialized || section.hidden) return;
    d.ready = true; cancelAnimationFrame(gliding); if (SUNK[d.stop]) wrecks.wake(SUNK[d.stop]);
    const y0 = scrollY, t0 = performance.now(), low = G.H < 500 ? 20 : 44;
    const glide = (now) => {
      const u = d.ms ? Math.min(1, Math.max(0, (now - t0) / d.ms)) : 1, e = u * u * u * (u * (u * 6 - 15) + 10), y1 = section.offsetTop + stopAt(d.stop, depthAt().H, G.H) + (d.stop ? low : 0);
      scrollTo({ top: y0 + (y1 - y0) * e, behavior: "instant" });
      if (u < 1) gliding = requestAnimationFrame(glide); else d.done();
    };
    glide(t0);
  });
  const habitatAt = f => Math.max(0, habitats.findLastIndex(([limit]) => f >= limit));
  let currentStop = -1, shining = null;
  let area = "", areaNext = "", areaT = 0;
  function banner(name,stop=currentStop) {
    if (!bannerEl) return;
    bannerEl.querySelector("small").textContent = "Route 28 · " + (stop + 1) + " of 7";
    bannerEl.querySelector("b").textContent = name;
    bannerEl.dataset.look = LOOKS[stop]; bannerEl.querySelector("canvas")?.remove(); bannerEl.prepend(framed(LOOKS[stop], 3));
    bannerEl.classList.remove("is-on");
    void bannerEl.offsetWidth;
    bannerEl.classList.add("is-on");
    clearTimeout(banner.t);
    banner.t = setTimeout(() => bannerEl.classList.remove("is-on"), 3000);
  }
  function stepArea(top, H, p, now) {
    const f = (top + G.H / 2) / H;
    const name = habitats[habitatAt(f)][1];
    if (name !== areaNext) { areaNext = name; areaT = 0; bannerEl?.classList.remove("is-on"); }
    if (name !== area && (now || ++areaT >= 2)) { area = name; banner(name,habitatAt(f)); }
  }
  function drawDiveSpot(sy, t) {
    if (sy < -3) return;
    const cx = G.cols / 2, half = Math.max(9, G.cols * 0.08), deep = isLight() ? [36, 70, 120] : [44, 84, 160];
    for (let r = 0; r < 4; r++) for (let x = Math.floor(cx - half); x <= cx + half; x++) {
      const e = Math.abs(x - cx) / half + r * 0.2;
      if (e > 1 || Math.sin(x * 0.28 + t * 0.13 + r * 1.7) < 0.1) continue;
      G.dot(x, sy * 2 + r, mix(bg, deep, (1 - e) * 0.6 + 0.3));
    }
  }

  /* ---------- The depth gauge: meters at the middle of the view, and which zone that is ---------- */
  const ZONES = habitats.map(([at, name]) => [name, at]);
  function meters(f, f0, f1) {
    const at = [f0, 0.272, 0.576, 0.728, Math.max(0.74, f1)], m = [0, 200, 1000, 4000, 6000];
    for (let i = 1; i < at.length; i++) if (f <= at[i]) return m[i - 1] + (m[i] - m[i - 1]) * Math.max(0, (f - at[i - 1]) / (at[i] - at[i - 1]));
    return m.at(-1);
  }
  let lastGauge = "";
  function drawGauge(top, H, p) {
    if (!gauge) return;
    const f0 = G.H / 2 / H, f = (top + G.H / 2) / H, z = habitatAt(f);
    const gaugeKey = [top, H, G.H, isLight()].join("/");
    if(lastGauge === gaugeKey) return;
    lastGauge = gaugeKey;
    if(z !== currentStop) {
      if (currentStop >= 0) {
        clearTimeout(say.t);
        say.until = 0;
      }
      currentStop = z;
      view.dataset.look = LOOKS[z]; hint?.querySelector("canvas")?.remove(); hint?.prepend(framed(SUNK[z] || (z === 5 ? "cave" : LOOKS[z]), 3));
      stops.forEach((b, i) => { i === z ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current"); });
      if(!(say.until > performance.now())) { quiet = Math.max(quiet, performance.now() + 9000); speak(habitats[z][3], 7000); }
    }
    const m = Math.round(meters(f, f0, 1 - f0) / 10) * 10;
    gauge.style.setProperty("--p", p.toFixed(4));
    gauge.querySelector("b").textContent = `${m.toLocaleString()} m`;
    // (and where that is on the map, part of the way from one stop to the next)
    let n = 0;
    const at = stops.map((_, i) => i === 6 ? H - G.H : stopAt(i, H, G.H));
    while (n < 5 && top >= at[n + 1]) n++;
    route.style.setProperty("--at", ((n + Math.max(0, Math.min(1, (top - at[n]) / Math.max(1, at[n + 1] - at[n])))) / 6).toFixed(4));
    // (the water gets bluer the deeper it goes, then lets up by the seabed)
    const colors=waterAt(isLight());
    view.style.background="linear-gradient("+colors+") 0 "+(-top)+"px / 100% "+H+"px no-repeat";
  }
  function placeTicks(H) {
    if (!gauge) return;
    const f0 = G.H / 2 / H, track = gauge.querySelector(".deep__track");
    track.replaceChildren(...ZONES.slice(1).map(([, at]) => { const s = document.createElement("span"); s.style.top = `${(((at - f0) / (1 - 2 * f0)) * 100).toFixed(1)}%`; return s; }),
      // (gold where a project is, blue at the cave)
      ...[1, 2, 3, 4, 5].map((i) => { const s = document.createElement("span"); s.className = i === 5 ? "is-cave" : "is-project"; s.style.top = `${((stopAt(i, H, G.H) / Math.max(1, H - G.H)) * 100).toFixed(1)}%`; return s; }));
  }

  const depthAt = () => {
    const r = section.getBoundingClientRect();
    // (held at the bottom: past it the page itself carries the seabed away)
    return { top: Math.max(0, Math.min(-r.top, r.height - G.H)), H: r.height, view: G.H, p: Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - G.H))) };
  };
  const emote = (m, mark, t = 16) => { m.emote = { mark, t }; };
  const width = (m) => m.def.w * m.size * k;

  /* ---------- Shinies: now and then one of them is (about 1 dive in 3). ?shiny, or the
     pond's secret code (typed there earlier this visit, or here), makes all of them ---------- */
  const lucky = Math.random() < 1 / 3 ? swimmers[rnd(0, swimmers.length - 1)] : null;
  let allShiny = new URLSearchParams(location.search).has("shiny");
  try { allShiny ||= !!sessionStorage.getItem("shiny"); } catch { /* storage blocked */ }

  function shine() {
    shoals.all.shiny = luck.all = allShiny;
    if (allShiny) shoals.defs.forEach(makeShiny);
    for (const m of swimmers) {
      m.def.shiny = allShiny || m === lucky;
      if (m.def.shiny) { makeShiny(m.def); m.glint = 24; }
    }
  }
  function say(line, ms = 3200) {
    // (what they get up to by themselves is only mentioned now and then; what you did always is)
    const now = performance.now(), asked = now - touched < 900;
    if (!hint || !asked && (now < quiet || held)) return;
    if (!asked) quiet = now + 30000;
    say.until = now + ms;
    speak(line, ms + 2400);
  }
  // The box at the bottom types out what it says, then gets out of the way of the water
  const words = hint?.querySelector("span");
  let typing = 0, resting = 0, touched = -1e9, quiet = performance.now() + 12000;
  for (const type of ["pointerdown", "keydown"]) section.addEventListener(type, () => { touched = performance.now(); }, true);
  function speak(line, ms) {
    if (!hint) return;
    clearInterval(typing); clearTimeout(resting);
    hint.classList.add("is-on");
    let n = reduceMotion.matches ? line.length : 0;
    const show = () => { words.innerHTML = ""; words.append(line.slice(0, n)); const rest = document.createElement("s"); rest.textContent = line.slice(n); words.append(rest); };
    show();
    if (n < line.length) typing = setInterval(() => { n += 2; show(); if (n >= line.length) clearInterval(typing); }, 28);
    resting = setTimeout(() => hint.classList.remove("is-on"), ms);
  }
  const CODE = ["arrowup", "arrowup", "arrowdown", "arrowdown", "arrowleft", "arrowright", "arrowleft", "arrowright", "b", "a"];
  let typed = [];
  document.addEventListener("keydown", (e) => {
    typed = typed.concat(e.key.toLowerCase()).slice(-CODE.length);
    if (typed.join() !== CODE.join()) return;
    typed = [];
    allShiny = !allShiny;
    try { allShiny ? sessionStorage.setItem("shiny", "1") : sessionStorage.removeItem("shiny"); } catch { /* storage blocked */ }
    shine();
    say(allShiny ? "Whoa! Everyone down here turned shiny!" : "Everyone went back to normal.");
    draw();
  });

  /* ---------- Meeting up: now and then one swims over to a neighbor. They notice each other,
     then each does its own thing (MANTINE loops, HORSEA squirts water, WAILMER puffs up and
     spouts bubbles, CHINCHOU flashes its lures), and both go back to their own depths ---------- */
  let exchanging = false, meet = null, nextMeet = rnd(40, 90);
  function startMeet() {
    const pairs = [];
    for (let i = 0; i < swimmers.length - 1; i++) {
      const a = swimmers[i], b = swimmers[i + 1];
      const inView = (m) => m.box && m.x > 0 && m.x < G.W - width(m);
      if (inView(a) && inView(b) && !a.dash && !b.dash) pairs.push([a, b]);
    }
    if (!pairs.length) { nextMeet = 24; return; }
    const pair = pairs[rnd(0, pairs.length - 1)];
    const v = pair[rnd(0, 1)], h = pair[0] === v ? pair[1] : pair[0];
    // (they meet halfway between their depths, so it happens where it can be seen)
    const { H } = depthAt();
    meet = { v, h, side: v.x < h.x ? -1 : 1, phase: "go", t: 0, mid: (v.depth * H + v.off + h.depth * H + h.off) / 2 };
  }
  function react(m) {
    if (m.def === MANTINE) m.loop = 24;
    else if (m.def === HORSEA) m.jet = 18;
    else if (m.def === WAILMER) m.puff = 30;
    else m.strobe = 30;
  }
  function stepMeet(H) {
    const { v, h, side } = meet;
    meet.t++;
    if (meet.phase === "go") {
      // Swimming over beside it, both rising or sinking to meet in the middle
      const tx = side < 0 ? h.x - width(v) * 1.04 : h.x + width(h) * 1.04;
      const dx = tx - v.x, dv = meet.mid - v.depth * H - v.off, dh = meet.mid - h.depth * H - h.off;
      v.x += Math.sign(dx) * Math.min(Math.abs(dx), 3 * k);
      v.off += Math.sign(dv) * Math.min(Math.abs(dv), 3 * k);
      h.off += Math.sign(dh) * Math.min(Math.abs(dh), 3 * k);
      if (Math.abs(dx) > 2) v.dir = Math.sign(dx);
      h.x += h.dir * h.speed * k * 0.25;
      if ((Math.abs(dx) < 10 * k && Math.abs(dv) < 10 * k && Math.abs(dh) < 10 * k) || meet.t > 150) {
        meet.phase = "meet"; meet.t = 0;
        v.dir = -side; h.dir = side;
        emote(h, "!", 14); emote(v, "!", 14);
      }
    } else if (meet.phase === "meet") {
      if (meet.t === 14) { react(v); react(h); emote(v, "♪", 22); emote(h, "♪", 22); }
      if (meet.t > 44) { meet.phase = "part"; v.dir = side; h.dir = -side; }
    } else {
      // Back to their own depths
      for (const m of [v, h]) m.off -= Math.sign(m.off) * Math.min(Math.abs(m.off), 3 * k);
      if (Math.abs(v.off) < 1 && Math.abs(h.off) < 1) { v.off = h.off = 0; meet = null; nextMeet = rnd(90, 180); }
    }
  }

  function layout() {
    const was = G.W;
    G.resize();
    // (what's placed in pixels keeps its place across the new width)
    if (was) { lan.x *= G.W / was; lan.aim = null; if (whale.x != null) { whale.x *= G.W / was; whale.from = null; } kyo.x *= G.W / was; kyo.v *= G.W / was; }
    // (the dark has no hard edges, so a quarter of the pixels hold it)
    shade.width = Math.ceil(canvas.width / 4); shade.height = Math.ceil(canvas.height / 4);
    waves = [0.11, 0.037, 0.21, 0.07].map((f) => Array.from({ length: G.cols }, (_, x) => [Math.sin(x * f), Math.cos(x * f)])).map((w) => [Float64Array.from(w, (v) => v[0]), Float64Array.from(w, (v) => v[1])]);
    snow = Array.from({ length: Math.round(G.cols * G.rows * 0.008) }, () => { const near = Math.random() < 0.3; return { x: Math.random() * G.cols, y: Math.random() * G.rows, near, par: near ? 1.15 : 0.45 + Math.random() * 0.3, v: near ? 0.05 + Math.random() * 0.04 : 0.015 + Math.random() * 0.025, ph: Math.random() * 6, show: Math.random() }; });
    k = G.W < 760 ? G.W / 620 : Math.min(1.25, G.W / 1440);
    swimmers.forEach((m, i) => { if (m.x == null) m.x = G.W * (0.15 + 0.22 * i); m.ph = i * 1.7; });
    bubbles = Array.from({ length: Math.round(G.cols / 2) }, () => ({ x: Math.random() * G.cols, y: Math.random() * (section.offsetHeight / G.ch), v: 0.15 + Math.random() * 0.35 }));
    kelp = Array.from({ length: Math.max(4, Math.round(G.cols / 22)) }, (_, i) => ({ x: Math.round((i + 0.3 + Math.random() * 0.4) * (G.cols / Math.max(4, Math.round(G.cols / 22)))), h: 8 + Math.floor(Math.random() * 14), ph: Math.random() * 6 }));
    readBg();
    const rows = section.offsetHeight / G.ch, n = Math.max(3, Math.round(G.cols / 45));
    beams = Array.from({ length: n }, (_, i) => ({ x: ((i + 0.2 + Math.random() * 0.6) / n) * G.cols * 1.2 - G.cols * 0.1 - shaft() * rows * 0.054, w: 2.5 + Math.random() * 4, ph: Math.random() * 6 }));
    plankton = Array.from({ length: Math.round(G.cols * rows * 0.62 * (G.W < 760 ? 0.045 : 0.035)) }, () => ({ x: Math.random() * G.cols, y: rows * (0.32 + Math.random() * 0.62), g: 0, ph: Math.random() * 6, a: Math.random() < 0.5 ? 0.2 + Math.random() * 0.3 : 0 }));
    buildReef();
    shoals.layout(section.offsetHeight, k, reef.ledges);
    secrets.layout(section.offsetHeight, k, reef.ledges);
    wrecks.layout(section.offsetHeight);
    nest.layout(section.offsetHeight);
    ruin.layout(section.offsetHeight);
    placeFishy();
    const kinds = ["fan", "tube", "weed", "star", "shell", "fan", "star", "weed"];
    floorBits = Array.from({ length: Math.max(5, Math.round(G.cols / 16)) }, () => ({ kind: kinds[rnd(0, kinds.length - 1)], x: rnd(1, G.cols - 6) }));
    if (crab.x == null || crab.x > G.cols - 15) crab.x = G.cols * 0.4;
    placeTicks(section.offsetHeight);
  }
  const burst = (b, n, top) => {
    for (let i = 0; i < n; i++) bubbles.push({ x: (b[0] + b[2] / 2) / G.cw + (Math.random() - 0.5) * 8, y: (top + b[1] + b[3] / 2) / G.ch, v: 0.4 + Math.random() * 0.5, life: 30 });
  };

  // Clicking one makes it dart off in a burst of bubbles, and startles any close by
  const KNOWS = { MANTINE: ["WATER PULSE", "AQUA RING"], HORSEA: ["TWISTER", "WATER GUN"], WAILMER: ["WATER SPOUT", "HYDRO PUMP"], CHINCHOU: ["DISCHARGE", "BUBBLE BEAM"], LANTURN: ["DISCHARGE", "BUBBLE BEAM"] }, IDS = { MANTINE: 226, HORSEA: 116, WAILMER: 320, CHINCHOU: 170 };
  let spout = null;
  // (what it did, then who it is)
  function used(name, move, id) {
    say(`${name} used ${move}!`, 2600);
    const until = say.until;
    setTimeout(() => { if (say.until === until) dexSay(id, name); }, 1500);
  }
  function dart(m) {
    const b = m.box;
    if (!m.mv || m.mv.n > MOVES[m.mv.name][0] * 0.62) { m.turnNo = (m.turnNo || 0) + 1; m.mv = { name: KNOWS[m.name][(m.turnNo - 1) % 2], n: 0, loud: true }; if (m.def !== MANTINE || !m.loop) react(m); used(m.name, m.mv.name, IDS[m.name]); }
    else { m.dash = 8; emote(m, "!", 14); }
    m.dir = b[0] + b[2] / 2 < G.W / 2 ? 1 : -1; // (towards wherever there's more room for it)
    sfx("bubble");
    if (m.def.shiny) m.glint = 15;
    if (meet && (meet.v === m || meet.h === m)) { meet.phase = "part"; meet.t = 0; }
    const { top } = depthAt();
    burst(b, 10, top);
    for (const o of swimmers) {
      if (o === m || !o.box || o.dash) continue;
      const ob = o.box, d = Math.hypot(ob[0] + ob[2] / 2 - (b[0] + b[2] / 2), ob[1] + ob[3] / 2 - (b[1] + b[3] / 2));
      if (d < 320 * k) { emote(o, "!", 14); o.dash = 12; o.dir = ob[0] > b[0] ? 1 : -1; }
    }
    draw();
  }

  /* ---------- Picking them up: press and drag one to carry it through the water. It wriggles
     (WAILMER puffs up, CHINCHOU flashes, HORSEA squirts, MANTINE flaps hard); let go and it
     drifts on with the throw, tumbling if it was flung, then swims back to its own depth ---------- */
  const HELD = {
    MANTINE: "MANTINE is flapping its fins!", HORSEA: "HORSEA squirted water at you!",
    WAILMER: "WAILMER puffed up in surprise!", CHINCHOU: "CHINCHOU's lures are flashing!",
  };
  let press = null, held = null, queued = false;
  const at = (e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  // Whoever is in front there, by its body and not just its box: { m } is one of the four above, { s } one of
  // the crowd. The hazy far ones can't be reached
  function whoAt(p) {
    const m = frontmost(swimmers.filter((o) => o.box).reverse().map((o) => [o.def, o.box, o.dir > 0, o]), p), sure = m && onBody(m.def, m.box, m.dir > 0, p);
    if (sure) return { m, sure };
    const s = shoals.at(p);
    if (s && (s.sure || !m)) return { s, sure: s.sure };
    return m ? { m } : null;
  }
  const HANDS = { fierce: (n) => `${n} is thrashing about!`, small: (n) => `${n} is wriggling in your hand!`, calm: (n) => `${n} came along with you!`, sits: (n) => `You picked ${n} up!` };
  const redraw = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; draw(); }); };
  let pulse = null, wakeTick = -1;
  // (a wreck: it's a click, so a finger that's scrolling past doesn't set it off)
  let pressed;
  canvas.addEventListener("click", (e) => { if (pressed !== undefined) wrecks.press(pressed, e.pointerType === "touch"); pressed = undefined; });
  canvas.addEventListener("pointerdown", (e) => {
    pressed = undefined;
    const p = at(e);
    if (!reduceMotion.matches) {
      const top = depthAt().top;
      pulse = { x: p.x, y: top + p.y, start: tick + sub };
      burst([p.x - 12, p.y - 5, 24, 10], 5, top);
    }
    if (reduceMotion.matches) redraw(); // (no ticking then, so whatever this click changes shows now)
    ptr = { ...p, fresh: true, t: performance.now() };
    // (a wild one, startled off)
    const inBox = (b) => b && p.x >= b[0] && p.x <= b[0] + b[2] && p.y >= b[1] && p.y <= b[1] + b[3];
    const wm = wild.find((o) => !o.flee && inBox(o.box));
    if (wm) { wm.flee = true; wm.dir = p.x < wm.box[0] + wm.box[2] / 2 ? 1 : -1; say(`The wild ${wm.name} fled!`); sfx("bubble"); burst(wm.box, 8, depthAt().top); return; }
    const fw = fishyAt(p);
    if (fw) { clickFishy(fw); return; }
    if (inBox(kyo.box) && !inBox(chest.box)) { if (reduceMotion.matches || !revert()) dexSay(382, "KYOGRE"); return; }
    if ((reduceMotion.matches || e.pointerType !== "mouse") && near(p, depthAt().top) >= 3) gatherFishy(p, depthAt().top);
    const hit = whoAt(p);
    if(!hit?.m&&lan.on&&e.pointerType!=="mouse"){lan.aim={x:p.x,y:p.y};lan.aimT=50;if(reduceMotion.matches)redraw()}
    const h = hit?.sure ? null : secrets.at(p);
    pressed = hit?.sure || h ? undefined : wrecks.at(p) || null;
    if (pressed) return;
    if (!hit || h) {
      if (h) { if (h.hit) h.hit(); else { sfx("bubble"); dexSay(h.id, h.name); } if (reduceMotion.matches) redraw(); return; }
      if (hit) tapped(hit.s);
      // (the one with the lantern has a flash of its own)
      else if (lan.on && !reduceMotion.matches && (() => { const P = lanPose(); return onBody(LANTURN, [P.x0, P.y0, LANTURN.w * P.s, LANTURN.h * P.s], P.flip, p); })()) {
        if (!lan.mv || lan.mv.n > MOVES[lan.mv.name][0] * 0.62) { lan.turnNo = (lan.turnNo || 0) + 1; lan.mv = { name: KNOWS.LANTURN[(lan.turnNo - 1) % 2], n: 0, loud: true }; used("LANTURN", lan.mv.name, 171); }
        sfx("bubble"); return;
      }
      else if (whale.x != null) {
        const [x, y, w, h] = whaleBox(depthAt().top, depthAt().H);
        if (((p.x - x - w / 2) / (w / 2)) ** 2 + ((p.y - y - h / 2) / (h / 2)) ** 2 < 0.8) {
          secrets.found("wailord"); sfx("whale");
          if (!spout && !reduceMotion.matches) { spout = { name: "WATER SPOUT", n: 0, loud: true }; quake = 5; used("WAILORD", "WATER SPOUT", 321); } else dexSay(321, "WAILORD");
          return;
        }
      }
      if (!hit && !reduceMotion.matches && initialized) {
        const { top, H } = depthAt();
        tides.tap(p.x/G.cw, (p.y+top)/G.ch, H/G.ch, tick);
      }
      return;
    }
    // (a click or a drag: which one shows when it moves or lets go. A finger that moves up or down is scrolling
    // the page; one that moves sideways, or rests a moment, picks it up)
    press = { hit, x: p.x, y: p.y, touch: e.pointerType === "touch", ready: false };
    if (press.touch && !reduceMotion.matches) press.wait = setTimeout(() => { if (press && !held) { press.ready = true; pickUp({ x: press.x, y: press.y }); redraw(); } }, 220);
    try { canvas.setPointerCapture(e.pointerId); } catch { /* already gone */ }
  });
  function tapped(s) {
    const busy = s.grow(); // (evolving)
    let move = null;
    if (!reduceMotion.matches && !busy) { move = s.startle(); burst(s.box, 6, depthAt().top); }
    sfx("bubble");
    if (s.name === "RELICANTH") secrets.found("relicanth");
    if (!busy && move) used(s.name, move, s.id);
    else if (!busy) dexSay(s.id, s.name);
    else if (reduceMotion.matches) redraw();
  }
  function pickUp(p) {
    const { m, s } = press.hit, b = m ? m.box : s.who.c ? s.who.c.box : s.who.m.box;
    if (!b) { press = null; return; }
    const part = (v) => Math.max(0.05, Math.min(0.95, v));
    const hold = { fx: part((press.x - b[0]) / b[2]), fy: part((press.y - b[1]) / b[3]), x: p.x, y: p.y, vx: 0, vy: 0, t: performance.now(), lift: 1, tilt: 0 };
    if (m) {
      held = m; m.hold = hold;
      m.dash = 0; m.spin = 0; m.away = true;
      if (meet && (meet.v === m || meet.h === m)) { meet.phase = "part"; meet.t = 0; }
      emote(m, "!", 14); say(HELD[m.name]);
    } else {
      const got = shoals.take(s.who, hold);
      if (!got) { press.hit = { s }; return; } // (it's in the middle of evolving)
      held = { hold, crowd: true };
      say(HANDS[got.kind](got.name));
      if (got.name === "RELICANTH") secrets.found("relicanth");
    }
    sfx("bubble");
    canvas.style.cursor = "grabbing";
  }
  canvas.addEventListener("pointermove", (e) => {
    const p = at(e);
    if (!reduceMotion.matches && ptr && wakeTick !== tick && Math.hypot(p.x - ptr.x, p.y - ptr.y) > 2) {
      wakeTick = tick;
      bubbles.push({ x: p.x / G.cw, y: (depthAt().top + p.y) / G.ch, v: tick % 3 ? .28 : .45, life: 11 });
    }
    ptr = { ...p, fresh: true, t: performance.now() };
    if (press && !held && !reduceMotion.matches && Math.hypot(p.x - press.x, p.y - press.y) > 6 && (!press.touch || Math.abs(p.x - press.x) > Math.abs(p.y - press.y))) pickUp(p);
    if (held) {
      const h = held.hold, now = performance.now(), dt = Math.max(1, now - h.t);
      h.vx += (((p.x - h.x) / dt) * TICK_MS - h.vx) * 0.5;
      h.vy += (((p.y - h.y) / dt) * TICK_MS - h.vy) * 0.5;
      Object.assign(h, { x: p.x, y: p.y, t: now });
      redraw();
    } else { const who = whoAt(p), w = e.pointerType === "mouse" && wrecks.point(p); canvas.style.cursor = who?.sure ? "grab" : secrets.at(p) || w ? "pointer" : who ? "grab" : ""; }
    if (!held && e.pointerType === "mouse") { lan.aim = { x: p.x, y: p.y }; lan.aimT = Infinity; if (reduceMotion.matches && lan.on) redraw(); }
  });
  canvas.addEventListener("pointerleave", () => { ptr = null; wrecks.point(null); if (lan.aimT === Infinity) lan.aim = null; });
  function letGo() {
    if (held) {
      const m = held, h = m.hold, still = performance.now() - h.t > 90, cap = 40 * k;
      m.vx = still ? 0 : Math.max(-cap, Math.min(cap, h.vx));
      m.vy = still ? 0 : Math.max(-cap, Math.min(cap, h.vy));
      if (m.crowd) { shoals.drop(m.vx, m.vy, depthAt().top); held = null; canvas.style.cursor = ""; }
    }
    if (held) {
      const m = held;
      // Flung hard, it tumbles
      if (Math.hypot(m.vx, m.vy) > 14 * k) { m.spin = (m.vx >= 0 ? 1 : -1) * 0.5; burst(m.box, 8, depthAt().top); }
      if (Math.abs(m.vx) > 1) m.dir = Math.sign(m.vx);
      m.hold = null; held = null;
      canvas.style.cursor = "";
    }
    clearTimeout(press?.wait);
    press = null;
  }
  canvas.addEventListener("pointerup", () => {
    if (press && !held) { const { m, s } = press.hit; if (m?.box) dart(m); else if (s) tapped(s); }
    letGo();
  });
  canvas.addEventListener("pointercancel", letGo);
  canvas.addEventListener("lostpointercapture", letGo);
  // (the page stays put under a finger that's carrying one)
  canvas.addEventListener("touchmove", (e) => {
    if (!press || reduceMotion.matches) return;
    const p = at(e.touches[0]);
    if (held || Math.abs(p.x - press.x) > Math.abs(p.y - press.y)) e.preventDefault();
  }, { passive: false });
  canvas.addEventListener("contextmenu", (e) => { if (press?.touch) e.preventDefault(); });

  function step() {
    const { top, H } = depthAt();
    for (const m of swimmers) {
      m.prev={x:m.x,off:m.off,ph:m.ph,depth:m.depth,hopY:m.hopY||0,turn:m.turn,pitch:m.pitch};
      m.tumble=(m.tumble||0)+m.spin;
      if(!m.spin)m.tumble+=(Math.round(m.tumble/(2*Math.PI))*2*Math.PI-m.tumble)*.3;
    }
    lan.prev={x:lan.x,y:lan.y};
    stepAbyss(top, H);
    stepKyogre(top, H);
    stepCritters(top);
    stepSeaweed(top);
    shoals.step(top, ptr);
    secrets.step(top);
    nest.step();
    quake *= 0.84; if (quake < 0.3) quake = 0;
    shocks = shocks.filter((s) => tick - s.t < 30);
    stepFishy(top);
    stepArea(top, H, depthAt().p);
    checkRuins();
    stepPlankton(top);
    if (meet) stepMeet(H);
    else if (!exchanging && --nextMeet <= 0 && due() && Math.random()<.12) {startMeet();if(meet)reserve();}
    for (const m of swimmers) {
      const busy = meet && (meet.v === m || meet.h === m) && meet.phase !== "part";
      const w = width(m);
      // Off the screen it's gone for a while, then it swims in again, from either side and at another depth
      if (m.gone) {
        if (--m.gone) continue;
        const [lo, hi] = m.range, seen = (top + G.H * (0.25 + Math.random() * 0.5)) / H;
        m.dir = m.turn = Math.random() < 0.5 ? -1 : 1; m.x = m.dir > 0 ? -w - 10 : G.W + 10;
        m.depth = m.goal = Math.random() < 0.75 ? Math.max(lo, Math.min(hi, seen)) : lo + Math.random() * (hi - lo);
        m.off = m.vx = m.vy = m.spin = m.dash = m.give = m.pitch = 0; m.away = false; m.v = null; m.prev = null;
      }
      m.turn += Math.max(-0.3, Math.min(0.3, m.dir - m.turn));
      if (m.hold) {
        if (Math.abs(m.hold.vx) > 5 * k) m.dir = Math.sign(m.hold.vx);
        m.pitch = 0;
        // Wriggling in your hand
        for (const f of ["jet", "puff", "strobe", "glint"]) if (m[f] > 0) m[f]--;
        if (m.def === WAILMER && m.puff < 12) m.puff = 15;
        if (m.def === CHINCHOU && m.strobe < 2) m.strobe = 8;
        if (m.def === HORSEA && !m.jet && Math.random() < 0.08) m.jet = 18;
        if (m.puff > 6 && m.puff % 3 === 0 && m.box) bubbles.push({ x: (m.box[0] + m.box[2] * 0.5) / G.cw, y: (top + m.box[1]) / G.ch, v: 0.6, life: 20 });
        m.ph += 0.05;
        if (m.emote && --m.emote.t <= 0) m.emote = null;
        continue;
      }
      // (back to its own depth after going round somebody)
      if (busy || m.away || (meet && (meet.v === m || meet.h === m))) m.give = 0;
      else if (m.give) {
        const far = m.give - Math.max(-120 * k, Math.min(120 * k, m.give)), d = m.give * 0.03;
        // (held up a long way from it: this is its depth now, or the pull back would beat the push)
        if (far) { m.depth += far / H; m.off -= far; m.give -= far; if ((m.goal - m.depth) * far < 0) m.goal = m.depth; }
        m.off -= d; m.give -= d;
      }
      if (m.vx || m.vy) {
        // Drifting on with the throw, slowed by the water
        m.x += m.vx; m.off += m.vy;
        m.vx *= 0.88; m.vy *= 0.88; m.spin *= 0.9;
        if (Math.hypot(m.vx, m.vy) > 6 * k && tick % 2 === 0 && m.box) bubbles.push({ x: (m.box[0] + m.box[2] / 2) / G.cw, y: (top + m.box[1] + m.box[3] / 2) / G.ch, v: 0.5, life: 16 });
        if (Math.hypot(m.vx, m.vy) < 0.3 * k) { m.vx = m.vy = 0; m.spin = 0; }
      } else if (m.away && !busy) {
        // Swimming back to its own depth, glad to be home
        m.off -= Math.sign(m.off) * Math.min(Math.abs(m.off), Math.max(2.5 * k, Math.abs(m.off) * 0.08));
        if (Math.abs(m.off) < 1) { m.off = 0; m.away = false; emote(m, "♪", 18); }
      } else if (!busy) {
        // Wandering up and down its range now and then
        const d = m.goal - m.depth;
        if (Math.abs(d) < 0.001) { if (Math.random() < 0.006) m.goal = m.range[0] + Math.random() * (m.range[1] - m.range[0]); }
        else m.depth += Math.sign(d) * Math.min(Math.abs(d), 0.0005);
      }
      // HORSEA swims in little darts, the way a seahorse does: a quick push up and ahead, then a
      // slow sink back while its fin keeps fluttering; now and then it squirts water on its own
      if (m.def === HORSEA) {
        m.hopT = ((m.hopT || 0) + 1) % 46;
        m.surge = m.hopT < 8 ? Math.sin((m.hopT / 8) * Math.PI) : 0;
        m.hopY = m.surge ? (m.hopY || 0) - m.surge * 4.5 * Math.max(0.8, k) : (m.hopY || 0) * 0.95;
        if (!busy && !m.jet && Math.random() < 0.003) m.jet = 18;
      }
      // (picking up speed and gliding out of it, with its nose up or down the way it's going)
      const go = !busy || m.dash ? m.dir * m.speed * 1.5 * k * (m.dash > 0 ? 4.5 : 1) : 0;
      m.v = m.v == null ? go : m.v + (go - m.v) * (m.dash ? 0.4 : 0.14);
      m.x += m.v * (1 + (m.surge || 0) * 4);
      if (m.prev) {
        const vy = (m.depth - m.prev.depth) * H + m.off - m.prev.off + (m.hopY || 0) - m.prev.hopY + Math.cos(m.ph) * m.bob * 0.05 * k;
        m.pitch += (m.dir * Math.max(-0.3, Math.min(0.3, Math.atan2(vy, Math.abs(m.v) + 3 * k) * 0.55)) - m.pitch) * 0.2;
      }
      if (m.dash > 0) m.dash--;
      m.ph += 0.05;
      for (const f of ["loop", "jet", "puff", "strobe", "glint"]) if (m[f] > 0) m[f]--;
      if (m.emote && --m.emote.t <= 0) m.emote = null;
      if (!busy && (m.x < -w - 40 || m.x > G.W + 40)) { m.gone = rnd(24, 84); m.box = null; continue; }
      // WAILMER spouts bubbles out of its top while it's puffed up
      if (m.puff > 6 && m.puff % 3 === 0 && m.box) bubbles.push({ x: (m.box[0] + m.box[2] * 0.5) / G.cw + (Math.random() - 0.5) * 3, y: (top + m.box[1]) / G.ch, v: 0.6 + Math.random() * 0.4, life: 26 });
      // A shiny one glints: a burst of stars when it shows up or is clicked, then now and then
      if (m.def.shiny && m.box && ((m.glint > 0 && m.glint % 3 === 0) || Math.random() < 0.04)) {
        const b = m.box;
        sparks.push({ x: (b[0] + b[2] * (0.05 + Math.random() * 0.9)) / G.cw, y: (top + b[1] + b[3] * (0.05 + Math.random() * 0.7)) / G.ch, age: 0 });
      }
    }
    roomy(top, H);
    for (const m of swimmers) if (m.mv && ++m.mv.n >= MOVES[m.mv.name][0]) m.mv = null;
    if (spout && ++spout.n >= MOVES[spout.name][0]) spout = null;
    if (lan.mv && ++lan.mv.n >= MOVES[lan.mv.name][0]) lan.mv = null;
    if (held) { held.hold.vx *= 0.7; held.hold.vy *= 0.7; }
    for (const s of sparks) s.age++;
    sparks = sparks.filter((s) => s.age < SHINE.length * 2);
    for (const b of bubbles) {
      b.y -= b.v;
      if (b.life) b.life--;
      for (const s of shocks) {
        const dx=b.x*G.cw-s.x, dy=b.y*G.ch-s.wy;
        if (Math.abs(dy)<s.power*3 && Math.hypot(dx,dy)<s.power*3) {
          b.x+=Math.sign(dx)*.7;
          b.y-=.32;
        }
      }
    }
    bubbles = bubbles.filter((b) => b.life !== 0 && b.y > -2);
    const rows = section.offsetHeight / G.ch;
    while (bubbles.length < Math.round(G.cols / 6)) bubbles.push({ x: Math.random() * G.cols, y: rows - Math.random() * 10, v: 0.15 + Math.random() * 0.35 });
  }

  // Partners in a scene swim right up to each other, but round and not through: the smaller one is
  // moved over, always to the side it started on
  let sides = {};
  function aside(e, poses, at) {
    const [s, l] = at[e.a].w * at[e.a].h < at[e.b].w * at[e.b].h ? [e.a, e.b] : [e.b, e.a], A = at[s], B = at[l], p = poses[s], q = poses[l];
    if (sides[s]?.id !== e.id) sides[s] = { id: e.id, side: A.y < B.y ? -1 : 1 };
    p.y += clear({ x: A.x + p.x, y: A.y + p.y, w: A.w, h: A.h }, { x: B.x + q.x, y: B.y + q.y, w: B.w, h: B.h, full: l === 10 }, sides[s].side);
  }
  function draw() {
    if (!G.cols) return; // (not laid out yet)
    if (section.hidden) return;
    const { INK } = G, t = tick, { top, H } = depthAt();
    if (reduceMotion.matches) { stepAbyss(top, H); for (let i = 0; i < 12; i++) roomy(top, H); stepArea(top, H, depthAt().p, true); checkRuins(); secrets.still(top); } // (no ticking then, so it keeps up here)
    G.clear();
    wrecks.draw(top, H);
    ruin.draw(top);
    if (wrecks.on !== shining) { shining = wrecks.on; for (const b of stops) if (b.dataset.to) b.classList.toggle("is-here", b.dataset.to === shining?.id); }
    nest.draw(top, tick);
    const row0 = top / G.ch, floor = H / G.ch, sl = skyLight();
    const tide = tick + sub; // (time between ticks too, so the water glides; it stands still with reduced motion)
    scene(top, H, tide, isLight(), { reef, chest: chest.depth });
    drawBeams(row0, floor, tide, sl);
    drawWater(row0, floor, tide);
    // Where it dove in: the surface overhead
    const sy = 1 - row0;
    if (sy > -1) for (let x = 0; x < G.cols; x++) { const v = Math.sin(x * 0.12 + tide * 0.15) + 0.6 * Math.sin(x * 0.05 - tide * 0.08); G.dot(x, sy * 2 - Math.round(v), mix(bg, isLight() ? [255, 255, 255] : [150, 226, 222], v > 0.5 ? 0.9 : 0.6)); }
    drawDiveSpot(Math.round(sy) + 1, tide);
    // The bottom: sand, pebbles and kelp, and the dome
    const fy = floor - row0;
    if (fy - 26 < G.rows) {
      for (let x = 0; x < G.cols; x++) {
        const h = (x * 37 + 11) % 13;
        if (h < 1) G.put(x, fy - 3, "o", INK.line);
        const q = caustic(x, tide);
        if (sl.s > 0.04 && q > 1.7) G.dot(x, fy * 2 - 5, mix(bg, sl.c, Math.min(1, 0.3 + (q - 1.5) * 0.5) * Math.min(1, sl.s + 0.2)));
      }
      for (const kp of kelp) for (let j = 1; j <= kp.h; j++) {
        const sway = Math.round(Math.sin(tide * 0.08 + kp.ph + j * 0.35) * (j / kp.h) * 2), c = isLight() ? (j > kp.h - 3 ? 0x549e70 : 0x2c705a) : j > kp.h - 3 ? 0x60b882 : 0x267464;
        G.dot(kp.x + sway, (fy - 3 - j) * 2, c); G.dot(kp.x + sway, (fy - 3 - j) * 2 + 1, c);
        if (j % 4 === 2) G.dot(kp.x + sway + (j % 8 === 2 ? 1 : -1), (fy - 3 - j) * 2, c);
      }
    }
    seabed(G,top,H,tide,isLight());
    tides.draw(row0,floor,tide,{day:isLight(),lit,weather:wx?.kind,still:reduceMotion.matches});
    drawKelp(row0, tide, false);
    drawCritters(row0, fy, t);
    const now=tick+sub;
    const points=[];
    swimmers.forEach((m,i)=>{
      const cx=m.x+width(m)*.5, cy=m.depth*H+m.off-top;
      if(!m.hold && !m.dash && cx>0 && cx<G.W && cy>0 && cy<G.H)points[i+6]={x:cx,y:cy+Math.sin(blendPose(m,"ph"))*m.bob*k,w:width(m),h:m.def.h*m.size*k};
    });
    moves.begin(tide, top);
    const pair=reefDirector(now,points,!!(meet||held||reduceMotion.matches));
    exchanging=!!pair.e;
    const stage={W:G.W,H:G.H,cw:G.cw,ch:G.ch,light:false,kit:moves.kit};
    const acts=stagePair(pair.e,pair.t,points,stage);
    whalePose=lanPoseOffset=null;
    deepPoints=[];
    if(lan.on&&whale.x!=null){
      const eye=whaleEye(top,H);
      if(eye.y>0&&eye.y<G.H){
        const [x,y,w,h]=whaleBox(top,H);
        deepPoints[10]={x:x+w*.5,y:y+h*.5,w,h};
        const P=lanPose();
        deepPoints[11]={x:P.x0+P.s*LANTURN.w*.5,y:P.y0+P.s*LANTURN.h*.5,w:P.s*LANTURN.w,h:P.s*LANTURN.h};
      }
    }
    deepPair=abyssDirector(now,deepPoints,!!(kyo.on||reduceMotion.matches));
    const abyss=stagePair(deepPair.e,deepPair.t,deepPoints,stage);
    if(acts)aside(pair.e,acts.poses,points);
    if(abyss)aside(deepPair.e,abyss.poses,deepPoints);
    whalePose=abyss?.poses[10];lanPoseOffset=abyss?.poses[11];
    drawWhale(top, H);
    drawKyogre(top, H);
    secrets.back(top, tide);
    secrets.body(sub);
    shoals.draw(top, sub);
    // The Pokémon, drifting by
    const paintOne = (m) => {
      if (m.gone) { m.box = null; return; }
      const s = m.size * k, h = m.def.h * s, phase=blendPose(m,"ph"), bob = Math.sin(phase) * m.bob * k;
      if (m.hold) {
        // (kept on screen, and its depth kept in step so it carries on from here when let go)
        m.x = m.hold.x - m.hold.fx * width(m);
        m.off = Math.max(-h * 0.5, Math.min(G.H - h * 0.5, m.hold.y - m.hold.fy * h)) - (m.depth * H - top - h / 2 + bob);
      }
      const id=swimmers.indexOf(m)+6;
      let px=blendPose(m,"x"), y=blendPose(m,"depth")*H+blendPose(m,"off")-top-h/2+bob+(blendPose(m,"hopY")||0);
      const act=acts?.poses[id];
      m.act=act||null;
      if(act){px+=act.x;y+=act.y}
      if (y > G.H + 20 || y + h < -20) { m.box = null; return; }
      const flap = m.def === MANTINE ? 1 + Math.sin(phase * (m.loop || m.hold ? 9 : 3)) * 0.08 : m.def === WAILMER ? 1 + Math.sin(phase * 2) * 0.03 : 1;
      const puff = m.puff ? 1 + Math.sin((m.puff / 30) * Math.PI) * 0.22 : 1;
      // (tumbling while it spins, then turning upright the short way round)
      const sway = m.hold ? m.hold.tilt + Math.sin(now * 1.1) * 0.05 : blendPose(m, "pitch"), turn = m.prev ? m.prev.turn + (m.turn - m.prev.turn) * sub : m.turn, thin = 0.82 + 0.18 * Math.min(1, Math.abs(turn)), mv = m.mv && moveBody(m.mv.name, m.mv.n + sub), fwd = m.dir > 0 ? 1 : -1, up = m.hold ? m.hold.lift : 1;
      const rot = m.loop ? (m.dir > 0 ? 1 : -1) * (1 - m.loop / 24) * Math.PI * 2 : Math.sin(phase * 1.3) * 0.05 + sway + (m.tumble||0) + (mv ? mv.r * fwd : 0) - fwd * 0.3 * (1 - Math.min(1, Math.abs(turn)));
      m.box = G.actor(m.def, px - width(m) * (up - 1) / 2 + (mv ? mv.x * width(m) * fwd : 0), y - h * (up - 1) / 2 + (mv ? mv.y * h : 0), s * up, { t:now, surge: m.surge || 0 }, { flip: turn > 0, mid: !m.loop, rot:rot+(act?.r||0)*.6, sy: flap * puff*(1+(act?.s||0)) * (mv ? mv.sy : 1), sx: thin * (mv ? mv.sx : 1) * (m.def === WAILMER ? 2 - flap : 1) * puff*(1+(act?.s||0)*.46) });
    };
    for (const m of swimmers) if (!m.hold) paintOne(m);
    drawFishy(top, tide);
    drawWild(top, tide);

    drawLanturn();
    // The one in your hand, in front of everybody
    if (held) {
      const h = held.hold;
      h.lift += (1.08 - h.lift) * 0.2; h.tilt += (Math.max(-0.5, Math.min(0.5, (h.vx / k) * 0.03)) - h.tilt) * 0.18;
      if (held.crowd) shoals.drawHeld(top, sub); else paintOne(held);
    }
    around = [];
    const seen = (b, dir) => b && around.push({ x: b[0] + b[2] / 2, y: top + b[1] + b[3] / 2, w: b[2], h: b[3], dir });
    for (const m of swimmers) seen(m.box, m.hold ? 0 : m.dir);
    for (const [b, dir] of shoals.shapes()) seen(b, dir);
    if (lan.on) { const P = lanPose(); seen([P.x0, P.y0, LANTURN.w * P.s, LANTURN.h * P.s], Math.abs(lan.vx) > 0.8 ? lan.dir : 0); if (whale.x != null) seen(whaleBox(top, H), 0); }
    seen(kyo.box, -1); seen(secrets.pool.body, 0); if (fishy.school) seen(fishy.school.box, fishy.school.dir);
    // (kelp and seaweed go behind them: typed across a face they'd look like a mistake)
    drawKelp(row0, tide, true);
    drawSeaweed(row0, tide);
    // Whatever anybody's doing, painted in with them
    const play = (o, n, b, d, fx = 0.88, up = 0.08) => { const x = b[0] + b[2] / 2, y = b[1] + b[3] / 2; moves.play(o, n, { x, y, w: b[2], h: b[3], d, mx: x + d * fx * b[2] / 2, my: y - up * b[3] / 2 }); };
    for (const m of swimmers) if (m.mv && m.box) play(m.mv, m.mv.n + sub, m.box, m.dir > 0 ? 1 : -1, ...(m.def === HORSEA ? [0.86, 0.42] : []));
    if (lan.mv && lan.on) { const P = lanPose(); play(lan.mv, lan.mv.n + sub, [P.x0, P.y0, LANTURN.w * P.s, LANTURN.h * P.s], lan.dir > 0 ? 1 : -1, 0.8, -0.2); }
    if (spout && whale.x != null) { const [x, y, w, h] = whaleBox(top, H); play(spout, spout.n + sub, [x + w * (whale.dir > 0 ? 0.2 : -0.1), y + h * 0.08, w * 0.9, h * 0.84], 1); }
    for (const o of [fishy.school, ...fishy.solos]) if (o && o.mv && o.box) play(o.mv, o.mv.n + sub, o.box, (o === fishy.school ? o.dir : o.face) > 0 ? 1 : -1);
    secrets.blast(tide);
    shoals.lights(sub);
    moves.draw();
    wrecks.clear(top); ruin.clear(top);
    const lamp = lan.on ? lure() : null;
    G.lighting?.(top / Math.max(1, H - G.H), lamp?.x ?? 0, lamp?.y ?? 0, lamp ? lightR() : 0);
    G.sample();
    shimmer(row0, floor, tide, sl);
    // CHINCHOU's lures glow, brighter and dimmer (lime when it's shiny), and flash when it's excited
    const c = swimmers[3], chinGlow = [];
    if (c.box) for (const [lx, ly] of CHINCHOU.lures) {
      const s = c.size * k, x = (c.box[0] + (c.dir > 0 ? CHINCHOU.w - lx : lx) * s) / G.cw, y = (c.box[1] + ly * s) / G.ch;
      const on = c.strobe ? c.strobe % 4 < 2 : Math.sin(t * 0.12 + lx) > -0.2;
      const glow = CHINCHOU.shiny ? INK.leaf : INK.gold;
      G.put(x, y, on ? "@" : "o", CHINCHOU.shiny ? INK.leaf : INK.firefly);
      chinGlow.push({ x: x * G.cw, y: y * G.ch, on, shiny: CHINCHOU.shiny });
      if (on) for (const [dx, dy] of [[-2, 0], [2, 0], [0, -1], [0, 1]]) G.put(x + dx, y + dy, "*", glow);
      if (on && c.strobe) for (const [dx, dy] of [[-4, 0], [4, 0], [-2, -1], [2, -1], [-2, 1], [2, 1]]) G.put(x + dx, y + dy, ".", glow);
    }
    for (const l of shoals.lures(tide)) {
      G.put(l.x / G.cw, l.y / G.ch, l.on ? "@" : "o", INK.firefly);
      if (l.on) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) G.put(l.x / G.cw + dx, l.y / G.ch + dy, "*", INK.gold);
      chinGlow.push({ ...l, shiny: allShiny });
    }
    secrets.front(tide);
    wrecks.front(); ruin.front(performance.now());
    nest.front(top);
    drawShocks(top);
    // HORSEA squirting water out of its snout
    const hs = swimmers[1];
    if (hs.box && hs.jet) {
      const b = hs.box, fwd = hs.dir > 0 ? 1 : -1;
      const x0 = (b[0] + b[2] * (fwd > 0 ? 0.95 : 0.05)) / G.cw, y0 = (b[1] + b[3] * 0.3) / G.ch;
      const n = Math.min(14, (18 - hs.jet) * 2);
      for (let i = 1; i <= n; i++) G.put(x0 + fwd * i, y0 + Math.round(Math.sin(i * 0.8 + t) * 0.4), i > n - 2 ? "o" : (i + t) % 3 ? "~" : "-", i > n - 3 ? INK.white : INK.foam);
    }
    // "!" and "♪" over their heads, and shiny glints
    for (const m of [...swimmers, ...wild, ...shoals.talking(), ...(fishy.school ? [fishy.school] : [])]) if (m.box && m.emote) {
      const x = Math.round((m.box[0] + m.box[2] / 2) / G.cw) - 2, y = Math.round(m.box[1] / G.ch) - 3;
      G.text(x, y, ".---.", INK.white); G.row(x - 1, y + 1, `(  ${m.emote.mark}  )`, INK.white); G.text(x, y + 2, "`-v-'", INK.white);
    }
    for (const s of sparks) shineAt(G.put, Math.round(s.x), Math.round(s.y - row0), s.age >> 1, INK.white, INK.gold);
    // Bubbles over everything
    for (const b of bubbles) {
      const y = b.y - row0 - (reduceMotion.matches ? 0 : b.v * sub);
      if (y < 0 || y >= G.rows) continue;
      // Keep short-lived bursts close to their source.
      const sway = b.life ? .6 : 3 - 2 * b.y / floor;
      const x = b.x + sway * Math.sin(b.y * .16 + tide * .031) + .7 * Math.sin(b.x + tide * .14);
      G.put(x, y, !b.life && b.v>.38 && y+row0<floor*.17 ? "O" : b.v > .4 ? "o" : b.v > .28 ? "'" : ".", INK.foam);
    }

    drawChest(row0,H);
    G.render();
    drawShafts(top, H, tide, sl);
    drawDark(top, H);
    drawPlankton(top, H);
    if (pulse && !reduceMotion.matches) {
      const f = (tick + sub - pulse.start) / 12;
      if (f >= 1) pulse = null;
      else {
        ctx.save();
        ctx.strokeStyle = isLight() && darkAt(pulse.y - top, top, H) < .4 ? "#167779" : "#91f8ef";
        ctx.setLineDash([3, 5]);
        for (const age of [f, f - .22]) {
          if (age <= 0) continue;
          ctx.globalAlpha = .8 * (1 - age) ** 2;
          ctx.beginPath();
          ctx.arc(pulse.x, pulse.y - top, 8 + 94 * age, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
    glowKyogre(top, H);
    drawSpot(shoals.spot(sub) || secrets.spot());
    moves.glow(ctx, (y) => 0.25 + 0.75 * darkAt(y, top, H));
    secrets.glow(ctx, tide);
    // (down in the dark, CHINCHOU's lures still glow)
    for (const l of chinGlow) {
      const d = darkAt(l.y, top, H);
      if (d < 0.15) continue;
      const r = G.cw * (l.on ? 4 : 2.5), g = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, r), hue = l.shiny ? "170, 240, 120" : "255, 236, 150";
      g.addColorStop(0, `rgba(${hue}, ${(0.5 * d).toFixed(2)})`); g.addColorStop(1, `rgba(${hue}, 0)`);
      ctx.fillStyle = g; ctx.fillRect(l.x - r, l.y - r, r * 2, r * 2);
      ctx.fillStyle = `rgba(${hue}, ${d.toFixed(2)})`;
      ctx.fillText(l.on ? "@" : "o", Math.floor(l.x / G.cw) * G.cw, Math.floor(l.y / G.ch) * G.ch);
    }
    const p = depthAt().p;
    if (!section.hidden) waterDepth(Math.max(.001, p));
    drawGauge(top, H, p);
    // (the view shakes by being laid over itself, a little to one side)
    if (quake) {
      const t2 = tick + sub, dx = Math.sin(t2 * 2.9) * quake * 0.5, dy = Math.cos(t2 * 3.7) * quake * 0.5;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(canvas, Math.round(dx * G.dpr), Math.round(dy * G.dpr));
      ctx.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
    }

  }

  let initialized=false;
  let lastPaint=0,paintCost=0,skip=1;
  function loop(now) {
    rafId = requestAnimationFrame(loop);
    acc += now - last; last = now;
    if (acc > 500) acc = TICK_MS;
    while (acc >= TICK_MS) { tick++; step(); acc -= TICK_MS; }
    // An even beat: 60 a second for as long as a frame fits, or else 30, then 20 on something slow, and
    // it has to be well clear of the line to go back up, so it never flickers between two
    if(paintCost>(skip<2?13.7:33)&&skip<3)skip++;
    else if(skip>1&&paintCost<(skip<3?10.4:26))skip--;
    if(now-lastPaint>=skip*16.7-6){
      sub=acc/TICK_MS;
      const begin=performance.now();
      draw();
      lastPaint=now;paintCost=.85*paintCost+.15*(performance.now()-begin);
    }
  }
  function start() {
    cancelAnimationFrame(rafId);
    if (!initialized || section.hidden || document.querySelector(".cave") || reduceMotion.matches || document.hidden || section.getBoundingClientRect().bottom < 0) return;
    last = performance.now();
    rafId = requestAnimationFrame(loop);
  }
  // The dive and the page are two places. Scrolling stops at the seabed; the cove's door, a link or an
  // address inside the page leads out of the water, and then the dive is put away
  let spot = 1;
  function ashore() {
    if (section.hidden) return;
    letGo(); cancelAnimationFrame(rafId);
    wrecks.off(wrecks.on, true);
    // (where it was left, for the way back; the address is the page's own again, so a reload stays on it)
    spot = depthAt().p;
    try { sessionStorage.setItem("water", spot.toFixed(4)); } catch { /* storage blocked */ }
    const u = new URL(location.href);
    u.searchParams.delete("dive"); u.searchParams.delete("depth");
    history.replaceState(null, "", u);
    waterDepth(0);
    section.hidden = true;
    window.dispatchEvent(new Event("resize")); // (the page is laid out only now)
  }
  const inPage = () => { const el = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1))); return el && !section.contains(el) ? el : null; };
  document.addEventListener("ashore", ashore);
  // And back in again, at the very spot it was left, in a rush of bubbles
  document.addEventListener("underwater", () => {
    if (!section.hidden || !initialized) return;
    section.hidden = false;
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
    layout();
    scrollTo({ top: section.offsetTop + spot * (section.offsetHeight - G.H), behavior: "instant" });
    if (!reduceMotion.matches) for (let i = 0; i < 6; i++) burst([G.W * (0.1 + i * 0.15), G.H * (0.2 + Math.random() * 0.6), 60, 20], 9, depthAt().top);
    draw(); start();
    (spot > 0.97 ? door : wrecks.list.find((w) => w.id === from)?.link || stops[Math.max(0, currentStop)]).focus({ preventScroll: true });
    from = null;
  });
  window.addEventListener("popstate", () => { if (from && section.hidden && !inPage()) document.dispatchEvent(new Event("underwater")); });
  window.addEventListener("hashchange", () => { const el = inPage(); if (el && !section.hidden) { ashore(); el.scrollIntoView(); } });
  // (scrolling on at the bottom points out the door)
  const bottom = () => !section.hidden && scrollY + innerHeight >= document.documentElement.scrollHeight - 3;
  let askedAt = 0, touchedAt = null;
  const ask = () => {
    if (!bottom() || performance.now() - askedAt < 900) return;
    askedAt = performance.now();
    door.classList.remove("is-asked"); void door.offsetWidth; door.classList.add("is-asked");
  };
  window.addEventListener("wheel", (e) => { if (e.deltaY > 0) ask(); }, { passive: true });
  window.addEventListener("touchstart", (e) => { touchedAt = bottom() ? e.touches[0].clientY : null; }, { passive: true });
  window.addEventListener("touchend", (e) => { if (touchedAt != null && touchedAt - e.changedTouches[0].clientY > 40) ask(); }, { passive: true });
  // Only running while any of it is on screen
  new IntersectionObserver(([e]) => { if (e.isIntersecting) start(); else cancelAnimationFrame(rafId); }).observe(section);
  window.addEventListener("scroll", () => { if (initialized && !section.hidden && reduceMotion.matches) draw(); }, { passive: true });
  window.addEventListener("resize", () => { if(initialized&&!section.hidden){letGo(); layout(); draw();} });
  document.addEventListener("themechange", () => { G.readPalette(); readBg(); if (G.W) draw(); });
  document.addEventListener("visibilitychange", start);
  document.addEventListener("cave", start); // (the water waits while you're in there)
  reduceMotion.addEventListener("change", () => {
    start();
    if (initialized && reduceMotion.matches) {
      sub = 0;
      pulse = null;
      draw();
    }
  });

  Promise.all([document.fonts.load(`10px "JetBrains Mono"`).catch(() => {}), loadCast([...swimmers.map((m) => m.def), LANTURN, WAILORD, CLAMPERL, CORSOLA, RELICANTH, WISHIWASHI, WISHIWASHI_SCHOOL, KYOGRE])]).then(() => {
    G.readPalette();
    if (section.hidden) return; // (already out of the water)
    layout();
    initialized=true;
    wrecks.ready.then(redraw);
    shine();
    if (lucky && !allShiny) say(`Huh? A shiny ${lucky.name} is down here!`, 5000);
    draw();
    start();
    // (their art comes after the dive has opened, so it doesn't hold it up)
    shoals.load().then(() => {
      shine(); draw();
      // (?mega or ?evolve in the address starts one as soon as somebody's in view)
      const what = ["mega", "evolve"].find((q) => new URLSearchParams(location.search).has(q));
      if (what) { const wait = setInterval(() => { if (shoals.start(what)) clearInterval(wait); }, 400); }
    });
  });
}
