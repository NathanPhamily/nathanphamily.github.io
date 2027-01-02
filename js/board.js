// ThermistorDAQ's board, in its entry: the top and bottom copper, and three spots on it.
// Picking a spot (from the list, or its number on the board) switches to its layer, frames it,
// shows it up close and says what it shows. Pulling the slider apart lifts the same pictures
// into a tilted stack, drawn with the site's ASCII grid
import { createGrid } from "./ascii.js";

const box = document.querySelector("[data-board]");
const view = box.querySelector(".board__view");
const img = view.querySelector("img");
const frame = view.querySelector(".board__frame");
const zoom = box.querySelector(".board__zoom");
const note = box.querySelector(".board__side > output");
const SIZE = 760; // (both images are 760 px square)
const TODO = "TODO: no description in the writeup yet.";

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
// Labeled parts on the top copper. Boxes are [x, y, w, h] on the 760 px image.
// Captions come only from the writeup; anything it does not describe stays a TODO
const CONNECTOR = "A connector at the board's edge.";
const PARTS = [
  { id: "G1", at: [236, 78, 118, 134], say: TODO },
  { id: "U1", at: [488, 78, 116, 134], say: TODO },
  { id: "C13", at: [392, 128, 52, 88], say: TODO },
  { id: "J3", at: [30, 226, 94, 118], say: CONNECTOR },
  { id: "C1", at: [150, 206, 42, 90], say: TODO },
  { id: "J4", at: [620, 174, 108, 112], say: CONNECTOR },
  { id: "SW1", at: [52, 352, 70, 58], say: TODO },
  { id: "C12", at: [238, 332, 42, 46], say: TODO },
  { id: "C2", at: [190, 342, 36, 42], say: TODO },
  { id: "C3", at: [250, 342, 36, 42], say: TODO },
  { id: "R2", at: [304, 352, 44, 36], say: TODO },
  { id: "C14", at: [450, 344, 50, 46], say: TODO },
  { id: "U3", at: [504, 388, 78, 70], say: TODO },
  { id: "C15", at: [552, 372, 48, 46], say: TODO },
  { id: "U2", at: [248, 418, 96, 100], say: TODO },
  { id: "SW2", at: [348, 424, 48, 48], say: TODO },
  { id: "C4", at: [132, 434, 42, 46], say: TODO },
  { id: "C5", at: [356, 434, 58, 42], say: TODO },
  { id: "C7", at: [132, 524, 42, 46], say: TODO },
  { id: "J1", at: [34, 460, 94, 118], say: CONNECTOR },
  { id: "R1", at: [204, 578, 48, 34], say: TODO },
  { id: "C8", at: [148, 584, 44, 42], say: TODO },
  { id: "C6", at: [278, 604, 46, 42], say: TODO },
  { id: "C11", at: [504, 594, 46, 46], say: TODO },
  { id: "C10", at: [604, 578, 46, 46], say: TODO },
  { id: "J2", at: [622, 424, 94, 132], say: CONNECTOR },
];
const PART = Object.fromEntries(PARTS.map((p) => [p.id, p]));

let layer = "top", spot = null, part = null, pull = 0;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const pics = {};
let ascii = null, G = null, drawing = 0;

function loadPic(name) {
  if (pics[name]) return pics[name];
  const image = new Image();
  image.decoding = "async";
  image.src = LAYERS[name].src;
  pics[name] = image;
  return image;
}

function setLayer(name) {
  layer = name;
  box.dataset.showing = name;
  img.src = LAYERS[name].src;
  img.alt = LAYERS[name].alt;
  img.dataset.caption = name === "top" ? "Top copper layer of the ThermistorDAQ board." : "Bottom copper layer of the ThermistorDAQ board.";
  for (const b of box.querySelectorAll("[data-layer]")) b.setAttribute("aria-pressed", String(b.dataset.layer === name));
  // (a spot on the other layer is let go)
  if (spot && SPOTS[spot].layer !== name) pick(null);
  else if (spot) show();
}

function pick(name) {
  spot = name;
  if (name) part = null;
  if (name && SPOTS[name].layer !== layer) setLayer(SPOTS[name].layer);
  for (const b of box.querySelectorAll("[data-spot]")) b.setAttribute("aria-pressed", String(b.dataset.spot === name));
  box.classList.toggle("has-spot", !!name);
  box.classList.toggle("has-part", !!part);
  show();
  if (name && !reduceMotion.matches) {
    frame.animate(
      { outlineOffset: ["5px", "0px"], outlineColor: ["#fff8ce", "var(--ink-gold)"] },
      { duration: 320, easing: "ease-out" }
    );
  }
}

function show() {
  if (part) {
    frame.hidden = true;
    zoom.hidden = true;
    const { id, say } = PART[part];
    note.textContent = say === TODO ? `${id}: ${TODO}` : `${id}: ${say}`;
    syncParts();
    drawAscii();
    return;
  }
  syncParts();
  if (!spot) { frame.hidden = true; zoom.hidden = true; note.textContent = pull ? "Drag the slider to pull the layers apart. Tap a part to read what the writeup says." : ""; drawAscii(); return; }
  const { at: [x, y, w, h], say } = SPOTS[spot];
  const pc = (v) => (v / SIZE) * 100 + "%";
  Object.assign(frame.style, { left: pc(x), top: pc(y), width: pc(w), height: pc(h) });
  frame.hidden = pull > 0;
  // The close-up: the same image, scaled so the spot fills the box
  frameSpot(zoom, spot);
  zoom.hidden = pull > 0;
  note.textContent = say;
  drawAscii();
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

function syncParts() {
  for (const b of box.querySelectorAll("[data-chip]")) b.setAttribute("aria-pressed", String(b.dataset.chip === part));
}

function choosePart(id) {
  part = part === id ? null : id;
  if (part) {
    spot = null;
    box.classList.remove("has-spot");
    box.classList.add("has-part");
  } else box.classList.remove("has-part");
  if (part) {
    for (const b of box.querySelectorAll("[data-spot]")) b.setAttribute("aria-pressed", "false");
    if (!pull) setPull(35);
  }
  show();
}

// The layout page: the three spots side by side, each with what was chosen there
const TITLES = { power: "Power along one edge", u2: "Capacitors close to U2", vias: "The reset trace goes under" };
document.querySelector(".pcb-strip").append(...Object.entries(SPOTS).map(([key, { layer, say }]) => {
  const step = document.createElement("figure"), pic = document.createElement("div"), caption = document.createElement("figcaption");
  frameSpot(pic, key);
  pic.style.aspectRatio = "";
  caption.append(Object.assign(document.createElement("strong"), { textContent: TITLES[key] }), say, Object.assign(document.createElement("small"), { textContent: layer === "top" ? "Top copper" : "Bottom copper" }));
  step.append(pic, caption);
  return step;
}));

// ---------- exploded stack, in the same ASCII grid the rest of the site uses ----------
function ensureAscii() {
  if (ascii) return;
  ascii = document.createElement("canvas");
  ascii.className = "board__ascii";
  ascii.setAttribute("aria-hidden", "true");
  view.append(ascii);
  G = createGrid(ascii, ["line"], { gl: true, letters: true, fontSize: (w) => (w < 420 ? 4.2 : 5.1) });
  loadPic("top");
  loadPic("bottom");
}

function layout() {
  const W = G.W, H = G.H, t = pull / 100;
  const squash = 1 - 0.36 * t;
  const skew = 0.22 * t;
  const partLift = 3.6, liftX = 0.12, liftY = 0.22;
  const stackH = (size) => size * squash + partLift * t * size * liftY + 18;
  const stackW = (size) => size * (1 + skew) + partLift * t * size * liftX;
  let size = Math.min(W * 0.84, H * 0.8);
  while (size > 72 && (stackH(size) > H - 10 || stackW(size) > W - 10)) size -= 3;
  const originX = (W - stackW(size)) / 2;
  const originY = (H - stackH(size)) / 2 + partLift * t * size * liftY;
  return { W, H, t, size, squash, skew, originX, originY, liftX, liftY };
}

function place(u, v, lift, L = layout()) {
  const { size, squash, skew, originX, originY, t, liftX, liftY } = L;
  return [
    originX + u * size + v * size * skew + lift * t * size * liftX,
    originY + v * size * squash - lift * t * size * liftY,
  ];
}

function corners(lift, L) {
  return [place(0, 0, lift, L), place(1, 0, lift, L), place(1, 1, lift, L), place(0, 1, lift, L)];
}

function bound(pts) {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return [Math.min(...xs) - 4, Math.min(...ys) - 4, Math.max(...xs) + 4, Math.max(...ys) + 4];
}

function drawPoly(brush, pts, fill, stroke) {
  brush.beginPath();
  pts.forEach(([x, y], i) => (i ? brush.lineTo(x, y) : brush.moveTo(x, y)));
  brush.closePath();
  if (fill) { brush.fillStyle = fill; brush.fill(); }
  if (stroke) { brush.strokeStyle = stroke; brush.lineWidth = 1.4; brush.stroke(); }
}

function drawPic(image, lift, L) {
  if (!image.complete || !image.naturalWidth) return;
  const p00 = place(0, 0, lift, L), p10 = place(1, 0, lift, L), p01 = place(0, 1, lift, L);
  const brush = G.brush;
  brush.save();
  brush.transform((p10[0] - p00[0]) / SIZE, (p10[1] - p00[1]) / SIZE, (p01[0] - p00[0]) / SIZE, (p01[1] - p00[1]) / SIZE, p00[0], p00[1]);
  brush.drawImage(image, 0, 0, SIZE, SIZE);
  brush.restore();
  G.reached(...bound(corners(lift, L)));
}

function drawCore(L) {
  const brush = G.brush;
  const top = corners(1, L), low = corners(0.72, L);
  brush.save();
  drawPoly(brush, [low[3], low[2], top[2], top[3]], "#8a6232");
  drawPoly(brush, [low[1], low[2], top[2], top[1]], "#6e4c24");
  drawPoly(brush, top, "#c4a36a", "#6e4c24");
  brush.restore();
  G.reached(...bound([...top, ...low]));
}

function partQuad(p, L) {
  const [x, y, w, h] = p.at;
  const u0 = x / SIZE, v0 = y / SIZE, u1 = (x + w) / SIZE, v1 = (y + h) / SIZE;
  return [place(u0, v0, 3.6, L), place(u1, v0, 3.6, L), place(u1, v1, 3.6, L), place(u0, v1, 3.6, L)];
}

function drawParts(L) {
  const brush = G.brush;
  for (const p of PARTS) {
    const q = partQuad(p, L);
    const on = part === p.id;
    brush.save();
    drawPoly(brush, q, on ? "#f2cf5b" : "#2a2118", on ? "#fff8ce" : "#d8c39a");
    const cx = (q[0][0] + q[2][0]) / 2, cy = (q[0][1] + q[2][1]) / 2;
    brush.fillStyle = on ? "#1a1208" : "#f4e6c4";
    brush.font = `700 ${Math.max(8, L.size * 0.045)}px "JetBrains Mono", ui-monospace, monospace`;
    brush.textAlign = "center";
    brush.textBaseline = "middle";
    brush.fillText(p.id, cx, cy);
    brush.restore();
    G.reached(...bound(q));
  }
}

function drawAscii() {
  if (!pull) {
    box.classList.remove("is-exploded");
    if (ascii) ascii.hidden = true;
    img.hidden = false;
    return;
  }
  ensureAscii();
  box.classList.add("is-exploded");
  img.hidden = true;
  ascii.hidden = false;
  if (!G.W) G.resize(view.getBoundingClientRect());
  G.readPalette();
  G.resize(view.getBoundingClientRect());
  if (!G.W || !G.H) return;
  const L = layout();
  G.clear();
  const brush = G.brush;
  brush.save();
  brush.fillStyle = "#071422";
  brush.fillRect(0, 0, L.W, L.H);
  brush.restore();
  G.reached(0, 0, L.W, L.H);
  drawPic(pics.bottom, 0, L);
  drawCore(L);
  drawPic(pics.top, 2.2, L);
  drawParts(L);
  G.sample();
  G.render();
}

function setPull(value) {
  pull = Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
  const slide = box.querySelector(".board__explode input");
  const shown = box.querySelector(".board__explode output");
  if (slide && Number(slide.value) !== pull) slide.value = String(pull);
  if (shown) shown.textContent = pull + "%";
  box.dataset.pull = String(pull);
  box.querySelector(".board__parts").hidden = !pull;
  if (pull && spot) pick(null);
  show();
}

function hitPart(clientX, clientY) {
  const rect = (pull ? ascii : view).getBoundingClientRect();
  const x = clientX - rect.left, y = clientY - rect.top;
  if (!pull) {
    const u = (x / rect.width) * SIZE, v = (y / rect.height) * SIZE;
    if (layer !== "top") return null;
    for (let i = PARTS.length - 1; i >= 0; i--) {
      const [px, py, w, h] = PARTS[i].at;
      if (u >= px && v >= py && u <= px + w && v <= py + h) return PARTS[i].id;
    }
    return null;
  }
  if (!G?.W) return null;
  const L = layout();
  // Inverse of the parts-layer parallelogram, then test each box
  const p00 = place(0, 0, 3.6, L), p10 = place(1, 0, 3.6, L), p01 = place(0, 1, 3.6, L);
  const ax = p10[0] - p00[0], ay = p10[1] - p00[1], bx = p01[0] - p00[0], by = p01[1] - p00[1];
  const det = ax * by - ay * bx;
  if (!det) return null;
  const dx = x - p00[0], dy = y - p00[1];
  const u = (dx * by - dy * bx) / det, v = (ax * dy - ay * dx) / det;
  const ix = u * SIZE, iy = v * SIZE;
  for (let i = PARTS.length - 1; i >= 0; i--) {
    const [px, py, w, h] = PARTS[i].at;
    if (ix >= px && iy >= py && ix <= px + w && iy <= py + h) return PARTS[i].id;
  }
  return null;
}

function buildChrome() {
  const explode = document.createElement("label");
  explode.className = "board__explode";
  explode.innerHTML = `Pull apart <output>0%</output><input type="range" min="0" max="100" value="0" step="1" aria-label="Pull the board apart, from a flat board to an exploded stack">`;
  const parts = document.createElement("ol");
  parts.className = "board__parts";
  parts.setAttribute("aria-label", "Parts on the board");
  parts.hidden = true;
  for (const p of PARTS) {
    const li = document.createElement("li"), b = document.createElement("button");
    b.type = "button";
    b.dataset.chip = p.id;
    b.setAttribute("aria-pressed", "false");
    b.textContent = p.id;
    li.append(b);
    parts.append(li);
  }
  const side = box.querySelector(".board__side");
  const hint = document.createElement("p");
  hint.className = "board__hint";
  hint.textContent = "Drag the slider to pull the copper, the board core and the parts apart.";
  side.prepend(explode, hint);
  side.insertBefore(parts, box.querySelector(".board__zoom"));
  explode.querySelector("input").addEventListener("input", (e) => setPull(e.target.value));
}

buildChrome();

box.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (b) {
    if (b.dataset.layer) setLayer(b.dataset.layer);
    if (b.dataset.spot) {
      if (pull) setPull(0);
      pick(b.getAttribute("aria-pressed") === "true" ? null : b.dataset.spot);
    }
    if (b.dataset.chip) choosePart(b.dataset.chip);
    return;
  }
  if (!e.target.closest(".board__view")) return;
  const id = hitPart(e.clientX, e.clientY);
  if (id) {
    e.preventDefault();
    choosePart(id);
  }
});

box.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") {
    const b = e.target.closest("[data-chip]");
    if (b) { e.preventDefault(); choosePart(b.dataset.chip); }
    return;
  }
  if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) return;
  if (e.target.closest("input, textarea, [role=tablist]")) return;
  if (!box.contains(e.target) && e.target !== box) return;
  e.preventDefault();
  const step = e.key === "ArrowLeft" || e.key === "ArrowDown" ? -5 : e.key === "Home" ? -pull : e.key === "End" ? 100 - pull : 5;
  setPull(pull + step);
});

view.addEventListener("pointerup", (e) => {
  if (e.pointerType === "mouse") return;
  const id = hitPart(e.clientX, e.clientY);
  if (id) choosePart(id);
});

const redrawSoon = () => {
  if (!pull) return;
  cancelAnimationFrame(drawing);
  drawing = requestAnimationFrame(() => {
    const top = pics.top, bot = pics.bottom;
    if ((top && !top.complete) || (bot && !bot.complete)) {
      Promise.all([top, bot].map((im) => im.decode?.().catch(() => {}) || Promise.resolve())).then(drawAscii);
      return;
    }
    drawAscii();
  });
};
addEventListener("resize", redrawSoon);
document.addEventListener("themechange", redrawSoon);
document.addEventListener("dex:page", redrawSoon);
if ("ResizeObserver" in window) new ResizeObserver(redrawSoon).observe(view);
for (const name of ["top", "bottom"]) loadPic(name).addEventListener("load", redrawSoon);

box.dataset.pull = "0";
pick("power");
box.hidden = false;
