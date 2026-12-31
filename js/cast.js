// The cast, drawn from official artwork (fan use; art © Nintendo / Creatures / GAME FREAK).
// Each sprite is cropped to its art; sizes, parts and pivots are in those crop pixels.
//
// Each Pokémon is a cut-out puppet: its parts (gills, tail, arm, wings...) are cut
// out of the artwork once, then redrawn every frame turned about their joints, the
// way overworld models in the games idle, walk and wave.

import { turner } from "./shiny.js";
import { town } from "./town.js";
import { hat, horns, TALL, SPAN } from "./hat.js";

const sin = Math.sin;

// One wingbeat over a phase of 2π: +1 is wings up, -1 is wings down. The downstroke is
// quicker than the upstroke, the way real wings push air down and then recover
export function stroke(ph) {
  return Math.cos(ph + 0.45 * Math.sin(ph));
}

export function sprite(file, crop, extra = {}) {
  const [x0, y0, x1, y1] = crop;
  const def = {
    img: new Image(),
    crop, w: x1 - x0, h: y1 - y0,
    eyes: [], skin: [], parts: [],
    pose: () => ({}),
    ...extra,
    draw(g, st) {
      const P = def.pose(st);
      def.last = P;
      const pieces = (c) => {
        for (const p of def.parts) if (p.z === "back") drawPart(def, c, p, P, st);
        c.drawImage(def.coat || (def.shiny && def.shinyBase ? def.shinyBase : def.base), 0, 0);
        drawBlinks(def, c, null, st);
        for (const p of def.parts) if (p.z !== "back") drawPart(def, c, p, P, st);
      };
      // Straight onto g, unless it bends: putting it together on a canvas of its own first
      // and then copying that over costs the drawing twice
      if (!(P.bend && Math.abs(P.bend.amt) > 0.3)) { g.save(); pieces(g); g.restore(); return; }
      const c = def.sg, pad = def.pad || 0, W = def.w + 2 * pad, H = def.h + 2 * pad;
      // Drawn only as fine as it will show (a touch finer, for the shading), never finer
      // than the art itself. (k in steps, so the canvas isn't remade every frame)
      const t = g.getTransform();
      const k = Math.min(1, Math.ceil(Math.max(Math.hypot(t.a, t.b), Math.hypot(t.c, t.d)) * 1.1 * 20) / 20);
      const sw = Math.ceil(W * k), sh = Math.ceil(H * k);
      if (def.scratch.width !== sw || def.scratch.height !== sh) { def.scratch.width = sw; def.scratch.height = sh; }
      // (drawn with a margin, so a wing swung past the art's edge isn't cut off)
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, sw, sh);
      c.setTransform(k, 0, 0, k, pad * k, pad * k);
      pieces(c);
      // A soft bend above a waist line: rows shift a little more the higher they are. Two slanted
      // pieces follow that curve to a fraction of a pixel, for far fewer copies than thin strips
      const { y: y0b, amt } = P.bend, bow = (y) => amt * Math.pow((y0b - y) / y0b, 1.5);
      for (const [y, end] of [[-pad, y0b * 0.4], [y0b * 0.4, y0b]]) {
        const slant = (bow(end) - bow(y)) / (end - y), tall = end - y + 2;
        g.save();
        g.transform(1, 0, slant, 1, bow(y) - slant * y, 0);
        g.drawImage(def.scratch, 0, (y + pad) * k, sw, tall * k, -pad, y, W, tall);
        g.restore();
      }
      g.drawImage(def.scratch, 0, (y0b + pad) * k, sw, (H - y0b - pad) * k, -pad, y0b, W, H - y0b - pad);
    },
    // Where a point of the art sits right now, after its part has moved
    point(x, y, partName) {
      const part = def.parts.find((p) => p.name === partName);
      const chain = [];
      for (let p = part; p; p = def.parts.find((q) => q.name === p.parent)) chain.unshift(p);
      for (let i = chain.length - 1; i >= 0; i--) {
        const p = chain[i], m = def.last && def.last[p.name];
        if (!m) continue;
        const [px, py] = p.pivot;
        let dx = (x - px) * (m.sx ?? 1), dy = (y - py) * (m.sy ?? 1);
        const r = m.r || 0;
        x = px + (m.dx || 0) + dx * Math.cos(r) - dy * Math.sin(r);
        y = py + (m.dy || 0) + dx * Math.sin(r) + dy * Math.cos(r);
      }
      return [x, y];
    },
  };
  def.src = new URL("../assets/" + (extra.dir || "pokemon") + "/" + file, import.meta.url).href; // (works from any page, the 404 too)
  // Rigs written in the artwork's own pixels are moved into crop pixels
  if (extra.art) {
    const mv = ([x, y]) => [x - x0, y - y0];
    def.eyes = def.eyes.map(([x, y, r, p]) => [x - x0, y - y0, r, p]);
    for (const p of def.parts) {
      p.pivot = mv(p.pivot);
      p.poly = p.poly.map(mv);
      if (p.cut) p.cut = p.cut.map(mv);
      if (p.patch) p.patch = [p.patch[0].map(mv), mv(p.patch[1])];
    }
  }
  return def;
}

// Turning a part (and its parents) about its joint, then drawing it
function place(def, c, p, P) {
  if (p.parent) place(def, c, def.parts.find((q) => q.name === p.parent), P);
  const m = P[p.name];
  if (!m) return;
  const [px, py] = p.pivot;
  c.translate(px + (m.dx || 0), py + (m.dy || 0));
  if (m.r) c.rotate(m.r);
  if (m.sx != null || m.sy != null) c.scale(m.sx ?? 1, m.sy ?? 1);
  c.translate(-px, -py);
}

function drawPart(def, c, p, P, st) {
  if (P[p.name] && P[p.name].hide) return;
  c.save();
  place(def, c, p, P);
  c.drawImage(p.coat || (def.shiny && p.shinyCanvas ? p.shinyCanvas : p.canvas), p.bx, p.by);
  drawBlinks(def, c, p.name, st);
  c.restore();
}

// Blinking: skin over each eye, with a closed-lid line
function drawBlinks(def, c, partName, st) {
  if (!st.blink || !def.skin.length) return;
  def.eyes.forEach(([x, y, r, part], k) => {
    if ((part || null) !== partName) return;
    c.fillStyle = (def.coatSkin || (def.shiny && def.shinySkin ? def.shinySkin : def.skin))[k];
    c.beginPath();
    c.ellipse(x, y, r * 1.15, r * 1.25, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "#1b1b22";
    c.lineWidth = Math.max(3, r * 0.3);
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(x - r, y + r * 0.1);
    c.quadraticCurveTo(x, y + r * 0.55, x + r, y + r * 0.1);
    c.stroke();
  });
}

export const part = (name, z, pivot, poly, more = {}) => ({ name, z, pivot, poly, ...more });
// Half of an oval as a polygon (for a rounded patch behind a wing)
const arc = (cx, cy, rx, ry, a0, a1) => Array.from({ length: 13 }, (_, i) => {
  const a = a0 + ((a1 - a0) * i) / 12;
  return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
});

/* ---------- Wooper: gills sway, tail wags, little feet step ---------- */
export const WOOPER = sprite("wooper.png", [22, 47, 452, 426], {
  eyes: [[206, 83, 13, "head"], [316, 93, 13, "head"]],
  parts: [
    part("tail", "back", [172, 275], [[0, 195], [130, 195], [176, 255], [176, 292], [140, 302], [0, 318]]),
    part("footL", "back", [170, 330], [[130, 318], [168, 318], [186, 332], [204, 340], [204, 390], [130, 390]]),
    part("footR", "back", [235, 348], [[205, 350], [230, 350], [250, 343], [262, 332], [262, 390], [205, 390]]),
    part("head", "front", [232, 205], [[110, 0], [372, 0], [372, 200], [330, 210], [250, 208], [200, 210], [160, 196], [110, 172]],
      { patch: [[[196, 186], [270, 186], [270, 216], [196, 216]], [232, 230]] }),
    part("gillL", "front", [135, 112], [[20, 20], [112, 20], [125, 88], [150, 95], [150, 130], [118, 135], [112, 206], [20, 206]],
      { parent: "head", patch: [[[124, 94], [152, 94], [152, 132], [122, 132]], [170, 120]] }),
    part("gillR", "front", [352, 135], [[355, 20], [440, 20], [440, 240], [370, 240], [352, 170], [338, 140], [343, 104]],
      { parent: "head", patch: [[[338, 102], [355, 102], [357, 148], [346, 160], [334, 140]], [318, 132]] }),
  ],
  pose(st) {
    const t = st.t, ph = st.walk;
    const happy = st.mood === "happy", sleep = st.mood === "sleep";
    let gill = sin(t * 0.09) * 0.07, flap = 0, tail = sin(t * 0.07) * 0.06;
    if (ph != null) { gill = sin(ph - 0.9) * 0.13; tail = sin(ph) * 0.18; }
    if (happy) { flap = sin(t * 1.5) * 0.26; tail = sin(t * 1.1) * 0.24; }
    if (sleep) { gill = 0; flap = -0.1 + sin(t * 0.08) * 0.03; tail = 0; }
    if (st.shake) { flap = sin(t * 2.6) * 0.3; tail = sin(t * 2.6) * 0.3; }
    flap += st.lift || 0;
    return {
      gillL: { r: gill + flap },
      gillR: { r: gill - flap },
      tail: { r: tail },
      footL: { dy: ph != null ? -Math.max(0, sin(ph)) * 24 : 0 },
      footR: { dy: ph != null ? -Math.max(0, -sin(ph)) * 24 : 0 },
      head: { r: (st.tilt || 0) + (sleep ? 0 : sin(t * 0.04) * 0.03), dy: (sleep ? 8 + sin(t * 0.08) * 2 : sin(t * 0.12) * 1.5) + (st.headDy || 0) },
    };
  },
});

/* ---------- Quagsire: arm hangs at rest; it waves, scratches its head, stretches ---------- */
// (the hanging arm is a mirrored copy of the other one; the raised arm swings up in its place)
const quagsire = () => sprite("quagsire.png", [55, 22, 418, 452], {
  wet: 300, pad: 100,
  parts: [
    part("rest", "front", [145, 200], [[124, 200], [162, 188], [175, 200], [190, 225], [205, 250], [218, 280], [221, 300], [218, 318], [200, 323], [160, 327], [146, 316], [138, 280], [130, 240], [124, 212]],
      { copy: true, fade: [192, 222], tint: "rgba(20, 50, 80, 0.14)" }),
    part("arm", "front", [285, 188], [[290, 40], [320, 0], [365, 0], [365, 110], [335, 170], [305, 198], [280, 210], [250, 190], [248, 160], [268, 130], [282, 95]],
      { patch: [[[262, 100], [286, 100], [296, 140], [306, 192], [280, 208], [250, 190], [248, 160]], [225, 175], [[282, 104], [289, 130], [295, 152], [300, 175], [304, 196]]] }),
  ],
  pose(st) {
    const t = st.t, up = st.up || 0;
    // up: 0 hangs, 1 raised; reach turns the raised arm (- toward its head, + out to the side)
    const swing = st.wave ? sin(t * 0.85) * 0.3 * st.wave + 0.04 : 0;
    const raised = up >= 0.3;
    return {
      rest: raised ? { hide: true } : { sx: -1, dx: 140, dy: -5 + up * 10, r: -up * 0.5 + sin(t * 0.05) * 0.03 + (st.pat || 0) * 0.12 },
      arm: raised ? { r: (st.reach || 0) + swing + (1 - up) * 1.3 + sin(t * 0.05) * 0.04 } : { hide: true },
      bend: { y: 300, amt: (st.lean || 0) * 14 + sin(t * 0.05) * 5 },
    };
  },
});
export const QUAGSIRE = quagsire();
// (a second one, for when WOOPER really does evolve)
export const EVOLVED = quagsire();

/* ---------- Lapras: swims with a swaying neck, nods its head ---------- */
export const LAPRAS = sprite("lapras.png", [22, 30, 453, 445], {
  wet: 330, lift: 0.1,
  eyes: [[205, 77, 9, "head"]],
  parts: [
    part("head", "front", [212, 128], [[125, 0], [290, 0], [290, 115], [232, 126], [215, 136], [180, 134], [125, 122]],
      { patch: [[[178, 108], [232, 108], [232, 142], [178, 142]], [200, 165]] }),
  ],
  pose(st) {
    const t = st.t;
    return {
      head: { r: st.sing ? sin(t * 0.35) * 0.12 : sin(t * 0.04) * 0.05 },
      bend: { y: 220, amt: sin(t * (st.sing ? 0.2 : 0.06)) * (st.sing ? 14 : 8) },
    };
  },
});

/* ---------- Tauros, only ever seen in Austin: three tails that never stop, and four legs that do the walking ---------- */
// st: step (how far through a stride, 2π to one), go (0 standing to 1 at a run), paw (0 to 1, the ground getting it),
// low (0 to 1, its head down to graze or to charge)
const leg = (name, z, hip, top, knee, shin, patch) => [part(name, z, hip, top, patch ? { patch } : {}), part(name + "2", z, knee, shin.map(([x, y], i) => (i < 2 ? [x, y - 9] : [x, y])), { parent: name, cut: shin })];
export const TAUROS = sprite("tauros.png", [22, 39, 453, 435], {
  pad: 90,
  eyes: [[69, 219, 6, "head"]],
  parts: [
    part("tailA", "back", [314, 172], [[262, 28], [330, 66], [334, 108], [324, 128], [318, 150], [314, 182], [304, 178], [308, 150], [316, 110], [306, 80], [262, 72], [250, 50]]),
    part("tipA", "back", [252, 55], [[190, 25], [258, 25], [256, 80], [190, 80]], { parent: "tailA" }),
    part("tailB", "back", [318, 168], [[318, 170], [318, 150], [325, 126], [334, 106], [392, 48], [402, 62], [350, 114], [331, 140]]),
    part("tipB", "back", [397, 57], [[390, -5], [436, -5], [436, 66], [400, 64], [392, 48]], { parent: "tailB" }),
    part("tailC", "back", [318, 174], [[312, 184], [318, 162], [336, 134], [362, 116], [431, 112], [431, 180], [390, 218], [380, 208], [408, 178], [405, 140], [370, 134], [342, 148], [324, 176]]),
    part("tipC", "back", [384, 213], [[346, 262], [348, 196], [376, 200], [390, 216], [384, 262]], { parent: "tailC" }),
    ...leg("farF", "back", [116, 294], [[97, 275], [106, 284], [120, 302], [136, 316], [112, 326], [100, 338], [76, 330], [76, 314], [94, 296]], [92, 326], [[74, 324], [106, 328], [102, 345], [118, 366], [114, 392], [82, 392], [82, 360]],
      [[[98, 274], [110, 282], [138, 314], [112, 318], [96, 300]], [104, 312]]),
    ...leg("farB", "back", [262, 280], [[234, 279], [256, 281], [276, 268], [290, 305], [268, 322], [250, 314]], [268, 312], [[250, 308], [288, 303], [264, 338], [260, 368], [228, 368], [230, 346]],
      [[[236, 272], [276, 264], [282, 288], [264, 300], [244, 292]], [262, 296]]),
    ...leg("nearB", "front", [318, 264], [[291, 263], [331, 262], [346, 285], [352, 318], [328, 322], [318, 300], [304, 284]], [338, 314], [[324, 318], [350, 312], [364, 352], [366, 384], [326, 384], [332, 355], [334, 335]],
      [[[284, 236], [328, 236], [341, 270], [340, 290], [314, 292], [294, 272]], [314, 236]]),
    ...leg("nearF", "front", [196, 276], [[178, 262], [217, 262], [218, 300], [208, 330], [176, 330], [172, 314], [170, 296], [172, 280]], [190, 324], [[174, 328], [206, 320], [206, 400], [162, 400], [162, 378], [174, 368]],
      [[[176, 250], [220, 256], [220, 284], [200, 300], [172, 296]], [206, 262]]),
    part("head", "front", [118, 214], [[-2, 130], [32, 130], [32, 160], [62, 158], [92, 158], [100, 174], [118, 166], [118, 134], [132, 134], [146, 165], [142, 190], [125, 204], [108, 208], [114, 224], [82, 250], [74, 270], [40, 272], [22, 260], [24, 240], [30, 205], [-2, 185]],
      { patch: [[[60, 166], [92, 144], [112, 128], [136, 128], [152, 165], [148, 194], [128, 230], [92, 260], [76, 250], [62, 205]], [150, 152]] }),
  ],
  pose(st) {
    const t = st.t, go = st.go || 0, ph = st.step || 0, paw = st.paw || 0, low = st.low || 0;
    const stride = 0.2 + go * 0.26, on = Math.min(1, go * 3), hoof = (p) => [sin(p) * stride * on, -Math.max(0, Math.cos(p)) * (0.5 + go * 0.55) * on];
    const [a, a2] = hoof(ph), [b, b2] = hoof(ph + Math.PI), late = 0.35 * go; // (across from each other, as a trot goes)
    const [c, c2] = hoof(ph + late), [d, d2] = hoof(ph + Math.PI + late), scrape = paw && Math.max(0, sin(t * 0.9)) * paw;
    const whip = (k, n) => sin(t * (0.1 + go * 0.16) + n) * (0.09 + go * 0.05) + Math.max(0, sin(t * 0.045 + n * 2.1) - 0.86) * k;
    return {
      nearF: { r: a + scrape * 0.42 }, nearF2: { r: a2 - scrape * 0.95 }, farB: { r: c }, farB2: { r: c2 * 0.8 },
      farF: { r: b }, farF2: { r: b2 }, nearB: { r: d }, nearB2: { r: d2 * 0.8 },
      tailA: { r: whip(2, 0) }, tipA: { r: whip(-3, -1.2) * 2 }, tailB: { r: whip(-2, 1.9) }, tipB: { r: whip(3, 0.7) * 2 }, tailC: { r: whip(1.6, 3.6) }, tipC: { r: whip(-3, 2.4) * 2 },
      head: { r: -low * 0.34 + sin(t * 0.06) * 0.02 - Math.abs(sin(ph)) * 0.05 * on + scrape * 0.03, dy: low * 14 + sin(t * 0.09) * 1.5 },
    };
  },
});

/* ---------- Swablu: cotton wings flap slowly, head plumes bounce ---------- */
export const SWABLU = sprite("swablu.png", [22, 108, 453, 366], {
  pad: 24,
  eyes: [[187, 128, 8]],
  parts: [
    part("wingB", "back", [112, 150], [[0, 30], [125, 30], [125, 95], [110, 120], [104, 160], [108, 200], [0, 200]]),
    part("plume", "front", [200, 92], [[125, 0], [320, 0], [320, 40], [230, 70], [207, 96], [195, 92], [170, 40], [125, 10]]),
    part("wingF", "front", [225, 160], [[218, 85], [435, 85], [435, 235], [262, 235], [240, 215], [218, 200]],
      { patch: [[[210, 138], [242, 138], [242, 200], [212, 206]], [185, 170]] }),
  ],
  pose(st) {
    const t = st.t, amp = st.amp ?? 1, ph = st.ph ?? t * 0.55;
    // Folded in when it's perched; the plume trails a beat behind the wings
    const f = stroke(ph) * amp - (st.fold || 0) * 0.35;
    const lag = stroke(ph - 1.1) * amp;
    return {
      wingF: { r: -f * 0.24, sy: 1 - Math.max(0, -f) * 0.12 },
      wingB: { r: f * 0.26, sy: 1 - Math.max(0, -f) * 0.12 },
      plume: { r: lag * 0.1 + sin(t * 0.13) * 0.03 },
    };
  },
});

/* ---------- Wingull: long glides, then a few strong wingbeats ---------- */
export const WINGULL = sprite("wingull.png", [22, 86, 453, 388], {
  pad: 60,
  parts: [
    part("wingUp", "back", [140, 122], [[0, 0], [95, 0], [155, 100], [148, 118], [133, 132], [45, 78], [0, 50]]),
    part("wingDown", "front", [205, 172], [[190, 170], [215, 160], [260, 170], [440, 240], [440, 310], [300, 310], [195, 200]],
      { patch: [[[185, 165], [225, 160], [230, 180], [195, 190]], [180, 150]] }),
    // The outer half of each wing bends on its own, a beat behind
    part("tipUp", "back", [70, 55], [[97, 13], [97, 0], [0, 0], [0, 60], [43, 97]], { parent: "wingUp" }),
    part("tipDown", "front", [330, 230], [[349, 189], [431, 215], [431, 300], [300, 300], [311, 271]], { parent: "wingDown" }),
  ],
  pose(st) {
    const t = st.t, amp = st.amp ?? (st.flap ? 1 : 0), ph = st.ph ?? t * 1.2;
    // Gliding: wings held in a shallow V that wobbles in the wind
    const a = stroke(ph) * amp * 0.34 + (1 - amp) * (0.05 + sin(t * 0.1) * 0.03);
    const tip = (stroke(ph - 0.9) - stroke(ph)) * amp * 0.3 + (1 - amp) * sin(t * 0.13) * 0.04;
    return { wingUp: { r: a }, wingDown: { r: -a * 0.8 }, tipUp: { r: tip }, tipDown: { r: -tip * 0.8 } };
  },
});

/* ---------- Altaria: slow, deep beats of its cloud wings, then long soaring glides ---------- */
export const ALTARIA = sprite("altaria.png", [40, 18, 436, 458], {
  art: true, pad: 30,
  eyes: [[175, 152, 7, "head"], [204, 155, 7, "head"]],
  parts: [
    part("wingB", "back", [150, 290],
      [[160, 170], [100, 176], [58, 222], [40, 275], [42, 350], [70, 368], [110, 372], [150, 372], [150, 300], [128, 272], [128, 240], [160, 200]],
      { patch: [arc(154, 290, 42, 84, Math.PI / 2, Math.PI * 1.5), [230, 340]] }),
    part("wingF", "front", [292, 295],
      [[290, 195], [335, 190], [362, 215], [384, 252], [390, 295], [378, 345], [352, 380], [300, 388]],
      { patch: [arc(288, 295, 38, 92, -Math.PI / 2, Math.PI / 2), [240, 330]] }),
    part("head", "front", [205, 215], [[160, 108], [255, 108], [255, 182], [232, 182], [222, 200], [188, 200], [160, 182]],
      { patch: [[[185, 178], [228, 178], [224, 206], [188, 206]], [200, 215]] }),
    part("crest", "front", [212, 112],
      [[176, 104], [176, 40], [210, 22], [370, 18], [440, 95], [440, 150], [360, 152], [240, 112], [214, 116], [200, 104]],
      { parent: "head" }),
  ],
  pose(st) {
    const t = st.t, amp = st.amp ?? 1, ph = st.ph ?? t * 0.3;
    // Soaring: wings held a little raised, rocking on the air
    const f = stroke(ph) * amp + (1 - amp) * (0.15 + sin(t * 0.08) * 0.05);
    const lag = stroke(ph - 1) * amp;
    return {
      // Cloud wings lift as well as turn, so the fluff never tears away from the body
      wingB: { r: f * 0.24, dy: -f * 9, sy: 1 + f * 0.05 },
      wingF: { r: -f * 0.2, dy: -f * 9, sy: 1 + f * 0.05 },
      head: { r: sin(t * 0.06) * 0.05 + (st.sing ? sin(t * 0.3) * 0.07 : 0) - lag * 0.03 },
      crest: { r: lag * 0.08 + sin(t * 0.11 - 1) * 0.06 },
    };
  },
});

/* ---------- Rare visitors: Articuno and Lugia, only now and then ---------- */
// Articuno: wide, slow wingbeats from its raised-wing pose
export const ARTICUNO = sprite("articuno.png", [0, 0, 475, 475], {
  pad: 90,
  parts: [
    part("wingB", "back", [135, 212], [[40, 15], [100, 15], [132, 60], [134, 130], [130, 186], [142, 204], [140, 222], [112, 234], [88, 228], [45, 182], [40, 100]]),
    part("wingF", "front", [212, 208], [[235, 22], [392, 20], [395, 110], [345, 188], [320, 210], [290, 222], [240, 220], [198, 214], [198, 198], [218, 184], [232, 150], [236, 100]]),
  ],
  pose(st) {
    const amp = st.amp ?? 1, ph = st.ph ?? st.t * 0.3;
    const down = (1 - stroke(ph)) * 0.5 * amp + (1 - amp) * 0.35; // 0 wings up, 1 spread down
    return { wingB: { r: -down * 0.55 }, wingF: { r: down * 0.5 } };
  },
});
// Lugia: huge, slow beats of its hand-like wings
export const LUGIA = sprite("lugia.png", [0, 40, 475, 430], {
  art: true,
  pad: 90,
  parts: [
    part("wingB", "back", [300, 215], [[330, 62], [420, 62], [446, 120], [442, 200], [415, 234], [350, 232], [300, 228], [288, 206], [300, 190], [318, 176], [322, 120]]),
    part("wingF", "front", [210, 282], [[18, 215], [70, 214], [108, 226], [118, 252], [150, 260], [190, 265], [220, 275], [220, 295], [185, 305], [150, 322], [112, 342], [100, 356], [55, 352], [18, 332]]),
  ],
  pose(st) {
    const amp = st.amp ?? 1, ph = st.ph ?? st.t * 0.24;
    const f = stroke(ph) * amp;
    return { wingB: { r: (1 - f) * 0.2 }, wingF: { r: f * 0.18 } };
  },
});

/* ---------- Deep-water Pokémon, for the dive (js/deep.js) ---------- */
// They swim as whole puppets (all four face left in their art)
// HORSEA: its back fin flutters fast, the way a seahorse's does, and it sways above the curl of
// its tail, leaning in when it darts ahead (rig in the artwork's own pixels)
export const HORSEA = sprite("horsea.png", [30, 20, 440, 450], {
  art: true,
  parts: [
    part("fin", "back", [298, 250], [[300, 236], [318, 214], [352, 196], [372, 188], [420, 190], [434, 212], [432, 234], [416, 260], [398, 278], [370, 290], [338, 290], [312, 278], [298, 262]]),
  ],
  pose(st) {
    const t = st.t, s = st.surge || 0;
    return {
      fin: { r: sin(t * 1.1) * (0.3 + s * 0.15), sx: 1 + sin(t * 1.1 + 1) * 0.06 },
      bend: { y: 270, amt: sin(t * 0.13) * 7 - s * 12 },
    };
  },
});
export const CHINCHOU = sprite("chinchou.png", [15, 60, 445, 415], { lift: 0.22, lures: [[47, 188], [408, 296]] });
export const MANTINE = sprite("mantine.png", [15, 110, 460, 345], { art:true,pad:62,
  parts:[
    part("farWing","back",[127,270],[[10,210],[110,235],[143,282],[184,311],[0,324]],{patch:[[[114,245],[162,271],[175,307],[127,283]],[153,263]]}),
    part("nearWing","back",[277,244],[[225,189],[436,112],[459,216],[365,251],[362,317],[303,264],[265,266],[251,213]],{patch:[[[242,203],[275,208],[311,244],[308,268],[253,269]],[245,244]]}),
    part("tail","back",[292,306],[[294,297],[335,312],[365,315],[459,283],[465,370],[290,365]],{patch:[[[288,301],[303,299],[304,310],[289,311]],[281,301]]})
  ],
  pose({t}){return {farWing:{r:-.26*sin(t*.18)},nearWing:{r:.32*sin(t*.18-.38)},tail:{r:.21*sin(t*.18-1.3)}}},
});
export const WAILMER = sprite("wailmer.png", [15, 105, 465, 395]);
// Down in the abyss (both face left too): LANTURN's two lures, and WAILORD's eye
export const LANTURN = sprite("lanturn.png", [18, 106, 456, 367], { art:true,pad:22,
  parts:[part("tail","back",[387,264],[[378,244],[391,161],[455,134],[463,343],[385,339],[376,275]],{patch:[[[372,244],[394,254],[395,274],[374,282]],[360,260]]})],
  pose({t}){return {tail:{r:.28*sin(t*.33),sx:.89+.11*sin(t*.33+.7)}}},
  lures: [[31, 104], [164, 23]] });
export const WAILORD = sprite("wailord.png", [18, 114, 456, 360], { art:true,pad:22,
  parts:[part("fluke","back",[372,262],[[376,246],[460,236],[460,286],[389,287],[372,271]],{patch:[[[367,251],[385,250],[381,274],[369,270]],[354,261]]}),
    part("fin","front",[263,228],[[242,224],[278,206],[318,194],[345,193],[334,228],[288,238]],{patch:[[[242,224],[280,203],[320,221],[299,239],[267,240]],[258,218]]})],
  pose({t}){return {fluke:{r:.29*sin(t*.12)},fin:{r:.19*sin(t*.12-.9)}}},
  eye: [133, 44] });
// Wild ones in the seaweed: CLAMPERL (facing out), CORSOLA (facing right), RELICANTH (left)
export const CLAMPERL = sprite("clamperl.png", [39, 18, 435, 457]);
export const CORSOLA = sprite("corsola.png", [18, 30, 457, 444], { faces: 1 });
export const RELICANTH = sprite("relicanth.png", [18, 85, 457, 390]);
// WISHIWASHI alone, and its School form; KYOGRE, deep down (all face left)
export const WISHIWASHI = sprite("wishiwashi.png", [45, 150, 427, 352]);
export const WISHIWASHI_SCHOOL = sprite("wishiwashi-school.png", [33, 109, 442, 370], { lift: 0.38 });
export const KYOGRE = sprite("kyogre.png", [22, 139, 453, 336], { marks: [[62, 37], [87, 58], [212, 62], [187, 12], [87, 137], [162, 137], [237, 112], [262, 137], [287, 155], [312, 125]] });
// Up on the pond: SUICUNE running across it, PELIPPER bringing the mail
export const SUICUNE = sprite("suicune.png", [22, 30, 453, 444]);
// The one at the mountain river, in the dusk: it bows its head to drink
export const RIVER_SUICUNE = sprite("suicune.png", [22, 30, 453, 444], { art: true, pad: 40, dusk: "rgba(70, 50, 100, 0.1)",
  eyes: [[69, 191, 6, "head"]],
  parts: [
    part("head", "front", [114, 204], [[24, 240], [24, 200], [40, 168], [42, 130], [105, 42], [160, 24], [186, 28], [168, 82], [136, 130], [138, 142], [104, 166], [96, 186], [98, 212], [96, 232], [80, 246], [60, 244]],
      { patch: [[[90, 178], [124, 184], [128, 226], [104, 234], [88, 226]], [112, 198]] }),
  ],
  pose: (st) => ({ head: { r: -(st.sip || 0) * 0.62 + Math.sin((st.t || 0) * 0.04) * 0.02, dx: -(st.sip || 0) * 14, dy: (st.sip || 0) * 26 } }),
});
// Who else lives in the valley (js/meadow.js says what they do there)
const DUSK = "rgba(120, 60, 60, 0.08)";
export const SAWSBUCK = sprite("sawsbuck.png", [50, 0, 425, 475], { art: true, pad: 50, dusk: DUSK,
  eyes: [[309, 147, 7, "head"]],
  parts: [
    part("tail", "back", [124, 246], [[76, 252], [122, 230], [130, 262], [112, 288], [76, 288]]),
    part("head", "front", [320, 202], [[222, 0], [425, 0], [425, 85], [394, 96], [394, 128], [352, 142], [350, 192], [344, 204], [284, 204], [290, 182], [244, 180], [238, 150], [262, 128], [222, 90]],
      { patch: [[[288, 184], [348, 184], [348, 214], [286, 214]], [318, 188]] }),
    part("ear", "front", [342, 128], [[334, 136], [342, 110], [360, 98], [394, 96], [394, 126], [352, 140]], { parent: "head" }),
  ],
  pose: (st) => ({ head: { r: st.look || 0 }, ear: { r: st.ear || 0 }, tail: { r: Math.sin((st.t || 0) * 0.11) * 0.12 } }),
});
export const ODDISH = sprite("oddish.png", [36, 16, 438, 460], { art: true, pad: 50, dusk: DUSK,
  eyes: [[98, 244, 8, "body"], [166, 261, 8, "body"]],
  parts: [
    part("footL", "back", [98, 362], [[58, 352], [124, 360], [126, 434], [58, 434]], { parent: "body" }),
    part("footR", "back", [166, 376], [[138, 371], [198, 371], [200, 458], [138, 458]], { parent: "body" }),
    part("body", "back", [148, 206], [[36, 190], [100, 204], [150, 203], [186, 221], [206, 235], [250, 258], [264, 345], [198, 371], [138, 371], [124, 362], [58, 352], [36, 300]]),
    part("leaves", "front", [150, 212], [[60, 16], [438, 16], [438, 282], [300, 284], [246, 258], [206, 237], [186, 223], [150, 205], [118, 204], [60, 150]]),
  ],
  // (up: 0 is planted with only the leaves showing, 1 is standing on its own feet)
  pose(st) {
    const up = st.up ?? 1, w = Math.sin(st.step || 0) * 0.28;
    return { leaves: { r: Math.sin((st.t || 0) * 0.07) * 0.045 + (st.sway || 0) }, body: { sy: Math.max(0.02, up), hide: up < 0.04 }, footL: { r: w, hide: up < 0.3 }, footR: { r: -w, hide: up < 0.3 } };
  },
});
export const JUMPLUFF = sprite("jumpluff.png", [96, 16, 380, 458], { art: true, pad: 30, dusk: DUSK,
  eyes: [[141, 266, 9], [191, 259, 9]],
  parts: [
    part("top", "back", [228, 210], [[134, 16], [322, 16], [322, 186], [242, 196], [238, 208], [218, 208], [214, 196], [134, 186]]),
    part("puff", "front", [268, 340], arc(312, 385, 66, 66, 0, Math.PI * 2), { patch: [[[250, 330], [285, 335], [288, 385], [262, 398], [250, 380]], [240, 350]] }),
  ],
  pose: (st) => ({ top: { r: Math.sin((st.t || 0) * 0.09) * 0.09 }, puff: { r: Math.sin((st.t || 0) * 0.09 + 1.6) * 0.1 } }),
});
export const BIBAREL = sprite("bibarel.png", [16, 45, 460, 430], { art: true, pad: 60, dusk: DUSK,
  eyes: [[252, 106, 9, "head"], [308, 106, 9, "head"]],
  parts: [
    part("tail", "back", [172, 312], [[16, 145], [150, 148], [200, 205], [193, 250], [172, 300], [156, 345], [152, 398], [56, 362], [10, 270]]),
    part("head", "front", [288, 182], [[180, 45], [396, 45], [396, 165], [362, 178], [332, 180], [290, 190], [244, 180], [214, 178], [180, 165]],
      { patch: [[[214, 150], [362, 150], [366, 192], [210, 192]], [228, 200]] }),
  ],
  pose: (st) => ({ tail: { r: st.tail || 0 }, head: { r: st.tilt || 0, dy: (st.chew || 0) * 7 } }),
});
export const BRAVIARY = sprite("braviary.png", [16, 35, 460, 440], { art: true, pad: 90, dusk: DUSK,
  eyes: [[100, 302, 6]],
  parts: [
    part("farWing", "back", [186, 212], [[16, 40], [70, 35], [172, 118], [202, 204], [184, 216], [150, 198], [80, 182], [16, 80]]),
    part("wing", "front", [224, 246], [[460, 28], [400, 48], [300, 88], [244, 165], [200, 220], [200, 262], [262, 264], [300, 274], [330, 252], [385, 222], [460, 130]],
      { patch: [[[208, 234], [288, 238], [296, 272], [214, 276]], [250, 292]] }),
  ],
  pose(st) { const f = st.flap || 0; return { wing: { r: 0.12 - f * 0.42, sy: 1 - Math.abs(f) * 0.06 }, farWing: { r: -0.1 + f * 0.4 } }; },
});
export const PELIPPER = sprite("pelipper.png", [27, 22, 447, 453]);
// What can be fished out of the pond (all face left; shiny colors measured from the official
// shiny artwork: a gold MAGIKARP, a purple REMORAID, a purple FEEBAS)
export const MAGIKARP = sprite("magikarp.png", [34, 12, 440, 462]);
export const REMORAID = sprite("remoraid.png", [51, 12, 423, 462]);
export const FEEBAS = sprite("feebas.png", [69, 12, 405, 462]);

// What the ones in the dive grow into, and the Mega Evolutions (all face left). Mega Evolved
// they're puppets of one piece: the scene's light and movement do the rest
export const GYARADOS = sprite("gyarados.png", [60, 22, 414, 453]);
export const SEADRA = sprite("seadra.png", [22, 51, 453, 424]);
export const KINGDRA = sprite("kingdra.png", [43, 22, 432, 453]);
export const MILOTIC = sprite("milotic.png", [30, 22, 445, 453]);
export const OCTILLERY = sprite("octillery.png", [22, 53, 453, 421]);
export const HUNTAIL = sprite("huntail.png", [22, 62, 453, 413]);
export const GOREBYSS = sprite("gorebyss.png", [22, 75, 453, 399]);
export const SHARPEDO = sprite("sharpedo.png", [61, 22, 414, 453], { lift: 0.08 });
export const MEGA_GYARADOS = sprite("gyarados-mega.png", [23, 45, 453, 430], { lift: 0.08 });
export const MEGA_SHARPEDO = sprite("sharpedo-mega.png", [17, 5, 459, 469]);
export const MEGA_ALTARIA = sprite("altaria-mega.png", [32, 6, 444, 469], { pad: 12 });
export const PRIMAL_KYOGRE = sprite("kyogre-primal.png", [5, 59, 469, 417], { lift: 0.12, marks: [[95, 115], [269, 260], [153, 199], [293, 57], [373, 105]] });

/* ---------- Baby Pokémon for the Projects page: they toddle, startle and wave ---------- */
// One pose for all of them: feet step, arms swing, the waving arm goes up and waves,
// and when startled both arms fly up
function babyPose(def, st) {
  const t = st.t, ph = st.walk;
  const P = {};
  const swing = ph != null ? sin(ph) * 0.16 : sin(t * 0.08) * 0.04;
  for (const [name, side] of def.arms) P[name] = { r: side * swing };
  if (st.wave && def.wave) P[def.wave[0]] = { r: def.wave[1] + sin(t * 1.1) * 0.45 };
  if (st.startle) for (const [name, side] of def.arms) P[name] = { r: -side * 0.5 };
  if (def.feet) {
    P[def.feet[0]] = { dy: ph != null ? -Math.max(0, sin(ph)) * 18 : 0 };
    P[def.feet[1]] = { dy: ph != null ? -Math.max(0, -sin(ph)) * 18 : 0 };
  }
  if (def.tail) P[def.tail] = { r: sin(t * (ph != null ? 0.5 : 0.15)) * (st.startle ? 0.3 : 0.12) };
  for (const [name, side] of def.ears || []) P[name] = { r: st.startle ? side * 0.18 : sin(t * 0.07 + side) * 0.05 };
  return P;
}
function baby(file, crop, extra) {
  const d = sprite(file, crop, { art: true, ...extra, pose: (st) => babyPose(d, st) });
  return d;
}

export const PICHU = baby("pichu.png", [44, 16, 430, 456], {
  eyes: [[137, 230, 20], [247, 239, 20]],
  arms: [["armL", 1], ["armR", -1]], wave: ["armL", 0.15], feet: ["footL", "footR"], tail: "tail",
  ears: [["earL", -1], ["earR", 1]],
  parts: [
    part("earL", "back", [150, 175], [[44, 16], [185, 16], [185, 120], [160, 160], [125, 175], [90, 175], [44, 190]]),
    part("earR", "back", [262, 185], [[248, 75], [432, 75], [432, 150], [350, 218], [300, 195], [262, 180], [248, 165]]),
    part("tail", "back", [254, 392], [[250, 360], [345, 360], [345, 422], [255, 422]]),
    part("footL", "back", [140, 418], [[104, 415], [172, 415], [172, 452], [104, 452]]),
    part("footR", "back", [240, 415], [[208, 412], [280, 412], [280, 452], [208, 452]]),
    part("armL", "front", [145, 318], [[74, 296], [135, 296], [152, 316], [150, 332], [74, 332]]),
    part("armR", "front", [238, 330], [[232, 318], [306, 318], [306, 362], [240, 362], [230, 340]]),
  ],
});
export const TOGEPI = baby("togepi.png", [34, 18, 438, 456], {
  eyes: [[196, 120, 10], [269, 128, 10]],
  arms: [["armL", 1], ["armR", -1]], wave: ["armR", -0.2], feet: ["footL", "footR"],
  parts: [
    part("footL", "back", [120, 400], [[64, 395], [172, 410], [178, 445], [64, 445]]),
    part("footR", "back", [320, 405], [[275, 412], [382, 392], [382, 454], [275, 454]]),
    part("armL", "front", [98, 170], [[34, 120], [100, 120], [110, 150], [104, 200], [90, 236], [34, 236]]),
    part("armR", "front", [352, 245], [[345, 196], [438, 196], [438, 292], [350, 292], [352, 240]],
      { patch: [[[330, 205], [362, 205], [362, 292], [330, 292]], [330, 320]] }),
  ],
});
export const AZURILL = baby("azurill.png", [50, 18, 428, 456], {
  eyes: [[113, 126, 10], [171, 138, 12]],
  arms: [["armL", 1], ["armR", -1]], wave: ["armL", 0.1], tail: "tail",
  parts: [
    part("tail", "back", [300, 250], [[296, 200], [428, 200], [428, 412], [330, 412], [312, 395], [318, 350], [312, 290], [296, 262]]),
    part("armL", "front", [90, 232], [[50, 176], [82, 176], [86, 215], [95, 245], [106, 266], [50, 266]]),
    part("armR", "front", [172, 250], [[146, 234], [198, 234], [198, 320], [146, 320]],
      { patch: [[[146, 234], [198, 234], [198, 320], [146, 320]], [231, 331]] }),
  ],
});
export const CLEFFA = baby("cleffa.png", [20, 34, 455, 438], {
  eyes: [[270, 221, 9], [331, 218, 9]],
  arms: [], // its arms are only lines on its body, so it waves by rocking
  ears: [["earL", -1], ["earR", 1]],
  parts: [
    part("earL", "back", [160, 190], [[18, 95], [165, 95], [176, 169], [150, 225], [120, 268], [18, 268]]),
    part("earR", "back", [340, 120], [[318, 90], [456, 90], [456, 250], [402, 250], [360, 160], [318, 105]]),
  ],
});
export const BABIES = [PICHU, TOGEPI, AZURILL, CLEFFA];

const ALL = [WOOPER, QUAGSIRE, LAPRAS, SWABLU, WINGULL, ALTARIA];

function trace(g, poly) {
  g.beginPath();
  poly.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
}

function canvasOf(w, h) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
  return c;
}

// Slivers a cut leaves along its edges, too thin to be any of the body
function sweep(g, d) {
  const w = Math.ceil(d.w), h = Math.ceil(d.h), near = canvasOf(w, h), n = near.getContext("2d", { willReadFrequently: true });
  n.lineWidth = 14; for (const p of d.parts) if (!p.copy) { trace(n, p.poly); n.stroke(); }
  const M = n.getImageData(0, 0, w, h).data, img = g.getImageData(0, 0, w, h), a = img.data, R = 2;
  const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && a[(y * w + x) * 4 + 3] > 70, keep = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let all = true; for (let j = -R; j <= R && all; j++) for (let i = -R; i <= R; i++) if (!on(x + i, y + j)) { all = false; break; }
    if (all) for (let j = -R - 1; j <= R + 1; j++) for (let i = -R - 1; i <= R + 1; i++) { const q = (y + j) * w + x + i; if (q >= 0 && q < keep.length) keep[q] = 1; }
  }
  for (let i = 0; i < keep.length; i++) if (!keep[i] && M[i * 4 + 3]) a[i * 4 + 3] = 0;
  g.putImageData(img, 0, 0);
}

// Cutting the artwork into its parts once, leaving the rest as the base
function rig(d) {
  const full = canvasOf(d.w, d.h);
  const fg = full.getContext("2d", { willReadFrequently: true });
  fg.drawImage(d.img, d.crop[0], d.crop[1], d.w, d.h, 0, 0, d.w, d.h);
  // Lifting darker art a little so it reads as strongly in ASCII as the rest
  if (d.lift) {
    fg.globalCompositeOperation = "source-atop";
    fg.fillStyle = `rgba(255, 255, 255, ${d.lift})`;
    fg.fillRect(0, 0, d.w, d.h);
    fg.globalCompositeOperation = "source-over";
  }
  // (in another light: the mountains' dusk, see js/vale.js)
  if (d.dusk) {
    fg.globalCompositeOperation = "source-atop";
    fg.fillStyle = d.dusk;
    fg.fillRect(0, 0, d.w, d.h);
    fg.globalCompositeOperation = "source-over";
  }
  d.skin = d.eyes.map(([x, y, r]) => {
    const p = fg.getImageData(Math.round(x), Math.round(y - r * 1.7), 1, 1).data;
    return `rgb(${p[0]},${p[1]},${p[2]})`;
  });

  d.parts.forEach((p, i) => {
    if (p.worn) return; // (a hat: it was never in the artwork)
    const xs = p.poly.map((v) => v[0]), ys = p.poly.map((v) => v[1]);
    p.bx = Math.max(0, Math.floor(Math.min(...xs)));
    p.by = Math.max(0, Math.floor(Math.min(...ys)));
    const bw = Math.min(d.w, Math.ceil(Math.max(...xs))) - p.bx, bh = Math.min(d.h, Math.ceil(Math.max(...ys))) - p.by;
    p.canvas = canvasOf(bw, bh);
    const g = p.canvas.getContext("2d", { willReadFrequently: true });
    g.translate(-p.bx, -p.by);
    g.drawImage(full, 0, 0);
    g.globalCompositeOperation = "destination-in";
    trace(g, p.poly); g.fill();
    // Later parts own the pixels they share with this one
    g.globalCompositeOperation = "destination-out";
    for (const q of d.parts.slice(i + 1)) if (!q.copy) { trace(g, q.cut || q.poly); g.fill(); }
    // Copies melt into the body at their top and take on the shade where they're put
    if (p.fade) {
      const [f0, f1] = p.fade, fade = g.createLinearGradient(0, f0, 0, f1);
      fade.addColorStop(0, "#000"); fade.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = fade; g.fillRect(p.bx, p.by, bw, f1 - p.by);
    }
    if (p.tint) { g.globalCompositeOperation = "source-atop"; g.fillStyle = p.tint; g.fillRect(p.bx, p.by, bw, bh); }
  });

  d.base = canvasOf(d.w, d.h);
  const bg = d.base.getContext("2d", { willReadFrequently: true });
  bg.drawImage(full, 0, 0);
  bg.globalCompositeOperation = "destination-out";
  for (const p of d.parts) if (!p.copy) { trace(bg, p.poly); bg.fill(); }
  if (d.sweep) sweep(bg, d);
  // Filling the holes a part leaves when it turns away, in the body color behind it
  bg.globalCompositeOperation = "destination-over";
  for (const p of d.parts) {
    if (!p.patch) continue;
    const [poly, [sx, sy], edge] = p.patch;
    const c = fg.getImageData(sx, sy, 1, 1).data;
    // (with the outline the part hid, so the body keeps its edge)
    if (edge) {
      bg.strokeStyle = "#1b1b22"; bg.lineWidth = 3; bg.lineCap = bg.lineJoin = "round";
      bg.beginPath();
      edge.forEach(([x, y], i) => (i ? bg.lineTo(x, y) : bg.moveTo(x, y)));
      bg.stroke();
    }
    bg.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
    trace(bg, poly); bg.fill();
  }

  d.scratch = canvasOf(d.w + 2 * (d.pad || 0), d.h + 2 * (d.pad || 0));
  d.sg = d.scratch.getContext("2d", { willReadFrequently: true });
}

// Shiny colors: a copy of the art in them (js/shiny.js), made the first time a shiny one shows up
function shinyCopy(src, turn) {
  const c = canvasOf(src.width, src.height), g = c.getContext("2d", { willReadFrequently: true });
  g.drawImage(src, 0, 0);
  const img = g.getImageData(0, 0, c.width, c.height), px = img.data;
  for (let i = 0; i < px.length; i += 4) if (px[i + 3]) [px[i], px[i + 1], px[i + 2]] = turn(px[i], px[i + 1], px[i + 2]);
  g.putImageData(img, 0, 0);
  return c;
}
export function makeShiny(d) {
  if (d.recolor) return d.recolor(shinyCopy);
  if (d.shinyBase || !d.base) return;
  const turn = d.src && turner(d.src.match(/([\w-]+)\.png/)?.[1]);
  if (!turn) return;
  d.shinyBase = shinyCopy(d.base, turn);
  for (const p of d.parts) if (p.canvas) p.shinyCanvas = shinyCopy(p.canvas, turn);
  d.shinySkin = d.skin.map((c) => `rgb(${turn(...c.match(/\d+/g).map(Number)).map(Math.round).join(",")})`);
}
// Somebody else's colours for a while (turn: a colour in, a colour out), or its own again
export function recoat(d, turn) {
  d.coat = turn ? shinyCopy(d.base, turn) : null;
  for (const p of d.parts) if (p.canvas) p.coat = turn ? shinyCopy(p.canvas, turn) : null;
}
// In Austin, WOOPER's got up as Bevo, UT's longhorn: its blues turn cream white, its stripes and eyes stay as dark as they
// are, its gills go burnt orange, and it has the horns and a hat (js/hat.js)
const BEVO = [[0, 40, 30, 28], [0.25, 130, 116, 104], [0.5, 214, 202, 186], [0.72, 244, 236, 222], [1, 255, 252, 244]];
const HOOK = [[0, 60, 24, 6], [0.22, 158, 68, 0], [0.45, 204, 94, 4], [0.72, 236, 124, 30], [0.9, 250, 172, 98], [1, 255, 232, 208]];
function hooked(r, g, b) {
  const hi = Math.max(r, g, b), lo = Math.min(r, g, b), l = (r * 0.3 + g * 0.59 + b * 0.11) / 255, S = r > g + 8 ? HOOK : BEVO; // (the gills, pink and purple)
  if (hi - lo < 24) return [r, g, b];
  let i = 1; while (i < S.length - 1 && S[i][0] < l) i++;
  const [a, ...p] = S[i - 1], [z, ...q] = S[i], k = Math.max(0, Math.min(1, (l - a) / (z - a)));
  return p.map((v, j) => v + (q[j] - v) * k);
}
export async function coatWooper() {
  const tx = town().id === "tx";
  if (tx === !!WOOPER.coat) return;
  if (tx && !WOOPER.base) await loadCast([WOOPER]);
  if (tx !== (town().id === "tx")) return;
  WOOPER.parts = WOOPER.parts.filter((p) => !p.worn);
  recoat(WOOPER, tx ? hooked : undefined);
  if (tx) WOOPER.parts.push(horns(), hat());
  WOOPER.pad = tx ? TALL + 16 : 0; WOOPER.up = tx ? TALL : 0; WOOPER.side = tx ? SPAN : 0; // (up, side: how much taller it stands, and wider)
  WOOPER.coatSkin = tx ? WOOPER.skin.map((c) => `rgb(${hooked(...c.match(/\d+/g).map(Number)).map(Math.round).join(",")})`) : null;
  document.dispatchEvent(new CustomEvent("coatchange"));
}
// Whether this one's shiny, decided as it arrives. The pond's own six are decided there (`tamed`), and
// the secret code or the terminal makes it everybody (`luck.all`)
export const luck = { all: false };
export const bodyOf = (d) => d.root || d;
export function roll(d, odds = 1 / 12) {
  d = bodyOf(d);
  if (!d.tamed) d.shiny = luck.all || Math.random() < odds;
  if (d.shiny) makeShiny(d);
  return !!d.shiny;
}

// A body that swims: the art is drawn in slices along it (or, `up`, from its head down), each
// slanted to meet the next, so a wave runs through it and grows toward the tail
// (small ones are drawn from a copy at half size, and in fewer slices: it looks the same, for less)
const halves = new WeakMap();
function halfOf(img) {
  let c = halves.get(img);
  if (!c) {
    c = canvasOf(img.width / 2, img.height / 2);
    const g = c.getContext("2d", { willReadFrequently: true });
    g.imageSmoothingQuality = "high";
    g.drawImage(img, 0, 0, img.width / 2, img.height / 2);
    halves.set(img, c);
  }
  return c;
}
export function drawSwimming(g, img, W, H, { amt, ph, up }) {
  const t = g.getTransform(), fine = Math.max(Math.hypot(t.a, t.b), Math.hypot(t.c, t.d)), q = fine < 0.4 ? 0.5 : 1;
  if (q < 1) img = halfOf(img);
  const L = up ? H : W, N = Math.max(4, Math.min(8, Math.round((L * (up ? Math.hypot(t.c, t.d) : Math.hypot(t.a, t.b))) / 9))), at = (v) => amt * Math.pow(v / L, 1.4) * Math.sin(ph - (v / L) * 3.4);
  for (let i = 0; i < N; i++) {
    const a = (i * L) / N, b = ((i + 1) * L) / N, slant = (at(b) - at(a)) / (b - a), more = i < N - 1 ? 1 : 0;
    g.save();
    if (up) { g.transform(1, 0, slant, 1, at(a) - slant * a, 0); g.drawImage(img, 0, a * q, W * q, (b - a + more) * q, 0, a, W, b - a + more); }
    else { g.transform(1, slant, 0, 1, 0, at(a) - slant * a); g.drawImage(img, a * q, 0, (b - a + more) * q, H * q, a, 0, b - a + more, H); }
    g.restore();
  }
}

// The same shape in plain white, for the light of an evolution
export function whiteOf(d) {
  if (d.white) return d.white;
  const c = canvasOf(d.w, d.h), g = c.getContext("2d", { willReadFrequently: true });
  g.drawImage(d.img, d.crop[0], d.crop[1], d.w, d.h, 0, 0, d.w, d.h);
  g.globalCompositeOperation = "source-in";
  g.fillStyle = "#fbffff"; g.fillRect(0, 0, d.w, d.h);
  return (d.white = c);
}

// Loading every sprite, then rigging it
export function loadCast(list = ALL) {
  // (asked for twice while it's on its way, both get the same one)
  return Promise.all(list.map((d) => (d.coming ||= new Promise((done) => {
    d.img.onload = () => { rig(d); done(); };
    d.img.onerror = () => {
      d.base = d.scratch = canvasOf(d.w, d.h);
      d.sg = d.scratch.getContext("2d", { willReadFrequently: true });
      d.parts = [];
      done();
    };
    d.img.src = d.src;
  }).finally(() => { d.coming = null; }))));
}
