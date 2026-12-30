// Putting a box away to see the art behind it: a small tab on its corner folds it down, and opens it
// again. Remembered until the browser's closed. `tab`: what the tab's called once it's folded.
// `later`: left alone, it folds itself after that many seconds, unless it was opened by hand
import { sfx } from "./sound.js";

export function foldable(box, name, key, { hold, tab = "", later = 0 } = {}) {
  const b = document.createElement("button"); b.type = "button"; b.className = "fold";
  let was = null, wait = 0; try { was = sessionStorage.getItem(key); } catch { /* (it opens, then) */ }
  let shut = was === "1";
  const show = () => {
    // (what's laid out under it stays where it was)
    if (hold) { hold.style.minHeight = ""; if (shut) { box.classList.remove("is-folded"); hold.style.minHeight = hold.offsetHeight + "px"; } }
    box.classList.toggle("is-folded", shut); b.textContent = shut ? (tab ? tab + " +" : "+") : "–";
    b.setAttribute("aria-expanded", String(!shut)); b.setAttribute("aria-label", `${shut ? "Open" : "Fold away"} the ${name}`); b.title = shut ? "Open" : "Fold away";
  };
  const set = (to) => { shut = to; try { sessionStorage.setItem(key, shut ? "1" : "0"); } catch { /* */ } show(); };
  b.addEventListener("click", () => { clearTimeout(wait); later = 0; set(!shut); sfx("cursor"); });
  box.append(b); show();
  if (!later || was) return;
  // (counted from when it's first seen, and not while it's being used)
  let seen = false;
  const idle = () => {
    if (!later) return;
    if (document.hidden || !box.getClientRects().length) { seen = false; wait = setTimeout(idle, 700); }
    else if (!seen) { seen = true; wait = setTimeout(idle, later * 1000); }
    else if (box.matches(":hover, :focus-within")) wait = setTimeout(idle, 1500);
    else set(true);
  };
  requestAnimationFrame(() => requestAnimationFrame(idle));
}
