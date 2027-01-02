// The pond's sky, carried over the top of the Projects page so the two feel like one place:
// the same color for the time of day (js/sky.js), the stars, the moon, the northern lights,
// and Ann Arbor's rain or snow. Not after diving in, since then the page starts underwater.
// In Ann Arbor time the route's far horizon (js/route.js) fills the bottom of the band, and
// Contact and 404 carry a thin strip of just that. Every [data-sky-band] on the page is handled
import { createGrid } from "./ascii.js";
import { annArbor, fakeNow } from "./weather.js";
import { horizon, routeKey } from "./route.js";
import { sunAt, moonAt, moonCells, sunCells, lightOf, aurora, spaceWeather, auroraStrength } from "./sky.js";

const root = document.documentElement;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const TICK_MS = 1000 / 12;
const mixTo = (a, b, t) => ((Math.round(a[0] + (b[0] - a[0]) * t) << 16) | (Math.round(a[1] + (b[1] - a[1]) * t) << 8) | Math.round(a[2] + (b[2] - a[2]) * t));

// The weather every band shares: one reading, asked for once
let wx = null, kp = null, tick = 0;
const bands = [];
function look() {
  annArbor().then((w) => { wx = w; bands.forEach((b) => b.again()); });
  spaceWeather().then((sw) => { kp = sw ? sw.kp : null; bands.forEach((b) => b.again()); });
}
// The numbers: the reading's, or the calm defaults (?wx= still sets them)
const nowOf = () => (wx && wx.now) || fakeNow(null, location.search);

function setup(band) {
  const strip = band.classList.contains("sky-band--strip");
  const canvas = band.querySelector("canvas");
  // (the route's colour wash, a pixel a cell, behind the characters: Ann Arbor time only)
  const wash = document.createElement("canvas"), washG = wash.getContext("2d");
  wash.className = "sky-band__wash";
  band.appendChild(wash); // (after the canvas in the page, behind it in the paint: see css)
  const G = createGrid(canvas, ["white", "line", "sky-foam"]);
  const { INK } = G;
  let sun = sunAt(), moon = moonAt(), light = false, bg = [15, 21, 19], hr = 0, ready = false;
  let stars = [], keepOff = [], seen = true, rafId = 0, last = 0, acc = 0;
  let rain = { n: 0, p: [] }, snow = { n: 0, p: [] }, hz = null, hzKey = "", drops = [];

  function readColors() {
    G.readPalette();
    light = root.dataset.theme === "light";
    const v = parseInt((getComputedStyle(root).getPropertyValue("--bg").trim() || "#0f1513").slice(1), 16);
    bg = [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  }
  const auto = () => root.dataset.mode === "auto" && !!root.dataset.time;
  const set = (n, v) => { if (v == null) canvas.removeAttribute(n); else if (canvas.getAttribute(n) !== String(v)) canvas.setAttribute(n, v); };
  // The links and headings stay clear of stars and the moon
  function layout() {
    G.resize();
    ready = G.W > 0 && G.H > 0;
    if (!ready) return;
    hr = auto() ? (strip ? G.rows : Math.min(G.rows - 4, 20)) : 0;
    hzKey = "";
    wash.style.display = hr ? "block" : "none";
    if (hr) {
      wash.width = G.cols; wash.height = hr * 2;
      Object.assign(wash.style, { left: "0px", top: (G.rows - hr) * G.ch + "px", width: G.cols * G.cw + "px", height: hr * G.ch + "px" });
    }
    set("data-rows", G.rows);
    const b = canvas.getBoundingClientRect();
    keepOff = strip ? [] : [...document.querySelectorAll(".nav a, .nav button, .page h1, .page__lede")].map((el) => {
      const r = el.getBoundingClientRect();
      return [(r.left - b.left) / G.cw - 2, (r.top - b.top) / G.ch - 1, (r.right - b.left) / G.cw + 2, (r.bottom - b.top) / G.ch + 1];
    });
    let seed = 7;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    stars = strip ? [] : Array.from({ length: Math.round(G.cols * G.rows * 0.006) }, () => ({ x: Math.floor(rand() * G.cols), y: Math.floor(rand() * G.rows * 0.8), ph: rand() * 6.28, big: rand() < 0.2 }));
  }
  const clear = (x, y) => !keepOff.some(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1);
  // (the cover counts in Ann Arbor time only: the fixed looks go by the kind, as they always have)
  const overcast = () => (wx && ["cloudy", "fog", "rain", "snow", "storm"].includes(wx.kind)) || (auto() && nowOf().cloud > 60);

  // The sun and moon go in the margin right of the text, if there's room for them
  function spotOf(body) {
    const r = G.W < 900 ? 2 : 3, page = document.querySelector(".page").getBoundingClientRect(), b = canvas.getBoundingClientRect();
    const left = Math.ceil((page.right - b.left) / G.cw) + 2 * r + 3, right = G.cols - 2 * r - 4;
    const horizon = G.rows - (hr ? hr - 3 : 3), top = Math.max(r + 1, Math.ceil(keepOff[0] ? keepOff.reduce((m, k) => Math.min(m, k[3]), Infinity) : 0) + r + 1);
    if (right - left < 4 * r || horizon - top < 2 * r) return null;
    const az = Math.max(-110, Math.min(110, body.az));
    return { r, x: Math.round(left + ((az + 110) / 220) * (right - left)), y: Math.round(horizon - Math.min(1, Math.max(0, body.alt) / 65) * (horizon - top)) };
  }

  // (the canvas says where each was drawn, for the tests: data-sun, data-moon)
  function mark(name, spot) { set(name, spot ? spot.x + "," + spot.y : null); }

  // The route's horizon along the bottom rows, its wash behind (rebuilt only when what it's built
  // from changes: the layout, the season, the light, the slow weather)
  function horizonRows(n) {
    const depth = wx && typeof wx.snow === "number" ? Math.round((wx.snow / 0.0254) * 100) / 100 : n.depth;
    const o = { town: root.dataset.town, cols: G.cols, rows: hr, narrow: G.W < 700, season: root.dataset.season || "summer", look: root.dataset.time, depth, fdd: n.fdd, cloud: n.cloud, vis: n.vis };
    const key = routeKey(o);
    if (key !== hzKey) {
      hz = horizon(o); hzKey = key;
      washG.putImageData(new ImageData(hz.wash, G.cols, hr * 2), 0, 0);
    }
    const y0 = G.rows - hr;
    for (let y = 0; y < hr; y++) for (let x = 0; x < G.cols; x++) {
      const i = y * G.cols + x;
      if (hz.chars[i]) G.putRgb(x, y0 + y, String.fromCharCode(hz.chars[i]), hz.rgb[i]);
    }
    set("data-route", o.season);
  }

  // Rain and snow from the numbers: the pond's counts, scaled to the band's area, slanting
  // downwind (wind from 270° blows things to the right), easing toward the target
  function fall(list, target, n, flake) {
    list.n = reduceMotion.matches ? target : list.n + (target - list.n) / 120;
    const want = target ? Math.max(1, Math.round(list.n)) : Math.round(list.n);
    const dx = -Math.sin((n.dir * Math.PI) / 180) * (Math.min(n.wind, 40) / 40) * 1.2;
    const spawn = (y) => ({ x: Math.random() * (G.cols + 30) - (dx > 0 ? 30 : 0), y, v: 0.8 + Math.random() * 0.9 });
    while (list.p.length < want) list.p.push(spawn(Math.random() * G.rows));
    list.p.length = want;
    for (const d of list.p) {
      if (flake) { d.y += d.v * 0.3; d.x += Math.sin(d.y * 0.4 + d.v * 9) * 0.25 + dx * 0.4; } else { d.y += d.v * 1.6; d.x += dx; }
      if (d.y >= G.rows || (dx <= 0 ? d.x < 0 : d.x >= G.cols)) Object.assign(d, spawn(0));
      if (clear(d.x, d.y)) G.put(d.x, d.y, flake ? (d.v > 1.3 ? "*" : ".") : dx < -0.05 ? "/" : dx > 0.05 ? "\\" : "|", flake ? INK.white : INK["sky-foam"]);
    }
    return want;
  }

  function draw() {
    if (!ready) return;
    const n = nowOf();
    G.clear();
    const dark = !light && !overcast();
    if (hr) horizonRows(n); else set("data-route", null);
    if (!strip) {
      if (dark) {
        const s = auroraStrength(kp);
        if (s && sun.alt < -10) aurora((x, y, g, c, a) => { if (clear(x, y)) G.putRgb(x, y, g, mixTo(bg, c, 0.3 + 0.7 * a)); }, G.cols, G.rows - 2, Math.round(G.rows * (0.3 + 0.4 * s)), tick, s);
        const out = 1 - Math.min(1, Math.max(0, (sun.alt + 12) / 9));
        stars.forEach((st, k) => {
          if (k >= out * stars.length || !clear(st.x, st.y)) return;
          const tw = Math.sin(tick * 0.05 + st.ph);
          if (tw > -0.6) G.put(st.x, st.y, st.big && tw > 0.7 ? "+" : tw > 0.85 ? "*" : ".", st.big || tw > 0.85 ? INK.white : INK.line);
        });
      }
      // The real sun and moon, in any look (the moon faint against a light page), behind clouds hidden
      const sunSpot = !overcast() && sun.alt > -1 && spotOf(sun);
      if (sunSpot) {
        const t = lightOf(sun.alt).gold, c = [255 - 5 * t, 210 - 70 * t, 110 - 30 * t];
        for (const [dx, dy, g, b] of sunCells(sunSpot.r)) G.putRgb(sunSpot.x + dx, sunSpot.y + dy, g, mixTo(bg, c, 0.35 + 0.65 * b));
      }
      const moonSpot = !overcast() && moon.alt > -3 && moon.lit > 0.02 && spotOf(moon);
      if (moonSpot) {
        const low = 1 - Math.min(1, Math.max(0, moon.alt / 22)), c = [244, 241 - 46 * low, 232 - 112 * low], k = light ? 0.55 : 1;
        for (const [dx, dy, g, b] of moonCells(moonSpot.r, moon.age)) G.putRgb(moonSpot.x + dx, moonSpot.y + dy, g, mixTo(bg, c, k * (g === "." && !b ? 0.22 : 0.3 + 0.7 * b)));
      }
      mark("data-sun", sunSpot); mark("data-moon", moonSpot);
    }
    // Ann Arbor's rain or snow, by its rates (in/hr), coming down past the headings. The pond's
    // counts, for the pond's area, scaled to this band's
    const kind = wx && wx.kind, area = (G.cols * G.rows) / 40000 * (G.W < 700 ? 0.3 : 1);
    if (auto()) {
      const rate = n.rain || (kind === "rain" || kind === "storm" ? 0.02 : 0), flakes = n.snow || (kind === "snow" ? 0.1 : 0);
      const r = rate > 0 ? Math.max(3, Math.round(300 * Math.sqrt(Math.min(1, rate)) * area)) : 0;
      const f = flakes > 0 ? Math.max(3, Math.round(250 * Math.sqrt(Math.min(1, flakes / 2)) * area)) : 0;
      set("data-drops", fall(rain, r, n, false)); set("data-flakes", fall(snow, f, n, true));
    } else {
      // the fixed looks: rain or snow by the kind alone, slanting left, as before
      rain.p.length = snow.p.length = 0; set("data-drops", null); set("data-flakes", null);
      const want = wx && ["rain", "snow", "storm"].includes(kind) ? Math.round(G.cols * (G.W < 700 ? 0.25 : 0.5)) : 0;
      while (drops.length < want) drops.push({ x: Math.random() * (G.cols + 20), y: Math.random() * G.rows, v: 0.8 + Math.random() * 0.9 });
      drops.length = want;
      const flake = kind === "snow";
      for (const d of drops) {
        if (flake) { d.y += d.v * 0.3; d.x += Math.sin(d.y * 0.4 + d.v * 9) * 0.25 - 0.05; } else { d.y += d.v * 1.6; d.x -= d.v * 0.55; }
        if (d.y >= G.rows || d.x < 0) Object.assign(d, { x: Math.random() * (G.cols + 20), y: 0 });
        if (clear(d.x, d.y)) G.put(d.x, d.y, flake ? (d.v > 1.3 ? "*" : ".") : "/", flake ? INK.white : INK["sky-foam"]);
      }
    }
    G.render();
  }

  function loop(now) {
    rafId = requestAnimationFrame(loop);
    acc = Math.min(acc + now - last, 500); last = now;
    if (acc < TICK_MS) return;
    acc %= TICK_MS; tick++;
    draw();
  }
  function play() {
    cancelAnimationFrame(rafId);
    if (ready && seen && !document.hidden && !reduceMotion.matches) { last = performance.now(); rafId = requestAnimationFrame(loop); } else draw();
  }
  const api = { again: () => { sun = sunAt(); moon = moonAt(); if (reduceMotion.matches) draw(); } };
  bands.push(api);

  document.fonts.load(`10px "JetBrains Mono"`).catch(() => {}).then(() => {
    readColors(); layout(); play();
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; play(); }).observe(canvas);
    document.addEventListener("visibilitychange", play);
    reduceMotion.addEventListener("change", play);
    window.addEventListener("resize", () => { layout(); draw(); });
    document.addEventListener("themechange", () => { readColors(); layout(); play(); });
    document.addEventListener("seasonchange", () => { layout(); play(); });
  });
}

if (!root.classList.contains("deep-in")) {
  const found = document.querySelectorAll("[data-sky-band]");
  found.forEach(setup);
  if (found.length) {
    look();
    // (the sun, moon and weather again every minute)
    setInterval(look, 60 * 1000);
  }
}
