// The letter on Contact: out of the mailbox when it's asked for, back in when it isn't wanted, and away
// with PELIPPER once its draft has opened (js/compose.js). The landing it's written on is js/dock.js
import { town } from "./town.js";
import { slot, taken, deliver, nod } from "./dock.js?v=1253";
import { onStage } from "./bits.js?v=1253";

const box = document.querySelector("#letter"), form = document.querySelector("#compose"), text = form.querySelector("textarea"), plain = text.placeholder;
document.querySelector("[data-postdate]").textContent = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: town().zone }).format(new Date()).toUpperCase();

const chips = [...form.querySelectorAll("[data-topic]")];
for (const chip of chips) chip.addEventListener("click", () => {
  const on = chip.getAttribute("aria-pressed") !== "true";
  chips.forEach((c) => c.setAttribute("aria-pressed", on && c === chip));
  form.elements.topic.value = on ? chip.dataset.topic : "";
  text.placeholder = on ? chip.dataset.ask : plain;
});

// (from the box it's kept in: its mouth is at the left end)
const mouth = { getBoundingClientRect: () => { const r = slot.getBoundingClientRect(); return { left: r.left - r.width * 0.04, top: r.top + r.height * 0.3, width: r.width * 0.42, height: r.height * 0.42 }; } };
const stage = onStage(box, "letter", () => { box.showModal(); }, { from: () => mouth, sounds: ["paper", "mailoff"] }).listen();
for (const b of document.querySelectorAll("[data-letter]")) { b.hidden = false; b.addEventListener("click", () => { taken(true); stage.open(); }); }
box.addEventListener("close", () => taken(false));
box.addEventListener("click", (e) => { const r = box.getBoundingClientRect(); if (e.target === box && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) stage.shut(); });
box.querySelector("[data-shut]").addEventListener("click", () => stage.shut());

form.addEventListener("input", nod);
form.addEventListener("lettersent", () => {
  document.querySelector("[data-said]").textContent = form.querySelector("[role=status]").textContent;
  box.addEventListener("close", deliver, { once: true });
  stage.shut();
});
