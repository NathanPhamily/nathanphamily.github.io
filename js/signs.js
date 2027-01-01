// The signposts and the name boards: painted wood in small flat pixels. Each place has a picture and a paint of
// its own, on every sign that points to it and on the board with its name. They're dressed for the weather:
// snow along the top, leaves, petals, flowers at the foot of the post
import { airNow, airReady, onAir } from "./air.js";
import { town } from "./town.js";

export const PIX = 2;
const { min, max, round, abs, sqrt, ceil } = Math;
const rnd = (n) => { const s = Math.sin(n * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
const el = (tag, cls) => Object.assign(document.createElement(tag), { className: cls });
const ART = {
  // (the river, winding out of the woods)
  peaks: [["ssssssssssss", "sspppsssssss", "slllssssllls", "llgllsslllgl", "gkgglbbglgkg", "kkkkbbkkkkkk", "gggbbggggggg", "ggggbwbbgggg", "ggggggbbwbgg", "gggbbwbbbggg"], { s: "#8fcbea", p: "#e4f4fa", l: "#8cc763", g: "#5aa552", k: "#2f6b45", b: "#3f97c4", w: "#c9ecf6" }],
  lily: [["bbbbbbbbbbbb", "bbrrrbbbbbbb", "bbbbbbbppbbb", "rrbbbpwppwpb", "bbllllpyypbb", "blllllgppggb", "bgglbblgggkb", "bbkggggggkbb", "bbbbkkkkbbrr", "bbrrrbbbbbbb"], { b: "#3d8fb8", r: "#8fd4e8", l: "#a5d977", g: "#6fb757", k: "#3f7f4b", p: "#f79dba", w: "#ffe3ec", y: "#ffd76a" }],
  // (the bell tower, out of the top of the clouds)
  cloud: [["ssssssssssss", "ssssstsssppp", "sssstttsssss", "ppssbbdsssss", "ssssbkdswwss", "swwsbbdwwwws", "wwwwbbdwwwww", "wwwwwwwwwgww", "gwwwggwwwwww", "ggwwwwwwgggw"], { s: "#5fa9e0", p: "#a5d4f0", t: "#2f7d78", b: "#f3dfb4", d: "#c4a878", k: "#33424e", w: "#ffffff", g: "#c3dcef" }],
  // (the observatory with its dome open)
  star: [["nnnnnnnnsnnn", "nsnnnnnnnnns", "nnnndddnnnnn", "nnndddykkhnn", "snndddykknnn", "nnnwwwwwqnnn", "nnnwywywqnsn", "nnwwywywqqnn", "ggwwwwwwqqgg", "gggggggggggg"], { n: "#25336b", s: "#fff3b8", h: "#fff3b8", d: "#cdbfae", k: "#7c7794", y: "#ffd34f", w: "#e6cfa4", q: "#a08c8c", g: "#2f6157" }],
  map: [["kkkk....kkkk", "kggkkkkkkggk", "kgglbbblgrgk", "kwglbbblgwgk", "kgwlbbblgwgk", "kgglwbwlwggk", "kgglbwblgggk", "kgglbbblgggk", "kkkkbbbkkkkk", "...kkkkk...."], { k: "#24485a", g: "#7cc06a", l: "#cfe8a6", b: "#58b4dc", w: "#fff6df", r: "#e2503f" }],
  clock: [["....kkkk....", ".....kk.....", "...kkkkkk.k.", "..kwwwwwwkk.", ".kwwwrwwwwk.", ".kwwwrwwwwk.", ".kwwwrrrwwk.", ".kwwwwwwwwk.", "..kwwwwwwk..", "...kkkkkk..."], { k: "#4c7f9c", w: "#fff6df", r: "#e2503f" }],
  ball: [["............", "...kkkkkk...", ".kkhhhhhhkk.", "kwbbbbbbbbwk", "kwbwwwwwwbwk", "kwbbbbbbbbwk", ".kkddddddkk.", "...kkkkkk...", "............", "............"], { k: "#4a2412", b: "#b4602a", h: "#d98546", d: "#8a4318", w: "#fff6df" }],
  chip: [["...k..k..k..", ".kkkkkkkkkk.", ".kggggggggk.", "kkgnnnngygkk", ".kgnwnngggk.", "kkgnnnngygkk", ".kgnnnngggk.", ".kggggggggk.", ".kkkkkkkkkk.", "...k..k..k.."], { k: "#1f5a3c", g: "#5cb572", n: "#24323c", w: "#dcebf5", y: "#f2c23d" }],
  card: [["............", "kkkkkkkkkkkk", "kyyyyyyyyyyk", "kwwwwwwwwwwk", "kwbbbwddddwk", "kwnbnwwwwwwk", "kwbbbwdddwwk", "kwwwwwwwwwwk", "kkkkkkkkkkkk", "............"], { k: "#24485a", y: "#f2b632", w: "#fff6df", b: "#6cc3ea", n: "#1c3442", d: "#b39a6c" }],
  shiny: [["....y.......", "....y....p..", "...yyy..ppp.", ".yyyhyyy.p..", "yyyhhhyyy...", ".yyyhyyy..b.", "...yyy...bbb", "....y.....b.", "....y.......", "............"], { y: "#eda81c", h: "#fff0b0", p: "#ea6d9b", b: "#3f9ed6" }],
  "this-pond": [["nnnnwwwwnnnn", "nnwvvvvvvwnn", "nwvvyyvvvvwn", "nwoooyyooown", "nwgggoogggwn", "nwbbbbbbbbwn", "nnwbbllbbwnn", "rnnwwwwwwnnr", "rppprppprppr", "nrpprppprprn"], { n: "#2f7fa0", w: "#e6fbff", v: "#8a68a8", y: "#ffe9a8", o: "#f29a78", g: "#4f9a58", b: "#4db3c4", l: "#a9ecea", r: "#8a4860", p: "#f0b0a4" }],
  // (the dive: its seven places, and what's sunk in them)
  shallows: [["wwwwwwwwwwww", "llwlllwlllwl", "cccycccccycc", "ccyycccyyccc", "ccyccccycccb", "bbccccbbccbb", "bbbbbbbbbbbb", "gbbbbbbbbbgb", "ggbgbbbbbggb", "ssssssssssss"], { w: "#ffffff", l: "#d6fff2", c: "#8fe0d8", y: "#fff3b8", b: "#4fb3c4", g: "#3f9a68", s: "#e8cf96" }],
  fans: [["ccccyyyycccc", "ccyyooooyycc", "cyoyooooyoyc", "cyooyooyooyc", "yooooyyooooy", "cyooorroooyc", "ccyoorrooycc", "cccyyrryyccc", "pccccrrccccg", "psssssssssgg"], { c: "#58b7c8", y: "#ffd08a", o: "#f0864a", r: "#b8472f", p: "#b07be0", g: "#ffb648", s: "#e8cf96" }],
  kelp: [["ccgccccccgcc", "ccggckcccggc", "cggcckkccgcc", "ccgcckccggcc", "ccgggckccggc", "cggcckkccgcc", "ccgcckccggcc", "ccggckkccggc", "cccgcckccgcc", "ssssssssssss"], { c: "#3f94a4", g: "#8fd46c", k: "#256d5c", s: "#c9b27c" }],
  arch: [["bbbbbbbbbbbb", "bbbllllllbbb", "bblsssssssbb", "bblsskkssdbb", "bblskbbksdbb", "bblskbbksdbb", "bblsbbbbsdbb", "bblsbbbbsdbb", "bblsbbbbsdbb", "ggggggggggkk"], { b: "#2f6796", l: "#dbe8ee", s: "#a3bccb", d: "#6d8ba3", k: "#41607e", g: "#6fae8c" }],
  vents: [["nnnnnnonnnnn", "nnnnnoynnnnn", "nnnnnnoynnnn", "nonnnnyonnnn", "nyonnoynnnnn", "noynnkkknnon", "nkknnkrknnyn", "kkkknkrkknko", "kkrkkkrrkkkk", "kkrrkkrrkkrk"], { n: "#1c2c5c", o: "#f0864a", y: "#ffd45e", k: "#6b4560", r: "#e2503f" }],
  abyss: [["nnnnnnnnnnnn", "nnttnnnnnnnn", "nttttnnnpnnn", "ttwwttnpppnn", "nnttnnppwppn", "nnttnnnnpnnn", "nnttnntnpnnn", "ntnttntnpnpn", "dddddddddddd", "dddddddddddd"], { n: "#101c4a", t: "#4fe0c8", w: "#ffffff", p: "#e07ad6", d: "#2b2f6e" }],
  seabed: [["nnnnnnnnnnnn", "nnnkkkkkknnn", "nnkrrrrrrknn", "nkryrrrryrkn", "nkyyywwyyykn", "nkkkkwwkkkkn", "nkryrrrryrkn", "nkryrrrryrkn", "gkkkkkkkkkkg", "ssssssssssss"], { n: "#1d5a72", k: "#3a1c18", r: "#b5532f", y: "#ffd45e", w: "#fff6df", g: "#4fae7c", s: "#c9b27c" }],
  michillion: [["nnnyyyyyynnn", "nnykkkkkkynn", "nykwkwkwkkyn", "nykkkkkkkkyn", "byyyyyyyyyyb", "bbbwbwbwbbbb", "nnkkyyyykknn", "nrkkyyyykkrn", "nnkkyyyykknn", "ssssssssssss"], { n: "#1f3f6e", y: "#ffcf3f", k: "#3a2430", w: "#fff6df", b: "#3f7fe0", r: "#e2503f", s: "#8f7a5c" }],
  caleb: [["bbbbbbbbbbbb", "bbbbbbbbbbbb", "bbbkkkkkbbbb", "bbkwwkwwkbbb", "bkwwwkwwwkbb", "kyyyyyyyyyyk", "kyyyyyyyyyrk", "kkkkyyykkkkk", "bkgkkkkkgkbb", "sskksssskkss"], { b: "#4a86a8", k: "#2a2420", w: "#d8f2f8", y: "#ffc63a", r: "#e2503f", g: "#b8c4c8", s: "#d8bd86" }],
  thermistordaq: [["nnnnnnnnnnnn", "nlllllllllln", "nggyggggyggn", "ngyykkkkyygn", "ngggkwwkggyn", "ngyykwwkyygn", "ngggkkkkgggn", "nygggyggwwgn", "nygggyggwwgn", "nddddddddddn"], { n: "#2b2450", l: "#6fd08a", g: "#2f9a5c", y: "#ffd45e", k: "#1c2430", w: "#dfe8ee", d: "#1c6040" }],
  cave: [["nnnkkkkkknnn", "nnkssssssknn", "nksssssssskn", "nkkkkkkkkkkn", "nksccccccskn", "nkscwccwcskn", "nkscwccwcskn", "nksccccccskn", "nksccccccskn", "kkkkkkkkkkkk"], { n: "#141f52", k: "#34466e", s: "#8fa3c4", c: "#3fd0d8", w: "#ffffff" }],
  talk: [["............", ".kkkkkkkkkk.", "kwwwwwwwwwwk", "kwddwdddwdwk", "kwwwwwwwwwwk", "kwdddwddwwwk", "kwwwwwwwwwwk", ".kkkwwkkkkk.", "...kwk......", "...kk......."], { k: "#24485a", w: "#fff6df", d: "#c0703a" }],
  tube: [["....kkkk....", "....kbbk.kk.", "....kbbkkwwk", "....kbbk.kk.", "....kbbk....", "....kyyk....", "....kwwk....", "....kyyk....", "....kwwk....", "....kkkk...."], { k: "#24485a", b: "#58b4dc", y: "#ffcf3f", w: "#fff6df" }],
};
// (Austin's: Enchanted Rock, the UT Tower with its top lit orange, a white dome on a bare hill)
const TX = {
  peaks: [["ssssssssssss", "ssssssssssss", "ssssswwsssss", "sssswllwksss", "ssswllllkkss", "sswllllllkks", "gwlllkllllkg", "ggggggglgggg", "bbbggbbbgggg", "gbbbbbbbbbgg"], { s: "#8cc6e8", w: "#ffe3cc", l: "#e0a488", k: "#b57a6c", g: "#5b8f45", b: "#3d8fb8" }],
  cloud: [["ssssstssspps", "sssstttsssss", "ppsstoodssss", "ssssbkdsswws", "swwsbbdwwwww", "wwwsbbdwwwww", "wwwwbbdwwgww", "wwwwwwwwwwww", "gwwwggwwwwww", "ggwwwwwwgggw"], { s: "#5fa9e0", p: "#a5d4f0", t: "#f8971f", o: "#bf5700", b: "#f6eeda", d: "#cbbd9c", k: "#33424e", w: "#ffffff", g: "#d9d5c8" }],
  star: [["nnnnnnnnsnnn", "nsnnnnnnnnns", "nnnnwwwnnnnn", "nnnwwkkwnnnn", "snwwwkkwqnnn", "nnwwwwwwqnnn", "nnwwowwqqnsn", "nnwwowwqqnnn", "gggwwwwwgggg", "gggggggggggg"], { n: "#262238", s: "#fff3b8", k: "#4a4458", w: "#f6f2e8", q: "#b9b2a6", o: "#bf5700", g: "#6b4a38" }],
  // (and the spring under it: limestone, wild rice, the Tower sunk, white sand coming up, calcite)
  shallows: [["wwwwwwwwwwww", "lwllwlllwlll", "clcccclccccl", "cclccccclccc", "cccccccccccc", "ssscccccccss", "ddssscccsssd", "kksscccccsdk", "ddsssccssssd", "ssssssssssss"], { w: "#ffffff", l: "#d6fff0", c: "#6fd2d0", s: "#fbf0cf", d: "#c9bd97", k: "#7d8f80" }],
  fans: [["cccccccccccc", "crcccccccgcc", "rrrccccccggc", "crcrccccggcc", "ssssssccgccc", "dkksddcccccc", "sssssccrcccc", "ddddccrrrccc", "sksssssssssc", "ddddkkdddddd"], { c: "#4fbcc6", r: "#d0504a", g: "#7cc25c", s: "#fbecc4", d: "#cdb98e", k: "#77897f" }],
  kelp: [["ccgcccclcccc", "clggcccllgcc", "ccgglccclgcc", "cclggcccgglc", "cccglcclggcc", "cclggccgglcc", "ccggcclggccc", "cgglccgglccc", "clggccggcccc", "ssssssssssss"], { c: "#3aa0b0", g: "#5aa851", l: "#b9de6a", s: "#fbecc4" }],
  arch: [["bbbbbssbbbbb", "bbbbsssdbbbb", "bbbbskkdbbbb", "bbbssyydbbbb", "bbbssssddbbb", "bbbskskdbbbb", "bbbskskdbbbb", "bbbskskdbbbb", "brrrrrrrrrrb", "ssskskskskdd"], { b: "#2b7fa4", s: "#f6e9c6", d: "#b8a985", k: "#4c5f73", y: "#ffcf5a", r: "#b7643f" }],
  vents: [["bbbbbwbbbbbb", "bbwbbbbbwbbb", "bbbbwbwbbbbb", "bwbbwwbbbwbb", "bbbwbwwbwbbb", "bbbbwwwbbbbb", "bbbswwwwsbbb", "bbsssswsssbb", "ssssssssssss", "dddsdddddsdd"], { b: "#23688f", w: "#ffffff", s: "#fbecc4", d: "#bfa97c" }],
  abyss: [["ssssssssssss", "dskkdsskkdsd", "nsknnsdnnskn", "nsnnnsnnnnsn", "nnnnnnnnnnnn", "nnnoonnnannn", "nnnonnnaaann", "nsnoonnaawns", "ssdooskaawss", "dddddddddddd"], { n: "#1c1f42", s: "#eebd84", d: "#9a6a4e", k: "#c58a5c", o: "#ff9242", a: "#7ef0e6", w: "#ffffff" }],
}, art = (name) => (town().id === "tx" && TX[name]) || ART[name];
// (the paint, its shadowed top edge, and a lighter line along the bottom)
const PAINT = { lily: ["#14566a", "#0d3d4d", "#1f7286"], cloud: ["#22619f", "#174776", "#337fc4"], peaks: ["#2f6236", "#1f4526", "#437f47"], star: ["#222f68", "#161f4a", "#364790"] };
const TXPAINT = { lily: ["#bf5700", "#8a3f00", "#d96f14"], cloud: ["#333f48", "#222b32", "#4a5862"], peaks: ["#a34a00", "#733400", "#c05f12"], star: ["#2a2f3a", "#1a1e26", "#434a58"] };
const WOOD = { edge: "#2a1914", lit: "#d49a62", face: "#a56b43", shade: "#74462d", nail: "#ffd98a" }, POLE = ["#a56b43", "#7f5034", "#7f5034", "#55341f"];
const CHEVRON = { right: ["11...", ".11..", "..11.", "...11", "..11.", ".11..", "11..."], down: ["..111..", "..111..", "..111..", "1111111", ".11111.", "..111..", "...1..."] };
CHEVRON.left = CHEVRON.right.map((r) => [...r].reverse().join("")); CHEVRON.up = CHEVRON.down.slice().reverse();

function cells(w, h, pix = PIX) {
  const c = el("canvas", ""), dpr = min(2, ceil(devicePixelRatio || 1)), g = c.getContext("2d");
  c.width = w * pix * dpr; c.height = h * pix * dpr; c.style.width = w * pix + "px"; c.style.height = h * pix + "px"; g.scale(pix * dpr, pix * dpr);
  return [c, (x, y, bw, bh, ink) => { g.fillStyle = ink; g.fillRect(x, y, bw, bh); }];
}
const stamp = (box, [rows, inks], x, y) => rows.forEach((r, j) => [...r].forEach((k, i) => inks[k] && box(x + i, y + j, 1, 1, inks[k])));
// (as a background, for where a page can only be told what to paint)
export const painted = (name) => `url(${picture(name).toDataURL()})`;
// A small picture by itself, for a menu
export function picture(name) { const [c, box] = cells(12, 10); stamp(box, art(name), 0, 0); c.className = "pic"; c.setAttribute("aria-hidden", "true"); return c; }
// (and in a frame, for a name board)
export function framed(name, pix) { const [c, box] = cells(14, 12, pix); box(0, 0, 14, 12, WOOD.nail); stamp(box, art(name), 1, 1); c.className = "pic"; c.setAttribute("aria-hidden", "true"); return c; }
export function arrow(way) { const rows = CHEVRON[way], [c, box] = cells(rows[0].length, 8); for (const [d, ink] of [[1, WOOD.edge], [0, WOOD.nail]]) stamp(box, [rows, { 1: ink }], 0, d); c.className = "side__arrow"; return c; }

// A board, HEAD cells down its canvas to leave room for snow: `far(y)` cells along to the end of each row
export const HEAD = 3;
export function board(w, H, far, flip, icon, at) {
  const [c, box] = cells(w, H + HEAD + 1), air = airNow(), paint = (town().id === "tx" ? TXPAINT : PAINT)[icon], put = (x, y, ink) => box(flip ? w - 1 - x : x, y + HEAD, 1, 1, ink);
  const last = (y) => (y < 0 || y >= H ? -1 : far(y) - (y === 0 || y === H - 1 ? 1 : 0)), inside = (x, y) => x >= (y === 0 || y === H - 1 ? 1 : 0) && x <= last(y);
  let deep = new Int8Array(w * H); for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) deep[y * w + x] = inside(x, y) ? 9 : 0;
  const near = (x, y) => (x < 0 || y < 0 || x >= w || y >= H ? 0 : deep[y * w + x]);
  for (let k = 1; k < 4; k++) { const was = deep.slice(); for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) if (was[y * w + x] === 9 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => near(x + i, y + j) < k)) was[y * w + x] = k; deep = was; }
  for (let x = 1; x < last(H - 1); x++) put(x, H, "rgb(20 12 10 / 0.35)");
  for (let y = 0; y < H; y++) for (let x = 0; x <= last(y); x++) {
    const d = near(x, y); if (!d) continue;
    put(x, y, d === 1 ? WOOD.edge : d < 4 ? (near(x, y - 1) < d ? WOOD.lit : near(x, y + 1) < d ? WOOD.shade : WOOD.face) : near(x, y - 1) < 4 ? paint[1] : near(x, y + 1) < 4 ? paint[2] : paint[0]);
  }
  for (const y of [2, H - 3]) for (const x of [2, last(y) - 3]) put(x, y, WOOD.nail);
  const [px, py] = at; box(px - 1, py + HEAD - 1, 14, 12, WOOD.nail); stamp(box, art(icon), px, py + HEAD);
  // (what's come down on it)
  const top = last(0), over = (x, y, n, ink) => box(flip ? w - x - n : x, y + HEAD, n, 1, ink);
  if (air.lying) for (let x = 1; x <= top; x++) { const n = min(3, 1 + round((air.lying + 0.5) * (0.5 + 0.5 * Math.sin(x * 0.55 + w)))) - (x === 1 || x === top ? 1 : 0); for (let y = 0; y < n; y++) over(x, -y, 1, y === 0 ? "#cfdff0" : "#ffffff"); if (rnd(x * 7 + w) < 0.14 && x > 2 && x < top - 1) over(x, 1, 1, "#e6f0fa"); }
  else if (air.litter) for (const [k, ink] of (air.litter === "petals" ? ["#ffc1d6", "#f79dba", "#ffe3ec"] : ["#e2702b", "#f2b632", "#c4452e"]).entries()) { const x = 3 + round(((k * 0.36 + 0.12 + rnd(w + k) * 0.12) % 1) * (top - 8)); over(x, -1, 2, ink); if (k !== 1) over(x + 1, -2, 1, ink); }
  return c;
}

// The post in its tuft of grass (or, up over the clouds, of cloud), with the board's shadow across the top of it
export function post(foot) {
  const W = 31, H = 25, [c, box] = cells(W, H), mid = 15, air = airNow(), late = air.hour === "night" || air.hour === "evening";
  box(mid - 3, 0, 6, H - 2, WOOD.edge); POLE.forEach((ink, i) => box(mid - 2 + i, 0, 1, H - 2, ink)); box(mid - 2, 0, 4, 5, "rgb(30 16 12 / 0.55)"); box(mid - 1, 10, 1, 4, POLE[3]); box(mid, 16, 1, 3, POLE[0]);
  if (foot) {
    const puff = (x, y, r, ink) => { for (let j = -r; j <= r; j++) { const n = round(sqrt(r * r - j * j)); if (y + j < H) box(x - n, y + j, n * 2 + 1, 1, ink); } };
    for (const [ink, d] of [[foot[0], 0], [foot[1], -1], [foot[2], -2]]) for (const [x, y, r] of [[6, 24, 5], [14, 23, 6], [23, 24, 5]]) puff(x + (d ? -1 : 0), y - d - 1 + (d ? 0 : 1), r + (d === -2 ? -2 : d), ink);
  } else {
    const tuft = air.lying ? ["#8fa9c8", "#c5d7ea", "#ffffff"] : late && air.season === "fall" ? ["#2a2416", "#4d3f22", "#6e5a2c"] : late ? ["#14302a", "#22493a", "#386a4c"] : air.season === "fall" ? ["#4a3d20", "#7d6a2c", "#b0953f"] : ["#1d4a2c", "#3a7a3f", "#6fae4c"];
    for (const [i, ink] of tuft.entries()) for (let x = 2 + i * 2; x < W - 2 - i * 2; x++) { const n = round((1 - abs(x - mid) / 17) * (8 - i * 2) * (air.lying ? 0.95 : 0.55 + 0.6 * rnd(x * 3 + i * 40))); box(x, H - n, 1, n, ink); }
    const bloom = !air.lying && { spring: ["#ffc1d6", "#fff6e6"], summer: ["#ffd34f", "#fff6e6"], fall: ["#e2702b", "#c4452e"] }[air.season];
    if (bloom) for (const [k, x] of [5, 10, 21, 25].entries()) { const y = H - 5 - (x % 3); box(x, y, 2, 2, bloom[k % 2]); if (air.season !== "fall") box(x, y + 2, 1, 2, tuft[1]); }
  }
  c.className = "side__post"; return c;
}
// The same post on up behind the smaller board, with a cap on it
export function pole(H) {
  const [c, box] = cells(8, H), lie = airNow().lying;
  box(1, 2, 6, H - 2, WOOD.edge); POLE.forEach((ink, i) => box(2 + i, 2, 1, H - 2, ink)); box(0, 1, 8, 3, WOOD.edge); box(1, 0, 6, 1, WOOD.edge); box(1, 1, 6, 1, lie ? "#ffffff" : WOOD.lit); box(1, 2, 6, 1, lie ? "#cfdff0" : WOOD.face);
  c.className = "side__pole"; return c;
}
// Told when they'd look different
export function onDress(fn) { const now = () => { const a = airNow(); return [a.season, a.lying, a.litter, a.hour].join(); }; let was = now(); const look = () => { const is = now(); if (is !== was) { was = is; fn(); } }; onAir(look); airReady.then(look); }

// The name boards that are in the page already, and the pictures on the menu
for (const b of document.querySelectorAll("[data-place]")) b.prepend(framed(b.dataset.place));
for (const [s, name] of [["[href='projects.html']", "chip"], ["[data-turn='tours']", "map"], ["[data-turn='play']", "ball"], ["[data-bowl]", "ball"], ["[data-ride]", "map"], [".tour-open", "clock"], ["[data-card-open]", "card"], ["[data-shiny]", "shiny"]]) document.querySelector(".cmd__list " + s)?.prepend(picture(name));
