// The championship: five home WOOPERs against five visiting ones, fourth down, one play left. Loaded only when it's asked
// for (PLAY on Home's menu, the ball by the pond, the Menu, "touchdown" in the terminal, or ?bowl). One scene with a home
// team and an away team; which is which comes from the site it's played on (or ?bowl=mi, ?bowl=tx). Everything in it is
// worked out from the time, t: who's where is in js/bowl-play.js
import { sprite, recoat, loadCast, WOOPER, QUAGSIRE, LAPRAS, SWABLU, WINGULL, ALTARIA, PELIPPER, MAGIKARP } from "./cast.js";
import { ROSTER, star, ballAt, cupAt, mouthOf, eye, loose, slow, GOAL, SNAP, HIT, LOOSE, LEAP, THROW, CROUCH, CATCH, LAND, CUP, TOSS, OFFER, SHAKE, GLAD, SHOW, PACE, CHASE } from "./bowl-play.js";
import { load, tape, record, mix as desk } from "./bowl-sound.js";

const { PI, sin, cos, min, max, abs, floor, round, pow, sqrt } = Math, TAU = PI * 2;
const cl = (v, a = 0, b = 1) => max(a, min(b, v)), part = (t, a, b) => cl((t - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k;
const soft = (k) => k * k * (3 - 2 * k), out = (k) => 1 - (1 - k) ** 3, into = (k) => k * k;
const rnd = (i, k = 0) => { const v = sin(i * 127.1 + k * 311.7) * 43758.5453; return v - floor(v); };
const root = document.documentElement, calm = matchMedia("(prefers-reduced-motion: reduce)");

/* ---------- The two teams ---------- */
// (a colour in, a colour out: WOOPER's blues to burnt orange, as light or dark as they were)
const RUST = [[20, 8, 4], [118, 50, 4], [191, 87, 0], [240, 140, 52], [255, 206, 150]];
function rust(r, g, b) {
  if (!(b > r + 14 && g > r - 6 && b > 60)) return [r, g, b];
  const l = (0.3 * r + 0.59 * g + 0.11 * b) / 255, k = cl((l - 0.12) / 0.8) * 4, i = min(3, floor(k)), f = k - i;
  return RUST[i].map((v, q) => v + (RUST[i + 1][q] - v) * f);
}
// (as bright as the pond shows its own, which is brighter than the art it's made from)
const bright = (turn) => (r, g, b) => { const l = 0.3 * r + 0.59 * g + 0.11 * b, k = l < 40 ? 1 : 1.75; const c = [r, g, b].map((v) => cl(l + (v - l) * k, 0, 255)); return turn ? turn(...c) : c; };
const TEAMS = {
  mi: { name: "MICHIGAN", ink: "#ffcb05", ink2: "#1f5fae", zone: "#123c73", shell: ["#12386e", "#1d5196", "#0a2347"], stripe: "#ffcb05", bar: "#ffcb05", works: ["#ffcb05", "#ffe48a", "#4f9bff", "#a9d2ff"], turn: null },
  tx: { name: "TEXAS", ink: "#ff9a45", ink2: "#ffffff", zone: "#a34a00", shell: ["#f4f1ea", "#ffffff", "#c9c2b4"], stripe: "#bf5700", bar: "#8f979d", works: ["#ff8a2b", "#ffb870", "#ffffff", "#e06a10"], turn: rust },
};
export const homeOf = () => { const q = new URLSearchParams(location.search).get("bowl"); return q === "mi" || q === "tx" ? q : root.dataset.town === "tx" ? "tx" : "mi"; };

// Copies of the pond's own puppets, so its WOOPER and QUAGSIRE keep their colours
const copy = (d, file) => sprite(file, d.crop, { eyes: d.eyes.map((e) => [...e]), pad: d.pad, pose: (st) => { const P = d.pose(st); if (P.gillL) { P.gillL.r += (st.flop || 0) + (st.swing || 0) + (st.armL || 0); P.gillR.r += (st.swing || 0) - (st.flop || 0) + (st.armR || 0); P.tail.r += st.wag || 0; if (st.far) P.gillR.sx = 1 + st.far; } return P; },
  parts: d.parts.map(({ name, z, pivot, poly, cut, patch, copy, fade, tint, parent }) => JSON.parse(JSON.stringify({ name, z, pivot, poly, cut, patch, copy, fade, tint, parent }))) });
let players = null;
function cast() {
  return players ||= (async () => {
    const mi = copy(WOOPER, "wooper.png"), tx = copy(WOOPER, "wooper.png"), ref = copy(QUAGSIRE, "quagsire.png"), crowd = [LAPRAS, SWABLU, ALTARIA, MAGIKARP, WINGULL, PELIPPER];
    await loadCast([mi, tx, ref, ...crowd.filter((d) => !d.base)]);
    // (a picture that didn't arrive: no game, and it can be asked for again)
    if (![mi, tx, ref].every((d) => d.base)) { players = null; return null; }
    for (const [d, turn] of [[mi, bright()], [tx, bright(rust)], [ref, bright()]]) { recoat(d, turn); d.skin = d.skin.map((c) => `rgb(${turn(...c.match(/\d+/g).map(Number)).map(round)})`); }
    // (the referee's shirt)
    const g = (ref.coat || ref.base).getContext("2d"); g.save(); g.globalCompositeOperation = "source-atop";
    g.beginPath(); g.moveTo(96, 214); g.quadraticCurveTo(186, 250, 262, 206); g.lineTo(300, 338); g.quadraticCurveTo(200, 372, 88, 338); g.closePath(); g.clip();
    g.fillStyle = "#f4f4ee"; g.fillRect(40, 180, 300, 200); g.fillStyle = "#1b2028"; for (let x = 62; x < 320; x += 42) g.fillRect(x, 180, 21, 200);
    g.restore();
    return { mi, tx, ref, crowd: crowd.filter((d) => d.base) };
  })();
}

/* ---------- The stage: painted small, then every cell shaded with a character, the way the pond is ---------- */
const GLYPHS = " .:-+=*%#/\\|_", FINE = 4; // (FINE: how much sharper the painting is than the characters over it)
const VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
const FRAG = `precision highp float;
uniform sampler2D art, set; uniform vec2 cell, grid, size, field, hills; uniform float skyline;
float hash(vec2 v){ v = mod(v, 289.); return fract(sin(dot(v, vec2(12.9898, 78.233))) * 43758.5453); }
float lum(vec3 c){ return dot(c, vec3(.3,.59,.11)); }
void main(){
  // (the characters go along with the field, or with the hills above it, so they don't crawl over the picture as it moves)
  vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y), by = (p.y < skyline ? hills : field) / cell, c = floor(p / cell - by), f = p / cell - by - c, at = c + by;
  vec3 ink = texture2D(art, p / cell / grid).rgb;
  vec3 a = texture2D(art, (at + vec2(.25, .25)) / grid).rgb, b = texture2D(art, (at + vec2(.75, .25)) / grid).rgb;
  vec3 d = texture2D(art, (at + vec2(.25, .75)) / grid).rgb, e = texture2D(art, (at + vec2(.75, .75)) / grid).rgb;
  float l = lum((a + b + d + e) * .25), gx = lum(b) + lum(e) - lum(a) - lum(d), gy = lum(d) + lum(e) - lum(a) - lum(b), g = length(vec2(gx, gy)), n;
  n = l < .1 ? 0. : clamp(floor(l * 7.4 + hash(c) * 1.6 - .5), 0., 8.);
  float on = texture2D(set, vec2((n + f.x) / ${GLYPHS.length}., f.y)).a;
  // (the picture stays sharp and bright. The characters lie softly over it: none in the dark, and none on an outline)
  float show = smoothstep(.2, .36, l) * (1. - smoothstep(.1, .3, g)) * .6;
  gl_FragColor = vec4(mix(ink, l > .62 ? ink * .91 : min(ink * 1.22 + .04, 1.), on * show), 1.);
}`;
function makeStage(cellCss) {
  const canvas = document.createElement("canvas"), gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, stencil: false });
  const small = document.createElement("canvas"), g = small.getContext("2d"), set = g.setTransform.bind(g);
  g.setTransform = (a, b, c, d, e, f) => set(a * FINE, b * FINE, c * FINE, d * FINE, e * FINE, f * FINE); // (painted in half cells, whatever it's made of)
  canvas.className = "bowl__stage"; canvas.setAttribute("aria-hidden", "true");
  const s = { canvas: canvas, small, g, w: 0, h: 0, field: [0, 0], hills: [0, 0], skyline: 0 };
  let u = null, tex = [];
  if (gl) {
    const build = (kind, src) => { const x = gl.createShader(kind); gl.shaderSource(x, src); gl.compileShader(x); return x; }, prog = gl.createProgram();
    gl.attachShader(prog, build(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, build(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, "p"); gl.vertexAttribPointer(gl.getAttribLocation(prog, "p"), 2, gl.FLOAT, false, 0, 0);
    u = (n) => gl.getUniformLocation(prog, n);
    tex = [gl.LINEAR, gl.LINEAR].map((how, i) => {
      gl.activeTexture(gl.TEXTURE0 + i); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, how], [gl.TEXTURE_MAG_FILTER, how], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      return t;
    });
    gl.uniform1i(u("art"), 0); gl.uniform1i(u("set"), 1);
  }
  s.fit = () => {
    const W = innerWidth, H = innerHeight, dpr = min(2, devicePixelRatio || 1), cw = max(4, round(min(cellCss, W < 760 ? 5 : 9) * dpr / 2) * 2), ch = cw * 2;
    canvas.width = round(W * dpr); canvas.height = round(H * dpr);
    const cols = Math.ceil(canvas.width / cw), rows = Math.ceil(canvas.height / ch);
    s.cw = cw; s.w = cols * 2; s.h = rows * 4; small.width = s.w * FINE; small.height = s.h * FINE;
    if (!gl) return;
    const set = document.createElement("canvas"), t = set.getContext("2d"); set.width = cw * GLYPHS.length; set.height = ch;
    t.font = `700 ${round(cw * 1.66)}px "JetBrains Mono", ui-monospace, Consolas, monospace`; t.textAlign = "center"; t.textBaseline = "middle"; t.fillStyle = "#fff";
    [...GLYPHS].forEach((c, i) => t.fillText(c, (i + 0.5) * cw, ch * 0.54));
    gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(u("cell"), cw, ch); gl.uniform2f(u("grid"), cols, rows); gl.uniform2f(u("size"), canvas.width, canvas.height);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex[1]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, set);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[0]);
  };
  s.show = () => { if (gl) { const k = s.cw / 2; gl.uniform2f(u("field"), s.field[0] * k, s.field[1] * k); gl.uniform2f(u("hills"), s.hills[0] * k, s.hills[1] * k); gl.uniform1f(u("skyline"), s.skyline * k); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, small); gl.drawArrays(gl.TRIANGLES, 0, 3); } };
  s.end = () => { canvas.remove(); gl?.getExtension("WEBGL_lose_context")?.loseContext(); };
  s.fit();
  return s;
}
// The pond as it is right now with nobody on it: its own scenery, and the clouds that are passing
function backdrop() {
  const wash = document.querySelector(".pond-wash"), pond = document.querySelector(".pond"), c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true });
  c.width = wash.width; c.height = wash.height; g.imageSmoothingEnabled = false; g.drawImage(wash, 0, 0);
  const W = wash.clientWidth || innerWidth, k = c.width / W, box = wash.getBoundingClientRect(), z = box.width / W || 1;
  for (const el of document.querySelectorAll(".clouds canvas")) { const r = el.getBoundingClientRect(); try { g.drawImage(el, ((r.left - box.left) / z) * k, ((r.top - box.top) / z - innerHeight * 0.06) * k, (r.width / z) * k, (r.height / z) * k); } catch { /* not painted yet */ } }
  const row = +pond?.dataset.waterRow * 2;
  return { c, bank: row > 0 && row < c.height ? row : round(c.height * 0.77) };
}

const hump = (k) => sin(cl(k) * PI);

/* ---------- The painting ---------- */
const box = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const poly = (g, c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
// Fireworks: [when, how far across, how high, how big, colour, kind]
const SHELLS = [[15.15,0.3,0.2,1,0,0],[15.6,0.72,0.26,0.9,2,1],[16.05,0.18,0.3,0.85,3,0],[16.45,0.56,0.15,1.15,1,2],[16.9,0.84,0.2,0.95,0,0],[17.2,0.32,0.17,1.05,2,1],[17.65,0.64,0.24,0.9,1,0],[18.2,0.16,0.2,1,0,2],[18.7,0.8,0.16,1.05,3,0],[19.2,0.45,0.2,1.1,0,1]], ROUND = 4.4;
function works(g, w, h, t, ink) {
  const u = h / 450 * (w < h ? 0.8 : 1.1), dot = 2; // (a character to a spark)
  for (const [i, [at, X, Y, big, c, kind]] of SHELLS.entries()) for (const more of [0, ROUND, 2 * ROUND]) {
    let v = t - at - more; if (i < 3 && more) v = -9; if (t > 27 && more) v = ((t - at - more) % (ROUND * 2) + ROUND * 2) % (ROUND * 2);
    if (v < -0.7 || v > 2) continue;
    const x = X * w, y = Y * h;
    if (v < 0) { const k = 1 + v / 0.7; for (let j = 0; j < 5; j++) { const q = max(0, k - j * 0.03); box(g, j ? "#c98a4a" : "#fff0c0", x + round(sin(q * 9) * 1.5), mix(h * 0.62, y, out(q)), dot, dot * (j ? 1 : 1.5)); } continue; }
    const n = kind === 1 ? 40 : 104, r = 98 * u * big;
    for (let s = 0; s < n; s++) {
      const a = s * 2.39996, far = kind === 1 ? 1 : sqrt((s + 0.5) / n), long = 1.15 + rnd(s, i) * 0.6; if (v > long) continue;
      const k = out(min(1, v / 1.05)), drop = (kind === 2 ? 34 : 15) * u * v * v;
      for (let q = 0; q < (kind === 2 ? 5 : 3); q++) {
        const kk = out(min(1, max(0, v - q * 0.05) / 1.05)), px = x + cos(a) * r * far * kk, py = y + sin(a) * r * far * kk * (kind === 1 ? 0.55 : 0.94) + drop * (1 - q * 0.1);
        if (v > long * 0.72 && (s + floor(t * 12)) % 3 === 0) continue;
        box(g, q === 0 && k < 0.5 ? "#fffbe8" : ink[(c + (s % 3 === 0 && kind !== 1 ? 1 : 0)) % 4], px, py, dot, dot);
      }
    }
  }
}
function letters(g, text, x, y, size, t, ink, back) {
  g.font = `800 ${round(size)}px "JetBrains Mono", ui-monospace, monospace`; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.lineJoin = "round";
  const wide = size * 0.61, x0 = x - ((text.length - 1) * wide) / 2;
  [...text].forEach((c, i) => {
    const at = i * 0.05, k = part(t, at, at + 0.16); if (k <= 0) return;
    // (dropped in from close up, flat when it lands, then jumping in a wave)
    const hit = hump(part(t, at + 0.14, at + 0.32)), wave = max(0, sin(t * 7.5 - i * 0.55)) * part(t, 0.75, 1), big = mix(2.6, 1, into(k)), X = x0 + i * wide, Y = y - (1 - into(k)) * size * 0.9 - wave * size * 0.2;
    g.save(); g.translate(X, Y); g.rotate((1 - k) * (i % 2 ? 0.5 : -0.5)); g.scale(big * (1 + hit * 0.24), big * (1 - hit * 0.34 + wave * 0.08));
    g.strokeStyle = "#0b1b2f"; g.lineWidth = size * 0.24; g.strokeText(c, 0, size * 0.05); g.fillStyle = back; g.fillText(c, 0, size * 0.08); g.fillStyle = ink; g.fillText(c, 0, 0); g.restore();
  });
}
// A helmet, in WOOPER's own measure: the shell over the top of its head, its gills out through the sides, and a bar
function helmet(g, d, team) {
  const [a, b, c] = team.shell, line = "#10151f", head = d.parts.find((p) => p.name === "head"), m = d.last?.head || {}, [px, py] = head.pivot;
  g.save(); g.translate(px, py + (m.dy || 0)); g.rotate(m.r || 0); g.translate(-px, -py);
  g.lineJoin = g.lineCap = "round";
  const shell = () => { g.beginPath(); g.moveTo(150, 142); g.quadraticCurveTo(116, 118, 116, 82); g.bezierCurveTo(118, -4, 180, -22, 242, -22); g.bezierCurveTo(312, -22, 364, 14, 366, 92); g.quadraticCurveTo(366, 126, 346, 148); g.lineTo(338, 122); g.quadraticCurveTo(346, 62, 318, 48); g.quadraticCurveTo(254, 30, 194, 44); g.quadraticCurveTo(168, 56, 172, 108); g.closePath(); };
  shell(); g.fillStyle = a; g.fill(); g.save(); g.clip();
  g.fillStyle = c; g.fillRect(100, 84, 90, 80); g.fillRect(338, 84, 40, 80);
  g.fillStyle = b; g.beginPath(); g.ellipse(196, 6, 44, 15, -0.35, 0, TAU); g.fill();
  g.fillStyle = team.stripe; g.beginPath(); g.moveTo(240, -30); g.lineTo(276, -30); g.quadraticCurveTo(290, 10, 286, 60); g.lineTo(254, 60); g.quadraticCurveTo(256, 10, 240, -30); g.fill();
  g.restore(); shell(); g.strokeStyle = line; g.lineWidth = 8; g.stroke();
  // (the bar goes under the chin, so there's room for a ball)
  for (const [ink, wide] of [[line, 17], [team.bar, 9]]) { g.strokeStyle = ink; g.lineWidth = wide; g.beginPath(); g.moveTo(160, 134); g.quadraticCurveTo(178, 192, 262, 196); g.quadraticCurveTo(330, 192, 346, 140); g.stroke(); }
  g.restore();
}
function football(g, x, y, r, a, spin = 0) {
  g.save(); g.translate(x, y); g.rotate(a);
  g.fillStyle = "#2a1208"; g.beginPath(); g.ellipse(0, 0, r * 1.14, r * 0.74, 0, 0, TAU); g.fill();
  g.fillStyle = "#a4511f"; g.beginPath(); g.ellipse(0, 0, r, r * 0.6, 0, 0, TAU); g.fill();
  g.fillStyle = "#cf7434"; g.beginPath(); g.ellipse(-r * 0.08, -r * 0.24, r * 0.64, r * 0.2, 0, 0, TAU); g.fill();
  const v = sin(spin), f = cos(spin); g.fillStyle = "#fff6e6"; for (const s of [-1, 1]) g.fillRect(s * r * 0.66 - r * 0.06, -r * 0.42, r * 0.13, r * 0.84);
  if (f > -0.2) { g.fillRect(-r * 0.34, v * r * 0.4 - r * 0.05, r * 0.68, r * 0.11); for (const q of [-0.24, 0, 0.24]) g.fillRect(q * r - r * 0.04, v * r * 0.4 - r * 0.16, r * 0.08, r * 0.32); }
  g.restore();
}
// (somebody's gold cup: made up)
function trophy(g, x, y, s, a, sq = 1) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(s * (2 - sq), s * sq); g.lineJoin = "round";
  const dark = "#4a2a08", gold = "#ffc93c", low = "#d08c1e", lit = "#fff0a8";
  g.lineWidth = 0.13; g.strokeStyle = dark; for (const q of [-1, 1]) { g.beginPath(); g.ellipse(q * 0.3, -0.62, 0.15, 0.16, 0, 0, TAU); g.stroke(); } g.lineWidth = 0.06; g.strokeStyle = gold; for (const q of [-1, 1]) { g.beginPath(); g.ellipse(q * 0.3, -0.62, 0.15, 0.16, 0, 0, TAU); g.stroke(); }
  const cup = [[-0.3, -0.84], [0.3, -0.84], [0.24, -0.5], [0.08, -0.36], [0.08, -0.2], [0.26, -0.14], [0.26, 0], [-0.26, 0], [-0.26, -0.14], [-0.08, -0.2], [-0.08, -0.36], [-0.24, -0.5]];
  poly(g, gold, cup); g.strokeStyle = dark; g.lineWidth = 0.05; g.stroke(); poly(g, low, [[0.1, -0.81], [0.27, -0.81], [0.22, -0.52], [0.07, -0.4]]); box(g, lit, -0.2, -0.78, 0.08, 0.26); box(g, dark, -0.22, -0.12, 0.44, 0.09);
  football(g, 0, -1, 0.25, -0.35); g.restore();
}
function paint(S, T, t, art) {
  const { g, w, h } = S, { home, away, H, A, ref, crowd } = T, wide = w > h, px = w / innerWidth, size = min(h * 0.2, w * 0.215);
  // (G: how far down the picture the grass is at each depth; near: how much bigger things are there)
  const yTop = h * 0.585, front = h * 0.8, G = (z) => h * mix(0.655, 0.785, z), near = (z) => mix(0.92, 1.08, z), ground = G(0.5), on = t < 0.35 ? 0 : t < 0.62 ? 0.5 : 1, dim = part(t, 0, 0.5);
  const top = min(3.2, (ground - h * 0.02) / size - 0.35), low = (ground - h * 0.55) / size, [cx, cy, z] = eye(t, wide, low, top), sk = slow(t), tick = sk * 12;
  // (a knock shakes it: the flop most, and the catch, the somersault and the cup a little)
  let shake = 0; for (const [at, much] of [[HIT, 0.009], [7.96, 0.01], [CATCH, 0.008], [LAND, 0.026], [CUP, 0.008]]) if (t > at && t < at + 0.7) shake += h * much * Math.exp((at - t) * 6) * cos((t - at) * 52);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.imageSmoothingEnabled = true; g.clearRect(0, 0, w, h);
  // the whole picture moves, and comes closer, with what's going on
  const midX = w * 0.5, across = shake * 0.4, drop = h * mix(0.55, 0.47, cl((z - 1) * 2.4)) - (ground - size * cy) * z + shake;
  g.setTransform(z, 0, 0, z, midX - midX * z + across, drop);
  const X = (x, z = 0.5) => midX + (x - cx) * size * near(z), seen = w / z / size / 2 + 1;
  // the pond's own hills, trees and tower, further off than the field
  const k = 1.25 * w / art.c.width, slide = part(cx, -3.5, 11.5) * 0.25 * w;
  const now = { z, x: midX - midX * z + across + z * (midX - cx * size), y: drop, far: midX - midX * z + across - slide * z }, was = T.was; T.was = now; S.skyline = drop + yTop * z;
  if (was && was.w === w && t > was.t && t - was.t < 0.2) { const more = z / was.z - 1, dy = (now.y - was.y) + (h / 2 - was.y) * more, df = (now.far - was.far) + (midX - was.far) * more; S.field = [S.field[0] + (now.x - was.x) + (midX - was.x) * more, S.field[1] + dy]; S.hills = [S.hills[0] + df, S.hills[1] + dy]; }
  now.w = w; now.t = t;
  g.imageSmoothingEnabled = false;
  const up = yTop + h * 0.02 - art.bank * k;
  if (up > 0) g.drawImage(art.c, 0, 0, art.c.width, 1, -slide, -h * 2, art.c.width * k, up + h * 2 + 1);
  g.drawImage(art.c, 0, 0, art.c.width, art.bank, -slide, up, art.c.width * k, art.bank * k);
  // (dimmed in two goes, so the crowd, in between, is only half as dark as the hills)
  const dusk = (much) => { g.fillStyle = `rgb(${T.day ? "12 24 74" : "7 16 42"} / ${(T.day ? 0.54 : 0.24) * dim * much})`; g.fillRect(-w, -h * 2, w * 3, h * 2.62); };
  dusk(0.72);
  // the crowd along the far side
  const mood = t < 4.9 ? 0.25 : t < CROUCH ? 1 : t < 12.6 ? 0.12 : t < 17.5 ? 1.5 : t < GLAD ? 0.5 : 1.5;
  crowd.forEach((d, i) => { for (const lap of [-1, 0, 1]) {
    const x = -1.9 + i * 1.32 + lap * 8.2; if (abs(x - cx) > seen + 0.5) continue; const who = d, s = size * (who === LAPRAS ? 0.86 : who === ALTARIA ? 0.74 : 0.54) / who.h, hop = abs(sin(sk * (3.4 + rnd(i) * 1.6) + i * 2)) * 0.17 * mood, sit = 1 - 0.7 * hop + 0.1 * mood * max(0, 0.12 - hop);
    g.save(); g.translate(X(x), yTop + h * 0.035 - hop * size); g.scale((x > cx ? -s : s) / sit, s * sit); g.translate(-who.w / 2, -who.h); who.draw(g, { t: tick, ph: tick * 0.5, flap: 0, fold: 1, walk: null }); g.restore();
  } });
  dusk(0.28);
  // fireworks go off behind the trees' tops, over the hills
  if (t > 14.3) works(g, w, h, t, home.works);
  // the lights: two poles, and what they light, in flat steps
  for (const [i, q] of [[0, 0.13], [1, 0.9]]) {
    const x = w * q, y = h * (wide ? 0.13 : 0.2), s = h * 0.012, lit = on > i * 0.5;
    if (lit) for (const [far, a] of [[0.46, 0.07], [0.3, 0.08], [0.17, 0.1]]) poly(g, `rgb(255 246 208 / ${a})`, [[x - s * 4, y], [x + s * 4, y], [x + w * far * (i ? -0.5 : 1.2), front], [x - w * far * (i ? 1.2 : 0.5), front]]);
    box(g, "#151d2b", x - s * 0.7, y, s * 1.4, yTop - y + h * 0.02); box(g, "#3a475c", x - s * 0.7, y, s * 0.5, yTop - y + h * 0.02);
    box(g, "#151d2b", x - s * 5, y - s * 3.2, s * 10, s * 5.6); for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) box(g, lit ? (r + c) % 2 ? "#fffbe6" : "#fff0b4" : "#4b566a", x - s * 4.4 + c * s * 2.3, y - s * 2.7 + r * s * 2.5, s * 1.9, s * 2);
  }
  // the grass
  const lit = on * 0.5 + 0.5, turf = lit > 0.9 ? ["#3b8a4a", "#337c43"] : lit > 0.7 ? ["#2f7a41", "#296e3b"] : ["#1e5236", "#1a4a32"], L = (x, q) => midX + (x - cx) * size * near(q);
  const y0 = yTop + h * 0.03, band = (c, a, b) => poly(g, c, [[L(a, 0), y0], [L(b, 0), y0], [L(b, 1), front], [L(a, 1), front]]);
  for (let i = floor((cx - seen - 1) / 0.9); i * 0.9 < cx + seen + 1; i++) band(turf[((i % 2) + 2) % 2], i * 0.9, (i + 1) * 0.9 + 0.02);
  band(home.zone, GOAL, 12.4);
  for (let i = -4; i < 19; i++) { const x = GOAL - i * 0.9; if (i && abs(x - cx) < seen + 1) band("#dcebd8", x - 0.02, x + 0.02); }
  // (the way it's drawn on for television: where the play starts, and how far it is for a first down)
  { const k = part(t, 1, 1.5) * (1 - part(t, 9, 9.5)); if (k > 0) { g.globalAlpha = k; band("#4c9bff", -0.045, 0.045); band("#ffd21f", 1.755, 1.845); g.globalAlpha = 1; } }
  band("#ffffff", GOAL - 0.045, GOAL + 0.045); band("#ffffff", 12.36, 12.44);
  g.save(); g.beginPath(); g.rect(-w, y0, w * 3, front - y0); g.clip();
  g.font = `800 ${round(size * 0.44)}px "JetBrains Mono", ui-monospace, monospace`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = home.ink; g.save(); g.translate(L(10.7, 0.62), mix(y0, front, 0.62)); g.scale(home.name.length > 6 ? 0.98 : 1.3, 0.62); g.fillText(home.name, 0, 0); g.restore();
  g.font = `400 ${round(size * 0.22)}px "Young Serif", Georgia, serif`; g.fillStyle = "#dcebd8"; for (let i = 2; i < 19; i += 2) { const x = GOAL - i * 0.9; if (abs(x - cx) < seen + 1) g.fillText(String(i > 10 ? 100 - i * 5 : i * 5), L(x, 0.9), mix(y0, front, 0.9)); }
  g.restore();
  box(g, "#f2f7ee", -w, y0 - h * 0.005, w * 3, max(1, h * 0.006)); box(g, "#f2f7ee", -w, front - h * 0.008, w * 3, h * 0.008); box(g, "#5b4630", -w, front, w * 3, h * 0.011); box(g, "#2f2620", -w, front + h * 0.011, w * 3, h * 0.005);
  // the posts
  { const x = X(12.9), y = ground - h * 0.02, s = size; for (const [c, d] of [["#6b4a08", 0.045], ["#ffd23f", 0.024]]) { box(g, c, x - s * d, y - s * 0.62, s * d * 2, s * 0.62); box(g, c, x - s * 0.42 - s * d, y - s * 0.62 - s * d, s * 0.84 + s * d * 2, s * d * 2); for (const q of [-0.42, 0.42]) box(g, c, x + s * q - s * d, y - s * 1.75, s * d * 2, s * 1.14); } }

  /* the players */
  const shadow = (x, y, z, r) => { g.fillStyle = "rgb(6 26 22 / 0.42)"; g.beginPath(); g.ellipse(X(x, z), G(z) + size * 0.02, size * near(z) * r * (1 - min(0.6, y * 0.3)), size * 0.065, 0, 0, TAU); g.fill(); };
  function player(d, p, team, at) {
    const flat = p.flat || 0, big = size * near(p.z), s = big / d.h, x = X(p.x, p.z), y = G(p.z); shadow(p.x, p.y, p.z, 0.32 + 0.2 * flat);
    g.save(); g.translate(x, y - (p.y + 0.3 * flat) * big); g.scale(p.dir, 1); g.rotate(p.rot);
    // (turning about its feet, but lying on its middle)
    g.translate(0, 0.42 * big * flat); g.scale(s * p.sx, s * p.sy); g.translate(-232, -d.h);
    if (p.reach) p.st.far = 0.75 * p.reach;
    d.draw(g, { t: tick * 1.4, ...p.st, ...loose(at, t, p) }); helmet(g, d, team);
    const eyes = p.cry ? d.eyes.map(([ex, ey]) => { const [a, b] = d.point(ex + (ex > 250 ? 12 : -12), ey + 8, "head"), lx = (a - 232) * s * p.sx, ly = (b - d.h) * s * p.sy + 0.42 * big * flat, c = cos(p.rot), n = sin(p.rot); return [x + p.dir * (lx * c - ly * n), y - (p.y + 0.3 * flat) * big + lx * n + ly * c]; }) : [];
    if (p.mouth > 0) {
      const m = d.last?.head || {}; g.translate(232, 205 + (m.dy || 0)); g.rotate(m.r || 0); g.translate(-232, -205);
      const r = p.mouth; g.fillStyle = "#1b1b22"; g.beginPath(); g.ellipse(266, 134, 20 + 32 * r, 26 + 26 * r, 0.12, 0, TAU); g.fill(); g.fillStyle = "#7c2f3f"; g.beginPath(); g.ellipse(266, 135, 14 + 30 * r, 20 + 24 * r, 0.12, 0, TAU); g.fill(); g.fillStyle = "#e07f86"; g.beginPath(); g.ellipse(266, 154 + 10 * r, 12 + 22 * r, 9 + 10 * r, 0.1, 0, TAU); g.fill();
      if (t >= CATCH && t < 15.05) football(g, 263, 145, 52, -0.25);
    }
    g.restore();
    // (tears, each falling from the eye and splashing)
    for (const [e, [ex, ey]] of eyes.entries()) for (let i = 0; i < 2; i++) {
      const v = ((t + p.cry * 0.37 + i * 0.65 + e * 0.3) % 1.3) / 0.7, k = e ? 1 : -1, q = big * 0.034, tx = ex + k * big * 0.12 * min(v, 1), ty = mix(ey, max(ey, y), into(min(1, v))) - big * 0.1 * hump(v / 0.6) * (v < 0.6 ? 1 : 0); if (v > 1.5) continue;
      if (v < 1) { box(g, "#1d5f9e", tx - q, ty - q * 1.5, q * 2, q * 3); box(g, "#8fd4ff", tx - q * 0.6, ty - q * 1.1, q * 1.2, q * 2.2); } else for (const n of [-1, 1]) box(g, "#9ed6ff", tx + n * big * (0.03 + 0.1 * (v - 1)) - q * 0.5, ty - big * 0.06 * hump((v - 1) * 2), q, q);
    }
  }
  // QUAGSIRE, in the end zone
  { const armsUp = soft(part(t, 13.8, 14.1)) * (1 - soft(part(t, 17.2, 17.6))), x = 12.6, s = size * 1.1 / ref.h, hop = t > 13.8 && t < 17.3 ? abs(sin(t * 7)) * 0.16 : 0; if (abs(x - cx) < seen + 1) {
    g.save(); g.translate(X(x, 0), G(0) - h * 0.012 - hop * size); g.scale(-s, s); g.translate(-ref.w / 2, -ref.h);
    ref.draw(g, { t: tick, up: armsUp, reach: 0.05 });
    if (armsUp >= 0.3) { const p = ref.parts.find((q) => q.name === "arm"); g.save(); g.translate(128, 196); g.scale(-1, 1); g.rotate((1 - armsUp) * 1.3 + 0.1); g.translate(-p.pivot[0], -p.pivot[1]); g.drawImage(p.coat || p.canvas, p.bx, p.by); g.restore(); }
    // (its cap)
    g.fillStyle = "#10151f"; g.beginPath(); g.ellipse(190, 22, 74, 34, 0.12, PI, TAU); g.fill(); g.fillRect(118, 18, 150, 12); g.fillStyle = "#f4f4ee"; for (const q of [150, 186, 222]) g.fillRect(q, -6, 12, 24);
    g.restore(); } }
  const all = ROSTER.map((who) => ({ who, p: who.at(t) })).sort((a, b) => a.p.z - b.p.z), hp = all.find((q) => q.who.star).p;
  // a ring on the grass under whoever it's all about: the passer, then the star
  { const a = part(t, 5.35, 5.6) * (1 - part(t, THROW, THROW + 0.2)), b = part(t, THROW + 0.1, THROW + 0.4) * (1 - part(t, 11, 11.3)), p = a ? all.find((q) => q.who === ROSTER[3]).p : hp; if (a || b) { g.globalAlpha = a || b; g.strokeStyle = home.ink; g.lineWidth = size * 0.035; g.beginPath(); g.ellipse(X(p.x, p.z), G(p.z) + size * 0.02, size * (0.5 + 0.03 * sin(t * 8)), size * 0.1, 0, 0, TAU); g.stroke(); g.globalAlpha = 1; } }
  const b = ballAt(t, top), ball = size * (b?.fly ? 0.18 : 0.16);
  if (b?.x != null) {
    if (!b.tuck) shadow(b.x, b.y, b.z, 0.12);
    if (b.fly) for (let i = 5; i > 0; i--) { const q = ballAt(max(THROW, t - i * (t > CROUCH ? 0.09 : 0.035)), top); if (q?.x != null) { g.fillStyle = `rgb(255 244 214 / ${0.32 - i * 0.05})`; g.beginPath(); g.ellipse(X(q.x), ground - q.y * size, ball * (0.95 - i * 0.11), ball * (0.52 - i * 0.07), q.a, 0, TAU); g.fill(); } }
  }
  const pass = () => football(g, X(b.x, b.z), G(b.z) - b.y * size * near(b.z), ball, b.a, b.spin);
  let passed = b?.x == null;
  for (const { who, p } of all) { if (!passed && p.z > b.z) { passed = true; pass(); } if (abs(p.x - cx) < seen + 0.6) player(who.home ? H : A, p, who.home ? home : away, who.at); }
  if (!passed) pass();
  // the swipe that misses
  { const ap = ROSTER[8].at(t), k = part(t, 11.6, 12.07); if (k > 0 && k < 1) for (let i = 0; i < 3; i++) { g.strokeStyle = ["#ffffff", "#d7ecff", "#a8cdee"][i]; g.lineWidth = max(1.5, size * 0.03); g.beginPath(); g.arc(X(ap.x + 0.12), ground - (ap.y + 0.62) * size, size * (0.62 + i * 0.09), -1.5 + k * 1.1, -1.5 + k * 1.1 + 0.9 * sin(k * PI)); g.stroke(); } }
  // little stars: a ring of them at the catch, and a few each time the two of them shake
  const ring = (x, y, k, n, far) => { if (k > 0 && k < 1) for (let i = 0; i < n; i++) { const a = i / n * TAU, r = size * (0.42 + 0.62 * out(k)) * far, s = size * 0.03 * (1 - k * 0.7) * (i % 2 ? 1 : 1.7); box(g, i % 2 ? "#ffffff" : home.ink, X(x) + cos(a) * r - s, ground - y * size + sin(a) * r * 0.86 - s, s * 2, s * 2); } };
  { const [mx, my] = mouthOf(star(CATCH)); ring(mx, my, part(t, CATCH, 12.85), 14, 1); for (const at of [SHAKE + 0.1, SHAKE + 0.52, SHAKE + 0.94]) ring(9.11, 0.8, part(t, at, at + 0.42), 8, 0.28); ring(-0.05, 0.6, part(t, HIT, HIT + 0.3), 10, 1.1); }
  // running: the air going by, and dust off every step
  if (t > 8.8 && t < 10.4) { const go = part(t, 8.8, 9.2) * (1 - part(t, 10.25, 10.4)); for (let i = 0; i < 26; i++) { const long = size * (0.35 + rnd(i, 61) * 0.9) * go, x = X(cx + seen) - ((rnd(i, 62) * seen * 2 * size + t * size * (7 + rnd(i, 63) * 5)) % (seen * 2 * size)), y = ground - size * (0.06 + rnd(i, 64) * 1.75); box(g, `rgb(236 248 255 / ${0.22 + 0.4 * rnd(i, 65)})`, x, y, long, max(1.2 / z, size * 0.02)); } }
  const puff = (x, y, r, c, a, z = 0.5) => { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.arc(X(x, z), G(z) - y * size, r * size, 0, TAU); g.fill(); g.globalAlpha = 1; };
  for (const [at, from, to, rate] of [[ROSTER[4].at, 5.1, 6, PACE], [ROSTER[4].at, 7, 10.4, PACE], [ROSTER[8].at, 7.5, 10.4, CHASE], [ROSTER[7].at, LOOSE, LEAP, CHASE]]) for (let i = max(0, floor((t - 0.4 - from) * rate / PI) - 1), n = i + 5; i < n; i++) { const when = PI * Math.ceil(from * rate / PI) / rate + i * PI / rate, v = (t - when) / 0.34; if (when > to || v <= 0 || v >= 1) continue; const q = at(when); if (q.y > 0.3) continue; for (const s of [0, 1]) puff(q.x - 0.24 - v * (0.2 + 0.24 * s), 0.05 + v * (0.12 + 0.16 * s), 0.05 + 0.07 * v, s ? "#c9b48a" : "#8a6d45", 0.8 * (1 - v), q.z); }
  // coming down: a ring of dust along the ground, and lumps of the field going up
  for (const [at, x, n, big] of [[HIT, -0.05, 16, 0.5], [7.1, -0.9, 10, 0.35], [7.96, -4.3, 24, 0.6], [LAND, 10.1, 54, 1], [12.75, 8.4, 22, 0.6], [13.81, 10.55, 14, 0.4], [13.95, 13, 16, 0.45]]) {
    const v = t - at; if (v <= 0 || v > 1.3) continue; const k = v / 0.75;
    if (k < 1) for (let i = 0; i < 20 * big + 6; i++) { const s = i % 2 ? 1 : -1; puff(x + s * (0.62 * big + out(k) * (0.35 + rnd(i, 66) * 1.4) * big), 0.02 + hump(k) * 0.3 * rnd(i, 67) * big, (0.035 + rnd(i, 68) * 0.07) * (0.6 + big * 0.5) * (1 - k * 0.5), i % 3 ? "#cbb68c" : "#9c8058", 0.85 * (1 - k)); }
    for (let i = 0; i < n; i++) { const a = (rnd(i) - 0.5) * 3.2, up2 = (2 + rnd(i, 2) * 3.4) * (0.55 + big * 0.5), y = up2 * v - 5.2 * v * v; if (y < 0) continue; const s = size * (0.024 + rnd(i, 3) * 0.042) * (0.6 + big * 0.5); g.save(); g.translate(X(x + a * v * 1.5 * (0.5 + big * 0.5)), ground - y * size); g.rotate(v * 9 + i); box(g, ["#6fd077", "#2f7a41", "#7a5a38", "#a37a4a"][i % 4], -s, -s, s * 2, s * 2); g.restore(); }
  }
  // the cup
  { const c = cupAt(t); if (c) {
    const cw = X(c.x, c.z), ch = G(c.z) - c.y * size * near(c.z); trophy(g, cw, ch, size * 0.58, c.a, c.sq);
    const f = part(t, CUP, CUP + 0.55); if (f > 0 && f < 1) for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, r = size * (0.35 + 0.5 * out(f)), s = size * 0.03 * (1.4 - f); box(g, i % 2 ? "#fff6c4" : "#ffc93c", cw + cos(a) * r, ch - size * 0.3 + sin(a) * r * 0.8, s * 2, s * 2); }
  } }

  /* the water, and all of it again upside down in it */
  g.setTransform(1, 0, 0, 1, 0, 0);
  const edge = round(drop + (front + h * 0.016) * z);
  if (edge < h) {
    const rows = art.c.height - art.bank, kk = 1.25 * z * w / art.c.width; g.imageSmoothingEnabled = false;
    g.drawImage(art.c, 0, art.bank + rows * 0.1, art.c.width, rows * 0.9, midX - midX * z - slide * z, edge, art.c.width * kk, max(h - edge, rows * kk * 0.6));
    g.fillStyle = `rgb(7 20 48 / ${(T.day ? 0.4 : 0.2) * dim})`; g.fillRect(0, edge, w, h - edge);
    const tall = h - edge, from = min(edge, round(tall * 2.6)), strip = 2, m = T.mirror; if (m.width !== w || m.height !== from) { m.width = w; m.height = max(1, from); }
    const mg = T.mg; mg.globalCompositeOperation = "copy"; mg.drawImage(S.small, 0, (edge - from) * FINE, w * FINE, from * FINE, 0, 0, w, from);
    g.imageSmoothingEnabled = true;
    for (let y = 0; y < tall; y += strip) { const q = y / tall, sy = from * (1 - pow(q, 0.92)) - strip; if (sy < 0) break; g.globalAlpha = (0.56 - 0.26 * q); const off = sin(y * 0.55 / px * 0.5 + t * 3.2) * (0.6 + q * 3.4); g.drawImage(m, 0, sy, w, strip * 1.6, off, edge + y, w, strip); }
    g.globalAlpha = 1; for (let i = 0; i < 26; i++) { const y = edge + tall * (0.05 + rnd(i, 7) * 0.95), long = w * (0.008 + rnd(i, 8) * 0.018) * (0.6 + (y - edge) / tall), x = ((rnd(i, 9) * w * 1.2 + t * 6 * (rnd(i, 3) - 0.3)) % (w * 1.1) + w * 1.1) % (w * 1.1) - w * 0.05; box(g, i % 4 ? "rgb(190 222 255 / 0.4)" : "rgb(255 244 200 / 0.55)", x, y, long, max(1, round(h / 450))); }
  }
  if (t > 13.9 && t < 15.9) { const k = part(t, 15.6, 15.9); g.globalAlpha = 1; letters(g, "TOUCHDOWN!", w / 2, h * (wide ? 0.33 : 0.36) - into(k) * h * 0.5, min(w * 0.152, h * 0.26), t - 13.9, home.ink, home.ink2); }
}

// One of their faces, for the scoreboard and what's said
function face(d, team) {
  const c = document.createElement("canvas"), g = c.getContext("2d"); c.width = 176; c.height = 136;
  if (team) { g.scale(0.44, 0.44); g.translate(-41, 40); d.draw(g, { t: 0 }); helmet(g, d, team); }
  else { g.scale(0.5, 0.5); g.translate(-10, 32); d.draw(g, { t: 0, up: 0, reach: 0 }); g.fillStyle = "#10151f"; g.beginPath(); g.ellipse(190, 22, 74, 34, 0.12, PI, TAU); g.fill(); g.fillRect(118, 18, 150, 12); g.fillStyle = "#f4f4ee"; for (const q of [150, 186, 222]) g.fillRect(q, -6, 12, 24); }
  return c;
}

/* ---------- What's heard ---------- */
// [when, what, and whether it's the crowd changing]
export const cues = ({ k, play, crowd, song }) => {
  // (a foot down, every time one is: see stride)
  const steps = (rate, from, to, vol, pitch, not) => { const all = []; for (let i = Math.ceil(from * rate / PI); i * PI / rate < to; i++) { const at = i * PI / rate; if (!(at > not[0] && at < not[1])) all.push([at, () => { play("step", vol, { rate: pitch + (i % 2) * 0.12, from: 0.08, pan: (i % 2) * 0.2 - 0.1 }); k.thud(96, 0, 0.1, 0.06); }]); } return all; };
  const air = (vol, rate = 1) => play("throw", vol, { rate, from: 0.2 * rate }), hit = (vol, rate = 1) => play("thud", vol, { rate, from: 0.17 });
  const cry = (who = "wooper") => k.play("cry", who);
  return [[0.01, () => crowd(0.34, 0.9), 1], [0.35, () => play("lights", 0.45, { pan: -0.5 })], [0.62, () => play("lights", 0.5, { rate: 0.92, pan: 0.5 })], [0.85, () => cry()],
    [2.5, () => crowd(0.5, 1.4), 1], [3.5, () => play("whistle", 0.32, { long: 0.34 })], [4.08, () => cry()], [4.55, () => cry()],
    // the snap, and the two lines running into each other
    [SNAP, () => { air(0.5, 1.3); crowd(0.75, 0.5); }, 1], [HIT, () => { hit(0.9, 0.92); k.tap(0, 2100, 0.03, 0.5); k.thud(70, 0, 0.5, 0.18); }], [HIT + 0.05, () => hit(0.6, 1.2)], [5.3, () => play("catch", 0.4, { from: 0.1, rate: 1.1 })],
    ...[5.7, 6.15, 6.6, 7.05, 7.5].map((at, i) => [at, () => { hit(0.24, 1.15 + (i % 3) * 0.12); k.tap(0, 1700 + i * 130, 0.02, 0.2); }]),
    // the drums come in as it looks for somebody, and stop dead at the crouch
    [6.3, () => play("drums", 0.5, { from: 0.55, long: CROUCH - 6.4 })], ...steps(PACE, 5.1, 6, 0.3, 1.05, [99, 99]), ...steps(CHASE, LOOSE, LEAP, 0.5, 0.86, [99, 99]), ...steps(PACE, 8.9, CROUCH, 0.5, 1.05, [99, 99]), ...steps(CHASE, 9, CROUCH, 0.26, 0.9, [99, 99]),
    [LOOSE, () => hit(0.55, 1.1)], [7.2, () => cry()], [LEAP, () => air(0.8, 0.95)], [7.96, () => { hit(0.8, 1); k.thud(52, 0, 0.6, 0.25); }],
    [8.5, () => air(1, 0.85)], [THROW, () => { play("throw", 0.7, { rate: 1.3, from: 0.3 }); crowd(0.85, 0.5); }, 1],
    [CROUCH, () => { crowd(0.06, 0.5, 500); play("gasp", 0.6); }, 1], ...[10.7, 10.82, 11.33, 11.45, 11.9, 12.02].map((at, i) => [at, () => k.thud(50, 0, i % 2 ? 0.26 : 0.42, 0.16)]), [11.01, () => air(0.5, 0.8)], [11.63, () => air(0.85, 1.05)],
    [CATCH, () => { play("catch", 1, { from: 0.1 }); k.thud(74, 0, 0.5, 0.16); k.glass(1568, 0.03, 1.1, 0.16); k.glass(2093, 0.1, 1.2, 0.1); }], [12.75, () => hit(0.45, 1.12)],
    [LAND, () => { hit(1, 0.86); k.thud(44, 0, 1, 0.4); }], [13.45, () => { play("roar", 1, { from: 0.35 }); crowd(0.5, 1.2); }, 1], [13.85, () => play("whistle", 0.5, { long: 0.3 })], [14.17, () => play("whistle", 0.6, { from: 0.05 })],
    [14.9, song],
    ...[0, ROUND, 2 * ROUND].flatMap((more) => SHELLS.map(([at, X, , big], i) => [at + more, () => { if (more && i < 3) return; play(i % 2 ? "boom" : "crack", (0.5 - more * 0.025) * big, { rate: 0.82 + rnd(i, 71) * 0.3, pan: X * 1.4 - 0.7 }); k.thud(40, 0, 0.34 * big, 0.4); }])),
    ...[CUP, TOSS + 0.6].map((at, i) => [at, () => { const v = i ? 0.5 : 1; k.tap(0, 3100, 0.02, 0.7 * v); k.thud(150, 0, 0.35 * v, 0.06); k.glass(1175, 0, 1.6, 0.34 * v); k.glass(1760, 0.01, 1.9, 0.2 * v); k.glass(2637, 0.02, 1.4, 0.12 * v); }]), [TOSS, () => air(0.5, 1.1)],
    // the handshake: the crowd hushes for it, then claps
    [18, () => crowd(0.22, 1.5), 1], [18.6, () => cry()], [OFFER, () => cry()], ...[0, 0.42, 0.84].map((v) => [SHAKE + v, () => { play("step", 0.5, { rate: 1.3, from: 0.08 }); k.glass(1318 + v * 600, 0, 0.7, 0.07); }]), [SHAKE + 0.3, () => { play("roar", 0.5, { from: 0.6, rate: 1.05 }); crowd(0.5, 0.8); }, 1],
    [27, () => crowd(0.3, 4), 1], [34, () => crowd(0.16, 6), 1], [42, () => crowd(0, 8), 1]];
};
// On from the start if the browser allows it: it does after any click or key, so when it was typed for, but not from a link
function makeSound(tune, told) {
  let ac = null, game = null, quiet = false, now = -1;
  const may = () => navigator.userActivation?.hasBeenActive !== false;
  const begin = (late) => { if (ac) { ac.close(); ac = game = null; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC || !may()) return told(false); ac = new AC(); game = desk(ac, ac.destination, tape, tune, cues); game.all.gain.value = quiet ? 0 : 1; if (late) game.to(now, true); ac.onstatechange = () => told(on()); told(on()); };
  const on = () => !!ac && !quiet && ac.state !== "suspended", rest = () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); };
  document.addEventListener("visibilitychange", rest);
  return {
    begin, to(t) { now = t; game?.to(t); },
    flip() { if (!ac) { quiet = false; begin(true); return; } if (ac.state === "suspended") { quiet = false; ac.resume(); } else quiet = !quiet; game.all.gain.setTargetAtTime(quiet ? 0 : 1, ac.currentTime, 0.03); told(on()); },
    end() { document.removeEventListener("visibilitychange", rest); if (ac) { ac.onstatechange = null; ac.close(); } ac = game = null; },
  };
}

/* ---------- Playing it ---------- */
// How fast its clock goes: slower where there's most to see (about 30 seconds in all)
const RATE = [[0, 1], [SNAP, 0.8], [THROW, 0.9], [CROUCH, 0.86], [12.6, 0.72], [13.85, 0.84], [18, 0.95], [22, 0.88], [GLAD, 1]];
export const rateAt = (t) => RATE.findLast((r) => t >= r[0])[1];
let live = null, dressed = null;
const style = () => dressed ||= new Promise((r) => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = new URL("../css/bowl.css", import.meta.url).href; l.onload = l.onerror = r; document.head.append(l); });
// (js/term.js: while the last letters are still being typed)
export const ready = () => { style(); cast(); load(); };
// Until the page has loaded and a run of frames has come on time (or it's taking too long)
function steady(me) {
  return new Promise((done) => { const from = performance.now(); let was = from, good = 0; const look = (now) => { good = document.readyState === "complete" && now - was < 26 ? good + 1 : 0; was = now; if (me.gone || good > 12 || now - from > 3000) done(); else requestAnimationFrame(look); }; requestAnimationFrame(look); });
}
export const playing = () => !!live;
export async function play(winner = homeOf()) {
  if (live) return;
  const hero = document.querySelector(".hero"), me = live = { gone: false }, home = TEAMS[winner], away = TEAMS[winner === "tx" ? "mi" : "tx"], was = document.activeElement;
  const over = document.createElement("div");
  over.className = "bowl"; over.setAttribute("role", "dialog"); over.setAttribute("aria-modal", "true"); over.setAttribute("aria-label", "National championship"); over.dataset.home = winner;
  const side = (team, n, face) => `<div class="bowl__side" style="--team:${team.ink}"><canvas data-face="${face}" aria-hidden="true"></canvas><b>${team.name}</b><span>${n}</span></div>`, row = (team, all) => `<tr style="--team:${team.ink}"><th scope="row">${team.name}</th>${all.map((n) => `<td>${n}</td>`).join("")}</tr>`;
  over.innerHTML = `<div class="bowl__score" hidden>${side(home, 32, "h")}${side(away, 37, "a")}<p class="bowl__down"><em>4TH & 10</em><span>0:06</span></p></div>
    <div class="bowl__say"><canvas data-face="a" aria-hidden="true"></canvas><p><span class="sr-only" aria-live="polite"></span><span aria-hidden="true"><span></span><i></i></span></p><button type="button">Skip</button></div>
    <div class="bowl__end" style="--ink:${home.ink}" hidden><p class="bowl__final">Final score</p><h2>${home.name} WINS</h2>
      <table><thead><tr><th scope="col"><span class="sr-only">Team</span></th><th scope="col">1</th><th scope="col">2</th><th scope="col">3</th><th scope="col">4</th><th scope="col">T</th></tr></thead><tbody>${row(home, [7, 10, 7, 14, 38])}${row(away, [14, 7, 10, 6, 37])}</tbody></table>
      <div class="bowl__mvp"><canvas data-face="h" aria-hidden="true"></canvas><p><b>Star of the game: WOOPER</b>1 catch, 50 yards, 1 touchdown</p></div>
      <div class="bowl__go"><button type="button" data-rematch>Replay</button><button type="button" data-pond>Back to pond</button></div></div>
    <button class="bowl__sound" type="button">Play sound</button>`;
  const [score, say, end, loud] = over.children, heard = say.querySelector(".sr-only"), [typed, rest] = say.querySelector("[aria-hidden] span").parentNode.children, who = say.querySelector("canvas"), points = score.querySelector("span"), clock = score.querySelector("p span"), down = score.querySelector("em");
  let S = null, sound = null, raf = 0, rested = false, covered = 0, played = false, write = null, art = null, T = null, t = 0, last = 0, rate = 1, said = -1, since = 0;
  function leave() {
    if (me.gone) return; me.gone = true; cancelAnimationFrame(raf); clearTimeout(covered); live = null;
    removeEventListener("keydown", key, true); removeEventListener("resize", refit); calm.removeEventListener("change", again);
    sound?.end(); S?.end(); over.remove(); delete root.dataset.bowl;
    if (rested) document.dispatchEvent(new CustomEvent("pond-rest", { detail: false }));
    was?.focus?.({ preventScroll: true });
  }
  me.leave = leave;
  function key(e) {
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); leave(); return; }
    // (Tab goes round the buttons that are showing, and the pond's own keys rest)
    if (e.key === "Tab") { const all = [...over.querySelectorAll("button")].filter((b) => b.offsetWidth), i = all.indexOf(document.activeElement); e.preventDefault(); all[(i + (e.shiftKey ? -1 : 1) + all.length) % all.length]?.focus(); }
    if (!["Enter", " "].includes(e.key)) e.stopPropagation();
  }
  say.querySelector("button").onclick = leave; end.querySelector("[data-pond]").onclick = leave; end.querySelector("[data-rematch]").onclick = () => again();
  addEventListener("keydown", key, true); over.addEventListener("wheel", (e) => e.preventDefault(), { passive: false }); over.addEventListener("touchmove", (e) => e.preventDefault(), { passive: false });
  over.style.visibility = "hidden"; document.body.append(over);
  const styled = style();
  const [all] = await Promise.all([cast(), styled, Promise.race([load(), new Promise((r) => setTimeout(r, 2500))]), ...['800 40px "JetBrains Mono"', '400 40px "Young Serif"'].map((f) => document.fonts?.load(f).catch(() => 0))]);
  if (me.gone) return;
  document.querySelector(".greet .greet__hello button")?.click(); // (its opening, if that was still going)
  const wash = document.querySelector(".pond-wash");
  if (!hero || !wash?.width || !all) { leave(); return; }
  art = backdrop(); S = makeStage(7);
  const mirror = document.createElement("canvas");
  T = { home, away, H: all[winner], A: all[winner === "tx" ? "mi" : "tx"], ref: all.ref, crowd: all.crowd, day: root.dataset.theme === "light", mirror, mg: mirror.getContext("2d") };
  const faces = { h: face(T.H, home), a: face(T.A, away), r: face(all.ref) }, show = (c, f) => { c.width = faces[f].width; c.height = faces[f].height; c.getContext("2d").drawImage(faces[f], 0, 0); };
  for (const c of over.querySelectorAll("[data-face]")) show(c, c.dataset.face);
  if (!root.dataset.side || root.dataset.side === "pond") { document.dispatchEvent(new CustomEvent("pond-rest", { detail: true })); rested = true; }
  over.prepend(S.canvas); sound = makeSound(new Promise((r) => { write = () => r(load().then(() => record(winner, tape))); }), (on) => { loud.textContent = on ? "Mute" : "Play sound"; }); loud.onclick = () => sound.flip();
  // Everything it will need is painted once where nobody sees it, and it waits for the page to finish loading, so nothing stops it once it's going
  for (const at of [1, 3.6, 5.3, 7.6, 8.55, 9.6, 11.9, 12.4, 13.5, 15, 16.8, 20, 23.2, 26]) { paint(S, T, at, art); S.show(); }
  if (!calm.matches) sound.begin();
  await steady(me); if (me.gone) return;
  write(); over.style.visibility = ""; root.dataset.bowl = ""; say.querySelector("button").focus({ preventScroll: true });
  covered = setTimeout(() => { root.dataset.bowl = "over"; }, 600);
  const LINES = [[0, "", "a"], [0.5, `${away.name} WOOPER wants to battle!`, "a"], [2.6, "Last play of the game. 10 yards to go.", "r"], [4, "Ready... set...", "h"], [SNAP - 0.05, "HIKE!", "h"], [LOOSE, `${away.name} WOOPER used BODY SLAM!`, "a"], [7.7, "But it missed!", "a"], [THROW - 0.1, `${home.name} WOOPER used LONG THROW!`, "h"], [CROUCH, "...", "h"], [CATCH, "CHOMP!", "h"], [13.85, "TOUCHDOWN!", "r"], [15, "It's super effective!", "h"], [CUP, `${home.name} WOOPER got the TROPHY!`, "h"], [18.1, `${away.name} WOOPER is out of tissues.`, "a"], [OFFER, `${home.name} WOOPER held out a gill.`, "h"], [SHAKE, "Good game!", "a"], [GLAD, `${away.name} WOOPER feels better!`, "a"]];
  function words() {
    const i = LINES.findLastIndex(([at]) => t >= at), now = performance.now();
    if (i !== said) { said = i; since = now; heard.textContent = LINES[i][1]; rest.textContent = LINES[i][1]; typed.textContent = ""; say.style.setProperty("--ink", { h: home.ink, a: away.ink, r: "#f4f4ee" }[LINES[i][2]]); show(who, LINES[i][2]); say.style.visibility = i ? "" : "hidden"; }
    // (typed out, with the letters still to come holding their places)
    const line = LINES[i][1], n = me.held != null ? line.length : min(line.length, floor((now - since) / 20)); if (typed.textContent.length !== n) { typed.textContent = line.slice(0, n); rest.textContent = line.slice(n); } say.classList.toggle("is-said", n === line.length);
    score.hidden = t < 0.9; const pts = t >= 14.4 ? 38 : t >= 14.2 ? 32 + floor((t - 14.2) * 30) : 32; if (points.textContent !== String(pts)) { points.textContent = pts; score.classList.toggle("is-up", t >= 14.4); }
    const c = `0:0${Math.ceil(6 * (1 - part(t, SNAP, CATCH - 0.2)))}`; if (clock.textContent !== c) clock.textContent = c; const d = t < 13.85 ? "4TH & 10" : "FINAL"; if (down.textContent !== d) { down.textContent = d; clock.hidden = d === "FINAL"; }
    const done = t >= SHOW || me.still; if (end.hidden === done) { end.hidden = !done; say.hidden = done; if (done) end.querySelector(calm.matches ? "[data-pond]" : "[data-rematch]").focus({ preventScroll: true }); else say.querySelector("button").focus({ preventScroll: true }); } if (done) score.hidden = true;
  }
  const draw = () => { paint(S, T, t, art); S.show(); };
  function frame(now) { if (me.gone) return; raf = requestAnimationFrame(frame); const dt = last ? min(50, now - last) / 1000 : 0; last = now; if (me.held != null) t = me.held; else { rate += (rateAt(t) - rate) * min(1, dt * 8); t += dt * rate; } words(); draw(); if (me.held == null) sound.to(t); }
  function again() {
    cancelAnimationFrame(raf); last = 0; said = -1; me.still = calm.matches; end.querySelector("[data-rematch]").hidden = me.still;
    // (with motion turned down: the catch, held still, and how it ended)
    loud.hidden = me.still; if (me.still) { sound.end(); t = CATCH + 0.07; words(); draw(); return; }
    t = 0; me.held = null; T.was = null; S.field = [0, 0]; S.hills = [0, 0]; if (played) sound.begin(); played = true; raf = requestAnimationFrame(frame);
  }
  function refit() { S.fit(); draw(); }
  addEventListener("resize", refit); calm.addEventListener("change", again);
  again();
}
// (for the checks: hold it at a moment, or let it go on from there)
export const hold = (t) => { if (live) live.held = t; };
// Asked for in the address: once the pond has something on it
export async function arrive() {
  for (let i = 0; i < 80; i++) { const c = document.querySelector(".pond-wash"); if (c?.width > 20 && c.getContext("2d").getImageData(c.width >> 1, c.height >> 1, 1, 1).data[3] && document.querySelector(".pond")?.dataset.waterRow) break; await new Promise((r) => setTimeout(r, 100)); }
  return play();
}
