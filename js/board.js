// ThermistorDAQ's board, in its entry: the top and bottom copper, and three spots on it.
// Picking a spot (from the list, or its number on the board) switches to its layer, frames it,
// shows it up close and says what it shows
const box = document.querySelector("[data-board]");
const view = box.querySelector(".board__view");
const img = view.querySelector("img");
const frame = view.querySelector(".board__frame");
const zoom = box.querySelector(".board__zoom");
const note = box.querySelector("output");
const SIZE = 760; // (both images are 760 px square)

const LAYERS = {
  top: { src: "assets/thermistordaq-top.webp", alt: "Top copper layer of the ThermistorDAQ board: red copper with yellow part labels, and the Michigan Supermileage logo in the top left corner." },
  bottom: { src: "assets/thermistordaq-bottom.webp", alt: "Bottom copper layer of the ThermistorDAQ board: a blue copper pour with a few short routes and vias." },
};
// Each spot: its layer, the box it frames on the 760 px image, and what it shows
const SPOTS = {
  power: { layer: "top", at: [225, 45, 390, 255], say: "I grouped the power input and the regulators along the top of the board, and put the connectors, J1 to J4, at its edges." },
  u2: { layer: "top", at: [130, 380, 310, 255], say: "I placed U2's supporting capacitors close around it." },
  vias: { layer: "bottom", at: [400, 215, 300, 325], say: "I used the bottom layer for only a few short routes. NRST drops through vias here to pass under the +3.3 V routing on top." },
};
let layer = "top", spot = null;

function setLayer(name) {
  layer = name;
  box.dataset.showing = name;
  box.dispatchEvent(new CustomEvent("boardlayer", { bubbles: true, detail: { layer: name, src: LAYERS[name].src } }));
  img.src = LAYERS[name].src;
  img.alt = LAYERS[name].alt;
  for (const b of box.querySelectorAll("[data-layer]")) b.setAttribute("aria-pressed", String(b.dataset.layer === name));
  // (a spot on the other layer is let go)
  if (spot && SPOTS[spot].layer !== name) pick(null);
  else if (spot) show();
}

function pick(name) {
  spot = name;
  if (name && SPOTS[name].layer !== layer) setLayer(SPOTS[name].layer);
  for (const b of box.querySelectorAll("[data-spot]")) b.setAttribute("aria-pressed", String(b.dataset.spot === name));
  box.classList.toggle("has-spot", !!name);
  show();
  if (name && matchMedia("(prefers-reduced-motion: no-preference)").matches) {
    frame.animate(
      { outlineOffset: ["5px", "0px"], outlineColor: ["#fff8ce", "var(--ink-gold)"] },
      { duration: 320, easing: "ease-out" }
    );
  }
}

function show() {
  if (!spot) { frame.hidden = true; zoom.hidden = true; note.textContent = ""; return; }
  const { at: [x, y, w, h], say } = SPOTS[spot];
  const pc = (v) => (v / SIZE) * 100 + "%";
  Object.assign(frame.style, { left: pc(x), top: pc(y), width: pc(w), height: pc(h) });
  frame.hidden = false;
  // The close-up: the same image, scaled so the spot fills the box
  frameSpot(zoom, spot);
  zoom.hidden = false;
  note.textContent = say;
}

function frameSpot(target, key) {
  const { at: [x, y, w, h], layer } = SPOTS[key];
  Object.assign(target.style, {
    aspectRatio: `${w} / ${h}`,
    backgroundImage: `url("${LAYERS[layer].src}")`,
    backgroundSize: `${(SIZE / w) * 100}% auto`,
    backgroundPosition: `${(x / (SIZE - w)) * 100}% ${(y / (SIZE - h)) * 100}%`,
  });
}

const strip = box.querySelector(".pcb-strip");
for (const [key, detail] of Object.entries(SPOTS)) {
  const step = document.createElement("figure");
  const view = document.createElement("div");
  const caption = document.createElement("figcaption");
  const label = document.createElement("strong");
  frameSpot(view, key);
  label.textContent = (strip.childElementCount + 1) + " / 3 · " + detail.layer + " copper";
  caption.append(label, detail.say);
  step.append(view, caption);
  const index = strip.childElementCount;
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = ["Power", "Capacitors", "Vias"][index];
  button.addEventListener("click", () => strip.scrollTo({ left: index * strip.clientWidth }));
  box.querySelector(".pcb-stops").append(button);
  strip.append(step);
}
strip.addEventListener("keydown", event => {
  if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
  event.preventDefault();
  strip.scrollBy({ left: strip.clientWidth * (event.key === "ArrowRight" ? 1 : -1) });
});

box.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.layer) setLayer(b.dataset.layer);
  if (b.dataset.spot) pick(b.getAttribute("aria-pressed") === "true" ? null : b.dataset.spot);
});
box.hidden = false;
