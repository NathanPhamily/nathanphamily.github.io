// Putting a name box away to see the art behind it: a small tab on its corner folds it down to the
// name, and opens it again. Remembered until the browser's closed
import { sfx } from "./sound.js";

export function foldable(box, name, key, hold) {
  const b = document.createElement("button"); b.type = "button"; b.className = "fold";
  let shut = false; try { shut = sessionStorage.getItem(key) === "1"; } catch { /* (it opens, then) */ }
  const show = () => {
    // (what's laid out under it stays where it was)
    if (hold) { hold.style.minHeight = ""; if (shut) { box.classList.remove("is-folded"); hold.style.minHeight = hold.offsetHeight + "px"; } }
    box.classList.toggle("is-folded", shut); b.textContent = shut ? "+" : "–";
    b.setAttribute("aria-expanded", String(!shut)); b.setAttribute("aria-label", `${shut ? "Open" : "Fold away"} the ${name} box`); b.title = shut ? "Open" : "Fold away";
  };
  b.addEventListener("click", () => { shut = !shut; try { sessionStorage.setItem(key, shut ? "1" : ""); } catch { /* */ } show(); sfx("cursor"); });
  box.append(b); show();
}
