// The trainer card's badges: enamel pins in flat pixels, each with a picture of what it's for
const W = 20, FACE = "#fff6df", DEEP = "#17324a";
const { abs, hypot } = Math;
// (each pin's shape: whether the pixel dx, dy from the middle is in it)
const SHAPE = {
  octagon: (x, y) => abs(x) < 9 && abs(y) < 9 && abs(x) + abs(y) < 13.5,
  circle: (x, y) => hypot(x, y) < 9.2,
  hexagon: (x, y) => abs(y) < 9 && abs(x) + abs(y) * 0.5 < 10.2,
  shield: (x, y) => abs(x) < 8.6 && y > -9 && (y < 1 ? true : abs(x) < 8.6 - (y - 1) ** 2 * 0.115),
  flower: (x, y) => hypot(x, y) < 7.3 || [0, 1, 2, 3, 4, 5].some((i) => hypot(x - 6 * Math.cos(i * 1.047), y - 6 * Math.sin(i * 1.047)) < 3.6),
  square: (x, y) => abs(x) < 9 && abs(y) < 9 && abs(x) + abs(y) < 16,
  tag: (x, y) => abs(x) < 9 && abs(y) < 9 && x + y > -12.5 && x + y < 12.5,
};
const PIN = {
  python: ["octagon", "#3f83d6", ["..ffff....", ".fkffff...", ".ffffff...", "...ffff...", ".fffff....", "ffff......", "fff...fff.", "ffffffffff", ".ffffffff."], { f: "#ffd95a", k: DEEP }],
  java: ["circle", "#e0702c", ["..f..f....", ".f..f.....", "..f..f....", "..........", "ffffffff..", "ffffffffff", "fffffff..f", "fffffffff.", ".fffff...."], { f: FACE }],
  cpp: ["hexagon", "#d9558c", [".fff......", "ff.ff.....", "ff...g..g.", "ff..gggggg", "ff...g..g.", "ff.ff.....", ".fff......"], { f: FACE, g: "#ffe08a" }],
  arduino: ["square", "#17919a", ["kkkk.kkkk.", "tttttttttt", "sstttttwtt", "sstkkkkttt", "tttkkkkttt", "nntttttwtt", "tttttttttt", ".kkk.kkkk."], { k: DEEP, t: "#7fe0d8", s: "#f4f7f8", n: DEEP, w: "#ffe08a" }],
  stm32: ["shield", "#e0a51f", [".s.s..s.s.", "skkkkkkkks", ".kwkkkkkk.", "skkkkkkkks", ".kkffffkk.", "skkkkkkkks", ".kkfffkkk.", "skkkkkkkks", ".s.s..s.s."], { k: DEEP, s: FACE, w: "#ffe08a", f: "#8fb4cc" }],
  logic: ["flower", "#8672cc", ["fffff.....", ".fffff....", "ffffff....", ".ffffffff.", "ffffff....", ".fffff....", "fffff....."], { f: FACE }],
  altium: ["tag", "#3f9c50", ["ff.....gg.", "ff.....gg.", "..f...f...", "...fff....", "....f.....", "....f...ff", ".gg..ffff.", ".gg.....ff"], { f: "#ffe08a", g: FACE }],
  none: ["circle", null, ["..ffff..", ".ff..ff.", ".....ff.", "....ff..", "...ff...", "........", "...ff..."], { f: "#8fb4cc" }],
};
const num = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, k) => "rgb(" + num(a).map((v, i) => Math.round(v + (num(b)[i] - v) * k)).join(" ") + ")";

// One pin, `pix` pixels to each of its own
export function badge(name, pix = 3) {
  const c = document.createElement("canvas"), g = c.getContext("2d"), [shape, tint, rows, inks] = PIN[name] || PIN.none, mid = (W - 1) / 2;
  c.width = c.height = W * pix; c.className = "pin"; c.setAttribute("aria-hidden", "true"); g.scale(pix, pix);
  const inside = (x, y) => SHAPE[shape](x - mid, y - mid), dot = (x, y, ink) => { g.fillStyle = ink; g.fillRect(x, y, 1, 1); };
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    if (!inside(x, y)) continue;
    const rim = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
    if (!tint) { if (rim && (x + y * 2) % 5 < 3) dot(x, y, "#5b86a3"); continue; }
    const lit = !inside(x - 2, y) || !inside(x, y - 2), low = !inside(x + 2, y) || !inside(x, y + 2);
    dot(x, y, rim ? mix(tint, "#06131f", 0.72) : lit ? mix(tint, "#ffffff", 0.52) : low ? mix(tint, "#06131f", 0.34) : x + y < W - 4 ? mix(tint, "#ffffff", 0.12) : tint);
  }
  const w = Math.max(...rows.map((r) => r.length)), x0 = Math.round((W - w) / 2), y0 = Math.round((W - rows.length) / 2);
  // (a shadow under the picture, then the picture)
  if (tint) rows.forEach((r, j) => [...r].forEach((k, i) => inks[k] && dot(x0 + i, y0 + j + 1, mix(tint, "#06131f", 0.45))));
  rows.forEach((r, j) => [...r].forEach((k, i) => inks[k] && dot(x0 + i, y0 + j, inks[k])));
  return c;
}
