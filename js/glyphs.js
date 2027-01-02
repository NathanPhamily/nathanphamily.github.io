// The pond's character grid, drawn with WebGL: each character is drawn once into a sheet,
// then every cell goes out in a single draw. (One fillText per run of characters was most
// of what a frame cost: the grid is tens of thousands of cells.) Gives null where WebGL2
// isn't there, and the pond draws its text itself
import { flatCast, MARKS } from "./flat.js";
const VS = `#version 300 es
in vec2 corner;
in vec3 cell; // column, row, character
in vec4 color;
uniform vec2 step, box, view;
uniform float pad, perRow;
uniform vec2 sheet;
out vec2 uv;
out vec4 ink;
void main() {
  vec2 p = floor(cell.xy * step + 0.5) - pad + corner * box;
  gl_Position = vec4(p / view * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
  vec2 slot = vec2(mod(cell.z, perRow), floor(cell.z / perRow));
  uv = (slot + corner) * box / sheet;
  ink = color;
}`;
const FS = `#version 300 es
precision highp float;
in vec2 uv;
in vec4 ink;
uniform sampler2D tex;
out vec4 o;
void main() { float a = texture(tex, uv).a; o = vec4(ink.rgb * a, a); }`;

const PAD = 2, SHEET_W = 2048;

export function glGrid(canvas) {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
  if (!gl) return null;
  const sheet = document.createElement("canvas"), sg = sheet.getContext("2d");
  let prog, buf, tex, vao, u = {}, lost = false, flat;
  let font = "", step = [1, 1], box = [1, 1], perRow = 1, glyphs = new Map(), sheetDirty = true;
  let data = new ArrayBuffer(0), u16, u8;

  function setup() {
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    for (const n of ["step", "box", "view", "pad", "perRow", "sheet", "tex"]) u[n] = gl.getUniformLocation(prog, n);
    vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const corners = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, corners);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    const c = gl.getAttribLocation(prog, "corner");
    gl.enableVertexAttribArray(c); gl.vertexAttribPointer(c, 2, gl.FLOAT, false, 0, 0);
    buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    // (each cell: column, row, character as 16-bit numbers, then its color as 4 bytes)
    const a = gl.getAttribLocation(prog, "cell"), b = gl.getAttribLocation(prog, "color");
    gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 3, gl.UNSIGNED_SHORT, false, 12, 0); gl.vertexAttribDivisor(a, 1);
    gl.enableVertexAttribArray(b); gl.vertexAttribPointer(b, 4, gl.UNSIGNED_BYTE, true, 12, 8); gl.vertexAttribDivisor(b, 1);
    tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(u.tex, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    sheetDirty = true; flat = undefined;
    return true;
  }
  if (!setup()) return null;
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); lost = true; });
  canvas.addEventListener("webglcontextrestored", () => { lost = !setup(); });

  // (where the plain characters are, for looking them up quickly)
  const quick = new Int16Array(256).fill(-1);
  // A character's place on the sheet, drawing it there the first time it's asked for
  function glyph(code, bold) {
    // Cache both weights in the same atlas, keyed above the 16-bit character range.
    const key = bold ? code + 65536 : code;
    let g = glyphs.get(key);
    if (g !== undefined) return g;
    g = glyphs.size;
    const x = (g % perRow) * box[0], y = Math.floor(g / perRow) * box[1];
    if (y + box[1] > sheet.height) {
      // (the sheet grows, keeping what's on it)
      const old = sg.getImageData(0, 0, sheet.width, sheet.height);
      sheet.height *= 2;
      sg.putImageData(old, 0, 0);
      pen();
    }
    sg.font = bold ? "800 " + font : font;
    sg.fillText(String.fromCharCode(code), x + PAD, y + PAD);
    glyphs.set(key, g);
    if (key < 256) quick[key] = g;
    sheetDirty = true;
    return g;
  }
  function pen() { sg.font = font; sg.textBaseline = "top"; sg.fillStyle = "#fff"; }

  // Every non-space cell of a grid cols wide, in its ink: palette[inks[i]], or rgb[i] where the ink is direct.
  // Where `over` has something of its own (even a space), this one's is left out
  function letters(chars, cols, inks, rgb, palette, direct, pigment, over, paint, stipple) {
    const n = chars.length;
    if (data.byteLength < n * 12) { data = new ArrayBuffer(n * 12); u16 = new Uint16Array(data); u8 = new Uint8Array(data); }
    let k = 0;
    for (let i = 0; i < n; i++) {
      if (over && over[i]) continue;
      const blank = chars[i] === 32 || chars[i] === 0;
      // A faint character shows the brushed area even between sparse scenery glyphs.
      if (blank && !(stipple?.(i))) continue;
      const c = blank ? 43 : chars[i];
      const raw = blank ? 0x40505a : inks[i] === direct ? rgb[i] : palette[inks[i]];
      const v = paint ? paint(i, raw) : raw;
      const o = k * 6, b = k * 12 + 8;
      u16[o] = i % cols; u16[o + 1] = (i / cols) | 0; u16[o + 2] = c < 256 && quick[c] >= 0 && !(pigment && pigment[i]) ? quick[c] : glyph(c, pigment?.[i]);
      u8[b] = (v >> 16) & 255; u8[b + 1] = (v >> 8) & 255; u8[b + 2] = v & 255; u8[b + 3] = 255;
      k++;
    }
    if (!k) return;
    gl.useProgram(prog);
    gl.bindVertexArray(vao);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    loadSheet();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(data, 0, k * 12), gl.STREAM_DRAW);
    gl.uniform2f(u.step, step[0], step[1]);
    gl.uniform2f(u.box, box[0], box[1]);
    gl.uniform2f(u.view, canvas.width, canvas.height);
    gl.uniform1f(u.pad, PAD);
    gl.uniform1f(u.perRow, perRow);
    gl.uniform2f(u.sheet, sheet.width, sheet.height);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, k);
  }
  function loadSheet() { if (sheetDirty) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet); sheetDirty = false; } }
  function clear(flash) {
    gl.viewport(0, 0, canvas.width, canvas.height);
    if (flash) gl.clearColor(flash[0] * flash[3], flash[1] * flash[3], flash[2] * flash[3], flash[3]);
    else gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  return {
    canvas,
    get lost() { return lost; },
    clear, letters,
    // Everyone painted on a sheet, in the flat colouring (js/flat.js). False where the card can't
    cast(paint, boxes, at) {
      if (flat === undefined) flat = flatCast(gl);
      if (!flat) return false;
      if (!boxes.length) return true;
      const slots = [0, ...[...MARKS].map((c) => glyph(c.charCodeAt(0), true))];
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); loadSheet();
      flat(paint, boxes, { ...at, pace: step, box, sheet, perRow, pad: PAD, slots, letters: tex });
      return true;
    },
    get able() { if (flat === undefined) flat = flatCast(gl); return !!flat; },
    // The grid's cell size and font, as the pond lays it out (in CSS pixels)
    resize(fontCss, fontSize, cw, ch, dpr) {
      const f = `${fontSize * dpr}px ${fontCss}`;
      step = [cw * dpr, ch * dpr];
      const nb = [Math.ceil(cw * dpr) + 2 * PAD, Math.ceil(ch * dpr) + 2 * PAD];
      if (f !== font || nb[0] !== box[0] || nb[1] !== box[1]) {
        font = f; box = nb;
        perRow = Math.floor(SHEET_W / box[0]);
        sheet.width = SHEET_W; sheet.height = box[1] * 8;
        pen();
        glyphs = new Map(); quick.fill(-1);
        sheetDirty = true;
      }
    },
    // (flash: [r, g, b, a] (0-1) laid over everything first, or null)
    draw(chars, cols, inks, rgb, palette, direct, flash, pigment, paint, stipple) {
      if (lost) return false;
      clear(flash); letters(chars, cols, inks, rgb, palette, direct, pigment, null, paint, stipple);
      return true;
    },
  };
}
