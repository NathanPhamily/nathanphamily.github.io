// An easter egg for anyone who dives in from the pond: the Projects page opens under the
// water, and scrolling down sinks past MANTINE, HORSEA, WAILMER and CHINCHOU (its lures
// glowing in the dark), then into the dark of the abyss, to the daycare at the bottom.
// Arriving any other way skips it
import { HORSEA, CHINCHOU, MANTINE, WAILMER, LANTURN, WAILORD, loadCast, makeShiny } from "./cast.js";
import { createGrid, SHINE, shineAt } from "./ascii.js";
import { sfx } from "./sound.js";
import { sunAt, moonAt, lightOf } from "./sky.js";
import { annArbor } from "./weather.js";

const section = document.querySelector("[data-deep]");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const TICK_MS = 1000 / 12;
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

if (section && document.documentElement.classList.contains("deep-in")) {
  section.hidden = false;
  const canvas = section.querySelector("canvas"), hint = section.querySelector(".deep__hint"), up = section.querySelector(".deep__up");
  const G = createGrid(canvas, ["text", "water", "foam", "line", "white", "leaf", "grass", "mud", "firefly", "gold"], { fontSize: (w) => (w < 520 ? 6 : w < 1100 ? 7 : 8) });
  // Who swims where: depth is a share of the whole dive, speed in pixels a tick. Each starts
  // at its own depth and wanders up and down its range, so neighbors' waters overlap
  // (CHINCHOU even goes down into the dark, lures and all)
  const swimmers = [
    { name: "MANTINE", def: MANTINE, depth: 0.14, range: [0.08, 0.34], size: 0.95, speed: 1.3, bob: 12, dir: -1 },
    { name: "HORSEA", def: HORSEA, depth: 0.28, range: [0.17, 0.46], size: 0.55, speed: 0.5, bob: 16, dir: 1 },
    { name: "WAILMER", def: WAILMER, depth: 0.415, range: [0.3, 0.64], size: 0.85, speed: 0.8, bob: 10, dir: -1 },
    { name: "CHINCHOU", def: CHINCHOU, depth: 0.55, range: [0.42, 0.86], size: 0.6, speed: 0.6, bob: 14, dir: 1 },
  ];
  for (const m of swimmers) Object.assign(m, { goal: m.depth, off: 0, dash: 0, loop: 0, jet: 0, puff: 0, strobe: 0, glint: 0, emote: null, hold: null, vx: 0, vy: 0, spin: 0, away: false });
  let tick = 0, rafId = 0, last = 0, acc = 0, k = 1, bubbles = [], kelp = [], sparks = [];
  let ptr = null, plankton = [], beams = [], schools = [], jellies = [], floorBits = [], bg = [0, 0, 0];
  const crab = { x: null, dir: 1, rest: 0, scare: 0 };
  const view = section.querySelector(".deep__view"), gauge = section.querySelector("[data-gauge]");
  // The real sky over Ann Arbor, for the light coming down through the water
  let sun = sunAt(), moon = moonAt(), wx = null;
  annArbor().then((w) => { wx = w; }).catch(() => {});
  setInterval(() => { sun = sunAt(); moon = moonAt(); }, 60 * 1000);

  /* ---------- The abyss: past CHINCHOU it gets dark. LANTURN swims after your pointer (on a
     phone it wanders, and goes where you tap), and only what its light reaches shows:
     something enormous drifting by, and a chest on a ledge with the resume inside ---------- */
  const DARK = [0.6, 0.7], LIFT = [0.95, 1]; // (where it gets dark, and light again by the daycare)
  const ctx = canvas.getContext("2d"), shade = document.createElement("canvas"), sg = shade.getContext("2d");
  const lan = { x: 0, y: 0, vx: 0, vy: 0, dir: -1, on: false, aim: null, aimT: 0, met: false };
  const whale = { depth: 0.775, x: null, dir: 1, met: false };
  // WAILORD: wider than the screen, but kept inside the darkest part of the dive
  function whaleBox(top, H) {
    const s = Math.min((1.4 * G.W) / WAILORD.w, (0.15 * H) / WAILORD.h), w = WAILORD.w * s, h = WAILORD.h * s;
    return [whale.x ?? 0, whale.depth * H - top - h / 2, w, h];
  }
  const chest = { depth: 0.895, open: false, box: null, press: false };
  const RESUME = "assets/nathan-pham-resume.pdf";
  const band = (top, H) => ({ a0: DARK[0] * H - top, a1: DARK[1] * H - top, b0: LIFT[0] * H - top, b1: LIFT[1] * H - top });
  const lightR = () => Math.max(90, Math.min(170, G.W * 0.13)) * (1 + Math.sin(tick * 0.4) * 0.02);
  // LANTURN is placed so the middle of its two lures sits at lan.x, lan.y, tipping its nose
  // the way it's swimming; this is where it and its lures are drawn right now
  function lanPose() {
    const s = Math.max(96, 0.16 * Math.min(G.W, 900)) / LANTURN.w, flip = lan.dir > 0, [[ax, ay], [bx, by]] = LANTURN.lures;
    const fx = (x) => (flip ? LANTURN.w - x : x);
    const x0 = lan.x - ((fx(ax) + fx(bx)) / 2) * s, y0 = lan.y - ((ay + by) / 2) * s;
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
    if (!lan.on) return;
    const lo = Math.max(a0 + 30 * k, 40), hi = Math.min(b1 - 40 * k, G.H - 50);
    if (!was) {
      Object.assign(lan, { x: G.W * 0.5, y: Math.min(G.H + 40, hi + 80), vx: 0, vy: 0 });
      if (!lan.met) { lan.met = true; say("It's getting dark... A LANTURN swam over to light the way.", 4500); sfx("shiny"); }
    }
    // Following the pointer, or wandering about on its own
    let tx, ty;
    if (lan.aim && (lan.aimT === Infinity || lan.aimT-- > 0)) { tx = lan.aim.x; ty = lan.aim.y; }
    else { lan.aim = null; tx = G.W * (0.5 + 0.3 * Math.sin(tick * 0.011)); ty = (lo + hi) / 2 + (hi - lo) * 0.35 * Math.sin(tick * 0.017); }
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
    if (whale.x == null) whale.x = G.W * 0.2;
    if (!reduceMotion.matches) whale.x += whale.dir * 0.6 * k;
    const [wx, wy, ww, wh] = whaleBox(top, H), l = lure();
    if (wx > G.W + 20) whale.x = -ww - 20;
    if (!whale.met && ((l.x - wx - ww / 2) / (ww * 0.45)) ** 2 + ((l.y - wy - wh / 2) / (wh * 0.4)) ** 2 < 1) {
      whale.met = true; say("Something enormous is drifting by in the dark...", 4500); sfx("whale");
    }
  }

  // The enormous one, only ever seen a piece at a time
  function drawWhale(top, H) {
    if (whale.x == null) return;
    const [x, y, w, h] = whaleBox(top, H);
    if (y > G.H || y + h < 0) return;
    G.actor(WAILORD, x, y, w / WAILORD.w, { t: tick }, { flip: whale.dir > 0 });
  }
  // Where its eye is, in canvas pixels
  const whaleEye = (top, H) => {
    const [x, y, w] = whaleBox(top, H), s = w / WAILORD.w, [ex, ey] = WAILORD.eye;
    return { x: x + (whale.dir > 0 ? WAILORD.w - ex : ex) * s, y: y + ey * s };
  };
  // The chest on its ledge (open once found): drawn over whatever swims behind it, edged in gold
  const CHEST = {
    shut: [" .--------. ", "/__________\\", "|====[]====|", "|::::::::::|", "'----------'"],
    open: [" .--------. ", " |~~~~~~~~| ", "/**********\\", "|****[]****|", "'----------'"],
  };
  const ROCK = ["   .-'''''''''''-.", " .'  .   ,    .   '.", "/  ,    .   '    ,  \\"];
  function drawChest(row0, H) {
    const { INK } = G, cy = Math.round((chest.depth * H) / G.ch - row0), cx = Math.round(G.cols * 0.74);
    chest.box = null;
    if (cy < -8 || cy > G.rows + 8) return;
    // (a pillar of rock under it, down to the sand)
    const sand = Math.round(H / G.ch - row0) - 3;
    for (let y = cy + 3; y < sand && y < G.rows; y++) {
      const j = y - cy, wob = Math.round(Math.sin(j * 0.7) * 0.8);
      G.row(cx - 4 + wob, y, "|" + " ".repeat(19 - 2 * wob) + "|", INK.water);
      if (j % 3 === 0) G.put(cx + 2 + ((j * 5) % 11), y, (j * 7) % 2 ? "." : ",", INK.water);
    }
    ROCK.forEach((r, i) => { const lead = r.search(/\S/); G.row(cx - 4 + lead, cy + i, r.slice(lead), INK.water); });
    const rows = chest.open ? CHEST.open : CHEST.shut, y0 = cy - rows.length;
    rows.forEach((r, i) => {
      const lead = r.search(/\S/), body = r.trim();
      G.row(cx + lead, y0 + i, body, chest.open && (i === 2 || i === 3) ? INK.gold : INK.mud);
      // (the outline, and the lock)
      if (i === 0 || i === rows.length - 1) G.text(cx + lead, y0 + i, body, INK.gold);
      else { G.put(cx + lead, y0 + i, body[0], INK.gold); G.put(cx + lead + body.length - 1, y0 + i, body.at(-1), INK.gold); }
      const lock = r.indexOf("[]");
      if (lock >= 0) G.text(cx + lock, y0 + i, "[]", INK.gold);
    });
    chest.box = [cx * G.cw, y0 * G.ch, 12 * G.cw, rows.length * G.ch];
    if (chest.open && tick % 4 === 0) sparks.push({ x: cx + 2 + Math.random() * 8, y: row0 + y0, age: 0 });
  }
  function drawLanturn() {
    if (!lan.on) return;
    const P = lanPose();
    G.actor(LANTURN, P.x0, P.y0, P.s, { t: tick }, { flip: P.flip, rot: P.rot });
  }
  // The dark itself: a layer over everything below CHINCHOU with a hole where the light is
  function drawDark(top, H) {
    const { a0, a1, b0, b1 } = band(top, H);
    if (a0 > G.H || b1 < 0) return;
    const light = document.documentElement.dataset.theme === "light";
    const ink = light ? "14, 28, 38" : "3, 6, 5", most = 0.95;
    sg.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
    sg.globalCompositeOperation = "source-over";
    sg.clearRect(0, 0, G.W, G.H);
    const span = b1 - a0, gr = sg.createLinearGradient(0, a0, 0, b1);
    gr.addColorStop(0, `rgba(${ink}, 0)`);
    gr.addColorStop((a1 - a0) / span, `rgba(${ink}, ${most})`);
    gr.addColorStop((b0 - a0) / span, `rgba(${ink}, ${most})`);
    gr.addColorStop(1, `rgba(${ink}, 0)`);
    sg.fillStyle = gr;
    sg.fillRect(0, 0, G.W, G.H);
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
    ctx.drawImage(shade, 0, 0);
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
  function drawBeams(row0, floor, t, sl) {
    if (sl.s < 0.04) return;
    const end = floor * 0.36, slope = shaft();
    for (const b of beams) for (let y = 0; y < G.rows; y++) {
      const wy = row0 + y;
      if (wy < 2 || wy > end) continue;
      const fade = (1 - wy / end) ** 1.4 * sl.s, cx = b.x + slope * wy + Math.sin(t * 0.025 + b.ph) * 2 * (wy / end);
      for (let x = Math.floor(cx - b.w); x <= cx + b.w; x++) {
        const v = fade * (1 - Math.abs(x - cx) / (b.w + 0.5));
        // (motes in the light, shimmering)
        const h = (Math.imul(x, 73856093) ^ Math.imul(Math.floor(wy), 19349663) ^ Math.imul(Math.floor(t / 3 + b.ph * 10), 83492791)) >>> 0;
        if ((h % 1000) / 1000 > 0.15 + v * 1.1) continue;
        G.putRgb(x, y, v > 0.5 ? ":" : v > 0.22 ? "'" : ".", mix(bg, sl.c, 0.25 + 0.65 * v));
      }
    }
  }
  // (and the shafts themselves, a soft glow behind the motes)
  function drawShafts(top, H, t, sl) {
    const endRow = (H * 0.36) / G.ch, endY = endRow * G.ch - top;
    if (sl.s < 0.04 || endY < 0) return;
    const slope = shaft(), day = isLight(), [r, g, b] = day ? [255, 251, 238] : sl.c.map(Math.round), y0 = G.ch - top;
    ctx.save();
    ctx.globalCompositeOperation = day ? "source-over" : "lighter";
    for (const bm of beams) {
      const sway = Math.sin(t * 0.025 + bm.ph) * 2, x0 = (bm.x + slope) * G.cw, x1 = (bm.x + slope * endRow + sway) * G.cw, w0 = bm.w * G.cw * 0.6, w1 = bm.w * G.cw * 1.6;
      const gr = ctx.createLinearGradient(0, y0, 0, endY);
      gr.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${((day ? 0.45 : 0.13) * sl.s).toFixed(3)})`); gr.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.moveTo(x0 - w0, y0); ctx.lineTo(x0 + w0, y0); ctx.lineTo(x1 + w1, endY); ctx.lineTo(x1 - w1, endY); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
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
    for (const p of plankton) {
      p.x += Math.sin(tick * 0.011 + p.ph) * 0.03; p.y += Math.cos(tick * 0.009 + p.ph) * 0.02;
      p.g *= 0.92;
      if (Math.random() < 0.0006) p.g = Math.max(p.g, 0.55); // (now and then one flickers on its own)
      const px = p.x * G.cw, py = p.y * G.ch - top;
      if (stir) { const d = Math.hypot(px - stir.x, py - stir.y); if (d < R) p.g = Math.max(p.g, 1 - (d / R) * 0.6); }
      if (L) { const d = Math.hypot(px - L.x, py - L.y); if (d < LR) p.g = Math.max(p.g, 0.45 * (1 - d / LR)); }
    }
  }
  // (over the dark, so it shows there)
  function drawPlankton(top, H) {
    const day = isLight();
    for (const p of plankton) {
      if (p.g < 0.05) continue;
      const y = p.y * G.ch - top;
      if (y < -G.ch || y > G.H) continue;
      const tone = day && darkAt(y, top, H) < 0.5 ? "0, 128, 116" : "130, 255, 222";
      ctx.fillStyle = `rgba(${tone}, ${Math.min(1, p.g).toFixed(2)})`;
      ctx.fillText(p.g > 0.7 ? "*" : p.g > 0.4 ? "+" : ".", Math.floor(p.x) * G.cw, Math.floor(y / G.ch) * G.ch);
    }
  }

  /* ---------- The little things living down here: schools of fish near the top, jellyfish
     pulsing through the twilight, coral and shells on the sand, an old anchor, and a crab ---------- */
  function newSchool(anywhere) {
    const rows = section.offsetHeight / G.ch, dir = Math.random() < 0.5 ? 1 : -1, big = Math.random() < 0.2;
    const fish = Array.from({ length: big ? 1 : rnd(3, 7) }, (_, i) => ({ dx: i * (2.5 + Math.random() * 2.5), dy: (Math.random() - 0.5) * (i ? 5 : 0), ph: Math.random() * 6 }));
    return { dir, big, fish, y: rows * (0.05 + Math.random() * 0.48), x: anywhere ? Math.random() * G.cols : dir > 0 ? -14 : G.cols + 14, v: (big ? 0.16 : 0.28) + Math.random() * 0.2, scare: 0, ink: ["gold", "white", "foam"][rnd(0, 2)] };
  }
  function newJelly() {
    const rows = section.offsetHeight / G.ch;
    return { x: Math.random() * (G.cols - 8), y: rows * (0.33 + Math.random() * 0.22), ph: rnd(0, 39), lo: rows * 0.31, hi: rows * 0.57, vx: (Math.random() - 0.5) * 0.04 };
  }
  const JELLY = { open: [" .--. ", "(    )", " )||( "], shut: ["  ..  ", " (  ) ", " /||\\ "] };
  const FLOOR = {
    fan: { rows: ["\\ | /", " \\|/ ", "  |  "], c: [236, 108, 92] },
    tube: { rows: ["o    ", "|| o ", "|| | "], c: [176, 126, 226] },
    weed: { rows: [" ) ", "( (", " ) "], c: [120, 190, 110] },
    star: { rows: ["*"], c: [255, 150, 80], sand: true },
    shell: { rows: ["@"], c: [234, 204, 176], sand: true },
  };
  const ANCHOR = ["  O  ", "--+--", "  |  ", "\\_|_/"];
  const CRAB = ["(\\/)(o,,o)(\\/)", "(/\\)(o,,o)(/\\)"];
  function stepCritters(top) {
    const near = (x, y, rx, ry) => ptr && ptr.fresh && Math.abs(ptr.x / G.cw - x) < rx && Math.abs((top + ptr.y) / G.ch - y) < ry;
    schools.forEach((s, i) => {
      if (near(s.x, s.y, 12, 6) && !s.scare) { s.scare = 18; if ((ptr.x / G.cw - s.x) * s.dir > 0) s.dir = -s.dir; }
      s.x += s.dir * s.v * (s.scare ? 3.2 : 1);
      if (s.scare) s.scare--;
      if (s.x < -30 || s.x > G.cols + 30) schools[i] = newSchool(false);
    });
    for (const j of jellies) {
      const shut = (tick + j.ph) % 40 < 9;
      j.y += shut && j.y > j.lo ? -0.13 : j.y < j.hi ? 0.03 : 0;
      j.x += j.vx;
      if (j.x < 0) j.vx = Math.abs(j.vx);
      if (j.x > G.cols - 6) j.vx = -Math.abs(j.vx);
    }
    // The crab: scuttling along the sand, stopping now and then, hurrying off if you come close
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
  function drawCritters(row0, fy, t) {
    const { INK } = G;
    for (const s of schools) for (const f of s.fish) {
      const x = s.x - s.dir * f.dx, y = s.y - row0 + f.dy * (s.scare ? 1.6 : 1) + Math.sin(t * 0.2 + f.ph) * 0.4;
      if (y < 0 || y >= G.rows) continue;
      const body = s.big ? (s.dir > 0 ? "><(((')>" : "<(''')><") : s.dir > 0 ? "><>" : "<><";
      G.text(Math.round(x - body.length / 2), Math.round(y), body, INK[s.ink]);
    }
    const pink = isLight() ? [196, 70, 140] : [240, 146, 206];
    for (const j of jellies) {
      const y0 = Math.round(j.y - row0);
      if (y0 < -3 || y0 > G.rows) continue;
      const shut = (t + j.ph) % 40 < 9;
      (shut ? JELLY.shut : JELLY.open).forEach((r, i) => {
        for (let c = 0; c < r.length; c++) if (r[c] !== " ") G.putRgb(j.x + c, y0 + i, i === 2 && (t + c) % 8 < 4 ? (r[c] === "|" ? ":" : r[c]) : r[c], mix(bg, pink, i === 2 ? 0.5 : 0.85));
      });
    }
    if (fy - 8 > G.rows) return;
    const at = (rows, x, base, c) => rows.forEach((r, i) => { for (let j = 0; j < r.length; j++) if (r[j] !== " ") G.putRgb(x + j, base - rows.length + 1 + i, r[j], c); });
    for (const b of floorBits) {
      const f = FLOOR[b.kind], c = mix(bg, f.c, 0.8);
      at(f.rows, b.x, f.sand ? fy - 3 : fy - 4, c);
    }
    at(ANCHOR, Math.round(G.cols * 0.16), fy - 4, mix(bg, [150, 160, 168], 0.7));
    at([CRAB[crab.rest ? 0 : Math.floor(t / 3) % 2]], Math.round(crab.x), fy - 4, mix(bg, [236, 96, 76], 0.9));
  }

  /* ---------- The depth gauge: meters at the middle of the view, and which zone that is ---------- */
  const ZONES = [["sunlight zone", 0], ["twilight zone", 0.3], ["midnight zone", 0.6], ["the abyss", 0.72]];
  let zoneSeen = 0;
  function meters(f, f0, f1) {
    const at = [f0, 0.3, 0.6, 0.72, Math.max(0.73, f1)], m = [0, 200, 1000, 4000, 5000];
    for (let i = 1; i < at.length; i++) if (f <= at[i]) return m[i - 1] + (m[i] - m[i - 1]) * Math.max(0, (f - at[i - 1]) / (at[i] - at[i - 1]));
    return m.at(-1);
  }
  function drawGauge(top, H, p) {
    if (!gauge) return;
    const f0 = G.H / 2 / H, f = (top + G.H / 2) / H, z = ZONES.findLastIndex(([, at]) => f >= at);
    const m = Math.round(meters(f, f0, 1 - f0) / 10) * 10;
    gauge.style.setProperty("--p", p.toFixed(4));
    gauge.querySelector("b").textContent = `${m.toLocaleString()} m`;
    gauge.querySelector("i").textContent = p > 0.97 ? "the daycare" : ZONES[Math.max(0, z)][0];
    if (z === 1 && zoneSeen < 1) {
      zoneSeen = 1;
      say(`200 m down: the twilight zone. ${matchMedia("(hover: none)").matches ? "Tap" : "Swish through"} the water and the plankton lights up.`, 5500);
    }
    // (the water gets bluer the deeper it goes, then lets up by the daycare)
    const tint = (y) => { const d = y / H; return Math.min(1, d / 0.7) * (1 - Math.min(1, Math.max(0, (d - 0.93) / 0.07))); };
    const c = isLight() ? "40, 110, 150" : "16, 52, 86", most = isLight() ? 0.12 : 0.26;
    view.style.background = `linear-gradient(to bottom, rgba(${c}, ${(tint(top) * most).toFixed(3)}), rgba(${c}, ${(tint(top + G.H) * most).toFixed(3)}))`;
  }
  function placeTicks(H) {
    if (!gauge) return;
    const f0 = G.H / 2 / H, track = gauge.querySelector(".deep__track");
    track.replaceChildren(...ZONES.slice(1).map(([, at]) => { const s = document.createElement("span"); s.style.top = `${(((at - f0) / (1 - 2 * f0)) * 100).toFixed(1)}%`; return s; }));
  }

  const depthAt = () => {
    const r = section.getBoundingClientRect();
    return { top: Math.max(0, -r.top), H: r.height, view: G.H, p: Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - G.H))) };
  };
  const emote = (m, mark, t = 16) => { m.emote = { mark, t }; };
  const width = (m) => m.def.w * m.size * k;

  /* ---------- Shinies: now and then one of them is (about 1 dive in 3). ?shiny, or the
     pond's secret code (typed there earlier this visit, or here), makes all of them ---------- */
  const lucky = Math.random() < 1 / 3 ? swimmers[rnd(0, swimmers.length - 1)] : null;
  let allShiny = new URLSearchParams(location.search).has("shiny");
  try { allShiny ||= !!sessionStorage.getItem("shiny"); } catch { /* storage blocked */ }
  const hintLine = hint ? hint.innerHTML : "";
  function shine() {
    for (const m of swimmers) {
      m.def.shiny = allShiny || m === lucky;
      if (m.def.shiny) { makeShiny(m.def); m.glint = 24; }
    }
  }
  function say(line, ms = 3200) {
    if (!hint) return;
    say.until = performance.now() + ms;
    hint.textContent = line;
    clearTimeout(say.t);
    say.t = setTimeout(() => { hint.innerHTML = hintLine; }, ms);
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
  let meet = null, nextMeet = rnd(40, 90);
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
      const tx = side < 0 ? h.x - width(v) * 0.98 : h.x + width(h) * 0.98;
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
    if (was) { lan.x *= G.W / was; lan.aim = null; if (whale.x != null) whale.x *= G.W / was; }
    shade.width = canvas.width; shade.height = canvas.height;
    k = G.W < 760 ? G.W / 620 : Math.min(1.25, G.W / 1440);
    swimmers.forEach((m, i) => { if (m.x == null) m.x = G.W * (0.15 + 0.22 * i); m.ph = i * 1.7; });
    bubbles = Array.from({ length: Math.round(G.cols / 6) }, () => ({ x: Math.random() * G.cols, y: Math.random() * (section.offsetHeight / G.ch), v: 0.15 + Math.random() * 0.35 }));
    kelp = Array.from({ length: Math.max(4, Math.round(G.cols / 22)) }, (_, i) => ({ x: Math.round((i + 0.3 + Math.random() * 0.4) * (G.cols / Math.max(4, Math.round(G.cols / 22)))), h: 8 + Math.floor(Math.random() * 14), ph: Math.random() * 6 }));
    readBg();
    const rows = section.offsetHeight / G.ch, n = Math.max(3, Math.round(G.cols / 45));
    beams = Array.from({ length: n }, (_, i) => ({ x: ((i + 0.2 + Math.random() * 0.6) / n) * G.cols * 1.2 - G.cols * 0.1 - shaft() * rows * 0.054, w: 2.5 + Math.random() * 4, ph: Math.random() * 6 }));
    plankton = Array.from({ length: Math.round(G.cols * rows * 0.62 * (G.W < 760 ? 0.045 : 0.035)) }, () => ({ x: Math.random() * G.cols, y: rows * (0.32 + Math.random() * 0.62), g: 0, ph: Math.random() * 6 }));
    schools = Array.from({ length: Math.max(2, Math.round(G.cols / 80)) }, () => newSchool(true));
    jellies = Array.from({ length: Math.max(2, Math.round(G.cols / 90)) }, () => newJelly());
    const kinds = ["fan", "tube", "weed", "star", "shell", "fan", "star", "weed"];
    floorBits = Array.from({ length: Math.max(5, Math.round(G.cols / 16)) }, () => ({ kind: kinds[rnd(0, kinds.length - 1)], x: rnd(1, G.cols - 6) }));
    if (crab.x == null || crab.x > G.cols - 15) crab.x = G.cols * 0.4;
    placeTicks(section.offsetHeight);
  }
  const burst = (b, n, top) => {
    for (let i = 0; i < n; i++) bubbles.push({ x: (b[0] + b[2] / 2) / G.cw + (Math.random() - 0.5) * 8, y: (top + b[1] + b[3] / 2) / G.ch, v: 0.4 + Math.random() * 0.5, life: 30 });
  };

  // Clicking one makes it dart off in a burst of bubbles, and startles any close by
  function dart(m) {
    const b = m.box;
    m.dash = 18; m.dir = press.x < b[0] + b[2] / 2 ? 1 : -1;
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
  const whoAt = (p) => swimmers.find((m) => m.box && p.x >= m.box[0] && p.x <= m.box[0] + m.box[2] && p.y >= m.box[1] && p.y <= m.box[1] + m.box[3]);
  const redraw = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; draw(); }); };
  canvas.addEventListener("pointerdown", (e) => {
    const p = at(e);
    ptr = { ...p, fresh: true };
    const m = whoAt(p);
    // (in the dark, a tap sends LANTURN over there; the chest only opens where it's lit)
    if (!m && lan.on) {
      const b = chest.box;
      if (b && p.x >= b[0] && p.x <= b[0] + b[2] && p.y >= b[1] && p.y <= b[1] + b[3] && lit(b[0] + b[2] / 2, b[1] + b[3] / 2, 1.15)) chest.press = true;
      else if (e.pointerType !== "mouse") { lan.aim = { x: p.x, y: p.y }; lan.aimT = 50; if (reduceMotion.matches) redraw(); }
    }
    if (!m) return;
    press = { m, x: p.x, y: p.y };
    try { canvas.setPointerCapture(e.pointerId); } catch { /* already gone */ }
  });
  canvas.addEventListener("pointermove", (e) => {
    const p = at(e);
    ptr = { ...p, fresh: true };
    if (press && !held && !reduceMotion.matches && Math.hypot(p.x - press.x, p.y - press.y) > 6) {
      const m = press.m;
      held = m;
      m.hold = { ox: press.x - m.box[0], oy: press.y - m.box[1], x: p.x, y: p.y, vx: 0, vy: 0, t: performance.now() };
      m.dash = 0; m.spin = 0; m.away = true;
      if (meet && (meet.v === m || meet.h === m)) { meet.phase = "part"; meet.t = 0; }
      emote(m, "!", 14); say(HELD[m.name]); sfx("bubble");
      canvas.style.cursor = "grabbing";
    }
    if (held) {
      const h = held.hold, now = performance.now(), dt = Math.max(1, now - h.t);
      h.vx += (((p.x - h.x) / dt) * TICK_MS - h.vx) * 0.5;
      h.vy += (((p.y - h.y) / dt) * TICK_MS - h.vy) * 0.5;
      Object.assign(h, { x: p.x, y: p.y, t: now });
      redraw();
    } else canvas.style.cursor = whoAt(p) ? "grab" : "";
    if (!held && e.pointerType === "mouse") { lan.aim = { x: p.x, y: p.y }; lan.aimT = Infinity; if (reduceMotion.matches && lan.on) redraw(); }
  });
  canvas.addEventListener("pointerleave", () => { ptr = null; if (lan.aimT === Infinity) lan.aim = null; });
  function letGo() {
    if (held) {
      const m = held, h = m.hold, still = performance.now() - h.t > 90, cap = 40 * k;
      m.vx = still ? 0 : Math.max(-cap, Math.min(cap, h.vx));
      m.vy = still ? 0 : Math.max(-cap, Math.min(cap, h.vy));
      // Flung hard, it tumbles
      if (Math.hypot(m.vx, m.vy) > 14 * k) { m.spin = (m.vx >= 0 ? 1 : -1) * 0.5; burst(m.box, 8, depthAt().top); }
      if (Math.abs(m.vx) > 1) m.dir = Math.sign(m.vx);
      m.hold = null; held = null;
      canvas.style.cursor = "";
    }
    press = null;
  }
  canvas.addEventListener("pointerup", () => {
    if (press && !held) dart(press.m);
    if (chest.press) openChest();
    letGo();
  });
  function openChest() {
    chest.press = false;
    if (!chest.open) { chest.open = true; sfx("caught"); }
    say("You found the RESUME in the chest! It's opening in a new tab.", 4000);
    window.open(RESUME, "_blank", "noopener");
    if (reduceMotion.matches) redraw();
  }

  canvas.addEventListener("pointercancel", letGo);
  canvas.addEventListener("lostpointercapture", letGo);
  // (a touch that starts on one carries it instead of scrolling the page)
  canvas.addEventListener("touchstart", (e) => { if (!reduceMotion.matches && whoAt(at(e.touches[0]))) e.preventDefault(); }, { passive: false });

  function step() {
    const { top, H } = depthAt();
    stepAbyss(top, H);
    stepCritters(top);
    stepPlankton(top);
    if (meet) stepMeet(H);
    else if (--nextMeet <= 0) startMeet();
    for (const m of swimmers) {
      const busy = meet && (meet.v === m || meet.h === m) && meet.phase !== "part";
      const w = width(m);
      if (m.hold) {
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
      if (!busy || m.dash) m.x += m.dir * m.speed * k * (m.dash > 0 ? 6 : 1);
      if (m.dash > 0) m.dash--;
      m.ph += 0.05;
      for (const f of ["loop", "jet", "puff", "strobe", "glint"]) if (m[f] > 0) m[f]--;
      if (m.emote && --m.emote.t <= 0) m.emote = null;
      // (off one side, back in from the other)
      if (m.x < -w - 40) m.x = G.W + 20;
      if (m.x > G.W + 40) m.x = -w - 20;
      // WAILMER spouts bubbles out of its top while it's puffed up
      if (m.puff > 6 && m.puff % 3 === 0 && m.box) bubbles.push({ x: (m.box[0] + m.box[2] * 0.5) / G.cw + (Math.random() - 0.5) * 3, y: (top + m.box[1]) / G.ch, v: 0.6 + Math.random() * 0.4, life: 26 });
      // A shiny one glints: a burst of stars when it shows up or is clicked, then now and then
      if (m.def.shiny && m.box && ((m.glint > 0 && m.glint % 3 === 0) || Math.random() < 0.04)) {
        const b = m.box;
        sparks.push({ x: (b[0] + b[2] * (0.05 + Math.random() * 0.9)) / G.cw, y: (top + b[1] + b[3] * (0.05 + Math.random() * 0.7)) / G.ch, age: 0 });
      }
    }
    if (held) { held.hold.vx *= 0.7; held.hold.vy *= 0.7; }
    for (const s of sparks) s.age++;
    sparks = sparks.filter((s) => s.age < SHINE.length * 2);
    for (const b of bubbles) { b.y -= b.v; if (b.life) b.life--; }
    bubbles = bubbles.filter((b) => b.life !== 0 && b.y > -2);
    const rows = section.offsetHeight / G.ch;
    while (bubbles.length < Math.round(G.cols / 6)) bubbles.push({ x: Math.random() * G.cols, y: rows - Math.random() * 10, v: 0.15 + Math.random() * 0.35 });
  }

  function draw() {
    const { INK } = G, t = tick, { top, H } = depthAt();
    if (reduceMotion.matches) stepAbyss(top, H); // (no ticking then, so it keeps up here)
    G.clear();
    const row0 = top / G.ch, floor = H / G.ch, sl = skyLight();
    drawBeams(row0, floor, t, sl);
    // The water: lit and busy near the surface, darker and stiller further down
    for (let y = 0; y < G.rows; y++) {
      const wy = row0 + y, d = wy / floor;
      if (wy < 2) continue;
      for (let x = 0; x < G.cols; x++) {
        const v = Math.sin(x * 0.11 + wy * 0.9 + t * 0.06) + Math.sin(x * 0.037 - wy * 1.3 - t * 0.04) * 0.8;
        if (v > 1.3 + d * 0.35) G.put(x, y, v > 1.55 ? "~" : "-", d < 0.2 ? INK.foam : d < 0.5 ? INK.water : INK.line);
        else if (d < 0.18 && Math.floor(wy) % 3 === 0 && (x + wy * 0.55 + t * 0.1) % 90 < 1 && Math.random() > d * 4) G.put(x, y, "'", INK.foam); // light coming down
        else if (d > DARK[0] && (x * 13 + Math.floor(wy) * 7 + Math.floor(t / 8)) % 97 === 0) G.put(x, y, ".", INK.white); // (bits drifting in the dark)
      }
    }
    // Where it dove in: the surface overhead
    const sy = 1 - row0;
    if (sy > -1) for (let x = 0; x < G.cols; x++) G.put(x, sy + (Math.sin(x * 0.25 + t * 0.3) > 0.4 ? -1 : 0), "~", INK.foam);
    // The bottom: sand, pebbles and kelp, and the daycare just past it
    const fy = floor - row0;
    if (fy - 26 < G.rows) {
      for (let x = 0; x < G.cols; x++) {
        const h = (x * 37 + 11) % 13;
        G.put(x, fy - 3, h < 2 ? "o" : h < 6 ? "." : "_", h < 2 ? INK.line : INK.mud);
        const q = caustic(x, t);
        if (sl.s > 0.04 && q > 1.5) G.putRgb(x, fy - 3, h < 2 ? "o" : h < 6 ? "." : "_", mix(bg, sl.c, Math.min(1, 0.3 + (q - 1.5) * 0.5) * Math.min(1, sl.s + 0.2)));
        if (sl.s > 0.04 && q > 2.2) G.putRgb(x, fy - 4, "~", mix(bg, sl.c, 0.35 * Math.min(1, sl.s + 0.2)));
        if (h % 4 === 0) G.put(x, fy - 2, ",", INK.mud);
      }
      for (const kp of kelp) for (let j = 1; j <= kp.h; j++) {
        const sway = Math.round(Math.sin(t * 0.08 + kp.ph + j * 0.35) * (j / kp.h) * 2);
        G.put(kp.x + sway, fy - 3 - j, j === kp.h ? "'" : (j + Math.floor(t / 6)) % 2 ? "(" : ")", j > kp.h - 3 ? INK.leaf : INK.grass);
      }
    }
    drawCritters(row0, fy, t);
    drawWhale(top, H);
    // The Pokémon, drifting by
    for (const m of swimmers) {
      const s = m.size * k, h = m.def.h * s, bob = Math.sin(m.ph) * m.bob * k;
      if (m.hold) {
        // (kept on screen, and its depth kept in step so it carries on from here when let go)
        m.x = m.hold.x - m.hold.ox;
        m.off = Math.max(-h * 0.5, Math.min(G.H - h * 0.5, m.hold.y - m.hold.oy)) - (m.depth * H - top - h / 2 + bob);
      }
      const y = m.depth * H + m.off - top - h / 2 + bob;
      if (y > G.H + 20 || y + h < -20) { m.box = null; continue; }
      const flap = m.def === MANTINE ? 1 + Math.sin(m.ph * (m.loop || m.hold ? 9 : 3)) * 0.08 : m.def === WAILMER ? 1 + Math.sin(m.ph * 2) * 0.03 : 1;
      const puff = m.puff ? 1 + Math.sin((m.puff / 30) * Math.PI) * 0.22 : 1;
      // (tumbling while it spins, then turning upright the short way round)
      m.tumble = (m.tumble || 0) + m.spin;
      if (!m.spin) m.tumble += (Math.round(m.tumble / (Math.PI * 2)) * Math.PI * 2 - m.tumble) * 0.3;
      const sway = m.hold ? Math.max(-0.5, Math.min(0.5, (m.hold.vx / k) * 0.03)) + Math.sin(tick * 1.3) * 0.08 : 0;
      const rot = m.loop ? (m.dir > 0 ? 1 : -1) * (1 - m.loop / 24) * Math.PI * 2 : Math.sin(m.ph * 1.3) * 0.05 + sway + m.tumble;
      m.box = G.actor(m.def, m.x, y, s, { t }, { flip: m.dir > 0, rot, sy: flap * puff, sx: (m.def === WAILMER ? 2 - flap : 1) * puff });
    }
    drawChest(row0, H);
    drawLanturn();
    G.sample();
    // CHINCHOU's lures glow, brighter and dimmer (lime when it's shiny), and flash when it's excited
    const c = swimmers[3], chinGlow = [];
    if (c.box) for (const [lx, ly] of CHINCHOU.lures) {
      const s = c.size * k, x = (c.box[0] + (c.dir > 0 ? CHINCHOU.w - lx : lx) * s) / G.cw, y = (c.box[1] + ly * s) / G.ch;
      const on = c.strobe ? c.strobe % 4 < 2 : Math.sin(t * 0.12 + lx) > -0.2;
      const glow = CHINCHOU.shiny ? INK.leaf : INK.gold;
      G.put(x, y, on ? "@" : "o", CHINCHOU.shiny ? INK.leaf : INK.firefly);
      chinGlow.push({ x: x * G.cw, y: y * G.ch, on });
      if (on) for (const [dx, dy] of [[-2, 0], [2, 0], [0, -1], [0, 1]]) G.put(x + dx, y + dy, "*", glow);
      if (on && c.strobe) for (const [dx, dy] of [[-4, 0], [4, 0], [-2, -1], [2, -1], [-2, 1], [2, 1]]) G.put(x + dx, y + dy, ".", glow);
    }
    // HORSEA squirting water out of its snout
    const hs = swimmers[1];
    if (hs.box && hs.jet) {
      const b = hs.box, fwd = hs.dir > 0 ? 1 : -1;
      const x0 = (b[0] + b[2] * (fwd > 0 ? 0.95 : 0.05)) / G.cw, y0 = (b[1] + b[3] * 0.3) / G.ch;
      const n = Math.min(14, (18 - hs.jet) * 2);
      for (let i = 1; i <= n; i++) G.put(x0 + fwd * i, y0 + Math.round(Math.sin(i * 0.8 + t) * 0.4), i > n - 2 ? "o" : (i + t) % 3 ? "~" : "-", i > n - 3 ? INK.white : INK.foam);
    }
    // "!" and "♪" over their heads, and shiny glints
    for (const m of swimmers) if (m.box && m.emote) {
      const x = Math.round((m.box[0] + m.box[2] / 2) / G.cw) - 2, y = Math.round(m.box[1] / G.ch) - 3;
      G.text(x, y, ".---.", INK.white); G.text(x, y + 1, `| ${m.emote.mark} |`, INK.white); G.text(x, y + 2, "'-.-'", INK.white);
    }
    for (const s of sparks) shineAt(G.put, Math.round(s.x), Math.round(s.y - row0), s.age >> 1, INK.white, INK.gold);
    // Bubbles over everything
    for (const b of bubbles) { const y = b.y - row0; if (y >= 0 && y < G.rows) G.put(b.x, y, b.v > 0.4 ? "o" : ".", INK.foam); }
    G.render();
    drawShafts(top, H, t, sl);
    drawDark(top, H);
    drawPlankton(top, H);
    // (down in the dark, CHINCHOU's lures still glow)
    for (const l of chinGlow) {
      const d = darkAt(l.y, top, H);
      if (d < 0.15) continue;
      const r = G.cw * (l.on ? 4 : 2.5), g = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, r), hue = CHINCHOU.shiny ? "170, 240, 120" : "255, 236, 150";
      g.addColorStop(0, `rgba(${hue}, ${(0.5 * d).toFixed(2)})`); g.addColorStop(1, `rgba(${hue}, 0)`);
      ctx.fillStyle = g; ctx.fillRect(l.x - r, l.y - r, r * 2, r * 2);
      ctx.fillStyle = `rgba(${hue}, ${d.toFixed(2)})`;
      ctx.fillText(l.on ? "@" : "o", Math.floor(l.x / G.cw) * G.cw, Math.floor(l.y / G.ch) * G.ch);
    }
    const p = depthAt().p;
    drawGauge(top, H, p);
    if (hint) hint.style.opacity = p > 0.97 && !(performance.now() < (say.until || 0)) ? "0" : "1";
    if (up) { up.style.opacity = p > 0.06 ? "0" : "1"; up.style.pointerEvents = p > 0.06 ? "none" : ""; }
  }

  function loop(now) {
    rafId = requestAnimationFrame(loop);
    acc += now - last; last = now;
    if (acc > 500) acc = TICK_MS;
    let stepped = false;
    while (acc >= TICK_MS) { tick++; step(); acc -= TICK_MS; stepped = true; }
    if (stepped) draw();
  }
  function start() {
    cancelAnimationFrame(rafId);
    if (reduceMotion.matches || document.hidden || section.getBoundingClientRect().bottom < 0) return;
    last = performance.now();
    rafId = requestAnimationFrame(loop);
  }
  // Only running while any of it is on screen
  new IntersectionObserver(([e]) => { if (e.isIntersecting) start(); else cancelAnimationFrame(rafId); }).observe(section);
  window.addEventListener("scroll", () => { if (reduceMotion.matches) draw(); }, { passive: true });
  window.addEventListener("resize", () => { letGo(); layout(); draw(); });
  document.addEventListener("themechange", () => { G.readPalette(); readBg(); if (G.W) draw(); });
  document.addEventListener("visibilitychange", start);

  Promise.all([document.fonts.load(`10px "JetBrains Mono"`).catch(() => {}), loadCast([...swimmers.map((m) => m.def), LANTURN, WAILORD])]).then(() => {
    G.readPalette();
    layout();
    shine();
    if (lucky && !allShiny) say(`Huh? A shiny ${lucky.name} is down here!`, 5000);
    draw();
    start();
  });
}
