// Home's menu: the question becomes what the choice under the cursor does, and the arrow keys
// move between the choices the way they do in a battle
import { foldable } from "./fold.js";
import "./kickoff.js";

const menu = document.querySelector(".cmd"), ask = menu?.querySelector("[data-ask]");
if (menu && ask) {
  const lists = [...menu.querySelectorAll("[data-page]")];
  let list = lists.find((l) => !l.hidden) || lists[0], items = [...list.querySelectorAll("[data-say]")], question = list.dataset.asks;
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
    // (two to a row, and Back along the whole of the last one)
    const row = i >> 1, next = e.key === "ArrowRight" ? (i % 2 ? i : i + 1) : e.key === "ArrowLeft" ? (i % 2 ? i - 1 : i) : e.key === "ArrowUp" ? (row ? i - 2 : i) : Math.min(i + 2, items.length - 1);
    e.preventDefault(); e.stopPropagation();
    items[next]?.focus();
  });
  // Tours and Play open onto a menu of their own in the same box. Back and Escape come back out, to the one it was opened from
  function turn(to) {
    const was = list.dataset.page, next = lists.find((l) => l.dataset.page === to); if (!next || next === list) return;
    list.hidden = true; list = next; list.hidden = false; items = [...list.querySelectorAll("[data-say]")]; question = list.dataset.asks; list.dataset.from = to === "main" ? "back" : "on";
    (to === "main" ? items.find((b) => b.dataset.turn === was) : items[0]).focus({ preventScroll: true }); look();
  }
  menu.addEventListener("click", (e) => { const b = e.target.closest("[data-turn]"); if (b) turn(b.dataset.turn); });
  menu.addEventListener("keydown", (e) => { if (e.key === "Escape" && list !== lists[0]) { e.preventDefault(); e.stopPropagation(); turn("main"); } });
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
