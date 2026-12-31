// The trainer card on Home: a dialog with two sides. WOOPER is drawn in as the partner (it blinks and
// breathes while the card is open, and hops when clicked), and the card leans toward the pointer
import { WOOPER, loadCast } from "./cast.js";
import { createGrid } from "./ascii.js";
import { countUp } from "./count.js";
import { sfx } from "./sound.js";
import { onStage } from "./bits.js?v=1255";

const card = document.querySelector("[data-card]"), opener = document.querySelector("[data-card-open]");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const HOP = [0, -4, -7, -8, -8, -7, -4, 0];

if (card?.showModal && opener) {
  const canvas = card.querySelector(".tcard__partner canvas"), turn = card.querySelector("[data-turn]"), flip = card.querySelector("[data-flip]");
  const [front, back] = card.querySelectorAll("[data-face]"), line = card.querySelector("[data-earned-line]");
  const G = createGrid(canvas, ["text", "mud", "grass", "line", "foam"], { fontSize: (w) => (w < 150 ? 3 : 4) });
  let ready = null, rafId = 0, last = 0, tick = 0, blink = 0, hop = 0, over = false;

  function draw() {
    G.clear();
    const ground = Math.round(G.rows * 0.8);
    for (let x = 1; x < G.cols - 1; x++) {
      const h = (x * 37 + 11) % 13;
      if (h < 6) G.put(x, ground - 1 - (h < 2), "\\|/"[x % 3], G.INK.grass);
      G.put(x, ground, h % 2 ? "," : "_", G.INK.mud);
      if ((x + Math.floor(tick / 6)) % 9 < 5) G.put(x, ground + 2, "~", G.INK.foam);
    }
    const s = Math.min((G.H * 0.68) / WOOPER.h, WOOPER.side ? (G.W * 0.96) / (WOOPER.w + WOOPER.side * 2) : 9), w = WOOPER.w * s, h = WOOPER.h * s;
    const breathe = reduceMotion.matches ? 0 : Math.sin(tick * 0.15) * 0.015;
    G.actor(WOOPER, (G.W - w) / 2, ground * G.ch - h + HOP[hop] * (G.H / 130), s, { t: tick, blink: blink > 0, startle: hop > 0 && hop < 5 }, { sy: 1 + breathe, sx: 1 - breathe * 0.5 });
    G.sample();
    G.render();
  }
  function loop(now) {
    rafId = requestAnimationFrame(loop);
    if (over || now - last < 1000 / 12) return;
    last = now; tick++;
    if (blink > 0) blink--; else if (Math.random() < 0.02) blink = 2;
    if (hop) hop = (hop + 1) % HOP.length;
    draw();
  }
  function side(to, said = true) {
    over = to;
    turn.classList.toggle("is-back", over);
    front.inert = over; back.inert = !over;
    flip.textContent = over ? "Flip it back" : "Flip it over";
    if (!said) return;
    sfx("flip");
    if (over) countUp(back, 260);
    card.setAttribute("aria-labelledby", over ? "card-back" : "card-title");
  }

  const stage = onStage(card, "card", async () => {
    card.showModal();
    ready ||= Promise.all([document.fonts.load(`10px "JetBrains Mono"`).catch(() => {}), (WOOPER.base ? null : loadCast([WOOPER]))]); // (the pond has usually loaded it already)
    await ready;
    G.readPalette(); size(); draw();
    if (!reduceMotion.matches) { cancelAnimationFrame(rafId); rafId = requestAnimationFrame(loop); }
  }, { sounds: ["rise", "sink"] }).listen();
  opener.addEventListener("click", () => { side(false, false); stage.open(); });
  // (measured by its layout box: while the card is turning, how it looks is narrower)
  function size() {
    const look = canvas.getBoundingClientRect;
    canvas.getBoundingClientRect = () => ({ width: canvas.offsetWidth, height: canvas.offsetHeight });
    G.resize();
    canvas.getBoundingClientRect = look;
  }
  addEventListener("resize", () => { if (card.open && ready) { size(); draw(); } });
  flip.addEventListener("click", () => side(!over));
  canvas.addEventListener("click", () => { hop = 1; sfx("cry", "wooper"); if (reduceMotion.matches) draw(); });

  const badges = [...card.querySelectorAll(".badge")];
  for (const b of badges) {
    b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", () => {
      badges.forEach((o) => o.setAttribute("aria-pressed", o === b));
      line.textContent = b.dataset.earned;
      if (b.matches(":not(.badge--none)")) sfx("stamp");
    });
  }

  // Leaning toward the pointer, with the foil catching the light
  card.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || reduceMotion.matches) return;
    const x = Math.max(0, Math.min(1, (e.clientX - card.offsetLeft) / card.offsetWidth)), y = Math.max(0, Math.min(1, (e.clientY - card.offsetTop) / card.offsetHeight));
    turn.classList.add("is-tilting");
    turn.style.setProperty("--ry", (x - 0.5) * 9 + "deg");
    turn.style.setProperty("--rx", (0.5 - y) * 6 + "deg");
    turn.style.setProperty("--shine", 100 - x * 100 + "%");
  });
  const rest = () => { turn.classList.remove("is-tilting"); turn.style.setProperty("--ry", "0deg"); turn.style.setProperty("--rx", "0deg"); };
  card.addEventListener("pointerleave", rest);
  flip.addEventListener("click", rest, true);

  card.addEventListener("click", (e) => {
    const r = card.getBoundingClientRect();
    if (e.target === card && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) stage.shut();
  });
  card.addEventListener("close", () => cancelAnimationFrame(rafId));
  document.addEventListener("themechange", () => { if (card.open) { G.readPalette(); draw(); } });
}
