// The secret championship: the home WOOPER against the visiting one, fourth down, three seconds left. Loaded only
// when it's asked for ("touchdown" in the terminal, or ?bowl). One scene with a home team and an away team; which is
// which comes from the site it's played on (or ?bowl=mi, ?bowl=tx). Everything in it is worked out from the time, t
import { sprite, recoat, loadCast, WOOPER, QUAGSIRE, LAPRAS, SWABLU, WINGULL, ALTARIA, PELIPPER, MAGIKARP } from "./cast.js";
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
const copy = (d, file) => sprite(file, d.crop, { eyes: d.eyes.map((e) => [...e]), pad: d.pad, pose: (st) => { const P = d.pose(st); if (P.gillL) { P.gillL.r += (st.flop || 0) + (st.swing || 0); P.gillR.r += (st.swing || 0) - (st.flop || 0); P.tail.r += st.wag || 0; } return P; },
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

/* ---------- Who's where, at t ---------- */
// x: along the field, y: up off the grass, both in WOOPERs. The goal line's at 9
const GOAL = 9, CATCH = 8.95, LAND = 10, SHOW = 15, TOP = 1.5;
// (the puppets' own clock: slow while it's slow)
const slow = (t) => (t < 7 ? t : 7 + (min(t, 9.25) - 7) * 0.24 + max(0, t - 9.25));
const hump = (k) => sin(cl(k) * PI), still = () => ({ x: 0, y: 0, sx: 1, sy: 1, rot: 0, dir: 1, mouth: 0, st: {} });
// (squashed by k, and as much wider as it's shorter)
const squash = (p, k) => { p.sy = 1 - k; p.sx = 1 + k * 0.72; };
// a run: a bounce to every step, down flat on each foot and long in between
const PACE = 15.5, CHASE = 17.5;
function stride(p, t, lean, rate = PACE) { const ph = t * rate; p.st.walk = ph; p.y = pow(abs(sin(ph)), 0.85) * 0.26; p.rot = lean + sin(ph) * 0.07; squash(p, 0.13 * cos(ph * 2)); }
// shaken by a knock at `at`, and settling
const wobble = (t, at, much, fast = 26) => (t > at ? much * Math.exp((at - t) * 3.4) * sin((t - at) * fast) : 0);
function homeAt(t) {
  const p = still();
  if (t < 4) { squash(p, 0.03 * sin(t * 6)); p.st.blink = t > 3.42 && t < 3.54; if (t > 3.55) { const ph = t * 13; p.st.walk = ph; p.rot = sin(ph) * 0.05; p.st.tilt = 0.1; } return p; }
  // (a wind-up, and a whack with its tail)
  if (t < 4.5) { const w = soft(part(t, 4, 4.17)), k = out(part(t, 4.17, 4.32)), back = soft(part(t, 4.32, 4.5)); p.rot = (0.42 * w - 1.02 * k) * (1 - back) + 0.2 * back; squash(p, (0.3 * w - 0.48 * k) * (1 - back)); p.y = 0.34 * hump(part(t, 4.18, 4.44)); p.st.wag = (-0.7 * w + 1.9 * k) * (1 - back); return p; }
  if (t < 7) {
    const k = t - 4.5; p.x = 7.95 * (k * k + 0.9 * k) / (2.5 * 2.5 + 0.9 * 2.5); stride(p, t, 0.24 + 0.05 * k);
    // (right over the top of the other one, in a somersault)
    const h = part(t, 4.96, 5.56); if (h > 0 && h < 1) { p.y = 1.42 * 4 * h * (1 - h); p.rot = 0.2 + TAU * soft(part(h, 0.16, 0.9)); p.st.walk = null; squash(p, h < 0.4 ? -0.34 * (1 - h / 0.4) : 0.2 * part(h, 0.4, 0.7) * (1 - part(h, 0.8, 1))); }
    const d = t - 5.56; if (d > 0 && d < 0.2) squash(p, 0.38 * hump(d / 0.2));
    return p;
  }
  if (t < 7.65) { const k = part(t, 7, 7.18), d = soft(part(t, 7.16, 7.46)); p.x = 7.95 + 0.1 * out(k); p.rot = 0.34 * (1 - k) - 0.1 * d; squash(p, 0.46 * d + (d > 0.9 ? 0.02 * sin(t * 90) : 0)); p.st.tilt = -0.16 * d; p.st.lift = -0.4 * d; return p; }
  if (t < CATCH) { const k = part(t, 7.65, CATCH), up = out(k); p.x = mix(8.05, 8.95, k); p.y = TOP * up; squash(p, -0.52 * (1 - part(k, 0.04, 0.8)) + 0.05 * k); p.rot = 0.2 * hump(k); p.st.tilt = -0.2; p.mouth = soft(part(t, 8, 8.6)); p.st.lift = 0.25 * k; p.st.walk = t * 7; return p; }
  if (t < 9.25) { const k = part(t, CATCH, 9.25); p.x = 8.95; p.y = TOP; squash(p, 0.3 * hump(k * 1.4) - 0.14 * hump((k - 0.45) * 1.8)); p.st.tilt = -0.2 + 0.26 * k; p.mouth = 1 - part(k, 0, 0.12) * 0.42; p.st.lift = 0.25 + wobble(t, CATCH, 0.9, 34); p.st.wag = wobble(t, CATCH, 0.6, 30); return p; }
  if (t < LAND) { const k = part(t, 9.25, LAND); p.x = mix(8.95, 10, k); p.y = TOP * (1 - k * k); p.rot = 1.5 * soft(part(k, 0.05, 0.8)); squash(p, -0.2 * k); p.mouth = 0.58; p.st.lift = 0.3; p.st.walk = t * 18; return p; }
  // (on its front, flat as a pancake, and up off it twice)
  if (t < 11.55) { const k = part(t, LAND, 10.75), a = part(t, 10.12, 10.46), b = part(t, 10.46, 10.66); p.x = 10 + 0.62 * out(k); p.rot = 1.5 + wobble(t, LAND, 0.12); p.flat = 1; p.mouth = 0.58; p.y = 0.42 * hump(a) + 0.13 * hump(b); const q = 0.52 * hump(part(t, LAND - 0.02, 10.14)) + 0.26 * hump(part(t, 10.44, 10.56)) - 0.16 * hump(a); p.sx = 1 - q; p.sy = 1 + q * 0.62; p.st.lift = wobble(t, LAND, 0.8, 30); p.st.wag = wobble(t, LAND, 0.9, 24); return p; }
  if (t < 12) { const k = part(t, 11.55, 12), c = part(k, 0, 0.3); p.x = 10.62; p.rot = 1.5 * (1 - soft(part(k, 0.2, 0.9))); p.y = 0.75 * hump(part(k, 0.22, 1)); p.flat = 1 - part(k, 0.2, 0.9); squash(p, 0.24 * hump(c) - 0.2 * hump(part(k, 0.25, 0.8))); return p; }
  p.x = 10.62; squash(p, 0.34 * hump(part(t, 12, 12.2)) + 0.03 * sin(t * 7)); p.st.tilt = t > 12.75 && t < 13.25 ? -0.2 : 0;
  // (the cup comes down on it)
  if (t > 13.25) squash(p, 0.44 * hump(part(t, 13.25, 13.5)) - 0.16 * hump(part(t, 13.46, 13.66)));
  if (t > 13.7) { const h = ((t - 13.7) * 1.75) % 1, up = part(h, 0.18, 0.86), beat = floor((t - 13.7) * 1.75) % 2 ? 1 : -1; p.y = 0.4 * hump(up); squash(p, h < 0.18 ? 0.26 * hump(h / 0.18) : -0.14 * hump(up)); p.rot = beat * 0.16 * hump(up); p.st.mood = "happy"; }
  return p;
}
function awayAt(t) {
  const p = still(); p.x = 2.3; p.dir = -1;
  if (t < 4.45) { squash(p, 0.03 * sin(t * 6 + 1)); p.st.blink = t > 2.62 && t < 2.74; if (t > 2.75 && t < 3.3) { p.rot = sin(t * 22) * 0.06; p.st.lift = 0.3; p.st.tilt = 0.08; } return p; }
  // (it goes for a tackle, all of it, and WOOPER goes over the top)
  if (t < 4.86) { stride(p, t, 0.3); p.x = 2.3 - 0.5 * part(t, 4.45, 4.86); return p; }
  if (t < 5.2) { const k = part(t, 4.86, 5.2); p.x = 1.8 - 0.7 * out(k); p.y = 0.34 * hump(k); p.rot = 1.35 * soft(k); p.flat = k; squash(p, -0.24 * hump(k)); p.st.lift = 0.5; return p; }
  if (t < 5.5) { const k = part(t, 5.2, 5.5); p.x = 1.1; p.rot = 1.35 * (1 - soft(part(k, 0.35, 1))); p.flat = 1 - part(k, 0.35, 1); p.dir = k > 0.62 ? 1 : -1; squash(p, 0.36 * hump(part(k, 0, 0.45))); p.st.lift = wobble(t, 5.2, 0.7); return p; }
  if (t < 7) { const k = part(t, 5.5, 7); stride(p, t, 0.36, CHASE); p.dir = 1; p.x = mix(1.1, 6.75, k * 0.72 + k * k * 0.28); return p; }
  p.dir = 1;
  if (t < 7.85) { const d = soft(part(t, 7.35, 7.75)); p.x = 6.75 + 0.12 * out(part(t, 7, 7.3)); p.rot = 0.3 * (1 - part(t, 7, 7.3)); squash(p, 0.4 * d); p.st.lift = -0.3 * d; return p; }
  if (t < 9.35) { const k = part(t, 7.85, 9.35), s = part(t, 8.2, 8.7); p.x = mix(6.87, 8.1, soft(k)); p.y = 0.86 * 4 * k * (1 - k); p.rot = mix(-0.6, 0.95, soft(s)); squash(p, -0.34 * (1 - part(k, 0, 0.6))); p.st.lift = 0.7 * hump(s); p.st.walk = t * 9; return p; }
  if (t < 12.1) { const k = part(t, 9.35, 9.8), a = part(t, 9.52, 9.82); p.x = 8.1 + 0.4 * out(k); p.rot = mix(0.95, 1.5, out(part(k, 0, 0.3))); p.flat = 1; p.y = 0.24 * hump(a); const q = 0.44 * hump(part(t, 9.33, 9.52)) + 0.16 * hump(part(t, 9.8, 9.92)); p.sx = 1 - q; p.sy = 1 + q * 0.6; p.st.lift = wobble(t, 9.4, 0.7); p.st.wag = wobble(t, 9.4, 0.7, 22); if (t > 11) { p.st.tilt = -0.3 * soft(part(t, 11, 11.3)); p.st.blink = (t * 2.4) % 1 < 0.2; } return p; }
  if (t < 12.5) { const k = part(t, 12.1, 12.5); p.x = 8.5; p.rot = 1.5 * (1 - soft(k)); p.flat = 1 - k; p.y = 0.34 * hump(k); squash(p, -0.14 * hump(k)); return p; }
  p.x = 8.5; squash(p, 0.24 * hump(part(t, 12.5, 12.7)) + 0.03 * sin(t * 6)); p.st.blink = (t > 13.35 && t < 13.5) || (t > 13.68 && t < 13.84); p.st.tilt = t > 13.2 && t < 14.1 ? -0.14 : 0;
  if (t > 14.1) { const h = ((t - 14.1) * 2.6) % 1; p.st.lift = 0.62 * sin(h * TAU); squash(p, 0.1 * sin(h * TAU)); p.y = 0.12 * max(0, sin(h * TAU)); p.clap = h; p.st.mood = "happy"; }
  return p;
}
// Gills and a tail trail behind whatever the rest is doing
function loose(at, t, p) {
  const a = at(t - 0.015), b = at(t - 0.075), v = (k) => (a[k] - b[k]) / 0.06, own = p.dir * (abs(p.rot) > 2 ? 0 : 1);
  return { flop: cl(-v("y") * 0.17, -0.65, 0.8), wag: cl(-v("y") * 0.2 + abs(v("x")) * 0.07 * abs(own), -0.7, 0.9) + (p.st.wag || 0), swing: cl(-v("rot") * 0.05, -0.45, 0.45) - 0.05 * abs(v("x")) * own };
}
const mouthOf = (p) => [p.x + 0.09, p.y + 0.68 * p.sy];
function ballAt(t, top) {
  if (t < 4.2) return t > 1.2 ? { x: -0.52, y: 0.16, a: 0, rest: 1 } : null;
  if (t >= CATCH) {
    if (t < 11.7) return { held: 1 };
    const k = part(t, 11.7, 12.15); return { x: 10.75 - 1.25 * k, y: 0.1 + 0.6 * sin(k * PI) * (1 - k * 0.4), a: k * -9.4, rest: k >= 1 };
  }
  const real = t < 7 ? (t - 4.2) / 2.8 * 0.7 : 0.7 + 0.3 * part(t, 7, CATCH), [mx, my] = mouthOf(homeAt(CATCH)), u = real;
  const x = mix(-0.5, mx, u), y = mix(0.3, my, u) + 4 * (top - 0.9) * u * (1 - u), v = 4 * (top - 0.9) * (1 - 2 * u) + my - 0.3; // (as high as the camera can follow)
  return { x, y, a: -Math.atan2(v, mx + 0.5), spin: slow(t) * 26, fly: 1 };
}
// The camera. Each shot: when it's cut to, how long the swing over to it takes, and what it's on: [x, how high, how close].
// `low` is the height that shows the field, the sky and the water
function eye(t, wide, low, top) {
  const h = homeAt(t), a = awayAt(t), b = () => { const q = ballAt(t, top); return q?.x != null ? q : { x: h.x, y: h.y + 0.6 }; }, near = wide ? 1 : 0.8;
  const SHOTS = [
    [0, 0, () => [1.15, low, mix(0.96, 1.04, soft(part(t, 0, 2.3)))]],
    // in on the two of them, then along with WOOPER, all the way to the end zone
    [2.1, 1.1, () => [1.15, 0.72, wide ? 1.55 : 0.98]], [4.05, 0.7, () => [h.x + (wide ? 0.55 : 0.2), 0.62 + h.y * 0.25, wide ? 1.3 : 0.98]],
    // the crouch, and up with the jump
    [6.9, 0.7, () => [h.x + 0.15, 0.62, 1.7 * near]], [7.65, 0.5, () => [h.x + 0.12, h.y + 0.66, mix(1.7, 2.15, soft(part(t, 7.7, CATCH))) * near]],
    [9.25, 0.75, () => [h.x + (wide ? -0.1 : 0.1), 0.5 + h.y * 0.8, 1.6 * near]], [10.7, 0.8, () => [wide ? 10.1 : 10.6, low, 1.02]],
    // the cup, and back for all of it
    [12.8, 0.8, () => [wide ? 9.95 : 10.62, 1.02, wide ? 1.3 : 1.15]], [14, 1, () => [wide ? 9.75 : 9.6, low, 1]],
  ];
  let i = SHOTS.findLastIndex((s) => t >= s[0]); const [from, swing, on] = SHOTS[max(0, i)], now = on(), k = i > 0 && swing ? soft(part(t, from, from + swing)) : 1;
  if (k >= 1) return now;
  return SHOTS[i - 1][2]().map((v, j) => mix(v, now[j], k));
}

/* ---------- The painting ---------- */
const box = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const poly = (g, c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
// Fireworks: [when, how far across, how high, how big, colour, kind]
const SHELLS = [[12.25, 0.3, 0.2, 1, 0, 0], [12.7, 0.72, 0.26, 0.9, 2, 1], [13.15, 0.18, 0.3, 0.85, 3, 0], [13.55, 0.56, 0.15, 1.15, 1, 2], [14, 0.84, 0.2, 0.95, 0, 0], [14.3, 0.32, 0.17, 1.05, 2, 1], [14.75, 0.64, 0.24, 0.9, 1, 0], [15.3, 0.16, 0.2, 1, 0, 2], [15.8, 0.8, 0.16, 1.05, 3, 0], [16.3, 0.45, 0.2, 1.1, 0, 1]], ROUND = 4.4;
function works(g, w, h, t, ink) {
  const u = h / 450 * (w < h ? 0.8 : 1.1), dot = 2; // (a character to a spark)
  for (const [i, [at, X, Y, big, c, kind]] of SHELLS.entries()) for (const more of [0, ROUND, 2 * ROUND]) {
    let v = t - at - more; if (i < 3 && more) v = -9; if (t > SHOW + 2 && more) v = ((t - at - more) % (ROUND * 2) + ROUND * 2) % (ROUND * 2) - 0.0;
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
  const { g, w, h } = S, { home, away, H, A, ref, crowd } = T, wide = w > h, px = w / innerWidth, size = min(h * 0.235, w * 0.275);
  const yTop = h * 0.6, ground = h * 0.7, front = h * 0.775, on = t < 0.35 ? 0 : t < 0.62 ? 0.5 : 1, dim = part(t, 0, 0.5);
  const top = min(4.4, (ground - h * 0.02) / size + 0.6), low = (ground - h * 0.55) / size, [cx, cy, z] = eye(t, wide, low, top), sk = slow(t), tick = sk * 12;
  // (a knock shakes it: the flop most, and the catch, the somersault and the cup a little)
  let shake = 0; for (const [at, much] of [[CATCH, 0.008], [LAND, 0.026], [13.25, 0.01]]) if (t > at && t < at + 0.7) shake += h * much * Math.exp((at - t) * 6) * cos((t - at) * 52);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.imageSmoothingEnabled = true; g.clearRect(0, 0, w, h);
  // the whole picture moves, and comes closer, with what's going on
  const midX = w * 0.5, across = shake * 0.4, drop = h * mix(0.55, 0.5, cl((z - 1) * 2.4)) - (ground - size * cy) * z + shake;
  g.setTransform(z, 0, 0, z, midX - midX * z + across, drop);
  const X = (x) => midX + (x - cx) * size, seen = w / z / size / 2 + 1;
  // the pond's own hills, trees and tower, further off than the field
  const k = 1.25 * w / art.c.width, slide = part(cx, 0, 10.5) * 0.25 * w;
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
  const mood = t < 3.9 ? 0.25 : t < 7 ? 1 : t < 9.25 ? 0.12 : 1.5;
  crowd.forEach((d, i) => { for (const lap of [0, 1]) {
    const x = -2.7 + i * 1.32 + lap * 7.95 + (lap ? 0.35 : 0); if (abs(x - cx) > seen + 0.5) continue; const who = d, s = size * (who === LAPRAS ? 0.86 : who === ALTARIA ? 0.74 : 0.54) / who.h, hop = abs(sin(sk * (3.4 + rnd(i) * 1.6) + i * 2)) * 0.17 * mood, sit = 1 - 0.7 * hop + 0.1 * mood * max(0, 0.12 - hop);
    g.save(); g.translate(X(x), yTop + h * 0.035 - hop * size); g.scale((x > cx ? -s : s) / sit, s * sit); g.translate(-who.w / 2, -who.h); who.draw(g, { t: tick, ph: tick * 0.5, flap: 0, fold: 1, walk: null }); g.restore();
  } });
  dusk(0.28);
  // fireworks go off behind the trees' tops, over the hills
  if (t > 11.4) works(g, w, h, t, home.works);
  // the lights: two poles, and what they light, in flat steps
  for (const [i, q] of [[0, 0.13], [1, 0.9]]) {
    const x = w * q, y = h * (wide ? 0.13 : 0.2), s = h * 0.012, lit = on > i * 0.5;
    if (lit) for (const [far, a] of [[0.46, 0.07], [0.3, 0.08], [0.17, 0.1]]) poly(g, `rgb(255 246 208 / ${a})`, [[x - s * 4, y], [x + s * 4, y], [x + w * far * (i ? -0.5 : 1.2), front], [x - w * far * (i ? 1.2 : 0.5), front]]);
    box(g, "#151d2b", x - s * 0.7, y, s * 1.4, yTop - y + h * 0.02); box(g, "#3a475c", x - s * 0.7, y, s * 0.5, yTop - y + h * 0.02);
    box(g, "#151d2b", x - s * 5, y - s * 3.2, s * 10, s * 5.6); for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) box(g, lit ? (r + c) % 2 ? "#fffbe6" : "#fff0b4" : "#4b566a", x - s * 4.4 + c * s * 2.3, y - s * 2.7 + r * s * 2.5, s * 1.9, s * 2);
  }
  // the grass
  const lit = on * 0.5 + 0.5, turf = lit > 0.9 ? ["#3b8a4a", "#337c43"] : lit > 0.7 ? ["#2f7a41", "#296e3b"] : ["#1e5236", "#1a4a32"], near = 1.16, far = 0.94, L = (x, q) => midX + (x - cx) * size * mix(far, near, q);
  const y0 = yTop + h * 0.03, band = (c, a, b) => poly(g, c, [[L(a, 0), y0], [L(b, 0), y0], [L(b, 1), front], [L(a, 1), front]]);
  for (let i = floor((cx - seen - 1) / 0.9); i * 0.9 < cx + seen + 1; i++) band(turf[((i % 2) + 2) % 2], i * 0.9, (i + 1) * 0.9 + 0.02);
  band(home.zone, GOAL, 12.4);
  for (let i = -4; i < 10; i++) { const x = GOAL - i * 0.9; if (i && abs(x - cx) < seen + 1) band("#dcebd8", x - 0.02, x + 0.02); }
  band("#ffffff", GOAL - 0.045, GOAL + 0.045); band("#ffffff", 12.36, 12.44);
  g.save(); g.beginPath(); g.rect(-w, y0, w * 3, front - y0); g.clip();
  g.font = `800 ${round(size * 0.44)}px "JetBrains Mono", ui-monospace, monospace`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = home.ink; g.save(); g.translate(L(10.7, 0.62), mix(y0, front, 0.62)); g.scale(home.name.length > 6 ? 0.98 : 1.3, 0.62); g.fillText(home.name, 0, 0); g.restore();
  g.font = `400 ${round(size * 0.22)}px "Young Serif", Georgia, serif`; g.fillStyle = "#dcebd8"; for (let i = 2; i < 12; i += 2) { const x = GOAL - i * 0.9; if (abs(x - cx) < seen + 1) g.fillText(String(i * 5), L(x, 0.86), mix(y0, front, 0.86)); }
  g.restore();
  box(g, "#f2f7ee", -w, y0 - h * 0.005, w * 3, max(1, h * 0.006)); box(g, "#f2f7ee", -w, front - h * 0.008, w * 3, h * 0.008); box(g, "#5b4630", -w, front, w * 3, h * 0.011); box(g, "#2f2620", -w, front + h * 0.011, w * 3, h * 0.005);
  // the posts
  { const x = X(12.9), y = ground - h * 0.02, s = size; for (const [c, d] of [["#6b4a08", 0.045], ["#ffd23f", 0.024]]) { box(g, c, x - s * d, y - s * 0.62, s * d * 2, s * 0.62); box(g, c, x - s * 0.42 - s * d, y - s * 0.62 - s * d, s * 0.84 + s * d * 2, s * d * 2); for (const q of [-0.42, 0.42]) box(g, c, x + s * q - s * d, y - s * 1.75, s * d * 2, s * 1.14); } }

  /* the players */
  const shadow = (x, y, r) => { g.fillStyle = "rgb(6 26 22 / 0.42)"; g.beginPath(); g.ellipse(X(x), ground + size * 0.02, size * r * (1 - min(0.6, y * 0.3)), size * 0.07, 0, 0, TAU); g.fill(); };
  function player(d, p, team, flat = p.flat || 0) {
    const s = size / d.h; shadow(p.x, p.y, 0.32 + 0.2 * flat);
    g.save(); g.translate(X(p.x), ground - (p.y + 0.3 * flat) * size); g.scale(p.dir, 1); g.rotate(p.rot * (flat ? 1 : 1));
    // (turning about its feet, but lying on its middle)
    g.translate(0, 0.42 * size * flat); g.scale(s * p.sx, s * p.sy); g.translate(-232, -d.h);
    d.draw(g, { t: tick * 1.4, ...p.st, ...loose(d === H ? homeAt : awayAt, t, p) }); helmet(g, d, team);
    if (p.mouth > 0) {
      const m = d.last?.head || {}; g.translate(232, 205 + (m.dy || 0)); g.rotate(m.r || 0); g.translate(-232, -205);
      const r = p.mouth; g.fillStyle = "#1b1b22"; g.beginPath(); g.ellipse(266, 134, 20 + 32 * r, 26 + 26 * r, 0.12, 0, TAU); g.fill(); g.fillStyle = "#7c2f3f"; g.beginPath(); g.ellipse(266, 135, 14 + 30 * r, 20 + 24 * r, 0.12, 0, TAU); g.fill(); g.fillStyle = "#e07f86"; g.beginPath(); g.ellipse(266, 154 + 10 * r, 12 + 22 * r, 9 + 10 * r, 0.1, 0, TAU); g.fill();
      if (t >= CATCH && t < 11.7) football(g, 263, 145, 52, -0.25);
    }
    g.restore();
  }
  const hp = homeAt(t), ap = awayAt(t);
  // QUAGSIRE, by the goal line
  { const armsUp = soft(part(t, 10.45, 10.75)), x = 11.72, s = size * 1.16 / ref.h, hop = t > 10.45 ? abs(sin(t * 7)) * 0.16 : 0; if (abs(x - cx) < seen + 1) {
    g.save(); g.translate(X(x), ground - h * 0.03 - hop * size); g.scale(-s, s); g.translate(-ref.w / 2, -ref.h);
    ref.draw(g, { t: tick, up: armsUp, reach: 0.05 });
    if (armsUp >= 0.3) { const p = ref.parts.find((q) => q.name === "arm"); g.save(); g.translate(128, 196); g.scale(-1, 1); g.rotate((1 - armsUp) * 1.3 + 0.1); g.translate(-p.pivot[0], -p.pivot[1]); g.drawImage(p.coat || p.canvas, p.bx, p.by); g.restore(); }
    // (its cap)
    g.fillStyle = "#10151f"; g.beginPath(); g.ellipse(190, 22, 74, 34, 0.12, PI, TAU); g.fill(); g.fillRect(118, 18, 150, 12); g.fillStyle = "#f4f4ee"; for (const q of [150, 186, 222]) g.fillRect(q, -6, 12, 24);
    g.restore(); } }
  const b = ballAt(t, top), ball = size * 0.15;
  if (b?.x != null) {
    shadow(b.x, b.y, 0.12);
    if (b.fly) for (let i = 4; i > 0; i--) { const q = ballAt(max(4.21, t - i * (t > 7 ? 0.09 : 0.035)), top); if (q?.x != null) { g.fillStyle = `rgb(255 244 214 / ${0.3 - i * 0.055})`; g.beginPath(); g.ellipse(X(q.x), ground - q.y * size, ball * (0.9 - i * 0.12), ball * (0.5 - i * 0.07), q.a, 0, TAU); g.fill(); } }
  }
  player(A, ap, away); player(H, hp, home);
  if (b?.x != null) football(g, X(b.x), ground - b.y * size, ball, b.a, b.spin);
  // the swipe that misses
  { const k = part(t, 8.25, 8.72); if (k > 0 && k < 1) for (let i = 0; i < 3; i++) { g.strokeStyle = ["#ffffff", "#d7ecff", "#a8cdee"][i]; g.lineWidth = max(1.5, size * 0.03); g.beginPath(); g.arc(X(ap.x + 0.12), ground - (ap.y + 0.62) * size, size * (0.62 + i * 0.09), -1.5 + k * 1.1, -1.5 + k * 1.1 + 0.9 * sin(k * PI)); g.stroke(); } }
  // the catch: a ring of little stars
  { const k = part(t, CATCH, 9.5); if (k > 0 && k < 1) { const [mx, my] = mouthOf(homeAt(CATCH)), n = 14; for (let i = 0; i < n; i++) { const a = i / n * TAU, r = size * (0.42 + 0.62 * out(k)), s = size * 0.03 * (1 - k * 0.7) * (i % 2 ? 1 : 1.7); box(g, i % 2 ? "#ffffff" : home.ink, X(mx) + cos(a) * r - s, ground - my * size + sin(a) * r * 0.86 - s, s * 2, s * 2); } } }
  // running: the air going by, and dust off every step
  if (t > 4.6 && t < 7.05) { const go = part(t, 4.6, 5) * (1 - part(t, 6.9, 7.05)); for (let i = 0; i < 26; i++) { const long = size * (0.35 + rnd(i, 61) * 0.9) * go, x = X(cx + seen) - ((rnd(i, 62) * seen * 2 * size + t * size * (7 + rnd(i, 63) * 5)) % (seen * 2 * size)), y = ground - size * (0.06 + rnd(i, 64) * 1.75); box(g, `rgb(236 248 255 / ${0.22 + 0.4 * rnd(i, 65)})`, x, y, long, max(1.2 / z, size * 0.02)); } }
  const puff = (x, y, r, c, a) => { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.arc(X(x), ground - y * size, r * size, 0, TAU); g.fill(); g.globalAlpha = 1; };
  for (const [at, from, to, rate] of [[homeAt, 4.55, 7.1, PACE], [awayAt, 5.5, 7.1, CHASE]]) for (let i = 0; i < 24; i++) { const when = PI * Math.ceil(from * rate / PI) / rate + i * PI / rate, v = (t - when) / 0.34; if (when > to || v <= 0 || v >= 1) continue; const q = at(when); if (q.y > 0.3) continue; for (const s of [0, 1]) puff(q.x - 0.24 - v * (0.2 + 0.24 * s), 0.05 + v * (0.12 + 0.16 * s), 0.05 + 0.07 * v, s ? "#c9b48a" : "#8a6d45", 0.8 * (1 - v)); }
  // coming down: a ring of dust along the ground, and lumps of the field going up
  for (const [at, x, n, big] of [[LAND, 10.1, 54, 1], [9.4, 8.4, 22, 0.6], [5.24, 1.1, 14, 0.45], [5.56, homeAt(5.56).x, 10, 0.4], [10.46, 10.55, 14, 0.4]]) {
    const v = t - at; if (v <= 0 || v > 1.3) continue; const k = v / 0.75;
    if (k < 1) for (let i = 0; i < 20 * big + 6; i++) { const s = i % 2 ? 1 : -1; puff(x + s * (0.62 * big + out(k) * (0.35 + rnd(i, 66) * 1.4) * big), 0.02 + hump(k) * 0.3 * rnd(i, 67) * big, (0.035 + rnd(i, 68) * 0.07) * (0.6 + big * 0.5) * (1 - k * 0.5), i % 3 ? "#cbb68c" : "#9c8058", 0.85 * (1 - k)); }
    for (let i = 0; i < n; i++) { const a = (rnd(i) - 0.5) * 3.2, up2 = (2 + rnd(i, 2) * 3.4) * (0.55 + big * 0.5), y = up2 * v - 5.2 * v * v; if (y < 0) continue; const s = size * (0.024 + rnd(i, 3) * 0.042) * (0.6 + big * 0.5); g.save(); g.translate(X(x + a * v * 1.5 * (0.5 + big * 0.5)), ground - y * size); g.rotate(v * 9 + i); box(g, ["#6fd077", "#2f7a41", "#7a5a38", "#a37a4a"][i % 4], -s, -s, s * 2, s * 2); g.restore(); }
  }
  // the cup
  if (t > 12.85) {
    const k = into(part(t, 12.85, 13.25)), headY = (hp.y + 1.05 * hp.sy) * size, sq = t < 13.25 ? 1.1 : 1 - 0.24 * sin(part(t, 13.25, 13.5) * PI) , wob = t < 13.25 ? 0.5 * (1 - k) : 0.16 * sin((t - 13.25) * 13) * max(0, 1 - (t - 13.25) * 1.2) + 0.05;
    trophy(g, X(hp.x + 0.03), mix(-h * 0.2, ground - headY, k), size * 0.62, wob, sq);
    const f = part(t, 13.25, 13.8); if (f > 0 && f < 1) for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, r = size * (0.35 + 0.5 * out(f)), s = size * 0.03 * (1.4 - f); box(g, i % 2 ? "#fff6c4" : "#ffc93c", X(hp.x) + cos(a) * r, ground - headY - size * 0.3 + sin(a) * r * 0.8, s * 2, s * 2); }
  }
  // (clapping: a little tick either side each time its gills meet)
  if (ap.clap != null && ap.clap < 0.3) for (const s of [-1, 1]) for (const q of [-1, 0, 1]) box(g, "#ffffff", X(ap.x + s * (0.56 + ap.clap * 0.3)), ground - (0.86 + q * 0.12) * size, size * 0.06, size * 0.025);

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
  if (t > 10.55 && t < 12.55) { const k = part(t, 12.25, 12.55); g.globalAlpha = 1; letters(g, "TOUCHDOWN!", w / 2, h * (wide ? 0.33 : 0.36) - into(k) * h * 0.5, min(w * 0.152, h * 0.26), t - 10.55, home.ink, home.ink2); }
}

/* ---------- What's heard ---------- */
// [when, what, and whether it's the crowd changing]
export const cues = ({ k, play, crowd, song }) => {
  // (a foot down, every time one is: see stride)
  const steps = (rate, from, to, vol, pitch, not) => { const all = []; for (let i = Math.ceil(from * rate / PI); i * PI / rate < to; i++) { const at = i * PI / rate; if (!(at > not[0] && at < not[1])) all.push([at, () => { play("step", vol, { rate: pitch + (i % 2) * 0.12, from: 0.08, pan: (i % 2) * 0.2 - 0.1 }); k.thud(96, 0, 0.1, 0.06); }]); } return all; };
  const air = (vol, rate = 1) => play("throw", vol, { rate, from: 0.2 * rate }), hit = (vol, rate = 1) => play("thud", vol, { rate, from: 0.17 });
  return [[0.01, () => crowd(0.34, 0.9), 1], [0.35, () => play("lights", 0.45, { pan: -0.5 })], [0.62, () => play("lights", 0.5, { rate: 0.92, pan: 0.5 })], [0.85, () => k.play("cry", "wooper")],
    [2.1, () => crowd(0.5, 1.4), 1], [3.6, () => play("whistle", 0.32, { long: 0.34 })], [4.12, () => { air(0.8); crowd(0.75, 0.5); }, 1],
    // the drums come in with the run, and stop dead as it crouches
    [4.3, () => play("drums", 0.62, { from: 0.55 })], ...steps(PACE, 4.5, 7, 0.5, 1.05, [4.96, 5.6]), ...steps(CHASE, 5.5, 7, 0.26, 0.9, [9, 9]),
    [4.98, () => air(0.7, 1.15)], [5.18, () => hit(0.5, 1.2)], [5.56, () => { play("step", 0.9, { rate: 0.85, from: 0.08 }); k.thud(84, 0, 0.3, 0.12); }],
    [7, () => { crowd(0.06, 0.5, 500); play("gasp", 0.6); }, 1], ...[7.35, 7.47, 7.98, 8.1, 8.55, 8.67].map((at, i) => [at, () => k.thud(50, 0, i % 2 ? 0.26 : 0.42, 0.16)]), [7.66, () => air(0.5, 0.8)], [8.28, () => air(0.85, 1.05)],
    [CATCH, () => { play("catch", 1, { from: 0.1 }); k.thud(74, 0, 0.5, 0.16); k.glass(1568, 0.03, 1.1, 0.16); k.glass(2093, 0.1, 1.2, 0.1); }], [9.4, () => hit(0.45, 1.12)],
    [LAND, () => { hit(1, 0.86); k.thud(44, 0, 1, 0.4); }], [10.1, () => { play("roar", 1, { from: 0.35 }); crowd(0.5, 1.2); }, 1], [10.5, () => play("whistle", 0.5, { long: 0.3 })], [10.82, () => play("whistle", 0.6, { from: 0.05 })],
    [11.55, song],
    ...[0, ROUND, 2 * ROUND].flatMap((more) => SHELLS.map(([at, X, , big], i) => [at + more, () => { if (more && i < 3) return; play(i % 2 ? "boom" : "crack", (0.5 - more * 0.025) * big, { rate: 0.82 + rnd(i, 71) * 0.3, pan: X * 1.4 - 0.7 }); k.thud(40, 0, 0.34 * big, 0.4); }])),
    [13.25, () => { k.tap(0, 3100, 0.02, 0.7); k.thud(150, 0, 0.35, 0.06); k.glass(1175, 0, 1.6, 0.34); k.glass(1760, 0.01, 1.9, 0.2); k.glass(2637, 0.02, 1.4, 0.12); }],
    [15, () => crowd(0.3, 4), 1], [22, () => crowd(0.16, 6), 1], [30, () => crowd(0, 8), 1]];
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
// How fast its clock goes: slower where there's most to see (about 18 seconds in all)
const RATE = [[0, 0.92], [4, 0.72], [7, 0.86], [9.25, 0.72], [10.5, 0.8], [13, 0.88]];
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
  const side = (team, n) => `<b style="--team:${team.ink}">${team.name} <span>${n}</span></b>`;
  over.innerHTML = `<div class="bowl__score" hidden>${side(home, 32)}<i><em>4TH DOWN</em><span>0:03</span></i>${side(away, 37)}</div>
    <div class="greet__hello bowl__say" style="--ink:${away.ink}"><p aria-live="polite"></p><button type="button">Skip</button></div>
    <div class="bowl__end" style="--ink:${home.ink}" hidden><h2>${home.name} WINS</h2><p>${home.name} 38 <s></s> ${away.name} 37</p><div><button type="button" data-rematch>Replay</button><button type="button" data-pond>Back to pond</button></div></div>
    <button class="bowl__sound" type="button">Play sound</button>`;
  const [score, say, end, loud] = over.children, line = say.firstChild, points = score.querySelector("b span"), clock = score.querySelector("i span"), down = score.querySelector("em");
  let S = null, sound = null, raf = 0, rested = false, covered = 0, played = false, write = null, art = null, T = null, t = 0, last = 0, rate = 0.92, said = -1;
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
  if (!root.dataset.side || root.dataset.side === "pond") { document.dispatchEvent(new CustomEvent("pond-rest", { detail: true })); rested = true; }
  over.prepend(S.canvas); sound = makeSound(new Promise((r) => { write = () => r(load().then(() => record(winner, tape))); }), (on) => { loud.textContent = on ? "Mute" : "Play sound"; }); loud.onclick = () => sound.flip();
  // Everything it will need is painted once where nobody sees it, and it waits for the page to finish loading, so nothing stops it once it's going
  for (const at of [1, 3, 4.3, 5.2, 6.5, 8.6, 9, 10.1, 11, 12.6, 13.6, 16]) { paint(S, T, at, art); S.show(); }
  if (!calm.matches) sound.begin();
  await steady(me); if (me.gone) return;
  write(); over.style.visibility = ""; root.dataset.bowl = ""; say.querySelector("button").focus({ preventScroll: true });
  covered = setTimeout(() => { root.dataset.bowl = "over"; }, 600);
  const LINES = [[0, ""], [0.5, `${away.name} WOOPER wants to battle!`], [2.3, "4TH DOWN, 0:03."], [4, `${home.name} WOOPER used AGILITY!`], [5.7, `${away.name} WOOPER is right behind!`], [7, "..."], [CATCH, "CHOMP!"], [10.5, "TOUCHDOWN!"], [11.6, "It's super effective!"], [13.25, `${home.name} WOOPER got the TROPHY!`]];
  function words() {
    const i = LINES.findLastIndex(([at]) => t >= at);
    if (i !== said) { said = i; line.textContent = LINES[i][1]; say.style.setProperty("--ink", i < 3 || i === 4 ? away.ink : home.ink); say.classList.remove("is-new"); void say.offsetWidth; say.classList.add("is-new"); }
    score.hidden = t < 0.9; const n = t >= 11 ? 38 : t >= 10.8 ? 30 + floor(t * 20) % 9 : 32; if (points.textContent !== String(n)) { points.textContent = n; score.classList.toggle("is-up", t >= 11); }
    const c = t < 4.2 ? "0:03" : t < 5.6 ? "0:02" : t < 8.4 ? "0:01" : "0:00"; if (clock.textContent !== c) clock.textContent = c; const d = t < 10.5 ? "4TH DOWN" : "FINAL"; if (down.textContent !== d) down.textContent = d;
    const over15 = t >= SHOW || me.still; if (end.hidden === over15) { end.hidden = !over15; say.hidden = over15; score.hidden = over15; if (over15) end.querySelector(calm.matches ? "[data-pond]" : "[data-rematch]").focus({ preventScroll: true }); else say.querySelector("button").focus({ preventScroll: true }); } else if (over15) score.hidden = true;
  }
  const draw = () => { paint(S, T, t, art); S.show(); };
  function frame(now) { if (me.gone) return; raf = requestAnimationFrame(frame); const dt = last ? min(50, now - last) / 1000 : 0; last = now; if (me.held != null) t = me.held; else { rate += (rateAt(t) - rate) * min(1, dt * 8); t += dt * rate; } words(); draw(); if (me.held == null) sound.to(t); }
  function again() {
    cancelAnimationFrame(raf); last = 0; said = -1; me.still = calm.matches; end.querySelector("[data-rematch]").hidden = me.still;
    // (with motion turned down: the catch, held still, and how it ended)
    loud.hidden = me.still; if (me.still) { sound.end(); t = 9.02; words(); draw(); return; }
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
