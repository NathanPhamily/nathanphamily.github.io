// The trainer card on Home: opens from the intro as a dialog, with WOOPER drawn in as the
// partner (it blinks and breathes while the card is open, and hops when clicked)
import { WOOPER, loadCast } from "./cast.js";
import { createGrid } from "./ascii.js";

const card = document.querySelector("[data-card]"), opener = document.querySelector("[data-card-open]");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const HOP = [0, -4, -7, -8, -8, -7, -4, 0];

if (card && opener && card.showModal) {
  const canvas = card.querySelector(".card__partner canvas");
  const G = createGrid(canvas, ["text", "mud", "grass", "line"], { fontSize: () => 4.5 });
  let ready = null, rafId = 0, last = 0, tick = 0, blink = 0, hop = 0;

  function draw() {
    G.clear();
    const gr = G.rows - 2, ground = gr * G.ch + G.ch * 0.55;
    for (let x = 2; x < G.cols - 2; x++) {
      const h = (x * 37 + 11) % 13;
      G.put(x, gr + 1, h < 3 ? "," : h < 5 ? "." : "_", G.INK.mud);
      if (h === 7 || h === 11) G.put(x, gr, "\\|/"[x % 3], G.INK.grass);
    }
    const s = (G.H * 0.78) / WOOPER.h, w = WOOPER.w * s, h = WOOPER.h * s;
    const breathe = reduceMotion.matches ? 0 : Math.sin(tick * 0.15) * 0.015;
    G.actor(WOOPER, (G.W - w) / 2, ground - h + HOP[hop] * (G.H / 130), s, { t: tick, blink: blink > 0, startle: hop > 0 && hop < 5 }, { sy: 1 + breathe, sx: 1 - breathe * 0.5 });
    G.sample();
    G.render();
  }
  function loop(now) {
    rafId = requestAnimationFrame(loop);
    if (now - last < 1000 / 12) return;
    last = now; tick++;
    if (blink > 0) blink--; else if (Math.random() < 0.02) blink = 2;
    if (hop) hop = (hop + 1) % HOP.length;
    draw();
  }

  opener.addEventListener("click", async () => {
    card.showModal();
    ready ||= Promise.all([document.fonts.load(`10px "JetBrains Mono"`).catch(() => {}), (WOOPER.base ? null : loadCast([WOOPER]))]); // (the pond has usually loaded it already)
    await ready;
    G.readPalette(); G.resize(); draw();
    if (!reduceMotion.matches) { cancelAnimationFrame(rafId); rafId = requestAnimationFrame(loop); }
  });
  canvas.addEventListener("click", () => { hop = 1; if (reduceMotion.matches) draw(); });
  // Clicking the dim backdrop closes it too
  card.addEventListener("click", (e) => {
    const r = card.getBoundingClientRect();
    if (e.target === card && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) card.close();
  });
  card.addEventListener("close", () => cancelAnimationFrame(rafId));
  document.addEventListener("themechange", () => { if (card.open) { G.readPalette(); draw(); } });
}
