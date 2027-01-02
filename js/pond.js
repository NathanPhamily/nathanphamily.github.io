import { pondPaint } from "./pond-paint.js?v=2";
import { registerPondTargets } from "./pond-help.js?v=2";
import { ridePose, plan, kick, rideSheet } from "./rodeo.js?v=1260";
import { director, stagePair, due, reserve } from "./encounters.js";
import { createGrid } from "./ascii.js?v=paint";
import { lakeStep } from "./lake-events.js";
import { DIRECT } from "./shade.js";
import { glGrid } from "./glyphs.js?v=paint";
import { SHINE, shineAt } from "./ascii.js?v=paint";
import { annArbor, sunTimes, fakeNow, townTime, weatherMood, weatherWords, reportedSnowInches, fixedSnowDepth } from "./weather.js";
import { town, prank } from "./town.js";
import { austinPond } from "./austin-pond.js";
import { createShow } from "./fireworks.js";
import { buildRoute, routeKey, shoreX, fogFade, bladeTall, MATS } from "./route.js";
import { burton } from "./burton.js";
import { spireAt } from "./austin-route.js";
import { huron } from "./river.js";
import { sunAt, timeOfDay, moonAt, moonCells, moonLight, sunCells, aurora, spaceWeather, auroraStrength, lightOf } from "./sky.js";
import { sfx } from "./sound.js";
import { dexEntry } from "./dex.js";
import { createTag, hurt } from "./tag.js";
import { airNow } from "./air.js";
import { seasonNow, bindSeasonControl, markSeason } from "./season.js";
import { createLegends, VISITS } from "./legends.js";
import { megaPaint, megaPose, megaTrail, hint, LIGHT, MEGA, WANE, REACH } from "./mega.js";
import { createGreet } from "./greet.js?v=1261";
import { MEGA_ALTARIA, TAUROS, WOOPER, QUAGSIRE, EVOLVED, LAPRAS, SWABLU, WINGULL, ALTARIA, ARTICUNO, LUGIA, SUICUNE, PELIPPER, MAGIKARP, REMORAID, FEEBAS, CHINCHOU, stroke, loadCast, makeShiny, roll, luck } from "./cast.js";

let canvas = document.querySelector("[data-pond]");
const LABEL = canvas.getAttribute("aria-label");
const hero = canvas.parentElement;
const grid = glGrid(canvas);
// (a canvas WebGL took but couldn't set up won't draw in 2D, so a fresh one takes its place)
if (!grid && !canvas.getContext("2d")) { const fresh = canvas.cloneNode(true); canvas.replaceWith(fresh); canvas = fresh; }
const ctx = grid ? null : canvas.getContext("2d");
// The route's colour wash, a pixel a cell behind the characters (Ann Arbor time only, see js/route.js)
const wash = document.querySelector(".pond-wash"), washG = wash && wash.getContext("2d");
const measure = document.createElement("canvas").getContext("2d");
const FONT = `"JetBrains Mono", ui-monospace, monospace`;
const pauseBtn = document.querySelector("[data-pause]");
const boxLine = document.querySelector("[data-textbox-line]");
const boxArrow = document.querySelector("[data-textbox-arrow]");
const tagEl = document.querySelector("[data-tag]");
const tag = tagEl && createTag(tagEl);
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const TICK_MS = 1000 / 12;
// The scene thinks 12 times a second, and the frames in between slide everyone smoothly from
// where they were to where they are now: on an even beat, every 60 Hz refresh while a frame is
// quick to draw and fewer as it takes longer (frameMs), so there's always time left for the page:
// a slow device draws once a tick
let frameMs = 0, lastPaint = 0;
const beat60 = () => Math.min(TICK_MS, Math.max(13, frameMs * 1.8));
const INKS = ["text", "water", "foam", "mud", "grass", "reed", "cattail", "firefly", "line", "red", "leaf", "white", "feature", "pink", "orange", "gold"];
const INK = Object.fromEntries(INKS.map((n, i) => [n, i]));

// The Pokémon have a finer sheet of their own, under the scenery's characters
const under = document.createElement("canvas");
under.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
under.setAttribute("aria-hidden", "true");
canvas.before(under);
const people = createGrid(under, ["line"], { gl: true, fine: true, flat: true, fontSize: (w) => (w < 520 ? 4 : w < 900 ? 4.4 : w < 1600 ? 4.8 : 5.6), scene: () => (document.documentElement.dataset.time ? phase : light ? "day" : "night") }), pg = people.brush;
let behind; // (the cells someone is in front of)
// (where the graphics card colours the Pokémon, the scenery's characters are a picture laid under them)
const backdrop = people.card && grid ? glGrid(document.createElement("canvas")) : null;
if (backdrop) people.scenery(backdrop.canvas);

let W, H, cols, rows, cw, ch, fontSize, dpr;
let chars, inks, rgb, palette = [], paletteNum = [], light = false;
let baseChars, baseInks, baseRgb, overChars, overInks, overRgb; // the scenery, and what's drawn over the Pokémon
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
  // (the water in the time of day's tint, see css/style.css)
  palette = INKS.map((n) => css.getPropertyValue("--ink-" + (n === "water" || n === "foam" ? "sky-" + n : n)).trim() || "#ccc");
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
  measure.font = `${fontSize}px ${FONT}`;
  cw = measure.measureText("M").width;
  ch = Math.round(fontSize * 1.2);
  if (grid) grid.resize(FONT, fontSize, cw, ch, dpr);
  if (backdrop) { backdrop.canvas.width = canvas.width; backdrop.canvas.height = canvas.height; backdrop.resize(FONT, fontSize, cw, ch, dpr); }
  else if (ctx) { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.font = measure.font; ctx.textBaseline = "top"; }
  cols = Math.ceil(W / cw);
  rows = Math.ceil(H / ch);
  chars = new Uint16Array(cols * rows);
  inks = new Uint8Array(cols * rows);
  rgb = new Uint32Array(cols * rows);
  baseChars = new Uint16Array(cols * rows); baseInks = new Uint8Array(cols * rows); baseRgb = new Uint32Array(cols * rows);
  overChars = new Uint16Array(cols * rows); overInks = new Uint8Array(cols * rows); overRgb = new Uint32Array(cols * rows); fogChars = new Uint16Array(cols * rows);
  drawn = []; drawnBefore = [];
  behind = new Uint8Array(cols * rows);
  people.resize(rect); people.readPalette();
  grip = null; press = null; canvas.style.cursor = "";
  buildLayout();
  stage.resize(plateEnd(), L.waterY);
  // Too short for the waterline to clear both the intro and the text box: the hero grows
  if (L.short > 1 && grown < 3) { hero.style.minHeight = Math.ceil(H + L.short) + "px"; resize(grown + 1); }
}

// Everybody's own stretch of open sky, [left, top, right], clear of the words, the links and Burton Tower:
// SWABLU next to the words, ALTARIA between it and the tower (or over the tower, with no room for that), and
// WINGULL going by over the top of them all
function lanes(narrow, k, waterRow, words, wordsEnd, flyTop) {
  const nav = document.querySelector(".nav"), T = town().id === "tx" ? spireAt(narrow, cols, waterRow * 2) : burton(narrow, cols, waterRow * 2), gap = 14 * k, x0 = (T.cx - T.hw * 1.2) * cw - gap, x1 = (T.cx + T.hw * 1.2) * cw + gap;
  const links = nav ? nav.getBoundingClientRect().bottom - canvas.getBoundingClientRect().top : 60, top = narrow ? flyTop - 14 * k : Math.max(60, links + 8), under = top + (narrow ? 34 : 104) * k;
  const roof = (T.b - T.tall) * ch / 2 - gap, a = narrow ? 8 : Math.max(words + gap, W * 0.36);
  if (!narrow) { const wide = x0 - a > (ALTARIA.w * 0.42 + SWABLU.w * 0.3) * k * 1.7, mid = a + ((wide ? x0 : W) - a) * 0.4; return { gull: [words + gap, top, W], swablu: [a, under, mid, Infinity], altaria: wide ? [mid, under, x0, Infinity] : [mid, under, W - 10, roof], tower: [x0, roof, x1] }; }
  return { gull: [0, top, W], swablu: [a, under, x0, Infinity], altaria: [x1, under, W - 10, Infinity], tower: [x0, roof, x1] };
}

/* ---------- Scene layout (actor positions in CSS pixels) ---------- */
// How big Wooper is: as big as the body fits under the intro. The Austin hat rides above that, so Bevo stays the same size as the others
const woopFit = (k, narrow, waterY, introBottom) => Math.max(0.28 * k, Math.min((narrow ? 0.32 : 0.5) * k, (waterY - introBottom - 14) / WOOPER.h));
function buildLayout() {
  const narrow = W < 760;
  const k = narrow ? W / 420 : Math.min(1.3, Math.max(0.72, Math.min(W / 1440, H / 900)));
  // Keeping Wooper's head clear of the intro text: lower the waterline, then shrink Wooper if needed
  const intro = document.querySelector(".intro");
  const introBottom = intro ? Math.max(0, intro.getBoundingClientRect().bottom - canvas.getBoundingClientRect().top) : 0;
  const introTop = intro ? Math.max(0, intro.getBoundingClientRect().top - canvas.getBoundingClientRect().top) : 0;
  const ir = intro && intro.getBoundingClientRect(), cr = canvas.getBoundingClientRect();
  // On a phone the birds keep below the words (they may rise 20 above this)
  const flyTop = Math.max(H * 0.42, introBottom + 24 * k);
  const introBox = ir ? [(ir.left - cr.left) / cw - 2, introTop / ch - 1, (ir.right - cr.left) / cw + 2, introBottom / ch + 1] : [0, 0, -1, -1];
  const wantS = (narrow ? 0.32 : 0.5) * k;
  const baseY = rows * ch * (narrow ? 0.8 : 0.74);
  // ...and keeping it above the text box, so nothing at the water's edge is hidden behind it
  const box = document.querySelector("[data-textbox]");
  const roof = box ? box.getBoundingClientRect().top - cr.top - 22 * k : H;
  const lowest = introBottom + 14 + WOOPER.h * Math.min(wantS, 0.42 * k);
  const wantY = Math.max(lowest, Math.min(roof, H * (narrow ? 0.86 : 0.84), Math.max(baseY, introBottom + 14 + WOOPER.h * wantS * 0.85)));
  // (the Huron River running high or low lifts or drops the whole pond a row, if there's room)
  const base = Math.round(wantY / ch);
  let lift = { high: -1, low: 1 }[river && river.state] || 0;
  // (as high as Wooper still fits under the intro at its smallest, see woopS; never below the text box)
  if ((base + lift) * ch < introBottom + 14 + WOOPER.h * 0.28 * k || (base + lift) * ch > roof) lift = 0;
  const waterRow = base + lift;
  const waterY = waterRow * ch;
  canvas.setAttribute("data-water-row", waterRow);
  const woopS = woopFit(k, narrow, waterY, introBottom);
  const bankEnd = Math.round(cols * (narrow ? 0.5 : 0.36));
  const rand = mulberry(11);

  // Wooper, Quagsire and Lapras all stand about as tall above the waterline
  const qs = (narrow ? 0.44 : 0.62) * k, qw = QUAGSIRE.w * qs;
  const lps = 0.58 * k, lw = LAPRAS.w * lps;
  // (the River signpost stands on the far bank at the right: nobody swims in under it)
  const signW = W < 520 ? 62 : narrow ? 104 : 126, swimL = bankEnd * cw - 70 * k, swimR = W - signW - 8 * k;
  // Lapras keeps to the middle of the pond, Quagsire to the right
  const qx = narrow ? W - qw - 6 - signW : Math.min(swimR - qw, Math.max(W * 0.74 - qw / 2, swimL + lw + 80 * k));
  // Lanes by depth: Quagsire at the back, Lapras a little nearer
  const below = H - waterY;
  // (in Austin it keeps further out, so TAUROS's hill and whoever's round the foot of it stay in view)
  const lapLine = waterY + Math.max(8 * k, Math.min(16 * k, below - 24 * k)), lapOut = narrow ? 0 : Math.max(0, Math.min(104 * k, below * 0.42));

  const sky = lanes(narrow, k, waterRow, ir ? ir.right - cr.left : 0, introBottom, flyTop), mid = ([a, , b], w) => (a + b - w) / 2;

  L = {
    narrow, k, signW, waterRow, waterY, bankEnd, introTop, short: lowest - roof,
    woopS, // (Wooper's scale before any evolving: the snow is measured on it)
    showLapras: !narrow, // no room for it on a phone
    reeds: [], pads: [],
    introBox, flyTop, lanes: sky,
    stars: Array.from({ length: narrow ? 16 : 46 }, () => ({ x: Math.floor(rand() * cols), y: 1 + Math.floor(rand() * waterRow * 0.62), ph: rand() * 6.28, big: rand() < 0.2 })),
    drops: [],
    flies: Array.from({ length: narrow ? 16 : 36 }, () => ({ x: rand() * cols, y: 3 + rand() * waterRow * 0.85, ph: rand() * 6.28, sp: 0.03 + rand() * 0.05 })),
    wooper: { s: evolved ? (woopS * WOOPER.w) / EVOLVED.w : woopS, face: 1, x: Math.max(10, bankEnd * cw * 0.45), target: null, hop: 0, happy: 0, blink: 0, wait: 30, vx: 0, vy: 0, jy: 0, sq: 0, lean: 0 },
    quag: {
      s: qs, x: qx, x0: qx, y: waterY - QUAGSIRE.wet * qs, blink: 0, happy: 0, look: 0,
      minX: narrow ? qx - 90 * k : town().id === "tx" ? Math.min(qx, W * 0.655) : bankEnd * cw + 10, // (Austin: clear of TAUROS's hill)
      maxX: narrow ? qx : swimR - qw,
    },
    lapras: {
      s: lps, x: swimL + 30 * k, y: lapLine - LAPRAS.wet * lps + (town().id === "tx" ? lapOut : 0), in: lapLine - LAPRAS.wet * lps, out: lapOut,
      minX: swimL, maxX: swimR - lw, face: -1, sing: 0, blink: 0,
    },
    swablu: { s: (narrow ? 0.22 : 0.3) * k, y: sky.swablu[1] + 20 * k, vx: 0, vy: 0, ty: sky.swablu[1] + 20 * k, wander: 60, face: -1 },
    gull: { s: (narrow ? 0.24 : 0.38) * k, x: W * 0.9, y: sky.gull[1] + 10 * k, vx: -2.6 * k, vy: 0, dir: -1, flap: 0, flee: 0 },
    altaria: { s: (narrow ? 0.28 : 0.42) * k, y: sky.altaria[1] + 20 * k, vx: -0.4 * k, vy: 0, ty: sky.altaria[1] + 20 * k, wander: 60, face: -1, sing: 0 },
    ripples: [],
    prints: [],
    bits: [],
    shines: [],
    grass: narrow
      ? [[1, Math.round(bankEnd * 0.32)]]
      : [[Math.round(bankEnd * 0.04), Math.round(bankEnd * 0.2)], [Math.round(bankEnd * 0.55), Math.round(bankEnd * 0.82)]],
    encounter: 0,
  };

  L.swablu.x = L.swablu.tx = mid(sky.swablu, SWABLU.w * L.swablu.s); L.altaria.x = L.altaria.tx = mid(sky.altaria, ALTARIA.w * L.altaria.s);
  L.floor = box ? box.getBoundingClientRect().top - cr.top : H;
  sonar.ring = null;

  // Reeds at the bank edge and the far right, short of the signpost
  const farReed = L.farReed = cols - Math.round((signW + 26) / cw);
  for (const x of [bankEnd - 4, bankEnd - 2, bankEnd + 1, bankEnd + 3, bankEnd + 4, farReed - 2, farReed, farReed + 3]) {
    L.reeds.push({ x, h: 6 + Math.floor(rand() * 8), cat: rand() > 0.35 });
  }
  // Floating lily pads
  for (let i = 0; i < (narrow ? 2 : 6); i++) {
    L.pads.push({ x: bankEnd + 8 + rand() * (cols - bankEnd - 24), y: waterRow + 4 + Math.floor(rand() * (rows - waterRow - 6)), w: 4 + Math.floor(rand() * 5), flower: rand() < 0.4 });
  }
  syncRoute();
}

/* ---------- The route: in Ann Arbor time, a Pokémon route around the pond (js/route.js) ---------- */
// The scene's cells and colour wash, worked out again only when what it's built from changes
// (the layout, the season, the light, or the slow weather: snow on the ground, ice, cloud, fog)
const eventPreview = new URLSearchParams(location.search).get("event");
let driftInches = 0;
let route = null, built = null, washed = "", laid = null, discs = {};
// (while the sky is drawn in the route: the sun, moon, stars and clouds only where it's open sky,
// so they stay behind the trees and the hills)
let skyOnly = false;
function syncRoute() {
  const set = (n, v) => { v = String(v); if (canvas.getAttribute(n) !== v) canvas.setAttribute(n, v); };
  if (!washG) {
    route = null; washed = ""; gloom.style.opacity = 0; if (heaps) { heaps.box.remove(); heaps = null; }
    for (const n of ["data-route", "data-snow-rows", "data-ice", "data-woop-rows", "data-open", "data-far-fade", "data-puddles", "data-mist", "data-sunny"]) canvas.removeAttribute(n);
    sayWeather();
    return;
  }
  // (with no numbers, the calm defaults: no snow, no ice, a light sky; ?snow= still lays snow down)
  const n = (real && real.now) || fakeNow(null, location.search);
  const groundDepth = reportedSnowInches(real) ?? n.depth;
  const depth = Math.min(200, Math.round((groundDepth + (fixedSnowDepth ? 0 : driftInches)) * 100) / 100);
  // (the swim lanes stay open water: Quagsire's and Lapras's, or Quagsire's alone on a phone)
  const lanes = L.narrow ? [L.quag.minX, L.quag.maxX + QUAGSIRE.w * L.quag.s] : [L.quag.minX, L.lapras.maxX + LAPRAS.w * L.lapras.s];
  const o = {
    cols, rows, waterRow: L.waterRow, bankEnd: L.bankEnd, narrow: L.narrow, season, town: town().id, clock: townTime(),
    look: document.documentElement.dataset.time || (document.documentElement.dataset.theme === "light" ? "day" : "night"), grass: L.grass, reed: L.farReed,
    woopRows: (WOOPER.h * L.woopS) / ch, depth, fdd: n.fdd, cloud: n.cloud, vis: n.vis, rain: n.rain,
    // (really sunny: by day, cover at most 30%, 500 W/m2 and up, richer the stronger)
    sunny: (n.day || sky.sun.alt > 0) && n.cloud <= 30 && n.sun >= 500 ? Math.min(1, n.sun / 800) : 0,
    open: [Math.floor(lanes[0] / cw), Math.ceil(lanes[1] / cw)],
  };
  if (!built || built.key !== routeKey(o)) {
    performance.mark("route-build");
    built = buildRoute(o);
    // (the pond's way: a space where nothing is drawn, every drawn cell in its own colour)
    built.base = built.chars.map((c) => c || 32);
    built.inks = new Uint8Array(built.chars.length).fill(DIRECT);
    built.iced = built.ice.reduce((s, v) => s + v, 0);
    built.far = fogFade(o);
    dressRoute(built);
  }
  route = built;
  sowBlades();
  // The wash: a pixel a cell, stretched over exactly the grid's cells
  if (wash.width !== cols || wash.height !== rows * 2) { wash.width = cols; wash.height = rows * 2; washed = ""; }
  layWash();
  wash.style.width = cols * cw + "px"; wash.style.height = rows * ch + "px";
  set("data-scene-snow-inches", depth);
  set("data-route", season); set("data-snow-rows", route.snowRows); set("data-ice", route.iced);
  set("data-woop-rows", o.woopRows.toFixed(2)); set("data-open", o.open.join(","));
  set("data-far-fade", route.far.toFixed(2));
  heapUp();
  set("data-puddles", route.puddles); set("data-mist", route.mist.toFixed(2)); set("data-sunny", route.sunny.toFixed(2));
  sayWeather();
}
// The wash, two cells to a character's height, with the sun and the moon in its open sky: flat discs in a halo of
// two steps, laid again only when something about them changes
function layWash() {
  const key = [route.key, ...Object.values(discs).map((d) => [d.x, d.y, d.r, d.age?.toFixed(1), d.c.map(Math.round), d.glow])].join("|");
  if (washed === key) return;
  laid = new Uint8ClampedArray(route.wash2); washed = key;
  for (const { x: cx, y: cy, r, c, age, glow } of Object.values(discs)) {
    const rx = 2 * r + 0.5, ry = 2 * r + 0.7, reach = Math.ceil(ry * 2.3), y0 = cy * 2 + 0.5;
    for (let y = Math.max(0, Math.floor(y0 - reach)); y <= Math.min(L.waterRow * 2 - 1, y0 + reach); y++) for (let x = Math.max(0, cx - reach); x <= Math.min(cols - 1, cx + reach); x++) {
      const i = y * cols + x; if (!route.sky2[i]) continue;
      const u = (x - cx) / rx, v = (y - y0) / ry, d = Math.hypot(u, v), lit = d < 1 ? (age == null ? 1 : moonLight(u, v, age)) : 0;
      const a = d < 1 ? (lit ? 0.96 : 0.16) : d < 1.55 ? glow : d < 2.2 ? glow * 0.45 : 0; if (!a) continue;
      for (let q = 0; q < 3; q++) laid[i * 4 + q] += (c[q] * (lit || 1) - laid[i * 4 + q]) * a;
    }
  }
  washG.putImageData(new ImageData(laid, cols, rows * 2), 0, 0);
}
// When it's cloudy, whole clouds go by between the sky and the hills (js/clouds.js, fetched the first time)
let heaps = null, heaping = null;
// (and the light goes out of a wet day: over the whole pond, under the words)
const gloom = Object.assign(document.createElement("div"), { className: "pond-gloom" }); gloom.setAttribute("aria-hidden", "true"); canvas.after(gloom);
const heaped = () => !!heaps && heaps.up;
const heapsRun = () => heaps?.run(running && !resting && !document.hidden && !reduceMotion.matches);
function heapUp() {
  const air = airNow(), dark = document.documentElement.dataset.time === "night" ? 0.4 : 1;
  gloom.style.opacity = ({ storm: 0.4, rain: 0.2, snow: 0.06 }[air.kind] || 0) * dark;
  if (!heaps) { if (air.kind === "fog" || heaping) return; heaping = import("./clouds.js").then((m) => { heaping = null; if (!route || heaps) return; heaps = m.createClouds(); heaps.box.dataset.paintMono = ""; wash.after(heaps.box); heapUp(); if (!running) frame(); }); return; }
  const R = route, i = Math.floor(L.waterRow * 0.45) * cols * 4, over = [0, 0, 0]; for (let x = 0, n = 0; x < cols; x++) if (R.sky[i / 4 + x]) { n++; for (let q = 0; q < 3; q++) over[q] += (R.wash[i + x * 4 + q] - over[q]) / n; }
  heaps.set(air, { W, H, cols, rows: rows * 2, grid: [cw, ch / 2], cell: [3.6, 7], few: true, open: (x, y) => R.sky2[y * cols + x] === 1, sky: over, top: Math.min(0.12, 70 / H), foot: (L.waterRow / rows) * 0.62 }, R.still);
  heapsRun();
}
// The wash from the waterline down is painted afresh each tick, for what moves over it: the lily
// pads, and the grass at your feet, thick on the bank and in the far corner, leaning with the wind
let lap = null, lapY = 0, blades = [];
function sowBlades() {
  lapY = Math.max(0, L.waterRow - 8);
  lap = new ImageData(new Uint8ClampedArray(route.wash2.subarray(lapY * 2 * cols * 4)), cols, (rows - lapY) * 2);
  if (blades.key === route.key) return;
  blades = []; blades.key = route.key;
  const hs = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const deep = rows - L.waterRow, j = ((rows - 2) * cols + 3) * 4, ground = [route.wash[j], route.wash[j + 1], route.wash[j + 2]];
  const dark = blend(ground, [6, 22, 20], 0.74), tip = blend(ground, [252, 246, 178], ground[1] > 110 ? 0.16 : 0.1);
  const un = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255], from = un(dark), to = un(tip);
  for (let i = -4; i < cols * 1.4; i++) {
    const x = i / 1.4, left = Math.max(0, 1 - x / (L.bankEnd * 0.62)), right = Math.max(0, 1 - (cols - x) / (cols * 0.07)), thick = Math.max(left, right);
    const clump = 0.5 + 0.5 * Math.sin(x * 0.21 + 1.7 * Math.sin(x * 0.053));
    if (hs(i, 23) > thick * 0.75 + (thick ? 0.12 : 0) * clump) continue;
    const tall = (0.16 + thick * 0.34 * (0.45 + clump * 0.55) + hs(i, 22) * 0.16) * deep, k = Math.pow(hs(i, 28), 1.8);
    blades.push({ x, y: rows + hs(i, 24) * 3, tall, lean: (hs(i, 26) - 0.5) * 0.6, ph: hs(i, 27) * 6, c: from.map((v, q) => v + (to[q] - v) * k * 0.75), t: to, ear: hs(i, 29) < 0.08 });
  }
  blades.sort((a, b) => a.y - b.y);
}
function daub(x, y, c, a = 1) { daub2(x, y * 2, c, a); daub2(x, y * 2 + 1, c, a); }
// (half a character's height at a time)
function daub2(x, y, c, a = 1) {
  if (x < 0 || x >= cols || y < lapY * 2 || y >= rows * 2) return;
  const i = ((y - lapY * 2) * cols + x) * 4, d = lap.data;
  for (let q = 0; q < 3; q++) d[i + q] += (c[q] - d[i + q]) * a;
}
function drawBlades() {
  const wind = live() ? lean * 0.3 : 0;
  for (const b of blades) {
    const sway = b.lean + wind + 0.18 * Math.sin(tick * 0.11 + b.ph * 0.35 + b.x * 0.03) + 0.26 * breeze(b.x);
    for (let j = 0; j < b.tall; j += 0.5) {
      const f = j / b.tall, x = b.x + sway * f * f * b.tall * 0.95, y = Math.round((b.y - j) * 2), ear = b.ear && f > 0.84;
      const s = (Math.round(f * 3) / 3) * 0.55, c = ear ? [b.t[0] * 0.95 + 12, b.t[1] * 0.78, b.t[2] * 0.6] : b.c.map((v, q) => v + (b.t[q] - v) * s);
      for (let q = 0; q < (f < 0.45 ? 2 : 1); q++) {
        const at = Math.round(x) + q; if (at < 0 || at >= cols || y < 0 || y >= rows * 2) continue;
        daub2(at, y, c); putRgb(at, y >> 1, " ", 0);
      }
    }
  }
}
// What the pond needs from a new route besides the scene: the far hills' rows (for the heat shimmer)
// and the grass tips (for frost)
const M = Object.fromEntries(MATS.map((m, i) => [m, i]));
const TIPS = new Set([..."vw\"',"].map((c) => c.charCodeAt(0)));
function dressRoute(r) {
  r.horizon = [];
  const tips = [];
  for (let y = 0; y < rows; y++) {
    let hills = 0;
    for (let x = 0, i = y * cols; x < cols; x++, i++) {
      const m = r.mat[i];
      if (m === M.far || m === M.mid) hills++;
      if ((m === M.field || m === M.tall || m === M.edge) && TIPS.has(r.chars[i])) tips.push(i);
    }
    if (hills > cols / 5) r.horizon.push(y);
  }
  r.tips = Int32Array.from(tips);
  // (the tall grass blades, and the trees' crown edges against the sky, for the wind to lean)
  const blades = [], edgeR = [], edgeL = [], BLADE = new Set([92, 124, 47]);
  for (let i = 0; i < r.mat.length; i++) {
    if (r.mat[i] === M.tall && BLADE.has(r.chars[i])) blades.push(i);
    if (r.mat[i] !== M.tree) continue;
    const x = i % cols;
    if (x < cols - 1 && r.mat[i + 1] === M.sky) edgeR.push(i);
    if (x > 0 && r.mat[i - 1] === M.sky) edgeL.push(i);
  }
  r.blades = Int32Array.from(blades); r.edgeR = Int32Array.from(edgeR); r.edgeL = Int32Array.from(edgeL);
  r.tipRgb = r.tips.map((i) => blend(unpack(r.rgb[i]), [240, 246, 250], light ? 0.75 : 0.3));
  r.fadeOn = r.fade.some((k) => k > 0.02);
}
// The pond's label: in Ann Arbor time, with the weather there said at the end
function sayWeather() {
  const v = eventPreview || weatherMood() ? LABEL + " Weather preview." : route && real ? `${LABEL} ${town().name} weather: ${weatherWords(real)}.` : LABEL;
  if (!document.documentElement.hasAttribute("data-painting") && canvas.getAttribute("aria-label") !== v) canvas.setAttribute("aria-label", v);
}

// The snow on the bank in front of Wooper's feet (and anyone's standing there): the route's
// snow surface, snowRows deep up from the waterline, laid over the Pokémon after the tall grass
// (its snow cells only: the wall and the grass in it stay behind)
function drawDrift() {
  if (!route || !route.snowRows) return;
  for (let y = Math.max(0, L.waterRow - route.snowRows); y < L.waterRow; y++) {
    for (let x = 0; x <= Math.min(L.bankEnd, cols - 1); x++) {
      const i = y * cols + x;
      if (!route.snow[i]) continue;
      chars[i] = route.base[i]; inks[i] = DIRECT; overRgb[i] = route.rgb[i];
    }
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
  if (skyOnly && !route.sky[i]) return;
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
  if (skyOnly && !route.sky[i]) return;
  chars[i] = c.charCodeAt(0); inks[i] = DIRECT; rgb[i] = n;
}
// Open water (not the muddy bank, which slopes out under the surface for a few rows)
// (in the route, the bank goes on curving down to the bottom-left: see shoreX in js/route.js)
const isWater = (x, y) => y > L.waterRow && (route ? x > shoreX(y - L.waterRow, L.bankEnd) : y - L.waterRow >= 5 || x > L.bankEnd - (y - L.waterRow) * 8);
// Whether a ripple ring is passing over this cell right now (it breaks up reflections)
function rippled(x, y) {
  for (const r of L.ripples) {
    const rad = (1 + r.age * 0.7) * (r.size || 1);
    if (((x - r.x) / (rad * 2 + 2)) ** 2 + ((y - r.y) / (rad * 0.5 + 1.2)) ** 2 < 1) return true;
  }
  return false;
}

// The breeze over the pond at a column, about -1 to 1: gusts that build, cross from left to right
// and die away. The grass, the reeds and the water all take it from here, so they move together
// (in Ann Arbor time, with the forecast in, the plants follow its real wind instead: see bend)
function breeze(x) {
  const gusty = 0.5 + 0.5 * Math.sin(tick * 0.017 - x * 0.011) * Math.sin(tick * 0.0071 + 1.3);
  return Math.sin(tick * 0.062 - x * 0.05) * (0.25 + 0.75 * gusty) + 0.18 * Math.sin(tick * 0.17 + x * 0.9);
}

// Water surface pattern
function waterChar(x, y, air) {
  const t = tick * 0.09 * FLOW;
  const d = y - L.waterRow;
  const v = Math.sin(x * 0.17 + t + d * 1.7) + Math.sin(x * 0.047 - t * 0.6 + d * 2.3) * 0.8 + Math.sin(x * 0.31 + t * 1.15 - d * 0.9) * 0.28;
  if (route) {
    if (!d || x <= shoreX(d - 1, L.bankEnd)) return (x + d * 5) % 19 < 4 ? 45 : 32;
    const wind = live() ? lean : 0;
    const fleck = (x + 17 * d + 43 + Math.floor((6 + Math.abs(wind) * 5) * Math.sin(d * 54 + t) - wind * t % 43)) % 43;
    const wash = Math.sin(x * 0.11 + t * 0.85 + d * 0.7);
    return d % 2 && fleck < (d % 3 === 0 ? 6 : 2) + 2 * air + (wash > 0.72 ? 2 : 0) ? 45 : 32;
  }
  // (a gust roughens the water it crosses, and leaves it smoother behind)
  const edge = (d === 0 ? 0.4 : 0) + 0.1 * air;
  if (v > 1.5 - edge) return 126;
  if (v > 1.3 - edge) return 45;
  if (v > 1.18) return 46;
  return 32;
}

function drawWater() {
  const wetLight = !!(route && town().id === "mi" && feel.rain > .01);
  const sunLight = !!(route && town().id === "tx" && route.sunny > 0 && phase === "day");
  const deep = Math.max(1, rows - L.waterRow), air = Array.from({ length: cols }, (_, x) => breeze(x));
  for (let y = L.waterRow; y < rows; y++) {
    // Brighter near the surface, fading into the dark further down
    const d = (y - L.waterRow) / deep;
    const crest = blend(tone.water, tone.foam, Math.max(0, 0.45 - d * 1.2));
    const body = blend(tone.water, tone.bg, Math.min(0.55, d * 0.7));
    // (in the route, none on the land or the ice)
    const land = route ? shoreX(y - L.waterRow, L.bankEnd) : -1;
    const gold = [255, 202, 132], clear = [204, 255, 229];
    for (let x = 0; x < cols; x++) {
      const c = waterChar(x, y, air[x]);
      if (c === 32 || x <= land) continue;
      const i = y * cols + x;
      if (route && route.ice[i]) continue;
      chars[i] = c; inks[i] = DIRECT;
      // (in the route, light ripples on the lake's own colour)
      if (route) {
        const j = i * 4, w = [route.wash[j], route.wash[j + 1], route.wash[j + 2]];
        // Follow the existing reflected window colors. Rain rings interrupt their gold edges.
        const warm = wetLight && w[0] > w[2] + 12 && !rippled(x, y);
        rgb[i] = warm ? blend(w, gold, .64) : sunLight ? blend(w, clear, .66)
          : blend(w, [255, 255, 255], wetLight ? .43 : c === 126 ? .88 : .67);
      }
      else rgb[i] = c === 126 ? crest : body;
    }
  }
  // A little wave travels along the sloping bank, except where the lake is frozen.
  for (let k = 1; k < deep; k++) {
    const x = (route ? shoreX(k, L.bankEnd) : L.bankEnd - k * 8) + 1;
    if (x <= 0) break;
    const y = L.waterRow + k, lap = Math.sin(tick * .12 - k * .8);
    if (route && route.ice[y * cols + x] || rippled(x, y)) continue;
    put(x, y, lap > .55 ? "~" : "-", INK.foam);
    if (lap > .3 && !(route && route.ice[y * cols + x + 1])) put(x + 1, y, ".", INK.foam);
  }
  // Glints drifting on the surface
  for (let k = 0; k < (L.narrow ? 8 : 14); k++) {
    const ph = (tick + k * 5) % 28;
    // Move a glint one cell during its flash and relocate it while dark.
    const drift = Math.floor((tick + k * 5) / 30) * 13 + Math.floor(ph / 5);
    const x = (k * 37 + drift) % cols, y = L.waterRow + 1 + ((k * 7) % Math.max(1, Math.min(14, rows - L.waterRow - 1)));
    if (ph < 9 && !(route && (!isWater(x, y) || route.ice[y * cols + x]))) put(x, y, ph < 3 || ph > 6 ? "'" : "*", INK.foam);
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
    if ((x * 31) % 17 >= 3) continue;
    const breeze = Math.sin(tick * 0.08 - x * 0.12);
    put(x, waterRow - 1, breeze > 0.7 ? "/" : breeze < -0.7 ? "\\" : ",", INK.grass);
  }
}

function liquid(x,y) {
  x = Math.round(x); y = Math.round(y);
  return x >= 0 && x < cols && y < rows && isWater(x,y) && !route?.ice[y * cols + x];
}

function lakeLife() {
  if (!running || reduceMotion.matches) return;
  const point = L.touch || (pointer.active && !grip ? pointer : null);
  const x = point ? Math.floor(point.x/cw) : -100, y = point ? Math.floor(point.y/ch) : -100;
  lakeStep({
    L, x, y, tap: !!L.touch, ice: route?.ice[y * cols + x], t: tick, cols, rows,
    wet: liquid, sound: sfx, wind: breeze, meteor: sky.meteor, rock: rockAt().x/cw,
    night: !light && (phase === "night" || phase === "dusk"), sunny: sunUp(),
    thunder: bolt.t === 1 ? bolt.x * cols : null, echo: sonar.echoes.length > 0,
    rain: live() ? feel.rain : rain.snow ? 0 : rain.amt,
    draw(u,v,c,k) { if (!inIntro(Math.round(u),Math.round(v))) put(u,v,c,INK[k]); }
  });
  L.touch = null;
  // Cast low flight shadows and a short, anchored contact line under the swimmers.
  for (const o of [L.gull,L.swablu,L.altaria,L.lapras,L.quag,L.wooper]) {
    if (!o.box || o.carry || (o===L.lapras && (!L.showLapras || o.away))) continue;
    const [bx,by,bw,bh] = o.box, cx = Math.round((bx+bw/2)/cw);
    const flying = o===L.gull || o===L.swablu || o===L.altaria;
    const lift = Math.max(0,(L.waterY-by-bh)/ch);
    if (lift > 18) continue;
    const radius = Math.min(14,Math.ceil(bw/cw*.26/(1+lift*.09)));
    if (route) {
      // (a flat shadow in two steps, on the bank or on the water)
      const onBank = o===L.wooper && cx<L.bankEnd && lift<2, y0 = (L.waterRow+(onBank?0:1+Math.round(lift*.18)))*2;
      for (let q=0;q<3;q++) for (let dx=-radius+(q!==1)*2; dx<=radius-(q!==1)*2; dx++) if (onBank || liquid(cx+dx,(y0+q)>>1)) daub2(cx+dx,y0+q,[10,26,44],(Math.abs(dx)<radius*.6?.3:.18)*(flying?.6:1));
    } else for (let dx=-radius; dx<=radius; dx++) {
      const u=cx+dx, v=L.waterRow+1+Math.round(lift*.18);
      if (o===L.wooper && u<L.bankEnd && lift<2) put(u,L.waterRow, "_",INK.mud);
      else if (liquid(u,v)) put(u,v,flying || Math.abs(dx)===radius ? "." : "_",INK.water);
    }
    if (flying || o===L.wooper || Math.abs(o.vx||0)<.35*L.k) continue;
    const dir=Math.sign(o.vx), stern=cx-dir*radius;
    const len=Math.min(19,6+Math.floor(4*Math.abs(o.vx)/L.k));
    for (let j=1;j<len;j++) {
      const u=stern-dir*j;
      for (const v of [L.waterRow+1+j*.32,L.waterRow+1+j*.1]) {
        if (liquid(u,v) && (j+tick)%5) put(u,v,j<len*.6?"~":".",INK.foam);
      }
    }
    for (const b of drift) if (b.float && Math.abs(b.x-stern)<len && b.y<L.waterRow+6) {
      b.x+=dir*.45; b.y=Math.min(rows-1,b.y+.28);
    }
    for (const p of L.pads) if (p.y<L.waterRow+6 && Math.abs(p.x-cx)<radius+3)
      p.vx=(p.vx||0)+dir*.09;
  }
}

function drawReeds() {
  for (const r of L.reeds) {
    // (in Ann Arbor time they lean with the wind, the tops most)
    let sway = live() && Math.abs(lean) >= 0.2 ? Math.round(bend(r.x, 0) * 2) : Math.round(breeze(r.x) * 1.7);
    if (r.bend>0) {
      sway += Math.round(3*r.dir*Math.sin((17-r.bend)*.55)*r.bend/17);
      r.bend--;
    }
    for (let k=1;k<=r.h*.7;k++) {
      const x=r.x+Math.round(sway*k/r.h+Math.sin(k+tick*.16));
      if (liquid(x,L.waterRow+k) && !rippled(x,L.waterRow+k))
        put(x,L.waterRow+k,k===1?"|":":",INK.water);
    }
    for (let k = 1; k <= r.h; k++) {
      const top = k > r.h - 3;
      put(r.x + (top ? sway : k > r.h / 2 ? Math.trunc(sway / 2) : 0), L.waterRow - k, top && r.cat ? (k === r.h ? "'" : "8") : k === r.h ? "'" : "|", top && r.cat && k < r.h ? INK.cattail : INK.reed);
    }
  }
}

// Lily pads with the notch cut in, some with a flower
const LEAF = [[[30, 92, 72], [66, 146, 82], [142, 200, 98]], [[14, 46, 54], [30, 82, 78], [62, 124, 104]]], BLOOM = [[238, 150, 186], [255, 226, 200]];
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
    p.left = x;
    const y = p.y + (p.dip>7 && p.y<rows-1 ? 1 : 0);
    for (let k=1;k<=p.w;k++) if (liquid(x+k,y+1)) put(x+k,y+1,"-",INK.water);
    const half = Math.floor((p.w - 1) / 2);
    const ink = p.lit > 0 ? INK.firefly : INK.leaf;
    if (p.lit > 0 && running) p.lit--;
    // (over the scenery a pad's solid: a round leaf, lit along the top, with its notch)
    if (route) {
      const w = p.w + 4, g = LEAF[light ? 0 : 1], hide = (a, b) => putRgb(x + a, y + b, " ", 0);
      for (const [q, inset, tone] of [[-2, 3, 2], [-1, 1, 2], [0, 0, 1], [1, 2, 0]]) for (let k = inset; k < w - inset; k++) {
        const notch = q < 0 && Math.abs(k - half - 3.5 - q * 0.5) < 1; if (notch && q < -1) continue;
        daub2(x + k, y * 2 + q, p.lit > 0 ? [238, 214, 120] : g[notch ? 0 : tone]); hide(k, q >> 1);
      }
      if (p.flower) for (const [a, b, c] of [[2, -5, 0], [4, -5, 0], [3, -5, 1], [3, -6, 0], [1, -4, 0], [2, -4, 0], [3, -4, 1], [4, -4, 0], [5, -4, 0], [2, -3, 0], [3, -3, 0], [4, -3, 0]]) { daub2(x + a, y * 2 + b, BLOOM[c]); hide(a, b >> 1); }
      continue;
    }
    text(x + 1, y - 1, ".".concat("-".repeat(half), "v", "-".repeat(p.w - 1 - half), "."), ink);
    text(x, y, "(" + "_".repeat(p.w + 2) + ")", ink);
    if (p.flower) { put(x + 2, y - 2, "@", INK.pink); put(x + 1, y - 2, "(", INK.leaf); put(x + 3, y - 2, ")", INK.leaf); }
  }
  drawRock();
}

/* ---------- Ann Arbor's sky, and the odd rain shower ---------- */
// The time of day in Ann Arbor (see timeOfDay in js/sky.js), as the pond's dawn, day, dusk
// and night (?time=night in the address picks one)
const PHASES = { morning: "dawn", day: "day", evening: "dusk", night: "night" };
const phaseNow = (wx) => PHASES[timeOfDay(wx)];
let phase = phaseNow();
// winter Dec-Feb, spring Mar-May, summer Jun-Aug, fall Sep-Nov (?season=fall or the pond control picks one)
let season = seasonNow();
markSeason();
bindSeasonControl();
document.addEventListener("seasonchange", () => {
  if (!L) { season = seasonNow(); return; }
  season = seasonNow();
  drift.length = 0;
  talk.queue = [];
  syncRoute();
  frame();
});
const SEASON_LINES = {
  winter: ["Snow is falling on the pond.", "WOOPER is trying to catch snowflakes.", "The edge of the pond froze over."],
  spring: ["Cherry petals are drifting over the pond.", "A petal landed on QUAGSIRE's head. It hasn't noticed."],
  summer: ["The pond is warm and buzzing with summer."],
  fall: ["Leaves are falling into the pond.", "WOOPER is crunching through the leaves."],
};
const TX_LINES = {
  winter: ["It's winter in Austin. WOOPER is sunbathing.", "That's not snow. That's cedar pollen.", "WOOPER sneezed. It's cedar season.", "The live oaks kept all their leaves."],
  spring: ["The bluebonnets are out!", "Everyone's sitting in the bluebonnets for a photo.", "A live oak dropped its leaves. In spring. QUAGSIRE is confused."],
  summer: ["It's so hot the pond is thinking about leaving.", "QUAGSIRE refuses to get out of the water.", "WOOPER found the one patch of shade."],
  fall: ["One tree turned orange. It's getting all the attention.", "The monarchs are passing through on their way south.", "It's fall. It's still shorts weather."],
};
const seasonLines = () => (town().id === "tx" ? TX_LINES : SEASON_LINES)[season];
const SNOW_LINES = ["WOOPER is catching snowflakes on its tongue.", "The snow is piling up on the bank."];
const PHASE_LINES = {
  dawn: ["The sun is coming up over the pond.", "WOOPER is still a little sleepy."],
  day: ["The sun is warming the water."],
  dusk: ["The sun is going down over the pond.", "The first fireflies are coming out."],
  night: ["The fireflies are out over the pond.", "WOOPER is trying to stay up late.", "The stars are out tonight."],
};
const RAIN_LINES = ["WOOPER is splashing in the puddles.", "The rain is making rings all over the pond."];
const STORM_LINES = ["Thunder rumbled somewhere over town.", "WOOPER flinched at the thunder."];
// The real weather in Ann Arbor, once it's known: rain, snow or a storm comes down for as long as
// it lasts there, and a dry day stays dry. Made-up showers only happen if it can't be reached:
// about one visit in six it starts raining soon after you arrive, otherwise only after a while
let real = null, early = false;
const rain = { on: false, t: 0, amt: 0, snow: false, wait: Math.random() < 1 / 6 ? 150 + Math.floor(Math.random() * 450) : 1800 + Math.floor(Math.random() * 4200) };
const wet = () => real && ["rain", "snow", "storm"].includes(real.kind);
// (without the real weather, it snows in winter)
const snowing = () => (real ? real.kind === "snow" : season === "winter" && town().id !== "tx");
// (snow on the ground: Ann Arbor's real snow depth, a centimetre or more; without it, winter)
const covered = () => (real && typeof real.snow === "number" ? real.snow >= 0.01 : season === "winter" && town().id !== "tx");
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
// The Huron River in Ann Arbor (js/river.js): the pond sits a row higher and its ripples run
// faster when the river is high, lower and slower when it's low. A pond Pokémon mentions it
// once a visit, after the weather
let river = null, FLOW = 1, weatherSaid = false, riverTold = false;
const RIVER_LINES = { high: "The Huron River is running high today.", low: "The Huron River is running low and slow today." };
huron().then((r) => {
  river = r;
  FLOW = { high: 1.6, low: 0.6 }[r && r.state] || 1;
  canvas.setAttribute("data-river", r ? r.state : "");
  tellRiver();
  if (L && !running) frame();
});
function tellRiver() {
  if (!weatherSaid || !L || riverTold || town().id === "tx" || !river || !RIVER_LINES[river.state]) return;
  riverTold = true;
  try { if (sessionStorage.getItem("huron-told")) return; sessionStorage.setItem("huron-told", "1"); } catch { /* storage blocked: once this page */ }
  say(RIVER_LINES[river.state]);
}

document.addEventListener("weatherreading",e=>{
  if(!L)return;
  if(e.detail)setReal(e.detail);
  else {real=null;feel.want=null;if(rain.on)stopRain();syncRoute()}
  lookUp();
  if(!running)frame();
});
function setReal(wx) {
  if (!wx || !L) return;
  const was = early ? null : real;
  real = wx; early = false;
  canvas.dataset.weather = wx.kind;
  // (the numbers: the first reading as it is, later ones eased into)
  const first = !feel.want;
  if (was?.snow != null && wx.snow != null && wx.snow > was.snow) {
    settledSnow = Math.max(0, settledSnow - (wx.snow - was.snow) / .0254);
    driftInches = Math.floor(settledSnow * 4) / 4;
  }
  feel.want = wx.now || null;
  if (first || reduceMotion.matches) easeFeel(true);
  phase = phaseNow(wx);
  syncRoute();
  if (was && was.kind === wx.kind) return;
  if (!was && !eventPreview && !weatherMood() && !new URLSearchParams(location.search).has("weather")) say(`${town().name} · ${wx.temp}°F · ${weatherWords(wx)}`);
  if (wet()) {
    if (!rain.on || rain.snow !== snowing()) startRain(Infinity, !was);
    else rain.t = Infinity;
  } else if (rain.on && was) stopRain();
  else if (rain.on) rain.t = Math.min(rain.t, 200); // (a made-up shower winds down)
  if (wx.kind === "fog") say("Fog is hanging over the pond.");
  legend.wait = Math.min(legend.wait, LEGEND_WAIT());
}
// Add an estimate on top of the last observed snow depth. Rebuild terrain only
// when the estimate crosses a quarter-inch boundary. Open swim lanes stay clear.
let settledSnow = 0, lastDrift = 0;
function stepWeather() {
  const demoSnow = eventPreview === "snow" || weatherMood()?.kind === "snow";
  const elapsed = tick - lastDrift;
  if (elapsed >= (demoSnow ? 54 : 720)) {
    lastDrift = tick;
    if (!fixedSnowDepth && running && !reduceMotion.matches && real?.now) {
      const cold = feel.temp <= 34;
      if (real.kind === "snow" && cold) {
        settledSnow = Math.min(demoSnow ? 12 : 4, settledSnow + (demoSnow ? .75 : feel.snow * elapsed * TICK_MS / 3600000));
      } else if (!cold) {
        const thaw = .1 + Math.min(1, (feel.temp - 34) / 18) + Math.min(.5, feel.rain);
        settledSnow = Math.max(0, settledSnow - thaw * elapsed * TICK_MS / 3600000);
      }
      const next = Math.floor(settledSnow * 4) / 4;
      if (next !== driftInches) { driftInches = next; syncRoute(); }
    }
  }
  if (tick % 720 === 0) { phase = phaseNow(real); season = seasonNow(); syncRoute(); annArbor().then(setReal); lookUp(); }
  if (rain.on) {
    if (--rain.t <= 0) stopRain();
  } else if (running && !real && document.documentElement.dataset.mode!=="auto" && --rain.wait <= 0) startRain(rnd(300, 560));
  // A storm: now and then a flash of lightning, and the thunder after it
  if (!live() && rain.on && real && real.kind === "storm" && !bolt.t && Math.random() < 0.004) Object.assign(bolt, { t: 5, x: 0.2 + Math.random() * 0.75, seed: Math.random() * 1000 });
  if (bolt.t && --bolt.t === 1) { sfx("thunder"); const w = L.wooper; if (!w.sleep && !w.carry) { emote(w, "!", 14); w.hop = 1; } if (Math.random() < 0.5) sayIdle(STORM_LINES[Math.floor(Math.random() * STORM_LINES.length)]); }
  rain.amt += ((rain.on ? 1 : 0) - rain.amt) * 0.03;
  // (in Ann Arbor time the numbers decide instead, and a newer reading is picked up within a second)
  if (route && real && tick % 12 === 6) annArbor().then((wx) => { if (wx && wx !== real) setReal(wx); });
  if (live()) { L.drops.length = 0; weatherTick(); return; }
  if (L.fall) { L.fall = L.flakes = L.hail = L.blown = null; lean = 0; for (const n of WX) canvas.removeAttribute(n); }
  const want = Math.round(rain.amt * (L.narrow ? 50 : 170));
  while (L.drops.length < want) L.drops.push(newDrop(-Math.random() * L.waterRow));
  if (L.drops.length > want) L.drops.length = want;
}

const bolt = { t: 0, x: 0, seed: 0 };

// The weather's numbers as the pond shows them in Ann Arbor time: each eases toward the latest
// reading (about 10 s), or snaps to it under reduced motion
const feel = { rain: 0, snow: 0, wind: 4, gust: 0, dir: 270, cloud: 20, sun: 0, temp: 50, depth: 0, day: false, code: 0, want: null };
const live = () => !!(route && feel.want);
function easeFeel(snap) {
  const w = feel.want;
  if (!w) return;
  for (const k of ["rain", "snow", "wind", "gust", "cloud", "sun", "temp", "depth"]) {
    const gap = w[k] - feel[k];
    feel[k] = snap || Math.abs(gap) < 0.0005 ? w[k] : feel[k] + gap / 120;
  }
  // (the wind turns the short way round)
  const turn = ((((w.dir - feel.dir) % 360) + 540) % 360) - 180;
  feel.dir = snap ? w.dir : (feel.dir + turn / 120 + 360) % 360;
  feel.day = w.day; feel.code = w.code; feel.detail = w.detail || null;
}
// Rain, snow and hail by the rate, slanting with the wind and its gusts; the clouds by the cover;
// thunder by the code; heat shimmer and frost by the temperature
const WX = ["data-drops", "data-flakes", "data-clouds", "data-slant", "data-bolts", "data-bolt-ticks", "data-hail", "data-shimmer", "data-frost", "data-rays", "data-lean", "data-bits", "data-precipitation", "data-glaze", "data-gusting"];
const gust = { t: 0, wait: 60 }, bolts = { n: 0, ticks: [], last: -999 };
let slant = 0, lean = 0, leaned = 0;
const setA = (n, v) => { v = String(v); if (canvas.getAttribute(n) !== v) canvas.setAttribute(n, v); };
const flagA = (n, on) => (on ? setA(n, "1") : canvas.removeAttribute(n));
const windX = (w) => (-Math.sin((feel.dir * Math.PI) / 180) * Math.min(w, 40)) / 40;
function weatherTick() {
  easeFeel(reduceMotion.matches);
  const f = feel, few = L.narrow ? 0.3 : 1;
  if (!L.fall) Object.assign(L, { fall: [], flakes: [], hail: [], blown: [] });
  // (a gust: every 4-9 s while they run well over the wind, a second at their strength)
  // (a still frame, under reduced motion or paused and redrawn, rolls for nothing and moves nothing)
  const go = running && !reduceMotion.matches;
  if (f.gust - f.wind > 8) { if (!go) gust.t = 0; else if (gust.t > 0) gust.t--; else if (--gust.wait <= 0) { gust.t = 12; gust.wait = rnd(48, 108); } }
  else gust.t = 0;
  slant = windX(gust.t ? f.gust : f.wind) * 1.2;
  const drizzle = f.detail === "drizzle" || f.detail === "freezingDrizzle";
  const sleet = f.detail === "sleet";
  const glaze = f.detail === "freezingRain" || f.detail === "freezingDrizzle" || f.detail === "rime";
  const shower = f.detail === "showers" && go ? .75 + .25 * Math.sin(tick / 54) : 1;
  const drops = f.rain > 0 && !sleet ? Math.max(Math.round(12 * few),
    Math.round((drizzle ? 145 : 300) * few * Math.sqrt(Math.min(1, f.rain)) * shower)) : 0;
  const flakes = Math.round(250 * few * Math.min(1, f.snow / 2) ** 0.5);
  const hail = f.detail === "hail" || sleet ? Math.round((sleet ? 44 : f.code === 99 ? 52 : 32) * few) : 0;
  for (const [list, n, make] of [[L.fall, drops, () => newFall(false)], [L.flakes, flakes, () => newFall(true)], [L.hail, hail, () => newHail(false)]]) {
    while (list.length < n) list.push(make());
    if (list.length > n) list.length = n;
  }
  const kind = real?.kind;
  const thunder = kind === "storm";
  const chance = f.code >= 97 ? .008 : .004;
  const demo = eventPreview === "storm" || weatherMood()?.kind === "storm";
  if (thunder && go && !bolt.t && tick - bolts.last >= 72 && (demo ? tick >= 22 && tick - bolts.last >= 108 : Math.random() < chance)) {
    Object.assign(bolt, { t: 5, x: 0.2 + Math.random() * 0.75, seed: Math.random() * 1000 });
    bolts.n++; bolts.last = tick; bolts.ticks = [...bolts.ticks, tick].slice(-5);
  }
  // strong wind: bits blowing through (leaves in fall, grass otherwise), not with snow falling
  lean = windX(gust.t ? f.gust : f.wind);
  const w = gust.t ? f.gust : f.wind, bitsN = w > 15 && !flakes ? Math.round(Math.min(60, (w - 15) * 3) * few) : 0;
  while (L.blown.length < bitsN) L.blown.push(newBit2(false));
  if (L.blown.length > bitsN) L.blown.length = bitsN;
  setA("data-lean", lean.toFixed(2)); setA("data-bits", L.blown.length);
  const s = windX(f.wind);
  setA("data-drops", L.fall.length); setA("data-flakes", L.flakes.length); setA("data-clouds", liveClouds().n);
  setA("data-slant", Math.abs(s) < 0.04 ? 0 : Math.sign(s));
  setA("data-bolts", bolts.n); setA("data-bolt-ticks", bolts.ticks.join(","));
  setA("data-precipitation", f.detail || (kind === "snow" || kind === "rain" || kind === "storm" ? kind : "none"));
  flagA("data-glaze", glaze); flagA("data-gusting", gust.t > 0);
  flagA("data-hail", hail > 0 && !sleet); flagA("data-shimmer", f.temp >= 85); flagA("data-frost", f.temp <= 32 && f.depth < 1);
}
// (one falling thing, from anywhere it could drift into view from; new ones start at the top)
function newFall(snow, top) {
  const T = snow ? L.waterRow / 0.5 : rows / 1.6, pad = Math.abs(slant) * T + 2;
  const x0 = slant > 0 ? -pad : -2, x1 = slant < 0 ? cols + pad : cols + 2;
  const land = snow ? L.waterRow - 2 + Math.floor(Math.random() * Math.max(1, rows - L.waterRow + 2)) : L.waterRow - 3 + Math.floor(Math.random() * Math.max(1, rows - L.waterRow + 3));
  return { x: x0 + Math.random() * (x1 - x0), y: top ? -Math.random() * 6 : -2 + Math.random() * land, v: snow ? 0.4 + Math.random() * 0.4 : 1.6 + Math.random() * 0.9, ph: Math.random() * 6.28, pad, land, drawn: false };
}
// (a bit of leaf or grass, in from the upwind edge, between the far hills and the bank)
const LEAVES = [0xc85a28, 0xdc9632, 0xb43c28, 0xc8a03c], GRASS_BITS = [0x3c6e2c, 0x4e7a30, 0x6a8a3a, 0x2f5a26];
function newBit2(edge) {
  const top = Math.max(2, (route && route.horizon.length ? route.horizon[0] : Math.round(L.waterRow * 0.5)) - 10);
  return { x: edge ? (lean > 0 ? -2 : cols + 2) : Math.random() * cols, y: top + Math.random() * Math.max(1, L.waterRow + 2 - top), v: 0.6 + Math.random() * 0.8, ph: Math.random() * 6.28, k: Math.floor(Math.random() * 4) };
}
function newHail(top) {
  const land = L.waterRow - 2 + Math.floor(Math.random() * Math.max(1, rows - L.waterRow + 2));
  return { x: Math.random() * cols, y: top ? -Math.random() * 8 : Math.random() * land, vy: 1.8, land, up: false };
}
function drawFalls() {
  const [x0, y0, x1, y1] = L.introBox, g = slant > 0.3 ? "\\" : slant < -0.3 ? "/" : "|";
  // (in a colour that reads on the wash under it: rain well toward slate blue, snow white, or a
  // grey-blue where the wash is near white; the fog doesn't hide what's falling close by)
  const stronger = town().id === "mi" && feel.rain > .1;
  const fine = feel.detail === "drizzle" || feel.detail === "freezingDrizzle";
  const W = route.wash, show = (d, c, snow) => {
    const x = Math.round(d.x), y = Math.round(d.y);
    d.drawn = y >= 0 && y < rows && x >= 0 && x < cols && !(x >= x0 && x <= x1 && y >= y0 && y <= y1);
    if (!d.drawn) return;
    const j = (y * cols + x) * 4;
    const rainInk = stronger && W[j] + W[j+1] + W[j+2] < 350 ? 0x7896b5 : (Math.round(W[j] * 0.4 + 27) << 16) | (Math.round(W[j + 1] * 0.4 + 39) << 8) | Math.round(W[j + 2] * 0.4 + 63);
    putRgb(x, y, c, snow ? (W[j] + W[j + 1] + W[j + 2] > 555 ? 0x547396 : 0xe8f6ff) : rainInk);
  };
  const go = running && !reduceMotion.matches ? 1 : 0;
  for (const d of L.fall) {
    d.y += d.v * (fine ? .65 : 1) * go; d.x += slant * go;
    if (d.y >= d.land || d.x < -d.pad - 4 || d.x > cols + d.pad + 4) {
      // (landing: a ring on open water, a splash on the ground in a downpour)
      const x = Math.round(d.x);
      if (d.y >= d.land && x >= 0 && x < cols) {
        if (isWater(x, d.land) && !route.ice[d.land * cols + x]) { if (Math.random() < (fine ? .12 : .25)) L.ripples.push({ x, y: d.land, age: 2, life: 10, size: fine ? .25 : .5 }); }
        else if (feel.rain >= 0.5) { const j = (d.land * cols + x) * 4; putRgb(x, d.land, "^", blend([route.wash[j], route.wash[j + 1], route.wash[j + 2]], [255, 255, 255], 0.5)); }
      }
      Object.assign(d, newFall(false, true)); continue;
    }
    const i = Math.round(d.y) * cols + Math.round(d.x);
    if (go && d.y >= 0 && d.x >= 0 && d.x < cols && route.puddle[i] && Math.random() < 0.3) { putRgb(Math.round(d.x), Math.round(d.y), "o", blend(unpack(route.rgb[i]), [255, 255, 255], 0.5)); Object.assign(d, newFall(false, true)); continue; }
    show(d, fine ? "." : d.y >= L.waterRow && isWater(Math.round(d.x), Math.round(d.y)) ? "," : g, false);
  }
  // blown bits, along with the wind
  const fall = season === "fall", bob = go ? 1 : 0;
  for (const b of L.blown) {
    b.x += (lean * 1.6 + Math.sign(lean) * 0.3) * b.v * bob; b.y += Math.sin(tick * 0.3 + b.ph) * 0.25 * bob;
    if (b.x < -3 || b.x > cols + 3) { Object.assign(b, newBit2(true)); continue; }
    const x = Math.round(b.x), y = Math.round(b.y);
    if (x < 0 || x >= cols || y < 0 || y >= rows || (x >= x0 && x <= x1 && y >= y0 && y <= y1)) continue;
    putRgb(x, y, fall ? (b.ph > 3 ? "%" : "~") : b.ph > 3 ? "," : "~", fall ? LEAVES[b.k] : GRASS_BITS[b.k]);
  }
  for (const d of L.flakes) {
    d.y += d.v * go; d.x += (slant + Math.sin(d.y * 0.4 + d.ph) * 0.2) * go;
    if (d.y >= d.land || d.x < -d.pad - 4 || d.x > cols + d.pad + 4) { Object.assign(d, newFall(true, true)); continue; }
    show(d, feel.detail === "snowGrains" ? "." : Math.abs(slant) > 0.7 ? (d.v > 0.6 ? "-" : slant > 0 ? "\\" : "/") : d.v > 0.65 ? "*" : ".", true);
  }
  // Hail bounces off solid surfaces, or sends a tight ring across open water.
  const sleet = feel.detail === "sleet";
  for (const h of L.hail) {
    if (go) {
      if (h.up) h.vy += .35;
      h.y += h.vy;
      h.x += slant * .45;
      if (h.x < 0 || h.x >= cols) { Object.assign(h, newHail(true)); continue; }
    }
    if (go && h.y >= h.land) {
      const x = Math.round(h.x);
      if (isWater(x, h.land) && !route.ice[h.land * cols + x]) {
        L.ripples.push({ x, y: h.land, age: 1, life: 8, size: sleet ? .23 : .45 });
        Object.assign(h, newHail(true)); continue;
      }
      if (h.up) { Object.assign(h, newHail(true)); continue; }
      h.y = h.land; h.vy = sleet ? -.45 : -1.15; h.up = true;
    }
    show(h, sleet ? "'" : "o", true);
  }
}
// The clouds by the cover: as many as today's cap allows, a few wisps among them, dark in the rain
function liveClouds() {
  const few = L.narrow ? 0.5 : 1, n = Math.round((feel.cloud / 100) * Math.round(9 * few));
  const wisps = Math.min(n, Math.round((feel.cloud < 50 ? 3 : 2) * few));
  return { puffs: n - wisps, wisps, heavy: feel.rain > 0.05 || feel.snow > 0.2 || feel.code >= 95, n };
}
// The wind leaning the tall grass and the trees' crowns (more in a gust), swaying as it goes
const bend = (x, y) => lean * (0.75 + 0.25 * Math.sin(tick * 0.35 + x * 0.45 + y * 0.9));
function windPass() {
  leaned = 0;
  if (Math.abs(lean) < 0.2) return;
  const B = route.blades;
  for (let k = 0; k < B.length; k++) {
    const i = B[k], b = bend(i % cols, (i / cols) | 0);
    if (Math.abs(b) > 0.3) { chars[i] = b > 0 ? 47 : 92; leaned++; }
  }
  // (a crown's downwind edge reaches out a cell, its upwind edge thins, row by row)
  const s = lean > 0 ? 1 : -1, out = s > 0 ? route.edgeR : route.edgeL, back = s > 0 ? route.edgeL : route.edgeR;
  for (const i of out) if (Math.abs(bend(0, (i / cols) | 0)) > 0.45) { chars[i + s] = chars[i]; rgb[i + s] = rgb[i]; inks[i + s] = DIRECT; leaned++; }
  for (const i of back) if (Math.abs(bend(0, (i / cols) | 0)) > 0.45) { chars[i] = route.base[i - s]; rgb[i] = route.rgb[i - s]; }
}
// Heat shimmer on the far hills, and frost on the grass tips
function heatAndFrost() {
  if (feel.temp >= 85) for (const y of route.horizon) {
    const s = Math.round(Math.sin(tick * 0.4 + y * 1.7) * 1.2);
    if (!s) continue;
    for (let x = Math.max(0, s); x < Math.min(cols, cols + s); x++) {
      const i = y * cols + x, m = route.mat[i], mj = route.mat[i - s];
      if ((m === M.far || m === M.mid) && (mj === M.far || mj === M.mid)) { chars[i] = route.base[i - s]; rgb[i] = route.rgb[i - s]; }
    }
  }
  const glaze = feel.detail === "freezingDrizzle" || feel.detail === "freezingRain" || feel.detail === "rime";
  if ((glaze || feel.temp <= 32) && feel.depth < 1) {
    for (let k = 0; k < route.tips.length; k++) {
      const i = route.tips[k];
      rgb[i] = glaze ? blend(unpack(route.tipRgb[k]), [169, 221, 238], .55) : route.tipRgb[k];
    }
  }
  if (glaze) {
    // Short, glassy streaks on the path and near bank. Swimmers stay in open water.
    for (let y = Math.max(0, L.waterRow - 9); y <= Math.min(rows - 1, L.waterRow + 3); y++) {
      for (let x = (y * 5) % 11; x <= L.bankEnd && x < cols; x += 11) {
        const i = y * cols + x, m = route.mat[i];
        if (m === M.path || m === M.edge || m === M.walltop) {
          const j = i * 4;
          putRgb(x, y, y % 2 ? "_" : ".", blend([route.wash[j], route.wash[j+1], route.wash[j+2]], [187, 222, 241], .65));
        }
      }
    }
  }
}
// In fog, what's drawn over the scene each tick fades by its distance too, the way the scene does
function fadeTick() {
  const fg = unpack(route.fogG), F = route.fade;
  for (let i = 0; i < chars.length; i++) {
    const k = F[i];
    if (k < 0.02 || chars[i] === 32 || (chars[i] === route.base[i] && inks[i] === DIRECT && rgb[i] === route.rgb[i])) continue;
    if (k > 0.9) { chars[i] = 32; continue; }
    rgb[i] = blend(unpack(inks[i] === DIRECT ? rgb[i] : paletteNum[inks[i]]), fg, k * 0.9); inks[i] = DIRECT;
  }
}
// ...and bands of it drifting over the far shore and the water (a thin mist on a calm morning)
let fogCells = 0;
function drawFogBands() {
  fogCells = 0;
  const sun = sky.sun, mist = route.far < 0.05 && !feel.rain && !feel.snow && sun.az < 0 && sun.alt > -4 && sun.alt < 8;
  // (and in heavy rain a grey mist low over the field and the water)
  const rainMist = route.far < 0.05 && route.mist > 0;
  const s = route.far >= 0.05 ? route.far : rainMist ? route.mist * 2 : mist ? 0.35 : 0;
  if (!s) return;
  const top = route.horizon.length ? route.horizon[0] : L.waterRow - 6, low = route.horizon.length ? route.horizon[route.horizon.length - 1] : L.waterRow - 3;
  const ys = rainMist ? [L.waterRow - 4, L.waterRow - 2, L.waterRow + 1, L.waterRow + 3] : mist ? [L.waterRow + 1, L.waterRow + 3] : [top - 3, top - 1, Math.round((top + low) / 2), low, L.waterRow + 1, L.waterRow + 3, L.waterRow + 5, L.waterRow + 8, L.waterRow + 11];
  const [x0, y0, x1, y1] = L.introBox;
  ys.forEach((y, b) => {
    if (y < 0 || y >= rows) return;
    for (let x = 0; x < cols; x++) {
      const v = Math.sin(x * 0.11 + b * 1.7 + tick * 0.02 * (b % 2 ? 1 : -1)) + Math.sin(x * 0.037 - b + tick * 0.013);
      if (v < 1.5 - s * 1.1 || (x >= x0 && x <= x1 && y >= y0 && y <= y1)) continue;
      putRgb(x, y, v > 1.4 ? "=" : v > 1.15 ? "~" : "-", rainMist ? 0xb4bcc6 : route.fogG);
      fogCells++;
    }
  });
}
// A jagged bolt from the top of the sky down to the water
function drawBolt() {
  if (bolt.t < 3 || reduceMotion.matches || !running) return;
  const r = mulberry(Math.floor(bolt.seed));
  let x = Math.round(bolt.x * cols);
  const forkAt = Math.floor(L.waterRow * .32);
  for (let y = 0; y < L.waterRow; y++) {
    if (y === forkAt) {
      for (let k = 1; k < L.waterRow * .24; k++) putRgb(x - k, y + k, "/", 0x98acd9);
    }
    const step = r() < 0.5 ? -1 : 1;
    putRgb(x, y, step < 0 ? "/" : "\\", 0xe2efff);
    x += step;
  }
}
// Fog: soft bands drifting low over the water and the bank, only in the gaps around everything else
// ...and on a calm morning, from just before sunrise until the sun is up a while, a thin
// mist lying on the water
let fogOn = false;
function drawFog() {
  fogChars.fill(0);
  if (live()) { fogOn = false; drawFogBands(); return; }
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
// (real rain, snow or a storm hides it at once, the way the Projects sky does, paused or not)
// (in Ann Arbor time, also by the cover: above 60% it's hidden)
const clearSky = () => (!live() || feel.cloud <= 60) && (live() || rain.amt < 0.5) && !(real && ["cloudy", "fog", "rain", "snow", "storm"].includes(real.kind));
const inIntro = (x, y) => { const [x0, y0, x1, y1] = L.introBox; return x >= x0 && x <= x1 && y >= y0 && y <= y1; };

// Stars come out one by one as the sun sinks (most of them by the end of blue hour),
// twinkling, kept off the intro text
// Celestial and migration events share the sky mask, pause clock and text exclusion zone.
function drawPassage() {
  const night = document.documentElement.dataset.time === "night";
  const migrant = season === "spring" || season === "fall";
  const still = reduceMotion.matches;
  const dot = (x,y,c,col) => { if (!inIntro(x,y)) putRgb(x,y,c,col); };
  if (eventPreview === "stars" || (!eventPreview && night && !wet() && (real?.now?.cloud ?? 0) < 45)) {
    const phase = still ? 27 : tick % (eventPreview ? 96 : 2160);
    if (phase < 92) for (let k=0;k<7;k++) {
      const age=phase-k*10;
      if(age<0 || age>29) continue;
      for(let j=0;j<16;j++) {
        const u=(age-j*.54)/29;
        if(u<0)continue;
        const x=cols*(.97-(k*17%38)/100-u*.29);
        const y=L.narrow ? L.introBox[3]+2+(k%3)+u*6 : rows*(.06+(k*13%19)/100+u*.25);
        dot(x,y,j===0?'+':j<6?'/':'.',j===0?0xffefbd:j<6?0xbadfff:0x6686ad);
      }
    }
  }
  if(eventPreview==="flock" || (!eventPreview && migrant && !night && !wet())) {
    const age=still ? 70 : (tick+42)%(eventPreview?205:1584);
    if(age>186)return;
    const direction=season==="fall"?-1:1;
    const progress=age/186;
    const x=direction===1?progress*(cols+62)-31:cols+31-progress*(cols+62);
    for(let i=-4;i<=4;i++){
      const bx=x-Math.abs(i)*6*direction, by=(L.narrow ? L.introBox[3]+6+i : rows*.25+i*2)+Math.sin(age*.07+i);
      const wings=Math.sin(age*.86+i*1.7)>0?"\\_/":"-v-";
      for(let j=0;j<3;j++)dot(bx+j,by,wings[j],night?0xcce0e8:0x34495a);
    }
  }
}
function drawSky() {
  if (light || !clearSky()) { drawSun(); drawMoon(); return; }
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
  drawSun();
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
  if (route || heaped()) return { puffs: 0, wisps: 0 };
  if (live()) return liveClouds();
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
  // (in Ann Arbor time they drift with the wind, at its speed)
  const drift = live() && (0.02 + Math.min(gust.t ? feel.gust : feel.wind, 60) / 400) * -Math.sin((feel.dir * Math.PI) / 180);
  for (let i = clouds.length - 1; i >= 0; i--) {
    const c = clouds[i];
    c.x += drift === false ? c.v : drift * (c.wisp ? 1.4 : 1);
    if (drift < 0 && c.x < -c.w - 2) Object.assign(c, newCloud(c.wisp, want.heavy, false), { fade: 1, x: cols + 2 + Math.random() * 40 });
    c.fade = Math.max(0, Math.min(1, c.fade + (c.gone ? -1 : 1) / 48));
    if (c.gone && !c.fade) { clouds.splice(i, 1); continue; }
    if (c.x > cols + 2) Object.assign(c, newCloud(c.wisp, want.heavy, false), { fade: 1 });
    const [top, under] = colors[c.heavy ? 1 : 0];
    for (const [dx, dy, g, part] of c.cells) {
      const x = Math.round(c.x + dx), y = c.y + dy + Math.round(Math.sin(tick * 0.045 + c.x * 0.03) * (c.wisp ? 0.4 : 0.7));
      if (x < 0 || x >= cols || y < 0 || y >= L.waterRow - 1) continue;
      const i2 = y * cols + x;
      // (over the route they're filled in, lit or shaded from its own sky, like the banks lower down)
      if (route && route.sky[i2] && !inIntro(x, y)) {
        const w = [route.wash[i2 * 4], route.wash[i2 * 4 + 1], route.wash[i2 * 4 + 2]], a = dim * c.fade;
        if (g === " " && (dx + dy * 3) % 7 > 4) { chars[i2] = 32; continue; }
        const lit = c.heavy ? (light ? [128, 138, 156] : under) : light ? [255, 253, 247] : top;
        putRgb(x, y, g === " " ? (part ? "=" : "-") : g, blend(w, part && !c.heavy && light ? [255, 240, 230] : lit, (g === " " ? 0.6 : 0.85) * a * (c.wisp ? 0.7 : 1)));
        continue;
      }
      if (g === " ") { if (!skyOnly || route.sky[i2]) chars[i2] = 32; continue; } // (the inside hides the stars behind it)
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

// Where the sun or moon sits on screen: across the open sky by its bearing (east on the left,
// since the pond looks south), up from the waterline by its height. Clear of the intro text
function skySpot(m) {
  const r = L.narrow ? 2 : W < 1100 ? 3 : 4, horizon = L.waterRow - 2, [, , x1, y1] = L.introBox;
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
// (the real sky in any look: the sun whenever it's up, the moon whenever it's up, faint against a light page)
const moonUp = () => clearSky() && sky.moon.alt > -3 && sky.moon.lit > 0.02;
const sunUp = () => clearSky() && sky.sun.alt > -1;
// (the canvas says where each was drawn, for the tests: data-sun, data-moon)
function mark(name, spot) {
  const v = spot ? spot.x + "," + spot.y : null;
  if (canvas.getAttribute(name) !== v) v ? canvas.setAttribute(name, v) : canvas.removeAttribute(name);
}

// The moon, as full as it really is, rising out of the pond and setting into it
function drawMoon() {
  const spot = moonUp() && skySpot(sky.moon);
  mark("data-moon", spot);
  delete discs.moon;
  if (!spot) return;
  const c = moonColor(), k = light ? 0.55 : 1;
  if (route) { discs.moon = { ...spot, c: light ? c.map((v) => Math.min(255, v + 8)) : c, age: sky.moon.age, glow: light ? 0 : 0.2 }; return; }
  for (const [dx, dy, g, b] of moonCells(spot.r, sky.moon.age)) {
    const y = spot.y + dy;
    if (y >= L.waterRow) continue;
    putRgb(spot.x + dx, y, g, blend(tone.bg, c, k * (g === "." && !b ? 0.22 : 0.3 + 0.7 * b)));
  }
}
// The sun, gold, reddening as it gets low
const SUN = [255, 210, 110], SUN_LOW = [250, 140, 80];
function drawSun() {
  const spot = sunUp() && skySpot(sky.sun);
  mark("data-sun", spot);
  // (a really sunny day in Ann Arbor time: rays, and a wide glint on the lake)
  rays = live() && spot && (feel.day || sky.sun.alt > 0) && feel.cloud <= 60 && feel.sun >= 300 ? { spot, k: Math.min(1, feel.sun / 800) } : null;
  if (live()) flagA("data-rays", rays);
  delete discs.sun;
  if (!spot) return;
  const g = lightOf(sky.sun.alt).gold, c = SUN.map((v, i) => v + (SUN_LOW[i] - v) * g);
  if (route) { discs.sun = { ...spot, c, glow: rays ? 0.42 : 0.28 }; return; }
  for (const [dx, dy, ch, b] of sunCells(spot.r)) {
    const y = spot.y + dy;
    if (y >= L.waterRow) continue;
    putRgb(spot.x + dx, y, ch, blend(tone.bg, c, 0.35 + 0.65 * b));
  }
  if (!rays) return;
  const w = 2 * spot.r + 2, h = spot.r + 1, len = 1 + Math.round(2 * rays.k);
  for (let k = 1; k <= len; k++) {
    const a = 0.25 + 0.45 * rays.k * (1 - k / (len + 1)) * (((tick >> 3) + k) % 3 ? 1 : 0.6);
    for (const [dx, dy, ch] of [[0, -h - k, "|"], [0, h + k, "|"], [-w - 1 - 2 * k, 0, "-"], [w + 1 + 2 * k, 0, "-"], [-w + 1 - 2 * k, -h - k, "\\"], [w - 1 + 2 * k, -h - k, "/"], [-w + 1 - 2 * k, h + k, "/"], [w - 1 + 2 * k, h + k, "\\"]]) {
      if (spot.y + dy < L.waterRow - 1) putRgb(spot.x + dx, spot.y + dy, ch, blend(tone.bg, c, a));
    }
  }
}
let rays = null;
// ...and its glint: a wide, broken path of sparkles on the lake under it
function drawGlint() {
  if (!rays) return;
  const { spot, k: s } = rays, depth = Math.min(rows - L.waterRow - 1, Math.round(6 + 8 * s));
  for (let k = 1; k <= depth; k++) {
    const y = L.waterRow + k, half = (3 + 7 * s) * (0.8 + (k / depth) * 0.8);
    for (let dx = -Math.ceil(half); dx <= Math.ceil(half); dx++) {
      const x = spot.x + dx, v = Math.sin(x * 0.9 + k * 2.3 + tick * 0.27) + Math.sin(x * 0.31 - tick * 0.17 + k * 1.1);
      if (v < 0.6 + (Math.abs(dx) / half) * 1.1 - s * 0.3 || !isWater(x, y) || route.ice[y * cols + x] || rippled(x, y)) continue;
      putRgb(x, y, v > 1.45 ? "*" : "+", blend(tone.water, [255, 236, 170], 0.45 + 0.45 * s * (1 - k / (depth + 1))));
    }
  }
}
// ...and its light on the water: a path of glints under it, longer when it's low, broken
// up wherever something swims through
function drawGlade() {
  const spot = !light && sky.sun.alt < -2 && moonUp() && skySpot(sky.moon);
  if (!spot) return;
  const m = sky.moon, c = moonColor(), depth = rows - L.waterRow;
  const len = Math.round(depth * (0.4 + 0.6 * (1 - Math.min(1, Math.max(0, m.alt) / 60))));
  for (let k = 1; k <= len; k++) {
    const y = L.waterRow + k, half = spot.r * 2 * (0.35 + m.lit * 0.65) * (0.7 + (k / len) * 0.9);
    const sway = Math.round(Math.sin(k * 0.9 + tick * 0.12) * 1.3);
    for (let dx = -Math.ceil(half); dx <= Math.ceil(half); dx++) {
      const x = spot.x + dx + sway;
      const v = Math.sin(x * 0.7 + k * 2.1 + tick * 0.21) + Math.sin(x * 0.23 - tick * 0.13 + k);
      if (v < 0.1 + (Math.abs(dx) / half) * 1.1 || !isWater(x, y) || (route && route.ice[y * cols + x]) || rippled(x, y)) continue;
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
  if (!sky.told) { sky.told = true; say("The northern lights are out over " + town().name + " tonight!"); }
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
// (in Austin the live oaks shed in spring, a few elms in fall, and what drifts in winter is cedar pollen)
const TX_DRIFT = { winter: 34, spring: 16, summer: 0, fall: 18 };
const drifts = () => (town().id === "tx" ? TX_DRIFT : DRIFT)[season];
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
  const want = Math.round(drifts() * (L.narrow ? 0.4 : 1) * (season === "winter" && town().id !== "tx" ? (live() || (real && real.kind !== "snow") ? 0 : 1) : 1 - rain.amt * 0.7));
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
      b.x += .06 + .04 * Math.sin(tick * .14 + b.y); b.float--;
      if (b.float === 0 || b.x > cols) Object.assign(b, newBit());
      else put(b.x, b.y, b.kind === "fall" ? "%" : "'", INK[b.kind === "fall" ? b.ink : "pink"]);
      continue;
    }
    b.x += b.vx + Math.sin(b.ph) * (b.kind === "fall" ? 0.3 : 0.15); b.y += b.vy;
    const ground = b.x < L.bankEnd ? L.waterRow - 1 : b.land;
    if (b.y >= ground || b.x > cols + 2 || b.x < -22) {
      if (b.kind !== "winter" && b.y >= ground && b.x >= L.bankEnd) {
        b.y = b.land; b.float = rnd(60, 160);
        if (b.x < cols && isWater(b.x, b.y) && !(route && route.ice[b.y * cols + Math.round(b.x)]))
          L.ripples.push({x:b.x, y:b.y, age:5, life:14, size:.26});
      }
      else Object.assign(b, newBit());
      continue;
    }
    if (b.y < 0 || (b.x >= x0 && b.x <= x1 && b.y >= y0 && b.y <= y1)) continue;
    if (b.kind === "winter") put(b.x, b.y, town().id === "tx" ? "." : b.vy > 0.2 ? "*" : ".", town().id === "tx" ? INK.gold : INK.white);
    else if (b.kind === "spring") put(b.x, b.y, Math.sin(b.ph) > 0 ? "*" : "'", town().id === "tx" ? INK.leaf : INK.pink);
    else put(b.x, b.y, ["%", "*", "%", "~"][Math.floor(b.ph) % 4], INK[b.ink]);
  }
  const ground = covered() ? "snow" : "bare";
  if (canvas.getAttribute("data-ground") !== ground) canvas.setAttribute("data-ground", ground);
  // (in the route, the snow on the ground and the ice are the scene's own)
  if (ground === "bare" || route) return;
  // Snow on the bank, ice along its edge and around the far reeds
  const { waterRow, bankEnd } = L;
  for (let x = 0; x < bankEnd; x++) if ((x * 5) % 7 < 5) put(x, waterRow, (x * 7) % 11 === 0 ? "." : "_", INK.white);
  for (let k = 0; k < 3 && waterRow + k < rows; k++) {
    const from = bankEnd - k * 8 + 1, wide = (L.narrow ? 6 : 12) - k * 3;
    for (let x = from; x < from + wide; x++) put(x, waterRow + k, (x + k) % 4 === 0 ? "-" : "=", k ? INK.foam : INK.white);
  }
  for (let x = cols - (L.narrow ? 5 : 9); x < cols; x++) put(x, waterRow, x % 3 ? "=" : "-", INK.white);
}

const texan = austinPond({ actor: (...a) => actor(...a), put: (...a) => put(...a), emote: (...a) => emote(...a), dust: (x, y) => { sparkle(x, y); sparkle(x + 8 * L.k, y - 2 * L.k); } });

function drawFlies() {
  if (light) return;
  // Fireflies at dusk and night; only a few by day, and they hide from the rain
  // (twice as many all summer, fewer in winter)
  const many = { summer: 1, winter: 0.25 }[season] ?? 0.5;
  const n = Math.round(L.flies.length * many * { night: 1, dusk: 0.7, dawn: 0.3, day: 0.25 }[phase] * (1 - rain.amt));
  for (let j = 0; j < n; j++) {
    const f = L.flies[j];
    f.ph += f.sp;
    if (j<5 && L.lake?.still>=18 && pointer.active) {
      const u=Math.min(1,(L.lake.still-18)/18);
      f.x+=(L.lake.x-f.x)*.12*u; f.y+=(L.lake.y-f.y)*.12*u;
    }
    const glow = Math.sin(f.ph * 3);
    if (glow <= .3) continue;
    const x = f.x + Math.sin(f.ph) * 4 + Math.sin(f.ph * .37) * 2;
    const y = f.y + Math.cos(f.ph * .7) * 1.5 + Math.sin(f.ph * 1.8) * .6;
    if (!inIntro(x, y)) put(x, y, glow > .86 ? "*" : ".", INK.firefly);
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
    const c = r.age < 5 && !route ? "o" : r.age < 11 ? "~" : ".";
    for (let a = 0; a < 6.28; a += 0.14) {
      const y = r.y + Math.sin(a) * rad * 0.5;
      const x=r.x + Math.cos(a)*rad*2;
      if (liquid(x,y)) put(x,y,c,INK.foam);
    }
    r.age++;
  }
}

/* ---------- Painted layer ---------- */
// Each tick lists where every Pokémon is and how it's posed; the frames paint that list
function actor(def, x, y, s, st, opt = {}) {
  if (!offUp.has(def)) drawn.push({ def, x, y, s, st, opt });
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

function paintActor(def, x, y, s, st, opt, g = pg) {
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
  def.draw(g, st);
  if (opt.glow) {
    g.save();
    g.globalCompositeOperation = "source-atop";
    g.fillStyle = `rgba(255, 255, 250, ${opt.glow})`;
    g.fillRect(-(def.pad || 0), -(def.pad || 0), def.w + 2 * (def.pad || 0), def.h + 2 * (def.pad || 0));
    g.restore();
  }
  g.restore();
  // Fading and tinting the part below its waterline
  if (opt.wet != null) {
    // (no further than the art goes: these fills were most of what someone in the water cost)
    const top = y + opt.wet * s, wide = def.w * s + 80, tall = Math.min(H, y + (def.h + (def.pad || 0)) * s + 12) - top;
    const fadeGrad = g.createLinearGradient(0, top, 0, top + 34 * L.k);
    fadeGrad.addColorStop(0, "rgba(0,0,0,0.78)");
    fadeGrad.addColorStop(1, "rgba(0,0,0,1)");
    g.save();
    g.globalCompositeOperation = "destination-out";
    g.fillStyle = fadeGrad;
    g.fillRect(x - 40, top, wide, tall);
    g.restore();
    g.save();
    g.globalCompositeOperation = "source-atop";
    g.fillStyle = light ? "rgba(150, 196, 190, 0.8)" : "rgba(40, 110, 104, 0.8)";
    g.fillRect(x - 40, top, wide, tall);
    g.restore();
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
    o.y = k.ly + (Math.cos(th) - 1) * k.R * (k.down ? -1 : 1);
    o.vx = dir * (k.R / k.dur) * 1.2; o.vy = 0;
    out.rot = -th * dir * (k.down ? -1 : 1);
  }
  if (k.name === "roll") out.sy = Math.cos(e * Math.PI * 2);
  if (k.name === "spin") out.sx = Math.cos(e * Math.PI * 4);
  if (k.t >= k.dur) o.trick = null;
  return out;
}
// In Austin the birds stay to one side of the tower, so nobody's ever in front of its clock. One that's drifted
// over is eased back out on the side it came from
const spire = () => { const m = town().id !== "tx" && L && burton(L.narrow, cols, L.waterRow * 2), t = m ? { x: m.cx + 0.5, half: m.hw + 1, top: (m.b - m.tall) / 2, foot: m.b / 2 } : route?.tower; return t ? [(t.x - t.half) * cw - 8 * L.k, t.top * ch - 10 * L.k, (t.x + t.half) * cw + 8 * L.k, (t.top + (t.foot - t.top) * 0.8) * ch] : null; };
function beside(o, w, h) {
  const z = spire(); if (!z || o.y > z[3] || o.y + h < z[1]) return;
  const mid = (z[0] + z[2]) / 2, roomy = W - z[2] > w + 8, s = o.x + w / 2 < mid || !roomy ? -1 : 1, edge = s < 0 ? z[0] - w : z[2], over = (edge - o.x) * s;
  if (o.tx != null && (o.tx - edge) * s < 0) o.tx = edge + s * Math.random() * 90 * L.k;
  if (over <= 0) return;
  o.trick = null; o.x += s * (over > w ? over : Math.min(over, 6 * L.k)); if (o.vx * s < 0) o.vx *= 0.4;
  if (o.dir) o.dir = s;
}
// Whether there's open sky for a trick (a loop climbs 2R above and sweeps R ahead, or goes under: down)
function skyRoom(o, w, R, dir, top, left) {
  const z = spire(); if (z && o.x + w / 2 + dir * R + R + w / 2 > z[0] && o.x + w / 2 + dir * R - R - w / 2 < z[2]) return false;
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
    if (!due()) return;
    if (q.dive == null && !q.act && Math.random() < 0.07) {reserve();L.together = { name: "five", t: 0, go: -1 };}
    else if (!gl.flee && !gl.skim && !gl.swipe && Math.random() < 0.07) {reserve();startBerry();}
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
// Opening or refreshing the pond, you're introduced: close up, WOOPER waddles in and says hello, something stirs
// the water, and QUAGSIRE bursts out of it. Then the view draws back as it catches WOOPER's hop and sets it down, and the
// others arrive on the wake. (HELLO is how long, in ticks, each has the view to itself)
const smooth = (u) => u * u * (3 - 2 * u);
const STEPS = [[0, 3], [3, 6], [9, 15]]; // two quick steps, a pause, one slow step
const HELLO = { wooper: 8, quag: 20 };
const RISE = 0.6; // how much of QUAGSIRE comes up for the catch
function startEntry() {
  if (town().id === "tx") return startRodeo();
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
  // SWABLU waits in the reeds at the far bank (on a phone they're right by QUAGSIRE, so out of sight)
  const reed = L.reeds.find((r) => r.x === L.farReed) || L.reeds[L.reeds.length - 1];
  Object.assign(sb, { reeds: true, perch: false, trick: null, vx: 0, vy: 0, face: -1,
    x: L.narrow ? W + 8 : reed.x * cw - (SWABLU.w * sb.s) / 2, y: L.waterY - reed.h * ch - SWABLU.h * sb.s * 0.55 });
  try { sessionStorage.setItem("arrived", "1"); } catch { /* storage blocked */ }
  const e = L.entry, close = (x, h, w) => ({ x, y: L.waterY - h * 0.5, z: Math.max(1.25, Math.min(2.3, (0.4 * H) / h, (0.66 * W) / w)) });
  e.near = { wooper: close(e.stop + ww / 2, wh, ww), quag: close(e.qx + e.qw / 2, QUAGSIRE.wet * q.s, e.qw) };
  e.cam = greeting = createGreet(canvas.closest(".hero"), settleEntry);
  e.cam.go(e.near.wooper, 0);
}

/* ---------- The entrance in Austin ---------- */
// WOOPER rides in on TAUROS: flat out along the bank, one big leap over the water and up onto TAUROS's hill, where it
// rears and WOOPER waves its hat (the moves, and the painting of the two of them: js/rodeo.js). Then WOOPER somersaults home. It's the opening there, and how the change to Texas
// ends. (On a phone there's no hill beside WOOPER, so they pull up on the bank and TAUROS trots off again)
let greeting = null; // (the opening's camera, js/greet.js)
const rideSizes = (w) => ({ waterY: L.waterY, k: L.k, def: SPRITES.wooper, wooper: { w: SPRITES.wooper.w * w.s, h: SPRITES.wooper.h * w.s, s: w.s } });
function startRodeo() {
  if (L.together) endTogether();
  settleEntry();
  const w = L.wooper, e = L.entry = { rodeo: true, t: -1, held: 0, home: Math.max(10, L.bankEnd * cw * 0.45), size: 0.7, dust: [] };
  sizeRodeo(e);
  Object.assign(w, { x: -e.ww * 4, face: 1, vx: 0, vy: 0, jy: 0, air: false, hop: 0, trick: null, act: null, target: null, sleep: false, happy: 0, emote: null, script: {} });
  // (the birds keep out of the way till it's over, and on a phone QUAGSIRE's under the water)
  const gl = L.gull, al = L.altaria, sb = L.swablu, q = L.quag;
  e.keep = { gull: [gl.x, gl.y], altaria: [al.x, al.y], swablu: [sb.x, sb.y] };
  gl.away = al.away = true; gl.box = al.box = null;
  Object.assign(sb, { reeds: true, perch: false, trick: null, vx: 0, vy: 0, face: -1, x: W + 8, y: L.waterY - 160 * L.k });
  if (L.narrow) Object.assign(q, { vx: 0, dive: null, act: null, happy: 0, shake: 0, dest: null, goTo: null, emote: null, script: { sink: (QUAGSIRE.wet + 30) * q.s, lean: 0 } });
  texan.tauros.led = { x: -W, y: L.waterY, s: e.s, face: 1, st: {}, rot: 0 };
  texan.load();
  try { sessionStorage.setItem("arrived", "1"); } catch { /* storage blocked */ }
  e.cam = greeting = createGreet(canvas.closest(".hero"), settleEntry);
  e.sheet = rideSheet(canvas.closest(".hero"), paintActor);
  e.cam.go({ x: 0, y: L.waterY - e.tall * 0.5, z: e.z }, 0);
}
// Back they come, from the right
function flockIn(e) {
  const gl = L.gull, al = L.altaria, sb = L.swablu, q = L.quag, own = L.lanes, k = L.k;
  if (al.away) Object.assign(al, { away: false, inbound: true, x: W + 10, y: own.altaria[1] + 10 * k, vx: -2.4 * k, vy: 0, face: -1, trick: null, tx: (own.altaria[0] + W - ALTARIA.w * al.s) / 2, ty: own.altaria[1] + 10 * k, wander: 150 });
  if (gl.away) Object.assign(gl, { away: false, dir: -1, x: W + 20, y: e.keep.gull[1], vx: -5 * k, vy: 0, skim: 0, flee: 0, flap: 0, trick: null, swipe: 0 });
  if (sb.reeds) Object.assign(sb, { reeds: false, mode: "drift", vy: 0, tx: (own.swablu[0] + own.swablu[2] - SWABLU.w * sb.s) / 2, ty: own.swablu[1] + 30 * k, wander: 140 });
  if (q.script) Object.assign(q, { script: null, dive: 0 });
}
// (WOOPER's a little smaller once it has the hat on: measured again as they set off)
function sizeRodeo(e) {
  const w = L.wooper, ww = SPRITES.wooper.w * w.s, s = (ww * (L.narrow ? 1.35 : 1.55)) / TAUROS.w, tall = TAUROS.h * s + SPRITES.wooper.h * w.s * 0.7;
  Object.assign(e, { ww, s, tall, z: Math.max(1.25, Math.min(2.5, (0.72 * H) / tall, (0.92 * W) / (TAUROS.w * s))) });
}
function stepRodeo(e) {
  const T = texan.tauros.led, w = L.wooper, k = L.k;
  if (e.t < 0) {
    // (waiting for the change of town to clear, and for TAUROS)
    if ("evolving" in document.documentElement.dataset) return;
    const G = route && texan.hill(route, cw, ch);
    if (!G || !texan.load()) { if (++e.held > 40) settleEntry(); return; }
    sizeRodeo(e); T.s = e.s;
    e.up = !L.narrow; e.from = -TAUROS.w * e.s * 0.5;
    e.brink = e.up ? L.bankEnd * cw - TAUROS.w * e.s * 0.3 : e.home + e.ww * 0.95;
    e.peak = e.up ? (G.walk[0] + G.walk[1]) / 2 : e.brink; e.ground = e.up ? G.top(e.peak) : L.waterY; e.far = e.up ? 0.47 * k : e.s;
    plan(e);
    // (it keeps a little ahead of them, and draws back as they go up)
    e.now = () => e.t - 1 + (running ? Math.min(1, acc / TICK_MS) : 1);
    const eye = (t) => { const { T } = ridePose(e, t, rideSizes(L.wooper)), up = e.up ? smooth(Math.max(0, Math.min(1, (t - e.a + 2) / 9))) * (1 - 0.6 * smooth(Math.max(0, Math.min(1, (t - e.b) / 6)))) : 0; return { x: T.x + 34 * k, y: T.y - e.tall * 0.5 * (T.s / e.s), z: e.z * (1 - 0.2 * up) * (e.up ? 1 + 0.32 * smooth(Math.max(0, Math.min(1, (t - e.b + 3) / 8))) : 1) }; };
    e.cam.follow(() => eye(e.now()));
    e.draw = () => { if (L.entry === e && e.t >= 0) e.sheet?.paint(e, e.now(), e.cam.at(), rideSizes(L.wooper)); };
    e.cam.drawn(e.draw);
  }
  const t = ++e.t, before = e.pose, { T: P, R } = e.pose = ridePose(e, t, rideSizes(w)), feet = (at, dir, big, clods) => { kick(e, t, P.x + TAUROS.w * P.s * at, (P.ground ?? e.ground) - 2, dir, big, clods); };
  Object.assign(T, { x: P.x, y: P.y, s: P.s, rot: P.rot, face: P.face, sx: P.sx, sy: P.sy, st: P.st });
  if (t <= e.a) {
    // (every time it comes down)
    const beat = (p) => Math.floor(p?.T.st.step / Math.PI);
    if (before && beat(before) !== beat(e.pose)) { sfx("hoof"); if (beat(e.pose) % 2) { feet(-0.3, -1, 1.25, 4); feet(0.2, -1, 0.9, 2); } }
    if (t % 3 === 0) feet(-0.34, -1, 0.8);
    if (t === 5) e.cam.hello("Yee-haw! It's WOOPER on TAUROS!");
  } else if (t <= e.b) {
    if (t === e.a + 1) { if (e.up) { sfx("swoop"); for (let i = 0; i < 3; i++) feet(-0.3 + i * 0.16, -1, 1.5, 4); } else feet(0.35, 1, 1.3, 4); }
    if (e.up && t === e.a + 5) L.ripples.push({ x: Math.round(P.x / cw), y: L.waterRow + 2, age: 0, life: 20, size: 1.2 });
    if (!e.up && t < e.b) feet(0.35, 1, 1);
    if (t === e.b) { sfx("hoof"); for (const s of [-1, 1]) for (let i = 1; i < 3; i++) kick(e, t, P.x + s * i * 30 * k, e.ground - 2, s, e.up ? 1.5 : 0.8, e.up ? 4 : 0); }
  } else if (t <= e.c) {
    if (t === e.b + 5) sfx("cry", "wooper");
    if (t === e.b + 18) { sfx("hoof"); feet(0.3, 1, 1.1, 3); feet(0.2, -1, 0.8); }
    if (t === e.c - 1) e.cam.end(1000);
  }
  // (the card may have grown a line since: WOOPER comes home the size that fits under it)
  if (t === e.c) { const was = w.s; fitWooper(); e.size *= was / w.s; e.ww = SPRITES.wooper.w * w.s; }
  if (t === e.d) { flockIn(e); for (const s of [-1, 1]) kick(e, t, R.x + s * e.ww * 0.25, L.waterY - 2, s, 0.8); }
  if (t === e.d + 1) { e.cam.words(); if (!prank()) say("WOOPER rode in on TAUROS! Howdy, y'all!"); }
  if (t >= e.end) settleEntry();
}
// WOOPER's part of it, once TAUROS has moved this tick
function rideWooper(e, w, ww) {
  const sc = w.script, R = e.pose?.R;
  Object.assign(sc, { walk: null, sx: 1, sy: 1, rot: 0, still: false, size: 1, hat: 0, mid: false });
  w.vx = 0; w.target = null; w.act = null; w.face = 1;
  if (!R) { w.x = -ww * 4; return; }
  w.x = R.x - ww / 2; w.jy = Math.min(0, R.y - L.waterY); Object.assign(sc, { rot: R.rot, size: R.size, hat: R.st.hat || 0, mid: !!R.mid, sx: R.sx, sy: R.sy });
  if (e.t === e.d) emote(w, "\u266a", 16);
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
  L.entry = null; e.sheet?.end(); e.cam?.end(320); e.cam?.words();
  if (e.rodeo) {
    for (const [o, at] of [[L.gull, e.keep.gull], [L.altaria, e.keep.altaria]]) if (o.away) Object.assign(o, { away: false, x: at[0], y: at[1] });
    if (L.swablu.reeds) Object.assign(L.swablu, { reeds: false, mode: "drift", wander: 0, x: e.keep.swablu[0], y: e.keep.swablu[1] });
    if (L.quag.script) L.quag.script = null;
    texan.free(e.up ? e.peak : null); Object.assign(L.wooper, { script: null, x: e.home, jy: 0, vy: 0, air: false, face: 1, wait: 30 }); return; }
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
  if (e.rodeo) return stepRodeo(e);
  const q = L.quag, qs = q.script, mid = e.qx + e.qw / 2;
  if (e.t === 17 && e.met === undefined) { e.met = "wooper"; e.n = 0; }
  if (e.t === 21 && e.met === "") { e.met = "quag"; e.n = 0; }
  if (e.met) { meetEntry(e, q, qs, mid); return; }
  if (e.t === 6) e.t = 8; // (no waiting about between steps)
  const t = ++e.t;
  if (t === 26) e.cam.end(950);
  if (t === e.land + 1) e.cam.words();
  if (qs) {
    q.x = e.qx; q.vx = 0; q.turn = true;
    const up = e.up;
    if (e.catch) {
            if (t > 41 && t <= 46) qs.sink = up * (1 - smooth((t - 41) / 5));
      qs.lean = t >= 35 && t < 41 ? -0.16 * Math.sin((Math.PI * (t - 35)) / 6) : 0;
      if (t === 29) quagAct(q, "five", 18);
      if (t === 31) { q.byV = 2.4 * L.k; say("QUAGSIRE caught WOOPER!"); }
      if (t === 42) emote(q, "\u266a", 18);
    } else {
      // (on a phone: it comes up beside the landing and answers with a little splash)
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
  const al = L.altaria, gl = L.gull, p = L.lapras, sb = L.swablu, own = L.lanes;
  if (t === 34 && al.away) {
    Object.assign(al, { away: false, inbound: true, x: W + 10, y: own.altaria[1] + 10 * L.k, vx: -2.4 * L.k, vy: 0, face: -1, trick: null,
      tx: (own.altaria[0] + W - ALTARIA.w * al.s) / 2, ty: own.altaria[1] + 10 * L.k, wander: 150 });
  }
  if (t === 38 && gl.away) {
    const glh = WINGULL.h * gl.s;
    // (in Austin it comes in lower, under the tower's windows and up the far side)
    Object.assign(gl, { away: false, dir: -1, x: W + 20, y: L.waterY - glh * 0.78 - (town().id === "tx" ? 70 : 150) * L.k, vx: -6.5 * L.k, vy: 0, skim: 1, flee: 0, flap: 0, trick: null, swipe: 0 });
  }
  if (t === 41 && p.away) {
    const to = Math.min(p.maxX, Math.max(e.keep.lapras, e.qx + e.qw + 30 * L.k));
    Object.assign(p, { away: false, x: W + 10, face: -1, glide: { t: 0, dur: 60, from: W + 10, to } });
  }
  if (t === 45 && sb.reeds) {
    Object.assign(sb, { reeds: false, mode: "drift", vy: -3 * L.k, tx: (own.swablu[0] + own.swablu[2] - SWABLU.w * sb.s) / 2, ty: own.swablu[1] + 30 * L.k, wander: 140 });
    emote(sb, "\u266a", 16);
  }
  if (t >= 53) { L.wooper.script = null; L.wooper.wait = 30; L.entry = null; }
}

// Each one's moment, with the timeline held: WOOPER hops and says hello, then the water boils up and
// QUAGSIRE comes all the way out of it, and settles to where it'll make the catch
function meetEntry(e, q, qs, mid) {
  const n = e.n++, k = L.k;
  if (e.met === "wooper") {
    if (n === 0) { e.cam.hello("A wild WOOPER appeared!"); sfx("cry", "wooper"); emote(L.wooper, "\u266a", 14); }
    if (n >= HELLO.wooper) e.met = "";
    return;
  }
  const hidden = (QUAGSIRE.wet + 30) * q.s, rest = e.catch ? e.up : 0, OUT = 5;
  q.x = e.qx; q.vx = 0; q.turn = true;
  if (n === 0) { e.cam.go(e.near.quag, 620); sfx("bubble"); }
  if (n < OUT) {
    // (rings, and more and more bubbles, over the very spot)
    if (n % 3 === 0) L.ripples.push({ x: Math.round(mid / cw), y: L.waterRow + 1, age: 0, life: 18, size: 0.8 + n * 0.12 });
    for (let i = 0; i <= n / 2; i++) drop(mid + (Math.random() - 0.5) * e.qw * 0.5, L.waterY, (Math.random() - 0.5) * 1.2 * k, -(1 + n * 0.35) * k);
    qs.sink = hidden;
  } else if (n < OUT + 5) {
    const u = (n - OUT + 1) / 5;
    qs.sink = hidden * (1 - u) ** 2 - 0.1 * QUAGSIRE.wet * q.s * Math.sin(Math.PI * u);
    if (n === OUT) { splash(mid, 16); sfx("cry", "quag"); L.wake = Math.round(mid / cw); q.byV = -2.6 * k; L.wooper.sqV = (L.wooper.sqV || 0) - 0.12; emote(L.wooper, "!", 12); }
    if (n < OUT + 3) for (let i = 0; i < 12; i++) { const d = i % 2 ? 1 : -1, r = Math.random(); drop(mid + d * e.qw * (0.2 + 0.25 * r), L.waterY, d * (1 + 3.4 * r) * k, -(4 + 5.5 * Math.random()) * k); }
    if (n === OUT + 2) e.cam.hello("A wild QUAGSIRE appeared!");
  } else {
    if (n === OUT + 5) { quagAct(q, "wave", 14); L.ripples.push({ x: Math.round(mid / cw), y: L.waterRow + 1, age: 0, life: 24, size: 1.8 }); }
    const down = HELLO.quag - 5;
    qs.sink = n < down ? 0 : rest * smooth(Math.min(1, (n - down) / 5));
  }
  if (n >= HELLO.quag) { e.met = null; e.t = Math.max(e.t, 22); }
}

// WOOPER's part, run once QUAGSIRE has moved this tick (it lands on QUAGSIRE's head)
function entryWooper(w, ww) {
  const e = L.entry, t = e.t, sc = w.script, q = L.quag;
  if (e.rodeo) return rideWooper(e, w, ww);
  Object.assign(sc, { walk: null, sx: 1, sy: 1, rot: 0, still: false });
  w.vx = 0; w.target = null; w.act = null;
  if (e.met) {
    // (two quick hops hello, then it turns to see what's in the water)
    w.x = e.stop; w.jy = 0; w.face = 1;
    const n = e.n - 1, u = (n % 5) / 5;
    if (e.met === "wooper" && n >= 1 && n < 10) { w.jy = -0.2 * SPRITES.wooper.h * w.s * Math.sin(Math.PI * u); sc.sy = u ? 1.05 : 0.9; sc.sx = u ? 0.97 : 1.07; if (!u && n > 1) dust(w.x + ww * 0.5, L.waterY - 2, 1); }
    return;
  }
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
    const filling = (live() ? feel.rain : !rain.snow && rain.amt) > .18;
    if (p.x <= L.bankEnd - 1) {
      if (filling && p.age>7) { put(p.x,L.waterRow,"~",INK.foam); p.age+=2; }
      else put(p.x, L.waterRow, p.age < 26 ? "o" : ".", INK.mud);
    }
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
// Once in a long while one comes (js/legends.js draws it): ARTICUNO freezes the pond over, LUGIA
// rises out of it, SUICUNE runs in over the water and clears it.
// They aren't in the Pokédex and leave the save alone (?legend=articuno, lugia or suicune
// in the address brings one right away)
const LEGENDS = { articuno: ARTICUNO, lugia: LUGIA, suicune: SUICUNE };
// One passes about every 5 minutes (4 to 6, at 12 ticks a second), each as likely. Weather over Ann Arbor
// brings them sooner, and mostly the one whose weather it is: LUGIA a storm, SUICUNE the rain, ARTICUNO snow
const OMEN = { storm: ["lugia", 900, 1700], rain: ["suicune", 1900, 2900], snow: ["articuno", 1700, 2700] };
const LEGEND_WAIT = () => { const o = OMEN[real?.kind]; return o ? rnd(o[1], o[2]) : rnd(2880, 4320); };
const nextLegend = () => { const o = OMEN[real?.kind], all = ["lugia", "articuno", "suicune"]; return o && Math.random() < 0.75 ? o[0] : all[Math.floor(Math.random() * 3)]; };
const legend = { wait: LEGEND_WAIT(), on: null, box: null, ice: 0 };
const stage = createLegends(canvas);
const plateEnd = () => Math.max(0, L.introBox[2] * cw);
const ICE_T = 230;
function callLegend(who = nextLegend()) {
  if (legend.on || legend.coming || document.documentElement.dataset.pelipper === "flying") return;
  const def = LEGENDS[who];
  legend.coming = true;
  // (its art only loads the first time it comes)
  (def.base ? Promise.resolve() : loadCast([def])).then(() => {
    legend.coming = false;
    roll(def);
    if (reduceMotion.matches || !running) { legend.wait = LEGEND_WAIT(); return; }
    legend.on = { who, n: 0, dur: VISITS[who].long, blink: 0 };
    stage.start(who, def, plateEnd(), L.waterY);
    say({ lugia: real?.kind === "storm" ? "The storm is stirring something up..." : "The pond is starting to churn...", suicune: "A cold wind is blowing from the north...", articuno: "It's getting colder..." }[who], true);
    sfx({ lugia: "surf", suicune: "valley", articuno: "sonar" }[who]);
  });
}
function stepLegend(t) {
  if (!legend.on) {
    legend.box = null;
    if (running && !legend.coming && --legend.wait <= 0) callLegend();
    return;
  }
  const o = legend.on, n = ++o.n, name = STATS[o.who][0];
  o.blink = o.blink ? o.blink - 1 : Math.random() < 0.015 ? 2 : 0;
  if (n === VISITS[o.who].card[0]) { say(o.who === "lugia" ? "LUGIA rose out of the pond!" : `A wild ${name} appeared!` + (LEGENDS[o.who].shiny ? " It's shiny!" : ""), true); sfx("cry", o.who); }
  const box = legend.box, w = L.wooper, q = L.quag, lp = L.lapras, mid = box ? box[0] + box[2] / 2 : W / 2;
  // The birds keep out of its way
  if (box) for (const b of [L.gull, L.altaria, L.swablu]) {
    if (b.perch || b.on || !b.box || b.box[0] > box[0] + box[2] || b.box[0] + b.box[2] < box[0] || b.box[1] > box[1] + box[3] || b.box[1] + b.box[3] < box[1]) continue;
    b.vx = (b.vx || 0) + (b.box[0] + b.box[2] / 2 < mid ? -0.5 : 0.5) * L.k;
  }
  // The water moves under it
  if (box && box[1] + box[3] > L.waterY - 60 * L.k && n % 5 === 0 && mid > L.bankEnd * cw) L.ripples.push({ x: Math.round(mid / cw), y: L.waterRow + 1 + (n % 3), age: 0, life: 24, size: 2.2 });
  if (n === VISITS[o.who].hit) {
    // Everyone notices
    if (!w.evolve) {
      if (w.sleep && o.who === "lugia") { w.sleep = false; say("WOOPER woke up!"); }
      if (!w.sleep) { w.hop = 1; emote(w, "!", 22); }
    }
    if (q.dive == null) emote(q, "!", 20);
    if (o.who === "suicune") {
      say("SUICUNE cleared the pond with a touch!"); sfx("shiny");
      if (L.showLapras) emote(lp, "♪", 26);
    } else if (o.who === "lugia") {
      say("LUGIA used AEROBLAST!"); sfx("mega");
      if (q.dive == null && !L.together) { q.dive = 0; q.act = null; sayIdle("QUAGSIRE ducked under the water!"); }
      if (L.showLapras) { emote(lp, "!", 20); lp.byV = 3 * L.k; }
      // The gust sends the other birds tumbling
      for (const b of [L.gull, L.altaria, L.swablu]) if (!b.perch && !b.on) { b.vx = (b.vx || 0) + (b.x < mid ? -4 : 4) * L.k; b.vy = (b.vy || 0) - 2.5 * L.k; }
      if (!L.swablu.perch && !L.swablu.on) emote(L.swablu, "!", 18);
    } else {
      legend.ice = ICE_T;
      say("ARTICUNO used ICY WIND! The pond froze over!"); sfx("shiny");
      if (L.showLapras) { emote(lp, "♪", 26); sayIdle("LAPRAS seems to like the cold."); }
    }
  }
  if (n >= o.dur) {
    say(o.who === "lugia" ? "LUGIA vanished into the clouds." : o.who === "suicune" ? "SUICUNE left with the wind." : "ARTICUNO flew away.");
    endLegend();
  }
}
function endLegend() {
  if (!legend.on) return;
  stage.stop(); legend.on = null; legend.box = null; legend.wait = LEGEND_WAIT();
}
// The ice ARTICUNO leaves on the pond until it melts
/* ---------- PELIPPER brings the resume ---------- */
// Clicking Resume on this page opens the PDF in a new tab, and sends PELIPPER over the pond
// with it: it drops a letter on the bank, and clicking the letter opens the resume again.
// Another Resume click while it's on its way, or while the letter waits, just opens the resume
const RESUME = "assets/nathan-pham-resume.pdf";
const mail = { fly: null, drop: null, btn: null, from: null };
const mailState = (s) => { document.documentElement.dataset.pelipper = s; };
function openResume() {
  const w = window.open(RESUME, "_blank");
  if (w) w.opener = null;
  else location.href = RESUME;
}
// A folded campus letter, with a navy border and a maize wax seal.
const envelope = String.raw`<span class="fold" aria-hidden="true">.---------.
|\_     _/|
|  \<b>(M)</b>/  |
| /'   '\ |
|/_______\|</span>`;
const letter=document.createElement('div');
letter.className='airmail';
letter.innerHTML=envelope;
const mailWidth=()=>Math.max(74,Math.min(92,W*.075));
const mailSpot=()=>[Math.max(14,L.bankEnd*cw*.18),L.waterRow*ch-mailWidth()*.76];
let dexBusy = false; // (SUICUNE's entry, while it's still on its way)
const deliveryReady = loadCast([PELIPPER]);
function callPelipper(from) {
  const start = performance.now();
  const fallback = setTimeout(() => {
    mail.fly = mail.drop = null;
    landMail();
  }, 2820);
  mail.timer = fallback;
  mail.from = from;
  mailState("flying");
  // (with motion reduced, or the pond paused, the letter is just there: no need to wait for the art)
  if (reduceMotion.matches || !running) { landMail(); return; }
  deliveryReady.then(() => {
    if (mail.timer !== fallback) return;
    if (reduceMotion.matches || !running) { landMail(); return; }
    const s = (L.narrow ? 0.24 : 0.32) * L.k;
    mail.fly = { s, w: PELIPPER.w * s, h: PELIPPER.h * s, start, dur: 2180, dropped: false };
    sfx("cry", "pelipper");
    say("PELIPPER is flying over with something!", true);
  });
}
function stepMail(t) {
  const f = mail.fly;
  if (f) {
    // In from the right, high over everyone, letting go of the letter over the bank
    const n = Math.min(f.dur,performance.now()-f.start), progress=n/f.dur;
    const glide=progress+.046*Math.sin(Math.PI*progress);
    const x=W+20-(W+40+f.w)*glide;
    const low = Math.min(H*.67,L.waterRow*ch-f.h-38);
    const y = H*.135+(low-H*.135)*(.5-.5*Math.cos(Math.PI*progress))*.62 + Math.sin(n*.007)*3*L.k;
    actor(PELIPPER, x, y, f.s, { t }, { mid: true, rot: Math.sin(n * 0.008) * 0.05 });
    if (!f.dropped && x + f.w * 0.3 <= mailSpot()[0]+mailWidth()*.85) {
      f.dropped = true;
      letter.style.width=mailWidth()+"px";
      canvas.parentElement.append(letter);
      mail.drop = { x0: x + f.w * 0.3-mailWidth()*.5, y0: y + f.h * 0.6, start: performance.now(), end: f.start + 2580 };
    }
    if (n >= f.dur) mail.fly = null;
  }
  const d = mail.drop, [lx, ly] = mailSpot();
  if (d) {
    // The letter flutters down onto the bank
    const u = Math.min(1,(performance.now()-d.start)/Math.max(1,d.end-d.start));
    d.y = d.y0 + (ly-d.y0)*u*(.45+.55*u);
    d.x = d.x0 + (lx-d.x0)*u + Math.sin(u*Math.PI*2)*Math.min(20,12*L.k);
    letter.style.transform="translate3d("+d.x+"px,"+d.y+"px,0) rotate("+(Math.sin(u*Math.PI*2)*17)+"deg)";
    if (u >= 1) { mail.drop = null; landMail(); }
  }
  if (mail.btn) placeMail();
}
// (the button over the letter, at least 44px across so it's easy to tap)
function placeMail() {
  const [x,y]=mailSpot(), w=mailWidth();
  Object.assign(mail.btn.style,{left:x+"px",top:y+"px",width:w+"px",height:Math.max(44,w*.68)+"px",pointerEvents:"auto"});
}
function landMail() {
  letter.remove();
  clearTimeout(mail.timer);
  mail.timer = null;
  if (mail.btn) return;
  mailState("letter");
  const b = mail.btn = document.createElement("button");
  b.type = "button";
  b.className = "mail";
  b.innerHTML = `<span class="paper" aria-hidden="true">Nathan Pham<br>Résumé PDF</span>${envelope}`;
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
  // (the link itself opens the PDF; PELIPPER is only the delivery)
  if (document.documentElement.dataset.pelipper === "ready") callPelipper(a);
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
// the rock always answers. The latest ping is kept ("echo") for the replay on the Projects page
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

// The latest ping, for the Projects page's replay
function keep(r) {
  const b = deepBox(), c = chinAt(r.t0), rock = rockAt();
  const rec = {
    v: 1, when: Date.now(), w: Math.round(W), top: Math.round(L.waterY), floor: Math.round(Math.min(H, L.floor)), left: Math.round(b.x0),
    o: [Math.round(r.x), Math.round(r.y)], rock: [Math.round(rock.x), Math.round(rock.y)], step: +(SONAR * cw).toFixed(2), max: Math.round(r.max),
    body: [Math.round(c.w), Math.round(c.h)], pre: r.pre, path: r.path, hit: r.hit, near: r.near || null, rockAt: r.rockAt,
  };
  document.dispatchEvent(new Event("sonarrecord"));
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

const actorKeys = ["wooper", "altaria", "gull", "swablu", "lapras", "quag"];
function actorAvailable(key) {
  return (key !== "lapras" || L.showLapras) && (key !== "wooper" || !L.wooper.evolve);
}

function whoAt(p) {
  return actorKeys.find(key => actorAvailable(key) && hit(L[key].box, p)) || null;
}

registerPondTargets(() => {
  if (!L || L.entry) return [];
  const rect = canvas.getBoundingClientRect();
  const targets = actorKeys.filter(actorAvailable).map(key => L[key].box).filter(Boolean);
  if (sonarBtn && getComputedStyle(sonarBtn).visibility === "visible") {
    const { x, y } = aim();
    targets.push([x - 12, y - 12, 24, 24]);
  }
  if (legend.on && legend.box) targets.push(legend.box);
  return targets.map(([x, y, w, h]) => {
    const left = x + rect.left, top = y + rect.top;
    return { left, top, width: w, height: h, element: canvas };
  });
});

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

function drawIce() {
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
      if (d>=60 && d<80 && d%4===0 && running && !reduceMotion.matches) {
        const x=(q.x+qw*.5)/cw;
        L.ripples.push({ x:x+Math.sin(d)*3, y:L.waterRow+1, size:.2+(d-60)*.022, age:0, life:7 });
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

  if (town().id === "tx" && route) texan.herd(L, { W, H, cw, ch, t, pointer, still: !!L.entry, route, night: phase === "night", dusk: phase === "dusk", rain: rain.amt > 0.25, wind: real ? Math.min(1, (real.now?.wind || 5) / 20) : 0.3 });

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
    const ws = w.s * pulse * (sc?.size || 1);
    const stepping = (moving && !w.air) || (sc != null && sc.walk != null);
    const swing = stepping && !(sc && sc.still);
    const bounce = swing ? Math.abs(Math.sin(w.ph)) * (running ? 8 : 5) * L.k : 0;
    const wy = L.waterY - (SPRITES.wooper.h - 2) * ws + w.jy - bounce;
    const mood = w.happy > 0 ? "happy" : w.sleep ? "sleep" : "";
    w.box = actor(SPRITES.wooper, w.x - (SPRITES.wooper.w * (ws - w.s)) / 2, wy, ws,
      { t, blink: (w.blink > 0 || w.sleep || (a && a.name === "yawn" && a.t > 4 && a.t < a.dur - 4)) && !glow, mood, walk: stepping ? w.ph : null, hat: sc?.hat || 0, ...pose, ...(evolved && w.happy > 0 ? { up: 1, wave: 1 } : {}) },
      { rot: (swing ? Math.sin(w.ph) * (running ? 0.07 : 0.05) : wrot) + w.lean + trickRot, mid: !!trickRot || !!sc?.mid, flip: w.face < 0, glow, sy: (1 - sq + breath) * wsy, sx: (1 + sq * 0.7 - breath * 0.6) * wsx });
  }

  // The sky: where the birds may fly
  const top = L.narrow ? L.flyTop : 60;
  const heads = [L.waterY - 150 * L.k, L.quag.y - 8 * L.k];
  if (L.showLapras) heads.push(L.lapras.y - 8 * L.k);
  const floor = Math.max(top + 20, Math.min(...heads));
  const left = L.narrow ? 10 : W * 0.42;
  const sb = L.swablu, gl = L.gull, al = L.altaria;
  const sbw = SWABLU.w * sb.s, sbh = SWABLU.h * sb.s;
  const glw = WINGULL.w * gl.s, glh = WINGULL.h * gl.s;
  const alw = ALTARIA.w * al.s, alh = ALTARIA.h * al.s;

  // (each in its own stretch of it, so nobody's in front of anybody, the words or the tower)
  const own = L.lanes, pickIn = ([x0, y0, x1, y1], w, h, low) => [x0 + Math.random() * Math.max(0, x1 - x0 - w), y0 + Math.random() * Math.max(0, Math.min(low, y1 - h) - y0)];
  // (over the top of the tower, on the way past it)
  const overTower = (o, w, h) => { const [a, y, b] = own.tower; if (o.x + w > a - 30 * L.k && o.x < b + 30 * L.k && o.y + h > y && (o.x + w < a) !== (o.tx + w < a)) { o.vy -= 0.5 * L.k; o.vx *= 0.93; } };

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
        sb.mode = r < 0.2 && !L.narrow ? "follow" : r < 0.5 && seat() ? "perch" : "drift";
        [sb.tx, sb.ty] = pickIn(own.swablu, sbw, sbh, bottom);
        sb.wander = 170 + Math.random() * 200;
        if (sb.mode === "follow" && Math.random() < 0.5) sayIdle("SWABLU is tagging along after ALTARIA.");
      }
      if (sb.mode === "follow") {
        sb.tx = al.x + alw / 2 - al.face * (alw * 0.68 + sbw * 0.62) - sbw / 2;
        // (as near as its own stretch goes)
        sb.tx = Math.max(own.swablu[0], Math.min(own.swablu[2] - sbw, sb.tx));
        sb.ty = Math.max(own.swablu[1], Math.min(bottom, own.swablu[3] - sbh, al.y + alh * 0.35));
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
      if (r < 0.4 && skyRoom(sb, sbw, R, sb.face, own.swablu[1], own.swablu[0]) && sb.x + sbw / 2 + sb.face * R < own.swablu[2] - sbw / 2) { startTrick(sb, "loop", 26, R); sayIdle("SWABLU did a loop-the-loop!"); }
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
      overTower(sb, sbw, sbh);
      sb.x += sb.vx; sb.y += sb.vy;
      if (L.narrow && sb.y < top - 10 * L.k) { sb.y = top - 10 * L.k; sb.vy = Math.max(0, sb.vy); }
      if (sb.mode !== "perch" && sb.y > bottom + 20 * L.k) { sb.y = bottom + 20 * L.k; sb.vy = Math.min(0, sb.vy); }
    }
    if (Math.abs(sb.vx) > 0.4 && !(sb.trick && sb.trick.name === "loop")) sb.face = sb.vx > 0 ? 1 : -1;
    if (!sb.perch && sb.mode !== "perch") beside(sb, sbw, sbh);
    sb.box = actor(SWABLU, sb.x, sb.y, sb.s, { t, ph: sb.ph, amp: sb.amp, fold: sb.perch ? 1 : 0, blink: Math.random() < 0.02 },
      { flip: sb.face > 0, mid: true, rot: sbT && sbT.rot ? sbT.rot : sb.perch ? 0 : Math.max(-0.16, Math.min(0.16, sb.vx * 0.05 + sb.vy * 0.03 * sb.face)),
        sx: sbT ? sbT.sx : 1, sy: sbT ? sbT.sy : 1 });
  }

  // Wingull riding the wind across the sky: a glide that slowly sinks, bursts of wingbeats
  // that climb, and now and then a dive to skim the water
  bottom = Math.max(top, floor - glh);
  const high = own.gull[1], low = Math.min(bottom, high + (L.narrow ? 14 : 46) * L.k);
  if (gl.away) gl.box = null;
  else if (!carry("gull", { bottom, left, top })) {
    if (gl.flee > 0) gl.flee--;
    if (near(gl, 80) && !gl.flee) { gl.flee = 40; gl.flap = 30; gl.skim = 0; emote(gl, "!", 14); }
    if (!gl.skim && !gl.flee && !gl.trick && !gl.swipe && Math.random() < 0.0035) {
      const R = 55 * L.k;
      if (Math.random() < 0.55) { // (under, not over: it's up by the links already, so only where there's nobody below)
        const clear = [al, sb].every((o) => !o.box || o.box[0] > gl.x + glw + R + 20 || o.box[0] + o.box[2] < gl.x - R - 20) && (gl.x + glw + R < own.tower[0] || gl.x - R > own.tower[2]);
        if (clear && !L.narrow && gl.x - R > left && gl.x + R < W - glw && gl.y + 2 * R < bottom) { startTrick(gl, "loop", 28, R); gl.trick.down = true; sayIdle("WINGULL looped the loop on the wind."); } }
      else startTrick(gl, "roll", 14);
    }
    if (!gl.skim && !gl.flee && !gl.trick && !gl.swipe && Math.random() < 0.008) {
      const ahead = gl.x + gl.dir * (120 + Math.random() * 160) * L.k;
      const clear = !["quag", "lapras"].some((key) => { const b = spanOf(key); return b && b[0] < ahead + glw + 40 * L.k && b[1] > ahead - 40 * L.k; });
      if (clear && ahead > Math.max(left, L.bankEnd * cw) && ahead < W - glw - L.signW) gl.skim = 1;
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
    else if (Math.random() < 0.006 || gl.y > low - 10 * L.k) gl.flap = 10 + rnd(0, 8);
    // (it comes about before the words)
    if (!L.narrow && gl.dir < 0 && !gl.swipe && !gl.trick && gl.x < own.gull[0] + 16 * L.k && gl.y < L.introBox[3] * ch) gl.dir = 1;
    const speed = (gl.flee > 0 ? 7 : gl.skim || gl.swipe ? 4.2 : gl.flap > 0 ? 3.4 : 2.6) * L.k;
    const glT = gl.trick ? doTrick(gl, gl.dir) : null;
    if (gl.trick && (gl.flee || gl.skim || gl.swipe)) gl.trick = null;
    if (glT && glT.rot) beat(gl, 0.95, true, 0.3);
    else {
      gl.vx += (gl.dir * speed - gl.vx) * 0.12;
      const glLift = beat(gl, 0.95, gl.flap > 0 || gl.flee > 0, 0.25);
      if (gl.skim) gl.vy = gl.vy * 0.88 + (skimY - gl.y) * 0.025;
      else if (!gl.swipe) gl.vy = (gl.vy + (0.07 - glLift * 0.95 - (gl.flee > 0 ? 0.3 : 0)) * L.k) * 0.93;
      // (back up to its own height, after a dive)
      if (!gl.skim && !gl.swipe && gl.y > low) { gl.vy -= Math.min(0.5, (gl.y - low) / (90 * L.k)) * L.k; gl.flap = Math.max(gl.flap, 3); }
      gl.x += gl.vx; gl.y += gl.vy;
    }
    if (gl.y < high && !glT?.rot) { gl.y += (high - gl.y) * 0.3; gl.vy = Math.max(0, gl.vy); }
    // Climbing over the intro text instead of flying through it
    if (!L.narrow && !gl.skim && !gl.swipe && gl.x < left && gl.y > L.introTop - glh - 10) gl.vy -= 0.6 * L.k;
    // (on a phone there's less sky: it's a while till it comes by again)
    if (L.narrow && (gl.x < -glw - 60 || gl.x > W + 60) && (gl.off = (gl.off ?? 150) - 1) > 0) { gl.x -= gl.vx; gl.vy = 0; gl.y = high; }
    else if (gl.x < -glw - 60 || gl.x > W + 60) {
      gl.off = 150 + Math.random() * 120;
      gl.dir = L.narrow && Math.random() < 0.5 ? 1 : -1;
      gl.x = gl.dir < 0 ? W + 40 : -glw - 40;
      gl.y = high + Math.random() * Math.max(4, low - high);
      gl.vx = gl.dir * 2.6 * L.k; gl.vy = 0; gl.flee = 0; gl.skim = 0; gl.trick = null; gl.swipe = 0;
    }
    beside(gl, glw, glh);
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
      if (Math.random() < 0.5 && skyRoom(al, alw, 60 * L.k, al.face, own.altaria[1], own.altaria[0])) startTrick(al, "loop", 34, 60 * L.k);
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
        [al.tx, al.ty] = pickIn(own.altaria, alw, alh, bottom);
        al.wander = 150 + Math.random() * 170;
      }
      // (on a phone it makes room for SWABLU on QUAGSIRE's head)
      if (L.narrow && sb.mode === "perch") { al.tx = W - alw * 0.94; al.ty = own.altaria[1]; }
      // Leaning into the air: it banks gently toward where it's going
      const ax = Math.max(-0.07, Math.min(0.07, (al.tx - al.x) * 0.0016)) * L.k;
      al.vx = (al.vx + ax) * 0.975;
      const climbing = al.y > al.ty + 8 * L.k || al.vy > 0.7 * L.k;
      const alLift = beat(al, 0.3, climbing || al.sing > 0, 0.1);
      al.vy = (al.vy + (0.035 - alLift * 0.9) * L.k) * 0.95;
      if (gem.n > 12 && gem.n < 36) { al.vx *= 0.6; al.vy *= 0.6; } // (it hangs there while it changes)
      if (al.x < own.altaria[0]) al.vx += 0.12 * L.k;
      if (al.y < own.altaria[1] && !al.trick) al.vy += 0.05 * L.k;
      overTower(al, alw, alh);
      al.x += al.vx; al.y += al.vy;
      if (al.y > bottom) { al.y = bottom; al.vy = Math.min(0, al.vy); }
      if (al.y < top - 20 * L.k) { al.y = top - 20 * L.k; al.vy = Math.max(0, al.vy); }
      if (al.inbound) al.inbound = al.x > W - alw;
      else al.x = Math.max(left - 20, Math.min(W - alw + 20, al.x));
      if (!al.inbound) beside(al, alw, alh);
      if (Math.abs(al.vx) > 0.25 * L.k) al.face = Math.sign(al.vx);
      alRot = Math.max(-0.14, Math.min(0.14, al.vx * 0.04 + al.vy * 0.05 * al.face));
    }
    const mp = megaPose(gem.n), big = (gem.n > 0 && megaPose(gem.n - 1).changed) !== gem.on, def = big && MEGA_ALTARIA.base ? MEGA_ALTARIA : ALTARIA, als = al.s * (def === ALTARIA ? 1 : 1.16);
    const puff = def === ALTARIA ? 0 : stroke(al.ph || 0) * 0.035;
    al.box = actor(def, al.x - (def.w * als - alw) / 2, al.y - (def.h * als - alh) / 2, als, { t, ph: al.ph, amp: al.amp, sing: al.sing > 0, blink: Math.random() < 0.015 },
      { flip: al.face > 0, mid: true, rot: alRot, sx: (alT ? alT.sx : 1) * (1 - puff) * mp.size, sy: (alT ? alT.sy : 1) * (1 + puff) * mp.size, glow: mp.glow });
  }
  stepGem();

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

// Where an actor's painting can reach: its art and margin, turned and stretched the way
// paintActor draws it (the corners of that box, put through the same steps)
function actorBox(d) {
  const { def, s } = d, opt = d.opt || {}, pad = def.pad || 0, W = def.w * s, H = def.h * s;
  let m = new DOMMatrix().translateSelf(d.x, d.y);
  if (opt.rot) { const py = opt.mid ? H / 2 : H; m.translateSelf(W / 2, py).rotateSelf((opt.rot * 180) / Math.PI).translateSelf(-W / 2, -py); }
  if (opt.sx != null || opt.sy != null) { const ay = opt.mid ? H / 2 : H; m.translateSelf(W / 2, ay).scaleSelf(opt.sx ?? 1, opt.sy ?? 1).translateSelf(-W / 2, -ay); }
  m.scaleSelf(opt.flip ? -s : s, s);
  if (opt.flip) m.translateSelf(-def.w, 0);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [px, py] of [[-pad, -pad], [def.w + pad, -pad], [-pad, def.h + pad], [def.w + pad, def.h + pad]]) {
    const p = m.transformPoint({ x: px, y: py });
    x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y);
  }
  return [x0, y0, x1, y1];
}
// Reading the painting into colored characters (see ascii.js), only around the Pokémon
function sampleActors(list, more) {
  for (const d of list) people.reached(...actorBox(d));
  if (more) people.reached(...more);
  people.sample();
  if (backdrop) return;
  behind.fill(0);
  people.covered((x, y) => { const i = Math.min(rows - 1, ((y + 0.5) * people.ch / ch) | 0) * cols + Math.min(cols - 1, ((x + 0.5) * people.cw / cw) | 0); chars[i] = 32; behind[i] = 1; });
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
    // (over the scenery, the patch's own blades again, solid, in front of whoever's standing in it)
    if (route) {
      if (route.snowRows) continue;
      for (let x = x0; x <= x1; x++) {
        const tall = bladeTall(x, x0, x1), b = live() ? bend(x, 0) : breeze(x) * 0.7;
        for (let r = 0; r * 2 < tall; r++) {
          const over = r ? (inside && Math.abs(x - wc) < 9 && tick % 2 ? (x % 2 ? 1 : -1) : Math.abs(b) > 0.45 ? Math.sign(b) : 0) : 0, at = x + over, y = L.waterRow - 1 - r;
          if (at < 0 || at >= cols) continue;
          const i = y * cols + at, j = ((y * 2 + 1) * cols + x) * 4;
          chars[i] = r * 2 + 1 < tall ? 0x2588 : 0x2584; inks[i] = DIRECT; overRgb[i] = (route.wash2[j] << 16) | (route.wash2[j + 1] << 8) | route.wash2[j + 2];
        }
      }
      continue;
    }
    for (let x = x0; x <= x1; x++) {
      const shake = inside && Math.abs(x - wc) < 9 && tick % 2 ? (x % 2 ? 1 : -1) : 0;
      const b = live() ? bend(x, 0) : breeze(x) * 0.7, pat = Math.abs(b) > 0.3 ? (b > 0 ? "/" : "\\") : "\\|/"[x % 3];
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
      .concat(seasonLines().filter((l) => (town().id === "tx" || snowing() || !/snow/i.test(l)) && (covered() || !/froze/.test(l))), IDLE);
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
for (const d of [...Object.values(SPRITES), EVOLVED]) d.tamed = true;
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
    allShiny = luck.all = false;
    keepShiny(false);
    for (const key of Object.keys(SPRITES)) SPRITES[key].shiny = key === SHINY;
    for (const d of [ARTICUNO, LUGIA]) d.shiny = false;
    say("Everyone went back to normal.", true);
    document.dispatchEvent(new CustomEvent("shinychange", { detail: false }));
    if (SHINY) say(`(The shiny ${STATS[SHINY][0]} was shiny all along.)`);
    return;
  }
  allShiny = luck.all = true;
  keepShiny(true);
  for (const key of Object.keys(SPRITES)) { makeShiny(SPRITES[key]); SPRITES[key].shiny = true; L[key].glint = 14; }
  for (const d of [ARTICUNO, LUGIA]) if (d.base) { makeShiny(d); d.shiny = true; }
  if (!quiet) say("Whoa! Everyone turned shiny!", true);
  document.dispatchEvent(new CustomEvent("shinychange", { detail: true }));
}
// (the menu's Shiny, js/menu.js)
document.addEventListener("shiny-all", () => { if (!L) return; shinyAll(); if (!running) frame(); });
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
  hurt(key);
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
  if (!tag) return;
  let found = null, box = null;
  if (pointer.active && pointer.fine && !grip) {
    // (a legendary has its card up already)
    if (!legend.on || !hit(legend.box, pointer)) for (const key of ["swablu", "gull", "altaria", "wooper", "lapras", "quag"]) {
      if (hit(L[key].box, pointer)) { found = key; box = L[key].box; break; }
    }
  }
  if (!found) { tag.hide(); return; }
  tag.show({ key: found, name: STATS[found][0], lv: level(found), shiny: isShiny(found), xp: ((save.xp[found] || 0) % 3) / 3 }, box, W, [L.introBox[0] * cw, L.introBox[1] * ch, L.introBox[2] * cw, L.introBox[3] * ch]);
}

/* ---------- ALTARIA gives off a glint now and then: click it (or, now and then, by luck) and it
   turns into MEGA ALTARIA for half a minute ---------- */
const gem = { n: -1, on: false, left: 0, wait: 900 };
function megaEvolve() {
  if (gem.n >= 0 || gem.on) return;
  const al = L.altaria;
  if (al.away || !al.box || (grip && grip.key === "altaria")) return;
  gem.n = 0; gem.wait = Infinity;
  (MEGA_ALTARIA.base ? Promise.resolve() : loadCast([MEGA_ALTARIA])).then(() => {
    // (its art didn't load: nothing happens after all)
    if (!MEGA_ALTARIA.img.naturalWidth) { gem.n = -1; gem.on = false; return; }
    if (!running) { gem.n = -1; gem.on = true; gem.left = 380; say("ALTARIA Mega Evolved into MEGA ALTARIA!", true); frame(); }
  });
  al.trick = null; al.sing = 0;
  L.gull.flee = 60; L.swablu.tx = W * 0.4; // (the others give it room)
  say("ALTARIA is gathering light!", true); sfx("mega");
}
function stepGem() {
  if (gem.n >= 0) {
    // (waiting inside the light until its art has arrived)
    if (gem.n === 21 && !gem.on && !MEGA_ALTARIA.base) return;
    gem.n++;
    if (gem.n === 26) {
      STATS.altaria = [gem.on ? "ALTARIA" : "MEGA ALTARIA", STATS.altaria[1]];
      say(gem.on ? "MEGA ALTARIA turned back into ALTARIA." : "ALTARIA Mega Evolved into MEGA ALTARIA!", true);
    }
    if (gem.n >= MEGA) { gem.n = -1; gem.on = !gem.on; gem.left = 380; }
  } else if (gem.on) { if (--gem.left <= 0) gem.n = WANE; }
  else if (--gem.wait <= 0 && !L.entry && !L.together && !L.wooper.evolve && !L.altaria.away && Math.random() < 0.004) megaEvolve();
}
// Its light, painted round it: where ALTARIA is this frame, how far the light reaches, and the painting
function megaShow(now, a) {
  const d = now.find((d) => d.def === ALTARIA || d.def === MEGA_ALTARIA), sub = a - 1, C = LIGHT.altaria;
  if (!d || L.entry) return null;
  const x = d.x + (d.def.w * d.s) / 2, y = d.y + (d.def.h * d.s) / 2, R = L.altaria.s * Math.max(ALTARIA.w, ALTARIA.h) * 0.5, n = Math.max(0, gem.n + sub);
  const glints = gem.n < 0 && !gem.on && !L.altaria.away && !reduceMotion.matches && !(grip && grip.key === "altaria"), far = gem.n >= 0 ? REACH : gem.on ? 1.9 : 1;
  if (gem.n < 0 && !gem.on && !glints) return null;
  return { d, box: [x - R * far, y - R * far, x + R * far, y + R * far], paint(front) {
    if (gem.n >= 0) megaPaint(pg, n, x, y, R, C, front, { wane: gem.on });
    else if (gem.on) { if (!front) megaTrail(pg, tick + sub, x, y, R, L.altaria.face || -1, C); }
    else if (front) hint(pg, tick + sub + 40, x + R * 0.34, y - R * 0.3, R, C);
  } };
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
  // (in Ann Arbor time, the route's scene underneath everything)
  if (route) { chars.set(route.base); inks.set(route.inks); rgb.set(route.rgb); lap.data.set(laid.subarray(lapY * 2 * cols * 4)); }
  else chars.fill(32);
  stepWeather();
  if (showWait > 0 && showNight() && !--showWait) putOnShow();
  if (live()) { heatAndFrost(); windPass(); }
  else if (route && !covered()) {
    for (const cell of route.blades) {
      const sway = breeze(cell % cols);
      if (Math.abs(sway) > .5) chars[cell] = sway > 0 ? 47 : 92;
    }
  }
  skyOnly = !!route;
  drawSky();
  if (!route) drawShore(); // (the route has its own far shore)
  drawClouds();
  drawPassage();
  skyOnly = false;
  drawWater();
  drawGlade();
  drawGlint();
  lakeLife();
  if (town().id === "tx" && route && phase === "dusk" && season !== "winter" && rain.amt < 0.3) { skyOnly = true; texan.bats(L, { cols, tick, ink: light ? INK.eye : INK.line }); skyOnly = false; }
  if (town().id === "tx" && route && phase !== "night" && rain.amt < 0.3) { skyOnly = true; texan.passing(L, { cols, tick, season, ink: light ? INK.eye : INK.line, warm: INK.gold }); skyOnly = false; }
  if (town().id === "tx" && route && phase === "night" && !light && clearSky()) { skyOnly = true; texan.night(L, { cols, tick, season, ink: INK.white, dim: INK.line }); skyOnly = false; }
  drawFlies();
  drawPads();
  if (!route) drawBank();
  if (!route) drawReeds();
  drawRipples();
  drawSurf();
  if (route) drawBlades();
  if (route && route.fadeOn) fadeTick();
  if (live()) drawFalls(); else drawRain();
  drawFog();
  drawBolt();
  drawSeason();
  drawPrints();
  drawIce();
  if (route) { layWash(); washG.putImageData(lap, 0, lapY * 2); }
  baseChars.set(chars); baseInks.set(inks); baseRgb.set(rgb);
  drawnBefore = drawn; drawn = [];
  paintActors();
  // Grass, speech bubbles, droplets: written to their own layer, laid over the Pokémon
  const c = chars, k = inks;
  chars = overChars; inks = overInks;
  overChars.fill(0);
  drawTallGrass();
  drawDrift();
  drawOverlays();
  chars = c; inks = k;
  stepTalk();
  updateTag();
  clearSign();
}
// (anybody passing the signpost, or carried across it, is seen through it)
const signpost = () => document.querySelectorAll(".side--go, .side--rise");
function clearSign() {
  const x0 = W - (W < 520 ? 68 : 122), y0 = L.waterY - 134, y1 = L.waterY - 4;
  const faint = drawn.some((d) => d.x + d.def.w * d.s * 0.88 > x0 && d.x < W && d.y + d.def.h * d.s * 0.88 > y0 && d.y + d.def.h * d.s * 0.12 < y1);
  for (const el of signpost()) el.classList.toggle("is-faint", faint);
}

const pondDirector = director("Pond");
const neighbors = [WOOPER,QUAGSIRE,LAPRAS,SWABLU,WINGULL,ALTARIA];
function playPondPair(list, time) {
  const points = [], actors = [];
  for (const d of list) {
    const i = d.def === MEGA_ALTARIA ? 5 : neighbors.indexOf(d.def);
    if (i===5 && gem.n >= 0) continue;
    if (i===0 && (L.entry || L.together || L.wooper.evolve || L.wooper.sleep)) continue;
    if (i===1 && (L.entry || L.together || L.quag.dive != null)) continue;
    if (i < 0) continue;
    const x = d.x + d.def.w*d.s/2, y = d.y + d.def.h*d.s*.24;
    if (x < 0 || x > W || y < 0 || y > L.waterY + ch) continue;
    points[i]={x,y:d.y+d.def.h*d.s*.5,w:d.def.w*d.s,h:d.def.h*d.s};
    actors[i] = d;
  }
  const {e,t} = pondDirector(time,points,!!(grip || reduceMotion.matches));
  if (!e) return;
  const action=stagePair(e,t,points,{W,H,cw,ch,light});
  for(const id of [e.a,e.b]){
    const d=actors[id],pose=action.poses[id],power=pose.power;
    const opt={...d.opt,rot:(d.opt.rot||0)+pose.r,sy:(d.opt.sy??1)*(1+pose.s),sx:(d.opt.sx??1)*(1-pose.s*.45)};
    if(opt.wet!=null)opt.wet-=pose.y/d.s;
    const st={...d.st};
    if(id===0){st.lift=power*.48;st.tilt=pose.r*.66;if(power>.5)st.mood='happy'}
    if(id===1){st.up=Math.max(st.up||0,power);st.reach=pose.r*2}
    if(id>=3)st.amp=((st.amp??.7)+power*.4)*(1-(pose.fold||0));
    if(pose.fold)st.fold=pose.fold;
    list[list.indexOf(d)]={...d,x:d.x+pose.x,y:d.y+pose.y,st,opt};
  }
  return action;
}

// One frame, a of the way from last tick to this one
function compose(a) {
  if (backdrop) chars.fill(0); // (0: nothing in front of the scenery there)
  else { chars.set(baseChars); inks.set(baseInks); rgb.set(baseRgb); }
  people.clear();
  const before = new Map(drawnBefore.map((d) => [d.def, d]));
  // (close up on their way in, WOOPER and TAUROS have a sheet of their own, js/rodeo.js)
  const near = L.entry?.sheet, now = drawn.filter((c) => !near || (c.def !== TAUROS && c.def !== SPRITES.wooper)).map((c) => between(before.get(c.def), c, a));
  if (near && !L.entry.cam.live()) L.entry.draw?.();
  if (grip && L[grip.key].carry) {
    const d = now.find((d) => d.def === SPRITES[grip.key]);
    if (d) {
      d.x = pointer.x - grip.ox; d.y = pointer.y - grip.oy;
      const wet = wetAt(d.x, d.y, d.def, d.s);
      d.opt = { ...d.opt, wet: wet != null && wet < d.def.h ? wet : undefined };
    }
  }
  const action=playPondPair(now,tick+a);
  const shine = megaShow(now, a);
  for (const d of now) { if (shine && d === shine.d) shine.paint(false); paintActor(d.def, d.x, d.y, d.s, d.st, d.opt); if (shine && d === shine.d) shine.paint(true); }
  sampleActors(now, shine?.box);
  action?.paint((x,y,c,n)=>{if(!inIntro(x,y))putRgb(x,y,c,n)});
  if (fogOn && !backdrop) for (let i = 0; i < fogChars.length; i++) if (fogChars[i] && chars[i] === 32 && !behind[i]) { chars[i] = fogChars[i]; inks[i] = INK.line; }
  for (let i = 0; i < overChars.length; i++) if (overChars[i]) { chars[i] = overChars[i]; inks[i] = overInks[i]; if (route && inks[i] === DIRECT) rgb[i] = overRgb[i]; }

}
function frame() { update(); compose(1); render(); }
// (for the tests: the light show, from any moment of it)
export function showAt(s) { if (!show?.on) putOnShow(); if (s != null) show?.seek(s); return show ? show.at : null; }
// (for the tests: this tick's cells at each step, and the route's, as copies)
export function peek() {
  if (!L) return null;
  compose(1);
  if (backdrop) for (let i = 0; i < chars.length; i++) if (!chars[i]) { chars[i] = baseChars[i]; inks[i] = baseInks[i]; rgb[i] = baseRgb[i]; }
  const out = { cols, rows, cw, ch, waterRow: L.waterRow, bankEnd: L.bankEnd, base: { chars: baseChars.slice(), rgb: baseRgb.slice() },
    over: { chars: overChars.slice(), inks: overInks.slice() }, frame: { chars: chars.slice(), rgb: rgb.slice() }, DIRECT,
    route: route && { chars: route.base.slice(), rgb: route.rgb.slice(), sky: route.sky.slice(), snow: route.snow.slice(), snowRows: route.snowRows, ice: route.ice.slice(), wash: route.wash.slice() },
    drops: (L.fall || []).map((d) => [d.x, d.y, d.drawn ? 1 : 0]), fogBands: fogCells, leaned, feel: { ...feel, want: undefined } };
  return out;
}

function styleFor(i) {
  if (inks[i] !== DIRECT) return palette[inks[i]];
  const key = rgb[i];
  let s = styleCache.get(key);
  if (!s) { s = "#" + key.toString(16).padStart(6, "0"); styleCache.set(key, s); }
  return s;
}

const painting = grid && pondPaint(canvas, {
  size: () => ({ cols, rows, cw, ch }),
  refresh: () => { if (L && !running) frame(); },
  ready: () => L && !grid.lost,
  start: () => { if (L.entry) settleEntry(); release(); },
  complete: () => {
    if (!L?.wooper || reduceMotion.matches || !running) return;
    L.wooper.sleep = false;
    L.wooper.hop = 1;
    emote(L.wooper, "!", 16);
  },
});
if (painting && !backdrop) under.dataset.paintMono = "";
canvas.addEventListener("webglcontextlost", () => painting?.close());

let flashed = "";
// Painting runs of same-colored characters
function render() {
  const paint = painting?.prepare();
  const cursor = painting?.cursor();
  if (cursor) put(cursor.x, cursor.y, "+", INK.white);
  people.monochrome = !!paint;
  if (backdrop) {
    backdrop.clear(); backdrop.letters(baseChars, cols, baseInks, baseRgb, paletteNum, DIRECT, null, chars, paint, paint && painting.stipple);
    if (fogOn) { behind.fill(INK.line); backdrop.letters(fogChars, cols, behind, baseRgb, paletteNum, DIRECT, null, baseChars.map((c, i) => (c === 32 ? chars[i] : 1)), paint); }
  }
  people.render();
  // (a flash of lightning, or the dark of a Mega Evolution's held beat, is behind everyone)
  const flash = bolt.t >= 3 ? (light ? "rgba(255, 255, 255, 0.35)" : "rgba(200, 220, 255, 0.07)") : gem.n > 0 && megaPose(gem.n - 1).held ? "rgba(5, 13, 36, 0.6)" : "";
  if (flash !== flashed) under.style.background = flashed = flash;
  if (grid) { grid.draw(chars, cols, inks, rgb, paletteNum, DIRECT, null, null, paint, paint && !backdrop ? painting.stipple : null); return; }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  let current = "";
  ctx.font = measure.font;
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
  if (document.documentElement.dataset.evolving === "still") return; // (moved already, and covered: js/evolve-town.js)
  let stepped = false;
  while (acc >= TICK_MS) { tick++; acc -= TICK_MS; stepped = true; }
  if (stepped) { const t = performance.now(); update(); timed.up += performance.now() - t; timed.ms += performance.now() - t; }
  if (now - lastPaint < beat60()) return;
  showTime(now);
  lastPaint = now;
  const t0 = performance.now();
  compose(acc / TICK_MS); render();
  if (legend.on) legend.box = stage.draw(legend.on.n + acc / TICK_MS, legend.on.blink > 0);
  const took = performance.now() - t0;
  frameMs += (took - frameMs) * 0.05;
  timed.ms += took; timed.n++;
}
// (for the tests: the average time a frame took, update + compose + render, since the last ask)
let timed = { ms: 0, up: 0, n: 0 };
export function frameTime() { const out = { ms: timed.n ? timed.ms / timed.n : 0, up: timed.n ? timed.up / timed.n : 0, n: timed.n }; timed = { ms: 0, up: 0, n: 0 }; return out; }

/* ---------- Up in the sky (js/side.js) ---------- */
// Who's out and free to carry WOOPER up; who's gone up, and isn't drawn till they're back; and a rest while
// the pond's out of view
const offUp = new Set();
let resting = document.documentElement.dataset.still != null;
document.addEventListener("riders", (e) => {
  if (!L) return;
  const d = e.detail, busy = L.entry || L.together || grip, w = L.wooper;
  if (w.box) d.wooper = { box: w.box, def: SPRITES.wooper };
  for (const key of ["quag", "lapras", "swablu", "gull", "altaria"]) {
    const o = L[key], def = SPRITES[key], up = offUp.has(def);
    if (!o.box || (!up && (busy || o.carry || o.act?.big || (key === "quag" && o.dive != null) || (key === "lapras" && (!L.showLapras || o.away || o.spout)) || o.box[0] < 0 || o.box[0] + o.box[2] > W))) continue;
    d.list.push({ key, name: { quag: "Quagsire", lapras: "Lapras", swablu: "Swablu", gull: "Wingull", altaria: def === MEGA_ALTARIA ? "Mega Altaria" : "Altaria" }[key], def, box: o.box, dir: o.face, lv: level(key), cry: key });
  }
});
document.addEventListener("riding", (e) => { offUp.clear(); for (const key of e.detail) if (SPRITES[key]) offUp.add(SPRITES[key]); if (!running && L) frame(); });
document.addEventListener("pond-rest", (e) => { if (resting === e.detail) return; resting = e.detail; cancelAnimationFrame(rafId); heapsRun(); if (!resting && running) setRunning(true); });

/* ---------- Controls ---------- */
function setRunning(on) {
  running = on;
  pauseBtn.setAttribute("aria-pressed", String(!on));
  pauseBtn.setAttribute("aria-label", on ? "Pause animation" : "Play animation");
  pauseBtn.dataset.state = on ? "playing" : "paused";
  cancelAnimationFrame(rafId); heapsRun();
  if (on && L && !document.hidden && !resting) { last = performance.now(); rafId = requestAnimationFrame(loop); }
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
    startRain(rnd(400, 600), false, real ? real.temp <= 32 : season === "winter" && town().id !== "tx");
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
      ? `(in ${town().name} the sun rises at ${sun.rise} and sets at ${sun.set})`
      : `(by your clock: ${new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })})`),
    `moon: ${sky.moon.name}, ${Math.round(sky.moon.lit * 100)}% lit, ${sky.moon.alt > 0 ? "up" : "below the horizon"}` +
      (sky.kp != null ? ` · Kp ${sky.kp.toFixed(1)}${auroraStrength(sky.kp) ? ", northern lights possible" : ""}` : "")];
  }
});

function tapGlint(x, y) {
  if (!running || reduceMotion.matches) return;
  shine(x, y);
  sparkle(x - 3 * cw, y - ch);
  sparkle(x + 2 * cw, y - 2 * ch);
  if (y >= L.waterY - ch) {
    L.ripples.push({ x: Math.round(x / cw), y: Math.max(L.waterRow, Math.round(y / ch)), age: 0, life: 12, size: 0.7 });
  }
}

// The light show on the UT Tower (js/fireworks.js): by itself once on a clear night in Austin, and again for a click on the Tower
let show = null, showWait = 60;
const tap = matchMedia("(pointer: coarse)").matches ? "Tap" : "Click";
const SHOW_LINES = { start: "The UT Tower went dark. Is something about to happen?", star: "WOOPER: Wooo... it's a star!", over: "WOOPER thinks that's the end of the show.", wrong: "WOOPER was wrong!", end: `What a show! ${tap} the Tower to see it again.` };
const showNight = () => town().id === "tx" && !!route?.sky2 && !!route.tower && phase === "night" && !light && rain.amt < 0.3 && !fogOn && !reduceMotion.matches && !L.entry && !("evolving" in document.documentElement.dataset);
function putOnShow() {
  if (!wash || !showNight() || show?.on) return false;
  show ||= createShow(wash, { sfx, on(what, size) {
    const w = L.wooper;
    if (what === "burst") { if (size >= 1.15 && !w.script && !w.sleep && !w.air) w.hop = 1; return; }
    say(SHOW_LINES[what], true);
    if (what === "start" || what === "wrong") { if (w.sleep) w.sleepT = 1; emote(w, "!", 20); emote(texan.tauros, "!", 20); } else if (what !== "over") emote(w, "♥", 30);
  } });
  show.start(); return true;
}
function showTime(now) {
  if (!show?.on) return;
  if (!showNight()) { show.stop(); return; }
  const box = document.querySelector(".intro")?.getBoundingClientRect(), at = canvas.getBoundingClientRect(), nav = document.querySelector("header, nav")?.getBoundingClientRect();
  show.paint(now, { route, cols, rows, waterRow: L.waterRow, narrow: L.narrow, time: townTime(), wet: isWater, left: box && !L.narrow ? (box.right - at.left) / cw + 2 : 1, top: Math.max(1, (((L.narrow && box ? box : nav)?.bottom || 60) - at.top + 6) / ch) });
}
document.addEventListener("townchange", () => { show?.stop(); showWait = 60; });
document.addEventListener("tower-show", putOnShow); // (js/term.js)

// Five quick taps on the tower: the way into the secret without a keyboard (js/austin.js)
let knocks = [];
const atTower = (p) => { const t = route?.tower, x = p.x / cw, y = p.y / ch, pad = 12 / cw; return !!t && x >= t.x - t.half - pad && x <= t.x + t.half + pad && y >= t.top - 1 && y <= t.foot + 1; };
function knock(p) {
  if (!atTower(p)) { knocks = []; return false; }
  const now = performance.now(); knocks = [...knocks.filter((k) => now - k < 2500), now];
  if (knocks.length < 5) return false;
  knocks = []; document.dispatchEvent(new CustomEvent("town-go", { detail: town().id === "tx" ? "mi" : "tx" }));
  return true;
}

// Poking a Pokémon makes it react; poking open water casts a line (see Fishing)
function poke(e) {
  const p = local(e);
  if (knock(p)) return; // (a bird in front of it doesn't matter)
  // (when something's biting, a click anywhere reels it in)
  if (fish && fish.state === "bite") { tapGlint(fish.x, L.waterY); hook(); if (!running) frame(); return; }
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  if (legend.on && hit(legend.box, p)) {
    const who = legend.on.who;
    stage.card.hit(); sfx("cry", who);
    if (!dexBusy) { dexBusy = true; dexEntry({ suicune: 245, lugia: 249, articuno: 144 }[who]).then((t) => { dexBusy = false; if (t) say(STATS[who][0] + ": " + t, true); }); }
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
    if (gem.n >= 0) return;
    if (!gem.on && running && !reduceMotion.matches && !L.entry && !al.away) { megaEvolve(); meet("altaria"); return; }
    if (!al.trick || al.trick.name !== "loop") { startTrick(al, "loop", 36, 70 * L.k); al.sing = 0; }
    say(`${STATS.altaria[0]} used DRAGON DANCE!`, true); meet("altaria");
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
    if (running && !reduceMotion.matches && !fish) L.touch=p;
    if (!fish && p.x >= shallows()) { ping(p.x, p.y); sonar.aim = { x: p.x, y: p.y }; placeAim(); }
    else {
      L.ripples.push({ x: Math.round(p.x / cw), y: Math.round(p.y / ch), age: 0 });
      if (fish && fish.state === "wait") hook();
      else if (!fish && p.x > L.bankEnd * cw) cast(p.x);
    }
    if (!running) frame();
    return;
  }
  else if (atTower(p) && putOnShow()) { /* (the Tower's own answer) */ }
  else if (town().id === "tx" && texan.lucky(p)) say(pick(["You saw the white squirrel! That's good luck on your next exam.", "The white squirrel looked right at you. That's an A for sure.", "It's the lucky squirrel. WOOPER still has to study."]), true);
  else if (town().id === "tx" && texan.hit(p)) {
    texan.poke(); sfx("hoof");
    say(pick(["TAUROS used STOMP! It mostly hurt the grass.", "TAUROS saw somebody in Oklahoma crimson. It's pawing at the ground.", "TAUROS would like you to know this is its field."]), true);
  }
  else {
    if (running && !reduceMotion.matches) L.touch=p;
    return;
  }
  tapGlint(p.x, p.y);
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
// Heading into the dive: WOOPER jumps in first (see js/tide.js)
document.addEventListener("dive", () => {
  if (L && L.entry) settleEntry();
  const w = L && L.wooper;
  if (!w || w.evolve) return;
  w.sleep = false; w.hop = 1; emote(w, "!", 16);
  if (w.box) splash(Math.min(W - 10, w.box[0] + w.box[2] * 0.8), 8);
  say("WOOPER dove in! Off to the deep...", true);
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
// (paused stays paused from page to page. A refresh starts it all over, moving)
const PAUSED = "paused", refreshed = performance.getEntriesByType("navigation")[0]?.type === "reload";
if (refreshed) try { sessionStorage.removeItem(PAUSED); } catch { /* storage blocked */ }
const wasPaused = () => { try { return !!sessionStorage.getItem(PAUSED); } catch { return false; } };
pauseBtn.addEventListener("click", () => { setRunning(!running); try { running ? sessionStorage.removeItem(PAUSED) : sessionStorage.setItem(PAUSED, "1"); } catch { /* storage blocked */ } });
reduceMotion.addEventListener("change", e => {
  if (e.matches && running) setRunning(false);
});
document.addEventListener("visibilitychange", () => { heapsRun(); if (document.hidden) cancelAnimationFrame(rafId); else if (running) setRunning(true); });
let lastWin = innerWidth + "x" + innerHeight, regrown = 0;
window.addEventListener("resize", () => { if (!L || !canvas.offsetWidth) return; // (out of sight, over in the mountains: it fits itself when it's back)
  const win = innerWidth + "x" + innerHeight, grew = win === lastWin && regrown++ < 3; lastWin = win;
  const again = L.entry && (L.entry.rodeo ? L.entry.t < 0 && startRodeo : (grew || L.entry.t < 0) && startEntry); greeting?.cut(); greeting = null; if (L.entry) settleEntry();
  resize(); sonar.aim = null; placeAim(); if (again) again(); frame(); }); // (only the page grew, as its letters arrived: the opening starts over at the new size)
// (its room can change with the window the same size: a scrollbar going, the page growing. Not measured
// again, the characters would stretch away from their colours)
new ResizeObserver(([e]) => { if (L && e.contentRect.width && Math.abs(e.contentRect.width - W) + Math.abs(e.contentRect.height - H) > 0.6) window.dispatchEvent(new Event("resize")); }).observe(canvas);
document.addEventListener("themechange", () => { if (!L) return; readPalette(); syncRoute(); frame(); });
// The whole pond moves to another town (js/austin.js, behind its scene): nothing of the last one's sky
// or ground comes along, and that town's own weather is laid over it when it answers
document.addEventListener("townchange", () => {
  if (!L) return;
  if (L.entry) settleEntry();
  real = null; early = true; driftInches = settledSnow = 0; lastDrift = tick; feel.want = null; drift.length = 0; rain.on = false; rain.amt = 0;
  bolt.t = bolts.n = 0; bolts.last = -999; bolts.ticks = []; gust.t = 0;
  season = seasonNow(); phase = phaseNow(); talk.queue = [];
  L.lapras.y = L.lapras.in + (town().id === "tx" ? L.lapras.out : 0);
  readPalette(); syncRoute(); lookUp();
  if (town().id === "tx" && running && !reduceMotion.matches && !evolved && !L.wooper.evolve && !legend.on && "evolving" in document.documentElement.dataset && canvas.getBoundingClientRect().bottom > innerHeight * 0.5) startRodeo();
  frame();
});

// (from the hero's top, not the canvas's: that one's moved about while the opening's close up)
function fitWooper() {
  const intro = document.querySelector(".intro"), was = L.woopS;
  L.woopS = woopFit(L.k, L.narrow, L.waterY, intro ? Math.max(0, intro.getBoundingClientRect().bottom - hero.getBoundingClientRect().top - canvas.offsetTop) : 0);
  L.wooper.s *= L.woopS / was;
}
document.addEventListener("coatchange", () => {
  if (!L) return;
  fitWooper(); syncRoute(); frame();
});

// Starting once the mono font is ready, so the grid lines up
Promise.all([document.fonts.load(`10px "JetBrains Mono"`).catch(() => {}), loadCast(), Promise.race([huron(), new Promise((r) => setTimeout(r, 600))]), Promise.race([annArbor(), new Promise((r) => setTimeout(r, 600))])]).then(([, , , wx]) => {
  if (wx) { real = wx; early = true; } // (known already, so the scenery is only worked out once)
  readPalette();
  resize();
  if (SHINY === "lapras" && !L.showLapras) SHINY = "quag"; // (Lapras stays home on phones)
  if (SHINY) { makeShiny(SPRITES[SHINY]); SPRITES[SHINY].shiny = true; }
  tick = 1;
  setRunning(!reduceMotion.matches && !wasPaused());
  say(SHINY === "wooper" ? "A wild WOOPER appeared! It's shiny!" : "A wild WOOPER appeared!", true);
  if (SHINY && SHINY !== "wooper") say(`Huh? A shiny ${STATS[SHINY][0]} is here!`);
  // (still shiny from the secret code earlier this visit)
  let still = false;
  try { still = !!sessionStorage.getItem("shiny") || new URLSearchParams(location.search).get("shiny") === "all"; } catch { /* storage blocked */ }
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
  if (new URLSearchParams(location.search).has("mega")) setTimeout(megaEvolve, 1500);
  // (every time it's opened or refreshed. Coming from another page here has its own way in)
  const how = performance.getEntriesByType("navigation")[0]?.type;
  let arrived = how === "back_forward" || how === "navigate" && document.referrer.startsWith(location.origin);
  try { arrived &&= !!sessionStorage.getItem("arrived"); } catch { /* storage blocked */ }
  if (!arrived && running && !/^#(mountains|sky|stars)$/.test(location.hash) && !asked && lg == null && !new URLSearchParams(location.search).has("evolve")) startEntry();
  painting?.enable();
  document.documentElement.dataset.met = ""; // (the opening's either playing by now or isn't going to, for js/ride.js)
  const weatherDone = () => { weatherSaid = true; tellRiver(); };
  if (new URLSearchParams(location.search).has("rain")) { rain.wait = 0; rain.amt = 1; startRain(rnd(400, 600)); weatherDone(); }
  // (paused, the pond still shows the weather once it's known)
  else annArbor().then((wx) => { setReal(wx); weatherDone(); if (!running) frame(); });
  frame();
});
