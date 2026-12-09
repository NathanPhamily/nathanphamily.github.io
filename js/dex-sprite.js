// The picture at the top of each Pokédex entry: a photo of the build, or for This Pond a live
// WOOPER drawn by the same ASCII renderer as the homepage. Only the chosen entry's pond moves
import { createGrid } from "./ascii.js";
import { WOOPER, loadCast } from "./cast.js";

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const TICK_MS = 1000 / 12;
const stages = new Map();
let active = null;

function stateOf(stage) {
  let s = stages.get(stage);
  if (!s) {
    const canvas = stage.querySelector("canvas"), photo = stage.querySelector("img");
    s = { stage, canvas, photo, media: canvas || photo, G: canvas && createGrid(canvas, ["text", "line"], { fontSize: (w) => (w < 520 ? 6 : 7) }), raf: 0, token: 0, paint: null, seen: true, tick: 0, blink: 0 };
    stages.set(stage, s);
    if (photo) {
      // (it fades in once it's loaded, or says so when it can't be)
      photo.addEventListener("load", () => { unavailable(s, false); photo.classList.add("is-in"); });
      photo.addEventListener("error", () => unavailable(s, true));
    }
    // (the live pond only moves while it's on screen)
    if (canvas && "IntersectionObserver" in window) {
      new IntersectionObserver(([e]) => { s.seen = e.isIntersecting; if (s.seen) wake(s); }).observe(stage);
    }
  }
  return s;
}

// (a pond still loading for an entry that's been left is dropped when it arrives)
function stop(s) {
  cancelAnimationFrame(s.raf);
  s.raf = 0;
  s.token++;
}
export function stopSprites() {
  for (const s of stages.values()) stop(s);
  active = null;
}

// "Picture unavailable" in place of the picture when it won't load
function unavailable(s, on) {
  s.media.hidden = on;
  let note = s.stage.querySelector(".dexstage__none");
  if (on && !note) { note = document.createElement("p"); note.className = "dexstage__none"; note.textContent = "Picture unavailable"; s.stage.append(note); }
  if (!on && note) note.remove();
}

// WOOPER half in a small pond, breathing and blinking, the water drifting past
function paintPond(s) {
  const { G } = s;
  if (!G.W || !G.H) return;
  G.clear();
  const top = Math.floor(G.rows * 0.7);
  const k = (G.H * 0.55) / WOOPER.h, w = WOOPER.w * k, h = WOOPER.h * k;
  const breathe = reduceMotion.matches ? 0 : Math.sin(s.tick * 0.15) * 0.015;
  G.actor(WOOPER, (G.W - w) / 2, top * G.ch - h * 0.6, k, { t: s.tick, blink: s.blink > 0 }, { sy: 1 + breathe, sx: 1 - breathe * 0.5 });
  G.sample();
  const drift = Math.floor(s.tick / 3);
  for (let y = top; y < G.rows; y++) {
    const d = y - top, shift = d % 2 ? -drift : drift;
    let line = "";
    for (let x = 0; x < G.cols; x++) {
      const n = (((x + shift + d * 7) % 11) + 11) % 11;
      line += d === 0 ? (n < 9 ? "~" : " ") : n < 3 - Math.min(2, d >> 1) ? "~" : " ";
    }
    G.row(0, y, line, G.INK.line);
  }
  G.render();
}
const live = (s) => s === active && s.paint === paintPond && s.seen && !document.hidden && !reduceMotion.matches;
function wake(s) {
  if (s.raf || !live(s)) return;
  let last = 0;
  const loop = (now) => {
    if (!live(s)) { s.raf = 0; return; }
    s.raf = requestAnimationFrame(loop);
    if (now - last < TICK_MS) return;
    last = now; s.tick++;
    if (s.blink > 0) s.blink--; else if (Math.random() < 0.02) s.blink = 2;
    paintPond(s);
  };
  s.raf = requestAnimationFrame(loop);
}
document.addEventListener("visibilitychange", () => { if (active) wake(active); });
let ready = null;

export function showSprite(stage, spec) {
  for (const s of stages.values()) if (s.stage !== stage) stop(s);
  const s = stateOf(stage);
  stop(s);
  active = s;
  const token = s.token;
  if (spec.kind === "photo" && s.photo) {
    s.paint = null;
    s.photo.alt = spec.label;
    s.photo.classList.toggle("is-cover", spec.fit === "cover");
    if (s.photo.getAttribute("src") !== spec.src) { s.photo.classList.remove("is-in"); s.photo.src = spec.src; }
    return;
  }
  if (spec.kind !== "pond" || !s.G) return;
  stage.setAttribute("aria-label", spec.label);
  s.paint = paintPond;
  ready ||= Promise.all([document.fonts.load(`10px "JetBrains Mono"`).catch(() => {}), WOOPER.base ? null : loadCast([WOOPER])]);
  ready.then(() => {
    if (token !== s.token) return;
    s.G.readPalette();
    s.G.resize();
    paintPond(s);
    wake(s);
  }, () => { if (token === s.token) unavailable(s, true); });
}

// Keeping the pond right when the theme or the window changes
function redraw() {
  const s = active;
  if (!s || s.paint !== paintPond || s.canvas.hidden) return;
  s.G.readPalette();
  s.G.resize();
  paintPond(s);
}
document.addEventListener("themechange", redraw);
window.addEventListener("resize", redraw);
