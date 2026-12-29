// Numbers that count up to what they are as they come into view (each [data-count] inside `box`)
const calm = matchMedia("(prefers-reduced-motion: reduce)");
export function countUp(box, wait = 180) {
  if (calm.matches) return;
  for (const el of box.querySelectorAll("[data-count]")) {
    const to = +(el.dataset.count ||= el.textContent), t0 = performance.now() + wait, run = (el.countRun = {});
    if (to < 2) continue;
    // (as wide as it will end up, so the words after it stay put)
    el.style.display = "inline-block"; el.style.textAlign = "right"; el.style.minWidth = "0"; el.textContent = to;
    el.style.minWidth = el.offsetWidth + "px"; el.textContent = 0;
    const step = (now) => {
      if (el.countRun !== run) return;
      const p = Math.max(0, Math.min(1, (now - t0) / 750));
      el.textContent = Math.round(to * (1 - (1 - p) ** 3));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    setTimeout(() => { if (el.countRun === run) { el.countRun = null; el.textContent = to; } }, wait + 900); // (a tab that's stopped drawing)
  }
}
