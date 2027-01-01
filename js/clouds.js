// The clouds over the pond and the valley when there's cloud over Ann Arbor: the same heaps as up in the
// sky (js/heights.js), painted once in two long strips and slid along by the wind behind the hills and trees
import { sheet, cloud } from "./heights.js";
import { mix, hs } from "./flora.js?v=1259";

const { abs, ceil, max, min, round, random } = Math;
const lum = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;

// From shade to light, against a sky of colour c. Dark rain cloud is darker than the sky it's in
function tones(c, air) {
  const wet = air.kind === "rain" || air.kind === "storm";
  if (lum(c) < 90) return [0.1, 0.2, 0.31, 0.44].map((k) => mix(c, wet ? [120, 132, 160] : [172, 186, 216], k * (wet ? 0.8 : 1)));
  const top = wet ? mix(c, [255, 255, 255], 0.16) : mix(c, [255, 255, 255], 0.86), low = mix(c.map((v) => v * (wet ? 0.6 : 0.86)), [120, 136, 164], 0.16);
  return [0, 0.36, 0.72, 1].map((k) => mix(low, top, k));
}

export function createClouds() {
  const box = Object.assign(document.createElement("div"), { className: "clouds" }); box.setAttribute("aria-hidden", "true");
  let runs = [], on = false, key = "", url = "";
  // S: { W, H, cols, rows, cell: [cw, ch], open(x, y): whether that cell's sky, sky: its colour, top, foot: where they
  // keep to, down the view, few: whether there are a couple even on a clear day }. id: changes when any of that does
  function set(air, S, id) {
    const k = [id, air.kind, air.cover, air.push, S.W, S.H].join(); if (k === key) return; key = k;
    for (const a of runs) a.cancel(); runs = [];
    if ((air.cover < 0.5 && !S.few) || air.kind === "fog") { box.replaceChildren(); return; }
    const [cw, ch] = S.cell, R = max(0.7, min(1.7, S.W / S.H)), pal = tones(S.sky, air), ink = mix(S.sky, [20, 30, 60], 0.5), back = air.push > 0, made = [];
    for (const [i, [v0, v1, wide, many, secs, pale]] of [[S.top, S.top + (S.foot - S.top) * 0.62, 0.1, 6, 150, 0.45], [S.top + (S.foot - S.top) * 0.12, S.foot, 0.15, 4, 95, 0]].entries()) {
      const cols = ceil((S.W * 1.4) / cw), rows = 2 * ceil(((v1 - v0) * S.H) / ch), view = ceil(S.W / cw) + 1, Z = sheet(cols, rows, cw, ch, 1), n = max(2, round(many * max(air.cover, 0.3) * min(1, R / 1.3))), tint = pal.map((c) => mix(c, S.sky, pale));
      // (each as wide as its share, and no taller than there's room for)
      for (let q = 0; q < n; q++) { const k = 0.7 + 0.55 * hs(q, i + 81), rx = wide * k * S.H * R / cw * 0.62, ry = min(rows * 0.5, rx / Z.asp * 0.62); cloud(Z, ((q + 0.5 * hs(q, i + 82)) / n) * cols, rows * (0.84 - 0.3 * hs(q, i + 83)), rx, ry, q + 210 + i * 30, tint, ink, 0.25); }
      const c = Z.paint(view); c.style.top = round(v0 * S.H) + "px"; made.push(c);
      const way = ["translate3d(0,0,0)", `translate3d(${-cols * cw}px,0,0)`], a = c.animate({ transform: back ? way.reverse() : way }, { duration: secs * 1000 * (1 - abs(air.push) * 0.6), iterations: Infinity }); a.currentTime = random() * secs * 300; if (!on) a.pause(); runs.push(a);
    }
    box.replaceChildren(...made);
    // (cut to where there's open sky, so they go behind whatever stands up into it)
    const small = document.createElement("canvas"), g = small.getContext("2d"), im = new ImageData(S.cols, S.rows); small.width = S.cols; small.height = S.rows;
    for (let y = 0; y < S.rows; y++) for (let x = 0; x < S.cols; x++) if (S.open(x, y)) im.data[(y * S.cols + x) * 4 + 3] = 255; g.putImageData(im, 0, 0);
    const m = document.createElement("canvas"), h = m.getContext("2d"); m.width = S.W; m.height = S.H; h.imageSmoothingEnabled = false; h.drawImage(small, 0, 0, S.cols * S.grid[0], S.rows * S.grid[1]);
    m.toBlob((b) => { if (key !== k || !b) return; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(b); box.style.maskImage = `url(${url})`; box.classList.add("on"); });
  }
  return { box, set, get up() { return runs.length > 0; }, run(want) { if (want === on) return; on = want; for (const a of runs) want ? a.play() : a.pause(); } };
}
