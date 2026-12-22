// The way out of the dive: a short scene that rushes up from the seabed, breaks the surface at
// sunset and drains away over the page, landing on the daycare. It plays when the cove's door is
// clicked; a click, a key, a tap or scrolling skips it, and with reduced motion the page just goes
// there. The dive ends at the seabed: scrolling doesn't lead on (see `ashore` in js/deep.js)
import { WOOPER, MANTINE, LANTURN, HORSEA, loadCast } from "./cast.js";
import { createGrid } from "./ascii.js";
import { sfx } from "./sound.js";

const TAU = Math.PI * 2, clamp = (v) => Math.max(0, Math.min(1, v)), ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
const noise = (i) => { const v = Math.sin(i * 127.1) * 43758.5; return v - Math.floor(v); };
const mix3 = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t)), css = (c) => `rgb(${c.join(",")})`, num = (c) => (c[0] << 16) | (c[1] << 8) | c[2];
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const goTo = (el, how = "instant") => { document.dispatchEvent(new Event("ashore")); el.scrollIntoView({ block: "start", behavior: calm.matches ? "instant" : how }); };

// The water on the way up, deep to shallow, and the evening above it
const WATER = [[3, 12, 38], [6, 34, 74], [10, 78, 122], [28, 138, 164], [112, 196, 190]];
const waterAt = (f) => { f = clamp(f) * (WATER.length - 1); const i = Math.min(WATER.length - 2, Math.floor(f)); return mix3(WATER[i], WATER[i + 1], f - i); };
const SKY = [[52, 44, 104], [150, 84, 130], [255, 176, 112]];
const BREACH = 1.95, DRAIN = 3.25, END = 3.95; // (seconds)

export function createCove(section) {
  let on = null;

  function play(target, from = 0) {
    if (on || !target) return;
    if (calm.matches) { goTo(target); return; }
    const box = document.createElement("div");
    box.className = "cove-scene";
    box.innerHTML = `<canvas aria-hidden="true"></canvas><i></i><i></i><p aria-hidden="true"><small>ROUTE 28 / LAKESHORE</small><b></b></p><button type="button">Skip ›</button>`;
    box.querySelector("b").textContent = target.id === "daycare" ? "Lantern Cove" : "Projects";
    document.body.append(box);
    const canvas = box.firstChild, ctx = canvas.getContext("2d");
    const G = createGrid(canvas, ["text", "water", "foam", "line", "white", "leaf", "grass", "mud", "firefly", "gold"], { crisp: true, gl: true, fontSize: (w) => (w < 520 ? 6 : w < 1100 ? 7 : 8) });
    G.readPalette(); G.resize();
    const run = on = { t0: 0, raf: 0, moved: false, loud: 0 };
    const hold = (e) => { e.preventDefault(); if (run.t0 && performance.now() - run.t0 > 350) stop(); };
    const stop = () => {
      cancelAnimationFrame(run.raf);
      for (const t of ["wheel", "touchmove"]) removeEventListener(t, hold);
      removeEventListener("keydown", skip); removeEventListener("resize", skip);
      goTo(target);
      box.remove(); on = null;
      target.setAttribute("tabindex", "-1"); target.focus({ preventScroll: true });
    };
    function skip(e) { if (e.type === "resize" && !e.isTrusted || e.type === "keydown" && ["Shift", "Control", "Alt", "Meta"].includes(e.key)) return; stop(); }
    for (const t of ["wheel", "touchmove"]) addEventListener(t, hold, { passive: false });
    addEventListener("keydown", skip); addEventListener("resize", skip); box.addEventListener("click", skip);
    const frame = (now) => {
      run.t0 ||= now - from * 1000;
      const s = (now - run.t0) / 1000;
      if (s >= END) { stop(); return; }
      box.classList.toggle("is-title", s > BREACH + 0.45 && s < DRAIN + 0.25);
      box.classList.toggle("is-on", s < DRAIN);
      canvas.style.opacity = Math.min(1, (s - from) / 0.32);
      // (the page moves once it's covered, and again just before it shows, in case a fling moved it)
      if (!run.moved && s - from > 0.36) { run.moved = true; goTo(target); }
      if (run.loud < 1) { run.loud = 1; sfx("surf"); }
      if (run.loud < 2 && s > BREACH) { run.loud = 2; sfx("splash", 24); sfx("hatch"); goTo(target); }
      draw(G, ctx, canvas, s);
      run.raf = requestAnimationFrame(frame);
    };
    run.raf = requestAnimationFrame(frame);
  }

  function draw(G, ctx, canvas, s) {
    const { cols: C, rows: R, cw, ch, W, H, putRgb: put } = G, t = s * 12, up = s / BREACH, k = Math.min(1.25, W < 760 ? W / 620 : W / 1440);
    // Where the surface is: it drops into view as the camera comes up through it
    const surf = s < 1.7 ? -30 : R * 0.7 * ease((s - 1.7) / 0.42) - 6 * (1 - clamp((s - 1.7) / 0.42)), out = s >= 1.7;
    const line = (surf * ch / H) * 100, near = waterAt(up * 0.95), far = waterAt(up * 0.95 + 0.3);
    canvas.style.background = out && line > 0
      ? `linear-gradient(${css(SKY[0])}, ${css(SKY[1])} ${(line * 0.55).toFixed(1)}%, ${css(SKY[2])} ${line.toFixed(1)}%, ${css([64, 120, 150])} ${line.toFixed(1)}%, ${css([10, 52, 92])})`
      : `linear-gradient(${css(far)}, ${css(near)})`;
    G.clear();
    const wave = (x) => surf + Math.sin(x * 0.11 + t * 0.4) * 1.1 + Math.sin(x * 0.043 - t * 0.25) * 1.3;
    if (out) {
      // Stars, far hills and pines around the lake
      for (let i = 0; i < C * 0.5; i++) { const x = noise(i) * C, y = noise(i + 900) * surf * 0.5; if (Math.sin(t * 0.3 + i) > -0.5) put(x, y, i % 5 ? "." : "+", 0xffe7c4); }
      for (let x = 0; x < C; x++) {
        const hill = 5 + 4 * Math.sin(x * 0.035 + 1) + 2.5 * Math.sin(x * 0.09), edge = Math.abs(x / C - 0.5) * 2, tree = edge > 0.72 ? (edge - 0.72) * 60 * (1 - Math.abs(((x * 1.0) % 13) / 6.5 - 1) * 0.75) : 0;
        for (let j = 0; j < hill; j++) put(x, surf - j - 1, j > hill - 1 ? "^" : (x + j) % 3 ? ":" : "#", num(mix3([112, 70, 118], [70, 52, 104], j / hill)));
        for (let j = 0; j < tree; j++) put(x, surf - j - 1, (x + j) % 2 ? "/" : "\\", num(mix3([24, 62, 66], [40, 92, 84], noise(x + j * 7))));
      }
    }
    // Streaks of water rushing past, faster the closer it gets
    for (let i = 0; i < C * 0.9; i++) {
      const fast = 40 + noise(i + 70) * 90, y = ((noise(i + 30) * R + (s + up * s * 0.6) * fast) % (R + 16)) - 8, x = Math.floor(noise(i) * C), len = 2 + noise(i + 9) * 7 * Math.min(1.4, up + 0.2);
      for (let j = 0; j < len; j++) if (y - j > wave(x)) put(x, y - j, j < 1 ? "|" : j < len * 0.6 ? ":" : ".", num(mix3(out ? [40, 96, 132] : near, [214, 246, 255], (0.5 + noise(i) * 0.4) * (1 - j / len))));
    }
    // A curtain of bubbles sweeps up first and hides the seabed
    const curtain = R * 1.25 - (s / 0.75) * R * 1.7;
    if (s < 1) for (let x = 0; x < C; x++) for (let j = 0; j < 26; j++) {
      const y = curtain + j + Math.sin(x * 0.13 + t) * 3, q = noise(x * 3 + Math.floor(y) * 57);
      if (q < 0.75 - j * 0.026) put(x, y, "Oo.°"[Math.floor(q * 5) % 3], q < 0.2 ? 0xffffff : 0x9fe3f4);
    }
    // Whoever swims along: MANTINE and LANTURN beside WOOPER, HORSEA behind
    const swim = ease(s / 0.95), leap = s - BREACH, mid = H * (1.25 - 0.7 * swim), size = Math.min(W * 0.3, H * 0.36);
    const actor = (def, w, x, y, rot, st, opt) => def.base && def.img.naturalWidth && G.actor(def, x - w / 2, y - (def.h * w) / def.w / 2, w / def.w, { t, ...st }, { rot, ...opt });
    const jump = (delay, high) => { const f = (leap - delay) / 1.15; return f < 0 ? { y: mid - up * 40 * k, r: 0 } : { y: surf * ch - Math.sin(Math.min(1, f) * Math.PI) * H * high + (f > 1 ? (f - 1) * H * 0.5 : 0) + 30 * k, r: ease(f) }; };
    const wobble = Math.sin(t * 0.55), m = jump(0.12, 0.4), l = jump(0.2, 0.25), w = jump(0, 0.5);
    actor(HORSEA, size * 0.42, W * 0.25 + wobble * 8, jump(0.25, 0.2).y * 0.9 - H * 0.2, 0.1, { surge: 0.6 }, { flip: true });
    actor(MANTINE, size * 1.05, W * (0.2 + 0.05 * swim), m.y + H * 0.06 + wobble * 9, leap > 0 ? -0.5 + m.r * 1.1 : -0.12, {}, { flip: true, sy: 1 + Math.sin(t * 0.9) * 0.1 });
    actor(LANTURN, size * 0.8, W * (0.82 - 0.05 * swim), l.y + H * 0.08 - wobble * 8, leap > 0 ? 0.35 - l.r * 0.8 : 0.1, {}, {});
    const hero = actor(WOOPER, size, W * 0.5 + wobble * 6, w.y, leap > 0 ? w.r * TAU : wobble * 0.09, { walk: t * 1.6, mood: "happy", lift: leap > 0 ? 0.3 : 0 }, { sy: s < BREACH ? 1.05 : 1 });
    G.sample();
    // Two strands of bubbles wind up around WOOPER
    if (hero && s > 0.35 && !out) for (let i = 0; i < 80; i++) {
      const f = i / 80, a = f * 13 - t * 0.9, y = hero[1] / ch + (f * 2.1 - 0.35) * (size / ch);
      for (const o of [0, Math.PI]) if (Math.sin(a + o) > -0.25) put(C / 2 + Math.cos(a + o) * (size / cw) * (0.45 + f * 0.25), y, i % 4 ? "o" : "O", i % 3 ? 0xbdf1ff : 0xffffff);
    }
    if (out) {
      // The lake's surface, and the sun's light lying on it
      for (let x = 0; x < C; x++) {
        const y0 = wave(x);
        put(x, y0, "~", 0xffffff); put(x, y0 + 1, (x + Math.floor(t)) % 3 ? "~" : "-", 0xc9f0f4);
        for (let y = Math.ceil(y0) + 2; y < R; y++) { const d = (y - y0) / (R - y0), shine = Math.abs(x / C - 0.5) < 0.05 + d * 0.16; if (Math.sin(x * 0.31 + y * 1.9 + t * 0.5) + Math.sin(x * 0.07 - y * 2.3 - t * 0.3) > (shine ? 0.5 : 1.35)) put(x, y, shine ? "=" : "-", shine ? 0xffc98a : 0x7cbccc); }
      }
      // The splash as they come through
      for (let i = 0; i < 260; i++) {
        const f = leap * 12 - noise(i + 5) * 2, a = -Math.PI * (0.1 + 0.8 * noise(i)), v = 1.6 + noise(i + 40) * 2.8, from = [0.5, 0.5, 0.25, 0.77][i % 4];
        if (f <= 0) continue;
        const y = surf + Math.sin(a) * v * f + f * f * 0.13, x = C * from + Math.cos(a) * v * f * 1.5;
        if (y < surf + 1) put(x, y, f < 4 ? "O" : f < 9 ? "o" : ".", i % 3 ? 0xffffff : 0xa9e6f2);
      }
      // Rings running out over the water
      for (let r = 0; r < 4; r++) { const q = leap * 34 - r * 9; if (q > 2) for (let i = 0; i < q * 3; i++) { const a = (i / (q * 3)) * TAU, y = surf + 5 + Math.sin(a) * q * 0.14; if (y > surf + 1 && (i + r) % 4) put(C / 2 + Math.cos(a) * q * 1.7, y, "-", 0xf4fdff); } }
    }
    G.render();
    // Light from the surface, growing as it nears
    ctx.save();
    if (!out) {
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < 7; i++) {
        const x = W * (0.5 + (i - 3) * 0.11 + Math.sin(t * 0.06 + i) * 0.02), spread = W * (0.05 + noise(i) * 0.06), g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, `rgba(200, 244, 255, ${(0.05 + 0.24 * up * (0.6 + 0.4 * Math.sin(t * 0.2 + i * 2))).toFixed(3)})`); g.addColorStop(1, "rgba(120, 220, 255, 0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - spread * 0.3, 0); ctx.lineTo(x + spread * 0.3, 0); ctx.lineTo(x + (i - 3) * W * 0.09 + spread, H); ctx.lineTo(x + (i - 3) * W * 0.09 - spread, H); ctx.fill();
      }
    } else {
      // A string of lanterns lights up, one after another
      ctx.textAlign = "center";
      for (let i = 0; i < 7; i++) {
        const lit = clamp((s - BREACH - 0.2 - i * 0.1) / 0.16), x = W * (0.08 + i * 0.14), y = H * (0.13 + 0.07 * Math.sin((i / 6) * Math.PI)) + Math.sin(t * 0.2 + i) * 3, r = 58 * k * (0.9 + 0.1 * Math.sin(t * 0.7 + i * 2));
        if (lit) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255, 214, 120, ${0.75 * lit})`); g.addColorStop(1, "rgba(255, 170, 80, 0)"); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
        ctx.fillStyle = lit ? "#fff0b8" : "#6a4d6e";
        ["_|_", "/###\\", "\\###/"].forEach((row, j) => ctx.fillText(row, x, y + (j - 1.5) * ch));
      }
    }
    const flash = Math.max(0, 1 - Math.abs(s - 1.88) / 0.2);
    ctx.globalCompositeOperation = "source-over";
    if (flash > 0) { ctx.fillStyle = `rgba(255, 246, 226, ${(flash * 0.8).toFixed(2)})`; ctx.fillRect(0, 0, W, H); }
    ctx.restore();
    // Then it drains down off the page, foam along its edge
    if (s > DRAIN) {
      const e = ease((s - DRAIN) / (END - DRAIN - 0.05)) * 118 - 6, edge = [];
      ctx.fillStyle = "#ffffff";
      for (let i = 0; i <= 40; i++) edge.push([i * 2.5, e + Math.sin(i * 0.8 + t * 0.6) * 2 + Math.sin(i * 0.31 - t * 0.4) * 2.4]);
      for (let x = 0; x < C; x++) { const p = (x / C) * 40, i = Math.min(39, Math.floor(p)), y = ((edge[i][1] + (edge[i + 1][1] - edge[i][1]) * (p - i)) / 100) * H; for (let j = 0; j < 3; j++) if (noise(x + j * 31 + Math.floor(t)) > j * 0.3) ctx.fillText("~o."[j], x * cw, y + j * ch * 0.8); }
      canvas.style.clipPath = `polygon(${edge.map(([x, y]) => `${x}% ${y.toFixed(2)}%`).join(",")}, 100% 100%, 0% 100%)`;
    }
  }

  // (the scene's own art, fetched once the seabed isn't far off)
  const near = () => {
    if (scrollY + innerHeight * 4 < section.offsetTop + section.offsetHeight) return;
    removeEventListener("scroll", near);
    loadCast([WOOPER, MANTINE, HORSEA].filter((d) => !d.base));
  };
  addEventListener("scroll", near, { passive: true });

  // Straight there, nothing in the way
  const go = (el) => { goTo(el); el.setAttribute("tabindex", "-1"); el.focus({ preventScroll: true }); };

  return { play, go, get on() { return !!on; } };
}

// The daycare comes before the projects after a dive, so a button there glides on down to them
const daycare = document.querySelector("#daycare"), log = document.querySelector("#projects");
if (daycare && log) {
  const go = document.createElement("a");
  go.className = "to-projects"; go.href = "#projects"; go.textContent = "See my projects ↓"; go.hidden = true;
  go.addEventListener("click", (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); goTo(log, "smooth"); log.setAttribute("tabindex", "-1"); log.focus({ preventScroll: true }); });
  document.body.append(go);
  let yard = false, past = false;
  const show = () => { go.hidden = !(yard && !past && daycare.compareDocumentPosition(log) & 4); };
  new IntersectionObserver(([e]) => { yard = e.isIntersecting; show(); }, { threshold: 0.12 }).observe(daycare);
  new IntersectionObserver(([e]) => { past = e.isIntersecting || e.boundingClientRect.top < 0; show(); }, { rootMargin: "0px 0px -18% 0px" }).observe(log);
}
