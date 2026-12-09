import { SX, SY, DIRECT, createShader } from "./shade.js";
import { SHINE, shineAt } from "./ascii.js";
import { annArbor, sunPhase, sunTimes } from "./weather.js";
import { sunAt, moonAt, moonCells, aurora, spaceWeather, auroraStrength, lightOf } from "./sky.js";
import { sfx } from "./sound.js";
import { dexEntry } from "./dex.js";
import { WOOPER, QUAGSIRE, EVOLVED, LAPRAS, SWABLU, WINGULL, ALTARIA, ARTICUNO, LUGIA, SUICUNE, PELIPPER, MAGIKARP, REMORAID, FEEBAS, CHINCHOU, stroke, loadCast, makeShiny } from "./cast.js";

const canvas = document.querySelector("[data-pond]");
const hero = canvas.parentElement;
const ctx = canvas.getContext("2d");
const pauseBtn = document.querySelector("[data-pause]");
const boxLine = document.querySelector("[data-textbox-line]");
const boxArrow = document.querySelector("[data-textbox-arrow]");
const tagEl = document.querySelector("[data-tag]");
const tagName = document.querySelector("[data-tag-name]");
const tagLv = document.querySelector("[data-tag-lv]");
const tagBar = document.querySelector("[data-tag-bar]");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const TICK_MS = 1000 / 12;
// Frames drawn per tick: the scene thinks 12 times a second, and the frames in between
// slide everyone smoothly from where they were to where they are now (fewer on a slow device)
let SUB = 3, frameMs = 0;
const INKS = ["text", "water", "foam", "mud", "grass", "reed", "cattail", "firefly", "line", "red", "leaf", "white", "feature", "pink", "orange", "gold"];
const INK = Object.fromEntries(INKS.map((n, i) => [n, i]));

const paintBig = document.createElement("canvas");
const pg = paintBig.getContext("2d", { willReadFrequently: true });

let W, H, cols, rows, cw, ch, fontSize, dpr;
let chars, inks, rgb, palette = [], paletteNum = [], light = false;
let baseChars, baseInks, baseRgb, overChars, overInks; // the scenery, and what's drawn over the Pokémon
let fogChars; // (fog, filled in around the Pokémon afterwards)
let drawn = [], drawnBefore = []; // this tick's Pokémon, and last tick's
let tick = 0, last = 0, acc = 0, running = true, rafId = 0;
let L; // scene layout and actor state
let evolved = false; // (WOOPER really evolved this visit: it stays a QUAGSIRE until you leave)
const pointer = { x: -1, y: -1, active: false };
const styleCache = new Map();
const tone = { bg: [0, 0, 0], water: [0, 0, 0], foam: [0, 0, 0] }; // scenery colors as numbers, for blending
const blend = (a, b, t) => ((Math.round(a[0] + (b[0] - a[0]) * t) << 16) | (Math.round(a[1] + (b[1] - a[1]) * t) << 8) | Math.round(a[2] + (b[2] - a[2]) * t));
const unpack = (n) => [(n >> 16) & 255, (n >> 8) & 255, n & 255];

// Reading theme colors from CSS custom properties
function readPalette() {
  const css = getComputedStyle(document.documentElement);
  palette = INKS.map((n) => css.getPropertyValue("--ink-" + n).trim() || "#ccc");
  light = document.documentElement.dataset.theme === "light";
  const hex = (h) => { const v = parseInt(h.replace("#", ""), 16) || 0; return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; };
  tone.bg = hex(css.getPropertyValue("--bg").trim() || "#0f1513");
  tone.water = hex(palette[INK.water]);
  tone.foam = hex(palette[INK.foam]);
  paletteNum = palette.map((p) => { const [r, g, b] = hex(p); return (r << 16) | (g << 8) | b; });
  styleCache.clear();
}

// Sizing the canvas and character grid to the hero
function resize(grown = 0) {
  if (!grown) hero.style.minHeight = "";
  const rect = canvas.getBoundingClientRect();
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = rect.width;
  H = rect.height;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  fontSize = W < 520 ? 5 : W < 900 ? 5.5 : W < 1600 ? 6 : 6.5;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.font = `${fontSize}px "JetBrains Mono", ui-monospace, monospace`;
  ctx.textBaseline = "top";
  cw = ctx.measureText("M").width;
  ch = Math.round(fontSize * 1.2);
  cols = Math.ceil(W / cw);
  rows = Math.ceil(H / ch);
  chars = new Uint16Array(cols * rows);
  inks = new Uint8Array(cols * rows);
  rgb = new Uint32Array(cols * rows);
  baseChars = new Uint16Array(cols * rows); baseInks = new Uint8Array(cols * rows); baseRgb = new Uint32Array(cols * rows);
  overChars = new Uint16Array(cols * rows); overInks = new Uint8Array(cols * rows); fogChars = new Uint16Array(cols * rows);
  drawn = []; drawnBefore = [];
  paintBig.width = cols * SX;
  paintBig.height = rows * SY;
  grip = null; press = null; canvas.style.cursor = "";
  buildLayout();
  // Too short for the waterline to clear both the intro and the text box: the hero grows
  if (L.short > 1 && grown < 3) { hero.style.minHeight = Math.ceil(H + L.short) + "px"; resize(grown + 1); }
}

/* ---------- Scene layout (actor positions in CSS pixels) ---------- */
function buildLayout() {
  const narrow = W < 760;
  const k = narrow ? W / 420 : Math.min(1.3, Math.max(0.72, Math.min(W / 1440, H / 900)));
  // Keeping Wooper's head clear of the intro text: lower the waterline, then shrink Wooper if needed
  const intro = document.querySelector(".intro");
  const introBottom = intro ? Math.max(0, intro.getBoundingClientRect().bottom - canvas.getBoundingClientRect().top) : 0;
  const introTop = intro ? Math.max(0, intro.getBoundingClientRect().top - canvas.getBoundingClientRect().top) : 0;
  const ir = intro && intro.getBoundingClientRect(), cr = canvas.getBoundingClientRect();
  const introBox = ir ? [(ir.left - cr.left) / cw - 2, introTop / ch - 1, (ir.right - cr.left) / cw + 2, introBottom / ch + 1] : [0, 0, -1, -1];
  const wantS = (narrow ? 0.32 : 0.5) * k;
  const baseY = rows * ch * (narrow ? 0.8 : 0.74);
  // ...and keeping it above the text box, so nothing at the water's edge is hidden behind it
  const box = document.querySelector("[data-textbox]");
  const roof = box ? box.getBoundingClientRect().top - cr.top - 22 * k : H;
  const lowest = introBottom + 14 + WOOPER.h * Math.min(wantS, 0.42 * k);
  const wantY = Math.max(lowest, Math.min(roof, H * (narrow ? 0.86 : 0.84), Math.max(baseY, introBottom + 14 + WOOPER.h * wantS * 0.85)));
  const waterRow = Math.round(wantY / ch);
  const waterY = waterRow * ch;
  const woopS = Math.max(0.28 * k, Math.min(wantS, (waterY - introBottom - 14) / WOOPER.h));
  const bankEnd = Math.round(cols * (narrow ? 0.5 : 0.36));
  const rand = mulberry(11);

  // Wooper, Quagsire and Lapras all stand about as tall above the waterline
  const qs = (narrow ? 0.44 : 0.62) * k, qw = QUAGSIRE.w * qs;
  const lps = 0.58 * k, lw = LAPRAS.w * lps;
  const swimL = bankEnd * cw - 70 * k, swimR = W - 24 * k;
  // Lapras keeps to the middle of the pond, Quagsire to the right
  const qx = narrow ? W - qw - 6 : Math.min(swimR - qw, Math.max(W * 0.74 - qw / 2, swimL + lw + 80 * k));
  // Lanes by depth: Quagsire at the back, Lapras a little nearer
  const below = H - waterY;
  const lapLine = waterY + Math.max(8 * k, Math.min(16 * k, below - 24 * k));

  L = {
    narrow, k, waterRow, waterY, bankEnd, introTop, short: lowest - roof,
    showLapras: !narrow, // no room for it on a phone
    reeds: [], pads: [],
    introBox,
    stars: Array.from({ length: narrow ? 16 : 46 }, () => ({ x: Math.floor(rand() * cols), y: 1 + Math.floor(rand() * waterRow * 0.62), ph: rand() * 6.28, big: rand() < 0.2 })),
    drops: [],
    flies: Array.from({ length: narrow ? 16 : 36 }, () => ({ x: rand() * cols, y: 3 + rand() * waterRow * 0.85, ph: rand() * 6.28, sp: 0.03 + rand() * 0.05 })),
    wooper: { s: evolved ? (woopS * WOOPER.w) / EVOLVED.w : woopS, face: 1, x: Math.max(10, bankEnd * cw * 0.45), target: null, hop: 0, happy: 0, blink: 0, wait: 30, vx: 0, vy: 0, jy: 0, sq: 0, lean: 0 },
    quag: {
      s: qs, x: qx, x0: qx, y: waterY - QUAGSIRE.wet * qs, blink: 0, happy: 0, look: 0,
      minX: narrow ? qx - 90 * k : bankEnd * cw + 10, maxX: swimR - qw,
    },
    lapras: {
      s: lps, x: swimL + 30 * k, y: lapLine - LAPRAS.wet * lps,
      minX: swimL, maxX: swimR - lw, face: -1, sing: 0, blink: 0,
    },
    swablu: { s: (narrow ? 0.22 : 0.3) * k, x: W * 0.56, y: H * (narrow ? 0.48 : 0.2), vx: 0, vy: 0, tx: W * 0.56, ty: H * 0.2, wander: 60, face: -1 },
    gull: { s: (narrow ? 0.24 : 0.38) * k, x: W * 0.9, y: H * (narrow ? 0.52 : 0.1), vx: -2.6 * k, vy: 0, dir: -1, flap: 0, flee: 0 },
    altaria: { s: (narrow ? 0.28 : 0.42) * k, x: W * 0.78, y: H * (narrow ? 0.44 : 0.2), vx: -1.2 * k, vy: 0, tx: W * 0.7, ty: H * 0.2, wander: 60, face: -1, sing: 0 },
    ripples: [],
    prints: [],
    bits: [],
    shines: [],
    grass: narrow
      ? [[1, Math.round(bankEnd * 0.32)]]
      : [[Math.round(bankEnd * 0.04), Math.round(bankEnd * 0.2)], [Math.round(bankEnd * 0.55), Math.round(bankEnd * 0.82)]],
    encounter: 0,
  };

  L.floor = box ? box.getBoundingClientRect().top - cr.top : H;
  sonar.ring = null;

  // Reeds at the bank edge and the far right
  for (const x of [bankEnd - 4, bankEnd - 2, bankEnd + 1, bankEnd + 3, bankEnd + 4, cols - 7, cols - 5, cols - 2]) {
    L.reeds.push({ x, h: 6 + Math.floor(rand() * 8), cat: rand() > 0.35 });
  }
  // Floating lily pads
  for (let i = 0; i < (narrow ? 2 : 6); i++) {
    L.pads.push({ x: bankEnd + 8 + rand() * (cols - bankEnd - 24), y: waterRow + 4 + Math.floor(rand() * (rows - waterRow - 6)), w: 4 + Math.floor(rand() * 5), flower: rand() < 0.4 });
  }
}

// Seeded random so the scene keeps its shape on resize
function mulberry(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- Character layer ---------- */
function put(x, y, c, ink) {
  x = Math.round(x); y = Math.round(y);
  if (x < 0 || y < 0 || x >= cols || y >= rows) return;
  const i = y * cols + x;
  chars[i] = c.charCodeAt(0);
  inks[i] = ink;
}

function text(x, y, s, ink) {
  for (let i = 0; i < s.length; i++) if (s[i] !== " ") put(x + i, y, s[i], ink);
}
// (in a color of its own, as a 0xRRGGBB number)
function putRgb(x, y, c, n) {
  x = Math.round(x); y = Math.round(y);
  if (x < 0 || y < 0 || x >= cols || y >= rows) return;
  const i = y * cols + x;
  chars[i] = c.charCodeAt(0); inks[i] = DIRECT; rgb[i] = n;
}
// Open water (not the muddy bank, which slopes out under the surface for a few rows)
const isWater = (x, y) => y > L.waterRow && (y - L.waterRow >= 5 || x > L.bankEnd - (y - L.waterRow) * 8);
// Whether a ripple ring is passing over this cell right now (it breaks up reflections)
function rippled(x, y) {
  for (const r of L.ripples) {
    const rad = (1 + r.age * 0.7) * (r.size || 1);
    if (((x - r.x) / (rad * 2 + 2)) ** 2 + ((y - r.y) / (rad * 0.5 + 1.2)) ** 2 < 1) return true;
  }
  return false;
}

// Water surface pattern
function waterChar(x, y) {
  const t = tick * 0.09;
  const d = y - L.waterRow;
  const v = Math.sin(x * 0.17 + t + d * 1.7) + Math.sin(x * 0.047 - t * 0.6 + d * 2.3) * 0.8;
  const edge = d === 0 ? 0.4 : 0;
  if (v > 1.5 - edge) return 126;
  if (v > 1.3 - edge) return 45;
  if (v > 1.18) return 46;
  return 32;
}

function drawWater() {
  const deep = Math.max(1, rows - L.waterRow);
  for (let y = L.waterRow; y < rows; y++) {
    // Brighter near the surface, fading into the dark further down
    const d = (y - L.waterRow) / deep;
    const crest = blend(tone.water, tone.foam, Math.max(0, 0.45 - d * 1.2));
    const body = blend(tone.water, tone.bg, Math.min(0.55, d * 0.7));
    for (let x = 0; x < cols; x++) {
      const c = waterChar(x, y);
      if (c === 32) continue;
      const i = y * cols + x;
      chars[i] = c; inks[i] = DIRECT;
      rgb[i] = c === 126 ? crest : body;
    }
  }
  // Glints drifting on the surface
  for (let k = 0; k < (L.narrow ? 8 : 18); k++) {
    const x = (k * 37 + Math.floor(tick / 7) * 13) % cols, y = L.waterRow + 1 + ((k * 7) % Math.max(1, Math.min(14, rows - L.waterRow - 1)));
    const ph = (tick + k * 5) % 30;
    if (ph < 9) put(x, y, ph < 3 || ph > 6 ? "'" : "*", INK.foam);
  }
}

function drawBank() {
  const { waterRow, bankEnd } = L;
  for (let k = 0; k < 5; k++) {
    const y = waterRow + k;
    if (y >= rows) break;
    const end = bankEnd - k * 8;
    for (let x = 0; x <= end; x++) {
      const i = y * cols + x;
      chars[i] = 32;
      if (k === 0) { chars[i] = x === end ? 92 : (x * 7) % 11 === 0 ? 46 : 95; inks[i] = INK.mud; }
      else if (x === end) { chars[i] = 92; inks[i] = INK.mud; }
      else if ((x * 13 + k * 5) % 7 === 0) { chars[i] = (x + k) % 3 ? 46 : 58; inks[i] = INK.mud; }
    }
  }
  for (let x = 1; x < bankEnd - 2; x++) {
    if ((x * 31) % 17 < 3) put(x, waterRow - 1, (x + Math.floor(tick / 10)) % 5 === 0 ? "/" : ",", INK.grass);
  }
}

function drawReeds() {
  for (const r of L.reeds) {
    const sway = Math.sin(tick * 0.08 + r.x) > 0.6 ? 1 : 0;
    for (let k = 1; k <= r.h; k++) {
      const top = k > r.h - 3;
      put(r.x + (top ? sway : 0), L.waterRow - k, top && r.cat ? (k === r.h ? "'" : "8") : k === r.h ? "'" : "|", top && r.cat && k < r.h ? INK.cattail : INK.reed);
    }
  }
}

// Lily pads with the notch cut in, some with a flower
function drawPads() {
  for (const p of L.pads) {
    // Nudged by nearby ripples and wakes, pulled back by its stem
    for (const r of L.ripples) {
      const dx = p.x + p.w / 2 - r.x;
      if (r.age < 6 && Math.abs(dx) < 10 && Math.abs(p.y - r.y) < 4) p.vx = (p.vx || 0) + Math.sign(dx || 1) * 0.2;
    }
    p.vx = ((p.vx || 0) - (p.ox || 0) * 0.02) * 0.9;
    p.ox = (p.ox || 0) + p.vx;
    const x = Math.round(p.x + p.ox + Math.sin(tick * 0.02 + p.y) * 1.5);
    const half = Math.floor((p.w - 1) / 2);
    const ink = p.lit > 0 ? INK.firefly : INK.leaf;
    if (p.lit > 0 && running) p.lit--;
    text(x + 1, p.y - 1, ".".concat("-".repeat(half), "v", "-".repeat(p.w - 1 - half), "."), ink);
    text(x, p.y, "(" + "_".repeat(p.w + 2) + ")", ink);
    if (p.flower) { put(x + 2, p.y - 2, "@", INK.pink); put(x + 1, p.y - 2, "(", INK.leaf); put(x + 3, p.y - 2, ")", INK.leaf); }
  }
  drawRock();
}

/* ---------- Ann Arbor's sky, and the odd rain shower ---------- */
// The time of day follows sunrise and sunset in Ann Arbor (see js/weather.js); until the
// forecast answers, or if it can't, the visitor's clock: dawn 5-8, day 8-17, dusk 17-20
// (?time=night in the address picks one)
function phaseNow(wx) {
  const asked = new URLSearchParams(location.search).get("time");
  if (["dawn", "day", "dusk", "night"].includes(asked)) return asked;
  const sky = sunPhase(wx);
  if (sky) return sky;
  const h = new Date().getHours();
  return h >= 5 && h < 8 ? "dawn" : h < 17 && h >= 8 ? "day" : h >= 17 && h < 20 ? "dusk" : "night";
}
let phase = phaseNow();
// winter Dec-Feb, spring Mar-May, summer Jun-Aug, fall Sep-Nov (?season=fall picks one)
const SEASONS = ["winter", "spring", "summer", "fall"];
function seasonNow() {
  const asked = new URLSearchParams(location.search).get("season");
  if (SEASONS.includes(asked)) return asked;
  return SEASONS[Math.floor(((new Date().getMonth() + 1) % 12) / 3)];
}
let season = seasonNow();
const SEASON_LINES = {
  winter: ["Snow is falling on the pond.", "WOOPER is trying to catch snowflakes.", "The edge of the pond froze over."],
  spring: ["Cherry petals are drifting over the pond.", "A petal landed on QUAGSIRE's head. It hasn't noticed."],
  summer: ["The pond is warm and buzzing with summer."],
  fall: ["Leaves are falling into the pond.", "WOOPER is crunching through the leaves."],
};
const SNOW_LINES = ["WOOPER is catching snowflakes on its tongue.", "The snow is piling up on the bank."];
const PHASE_LINES = {
  dawn: ["The sun is coming up over the pond.", "WOOPER is still a little sleepy."],
  day: ["The sun is warming the water."],
  dusk: ["The sun is going down over the pond.", "The first fireflies are coming out."],
  night: ["The fireflies are out over the pond.", "WOOPER is trying to stay up late.", "The stars are out tonight."],
};
const RAIN_LINES = ["WOOPER is splashing in the puddles.", "The rain is making rings all over the pond."];
const STORM_LINES = ["Thunder rumbled somewhere over Ann Arbor.", "WOOPER flinched at the thunder."];
// The real weather in Ann Arbor, once it's known: rain, snow or a storm comes down for as long as
// it lasts there, and a dry day stays dry. Made-up showers only happen if it can't be reached:
// about one visit in six it starts raining soon after you arrive, otherwise only after a while
let real = null;
const rain = { on: false, t: 0, amt: 0, snow: false, wait: Math.random() < 1 / 6 ? 150 + Math.floor(Math.random() * 450) : 1800 + Math.floor(Math.random() * 4200) };
const wet = () => real && ["rain", "snow", "storm"].includes(real.kind);
// (without the real weather, it snows in winter)
const snowing = () => (real ? real.kind === "snow" : season === "winter");
const FEELS = { clear: "clear", cloudy: "cloudy", fog: "foggy", rain: "raining", snow: "snowing", storm: "storming" };
function startRain(dur, quiet, snow = snowing()) {
  Object.assign(rain, { on: true, t: dur, snow });
  if (!quiet) say(rain.snow ? "It started to snow!" : "It started to rain!");
  const w = L.wooper;
  if (!w.sleep && !w.evolve) { emote(w, "♪", 26); w.happy = 20; say(rain.snow ? "WOOPER loves the snow!" : "WOOPER loves the rain!"); }
}
function stopRain() {
  rain.on = false; rain.wait = rnd(2400, 5000);
  say(rain.snow ? "The snow let up." : phase === "night" || phase === "dusk" ? "The rain stopped. The fireflies are back." : "The rain stopped.");
}
function setReal(wx) {
  if (!wx || !L) return;
  const was = real;
  real = wx;
  phase = phaseNow(wx);
  if (was && was.kind === wx.kind) return;
  if (!was) say(`It's ${wx.temp}°F and ${FEELS[wx.kind]} in Ann Arbor right now.`);
  if (wet()) {
    if (!rain.on || rain.snow !== snowing()) startRain(Infinity, !was);
    else rain.t = Infinity;
  } else if (rain.on && was) stopRain();
  else if (rain.on) rain.t = Math.min(rain.t, 200); // (a made-up shower winds down)
  if (wx.kind === "fog") say("Fog is hanging over the pond.");
}
function stepWeather() {
  if (tick % 720 === 0) { phase = phaseNow(real); season = seasonNow(); annArbor().then(setReal); lookUp(); }
  if (rain.on) {
    if (--rain.t <= 0) stopRain();
  } else if (running && !real && --rain.wait <= 0) startRain(rnd(300, 560));
  // A storm: now and then a flash of lightning, and the thunder after it
  if (rain.on && real && real.kind === "storm" && !bolt.t && Math.random() < 0.004) Object.assign(bolt, { t: 5, x: 0.2 + Math.random() * 0.75, seed: Math.random() * 1000 });
  if (bolt.t && --bolt.t === 1) { sfx("thunder"); const w = L.wooper; if (!w.sleep && !w.carry) { emote(w, "!", 14); w.hop = 1; } if (Math.random() < 0.5) sayIdle(STORM_LINES[Math.floor(Math.random() * STORM_LINES.length)]); }
  rain.amt += ((rain.on ? 1 : 0) - rain.amt) * 0.03;
  const want = Math.round(rain.amt * (L.narrow ? 50 : 170));
  while (L.drops.length < want) L.drops.push(newDrop(-Math.random() * L.waterRow));
  if (L.drops.length > want) L.drops.length = want;
}

const bolt = { t: 0, x: 0, seed: 0 };
// A jagged bolt from the top of the sky down to the water
function drawBolt() {
  if (bolt.t < 3) return;
  const r = mulberry(Math.floor(bolt.seed));
  let x = Math.round(bolt.x * cols);
  for (let y = 0; y < L.waterRow; y++) {
    const step = r() < 0.5 ? -1 : 1;
    put(x, y, step < 0 ? "/" : "\\", INK.white);
    x += step;
  }
}
// Fog: soft bands drifting low over the water and the bank, only in the gaps around everything else
// ...and on a calm morning, from just before sunrise until the sun is up a while, a thin
// mist lying on the water
let fogOn = false;
function drawFog() {
  fogChars.fill(0);
  const fog = real && real.kind === "fog", sun = sky.sun;
  const mist = !fog && !rain.on && sun.az < 0 && sun.alt > -4 && sun.alt < 8 && !(real && real.kind === "storm");
  fogOn = fog || mist;
  if (!fogOn) return;
  const [x0, y0, x1, y1] = L.introBox;
  for (let k = 0; k < (fog ? 6 : 2); k++) {
    const y = fog ? L.waterRow - 1 - k * 2 : L.waterRow - 1 + k * 2;
    if (y < 0) break;
    for (let x = fog ? 0 : L.bankEnd - 2; x < cols; x++) {
      const v = Math.sin(x * 0.11 + k * 1.7 + tick * 0.02 * (k % 2 ? 1 : -1)) + Math.sin(x * 0.037 - k + tick * 0.013);
      if (v < (fog ? 0.9 - k * 0.12 : 1.1) || (x >= x0 && x <= x1 && y >= y0 && y <= y1)) continue;
      fogChars[y * cols + x] = v > 1.4 ? 61 : v > 1.15 ? 126 : 45; // = ~ -
    }
  }
}

// The real sky over Ann Arbor (js/sky.js): the sun's height, the moon, and how strong the
// geomagnetic storm is, looked up again every minute
const sky = { sun: sunAt(), moon: moonAt(), kp: null, told: false };
function lookUp() {
  sky.sun = sunAt(); sky.moon = moonAt();
  spaceWeather().then((sw) => { sky.kp = sw ? sw.kp : null; });
}
const clearSky = () => rain.amt < 0.5 && !(real && ["cloudy", "fog"].includes(real.kind));
const inIntro = (x, y) => { const [x0, y0, x1, y1] = L.introBox; return x >= x0 && x <= x1 && y >= y0 && y <= y1; };

// Stars come out one by one as the sun sinks (most of them by the end of blue hour),
// twinkling, kept off the intro text
function drawSky() {
  if (light || !clearSky()) return;
  const alt = sky.sun.alt, out = 1 - Math.min(1, Math.max(0, (alt + 12) / 9));
  drawAurora();
  for (let n = 0; n < L.stars.length; n++) {
    const s = L.stars[n];
    if (n >= out * L.stars.length || inIntro(s.x, s.y)) continue;
    const tw = Math.sin(tick * 0.05 + s.ph);
    if (tw < -0.6) continue;
    const g = s.big && tw > 0.7 ? "+" : tw > 0.85 ? "*" : ".";
    // (a few burn blue-white, a few warm, the way they do on a clear night)
    const tint = n % 6 === 1 ? STAR_BLUE : n % 9 === 4 ? STAR_WARM : null;
    if (tint) putRgb(s.x, s.y, g, blend(tone.bg, tint, 0.45 + 0.5 * Math.max(0, tw)));
    else put(s.x, s.y, g, s.big || tw > 0.85 ? INK.white : INK.line);
  }
  drawMoon();
  drawMeteor(out);
}
const STAR_BLUE = [176, 200, 255], STAR_WARM = [255, 214, 168];

// Now and then on a dark night, a shooting star streaks down across the sky
function drawMeteor(out) {
  let m = sky.meteor;
  if (!m && out > 0.6 && Math.random() < 1 / 800) {
    const dir = Math.random() < 0.5 ? -1 : 1;
    m = sky.meteor = { x: cols * (0.3 + Math.random() * 0.6), y: 1 + Math.random() * L.waterRow * 0.3, dir, t: 0, life: 10 + rnd(0, 6) };
    const w = L.wooper;
    if (!w.sleep && !w.carry && Math.random() < 0.4) say("A shooting star! WOOPER made a wish.");
  }
  if (!m) return;
  const tail = m.dir > 0 ? "\\" : "/", fade = 1 - m.t / m.life;
  for (let k = 0; k < 6; k++) {
    const x = m.x - m.dir * k * 2.2, y = m.y - k * 0.9;
    if (inIntro(Math.round(x), Math.round(y))) continue;
    putRgb(x, y, k ? tail[0] : "*", blend(tone.bg, [250, 248, 236], fade * (1 - k / 7)));
  }
  m.x += m.dir * 2.2; m.y += 0.9;
  if (++m.t >= m.life || m.y >= L.waterRow - 3) sky.meteor = null;
}

/* ---------- Clouds: drifting across, a few wisps on a clear day, a whole deck when it's
   cloudy, heavy and dark in the rain; lit by the sky, so pink and gold at golden hour ---------- */
const clouds = [];
function cloudsWanted() {
  const few = L.narrow ? 0.5 : 1, kind = real ? real.kind : "clear";
  if (kind === "fog") return { puffs: 0, wisps: 0 };
  if (kind === "clear") return { puffs: Math.round(2 * few), wisps: Math.round(3 * few) };
  return { puffs: Math.round(7 * few), wisps: Math.round(2 * few), heavy: kind !== "cloudy" };
}
// A puffy cloud: a row of round bumps on a flat bottom, outlined the classic way, (__)
function makePuff(heavy) {
  const k = Math.min(2, Math.max(0.75, cols / 150));
  const r0 = (heavy ? 4.2 + Math.random() * 1.8 : 2.6 + Math.random() * 1.4) * k, n = 2 + rnd(heavy ? 2 : 1, heavy ? 4 : 2);
  const bumps = [];
  let x = 1;
  for (let i = 0; i < n; i++) {
    const r = r0 * (0.75 + Math.random() * 0.5) * (i === 0 || i === n - 1 ? 0.72 : 1.1);
    x += i ? r * 1.7 : r * 2; bumps.push([x, r]);
  }
  const tall = Math.max(...bumps.map(([, r]) => r)), base = Math.ceil(tall * 1.5);
  const inside = (cx, cy) => cy <= base && cy >= 0 && (bumps.some(([bx, r]) => ((cx - bx) / (2 * r)) ** 2 + ((cy - (base - r * 0.5)) / r) ** 2 <= 1) || (cy === base && cx >= bumps[0][0] - bumps[0][1] && cx <= bumps[n - 1][0] + bumps[n - 1][1]));
  const cells = [], wide = Math.ceil(x + bumps[n - 1][1] * 2) + 2;
  for (let cy = 0; cy <= base; cy++) {
    for (let cx = 0; cx <= wide; cx++) {
      if (!inside(cx, cy)) continue;
      const up = inside(cx, cy - 1), lf = inside(cx - 1, cy), rt = inside(cx + 1, cy), dn = inside(cx, cy + 1);
      const low = cy / base;
      let g = !lf ? "(" : !rt ? ")" : !dn ? "_" : !up ? (inside(cx - 1, cy - 1) || inside(cx + 1, cy - 1) ? "." : "-") : " ";
      // (soft shading inside: a few specks up top, thickening into the shadow underneath)
      if (g === " ") { const h = (cx * 7 + cy * 13 + ((cx * cy) % 5)) % 11; g = low > 0.7 ? (h < 4 ? ":" : h < 6 ? "." : " ") : low > 0.45 ? (h < 2 ? "." : " ") : " "; }
      cells.push([cx, cy, g, low > 0.55 ? 1 : 0]);
    }
  }
  return { cells, w: wide, h: base + 1 };
}
// A wisp: a long thin streak, high up
function makeWisp() {
  const len = Math.round(rnd(16, 40) * Math.min(1.8, Math.max(0.6, cols / 150))), cells = [];
  for (let i = 0; i < len; i++) {
    const mid = Math.abs(i / len - 0.5) < 0.3;
    if (Math.random() < 0.85) cells.push([i, 0, Math.random() < 0.6 ? "~" : "-", 0]);
    if (mid && Math.random() < 0.5) cells.push([i + 3, -1, Math.random() < 0.5 ? "-" : "~", 0]);
  }
  return { cells, w: len + 4, h: 2, wisp: true };
}
// Clouds keep below the nav and in the upper half of the sky
function newCloud(wisp, heavy, anywhere) {
  const c = wisp ? makeWisp() : makePuff(heavy);
  const nav = document.querySelector(".nav"), roof = nav ? Math.ceil(nav.getBoundingClientRect().bottom - canvas.getBoundingClientRect().top) / ch + 1 : 2;
  const low = Math.max(roof + 1, Math.round(L.waterRow * (wisp ? 0.32 : heavy ? 0.5 : 0.46)) - c.h);
  return Object.assign(c, { x: anywhere ? Math.random() * cols - c.w / 2 : -c.w - Math.random() * 40, y: rnd(Math.ceil(roof) + (wisp ? 0 : 1), Math.max(Math.ceil(roof) + 1, low)), v: (wisp ? 0.05 : 0.025) + Math.random() * 0.03, heavy });
}
// The color of a cloud's top and its underside, for the light in the sky right now
const CLOUD = {
  dark: { day: [[210, 218, 218], [150, 166, 172]], gold: [[236, 200, 206], [242, 150, 98]], blue: [[150, 158, 210], [104, 112, 168]], night: [[104, 114, 130], [66, 76, 92]] },
  light: { day: [[112, 132, 138], [146, 160, 166]], gold: [[186, 128, 140], [206, 116, 70]], blue: [[98, 108, 160], [120, 118, 172]], night: [[90, 100, 116], [110, 116, 126]] },
};
function cloudColors(heavy) {
  const w = lightOf(sky.sun.alt), set = CLOUD[light ? "light" : "dark"], out = [[0, 0, 0], [0, 0, 0]];
  let sum = 0;
  for (const k in w) sum += w[k];
  for (const k in w) for (const p of [0, 1]) for (const c of [0, 1, 2]) out[p][c] += (set[k][p][c] * w[k]) / (sum || 1);
  // (rain clouds are heavier and grayer)
  if (heavy) for (const p of out) for (const c of [0, 1, 2]) p[c] = p[c] * 0.72 + (light ? 70 : 40) * 0.28;
  return out;
}
function drawClouds() {
  const want = cloudsWanted(), puffs = clouds.filter((c) => !c.wisp && !c.gone).length, wisps = clouds.filter((c) => c.wisp && !c.gone).length;
  // (new ones gather where they are; extra ones thin away)
  const fresh = !clouds.length;
  for (let i = puffs; i < want.puffs; i++) clouds.push(Object.assign(newCloud(false, want.heavy, true), { fade: fresh ? 1 : 0 }));
  for (let i = wisps; i < want.wisps; i++) clouds.push(Object.assign(newCloud(true, false, true), { fade: fresh ? 1 : 0 }));
  let extraP = puffs - want.puffs, extraW = wisps - want.wisps;
  for (const c of clouds) if (!c.gone && (c.wisp ? extraW-- > 0 : extraP-- > 0)) c.gone = true;
  const colors = [cloudColors(false), cloudColors(true)], dim = light ? 1 : 0.55 + 0.45 * (1 - lightOf(sky.sun.alt).night);
  for (let i = clouds.length - 1; i >= 0; i--) {
    const c = clouds[i];
    c.x += c.v;
    c.fade = Math.max(0, Math.min(1, c.fade + (c.gone ? -1 : 1) / 48));
    if (c.gone && !c.fade) { clouds.splice(i, 1); continue; }
    if (c.x > cols + 2) Object.assign(c, newCloud(c.wisp, want.heavy, false), { fade: 1 });
    const [top, under] = colors[c.heavy ? 1 : 0];
    for (const [dx, dy, g, part] of c.cells) {
      const x = Math.round(c.x + dx), y = c.y + dy;
      if (x < 0 || x >= cols || y < 0 || y >= L.waterRow - 1) continue;
      const i2 = y * cols + x;
      if (g === " ") { chars[i2] = 32; continue; } // (the inside hides the stars behind it)
      const a = (c.wisp ? 0.55 : 0.9) * dim * c.fade * (inIntro(x, y) ? 0.45 : 1);
      putRgb(x, y, g, blend(tone.bg, part ? under : top, a));
    }
  }
}

/* ---------- The far shore: a line of pines across the water, faint with distance ---------- */
function drawShore() {
  if (!L.shore) {
    const r = mulberry(5), hi = L.narrow ? 3 : 5, a = r() * 6, b = r() * 6;
    L.shore = Array.from({ length: cols }, (_, x) => Math.max(1, Math.min(hi, Math.round(hi * 0.45 + Math.sin(x * 0.11 + a) * hi * 0.3 + Math.sin(x * 0.29 + b) * hi * 0.2 + (r() - 0.5) * 1.6))));
  }
  const from = L.bankEnd + 3, c = unpack(paletteNum[INK.reed]), a = light ? 0.42 : 0.3 + 0.12 * (1 - lightOf(sky.sun.alt).night);
  for (let x = from; x < cols; x++) {
    const h = L.shore[x], l = L.shore[x - 1] ?? h, r = L.shore[x + 1] ?? h;
    const top = L.waterRow - 1 - h, g = h > l && h >= r ? "^" : h > l ? "/" : h < l ? "\\" : h > r ? "\\" : "-";
    if (!inIntro(x, top)) putRgb(x, top, g, blend(tone.bg, c, a));
    for (let y = top + 1; y < L.waterRow; y++) if ((x + y) % 3 === 0 && !inIntro(x, y)) putRgb(x, y, ":", blend(tone.bg, c, a * 0.6));
  }
}

// Where the moon sits on screen: across the open sky by its bearing (east on the left,
// since the pond looks south), up from the waterline by its height. Clear of the intro text
function moonSpot() {
  const m = sky.moon, r = L.narrow ? 2 : W < 1100 ? 3 : 4, horizon = L.waterRow - 2, [, , x1, y1] = L.introBox;
  let left = 2 * r + 3, top = r + 2;
  const right = cols - 2 * r - 4;
  if (cols - x1 > 8 * r + 12) left = Math.max(left, Math.round(x1) + 2 * r + 4);
  else top = Math.max(top, Math.round(y1) + r + 2);
  if (right <= left || horizon <= top) return null;
  const az = Math.max(-110, Math.min(110, m.az));
  return { r, x: Math.round(left + ((az + 110) / 220) * (right - left)), y: Math.round(horizon - Math.min(1, Math.max(0, m.alt) / 65) * (horizon - top)) };
}
// (low in the sky it's warmer, the way it rises orange)
const moonColor = () => { const low = 1 - Math.min(1, Math.max(0, sky.moon.alt / 22)); return [244, 241 - 46 * low, 232 - 112 * low]; };
const moonUp = () => !light && clearSky() && sky.sun.alt < -2 && sky.moon.alt > -3 && sky.moon.lit > 0.02;

// Tonight's moon, as full as it really is, rising out of the pond and setting into it
function drawMoon() {
  const spot = moonUp() && moonSpot();
  if (!spot) return;
  const c = moonColor();
  for (const [dx, dy, g, b] of moonCells(spot.r, sky.moon.age)) {
    const y = spot.y + dy;
    if (y >= L.waterRow) continue;
    putRgb(spot.x + dx, y, g, blend(tone.bg, c, g === "." && !b ? 0.22 : 0.3 + 0.7 * b));
  }
}
// ...and its light on the water: a path of glints under it, longer when it's low, broken
// up wherever something swims through
function drawGlade() {
  const spot = moonUp() && moonSpot();
  if (!spot) return;
  const m = sky.moon, c = moonColor(), depth = rows - L.waterRow;
  const len = Math.round(depth * (0.4 + 0.6 * (1 - Math.min(1, Math.max(0, m.alt) / 60))));
  for (let k = 1; k <= len; k++) {
    const y = L.waterRow + k, half = spot.r * 2 * (0.35 + m.lit * 0.65) * (0.7 + (k / len) * 0.9);
    const sway = Math.round(Math.sin(k * 0.9 + tick * 0.12) * 1.3);
    for (let dx = -Math.ceil(half); dx <= Math.ceil(half); dx++) {
      const x = spot.x + dx + sway;
      const v = Math.sin(x * 0.7 + k * 2.1 + tick * 0.21) + Math.sin(x * 0.23 - tick * 0.13 + k);
      if (v < 0.1 + (Math.abs(dx) / half) * 1.1 || !isWater(x, y) || rippled(x, y)) continue;
      const f = (1 - k / (len + 1)) * (0.45 + 0.55 * m.lit);
      putRgb(x, y, v > 1.3 ? "=" : v > 0.75 ? "~" : "-", blend(tone.water, c, 0.25 + 0.65 * f));
    }
  }
}

// The northern lights, on the rare nights a storm is strong enough to reach Ann Arbor
// (Kp about 6 and up): only when it's properly dark and clear
function drawAurora() {
  const s = auroraStrength(sky.kp);
  if (!s || sky.sun.alt > -10) return;
  if (!sky.told) { sky.told = true; say("The northern lights are out over Ann Arbor tonight!"); }
  const horizon = L.waterRow - 2;
  // (behind the intro too: its glow keeps the words readable)
  aurora((x, y, g, c, b) => putRgb(x, y, g, blend(tone.bg, c, 0.3 + 0.7 * b)),
    cols, horizon, Math.round(horizon * (0.25 + 0.35 * s)), tick, s);
}

function newDrop(y) {
  return { x: Math.random() * (cols + L.waterRow * 0.5), y, v: 1.6 + Math.random() * 0.9, land: L.waterRow + Math.floor(Math.random() * Math.max(1, rows - L.waterRow)) };
}
// Rain falling slantwise, ringing the water where it lands
function drawRain() {
  const snow = rain.snow;
  for (const d of L.drops) {
    if (snow) { d.y += d.v * 0.3; d.x += Math.sin(d.y * 0.4 + d.v * 9) * 0.25 - 0.05; }
    else { d.y += d.v; d.x -= d.v * 0.35; }
    if (d.y >= (snow ? L.waterRow : d.land) || d.x < 0) {
      if (!snow && d.y >= d.land && Math.random() < 0.35) L.ripples.push({ x: Math.round(d.x), y: d.land, age: 2, life: 10, size: 0.5 });
      Object.assign(d, newDrop(-Math.random() * 6)); continue;
    }
    const [x0, y0, x1, y1] = L.introBox;
    if (d.y >= 0 && !(d.x >= x0 && d.x <= x1 && d.y >= y0 && d.y <= y1)) {
      if (snow) put(d.x, d.y, d.v > 2 ? "*" : ".", INK.white);
      else put(d.x, d.y, d.y >= L.waterRow ? "," : "/", INK.foam);
    }
  }
}

// The season drifting down: snow in winter, cherry petals in spring, leaves in fall (summer
// has its fireflies instead). Petals and leaves that reach the pond float off on it
const drift = [];
const DRIFT = { winter: 120, spring: 90, summer: 0, fall: 80 };
function newBit(anywhere) {
  const kind = season, top = anywhere ? Math.random() * L.waterRow : -1 - Math.random() * 4;
  const b = { kind, x: Math.random() * (cols + 20) - (kind === "spring" ? 20 : 0), y: top, ph: Math.random() * 6.28, float: 0 };
  if (kind === "winter") Object.assign(b, { vx: -0.05 + Math.random() * 0.1, vy: 0.15 + Math.random() * 0.2 });
  if (kind === "spring") Object.assign(b, { vx: 0.22 + Math.random() * 0.25, vy: 0.1 + Math.random() * 0.14 });
  if (kind === "fall") Object.assign(b, { vx: -0.15 + Math.random() * 0.3, vy: 0.18 + Math.random() * 0.16, ink: ["red", "orange", "gold", "cattail"][Math.floor(Math.random() * 4)] });
  b.land = L.waterRow + Math.floor(Math.random() * Math.max(1, Math.min(7, rows - L.waterRow - 1)));
  return b;
}
function drawSeason() {
  // (falling snow in winter only while it's really snowing, if the weather is known)
  const want = Math.round(DRIFT[season] * (L.narrow ? 0.4 : 1) * (season === "winter" ? (real && real.kind !== "snow" ? 0 : 1) : 1 - rain.amt * 0.7));
  for (let i = drift.length - 1; i >= 0; i--) if (drift[i].kind !== season) drift.splice(i, 1);
  // (the sky starts full; later ones come in from the top)
  const fresh = !drift.length;
  while (drift.length < want) drift.push(newBit(fresh));
  if (drift.length > want) drift.length = want;
  const [x0, y0, x1, y1] = L.introBox;
  for (const b of drift) {
    b.ph += 0.12;
    if (b.float > 0) {
      // Floating on the water, bobbing along until it drifts off
      b.x += 0.06; b.float--;
      if (b.float === 0 || b.x > cols) Object.assign(b, newBit());
      else put(b.x, b.y, b.kind === "fall" ? "%" : "'", INK[b.kind === "fall" ? b.ink : "pink"]);
      continue;
    }
    b.x += b.vx + Math.sin(b.ph) * (b.kind === "fall" ? 0.3 : 0.15); b.y += b.vy;
    const ground = b.x < L.bankEnd ? L.waterRow - 1 : b.land;
    if (b.y >= ground || b.x > cols + 2 || b.x < -22) {
      if (b.kind !== "winter" && b.y >= ground && b.x >= L.bankEnd) { b.y = b.land; b.float = rnd(60, 160); }
      else Object.assign(b, newBit());
      continue;
    }
    if (b.y < 0 || (b.x >= x0 && b.x <= x1 && b.y >= y0 && b.y <= y1)) continue;
    if (b.kind === "winter") put(b.x, b.y, b.vy > 0.2 ? "*" : ".", INK.white);
    else if (b.kind === "spring") put(b.x, b.y, Math.sin(b.ph) > 0 ? "*" : "'", INK.pink);
    else put(b.x, b.y, ["%", "*", "%", "~"][Math.floor(b.ph) % 4], INK[b.ink]);
  }
  if (season !== "winter") return;
  // Winter: snow on the bank, ice along its edge and around the far reeds
  const { waterRow, bankEnd } = L;
  for (let x = 0; x < bankEnd; x++) if ((x * 5) % 7 < 5) put(x, waterRow, (x * 7) % 11 === 0 ? "." : "_", INK.white);
  for (let k = 0; k < 3 && waterRow + k < rows; k++) {
    const from = bankEnd - k * 8 + 1, wide = (L.narrow ? 6 : 12) - k * 3;
    for (let x = from; x < from + wide; x++) put(x, waterRow + k, (x + k) % 4 === 0 ? "-" : "=", k ? INK.foam : INK.white);
  }
  for (let x = cols - (L.narrow ? 5 : 9); x < cols; x++) put(x, waterRow, x % 3 ? "=" : "-", INK.white);
}

function drawFlies() {
  if (light) return;
  // Fireflies at dusk and night; only a few by day, and they hide from the rain
  // (twice as many all summer, fewer in winter)
  const many = { summer: 1, winter: 0.25 }[season] ?? 0.5;
  const n = Math.round(L.flies.length * many * { night: 1, dusk: 0.7, dawn: 0.3, day: 0.25 }[phase] * (1 - rain.amt));
  for (const f of L.flies.slice(0, n)) {
    f.ph += f.sp;
    const glow = Math.sin(f.ph * 3);
    if (glow > 0.3) put(f.x + Math.sin(f.ph) * 4, f.y + Math.cos(f.ph * 0.7) * 1.5, glow > 0.8 ? "*" : ".", INK.firefly);
  }
}

function drawRipples() {
  if (L.wake != null) {
    if (L.wake >= cols) L.wake = null;
    else { L.ripples.push({ x: L.wake, y: L.waterRow + 1 + (Math.floor(L.wake / 6) % 2), age: 2, life: 14, size: 0.8 }); L.wake += 6; }
  }
  L.ripples = L.ripples.filter((r) => r.age < (r.life || 16));
  for (const r of L.ripples) {
    const rad = (1 + r.age * 0.7) * (r.size || 1);
    const c = r.age < 5 ? "o" : r.age < 11 ? "~" : ".";
    for (let a = 0; a < 6.28; a += 0.14) {
      const y = r.y + Math.sin(a) * rad * 0.5;
      if (y >= L.waterRow) put(r.x + Math.cos(a) * rad * 2, y, c, INK.foam);
    }
    r.age++;
  }
}

/* ---------- Painted layer ---------- */
// Each tick lists where every Pokémon is and how it's posed; the frames paint that list
function actor(def, x, y, s, st, opt = {}) {
  drawn.push({ def, x, y, s, st, opt });
  return [x, y, def.w * s, def.h * s];
}

// Somewhere between last tick's pose and this one (a = 0..1)
function between(b, c, a) {
  if (!b || a >= 1 || Math.abs(b.x - c.x) > 150 * L.k || Math.abs(b.y - c.y) > 150 * L.k) return c;
  const mix = (u, v) => (typeof u === "number" && typeof v === "number" ? u + (v - u) * a : v);
  const st = {}, opt = {};
  for (const key in c.st) st[key] = mix(b.st[key], c.st[key]);
  for (const key in c.opt) opt[key] = mix(b.opt[key], c.opt[key]);
  // (a turn that wrapped all the way round snaps instead of spinning back)
  if (Math.abs((b.opt.rot || 0) - (c.opt.rot || 0)) > 3) opt.rot = c.opt.rot;
  return { def: c.def, x: mix(b.x, c.x), y: mix(b.y, c.y), s: mix(b.s, c.s), st, opt };
}

function paintActor(def, x, y, s, st, opt) {
  const g = pg;
  g.save();
  g.translate(x, y);
  if (opt.rot) {
    // Birds turn about their middle; everyone else about their feet
    const py = opt.mid ? (def.h * s) / 2 : def.h * s;
    g.translate((def.w * s) / 2, py);
    g.rotate(opt.rot);
    g.translate((-def.w * s) / 2, -py);
  }
  // Squash and stretch, anchored at the feet (birds: at their middle)
  if (opt.sx != null || opt.sy != null) {
    const ay = opt.mid ? (def.h * s) / 2 : def.h * s;
    g.translate((def.w * s) / 2, ay);
    g.scale(opt.sx ?? 1, opt.sy ?? 1);
    g.translate((-def.w * s) / 2, -ay);
  }
  g.scale(opt.flip ? -s : s, s);
  if (opt.flip) g.translate(-def.w, 0);
  def.draw(pg, st);
  if (opt.glow) {
    pg.save();
    pg.globalCompositeOperation = "source-atop";
    pg.fillStyle = `rgba(255, 255, 250, ${opt.glow})`;
    pg.fillRect(-(def.pad || 0), -(def.pad || 0), def.w + 2 * (def.pad || 0), def.h + 2 * (def.pad || 0));
    pg.restore();
  }
  pg.restore();
  // Fading and tinting the part below its waterline
  if (opt.wet != null) {
    const top = y + opt.wet * s, wide = def.w * s + 80;
    const fadeGrad = pg.createLinearGradient(0, top, 0, top + 34 * L.k);
    fadeGrad.addColorStop(0, "rgba(0,0,0,0.78)");
    fadeGrad.addColorStop(1, "rgba(0,0,0,1)");
    pg.save();
    pg.globalCompositeOperation = "destination-out";
    pg.fillStyle = fadeGrad;
    pg.fillRect(x - 40, top, wide, def.h * s + 200);
    pg.restore();
    pg.save();
    pg.globalCompositeOperation = "source-atop";
    pg.fillStyle = light ? "rgba(150, 196, 190, 0.8)" : "rgba(40, 110, 104, 0.8)";
    pg.fillRect(x - 40, top, wide, def.h * s + 200);
    pg.restore();
  }
}

// Overworld reactions: whether the pointer is within r (scaled) of an actor's box
function near(o, r) {
  if (!pointer.active || !o.box) return false;
  const b = o.box;
  const dx = Math.max(b[0] - pointer.x, 0, pointer.x - b[0] - b[2]);
  const dy = Math.max(b[1] - pointer.y, 0, pointer.y - b[1] - b[3]);
  return Math.hypot(dx, dy) < r * L.k;
}
function emote(o, mark, dur = 20) { o.emote = { mark, t: dur, age: 0 }; }

// Roaming the water the way the birds roam the sky: pick a random spot, swim there at a
// random pace, drift to a stop, idle for a random while, then pick again
function roam(o, minX, maxX, speed) {
  if (o.vx == null) { o.vx = 0; o.rest = 10 + Math.floor(Math.random() * 60); o.tx = o.x; o.dy = 0; o.ty = 0; }
  if (o.rest > 0) {
    if (--o.rest === 0) {
      o.tx = minX + Math.random() * Math.max(1, maxX - minX);
      o.sp = speed * (0.45 + Math.random() * 0.9);
      o.ty = (Math.random() - 0.5) * 16 * L.k; // a little nearer or farther
    }
  } else if (Math.abs(o.tx - o.x) < 8 * L.k) o.rest = 15 + Math.floor(Math.random() * 120);
  const want = o.rest > 0 ? 0 : Math.sign(o.tx - o.x) * o.sp;
  o.vx += (want - o.vx) * 0.05 + (Math.random() - 0.5) * 0.04 * L.k; // easing, plus a little current
  o.x += o.vx;
  if (o.x < minX || o.x > maxX) { o.x = Math.max(minX, Math.min(maxX, o.x)); o.vx = 0; }
  o.dy += (o.ty - o.dy) * 0.02;
}

// A damped spring on o[key]: it chases the target, overshoots a little and settles
function spring(o, key, target, stiff, damp) {
  const v = key + "V";
  o[v] = ((o[v] || 0) + (target - (o[key] || 0)) * stiff) * damp;
  return (o[key] = (o[key] || 0) + o[v]);
}

// A small wake trailing behind whoever is swimming
function wake(o, w, waterline, min) {
  if (Math.abs(o.vx || 0) < min * L.k || tick % 6) return;
  const back = o.vx < 0 ? o.x + w * 0.8 : o.x + w * 0.2;
  L.ripples.push({ x: Math.round(back / cw), y: Math.max(L.waterRow, Math.round(waterline / ch)), age: 4, life: 11 });
}

// Where each swimmer (and Wooper) sits on screen, above the water
function spanOf(key) {
  // (While Quagsire comes back up, its spot counts as taken)
  if (L[key] && L[key].carry) return null;
  if (key === "quag") { const q = L.quag; return q.box || q.dive > 40 ? [q.x, q.x + QUAGSIRE.w * q.s, q.y + (q.dy || 0), L.waterY] : null; }
  if (key === "lapras") { const p = L.lapras; return L.showLapras && !p.away ? [p.x, p.x + LAPRAS.w * p.s, p.y + (p.dy || 0), p.y + (p.dy || 0) + LAPRAS.wet * p.s] : null; }
  if (key === "wooper") { const w = L.wooper; return [w.x, w.x + SPRITES.wooper.w * w.s, L.waterY - SPRITES.wooper.h * w.s, L.waterY]; }
  return null;
}
// Keeping a swimmer out of the others' way: it stays on its own side of anyone at a similar depth
function lane(o, key, w, others) {
  const me = spanOf(key), gap = 14 * L.k;
  if (!me) return;
  for (const other of others) {
    const b = spanOf(other);
    if (!b || Math.min(me[3], b[3]) - Math.max(me[2], b[2]) < 12 * L.k) continue;
    if (o.x + w / 2 < (b[0] + b[1]) / 2) {
      const lim = b[0] - gap - w;
      if (o.tx > lim) o.tx = lim;
      if (o.x > lim) { o.x += (lim - o.x) * 0.35; o.vx = Math.min(o.vx, 0); }
    } else {
      const lim = b[1] + gap;
      if (o.tx < lim) o.tx = lim;
      if (o.x < lim) { o.x += (lim - o.x) * 0.35; o.vx = Math.max(o.vx, 0); }
    }
  }
}

// Dust kicked up by running feet, and droplets shaken off
function dust(x, y, dir) {
  L.bits.push({ x, y, vx: dir * (0.6 + Math.random()) * L.k, vy: -0.3 * L.k, g: 0, age: 0, life: 6, chars: ".:'", ink: INK.mud });
}
function drop(x, y, vx, vy) {
  L.bits.push({ x, y, vx: vx * L.k * 2, vy: vy * L.k * 4, g: 0.6 * L.k, age: 0, life: 12, chars: "'.", ink: INK.foam });
}
// A ripple plus a spray of droplets where something hits the water
function splash(x, n) {
  sfx("splash", n);
  L.ripples.push({ x: Math.round(x / cw), y: L.waterRow + 1, age: 0 });
  for (let i = 0; i < n; i++) drop(x + (Math.random() - 0.5) * 30 * L.k, L.waterY, (Math.random() - 0.5) * 2.4, -1 - Math.random() * 1.4);
}
// An occasional line about what someone's doing, only when the box is quiet
function sayIdle(line) {
  if (talk.queue.length || talk.shown < talk.line.length || talk.hold > 0) return;
  say(line);
  talk.idle = 140 + Math.floor(Math.random() * 90);
}
function pickWeighted(list) {
  let r = Math.random() * list.reduce((a, b) => a + b[1], 0);
  for (const [name, wt] of list) if ((r -= wt) <= 0) return name;
  return list[0][0];
}
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

// Wooper's overworld routine: what it does next, picked at random (rarely the same thing twice)
const WOOPER_ACTS = [["stroll", 5], ["run", 1.2], ["look", 3], ["hop", 1.5], ["spin", 1], ["shake", 1.4], ["sniff", 2.4], ["stretch", 1.4], ["sit", 2], ["yawn", 1], ["splash", 1], ["trick", 1]];
function startWooperAct(w, minX, maxX) {
  let name = pickWeighted(WOOPER_ACTS);
  if (name === w.lastAct) name = pickWeighted(WOOPER_ACTS);
  if ((w.idle > 500 || phase === "night") && Math.random() < 0.2) name = "yawn"; // getting sleepy when nobody's around, or late
  w.lastAct = name;
  const a = { name, t: 0, dur: 30 };
  w.speed = 3.2 * L.k;
  if (name === "stroll" || name === "run") {
    const far = name === "run" || Math.random() < 0.3;
    const d = (far ? 0.45 + Math.random() * 0.3 : 0.12 + Math.random() * 0.25) * (maxX - minX);
    let dir = Math.random() < 0.5 ? -1 : 1;
    if (w.x + dir * d < minX || w.x + dir * d > maxX) dir = -dir;
    w.target = Math.max(minX, Math.min(maxX, w.x + dir * d));
    w.speed = (name === "run" ? 5.6 : 1.8 + Math.random() * 1.6) * L.k;
    a.dur = 400;
  }
  else if (name === "look") { a.dur = rnd(28, 50); if (Math.random() < 0.5) emote(w, "?", 18); }
  else if (name === "hop") a.dur = 9 * rnd(1, 3) + 4;
  else if (name === "spin") a.dur = rnd(16, 24);
  else if (name === "trick") { a.dur = 24; a.kind = Math.random() < 0.55 ? "flip" : "twirl"; }
  else if (name === "shake") { a.dur = 16; if (Math.random() < 0.3) sayIdle("WOOPER shook itself off. Pond water everywhere."); }
  else if (name === "sniff") { a.dur = rnd(30, 50); if (Math.random() < 0.3) sayIdle("WOOPER is poking at the mud."); }
  else if (name === "stretch") a.dur = 24;
  else if (name === "sit") a.dur = rnd(50, 110);
  else if (name === "yawn") a.dur = 26;
  else if (name === "splash") { a.go = true; a.at = 0; w.target = maxX; w.speed = 2.6 * L.k; a.dur = 400; }
  w.act = a;
}

// Wingbeats: the phase runs at the bird's own rate, the beat eases in and out, and it
// returns how far the wings came down this tick: that's the push that holds it up
function beat(o, rate, flapping, ease) {
  o.amp = (o.amp || 0) + ((flapping ? 1 : 0) - (o.amp || 0)) * ease;
  const before = stroke(o.ph || 0);
  o.ph = (o.ph || 0) + rate * (0.35 + 0.65 * o.amp);
  return Math.max(0, before - stroke(o.ph)) * o.amp;
}
// Sparkles left hanging in the air
function sparkle(x, y) {
  L.bits.push({ x, y, vx: (Math.random() - 0.5) * L.k, vy: (Math.random() - 0.5) * L.k, g: 0, age: 0, life: 10, chars: "*+.", ink: INK.firefly });
}
// A shiny one's star (see SHINE in ascii.js)
function shine(x, y) { L.shines.push({ x, y, age: 0 }); }

// Air tricks: a loop-the-loop (flown along a circle), a barrel roll (seen side on, it
// turns over and back) or a spin (turning round and round as it goes)
function startTrick(o, name, dur, R = 0) { o.trick = { name, t: 0, dur, R, lx: o.x, ly: o.y }; }
function doTrick(o, dir) {
  const k = o.trick, u = ++k.t / k.dur, e = u * u * (3 - 2 * u), out = { rot: 0, sx: 1, sy: 1 };
  if (k.name === "loop") {
    const th = e * Math.PI * 2;
    o.x = k.lx + Math.sin(th) * k.R * dir;
    o.y = k.ly - k.R + Math.cos(th) * k.R;
    o.vx = dir * (k.R / k.dur) * 1.2; o.vy = 0;
    out.rot = -th * dir;
  }
  if (k.name === "roll") out.sy = Math.cos(e * Math.PI * 2);
  if (k.name === "spin") out.sx = Math.cos(e * Math.PI * 4);
  if (k.t >= k.dur) o.trick = null;
  return out;
}
// Whether there's open sky for a trick (a loop climbs 2R above and sweeps R ahead)
function skyRoom(o, w, R, dir, top, left) {
  return o.y - 2 * R > top - 10 * L.k && o.x + w / 2 + dir * R > left && o.x + w / 2 + dir * R < W - w / 2;
}

// Quagsire's little routines, each a few seconds long
const QUAG_ACTS = { wave: 40, scratch: 40, stretch: 42, pat: 30, slap: 24, twirl: 26 };
function quagAct(q, name, dur) {
  q.act = { name, t: 0, dur: dur || QUAG_ACTS[name] + Math.floor(Math.random() * 14) };
  if (name === "pat" && Math.random() < 0.5) emote(q, "♪", 18);
  if (name === "scratch" && Math.random() < 0.4) emote(q, "?", 16);
  if (name === "twirl") { q.byV = -3 * L.k; emote(q, "♪", 20); }
  if (name === "stretch" && Math.random() < 0.3) sayIdle("QUAGSIRE had a big stretch.");
  if (name === "twirl" && Math.random() < 0.4) sayIdle("QUAGSIRE did a little twirl.");
}

// What its arm and body do this tick for the routine it's in
function quagPose(q, qw) {
  const a = q.act, out = { reach: 0, wave: 0, pat: 0, lean: 0, sx: 1, sy: 1, shut: false };
  let up = 0;
  if (a) {
    const n = a.t, u = n / a.dur, ease = Math.sin(Math.PI * Math.min(1, u * 1.15));
    if (a.name === "wave") { up = n < a.dur - 5 ? 1 : 0; out.wave = 1; }
    if (a.name === "scratch") { up = n < a.dur - 5 ? 1 : 0; out.reach = -0.62 + Math.sin(n * 1.7) * 0.07; out.lean = -0.4; out.shut = n % 10 < 5; }
    if (a.name === "stretch") {
      up = n < a.dur - 6 ? 1 : 0; out.reach = -0.2 + Math.sin(n * 0.3) * 0.04;
      out.sy = 1 + ease * 0.07; out.sx = 1 - ease * 0.04; out.shut = u > 0.2 && u < 0.8;
    }
    if (a.name === "pat") out.pat = Math.abs(Math.sin(n * 0.75)) * (1 - u);
    if (a.name === "slap") {
      // Winding up, then swinging down hard on the water beside it
      up = n < 8 ? 1 : 0; out.reach = n < 8 ? -0.15 : 0;
      if (n >= 8 && n < 12) q.up = Math.min(q.up, 1 - (n - 7) * 0.2);
      if (n === 11) {
        const hx = q.x + qw * 0.92;
        splash(hx, 9);
        for (let i = 0; i < 4; i++) drop(hx, L.waterY, 0.6 + Math.random() * 1.6, -1.6 - Math.random() * 1.2);
        q.byV = 1.8 * L.k;
        const w = L.wooper;
        if (w.box && !w.sleep && Math.abs(w.box[0] + w.box[2] / 2 - hx) < 160 * L.k) { emote(w, "!", 14); w.hop = 1; }
      }
    }
    if (a.name === "twirl") { out.sx = Math.cos(u * Math.PI * 2); out.sy = 1 + Math.sin(u * Math.PI) * 0.03; }
    if (a.name === "five") { up = n < a.dur - 5 ? 1 : 0; out.reach = n >= 12 && n < 17 ? 0.3 : 0.08; out.lean = 0.3; }
  }
  // Raising and lowering the arm quickly, with a little overshoot
  spring(q, "up", up, 0.32, 0.62);
  if (q.up < 0) q.up = 0;
  return out;
}

/* ---------- Pokémon doing things together ---------- */
// Now and then two of them get up to something: WOOPER and QUAGSIRE meet at the water's
// edge for a high-five, or WOOPER finds a berry and WINGULL swoops in for it
function together() {
  const w = L.wooper, q = L.quag, gl = L.gull, ev = L.together;
  if (!ev) {
    if (L.entry || !running || w.sleep || w.evolve || w.evolvePending || pointer.active || w.air) return;
    if (q.dive == null && !q.act && Math.random() < 0.0012) L.together = { name: "five", t: 0, go: -1 };
    else if (!gl.flee && !gl.skim && !gl.swipe && Math.random() < 0.0008) startBerry();
    return;
  }
  ev.t++;
  if (ev.name === "five") highFive(w, q, ev);
  else berryTrouble(w, gl, ev);
}
function endTogether() { L.together = null; L.quag.turn = false; L.wooper.wait = 20; }

function highFive(w, q, ev) {
  const ww = SPRITES.wooper.w * w.s;
  // (the one right after evolving goes ahead even with the pointer over the pond)
  if (w.sleep || w.evolve || (pointer.active && !ev.evo) || (q.dive != null && !ev.dove) || ev.t > 640) { endTogether(); return; }
  w.act = null; w.wait = 30;
  const p = L.lapras;
  if (ev.go < 0 && !ev.dove && L.showLapras && p.x < q.x && q.dive == null) {
    // LAPRAS is in the way: QUAGSIRE swims under it while LAPRAS moves over
    ev.dove = true; q.goTo = q.minX; q.dive = 0; q.act = null;
  }
  if (q.dive != null) { p.tx = p.maxX; p.rest = 0; p.sp = 3.4 * L.k; w.target = W; w.speed = 3 * L.k; return; }
  if (ev.go < 0) {
    // Both heading for the water's edge (WOOPER's walk stops at the bank)
    w.target = W; w.speed = 3 * L.k;
    q.tx = q.minX; q.sp = 2.2 * L.k;
    if (Math.abs(q.x - q.minX) > 8 * L.k) q.rest = 0;
    q.happy = 0;
    if (ev.t > 12 && Math.abs(w.vx) < 0.2 * L.k && Math.abs(q.vx) < 0.15 * L.k && q.box && w.box) {
      ev.go = 0; w.target = null; w.face = 1; q.turn = true;
      // Close enough to reach: a high-five. Otherwise a wave across the water
      ev.five = q.box[0] + q.box[2] * 0.2 - (w.box[0] + w.box[2] * 0.8) < 110 * L.k;
      quagAct(q, ev.five ? "five" : "wave", ev.five ? 34 : 40);
    }
    return;
  }
  const g = ev.go++;
  q.rest = Math.max(q.rest || 0, 2);
  if (ev.five) {
    if (g === 7) { w.hop = 1; w.hopV = 13; }
    if (g === 12) {
      const x = (w.box[0] + w.box[2] * 0.85 + q.box[0] + q.box[2] * 0.2) / 2, y = Math.min(w.box[1], q.box[1] + q.box[3] * 0.1);
      for (let i = 0; i < 7; i++) sparkle(x, y);
      emote(w, "♪", 22); emote(q, "♪", 22); w.happy = 24; q.byV = 2 * L.k;
      say("WOOPER and QUAGSIRE high-fived!", true);
    }
  } else if (g === 4) { w.hop = 1; emote(w, "♪", 20); sayIdle("WOOPER and QUAGSIRE waved at each other."); }
  if (g >= (ev.five ? 34 : 40)) endTogether();
}

/* ---------- The entrance ---------- */
// Once a visit the pond fills up: WOOPER waddles home, something stirs the water, QUAGSIRE
// catches his hop and sets him down, and the others arrive on the wake (about four seconds)
const smooth = (u) => u * u * (3 - 2 * u);
const STEPS = [[0, 3], [3, 6], [9, 15]]; // two quick steps, a pause, one slow step
const RISE = 0.6; // how much of QUAGSIRE comes up for the catch
function startEntry() {
  if (L.together) endTogether();
  settleEntry();
  const w = L.wooper, q = L.quag, p = L.lapras, sb = L.swablu, gl = L.gull, al = L.altaria;
  const ww = SPRITES.wooper.w * w.s, qw = QUAGSIRE.w * q.s, edge = L.bankEnd * cw;
  const home = Math.max(10, edge * 0.45);
  const qx = L.narrow ? edge + 24 * L.k : Math.max(q.minX, edge + 6 * L.k);
  // Keeping WOOPER under the intro text wherever it passes beneath it
  const wh = SPRITES.wooper.h * w.s, qh = QUAGSIRE.h * q.s, [right, bottom] = textEdge();
  const room = L.waterY - wh - 6 - bottom;
  const over = qx + qw / 2 - ww / 2 < right + 6;
  const lift = Math.max(QUAGSIRE.wet * q.s * 0.15, Math.min(RISE * QUAGSIRE.wet * q.s - 0.1 * qh, over ? room : Infinity));
  L.entry = {
    t: -1, home, ww, qw, qx, lift, catch: !L.narrow, land: L.narrow ? 33 : 41,
    hop: Math.max(0.1 * wh, Math.min(0.4 * wh, room)), up: QUAGSIRE.wet * q.s - 0.1 * qh - lift,
    apex: Math.max(0.06 * wh, Math.min(0.3 * wh, room - lift * 0.5)),
    from: -ww * (L.narrow ? 0.35 : 0.6), stop: home - ww * (L.narrow ? 0.15 : 0.3),
    keep: { quag: q.x, lapras: p.x, gull: [gl.x, gl.y], altaria: [al.x, al.y] },
  };
  Object.assign(w, { x: L.entry.from, face: 1, vx: 0, vy: 0, jy: 0, air: false, hop: 0, act: null, target: null, sleep: false, happy: 0, emote: null, script: {} });
  Object.assign(q, { x: qx, vx: 0, dive: null, act: null, happy: 0, shake: 0, hold: 0, dest: null, goTo: null, turn: true, emote: null, script: { sink: (QUAGSIRE.wet + 30) * q.s, lean: 0 } });
  p.away = L.showLapras; p.glide = null; p.spout = 0; p.box = null; p.dy = p.dy || 0; p.ty = p.ty || 0;
  gl.away = true; gl.box = null;
  al.away = true; al.box = null;
  // SWABLU waits in the reeds at the far bank
  const reed = L.reeds.find((r) => r.x === cols - 5) || L.reeds[L.reeds.length - 1];
  Object.assign(sb, { reeds: true, perch: false, trick: null, vx: 0, vy: 0, face: -1,
    x: reed.x * cw - (SWABLU.w * sb.s) / 2, y: L.waterY - reed.h * ch - SWABLU.h * sb.s * 0.55 });
  try { sessionStorage.setItem("arrived", "1"); } catch { /* storage blocked */ }
}

// Where the intro's words end (their lines, not their boxes), on the canvas
function textEdge() {
  const intro = document.querySelector(".intro"), cr = canvas.getBoundingClientRect();
  let right = -Infinity, bottom = -Infinity;
  if (!intro) return [right, bottom];
  const walk = document.createTreeWalker(intro, NodeFilter.SHOW_TEXT), r = document.createRange();
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (!n.textContent.trim()) continue;
    r.selectNodeContents(n);
    for (const b of r.getClientRects()) { right = Math.max(right, b.right - cr.left); bottom = Math.max(bottom, b.bottom - cr.top); }
  }
  return [right, bottom];
}

// Skipping to the end: everyone where they'd be
function settleEntry() {
  const e = L.entry;
  if (!e) return;
  L.entry = null;
  const w = L.wooper, q = L.quag, p = L.lapras, sb = L.swablu, al = L.altaria;
  if (w.script) Object.assign(w, { script: null, x: e.home, jy: 0, vy: 0, air: false, face: 1, wait: 20 });
  if (q.script) Object.assign(q, { script: null, turn: false, act: null, x: e.keep.quag, tx: e.keep.quag, vx: 0 });
  p.glide = null;
  if (p.away) { p.away = false; p.x = e.keep.lapras; }
  p.tx = p.x;
  for (const [o, [x, y]] of [[L.gull, e.keep.gull], [al, e.keep.altaria]]) if (o.away) Object.assign(o, { away: false, x, y });
  al.inbound = false;
  if (sb.reeds) Object.assign(sb, { reeds: false, mode: "drift", wander: 0 });
}

// The timeline: QUAGSIRE under the water, and the cues for the others
function stepEntry() {
  const e = L.entry;
  if (!e || !(e.step = running)) return;
  const t = ++e.t, q = L.quag, qs = q.script, mid = e.qx + e.qw / 2;
  if (qs) {
    q.x = e.qx; q.vx = 0; q.turn = true;
    const hidden = (QUAGSIRE.wet + 30) * q.s, up = e.up;
    if (e.catch) {
      if (t >= 27 && t <= 31) qs.sink = hidden + (up - hidden) * (1 - (1 - (t - 27) / 4) ** 2);
      if (t > 41 && t <= 46) qs.sink = up * (1 - smooth((t - 41) / 5));
      qs.lean = t >= 35 && t < 41 ? -0.16 * Math.sin((Math.PI * (t - 35)) / 6) : 0;
      if (t === 28) splash(mid, 5);
      if (t === 29) quagAct(q, "five", 18);
      if (t === 31) { q.byV = 2.4 * L.k; say("QUAGSIRE caught WOOPER!"); }
      if (t === 42) emote(q, "\u266a", 18);
    } else {
      // (on a phone: it comes up beside the landing and answers with a little splash)
      if (t >= 32 && t <= 35) qs.sink = hidden * (1 - smooth((t - 32) / 3));
      if (t === 33) splash(mid, 4);
      if (t === 35) { q.byV = -2.5 * L.k; quagAct(q, "wave", 16); }
      if (t === 39) {
        splash(e.qx + e.qw * 0.1, 3); q.byV = 2 * L.k; emote(q, "\u266a", 18);
        say("QUAGSIRE splashed hello!");
      }
    }
    // (then back under, to come up at its usual spot)
    if (t === 48) Object.assign(q, { script: null, turn: false, goTo: e.keep.quag, dive: 0 });
  }
  // The extra ripple, right where the next footstep should have landed
  if (t === 19) {
    sfx("bubble");
    L.ripples.push({ x: Math.round(mid / cw), y: L.waterRow + 1, age: 0, life: 20, size: 1.2 });
    hello(mid);
    for (let i = 0; i < 2; i++) drop(mid + (Math.random() - 0.5) * 12 * L.k, L.waterY, (Math.random() - 0.5) * 0.8, -0.6);
  }
  if (t === e.land) L.wake = Math.round((e.qx + e.qw * 0.8) / cw);
  // Arriving on the wake
  const top = L.narrow ? H * 0.42 : 60, al = L.altaria, gl = L.gull, p = L.lapras, sb = L.swablu;
  if (t === 34 && al.away) {
    Object.assign(al, { away: false, inbound: true, x: W + 10, y: top + 10 * L.k, vx: -2.4 * L.k, vy: 0, face: -1, trick: null,
      tx: W * (L.narrow ? 0.4 : 0.62), ty: top + 10 * L.k, wander: 150 });
  }
  if (t === 38 && gl.away) {
    const glh = WINGULL.h * gl.s;
    Object.assign(gl, { away: false, dir: -1, x: W + 20, y: L.waterY - glh * 0.78 - 150 * L.k, vx: -6.5 * L.k, vy: 0, skim: 1, flee: 0, flap: 0, trick: null, swipe: 0 });
  }
  if (t === 41 && p.away) {
    const to = Math.min(p.maxX, Math.max(e.keep.lapras, e.qx + e.qw + 30 * L.k));
    Object.assign(p, { away: false, x: W + 10, face: -1, glide: { t: 0, dur: 60, from: W + 10, to } });
  }
  if (t === 45 && sb.reeds) {
    Object.assign(sb, { reeds: false, mode: "drift", vy: -3 * L.k, tx: W * (L.narrow ? 0.5 : 0.66), ty: top + 40 * L.k, wander: 140 });
    emote(sb, "\u266a", 16);
  }
  if (t >= 53) { L.wooper.script = null; L.wooper.wait = 30; L.entry = null; }
}

// WOOPER's part, run once QUAGSIRE has moved this tick (it lands on QUAGSIRE's head)
function entryWooper(w, ww) {
  const e = L.entry, t = e.t, sc = w.script, q = L.quag;
  Object.assign(sc, { walk: null, sx: 1, sy: 1, rot: 0, still: false });
  w.vx = 0; w.target = null; w.act = null;
  const wh = SPRITES.wooper.h * w.s, stride = (e.stop - e.from) / 3;
  // On the head: where its feet go
  const seat = () => {
    const b = q.box;
    return b ? [b[0] + b[2] / 2 - ww / 2, b[1] + b[3] * 0.1 - L.waterY] : [e.qx + e.qw / 2 - ww / 2, -e.lift];
  };
  STEPS.forEach(([a, b], i) => {
    if (t < a || t > b) return;
    const u = (t - a) / (b - a);
    w.x = e.from + stride * (i + smooth(u));
    sc.walk = (i + u) * Math.PI;
    if (t === b) { print(w, ww, i % 2 ? 0.55 : 0.4); if (i === 2) w.sqV = (w.sqV || 0) + 0.05; }
  });
  if (t === 16) w.face = -1; // (a look back at the tracks)
  if (t === 20) { w.face = 1; emote(w, "!", 7); }
  if (t === 20 || t === 21) sc.sy = t === 20 ? 1.08 : 1.04;
  if (t >= 22 && t < 25) { const k = t - 21; sc.sy = 1 - k * 0.035; sc.sx = 1 + k * 0.025; }
  if (!e.catch && t >= 25 && t <= 33) {
    // A hop onto its spot
    const u = (t - 25) / 8;
    w.x = e.stop + (e.home - e.stop) * smooth(u);
    w.jy = -4 * e.hop * u * (1 - u);
    sc.sy = 1.05; sc.sx = 0.97;
    if (t === 33) {
      w.jy = 0; w.sqV = (w.sqV || 0) + 0.12;
      dust(w.x + ww * 0.3, L.waterY - 2, -1); dust(w.x + ww * 0.7, L.waterY - 2, 1);
      print(w, ww, 0.4); print(w, ww, 0.55);
    }
  }
  if (!e.catch && t === 40) emote(w, "\u266a", 14);
  if (e.catch && t >= 25 && t < 31) {
    // The hop, out over the water
    const u = (t - 25) / 6, [cx, cy] = seat();
    // (across low, then up onto the head)
    w.x = e.stop + (cx - e.stop) * (1 - (1 - u) ** 2);
    w.jy = cy * u * u - 4 * e.apex * u * (1 - u);
    sc.sy = 1.06; sc.sx = 0.96; sc.rot = 0.12 * Math.sin(Math.PI * u);
  }
  if (e.catch && t >= 31 && t < 35) {
    [w.x, w.jy] = seat();
    if (t === 31) { sc.sy = 0.9; sc.sx = 1.06; }
    e.held = [w.x, w.jy];
  }
  if (e.catch && t >= 35 && t <= 41) {
    // Tipped gently back onto the bank, into its spot
    const u = (t - 35) / 6, [hx, hy] = e.held;
    w.x = hx + (e.home - hx) * smooth(u);
    w.jy = hy * (1 - u) ** 3;
    sc.rot = -0.3 * Math.sin(Math.PI * u);
    if (t === 41) {
      w.jy = 0; w.sqV = (w.sqV || 0) + 0.12;
      dust(w.x + ww * 0.3, L.waterY - 2, -1); dust(w.x + ww * 0.7, L.waterY - 2, 1);
      print(w, ww, 0.4); print(w, ww, 0.55);
    }
  }
  if (t >= 44 && t < 52) {
    // Shaking one muddy foot dry
    const lift = 0.55 + 0.45 * Math.abs(Math.sin(t * 1.6));
    sc.walk = Math.PI + Math.asin(lift); sc.still = true; sc.rot = -0.06 + Math.sin(t * 2.6) * 0.05;
    const b = w.box;
    if (b) for (let i = 0; i < 2; i++) L.bits.push({ x: b[0] + b[2] * 0.56, y: b[1] + b[3] * 0.9, vx: (Math.random() - 0.3) * 2.4 * L.k, vy: -1.6 * L.k - Math.random() * 1.6 * L.k, g: 0.6 * L.k, age: 0, life: 10, chars: "'.", ink: INK.mud });
    if (t === 46) sayIdle("WOOPER shook the mud off one foot.");
  }
}

// Little footprints in the mud, fading
function print(w, ww, at) {
  L.prints.push({ x: Math.round((w.x + ww * (w.face > 0 ? at : 1 - at)) / cw), age: 0 });
}
function drawPrints() {
  L.prints = L.prints.filter((p) => p.age < 40);
  for (const p of L.prints) {
    if (p.x <= L.bankEnd - 1) put(p.x, L.waterRow, p.age < 26 ? "o" : ".", INK.mud);
    p.age++;
  }
}

// The berry: lying on the bank, in WOOPER's mouth, or in WINGULL's beak
function berryAt() {
  const b = L.berry;
  if (!b) return null;
  if (b.held === "wooper" && L.wooper.box) { const bx = L.wooper.box; return [bx[0] + bx[2] * (L.wooper.face > 0 ? 0.66 : 0.34), bx[1] + bx[3] * 0.44]; }
  if (b.held === "gull" && L.gull.box) { const bx = L.gull.box; return [bx[0] + bx[2] * (L.gull.dir > 0 ? 0.7 : 0.3), bx[1] + bx[3] * 0.62]; }
  return [b.x, b.y];
}
function startBerry() {
  const w = L.wooper, mid = w.x + (SPRITES.wooper.w * w.s) / 2;
  const x = Math.max(30, Math.min(L.bankEnd * cw - 50 * L.k, mid + (Math.random() < 0.5 ? -1 : 1) * rnd(50, 130) * L.k));
  L.berry = { x, y: L.waterY - ch * 0.6, held: null };
  L.together = { name: "berry", t: 0, stage: "walk" };
  emote(w, "!", 14); say("WOOPER found a PECHA BERRY!");
}
function berryTrouble(w, gl, ev) {
  const b = L.berry, ww = SPRITES.wooper.w * w.s;
  if (!b) { endTogether(); return; }
  if (ev.stage !== "chase" && ev.stage !== "eat" && (pointer.active || w.sleep || ev.t > 600)) {
    if (b.held === "wooper") { ev.stage = "eat"; ev.n = 0; } else { L.berry = null; gl.swipe = 0; endTogether(); return; }
  }
  if (ev.stage !== "chase") { w.act = null; w.wait = 30; }
  if (ev.stage === "walk") {
    w.target = b.x - ww / 2; w.speed = (ev.back ? 3.6 : 2.2) * L.k;
    if (Math.abs(w.x + ww / 2 - b.x) < 10 * L.k && Math.abs(w.vx) < 0.4 * L.k) {
      b.held = "wooper"; w.target = null;
      if (ev.back) { ev.stage = "eat"; ev.n = 0; say("WOOPER got its berry back!"); return; }
      ev.stage = "hold"; ev.n = 0; w.face = 1;
      // WINGULL comes in from the right, low and fast
      if (!(gl.dir < 0 && gl.x > w.x + 260 * L.k && !gl.flee)) Object.assign(gl, { x: W + 40, y: L.narrow ? H * 0.45 : 80, dir: -1, vx: -2.6 * L.k, vy: 0, flee: 0, skim: 0, trick: null });
      gl.swipe = 1;
    }
  } else if (ev.stage === "hold") {
    w.target = null; w.face = 1;
    if (++ev.n === 8) say("WOOPER is about to take a bite...");
    if (!gl.swipe && b.held === "wooper" && ev.n > 4) { ev.stage = "eat"; ev.n = 0; }
  } else if (ev.stage === "chase") {
    // Running after it, until WINGULL lets go of the berry
    const n = ev.n++;
    if (n < 26) { w.target = Math.max(8, Math.min(W, gl.x)); w.speed = 5.6 * L.k; }
    if (n === 14 && b.held === "gull") { const at = berryAt(); Object.assign(b, { held: null, x: at[0], y: at[1], vx: gl.vx * 0.35, vy: 0, falling: true }); }
    if (b.falling) {
      b.vy += 0.9 * L.k; b.x += b.vx; b.y += b.vy;
      if (b.x < 0 || b.x > W) { L.berry = null; sayIdle("WINGULL got away with it."); endTogether(); return; }
      if (b.y >= L.waterY - ch * 0.6) {
        b.falling = false; b.y = L.waterY - ch * 0.6;
        if (b.x > L.bankEnd * cw) { splash(b.x, 4); L.berry = null; emote(w, "?", 18); sayIdle("The PECHA BERRY fell in the pond."); endTogether(); return; }
        ev.stage = "walk"; ev.back = true;
      }
    }
  } else if (ev.stage === "eat") {
    const n = ev.n++;
    if (n === 0) { w.target = null; w.happy = 26; emote(w, "♪", 22); say("WOOPER ate the PECHA BERRY. It looks pleased."); }
    if (n === 16) { L.berry = null; endTogether(); }
  }
}
// WINGULL grabbing it on the way past
function snatch() {
  const w = L.wooper, gl = L.gull, ev = L.together;
  L.berry.held = "gull"; gl.swipe = 0; gl.flee = 40; gl.flap = 30;
  emote(w, "!", 18); w.hop = 1;
  say("WINGULL swiped WOOPER's PECHA BERRY!", true);
  if (ev) { ev.stage = "chase"; ev.n = 0; }
}

/* ---------- Rare visitors: ARTICUNO, LUGIA or SUICUNE ---------- */
// Once in a long while one passes over: ARTICUNO glides through and freezes the top of the
// pond, LUGIA swoops down and skims the water, SUICUNE runs straight across its surface.
// They aren't in the Pokédex and leave the save alone (?legend=articuno, lugia or suicune
// in the address brings one right away)
const LEGENDS = { articuno: ARTICUNO, lugia: LUGIA, suicune: SUICUNE };
// One passes about every 5 minutes (4 to 6, at 12 ticks a second), each as likely
const LEGEND_WAIT = () => rnd(2880, 4320);
const legend = { wait: LEGEND_WAIT(), on: null, box: null, ice: 0, snow: [] };
const ICE_T = 230;
function callLegend(who = ["lugia", "articuno", "suicune"][Math.floor(Math.random() * 3)]) {
  if (legend.on || legend.coming || document.documentElement.dataset.pelipper === "flying") return;
  const def = LEGENDS[who];
  legend.coming = true;
  // (its art only loads the first time it comes)
  (def.base ? Promise.resolve() : loadCast([def])).then(() => {
    legend.coming = false;
    if (allShiny) makeShiny(def);
    def.shiny = allShiny;
    const big = who === "lugia", run = who === "suicune";
    const s = (L.narrow ? (big ? 0.4 : run ? 0.26 : 0.34) : big ? 0.62 : run ? 0.36 : 0.5) * L.k;
    legend.on = { who, def, s, w: def.w * s, h: def.h * s, dir: Math.random() < 0.5 ? -1 : 1, n: 0, dur: big ? 130 : run ? 84 : 180, ph: 0 };
    say((big ? "Whoa! LUGIA appeared!" : run ? "A wild SUICUNE dashed across the pond!" : "Huh? A wild ARTICUNO appeared!") + (allShiny && def.shinyHue != null ? " It's shiny!" : ""), true);
    sfx("cry", who);
  });
}
// Where it is a share p of the way along: in from the top and back out, dipping lowest over
// the pond (on a phone, straight across under the intro). Also says how far into the dip it is
function legendAt(o, p) {
  const big = o.who === "lugia", { w, h } = o;
  // (SUICUNE runs flat out along the water, bounding a little with each stride)
  if (o.who === "suicune") {
    const a = o.dir > 0 ? -w - 20 : W + 20, b = o.dir > 0 ? W + 20 : -w - 20;
    return [a + (b - a) * p, L.waterY - h * 0.94 - Math.abs(Math.sin(o.n * 0.45)) * 7 * L.k, p];
  }
  const low = big ? L.waterY - h * 0.78 : null;
  let x0, x1, y0, y1;
  if (L.narrow) {
    x0 = W + 20; x1 = -w - 20; y0 = H * 0.4;
    y1 = big ? low : Math.min(L.waterY - h * 1.05, y0 + 40 * L.k);
  } else {
    const edge = Math.max(W * 0.42, (L.introBox[2] + 2) * cw) - w * 0.3;
    x0 = W - w * 0.15; x1 = edge; y0 = -h - 30;
    y1 = big ? low : Math.max(20, Math.min(H * 0.24, L.waterY - h * 1.3));
  }
  if (o.dir > 0) [x0, x1] = [Math.min(x0, x1), Math.max(x0, x1)];
  else [x0, x1] = [Math.max(x0, x1), Math.min(x0, x1)];
  const pc = Math.max(0.3, Math.min(0.7, ((L.bankEnd * cw + W) / 2 - w / 2 - x0) / (x1 - x0)));
  const u = p < pc ? (0.5 * p) / pc : 0.5 + (0.5 * (p - pc)) / (1 - pc);
  const dip = big ? Math.sin(Math.PI * u) ** 2 : Math.sin(Math.PI * u); // (LUGIA swoops more steeply)
  return [x0 + (x1 - x0) * p, y0 + (y1 - y0) * dip, u];
}
function stepLegend(t) {
  if (!legend.on) {
    legend.box = null;
    if (running && !legend.coming && --legend.wait <= 0) callLegend();
    return;
  }
  const o = legend.on, big = o.who === "lugia";
  const n = ++o.n, p = n / o.dur;
  const [x, y, u] = legendAt(o, p), [px, py] = legendAt(o, Math.max(0, (n - 1) / o.dur));
  const mid = u > 0.36 && u < 0.64;
  // Gliding through the low part, beating its wings the rest of the way
  o.amp = (o.amp ?? 1) + ((mid ? (big ? 0.25 : 0.4) : 1) - (o.amp ?? 1)) * 0.15;
  o.ph += big ? 0.24 : 0.3;
  const rot = o.who === "suicune" ? 0 : Math.max(-0.3, Math.min(0.3, o.dir * Math.atan2(y - py, Math.abs(x - px) || 1) * 0.6));
  legend.box = actor(o.def, x, y, o.s, { t, ph: o.ph, amp: o.amp, blink: Math.random() < 0.01 }, { flip: o.dir > 0, mid: true, rot });
  const cx = x + o.w / 2, w = L.wooper, q = L.quag, lp = L.lapras;
  // The other birds edge out of its way
  for (const b of [L.gull, L.altaria, L.swablu]) {
    if (b.perch || b.on || !b.box || b.box[0] > x + o.w || b.box[0] + b.box[2] < x || b.box[1] > y + o.h || b.box[1] + b.box[3] < y) continue;
    b.vx = (b.vx || 0) + (b.box[0] + b.box[2] / 2 < cx ? -0.5 : 0.5) * L.k;
  }
  if (o.who === "suicune") {
    // Ripples where its feet touch the water
    const fx = x + o.w * (o.dir > 0 ? 0.25 : 0.75);
    if (n % 2 === 0 && fx > L.bankEnd * cw) L.ripples.push({ x: Math.round(fx / cw), y: L.waterRow + 1, age: 0, life: 22, size: 1.6 });
    if (n % 9 === 0 && fx > L.bankEnd * cw) splash(fx, 3);
  } else if (!big) {
    // Snow drifting down from it
    for (let i = 0; i < (L.narrow ? 1 : 2); i++) {
      const fx = (x + o.w * (0.15 + Math.random() * 0.7)) / cw, fy = (y + o.h * (0.3 + Math.random() * 0.5)) / ch;
      if (fy > 0) legend.snow.push({ x: fx, y: fy, vx: (Math.random() - 0.5) * 0.3, vy: 0.25 + Math.random() * 0.3, ph: Math.random() * 6 });
    }
  } else if (mid && n % 2 === 0 && cx > L.bankEnd * cw) {
    // Its wings whip up the water as it skims over
    L.ripples.push({ x: Math.round(cx / cw), y: L.waterRow + 1 + (n % 3), age: 0, life: 18, size: 1.4 });
    if (n % 6 === 0) splash(cx + (Math.random() - 0.5) * o.w * 0.5, 4);
  }
  if (u >= 0.5 && !o.peaked) {
    o.peaked = true;
    // Everyone notices
    if (!w.evolve) {
      if (w.sleep && big) { w.sleep = false; say("WOOPER woke up!"); }
      if (!w.sleep) { w.hop = 1; emote(w, "!", 22); }
    }
    if (q.dive == null) emote(q, "!", 20);
    if (o.who === "suicune") {
      say("SUICUNE skimmed over the water like the north wind!");
    } else if (big) {
      say("LUGIA skimmed the pond and whipped up the water!");
      if (q.dive == null && !L.together) { q.dive = 0; q.act = null; sayIdle("QUAGSIRE ducked under the water!"); }
      if (L.showLapras) { emote(lp, "!", 20); lp.byV = 3 * L.k; }
      // The gust sends the other birds tumbling
      for (const b of [L.gull, L.altaria, L.swablu]) if (!b.perch && !b.on) { b.vx = (b.vx || 0) + (b.x < cx ? -4 : 4) * L.k; b.vy = (b.vy || 0) - 2.5 * L.k; }
      if (!L.swablu.perch && !L.swablu.on) emote(L.swablu, "!", 18);
    } else {
      legend.ice = ICE_T;
      say("ARTICUNO used ICY WIND! The pond froze over!");
      if (L.showLapras) { emote(lp, "♪", 26); sayIdle("LAPRAS seems to like the cold."); }
    }
  }
  if (n >= o.dur) {
    say(big ? "LUGIA vanished into the clouds." : o.who === "suicune" ? "SUICUNE dashed away." : "ARTICUNO flew away.");
    legend.on = null;
    legend.wait = LEGEND_WAIT();
  }
}
// ARTICUNO's snow, and the ice it leaves on the pond until it melts
/* ---------- PELIPPER brings the resume ---------- */
// Clicking Resume on this page sends PELIPPER over the pond with it: it drops a letter on the
// bank, and clicking the letter opens the resume in a new tab. Another Resume click while it's
// on its way, or while the letter waits, just opens the resume
const RESUME = "assets/nathan-pham-resume.pdf";
const mail = { fly: null, drop: null, btn: null, from: null };
const mailState = (s) => { document.documentElement.dataset.pelipper = s; };
function openResume() {
  const w = window.open(RESUME, "_blank");
  if (w) w.opener = null;
  else location.href = RESUME;
}
// The letter: a Harbor Mail (the blue envelope from the games) redrawn in ASCII, in its colors.
// It rests near the left end of the bank
const MAIL_ART = [".--------------.", "|`.          .'|", "|  `.      .'  |", "|    `.__.'    |", "| ~~~~~~~~~~~~ |", "'--------------'"];
const mailSpot = () => [Math.max(3, Math.round(L.bankEnd * 0.2)) * cw, (L.waterRow - MAIL_ART.length) * ch];
function drawMailArt() {
  const at = mail.btn ? mailSpot() : mail.drop ? [mail.drop.x, mail.drop.y] : null;
  if (!at) return;
  const light = document.documentElement.dataset.theme === "light";
  const edge = light ? 0x4f86a6 : 0x88c8d8, flap = light ? 0x2f5f78 : 0xe8f8f8, wave = 0x6890a8;
  const x0 = Math.round(at[0] / cw), y0 = Math.round(at[1] / ch);
  MAIL_ART.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) putRgb(x0 + i, y0 + j, row[i], row[i] === "~" ? wave : j === 0 || j === MAIL_ART.length - 1 || i === 0 || i === row.length - 1 ? edge : flap);
  });
}
let dexBusy = false; // (SUICUNE's entry, while it's still on its way)
function callPelipper(from) {
  mail.from = from;
  mailState("flying");
  // (with motion reduced, or the pond paused, the letter is just there: no need to wait for the art)
  if (reduceMotion.matches || !running) { landMail(); return; }
  (PELIPPER.base ? Promise.resolve() : loadCast([PELIPPER])).then(() => {
    if (reduceMotion.matches || !running) { landMail(); return; }
    const s = (L.narrow ? 0.24 : 0.32) * L.k;
    mail.fly = { s, w: PELIPPER.w * s, h: PELIPPER.h * s, n: 0, dur: L.narrow ? 120 : 150, dropped: false };
    sfx("cry", "pelipper");
    say("PELIPPER is flying over with something!", true);
  });
}
function stepMail(t) {
  const f = mail.fly;
  if (f) {
    // In from the right, high over everyone, letting go of the letter over the bank
    const n = ++f.n, x = W + 20 - (W + 40 + f.w) * (n / f.dur);
    const y = H * 0.24 + Math.sin((Math.PI * n) / f.dur) * H * 0.07 + Math.sin(n * 0.25) * 3 * L.k;
    actor(PELIPPER, x, y, f.s, { t }, { mid: true, rot: Math.sin(n * 0.25) * 0.05 });
    if (!f.dropped && x + f.w * 0.3 <= mailSpot()[0]) {
      f.dropped = true;
      mail.drop = { x: x + f.w * 0.3, y: y + f.h * 0.6, vy: 0, n: 0 };
    }
    if (n >= f.dur) mail.fly = null;
  }
  const d = mail.drop, [lx, ly] = mailSpot();
  if (d) {
    // The letter flutters down onto the bank
    d.n++;
    d.vy = Math.min(d.vy + 0.35 * L.k, 6 * L.k);
    d.y += d.vy;
    d.x += (lx - d.x) * 0.08 + Math.sin(d.n * 0.3) * 1.5 * L.k;
    if (d.y >= ly) { mail.drop = null; landMail(); }
  }
  if (mail.btn) placeMail();
}
// (the button over the letter, at least 44px across so it's easy to tap)
function placeMail() {
  const [lx, ly] = mailSpot(), w = MAIL_ART[0].length * cw, h = MAIL_ART.length * ch, bw = Math.max(44, w), bh = Math.max(44, h);
  const x = lx + (w - bw) / 2, y = ly + (h - bh) / 2, wb = L.wooper.box;
  // (when WOOPER wanders onto it, clicks there go to him)
  const onIt = wb && wb[0] < x + bw && wb[0] + wb[2] > x && wb[1] < y + bh && wb[1] + wb[3] > y;
  Object.assign(mail.btn.style, { left: `${x}px`, top: `${y}px`, width: `${bw}px`, height: `${bh}px`, pointerEvents: onIt ? "none" : "" });
}
function landMail() {
  mailState("letter");
  const b = mail.btn = document.createElement("button");
  b.type = "button";
  b.className = "mail";
  b.setAttribute("aria-label", "Open resume (new tab)");
  b.addEventListener("click", () => {
    openResume();
    // (focus goes back to the Resume link it came from, not to the top of the page)
    if (document.activeElement === b && mail.from && mail.from.isConnected) mail.from.focus({ preventScroll: true });
    b.remove();
    mail.btn = null;
    mailState("ready");
    if (!running) frame();
  });
  canvas.parentElement.append(b);
  placeMail();
  if (!running) frame();
  // (focus moves to it only if it's still where the visitor left it)
  const at = document.activeElement;
  if (!at || at === document.body || at === mail.from) b.focus({ preventScroll: true });
  sfx("pop");
  say("PELIPPER dropped off some mail for you!", true);
  if (!L.wooper.evolve && !L.wooper.sleep) emote(L.wooper, "!", 20);
}
document.addEventListener("click", (e) => {
  const a = e.target.closest && e.target.closest("a[data-pelipper]");
  if (!a || !L || !document.documentElement.dataset.pelipper) return;
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  if (document.documentElement.dataset.pelipper === "ready") callPelipper(a);
  else openResume();
});

/* ---------- Fishing ---------- */
// Clicking open water casts a line. The bobber floats and bobs until something bites (it
// dips, with a "!"), and clicking in time reels it in: it leaps out of the water and splashes
// back. Too soon and there's nothing there; too late and it gets away. MAGIKARP is common,
// REMORAID less so, FEEBAS rare, and any of them can be shiny (1 in 16)
const CATCH = [[MAGIKARP, "MAGIKARP", 0.6], [REMORAID, "REMORAID", 0.3], [FEEBAS, "FEEBAS", 0.1]];
const LEAP = 30;
let fish = null, fishReady = false;
function cast(x) {
  if (!fishReady) loadCast(CATCH.map((c) => c[0])).then(() => { fishReady = true; });
  fish = { x, state: "wait", t: 0, wait: rnd(30, 75) };
  say("You cast your line...", true);
}
function reel() { fish = null; }
function hook() {
  if (fish.state === "wait") { say("Not even a nibble...", true); reel(); return; }
  let r = Math.random(), c = CATCH[0];
  for (const x of CATCH) if ((r -= x[2]) < 0) { c = x; break; }
  const [def, name] = c, shiny = allShiny || Math.random() < 1 / 16;
  if (shiny) makeShiny(def);
  def.shiny = shiny;
  Object.assign(fish, { state: "leap", t: 0, def, name, dir: Math.random() < 0.5 ? -1 : 1 });
  splash(fish.x, 10);
  say(`You fished up a ${name}!` + (shiny ? " It's shiny!" : ""), true);
  sfx("caught");
  say(name === "MAGIKARP" ? "MAGIKARP used SPLASH! But nothing happened!" : name === "FEEBAS" ? "A FEEBAS! They're hard to find." : "REMORAID used WATER GUN, then swam off.");
  const w = L.wooper;
  if (w.box && !w.sleep && !w.evolve) { emote(w, "!", 18); w.hop = 1; }
}
function stepFish(t) {
  const f = fish;
  if (!f) return;
  f.t++;
  if (f.state === "wait") {
    if (f.t % 26 === 0) L.ripples.push({ x: Math.round(f.x / cw), y: L.waterRow + 1, age: 0, life: 10 });
    if (f.t >= f.wait && fishReady) { f.state = "bite"; f.t = 0; say("Oh! A bite!", true); sfx("bite"); }
  } else if (f.state === "bite") {
    if (f.t % 4 === 0) L.ripples.push({ x: Math.round(f.x / cw), y: L.waterRow + 1, age: 0, life: 8 });
    if (f.t > 18) { say("The POKéMON got away...", true); reel(); }
  } else if (f.state === "leap") {
    // An arc out of the water and back in, nose up, then nose down
    const u = f.t / LEAP, s = (L.narrow ? 0.22 : 0.3) * L.k, w = f.def.w * s, h = f.def.h * s;
    const x = f.x - w / 2 + (u - 0.5) * 90 * L.k * f.dir;
    const y = L.waterY - h * 0.55 - Math.sin(u * Math.PI) * 110 * L.k;
    const box = actor(f.def, x, y, s, { t }, { flip: f.dir > 0, mid: true, rot: (u - 0.5) * 1.4 * f.dir });
    if (f.def.shiny && f.t % 3 === 0) shine(box[0] + box[2] * Math.random(), box[1] + box[3] * Math.random());
    if (u < 0.3 && f.t % 2 === 0) drop(x + w / 2, y + h, (Math.random() - 0.5) * 1.5, 0.5);
    if (f.t >= LEAP) { splash(x + w / 2, 10); reel(); }
  }
}
// The bobber: red and white, bobbing on the surface, pulled under when something bites
function drawBobber() {
  const f = fish;
  if (!f || f.state === "leap") return;
  const bx = Math.round(f.x / cw), row = L.waterRow, bite = f.state === "bite";
  const dip = bite ? (f.t % 4 < 2 ? 1 : 0) : Math.sin(tick * 0.2) > 0.7 ? 1 : 0;
  for (let i = 2; i < 9; i++) if (i % 2 === 0 || i < 4) put(bx, row - i + dip, i < 4 ? "|" : "'", INK.line);
  put(bx, row - 1 + dip, bite && dip ? "v" : "o", INK.red);
  put(bx, row - 2 + dip, "'", INK.white);
  if (bite) text(bx - 1, row - 11, "(!)", INK.white);
}

/* ---------- Echo Pond ---------- */
// Out past the shallows a click sends a sonar ring across the water. CHINCHOU swims a hidden
// loop down there, and only its two lures show. If the ring reaches it, it lights up for a moment;
// the rock always answers. The latest ping is kept ("echo") for the replay in the daycare
const SONAR = 3; // columns a tick
const sonar = { ring: null, echoes: [], seen: 0, answer: 0, still: null, aim: null };
let chinReady = false;
const said = document.querySelector("[data-sonar-said]");
const sonarBtn = document.querySelector("[data-sonar]");

const shallows = () => L.bankEnd * cw + Math.max((L.narrow ? 40 : 110) * L.k, W * (L.narrow ? 0.08 : 0.14));
const chinS = () => (L.narrow ? 0.1 : 0.14) * L.k;
function deepBox() {
  const s = chinS();
  const x0 = shallows(), x1 = W - 12 * L.k - CHINCHOU.w * s;
  const y0 = L.waterY + 2 * ch, y1 = Math.max(y0, Math.min(H, L.floor) - 6 - CHINCHOU.h * s);
  return { x0, x1: Math.max(x0, x1), y0, y1 };
}
// Its loop: slow side to side, a little up and down (the same for everyone at the same tick)
function chinAt(t) {
  const b = deepBox(), s = chinS();
  const x = b.x0 + (b.x1 - b.x0) * (0.5 + 0.5 * Math.sin(t * 0.008));
  const y = b.y0 + (b.y1 - b.y0) * (0.5 + 0.5 * Math.sin(t * 0.021 + 1.3));
  const w = CHINCHOU.w * s, h = CHINCHOU.h * s;
  return { x, y, w, h, s, cx: x + w / 2, cy: y + h / 2, dir: Math.cos(t * 0.008) > 0 ? 1 : -1 };
}
const lures = (c) => CHINCHOU.lures.map(([lx, ly]) => [c.x + (c.dir > 0 ? CHINCHOU.w - lx : lx) * c.s, c.y + ly * c.s]);
const rockAt = () => { const b = deepBox(); return { x: b.x0 + (W - b.x0) * 0.3, y: L.waterY }; };
// (rings spread twice as wide as they are deep, like the ripples)
const reach = (r, x, y) => Math.hypot(x - r.x, (y - r.y) * 2);

function drawRock() {
  if (!L.floor) return;
  const r = rockAt(), x = Math.round(r.x / cw);
  text(x - 2, L.waterRow - 1, "_/^\\_", INK.line);
  text(x - 4, L.waterRow, "/_______\\", INK.line);
}

function hello(x) {
  sonar.ring = { kind: "hello", x, y: L.waterY + ch, R: 0, max: reach({ x, y: L.waterY + ch }, chinAt(tick).cx, chinAt(tick).cy) + 30 * L.k };
}

function ping(x, y) {
  if (!chinReady && !CHINCHOU.base) loadCast([CHINCHOU]).then(() => { chinReady = true; });
  const b = deepBox();
  x = Math.max(b.x0, Math.min(W - 4, x));
  y = Math.max(L.waterY + ch, Math.min(H - 4, y));
  const r = { kind: "ping", x, y, R: 0, t0: tick, n: 0, idle: 0, max: (L.narrow ? 0.38 : 0.17) * W, hit: null, rockAt: null, path: [] };
  for (let k = -36; k < 0; k += 3) { const c = chinAt(tick + k); r.path.push([Math.round(c.cx), Math.round(c.cy)]); }
  r.pre = r.path.length;
  sonar.ring = r; sonar.echoes = []; sonar.seen = 0; sonar.still = null;
  L.ripples.push({ x: Math.round(x / cw), y: Math.round(y / ch), age: 0, life: 10 });
  sfx("sonar");
  // (paused, or reduced motion: the whole ping is worked out at once and shown as one still frame)
  if (!running) {
    while (sonar.ring === r) stepRing(r, r.t0 + r.n + 1);
    sonar.still = r;
  }
}

// One tick of a ring: it widens, and finds whatever it reaches
function stepRing(r, t) {
  r.n++;
  r.R += SONAR * cw;
  if (r.kind === "echo") { if (r.R >= r.max) sonar.echoes.splice(sonar.echoes.indexOf(r), 1); return; }
  const c = chinAt(t);
  if (r.kind === "hello") {
    if (reach(r, c.cx, c.cy) <= r.R) { sonar.answer = 18; sonar.ring = null; }
    return;
  }
  if (r.n % 3 === 0) r.path.push([Math.round(c.cx), Math.round(c.cy)]);
  const rock = rockAt();
  if (r.rockAt == null && reach(r, rock.x, rock.y) <= r.R) {
    r.rockAt = r.n;
    sonar.echoes.push({ kind: "echo", x: rock.x, y: rock.y, R: 0, max: 60 * L.k });
    if (running) sfx("echo");
  }
  if (!r.hit && reach(r, c.cx, c.cy) - c.w * 0.45 <= r.R) {
    r.hit = { n: r.n, x: Math.round(c.cx), y: Math.round(c.cy), R: Math.round(r.R) };
    sonar.seen = 30; sonar.at = c;
    let pad = null, best = 40;
    for (const p of L.pads) {
      const d = Math.hypot((p.x + p.w / 2) * cw - c.cx, p.y * ch - c.cy) / cw;
      if (d < best) { best = d; pad = p; }
    }
    if (pad) pad.lit = 24;
    sfx("pop");
    tell("The ping reached a CHINCHOU! Its lures lit up.");
  }
  if (r.R >= r.max) {
    sonar.ring = null;
    if (!r.hit) {
      r.near = { x: Math.round(c.cx), y: Math.round(c.cy), gap: Math.round(reach(r, c.cx, c.cy) - c.w * 0.45 - r.R) };
      tell(r.rockAt != null ? "Only the rock answered. Something glowing swam past..." : "The ping faded out. Nothing answered.");
    }
    keep(r);
  }
}

function tell(line) {
  say(line, true);
  if (said) said.textContent = line;
}

// The latest ping, for the daycare's replay
function keep(r) {
  const b = deepBox(), c = chinAt(r.t0), rock = rockAt();
  const rec = {
    v: 1, when: Date.now(), w: Math.round(W), top: Math.round(L.waterY), floor: Math.round(Math.min(H, L.floor)), left: Math.round(b.x0),
    o: [Math.round(r.x), Math.round(r.y)], rock: [Math.round(rock.x), Math.round(rock.y)], step: +(SONAR * cw).toFixed(2), max: Math.round(r.max),
    body: [Math.round(c.w), Math.round(c.h)], pre: r.pre, path: r.path, hit: r.hit, near: r.near || null, rockAt: r.rockAt,
  };
  try { localStorage.setItem("echo", JSON.stringify(rec)); } catch { /* storage blocked */ }
}

function stepEcho(t) {
  if (!L.floor) return;
  if (sonar.ring && !sonar.still && running) stepRing(sonar.ring, t);
  // (a still frame from while it was paused fades once it's playing again)
  if (sonar.still && running && ++sonar.still.idle > 40) sonar.still = null;
  if (running) for (const e of sonar.echoes.slice()) stepRing(e, t);
  if (running && sonar.answer > 0) sonar.answer--;
  // CHINCHOU itself, only while the ping has it lit
  if (sonar.seen > 0 && CHINCHOU.base) {
    const c = sonar.still ? sonar.at : chinAt(t);
    actor(CHINCHOU, c.x, c.y, c.s, { t }, { flip: c.dir > 0, glow: 0.45 * Math.min(1, sonar.seen / 12) });
    if (running) sonar.seen--;
  }
}

function drawRing(r, ink) {
  const rx = r.R / cw, ry = r.R / 2 / ch, cx = r.x / cw, cy = r.y / ch;
  const u = r.R / (r.max || 1);
  const c = u < 0.5 ? "~" : u < 0.85 ? "-" : ".";
  const step = 1 / Math.max(8, rx);
  for (let a = 0; a < 6.283; a += step) {
    const y = cy + Math.sin(a) * ry;
    if (y < L.waterRow + 1) continue;
    const ca = Math.cos(a);
    put(cx + ca * rx, y, ca < -0.9 ? "(" : ca > 0.9 ? ")" : c, ink === INK.foam && u < 0.6 ? INK.white : ink);
  }
}

function drawSonar() {
  if (!L.floor) return;
  const st = sonar.still;
  for (const r of [sonar.ring, st, ...sonar.echoes]) if (r) drawRing(r.hit && r === st ? { ...r, R: r.hit.R } : r, r.kind === "echo" ? INK.line : INK.foam);
  if (st) {
    // The still frame: where it swam, and where the ring met it (or how close it came)
    for (const [x, y] of st.path) put(Math.round(x / cw), Math.round(y / ch), ".", INK.firefly);
    const end = st.hit || st.near;
    if (end) put(Math.round(end.x / cw), Math.round(end.y / ch), st.hit ? "*" : "x", st.hit ? INK.gold : INK.red);
    put(Math.round(st.x / cw), Math.round(st.y / ch), "+", INK.white);
  }
  // The two lures: faint, blinking out of step (bright when they answer the first ring)
  if (sonar.seen <= 0 || !CHINCHOU.base) {
    const c = chinAt(tick);
    lures(c).forEach(([x, y], i) => {
      const on = sonar.answer > 0 || (tick + i * 17) % 60 < 42;
      if (on) put(Math.round(x / cw), Math.round(y / ch), sonar.answer > 0 ? "*" : ".", sonar.answer > 0 ? INK.gold : INK.firefly);
    });
  }
  // Where the keyboard is aiming
  if (sonarBtn && document.activeElement === sonarBtn && sonar.aim) text(Math.round(sonar.aim.x / cw) - 1, Math.round(sonar.aim.y / ch), "(+)", INK.white);
}

/* ---------- Picking them up ---------- */
// Press on any of them and drag to carry it about; let go and it drops (birds fly off),
// then finds its own way home: WOOPER swims back to the bank and shakes off, QUAGSIRE and
// LAPRAS hop back into the pond. LAPRAS dropped from up high comes down with a SURF
const BIRDS = ["swablu", "gull", "altaria"];
const CARRIED = {
  wooper: "WOOPER is wriggling!",
  quag: "QUAGSIRE lets you carry it. It doesn't seem to mind.",
  lapras: "Oof! LAPRAS is heavy.",
  swablu: "SWABLU is soft and fluffy.",
  gull: "WINGULL is squawking!",
  altaria: "ALTARIA flaps its cotton wings.",
};
let press = null, grip = null; // a press that may turn into a drag, and what's being carried

function whoAt(p) {
  for (const key of ["wooper", "altaria", "gull", "swablu", "lapras", "quag"]) {
    if (key === "lapras" && !L.showLapras) continue;
    if (key === "wooper" && L.wooper.evolve) continue;
    if (hit(L[key].box, p)) return key;
  }
  return null;
}
// Below the waterline it's drawn wet (only over the pond, not the bank)
function wetAt(x, y, def, s) {
  return x + (def.w * s) / 2 > L.bankEnd * cw ? (L.waterY - y) / s : null;
}

function pickUp(key, at) {
  const o = L[key], b = o.box;
  grip = { key, ox: at.x - b[0], oy: at.y - b[1], vx: 0, vy: 0, px: pointer.x, py: pointer.y, pt: performance.now() };
  o.carry = { mode: "held", t: 0, x: b[0], y: b[1], vx: 0, vy: 0, top: b[1] };
  emote(o, "!", 14);
  say(CARRIED[key], true);
  // Whatever it was up to is over
  if (L.together) { L.berry = null; L.gull.swipe = 0; endTogether(); }
  if (key === "wooper") Object.assign(o, { sleep: false, act: null, target: null, air: false, jy: 0, vx: 0, vy: 0, hop: 0, trick: null });
  if (key === "quag") Object.assign(o, { dive: null, act: null, shake: 0, turn: false });
  if (key === "lapras") Object.assign(o, { spout: 0, sing: 0 });
  if (key === "swablu") Object.assign(o, { perch: false, mode: "drift", trick: null });
  if (key === "gull") Object.assign(o, { skim: 0, swipe: 0, trick: null });
  if (key === "altaria") o.trick = null;
  canvas.style.cursor = "grabbing";
  meet(key);
}
function letGo() {
  const o = L[grip.key], c = o && o.carry;
  if (!c || c.mode !== "held") { grip = null; canvas.style.cursor = ""; return; }
  // Thrown with the pointer's speed (a pointer that had stopped just drops it)
  const still = performance.now() - grip.pt > 90, cap = 36 * L.k;
  Object.assign(c, {
    mode: BIRDS.includes(grip.key) ? "flutter" : "fall", t: 0,
    x: pointer.x - grip.ox, y: pointer.y - grip.oy,
    vx: still ? 0 : Math.max(-cap, Math.min(cap, grip.vx)), vy: still ? 0 : Math.max(-cap, Math.min(cap, grip.vy)),
  });
  c.top = c.y;
  grip = null;
  canvas.style.cursor = "";
}

// The carried one's tick, in place of its usual routine; false once it's home again
function carry(key, sky) {
  const o = L[key], c = o && o.carry;
  if (!c) return false;
  const def = SPRITES[key], s = o.s, w = def.w * s, h = def.h * s, k = L.k, t = tick;
  const edge = L.bankEnd * cw, feet = h - 2 * s, name = STATS[key][0];
  // Where it floats in the water: WOOPER head and shoulders out, the others at their usual depth
  const rest = key === "wooper" ? L.waterY - h * 0.6 : o.y + (o.dy || 0);
  const st = { t }, opt = { mid: true };
  let legs = 0;
  c.t++;
  if (c.mode === "held") {
    c.x = pointer.x - grip.ox; c.y = pointer.y - grip.oy;
    // Swinging from your fingers as you move it (LAPRAS slowly: it's heavy)
    spring(c, "sw", Math.max(-0.5, Math.min(0.5, (grip.vx / k) * 0.025)), key === "lapras" ? 0.1 : 0.22, 0.8);
    grip.vx *= 0.7; grip.vy *= 0.7;
    legs = 1.1;
  } else if (c.mode === "fall") {
    c.vy = Math.min(c.vy + 4.2 * k, 60 * k);
    c.x += c.vx; c.y += c.vy;
    c.top = Math.min(c.top, c.y);
    if (c.x < 0 || c.x > W - w) { c.x = Math.max(0, Math.min(W - w, c.x)); c.vx *= -0.5; }
    spring(c, "sw", Math.max(-0.4, Math.min(0.4, c.vx * 0.02 / k)), 0.18, 0.82);
    legs = 1.1;
    if (c.y + feet >= L.waterY) {
      if (c.x + w / 2 > edge) splashDown(key, o, c, w, h);
      else land(key, o, c, w, feet);
      if (!o.carry) return false;
    }
  } else if (c.mode === "sink") {
    // Slowed by the water; once it stops going down, it floats back up
    c.vx *= 0.8; c.vy = c.vy * 0.6 + (rest - c.y) * 0.08;
    c.x += c.vx; c.y += c.vy;
    spring(c, "sw", 0, 0.2, 0.7);
    if (c.vy <= 0 && c.y >= rest - 4 * k) {
      if (key === "wooper") c.mode = "swim";
      else if (!home(key, o, c, w)) c.mode = "swim";
      if (!o.carry) return false;
    }
  } else if (c.mode === "swim") {
    spring(c, "sw", 0, 0.2, 0.7);
    c.y += (rest + Math.sin(t * 0.3) * 1.5 * k - c.y) * 0.2;
    if (key === "wooper") {
      // Paddling for the bank, then a jump up onto it
      c.vx += (-7.5 * k - c.vx) * 0.15;
      c.x += c.vx; legs = 0.6; o.face = -1;
      if (c.x + w * 0.45 <= edge) { climbOut(o, c, w); return false; }
    } else {
      // Swimming over to a free spot in its own part of the pond
      const tx = spot(key, o, c.x, w);
      c.vx += (Math.sign(tx - c.x) * Math.min(6.5 * k, Math.abs(tx - c.x) * 0.3) - c.vx) * 0.25;
      c.x += c.vx;
      if (key === "lapras" && Math.abs(c.vx) > 0.15) o.face = Math.sign(c.vx);
      if ((Math.abs(tx - c.x) < 3 * k || c.t > 400) && home(key, o, c, w, true)) return false;
    }
    if (t % 6 === 0) L.ripples.push({ x: Math.round((c.x + (c.vx < 0 ? w * 0.8 : w * 0.2)) / cw), y: L.waterRow, age: 4, life: 11 });
  } else if (c.mode === "hop") {
    // On the bank, out of the water: hopping back to the pond
    o.face = 1;
    if (--c.n <= 0) {
      c.mode = "fall";
      c.vy = -14 * k; c.top = c.y;
      c.vx = Math.max(4 * k, Math.min(18 * k, (edge - c.x - w * 0.2) * 0.12));
    }
  } else if (c.mode === "flutter") {
    // Let go, a bird beats its wings hard to catch itself, then flies off
    // (back into its own stretch of sky, so it doesn't jump there when it flies on)
    const inX = key !== "altaria" || c.x >= sky.left - 15, inY = c.y <= sky.bottom && c.y >= sky.top - 15 * k;
    c.vx *= 0.88; c.vy = c.vy * 0.85 + (c.y > sky.bottom ? -1.5 : c.y < sky.top ? 1.5 : 0) * k;
    if (!inX) c.vx += 1.6 * k;
    c.x += c.vx; c.y += c.vy;
    if (c.y + h * 0.6 > L.waterY) {
      if (c.x + w / 2 > edge && !c.dunk) {
        c.dunk = true; splash(c.x + w / 2, 8); emote(o, "!", 14);
        say(`${name} took an unplanned dip.`);
      }
      c.y = L.waterY - h * 0.6; c.vy = -7 * k;
    }
    if (c.t > 10 && inX && inY) { flyOff(key, o, c); return false; }
  }

  // Drawing it: legs kicking while it's off the ground, wings beating for the birds
  const flip = key === "wooper" ? o.face < 0 : key === "quag" ? !!o.turn : key === "gull" ? o.dir > 0 : o.face > 0;
  if (BIRDS.includes(key)) {
    beat(o, c.mode === "held" ? 1.2 : 1, true, 0.4);
    Object.assign(st, { ph: o.ph, amp: o.amp, fold: 0, sing: false, blink: false });
  } else if (key === "wooper") {
    Object.assign(st, { blink: false, mood: "", walk: legs ? t * legs : null, lift: c.mode === "held" ? -0.2 : 0, headDy: 0, tilt: 0.06, shake: false });
  } else if (key === "quag") {
    Object.assign(st, { blink: c.mode === "swim" && t % 40 < 2, lean: 0, up: c.mode === "held" || c.mode === "fall" ? 1 : 0, reach: 0, wave: 1, pat: 0 });
  } else Object.assign(st, { blink: t % 40 < 2, sing: false });
  if (c.sqT > 0) { const u = c.sqT-- / 8; opt.sy = 1 - 0.2 * u; opt.sx = 1 + 0.14 * u; opt.mid = false; }
  else if (c.mode === "fall" && c.vy < 0) { opt.sy = 1.06; opt.sx = 0.95; }
  opt.rot = c.sw || 0;
  opt.flip = flip;
  const wet = wetAt(c.x, c.y, def, s);
  if (wet != null && wet < def.h) opt.wet = wet;
  o.box = actor(def, c.x, c.y, s, st, opt);
  return true;
}

// Coming down on the bank: WOOPER lands on its feet; QUAGSIRE and LAPRAS head for the water
function land(key, o, c, w, feet) {
  const k = L.k, hard = c.vy > 34 * k, name = STATS[key][0];
  c.y = L.waterY - feet;
  dust(c.x + w * 0.3, L.waterY - 2, -1); dust(c.x + w * 0.7, L.waterY - 2, 1);
  if (hard) for (let i = 0; i < 3; i++) { dust(c.x + w * 0.2, L.waterY - 2, -1); dust(c.x + w * 0.8, L.waterY - 2, 1); }
  if (key === "wooper") {
    Object.assign(o, { x: Math.max(8, c.x), jy: 0, vy: 0, vx: 0, air: false, target: null, act: null, wait: 14, carry: null, busy: 24 });
    o.sqV = (o.sqV || 0) + (hard ? 0.16 : 0.08);
    if (hard) { emote(o, "?", 20); say("WOOPER landed with a thud! It's fine.", true); }
    else emote(o, "♪", 16);
    return;
  }
  const first = c.mode === "fall" && !c.hopped;
  Object.assign(c, { mode: "hop", n: first ? 14 : 4, vx: 0, vy: 0, sw: 0, swV: 0, sqT: 8, hopped: true });
  if (first) {
    emote(o, "?", 18);
    say(key === "lapras" ? "LAPRAS can't walk on land! It's flopping back to the pond." : "QUAGSIRE is hopping back to the pond.", true);
    if (hard) say(`${name} landed with a thud.`);
  }
}

// Hitting the water: a splash as big as the fall, and LAPRAS from up high makes a wave
function splashDown(key, o, c, w, h) {
  const k = L.k, cx = c.x + w / 2, fell = L.waterY - (c.top + h);
  const high = fell > Math.max(150 * k, H * 0.22);
  c.mode = "sink"; c.sw = 0; c.swV = 0;
  splash(cx, Math.min(26, 6 + Math.round(c.vy / k / 2)));
  L.ripples.push({ x: Math.round(cx / cw), y: L.waterRow + 1, age: 0, size: high ? 2 : 1.4, life: 20 });
  if (key === "lapras" && high) { surf(cx); return; }
  if (key === "wooper") say(high ? "WOOPER cannonballed into the pond!" : "Splash! WOOPER fell in the pond.", true);
  else if (key === "quag") say(high ? "QUAGSIRE belly-flopped into the pond!" : "QUAGSIRE plopped back into the pond.", true);
  else say("LAPRAS splashed back down.", true);
}

// A free spot in its part of the pond, nearest to x and clear of the other swimmer
function spot(key, o, x, w) {
  const tx = Math.max(o.minX, Math.min(o.maxX, x)), gap = 16 * L.k;
  const b = spanOf(key === "quag" ? "lapras" : "quag");
  if (!b || tx >= b[1] + gap || tx + w <= b[0] - gap) return tx;
  const right = b[1] + gap, left = b[0] - gap - w, canR = right <= o.maxX, canL = left >= o.minX;
  return canR && (!canL || right - x < x - left) ? right : canL ? left : tx;
}
// Settling back into its usual spot in the pond (once it's at a free one, unless forced)
function home(key, o, c, w, force) {
  if (!force && Math.abs(spot(key, o, c.x, w) - c.x) > 3 * L.k) return false;
  const top = o.y + (o.dy || 0);
  Object.assign(o, { x: Math.max(o.minX, Math.min(o.maxX, c.x)), vx: c.vx * 0.3, rest: 20, tx: c.x, carry: null, tilt: 0, tiltV: 0 });
  // Bobbing up from as deep as it went
  o.by = c.y - top; o.byV = Math.min(0, c.vy) * 0.5;
  if (key === "quag") { o.happy = 0; o.shake = 18; emote(o, "♪", 18); }
  else emote(o, "♪", 18);
  return true;
}

// WOOPER jumping out onto the bank, then shaking itself dry
function climbOut(w, c, ww) {
  const k = L.k, jy = Math.max(0, c.y - (L.waterY - (SPRITES.wooper.h - 2) * w.s));
  Object.assign(w, {
    // (high enough to clear the bank edge)
    x: c.x, jy, air: true, vy: -Math.sqrt(2 * 2.3 * k * (jy + 26 * k)), vx: -3 * k, face: -1,
    target: Math.max(8, Math.min(c.x - 30 * k, L.bankEnd * cw - ww - 16)), speed: 2.4 * k,
    act: { name: "shake", t: -10, dur: 16 }, carry: null, busy: 40, ph: w.ph || 0, sqV: w.sqV || 0,
  });
  splash(c.x + ww * 0.6, 6);
  say("WOOPER climbed out and shook itself off.");
}

// A bird flying on from wherever it caught itself
function flyOff(key, o, c) {
  Object.assign(o, { x: c.x, y: c.y, vx: c.vx, vy: c.vy, carry: null });
  if (key === "gull") { o.dir = c.vx < 0 ? -1 : c.vx > 0 ? 1 : o.dir; o.flee = 40; o.flap = 30; sayIdle("The wild WINGULL flew away!"); }
  if (key === "swablu") { o.wander = 0; emote(o, "♪", 18); }
  if (key === "altaria") { o.wander = 0; o.sing = 40; }
}

// SURF: a wave runs out both ways from where LAPRAS came down. It lifts QUAGSIRE, sweeps
// away a fishing line, and breaks on the bank all over WOOPER
function surf(x) {
  const p = L.lapras;
  L.surf = { x, age: 0, hit: {} };
  p.carry.vy += 10 * L.k; // going deep
  for (let i = 0; i < 18; i++) drop(x + (Math.random() - 0.5) * 60 * L.k, L.waterY, (Math.random() - 0.5) * 4, -2 - Math.random() * 2.5);
  say("LAPRAS used SURF!", true);
  sfx("surf");
  if (!reduceMotion.matches) canvas.animate([0, -7, 6, -4, 3, -1, 0].map((d, i) => ({ transform: `translate(${d}px, ${i % 2 ? 3 : -2}px)` })), { duration: 460, easing: "ease-out" });
}
function drawSurf() {
  const s = L.surf;
  if (!s) return;
  const a = s.age++, k = L.k, size = 1 - a / 44;
  if (size <= 0) { L.surf = null; return; }
  const edge = L.bankEnd * cw, d = a * 15 * k;
  const tall = Math.max(1, Math.round(size * (L.narrow ? 5 : 10)));
  for (const dir of [-1, 1]) {
    let fx = s.x + dir * d;
    if (dir < 0 && fx < edge + 6 * k) { fx = edge + 6 * k; if (!s.hit.bank) breakOnBank(s); if (a > (s.x - edge) / (15 * k) + 6) continue; }
    if (dir > 0 && fx > W + 60) continue;
    // The crest: a steep face in front, foam along the top, a long slope behind, and
    // churning water inside it
    const c0 = Math.round(fx / cw), len = tall * 4;
    for (let u = 0; u <= len; u++) {
      const hu = Math.round(u < tall ? u + 1 : tall * (1 - (u - tall) / (len - tall + 1)));
      const top = L.waterRow - hu, col = c0 - dir * u;
      if (top >= L.waterRow) continue;
      const face = u < tall - 1, crest = hu >= tall - 1 && !face;
      put(col, top, face ? (dir > 0 ? "\\" : "/") : crest ? "~" : hu <= 1 ? "." : "-", crest || face ? INK.white : INK.foam);
      for (let y = top + 1; y < L.waterRow; y++) {
        const v = Math.sin(col * 0.5 + y * 1.3 + tick * 0.5) + Math.sin(col * 0.21 - y * 0.9 - tick * 0.3) * 0.8;
        put(col, y, v > 1 ? "~" : v > 0.5 ? "-" : v > 0.2 ? "." : " ", v > 1 ? INK.foam : INK.water);
      }
    }
    if (a % 2 === 0) drop(fx, L.waterY - tall * ch, dir * 1.2, -1.2 - Math.random());
    // Everyone it reaches rides it up
    const q = L.quag;
    if (!s.hit.quag && !q.carry && q.box && Math.abs(fx - (q.x + (QUAGSIRE.w * q.s) / 2)) < 20 * k) {
      s.hit.quag = true; q.byV = -12 * k; emote(q, "!", 16);
    }
    if (!s.hit.fish && fish && fish.state !== "leap" && Math.abs(fx - fish.x) < 20 * k) {
      s.hit.fish = true; reel(); sayIdle("The wave swept the fishing line away.");
    }
  }
}
// The wave reaching the bank: spray everywhere, and WOOPER gets soaked
function breakOnBank(s) {
  s.hit.bank = true;
  const edge = L.bankEnd * cw, w = L.wooper;
  for (let i = 0; i < 16; i++) drop(edge, L.waterY - Math.random() * 20 * L.k, -(0.6 + Math.random() * 2.6), -1.6 - Math.random() * 1.8);
  L.ripples.push({ x: L.bankEnd + 1, y: L.waterRow + 1, age: 0, size: 1.4 });
  if (w.carry || w.evolve || !w.box || edge - (w.box[0] + w.box[2]) > 280 * L.k) return;
  const asleep = w.sleep;
  Object.assign(w, { sleep: false, hop: 1, target: null, act: { name: "shake", t: -14, dur: 16 }, busy: 40 });
  emote(w, "!", 18);
  say(asleep ? "WOOPER woke up soaking wet!" : "WOOPER got soaked!");
}

function drawLegendSky() {
  const [x0, y0, x1, y1] = L.introBox;
  const clear = (x, y) => !(x >= x0 && x <= x1 && y >= y0 && y <= y1);
  legend.snow = legend.snow.filter((f) => f.y < L.waterRow && f.x > 0 && f.x < cols);
  for (const f of legend.snow) {
    f.ph += 0.15; f.y += f.vy; f.x += f.vx + Math.sin(f.ph) * 0.15;
    if (clear(f.x, f.y)) put(f.x, f.y, f.vy > 0.42 ? "*" : ".", INK.white);
  }
  if (legend.ice <= 0) return;
  // Melting from the edges in for the last few seconds
  const left = --legend.ice / 70;
  if (legend.ice === 0) sayIdle("The ice melted.");
  for (let y = L.waterRow; y < Math.min(rows, L.waterRow + 3); y++) {
    for (let x = L.bankEnd; x < cols; x++) {
      const h = ((x * 73 + y * 151) % 97) / 97;
      if (h > left) continue;
      const g = (x * 7 + y * 3 + Math.floor(tick / 9)) % 23;
      put(x, y, g === 0 ? "*" : (x + y) % 5 === 0 ? "-" : "=", g === 0 || y === L.waterRow ? INK.white : INK.foam);
    }
  }
}

function paintActors() {
  const t = tick;
  stepEntry();
  together();

  // Quagsire, waist deep: wades about, looks around, dives and comes up elsewhere, and
  // now and then stops to do something (wave, scratch its head, stretch, pat its belly,
  // slap the water, twirl)
  const q = L.quag;
  if (!carry("quag")) {
    if (q.blink > 0) q.blink--; else if (Math.random() < 0.008) q.blink = 2;
    if (q.happy > 0) q.happy--;
    if (q.act && ++q.act.t >= q.act.dur) q.act = null;
    if (q.dive != null) q.act = null;
    if (q.dive == null && !q.script && near(q, 120) && !q.noticed) { q.noticed = true; emote(q, "!", 16); quagAct(q, "wave", 44); }
    if (!near(q, 260)) q.noticed = false;
    if (q.dive == null && !q.act && !L.together && !L.entry && Math.random() < 0.0055) {
      const r = Math.random();
      quagAct(q, r < 0.24 ? "scratch" : r < 0.44 ? "stretch" : r < 0.62 ? "pat" : r < 0.78 ? "slap" : r < 0.9 ? "twirl" : "wave");
    }
    if (Math.random() < 0.012) q.lookTo = (Math.random() - 0.5) * 2;
    // Now and then it watches ALTARIA go by
    if (Math.random() < 0.008) q.lookTo = Math.max(-1, Math.min(1, (L.altaria.x - q.x) / 300));
    const qw = QUAGSIRE.w * q.s;
    if (q.dive == null && !q.act && !q.happy && !q.script) roam(q, q.minX, q.maxX, 1.1 * L.k);
    else q.vx = (q.vx || 0) * 0.85;
    if (q.dive == null && !q.script) lane(q, "quag", qw, ["lapras"]);
    const wading = Math.abs(q.vx) > 0.2;
    if (wading) q.ph = (q.ph || 0) + Math.abs(q.vx) * 0.22;
    const center = q.x + (QUAGSIRE.w * q.s) / 2;
    const look = pointer.active ? Math.max(-1, Math.min(1, (pointer.x - center) / 300)) : q.lookTo || 0;
    q.look += (look - q.look) * 0.15;
    if (q.dive == null && !q.act && !q.happy && !L.together && !L.entry && Math.random() < 0.0018) q.dive = 0;
    let sink = 0;
    if (q.dive != null) {
      const d = ++q.dive;
      const u = d < 16 ? d / 16 : d < 70 ? 1 : Math.max(0, 1 - (d - 70) / 14);
      sink = (QUAGSIRE.wet + 30) * q.s * u * u * (3 - 2 * u);
      // Swimming over underwater, so it pops up somewhere new
      const blocked = (x) => ["lapras"].some((key) => { const b = spanOf(key); return b && Math.min(b[3], L.waterY) - Math.max(b[2], q.y) > 12 * L.k && b[0] < x + qw + 14 * L.k && b[1] > x - 14 * L.k; });
      if (d === 16) {
        // Picking where to come up; often it trades places with Lapras, swimming under it
        q.dest = q.minX + Math.random() * Math.max(1, q.maxX - q.minX);
        const p = L.lapras, lw = LAPRAS.w * p.s;
        q.swap = false;
        if (L.showLapras && Math.random() < 0.45) {
          const room = 20 * L.k + Math.random() * 40 * L.k;
          const dest = p.x < q.x
            ? Math.min(Math.max(q.minX, p.x - 20 * L.k), p.maxX - qw - room)
            : Math.max(Math.min(q.maxX, p.x + lw - qw + 20 * L.k), p.minX + lw + room);
          if (dest >= q.minX && dest <= q.maxX) {
            q.dest = dest;
            p.tx = p.x < q.x ? dest + qw + room : dest - lw - room;
            p.rest = 0; p.sp = 3.4 * L.k; q.swap = true; // hurrying past
          }
        }
        if (q.goTo != null) { q.dest = q.goTo; q.goTo = null; q.swap = true; } // (somewhere it was headed)
      }
      if (d > 16 && d <= 40 && q.dest != null) {
        q.x += Math.max(-2.4 * L.k, Math.min(2.4 * L.k, q.dest - q.x));
        // Staying under until the spot is clear
        if (d === 40 && (Math.abs(q.dest - q.x) > 3 || blocked(q.x)) && (q.hold = (q.hold || 0) + 1) < 400) {
          q.dive = 39;
          // Someone's sitting on its spot: heading for another one
          if (q.hold > 150) q.swap = false;
          if (!q.swap && q.hold % 12 === 0 && blocked(q.dest)) {
            for (let tries = 0; tries < 10; tries++) {
              const x = q.minX + Math.random() * Math.max(1, q.maxX - q.minX);
              if (!blocked(x)) { q.dest = x; break; }
            }
          }
        }
      }
      if (d === 41) {
        for (let tries = 0; tries < 12 && blocked(q.x); tries++) q.x = q.minX + Math.random() * Math.max(1, q.maxX - q.minX);
        q.hold = 0; q.dest = null; q.tx = q.x;
      }
      if (d === 14 || d === 72) splash(q.x + qw / 2, d === 14 ? 5 : 3);
      // Popping back up: it overshoots, then bobs until it floats still
      if (d === 84) {
        q.dive = null; q.byV = -4.5 * L.k; splash(q.x + qw / 2, 6);
        if (Math.random() < 0.6) q.shake = 18; // shaking the water off its head
        if (Math.random() < 0.5) say("QUAGSIRE resurfaced. It looks pleased about it.");
      }
    }
    if (q.script) sink = q.script.sink;
    // Floating on a buoyancy spring, and leaning into its stroke
    const qfl = spring(q, "by", 0, 0.07, 0.9);
    spring(q, "tilt", q.vx * 0.04 + (q.script ? q.script.lean : 0), 0.12, 0.8);
    const bob = (wading ? -Math.abs(Math.sin(q.ph)) * 4 * L.k : Math.sin(t * 0.07) * 2.5 * L.k) + qfl;
    const qa = quagPose(q, qw);
    const qBox = actor(QUAGSIRE, q.x, q.y + bob + sink + (q.dy || 0), q.s,
      { t, blink: q.blink > 0 || qa.shut, lean: q.look * 0.7 + q.vx * 0.35 + qa.lean, up: q.up, reach: qa.reach, wave: qa.wave, pat: qa.pat }, {
        wet: QUAGSIRE.wet - (bob + sink) / q.s,
        rot: (wading ? Math.sin(q.ph) * 0.03 : Math.sin(t * 0.05) * 0.01) + q.tilt + (q.shake > 0 ? Math.sin(t * 2.4) * 0.07 * (q.shake / 18) : 0),
        sx: qa.sx, sy: qa.sy, flip: !!q.turn,
      });
    if (q.shake > 0) {
      q.shake--;
      if (q.shake % 2 === 0) drop(qBox[0] + qBox[2] * (0.25 + Math.random() * 0.5), qBox[1] + qBox[3] * 0.12, (Math.random() - 0.5) * 2.6, -0.5 - Math.random() * 0.8);
    }
    q.box = sink > QUAGSIRE.wet * q.s * 0.7 ? null : qBox;
    if (wading) wake(q, QUAGSIRE.w * q.s, L.waterY, 0.5);
  }

  // Lapras roaming the pond, turning to face where it swims, humming now and then
  const p = L.lapras;
  if (L.showLapras && !p.away && !carry("lapras")) {
    if (p.blink > 0) p.blink--; else if (Math.random() < 0.008) p.blink = 2;
    if (p.sing > 0) p.sing--;
    if (near(p, 110) && !p.noticed) { p.noticed = true; emote(p, "\u266a", 20); }
    if (!near(p, 220)) p.noticed = false;
    if (!p.sing && Math.random() < 0.0015) p.sing = 30 + Math.floor(Math.random() * 30);
    if (p.sing) p.rest = Math.max(p.rest || 0, 2);
    // Stopping to blow a spray of water up into the air
    if (!p.sing && !p.spout && Math.random() < 0.0012) {
      p.spout = 26;
      if (Math.random() < 0.5) sayIdle("LAPRAS sent a spray of water into the air.");
      const w = L.wooper;
      if (!w.sleep && !w.evolve && !w.script) { emote(w, "!", 14); w.hop = 1; }
    }
    if (p.spout > 0) p.rest = Math.max(p.rest || 0, 2);
    if (p.glide) {
      // Gliding in from the far side, slowing as it arrives
      const g = p.glide, x = g.from + (g.to - g.from) * Math.sin((Math.PI / 2) * (++g.t / g.dur));
      p.vx = x - p.x; p.x = x;
      if (g.t >= g.dur) { p.glide = null; p.tx = p.x; p.rest = 30; }
    } else {
      roam(p, p.minX, p.maxX, 1.4 * L.k);
      lane(p, "lapras", LAPRAS.w * p.s, ["quag", "wooper"]);
    }
    if (Math.abs(p.vx) > 0.15) p.face = Math.sign(p.vx);
    const pbob = Math.sin(t * 0.08) * 2 * L.k + spring(p, "by", 0, 0.07, 0.9);
    spring(p, "tilt", Math.max(-0.06, Math.min(0.06, p.vx * 0.025)), 0.1, 0.82);
    p.box = actor(LAPRAS, p.x, p.y + pbob + p.dy, p.s, { t, blink: p.blink > 0, sing: p.sing > 0 },
      { wet: LAPRAS.wet - pbob / p.s, flip: p.face > 0, rot: Math.sin(t * 0.06) * 0.02 + p.tilt });
    wake(p, LAPRAS.w * p.s, p.y + p.dy + LAPRAS.wet * p.s, 0.35);
    if (p.spout > 0) {
      p.spout--;
      const hx = p.box[0] + p.box[2] * (p.face > 0 ? 0.68 : 0.32), hy = p.box[1] + p.box[3] * 0.05;
      if (p.spout > 4) for (let i = 0; i < 2; i++) drop(hx + (Math.random() - 0.5) * 10 * L.k, hy, (Math.random() - 0.5) * 0.9, -1.5 - Math.random() * 0.7);
    }
  } else if (!L.showLapras || p.away) p.box = null;

  // Wooper on the bank: a little overworld routine of random actions, like in the games
  const w = L.wooper;
  if (!carry("wooper")) {
    const ww = SPRITES.wooper.w * w.s;
    const minX = 8;
    let maxX = Math.max(minX + 1, L.bankEnd * cw - ww - 16);
    const lap = spanOf("lapras");
    if (lap && lap[0] < maxX + ww) maxX = Math.max(minX + 1, lap[0] - ww - 10);
    if (w.busy > 0) w.busy--;
    if (w.script && L.entry && L.entry.step) entryWooper(w, ww);
    if (near(w, 150) && !w.noticed && !w.evolve && !w.busy && !w.script) {
      w.noticed = true;
      if (w.sleep) { w.sleep = false; say("WOOPER woke up!", true); }
      w.act = null;
      emote(w, "!", 18);
      w.hop = w.hop || 1; w.idle = 0;
    }
    if (!near(w, 320)) w.noticed = false;
    const following = pointer.active && pointer.y > H * 0.3 && !w.sleep && !w.evolve && !w.busy && !w.script;
    if (following) {
      w.act = null;
      w.target = Math.max(minX, Math.min(maxX, pointer.x - ww / 2));
      w.speed = Math.abs(w.target - w.x) > 160 * L.k ? 5.6 * L.k : 3.2 * L.k; // runs over when you're far
    } else if (!w.sleep && !w.evolve && !w.act && !w.script && --w.wait <= 0) startWooperAct(w, minX, maxX);
    if (w.sleep || w.evolve) w.act = null;
    if (w.target != null) w.target = Math.min(w.target, maxX);
    const wspd = w.speed || 3.2 * L.k, running = wspd > 4 * L.k;
    // Walking with some weight: it speeds up, eases into its stop, and skids out of a run
    let want = 0;
    if (w.target != null && Math.abs(w.target - w.x) > 4 && !w.evolve) {
      if (!w.air) w.face = Math.sign(w.target - w.x);
      want = Math.sign(w.target - w.x) * Math.min(wspd, Math.abs(w.target - w.x) * 0.3 + 0.6 * L.k);
    } else if (w.target != null && !following && Math.abs(w.vx) < 0.3 * L.k) w.target = null;
    const vx0 = w.vx;
    w.vx += (want - w.vx) * (w.air ? 0.04 : want ? 0.22 : 0.3);
    if (!w.script) w.x = Math.max(minX, w.x + w.vx);
    const ax = w.vx - vx0;
    const moving = Math.abs(w.vx) > 0.35 * L.k;
    if (moving && !w.air) {
      w.ph = (w.ph || 0) + (Math.abs(w.vx) / L.k) * 0.19;
      if (running && Math.abs(w.vx) > 3.5 * L.k && tick % 3 === 0) dust(w.x + (w.face < 0 ? ww * 0.6 : ww * 0.4), L.waterY - 2, -w.face);
      if (Math.abs(vx0) > 3 * L.k && ax * Math.sign(vx0) < -0.5 * L.k) dust(w.x + ww * (0.5 + Math.sign(vx0) * 0.25), L.waterY - 2, Math.sign(vx0));
    }
    // Leaning into its speed, and pitching forward when it brakes
    spring(w, "lean", Math.max(-0.14, Math.min(0.14, w.vx * 0.012 - ax * 0.1)), 0.3, 0.62);
    w.idle = pointer.active ? 0 : (w.idle || 0) + 1;
    // Napping a while, then waking up by itself
    if (w.sleep && --w.sleepT <= 0) { w.sleep = false; w.idle = 0; w.wait = 10; emote(w, "!", 14); if (Math.random() < 0.5) sayIdle("WOOPER woke up from its nap."); }

    // The current action, scripted over its ticks
    const pose = { lift: 0, headDy: 0, tilt: 0, shake: false };
    let wrot = 0, wsx = 1, wsy = 1;
    const a = w.act;
    if (a) {
      const k = a.t++;
      if (a.name === "stroll" || a.name === "run") { if (!moving && k > 1) a.dur = k; }
      else if (a.name === "look") { pose.tilt = 0.1; if (k === 14 && Math.random() < 0.6) w.face = -w.face; }
      else if (a.name === "hop") { if (k % 9 === 0 && k < a.dur - 4) w.hop = 1; pose.lift = -0.12; }
      else if (a.name === "spin") { if (k % 3 === 0) w.face = -w.face; if (k === a.dur - 1) emote(w, "\u266a", 18); }
      else if (a.name === "trick") {
        // Crouching, then a big jump with a flip or a twirl at the top
        if (k < 3) { wsy = 1 - k * 0.03; wsx = 1 + k * 0.02; }
        if (k === 3 && w.air) a.t = 3; // (waiting to land from the last hop first)
        else if (k === 3) { w.hop = 1; w.hopV = 16; w.hopTrick = a.kind; }
        if (k === a.dur - 1) {
          emote(w, "\u266a", 18);
          if (Math.random() < 0.4) sayIdle(a.kind === "flip" ? "WOOPER did a backflip! Nailed it." : "WOOPER twirled in midair!");
        }
      }
      else if (a.name === "shake" && k >= 0) {
        pose.shake = true; wrot = Math.sin(t * 2.6) * 0.09;
        if (k % 2 === 0) drop(w.box[0] + w.box[2] * (0.2 + Math.random() * 0.6), w.box[1] + w.box[3] * (0.2 + Math.random() * 0.4), (Math.random() - 0.5) * 2.4, -0.6 - Math.random() * 0.8);
      }
      else if (a.name === "sniff") { pose.headDy = Math.abs(Math.sin(k * 0.45)) * 14; pose.tilt = -0.08; }
      else if (a.name === "stretch") { const u = Math.sin((Math.PI * k) / a.dur); wsy = 1 + 0.08 * u; wsx = 1 - 0.05 * u; pose.lift = -0.25 * u; }
      else if (a.name === "sit") { wsy = 0.93; wsx = 1.04; pose.headDy = 4; }
      else if (a.name === "yawn") {
        const u = Math.sin((Math.PI * k) / a.dur);
        pose.tilt = 0.16 * u; pose.lift = -0.1 * u;
        if (k === a.dur - 1 && (w.idle > 500 || (phase === "night" && w.idle > 200)) && Math.random() < 0.6) { w.sleep = true; w.sleepT = rnd(240, 520); }
      }
      else if (a.name === "splash") {
        if (a.go) { if (!moving && k > 1) { a.go = false; a.at = k; w.face = 1; } }
        else {
          const j = k - a.at;
          if (j === 0) w.hop = 1;
          if (j === 6 || j === 12) L.ripples.push({ x: L.bankEnd + 2 + (j === 12 ? 3 : 0), y: L.waterRow + 1, age: 0 });
          if (j > 4 && j < 14) drop((L.bankEnd + 2) * cw, L.waterY, 0.4 + Math.random() * 1.4, -1 - Math.random() * 1.2);
          if (j === 7 && Math.random() < 0.4) sayIdle("WOOPER splashed around in the shallows!");
          if (j >= 22) a.dur = k;
        }
      }
      if (k >= a.dur) { w.act = null; w.wait = 12 + Math.floor(Math.random() * 70); }
    }
    // Sleeping when left alone long enough
    if (w.blink > 0) w.blink--; else if (Math.random() < 0.012) w.blink = 2;
    if (w.happy > 0) w.happy--;
    // The evolution starts once its line is on screen; other chatter can't cancel it
    if (w.evolvePending) {
      if (talk.line.startsWith("What? WOOPER") && talk.shown > 0) { w.evolvePending = false; w.evolve = 84; w.act = null; }
      else if (!talk.queue.some((l) => l.startsWith("What? WOOPER"))) say("What? WOOPER is evolving!");
    }
    let glow = 0, pulse = 1;
    if (w.evolve > 0) {
      w.evolve--;
      // Flashing faster and brighter, the way an evolution builds up
      const p = 1 - w.evolve / 84;
      glow = 0.35 + 0.55 * p * (0.5 + 0.5 * Math.sin(t * (0.6 + p * 2.2)));
      pulse = 1 + Math.sin(t * (0.6 + p * 2.2)) * 0.05 * p;
      if (w.evolve === 0) {
        if (w.lucky && EVOLVED.base) evolve(w);
        else { say("Huh? WOOPER stopped evolving!", true); say("(Someone pressed B.)"); sfx("stopped"); }
      }
    }
    if (w.flash > 0) glow = w.flash-- / 14;
    // (then the two QUAGSIRE meet at the water for a high-five)
    if (w.fiveIn > 0 && --w.fiveIn === 0) {
      const q = L.quag;
      if (L.together || w.carry || q.carry || q.dive != null || q.act) w.fiveIn = 12;
      else L.together = { name: "five", t: 0, go: -1, evo: true };
    }
    // Hopping under gravity: stretched on the way up, squashed on landing, springing back
    if (w.hop && !w.air) { w.air = true; w.hop = 0; w.vy = -(w.hopV || 9.5) * L.k; w.hopV = 0; w.trick = w.hopTrick; w.hopTrick = null; w.trickT = 0; w.sqV = (w.sqV || 0) - 0.06; }
    if (w.air) {
      w.vy += 2.3 * L.k;
      w.jy += w.vy;
      if (w.jy >= 0 && w.vy > 0) {
        w.sqV += Math.min(0.12, (w.vy / L.k) * 0.012);
        w.jy = 0; w.vy = 0; w.air = false; w.trick = null;
        if (!moving) { dust(w.x + ww * 0.3, L.waterY - 2, -1); dust(w.x + ww * 0.7, L.waterY - 2, 1); }
      }
    }
    // A trick in the air: turning a full circle (or twirling round twice) before it lands
    let trickRot = 0;
    if (w.trick && w.air) {
      const p = Math.min(1, ++w.trickT / 13), e = p * p * (3 - 2 * p);
      if (w.trick === "flip") trickRot = -(w.face > 0 ? 1 : -1) * e * Math.PI * 2;
      else wsx *= Math.cos(e * Math.PI * 4);
    }
    const sc = w.script;
    if (sc && sc.sx) { wsx *= sc.sx; wsy *= sc.sy; wrot += sc.rot; }
    if (sc && sc.walk != null) w.ph = sc.walk;
    const sq = Math.max(-0.1, Math.min(0.12, spring(w, "sq", w.air ? -Math.min(0.06, (Math.abs(w.vy) / L.k) * 0.008) : 0, 0.32, 0.7)));
    const breath = moving ? 0 : Math.sin(t * (w.sleep ? 0.07 : 0.12)) * (w.sleep ? 0.025 : 0.015);
    const ws = w.s * pulse;
    const stepping = (moving && !w.air) || (sc != null && sc.walk != null);
    const swing = stepping && !(sc && sc.still);
    const bounce = swing ? Math.abs(Math.sin(w.ph)) * (running ? 8 : 5) * L.k : 0;
    const wy = L.waterY - (SPRITES.wooper.h - 2) * ws + w.jy - bounce;
    const mood = w.happy > 0 ? "happy" : w.sleep ? "sleep" : "";
    w.box = actor(SPRITES.wooper, w.x - (SPRITES.wooper.w * (ws - w.s)) / 2, wy, ws,
      { t, blink: (w.blink > 0 || w.sleep || (a && a.name === "yawn" && a.t > 4 && a.t < a.dur - 4)) && !glow, mood, walk: stepping ? w.ph : null, ...pose, ...(evolved && w.happy > 0 ? { up: 1, wave: 1 } : {}) },
      { rot: (swing ? Math.sin(w.ph) * (running ? 0.07 : 0.05) : wrot) + w.lean + trickRot, mid: !!trickRot, flip: w.face < 0, glow, sy: (1 - sq + breath) * wsy, sx: (1 + sq * 0.7 - breath * 0.6) * wsx });
  }

  // The sky: where the birds may fly
  const top = L.narrow ? H * 0.42 : 60;
  const heads = [L.waterY - 150 * L.k, L.quag.y - 8 * L.k];
  if (L.showLapras) heads.push(L.lapras.y - 8 * L.k);
  const floor = Math.max(top + 20, Math.min(...heads));
  const left = L.narrow ? 10 : W * 0.42;
  const sb = L.swablu, gl = L.gull, al = L.altaria;
  const sbw = SWABLU.w * sb.s, sbh = SWABLU.h * sb.s;
  const glw = WINGULL.w * gl.s, glh = WINGULL.h * gl.s;
  const alw = ALTARIA.w * al.s, alh = ALTARIA.h * al.s;

  // Birds give each other room: close ones push apart
  const fliers = [[gl, glw, glh], [al, alw, alh]];
  if (!sb.perch && sb.mode !== "perch" && !sb.reeds) fliers.push([sb, sbw, sbh]);
  for (let i = fliers.length - 1; i >= 0; i--) if (fliers[i][0].carry || fliers[i][0].away) fliers.splice(i, 1);
  for (let i = 0; i < fliers.length; i++) {
    for (let j = i + 1; j < fliers.length; j++) {
      const [a, aw, ah] = fliers[i], [b, bw, bh] = fliers[j];
      const dx = b.x + bw / 2 - (a.x + aw / 2), dy = b.y + bh / 2 - (a.y + ah / 2);
      const d = Math.hypot(dx, dy) || 1, min = (aw + bw) * 0.42;
      if (d >= min) continue;
      const push = ((min - d) / min) * 0.5 * L.k;
      a.vx -= (dx / d) * push; a.vy -= (dy / d) * push;
      b.vx += (dx / d) * push; b.vy += (dy / d) * push;
    }
  }

  // Swablu drifting like a little cloud. It picks what to do now and then: drift about,
  // tag along behind ALTARIA (it grows up to be one), or land on QUAGSIRE's head for a rest
  let bottom = Math.max(top, floor - sbh);
  const qb = L.quag.box, lp = L.lapras;
  // Where it sits: on top of QUAGSIRE's head, or LAPRAS's
  const seat = () => {
    if (sb.on === "lapras") return L.showLapras && lp.box && !lp.spout && !lp.carry ? [lp.box[0] + lp.box[2] * (lp.face > 0 ? 0.52 : 0.48) - sbw / 2, lp.box[1] - sbh * 0.82] : null;
    return qb && L.quag.dive == null && !L.quag.carry && !(L.quag.act && !["pat", "wave"].includes(L.quag.act.name)) ? [qb[0] + qb[2] * 0.5 - sbw / 2, qb[1] - sbh * 0.9] : null;
  };
  if (sb.reeds) {
    beat(sb, 0.55, false, 0.3);
    sb.box = actor(SWABLU, sb.x, sb.y + Math.sin(t * 0.1) * 1.5 * L.k, sb.s, { t, ph: sb.ph, amp: sb.amp, fold: 1, blink: Math.random() < 0.02 }, { flip: sb.face > 0, mid: true });
  } else if (!carry("swablu", { bottom, left, top })) {
    if (sb.perch && (!seat() || --sb.perchT <= 0 || near(sb, 60))) {
      const startled = sb.on === "lapras" ? lp.spout > 0 : L.quag.dive != null;
      sb.perch = false; sb.mode = "drift"; sb.wander = 30; sb.vy = -2.5 * L.k;
      emote(sb, startled ? "!" : "♪", 16);
      if (startled) sayIdle(sb.on === "lapras" ? "LAPRAS's spray sent SWABLU flying!" : "SWABLU flew off just before QUAGSIRE went under.");
    }
    if (!sb.perch) {
      if (--sb.wander <= 0) {
        const r = Math.random();
        sb.on = L.showLapras && Math.random() < 0.5 ? "lapras" : "quag";
        sb.mode = r < 0.3 ? "follow" : r < 0.5 && seat() ? "perch" : "drift";
        sb.tx = left + Math.random() * Math.max(10, W - left - sbw - 10);
        sb.ty = top + Math.random() * Math.max(10, bottom - top);
        sb.wander = 170 + Math.random() * 200;
        if (sb.mode === "follow" && Math.random() < 0.5) sayIdle("SWABLU is tagging along after ALTARIA.");
      }
      if (sb.mode === "follow") {
        sb.tx = al.x + alw / 2 - al.face * (alw * 0.55 + sbw * 0.45) - sbw / 2;
        sb.ty = Math.max(top, Math.min(bottom, al.y + alh * 0.35));
      } else if (sb.mode === "perch") {
        const at = seat();
        if (!at) sb.mode = "drift";
        else {
          [sb.tx, sb.ty] = at;
          if (Math.hypot(sb.tx - sb.x, sb.ty - sb.y) < 12 * L.k) {
            sb.perch = true; sb.perchT = 170 + Math.random() * 230;
            if (sb.on === "lapras") { emote(lp, "♪", 18); if (Math.random() < 0.7) sayIdle("SWABLU landed on LAPRAS's head for a ride."); }
            else if (Math.random() < 0.6) sayIdle("SWABLU landed on QUAGSIRE's head. QUAGSIRE doesn't seem to mind.");
          }
        }
      }
      if (near(sb, 160) && pointer.y < L.waterY) {
        sb.mode = "drift";
        sb.tx = Math.max(left, Math.min(W - sbw, pointer.x + 40 * L.k));
        sb.ty = Math.max(top, Math.min(bottom, pointer.y - sbh));
        if (!sb.noticed) { sb.noticed = true; emote(sb, "♪", 22); }
      } else if (!near(sb, 300)) sb.noticed = false;
    }
    if (Math.random() < 0.002) emote(sb, "♪", 22);
    if (!sb.perch && !sb.trick && sb.mode !== "perch" && Math.random() < 0.0028) {
      const R = 38 * L.k, r = Math.random();
      if (r < 0.4 && skyRoom(sb, sbw, R, sb.face, top, left)) { startTrick(sb, "loop", 26, R); sayIdle("SWABLU did a loop-the-loop!"); }
      else if (r >= 0.4) { startTrick(sb, r < 0.7 ? "roll" : "spin", r < 0.7 ? 16 : 20); emote(sb, "♪", 18); }
    }
    let sbT = null;
    if (sb.trick) {
      const looping = sb.trick.name === "loop";
      sbT = doTrick(sb, sb.face);
      if (looping) beat(sb, 0.7, true, 0.3);
    }
    if (sbT && sbT.rot) {
      // (flown along the loop above)
    } else if (sb.perch) {
      // Riding along on someone's head, wings folded, bobbing when it bobs
      const [px, py] = seat();
      sb.vx = (px - sb.x) * 0.5; sb.vy = (py - sb.y) * 0.5;
      sb.x += sb.vx; sb.y += sb.vy;
      beat(sb, 0.55, false, 0.3);
    } else {
      // Each downstroke lifts it; gravity pulls it back between beats, so it bobs as it flies
      const climb = Math.max(-0.25, Math.min(0.35, (sb.y - sb.ty) * 0.004));
      const lift = beat(sb, 0.55, true, 0.2);
      const pull = sb.mode === "perch" ? 0.006 : 0.003;
      sb.vx = (sb.vx + (sb.tx - sb.x) * pull) * 0.92;
      sb.vy = (sb.vy + (0.16 - lift * (0.92 + climb * 2.6)) * L.k + (sb.mode === "perch" ? (sb.ty - sb.y) * 0.004 : 0)) * 0.9;
      sb.x += sb.vx; sb.y += sb.vy;
      if (sb.mode !== "perch" && sb.y > bottom + 20 * L.k) { sb.y = bottom + 20 * L.k; sb.vy = Math.min(0, sb.vy); }
    }
    if (Math.abs(sb.vx) > 0.4 && !(sb.trick && sb.trick.name === "loop")) sb.face = sb.vx > 0 ? 1 : -1;
    sb.box = actor(SWABLU, sb.x, sb.y, sb.s, { t, ph: sb.ph, amp: sb.amp, fold: sb.perch ? 1 : 0, blink: Math.random() < 0.02 },
      { flip: sb.face > 0, mid: true, rot: sbT && sbT.rot ? sbT.rot : sb.perch ? 0 : Math.max(-0.16, Math.min(0.16, sb.vx * 0.05 + sb.vy * 0.03 * sb.face)),
        sx: sbT ? sbT.sx : 1, sy: sbT ? sbT.sy : 1 });
  }

  // Wingull riding the wind across the sky: a glide that slowly sinks, bursts of wingbeats
  // that climb, and now and then a dive to skim the water
  bottom = Math.max(top, floor - glh);
  if (gl.away) gl.box = null;
  else if (!carry("gull", { bottom, left, top })) {
    if (gl.flee > 0) gl.flee--;
    if (near(gl, 80) && !gl.flee) { gl.flee = 40; gl.flap = 30; gl.skim = 0; emote(gl, "!", 14); }
    if (!gl.skim && !gl.flee && !gl.trick && !gl.swipe && Math.random() < 0.0035) {
      const R = 55 * L.k;
      if (Math.random() < 0.55) { if (skyRoom(gl, glw, R, gl.dir, top, left) && gl.x > 0 && gl.x < W - glw) { startTrick(gl, "loop", 28, R); sayIdle("WINGULL looped the loop on the wind."); } }
      else startTrick(gl, "roll", 14);
    }
    if (!gl.skim && !gl.flee && !gl.trick && !gl.swipe && Math.random() < 0.008) {
      const ahead = gl.x + gl.dir * (120 + Math.random() * 160) * L.k;
      const clear = !["quag", "lapras"].some((key) => { const b = spanOf(key); return b && b[0] < ahead + glw + 40 * L.k && b[1] > ahead - 40 * L.k; });
      if (clear && ahead > Math.max(left, L.bankEnd * cw) && ahead < W - glw) gl.skim = 1;
    }
    const skimY = L.waterY - glh * 0.78;
    if (gl.swipe) {
      // Gliding down at WOOPER's berry, then off with it
      gl.flap = 0;
      const b = berryAt(), cx = gl.x + glw / 2;
      if (!b || gl.flee) gl.swipe = 0;
      else {
        gl.vy = gl.vy * 0.86 + (b[1] - glh * 0.55 - gl.y) * 0.03;
        if (Math.abs(cx - b[0]) < 26 * L.k && Math.abs(gl.y + glh * 0.55 - b[1]) < 34 * L.k) snatch();
        else if ((cx - b[0]) * gl.dir > 60 * L.k) { gl.swipe = 0; gl.flap = 20; }
      }
    } else if (gl.skim) {
      // Wings held still in the dive, then a splash and a hard climb back up
      gl.flap = 0;
      if (++gl.skim > 110) gl.skim = 0;
      else if (gl.y > skimY - 8 * L.k) {
        gl.skim = 0; gl.flap = 26; gl.vy = -1.5 * L.k;
        splash(gl.x + glw * 0.45, 5);
        if (Math.random() < 0.4) sayIdle("WINGULL skimmed the water for a snack.");
      }
    } else if (gl.flap > 0) gl.flap--;
    else if (Math.random() < 0.006 || gl.y > bottom - 30 * L.k) gl.flap = 10 + rnd(0, 8);
    const speed = (gl.flee > 0 ? 7 : gl.skim || gl.swipe ? 4.2 : gl.flap > 0 ? 3.4 : 2.6) * L.k;
    const glT = gl.trick ? doTrick(gl, gl.dir) : null;
    if (gl.trick && (gl.flee || gl.skim || gl.swipe)) gl.trick = null;
    if (glT && glT.rot) beat(gl, 0.95, true, 0.3);
    else {
      gl.vx += (gl.dir * speed - gl.vx) * 0.12;
      const glLift = beat(gl, 0.95, gl.flap > 0 || gl.flee > 0, 0.25);
      if (gl.skim) gl.vy = gl.vy * 0.88 + (skimY - gl.y) * 0.025;
      else if (!gl.swipe) gl.vy = (gl.vy + (0.07 - glLift * 0.95 - (gl.flee > 0 ? 0.3 : 0)) * L.k) * 0.93;
      gl.x += gl.vx; gl.y += gl.vy;
    }
    if (gl.y < top - 40 * L.k) { gl.y = top - 40 * L.k; gl.vy = Math.max(0, gl.vy); }
    if (!gl.skim && !gl.swipe && gl.y > bottom + 40 * L.k) { gl.y = bottom + 40 * L.k; gl.vy = Math.min(0, gl.vy); }
    // Climbing over the intro text instead of flying through it
    if (!L.narrow && !gl.skim && !gl.swipe && gl.x < left && gl.y > L.introTop - glh - 10) gl.vy -= 0.6 * L.k;
    if (gl.x < -glw - 60 || gl.x > W + 60) {
      gl.dir = Math.random() < 0.5 ? -1 : 1;
      gl.x = gl.dir < 0 ? W + 40 : -glw - 40;
      gl.y = top + Math.random() * Math.max(10, (bottom - top) * 0.7);
      gl.vx = gl.dir * 2.6 * L.k; gl.vy = 0; gl.flee = 0; gl.skim = 0; gl.trick = null; gl.swipe = 0;
    }
    // Nose up as it climbs, down as it glides
    gl.box = actor(WINGULL, gl.x, gl.y, gl.s, { t, ph: gl.ph, amp: gl.amp },
      { flip: gl.dir > 0, mid: true, rot: glT && glT.rot ? glT.rot : Math.max(-0.22, Math.min(0.22, (gl.vy / Math.max(1, Math.abs(gl.vx))) * 0.4 * gl.dir)),
        sx: glT ? glT.sx : 1, sy: glT ? glT.sy : 1 });
  }

  // Altaria soaring: slow, deep beats of its cloud wings to climb, long glides between,
  // wide easy turns. It hums when you come near; poking it starts a DRAGON DANCE loop
  bottom = Math.max(top, floor - alh);
  if (al.away) al.box = null;
  else if (!carry("altaria", { bottom, left, top })) {
    if (al.sing > 0) al.sing--;
    if (near(al, 100) && !al.noticed && !al.trick) {
      al.noticed = true; al.sing = 60; emote(al, "♪", 24);
      if (Math.random() < 0.5) sayIdle("ALTARIA is humming a soft melody.");
    } else if (!near(al, 240)) al.noticed = false;
    if (!al.sing && Math.random() < 0.0012) al.sing = 50;
    // Now and then a loop or a slow roll of its own, just for fun
    if (!al.trick && !al.sing && Math.random() < 0.0018) {
      if (Math.random() < 0.5 && skyRoom(al, alw, 60 * L.k, al.face, top, left)) startTrick(al, "loop", 34, 60 * L.k);
      else startTrick(al, "roll", 24);
    }
    let alRot, alT = null;
    if (al.trick) {
      // Flapping hard through it, trailing sparkles
      alT = al.trick.name === "loop" ? doTrick(al, al.face) : null;
      if (alT) {
        beat(al, 0.45, true, 0.4);
        alRot = alT.rot;
        if (al.trick && al.trick.t % 2 === 0) sparkle(al.x + alw * (0.3 + Math.random() * 0.4), al.y + alh * (0.3 + Math.random() * 0.4));
        if (!al.trick) { al.vx = al.face * 2 * L.k; al.vy = 0; al.wander = 40; }
      }
    }
    if (!alT) {
      if (al.trick) alT = doTrick(al, al.face);
      if (--al.wander <= 0) {
        al.tx = left + Math.random() * Math.max(10, W - left - alw);
        al.ty = top + Math.random() * Math.max(10, (bottom - top) * 0.85);
        al.wander = 150 + Math.random() * 170;
      }
      // Leaning into the air: it banks gently toward where it's going
      const ax = Math.max(-0.07, Math.min(0.07, (al.tx - al.x) * 0.0016)) * L.k;
      al.vx = (al.vx + ax) * 0.975;
      const climbing = al.y > al.ty + 8 * L.k || al.vy > 0.7 * L.k;
      const alLift = beat(al, 0.3, climbing || al.sing > 0, 0.1);
      al.vy = (al.vy + (0.035 - alLift * 0.9) * L.k) * 0.95;
      al.x += al.vx; al.y += al.vy;
      if (al.y > bottom) { al.y = bottom; al.vy = Math.min(0, al.vy); }
      if (al.y < top - 20 * L.k) { al.y = top - 20 * L.k; al.vy = Math.max(0, al.vy); }
      if (al.inbound) al.inbound = al.x > W - alw;
      else al.x = Math.max(left - 20, Math.min(W - alw + 20, al.x));
      if (Math.abs(al.vx) > 0.25 * L.k) al.face = Math.sign(al.vx);
      alRot = Math.max(-0.14, Math.min(0.14, al.vx * 0.04 + al.vy * 0.05 * al.face));
    }
    al.box = actor(ALTARIA, al.x, al.y, al.s, { t, ph: al.ph, amp: al.amp, sing: al.sing > 0, blink: Math.random() < 0.015 },
      { flip: al.face > 0, mid: true, rot: alRot, sx: alT ? alT.sx : 1, sy: alT ? alT.sy : 1 });
  }

  stepLegend(t);
  stepMail(t);
  stepFish(t);
  stepEcho(t);

  // A shiny one glints: a burst when it first shows up or is poked, then now and then
  for (const key of Object.keys(SPRITES)) {
    const sh = isShiny(key) && L[key];
    if (!sh || !sh.box) continue;
    if (sh.glint == null) sh.glint = 24;
    if (sh.glint > 0) sh.glint--;
    const b = sh.box, x = () => b[0] + b[2] * (0.05 + Math.random() * 0.9), y = () => b[1] + b[3] * (0.05 + Math.random() * 0.6);
    if (sh.glint > 0 && sh.glint % 3 === 0) { shine(x(), y()); sparkle(x(), y()); sparkle(x(), y()); }
    else if (Math.random() < 0.035) shine(x(), y());
    else if (Math.random() < 0.05) sparkle(x(), y());
  }
}

// Sampling the painting into colored characters (see shade.js), only around the Pokémon:
// each one's patch of the grid (merged where they overlap) is read and shaded on its own
const shade = createShader();
function sampleActors(list) {
  let rects = list.map((d) => {
    const w = d.def.w * d.s, h = d.def.h * d.s, m = Math.max(w, h) * 0.3 + (d.def.pad || 0) * d.s + 2 * cw;
    return [Math.floor((d.x - m) / cw), Math.floor((d.y - m) / ch), Math.ceil((d.x + w + m) / cw), Math.ceil((d.y + h + m) / ch)];
  }).map(([a, b, c, e]) => [Math.max(0, a), Math.max(0, b), Math.min(cols, c), Math.min(rows, e)]).filter(([a, b, c, e]) => c > a && e > b);
  for (let merged = true; merged;) {
    merged = false;
    for (let i = 0; i < rects.length && !merged; i++) {
      for (let j = i + 1; j < rects.length && !merged; j++) {
        const A = rects[i], B = rects[j];
        if (A[0] < B[2] && B[0] < A[2] && A[1] < B[3] && B[1] < A[3]) {
          rects[i] = [Math.min(A[0], B[0]), Math.min(A[1], B[1]), Math.max(A[2], B[2]), Math.max(A[3], B[3])];
          rects.splice(j, 1);
          merged = true;
        }
      }
    }
  }
  if (!rects.length) return;
  // (one read of the pixels around all of them is quicker than one read each)
  const ux0 = Math.min(...rects.map((r) => r[0])), uy0 = Math.min(...rects.map((r) => r[1]));
  const ux1 = Math.max(...rects.map((r) => r[2])), uy1 = Math.max(...rects.map((r) => r[3]));
  const data = pg.getImageData(ux0 * SX, uy0 * SY, (ux1 - ux0) * SX, (uy1 - uy0) * SY).data;
  for (const [x0, y0, x1, y1] of rects) {
    shade(data, x1 - x0, y1 - y0, cw, ch, light, { chars, inks, rgb },
      { ox: x0, oy: y0, stride: cols, dx: x0 - ux0, dy: y0 - uy0, dataCols: ux1 - ux0 });
  }
}

/* ---------- Tall grass: drawn over Wooper's feet, rustles when walked through ---------- */
function drawTallGrass() {
  const w = L.wooper;
  const wc = w.box ? Math.round((w.box[0] + w.box[2] * 0.5) / cw) : -99;
  for (const [x0, x1] of L.grass) {
    const inside = wc >= x0 - 2 && wc <= x1 + 2;
    if (inside && L.encounter <= 0 && L.wooper.target != null) {
      say("A wild WOOPER appeared!");
      L.encounter = 900;
    }
    for (let x = x0; x <= x1; x++) {
      const shake = inside && Math.abs(x - wc) < 9 && tick % 2 ? (x % 2 ? 1 : -1) : 0;
      const pat = "\\|/"[x % 3];
      put(x, L.waterRow - 1, pat, INK.reed);
      if (x > x0 && x < x1) put(x + shake, L.waterRow - 2, pat, INK.grass);
      if (x > x0 + 1 && x < x1 - 1 && x % 3 !== 0) put(x + shake, L.waterRow - 3, x % 3 === 1 ? "/" : "\\", INK.leaf);
    }
  }
  if (L.encounter > 0) L.encounter--;
}

/* ---------- Game text box ---------- */
const IDLE = [
  "QUAGSIRE is staring off into space.",
  "ALTARIA is soaring on its cotton wings.",
  "SWABLU is looking for somewhere soft to land.",
  "LAPRAS is humming a song as it swims.",
  "WOOPER is waddling along the bank.",
  "SWABLU is floating by like a little cloud.",
  "WINGULL is riding the wind over the pond.",
  "The water is calm. Something might be biting...",
];
const talk = { line: "", shown: 0, hold: 0, queue: [], idle: 150, lastIdle: "" };
function say(line, now) {
  if (evolved) line = line.replace("WOOPER and QUAGSIRE", "The two QUAGSIRE").replaceAll("WOOPER", "QUAGSIRE");
  if (now) { talk.queue = []; talk.line = line; talk.shown = running ? 0 : line.length; talk.hold = 46; showTalk(); }
  else if (talk.queue.length < 3 && talk.line !== line && !talk.queue.includes(line)) talk.queue.push(line);
}
function stepTalk() {
  if (talk.shown < talk.line.length) { talk.shown = Math.min(talk.line.length, talk.shown + 3); showTalk(); if (talkOn()) sfx("text"); return; }
  if (talk.hold > 0) { talk.hold--; return; }
  if (talk.queue.length) { talk.line = talk.queue.shift(); talk.shown = 0; talk.hold = 46; showTalk(); return; }
  if (--talk.idle <= 0) {
    const lines = (rain.on ? (rain.snow ? SNOW_LINES : real && real.kind === "storm" ? RAIN_LINES.concat(STORM_LINES) : RAIN_LINES) : PHASE_LINES[phase])
      .concat(SEASON_LINES[season].filter((l) => snowing() || !/snow/i.test(l)), IDLE);
    let k;
    do k = Math.floor(Math.random() * lines.length); while (lines[k] === talk.lastIdle);
    talk.lastIdle = lines[k];
    say(lines[k]);
    talk.idle = 140 + Math.floor(Math.random() * 90);
  }
}
// The speech-bubble button puts the text box away (and quiets its blips); kept in localStorage ("talk")
const talkBtn = document.querySelector("[data-talk-toggle]");
const talkOn = () => document.documentElement.dataset.talk !== "off";
function setTalk(on) {
  document.documentElement.dataset.talk = on ? "on" : "off";
  try { on ? localStorage.removeItem("talk") : localStorage.setItem("talk", "off"); } catch { /* storage blocked */ }
  if (talkBtn) { talkBtn.setAttribute("aria-pressed", String(on)); talkBtn.setAttribute("aria-label", on ? "Hide the text box" : "Show the text box"); }
}
if (talkBtn) { setTalk(talkOn()); talkBtn.addEventListener("click", () => setTalk(!talkOn())); }
function showTalk() {
  if (!boxLine) return;
  const s = talk.line.slice(0, talk.shown);
  if (boxLine.textContent !== s) boxLine.textContent = s;
  boxArrow.hidden = talk.shown < talk.line.length;
}

/* ---------- Battle-style name tag over the Pokémon under the pointer ---------- */
const STATS = {
  wooper: ["WOOPER", 8], quag: ["QUAGSIRE", 24], lapras: ["LAPRAS", 22],
  swablu: ["SWABLU", 12], gull: ["WINGULL", 14], altaria: ["ALTARIA", 35],
  articuno: ["ARTICUNO", 50], lugia: ["LUGIA", 70], suicune: ["SUICUNE", 40],
};
// Now and then one of them is shiny for the whole visit (about 1 visit in 8; ?shiny or
// ?shiny=quag in the address shows one on purpose)
const SPRITES = { wooper: WOOPER, quag: QUAGSIRE, lapras: LAPRAS, swablu: SWABLU, gull: WINGULL, altaria: ALTARIA };
let SHINY = (() => {
  const keys = Object.keys(SPRITES), asked = new URLSearchParams(location.search).get("shiny");
  if (asked != null) return keys.includes(asked) ? asked : keys[Math.floor(Math.random() * keys.length)];
  return Math.random() < 1 / 8 ? keys[Math.floor(Math.random() * keys.length)] : null;
})();
// A secret: typing up up down down left right left right B A turns everyone shiny for the
// rest of the visit (legendaries too, and the Pokémon under the water on Projects); typing
// it again puts them back. It's only kept for this visit (sessionStorage), never saved
const CODE = ["arrowup", "arrowup", "arrowdown", "arrowdown", "arrowleft", "arrowright", "arrowleft", "arrowright", "b", "a"];
let typed = [], allShiny = false;
const isShiny = (key) => allShiny || key === SHINY;
const keepShiny = (on) => { try { on ? sessionStorage.setItem("shiny", "1") : sessionStorage.removeItem("shiny"); } catch { /* storage blocked */ } };
function shinyAll(quiet = false) {
  if (allShiny) {
    allShiny = false;
    keepShiny(false);
    for (const key of Object.keys(SPRITES)) SPRITES[key].shiny = key === SHINY;
    for (const d of [ARTICUNO, LUGIA]) d.shiny = false;
    say("Everyone went back to normal.", true);
    if (SHINY) say(`(The shiny ${STATS[SHINY][0]} was shiny all along.)`);
    return;
  }
  allShiny = true;
  keepShiny(true);
  for (const key of Object.keys(SPRITES)) { makeShiny(SPRITES[key]); SPRITES[key].shiny = true; L[key].glint = 14; }
  for (const d of [ARTICUNO, LUGIA]) if (d.base) { makeShiny(d); d.shiny = true; }
  if (!quiet) say("Whoa! Everyone turned shiny!", true);
}
document.addEventListener("keydown", (e) => {
  typed = typed.concat(e.key.toLowerCase()).slice(-CODE.length);
  if (typed.join() !== CODE.join() || !L) return;
  typed = [];
  shinyAll();
  if (!running) frame();
});
/* ---------- Progress: Pokédex and levels, kept between visits ---------- */
const save = (() => { try { return JSON.parse(localStorage.getItem("pond")) || {}; } catch { return {}; } })();
save.seen = save.seen || {};
save.xp = save.xp || {};
const DEX = ["wooper", "quag", "lapras", "swablu", "gull", "altaria"];
function store() { try { localStorage.setItem("pond", JSON.stringify(save)); } catch { /* storage blocked */ } }
function level(key) { return STATS[key][1] + Math.floor((save.xp[key] || 0) / 3); }

// Registering a first sighting, then giving experience for every poke
function meet(key) {
  const name = STATS[key][0];
  sfx("cry", key === "wooper" && evolved ? "quag" : key);
  if (isShiny(key)) { L[key].glint = 12; sfx("shiny"); }
  if (!save.seen[key]) {
    save.seen[key] = 1;
    const n = DEX.filter((k) => save.seen[k]).length;
    say(`${name}'s data was added to the POKéDEX! (${n} of ${DEX.length} seen)`);
    if (n === DEX.length) say("The POKéDEX for this pond is complete!");
  }
  const before = level(key);
  save.xp[key] = (save.xp[key] || 0) + 1;
  const after = level(key);
  if (after > before) {
    say(`${name} grew to Lv. ${after}!`);
    setTimeout(() => sfx("level"), 400);
    if (key === "wooper" && after % 5 === 0 && !evolved) startEvolving(Math.random() < 1 / 20);
  }
  store();
}

// It only goes all the way about 1 time in 20 (?evolve in the address makes sure it does)
function startEvolving(lucky) {
  say("What? WOOPER is evolving!");
  sfx("evolving");
  L.wooper.evolvePending = true;
  L.wooper.lucky = lucky;
  if (lucky && !EVOLVED.base) loadCast([EVOLVED]);
}
// WOOPER evolving for real: a white flash, then a QUAGSIRE stands where it was
function evolve(w) {
  say("Congratulations! Your WOOPER evolved into QUAGSIRE!", true);
  sfx("evolved");
  evolved = true;
  w.s *= WOOPER.w / EVOLVED.w; // (as wide as it was, and taller)
  SPRITES.wooper = EVOLVED;
  STATS.wooper = ["QUAGSIRE", STATS.wooper[1]];
  if (isShiny("wooper")) { makeShiny(EVOLVED); EVOLVED.shiny = true; }
  Object.assign(w, { flash: 14, happy: 40, fiveIn: 70, lucky: false });
  if (w.box) for (let i = 0; i < 12; i++) sparkle(w.box[0] + Math.random() * w.box[2], w.box[1] + Math.random() * w.box[3]);
}

function updateTag() {
  if (!tagEl) return;
  let found = null, box = null;
  if (pointer.active && pointer.fine && !grip) {
    if (legend.on && hit(legend.box, pointer)) { found = legend.on.who; box = legend.box; }
    else for (const key of ["swablu", "gull", "altaria", "wooper", "lapras", "quag"]) {
      if (hit(L[key].box, pointer)) { found = key; box = L[key].box; break; }
    }
  }
  if (!found) { tagEl.hidden = true; return; }
  const name = STATS[found][0] + (isShiny(found) ? " ★" : "");
  if (tagName.textContent !== name) tagName.textContent = name;
  const lvText = "Lv." + level(found);
  if (tagLv.textContent !== lvText) tagLv.textContent = lvText;
  tagBar.style.width = "100%";
  tagBar.removeAttribute("data-low");
  const tw = tagEl.offsetWidth || 184;
  tagEl.style.left = Math.max(8, Math.min(W - tw - 8, box[0] + box[2] / 2 - tw / 2)) + "px";
  tagEl.style.top = Math.max(8, box[1] - 58) + "px";
  tagEl.hidden = false;
}

/* ---------- Overlays: fishing line, speech ---------- */
function drawOverlays() {
  // Bubbles rising where Quagsire went under
  const q = L.quag;
  if (q.dive > 16 && q.dive < 70) {
    const mid = Math.round((q.x + (QUAGSIRE.w * q.s) / 2) / cw);
    for (let k = 0; k < 3; k++) {
      const age = (q.dive + k * 7) % 21;
      if (age < 9) put(mid + ((k * 5) % 7) - 3 + (age % 3 === 0 ? 1 : 0), L.waterRow + 3 - Math.floor(age / 3), age < 3 ? "." : age < 6 ? "o" : "O", INK.foam);
    }
  }

  // WOOPER's berry
  const ba = berryAt();
  if (ba) {
    const bx = Math.round(ba[0] / cw), by = Math.round(ba[1] / ch);
    text(bx - 1, by, "(@)", INK.pink); put(bx, by - 1, "'", INK.leaf);
  }

  // Dust and droplets
  L.bits = L.bits.filter((b) => b.age < b.life);
  for (const b of L.bits) {
    b.age++; b.x += b.vx; b.y += b.vy; b.vy += b.g;
    if (b.y < L.waterY + ch) put(Math.round(b.x / cw), Math.round(b.y / ch), b.chars[Math.min(b.chars.length - 1, Math.floor((b.age / b.life) * b.chars.length))], b.ink);
  }

  drawBobber();
  drawSonar();

  // Shiny stars
  L.shines = L.shines.filter((s) => s.age < SHINE.length * 2);
  for (const s of L.shines) shineAt(put, Math.round(s.x / cw), Math.round(s.y / ch), Math.floor(s.age++ / 2), INK.white, INK.gold);

  // Emote bubbles over heads, the way overworld Pokémon react
  const zz = ["z  ", "zZ ", "zZz"][Math.floor(tick / 8) % 3];
  const marks = [
    [L.wooper, L.wooper.sleep ? zz : null, 0.5, 0],
    [q, null, 0.5, 0],
    [L.lapras, L.lapras.sing > 0 ? "♪ ♪" : null, 0.5, 0],
    [L.swablu, null, 0.45, 0.12],
    [L.gull, null, 0.4, 0.25],
    [L.altaria, L.altaria.sing > 0 ? "♪" : null, 0.4, 0.05],
  ];
  for (const [o, held, fx, fy] of marks) {
    const e = o.emote;
    if (e && e.t > 0) { bubble(o.box, e.mark, fx, fy, e.age++); e.t--; }
    else if (held) bubble(o.box, held, fx, fy, 9);
  }
}

// A speech-bubble emote; it pops in over two frames
function bubble(box, mark, fx, fy, age) {
  if (!box) return;
  const n = mark.length;
  const cx = Math.round((box[0] + box[2] * fx) / cw);
  const top = Math.max(0, Math.round((box[1] + box[3] * fy) / ch) - 4);
  const x0 = cx - Math.floor((n + 4) / 2);
  if (age < 1) { text(x0 + 2, top + 1, mark, INK.text); return; }
  const a = Math.floor((n + 2) / 2);
  row(x0, top, "." + "-".repeat(n + 2) + ".");
  row(x0, top + 1, "| " + mark + " |");
  row(x0, top + 2, "'" + "-".repeat(a) + "v" + "-".repeat(n + 1 - a) + "'");
}
// Writing a row including its spaces, so the bubble's inside stays clear
function row(x, y, s) {
  for (let i = 0; i < s.length; i++) {
    const xx = x + i;
    if (xx < 0 || y < 0 || xx >= cols || y >= rows) continue;
    const j = y * cols + xx;
    chars[j] = s.charCodeAt(i);
    inks[j] = INK.text;
  }
}

/* ---------- Frame ---------- */
// One tick: the scenery, where everyone is, and what's drawn over them
function update() {
  chars.fill(32);
  stepWeather();
  drawSky();
  drawShore();
  drawClouds();
  drawFlies();
  drawWater();
  drawGlade();
  drawPads();
  drawBank();
  drawReeds();
  drawRipples();
  drawSurf();
  drawRain();
  drawFog();
  drawBolt();
  drawSeason();
  drawPrints();
  drawLegendSky();
  baseChars.set(chars); baseInks.set(inks); baseRgb.set(rgb);
  drawnBefore = drawn; drawn = [];
  paintActors();
  // Grass, speech bubbles, droplets: written to their own layer, laid over the Pokémon
  const c = chars, k = inks;
  chars = overChars; inks = overInks;
  overChars.fill(0);
  drawTallGrass();
  drawOverlays();
  chars = c; inks = k;
  stepTalk();
  updateTag();
}

// One frame, a of the way from last tick to this one
function compose(a) {
  chars.set(baseChars); inks.set(baseInks); rgb.set(baseRgb);
  pg.setTransform(1, 0, 0, 1, 0, 0);
  pg.clearRect(0, 0, paintBig.width, paintBig.height);
  pg.setTransform(SX / cw, 0, 0, SY / ch, 0, 0);
  const before = new Map(drawnBefore.map((d) => [d.def, d]));
  const now = drawn.map((c) => between(before.get(c.def), c, a));
  if (grip && L[grip.key].carry) {
    const d = now.find((d) => d.def === SPRITES[grip.key]);
    if (d) {
      d.x = pointer.x - grip.ox; d.y = pointer.y - grip.oy;
      const wet = wetAt(d.x, d.y, d.def, d.s);
      d.opt = { ...d.opt, wet: wet != null && wet < d.def.h ? wet : undefined };
    }
  }
  for (const d of now) paintActor(d.def, d.x, d.y, d.s, d.st, d.opt);
  sampleActors(now);
  reflect(tick + a);
  if (fogOn) for (let i = 0; i < fogChars.length; i++) if (fogChars[i] && chars[i] === 32) { chars[i] = fogChars[i]; inks[i] = INK.line; }
  for (let i = 0; i < overChars.length; i++) if (overChars[i]) { chars[i] = overChars[i]; inks[i] = overInks[i]; }
  drawMailArt();
}
function frame() { update(); compose(1); render(); }

// Everyone above the water shows in it, faint, upside down and broken up by the waves. Near
// the surface it's a true mirror; further down, more and more of the sky above is squeezed
// in, so the birds overhead show up deep in the pond
const FLIP = { "/": "\\", "\\": "/", "'": ",", ",": "'", ".": "'", "`": ",", "^": "v", "v": "^", "_": "¯", "¯": "_" };
function reflect(t) {
  const top = L.waterRow, depth = rows - top;
  if (depth < 3 || top < 3) return;
  const squeeze = Math.max(0, top / depth - 1);
  for (let k = 1; k < depth; k++) {
    const y = top + k, f = k / depth, src = top - Math.round(k * (1 + squeeze * f * f));
    if (src < 0) break;
    const fade = 0.42 + 0.4 * f, wob = Math.round(Math.sin(k * 0.8 + t * 0.3) * (0.6 + f * 1.6));
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x, sx = x + wob;
      if (sx < 0 || sx >= cols || !isWater(x, y) || chars[i] !== baseChars[i] || inks[i] !== baseInks[i]) continue;
      const j = src * cols + sx, c = chars[j];
      if (c === 32 || (c === baseChars[j] && inks[j] === baseInks[j])) continue; // (only the Pokémon)
      if (Math.sin(x * 0.45 + k * 1.9 + t * 0.25) > 0.5 - f * 0.45 || rippled(x, y)) continue;
      const g = FLIP[String.fromCharCode(c)];
      chars[i] = g ? g.charCodeAt(0) : c;
      rgb[i] = blend(unpack(inks[j] === DIRECT ? rgb[j] : paletteNum[inks[j]]), tone.water, fade);
      inks[i] = DIRECT;
    }
  }
}

function styleFor(i) {
  if (inks[i] !== DIRECT) return palette[inks[i]];
  const key = rgb[i];
  let s = styleCache.get(key);
  if (!s) { s = "#" + key.toString(16).padStart(6, "0"); styleCache.set(key, s); }
  return s;
}

// Painting runs of same-colored characters
function render() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  if (bolt.t >= 3) { ctx.fillStyle = light ? "rgba(255, 255, 255, 0.35)" : "rgba(200, 220, 255, 0.07)"; ctx.fillRect(0, 0, W, H); }
  let current = "";
  for (let y = 0; y < rows; y++) {
    const base = y * cols;
    let x = 0;
    while (x < cols) {
      const i = base + x;
      if (chars[i] === 32) { x++; continue; }
      const style = styleFor(i);
      let s = "", end = x;
      while (end < cols) {
        const j = base + end;
        if (chars[j] === 32) {
          if (end + 1 >= cols || chars[j + 1] === 32 || styleFor(j + 1) !== style) break;
        } else if (styleFor(j) !== style) break;
        s += String.fromCharCode(chars[j]);
        end++;
      }
      if (style !== current) { ctx.fillStyle = style; current = style; }
      ctx.fillText(s, x * cw, y * ch);
      x = end;
    }
  }
}

function loop(now) {
  rafId = requestAnimationFrame(loop);
  acc += now - last;
  last = now;
  if (acc > 500) acc = TICK_MS;
  let stepped = false;
  while (acc >= TICK_MS) { tick++; acc -= TICK_MS; stepped = true; }
  if (stepped) update();
  const sub = Math.min(SUB - 1, Math.floor((acc / TICK_MS) * SUB));
  if (stepped || sub !== lastSub) {
    lastSub = sub;
    const t0 = performance.now();
    compose(sub / SUB); render();
    frameMs += (performance.now() - t0 - frameMs) * 0.05;
    SUB = frameMs > 14 ? 1 : frameMs > 8 ? 2 : 3;
  }
}
let lastSub = -1;

/* ---------- Controls ---------- */
function setRunning(on) {
  running = on;
  pauseBtn.setAttribute("aria-pressed", String(!on));
  pauseBtn.setAttribute("aria-label", on ? "Pause animation" : "Play animation");
  pauseBtn.dataset.state = on ? "playing" : "paused";
  cancelAnimationFrame(rafId);
  if (on && !document.hidden) { last = performance.now(); rafId = requestAnimationFrame(loop); }
}

function local(e) {
  const rect = canvas.getBoundingClientRect();
  return { x: e.clientX - rect.left, y: e.clientY - rect.top };
}

function hit(box, p) {
  return box && p.x >= box[0] && p.x <= box[0] + box[2] && p.y >= box[1] && p.y <= box[1] + box[3];
}

// Commands from the pond terminal (js/term.js); the answer goes back in e.detail.reply
const NICK = { wooper: "wooper", quagsire: "quag", quag: "quag", lapras: "lapras", swablu: "swablu", wingull: "gull", gull: "gull", altaria: "altaria" };
document.addEventListener("pond:cmd", (e) => {
  const d = e.detail;
  if (!L) return;
  if (d.cmd === "dex") {
    const seen = DEX.filter((k) => save.seen[k]).length;
    d.reply = [`POKéDEX: ${seen} of ${DEX.length} seen`].concat(DEX.map((k) => save.seen[k] ? `  ${STATS[k][0].padEnd(9)} Lv. ${level(k)}` : "  ???"));
  } else if (d.cmd === "poke") {
    const key = NICK[d.arg], o = key && L[key];
    if (!key) { d.reply = "usage: poke <wooper|quagsire|lapras|swablu|wingull|altaria>"; return; }
    if (!o.box || (key === "lapras" && !L.showLapras)) { d.reply = `${STATS[key][0]} isn't around right now.`; return; }
    const r = canvas.getBoundingClientRect();
    poke({ clientX: r.left + o.box[0] + o.box[2] / 2, clientY: r.top + o.box[1] + o.box[3] / 2 });
    d.reply = `you poked ${STATS[key][0]}.`;
  } else if (d.cmd === "summon") {
    const who = LEGENDS[d.arg] ? d.arg : undefined;
    if (d.arg && !who) { d.reply = "summon: only lugia, articuno or suicune answer"; return; }
    if (legend.on || legend.coming) { d.reply = "summon: one is already here. Look up!"; return; }
    if (!running) { d.reply = "summon: the pond is paused"; return; }
    if (document.documentElement.dataset.pelipper === "flying") { d.reply = "summon: PELIPPER is flying over with mail. Try again in a moment"; return; }
    callLegend(who);
    d.reply = "something is coming...";
  } else if (d.cmd === "shiny") {
    shinyAll();
    d.reply = allShiny ? "everyone is shiny now. (shiny again puts them back)" : "everyone is back to normal.";
  } else if (d.cmd === "rain") {
    if (rain.on) { d.reply = `it's already ${rain.snow ? "snowing" : "raining"}.`; return; }
    // (at freezing or below in Ann Arbor, it comes down as snow)
    startRain(rnd(400, 600), false, real ? real.temp <= 32 : season === "winter");
    d.reply = rain.snow ? "it started to snow." : "it started to rain.";
  } else if (d.cmd === "arrival") {
    if (reduceMotion.matches) { d.reply = "arrival: reduced motion is on, so everyone's already here."; return; }
    if (!running) { d.reply = "arrival: the pond is paused"; return; }
    if (grip || L.wooper.evolve || L.wooper.evolvePending) { d.reply = "arrival: WOOPER is busy right now"; return; }
    startEntry();
    d.reply = "here comes WOOPER...";
  } else if (d.cmd === "ping") {
    const a = aim();
    ping(a.x, a.y);
    if (!running) frame();
    const r = sonar.still;
    d.reply = r ? (r.hit ? "ping: it reached CHINCHOU." : "ping: only the rock answered.") : "ping sent. Listen...";
  } else if (d.cmd === "time") {
    const sun = !new URLSearchParams(location.search).has("time") && sunTimes(real);
    d.reply = [`${phase} at the pond, ${season} ` + (sun
      ? `(in Ann Arbor the sun rises at ${sun.rise} and sets at ${sun.set})`
      : `(by your clock: ${new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })})`),
    `moon: ${sky.moon.name}, ${Math.round(sky.moon.lit * 100)}% lit, ${sky.moon.alt > 0 ? "up" : "below the horizon"}` +
      (sky.kp != null ? ` · Kp ${sky.kp.toFixed(1)}${auroraStrength(sky.kp) ? ", northern lights possible" : ""}` : "")];
  }
});

// Poking a Pokémon makes it react; poking open water casts a line (see Fishing)
function poke(e) {
  const p = local(e);
  // (when something's biting, a click anywhere reels it in)
  if (fish && fish.state === "bite") { hook(); if (!running) frame(); return; }
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  if (legend.on && hit(legend.box, p)) {
    if (legend.on.who === "suicune" && !dexBusy) { dexBusy = true; dexEntry(245).then((t) => { dexBusy = false; say("SUICUNE: " + t, true); }); }
    else say(legend.on.who === "lugia" ? "LUGIA let out a mighty cry!" : "ARTICUNO is too high up to reach.", true);
  }
  else if (hit(L.wooper.box, p)) {
    if (L.wooper.evolve) return;
    if (L.wooper.sleep) { L.wooper.sleep = false; say("WOOPER woke up!", true); }
    L.wooper.hop = 1; L.wooper.happy = 26; L.wooper.idle = 0;
    emote(L.wooper, "♪", 24);
    say(pick(["WOOPER is happy!", "WOOPER used WATER GUN! It was a very small splash.", "WOOPER looks pleased with itself."]), true);
    meet("wooper");
  }
  else if (hit(L.altaria.box, p)) {
    const al = L.altaria;
    if (!al.trick || al.trick.name !== "loop") { startTrick(al, "loop", 36, 70 * L.k); al.sing = 0; }
    say("ALTARIA used DRAGON DANCE!", true); meet("altaria");
  }
  else if (hit(L.gull.box, p)) {
    L.gull.flee = 40; L.gull.flap = 30; L.gull.skim = 0;
    say("The wild WINGULL flew away!", true); meet("gull");
  }
  else if (hit(L.swablu.box, p)) {
    emote(L.swablu, "♪", 26); L.swablu.vy -= 4 * L.k;
    say(pick(["SWABLU sang a little song.", "SWABLU wants to perch on your head."]), true); meet("swablu");
  }
  else if (L.showLapras && hit(L.lapras.box, p)) {
    L.lapras.sing = 60; L.lapras.byV = 3 * L.k; L.lapras.spout = 0;
    say("LAPRAS used SING!", true);
    const w = L.wooper;
    if (!w.sleep && !w.evolve && !w.evolvePending) { w.sleep = true; w.sleepT = rnd(300, 520); w.target = null; w.act = null; say("WOOPER fell asleep!"); }
    meet("lapras");
  }
  else if (hit(L.quag.box, p)) {
    L.quag.happy = 30; L.quag.byV = 3.5 * L.k; emote(L.quag, "♪", 26);
    if (L.quag.dive == null) quagAct(L.quag, Math.random() < 0.65 ? "wave" : "twirl", 36);
    say(pick(["QUAGSIRE waved back!", "QUAGSIRE is smiling. It isn't sure why."]), true); meet("quag");
  }
  else if (p.y >= L.waterY) {
    if (!fish && p.x >= shallows()) { ping(p.x, p.y); sonar.aim = { x: p.x, y: p.y }; placeAim(); }
    else {
      L.ripples.push({ x: Math.round(p.x / cw), y: Math.round(p.y / ch), age: 0 });
      if (fish && fish.state === "wait") hook();
      else if (!fish && p.x > L.bankEnd * cw) cast(p.x);
    }
  }
  if (!running) frame();
}

// Pressing on a Pokémon: a click pokes it, a drag picks it up (see Picking them up)
canvas.addEventListener("pointerdown", (e) => {
  if (L && L.entry) settleEntry();
  const p = local(e);
  const key = running && L && !(fish && fish.state === "bite") ? whoAt(p) : null;
  if (!key) { poke(e); return; }
  press = { key, e, x: p.x, y: p.y };
  Object.assign(pointer, p, { active: true });
  try { canvas.setPointerCapture(e.pointerId); } catch { /* already gone */ }
});
canvas.addEventListener("pointermove", (e) => {
  const p = local(e);
  Object.assign(pointer, p, { active: true, fine: e.pointerType === "mouse" });
  if (press && !grip && Math.hypot(p.x - press.x, p.y - press.y) > 6 && L[press.key].box) pickUp(press.key, press);
  if (grip) {
    // How fast it's being moved, per tick, for a throw
    const now = performance.now(), dt = Math.max(1, now - grip.pt);
    grip.vx += (((p.x - grip.px) / dt) * TICK_MS - grip.vx) * 0.5;
    grip.vy += (((p.y - grip.py) / dt) * TICK_MS - grip.vy) * 0.5;
    Object.assign(grip, { px: p.x, py: p.y, pt: now });
  } else if (L && running) canvas.style.cursor = whoAt(p) ? "grab" : !fish && p.y >= L.waterY && p.x >= shallows() ? "crosshair" : "";
  if (!running) updateTag();
});
function release() { if (grip) letGo(); press = null; }
canvas.addEventListener("pointerup", () => { if (press && !grip) poke(press.e); release(); });
canvas.addEventListener("pointercancel", release);
canvas.addEventListener("lostpointercapture", release);
canvas.addEventListener("pointerleave", () => { pointer.active = false; updateTag(); });
// (a touch that starts on a Pokémon carries it instead of scrolling the page)
canvas.addEventListener("touchstart", (e) => { if (running && L && whoAt(local(e.touches[0]))) e.preventDefault(); }, { passive: false });
// Heading to the daycare: WOOPER jumps in first (see js/tide.js)
document.addEventListener("dive", () => {
  if (L && L.entry) settleEntry();
  const w = L && L.wooper;
  if (!w || w.evolve) return;
  w.sleep = false; w.hop = 1; emote(w, "!", 16);
  if (w.box) splash(Math.min(W - 10, w.box[0] + w.box[2] * 0.8), 8);
  say("WOOPER dove in! Off to the daycare...", true);
});
function aim() {
  if (!sonar.aim) { const b = deepBox(); sonar.aim = { x: (b.x0 + W) / 2, y: Math.min(H - 8, (L.waterY + L.floor) / 2) }; }
  return sonar.aim;
}
function placeAim() {
  if (!sonarBtn || !L) return;
  const a = aim();
  sonarBtn.style.left = a.x + "px"; sonarBtn.style.top = a.y + "px";
}
if (sonarBtn) {
  sonarBtn.addEventListener("focus", () => { placeAim(); if (!running) frame(); });
  sonarBtn.addEventListener("blur", () => { if (!running) frame(); });
  sonarBtn.addEventListener("keydown", (e) => {
    const step = e.shiftKey ? 4 : 1, d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!d || !L) return;
    e.preventDefault();
    const a = aim(), b = deepBox();
    a.x = Math.max(b.x0, Math.min(W - 6, a.x + d[0] * 4 * cw * step));
    a.y = Math.max(L.waterY + ch, Math.min(Math.min(H, L.floor) - 6, a.y + d[1] * ch * step));
    placeAim();
    if (!running) frame();
  });
  sonarBtn.addEventListener("click", () => {
    if (!L) return;
    if (L.entry) settleEntry();
    const a = aim();
    ping(a.x, a.y);
    if (!running) frame();
  });
}
pauseBtn.addEventListener("click", () => setRunning(!running));
document.addEventListener("visibilitychange", () => { if (document.hidden) cancelAnimationFrame(rafId); else if (running) setRunning(true); });
window.addEventListener("resize", () => { resize(); sonar.aim = null; placeAim(); frame(); });
document.addEventListener("themechange", () => { if (!L) return; readPalette(); frame(); });

// Starting once the mono font is ready, so the grid lines up
Promise.all([document.fonts.load(`10px "JetBrains Mono"`).catch(() => {}), loadCast()]).then(() => {
  readPalette();
  resize();
  if (SHINY === "lapras" && !L.showLapras) SHINY = "quag"; // (Lapras stays home on phones)
  if (SHINY) { makeShiny(SPRITES[SHINY]); SPRITES[SHINY].shiny = true; }
  tick = 1;
  setRunning(!reduceMotion.matches);
  say(SHINY === "wooper" ? "A wild WOOPER appeared! It's shiny!" : "A wild WOOPER appeared!", true);
  if (SHINY && SHINY !== "wooper") say(`Huh? A shiny ${STATS[SHINY][0]} is here!`);
  // (still shiny from the secret code earlier this visit)
  let still = false;
  try { still = !!sessionStorage.getItem("shiny"); } catch { /* storage blocked */ }
  if (still) { shinyAll(true); say("Everyone's still shiny."); }
  L.encounter = 600;
  lookUp();
  placeAim();
  (CHINCHOU.base ? Promise.resolve() : loadCast([CHINCHOU])).then(() => { chinReady = true; });
  // (?together=five or ?together=berry in the address starts one of those right away)
  const asked = new URLSearchParams(location.search).get("together");
  if (asked === "five") L.together = { name: "five", t: 0, go: -1 };
  if (asked === "berry") startBerry();
  const lg = new URLSearchParams(location.search).get("legend");
  if (lg != null) callLegend(LEGENDS[lg] ? lg : undefined);
  mailState("ready");
  if (new URLSearchParams(location.search).has("evolve")) startEvolving(true);
  let arrived = false;
  try { arrived = !!sessionStorage.getItem("arrived"); } catch { /* storage blocked */ }
  if (!arrived && running && !asked && lg == null && !new URLSearchParams(location.search).has("evolve")) startEntry();
  if (new URLSearchParams(location.search).has("rain")) { rain.wait = 0; rain.amt = 1; startRain(rnd(400, 600)); }
  else annArbor().then(setReal);
  frame();
});
