// The 30s tour: six scenes, five seconds each. It moves on by itself until it's paused; the bars, the
// arrow keys and Next go anywhere. With reduced motion nothing plays until it's asked to
import { sfx } from "./sound.js";
import { countUp } from "./count.js";
import { bit, onStage } from "./bits.js?v=1260";

const tour = document.querySelector("#tour"), opener = document.querySelector(".tour-open");
const calm = matchMedia("(prefers-reduced-motion: reduce)");

if (tour?.showModal && opener) {
  const scenes = [...tour.querySelectorAll(".scene")], play = tour.querySelector("[data-tour-play]"), next = tour.querySelector("[data-tour-next]");
  const at = tour.querySelector("[data-tour-at]"), row = tour.querySelector("[data-bars]");
  const bars = scenes.map((s, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("aria-label", `Scene ${i + 1}: ${s.querySelector(".scene__k").textContent}`);
    b.append(document.createElement("i"));
    b.addEventListener("click", () => show(i, true));
    row.append(b);
    return b;
  });
  let now = -1, held = false;
  const keepPoster = (v) => { v.pause(); v.removeAttribute("src"); v.load(); };

  function run() {
    const over = now === scenes.length - 1, still = held || document.hidden;
    tour.classList.toggle("is-held", still);
    play.textContent = over ? "Replay" : held ? "Play" : "Pause";
    next.hidden = over;
    scenes.forEach((s, i) => {
      const v = s.querySelector("video");
      if (!v) return;
      if (i !== now || still || !tour.open) { v.pause(); return; }
      if (!v.src) v.src = v.dataset.src;
      v.play().catch((err) => { if (err?.name !== "AbortError") keepPoster(v); }); // (its poster stays up)

    });
  }
  function show(i, asked = false) {
    if (i === now || !scenes[i]) return;
    scenes.forEach((s, j) => { s.classList.toggle("is-off", j === now && i !== j); s.classList.toggle("is-on", j === i); s.inert = j !== i; });
    bars.forEach((b, j) => { b.classList.toggle("is-done", j < i); b.classList.toggle("is-now", j === i); if (j === i) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current"); });
    // (read out only when someone asked for it, not every time it moves on)
    tour.querySelector(".tour__scenes").setAttribute("aria-live", asked || held ? "polite" : "off");
    const was = now;
    now = i;
    at.textContent = `${i + 1} of ${scenes.length}`;
    countUp(scenes[i]);
    if (asked) { sfx("trail"); if (was >= 0) bit(i < was ? "filmBack" : "filmOn", tour); }
    run();
  }
  row.addEventListener("animationend", (e) => { if (e.animationName === "fill" && now < scenes.length - 1) show(now + 1); });
  play.addEventListener("click", () => {
    if (now === scenes.length - 1) { held = calm.matches; show(0, true); return; }
    held = !held;
    run();
  });
  next.addEventListener("click", () => { const last = now + 1 === scenes.length - 1; show(now + 1, true); if (last) play.focus(); });
  tour.addEventListener("keydown", (e) => {
    const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (by) { e.preventDefault(); show(now + by, true); }
  });
  for (const v of tour.querySelectorAll("video")) v.addEventListener("error", () => keepPoster(v));
  document.addEventListener("visibilitychange", () => { if (tour.open) run(); });
  opener.hidden = false;
  const stage = onStage(tour, "tour", () => {
    now = -1; held = calm.matches;
    tour.showModal();
    show(0);
    play.focus({ focusVisible: false });
  }, { sounds: ["glide", "sink"] }).listen();
  opener.addEventListener("click", () => stage.open());
  tour.addEventListener("click", (e) => {
    if (e.target !== tour) return;
    const r = tour.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) stage.shut();
  });
  tour.addEventListener("close", run);
}
