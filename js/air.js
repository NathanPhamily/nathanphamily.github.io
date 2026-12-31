// What the air over Ann Arbor is doing right now, for the mountains and the two skies: the real weather
// (js/weather.js) and the site's time of day as a few plain numbers, and whatever's falling through it
import { annArbor } from "./weather.js";
import { sfx } from "./sound.js";
import { town } from "./town.js";

const { sin, abs, min, max, round, random, floor, PI, hypot } = Math, RAD = PI / 180;
const cl = (t) => (t < 0 ? 0 : t > 1 ? 1 : t), num = (v) => typeof v === "number" && isFinite(v);
const root = document.documentElement, calm = matchMedia("(prefers-reduced-motion: reduce)"), ask = new URLSearchParams(location.search);
let wx = null;

// morning, day, evening or night; on a fixed theme, that theme's
export const hourNow = () => (["morning", "day", "evening", "night"].includes(root.dataset.time) ? root.dataset.time : root.dataset.theme === "light" ? "day" : "night");
const SEASONS = ["winter", "spring", "summer", "fall"];
// (by the date, as the pond has it: winter from December, spring from March, and so on; ?season=fall picks one)
export const season = () => (SEASONS.includes(ask.get("season")) ? ask.get("season") : SEASONS[floor(((new Date().getMonth() + 1) % 12) / 3)]);
const winter = () => season() === "winter";

// cover: how much of the sky is cloud. fall: "snow", "rain" or "". rate: how hard. lying: the snow on the
// ground, by its real depth. fog: how thick. push: the wind, + to the right. dull: how much light's gone
export function airNow() {
  const n = wx?.now, kind = wx?.kind || "clear", wet = kind === "rain" || kind === "storm";
  // (up here there's a little snow about all winter, even when it's gone from town)
  // (in Austin, only when it's really there, and no petals out of season)
  const tx = town().id === "tx";
  const depth = tx ? (wx && num(wx.snow) ? wx.snow : 0) : max(wx && num(wx.snow) ? wx.snow : winter() ? 0.05 : 0, winter() ? 0.012 : 0);
  const cover = kind === "clear" ? min(0.2, (n?.cloud ?? 10) / 100) : kind === "cloudy" ? max(0.6, (n?.cloud ?? 75) / 100) : 0.92;
  const rate = kind === "snow" ? cl(0.3 + (n?.snow || 0.1) * 0.9) : wet ? cl(0.25 + (n?.rain || 0.05) * 2.4 + (kind === "storm" ? 0.35 : 0)) : 0;
  const wind = n?.wind ?? 4, push = cl(wind / 28) * (sin((n?.dir ?? 270) * RAD) > 0.1 ? -1 : 1);
  return {
    hour: hourNow(), season: season(), kind, cover: round(cover * 10) / 10, fall: kind === "snow" ? "snow" : wet ? "rain" : "", litter: kind === "snow" || wet ? "" : { spring: "petals", fall: "leaves" }[season()] || "", rate: round(rate * 5) / 5, storm: kind === "storm",
    lying: depth < 0.01 ? 0 : round((0.3 + 0.7 * cl((depth - 0.01) / 0.24)) * 5) / 5, fog: kind === "fog" ? 1 : kind === "snow" ? 0.3 : wet ? 0.25 : 0,
    push: round(push * 4) / 4, cold: tx ? depth >= 0.01 : wx && num(wx.temp) ? wx.temp <= 40 : winter(), ...(tx ? { tx } : {}),
    dull: { clear: 0, cloudy: 0.5 * cover, fog: 0.6, rain: 0.75, snow: 0.55, storm: 1 }[kind],
  };
}
// Told when any of it changes. The first look waits a moment for the real reading, but not for long
const ears = new Set(); let was = "";
export const airKey = () => JSON.stringify(airNow());
export const onAir = (f) => { ears.add(f); return () => ears.delete(f); };
const tell = () => { const k = airKey(); if (k === was) return; was = k; for (const f of ears) f(); };
document.addEventListener("weatherreading", (e) => { wx = e.detail || null; tell(); });
document.addEventListener("themechange", tell); document.addEventListener("townchange", tell);
export const airReady = Promise.race([annArbor().then((r) => { wx = r || wx; }), new Promise((r) => setTimeout(r, 1500))]).then(() => { was = airKey(); });

// Under cloud the colours go flatter, greyer and darker
export function dulled(air, c, light = 1) {
  if (!air.dull) return c;
  const g = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11, k = air.dull * 0.72, d = 1 - air.dull * ({ snow: 0.1, rain: 0.26, storm: 0.52 }[air.kind] ?? 0.12) * light;
  return [(c[0] + (g * 0.9 - c[0]) * k) * d, (c[1] + (g * 0.99 - c[1]) * k) * d, (c[2] + (g * 1.15 - c[2]) * k) * d].map((v) => max(0, min(255, v)));
}

/* ---------- What falls ---------- */
// Three sheets of characters, near to far, each drawn once and sliding for ever down its own slope: a
// sheet matches itself a step further on, so there's no seam and nothing to draw as it goes
const FLAKES = [["*", "*", "+"], ["*", "'", "."], [".", "'", "."]];
// (petals and leaves come down the same way, but fewer, turned every which way, and swinging as they go)
const LITTER = { petals: { ch: [",", "'", "*", ","], c: ["#ffb3cd", "#ffd0e0", "#f78fb3", "#fff0f5"], edge: "#a8446c" }, leaves: { ch: ["*", "'", "*", ","], c: ["#e8823a", "#f0b03c", "#c9492e", "#d9a441"], edge: "#5a2413" } };
export function createFalling() {
  const box = Object.assign(document.createElement("div"), { className: "falling" }); box.setAttribute("aria-hidden", "true");
  let runs = [], on = false, air = null, W = 0, H = 0, key = "", timer = 0;
  function sheetOf(i, snow, dark) {
    const bits = !air.fall && LITTER[air.litter], P = round([520, 430, 350][i] * (H < 620 ? 0.8 : 1)), size = bits ? [24, 18, 13][i] * (air.litter === "petals" ? 1.15 : 0.9) : snow ? [26, 18, 12][i] : [17, 13, 10][i], lean = bits ? air.push * 1.1 + (air.push < 0 ? -0.22 : 0.22) : snow ? air.push * 0.85 + 0.06 : air.push * 0.42, dx = round(P * lean);
    const wide = W + abs(dx) * 2 + 40, dpr = min(devicePixelRatio || 1, 1.5), c = document.createElement("canvas"), g = c.getContext("2d"), H2 = Math.ceil(H / P) * P + P;
    c.width = wide * dpr; c.height = H2 * dpr; c.style.cssText = `width:${wide}px;height:${H2}px;left:${-abs(dx) - 20}px;top:${-P}px`; g.scale(dpr, dpr);
    g.font = `${snow ? 700 : 600} ${size}px "JetBrains Mono", ui-monospace, monospace`; g.textAlign = "center"; g.textBaseline = "middle";
    const many = bits ? round((wide * P) / [60000, 34000, 24000][i]) : round((wide * P) / (snow ? [11000, 5200, 2600][i] : [6200, 4200, 3400][i]) * (0.35 + air.rate * 0.95)), span = wide + H2 * abs(lean) * 2;
    for (let k = 0; k < many; k++) {
      const x0 = random() * span - H2 * abs(lean) * 2 * (lean > 0 ? 1 : 0), y0 = random() * P, turn = random() * PI * 2, hue = bits && bits.c[floor(random() * 4)], ch = bits ? bits.ch[floor(random() * 4)] : snow ? FLAKES[i][floor(random() * 3)] : "|", a = bits ? 0.8 + random() * 0.2 : snow ? 0.7 + random() * 0.3 : [0.62, 0.46, 0.34][i] * (0.7 + random() * 0.5);
      for (let y = y0, x = x0; y < H2 + 20; y += P, x += dx) {
        g.save(); g.translate(x, y);
        if (bits) { g.rotate(turn + y * 0.004); if (i < 2) { g.globalAlpha = dark ? 0.5 : 0.7; g.fillStyle = bits.edge; g.fillText(ch, 1, 1.2); } g.globalAlpha = a; g.fillStyle = hue; g.fillText(ch, 0, 0); g.restore(); continue; }
        if (!snow) { g.rotate(-Math.atan(lean)); g.scale(0.9, 1.5); }
        // (a dark edge, so a flake still shows against cloud and snow)
        if (snow && i < 2 && !dark) { g.globalAlpha = 0.5; g.fillStyle = "#54718c"; g.fillText(ch, 1, 1.2); }
        g.globalAlpha = a; g.fillStyle = snow ? "#ffffff" : dark ? "#c6daf0" : "#3f6486"; g.fillText(ch, 0, 0); g.restore();
      }
    }
    const lay = document.createElement("div"); lay.append(c);
    const secs = bits ? [9, 11.5, 15][i] * (1 - abs(air.push) * 0.4) : snow ? [5.2, 7.6, 11][i] * (1.15 - air.rate * 0.3) : [0.62, 0.72, 0.86][i] * (1.15 - air.rate * 0.3), A = [c.animate({ transform: ["translate3d(0,0,0)", `translate3d(${dx}px,${P}px,0)`] }, { duration: secs * 1000, iterations: Infinity })];
    if (snow || bits) A.push(lay.animate({ transform: bits ? ["translate3d(-26px,-6px,0)", "translate3d(0,8px,0)", "translate3d(26px,-6px,0)"] : ["translate3d(-9px,0,0)", "translate3d(9px,0,0)"] }, { duration: [2300, 3100, 4100][i], iterations: Infinity, direction: "alternate", easing: "ease-in-out" }));
    return [lay, A];
  }
  // Lightning: the sky goes white a moment, twice, and there it is, down to the ridge; the thunder's behind it
  function strike() {
    if (!on || calm.matches || document.hidden) return;
    const flash = document.createElement("div"), c = document.createElement("canvas"), g = c.getContext("2d"), cell = max(3, round(H / 170)), w = round(W * 0.34), h = round(H * (0.4 + random() * 0.16));
    c.width = w; c.height = h; c.style.left = round(W * (0.05 + random() * 0.62)) + "px"; flash.className = "falling__flash"; c.className = "falling__bolt";
    const fork = (x, y, to, fat, dir) => { while (y < to) { const run = 2 + floor(random() * 5), s = random() < 0.24 ? -dir : dir; for (let i = 0; i < run && y < to; i++) { g.fillStyle = "#9fc3ff"; g.fillRect((x - fat) * cell, y * cell, (fat * 2 + 1) * cell, cell); g.fillStyle = "#ffffff"; g.fillRect((x - fat + 1) * cell, y * cell, max(1, fat * 2 - 1) * cell, cell); x += s; y++; } if (fat > 1 && random() < 0.3) fork(x, y, min(to, y + 10 + random() * 22), 1, -dir); if (random() < 0.5) dir = -dir; } };
    fork(w / cell / 2, 0, h / cell, 2, random() < 0.5 ? -1 : 1);
    box.append(flash, c); flash.animate({ opacity: [0, 0.34, 0.08, 0.26, 0] }, { duration: 620 }); c.animate({ opacity: [0, 1, 0.35, 1, 0.8, 0] }, { duration: 620, easing: "steps(12)" }).onfinish = () => { flash.remove(); c.remove(); };
    const far = 500 + random() * 1100; setTimeout(() => { if (on) sfx("thunder"); }, far);
  }
  const again = () => { clearTimeout(timer); if (on && air?.storm) timer = setTimeout(() => { strike(); again(); }, 6000 + random() * 9000); };
  return {
    box, strike,
    // (dark: whether it's against a dark sky)
    set(next, w, h, dark) {
      air = next; const what = air.fall || air.litter, k = [what, air.rate, air.push, air.storm, w, h, dark].join(); if (k === key) return; key = k; W = w; H = h;
      for (const a of runs) a.cancel(); runs = []; if (!what) { box.replaceChildren(); clearTimeout(timer); return; }
      const made = [2, 1, 0].map((i) => sheetOf(i, air.fall === "snow", dark)); box.replaceChildren(...made.map((m) => m[0])); runs = made.flatMap((m) => m[1]);
      for (const a of runs) { a.currentTime = random() * 4000; if (!on) a.pause(); } again();
    },
    run(want) { if (want === on) return; on = want; for (const a of runs) want ? a.play() : a.pause(); again(); },
  };
}
