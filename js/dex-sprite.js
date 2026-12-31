// This Pond's "How it's made" picture: a live WOOPER drawn by the same ASCII renderer as the homepage,
// with a slider across it from the paint to the characters. It only moves while its page is showing
// and on screen
import { createGrid } from "./ascii.js";
import { WOOPER, loadCast } from "./cast.js";

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const TICK_MS = 1000 / 12;
let s = null, on = false, ready = null;

// WOOPER breathing, blinking and swaying: the characters, then the paint they came from over the
// left of them, as far as the slider
function paint() {
  const { G, ctx, slide } = s;
  if (!G.W || !G.H) return;
  G.clear();
  const k = Math.min((G.H * 0.84) / (WOOPER.h + (WOOPER.up || 0)), (G.W * 0.8) / WOOPER.w), x = (G.W - WOOPER.w * k) / 2, y = G.H * 0.92 - WOOPER.h * k;
  const pose = { t: s.tick, blink: s.blink > 0 };
  G.actor(WOOPER, x, y, k, pose);
  G.sample();
  G.render();
  const at = (slide.value / 100) * G.W;
  ctx.save();
  ctx.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
  ctx.beginPath(); ctx.rect(0, 0, at, G.H); ctx.clip();
  ctx.clearRect(0, 0, G.W, G.H);
  ctx.fillStyle = "rgba(255, 255, 255, .1)"; ctx.fillRect(0, 0, G.W, G.H);
  ctx.translate(x, y); ctx.scale(k, k);
  WOOPER.draw(ctx, pose);
  ctx.restore();
  ctx.fillStyle = "#ffd478"; ctx.fillRect(at - 1.5, 0, 3, G.H);
  ctx.beginPath(); ctx.arc(at, G.H / 2, 13, 0, 7); ctx.fill();
  ctx.fillStyle = "#10233b";
  for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(at + 8 * d, G.H / 2); ctx.lineTo(at + 3 * d, G.H / 2 - 4.5); ctx.lineTo(at + 3 * d, G.H / 2 + 4.5); ctx.fill(); }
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
  stage.hidden = false;
  if (!s) {
    const canvas = stage.querySelector("canvas");
    s = { stage, canvas, G: createGrid(canvas, ["text", "line"], { fontSize: (w) => (w < 320 ? 6 : 7.5) }), ctx: canvas.getContext("2d"), slide: stage.querySelector("input"), raf: 0, seen: true, tick: 0, blink: 0 };
    s.slide.addEventListener("input", () => { if (WOOPER.base) paint(); });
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
