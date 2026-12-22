// Battle moves for the Pokémon in the dive, typed in characters. Each gets the tick it's on (n)
// and where its user is, in cells: middle (cx, cy), half size (rx, ry), mouth (mx, my), facing dir
const TAU = Math.PI * 2, clamp = (v) => Math.max(0, Math.min(1, v));
const rgb = (r, g, b) => (r << 16) | (g << 8) | b;
let dim = 1; // (by day the water is paler, so the light is a little deeper)
const ink = (r, g, b) => rgb(Math.round(r * dim), Math.round(g * dim), Math.round(b * dim));
const noise = (i) => { const v = Math.sin(i * 127.1) * 43758.5; return v - Math.floor(v); };

// A stream out of the mouth: it reaches out, holds, then its tail end leaves too. Light runs along
// it, it widens and breaks into drops as it goes, and it splashes where it ends
function stream(n, u, o, put) {
  const go = n - (o.from || 0), head = Math.min(o.len, go * o.speed), tail = Math.floor(Math.max(0, (n - o.until) * o.speed));
  const mid = (i) => Math.sin(i * 0.22 - n * 0.9) * o.wave * Math.min(1, i / 8) + (o.drop || 0) * (i / o.len) ** 2;
  for (let i = tail; i < head; i++) {
    const f = i / o.len, thick = o.thick * (0.35 + 0.65 * Math.min(1, i / (o.len * 0.35))) * (1 + 0.22 * Math.sin(i * 0.5 - n * 1.6)), y = mid(i), x = u.mx + u.dir * i, run = i - Math.floor(n * 3), steep = (mid(i + 1) - mid(i - 1)) / 2;
    for (let j = -Math.round(thick); j <= Math.round(thick); j++) {
      const e = Math.abs(j) / (thick + 0.5);
      if (f > 0.72 && noise(i * 3 + j * 17 + Math.floor(n * 2)) < (f - 0.72) * 2.6 * (0.4 + e)) continue; // (breaking up)
      const edge = Math.abs(j) >= Math.round(thick) && o.thick > 0.6, lit = ((run % 9) + 9) % 9 < 3;
      const c = edge ? (Math.abs(steep) > 0.35 ? (steep * u.dir > 0 ? "\\" : "/") : j < 0 ? "-~"[(run & 1)] : "~_"[(run & 1)]) : lit ? o.core[1] : o.core[0];
      put(x, u.my + j + y, c, o.color(edge ? 0.8 : lit ? 0 : 0.25 + e * 0.5, f));
    }
  }
  // (drops shaken off along the way, falling)
  if (head > tail + 4) for (let s = 0; s < o.len * 0.45; s++) {
    const age = (n * 0.9 + noise(s) * 9) % 9, i = tail + noise(s + 31) * (head - tail) + age * 0.8;
    if (i < 5) continue;
    put(u.mx + u.dir * i, u.my + mid(i) + (s % 2 ? 1 : -1) * (o.thick + 0.6) * (1 + age * 0.12) + age * age * 0.04, age < 3 ? "o" : age < 6 ? "'" : ".", o.color(0.45 + noise(s + 5) * 0.5, 1));
  }
  // (and the splash: a crown opening where it lands)
  if (go * o.speed > o.len * 0.92) {
    const hit = go - (o.len * 0.92) / o.speed, x = u.mx + u.dir * o.len, y = u.my + mid(o.len), size = 2.5 + o.thick * 2.2;
    for (let s = 0; s < 14 + o.thick * 8; s++) {
      const age = (hit * 0.11 + noise(s + 60)) % 1, a = -Math.PI / 2 + (noise(s + 8) - 0.5) * 3.6;
      if (age > hit * 0.11 || n > o.until + o.len / o.speed + 5 * age) continue;
      const vx = Math.cos(a), vy = Math.sin(a), r = age * size;
      put(x + vx * r * 2.1, y + vy * r + age * age * size * 0.7, age < 0.45 ? (Math.abs(vx) < 0.3 ? "|" : vx * vy < 0 ? "/" : "\\") : age < 0.75 ? "o" : ".", o.color(age * 0.8, 1));
    }
  }
}
// Rocks, in the light from the upper left: "." and ":" catch it, "%" and "#" are in shade, "*" glows
const ROCKS = [
  ["  _.__  ", " /..:%\\ ", "|.:*%##|", " \\:%##/ ", "  `--'  "],
  ["  .--._ ", " /.:.%#\\", "/.:%*##/", "\\:%###/ ", " `---'  "],
  ["   __   ", " _/.:\\_ ", "/.:*:%#\\", "\\:%%##_/", " `-._/  "],
  [" .--.  ", "/.:%#\\ ", "|:*%##|", " \\%##/ ", "  `-'  "],
];
const SHARDS = ["/\\", "<%", "\\/", ":>"];
const BUBBLES = [["o"], ["()"], [" _ ", "( )", " ` "], [" .-. ", "(' .)", " `-' "]];
const water = (e) => (e < 0.4 ? ink(240, 254, 255) : e < 0.75 ? ink(130, 222, 255) : ink(66, 160, 240));
const fire = (e) => (e < 0.35 ? ink(255, 253, 232) : e < 0.7 ? ink(255, 206, 104) : ink(255, 132, 58));

export const MOVES = {
  "SPLASH": [22, (n, u, put) => {
    const base = u.cy + u.ry, way = (vx, vy) => (Math.abs(vx) > Math.abs(vy) * 2.4 ? "-" : Math.abs(vy) > Math.abs(vx) * 2.4 ? "|" : vx * vy > 0 ? "\\" : "/");
    // A crown of water: arcs thrown up all round, each a line with a drop at its tip
    for (let i = 0; i < 13; i++) {
      const lean = (i / 6 - 1) * 0.78 + (noise(i) - 0.5) * 0.16, v = 1.25 + noise(i + 40) * 0.55, from = Math.max(0, n - 6.5);
      for (let f = from; f < Math.min(n, 15); f += 0.35) {
        const vx = Math.sin(lean) * v * 1.9, vy = -Math.cos(lean) * v + f * 0.15, x = u.cx + Math.sin(lean) * u.rx * 0.7 + vx * f, y = base - Math.cos(lean) * v * f + f * f * 0.075, tip = n - f < 0.4;
        if (n > 12 && noise(i * 31 + Math.floor(f * 3)) < (n - 12) / 9) continue;
        put(x, y, tip ? (n < 9 ? "O" : "o") : n - f > 4.5 ? "." : way(vx / 2, vy), water(tip ? 0 : Math.min(1, (n - f) / 6)));
      }
    }
    // and rings spreading where it started
    for (let r = 0; r < 2; r++) { const w = (n - r * 5) * 0.85; if (w > 1 && n < 19) for (let a = 0; a < TAU; a += 1.4 / w) put(u.cx + Math.cos(a) * (u.rx * 0.5 + w), base + 0.5 + Math.sin(a) * w * 0.12, Math.abs(Math.cos(a)) > 0.93 ? (Math.cos(a) > 0 ? ")" : "(") : "~", water(0.4 + r * 0.5)); }
  }],
  "WATER GUN": [26, (n, u, put) => stream(n, u, { len: 30, speed: 2.8, until: 13, thick: 1.1, wave: 0.9, drop: 3, core: "=#", color: water }, put)],
  "HYDRO PUMP": [36, (n, u, put) => stream(n, u, { len: 60, speed: 4.4, until: 20, thick: 3.2, wave: 1, drop: 3, core: "=#", color: water }, put)],
  "HYPER BEAM": [46, (n, u, put) => {
    if (n < 16) for (let i = 0; i < 34; i++) { // (gathering it first)
      const f = clamp(n / 16 - noise(i) * 0.35), r = (1 - f) * (10 + noise(i + 7) * 12), a = i * 2.4 + n * 0.12;
      put(u.mx + Math.cos(a) * r * 1.7, u.my + Math.sin(a) * r * 0.8, f > 0.6 ? "@" : f > 0.3 ? "*" : "+", fire(1 - f));
    } else stream(n, u, { from: 15, len: 90, speed: 7, until: 32, thick: 4, wave: 0.3, core: "#@", color: fire }, put);
  }],
  "BUBBLE BEAM": [38, (n, u, put) => {
    for (let i = 0; i < 13; i++) {
      const f = n - i * 1.15, life = 15 + noise(i + 3) * 6;
      if (f <= 0 || f > life + 3) continue;
      const g = Math.min(f, life), x = u.mx + u.dir * (g * (1.5 + noise(i) * 0.9) + 1), y = u.my + Math.sin(g * 0.45 + i * 1.9) * (0.6 + g * 0.24) - g * g * 0.012;
      if (f > life) { // (pop)
        const r = 1 + (f - life);
        for (let q = 0; q < 6; q++) { const a = (q / 6) * TAU + i; put(x + Math.cos(a) * r * 1.8, y + Math.sin(a) * r, f - life < 1.5 ? "*'.`,\""[q] : ".", water(0.2 + (q % 3) * 0.3)); }
        continue;
      }
      const art = BUBBLES[Math.min([1, 3, 2, 3, 1, 2][i % 6], Math.floor(f / 2.2))], wob = Math.sin(f * 0.9 + i) * 0.3;
      art.forEach((row, j) => [...row].forEach((c, q) => { if (c !== " ") put(x + q - (row.length - 1) / 2 + wob * (j - 1), y + j - (art.length - 1) / 2, c, c === "'" ? water(0) : j === 0 ? water(0.3) : water(0.55 + (q / row.length) * 0.4)); }));
    }
  }],
  "TWISTER": [44, (n, u, put) => {
    const x0 = u.mx + u.dir * (7 + n * 0.55), grow = clamp(n / 10) * clamp((44 - n) / 10), H = 10;
    for (let y = -H; y <= H; y++) {
      const wide = (1.5 + (H - y) * 0.62 + Math.sin(y * 0.9 - n * 0.8) * 0.5) * grow, sway = Math.sin(y * 0.24 + n * 0.3) * 2.2 * (0.4 + (y + H) / H / 3);
      if (wide < 0.8) continue;
      // Bands of water wind up its front; the gaps show the far side going the other way
      for (let i = -Math.floor(wide); i <= wide; i++) {
        const side = Math.asin(clamp((i / wide + 1) / 2) * 2 - 1), band = Math.sin(y * 1.05 - side * 1.15 + n * 1.1), back = Math.sin(y * 1.05 + side * 1.15 + n * 1.1 + 2);
        if (band > 0.15) put(x0 + sway + i, u.cy + y, band > 0.8 ? "#" : band > 0.45 ? "=" : "~", water(clamp(0.95 - band + Math.abs(i / wide) * 0.4)));
        else if (back > 0.75) put(x0 + sway + i, u.cy + y, "-", ink(84, 108, 196));
      }
      put(x0 + sway - wide - 0.6, u.cy + y, y % 2 ? "(" : "\\", water(0.7)); put(x0 + sway + wide + 0.6, u.cy + y, y % 2 ? ")" : "/", water(0.7));
    }
    // (spray flung off it, and stirred up at its foot)
    for (let i = 0; i < 26; i++) {
      const f = (n * 0.07 + noise(i)) % 1, y = H - noise(i + 9) * H * 2, a = noise(i + 4) * TAU + n * 0.5, r = (3 + (H - y) * 0.6) * (1 + f * 0.9) * grow;
      if (grow > 0.3) put(x0 + Math.cos(a) * r, u.cy + y + f * 2, f < 0.4 ? "o" : f < 0.7 ? "'" : ".", water(f));
    }
  }],
  "AQUA RING": [48, (n, u, put) => {
    for (let r = 0; r < 4; r++) {
      const f = (n - r * 7) / 26;
      if (f <= 0 || f >= 1) continue;
      const wide = u.rx * (0.6 + f * 0.95), y = u.cy + u.ry * (1.05 - f * 2.1), count = Math.round(wide * 4);
      for (let i = 0; i < count; i++) {
        const a = (i / count) * TAU;
        if (Math.sin(a) < 0 && Math.abs(Math.cos(a)) < 0.7) continue; // (it goes round behind)
        put(u.cx + Math.cos(a) * wide, y + Math.sin(a) * 2.6, f < 0.7 ? "o~"[i % 2] : ".", i % 5 ? water(0.3 + f * 0.5) : ink(255, 176, 214));
      }
    }
  }],
  "OCTAZOOKA": [44, (n, u, put) => {
    const FLY = 11, far = 34, at = (m) => [u.mx + u.dir * (m / FLY) * far, u.my - Math.sin((m / FLY) * Math.PI) * 4];
    const deep = [58, 44, 104], pale = [188, 164, 246], tone = (v) => ink(deep[0] + (pale[0] - deep[0]) * v, deep[1] + (pale[1] - deep[1]) * v, deep[2] + (pale[2] - deep[2]) * v);
    if (n < FLY) {
      // A glossy ball of ink, trailing drips
      for (let s = 1; s < 9; s++) { const m = n - s * 0.55; if (m > 0) { const [x, y] = at(m); put(x, y + Math.sin(s * 2.1) * 0.8 + s * 0.12, s < 3 ? "@" : s < 6 ? "o" : ".", tone(0.35 + s * 0.06)); } }
      const [x, y] = at(n);
      [" .--. ", "(' @@)", "(@@@#)", " `--' "].forEach((row, j) => [...row].forEach((c, q) => { if (c !== " ") put(x + q - 2.5, y + j - 1.5, c, c === "'" ? ink(255, 255, 255) : c === "@" ? tone(0.28) : c === "#" ? tone(0.1) : tone(0.95)); }));
      return;
    }
    const hit = n - FLY, [x0, y0] = at(FLY), open = 1 - (1 - clamp(hit / 6)) ** 3, thin = clamp((hit - 7) / 24);
    // It bursts: jets shoot out all round
    if (hit < 10) for (let s = 0; s < 11; s++) {
      const a = (s / 11) * TAU + noise(s) * 0.4, len = (6 + noise(s + 4) * 6) * Math.min(1, hit / 4), from = Math.max(0, hit - 3) * 1.3;
      for (let i = from; i < len; i++) put(x0 + Math.cos(a) * i * 2, y0 + Math.sin(a) * i, i > len - 1.5 ? "o" : Math.abs(Math.cos(a)) > 0.85 ? "-" : Math.abs(Math.cos(a)) < 0.35 ? "|" : Math.cos(a) * Math.sin(a) > 0 ? "\\" : "/", tone(0.55 + (i / len) * 0.4));
    }
    // and hangs in the water as a cloud that curls, thins and drifts off
    const R = Math.max(0.5, 6 * open * (1 + thin * 0.35));
    for (let j = -Math.ceil(R); j <= R; j++) for (let i = -Math.ceil(R * 2.1); i <= R * 2.1; i++) {
      const a = i / 2.1, d = Math.hypot(a, j) / R, curl = Math.sin(a * 0.75 + Math.sin(j * 0.6 + n * 0.09) * 1.5 + n * 0.05) + Math.sin(j * 0.95 - Math.sin(a * 0.5 - n * 0.07) * 1.4);
      const v = (1 - d * d) * 1.15 + curl * 0.24 - thin * 1.15;
      if (v < 0.08) continue;
      put(x0 + i, y0 + j - thin * 2.5, ".:;+*%#@"[Math.min(7, Math.floor(v * 7.5))], tone(clamp(0.95 - v * 0.8 + curl * 0.1)));
    }
  }],
  "DISCHARGE": [26, (n, u, put) => {
    const seed = Math.floor(n / 4), fade = clamp((26 - n) / 8);
    for (let b = 0; b < 7; b++) {
      const a = (b / 7) * TAU + noise(b + seed * 11) * 0.7, len = (9 + noise(b * 5 + seed) * 13) * Math.min(1, n / 4);
      let off = 0;
      for (let i = 2; i < len; i++) {
        if (i % 3 === 0) off = (noise(b * 17 + i + seed * 29) - 0.5) * 5;
        if (noise(i + b) > fade) continue;
        const x = u.cx + Math.cos(a) * (u.rx * 0.7 + i) * 1.3 - Math.sin(a) * off, y = u.cy + Math.sin(a) * (u.ry * 0.7 + i * 0.62) + Math.cos(a) * off * 0.5;
        put(x, y, i % 3 ? (off > 0 ? "/" : "\\") : "*", i % 3 ? ink(255, 226, 92) : ink(255, 255, 226));
      }
    }
  }],
  "ANCIENT POWER": [48, (n, u, put) => {
    const THROW = 26, sand = ink(214, 194, 156), lit = ink(244, 228, 190), mid = ink(168, 146, 112), dark = ink(112, 94, 76), hot = ink(255, 196, 84);
    for (let i = 0; i < 5; i++) {
      const wait = i * 1.6, up = clamp((n - wait) / 11), rise = 1 - (1 - up) ** 3, a = (i / 5) * TAU + Math.min(n, THROW) * 0.11, out = Math.max(0, n - THROW - i * 0.9);
      if (up <= 0) continue;
      // They tear loose from below, circle, then fly outward
      const r = 1.45 + (out * out) * 0.008, x = u.cx + Math.cos(a) * (u.rx + 5) * r, y = u.cy + Math.sin(a) * (u.ry + 2) * r * 0.95 + (1 - rise) * 13 + Math.sin(n * 0.3 + i) * 0.5;
      if (up < 1) for (let s = 0; s < 7; s++) put(x + (noise(s + i * 9) - 0.5) * 9, y + 3 + noise(s + i) * 6 * up, ".,:'"[s % 4], s % 2 ? mid : sand);
      if (out < 12) {
        if (out > 1) for (let s = 1; s < 7; s++) put(x - Math.cos(a) * s * 2.4, y - Math.sin(a) * s * 1.1, s < 3 ? "=" : s < 5 ? "-" : ".", s < 3 ? hot : sand);
        const art = ROCKS[(i + Math.floor(n / 9)) % 4];
        art.forEach((row, j) => [...row].forEach((c, q) => { if (c !== " ") put(x + q - row.length / 2, y + j - 2, c, c === "*" ? hot : c === "." && j && j < 4 ? lit : c === ":" ? sand : c === "%" ? mid : c === "#" ? dark : sand); }));
      } else {
        // and shatter
        const b = out - 12;
        for (let s = 0; s < 9; s++) { const q = (s / 9) * TAU + i, v = b * (0.9 + noise(s + i * 5) * 0.8); if (b < 4 + noise(s) * 5) [...(b < 4 ? SHARDS[s % 4] : ".'")].forEach((c, z) => put(x + Math.cos(q) * v * 2 + z, y + Math.sin(q) * v + b * b * 0.05, c, s % 3 ? sand : b < 3 ? hot : mid)); }
      }
    }
  }],
  "CRUNCH": [22, (n, u, put) => {
    const shut = n < 9 ? (1 - n / 9) ** 2 : clamp((n - 14) / 8), x0 = u.mx + u.dir * 7, bone = ink(255, 252, 238), gum = ink(222, 96, 120);
    for (let i = -7; i <= 7; i++) {
      const bow = Math.abs(i) * 0.22;
      for (const s of [-1, 1]) {
        const y = u.my + s * (1 + shut * 7 - bow * 0.5);
        put(x0 + i, y + s, "=", gum); put(x0 + i, y, i % 2 ? (s < 0 ? "V" : "^") : (s < 0 ? "v" : "A"), bone);
      }
    }
    if (n > 8 && n < 14) for (let i = 0; i < 10; i++) put(x0 + Math.cos(i * 0.63) * (n - 4) * 1.7, u.my + Math.sin(i * 0.63) * (n - 6), "*", bone);
  }],
  "WATER PULSE": [36, (n, u, put) => {
    for (let r = 0; r < 4; r++) {
      const f = n - r * 5;
      if (f <= 0 || f > 19) continue;
      const R = 1.5 + f * 0.5, x = u.mx + u.dir * f * 1.9, old = clamp((f - 12) / 7);
      for (let j = -Math.floor(R); j <= R; j++) {
        const bow = Math.sqrt(Math.max(0, 1 - (j / (R + 0.4)) ** 2)), slope = Math.abs(j) / R;
        if (noise(j * 7 + r) < old * 0.8) continue;
        const face = slope < 0.55 ? (u.dir > 0 ? ")" : "(") : (j < 0) === (u.dir > 0) ? "\\" : "/";
        put(x + u.dir * bow * R * 0.9, u.my + j, face, r % 2 ? ink(255, 170, 212) : water(f / 24)); if (slope < 0.7) put(x + u.dir * (bow * R * 0.9 - 2), u.my + j, u.dir > 0 ? ")" : "(", r % 2 ? ink(196, 120, 176) : water(0.9));
        if (f < 14 && Math.abs(j) === Math.floor(R)) put(x + u.dir * (bow * R * 0.9 - 1.5), u.my + j * 1.2, "o", water(0.2));
      }
    }
  }],
  "AQUA JET": [26, (n, u, put) => {
    const fade = clamp((26 - n) / 8), on = clamp(n / 4), rx = u.rx + 3, ry = u.ry + 1.5, front = u.dir > 0 ? ")" : "(";
    // Water piles up in front of it in curved sheets
    for (let r = 0; r < 3; r++) for (let j = -Math.ceil(ry); j <= ry; j++) {
      const v = j / (ry + 0.5), x = Math.sqrt(Math.max(0, 1 - v * v)) * (rx + 2.2 * r) - 1.5 * r * Math.abs(v) + Math.sin(n * 1.6 + r) * 0.5;
      if (noise(j * 5 + r * 11 + Math.floor(n)) > fade * on * (1 - r * 0.25)) continue;
      put(u.cx + u.dir * x, u.cy + j, Math.abs(v) < 0.55 ? front : (v < 0) === (u.dir > 0) ? "\\" : "/", water(r * 0.45));
    }
    // and streams back over and under it, long and rippling, breaking into bubbles
    for (let j = -Math.ceil(ry) - 1; j <= ry + 1; j++) {
      const v = Math.abs(j) / (ry + 1), inner = v < 0.8, long = 1 + rx * (inner ? 2.3 : 2.9) * (0.75 + noise(j + 20) * 0.35) * on;
      for (let i = inner ? rx * 0.95 : -rx * 0.25; i < long; i++) {
        const f = clamp((i + rx * 0.25) / (long + rx * 0.25)), run = Math.floor(i - n * 3.4 + j * 3.7), beat = ((run % 11) + 11) % 11;
        if (beat > 8 - f * 4 || noise(run + j * 13) < f * 0.45 || noise(run * 3 + j) > fade) continue;
        put(u.cx - u.dir * i, u.cy + j * (1 - f * 0.22) + Math.sin(i * 0.3 - n * 0.9) * f * 0.9, f > 0.8 ? "o."[run & 1] : beat < 2 ? "=" : beat < 6 ? "~" : "-", water(clamp(f * 0.8 + (beat > 4 ? 0.2 : 0))));
      }
    }
  }],
  "AEROBLAST": [36, (n, u, put) => {
    const head = Math.min(110, n * 7), tail = Math.floor(Math.max(0, (n - 24) * 9));
    for (let i = tail; i < head; i++) {
      const wide = 1.2 + i * 0.09;
      for (let s = 0; s < 4; s++) {
        const a = i * 0.32 - n * 1.3 + (s / 4) * TAU, z = Math.cos(a);
        put(u.mx + u.dir * i, u.my + i * 0.1 + Math.sin(a) * wide, z > 0.3 ? "=" : z > -0.4 ? "~" : "-", z > 0.3 ? ink(255, 255, 255) : s % 2 ? ink(150, 206, 255) : ink(188, 176, 255));
      }
      if (i % 2) put(u.mx + u.dir * i, u.my + i * 0.1, "*", ink(236, 250, 255));
    }
  }],
  "WATER SPOUT": [48, (n, u, put) => {
    const y0 = u.cy - u.ry, high = Math.min(1, n / 9) * 26 * clamp((48 - n) / 14);
    for (let j = 0; j < high; j++) {
      const f = j / 26, wide = 1.5 + f * f * 13;
      for (let i = -wide; i <= wide; i++) if (noise(Math.round(i) * 7 + j * 13 + Math.floor(n * 1.5) * 3) > f * 0.62) put(u.cx + i, y0 - j, Math.abs(i) < wide * 0.4 ? "|" : i < 0 ? "\\" : "/", water(Math.abs(i) / wide));
    }
    for (let i = 0; i < 90; i++) { // (and falls back down all round)
      const f = ((n * 0.05 + noise(i)) % 1) * Math.min(1, n / 14), side = (noise(i + 200) - 0.5) * 2;
      if (n > 7 && n < 44) put(u.cx + side * (10 + f * 26), y0 - 24 + f * f * 40 - Math.abs(side) * 2, f < 0.5 ? "o" : ".", water(noise(i + 4)));
    }
  }],
  "RECOVER": [36, (n, u, put) => {
    for (let i = 0; i < 16; i++) {
      const f = (n / 22 - noise(i) * 0.6);
      if (f <= 0 || f >= 1) continue;
      put(u.cx + (noise(i + 5) - 0.5) * u.rx * 2.6, u.cy + u.ry - f * u.ry * 2.8, f < 0.7 ? "+" : ".", i % 3 ? ink(150, 255, 170) : ink(255, 250, 190));
    }
  }],
};
export function playMove(name, n, u, put, light) { dim = light ? 0.86 : 1; MOVES[name][1](n, u, put); }
// How a move carries its user along: sideways and up (in its own widths), and turning
export function moveBody(name, n) {
  const f = n / MOVES[name][0];
  if (name === "SPLASH") return { x: 0, y: -Math.sin(f * Math.PI) * 0.75, r: f * TAU };
  if (name === "HYPER BEAM") return { x: n < 15 ? -n * 0.004 : -0.16 * Math.max(0, 1 - (n - 15) / 26), y: 0, r: n > 15 && n < 34 ? Math.sin(n * 2.4) * 0.02 : 0 };
  if (name === "HYDRO PUMP") return { x: -0.09 * Math.sin(f * Math.PI), y: 0, r: 0 };
  if (name === "CRUNCH") return { x: 0.22 * Math.sin(f * Math.PI), y: 0, r: 0 };
  if (name === "OCTAZOOKA") return { x: -0.12 * Math.max(0, 1 - n / 8), y: 0, r: 0 };
  return { x: 0, y: 0, r: 0 };
}
