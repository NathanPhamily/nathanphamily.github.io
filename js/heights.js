// The two skies: a snowy peak over a sea of cloud, above the pond ("day"), and the Milky Way over Observatory
// Hill, above the river ("night"). Each is a stack of sheets drawn once, a flat colour and a mark a
// cell, that drift and bob; only the sheet of light (trails, twinkling, shooting stars) is drawn as it goes
import { hs, vn, mix, clamp01 as cl } from "./flora.js?v=1260";
import { airNow, dulled, createFalling } from "./air.js";
import { moonAt } from "./sky.js";
import { skyline, balloons, observatory, DAVIS, DRY } from "./austin-places.js";
import { sky as skyOver, behind, tops, CLOUDS } from "./cloudtop.js";
import { hands } from "./burton.js";
import { summit } from "./summit.js";

const { sin, cos, abs, min, max, round, floor, ceil, hypot, PI, random, sqrt } = Math, TAU = PI * 2;
const st = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const fbm = (x, y) => vn(x, y) * 0.55 + vn(x * 2.03, y * 2.03) * 0.3 + vn(x * 4.1, y * 4.1) * 0.15;
const step = (v, n) => round(cl(v) * n) / n;
const R = 1.78; // (the shape both were drawn for; a narrower view sees the middle of them)
const el = (cls) => Object.assign(document.createElement("div"), { className: cls });

// The hours. sky: the blue's, from the top down. high: the same up by the stars. warm: the side the light's
// on. cloud: from shade to light. ink: the marks on it. mul: what the hour does to rock and wood. haze: what
// they fade into. peak: the light on the top of the snow. beam: how much sun comes through
const HOURS = {
  morning: { sky: [[126, 156, 204], [208, 190, 210], [255, 216, 180]], high: [[34, 40, 88], [116, 98, 150], [248, 176, 142]], warm: [255, 196, 152], cloud: [[156, 150, 190], [208, 184, 206], [248, 214, 204], [255, 244, 230]], ink: [120, 96, 142], mul: [1.04, 0.92, 0.98], haze: [236, 200, 198], peak: [255, 196, 170], beam: 0.7 },
  day: { sky: [[112, 168, 212], [164, 203, 226], [224, 234, 234]], high: [[16, 30, 76], [42, 84, 152], [142, 188, 224]], warm: [226, 214, 228], cloud: [[142, 178, 208], [184, 209, 228], [222, 236, 244], [253, 254, 254]], ink: [70, 116, 160], mul: [1, 1, 1], haze: [150, 184, 204], peak: [255, 234, 228], beam: 1 },
  evening: { sky: [[78, 74, 132], [180, 104, 138], [255, 172, 112]], high: [[24, 26, 66], [98, 60, 116], [238, 134, 94]], warm: [255, 142, 92], cloud: [[92, 70, 126], [150, 92, 136], [226, 136, 122], [255, 206, 152]], ink: [70, 40, 92], mul: [0.92, 0.66, 0.82], haze: [198, 118, 130], peak: [255, 170, 122], beam: 0.28 },
  night: { sky: [[12, 20, 46], [24, 38, 74], [54, 74, 114]], high: [[24, 29, 36], [40, 46, 50], [88, 86, 70]], warm: [62, 82, 122], cloud: [[40, 52, 84], [58, 74, 110], [84, 104, 144], [128, 150, 188]], ink: [18, 28, 56], mul: [0.36, 0.45, 0.66], haze: [48, 66, 104], peak: [186, 204, 232], beam: 0 },
};
const DUSK = [[24, 29, 42], [34, 41, 57], [48, 57, 76], [70, 81, 102]], RIDGE = [14, 20, 34];
// The night up there by season: the blue from the top down, and how bright the galaxy is in it (its heart is up in
// summer; in winter you look the other way, out of it)
const ABOVE = { spring: [[[18, 20, 48], [34, 38, 82], [92, 76, 122]], 0.85], summer: [[[12, 20, 46], [24, 40, 82], [66, 82, 128]], 1], fall: [[[20, 20, 46], [42, 38, 78], [116, 78, 104]], 0.9], winter: [[[10, 22, 48], [22, 46, 88], [70, 104, 150]], 0.66] };
const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return r * 0.2126 + g * 0.7152 + b * 0.0722; };

// A sheet of cells, two to a character's height: a colour for each, and marks over them
export function sheet(cols, rows, cw, ch, wrap = 0) {
  const W = new Array(cols * rows), T = new Array(cols * rows), asp = ch / 2 / cw;
  const S = {
    cols, rows, W, T, cw, ch, asp, wrap,
    set(x, y, w, g, col) {
      x |= 0; y |= 0; if (wrap) x = ((x % cols) + cols) % cols;
      if (x < 0 || y < 0 || x >= cols || y >= rows) return;
      const i = y * cols + x; if (w) W[i] = w;
      T[i] = g && g !== " " ? [g, col || mix(W[i], [10, 20, 40], 0.4)] : null;
    },
    // onto a canvas, the whole of it (and the start of it again after its end, if it goes round)
    paint(extra = 0) {
      const dpr = min(devicePixelRatio || 1, 2), wide = cols + extra, c = document.createElement("canvas"), g = c.getContext("2d");
      c.width = round(wide * cw * dpr); c.height = round((rows / 2) * ch * dpr); c.style.width = wide * cw + "px"; c.style.height = (rows / 2) * ch + "px";
      const small = document.createElement("canvas"), k = small.getContext("2d"), im = new ImageData(cols, rows), D = new Uint32Array(im.data.buffer);
      small.width = cols; small.height = rows;
      for (let i = 0; i < W.length; i++) if (W[i]) D[i] = (255 << 24) | (round(W[i][2]) << 16) | (round(W[i][1]) << 8) | round(W[i][0]);
      k.putImageData(im, 0, 0);
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.imageSmoothingEnabled = false;
      for (let x = 0; x < wide; x += cols) g.drawImage(small, x * cw, 0, cols * cw, (rows / 2) * ch);
      g.font = `${cw / 0.6}px "JetBrains Mono", ui-monospace, monospace`; g.textBaseline = "top";
      let was = null;
      for (let y = 0; y < rows; y += 2) for (let x = 0; x < wide; x++) {
        const i = y * cols + x % cols, t = T[i] || T[i + cols]; if (!t) continue;
        if (t[1] !== was) { was = t[1]; g.fillStyle = `rgb(${round(was[0])},${round(was[1])},${round(was[2])})`; }
        g.fillText(t[0], x * cw, (y / 2) * ch);
      }
      return c;
    },
  };
  return S;
}
function tidy(map, cols, rows, times, rx = 1) {
  const n = new Uint8Array(32);
  for (; times > 0; times--) { const f = map.slice(); for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const i = y * cols + x; if (f[i] === 255) continue; n.fill(0); let b = f[i]; for (let q = -1; q <= 1; q++) for (let p = -rx; p <= rx; p++) { const X = x + p, Y = y + q; if (X < 0 || Y < 0 || X >= cols || Y >= rows) continue; const k = f[Y * cols + X]; if (k !== 255 && ++n[k] > n[b]) b = k; } map[i] = b; } }
}
// A heap of cloud on a sheet, in its cells: round tops along a flat foot, lit from the upper left in four steps
export function cloud(S, cx, by, rx, ry, seed, pal, ink, flat = 0.2) {
  const { asp } = S, puffs = [], n = max(5, round((rx / asp / S.rows) * 26));
  for (let i = 0; i < n; i++) { const k = (i + 0.5) / n * 2 - 1, up = sqrt(1 - k * k), r = ry * (0.3 + 0.34 * hs(i, seed)) * (0.5 + up * 0.6); puffs.push([cx + k * rx * 0.88, by - up * ry * (0.3 + 0.34 * hs(i, seed + 3)), r]); }
  puffs.push([cx - rx * 0.16, by - ry * 0.5, ry * 0.5], [cx + rx * 0.3, by - ry * 0.4, ry * 0.4]);
  const inside = (x, y) => {
    if (y > by + ry * flat * (0.4 + 0.6 * vn(x * 0.09, seed))) return false;
    for (const [px, py, r] of puffs) if (((x - px) / asp) ** 2 + (y - py) ** 2 < r * r) return true;
    return false;
  };
  // (four flat tones: each round top light above and shaded below, the whole heap darker toward its foot)
  const x0 = floor(cx - rx * 1.25), x1 = ceil(cx + rx * 1.25), y0 = floor(by - ry * 1.4), y1 = ceil(by + ry * 0.5), w = x1 - x0, h = y1 - y0, map = new Uint8Array(w * h).fill(255);
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    if (!inside(x, y)) continue;
    let own = puffs[0], od = -1; for (const p of puffs) if (((x - p[0]) / asp) ** 2 + (y - p[1]) ** 2 < p[2] * p[2] && p[1] + p[2] * 0.2 > od) { od = p[1] + p[2] * 0.2; own = p; }
    const lx = (x - own[0]) / asp / own[2], ly = (y - own[1]) / own[2], low = (y - by) / ry, l = -ly * 0.62 - lx * 0.24 - low * 0.75 + (vn(x * 0.13 + seed, y * 0.16) - 0.5) * 0.4;
    map[(y - y0) * w + x - x0] = l > 0.72 ? 3 : l > 0.22 ? 2 : l > -0.3 ? 1 : 0;
  }
  tidy(map, w, h, 2, 2);
  for (let i = 0; i < map.length; i++) if (map[i] !== 255) S.set(x0 + i % w, y0 + floor(i / w), pal[map[i]], " ");
}

// kind: "day" or "night". rest: waits for a quiet moment between the parts
export async function createHeights(kind, rest = () => {}) {
  const box = el("heights__scene"), night = kind === "night";
  box.dataset.sky = kind;
  let H, V, cw, ch, cols, rows, f, islands = [], fresh = [], laid = [], drifts = [], stars = [], crest = null, builds = [], light, lit, lg, L, on = false, hung = null, air = airNow(), hour = HOURS[air.hour], pal = hour.cloud, ink = hour.ink;
  const fall = createFalling(), dull = (c, k) => dulled(air, c, k);
  // (for what happens up there now and then, js/sky-events.js: the light going, and the cloud drawing back)
  const dusk = el("heights__dusk"), gloom = el("heights__dusk"); let over = []; const kept = [];
  const X = (u) => 0.5 + (u - 0.5) / f; // (across the scene to across the view, both 0 to 1)

  // depth: how much it lags as the view comes down on it; v0, v1: how far down the view it reaches
  const layer = (canvas, depth, top = 0) => { const d = el("heights__layer"); d.style.setProperty("--d", depth); d.append(canvas); canvas.style.top = top + "px"; laid.push(d); return d; };
  // a strip of cloud that goes by for ever
  function drift(S, depth, top, secs, back) {
    const c = S.paint(cols + 1), d = layer(c, depth, top), way = ["translate3d(0,0,0)", `translate3d(${-S.cols * cw}px,0,0)`];
    const a = c.animate({ transform: back ? way.reverse() : way }, { duration: secs * 1000, iterations: Infinity });
    if (!on) a.pause();
    a.currentTime = random() * secs * 500; drifts.push(a);
    return d;
  }

  // (what was there stays up until the new one's done)
  async function build(w, h) {
    H = h; V = w;
    const size = w < 520 ? 5 : w < 900 ? 5.5 : w < 1600 ? 6.5 : 7;
    cw = size * 0.6; ch = round(size * 1.2); cols = ceil(w / cw); rows = ceil(h / ch) * 2; f = max(0.42, min(1, w / h / R));
    const gone = drifts, before = [...box.children], same = before.length && w + "x" + h === box.dataset.size; box.dataset.size = w + "x" + h;
    air = airNow(); hour = HOURS[air.hour]; pal = (night && air.hour === "night" ? DUSK : hour.cloud).map((c, i) => dull(night || air.hour === "night" ? c : mix(c, CLOUDS[air.season][0], CLOUDS[air.season][1][i] * (air.hour === "day" ? 1 : 0.8)))); ink = night && air.hour === "night" ? RIDGE : dull(hour.ink);
    drifts = []; fresh = []; laid = []; stars = []; L = []; over = [];
    if (night) await drawNight(); else await drawDay();
    if (air.cover > 0.2) { deck(); await rest(); await flotilla(); } if (air.fog) { mist(); await rest(); }
    islands = fresh; hung.append(dusk, light); if (kept.length) layer(el("heights__none"), 0).append(...kept); laid.push(gloom); size2(); fall.set(air, w, h, dark());
    // (a change in the weather comes on slowly, over what was there)
    if (same && on) { const old = el("heights__was"); old.append(...before.filter((d) => d !== fall.box && !d.classList.contains("heights__was"))); box.replaceChildren(...laid, fall.box, old); old.animate({ opacity: [1, 0] }, { duration: 1400, easing: "ease-in-out" }).onfinish = () => { old.remove(); for (const a of gone) a.cancel(); }; }
    else { box.replaceChildren(...laid, fall.box); for (const a of gone) a.cancel(); }
  }
  // The sheet of light, a pixel a cell
  function size2() {
    light.width = cols; light.height = rows; light.style.width = cols * cw + "px"; light.style.height = (rows / 2) * ch + "px";
    lg = light.getContext("2d"); lit = lg.createImageData(cols, rows);
  }
  const U = (x) => 0.5 + (x / cols - 0.5) * f;
  // (whether what's behind the words up there is dark)
  const top = () => air.cover > 0.8 && !night ? mix(pal[1], pal[2], 0.4) : dull(night && air.hour === "night" ? [18, 24, 52] : (night ? hour.high : hour.sky)[0]), dark = () => lum(top()) < 0.19;
  const overhead = () => 1 - st(0.35, 0.95, air.cover);
  // The cloud the weather brings over: a few heaps up top, or a roof of it right across
  function deck() {
    const P = round(cols * 1.3 + 60), span = rows * (ch / 2 / cw) * R, full = air.cover > 0.8 && !night, h = round(rows * (full ? 0.34 : 0.27) / 2) * 2, S = sheet(P, h, cw, ch, 1), n = max(3, round(P / (span * 0.17) * (night ? 0.42 : 0.35 + air.cover * 0.8)));
    const under = pal.map((c, i) => mix(c, night && air.hour === "night" ? [40, 46, 62] : dull(hour.sky[0], 1.5), 0.34 - i * 0.05)).map((c) => { for (let k = 0; k < 40 && (dark() ? lum(c) > 0.12 : lum(c) < 0.27); k++) c = dark() ? c.map((q) => q * 0.95) : mix(c, [255, 255, 255], 0.05); return c; });
    if (full) for (let y = 0; y < h * 0.42; y++) for (let x = 0; x < P; x++) S.set(x, y, under[1]);
    for (let i = 0; i < n; i++) cloud(S, ((i + 0.6 * hs(i, 71)) / n) * P, (full ? 0.44 + 0.36 * hs(i, 72) : 0.36 + 0.4 * hs(i, 72)) * h, (0.1 + hs(i, 73) * 0.08) * span, (full ? 0.42 : 0.3) * h * (0.7 + 0.5 * hs(i, 74)), i + 140, under, ink, 1);
    over.push(drift(S, 0.08, 0, 150 - abs(air.push) * 80, air.push > 0));
  }
  // and what's under it: clouds one after another, going by with the wind at two heights, the nearer ones quicker
  async function flotilla() {
    const span = rows * (ch / 2 / cw) * R, slate = air.kind === "rain" || air.kind === "storm" ? 0.3 : 0;
    for (const [i, [v0, v1, size, many, secs, pale]] of [[0.2, 0.36, 0.055, 7, 120, 0.4], [0.3, 0.52, 0.088, 4, 74, 0.12]].entries()) {
      const P = round(cols * 1.45 + 60), h = round(rows * (v1 - v0 + 0.16) / 2) * 2, S = sheet(P, h, cw, ch, 1), n = max(2, round(many * air.cover * P / (cols * 1.45) * max(0.6, f)));
      const tint = pal.map((c) => mix(mix(c, night && air.hour === "night" ? [40, 46, 62] : dull(hour.sky[1], 1.2), pale), ink, slate * 0.4));
      for (let q = 0; q < n; q++) { const k = 0.75 + 0.6 * hs(q, i + 61); cloud(S, ((q + 0.6 * hs(q, i + 62)) / n) * P, (0.42 + 0.44 * hs(q, i + 63)) * h, size * k * span, size * k * 0.62 * rows * 1.35, q + 170 + i * 20, tint, ink, 0.5); }
      over.push(drift(S, 0.1 + i * 0.1, (round(v0 * rows / 2 - rows * 0.02)) * ch, secs * (1 - abs(air.push) * 0.55), air.push > 0)); await rest();
    }
  }
  // Fog, in long flat banks you can see through
  function mist() {
    const c = mix(pal[2], dull(hour.haze, 0.5), 0.35), rgb = c.map(round).join(" "), veil = el("heights__veil"), stops = [];
    for (let i = 0; i < 7; i++) stops.push(`rgb(${rgb} / ${(0.1 * i * air.fog).toFixed(2)}) ${i * 12 + 8}% ${i * 12 + 20}%`);
    veil.style.background = `linear-gradient(${stops.join()})`; layer(veil, 0.2);
    const P = round(cols * 1.3 + 60), S = sheet(P, rows, cw, ch, 1), n = round(P / rows * 9);
    for (let i = 0; i < n; i++) { const y = round((0.3 + 0.62 * hs(i, 90)) * rows), long = rows * S.asp * (0.22 + 0.4 * hs(i, 91)), x0 = hs(i, 92) * P, tall = 2 + round(hs(i, 93) * rows * 0.018); for (let j = -tall; j <= tall; j++) { const w = long * sqrt(1 - (j / (tall + 1)) ** 2) * (0.8 + 0.2 * hs(j, i)); for (let x = -w; x < w; x++) S.set(floor(x0 + x + j * 3) + P, y + j, c); } }
    over.push(veil, drift(S, 0.2, 0, 200)); over[over.length - 1].firstChild.style.opacity = 0.22 + 0.3 * air.fog;
  }
  // The sun or the moon, a flat disc with the glow round it in steps
  // (on a phone, brought in from off the side, and out from under the sign up there)
  const lower = (v) => (f < 0.7 ? 0.31 : v);
  const inside = (u) => (f < 0.7 ? max(0.5 - f * 0.28, min(0.5 + f * 0.28, u)) : u);
  function orb(S, u, v, r, c, glow, wide, moon) {
    const { W, T } = S, cx = X(u) * cols, cy = v * rows, rr = r * rows, th = moon && 2 * PI * moon.age / 29.53;
    for (let y = max(0, floor(cy - rr * wide)); y < min(rows, cy + rr * wide); y++) for (let x = max(0, floor(cx - rr * wide * S.asp)); x < min(cols, cx + rr * wide * S.asp); x++) {
      const p = (x - cx) / S.asp / rr, q = (y - cy) / rr, d = hypot(p, q), i = y * cols + x;
      if (d < 1) { const edge = moon && Math.cos(th) * sqrt(1 - q * q), lit = !moon || (moon.waxing ? p > edge : p < -edge); W[i] = lit ? (moon && vn(p * 3 + 5, q * 3) > 0.62 ? mix(c, [150, 160, 176], 0.4) : c) : mix(W[i], c, 0.12); T[i] = null; }
      else W[i] = mix(W[i], glow, step(1 - (d - 1) / (wide - 1), 5) * 0.4);
    }
  }

  async function drawDay() {
    const S = sheet(cols, rows, cw, ch), { W, T, set } = S;
    skyOver(S, { hour: air.hour, air, U, dull }); const dim = air.hour === "night", on = { hour: air.hour, air, X, U, f, dull, rest };
    await rest();
    // (at night, the stars; toward either end of it, the last of them)
    const many = { night: 0.03, evening: 0.007, morning: 0.003 }[air.hour] * overhead();
    if (many > 0.0005) for (let y = 0; y < rows * 0.72; y++) for (let x = 0; x < cols; x++) { const h = hs(x * 1.7, y * 3.3), i = y * cols + x; if (h > many * (1.2 - y / rows)) continue; const q = h / many, c = hs(x, 3) > 0.7 ? [190, 214, 255] : [255, 250, 232]; if (q < 0.16) { W[i] = mix(W[i], c, 0.8); if (stars.length < 110) stars.push([i, random() * 60, 0.4 + random() * 0.6]); } else if (!(y & 1)) set(x, y, null, q < 0.28 ? "+" : q < 0.5 ? "*" : ".", mix(W[i], c, q < 0.5 ? 0.9 : 0.55)); }
    if (air.cover < 0.85) { if (dim) orb(S, f < 0.7 ? 0.62 : 0.79, lower(0.2), 0.052, [246, 242, 222], [150, 176, 214], 3.6, moonAt()); else if (air.hour !== "day") orb(S, f < 0.7 ? 0.64 : 0.83, 0.5, 0.072, air.hour === "morning" ? [255, 246, 214] : [255, 226, 158], hour.warm, 4); }
    await rest();
    if (air.tx) skyline(S, { X, cols, rows, hour, look: air.hour, dull, fog: air.fog, stars });
    else await behind(S, { ...on, cloud, pal, ink, span: rows * S.asp * R });
    L.push(layer(S.paint(), 0)); hung = layer(el("heights__none"), 0);
    await rest();
    // far cloud going by, whoever's tall enough to come up through it, and the sea of cloud
    const P = round(cols * 1.35 + 60), FAR = pal.map((c) => mix(c, mix(pal[1], dull(hour.haze), 0.5), 0.45)), span = rows * S.asp * R, off = round(rows * 0.62 / 2) * 2;
    const far = sheet(P, round(rows * 0.23 / 2) * 2, cw, ch, 1), n = max(6, round(P / (span * 0.125)));
    for (let i = 0; i < n; i++) cloud(far, ((i + 0.3 * hs(i, 6)) / n) * P, (0.745 + hs(i, 3) * 0.02) * rows - off, (0.09 + hs(i, 4) * 0.05) * span, (0.06 + hs(i, 5) * 0.04) * rows, i + 50, FAR, ink, 1);
    drift(far, 0.12, (off / 2) * ch, 420);
    if (air.tx && !dim && !air.fall && !air.fog) drift(balloons(sheet, { cols, rows, span, cw, ch, light: (c, size) => dull(mix(c.map((q, j) => min(255, q * hour.mul[j])), hour.sky[1], size < 0.036 ? 0.3 : 0.06)) }), 0.16, round(rows * 0.07) * ch, 520);
    await rest();
    if (air.tx) {
      const veil = pal[2], under = mix(pal[1], pal[2], 0.3), low = sheet(cols, rows, cw, ch);
      for (let y = floor(rows * 0.9); y < rows; y++) for (let x = 0; x < cols; x++) low.W[y * cols + x] = mix(under, veil, step(st(0.78, 0.9, y / rows + (fbm(U(x) * 7.9, y * 0.1) - 0.5) * 0.09), 5));
      layer(low.paint(), 0.2);
    } else {
      const wood = sheet(cols, rows, cw, ch), face = await tops(wood, on), under = layer(wood.paint(), 0.2);
      clock(under, face);
    }
    await rest();
    const sea = sheet(P, round(rows * 0.26 / 2) * 2, cw, ch, 1), down = round(rows * 0.8 / 2) * 2, SEA = pal.map((c) => mix(c, pal[2], 0.2)), m = max(5, round(P / (span * 0.14)));
    for (let y = round(rows * 0.95) - down; y < sea.rows; y++) for (let x = 0; x < P; x++) sea.set(x, y, SEA[2]);
    for (let i = 0; i < m; i++) cloud(sea, ((i + 0.35 * hs(i, 9)) / m) * P, (0.93 + hs(i, 7) * 0.03) * rows - down, (0.09 + hs(i, 8) * 0.06) * span, (0.09 + hs(i, 6) * 0.05) * rows, i + 80, SEA, ink, 1);
    drift(sea, 0.34, (down / 2) * ch, 260);
    await rest();
    // the clouds somebody can stand on
    const slim = f < 0.7;
    island(slim ? 0.21 : X(0.13), slim ? 0.735 : 0.74, slim ? 0.075 : 0.115, slim ? 0.095 : 0.15, 11, span); island(slim ? 0.77 : X(0.845), slim ? 0.79 : 0.8, slim ? 0.085 : 0.13, slim ? 0.105 : 0.17, 17, span); island(slim ? 0.42 : X(0.47), slim ? 0.93 : 0.955, slim ? 0.1 : 0.16, slim ? 0.095 : 0.15, 21, span);
  }
  // Burton Tower's clock, with the time in Ann Arbor on it
  let dial = null;
  function clock(under, face) {
    dial = Object.assign(document.createElement("canvas"), { width: cols, height: rows }); dial.className = "heights__dial"; dial.style.cssText = `position:absolute;left:0;top:0;width:${cols * cw}px;height:${(rows / 2) * ch}px;image-rendering:pixelated`; under.append(dial); dial.face = face; tell();
  }
  function tell() {
    const now = new Date().toLocaleTimeString("en-US", { timeZone: "America/Detroit", hour12: false, hour: "2-digit", minute: "2-digit" }); if (!dial || (dial.told === now)) return;
    dial.told = now; const g = dial.getContext("2d"), under = hands(dial.face.at, now.split(":").map(Number)); g.clearRect(0, 0, cols, rows); g.fillStyle = "#282e42"; for (const [x, y] of dial.face) if (under(x, y)) g.fillRect(x, y, 1, 1);
  }
  function island(u, v, wide, tall, seed, span) {
    const rx = wide * span, ry = tall * rows, S = sheet(ceil(rx * 2.5), ceil(ry * 1.9 / 2) * 2, cw, ch), cx = S.cols / 2, by = round(ry * 1.4);
    cloud(S, cx, by, rx, ry, seed, pal, ink, 1);
    // (how high its top is, along it)
    const tops = Array.from({ length: S.cols }, (_, x) => { for (let y = 0; y < S.rows; y++) if (S.W[y * S.cols + x]) return (y / 2) * ch; return null; });
    const c = S.paint(), d = layer(c, 0.42), x = u * cols * cw - (S.cols * cw) / 2, y = ((v * rows - by) / 2) * ch;
    c.style.left = x + "px"; c.style.top = y + "px"; c.classList.add("heights__isle");
    const mask = S.W.map((w) => (w ? 1 : 0)), I = {
      c, x, y, w: S.cols * cw, h: (S.rows / 2) * ch, ph: seed, sink: 0, vs: 0, dy: 0,
      top(px) { const i = floor((px - x) / cw), t = tops[max(0, min(tops.length - 1, i))]; return t == null ? null : y + t + this.dy; },
      hit(px, py) { const i = floor((px - x) / cw), j = floor((py - y - this.dy) / ch) * 2; return i >= 0 && i < S.cols && j >= 0 && j < S.rows && !!mask[j * S.cols + i]; },
      push(k) { this.vs += k; },
    };
    fresh.push(I);
  }

  async function drawNight() {
    const S = sheet(cols, rows, cw, ch), { T, set } = S;
    // the band of the galaxy, up from behind the campus: bright cloud with dark lanes through it
    const map = new Uint8Array(cols * rows), glow = new Float32Array(cols * rows), dust = new Float32Array(cols * rows);
    for (let y = 0; y < rows; y++) {
      if (y && y % 40 === 0) await rest();
      for (let x = 0; x < cols; x++) {
        const u = U(x), v = y / rows, up = 0.68 - v, i = y * cols + x, mid = 0.515 + up * 0.16 + (vn(v * 3.2, 5) - 0.5) * 0.045, wd = 0.04 + max(0, up) * 0.115;
        if (v > 0.82 || abs(u - mid) > wd * 3.2) continue; // (nothing of it that far out)
        const q = u * R, wx = fbm(q * 4 + 9, v * 4 + 2) - 0.5, wy = fbm(q * 4 + 60, v * 4 + 31) - 0.5, d = (u - mid) / wd + wx * 0.8;
        const body = Math.exp(-d * d * 0.85), n = fbm(q * 8 + wx * 5 + 11, v * 6 + wy * 5), fine = fbm(q * 26 + 3, v * 20 + wx * 6);
        // (the dark rift, long and ragged, running up the middle and forking)
        const seam = 0.22 + (fbm(3, v * 5) - 0.5) * 1.5, reach = 0.2 + 0.34 * st(0.62, 0.1, v) + (n - 0.5) * 0.9 + (fine - 0.5) * 0.7, dark = cl((reach - abs(d - seam)) * 2.2) * st(0.66, 0.5, v) * (0.6 + fine * 0.6) + st(0.56, 0.75, fbm(d * 1.7 + 20, v * 9 + wy * 3)) * body * 0.45;
        glow[i] = body * (1 - cl(dark) * 0.8); dust[i] = dark;
        map[i] = max(0, min(14, round(cl(body * (0.12 + n * 0.62 + fine * 0.42 + 0.22 * st(0.3, 0.62, v)) - dark * 0.6) * 14)));
      }
    }
    await rest(); tidy(map, cols, rows, 2); await rest();
    // (it's so high up that they show by day as well, and most of the weather's below)
    const seen = { night: 1, evening: 0.72, morning: 0.64, day: 0.58 }[air.hour], clear = 0.7 + 0.3 * overhead(), [deep, band] = ABOVE[air.season], [h0, h1, h2] = hour.high, blue = seen < 1;
    for (let y = 0; y < rows; y++) { if (y && y % 60 === 0) await rest(); for (let x = 0; x < cols; x++) {
      const i = y * cols + x, u = U(x), v = y / rows, k = map[i] / 14, base = mix(mix(deep[0], deep[1], step(v * 1.5, 14)), deep[2], step(st(0.25, 0.75, v), 12) * 0.8);
      const ink = k < 0.45 ? mix(base, [104, 110, 140], (k / 0.45) * 0.8) : k < 0.75 ? mix([96, 102, 132], [186, 172, 164], (k - 0.45) / 0.3) : mix([186, 172, 164], [248, 234, 206], (k - 0.75) / 0.25);
      let w = dust[i] > 0.5 && glow[i] + dust[i] * 0.3 > 0.3 ? mix(ink, [22, 28, 58], min(0.8, step(dust[i], 5) * 0.75)) : ink; w = mix(base, w, clear * band);
      if (blue) { const z = step(cl(v * 1.3 + (fbm(u * R * 1.4, v * 3) - 0.5) * 0.16), 11); w = mix(z < 0.6 ? mix(h0, h1, z / 0.6) : mix(h1, h2, (z - 0.6) / 0.4), w, seen * clear * step(glow[i], 6) * 0.8); }
      w = dull(w);
      const h = hs(x * 1.7, y * 3.3), many = (0.034 + glow[i] * 0.1 + (vn(u * R * 9, v * 9) > 0.6 ? 0.02 : 0)) * (blue ? seen * 0.95 * cl(1.15 - v * 1.5) : 1) * clear * clear;
      set(x, y, w, " ");
      if (h >= many || !many) continue;
      const q = h / many, c = hs(x, 3) > 0.72 ? [190, 214, 255] : [255, 250, 232];
      if (q < 0.09 && v < 0.8 && stars.length < 150 && hs(x, y + 7) > 0.7) stars.push([i, random() * 60, 0.4 + random() * 0.6]);
      if (q < 0.012 && !(y & 1)) set(x, y, mix(w, [255, 255, 255], 0.75), "+", [255, 255, 255]);
      else if (q < 0.3) set(x, y, mix(w, c, q < 0.09 ? 0.7 : 0.3), " ");
      else if (!T[i - (y & 1) * cols]) set(x, y, null, q < 0.36 ? "*" : q < 0.7 ? "." : "'", q < 0.36 ? c : q < 0.6 ? [206, 212, 214] : [142, 152, 162]);
    } }
    if (blue && air.cover < 0.85) orb(S, inside(air.hour === "day" ? 0.72 : 0.2), air.hour === "day" ? lower(0.2) : 0.6, 0.06, air.hour === "evening" ? [255, 220, 150] : [255, 250, 226], air.hour === "day" ? [240, 248, 255] : hour.warm, air.hour === "day" ? 3 : 4.4);
    await rest();
    L.push(layer(S.paint(), 0)); hung = layer(el("heights__none"), 0);
    await rest();
    if (air.tx) {
      // the ridges, each with its rock running down to the left and the starlight along the edges of it
      const BARE = (blue ? DRY.day.map((c) => c.map((q, j) => q * hour.mul[j] * (air.hour === "day" ? 1 : 0.72))) : DRY.night);
      // (and the snow on them: what's in the light goes white first, and in deep snow most of the rest)
      const snowed = blue ? [[132, 160, 196], [172, 196, 222], [238, 244, 250]].map((c) => c.map((q, j) => q * hour.mul[j])) : [[62, 76, 108], [104, 122, 156], [184, 198, 220]], cut = air.lying ? 5.4 - air.lying * 3.6 : air.cold ? 6 : 9;
      const ROCK = BARE.map((c, k) => dull(k >= cut + 1.6 ? snowed[2] : k >= cut + 0.7 ? snowed[1] : k >= cut ? snowed[0] : c)), hazy = dull(blue ? mix(hour.high[2], hour.haze, 0.5) : [58, 60, 62]);
      const ridge = async (pts, seed, lift, dim, depth, more) => {
        const Z = sheet(cols, rows, cw, ch), over = (u) => { let i = 0; while (i < pts.length - 2 && u > pts[i + 1][0]) i++; const [a, b] = [pts[i], pts[i + 1]], k = cl((u - a[0]) / (b[0] - a[0])); return a[1] + (b[1] - a[1]) * k * k * (3 - 2 * k) + (vn(u * 30, seed) - 0.5) * 0.012 + (hs(floor(u * 150), seed) > 0.8 ? -0.005 : 0); };
        const m = new Uint8Array(cols * rows).fill(255), tops = Float32Array.from({ length: cols }, (_, x) => over(U(x)));
        for (let x = 0; x < cols; x++) for (let y = max(0, ceil(tops[x] * rows)); y < rows; y++) { const u = U(x), v = y / rows, d = v - tops[x], run = u * R + v * 0.95, g1 = vn(run * 13 + vn(u * 14, v * 9) * 0.9 + seed, (v - u * 0.5) * 3), g = vn(run * 44 + vn(u * 20, v * 20) * 1.2 + seed, (v - u * 0.5) * 9); m[y * cols + x] = max(0, min(6, round(1.1 + lift + (g1 - 0.46) * 2.6 + (g - 0.5) * 1.5 - d * 3.2 + (d < 0.02 ? 0.8 : 0) + (d < 0.1 && g > 0.7 ? 1.6 : 0)))); }
        await rest(); tidy(m, cols, rows, 1);
        for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const i = y * cols + x, k = m[i]; if (k === 255) continue; const edge = !y || m[i - cols] === 255, l = x ? m[i - 1] : k, w = mix(ROCK[k], hazy, min(0.85, dim + air.fog * 0.35)), rise = tops[min(cols - 1, x + 1)] < tops[max(0, x - 1)]; Z.set(x, y, w, edge ? (rise ? "/" : "\\") : l !== 255 && l !== k && hs(x, y) > 0.55 ? "/" : " ", edge ? mix(w, [190, 196, 200], 0.55) : mix(w, k > 2 ? [8, 9, 16] : [96, 100, 122], 0.35)); }
        more?.(Z, tops); await rest(); layer(Z.paint(), depth);
        return tops;
      };
      const seat = (which) => ((Z, tops) => observatory(Z, which, { X, tops, cols, rows, blue, mul: (c) => dull(c.map((q, j) => min(255, q * hour.mul[j])))}));
      await ridge(DAVIS[0], 5, 0.4, 0.3, 0.1); await rest();
      const tops = await ridge(DAVIS[1], 21, 0.9, 0.08, 0.2, seat(1)); await rest();
      const near = await ridge(DAVIS[2], 33, 0.5, 0, 0.32, seat(2)); await rest();
      crest = (px) => { const i = max(0, min(cols - 1, floor(px / cw))); return (min(tops[i], near[i]) * rows / 2) * ch; };
      // cloud lying in the valleys between, going by
      const P = round(cols * 1.6 + 60), span = rows * S.asp * R, off = round(rows * 0.84 / 2) * 2, low = sheet(P, rows - off, cw, ch, 1), n = max(4, round(P / (span * 0.2)));
      for (let i = 0; i < n; i++) if (hs(i, 40) > 0.2) cloud(low, ((i + 0.5 * hs(i, 41)) / n) * P, (0.965 + hs(i, 42) * 0.05) * rows - off, (0.11 + hs(i, 43) * 0.05) * span, (0.07 + hs(i, 44) * 0.045) * rows, i + 3, pal, ink, 1);
      drift(low, 0.45, (off / 2) * ch, 330);
    } else {
      // what stands along the foot of it
      let under; const [top, face, tall] = await summit({ hour: air.hour, air, X, U, f, dull, rest, sheet: () => sheet(cols, rows, cw, ch), lay: (Z, depth) => { const d = layer(Z.paint(), depth); under ||= d; } }); clock(under, face);
      builds = tall.map(([x, y, w, h]) => [x * cw, y * ch / 2, w * cw, h * ch / 2]);
      crest = (px) => (top[max(0, min(cols - 1, floor(px / cw)))] / 2) * ch;
    }
  }

  /* ---------- The sheet of light ---------- */
  light = document.createElement("canvas"); light.className = "heights__light";
  const beads = new Map(); // cell → [how bright, r, g, b, how fast it goes]
  let shots = [], veil = 0, veilFor = 0, grand = 0, scene = null, n = 0;
  function bead(px, py, r, c, k = 1, fade = 0.93) {
    const rr = max(0.6, r / (ch / 2)), asp = ch / 2 / cw, cx = px / cw, cy = py / (ch / 2);
    for (let y = floor(cy - rr * 1.7); y <= cy + rr * 1.7; y++) for (let x = floor(cx - rr * 1.7 * asp); x <= cx + rr * 1.7 * asp; x++) {
      if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
      const d = hypot((x - cx) / asp, y - cy) / rr, a = d < 0.8 ? k : d < 1.3 ? k * 0.5 : d < 1.7 ? k * 0.22 : 0, i = y * cols + x;
      if (a > (beads.get(i)?.[0] || 0)) beads.set(i, [a, ...c, fade * (0.97 + 0.05 * hs(i, n))]);
    }
  }
  const WHITE = [255, 255, 255];
  // Somebody flying fast leaves a bright broken line of it
  function streak(px, py, r, c = WHITE) { if (vn(px * 0.02 + n * 0.05, py * 0.02) > 0.36) bead(px + (random() - 0.5) * r, py + (random() - 0.5) * r, r * (0.4 + random() * 0.7), c, 0.95, 0.955); }
  function shoot(tx, ty, way, big = 1) {
    const w = cols * cw, x = tx ?? w * (0.25 + random() * 0.6), y = ty ?? H * (0.08 + random() * 0.3), d = way || (random() < 0.5 && x > w * 0.35 ? -1 : x > w * 0.75 ? -1 : 1), q = way ? 0.56 + random() * 0.08 : 0.42 + random() * 0.3, far = min(w, H * 1.4) * 0.34 * big;
    shots.push({ big, x: x - d * cos(q) * far, y: y - sin(q) * far, vx: d * cos(q) * far / 7, vy: sin(q) * far / 7, n: 0 });
  }
  function shine(dt) {
    n++; if (n % 200 === 0) tell();
    const D = lit.data; D.fill(0);
    const put = (i, a, r, g, b) => { const j = i * 4, was = D[j + 3] / 255; if (a <= was) return; D[j] = r; D[j + 1] = g; D[j + 2] = b; D[j + 3] = a * 255; };
    // curtains of light, when ARTICUNO brings them
    veilFor -= dt; veil += ((veilFor > 0 ? 1 : 0) - veil) * min(1, 0.05 * dt);
    const tame = f < 0.7 ? 0.35 : 1; // (gentler where the view's narrow)
    if (veil > 0.02) for (let x = 0; x < cols; x++) {
      const u = U(x); for (const [o, c, hi] of grand ? [[0, [96, 236, 176], 0.24], [2.4, [110, 176, 246], 0.34], [4.1, [232, 128, 190], 0.2]] : [[0, [96, 236, 176], 0.17], [2.4, [110, 176, 246], 0.25]]) {
        const foot = 0.36 + grand * 0.08 + (o > 4 ? 0.02 : o * 0.03) + tame * (0.05 * sin(u * 9 + n * 0.035 + o) + 0.03 * sin(u * 23 - n * 0.05 + o)), fold = 0.5 + 0.5 * sin(u * 46 + sin(u * 13 + n * 0.03) * 3 + o + n * 0.02), tall = hi * (0.5 + 0.7 * fold) * (0.4 + 0.6 * tame);
        for (let y = floor((foot - tall) * rows); y < foot * rows; y++) if (y >= 0) { const k = 1 - (foot - y / rows) / tall; put(y * cols + x, veil * step(k * k * (0.24 + 0.5 * fold), 7) * 0.85, ...mix([176, 120, 226], c, cl(k * 1.7))); }
      }
    }
    scene?.(put, { cols, rows, asp: ch / 2 / cw, cw, ch, f, X, U, n });
    for (const [i, at, big] of stars) { const k = sin(at + n * 0.16 * (0.5 + big)); if (k > 0.55) { put(i, (k - 0.55) * 2.1, 255, 255, night ? 246 : 255); if (k > 0.93 && big > 0.75) for (const o of [-1, 1, -cols, cols]) put(i + o, 0.45, 255, 255, 250); } }
    for (const s of shots) { s.n += dt; for (let k = 0; k < 6; k++) bead(s.x + s.vx * dt * k / 6, s.y + s.vy * dt * k / 6, ch * s.big * (0.24 + 0.4 * sin(min(1, s.n / 8) * PI)), k > 3 ? WHITE : [206, 226, 255], 1, 0.84); s.x += s.vx * dt; s.y += s.vy * dt; }
    shots = shots.filter((s) => s.n < 8);
    for (const [i, b] of beads) { put(i, b[0], b[1], b[2], b[3]); b[0] *= Math.pow(b[4], dt); if (b[0] < 0.07) beads.delete(i); }
    lg.putImageData(lit, 0, 0);
  }

  let rate = 1;
  return {
    box, kind, night, build,
    get islands() { return islands; }, get builds() { return builds; }, crest: (px) => crest?.(px) ?? H, X: (u) => X(u) * V, get slim() { return f < 0.7; },
    streak, shoot, bead, veil(ticks, all = 0) { veilFor = ticks; if (ticks) grand = all; },
    // something painted on the sheet of light, a cell at a time: fn(put, about the sheet), put(cell, how much, r, g, b)
    set scene(fn) { scene = fn; },
    // how much of the light's gone, and how far the weather's drawn back
    dim(k, c = "10 14 40") { for (const d of [dusk, gloom]) { d.style.background = `rgb(${c})`; d.style.opacity = (d === dusk ? k : k * 0.62).toFixed(3); } },
    part(k) { for (const d of over) d.style.opacity = (1 - k).toFixed(3); },
    // where the sun or the moon is, whether it's painted in or not
    get orb() { const eve = air.hour === "evening" || air.hour === "morning", moon = air.hour === "night"; return night ? moon ? { u: f < 0.7 ? 0.62 : 0.78, v: 0.24, r: 0.062, moon, out: 0 } : { u: inside(air.hour === "day" ? 0.72 : 0.2), v: air.hour === "day" ? lower(0.2) : 0.6, r: 0.06, moon, out: air.cover < 0.85 } : { u: moon ? (f < 0.7 ? 0.62 : 0.79) : f < 0.7 ? 0.64 : eve ? 0.83 : 0.79, v: moon || !eve ? lower(0.2) : 0.5, r: moon ? 0.052 : eve ? 0.072 : 0.056, moon, out: (moon || eve) && air.cover < 0.85 }; },
    // a canvas that goes across behind everything near
    pass(c, y, secs, done) { const d = el("heights__layer"), w = parseFloat(c.style.width), back = air.push < 0; c.style.top = y + "px"; d.append(c); hung.after(d); const a = c.animate({ transform: [`translate3d(${back ? V + 10 : -w - 10}px,0,0)`, `translate3d(${back ? -w - 10 : V + 10}px,0,0)`] }, { duration: secs * 1000 }); a.onfinish = a.oncancel = () => { d.remove(); drifts = drifts.filter((o) => o !== a); done?.(); }; if (!on) a.pause(); drifts.push(a); return a; },
    // (and one in front of it all, moving as it's told)
    lay(c, frames, secs, done) { const d = el("heights__layer"); d.append(c); gloom.before(d); const a = c.animate(frames, { duration: secs * 1000, easing: "linear", fill: "both" }); a.onfinish = a.oncancel = () => { d.remove(); drifts = drifts.filter((o) => o !== a); done?.(); }; if (!on) a.pause(); drifts.push(a); },
    // something of somebody else's in the sky itself, behind whoever's about (js/sky-play.js)
    hang(e) { kept.push(e); layer(el("heights__none"), 0).append(e); gloom.before(laid.pop()); },
    get cell() { return [cw, ch]; }, get high() { return H; },
    // the clouds underfoot rise and fall, and give when they're landed on
    float(t, dt) {
      for (const I of islands) { I.vs += (-I.sink * 0.22 - I.vs * 0.24) * dt; I.sink += I.vs * dt; I.dy = sin(t * 0.052 + I.ph) * H * 0.009 + sin(t * 0.021 + I.ph * 1.7) * H * 0.003 + I.sink; I.c.style.transform = `translate3d(${(sin(t * 0.018 + I.ph) * 4).toFixed(2)}px,${I.dy.toFixed(2)}px,0) scale(${(1 + I.sink * 0.0022).toFixed(4)},${(1 - I.sink * 0.0045).toFixed(4)})`; }
    },
    shine,
    get top() { return top(); }, get pal() { return pal; }, get ink() { return ink; }, get dark() { return dark(); }, get air() { return air; }, strike: fall.strike,
    run(want) { fall.run(want); if (on !== want) { on = want; for (const a of drifts) want ? a.play() : a.pause(); } },
    haste(k) { if (k !== rate) { rate = k; for (const a of drifts) a.updatePlaybackRate(k); } },
  };
}
