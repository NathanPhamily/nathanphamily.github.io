// Clicking an outside link (or Contact) throws a Poké Ball from it: it arcs out, wobbles once
// and clicks shut in a burst of stars, then the link opens. It's over in well under a second,
// because browsers only let a page open a new tab just after a click
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const THROW = 620;
let pending = null;

// (landed runs right in the timer, not a step later, so Safari still counts it as part of the click)
export function throwBall(from, landed) {
  const r = from.getBoundingClientRect(), ball = document.createElement("span");
  ball.className = "ball";
  ball.setAttribute("aria-hidden", "true");
  ball.innerHTML = "<i> .-. </i><i>(-o-)</i><i> '-' </i>";
  document.body.append(ball);
  const x0 = r.left + r.width / 2, y0 = r.top + r.height / 2;
  const side = x0 > innerWidth / 2 ? -1 : 1, x1 = x0 + side * Math.min(110, innerWidth * 0.18), y1 = y0 + Math.min(120, innerHeight * 0.16);
  const at = (x, y, s, deg) => ({ transform: `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${s}) rotate(${deg}deg)` });
  ball.animate([
    at(x0, y0, 0.4, 0),
    { ...at((x0 + x1) / 2, y0 - 26, 0.9, side * 360), offset: 0.35 },
    { ...at(x1, y1, 1, side * 720), offset: 0.55, easing: "ease-out" },
    { ...at(x1, y1, 1, side * 720 - 18), offset: 0.67 },
    { ...at(x1, y1, 1, side * 720 + 14), offset: 0.79 },
    { ...at(x1, y1, 1, side * 720), offset: 0.88 },
    at(x1, y1, 1, side * 720),
  ], { duration: THROW, easing: "ease-in-out", fill: "forwards" });
  setTimeout(() => {
    ball.classList.add("is-shut");
    for (let i = 0; i < 5; i++) {
      const s = document.createElement("span"), a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      s.className = "ball__star";
      s.textContent = "*";
      s.setAttribute("aria-hidden", "true");
      document.body.append(s);
      s.animate([
        { transform: `translate(${x1}px, ${y1}px) translate(-50%, -50%)`, opacity: 1 },
        { transform: `translate(${x1 + Math.cos(a) * 34}px, ${y1 + Math.sin(a) * 34}px) translate(-50%, -50%)`, opacity: 0 },
      ], { duration: 380, easing: "ease-out", fill: "forwards" }).finished.then(() => s.remove(), () => s.remove());
    }
  }, THROW * 0.88);
  setTimeout(() => { if (landed) landed(); setTimeout(() => ball.remove(), 400); }, THROW);
}

// Opening it: outside links in a new tab (in this one if the new tab is blocked), Contact here
function go(a) {
  if (a.target !== "_blank") { location.href = a.href; return; }
  const w = window.open(a.href, "_blank");
  if (w) w.opener = null;
  else location.href = a.href;
}

document.addEventListener("click", (e) => {
  const a = e.target.closest && e.target.closest("a[href]");
  if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  if (a.target !== "_blank" && !a.hasAttribute("data-throw")) return;
  if (a.hasAttribute("data-pelipper") && document.documentElement.dataset.pelipper) return;
  if (reduce.matches) return;
  e.preventDefault();
  // (another click while a ball is in the air opens straight away)
  if (pending) { pending = null; go(a); return; }
  const mine = pending = a;
  throwBall(a, () => { if (pending === mine) { pending = null; go(a); } });
});
