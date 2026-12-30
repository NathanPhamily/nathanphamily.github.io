// The Pokémon's flat colouring (js/shade.js, `out.flat`), done on the graphics card: the painted sheet goes
// up as a picture and comes out as stepped cells, so nothing has to be read back and gone over cell by cell
const VS = `#version 300 es
void main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1); gl_Position = vec4(p * 4.0 - 1.0, 0.0, 1.0); }`;
const HEAD = `#version 300 es
precision highp float;
precision highp int;
const vec3 LUM = vec3(0.2126, 0.7152, 0.0722);
`;
// Each cell's colour and how much of it is painted
const CELLS = HEAD + `uniform sampler2D paint;
out vec4 o;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy) * ivec2(2, 4);
  vec4 s = vec4(0.0);
  for (int y = 0; y < 4; y++) for (int x = 0; x < 2; x++) s += texelFetch(paint, c + ivec2(x, y), 0);
  o = s / 8.0;
}`;
// How painted, and how light, it is round about: along, then down
const SOFT = HEAD + `uniform sampler2D cells;
uniform ivec2 dir;
uniform int reach;
uniform bool first;
out vec4 o;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy), size = textureSize(cells, 0);
  vec2 s = vec2(0.0);
  for (int k = -reach; k <= reach; k++) {
    ivec2 at = c + dir * k;
    if (at.x < 0 || at.y < 0 || at.x >= size.x || at.y >= size.y) continue;
    vec4 v = texelFetch(cells, at, 0);
    s += first ? vec2(v.a, dot(v.rgb, LUM)) : v.rg;
  }
  o = vec4(s / float(reach * 2 + 1), 0.0, 1.0);
}`;
// Two cells to a character's height, in stepped colour, and the line or mark each character has over it
const TONES = HEAD + `uniform sampler2D paint, cells, around;
uniform vec4 boxes[48];
uniform int many;
uniform vec2 cell;
uniform float depth;
uniform bool dusk;
uniform vec3 lamp;
layout(location = 0) out vec4 tone;
layout(location = 1) out vec4 mark;
float cov(ivec2 c) { ivec2 s = textureSize(cells, 0); return c.x < 0 || c.y < 0 || c.x >= s.x || c.y >= s.y ? 0.0 : texelFetch(cells, c, 0).a; }
float near(ivec2 c) { ivec2 s = textureSize(cells, 0); return c.x < 0 || c.y < 0 || c.x >= s.x || c.y >= s.y ? 0.0 : texelFetch(around, c, 0).r; }
vec3 q(vec3 c) { return clamp(floor(c / 12.0 + 0.5) * 12.0, 0.0, 255.0) / 255.0; }
void main() {
  tone = mark = vec4(0.0);
  ivec2 at = ivec2(gl_FragCoord.xy), c = ivec2(at.x, at.y >> 1), own = ivec2(-1);
  for (int k = 0; k < many; k++) { ivec4 b = ivec4(boxes[k]); if (c.x >= b.x && c.y >= b.y && c.x < b.x + b.z && c.y < b.y + b.w) { own = c - b.xy; break; } }
  if (own.x < 0) return;
  vec4 all = texelFetch(cells, c, 0);
  float c0 = all.a;
  if (c0 < 0.14) return;
  vec3 raw = all.rgb / c0 * 255.0, col = raw;
  vec2 soft2 = texelFetch(around, c, 0).rg;
  float nx = near(c - ivec2(1, 0)) - near(c + ivec2(1, 0)), ny = near(c - ivec2(0, 1)) - near(c + ivec2(0, 1));
  float lit = clamp(0.6 - (nx * 0.55 + ny * 0.8) * 2.2 + (soft2.r - 0.75) * 0.35, 0.0, 1.0);
  float cE = cov(c + ivec2(1, 0)), cW = cov(c - ivec2(1, 0)), cS = cov(c + ivec2(0, 1)), cN = cov(c - ivec2(0, 1));
  float most = 0.0;
  vec2 mid = vec2(0.0);
  vec4 half_[2];
  half_[0] = half_[1] = vec4(0.0);
  for (int y = 0; y < 4; y++) for (int x = 0; x < 2; x++) {
    vec4 p = texelFetch(paint, c * ivec2(2, 4) + ivec2(x, y), 0);
    half_[y >> 1] += p; most = max(most, p.a);
    mid += p.a * vec2(float(x) - 0.5, (float(y) - 1.5) / 1.5);
  }
  bool soft = most < 0.75, rim = (cE < 0.1 || cW < 0.1 || cS < 0.1 || cN < 0.1) && c0 < 0.78 && !soft;
  if (rim && c0 < 0.42) return;
  if (depth > 0.0) { col.r *= 1.0 - 0.37 * depth; col.g *= 1.0 - 0.1 * depth; col.b += 12.0 * depth; }
  else if (dusk) { col.r *= 0.83; col.b += 16.0; }
  if (lamp.z > 0.0) col += vec3(70.0, 62.0, 26.0) * max(0.0, 1.0 - length((vec2(c)) * cell - lamp.xy) / lamp.z);
  float grey = (col.r + col.g + col.b) / 3.0;
  col = grey + (col - grey) * 1.28;
  vec3 turn = col / max(raw, vec3(1.0));
  float whole = max(0.02, dot(col, LUM) / 255.0), fold = (dot(all.rgb, LUM) / c0 - soft2.g / max(0.05, soft2.r)) * 0.9, lift = 0.8 + 0.34 * lit, up = 0.0;
  for (int h = 0; h < 2; h++) {
    vec4 v = half_[h];
    if (v.a < (soft ? 0.4 : 1.7)) continue;
    vec3 u = v.rgb / v.a * 255.0 * turn;
    float l = max(0.02, dot(u, LUM) / 255.0), t = max(0.35, floor((l + fold) * lift * 9.0 + 0.5)) / 9.0;
    up = max(up, t);
    if (h == (at.y & 1)) { float a = soft ? v.a / 4.0 * 0.55 : 1.0; tone = vec4(q(u * min(1.7, t / l) + vec3(5.0, 5.0, 7.0)) * a, a); }
  }
  if (rim) {
    vec2 e = (vec2(cE - cW, cS - cN) * 0.5 + mid / 8.0) / cell;
    float ang = mod(atan(e.y, e.x) + 1.5707963, 3.14159265), pos = e.y > 0.0 ? 1.0 - c0 : c0;
    float g = ang < 0.42 || ang > 2.7215927 ? (pos < 0.3 ? 1.0 : pos > 0.7 ? 2.0 : 3.0) : ang > 1.15 && ang < 1.9915927 ? 4.0 : ang < 1.5707963 ? 5.0 : 6.0;
    mark = vec4(q(col * vec3(0.5, 0.5, 0.55)), g / 255.0);
  } else if (up > 0.3 && !soft && (own.x * 7 + own.y * 13) % 23 == 0) mark = vec4(q(col * 0.82 * up / whole), (up > 0.6 ? 7.0 : 8.0) / 255.0);
}`;
const SHOW = HEAD + `uniform sampler2D tones, marks, letters;
uniform vec2 pace, box, sheet;
uniform float tall, pad, perRow;
uniform float slots[9];
out vec4 o;
void main() {
  vec2 p = vec2(gl_FragCoord.x, tall - gl_FragCoord.y);
  ivec2 c = ivec2(p / pace), h = ivec2(c.x, int(p.y / pace.y * 2.0));
  o = texelFetch(tones, h, 0);
  vec4 m = texelFetch(marks, ivec2(c.x, c.y * 2), 0);
  int g = int(m.a * 255.0 + 0.5);
  if (g == 0) return;
  vec2 in_ = floor(p) - floor(vec2(c) * pace + 0.5) + pad;
  float a = texelFetch(letters, ivec2(vec2(mod(slots[g], perRow), floor(slots[g] / perRow)) * box + in_), 0).a;
  o = vec4(m.rgb * a, a) + o * (1.0 - a);
}`;
export const MARKS = "¯_-|\\/'.";

export function flatCast(gl) {
  const made = [], program = (fs) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); }
    gl.linkProgram(p); made.push(p);
    const at = {};
    return { p, u: (n) => (n in at ? at[n] : (at[n] = gl.getUniformLocation(p, n))) };
  };
  const cells = program(CELLS), soft = program(SOFT), tones = program(TONES), show = program(SHOW);
  if (made.some((p) => !gl.getProgramParameter(p, gl.LINK_STATUS))) { console.warn("flat:", made.map((p) => gl.getProgramInfoLog(p)).join(" ")); return null; }
  const none = gl.createVertexArray(), flatBoxes = new Float32Array(48 * 4);
  const texture = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [["MIN_FILTER", "NEAREST"], ["MAG_FILTER", "NEAREST"], ["WRAP_S", "CLAMP_TO_EDGE"], ["WRAP_T", "CLAMP_TO_EDGE"]]) gl.texParameteri(gl.TEXTURE_2D, gl["TEXTURE_" + k], gl[v]); return t; };
  const paintTex = texture(), T = [0, 1, 2, 3, 4].map(texture), F = [0, 1, 2, 3].map(() => gl.createFramebuffer());
  let cols = 0, rows = 0;
  const bind = (unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); };
  function fit(c, r) {
    if (c === cols && r === rows) return;
    cols = c; rows = r;
    T.forEach((t, i) => { bind(0, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, c, i > 2 ? r * 2 : r, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); });
    F.forEach((f, i) => { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T[i], 0); });
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, T[4], 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
  }
  // paint: the sheet everyone's painted on; boxes: [column, row, wide, tall] of the parts to show; the rest as the grid has it
  return function draw(paint, boxes, { cols, rows, cw, ch, depth, scene, lamp, pace, box, sheet, perRow, pad, slots, letters }) {
    fit(cols, rows);
    gl.disable(gl.BLEND); gl.bindVertexArray(none);
    const pass = (prog, target, w, h) => { gl.useProgram(prog.p); gl.bindFramebuffer(gl.FRAMEBUFFER, target); gl.viewport(0, 0, w, h); };
    bind(0, paintTex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paint);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    pass(cells, F[0], cols, rows); gl.uniform1i(cells.u("paint"), 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    const R = Math.max(2, Math.round((6 / cw) * 2));
    pass(soft, F[1], cols, rows); bind(1, T[0]); gl.uniform1i(soft.u("cells"), 1); gl.uniform2i(soft.u("dir"), 1, 0); gl.uniform1i(soft.u("reach"), R); gl.uniform1i(soft.u("first"), 1); gl.drawArrays(gl.TRIANGLES, 0, 3);
    pass(soft, F[2], cols, rows); bind(1, T[1]); gl.uniform2i(soft.u("dir"), 0, 1); gl.uniform1i(soft.u("reach"), Math.max(1, Math.round(R / 2))); gl.uniform1i(soft.u("first"), 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    pass(tones, F[3], cols, rows * 2); bind(1, T[0]); bind(2, T[2]);
    for (const [n, v] of [["paint", 0], ["cells", 1], ["around", 2], ["dusk", scene === "night" || scene === "dusk" ? 1 : 0]]) gl.uniform1i(tones.u(n), v);
    const list = boxes.length > 48 ? [[0, 0, cols, rows]] : boxes;
    list.forEach((b, i) => flatBoxes.set(b, i * 4));
    gl.uniform4fv(tones.u("boxes"), flatBoxes); gl.uniform1i(tones.u("many"), list.length); gl.uniform2f(tones.u("cell"), cw, ch); gl.uniform1f(tones.u("depth"), depth || 0); gl.uniform3f(tones.u("lamp"), ...(lamp || [0, 0, 0]));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND);
    pass(show, null, gl.canvas.width, gl.canvas.height); bind(0, letters); bind(1, T[3]); bind(2, T[4]);
    gl.uniform1i(show.u("letters"), 0); gl.uniform1i(show.u("tones"), 1); gl.uniform1i(show.u("marks"), 2);
    gl.uniform2f(show.u("pace"), ...pace); gl.uniform2f(show.u("box"), ...box); gl.uniform1f(show.u("tall"), gl.canvas.height); gl.uniform1f(show.u("pad"), pad); gl.uniform1f(show.u("perRow"), perRow); gl.uniform1fv(show.u("slots"), slots);
    // (only where they are: the rest of the screen has nothing to show)
    let x0 = cols, y0 = rows, x1 = 0, y1 = 0;
    for (const [x, y, w, h] of list) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + w); y1 = Math.max(y1, y + h); }
    gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor(x0 * pace[0]), Math.floor(gl.canvas.height - y1 * pace[1]) - 1, Math.ceil((x1 - x0) * pace[0]) + 2, Math.ceil((y1 - y0) * pace[1]) + 2);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.SCISSOR_TEST); gl.activeTexture(gl.TEXTURE0);
  };
}
