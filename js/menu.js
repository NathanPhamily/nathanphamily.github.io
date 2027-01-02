// Home's menu: the question becomes what the choice under the cursor does, and the arrow keys
// move between the choices the way they do in a battle
import { foldable } from "./fold.js";
import "./kickoff.js";
import { framed } from "./signs.js";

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
    const current = items[i].getBoundingClientRect();
    const axis = e.key === "ArrowUp" || e.key === "ArrowDown";
    const sign = e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 1;
    let next, nearest = Infinity;
    for (const item of items) {
      if (!item.getClientRects().length) continue;
      const box = item.getBoundingClientRect();
      const dy = box.top - current.top;
      const dx = box.left - current.left;
      if (axis ? dy * sign < 1 : Math.abs(dy) > 1 || dx * sign < 1) continue;
      const distance = axis ? Math.abs(dy) * 10 + Math.abs(dx) : Math.abs(dx);
      if (distance < nearest) { next = item; nearest = distance; }
    }
    e.preventDefault(); e.stopPropagation();
    next?.focus();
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
const picker = document.querySelector("#scene-picker");
const openPicker = document.querySelector("[data-scenes-open]");
if (picker && openPicker) {
  const status = picker.querySelector("[data-copy-status]");
  picker.querySelector("h2").prepend(framed("map", 2));
  for (const image of picker.querySelectorAll(".stop-thumb")) {
    const fallback = () => image.replaceWith(framed(image.parentElement.dataset.stopArt, 3));
    if (image.complete && !image.naturalWidth) fallback();
    else image.addEventListener("error", fallback, { once: true });
  }
  openPicker.addEventListener("click", () => { status.textContent = ""; picker.showModal(); });
  picker.addEventListener("close", () => openPicker.focus());
  picker.addEventListener("click", async (e) => {
    if (e.target.closest("a")) { picker.close(); return; }
    const button = e.target.closest("[data-copy-stop]");
    if (!button) return;
    const link = button.closest("li").querySelector("a");
    try {
      await navigator.clipboard.writeText(link.href);
      status.textContent = `${link.querySelector("b").textContent} link copied.`;
    } catch {
      status.textContent = link.href;
    }
  });
}

const shiny = document.querySelector("[data-shiny]");
if (shiny) {
  const show = (on) => { shiny.setAttribute("aria-pressed", String(on)); shiny.querySelector("[data-shiny-label]").textContent = on ? "Shiny On" : "Shiny Off"; shiny.dataset.say = on ? "Put everyone back." : "Turn everyone shiny."; };
  let on = false; try { on = !!sessionStorage.getItem("shiny"); } catch { /* storage blocked */ }
  show(on);
  document.addEventListener("shinychange", (e) => { show(e.detail); if (shiny.matches(":hover, :focus-visible")) shiny.dispatchEvent(new Event("focusin", { bubbles: true })); });
  shiny.addEventListener("click", () => document.dispatchEvent(new Event("shiny-all")));
}

const plate = document.querySelector(".plate");
if (plate) foldable(plate, "name box", "fold-home", { hold: plate.closest(".intro") });
