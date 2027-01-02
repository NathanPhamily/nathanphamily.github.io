import { createGrid } from "./ascii.js";

const box = document.querySelector("[data-board]");
const view = box.querySelector(".board__view");
const img = view.querySelector("img");
const frame = view.appendChild(document.createElement("span"));
frame.className = "board__frame";
const stack = box.querySelector(".board__stack");
const slider = box.querySelector("#board-separation");
const percent = box.querySelector("#board-percent");
const layerControls = box.querySelector(".board__layers");
const parts = stack.querySelector(".board__parts");
const zoom = box.querySelector(".board__zoom");
const note = box.querySelector(".board__side > output");
const SIZE = 760; // (both images are 760 px square)

const LAYERS = {
  top: { src: "assets/thermistordaq-top.webp", alt: "Top copper layer of the ThermistorDAQ board: red copper with yellow part labels, and the Michigan Supermileage logo in the top left corner." },
  bottom: { src: "assets/thermistordaq-bottom.webp", alt: "Bottom copper layer of the ThermistorDAQ board: a blue copper pour with a few short routes and vias." },
};
// Each spot: its layer, the box it frames on the 760 px image, and what it shows
const SPOTS = {
  power: { layer: "top", at: [225, 45, 390, 255], say: "I grouped the power input and the regulators along the top of the board, and put the connectors, J1 to J4, at its edges." },
  u2: { layer: "top", at: [130, 380, 310, 255], say: "The supporting capacitors sit close to U2. The STM32 reads the thermistor and sends the temperature over CAN." },
  vias: { layer: "bottom", at: [400, 215, 300, 325], say: "I used the bottom layer for only a few short routes. NRST drops through vias here to pass under the +3.3 V routing on top." },
};
const layoutSpots = Object.keys(SPOTS);
Object.assign(SPOTS, {
  j1: { layer: "top", at: [31, 456, 97, 123], say: "TODO: Explain what connects to J1." },
  j2: { layer: "top", at: [620, 435, 110, 123], say: "TODO: Explain what connects to J2." },
  j3: { layer: "top", at: [26, 225, 99, 122], say: "TODO: Explain what connects to J3." },
  j4: { layer: "top", at: [612, 174, 118, 201], say: "TODO: Explain what connects to J4." },
  u3: { layer: "top", at: [457, 446, 135, 108], say: "TODO: Identify U3 and describe what it does." },
});
const labels = {
  power: "Power input and regulators", u2: "U2 and capacitors", vias: "Reset trace and vias",
  j1: "J1 connector", j2: "J2 connector", j3: "J3 connector", j4: "J4 connector", u3: "U3 footprint",
};
// Coordinates follow the silkscreen. The reference image shows footprints, so
// the floated shapes illustrate placement without claiming exact packages.
const footprints = {
  power: [[235, 80, 121, 131], [486, 80, 120, 131]],
  u2: [[263, 473, 86, 91]],
  j1: [[54, 483, 58, 72]], j2: [[650, 467, 60, 65]],
  j3: [[55, 249, 61, 76]], j4: [[647, 247, 60, 117]],
};
const list = box.querySelector(".board__spots");
let layer = "top", spot = null, exploded = false;

function makeButton(key, text) {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.spot = key;
  button.textContent = text;
  button.setAttribute("aria-pressed", "false");
  return button;
}

Object.entries(SPOTS).forEach(([key, { layer, at }], index) => {
  const li = list.appendChild(document.createElement("li"));
  li.append(makeButton(key, labels[key]));
  const [x, y, w, h] = footprints[key]?.[0] || at;
  for (const parent of [view, key === "vias" ? stack.querySelector("[data-sheet=bottom]") : parts]) {
    const button = makeButton(key, "");
    const badge = button.appendChild(document.createElement("span"));
    badge.textContent = index + 1;
    button.className = "board__node";
    button.setAttribute("aria-label", labels[key]);
    button.tabIndex = -1; // The adjacent named list is the keyboard equivalent.
    button.dataset.on = layer;
    button.style.setProperty("--left", `${(x + w / 2) / SIZE * 100}%`);
    button.style.setProperty("--top", `${(y + h / 2) / SIZE * 100}%`);
    parent.append(button);
  }
});

function setLayer(name) {
  layer = name;
  box.dataset.showing = name;
  img.src = LAYERS[name].src;
  img.alt = LAYERS[name].alt;
  img.dataset.caption = name === "top" ? "Top copper layer of the ThermistorDAQ board." : "Bottom copper layer of the ThermistorDAQ board.";
  for (const b of box.querySelectorAll("[data-layer]")) b.setAttribute("aria-pressed", String(b.dataset.layer === name));
  // (a spot on the other layer is let go)
  if (!exploded && spot && SPOTS[spot].layer !== name) pick(null);
  else if (spot) show();
}

function pick(name) {
  spot = name;
  if (!exploded && name && SPOTS[name].layer !== layer) setLayer(SPOTS[name].layer);
  for (const b of box.querySelectorAll("[data-spot]")) b.setAttribute("aria-pressed", String(b.dataset.spot === name));
  box.classList.toggle("has-spot", !!name);
  show();
  if (!exploded && name && matchMedia("(prefers-reduced-motion: no-preference)").matches) {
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
  zoom.hidden = exploded;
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

// The layout page: the three spots side by side, each with what was chosen there
const TITLES = { power: "Power along one edge", u2: "Capacitors close to U2", vias: "The reset trace goes under" };
document.querySelector(".pcb-strip").append(...layoutSpots.map((key) => {
  const { layer, say } = SPOTS[key];
  const step = document.createElement("figure"), pic = document.createElement("div"), caption = document.createElement("figcaption");
  frameSpot(pic, key);
  pic.style.aspectRatio = "";
  caption.append(Object.assign(document.createElement("strong"), { textContent: TITLES[key] }), say, Object.assign(document.createElement("small"), { textContent: layer === "top" ? "Top copper" : "Bottom copper" }));
  step.append(pic, caption);
  return step;
}));

box.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.layer) setLayer(b.dataset.layer);
  if (b.dataset.spot) pick(b.getAttribute("aria-pressed") === "true" ? null : b.dataset.spot);
});
const sheets = [...stack.querySelectorAll(".board__sheet")];
const layers = Object.values(LAYERS).map(({ src }) => {
  const source = new Image();
  source.src = src;
  return source;
});

async function drawStack() {
  await Promise.allSettled(layers.map((source) => source.decode()));
  const sample = document.createElement("canvas");
  const ctx = sample.getContext("2d", { willReadFrequently: true });
  for (const sheet of sheets) {
    const grid = createGrid(sheet.querySelector("canvas"), [], { fontSize: () => 6 });
    grid.resize({ width: 360, height: 360 });
    grid.clear();
    const kind = sheet.dataset.sheet;
    const source = kind === "top" ? layers[0] : kind === "bottom" ? layers[1] : null;
    sample.width = grid.cols;
    sample.height = grid.rows;
    if (source?.naturalWidth) ctx.drawImage(source, 0, 0, grid.cols, grid.rows);
    const pixels = ctx.getImageData(0, 0, grid.cols, grid.rows).data;
    const shapes = Object.values(footprints).flat();
    const [u3x, u3y, u3w, u3h] = SPOTS.u3.at;
    for (let row = 0; row < grid.rows; row++) {
      for (let col = 0; col < grid.cols; col++) {
        const edge = !row || !col || row === grid.rows - 1 || col === grid.cols - 1;
        let glyph = ".", color = 0xb79563;
        if (kind === "parts") {
          const x = (col + .5) * SIZE / grid.cols, y = (row + .5) * SIZE / grid.rows;
          const chip = shapes.find(([l, t, w, h]) => x >= l && x <= l + w && y >= t && y <= t + h);
          const u3 = x >= u3x && x <= u3x + u3w && y >= u3y && y <= u3y + u3h
            && Math.min(x - u3x, u3x + u3w - x, y - u3y, u3y + u3h - y) < 12;
          if (!chip && !u3) continue;
          glyph = chip && (col + row) % 3 === 0 ? "#" : "=";
          color = 0xffd58a;
        } else if (kind === "core") {
          glyph = edge ? "=" : (row + col) % 4 ? "." : ":";
        } else {
          const i = (row * grid.cols + col) * 4;
          const [r, g, b] = pixels.subarray(i, i + 3);
          glyph = edge ? "=" : r + g + b > 430 ? "#" : r + g + b > 185 ? "+" : ".";
          color = source?.naturalWidth ? ((r | 40) << 16) + ((g | 34) << 8) + (b | 42) : kind === "top" ? 0xdc5260 : 0x669ee1;
        }
        grid.putRgb(col, row, glyph, color);
      }
    }
    grid.render();
  }
}

let stackDrawn = false;
function updateStack() {
  const value = slider.valueAsNumber, amount = value / 100;
  const wasExploded = exploded;
  exploded = value > 0;
  percent.textContent = `${value}%`;
  slider.setAttribute("aria-valuetext", value ? `${value}% separated` : "0%, flat board");
  view.hidden = exploded;
  stack.hidden = !exploded;
  layerControls.hidden = exploded;
  if (exploded && !stackDrawn) {
    stackDrawn = true;
    void drawStack();
  }
  if (exploded) {
    const tilt = 1 - .55 * amount;
    const skew = 9 * amount;
    stack.style.setProperty("--t", tilt);
    stack.style.setProperty("--s", `${-skew}deg`);
    stack.style.setProperty("--untilt", 1 / tilt);
    stack.style.setProperty("--unskew", `${skew}deg`);
    sheets.forEach((sheet, i) => {
      sheet.style.setProperty("--x", `${(i - 1.5) * 6 * amount}%`);
      sheet.style.setProperty("--y", `${(1.5 - i) * 20 * amount}%`);
    });
  }
  if (wasExploded !== exploded) {
    if (!exploded && spot && SPOTS[spot].layer !== layer) setLayer(SPOTS[spot].layer);
    show();
  }
}
slider.addEventListener("input", updateStack);
updateStack();
pick("power");
box.hidden = false;
