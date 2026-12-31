// The chest on the seabed: painted in the same cells as the reef round it. Pointed at, it rattles and light
// gets out from under the lid; clicked, the lid goes back and there's a paper in among the gold
const W = 20, H = 25, TOP = 9; // (the shut chest is the bottom 16 rows; the lid goes up into the rest)
const C = { o: "#2c0f1c", d: "#6d2624", r: "#99402b", R: "#c4643a", h: "#e08a4e", y: "#a8642a", g: "#e9ab40", G: "#ffe08a", w: "#fff8dc", k: "#1b0a14", p: "#fff6da", l: "#7d93a6" };

// step: 0 shut, 1 ajar, 2 half way, 3 open. shift: how far it's rattled across
function paint(g, step, shift = 0) {
  g.clearRect(0, 0, W + 2, H);
  const put = (x, y, c, w = 1, h = 1) => { g.fillStyle = C[c]; g.fillRect(x + 1 + shift, y, w, h); };
  const strap = (y, h, c = "g") => { for (const x of [3, 15]) { put(x, y, c, 2, h); put(x, y, "G", 1, h); } };
  // the box itself
  const body = () => {
    put(0, TOP + 7, "o", W, 9); put(1, TOP + 7, "R", W - 2, 1); put(1, TOP + 8, "r", W - 2, 6); put(1, TOP + 11, "d", W - 2, 1); put(1, TOP + 14, "d", W - 2, 1);
    strap(TOP + 7, 8); for (const x of [1, W - 2]) { put(x, TOP + 7, "g", 1, 2); put(x, TOP + 13, "g", 1, 2); }
  };
  const lock = (y) => { put(8, y, "o", 4, 5); put(8, y, "g", 4, 4); put(8, y, "G", 4, 1); put(9, y + 1, "k", 2, 1); put(9, y + 2, "k", 1, 1); };
  if (step < 2) {
    // (lifted a cell, with the light showing under it)
    const y = TOP - step; body();
    if (step) { put(1, TOP + 6, "w", W - 2, 1); put(0, TOP + 6, "G"); put(W - 1, TOP + 6, "G"); }
    put(3, y, "o", 14); put(1, y + 1, "o", 18); put(0, y + 2, "o", W, 5 - step + step);
    put(3, y + 1, "h", 14); put(2, y + 2, "R", 16); put(1, y + 3, "r", 18, 2); put(1, y + 5, "d", 18);
    strap(y + 1, 5); put(0, y + 6 - step, "g", W); put(0, y + 6 - step, "G", 9);
    lock(TOP + 5 - step);
    return;
  }
  // (the lid from the inside, tipped back)
  const up = step === 2 ? 5 : 8, y = TOP + 6 - up;
  put(3, y, "o", 14); put(1, y + 1, "o", 18); put(0, y + 2, "o", W, up - 1); put(3, y + 1, "g", 14); put(1, y + 2, "g", 18); put(2, y + 2, "k", 16, up - 2); put(3, y + 3, "d", 14, up - 3); for (const x of [3, 15]) put(x, y + 2, "y", 2, up - 2);
  put(1, y + 3, "g", 1, up - 3); put(18, y + 3, "g", 1, up - 3);
  // the gold, and the paper sticking up out of it
  put(1, TOP + 5, "g", 18, 2); put(2, TOP + 4, "g", 5); put(13, TOP + 4, "g", 5); for (const [x, v] of [[2, 5], [5, 4], [13, 5], [16, 4], [4, 6], [17, 6]]) put(x, TOP + v, "w"); for (const [x, v] of [[3, 5], [6, 5], [14, 4], [15, 5], [17, 5]]) put(x, TOP + v, "G");
  const tall = step === 2 ? 3 : 9; put(6, TOP + 7 - tall, "o", 8, tall); put(7, TOP + 7 - tall, "p", 6, tall); if (step === 3) { put(8, TOP, "r", 3); for (const v of [2, 4]) put(8, TOP + v, "l", 4); }
  body(); lock(TOP + 8);
}

export function createChest(button, calm) {
  const art = document.createElement("canvas"), g = art.getContext("2d"); art.width = W + 2; art.height = H; art.setAttribute("aria-hidden", "true"); button.prepend(art);
  let step = 0, timer = 0, open = false, near = false;
  const play = (frames) => { clearTimeout(timer); if (calm()) frames = frames.slice(-1); const next = () => { const f = frames.shift(); if (!f) return; [step] = f; paint(g, ...f); timer = setTimeout(next, 75); }; next(); };
  const point = (on) => { if (near === on) return; near = on; if (!open) play(on ? [[1, 1], [0, -1], [1, 1], [0, -1], [1, 0]] : [[0, 0]]); };
  const look = () => point(button.matches(":hover, :focus-visible"));
  for (const e of ["pointerenter", "pointerleave", "focus", "blur"]) button.addEventListener(e, look);
  paint(g, 0);
  return {
    set(on) { open = on; near = button.matches(":hover, :focus-visible"); play(on ? [[1, 0], [2, 0], [3, 0]] : near ? [[2, 0], [0, 0], [1, 0]] : [[2, 0], [1, 0], [0, 0]]); },
    // cw, ch: the reef's cells
    size(cw, ch) { const w = (W + 2) * cw + "px"; if (art.style.width !== w) { art.style.width = w; art.style.height = H * ch / 2 + "px"; button.style.width = w; button.style.height = 16 * ch / 2 + "px"; } },
  };
}
