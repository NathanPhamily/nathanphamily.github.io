// The pond's sky, carried over the top of the Projects page so the two feel like one place:
// the same color for the time of day (js/sky.js), the stars, the moon, the northern lights,
// and Ann Arbor's rain or snow. Not after diving in, since then the page starts underwater
import { createGrid } from "./ascii.js";
import { annArbor } from "./weather.js";
import { sunAt, moonAt, moonCells, aurora, spaceWeather, auroraStrength } from "./sky.js";

const band = document.querySelector("[data-sky-band]");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const TICK_MS = 1000 / 12;

if (band && !document.documentElement.classList.contains("deep-in")) {
  const canvas = band.querySelector("canvas");
  const G = createGrid(canvas, ["white", "line", "foam"]);
  const { INK } = G;
  let tick = 0, wx = null, kp = null, sun = sunAt(), moon = moonAt(), light = false, bg = [15, 21, 19];
  let stars = [], drops = [], keepOff = [], seen = true, rafId = 0, last = 0, acc = 0;
  const mixTo = (a, b, t) => ((Math.round(a[0] + (b[0] - a[0]) * t) << 16) | (Math.round(a[1] + (b[1] - a[1]) * t) << 8) | Math.round(a[2] + (b[2] - a[2]) * t));

  function readColors() {
    G.readPalette();
    light = document.documentElement.dataset.theme === "light";
    const v = parseInt((getComputedStyle(document.documentElement).getPropertyValue("--bg").trim() || "#0f1513").slice(1), 16);
    bg = [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  }
  // The links and headings stay clear of stars and the moon
  function layout() {
    G.resize();
    const b = canvas.getBoundingClientRect();
    keepOff = [...document.querySelectorAll(".nav a, .nav button, .page h1, .page__lede")].map((el) => {
      const r = el.getBoundingClientRect();
      return [(r.left - b.left) / G.cw - 2, (r.top - b.top) / G.ch - 1, (r.right - b.left) / G.cw + 2, (r.bottom - b.top) / G.ch + 1];
    });
    let seed = 7;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    stars = Array.from({ length: Math.round(G.cols * G.rows * 0.006) }, () => ({ x: Math.floor(rand() * G.cols), y: Math.floor(rand() * G.rows * 0.8), ph: rand() * 6.28, big: rand() < 0.2 }));
  }
  const clear = (x, y) => !keepOff.some(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1);
  const overcast = () => wx && ["cloudy", "fog", "rain", "snow", "storm"].includes(wx.kind);
  const falling = () => wx && ["rain", "snow", "storm"].includes(wx.kind);

  // The moon goes in the margin right of the text, if there's room for it
  function moonSpot() {
    const r = G.W < 900 ? 2 : 3, page = document.querySelector(".page").getBoundingClientRect(), b = canvas.getBoundingClientRect();
    const left = Math.ceil((page.right - b.left) / G.cw) + 2 * r + 3, right = G.cols - 2 * r - 4;
    const horizon = G.rows - 3, top = Math.max(r + 1, Math.ceil(keepOff[0] ? keepOff.reduce((m, k) => Math.min(m, k[3]), Infinity) : 0) + r + 1);
    if (right - left < 4 * r || horizon - top < 2 * r) return null;
    const az = Math.max(-110, Math.min(110, moon.az));
    return { r, x: Math.round(left + ((az + 110) / 220) * (right - left)), y: Math.round(horizon - Math.min(1, Math.max(0, moon.alt) / 65) * (horizon - top)) };
  }

  function draw() {
    G.clear();
    const dark = !light && !overcast();
    if (dark) {
      const s = auroraStrength(kp);
      if (s && sun.alt < -10) aurora((x, y, g, c, a) => { if (clear(x, y)) G.putRgb(x, y, g, mixTo(bg, c, 0.3 + 0.7 * a)); }, G.cols, G.rows - 2, Math.round(G.rows * (0.3 + 0.4 * s)), tick, s);
      const out = 1 - Math.min(1, Math.max(0, (sun.alt + 12) / 9));
      stars.forEach((st, n) => {
        if (n >= out * stars.length || !clear(st.x, st.y)) return;
        const tw = Math.sin(tick * 0.05 + st.ph);
        if (tw > -0.6) G.put(st.x, st.y, st.big && tw > 0.7 ? "+" : tw > 0.85 ? "*" : ".", st.big || tw > 0.85 ? INK.white : INK.line);
      });
      const spot = sun.alt < -2 && moon.alt > -3 && moon.lit > 0.02 && moonSpot();
      if (spot) {
        const low = 1 - Math.min(1, Math.max(0, moon.alt / 22)), c = [244, 241 - 46 * low, 232 - 112 * low];
        for (const [dx, dy, g, b] of moonCells(spot.r, moon.age)) G.putRgb(spot.x + dx, spot.y + dy, g, mixTo(bg, c, g === "." && !b ? 0.22 : 0.3 + 0.7 * b));
      }
    }
    // Ann Arbor's rain or snow, coming down past the headings
    const want = falling() ? Math.round(G.cols * (G.W < 700 ? 0.25 : 0.5)) : 0;
    while (drops.length < want) drops.push({ x: Math.random() * (G.cols + 20), y: Math.random() * G.rows, v: 0.8 + Math.random() * 0.9 });
    drops.length = want;
    const snow = wx && wx.kind === "snow";
    for (const d of drops) {
      if (snow) { d.y += d.v * 0.3; d.x += Math.sin(d.y * 0.4 + d.v * 9) * 0.25 - 0.05; } else { d.y += d.v * 1.6; d.x -= d.v * 0.55; }
      if (d.y >= G.rows || d.x < 0) Object.assign(d, { x: Math.random() * (G.cols + 20), y: 0 });
      if (clear(d.x, d.y)) G.put(d.x, d.y, snow ? (d.v > 1.3 ? "*" : ".") : "/", snow ? INK.white : INK.foam);
    }
    G.render();
  }

  function loop(now) {
    rafId = requestAnimationFrame(loop);
    acc = Math.min(acc + now - last, 500); last = now;
    if (acc < TICK_MS) return;
    acc %= TICK_MS; tick++;
    if (tick % 720 === 0) look();
    draw();
  }
  function play() {
    cancelAnimationFrame(rafId);
    if (seen && !document.hidden && !reduceMotion.matches) { last = performance.now(); rafId = requestAnimationFrame(loop); } else draw();
  }
  function look() {
    sun = sunAt(); moon = moonAt();
    annArbor().then((w) => { wx = w; if (reduceMotion.matches) draw(); });
    spaceWeather().then((sw) => { kp = sw ? sw.kp : null; if (reduceMotion.matches) draw(); });
  }

  document.fonts.load(`10px "JetBrains Mono"`).catch(() => {}).then(() => {
    readColors(); layout(); look(); play();
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; play(); }).observe(band.querySelector("canvas"));
    document.addEventListener("visibilitychange", play);
    reduceMotion.addEventListener("change", play);
    window.addEventListener("resize", () => { layout(); draw(); });
    document.addEventListener("themechange", () => { readColors(); draw(); });
  });
}
