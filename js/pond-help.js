// DOM controls join automatically. Canvas interactions register their current hit areas here.
const targets = new Set();
const controls = "button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), summary, [role=button]";
export function registerPondTargets(read) {
  targets.add(read);
  return () => targets.delete(read);
}

function controlTarget(element) {
  if (!element.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return [];
  const { left, top, width, height } = element.getBoundingClientRect();
  return [{ left, top, width, height, element }];
}

export function registerPondControl(element) {
  return registerPondTargets(() => controlTarget(element));
}

registerPondTargets(() => [...document.querySelectorAll(controls)]
  .filter(element => element.dataset.pondTarget !== "manual").flatMap(controlTarget));

const toggle = document.querySelector("[data-pond-help]");
const panel = document.querySelector("#pond-help");
const layer = panel.querySelector(".pond-help__marks");
let timer, frame, lastPaint = -Infinity;
const marks = [];

function draw(now) {
  frame = requestAnimationFrame(draw);
  if (now - lastPaint < 40) return;
  lastPaint = now;
  let index = 0;
  for (const read of targets) for (const { left, top, width, height, element } of read()) {
    if (element === toggle || width <= 0 || height <= 0) continue;
    const x = left + width / 2, hitY = top + height / 2;
    if (x < 0 || x > innerWidth || hitY < 0 || hitY > innerHeight) continue;
    if (!element.contains(document.elementFromPoint(x, hitY))) continue;
    if (!marks[index]) {
      const mark = document.createElement("span");
      mark.textContent = "!";
      mark.style.animationDelay = `${-(index % 5) * .11}s`;
      marks[index] = layer.appendChild(mark);
    }
    const mark = marks[index++];
    mark.hidden = false;
    mark.style.translate = `${Math.max(12, Math.min(innerWidth - 12, x))}px ${Math.max(13, top - 4)}px`;
  }
  for (; index < marks.length; index++) marks[index].hidden = true;
}

export function closePondHelp() {
  if (!panel.matches(":popover-open")) return;
  clearTimeout(timer);
  cancelAnimationFrame(frame);
  panel.hidePopover();
  toggle.setAttribute("aria-expanded", "false");
}

toggle.addEventListener("click", () => {
  if (panel.matches(":popover-open")) { closePondHelp(); return; }
  panel.showPopover();
  toggle.setAttribute("aria-expanded", "true");
  lastPaint = -Infinity;
  draw(performance.now());
  timer = setTimeout(closePondHelp, 5000);
});
document.addEventListener("keydown", event => {
  if (event.key !== "Escape" || !panel.matches(":popover-open")) return;
  event.preventDefault();
  event.stopPropagation();
  closePondHelp();
}, true);
