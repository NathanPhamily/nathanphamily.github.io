// WOOPER crossed with six others, for the cave behind the sunken door (js/cave.js). The sprites are from
// Pokémon Infinite Fusion, each by its own artist (named on its card), enlarged three to one for the grid. They're
// puppets like the rest of the cast: gills that sway, a tail, and whatever else each of them has
import { sprite, part } from "./cast.js";

const { sin } = Math;
const W = { arcper: [372, 228], goleper: [228, 198], gooper: [330, 276], krookoper: [276, 210], roper: [426, 300], wailper: [258, 198] };
// st: t (ticks), walk (its step), happy (0 to 1), work (how hard it's going at a move)
const gills = (st, k = 1) => { const h = st.happy || 0, q = sin(st.t * 0.09) * 0.06 * k + sin(st.t * 1.4) * 0.2 * h + (st.walk != null ? sin(st.walk - 0.8) * 0.1 : 0), up = (st.work || 0) * 0.22 * k; return { gillL: { r: q + up }, gillR: { r: -q - up } }; };
const wag = (st, k = 1) => sin(st.t * 0.07 + 1) * 0.07 * k + sin(st.t * 1.1) * 0.2 * (st.happy || 0) + (st.walk != null ? sin(st.walk) * 0.12 : 0);
const lean = (st, y, k = 5) => ({ y, amt: sin(st.t * 0.05) * k * 0.6 + (st.walk != null ? sin(st.walk) * k * 0.7 : 0) + (st.lean || 0) * k * 2 });
const fuse = (id, more) => sprite(id + ".png", [0, 0, ...W[id]], { dir: "fusion", pad: 60, ...more });

const ARCPER = fuse("arcper", {
  eyes: [[137, 83, 9], [197, 71, 9]],
  parts: [
    part("tail", "back", [238, 184], [[234, 196], [232, 170], [240, 148], [250, 128], [288, 128], [288, 178], [258, 196]]),
    part("gillL", "front", [112, 108], [[72, 74], [106, 74], [113, 98], [115, 134], [72, 134]]),
    part("gillR", "front", [236, 84], [[242, 38], [298, 38], [298, 118], [264, 118], [246, 96], [234, 94], [234, 74], [242, 66]]),
    part("halo", "front", [168, 18], [[134, 0], [202, 0], [202, 32], [134, 32]]),
  ],
  pose: (st) => ({ ...gills(st), tail: { r: wag(st) }, halo: { dy: sin(st.t * 0.12) * 2.5 - (st.work || 0) * 16, r: sin(st.t * 0.07) * 0.05 } }),
});
const ROPER = fuse("roper", {
  eyes: [[182, 130, 14], [232, 130, 14]],
  parts: [
    part("a", "back", [112, 132], [[0, 64], [100, 64], [118, 112], [118, 138], [98, 138], [0, 102]]),
    part("b", "back", [108, 168], [[0, 146], [106, 146], [112, 168], [84, 224], [0, 224]]),
    part("c", "back", [304, 96], [[290, 40], [340, 0], [376, 0], [376, 66], [334, 88], [318, 106], [292, 94]]),
    part("d", "back", [334, 116], [[336, 90], [426, 90], [426, 160], [340, 160]]),
    part("gillL", "front", [148, 160], [[114, 136], [140, 136], [148, 158], [148, 190], [140, 196], [112, 180]], { patch: [[[120, 140], [146, 140], [150, 190], [124, 186]], [104, 176]] }),
    part("gillR", "front", [274, 140], [[288, 98], [326, 98], [326, 172], [300, 172], [286, 152], [272, 150], [272, 130], [284, 126]], { patch: [[[280, 128], [320, 110], [318, 166], [290, 158]], [334, 180]] }),
  ],
  pose(st) {
    // (its lightning jumps about, a frame at a time)
    const n = Math.floor(st.t / 2), z = (i) => { const v = sin((n + i * 7) * 91.7) * 43758.5; return v - Math.floor(v); }, w = st.work || 0, P = { ...gills(st, 0.6) };
    "abcd".split("").forEach((k, i) => { const s = 0.94 + z(i) * 0.1 + w * 0.22; P[k] = { r: (z(i + 9) - 0.5) * (0.08 + w * 0.16), sx: s, sy: s }; });
    return P;
  },
});
const KROOKOPER = fuse("krookoper", {
  parts: [
    part("tail", "back", [190, 168], [[186, 150], [208, 142], [230, 122], [264, 122], [264, 168], [214, 192], [186, 190]]),
    part("gillL", "front", [67, 56], [[0, 6], [67, 6], [67, 96], [0, 96]]),
    part("gillR", "front", [208, 56], [[210, 6], [276, 6], [276, 96], [218, 78], [206, 68], [206, 48]]),
  ],
  pose: (st) => ({ ...gills(st), tail: { r: wag(st, 1.2) }, bend: lean(st, 186) }),
});
const WAILPER = fuse("wailper", {
  eyes: [[80, 56, 5], [134, 50, 5]],
  parts: [
    part("gillL", "front", [52, 84], [[0, 44], [48, 44], [53, 62], [54, 104], [40, 116], [0, 116]]),
    part("gillR", "front", [182, 50], [[192, 2], [258, 2], [258, 86], [204, 86], [196, 66], [180, 64], [180, 42], [194, 36]]),
  ],
  pose: (st) => ({ ...gills(st), bend: lean(st, 180, 4) }),
});
const GOLEPER = fuse("goleper", {
  parts: [
    part("tail", "back", [150, 164], [[147, 154], [160, 148], [168, 112], [182, 98], [216, 98], [216, 150], [162, 176], [147, 176]]),
    part("gillL", "front", [42, 72], [[0, 42], [28, 42], [38, 62], [43, 84], [43, 106], [0, 106]]),
    part("gillR", "front", [166, 52], [[176, 6], [228, 6], [228, 88], [190, 88], [172, 68], [162, 64], [163, 40], [174, 36]]),
  ],
  pose: (st) => ({ ...gills(st), tail: { r: wag(st) }, bend: lean(st, 176, 4) }),
});
const GOOPER = fuse("gooper", {
  eyes: [[98, 111, 5], [159, 111, 5]],
  parts: [
    part("tail", "back", [186, 226], [[182, 246], [184, 204], [206, 196], [204, 150], [256, 150], [256, 246]]),
    part("gillL", "front", [71, 114], [[0, 70], [68, 70], [71, 100], [71, 158], [0, 158]]),
  ],
  pose: (st) => ({ ...gills(st), tail: { r: wag(st, 0.8) }, bend: lean(st, 240) }),
});

// Its page on FusionDex has the rest: no, high (cm), heavy (kg), types and whose sprite it is are from there.
// with, ink: the other one it's made of, and the colour of its light; tall: how much of the view it takes up
export const FUSIONS = [
  { id: "arcper", name: "ARCPER", def: ARCPER, no: 315, with: "ARCEUS", ink: "#ffdf6b", types: "Normal Ground", high: 180, heavy: 164.2, by: "strix.png", tall: 0.25, lv: 60, move: "JUDGMENT", line: "Give it a muddy spot and it makes a pond there." },
  { id: "roper", name: "ROPER", def: ROPER, no: 358, with: "ROTOM", ink: "#ff9a4d", types: "Electric Ground", high: 30, heavy: 4.4, by: "dorklandontiveros", tall: 0.25, lv: 38, move: "DISCHARGE", line: "The energy it gives off cleans the water around it." },
  { id: "krookoper", name: "KROOKOPER", def: KROOKOPER, no: 361, with: "KROOKODILE", ink: "#ff7468", types: "Ground Water", high: 90, heavy: 52.4, by: "novameow_colon3", tall: 0.19, lv: 42, move: "SAND TOMB", line: "It drinks the water out of sand, then coughs the sand back up." },
  { id: "wailper", name: "WAILPER", def: WAILPER, no: 387, with: "WAILMER", ink: "#6fb6ff", types: "Water Ground", high: 120, heavy: 69.2, by: "a.h.h.", tall: 0.21, lv: 36, move: "WATER SPOUT", line: "It drinks and spouts so much that it starts a current." },
  { id: "goleper", name: "GOLEPER", def: GOLEPER, no: 416, with: "GOLETT", ink: "#63d8c8", types: "Ground Water", high: 70, heavy: 50.2, by: "thatguy4115", tall: 0.18, lv: 34, move: "MEGA PUNCH", line: "It hatches in caves with old drawings on the walls." },
  { id: "gooper", name: "GOOPER", def: GOOPER, no: 446, with: "GOODRA", ink: "#c99bff", types: "Dragon Ground", high: 120, heavy: 79.5, by: "luxio.", tall: 0.25, lv: 50, move: "MUDDY WATER", line: "It feels its way around with the goo on its gills." },
];
export const pageOf = (f) => `https://www.fusiondex.org/${f.no}.194/`;
