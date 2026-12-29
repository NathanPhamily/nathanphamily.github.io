// The letter on Contact: what it's about, today's postmark, and PELIPPER waiting under it. When the
// draft opens it flies off with the letter, and comes back for the next one
import { PELIPPER, loadCast } from "./cast.js";
import { createGrid } from "./ascii.js";
import { sfx } from "./sound.js";

const form = document.querySelector("#compose"), calm = matchMedia("(prefers-reduced-motion: reduce)");
const text = form.querySelector("textarea"), plain = text.placeholder;
document.querySelector("[data-postdate]").textContent = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "America/Detroit" }).format(new Date()).toUpperCase();

const chips = [...form.querySelectorAll("[data-topic]")];
for (const chip of chips) chip.addEventListener("click", () => {
  const on = chip.getAttribute("aria-pressed") !== "true";
  chips.forEach((c) => c.setAttribute("aria-pressed", on && c === chip));
  form.elements.topic.value = on ? chip.dataset.topic : "";
  text.placeholder = on ? chip.dataset.ask : plain;
});

const perch = document.querySelector(".peli"), canvas = perch.querySelector("canvas");
const G = createGrid(canvas, ["text", "mud", "grass", "line"], { crisp: true, fontSize: () => 4 });
let tick = 0, last = 0, hop = 0, look = 0, flying = false, ready = false, seen = true;

// The envelope in its bill: typed on a scrap of cream, over the finished drawing
const LETTER = ["+---------+", "|\\       /|", "| \\     / |", "|  \\___/  |", "|         |", "+---------+"];
function envelope(x, y, turn) {
  const g = canvas.getContext("2d"), cw = 5.4, ch = 7;
  g.save();
  g.setTransform(G.dpr, 0, 0, G.dpr, x * G.dpr, y * G.dpr);
  g.rotate(turn);
  g.fillStyle = "#fff4d8"; g.fillRect(-1, 0, cw * 11 + 2, ch * 6);
  g.font = `800 9px "JetBrains Mono", ui-monospace, monospace`; g.textBaseline = "top";
  LETTER.forEach((row, j) => [...row].forEach((c, i) => { if (c !== " ") { g.fillStyle = "+-|".includes(c) ? ((i + j) % 4 < 2 ? "#c8453b" : "#2b5f97") : "#17324a"; g.fillText(c, i * cw, j * ch - 1); } }));
  g.restore();
}
function draw() {
  G.clear();
  const still = calm.matches, s = (G.H * 0.86) / PELIPPER.h, w = PELIPPER.w * s, h = PELIPPER.h * s;
  const beat = flying ? Math.sin(tick * 1.1) : 0, breathe = still ? 0 : Math.sin(tick * 0.16) * 0.014;
  const up = hop ? Math.sin((hop / 8) * Math.PI) * G.H * 0.05 : 0;
  G.actor(PELIPPER, (G.W - w) / 2, G.H * 0.95 - h - up + beat * 4, s, { t: tick }, { sy: 1 + breathe + beat * 0.05, sx: 1 - breathe * 0.5 - beat * 0.03, rot: look * 0.05 });
  G.sample();
  G.render();
  if (flying) envelope(G.W * 0.03, G.H * 0.25 + beat * 4, -0.12 + beat * 0.06);
}
function loop(now) {
  requestAnimationFrame(loop);
  if (!seen || document.hidden || calm.matches || now - last < 1000 / (flying ? 24 : 12)) return;
  last = now; tick++;
  if (hop) hop = (hop + 1) % 9;
  look *= 0.86;
  draw();
}
const again = () => { if (!ready) return; G.readPalette(); G.resize(); draw(); };
Promise.all([document.fonts.load(`10px "JetBrains Mono"`).catch(() => {}), loadCast([PELIPPER])]).then(() => { ready = true; again(); requestAnimationFrame(loop); });
new ResizeObserver(() => { if (!flying) again(); }).observe(perch);
new IntersectionObserver(([e]) => { seen = e.isIntersecting || flying; }).observe(perch);
document.addEventListener("themechange", again);
// (it nods along as the letter's written)
form.addEventListener("input", () => { look = -1; if (!hop && Math.random() < 0.08) hop = 1; });

form.addEventListener("lettersent", async () => {
  if (!ready || flying || calm.matches) return;
  flying = seen = true;
  sfx("cry", "pelipper"); sfx("paper");
  const { left, top } = perch.getBoundingClientRect(), away = left + perch.offsetWidth + 60;
  await perch.animate([
    { translate: "0 0", easing: "cubic-bezier(0.4, 0, 0.6, 1)" },
    { translate: "0.4rem 0.9rem", rotate: "-3deg", offset: 0.12, easing: "cubic-bezier(0.3, 0, 0.7, 0.6)" },
    { translate: `${-away * 0.42}px ${-top * 0.3}px`, rotate: "7deg", offset: 0.55, easing: "linear" },
    { translate: `${-away}px ${-top * 0.75}px`, rotate: "9deg" },
  ], { duration: 2300, fill: "forwards" }).finished;
  await new Promise((r) => setTimeout(r, 2600));
  flying = false; tick = 0;
  perch.getAnimations().forEach((a) => a.cancel());
  await perch.animate([{ translate: `0 ${-top - 300}px`, rotate: "-6deg" }, { translate: "0 -1.2rem", rotate: "3deg", offset: 0.8 }, { translate: "0 0" }], { duration: 1300, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)" }).finished;
  hop = 1; seen = true;
});
