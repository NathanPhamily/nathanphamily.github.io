// The trainer card on Home: a dialog with two sides. Its picture is the pond as it is right now, with WOOPER on a
// lily pad (it blinks and breathes while the card is open, and hops when clicked), and the card leans toward the pointer
import { WOOPER, loadCast } from "./cast.js";
import { createGrid } from "./ascii.js";
import { countUp } from "./count.js";
import { sfx } from "./sound.js";
import { onStage } from "./bits.js?v=1260";
import { badge } from "./badges.js?v=1260";
import { burton } from "./burton.js";

window.pins = badge; // (the scene that opens the card draws them too: js/scenes.js)
const card = document.querySelector("[data-card]"), opener = document.querySelector("[data-card-open]");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const HOP = [0, -4, -7, -8, -8, -7, -4, 0];

if (card?.showModal && opener) {
  const canvas = card.querySelector(".tcard__partner canvas"), turn = card.querySelector("[data-turn]"), flip = card.querySelector("[data-flip]");
  const [front, back] = card.querySelectorAll("[data-face]"), line = card.querySelector("[data-earned-line]");
  const G = createGrid(canvas, ["line"], { gl: true, fine: true, flat: true, fontSize: (w) => (w < 380 ? 4 : 5), scene: () => hour() });
  const scene = card.querySelector(".tcard__scene"), who = scene.parentElement, root = document.documentElement;
  const hour = () => root.dataset.time || (root.dataset.theme === "light" ? "day" : "night");
  let pad = { x: 0, y: 0, w: 0 }; // (the lily pad, in the partner's own box)
  let ready = null, rafId = 0, last = 0, tick = 0, blink = 0, hop = 0, over = false;

  // The picture: Burton Tower and the water in front of it, copied from the pond behind the card, a lily pad laid on
  // it (css/card.css fades it out before the words)
  function paint() {
    const from = document.querySelector(".pond-wash"), pond = document.querySelector("[data-pond]"), g = scene.getContext("2d");
    const box = { x: canvas.parentElement.offsetLeft, y: canvas.parentElement.offsetTop, w: canvas.offsetWidth, h: canvas.offsetHeight }, W = who.offsetWidth, H = who.offsetHeight, wide = box.x > 20;
    const cols = from?.width, water = pond?.dataset.waterRow * 2; if (!cols || !water || !W) return;
    const narrow = innerWidth < 700, T = burton(narrow, cols, water);
    const high = wide ? H : box.y + box.h, tx = box.x + box.w * (wide ? 0.32 : narrow ? 0.39 : 0.28), shore = box.y + box.h * (wide ? 0.79 : 0.83);
    // (k: how many pixels of the card to one of the pond's)
    // (on a phone the field between the tower and the shore is left out: there isn't the height for it)
    const cut = narrow ? Math.round(water * 0.09) : 0, k = (shore - box.y - 12) / (T.tall + water * 0.1 - cut);
    const nx = Math.ceil(W / k), ny = Math.ceil(high / k), sx = Math.max(narrow ? 0 : -Infinity, Math.round(T.cx - tx / k)), sy = Math.round(water - shore / k);
    scene.width = nx; scene.height = ny; scene.style.width = nx * k + "px"; scene.style.height = ny * k + "px";
    g.imageSmoothingEnabled = false;
    const below = sy + ny - from.height; if (below > 0) g.drawImage(from, sx, from.height - 1, nx, 1, 0, ny - below, nx, below); // (the water carries on)
    g.drawImage(from, sx, sy, nx, ny, 0, 0, nx, ny);
    if (cut) g.drawImage(from, sx, sy - cut, nx, Math.round(water - sy) - 2, 0, 0, nx, Math.round(water - sy) - 2);
    const over = sx + nx - cols; if (over > 0) { g.save(); g.scale(-1, 1); g.drawImage(scene, nx - over * 2, 0, over, ny, -nx, 0, over, ny); g.restore(); const air = Math.round(water * 0.6) - sy + cut; g.drawImage(scene, nx - over - 1, 0, 1, air, nx - over, 0, over, air); } // (past the pond's own edge: its trees again, turned round, and more sky)
    // the lily pad, in the light there is
    const px = (box.x + box.w * (wide ? 0.69 : narrow ? 0.75 : 0.68)) / k, py = (shore + (high - shore) * (wide ? 0.42 : 0.4)) / k, rx = Math.min(box.w * 0.3, 92) / k, ry = rx * 0.24, dusk = { night: 0.5, evening: 0.26 }[hour()] || 0;
    const ink = (c) => "rgb(" + [1, 3, 5].map((i, q) => Math.round(parseInt(c.slice(i, i + 2), 16) * (1 - dusk) + [34, 48, 92][q] * dusk)).join(" ") + ")";
    const oval = (ox, oy, a, b, c, skip) => { g.fillStyle = c; for (let y = -Math.ceil(b); y <= b; y++) for (let x = -Math.ceil(a); x <= a; x++) if ((x / a) ** 2 + (y / b) ** 2 <= 1 && !skip?.(x, y)) g.fillRect(Math.round(ox) + x, Math.round(oy) + y, 1, 1); };
    const notch = (x, y) => y > 0 && Math.abs(x - rx * 0.5 - y * 1.1) < y * 0.9;
    g.globalAlpha = 0.34; oval(px, py + 2, rx * 1.2, ry * 1.5, "#d6f2f8", (x, y) => (x / (rx * 1.13)) ** 2 + (y / (ry * 1.36)) ** 2 < 1 || (x * 7 + y * 3 + 400) % 11 < 3); g.globalAlpha = 0.3; oval(px, py + 3, rx * 1.03, ry * 1.12, "#06192a"); g.globalAlpha = 1;
    oval(px, py + 1.5, rx, ry, ink("#2f6b45"), notch); oval(px, py, rx, ry, ink("#6fb757"), notch); oval(px - 1, py - 1, rx * 0.86, ry * 0.7, ink("#8ecb66"), notch);
    g.fillStyle = ink("#b5e084"); for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3; for (let d = 0.25; d < 0.82; d += 1 / rx) { const x = Math.cos(a) * rx * d, y = Math.sin(a) * ry * d; if (!notch(x, y)) g.fillRect(Math.round(px + x), Math.round(py + y), 1, 1); } }
    // (and its flower)
    const fx = Math.round(px + rx * 1.02), fy = Math.round(py + ry * 0.3); [["..p.p..", 4], [".pwpwp.", 3], ["ppwywpp", 2], [".ppppp.", 1]].forEach(([row, up]) => [...row].forEach((c, i) => { if (c === ".") return; g.fillStyle = ink({ p: "#f79dba", w: "#ffe3ec", y: "#ffd76a" }[c]); g.fillRect(fx + i - 3, fy - up, 1, 1); }));
    pad = { x: px * k - box.x, y: py * k - box.y, w: rx * 2 * k };
  }
  function draw() {
    G.clear();
    const s = Math.min((pad.w * 1.16) / WOOPER.w, (pad.y * (innerWidth < 700 ? 0.86 : 0.94)) / (WOOPER.h + (WOOPER.up || 0))), w = WOOPER.w * s, h = WOOPER.h * s;
    const breathe = reduceMotion.matches ? 0 : Math.sin(tick * 0.15) * 0.015;
    G.actor(WOOPER, pad.x - w / 2, pad.y - h + HOP[hop] * (G.H / 130), s, { t: tick, blink: blink > 0, startle: hop > 0 && hop < 5 }, { sy: 1 + breathe, sx: 1 - breathe * 0.5 });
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

  async function showCard() {
    if (card.closest(".gear-window")) card.show();
    else card.showModal();
    ready ||= Promise.all([document.fonts.load(`10px "JetBrains Mono"`).catch(() => {}), (WOOPER.base ? null : loadCast([WOOPER]))]); // (the pond has usually loaded it already)
    await ready;
    if (!card.open) return;
    G.readPalette(); size(); paint(); draw();
    if (!reduceMotion.matches) { cancelAnimationFrame(rafId); rafId = requestAnimationFrame(loop); }
  }
  const stage = onStage(card, "card", showCard, { sounds: ["rise", "sink"], face: ".tcard__turn" }).listen();
  card.addEventListener("pond:gear-card", () => { side(false, false); void showCard(); });
  opener.addEventListener("click", () => { side(false, false); stage.open(); const tip = document.getElementById("pond-tip"); if (tip) tip.hidden = true; });
  // (measured by its layout box: while the card is turning, how it looks is narrower)
  function size() {
    const look = canvas.getBoundingClientRect;
    canvas.getBoundingClientRect = () => ({ width: canvas.offsetWidth, height: canvas.offsetHeight });
    G.resize();
    canvas.getBoundingClientRect = look;
  }
  addEventListener("resize", () => { if (card.open && ready) { size(); paint(); draw(); } });
  flip.addEventListener("click", () => side(!over));
  canvas.addEventListener("click", () => { hop = 1; sfx("cry", "wooper"); if (reduceMotion.matches) draw(); });

  const badges = [...card.querySelectorAll(".badge")], link = card.querySelector("[data-earned-link]");
  const DEMOS = {
    logic: ["caleb/how", "Try sensor vote"],
    arduino: ["caleb/play", "Roll the pencil"],
    stm32: ["thermistordaq/explore", "Explore board"],
    altium: ["thermistordaq/explore", "Explore board"],
  };
  for (const b of badges) {
    b.prepend(badge(b.dataset.pin));
    b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", () => {
      badges.forEach((o) => o.setAttribute("aria-pressed", o === b));
      line.textContent = b.dataset.earned;
      const demo = DEMOS[b.dataset.pin];
      const projects = ["python", "java", "cpp"].includes(b.dataset.pin);
      link.hidden = !demo && !projects;
      if (demo) {
        link.href = "projects.html#" + demo[0];
        link.textContent = demo[1];
      } else if (projects) {
        link.href = "projects.html";
        link.textContent = "See projects";
      }
      if (!link.hidden) card.scrollTo({ top: card.scrollHeight });
      const tip = document.getElementById("pond-tip"); if (tip) tip.hidden = true;
      if (b.dataset.pin !== "none") sfx("stamp");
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
  document.addEventListener("themechange", () => { if (card.open) setTimeout(() => { G.readPalette(); paint(); draw(); }, 60); /* (once the pond has changed) */ });
}
