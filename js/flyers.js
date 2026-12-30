// The twelve who fly in from elsewhere (art in assets/sky, all facing left), as puppets like the rest of the
// cast. Those painted standing with their wings shut fly on wings of drawn feathers, and stand as painted when
// they land. st.fold: how far shut its wings are, 1 when it's down
import { sprite, part, stroke } from "./cast.js";
import { turner } from "./shiny.js";

const { sin, PI } = Math;
const cl = (t) => (t < 0 ? 0 : t > 1 ? 1 : t);
// How high the wings are (1 up, -1 down), and the same a moment behind for whatever trails after them
const beat = (st, late = 0) => { const a = st.amp ?? 1, ph = st.ph ?? 0; return stroke(ph - late) * a + (1 - a) * (0.2 + 0.08 * sin((st.t ?? 0) * 0.07)); };

// One wing, from its shoulder out along +x: an arm, a hand that lags behind it, and three rows of feathers.
// c: the long feathers, the middle ones, the short ones; sharp: how pointed; n: how many long ones
function feathers(g, st, { len, c, line = "#1d1b26", sharp = 0.5, n = 6, tip }) {
  const f = beat(st), late = beat(st, 0.8), arm = len * 0.36, thick = len * 0.012 + 1;
  const plume = (x, y, q, L, W, fill, end) => {
    g.save(); g.translate(x, y); g.rotate(q); g.beginPath(); g.moveTo(-W * 0.2, -W * 0.45);
    g.bezierCurveTo(L * 0.4, -W * 0.72, L * (0.62 + 0.24 * sharp), -W * 0.5, L, W * 0.12); g.bezierCurveTo(L * (0.86 - 0.3 * sharp), W * 0.62, L * 0.4, W * 0.66, -W * 0.2, W * 0.5); g.closePath();
    g.fillStyle = fill; g.fill(); if (end) { g.save(); g.clip(); g.fillStyle = end; g.fillRect(L * 0.7, -W * 2, L, W * 4); g.restore(); }
    g.lineWidth = thick; g.strokeStyle = line; g.stroke(); g.restore();
  };
  g.save(); g.rotate(-0.12 - f * 0.82); g.scale(1, 0.86 + 0.14 * f * f);
  const bend = 0.16 + (late - f) * 0.5 - 0.12 * f;
  for (let i = 0; i < 5; i++) plume(arm * (0.02 + i * 0.22), len * 0.02, 1.12 - i * 0.13, len * (0.42 + i * 0.03), len * 0.13, c[1]);
  g.save(); g.translate(arm, 0); g.rotate(bend);
  for (let i = 0; i < n; i++) { const k = i / (n - 1); plume(0, 0, 0.98 - k * 0.98, len * (0.46 + 0.2 * k), len * 0.12, c[0], tip); }
  for (let i = 0; i < 4; i++) plume(0, 0, 0.86 - i * 0.27, len * (0.27 + i * 0.035), len * 0.105, c[1]);
  g.restore();
  for (let i = 0; i < 5; i++) plume(arm * (0.04 + i * 0.22), -len * 0.008, 0.98 - i * 0.18, len * 0.2, len * 0.11, c[2]);
  plume(-len * 0.03, -len * 0.012, 0.03, arm * 1.34, len * 0.105, c[2]);
  g.restore();
}

// crop, pivots and shapes are in the picture's own pixels. lean: how far it tips forward to fly.
// wings: { near, far: where each shoulder is, dim: the far one's colours, ...how they're feathered }
function flyer(name, crop, { wings, lean = 0, shut = [], ...rig }) {
  const [x0, y0] = crop, move = rig.move || (() => ({}));
  const def = sprite(name + ".png?v=2", crop, { dir: "sky", art: true, sweep: true, pad: 46, ...rig, pose(st) { const P = move(st, st.fold ?? 0); if ((st.fold ?? 0) < 0.6) for (const n of shut) P[n] = { hide: 1 }; return P; } });
  // (a shiny one's feathers are in its own colours too)
  const own = (c) => c.map((v) => `rgb(${turner(name)(...[1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16))).map(Math.round).join(" ")})`);
  let bright = null; const plumes = () => (!def.shiny ? wings : (bright ||= { ...wings, c: own(wings.c), dim: own(wings.dim) }));
  const body = def.draw, one = (g, st, [x, y], way, look, open) => { g.save(); g.translate(x - x0, y - y0); g.scale(way * open, open); feathers(g, st, look); g.restore(); };
  def.draw = (g, st) => {
    const fold = st.fold ?? 0, open = 1 - cl(fold / 0.6), up = beat(st);
    g.save();
    const tip = (lean + 0.03 * up) * (1 - fold); if (tip) { g.translate(def.w / 2, def.h / 2); g.rotate(-tip); g.translate(-def.w / 2, -def.h / 2); }
    const W = wings && open > 0.05 && plumes(); if (W) one(g, st, W.far, -1, { ...W, c: W.dim, len: W.len * 0.92 }, open);
    body(g, st);
    if (W) one(g, st, W.near, 1, W, open);
    g.restore();
  };
  return def;
}

/* ---------- Above the pond ---------- */
export const TOGEKISS = flyer("togekiss", [21, 59, 194, 155], {
  eyes: [[59, 93, 3]],
  parts: [
    part("far", "back", [55, 99], [[20, 76], [42, 78], [57, 86], [52, 93], [49, 102], [53, 113], [42, 109], [32, 98], [24, 90]]),
    part("tail", "back", [124, 125], [[121, 119], [150, 116], [150, 124], [140, 137], [127, 139], [122, 130]]),
    part("near", "front", [94, 104], [[84, 98], [98, 89], [118, 83], [140, 78], [180, 77], [195, 82], [195, 90], [166, 96], [163, 107], [150, 117], [128, 121], [108, 122], [94, 114]], { patch: [[[88, 96], [104, 90], [118, 98], [126, 110], [128, 122], [108, 124], [92, 116]], [92, 118]] }),
    part("tip", "front", [146, 98], [[128, 82], [140, 77], [180, 77], [195, 82], [195, 90], [166, 96], [163, 107], [150, 117], [130, 118]], { parent: "near", cut: [[144, 70], [198, 70], [198, 122], [144, 122]] }),
  ],
  move(st) { const f = beat(st), l = beat(st, 0.9); return { near: { r: -f * 0.32, sy: 1 - 0.08 * Math.abs(f) }, tip: { r: -(l - f) * 0.4 - f * 0.12 }, far: { r: f * 0.42 }, tail: { r: 0.12 * sin((st.t ?? 0) * 0.13) } }; },
});
export const TAILLOW = flyer("taillow", [21, 40, 194, 174], {
  eyes: [[72, 72, 7]], lean: 0.2, shut: ["wing"], pad: 90,
  wings: { near: [96, 104], far: [46, 96], len: 96, sharp: 0.95, n: 6, c: ["#2b2f52", "#3d446e", "#566090"], dim: ["#23264a", "#2f3560", "#434b78"] },
  parts: [
    part("tail", "back", [130, 118], [[118, 100], [160, 66], [195, 72], [195, 80], [164, 110], [141, 140], [132, 118]]),
    part("feet", "back", [90, 152], [[54, 150], [118, 153], [118, 176], [54, 176]]),
    part("wing", "front", [90, 92], [[76, 96], [80, 87], [92, 84], [106, 88], [120, 102], [134, 120], [141, 140], [146, 148], [175, 151], [195, 158], [190, 166], [150, 165], [118, 157], [100, 148], [84, 128], [76, 112]], { patch: [[[76, 96], [80, 87], [92, 84], [106, 88], [120, 102], [134, 120], [141, 141], [136, 152], [118, 155], [100, 148], [84, 128]], [96, 60]] }),
  ],
  move(st, fold) { return { feet: { dy: -9 * (1 - fold), sy: 0.6 + 0.4 * fold, dx: 10 * (1 - fold) }, tail: { r: 0.09 * beat(st, 1.2) * (1 - fold) } }; },
});
export const STARLY = flyer("starly", [35, 20, 180, 194], {
  eyes: [[91, 89, 8]], lean: 0.22, shut: ["wing"], pad: 90,
  wings: { near: [122, 124], far: [62, 112], len: 92, sharp: 0.35, n: 5, c: ["#383430", "#5b534e", "#94868a"], dim: ["#2c2926", "#48423e", "#756a6e"], tip: "#efeae4" },
  parts: [
    part("crest", "front", [114, 52], [[104, 20], [128, 24], [128, 46], [118, 56], [104, 50], [112, 40]]),
    part("feet", "back", [98, 166], [[54, 163], [84, 167], [100, 170], [120, 166], [143, 162], [143, 172], [112, 196], [54, 190]]),
    part("wing", "front", [120, 120], [[104, 122], [110, 112], [126, 108], [142, 105], [154, 109], [158, 115], [170, 104], [181, 104], [181, 122], [168, 148], [152, 163], [134, 167], [116, 158], [106, 142]], { patch: [[[104, 122], [110, 112], [126, 108], [142, 105], [152, 118], [152, 140], [142, 158], [130, 166], [116, 158], [106, 142]], [90, 160]] }),
  ],
  move(st, fold) { return { feet: { dy: -10 * (1 - fold), dx: 12 * (1 - fold), sy: 0.55 + 0.45 * fold }, crest: { r: 0.1 * beat(st, 1.3) + 0.04 * sin((st.t ?? 0) * 0.2) } }; },
});
const PIDOVE_WING = [[20, 18], [42, 18], [62, 40], [84, 66], [76, 71], [67, 77], [69, 84], [80, 87], [70, 94], [62, 100], [60, 123], [34, 119], [20, 90]];
export const PIDOVE = flyer("pidove", [21, 21, 194, 194], {
  eyes: [[120, 78, 10]], lean: 0.16, pad: 60,
  parts: [
    part("far", "back", [74, 94], PIDOVE_WING),
    part("feet", "back", [116, 160], [[74, 166], [104, 162], [110, 157], [132, 164], [148, 176], [148, 196], [74, 196]]),
    part("fold", "front", [140, 112], [[110, 142], [114, 124], [126, 110], [142, 102], [158, 106], [165, 118], [163, 140], [152, 156], [138, 164], [118, 161]], { patch: [[[110, 142], [114, 124], [126, 110], [142, 102], [158, 106], [165, 118], [163, 140], [152, 156], [138, 163], [118, 160]], [136, 60]] }),
    part("near", "front", [74, 94], PIDOVE_WING, { copy: 1, tint: "rgba(46, 44, 50, 0.34)" }),
  ],
  move(st, fold) {
    const f = beat(st), shut = fold > 0.6;
    return { far: shut ? { hide: 1 } : { dx: 7, r: f * 0.52 - 0.34 }, near: shut ? { hide: 1 } : { dx: 68, dy: 26, r: 0.5 - beat(st, 0.12) * 0.56, sx: -1.08, sy: 1.08 }, fold: shut ? {} : { hide: 1 }, feet: { r: -0.55 * (1 - fold), dy: -8 * (1 - fold), sy: 0.72 + 0.28 * fold } };
  },
});
export const TALONFLAME = flyer("talonflame", [21, 43, 194, 171], {
  pad: 70, lean: -0.05,
  parts: [
    part("far", "back", [66, 102], [[20, 42], [34, 45], [50, 59], [62, 78], [64, 86], [77, 96], [66, 104], [58, 109], [50, 103], [36, 85], [36, 72]]),
    part("farTip", "back", [50, 80], [[20, 42], [34, 45], [50, 59], [62, 78], [68, 92], [48, 100], [36, 85], [36, 72]], { parent: "far", cut: [[14, 36], [50, 50], [64, 78], [36, 90], [14, 84]] }),
    part("tail", "back", [104, 107], [[95, 98], [97, 78], [104, 82], [126, 76], [154, 88], [154, 97], [136, 107], [154, 112], [154, 118], [128, 114], [108, 112], [103, 103]]),
    part("legA", "back", [58, 130], [[40, 134], [54, 126], [67, 131], [66, 142], [60, 156], [40, 154]]),
    part("legB", "back", [88, 128], [[76, 130], [98, 124], [93, 152], [84, 171], [66, 171], [72, 150]]),
    part("near", "front", [96, 117], [[90, 113], [108, 111], [125, 115], [145, 116], [165, 115], [195, 123], [195, 130], [165, 134], [140, 133], [124, 126], [104, 124], [94, 122]], { patch: [[[88, 111], [108, 111], [106, 122], [92, 124]], [88, 116]] }),
    part("nearTip", "front", [138, 123], [[126, 112], [136, 114], [165, 115], [195, 123], [195, 130], [165, 134], [136, 134], [126, 128]], { parent: "near", cut: [[139, 108], [198, 108], [198, 138], [139, 138]] }),
  ],
  move(st) {
    const f = beat(st), l = beat(st, 0.9), t = st.t ?? 0;
    return { near: { r: -0.3 - f * 0.55 }, nearTip: { r: -(l - f) * 0.45 - f * 0.1 }, far: { r: f * 0.5 - 0.16 }, farTip: { r: (l - f) * 0.45 }, tail: { r: 0.08 * beat(st, 1.3) }, legA: { r: -0.75 + 0.06 * sin(t * 0.2), sy: 0.86 }, legB: { r: -0.8 + 0.06 * sin(t * 0.2 + 1), sy: 0.86 } };
  },
});
export const EMOLGA = flyer("emolga", [21, 47, 194, 167], {
  eyes: [[44, 95, 5], [69, 92, 6]],
  parts: [
    part("tail", "back", [130, 130], [[120, 118], [129, 118], [138, 100], [160, 86], [195, 77], [195, 102], [178, 116], [177, 122], [160, 137], [128, 146], [120, 140]], { parent: "armR" }),
    part("armL", "front", [62, 132], [[20, 108], [32, 107], [46, 119], [61, 129], [62, 140], [66, 150], [73, 158], [60, 162], [34, 149], [20, 122]], { patch: [[[48, 118], [62, 122], [72, 157], [60, 146]], [80, 138]] }),
    part("armR", "front", [96, 126], [[92, 122], [101, 112], [102, 98], [114, 95], [126, 108], [132, 126], [131, 147], [120, 155], [108, 154], [107, 142], [100, 132]], { patch: [[[88, 118], [102, 100], [110, 112], [114, 134], [112, 152], [102, 152]], [80, 138]] }),
  ],
  move(st) { const f = beat(st), t = st.t ?? 0; return { armL: { r: f * 0.26, sy: 1 + 0.05 * f }, armR: { r: -f * 0.26, sy: 1 + 0.05 * f }, tail: { r: 0.13 * sin(t * 0.16) - 0.08 * beat(st, 1) } }; },
});

/* ---------- Above the mountains ---------- */
const CROW_WING = [[20, 48], [48, 49], [72, 56], [92, 69], [96, 77], [92, 84], [87, 92], [85, 104], [87, 113], [84, 118], [50, 112], [20, 86]];
export const HONCHKROW = flyer("honchkrow", [20, 48, 194, 167], {
  lift: 0.07, lean: 0.12, pad: 60,
  parts: [
    part("far", "back", [94, 94], CROW_WING),
    part("tail", "back", [152, 124], [[153, 118], [157, 106], [156, 92], [190, 88], [195, 108], [190, 124], [178, 133], [158, 135], [150, 130]]),
    part("legs", "back", [124, 136], [[96, 146], [118, 136], [122, 139], [136, 139], [148, 136], [148, 168], [96, 168]]),
    part("near", "front", [94, 94], CROW_WING, { copy: 1 }),
  ],
  move(st, fold) {
    const f = beat(st), shut = fold > 0.6;
    return { far: shut ? { hide: 1 } : { r: f * 0.6 - 0.2 }, near: shut ? { hide: 1 } : { dx: 42, dy: 10, r: 0.34 - beat(st, 0.12) * 0.56, sx: -1.08, sy: 1.08 }, tail: { r: 0.09 * beat(st, 1.2) * (1 - fold) }, legs: { r: -0.8 * (1 - fold), sy: 0.8 + 0.2 * fold, dy: -5 * (1 - fold) } };
  },
});
export const SKARMORY = flyer("skarmory", [21, 46, 194, 169], {
  pad: 70,
  parts: [
    part("far", "back", [80, 108], [[62, 60], [62, 46], [74, 50], [90, 62], [89, 84], [84, 108], [77, 106], [68, 90]]),
    part("tail", "back", [118, 122], [[119, 118], [128, 112], [140, 104], [146, 106], [140, 120], [124, 138], [117, 134]]),
    part("footA", "back", [84, 150], [[78, 150], [96, 150], [96, 163], [78, 163]]),
    part("footB", "back", [110, 146], [[106, 150], [112, 144], [124, 149], [127, 169], [104, 169]]),
    part("near", "front", [88, 118], [[82, 117], [92, 102], [104, 84], [124, 66], [150, 55], [188, 51], [195, 74], [195, 92], [186, 103], [160, 105], [128, 114], [92, 123]], { patch: [[[80, 110], [96, 106], [112, 114], [110, 126], [84, 126]], [104, 128]] }),
  ],
  move(st) { const f = beat(st), t = st.t ?? 0; return { near: { r: 0.36 - f * 0.62, sy: 1 - 0.06 * f }, far: { r: f * 0.5 - 0.28, sy: 1.12 }, tail: { r: 0.12 * sin(t * 0.14) }, footA: { r: -0.4 }, footB: { r: -0.5 } }; },
});
export const NOIVERN = flyer("noivern", [21, 44, 194, 171], {
  lift: 0.05, sweep: false, pad: 60,
  parts: [
    part("wingL", "back", [82, 104], [[20, 50], [40, 50], [54, 58], [60, 72], [64, 92], [68, 99], [80, 100], [84, 108], [92, 114], [92, 123], [66, 113], [54, 130], [54, 156], [38, 156], [20, 110]]),
    part("tipL", "back", [42, 134], [[18, 50], [40, 50], [46, 70], [46, 100], [48, 138], [36, 136], [18, 110]], { parent: "wingL", cut: [[18, 50], [38, 50], [38, 80], [37, 100], [40, 136], [36, 136], [18, 110]] }),
    part("wingR", "back", [104, 104], [[102, 98], [122, 98], [134, 84], [146, 84], [150, 56], [180, 50], [197, 42], [197, 84], [172, 120], [150, 140], [143, 143], [141, 157], [130, 156], [132, 142], [124, 119], [118, 123], [105, 117]]),
    part("tipR", "back", [146, 136], [[197, 42], [197, 84], [172, 120], [150, 142], [140, 142], [150, 118], [154, 92], [164, 80], [180, 58]], { parent: "wingR", cut: [[197, 42], [197, 84], [172, 120], [150, 142], [146, 140], [162, 112], [165, 86], [184, 60]] }),
    part("head", "front", [92, 84], [[58, 44], [108, 44], [108, 66], [100, 80], [90, 82], [80, 92], [68, 95], [58, 86]], { patch: [[[78, 82], [92, 76], [100, 78], [98, 92], [82, 96]], [98, 88]] }),
  ],
  move(st) {
    const f = beat(st), l = beat(st, 0.9), t = st.t ?? 0;
    return { wingL: { r: f * 0.46 - 0.05, sy: 1 - 0.1 * f }, tipL: { r: (l - f) * 0.16 }, wingR: { r: 0.05 - f * 0.46, sy: 1 - 0.1 * f }, tipR: { r: -(l - f) * 0.16 }, head: { r: 0.05 * sin(t * 0.08) - 0.05 * f } };
  },
});
export const CORVIKNIGHT = flyer("corviknight", [47, 18, 195, 203], {
  lift: 0.07, lean: 0.5, shut: ["wing"], pad: 130,
  wings: { near: [104, 88], far: [66, 78], len: 132, sharp: 0.55, n: 7, line: "#14131f", c: ["#33325a", "#474679", "#6674b8"], dim: ["#28274a", "#393862", "#525d98"] },
  parts: [
    part("legA", "back", [136, 152], [[110, 176], [128, 150], [146, 150], [156, 168], [156, 204], [110, 204]]),
    part("legB", "back", [98, 152], [[56, 170], [90, 152], [104, 148], [106, 162], [118, 172], [118, 178], [72, 188], [56, 184]]),
    part("wing", "front", [108, 74], [[143, 58], [132, 66], [107, 67], [92, 84], [88, 104], [92, 122], [104, 138], [128, 150], [152, 154], [196, 161], [170, 140], [156, 122], [152, 96], [140, 78], [142, 68]], { patch: [[[134, 78], [107, 68], [92, 84], [88, 104], [92, 122], [104, 138], [128, 150], [150, 152], [156, 122], [152, 96]], [80, 118]] }),
  ],
  move(st, fold) { return { legA: { r: -0.75 * (1 - fold), sy: 0.8 + 0.2 * fold, dy: -6 * (1 - fold) }, legB: { r: -0.75 * (1 - fold), sy: 0.8 + 0.2 * fold, dy: -6 * (1 - fold) } }; },
});
// MINIOR hasn't wings to beat: it turns as it floats, and its shell comes apart along its own cracks (st.open)
const CRACK = [[102, 26], [102, 72], [88, 92], [90, 120], [109, 138], [102, 159]], UNDER = [[102, 159], [124, 149], [132, 153], [150, 149], [168, 135], [185, 124]];
export const MINIOR = flyer("minior", [32, 28, 182, 188], {
  pad: 70, lift: 0.05,
  parts: [
    part("left", "front", [66, 100], [[30, 26], ...CRACK, [60, 157], [30, 157]]),
    part("right", "front", [146, 90], [...UNDER.slice().reverse(), ...CRACK.slice().reverse().slice(1), [185, 26]]),
    part("under", "front", [110, 174], [[30, 157], [60, 157], ...UNDER, [185, 190], [30, 190]]),
  ],
  move(st) { const o = st.open ?? 0; return { left: { dx: -o * 62, dy: -o * 14, r: -o * 0.5 }, right: { dx: o * 62, dy: -o * 26, r: o * 0.55 }, under: { dy: o * 56, r: o * 0.22 } }; },
});
{ const pieces = MINIOR.draw; MINIOR.draw = (g, st) => { if (st.open) pieces(g, st); else g.drawImage(MINIOR.whole ||= whole(MINIOR), 0, 0); }; }
// DRAGAPULT hangs in the air with a wave running down to the end of its tail
export const DRAGAPULT = flyer("dragapult", [12, 20, 204, 201], {
  lift: 0.05, pad: 46,
  parts: [
    part("armL", "front", [116, 92], [[92, 92], [114, 86], [120, 92], [112, 98], [104, 100], [100, 108], [90, 108]]),
  ],
  move(st) { const t = st.t ?? 0; return { armL: { r: 0.14 * sin(t * 0.13) } }; },
});
{
  const still = DRAGAPULT.draw; let c = null, g2;
  DRAGAPULT.draw = (g, st) => {
    const D = DRAGAPULT, pad = 24, w = D.w + pad * 2, h = D.h + pad * 2; if (!c) { c = Object.assign(document.createElement("canvas"), { width: w, height: h }); g2 = c.getContext("2d", { willReadFrequently: true }); }
    g2.setTransform(1, 0, 0, 1, 0, 0); g2.clearRect(0, 0, w, h); g2.translate(pad, pad); still(g2, st);
    g.save(); g.translate(-pad, -pad); wavy(g, c, w, h, 13 + 7 * (st.amp ?? 0.5), (st.t ?? 0) * 0.13); g.restore();
  };
}
function wavy(g, img, W, H, amt, ph) {
  const N = 9, at = (v) => amt * Math.pow(v / H, 1.5) * sin(ph - (v / H) * 3);
  for (let i = 0; i < N; i++) { const a = i * H / N, b = (i + 1) * H / N, k = (at(b) - at(a)) / (b - a), m = i < N - 1 ? 1 : 0; g.save(); g.transform(1, 0, k, 1, at(a) - k * a, 0); g.drawImage(img, 0, a, W, b - a + m, 0, a, W, b - a + m); g.restore(); }
}
function whole(d) { const c = Object.assign(document.createElement("canvas"), { width: d.w, height: d.h }), g = c.getContext("2d"); g.drawImage(d.img, d.crop[0], d.crop[1], d.w, d.h, 0, 0, d.w, d.h); return c; }

export const FLYERS = { Togekiss: TOGEKISS, Taillow: TAILLOW, Starly: STARLY, Pidove: PIDOVE, Talonflame: TALONFLAME, Emolga: EMOLGA, Honchkrow: HONCHKROW, Skarmory: SKARMORY, Dragapult: DRAGAPULT, Noivern: NOIVERN, Minior: MINIOR, Corviknight: CORVIKNIGHT };
// One of the DREEPY from DRAGAPULT's launchers, for when it lets them go
export const DREEPY = { w: 23, h: 31, parts: [], pad: 4, draw(g) {
  const pts = [[121, 58], [124, 53], [127, 46], [133, 46], [136, 53], [142, 56], [139, 66], [136, 73], [131, 77], [126, 72], [122, 64]].map(([x, y]) => [x - 119, y - 46]);
  if (!DRAGAPULT.img.naturalWidth) return; g.save(); g.translate(11.5, 15); g.rotate(PI / 2.2); g.translate(-11.5, -15); g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip(); if (DRAGAPULT.shiny && DRAGAPULT.shinyBase) g.drawImage(DRAGAPULT.shinyBase, -107, -26); else g.drawImage(DRAGAPULT.img, 119, 46, 23, 31, 0, 0, 23, 31); g.restore();
} };
