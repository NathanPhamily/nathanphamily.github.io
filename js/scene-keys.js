// Key hints for scenes that already take keys: shown when the scene starts, hidden when it ends
// or when the pond is paused. Projects and Résumé stay in the header the whole time.
const root = document.documentElement;
const touch = matchMedia("(pointer: coarse)").matches || innerWidth < 720;
const box = document.createElement("div");
box.className = "scene-keys";
box.hidden = true;
box.setAttribute("role", "status");
document.body.append(box);

const paused = () => document.querySelector("[data-pause]")?.dataset.state === "paused";
const caveOpen = () => !!document.querySelector(".cave[open], dialog.cave[open]");
const diveOpen = () => {
  const deep = document.querySelector("[data-deep]");
  return !!(deep && !deep.hidden && root.classList.contains("deep-in"));
};

function keysFor() {
  if (paused() || document.querySelector("dialog[open]:not(.cave)") || document.querySelector(":popover-open") || "greet" in root.dataset) return null;
  if (root.dataset.bowl) return touch ? [["Tap", "Skip or leave"]] : [["Esc", "Leave"]];
  if (caveOpen()) return touch ? [["Drag", "Look around"], ["Tap", "Meet someone"]] : [["←", "Look left"], ["→", "Look right"], ["Esc", "Back to the water"]];
  if (diveOpen()) return touch ? [["Swipe", "Swim the dive"]] : [["Scroll", "Swim the dive"]];
  if ("touring" in root.dataset || document.querySelector(".ride")) return touch ? [["Tap", "Next stop"]] : [["←", "Back"], ["→", "Next"], ["Esc", "End tour"]];
  if (root.dataset.high === "sky") return touch ? [["Swipe", "Fly"], ["Swipe up", "Go down"]] : [["←", "Fly left"], ["→", "Fly right"], ["↓", "Go down"]];
  if (root.dataset.side === "vale") return touch ? [["Swipe", "Walk"], ["Swipe down", "Fly up"]] : [["←", "Walk left"], ["→", "Walk right"], ["↑", "Fly up"]];
  return null;
}

function paint() {
  const keys = keysFor();
  if (!keys) { box.hidden = true; box.replaceChildren(); return; }
  box.hidden = false;
  box.replaceChildren(...keys.map(([key, label]) => {
    const row = document.createElement("span");
    const kbd = document.createElement("kbd");
    kbd.textContent = key;
    row.append(kbd, " " + label);
    return row;
  }));
}

const watch = new MutationObserver(paint);
watch.observe(root, { attributes: true, attributeFilter: ["data-side", "data-high", "data-bowl", "data-touring", "data-greet", "class"] });
const pauseBtn = document.querySelector("[data-pause]");
if (pauseBtn) watch.observe(pauseBtn, { attributes: true, attributeFilter: ["data-state"] });
document.addEventListener("cave", paint);
document.addEventListener("pond-rest", paint);
addEventListener("hashchange", paint);
addEventListener("popstate", paint);
document.addEventListener("toggle", paint, true);
paint();
