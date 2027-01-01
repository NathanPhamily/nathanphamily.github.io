// Home's menu: the question becomes what the choice under the cursor does, and the arrow keys
// move between the choices the way they do in a battle
import { foldable } from "./fold.js";

const menu = document.querySelector(".cmd"), ask = menu?.querySelector("[data-ask]");
if (menu && ask) {
  const items = [...menu.querySelectorAll("[data-say]")], question = ask.textContent;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let timer = 0;
  function say(text) {
    if (ask.dataset.now === text) return;
    ask.dataset.now = text;
    clearInterval(timer);
    if (calm.matches) { ask.textContent = text; return; }
    let n = 0;
    ask.textContent = "";
    // (the words not typed yet are there but unseen, so a line never jumps to the next as it's written)
    const seen = ask.appendChild(document.createElement("span")), rest = document.createElement("span");
    seen.append(document.createElement("span"), rest);
    rest.style.opacity = 0;
    const step = () => { n = Math.min(text.length, n + 2); seen.firstChild.textContent = text.slice(0, n); rest.textContent = text.slice(n); if (n === text.length) clearInterval(timer); };
    step();
    timer = setInterval(step, 24);
  }
  const at = () => items.find((i) => i.matches(":hover")) || items.find((i) => i.matches(":focus-visible"));
  const look = () => say(at()?.dataset.say || question);
  for (const type of ["pointerover", "pointerout", "focusin", "focusout"]) menu.addEventListener(type, () => requestAnimationFrame(look));
  menu.addEventListener("keydown", (e) => {
    const i = items.indexOf(document.activeElement);
    if (i < 0 || !["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"].includes(e.key)) return;
    const primary = !!items[0].closest(".cmd__project");
    let next;
    if (primary && i === 0) {
      if (e.key === "ArrowDown") next = 1;
    } else if (e.key === "ArrowDown") next = i + 2;
    else if (e.key === "ArrowUp") next = primary && i <= 2 ? 0 : i - 2;
    else {
      const col = (i - Number(primary)) % 2;
      if (e.key === "ArrowRight" && col === 0) next = i + 1;
      else if (e.key === "ArrowLeft" && col === 1) next = i - 1;
    }
    e.preventDefault(); e.stopPropagation();
    items[next]?.focus();
  });
}

// Shiny: everyone at once, here, in the skies and under the water, for the rest of the visit (js/pond.js)
const shiny = document.querySelector("[data-shiny]");
if (shiny) {
  const show = (on) => { shiny.setAttribute("aria-pressed", String(on)); shiny.dataset.say = on ? "Put everyone back." : "Turn everyone shiny."; };
  let on = false; try { on = !!sessionStorage.getItem("shiny"); } catch { /* storage blocked */ }
  show(on);
  document.addEventListener("shinychange", (e) => { show(e.detail); if (shiny.matches(":hover, :focus-visible")) shiny.dispatchEvent(new Event("focusin", { bubbles: true })); });
  shiny.addEventListener("click", () => document.dispatchEvent(new Event("shiny-all")));
}

const plate = document.querySelector(".plate");
if (plate) foldable(plate, "name box", "fold-home", { hold: plate.closest(".intro") });
