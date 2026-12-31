import { meadowControls } from "./meadow-controls.js";
// The mountains beside the pond: a river bending through a meadow at the end of the day, with the
// last sun on the peaks. Drawn by the route's rules (js/route.js): a character and a colour for
// each cell over a flat wash, stepped tones, an outline round each shape and few marks inside.
// The scenery is worked out once; the clouds, mist, water, grass and whoever's there move over it
import { createGrid } from "./ascii.js";
import { createMeadow } from "./meadow.js";
import { sfx } from "./sound.js";
import { airNow, airReady, onAir, dulled, createFalling } from "./air.js";
import { createClouds } from "./clouds.js";
import { GRANITE, GRASS, rockAt, rockTone, treeOf, CYPRESSES, BONNET, herd } from "./austin-places.js";

const hs = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const sm = (t) => t * t * (3 - 2 * t);
const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = sm(x - xi), yf = sm(y - yi), a = hs(xi, yi), b = hs(xi + 1, yi), c = hs(xi, yi + 1), d = hs(xi + 1, yi + 1); return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf; };
const fbm = (x, y) => vn(x, y) * 0.55 + vn(x * 2.03, y * 2.03) * 0.3 + vn(x * 4.1, y * 4.1) * 0.15;
const cl = (t) => (t < 0 ? 0 : t > 1 ? 1 : t), st = (a, b, x) => sm(cl((x - a) / (b - a)));
const mix = (a, b, t) => { t = cl(t); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
const pack = (c) => (Math.round(c[0]) << 16) | (Math.round(c[1]) << 8) | Math.round(c[2]);
const code = (s) => s.charCodeAt(0);

// The four times of day. sky: from the top down to the peaks; rock: the peaks from shade to full
// light; far: the haze at their feet; water: far, middle and near. grade: what the hour does to
// everything drawn in the meadow, whose own colours are the evening's
const shift = (m, a, sat) => (c) => { const g = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; return [0, 1, 2].map((k) => Math.max(0, Math.min(255, (g + (c[k] - g) * sat) * m[k] + a[k]))); };
const LOOKS = {
  morning: { sky: [[132, 164, 204], [186, 202, 222], [246, 218, 206], [255, 226, 178]], rock: [[104, 104, 146], [130, 120, 156], [170, 142, 160], [226, 176, 158], [248, 206, 172], [255, 232, 196]], far: [206, 190, 202], mist: [244, 224, 214], cloud: [255, 240, 226], water: [[222, 212, 208], [142, 162, 186], [78, 100, 128]], glint: [255, 244, 228], tip: [240, 224, 160], grade: shift([1.1, 1.16, 1.2], [10, 12, 14], 0.95), fly: 0.35 },
  day: { sky: [[74, 142, 208], [120, 180, 224], [176, 214, 232], [218, 234, 230]], rock: [[86, 104, 136], [104, 122, 148], [132, 144, 158], [168, 172, 172], [206, 206, 196], [246, 246, 238]], far: [160, 188, 206], mist: [226, 236, 236], cloud: [255, 255, 255], water: [[190, 218, 228], [92, 158, 190], [40, 98, 140]], glint: [246, 254, 255], tip: [236, 238, 140], grade: shift([1.12, 1.42, 1.12], [8, 12, 6], 1.3), fly: 0 },
  evening: { sky: [[148, 176, 206], [196, 207, 218], [240, 217, 197], [250, 201, 164]], rock: [[92, 78, 116], [128, 88, 116], [186, 104, 96], [232, 132, 84], [250, 168, 104], [255, 203, 140]], far: [178, 140, 152], mist: [226, 196, 188], cloud: [255, 232, 212], water: [[206, 190, 190], [118, 132, 156], [58, 72, 100]], glint: [252, 238, 226], tip: [226, 198, 118], grade: (c) => c, fly: 1 },
  night: { sky: [[10, 18, 44], [18, 32, 66], [32, 52, 90], [52, 76, 112]], rock: [[26, 36, 66], [34, 46, 78], [46, 60, 94], [70, 88, 122], [100, 120, 152], [150, 168, 192]], far: [44, 62, 96], mist: [92, 116, 148], cloud: [96, 116, 156], water: [[66, 90, 124], [30, 50, 86], [14, 26, 52]], glint: [190, 212, 236], tip: [120, 156, 150], grade: shift([0.36, 0.5, 0.82], [2, 6, 18], 0.62), fly: 1.7 },
};
// What the time of year does to anything green: fresh in spring, gone to straw and rust by fall. (The firs are
// too blue to be caught by it)
const green = (c) => cl((c[1] - Math.max(c[0] * 0.98, c[2] * 1.12)) / 14);
const SEASON = {
  spring: (c) => mix(c, [c[0] * 1.02 + 6, c[1] * 1.13 + 8, c[2] * 1.02 + 6], green(c)),
  fall: (c) => mix(c, [c[1] * 1.12 + 8, c[1] * 0.8, c[2] * 0.66], green(c) * 0.86),
};
// (blossom and turned leaves: shade, light, line)
const BLOOM = { spring: [[[176, 92, 128], [255, 196, 216], [112, 46, 78]], [[190, 116, 146], [255, 224, 234], [120, 58, 88]]], fall: [[[156, 74, 26], [250, 178, 66], [82, 34, 14]], [[148, 48, 28], [240, 122, 58], [80, 22, 14]], [[164, 112, 28], [255, 216, 96], [92, 56, 14]]] };
// The same hour under the weather there is: flatter and greyer the more cloud there is, and hazier in fog
function under(look, air) {
  const L = air.tx ? { ...LOOKS[look], rock: GRANITE[look] } : LOOKS[look], d = (k) => (c) => dulled(air, c, k), all = (list, k = 1) => list.map(d(k)), fog = air.fog * 0.55, grey = d(0.6)(L.far);
  const turn = (air.tx ? GRASS : SEASON)[air.season], fly = L.fly * ({ spring: 0.7, summer: 1.8, fall: 0.5 }[air.season] || 0);
  if (!air.dull && !air.lying && !air.cold) return { ...L, look, air, fly, grade: turn ? (c) => L.grade(turn(c)) : L.grade };
  // (grass that's been cold is dry and pale)
  const g = turn ? (c) => L.grade(turn(c)) : L.grade, flat = shift(air.lying || air.cold ? [1.06, 0.97, 0.94] : [1, 1, 1], [0, 0, 0], (1 - air.dull * 0.4) * (air.lying || air.cold ? 0.62 : 1));
  return { ...L, look, air, sky: all(L.sky).map((c, i) => mix(c, grey, fog * (0.4 + i * 0.2)).map((v) => v * (air.kind === "rain" && look !== "night" ? (look === "day" ? 0.7 : 0.58) + i * 0.08 : 1))), rock: all(L.rock).map((c) => mix(c, grey, fog)), far: grey, mist: d(0.4)(L.mist), cloud: air.fall === "rain" && look !== "night" ? d(1)(L.sky[0]).map((v) => v * 0.62) : d(0.7)(L.cloud), water: all(L.water, 0.8), glint: d(0.4)(L.glint), tip: d(0.8)(L.tip), grade: (c) => d(0.8)(flat(g(c))), fly: air.fall || air.cold ? 0 : fly,
    // (snow by the light there is: white where it's lit, blue in the hollows)
    snow: { morning: [[178, 176, 206], [222, 208, 220], [255, 238, 230]], day: [[176, 200, 224], [214, 228, 240], [250, 252, 254]], evening: [[142, 132, 172], [202, 172, 186], [250, 218, 196]], night: [[62, 80, 116], [88, 108, 146], [130, 152, 188]] }[look].map(d(0.6)) };
}
const STEPS = [0, 0.45, 0.78, 1];
const skyIn = (L, k) => { for (let i = 1; i < 4; i++) if (k <= STEPS[i]) return mix(L.sky[i - 1], L.sky[i], (k - STEPS[i - 1]) / (STEPS[i] - STEPS[i - 1])); return L.sky[3]; };
const MOON = [0.462, 0.15];
const GROUND = [[128, 124, 70], [106, 112, 60], [84, 98, 52], [64, 84, 46], [48, 70, 40], [36, 56, 35], [26, 43, 30], [18, 32, 25]];
// (where NOCTOWL sits: the broken top of an old tree)
const PERCH = [0.84, 0.405];
const MEADOW = 0.47, HAZE = 0.455, RIVER = 0.537, SPRING = 0.476;
// Peaks: where, how high (as a share of the height down), how wide. The tall one stands off centre
const PEAKS = [[-0.09, 0.33, 0.08], [0.02, 0.3, 0.09], [0.115, 0.335, 0.07], [0.3, 0.285, 0.075], [0.365, 0.33, 0.05], [0.47, 0.245, 0.07], [0.545, 0.135, 0.12], [0.6, 0.215, 0.07], [0.665, 0.18, 0.105], [0.735, 0.255, 0.09], [0.86, 0.32, 0.08], [0.95, 0.285, 0.1], [1.08, 0.31, 0.08]];
// The river: where its middle is and how wide, from the far bend down to the near bank. Above that it's a
// stream, one more bend off and out from among the trees
function river(v) {
  if (v < RIVER) { const k = cl((RIVER - v) / (RIVER - SPRING)); return [0.5783 - 0.027 * Math.sin(k * 4.1), 0.012 * (1 - 0.62 * k)]; }
  const t = cl((v - RIVER) / (1 - RIVER));
  return [0.52 + 0.17 * Math.sin(t * 5.6 + 0.35) * Math.pow(1 - t, 0.75) - 0.3 * Math.pow(t, 1.5), 0.012 + 0.17 * Math.pow(t, 0.95) + 0.13 * t * t];
}

// Smoothing a map of steps: each cell takes the commonest step around it, so shapes come out whole,
// with clean edges and no stray cells (255 is nothing there)
function tidy(map, w, h, times, rx = 1) {
  const n = new Uint8Array(12);
  for (; times > 0; times--) {
    const from = map.slice();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (from[i] === 255) continue;
      n.fill(0); let best = from[i];
      for (let b = -1; b <= 1; b++) for (let a = -rx; a <= rx; a++) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const q = from[Y * w + X]; if (q !== 255 && ++n[q] > n[best]) best = q; }
      map[i] = best;
    }
  }
  return map;
}

// view: which part of the valley the screen shows, from `left`, `span` of it wide (a phone sees
// the middle of it, rather than all of it squeezed in). asp: a cell's width over its height
// (in steps: worked out all at once it would hold up whatever else is moving. `rows` counts cells, two to a
// character's height, as in the skies)
function* build(cols, rows, asp, { left, span }, L) {
  const TONES = L.rock, skyAt = (k) => skyIn(L, k); let grade = null;
  // (how much of it is under snow: none, a dusting in the hollows, or all but the tallest grass)
  const { air, snow } = L, tx = air.tx, lying = air.lying, white = (k) => snow[Math.max(0, Math.min(2, k))];
  const n = cols * rows, wide = cols / span, U = (x) => left + (x / cols) * span, X = (u) => ((u - left) / span) * cols;
  const S = { chars: new Uint16Array(n).fill(32), rgb: new Int32Array(n), wash: new Uint8ClampedArray(n * 4), wet: new Uint8Array(n), hot: new Uint8Array(n), sky: new Uint8Array(n), snag: new Uint8Array(n), tips: [], stars: [], U, X, wide };
  const { chars, rgb, wash, wet } = S;
  const set = (x, y, w, g, col) => {
    if (x < 0 || y < 0 || x >= cols || y >= rows) return;
    const i = y * cols + x;
    if (grade) { if (w) w = grade(w); if (col) col = grade(col); }
    if (w) { wash[i * 4] = w[0]; wash[i * 4 + 1] = w[1]; wash[i * 4 + 2] = w[2]; wash[i * 4 + 3] = 255; }
    if (g != null) { chars[i] = code(g); if (col) rgb[i] = pack(col); }
  };
  // Each peak: a ridge winding down from its summit, the side toward the sun lit and the other in
  // shade, with spurs running off it. The tallest thing at a spot is the one you see
  const at = tx ? rockAt : (u) => {
    let c = 0.43, who = null;
    for (const p of PEAKS) {
      const [pu, pv, w] = p, d = Math.abs(u - pu) / w;
      if (d >= 1.6) continue;
      const v = pv + ((0.44 - pv) * Math.pow(d, 0.9)) / 1.25 + (vn(u * 60, pu * 40) - 0.5) * 0.024 * Math.min(1, d * 6);
      if (v < c) { c = v; who = p; }
    }
    return [c, who];
  };
  const toneOf = tx ? rockTone : (u, v) => {
    const [c, p] = at(u);
    if (!p || v < c) return 0;
    const [pu, pv, w] = p, down = (v - pv) / (0.44 - pv);
    const ridge = pu + w * (0.1 * Math.sin(down * 9 + pu * 40) + 0.24 * down * (hs(pu * 90, 1) - 0.35)), side = (u - ridge) / w;
    // (spurs: long folds slanting away from the ridge, their upper faces catching the light)
    const fold = (Math.abs(side) * 2.5 - down * 2.1 + vn(u * 30, v * 12) * 0.55 + 9) % 1, lit = side < 0;
    let k = lit ? (fold < 0.62 ? 5 : 3) : fold < 0.3 ? 3 : 1;
    if (Math.abs(side) < 0.045 + down * 0.03 && down < 0.72) k = lit ? 5 : 4;
    // (the sun's already off the lower slopes)
    const dusk = v + (vn(u * 16, 4) - 0.5) * 0.05 + (lit ? 0 : 0.018);
    if (dusk > 0.375) k = lit && fold < 0.5 ? 1 : 0; else if (dusk > 0.335) k = Math.min(k, 2); else if (dusk > 0.29) k = Math.min(k, 4);
    return k;
  };
  const crest = Float32Array.from({ length: cols }, (_, x) => at(U(x))[0]), top = Int16Array.from(crest, (c) => Math.ceil(c * rows));
  const line = (x, y) => { const l = top[Math.max(0, x - 1)], r = top[Math.min(cols - 1, x + 1)]; return r < y ? "/" : l < y ? "\\" : "-"; };
  const low = Math.ceil((MEADOW + 0.03) * rows), rock = new Uint8Array(cols * low);
  for (let y = 0; y < low; y++) for (let x = 0; x < cols; x++) rock[y * cols + x] = y < top[x] ? 255 : toneOf(U(x), y / rows);
  yield;
  tidy(rock, cols, low, 4, 2);
  yield;
  for (let y = 0; y < low; y++) for (let x = 0; x < cols; x++) {
    const v = y / rows, i = y * cols + x, k = rock[i];
    if (k === 255) { set(x, y, skyAt(v / 0.42), " "); S.sky[i] = 1; continue; }
    let tone = TONES[k];
    if (snow && (lying || air.cold)) { const down = 0.2 + lying * 0.26 + (vn(U(x) * 34, 3) - 0.5) * 0.07 + (k > 2 ? 0.03 : 0); if (v < down && (k > 1 || lying > 0.5)) tone = white(k > 3 ? 2 : k > 1 ? 1 : 0); }
    const w = mix(tone, L.far, (Math.round(st(0.36, HAZE, v) * 4) / 4) * 0.6), l = x ? rock[i - 1] : k, q = x < cols - 1 ? rock[i + 1] : k, edge = y === top[x];
    set(x, y, w, edge ? line(x, y) : tx ? " " : l !== 255 && l < k && k > 2 ? "/" : q !== 255 && q < k && k > 2 ? "\\" : " ", mix(w, [70, 40, 62], edge ? 0.5 : 0.3));
  }
  // (stars, and the moon over the lower peaks)
  if (L.look === "night" && air.cover < 0.85) {
    const mx = Math.round(X(MOON[0])), my = Math.round(MOON[1] * rows), ry = Math.max(6, rows * 0.032), rx = ry / asp;
    for (let y = 0; y < low; y++) for (let x = 0; x < cols; x++) {
      const i = y * cols + x; if (!S.sky[i]) continue;
      const d = Math.hypot((x - mx) / rx, (y - my) / ry), h = hs(x * 1.7, y * 3.3);
      if (d < 1) { const sea = vn(x * 0.32 + 5, y * 0.55) > 0.62, w = sea ? [206, 212, 208] : [246, 242, 220]; set(x, y, w, " "); S.sky[i] = 2; }
      else { if (d < 3.4) set(x, y, mix(skyAt(y / rows / 0.42), [150, 172, 204], Math.round((1 - (d - 1) / 2.4) * 4) / 4 * 0.34)); if (h < 0.0055 * (1 - air.cover * 0.8) && d > 1.4 && y > rows * 0.095) { set(x, y, null, h < 0.0011 ? "+" : h < 0.0025 ? "*" : ".", h < 0.0025 ? [250, 246, 224] : [160, 180, 214]); S.stars.push(i); } }
    }
  }
  const peakIn = (u, v) => v >= at(u)[0];
  yield;
  // (their own colours, only darker by night and duller under cloud: no green in it to bring out)
  const HOUR = { morning: [1.02, 1, 1.04], day: [1.06, 1.06, 1.04], evening: [0.92, 0.8, 0.8], night: [0.34, 0.38, 0.6] }[L.look], tame = (c) => dulled(air, c.map((q, k) => Math.min(255, q * HOUR[k])), 0.8);
  // the meadow and the river through it
  grade = L.grade;
  const y0 = Math.floor(MEADOW * rows), land = new Uint8Array(cols * (rows - y0));
  for (let y = y0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const t = (y / rows - MEADOW) / (1 - MEADOW), deep = Math.log(1 + t * 9) * 3.1, u = U(x) - 0.55;
    const roll = fbm((u * 5.2) / (0.35 + t * 0.9) + 20, deep * 1.5 + u * 1.4 + 3);
    land[(y - y0) * cols + x] = Math.max(0, Math.min(7, Math.round(t * 5.6 + (0.52 - roll) * 5.2 + 0.6)));
  }
  tidy(land, cols, rows - y0, 5, 3);
  yield;
  // the peaks upside down in the river, in the same clean steps as the ones they're of
  const glass = new Uint8Array(cols * (rows - y0)).fill(255);
  for (let y = y0; y < rows; y++) for (let x = 0; x < cols; x++) { const v = y / rows, pu = U(x) + 0.015, sv = 0.45 - (v - RIVER) * 1.35; if (v > RIVER && peakIn(pu, sv)) glass[(y - y0) * cols + x] = toneOf(pu, sv); }
  yield;
  tidy(glass, cols, rows - y0, 5, 3);
  yield;
  for (let y = y0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const u = U(x), v = y / rows, r = hs(x, y), t = cl((v - MEADOW) / (1 - MEADOW)), i = y * cols + x;
    const [mid, half] = river(v), off = Math.abs(u - mid) + (vn(v * 26, u < mid ? 1 : 9) - 0.5) * Math.min(0.009, half * 0.5);
    if (v > SPRING && off < half) {
      // (the sky lies in it, pale upstream and darker near, and the peaks in bands under them)
      const bank = cl((half - off) / Math.min(0.022 + 0.03 * t, half * 1.3)), step = Math.round(cl(t * 1.05 + (vn(x * 0.02, y * 0.8) - 0.5) * 0.12) * 9) / 9;
      let w = mix(mix(L.water[0], L.water[1], st(0, 0.5, step)), L.water[2], st(0.4, 1, step) * 0.85);
      const k = glass[(y - y0) * cols + x];
      if (k !== 255) { w = mix(w, TONES[Math.max(2, k)], 0.62 * (1 - st(0.62, 0.84, v))); S.hot[i] = 1; }
      if (bank < 0.5) w = lying > 0.3 && bank < 0.3 + 0.2 * vn(v * 40, u < mid ? 2 : 6) ? mix(white(1), L.water[1], 0.35) : mix(w, [28, 40, 44], bank < 0.25 ? 0.62 : 0.34);
      // (the moon's path: a bar of light to each row, following the stream and never quite the same width)
      if (L.look === "night" && air.cover < 0.85) { const reach = half * (0.12 + 0.3 * hs(y >> 1, 77)) * (1 - 0.35 * t), side = Math.abs(u - mid - half * 0.16 * (hs(y >> 1, 78) - 0.5)); if (hs(y >> 1, 79) > 0.36 && side < reach) w = mix(w, [226, 230, 216], side < reach * 0.5 ? 0.6 : 0.24); }
      grade = null; set(x, y, w, " "); grade = L.grade; wet[i] = 1; continue;
    }
    const j = (y - y0) * cols + x, k = land[j], above = y > y0 ? land[j - cols] : k, clump = vn(x * 0.09, y * 0.6) > 0.62;
    let w = GROUND[k], g = " ", col = mix(w, [8, 16, 14], 0.35);
    if (tx && v > SPRING && off < half + (v < RIVER ? 0.004 : t < 0.1 ? 0.008 : 0.016) * (0.7 + 0.8 * vn(v * 30, u < mid ? 4 : 8))) { grade = tame; w = [[156, 146, 128], [206, 196, 172], [232, 224, 202]][y % 5 === 0 ? 0 : r > 0.5 ? 2 : 1]; set(x, y, w, " "); grade = L.grade; continue; }
    if (tx && air.season === "spring" && t > 0.015 && vn(u * 8 + 2, v * 15) > 0.44 && r < 0.62) { grade = tame; set(x, y, BONNET(x, y), " "); grade = L.grade; continue; }
    if (v > SPRING && off < half + (v < RIVER ? 0.003 : t < 0.1 ? 0.005 : 0.009)) { w = mix(w, [30, 24, 24], 0.55); }
    else if (k > above && t > 0.03 && clump) { g = x % 2 ? "v" : "w"; col = mix(w, [206, 190, 104], 0.3); S.tips.push([i, x, y]); }
    else if (hs(x * 3.1, y * 5.7) < 0.003 * (0.4 + t) * (vn(u * 12, v * 14) > 0.5 ? 3 : 0.3) * ({ spring: 3.4, summer: 1.5, fall: 3.2 }[air.season] || 1)) { g = t > 0.4 ? "*" : "."; col = (air.season === "spring" ? [[255, 176, 206], [255, 236, 244], [250, 214, 120]] : air.season === "fall" ? [[232, 120, 50], [206, 70, 40], [244, 184, 70]] : [[236, 190, 120], [214, 140, 150], [226, 214, 180]])[Math.floor(hs(x, y * 2) * 3)]; }
    else if (r > 0.994) { g = "'"; S.tips.push([i, x, y]); }
    // (snow fills the hollows first and drifts up from them; what stands out of it is dry grass)
    const bed = lying ? 0.34 + lying * 1.05 - vn(u * 7 + 4, v * 14) * 0.52 - (k < 2 ? 0.12 : 0) + (off < half + 0.02 ? -0.12 : 0) : 0;
    if (bed > 0.18) {
      const z = k < 3 ? 2 : k < 6 ? 1 : 0, c = white(bed < 0.3 ? 0 : z), stalk = false, deep = k > above && t > 0.03 && clump;
      grade = null; set(x, y, c, stalk ? (g === "*" ? "'" : g) : deep ? "~" : r > 0.997 ? "." : " ", stalk ? L.grade([150, 128, 84]) : mix(c, [40, 66, 110], deep ? 0.3 : 0.2)); grade = L.grade;
      if (S.tips.length && S.tips[S.tips.length - 1][0] === i && !stalk) S.tips.pop();
      continue;
    }
    set(x, y, w, g, col);
  }
  yield;
  // shapes in the meadow, outlined like the pond's trees
  // (the wood stands in front of the stream where it comes out)
  const far = Math.ceil(rows * 0.505);
  const shape = (x0, x1, y0, y1, inside, paint) => {
    for (let y = Math.floor(y0); y <= y1; y++) for (let x = Math.floor(x0); x <= x1; x++) {
      if (!inside(x, y) || x < 0 || x >= cols || y < 0 || y >= rows || (wet[y * cols + x] && y > far)) continue;
      wet[y * cols + x] = 0; paint(x, y, !inside(x - 1, y), !inside(x + 1, y), !inside(x, y - 1), !inside(x, y + 1));
      S.sky[y * cols + x] = 0;
    }
  };
  // (where two shadows meet it's no darker than either; on snow they're blue and light)
  const dimmed = new Float32Array(n), SHADOW = lying ? [58, 84, 128] : [14, 26, 24];
  const shadow = (x, y, a) => { const i = y * cols + x, was = dimmed[i]; if (lying) a *= 0.62; if (a <= was) return; dimmed[i] = a; const k = (a - was) / (1 - was); for (let q = 0; q < 3; q++) wash[i * 4 + q] += ((L.look === "night" ? SHADOW[q] * 0.4 : SHADOW[q]) - wash[i * 4 + q]) * k; };
  const bush = (u, v, ru, tall, dark, bright) => {
    const turned = BLOOM[air.season], dress = turned && hs(u * 777, 41) < 0.55 && turned[Math.floor(hs(u * 777, 42) * turned.length)]; if (dress) [dark, bright] = dress;
    const bx = X(u), by = Math.round(v * rows), rx = Math.max(2.6, ru * wide), ry = Math.max(4, rx * tall * asp), seed = Math.floor(u * 999);
    const inside = (x, y) => y < by && ((x - bx) / (rx * (1 + (hs(y >> 1, seed) - 0.5) * 0.12))) ** 2 + ((y - by + ry * 0.25) / ry) ** 2 < 1;
    for (let x = Math.floor(bx - rx * 0.8); x < bx + rx * 1.3; x++) for (let y = by; y < by + 2; y++) if (x >= 0 && x < cols && y < rows && !wet[y * cols + x]) shadow(x, y, 0.4);
    shape(bx - rx, bx + rx, by - ry * 1.3, by, inside, (x, y, l, r, up, down) => {
      const w = mix(dark, bright, Math.round(cl(0.1 + ((by - y) / ry) * 0.62 - ((x - bx) / rx) * 0.28) * 3) / 3);
      const cap = lying && (by - y) / ry > 1.12 - lying * 0.75 + (hs(x >> 1, seed) - 0.5) * 0.3;
      if (cap) { grade = null; const c = white((x - bx) / rx < 0.15 ? 2 : 1); set(x, y, c, l ? "(" : r ? ")" : up ? "~" : " ", mix(c, [40, 60, 96], 0.35)); grade = L.grade; return; }
      if (dress) grade = tame; set(x, y, w, l ? "(" : r ? ")" : up ? "~" : dress && hs(y, x) > 0.97 ? "*" : " ", dress ? mix(w, dress[2], 0.5) : mix(w, [8, 16, 14], 0.5)); grade = L.grade;
    });
  };
  // A round-headed tree among the pines, in blossom or turned
  const crown = (pu, base, tall, rank, seed, as) => {
    const x0 = X(pu), y1 = Math.round(base * rows), h = tall * rows, sets = BLOOM[air.season], [dark, bright, ink] = as ? as.set : sets[Math.floor(hs(seed, 43) * sets.length)], far = rank ? 0 : 0.4, reach = as ? as.reach : 0.6, heaps = (as ? as.heaps : [[0, 0.72, 0.3], [-0.24, 0.52, 0.25], [0.25, 0.54, 0.26], [0, 0.48, 0.3], [-0.12, 0.62, 0.26], [0.13, 0.64, 0.25]]).map(([a, b, r], i) => [a + (hs(seed, i) - 0.5) * 0.08, b, r * (0.9 + 0.2 * hs(seed, i + 9))]);
    if (x0 + h / asp < 0 || x0 - h / asp > cols) return;
    const whose = (x, y) => { const p = ((x - x0) * asp) / h, q = (y1 - y) / h; for (let i = heaps.length; i--;) if (Math.hypot(p - heaps[i][0], q - heaps[i][1]) < heaps[i][2] * (0.94 + 0.12 * hs(x >> 1, y))) return i; return -1; };
    if (rank) for (let x = Math.floor(x0 - h * 0.4 / asp); x < x0 + h * 0.62 / asp; x++) for (let y = y1; y < y1 + 2 + rank * 2; y++) if (x >= 0 && x < cols && y < rows && !wet[y * cols + x]) shadow(x, y, (y < y1 + 2 ? 0.5 : 0.28));
    const half = Math.max(0, Math.round(h * 0.035 * (as ? as.trunk : 1) / asp)); for (let y = Math.round(y1 - h * (as ? as.leg : 0.4)); y <= y1; y++) for (let x = Math.round(x0) - half - (as && y > y1 - h * 0.05 ? 1 : 0); x <= Math.round(x0) + half + (as && y > y1 - h * 0.05 ? 1 : 0); x++) set(x, y, x > x0 ? [54, 38, 38] : [76, 52, 46], " ");
    shape(x0 - h * reach / asp, x0 + h * reach / asp, y1 - h * 1.1, as ? y1 : y1 - h * 0.2, (x, y) => whose(x, y) >= 0, (x, y, l, r, up, down) => {
      const i = whose(x, y), [a, b, s] = heaps[i], p = ((x - x0) * asp) / h - a, q = (y1 - y) / h - b, k = Math.round(cl(0.52 + q / s * 0.44 - p / s * 0.3) * 3) / 3, w = mix(mix(dark, bright, k), L.far, far), cut = !l && whose(x - 1, y) !== i;
      grade = tame; set(x, y, w, l ? "(" : r ? ")" : up ? "~" : down ? "_" : cut ? "(" : hs(x, y) > 0.975 ? "*" : " ", mix(w, ink, cut ? 0.35 : 0.5)); grade = L.grade;
    });
  };
  const wood = (u, base, tall, rank, seed) => tx ? texan(u, base, tall, rank, seed) : (BLOOM[air.season] && hs(seed, 40) < [0.16, 0.24, 0.3][rank] ? crown(u, base, tall * [0.86, 0.8, 0.72][rank], rank, seed) : pine(u, base, tall, rank, seed));
  const texan = (u, base, tall, rank, seed, named) => { const T = treeOf(air.season, rank, seed, named); crown(u, base, tall * (named ? 1 : T.tall), rank, seed, T); };
  // (a tuft of taller grass, fanning out from its foot)
  const tuft = (u, v, n) => {
    const x0 = Math.round(X(u)), y1 = Math.round(v * rows);
    // (three tones from its foot up, each blade a clean step to one side of the next)
    for (let a = -n; a <= n; a++) for (let j = 0, h = (n + 1 - Math.abs(a) * 0.5) * (a & 1 ? 2 : 1.4); j < h; j++) {
      const x = Math.round(x0 + a * (0.5 + j / n / 2)), y = y1 - j; if (x < 0 || x >= cols || y >= rows || wet[y * cols + x]) continue;
      const k = Math.round(cl(j / n / 2) * 2) / 2 * 0.75; set(x, y, lying ? mix([104, 90, 64], [190, 166, 112], k) : mix([26, 46, 30], [150, 146, 78], k), " ");
    }
  };
  // (pines in tiers, each flaring out then stepping in, lit from the side the sun went down)
  const FIR = [[[82, 74, 100], [138, 104, 116], [54, 48, 74]], [[34, 50, 56], [98, 92, 86], [18, 28, 36]], [[13, 28, 32], [86, 96, 70], [4, 12, 16]]];
  const pine = (pu, base, tall, rank, seed) => {
    const x0 = Math.round(X(pu)), y1 = Math.round(base * rows), y0 = Math.round((base - tall) * rows), h = y1 - y0, half = (h * (0.23 + hs(seed, 3) * 0.07)) / asp, tiers = Math.max(3, Math.min(6, Math.round(h / 7.2))), [dark, lightT, ink] = FIR[rank];
    if (x0 + half < 0 || x0 - half > cols) return;
    const width = (y) => { const k = (y - y0) / h, f = k * tiers; return Math.max(0.6, half * (0.1 + 0.9 * k) * (0.52 + 0.48 * (f - Math.floor(f)))); };
    // (the hem hangs unevenly, and the grass has its foot)
    const inside = (x, y) => y >= y0 && y < y1 - Math.round(hs(x >> 1, seed) * 3) && Math.abs(x - x0) < width(y);
    if (rank) for (let x = Math.floor(x0 - half * 0.9); x < x0 + half * 1.5; x++) for (let y = y1; y < y1 + 2 + rank * 2; y++) if (x >= 0 && x < cols && !wet[y * cols + x]) shadow(x, y, y < y1 + 2 ? 0.5 : 0.3);
    if (rank) for (let y = y1 - 4; y < y1 + 1; y++) for (let x = x0 - (h > 36 ? 1 : 0); x <= x0 + (h > 36 ? 1 : 0); x++) set(x, y, [44, 34, 36], " ");
    shape(x0 - half, x0 + half, y0, y1 - 1, inside, (x, y, l, r, up, down) => {
      const f = ((y - y0) / h) * tiers, lit = Math.round(cl(0.4 - ((x - x0) / Math.max(1, width(y))) * 0.36 + 0.42 * (0.5 - (f - Math.floor(f)))) * 3) / 3;
      // (snow lies along the top of each tier)
      const q = f - Math.floor(f), cap = lying && (rank || lying > 0.3) && q < 0.16 + lying * 0.42 - (x > x0 ? 0.1 : 0) + (hs(x >> 1, Math.floor(f) + seed) - 0.5) * 0.14 && !down;
      if (cap) { grade = null; const c = mix(white(x < x0 + 1 ? 2 : 1), L.far, rank ? 0 : 0.35); set(x, y, c, l ? "/" : r ? "\\" : " ", mix(c, [40, 60, 96], 0.25)); grade = L.grade; return; }
      const w = mix(dark, lightT, lit); set(x, y, w, l ? "/" : r ? "\\" : " ", mix(w, ink, 0.4));
    });
  };
  // (they stand lower where the tall peaks show, and in groups rather than a row)
  const gap = (u, w) => Math.exp(-(((u - 0.585) / w) ** 2)), stand = (u) => vn(u * 9 + 3, 8);
  for (let i = -8; i < 66; i++) { const u = i / 58 + (hs(i, 1) - 0.5) * 0.016; wood(u, 0.478 + hs(i, 4) * 0.008, (0.035 + hs(i, 2) * 0.045 + stand(u) * 0.03) * (1 - gap(u, 0.09) * 0.35), 0, i); }
  for (let i = -5; i < 44; i++) { const u = i / 38 + (hs(i, 11) - 0.5) * 0.022; wood(u, 0.485 + hs(i, 12) * 0.012, (0.05 + hs(i, 13) * 0.05 + stand(u) * 0.05) * (1 - gap(u, 0.1) * 0.55), 1, i + 200); }
  yield;
  // (undergrowth along the foot of the wood)
  for (let i = 0; i < 46; i++) bush(i / 39 - 0.08 + hs(i, 50) * 0.02, 0.489 + hs(i, 51) * 0.028, 0.007 + hs(i, 52) * 0.011, 1, [24, 42, 34], [96, 102, 56]);
  for (let i = -4; i < 30; i++) {
    const u = i / 25 + (hs(i, 6) - 0.5) * 0.03, g = gap(u, 0.105); if (hs(i, 14) < 0.16 + g * 0.45) continue;
    wood(u, 0.497 + hs(i, 9) * 0.036, (0.07 + hs(i, 7) * 0.07 + stand(u) * 0.09 + (hs(i, 8) > 0.75 ? 0.05 : 0)) * (1 - g * 0.55), 2, i + 90);
  }
  if (tx) { CYPRESSES.forEach(([u, v, h], i) => texan(u, v, h, 2, i + 400, "cypress")); }
  for (const [u, v, r] of [[0.572, 0.492, 0.011], [0.625, 0.494, 0.012], [0.6, 0.486, 0.014], [0.075, 0.548, 0.017], [0.1, 0.556, 0.011], [0.265, 0.535, 0.013], [0.41, 0.552, 0.012], [0.86, 0.545, 0.016], [0.885, 0.553, 0.011], [1.02, 0.56, 0.018]]) bush(u, v, r, 1.05, [26, 46, 34], [112, 114, 60]);
  for (let i = 0; i < 34; i++) { const v = 0.565 + Math.pow(hs(i, 83), 0.8) * 0.33, [mid, half] = river(v), side = hs(i, 84) < 0.5 ? -1 : 1; if (side > 0 && v > 0.64 && v < 0.76) continue; tuft(mid + side * (half + 0.008 + hs(i, 85) * hs(i, 86) * 0.2), v, 2 + Math.round((v - 0.5) * 7)); }
  yield;
  // NOCTOWL's tree: long dead and broken off, wide enough at the top to sit on
  {
    const x0 = cols * PERCH[0], top = Math.round(PERCH[1] * rows), foot = Math.round(0.6 * rows), h = foot - top, w0 = Math.max(3.5, h * 0.3 / asp);
    const mid = (y) => x0 + Math.sin(((y - top) / h) * 2.2) * w0 * 0.35, half = (y) => { const k = (y - top) / h; return w0 * (0.72 + 0.34 * k + 1.1 * Math.pow(Math.max(0, k - 0.8) / 0.2, 2)); };
    const inside = (x, y) => y >= top + Math.round(Math.max(0, Math.abs(x - x0) / w0 - 0.45) * 4 * hs(x >> 1, 5)) && y < foot + (hs(x >> 1, 6) > 0.5 ? 2 : 0) && Math.abs(x - mid(y)) < half(y);
    const BARK = [[46, 34, 42], [78, 56, 56], [118, 84, 72], [168, 124, 94]];
    for (let x = Math.floor(x0 - w0 * 2.4); x < x0 + w0 * 4; x++) for (let y = foot - 1; y < foot + 3; y++) if (x >= 0 && x < cols && !wet[y * cols + x]) shadow(x, y, 0.4);
    // (what's left of its branches)
    const limb = (from, dir, long, rise) => { for (let i = 0; i < long; i++) { const x = Math.round(mid(from) + dir * (half(from) + i - 1)), y = Math.round(from - (i / long) ** 1.4 * rise), fat = i < long * 0.55 ? 4 : 2; for (let q = 0; q < fat; q++) set(x, y + q, q * 2 >= fat ? BARK[0] : BARK[dir < 0 ? 2 : 1], " ", [30, 22, 28]); if (i > long * 0.5 && i % 3 === 0) set(x, y - 1, [72, 96, 50], "v", [130, 150, 74]); S.sky[y * cols + x] = 0; } };
    limb(top + h * 0.3, -1, w0 * 1.5, h * 0.13); limb(top + h * 0.2, 1, w0 * 1.9, h * 0.16); limb(top + h * 0.52, 1, w0 * 1.1, h * 0.08);
    shape(x0 - w0 * 3, x0 + w0 * 3, top, foot + 1, inside, (x, y, l, r, up) => {
      const k = (x - mid(y)) / half(y), grain = vn(x * 0.9 + 3, y * 0.16), tone = up ? 3 : k < -0.55 ? 3 : k < -0.05 ? 2 : k < 0.5 ? 1 : 0;
      const hole = ((x - mid(y) - w0 * 0.08) / (w0 * 0.36)) ** 2 + ((y - top - h * 0.42) / (h * 0.085)) ** 2, moss = k > 0.1 && y > top + h * 0.62 && grain > 0.45;
      S.snag[y * cols + x] = 1;
      let w = BARK[grain > 0.68 && tone ? tone - 1 : tone]; if (moss) w = mix(w, [74, 96, 48], 0.7); if (hole < 1) w = [20, 14, 20];
      if (lying && y < top + 2 + lying * 5 + hs(x >> 1, 7) * 2.4 && hole >= 1) { grade = null; const c = white(k < 0.2 ? 2 : 1); set(x, y, c, up ? "^" : " ", mix(c, [40, 60, 96], 0.3)); grade = L.grade; return; }
      set(x, y, w, l ? "(" : r ? ")" : up ? "^" : hole < 1 ? " " : " ", mix(w, [16, 10, 16], 0.5));
    });
    for (const [d, n] of [[-1.7, 4], [1.6, 5], [0.4, 3]]) tuft(U(x0 + d * w0), 0.6 + 0.012 * n / 4, n);
  }
  // stones along the river, and a drift log
  for (let i = 0; i < 22; i++) {
    const v = 0.58 + hs(i, 60) * 0.38, [mid, half] = river(v), side = hs(i, 61) < 0.5 ? -1 : 1, r = 0.0025 + 0.012 * (v - RIVER) * (0.6 + hs(i, 62));
    const bx = X(mid + side * (half - 0.004 + hs(i, 63) * 0.02)), by = v * rows, rx = Math.max(1.6, r * wide), ry = Math.max(2, rx * 0.75 * asp);
    for (let y = Math.floor(by - ry); y <= by; y++) for (let x = Math.floor(bx - rx); x <= bx + rx; x++) {
      if (((x - bx) / rx) ** 2 + ((y - by) / ry) ** 2 > 1 || x < 0 || x >= cols || y >= rows) continue;
      const cap = lying && (y - by) / ry < -1.05 + lying * 0.55; if (cap) { grade = null; set(x, y, white(2), " ", white(0)); grade = L.grade; wet[y * cols + x] = 0; continue; }
      const w = mix(...(tx ? [[112, 104, 98], [226, 216, 194]] : [[62, 62, 76], [186, 146, 128]]), Math.round(cl(0.2 - (y - by) / ry * 0.6 - (x - bx) / rx * 0.25) * 3) / 3);
      set(x, y, w, " ", mix(w, [24, 24, 34], 0.5)); wet[y * cols + x] = 0;
    }
  }
  // What moves over it goes a character at a time: the same, a cell for each two
  const m = n >> 1, two = (A, put = 0) => { const out = new A.constructor(m).fill(put); for (let i = 0; i < m; i++) { const j = (((i / cols) | 0) * 2 + 1) * cols + i % cols; out[i] = A[j]; } return out; };
  const lo = { ...S, hi: { wash, wet, hot: S.hot, sky: S.sky, snag: S.snag }, wet: two(wet), hot: two(S.hot), sky: two(S.sky), snag: two(S.snag), chars: new Uint16Array(m).fill(32), rgb: new Int32Array(m) };
  for (let i = 0; i < m; i++) { const a = ((i / cols) | 0) * 2 * cols + i % cols, j = chars[a] !== 32 ? a : a + cols; lo.chars[i] = chars[j]; lo.rgb[i] = rgb[j]; }
  const half = (i) => (((i / cols) | 0) >> 1) * cols + i % cols;
  lo.stars = S.stars.map(half); lo.tips = S.tips.filter(([i, x, y]) => lo.chars[half(i)] === chars[i]).map(([i, x, y]) => [half(i), x, y >> 1]);
  return lo;
}

const say = (line) => document.dispatchEvent(new CustomEvent("vale-say", { detail: line }));

// `rest`, awaited between the steps of the first drawing, lets everything else have its turn
export async function createVale(canvas, washCanvas, rest) {
  const G = createGrid(canvas, ["line"], { gl: true, letters: true }), wg = washCanvas.getContext("2d");
  // Everyone who lives here is drawn on a sheet of their own, in finer characters than the
  // scenery, so a face stays a face at this size
  const sheet = document.createElement("canvas"), sg = sheet.getContext("2d");
  sheet.className = "vale__cast"; sheet.setAttribute("aria-hidden", "true"); canvas.after(sheet);
  const A = createGrid(sheet, ["line"], { gl: true, fine: true, flat: true, fontSize: (w) => (w < 520 ? 4 : w < 900 ? 4.4 : w < 1600 ? 4.8 : 5.6) });
  let front = [];
  let S = null, frame = null, blades = [], cloud = null, cloudAt = -99, mist = null, mistAt = 0, t = 0, ready = false, raf = 0, last = 0, still = false;
  let rings = [], bits = [], flies = [], ptr = { x: -99, y: -99, on: 0, want: 0 };
  const here = {
    G, A, canvas, say, get S() { return S; }, get t() { return t; },
    get quiet() { return still || calm.matches; },
    wind: x => gust(x),
    tint: (...args) => tint(...args), tint2: (...args) => tint2(...args), PERCH,
    get dust() { return look === "night" ? "#8fa3a0" : "#e6d6a4"; },
    bit: b => { if (bits.length < 110) bits.push({n:0, ...b}); },
    ring: (x,y) => { if (rings.length < 24) rings.push({x,y,n:0}); }
  };
  const meadow = createMeadow(here, river), cattle = herd();

  // (the site's time of day; on a fixed theme, that theme's)
  const root = document.documentElement, lookNow = () => (LOOKS[root.dataset.time] ? root.dataset.time : root.dataset.theme === "light" ? "day" : "night");
  let look = "", L = LOOKS.evening, key = "";
  // (what's falling, over everybody)
  const fall = createFalling(), heaps = createClouds(); sheet.after(fall.box); canvas.after(heaps.box);
  function* sizing() {
    const air = airNow(); look = lookNow(); L = under(look, air); key = look + JSON.stringify(air); root.dataset.vale = look; root.dataset.valetone = L.sky[0][0] * 0.3 + L.sky[0][1] * 0.59 + L.sky[0][2] * 0.11 < 112 || air.fall === "rain" ? "dark" : "light";
    G.readPalette(); G.resize(); yield; A.readPalette(); A.resize(); yield;
    const { cols, rows, cw, ch } = G, span = Math.max(0.3, Math.min(1.2, G.W / G.H / 1.593));
    const work = build(cols, rows * 2, (cw / ch) * 2, { span, left: 0.5 + 0.1 * cl((1 - span) / 0.6) - span / 2 }, L);
    let did; do { did = work.next(); if (!did.done) yield; } while (!did.done);
    S = did.value; yield;
    washCanvas.width = cols; washCanvas.height = rows * 2;
    washCanvas.style.width = cols * cw + "px"; washCanvas.style.height = rows * ch + "px";
    frame = new ImageData(new Uint8ClampedArray(S.hi.wash), cols, rows * 2);
    cloud = new Uint8Array(cols * Math.ceil(rows * 0.88)); cloudAt = -99; mist = null;
    // the grass at your feet: in clumps, thick on the right and thinning out over the water
    blades = [];
    for (let i = -Math.round(S.wide * 0.2); i < S.wide * 1.7; i++) {
      const u = hs(i, 21) * 1.3 - 0.15, x = S.X(u), right = st(0.4, 0.95, u), clump = vn(u * 13 + 9, 5);
      if (x < -20 || x > cols + 20 || hs(i, 23) > 0.08 + right * 0.52 + (clump - 0.5) * 1.1) continue;
      const tall = (0.05 + (0.12 + 0.12 * hs(i, 22)) * (0.35 + clump * 0.7) + right * 0.05 * hs(i, 30)) * rows * 0.86;
      blades.push({ x, y: rows + hs(i, 24) * 5 - right * hs(i, 25) * 0.13 * rows, tall, lean: (hs(i, 26) - 0.5) * 0.7, ph: hs(i, 27) * 6, c: L.grade(mix([9, 17, 13], [88, 106, 44], Math.pow(hs(i, 28), 2.2))), snow: L.air.lying && hs(i, 31) < 0.35 + L.air.lying * 0.5, seed: hs(i, 29) < 0.1, bend: 0 });
    }
    blades.sort((a, b) => a.y - b.y);
    flies = Array.from({ length: Math.round((9 + 9 * span) * L.fly) }, (_, i) => ({ x: hs(i, 70) * cols, y: (0.56 + hs(i, 71) * 0.36) * rows, a: hs(i, 72) * 6, ph: hs(i, 73) * 60 }));
    heaps.set(air, { W: G.W, H: G.H, cols, rows: rows * 2, grid: [cw, ch / 2], cell: [6 * 0.6, 7], open: (x, y) => S.hi.sky[y * cols + x] === 1, sky: skyIn(L, 0.4), top: Math.min(0.12, 70 / G.H), foot: 0.36 }, key);
    rings = []; bits = []; fall.set(air, G.W, G.H, root.dataset.valetone === "dark"); meadow.size();
  }
  const size = () => { for (const _ of sizing()); };

  const gust = (x) => (0.6 + Math.abs(L.air.push) * 1.7) * Math.pow(Math.max(0, Math.sin((x / S.wide) * 5.2 - t * 0.045) * 0.7 + Math.sin((x / S.wide) * 2.1 - t * 0.017 + 2) * 0.5), 2);
  const tint = (x, y, c, a) => {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= G.cols || y >= G.rows) return;
    tint2(x, y * 2, c, a); tint2(x, y * 2 + 1, c, a);
  };
  // (half a character's height at a time)
  const tint2 = (x, y, c, a) => {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= G.cols || y >= G.rows * 2) return;
    const i = (y * G.cols + x) * 4, d = frame.data; for (let k = 0; k < 3; k++) d[i + k] += (c[k] - d[i + k]) * a;
  };
  const washAt = (i) => { const j = (i + ((i / G.cols) | 0) * G.cols) * 4; return [frame.data[j], frame.data[j + 1], frame.data[j + 2]]; };

  // Long banks of cloud, sliding a cell at a time
  function clouds() {
    if (t - cloudAt < 14) return;
    cloudAt = t;
    const { cols, rows } = G, h = cloud.length / cols;
    for (let y = 0; y < h; y++) {
      const v = y / rows / 2, more = Math.min(0.3, L.air.cover) * 0.3 - 0.03, fade = (more > 0.15 ? 1 : st(0.06, 0.16, v)) * (1 - st(0.3, 0.4, v));
      for (let x = 0; x < cols; x++) { const i = y * cols + x; if (S.hi.sky[i] !== 1) { cloud[i] = 0; continue; } const c = fbm(S.U(x) * 3.2 + 4 + t * 0.00012 * (1 + Math.abs(L.air.push) * 4) * (L.air.push < 0 ? 1 : -1), v * 24) * fade; cloud[i] = c > 0.66 - more ? 2 : c > 0.58 - more ? 1 : 0; }
    }
  }

  // The Pokémon's sheet is finished on the frame after the scenery's, so neither holds the page up
  let due = false;
  function finish() {
    if (!due) return;
    due = false;
    if (ready) meadow.fx.draw(A);
    A.sample(); A.render();
    // (what grows in front of them is cut out of their sheet)
    sg.setTransform(A.dpr, 0, 0, A.dpr, 0, 0);
    for (const [x, y] of front) sg.clearRect(x * G.cw, y * G.ch / 2, G.cw, G.ch / 2);
  }

  function draw(later) {
    if (!S) return;
    finish();
    const { cols, rows, cw, ch } = G, d = frame.data;
    G.clear(); A.clear(); front = []; d.set(S.hi.wash); clouds();
    ptr.on += (ptr.want - ptr.on) * 0.12;
    for (let i = 0; i < cloud.length; i++) if (cloud[i]) for (let k = 0; k < 3; k++) d[i * 4 + k] += (L.cloud[k] - d[i * 4 + k]) * cloud[i] * 0.3;
    // the peaks in the water waver with it
    const { wash, wet, hot } = S.hi;
    for (let y = Math.floor(rows * 2 * RIVER); y < rows * 2; y++) {
      const sh = Math.round(Math.sin(y * 0.45 + t * 0.07) * 1.5 + Math.sin(y * 0.18 - t * 0.04));
      if (sh) for (let x = 0; x < cols; x++) { const i = y * cols + x, j = i + sh; if (wet[i] && x + sh >= 0 && x + sh < cols && wet[j] && (hot[i] || hot[j])) for (let k = 0; k < 3; k++) d[i * 4 + k] = wash[j * 4 + k]; }
    }
    for (let i = 0; i < S.chars.length; i++) if (S.chars[i] !== 32) G.putRgb(i % cols, (i / cols) | 0, String.fromCharCode(S.chars[i]), S.rgb[i]);
    for (let q = Math.floor(t / 5) % 9; q < S.stars.length; q += 9) { const i = S.stars[q]; if (!cloud[(i + ((i / cols) | 0) * cols)]) G.putRgb(i % cols, (i / cols) | 0, "'", 0x8fa8cc); }
    // the wind over the meadow: the tips catch the light as it passes
    for (const [i, x, y] of S.tips) { const g = gust(x + y * 2); if (g > 0.3) G.putRgb(x, y, S.chars[i] === 39 ? "~" : String.fromCharCode(S.chars[i]), pack(mix([(S.rgb[i] >> 16) & 255, (S.rgb[i] >> 8) & 255, S.rgb[i] & 255], L.tip, cl((g - 0.3) * 0.7)))); }
    // mist lying along the far water, in long thin banks that thin out to nothing at their edges
    const m0 = Math.floor(rows * 0.95), m1 = Math.ceil(rows * 1.2);
    if (t - mistAt > 6 || !mist) {
      mistAt = t; mist ||= new Uint8Array(cols * (m1 - m0));
      for (let y = m0; y < m1; y++) {
        const v = y / rows / 2, thick = st(0.478, 0.525, v) * (1 - st(0.53, 0.595, v));
        for (let x = 0; x < cols; x++) mist[(y - m0) * cols + x] = S.hi.snag[y * cols + x] ? 0 : 85 * Math.round(3 * Math.min(1, thick + L.air.fog * 0.5) * st(0.4 - L.air.fog * 0.2, 0.78, fbm(S.U(x) * 5 - t * 0.0016, v * 40 + t * 0.0005)));
      }
    }
    for (let i = 0; i < mist.length; i++) if (mist[i] > 9) tint2(i % cols, m0 + ((i / cols) | 0), L.mist, (mist[i] / 255) * 0.42);
    // the river slipping by, in short dashes
    for (let y = Math.floor(rows * SPRING) + 1; y < rows; y++) for (let x = 0; x < cols; x++) {
      const i = y * cols + x; if (!S.wet[i]) continue;
      const xx = x + Math.floor(t * (0.1 + 0.16 * (y / rows - RIVER))) * 1, a = Math.floor(xx / 7), k = hs(a, y);
      if (k > 0.045 || xx % 7 >= 3 + k * 60) continue;
      G.putRgb(x, y, k < 0.024 ? "-" : "_", pack(mix(washAt(i), L.glint, k < 0.024 ? 0.6 : 0.35)));
    }
    for (const r of rings) {
      // (a round ring lying on the water: the light on it, and one line of characters along the crest)
      const R = 1.5 + r.n * (r.small ? 0.2 : 0.62), a = (1 - r.n / 34) ** 1.3, flat = 0.34 * cw / ch, seen = new Set();
      for (let q = 0, n = Math.ceil(R * 8); q < n; q++) {
        const c = Math.cos((q / n) * 6.2832), s = Math.sin((q / n) * 6.2832), x = Math.round(r.x + c * R), y = Math.round(r.y + s * R * flat), i = y * cols + x;
        if (seen.has(i) || x < 0 || x >= cols || y < 0 || y >= rows || !S.wet[i]) continue;
        seen.add(i); tint(x, y, L.glint, a * (s < 0 ? 0.2 : 0.38));
        if (Math.abs(s) > 0.35) G.putRgb(x, y, s > 0 ? "_" : "-", pack(mix(washAt(i), L.glint, a * 0.8)));
      }
    }
    if (L.air.tx && ready) cattle(A, S, G, t);
    if (ready) { meadow.draw(); controls.sync(); }
    grass();
    for (const f of flies) {
      const lit = Math.pow(Math.max(0, Math.sin(t * 0.05 + f.ph)), 3); if (lit < 0.05) continue;
      G.putRgb(f.x, f.y, lit > 0.6 ? "*" : ".", pack(mix([120, 120, 60], [255, 236, 150], lit)));
      for (const [dx, dy, a] of [[0, 0, 0.6], [1, 0, 0.3], [-1, 0, 0.3], [2, 0, 0.13], [-2, 0, 0.13], [0, 1, 0.2], [0, -1, 0.2]]) tint(f.x + dx, f.y + dy, [255, 214, 112], a * lit);
    }
    for (const b of bits) G.putRgb(b.x, b.y, b.g, pack(mix(b.c, [40, 50, 46], cl(b.n / b.life - 0.55) * 1.6)));
    wg.putImageData(frame, 0, 0);
    G.render();
    due = true; if (later !== true) finish();
  }

  // (only the cells somebody stands behind need cutting, and only round their feet: a blade never crosses a face)
  const masked = (x, y) => {
    const px = x * G.cw, py = y * G.ch; let on = false;
    for (const b of boxes) if (px > b[0] - 12 && px < b[0] + b[2] + 12 && py > b[1] && py < b[1] + b[3] + 12) { if (py < b[1] + b[3] * 0.76) return false; on = true; }
    return on;
  };
  let boxes = [];

  // Each blade solid, leaning with the wind and out of your pointer's way
  function grass() {
    const { cols, rows } = G;
    boxes = ready ? meadow.boxes() : [];
    const tipC = L.grade([120, 126, 62]), earC = L.grade([206, 166, 100]);
    for (const b of blades) {
      const away = b.x - ptr.x, near = ptr.y > b.y - b.tall - 6 ? Math.max(0, 1 - Math.abs(away) / 13) * ptr.on : 0;
      b.bend += ((away < 0 ? -1 : 1) * near * 0.85 - b.bend) * 0.2;
      const sway = b.lean + b.bend + 0.12 * Math.sin(t * 0.045 + b.ph * 0.35 + b.x * 0.03) + 0.07 * Math.sin(t * 0.13 + b.ph) - gust(b.x) * 0.42;
      for (let j = 0; j < b.tall; j += 0.5) {
        const f = j / b.tall, x = b.x + sway * f * f * b.tall * 0.95, y = Math.round((b.y - j) * 2), ear = b.seed && f > 0.86;
        const c = b.snow && f > 0.62 ? L.snow[f > 0.8 ? 2 : 1] : mix(b.c, ear ? earC : tipC, (Math.round(f * 3) / 3) * 0.5);
        for (let q = 0; q < (f < 0.45 ? 2 : 1); q++) {
          const xx = Math.round(x) + q; if (xx < 0 || xx >= cols || y < 0 || y >= rows * 2) continue;
          const i = (y * cols + xx) * 4; frame.data[i] = c[0]; frame.data[i + 1] = c[1]; frame.data[i + 2] = c[2];
          if (masked(xx, y / 2)) front.push([xx, y]);
          G.putRgb(xx, y >> 1, " ", 0);
        }
      }
    }
  }

  function step() {
    if (ready) meadow.step();
    if (L.air.fall === "rain") for (let i = 0; i < 1 + L.air.rate * 3; i++) { const x = Math.floor(Math.random() * G.cols), y = Math.floor(G.rows * (RIVER + Math.random() * (1 - RIVER))); if (S.wet[y * G.cols + x] && rings.length < 18) rings.push({ x, y, n: 0, small: 1 }); }
    for (const r of rings) r.n += r.small ? 2.6 : 1;
    rings = rings.filter((r) => r.n < 34);
    // (now and then a seed head lets go)
    if (Math.random() < 0.05) bits.push({ x: G.cols * (0.6 + Math.random() * 0.45), y: G.rows * (0.6 + Math.random() * 0.25), vx: -0.35 - Math.random() * 0.4, vy: -0.08, g: "'", c: [240, 222, 180], n: 0, life: 130 });
    for (const b of bits) { b.n++; b.x += b.vx; b.y += b.vy + Math.sin(b.n * 0.2 + b.x * 0.1) * 0.08; }
    bits = bits.filter((b) => b.n < b.life && b.x > -2);
    for (const f of flies) { f.a += (Math.random() - 0.5) * 0.5; f.x += Math.cos(f.a) * 0.22; f.y += Math.sin(f.a) * 0.09; if (f.x < 0) f.x = G.cols; if (f.x > G.cols) f.x = 0; f.y = Math.max(G.rows * 0.55, Math.min(G.rows * 0.95, f.y)); }
  }

  // The pointer: grass parts for it, a click ripples the water, and visitors respond
  const at = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  canvas.addEventListener("pointermove", (e) => {
    const [x, y] = at(e), was = ptr.x; ptr.x = x / G.cw; ptr.y = y / G.ch; ptr.want = 1;
    if (Math.abs(ptr.x - was) > 1.5 && blades.some((b) => Math.abs(b.x - ptr.x) < 3 && ptr.y > b.y - b.tall)) sfx("rustle");
    canvas.style.cursor = meadow.at(x, y) ? "pointer" : "";
  });
  for (const n of ["pointerleave", "pointerup", "pointercancel"]) canvas.addEventListener(n, (e) => { if (n === "pointerleave" || e.pointerType !== "mouse") ptr.want = 0; });
  canvas.addEventListener("click", (e) => {
    const [x, y] = at(e), c = Math.floor(x / G.cw), r = Math.floor(y / G.ch);
    const who = meadow.at(x, y);
    if (who) { meadow.greet(who, x, y); if (still || calm.matches) draw(); return; }
    if (ready) meadow.touch(x,y,S.wet[r * G.cols + c],S.sky[r * G.cols + c]===2);
    if (S.wet[r * G.cols + c]) { here.ring(c, r); sfx("splash", 5); meadow.play.glint(x, y); }
    else if (y > G.H * 0.55) { sfx("rustle"); for (let i = 0; i < 9; i++) bits.push({ x: c, y: r, vx: (Math.random() - 0.5) * 1.6, vy: -0.3 - Math.random() * 0.4, g: "'\"*,"[i % 4], c: i % 3 ? [150, 160, 84] : [240, 222, 180], n: 0, life: 18 + Math.random() * 14 }); }
    if (still || calm.matches) draw();
  });
  // (hurried: while you're walking the view slides past too fast to need every frame of it)
  let owed = 0, hurried = false;
  function loop(now) {
    raf = requestAnimationFrame(loop);
    // (while somebody's in your hand or in the air, every frame counts)
    const lively = ready && meadow.lively;
    if (now - last < (hurried ? 110 : lively ? 14 : 31)) { finish(); return; }
    const dt = Math.min(3, ((now - last) / 1000) * 12); last = now; t += dt; owed += dt;
    while (owed >= 1) { owed--; step(); }
    draw(!lively);
  }
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  let wanted = false;
  const go = () => { stop(); for (const f of [fall, heaps]) f.run(wanted && !still && !calm.matches && !document.hidden); if (wanted && !still && !calm.matches && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } else draw(); };
  calm.addEventListener("change", go);
  document.addEventListener("visibilitychange", () => { if (wanted) go(); });
  const turn = () => { if (S && lookNow() + JSON.stringify(airNow()) !== key) { size(); draw(); } };
  document.addEventListener("themechange", turn); onAir(turn);
  const controls = meadowControls(canvas, meadow, G, () => { if (!raf) draw(); });
  await airReady; for (const _ of sizing()) await rest?.();
  const loaded = meadow.loaded.then(() => { ready = true; draw(); });
  return { size() { size(); draw(); }, start() { wanted = true; go(); }, stop() { wanted = false; fall.run(false); heaps.run(false); controls.cancel(); stop(); }, draw, hurry(on) { hurried = on; }, pause(on) { still = !!on; go(); }, loaded, meadow, run(n) { for (let i = 0; i < n; i++) { t++; step(); } draw(); } };
}
