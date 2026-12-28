// This Pond's picture in the Pokédex: a live WOOPER drawn by the same ASCII renderer as the
// homepage. It only moves while its page is showing and on screen
import { createGrid } from "./ascii.js";
import { WOOPER, loadCast } from "./cast.js";

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const TICK_MS = 1000 / 12;
let s = null, on = false, ready = null;

// WOOPER half in a small pond, breathing and blinking, the water drifting past
function paint() {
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

const live = () => on && s.seen && !document.hidden && !reduceMotion.matches;
function wake() {
  if (!s || s.raf || !live()) return;
  let last = 0;
  const loop = (now) => {
    if (!live()) { s.raf = 0; return; }
    s.raf = requestAnimationFrame(loop);
    if (now - last < TICK_MS) return;
    last = now; s.tick++;
    if (s.blink > 0) s.blink--; else if (Math.random() < 0.02) s.blink = 2;
    paint();
  };
  s.raf = requestAnimationFrame(loop);
}
document.addEventListener("visibilitychange", wake);

export function stopPond() { on = false; }

export function showPond(stage) {
  on = true;
  if (!s) {
    const canvas = stage.querySelector("canvas");
    s = { stage, canvas, G: createGrid(canvas, ["text", "line"], { fontSize: (w) => (w < 520 ? 6 : 7) }), raf: 0, seen: true, tick: 0, blink: 0 };
    if ("IntersectionObserver" in window) new IntersectionObserver(([e]) => { s.seen = e.isIntersecting; wake(); }).observe(stage);
  }
  ready ||= Promise.all([document.fonts.load(`10px "JetBrains Mono"`).catch(() => {}), WOOPER.base ? null : loadCast([WOOPER])]);
  ready.then(() => { redraw(); wake(); }, () => {
    if (stage.querySelector(".dexstage__none")) return;
    const note = document.createElement("p");
    note.className = "dexstage__none"; note.textContent = "Picture unavailable";
    s.canvas.hidden = true;
    stage.append(note);
  });
}

// Keeping the pond right when the theme or the window changes
function redraw() {
  if (!on || !WOOPER.base) return;
  s.G.readPalette();
  s.G.resize();
  paint();
}
document.addEventListener("themechange", redraw);
window.addEventListener("resize", redraw);
