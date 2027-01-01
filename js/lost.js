// The 404 page: WOOPER, confused, looking left and right with a "?" over its head
import { WOOPER, loadCast } from "./cast.js";
import { createGrid } from "./ascii.js";

const canvas = document.querySelector(".lost__wooper");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

if (canvas) {
  const G = createGrid(canvas, ["text", "mud", "grass", "line", "white"], { fontSize: () => 5 });
  let tick = 0, face = 1, blink = 0, last = 0;

  function draw() {
    G.clear();
    const gr = G.rows - 2, ground = gr * G.ch + G.ch * 0.55;
    for (let x = 4; x < G.cols - 4; x++) {
      const h = (x * 37 + 11) % 13;
      G.put(x, gr + 1, h < 3 ? "," : h < 5 ? "." : "_", G.INK.mud);
      if (h === 7 || h === 11) G.put(x, gr, "\\|/"[x % 3], G.INK.grass);
    }
    const s = (G.H * 0.6) / WOOPER.h, w = WOOPER.w * s, h = WOOPER.h * s, x = (G.W - w) / 2;
    const box = G.actor(WOOPER, x, ground - h, s, { t: tick, blink: blink > 0 }, { flip: face < 0, rot: Math.sin(tick * 0.2) * 0.05 });
    G.sample();
    // "?" in a little bubble over its head
    const bx = Math.round((box[0] + box[2] * (face > 0 ? 0.62 : 0.38)) / G.cw) - 2, by = Math.max(0, Math.round((box[1] - (WOOPER.up || 0) * s) / G.ch) - 4);
    G.text(bx, by, ".---.", G.INK.white); G.text(bx, by + 1, "| ? |", G.INK.white); G.text(bx, by + 2, "'-.-'", G.INK.white);
    G.render();
  }
  function loop(now) {
    requestAnimationFrame(loop);
    if (now - last < 1000 / 12) return;
    last = now; tick++;
    if (blink > 0) blink--; else if (Math.random() < 0.02) blink = 2;
    if (tick % 26 === 0) face = -face;
    draw();
  }
  Promise.all([document.fonts.load(`10px "JetBrains Mono"`).catch(() => {}), loadCast([WOOPER])]).then(() => {
    G.readPalette(); G.resize(); draw();
    if (!reduceMotion.matches) requestAnimationFrame(loop);
  });
  window.addEventListener("resize", () => { if (WOOPER.base) { G.resize(); draw(); } }); // (not before its art is in)
  document.addEventListener("themechange", () => { G.readPalette(); if (G.W) draw(); });
}
