// Full-screen scenes for going from page to page. Each is painted small, and a shader turns every cell
// of the picture into a shaded character, so it's ASCII however close the camera gets, and quick.
// A scene is one run from 0 (the page being left) to 1 (the page arrived at): the first page plays up
// to `cut`, the next page plays the rest, and going back plays the same run the other way.
// (Not a module, and in the head: the next page needs it for its first frame. js/ways.js uses it.
// The Pokédex is here; the others are in js/scenes.js, and the small ones a press sets off in js/bits.js)
(() => {
const cl = (t) => (t < 0 ? 0 : t > 1 ? 1 : t), part = (t, a, b) => cl((t - a) / (b - a)), mix = (a, b, t) => a + (b - a) * t;
const soft = (t) => t * t * (3 - 2 * t), out = (t) => 1 - (1 - t) ** 3, into = (t) => t * t * t;
const spring = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
const rnd = (i, k = 0) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

/* ---------- The stage: a small painting in, characters out ---------- */
const GLYPHS = " .:-+=*%#/\\|_";
const VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
const FRAG = `precision highp float;
uniform sampler2D art, set; uniform vec2 cell, grid, size; uniform float bold, flat_;
float lum(vec4 c){ return dot(c.rgb, vec3(.3,.59,.11)) + c.a * .25; }
float hash(vec2 v){ return fract(sin(dot(v, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y), c = floor(p / cell), f = p / cell - c;
  if (flat_ > .5) {
    // (two square cells to a character, each the one colour most like all that's in it)
    vec2 q = floor(p / cell.x) * 2. + .5, all = grid * vec2(2., 4.);
    vec4 s[4]; s[0] = texture2D(art, q / all); s[1] = texture2D(art, (q + vec2(1., 0.)) / all); s[2] = texture2D(art, (q + vec2(0., 1.)) / all); s[3] = texture2D(art, (q + 1.) / all);
    vec4 mid = (s[0] + s[1] + s[2] + s[3]) * .25, o = s[0]; float near = 9.;
    for (int i = 0; i < 4; i++) { float d = distance(s[i], mid); if (d < near - .004) { near = d; o = s[i]; } }
    gl_FragColor = o.a < .5 ? vec4(0.) : vec4(floor(o.rgb / o.a * 28. + .5) / 28., 1.); return;
  }
  vec4 a = texture2D(art, (c + vec2(.25, .25)) / grid), b = texture2D(art, (c + vec2(.75, .25)) / grid);
  vec4 d = texture2D(art, (c + vec2(.25, .75)) / grid), e = texture2D(art, (c + vec2(.75, .75)) / grid);
  vec4 m = (a + b + d + e) * .25;
  if (m.a < .03) { gl_FragColor = vec4(0.); return; }
  vec3 ink = floor(m.rgb / m.a * 22. + .5) / 22.;
  float l = dot(ink, vec3(.3,.59,.11)), gx = lum(b) + lum(e) - lum(a) - lum(d), gy = lum(d) + lum(e) - lum(a) - lum(b), g = length(vec2(gx, gy)), n;
  bool edge = g > .3;
  if (edge) { float t = abs(gy) / (abs(gx) + .0001); n = t < .45 ? 11. : t > 2.2 ? (gy > 0. ? 12. : 3.) : gx * gy > 0. ? 9. : 10.; }
  else { n = floor(l * 7.4 + hash(c) * 1.5 - .35); n = l < .07 ? 0. : clamp(n, 0., 8.); }
  float on = texture2D(set, vec2((n + f.x) / ${GLYPHS.length}., f.y)).a;
  vec3 face = ink * (1. - .16 * bold), mark = edge && l > .34 ? ink * .46 : ink * (1. + .22 * bold) + .045 * bold;
  float al = floor(m.a * 9. + .5) / 9.;
  gl_FragColor = vec4(mix(face, min(mark, 1.), on) * al, al);
}`;
let stage = null;
function make() {
  const canvas = document.createElement("canvas"), gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
  if (!gl) return null;
  const build = (kind, src) => { const s = gl.createShader(kind); gl.shaderSource(s, src); gl.compileShader(s); return s; }, prog = gl.createProgram();
  gl.attachShader(prog, build(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, build(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, "p"); gl.vertexAttribPointer(gl.getAttribLocation(prog, "p"), 2, gl.FLOAT, false, 0, 0);
  const u = (n) => gl.getUniformLocation(prog, n), tex = [0, 1].map((i) => {
    gl.activeTexture(gl.TEXTURE0 + i); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  });
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.uniform1i(u("art"), 0); gl.uniform1i(u("set"), 1); gl.uniform1f(u("bold"), 1);
  const small = document.createElement("canvas"), g = window.dye(small.getContext("2d", { willReadFrequently: true }), "gold");
  const s = { canvas, g, w: 0, h: 0, fit(cell = 6, W = innerWidth, H = innerHeight) {
    const dpr = Math.min(2, devicePixelRatio || 1), key = [W, H, dpr, cell].join();
    if (s.key === key) return;
    s.key = key;
    const cw = Math.round((W < 760 ? Math.min(5, cell) : cell) * dpr), ch = cw * 2;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    const cols = Math.ceil(canvas.width / cw), rows = Math.ceil(canvas.height / ch);
    s.w = small.width = cols * 2; s.h = small.height = rows * 4;
    const set = document.createElement("canvas"), t = set.getContext("2d");
    set.width = cw * GLYPHS.length; set.height = ch;
    t.font = `700 ${Math.round(cw * 1.66)}px "JetBrains Mono", ui-monospace, Consolas, monospace`; t.textAlign = "center"; t.textBaseline = "middle"; t.fillStyle = "#fff";
    [...GLYPHS].forEach((c, i) => t.fillText(c, (i + 0.5) * cw, ch * 0.54));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u("cell"), cw, ch); gl.uniform2f(u("grid"), cols, rows); gl.uniform2f(u("size"), canvas.width, canvas.height);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex[1]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, set);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[0]);
  }, show() {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, small);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  // (how strongly the characters stand out from the colour they're drawn in)
  }, bold: (v) => gl.uniform1f(u("bold"), v), flat: () => gl.uniform1f(u("flat_"), 1), lost: () => gl.isContextLost() };
  canvas.className = "way way--scene"; canvas.setAttribute("aria-hidden", "true");
  s.fit();
  return s;
}
const ready = () => (stage && !stage.lost() ? stage : (stage = make()));

/* ---------- Brushes ---------- */
const box = (g, x, y, w, h, r = 0) => { g.beginPath(); r ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };
const poly = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
const fade = (g, x0, y0, x1, y1, stops) => { const f = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, i) => f.addColorStop(i / (stops.length - 1), c)); return f; };
const disc = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 6.2832); };

/* ---------- The Pokédex: 100 wide, 150 tall, its middle at 0,0 ---------- */
const RIM = "#30070f", SCREEN = { x: -31, y: -27, w: 62, h: 46 }, HINGE = 50;
const STEP = [[-50, -40], [-4, -40], [10, -53], [50, -53]];
function body(g, lit) {
  // (its thickness, away from the light)
  g.fillStyle = "#5a0a19"; box(g, -46, -70, 102, 151, 9); g.fill();
  g.fillStyle = fade(g, -50, -75, 50, 75, ["#ff5a4e", "#de2c36", "#a8162b"]); box(g, -50, -75, 100, 150, 8); g.fill();
  g.strokeStyle = RIM; g.lineWidth = 2.4; g.stroke();
  g.strokeStyle = "#ff9d88"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-46.5, 66); g.lineTo(-46.5, -66); g.quadraticCurveTo(-46, -71.5, -41, -71.5); g.lineTo(44, -71.5); g.stroke();
  // the band with the lens
  g.fillStyle = "#7d1024"; g.beginPath(); STEP.forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"](x, y)); [...STEP].reverse().forEach(([x, y]) => g.lineTo(x, y + 4)); g.fill();
  g.fillStyle = "#4d0816"; disc(g, -32, -56, 14.6); g.fill();
  g.fillStyle = "#f3f7f8"; disc(g, -33, -57, 13.4); g.fill();
  const eye = g.createRadialGradient(-37, -61, 1, -33, -57, 11); eye.addColorStop(0, lit > 0.5 ? "#f4ffff" : "#a5dcf4"); eye.addColorStop(0.45, lit > 0.5 ? "#58d8ff" : "#2b86cf"); eye.addColorStop(1, "#0d3d86");
  g.fillStyle = eye; disc(g, -33, -57, 10.6); g.fill();
  g.fillStyle = "#fff"; disc(g, -37, -61, 2.6); g.fill();
  [["#ff8b7c", "#8f1020"], ["#ffe36a", "#a87512"], ["#8df08a", "#1d7a35"]].forEach(([a, b], i) => { g.fillStyle = RIM; disc(g, -12 + i * 10, -65, 4); g.fill(); g.fillStyle = lit > 0.25 * (i + 1) ? a : b; disc(g, -12 + i * 10, -65, 2.9); g.fill(); });
  // the screen's housing, with a corner off it
  poly(g, [[-38, -34], [38, -34], [38, 30], [-28, 30], [-38, 21]]); g.fillStyle = "#6f1022"; g.save(); g.translate(1.6, 2); g.fill(); g.restore();
  g.fillStyle = fade(g, -38, -34, 38, 30, ["#ffffff", "#d3dde1", "#9fb0b8"]); g.fill(); g.strokeStyle = "#2c3a42"; g.lineWidth = 1.4; g.stroke();
  g.fillStyle = "#c62434"; for (const x of [-5, 5]) { disc(g, x, -30.4, 1.6); g.fill(); }
  g.fillStyle = "#c62434"; disc(g, -24, 24.6, 3); g.fill();
  g.fillStyle = "#4c5c65"; for (let i = 0; i < 4; i++) g.fillRect(16, 21.2 + i * 2.1, 15, 1);
  // the buttons
  g.fillStyle = "#17212b"; disc(g, -37, 47, 7); g.fill(); g.fillStyle = "#4b5d6b"; disc(g, -38.4, 45.4, 3.4); g.fill();
  g.fillStyle = "#d8404a"; box(g, -22, 37, 15, 3.6, 1.6); g.fill(); g.fillStyle = "#3d8fe0"; box(g, -2, 37, 15, 3.6, 1.6); g.fill();
  g.fillStyle = "#0f5c36"; box(g, -22, 46, 35, 21, 3); g.fill(); g.fillStyle = "#5fd07e"; box(g, -20.5, 47.4, 32, 17.6, 2); g.fill();
  g.fillStyle = "#11201a"; for (const [x, w] of [[-16, 20], [-16, 13], [-16, 17]].map(([x, w], i) => [x + i * 0, w])) g.fillRect(x, 51 + (w === 20 ? 0 : w === 13 ? 4 : 8), w, 1.7);
  g.fillStyle = "#17212b"; g.fillRect(26, 45.5, 7, 21); g.fillRect(19, 52.5, 21, 7); g.fillStyle = "#4b5d6b"; g.fillRect(27.4, 47, 2, 8); g.fillRect(20.6, 53.8, 7, 2);
}
// The lid's two faces, painted once and folded a strip at a time
const LID = { w: 100, h: 128, top: -53, k: 3 };
let faces = null;
function lid() {
  return faces ||= [0, 1].map((inside) => {
    const c = document.createElement("canvas"), g = c.getContext("2d"); c.width = LID.w * LID.k; c.height = LID.h * LID.k; g.scale(LID.k, LID.k); g.translate(50, 53);
    const shape = () => poly(g, [[-49, -39], [-4, -39], [10, -52], [49, -52], [49, 74], [-49, 74]]);
    shape(); g.fillStyle = inside ? fade(g, -50, -50, 50, 75, ["#a01529", "#c9293a", "#e8463f"]) : fade(g, -50, -50, 50, 75, ["#ff6153", "#dd2b36", "#b2182d"]); g.fill(); g.strokeStyle = RIM; g.lineWidth = 2.4; g.stroke();
    if (!inside) {
      g.strokeStyle = "#ffa08b"; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-46, 71); g.lineTo(-46, -36); g.lineTo(-3, -36); g.lineTo(11, -49); g.lineTo(46, -49); g.stroke();
      g.strokeStyle = "#8c1226"; g.lineWidth = 2; g.beginPath(); g.moveTo(-38, 64); g.lineTo(38, 64); g.lineTo(38, -40); g.stroke();
      poly(g, [[-42, 15], [-26, 2], [-26, 28]]); g.fillStyle = "#6d0e1f"; g.save(); g.translate(1.4, 1.6); g.fill(); g.restore(); g.fillStyle = "#ffd75c"; g.fill(); g.strokeStyle = RIM; g.lineWidth = 1.2; g.stroke();
      return c;
    }
    g.fillStyle = "#0c1a20"; box(g, -37, -26, 74, 26, 3); g.fill(); g.fillStyle = "#1e4a4c"; box(g, -34.5, -23.5, 69, 21, 2); g.fill();
    g.fillStyle = "#8fe8c4"; [46, 58, 34].forEach((w, i) => g.fillRect(-30, -20 + i * 5.6, w, 2));
    for (let i = 0; i < 10; i++) { g.fillStyle = "#0d3565"; box(g, -37 + (i % 5) * 15, 8 + (i > 4) * 11, 13.4, 9.6, 1.5); g.fill(); g.fillStyle = "#4aa6f0"; box(g, -36 + (i % 5) * 15, 8.6 + (i > 4) * 11, 11.6, 7.4, 1.2); g.fill(); }
    g.fillStyle = "#f2f5f4"; box(g, -37, 36, 17, 10, 2); g.fill(); box(g, -17, 36, 17, 10, 2); g.fill();
    g.fillStyle = "#f7cb4d"; disc(g, 29, 43, 6.4); g.fill();
    g.fillStyle = "#0c1a20"; box(g, -37, 55, 33, 11, 2); g.fill(); box(g, 4, 55, 33, 11, 2); g.fill();
    return c;
  });
}
// (hinged down its right side and swinging out toward you; `turn` in radians)
function swing(g, turn) {
  const inside = turn > Math.PI / 2, face = lid()[inside ? 1 : 0], n = 34, far = 330, c = Math.cos(turn), s = Math.sin(turn);
  const at = (d) => { const k = far / (far - d * s * 0.9); return [HINGE - d * c * k, k]; };
  for (let i = 0; i < n; i++) {
    const d0 = (i / n) * LID.w, d1 = ((i + 1) / n) * LID.w, [x0, k0] = at(d0), [x1, k1] = at(d1), k = (k0 + k1) / 2, u = inside ? d0 : LID.w - d1;
    // (the inside is painted the way it reads, so its left edge is the hinge)
    g.drawImage(face, u * LID.k, 0, (LID.w / n) * LID.k, LID.h * LID.k, Math.min(x0, x1) - 0.25, 11 + (LID.top - 11) * k, Math.abs(x1 - x0) + 0.5, LID.h * k);
  }
  const shade = inside ? 0.34 * (1 + c) : 0.5 * s;
  if (shade > 0.03) { const [xe, ke] = at(LID.w); g.fillStyle = `rgb(20 2 10 / ${shade})`; poly(g, [[HINGE, LID.top + (inside ? 13 : 0)], [xe, 11 + (LID.top - 11 + 13) * ke], [xe, 11 + (LID.top - 11 + LID.h) * ke], [HINGE, LID.top + LID.h]]); g.fill(); }
}

/* ---------- Inside its screen: a tunnel of frames, the projects on its walls, the page at the far end ---------- */
const CARDS = [
  [-1, 0, ["#10233f", "#f0b13c"], (g) => { g.fillStyle = "#54616e"; poly(g, [[-20, 26], [20, 26], [6, -8], [-6, -8]]); g.fill(); g.fillStyle = "#ffe9a8"; for (const y of [18, 8, -1]) g.fillRect(-1.4, y, 2.8, 5); g.fillStyle = "#f2503c"; g.fillRect(-26, -17, 52, 8); g.fillStyle = "#fff"; for (const x of [-18, 0, 18]) g.fillRect(x - 3, -17, 6, 8); }],
  [1, 0, ["#0b4a34", "#6fe39a"], (g) => { g.strokeStyle = "#f3c14f"; g.lineWidth = 2.6; for (const [a, b] of [[-14, -20], [0, 4], [14, 20]]) { g.beginPath(); g.moveTo(-30, a); g.lineTo(-10, a); g.lineTo(2, b); g.lineTo(30, b); g.stroke(); } g.fillStyle = "#0a1614"; g.fillRect(-10, -9, 18, 18); g.fillStyle = "#ffeab0"; for (const y of [-14, 0, 14]) { disc(g, -28, y, 3.4); g.fill(); } }],
  [0, -1, ["#0c3560", "#7fd4f5"], (g) => { g.fillStyle = "#2f8fbf"; g.fillRect(-32, 8, 64, 20); g.fillStyle = "#6cc0ee"; disc(g, 0, 0, 14); g.fill(); g.strokeStyle = "#d58fb0"; g.lineWidth = 3; for (const s of [-1, 1]) for (const y of [-7, 0, 7]) { g.beginPath(); g.moveTo(s * 14, 0); g.lineTo(s * 26, y); g.stroke(); } g.fillStyle = "#0b1a2c"; for (const x of [-7, 7]) { disc(g, x, -3, 2.4); g.fill(); } }],
  [0, 1, ["#4a1f63", "#ffcb5c"], (g) => { [[-22, 40], [-8, 26], [6, 50], [20, 34]].forEach(([x, w], i) => { g.fillStyle = ["#ffcb5c", "#ff8f6b", "#7ee0c0", "#8fb8ff"][i]; g.fillRect(-w / 2, x, w, 9); }); }],
];
function tunnel(g, cx, cy, hw, hh, go, glow, gate) {
  g.save(); box(g, cx - hw, cy - hh, hw * 2, hh * 2); g.clip();
  const deep = g.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(hw, hh)); deep.addColorStop(0, "#5fe0cf"); deep.addColorStop(0.16, "#17808a"); deep.addColorStop(0.5, "#0a3a50"); deep.addColorStop(1, "#061a30");
  g.fillStyle = deep; g.fillRect(cx - hw, cy - hh, hw * 2, hh * 2);
  // the corners, running away to the middle
  g.strokeStyle = "#2ba5a4"; g.lineWidth = Math.max(0.8, hw * 0.006);
  for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [-0.4, 1], [0.4, 1], [-0.4, -1], [0.4, -1], [-1, 0], [1, 0]]) { g.beginPath(); g.moveTo(cx + x * hw * 0.06, cy + y * hh * 0.06); g.lineTo(cx + x * hw * 1.5, cy + y * hh * 1.5); g.stroke(); }
  // frames and cards from the far end to the near one
  const N = 11, slip = go % 1, first = Math.floor(go);
  for (let i = N; i >= 0; i--) {
    const z = i + 1 - slip, id = first + i, s = 0.92 / z ** 1.12, on = cl((N + 1 - z) / 4);
    g.globalAlpha = on;
    const X = hw * s * 1.25, Y = hh * s * 1.25;
    g.lineWidth = Math.max(0.7, hw * 0.05 * s); g.strokeStyle = id % 4 === 0 ? "#ffd772" : id % 2 ? "#0f6a78" : "#37c9bd"; g.strokeRect(cx - X, cy - Y, X * 2, Y * 2);
    if (id % 4 === 0) { g.lineWidth *= 0.4; g.strokeStyle = "#fff3c4"; g.strokeRect(cx - X, cy - Y, X * 2, Y * 2); }
    if (id % 2 === 0) continue;
    const [sx, sy, [back, trim], pic] = CARDS[((id - 1) / 2) % 4], k = Math.min(hw, hh * 1.3) * s * 0.0115;
    g.save(); g.translate(cx + sx * hw * s * 0.86, cy + sy * hh * s * 0.84); g.scale(k, k);
    g.fillStyle = "#04101c"; box(g, -37, -31, 78, 66, 4); g.fill(); g.fillStyle = trim; box(g, -40, -34, 80, 68, 4); g.fill(); g.fillStyle = back; box(g, -36, -30, 72, 60, 2); g.fill(); pic(g); g.restore();
  }
  g.globalAlpha = 1;
  // the light at the far end
  if (glow > 0) { const r = Math.min(hw, hh) * (0.2 + glow * 0.32), f = g.createRadialGradient(cx, cy, 0, cx, cy, r); f.addColorStop(0, "rgb(244 255 246 / 1)"); f.addColorStop(0.35, `rgb(180 255 232 / ${0.85 * glow})`); f.addColorStop(1, "rgb(95 224 207 / 0)"); g.fillStyle = f; g.fillRect(cx - r, cy - r, r * 2, r * 2); }
  // the page itself, in a frame of its own
  if (gate > 0) {
    const X = hw * gate, Y = hh * gate, b = Math.max(2, 0.035 * hw * (0.3 + gate)), on = part(gate, 0.05, 0.3);
    for (const [d, c] of [[b * 2.1, "#30070f"], [b * 1.8, "#d92b37"], [b * 0.8, "#30070f"], [b * 0.55, "#eaf2f3"]]) { g.fillStyle = c; box(g, cx - X - d, cy - Y - d, (X + d) * 2, (Y + d) * 2, d); g.fill(); }
    g.clearRect(cx - X, cy - Y, X * 2, Y * 2);
    if (on < 1) { g.fillStyle = `rgb(214 255 240 / ${1 - on})`; g.fillRect(cx - X, cy - Y, X * 2, Y * 2); }
  }
  g.restore();
}

/* ---------- The water it comes up through ---------- */
const SEA = { dark: [["#1d6d92", "#0d3a5e", "#061d38"], ["#2f93b4", "#13557c", "#08284a"], "#c9f3f7"], light: [["#58b4cf", "#2f86ab", "#1d5f86"], ["#7fd0dd", "#3c9dbd", "#22709a"], "#ffffff"] };
function swell(g, w, h, y, amp, t, tones, foam, k) {
  const top = (x) => y + (Math.sin(x * 0.03 * k + t * 9) * 0.6 + Math.sin(x * 0.011 * k - t * 6 + 1) + Math.sin(x * 0.071 * k + t * 14) * 0.25) * amp - amp * 1.7 * Math.exp(-(((x / w - 0.5) * 3.4) ** 2));
  if (y - amp * 4 > h) return;
  const path = (d) => { g.beginPath(); g.moveTo(0, h + 2); for (let x = 0; x <= w + 6; x += 6) g.lineTo(x, top(x) + d); g.lineTo(w + 6, h + 2); g.closePath(); };
  path(0); g.fillStyle = foam; g.fill();
  path(h * 0.012 + 1.5); g.fillStyle = fade(g, 0, y, 0, y + h * 0.42, tones); g.fill();
  g.strokeStyle = tones[0]; g.lineWidth = 1.6; for (let j = 1; j < 5; j++) { g.globalAlpha = 0.75 - j * 0.13; g.setLineDash([26 + j * 9, 22 + j * 6]); g.lineDashOffset = t * 160 * (j % 2 ? 1 : -1) + j * 31; g.beginPath(); for (let x = 0; x <= w + 6; x += 6) g[x ? "lineTo" : "moveTo"](x, top(x + j * 40) * 0.5 + y * 0.5 + j * j * h * 0.022 + h * 0.03); g.stroke(); }
  g.setLineDash([]); g.globalAlpha = 1;
}

// The drops thrown up with it: a crown of them behind, then a few that go right past you
function spray(g, w, h, T, sea, close) {
  const n = close ? 12 : 90, unit = h / 260;
  for (let i = 0; i < n; i++) {
    const k = i + (close ? 500 : 0), v = part(T, 0.03 + rnd(k, 4) * 0.07, 0.3 + rnd(k, 4) * 0.12); if (v <= 0 || v >= 1) continue;
    const side = i % 2 ? 1 : -1, a = side * (0.25 + rnd(k) * 0.75), up = 0.55 + rnd(k, 3) * 0.6, big = unit * (close ? 7 + rnd(k, 2) * 7 : 1.6 + rnd(k, 2) ** 2 * 3.4) * (close ? 0.5 + v : 1);
    const x = w / 2 + side * h * (close ? 0.34 : 0.2) + a * h * (close ? 1.1 : 0.62) * v, y = h * 0.84 - h * up * 4 * v * (1 - v) * 0.78 + (close ? v * h * 0.5 : 0), vx = a * (close ? 1.1 : 0.62), vy = -up * 4 * (1 - 2 * v) * 0.78, tilt = Math.atan2(vy, vx), len = 1 + Math.hypot(vx, vy) * 0.75;
    g.save(); g.translate(x, y); g.rotate(tilt);
    g.fillStyle = sea[1][1]; g.beginPath(); g.ellipse(0, 0, big * len, big, 0, 0, 6.2832); g.fill();
    g.fillStyle = i % 3 ? sea[1][0] : sea[2]; g.beginPath(); g.ellipse(big * 0.2 * len, -big * 0.12, big * len * 0.7, big * 0.62, 0, 0, 6.2832); g.fill();
    if (big > unit * 3) { g.fillStyle = "#fff"; g.beginPath(); g.ellipse(big * 0.45 * len, -big * 0.3, big * 0.28, big * 0.18, 0, 0, 6.2832); g.fill(); }
    g.restore();
  }
}

const SCENES = {
  dex: {
    ms: 1250, cut: 0.6,
    paint(g, w, h, T, run, day) {
      const sea = SEA[day ? "light" : "dark"], up = part(T, 0, 0.27), rise = spring(up), turn = soft(part(T, 0.2, 0.47)) * 2.9, near = part(T, 0.33, 0.6), inside = T >= 0.6;
      const go = run * 9 + 40, glow = part(T, 0.26, 0.5) * (1 - part(T, 0.62, 0.78)), hole = T > 0.6 ? gate(T) : 0;
      if (inside) { tunnel(g, w / 2, h / 2, w * 0.56, h * 0.56, go, glow, hole); return; }
      const dark = 0.62 * soft(part(T, 0, 0.24));
      g.fillStyle = day ? `rgb(18 62 92 / ${dark})` : `rgb(3 12 26 / ${dark})`; g.fillRect(0, 0, w, h);
      // how close the camera is: at arm's length, then right through the glass
      const arm = Math.min(h * 0.74 / 150, w * 0.6 / 100), full = 1.12 * Math.max(w / SCREEN.w, h / SCREEN.h), e = into(near) * 0.75 + near * 0.25, k = arm * (full / arm) ** e;
      const fx = mix(0, SCREEN.x + SCREEN.w / 2, soft(near)), fy = mix(0, SCREEN.y + SCREEN.h / 2, soft(near));
      const cx = w / 2 - fx * k, cy = mix(h * 1.55, h * 0.47, rise) - fy * k, lean = (1 - rise) * -0.22 + Math.sin(up * 7) * 0.03 * (1 - up);
      const level = h * mix(1.12, 0.79, out(part(T, 0, 0.2))) + (k / arm - 1) * h * 0.5 + h * 0.5 * into(part(T, 0.3, 0.5));
      // light off the screen, in shafts, as the lid lets it out
      const beam = part(turn, 0.25, 1.6);
      swell(g, w, h, level - h * 0.05, h * 0.02, run, sea[0], sea[2], 1);
      if (beam > 0) {
        const f = g.createRadialGradient(cx, cy, 0, cx, cy, h * 0.95); f.addColorStop(0, `rgb(120 255 226 / ${0.75 * beam})`); f.addColorStop(0.5, `rgb(70 200 210 / ${0.3 * beam})`); f.addColorStop(1, "rgb(60 190 210 / 0)"); g.fillStyle = f; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 12; i++) { const a = i * 0.5236 + 0.2 + run * 0.35, d = 0.05 + rnd(i) * 0.07, r = Math.hypot(w, h); g.fillStyle = `rgb(190 255 236 / ${0.2 * beam})`; poly(g, [[cx, cy], [cx + Math.cos(a - d) * r, cy + Math.sin(a - d) * r], [cx + Math.cos(a + d) * r, cy + Math.sin(a + d) * r]]); g.fill(); }
      }
      spray(g, w, h, T, sea, false);
      g.save(); g.translate(cx, cy); g.rotate(lean); g.scale(k, k);
      body(g, part(T, 0.14, 0.26));
      g.fillStyle = "#10242c"; box(g, SCREEN.x - 1.5, SCREEN.y - 1.5, SCREEN.w + 3, SCREEN.h + 3, 2.5); g.fill();
      if (turn > 0.05) tunnel(g, 0, -4, SCREEN.w / 2, SCREEN.h / 2, go, glow, 0);
      if (near < 0.96) swing(g, turn);
      g.restore();
      swell(g, w, h, level + h * 0.07, h * 0.035, run + 3, sea[1], sea[2], 0.8);
      spray(g, w, h, T, sea, true);
    },
  },
};

/* ---------- Playing one, from a to b ---------- */
// The page itself moves too: it comes closer as it's left, and grows out of the frame as it's arrived at.
// A scene says how with `page(T)`: [how big, how far right, how far down], in screens
let live = null, seen = null;
const told = new Set();
// (the page is only drawn nearer or further: anything on it that measures itself meanwhile, as the pond
// does while it loads, is given its real size)
const measure = Element.prototype.getBoundingClientRect;
function fair() {
  const r = measure.call(this);
  if (!seen || !document.body || !document.body.contains(this) || this.closest("dialog[open], :popover-open")) return r;
  const [s, dx, dy] = seen, x = innerWidth / 2, y = innerHeight / 2;
  return new DOMRect(x + (r.x - dx - x) / s, y + (r.y - dy - y) / s, r.width / s, r.height / s);
}
const nearer = (T, cut) => [T > cut ? Math.min(1, 1.12 * gate(T)) : 1 + 0.16 * soft(part(T, 0, 0.5)), 0, 0];
const gate = (T) => 0.045 + 1.2 * into(part(T, 0.6, 1)) + 0.12 * part(T, 0.6, 0.85);
function hold(T, sc) {
  const b = document.body; if (!b) return;
  const at = sc.page === null ? null : sc.page ? sc.page(T) : nearer(T, sc.cut);
  if (!at) return;
  const [s, dx, dy] = at, x = dx * innerWidth, y = dy * innerHeight;
  const skip = document.querySelector(".skip"); if (skip) skip.style.visibility = s < 1 ? "hidden" : ""; // (it's kept just off the top)
  seen = [s, x, y]; Element.prototype.getBoundingClientRect = fair;
  b.style.transformOrigin = `50vw ${scrollY + innerHeight / 2}px`; b.style.transform = s === 1 && !x && !y ? "" : `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${s.toFixed(4)})`; b.style.willChange = "transform";
}
function let_go() { seen = null; Element.prototype.getBoundingClientRect = measure; const b = document.body, skip = document.querySelector(".skip"); if (skip) skip.style.visibility = ""; if (b) for (const p of ["transform", "transformOrigin", "willChange"]) b.style[p] = ""; document.documentElement.style.overflowX = ""; }
const lift = (canvas) => { if (!canvas.showPopover) return; canvas.popover = "manual"; try { if (canvas.matches(":popover-open")) canvas.hidePopover(); canvas.showPopover(); } catch { /* gone already */ } };
const isDay = () => document.documentElement.dataset.theme === "light" && !document.documentElement.dataset.time?.match(/evening|night/);
// (a place on the screen, in the painting's own measure: its middle, half its size, and what a pixel is)
const place = (r, k) => (r ? { x: (r.left + r.width / 2) * k, y: (r.top + r.height / 2) * k, w: (r.width / 2) * k, h: (r.height / 2) * k, k, to: r.to, was: r.was, which: r.which, from: place(r.from, k) } : null);
// `here`, if given, says when what it opens onto has been drawn: it goes slower until then. `mid` is
// called at the cut, for one that stays on its page, and `at` is where on the screen it's about
function play(name, from, to, done, { here, mid, at, light } = {}) {
  const sc = SCENES[name], s = ready();
  if (!sc || !s) return null;
  live?.stop();
  s.fit(sc.cell); s.bold(sc.bold ?? 1); const { canvas, g } = s, back = to < from, ms = sc.ms * Math.abs(to - from) * (back ? 0.62 : 0.72), day = light ?? isDay();
  document.documentElement.append(canvas); canvas.style.opacity = "";
  if (sc.page !== null) document.documentElement.style.overflowX = "clip";
  lift(canvas);
  let gone = 0, last = 0, held = 0, told = false, raf = 0, full = here ? 2 : 0;
  const draw = (T) => {
    if (mid && (back ? T <= sc.cut : T >= sc.cut)) { const f = mid; mid = null; f(); lift(canvas); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, s.w, s.h);
    sc.paint(g, s.w, s.h, T, (gone / 1000) * (back ? -1 : 1), day, place(typeof at === "function" ? at() : at, s.w / innerWidth)); s.show(); hold(T, sc);
    // (a page coming up from small is first painted at its full size, while it's covered, so it isn't painted again on the way)
    if (full && seen) { full--; document.body.style.transform = "scale(.999)"; }
    if (sc.fade) canvas.style.opacity = sc.fade(T);
  };
  const me = live = {
    big: ms > 700,
    stop() { cancelAnimationFrame(raf); canvas.remove(); let_go(); if (live === me) live = null; if (mid) { const f = mid; mid = null; f(); } },
    skip() { gone = Math.max(gone, ms); },
  };
  const frame = (now) => {
    // (a page busy loading slows it for a moment, rather than jumping it ahead)
    let d = last ? Math.min(34, now - last) : 0; last = now;
    if (here && held < 1100) { if (here()) here = null; else { held += d; d *= 0.12; } }
    gone += d;
    const u = cl(gone / ms);
    draw(mix(from, to, u));
    if (u >= 1 && !told) { told = true; done?.(); }
    // (it keeps moving until the next page is here)
    if (live === me) raf = requestAnimationFrame(frame);
  };
  draw(from);
  raf = requestAnimationFrame(frame);
  return me;
}
window.scenes = {
  play, stop: () => live?.stop(), skip: () => live?.skip(), busy: () => !!live?.big, on: () => !!live,
  has: (n) => Object.hasOwn(SCENES, n), cut: (n) => SCENES[n].cut, ms: (n) => SCENES[n].ms,
  add: (more) => Object.assign(SCENES, more),
  // (one at a time, so the page never waits on more than one of them)
  warm() {
    const todo = [ready, lid, ...Object.values(SCENES).map((s) => () => s.warm?.())], next = () => { if (live) return setTimeout(next, 400); if (todo.shift()?.() !== null && todo.length) setTimeout(next, 60); };
    next();
  },
// (drawn through once where nobody sees it, a frame at a time, so the first real time isn't the slow one)
  near(n, back) {
    const sc = SCENES[n]; if (!sc || live || told.has(n + !!back)) return;
    told.add(n + !!back);
    const s = ready(), half = document.prerendering, from = half ? sc.cut : back ? 1 : 0, to = half ? (back ? 0 : 1) : sc.cut, steps = 7; let i = 0;
    if (!s) return;
    const next = () => {
      if (live) return;
      const T = mix(from, to, i / (steps - 1));
      s.fit(sc.cell); s.bold(sc.bold ?? 1); s.g.setTransform(1, 0, 0, 1, 0, 0); s.g.globalAlpha = 1; s.g.clearRect(0, 0, s.w, s.h);
      sc.paint(s.g, s.w, s.h, T, 0.1 + i * 0.1, isDay(), place({ left: innerWidth / 2, top: 20, width: 80, height: 30 }, s.w / innerWidth)); s.show();
      if (++i < steps) setTimeout(next, 12);
    };
    next();
  },
    still(n, T, run = T * 1.25, at) { const s = ready(), sc = SCENES[n]; s.fit(sc.cell); s.bold(sc.bold ?? 1); s.canvas.popover = null; document.documentElement.append(s.canvas); s.g.setTransform(1, 0, 0, 1, 0, 0); s.g.globalAlpha = 1; s.g.clearRect(0, 0, s.w, s.h); sc.paint(s.g, s.w, s.h, T, run, isDay(), place(at, s.w / innerWidth)); s.show(); hold(T, sc); s.canvas.style.opacity = sc.fade ? sc.fade(T) : ""; },
  kit: { make, cl, part, mix, soft, out, into, spring, rnd, box, poly, fade, disc, swell, spray, tunnel, CARDS, SEA },
};
})();
