// The ways into the championship (js/bowl.js, fetched only when it's wanted): Football on Home's menu, and its line in
// the Menu. Either way a ball comes up off it, spinning, until it's all there is to see, and it's the game behind it when
// it clears
const { PI, sin, cos, abs, pow, hypot, round } = Math, calm = matchMedia("(prefers-reduced-motion: reduce)");
const W = 26, H = 18, CELL = 3, bowl = () => import("./bowl.js"), home = !!document.querySelector(".cmd__list [data-bowl]");

// A football in flat pixels: two points, two white bands, laces along the top, and lit from above
function ball(tilt = -0.32) {
  const c = document.createElement("canvas"), g = c.getContext("2d"); c.width = W; c.height = H; c.setAttribute("aria-hidden", "true");
  const edge = (u) => 6.4 * pow(Math.max(0, 1 - (u / 11.6) ** 2), 0.8);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = x + 0.5 - W / 2, dy = y + 0.5 - H / 2, u = dx * cos(tilt) + dy * sin(tilt), v = -dx * sin(tilt) + dy * cos(tilt), e = edge(u); if (abs(u) > 11.6 || abs(v) > e) continue;
    const rim = e - abs(v) < 1.15 || abs(u) > 10.6, band = abs(abs(u) - 7.3) < 0.75, lace = abs(v + 1) < 0.6 && abs(u) < 3.9, stitch = abs(v + 1) < 1.75 && [-3, 0, 3].some((q) => abs(u - q) < 0.55);
    g.fillStyle = rim ? "#3b1b0c" : lace || stitch || band ? "#fff3dc" : v < -2.6 ? "#d07a3c" : v > 2.4 ? "#84401a" : "#ac5826"; g.fillRect(x, y, 1, 1);
  }
  return c;
}

let going = false;
async function kickoff(from) {
  if (going) return; going = true;
  let up = null, shade = null;
  try {
    const game = bowl(); game.then((m) => m.ready(), () => {});
    if (!calm.matches && from) {
      const r = from.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, far = hypot(innerWidth, innerHeight) / (CELL * 7.5);
      up = ball(0); Object.assign(up.style, { position: "fixed", zIndex: 70, left: x - (W * CELL) / 2 + "px", top: y - (H * CELL) / 2 + "px", width: W * CELL + "px", height: H * CELL + "px", imageRendering: "pixelated", pointerEvents: "none" }); document.body.append(up);
      const to = `translate(${innerWidth / 2 - x}px, ${innerHeight / 2 - y}px)`;
      shade = Object.assign(document.createElement("div"), { ariaHidden: "true" }); Object.assign(shade.style, { position: "fixed", inset: 0, zIndex: 71, background: "#3b1b0c", opacity: 0, pointerEvents: "none" }); document.body.append(shade);
      shade.animate([{ opacity: 0 }, { opacity: 1 }], { delay: 540, duration: 200, fill: "forwards" });
      // (a hop off the ground, and then straight at you, into its own shadow)
      await up.animate([{ transform: "translate(0, 0) rotate(-18deg) scale(0.8)" }, { transform: "translate(0, -46px) rotate(60deg) scale(1.15)", offset: 0.3, easing: "cubic-bezier(0.6, 0, 0.9, 0.5)" }, { transform: `${to} rotate(540deg) scale(${far})` }], { duration: 760, fill: "forwards", easing: "ease-out" }).finished;
    }
    await (await game).play();
  } catch { /* it didn't arrive: the pond's still here */ } finally {
    going = false;
    up?.remove(); shade?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: "forwards" }).finished.finally(() => shade.remove());
  }
}

if (home) {
  document.addEventListener("click", (e) => {
    const b = e.target.closest?.("[data-bowl]"); if (!b || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); const links = b.closest("[popover]"); kickoff(b); links?.hidePopover();
  });
  const soon = (e) => { if (e.target.closest?.("[data-bowl]")) bowl().then((m) => m.ready(), () => {}); };
  document.addEventListener("pointerover", soon, { passive: true }); document.addEventListener("focusin", soon);
}
