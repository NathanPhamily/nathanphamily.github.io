import { whiteOf, drawSwimming } from "./cast.js";
// A small ASCII stage: puppets from cast.js are painted at a few pixels per character,
// then sampled into shaded characters the same way the pond does it
import { SX, SY, DIRECT, createShader } from "./shade.js";
import { glGrid } from "./glyphs.js";

export function createGrid(canvas, inkNames, opts = {}) {
  const ctx = canvas.getContext("2d");
  const INK = Object.fromEntries(inkNames.map((n, i) => [n, i]));
  const styleCache = new Map();
  let palette = [], light = false;
  const shade = createShader();
  let chars, inks, rgb, mask, fill, font;
  // (the flat tint behind the characters, a pixel a cell)
  const tile = document.createElement("canvas"), tg = tile.getContext("2d");
  let flat = null;
  // A big grid (opts.gl) has its characters drawn with WebGL on a sheet of their own, then laid
  // onto the canvas in one go; without WebGL they're written out as text, below
  const sheet = opts.gl ? document.createElement("canvas") : null, gl = sheet && glGrid(sheet);
  // Everyone's flat colouring is the graphics card's to do where it can (js/flat.js); what was typed before
  // they're sampled is `back`, behind them, and in `chars` a 0 is a cell nothing's been typed in since
  const card = !!(opts.flat && gl?.able), paint = document.createElement("canvas");
  const pg = paint.getContext("2d", { willReadFrequently: !card });
  let back = null, backed = false, scenery = null;
  let paletteNum = [], reach = []; // (reach: the patches of painted pixels anyone could be in, this frame)
  const G = { INK, W: 0, H: 0, cols: 0, rows: 0, cw: 0, ch: 0, pan: 0 }; // (pan: how far along a wider scene the view is, set before `clear`)

  // The Pokémon can have a finer sheet of their own (opts.cast: its letters' size), laid under this one's characters
  const cast = opts.cast ? createGrid(document.createElement("canvas"), inkNames, { gl: true, fine: true, flat: true, fontSize: opts.cast }) : null;

  // Reading theme colors from CSS custom properties
  G.readPalette = () => {
    cast?.readPalette();
    const css = getComputedStyle(document.documentElement);
    palette = inkNames.map((n) => css.getPropertyValue("--ink-" + n).trim() || "#ccc");
    paletteNum = palette.map((p) => parseInt(p.slice(1, 7), 16) || 0xcccccc);
    light = document.documentElement.dataset.theme === "light";
    styleCache.clear();
  };

  // Sizing the canvas and character grid to its box
  G.resize = (box) => {
    const rect = box || canvas.getBoundingClientRect();
    cast?.resize(rect);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    G.W = rect.width; G.H = rect.height; G.dpr = dpr;
    canvas.width = Math.round(G.W * dpr);
    canvas.height = Math.round(G.H * dpr);
    const fontSize = (opts.fontSize ? opts.fontSize(G.W) : G.W < 520 ? 5 : G.W < 900 ? 5.5 : G.W < 1600 ? 6.5 : 7) * (opts.fine ? 0.76 : 1);
    ctx.font = `${fontSize}px "JetBrains Mono", ui-monospace, monospace`;
    font = ctx.font;
    ctx.textBaseline = "top";
    // (no ligatures: in this font ">=" would join into one sign and break the art)
    if ("textRendering" in ctx) ctx.textRendering = "optimizeSpeed";
    G.cw = ctx.measureText("M").width;
    G.ch = Math.round(fontSize * 1.2);
    G.cols = Math.ceil(G.W / G.cw);
    G.rows = Math.ceil(G.H / G.ch);
    if (gl) { sheet.width = canvas.width; sheet.height = canvas.height; gl.resize(`"JetBrains Mono", ui-monospace, monospace`, fontSize, G.cw, G.ch, dpr); }
    const n = G.cols * G.rows;
    if (n) { mask = new Uint8Array(n); tile.width = G.cols; tile.height = G.rows * (opts.flat ? 2 : 1); flat = tg.createImageData(tile.width, tile.height); fill = new Uint32Array(flat.data.buffer); }
    backed = false; back = card || cast?.card ? { chars: new Uint16Array(n), inks: new Uint8Array(n), rgb: new Uint32Array(n) } : null;
    chars = new Uint16Array(n); inks = new Uint8Array(n); rgb = new Uint32Array(n);
    paint.width = G.cols * SX;
    paint.height = G.rows * SY;
  };

  G.clear = () => {
    cast?.clear();
    chars.fill(32); backed = false;
    if (!card) { mask?.fill(0); fill?.fill(0); }
    reach = [];
    pg.setTransform(1, 0, 0, 1, 0, 0);
    pg.clearRect(0, 0, paint.width, paint.height);
    pg.setTransform(SX / G.cw, 0, 0, SY / G.ch, -G.pan * SX / G.cw, 0);
  };

  G.put = (x, y, c, ink) => {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= G.cols || y >= G.rows) return;
    const i = y * G.cols + x;
    chars[i] = c.charCodeAt(0);
    inks[i] = ink;
  };
  // (in a color of its own, as a 0xRRGGBB number)
  G.putRgb = (x, y, c, n) => {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= G.cols || y >= G.rows) return;
    const i = y * G.cols + x;
    chars[i] = c.charCodeAt(0); inks[i] = DIRECT; rgb[i] = n;
  };
  // Half a character's height of solid colour, Y counted in halves: what sways and flickers over the flat scenery
  G.dot = (x, Y, n) => {
    x = Math.round(x); Y = Math.round(Y); const y = Y >> 1;
    if (x < 0 || Y < 0 || x >= G.cols || y >= G.rows) return;
    const i = y * G.cols + x, me = Y & 1 ? 0x2584 : 0x2580, from = backed && !chars[i] ? back : null, was = (from ? from.inks : inks)[i] === DIRECT ? (from ? from.chars : chars)[i] : 0;
    chars[i] = was === 0x2588 || (was !== me && (was === 0x2584 || was === 0x2580)) ? 0x2588 : me; inks[i] = DIRECT; rgb[i] = n;
  };
  // What's in a cell now: its character code and its color as a 0xRRGGBB number, and
  // whether a puppet was sampled into it (null off the grid)
  G.peek = (x, y) => {
    if (x < 0 || y < 0 || x >= G.cols || y >= G.rows) return null;
    const i = y * G.cols + x, from = backed && !chars[i], ink = from ? back.inks[i] : inks[i];
    return { c: from ? back.chars[i] : chars[i], n: ink === DIRECT ? (from ? back.rgb[i] : rgb[i]) : parseInt((palette[ink] || "#cccccc").slice(1, 7), 16) || 0xcccccc, direct: ink === DIRECT };
  };
  G.text = (x, y, s, ink) => { for (let i = 0; i < s.length; i++) if (s[i] !== " ") G.put(x + i, y, s[i], ink); };
  // Writing a row including its spaces, so a bubble's inside stays clear
  G.row = (x, y, s, ink) => {
    for (let i = 0; i < s.length; i++) {
      const xx = x + i;
      if (xx < 0 || y < 0 || xx >= G.cols || y >= G.rows) continue;
      chars[y * G.cols + xx] = s.charCodeAt(i);
      inks[y * G.cols + xx] = ink;
    }
  };

  // Painting one puppet: turned, squashed at the feet (or about its middle, for a swimmer), flipped
  G.actor = (def, x, y, s, st, opt = {}) => {
    pg.save();
    pg.translate(x, y);
    const foot = def.h * s * (opt.mid ? 0.5 : 1);
    if (opt.fade) pg.globalAlpha = opt.fade; // (hazy with distance)
    if (opt.rot) {
      pg.translate((def.w * s) / 2, foot);
      pg.rotate(opt.rot);
      pg.translate((-def.w * s) / 2, -foot);
    }
    if (opt.sx || opt.sy) {
      pg.translate((def.w * s) / 2, foot);
      pg.scale(opt.sx || 1, opt.sy || 1);
      pg.translate((-def.w * s) / 2, -foot);
    }
    pg.scale(opt.flip ? -s : s, s);
    if (opt.flip) pg.translate(-def.w, 0);
    const wave = !def.parts.length && opt.wave;
    cover(def, wave ? Math.abs(wave.amt) : 0);
    if (wave) drawSwimming(pg, def.shiny && def.shinyBase ? def.shinyBase : def.base, def.w, def.h, wave);
    else def.draw(pg, st);
    if (opt.glow > 0) {
      pg.globalAlpha = Math.min(1, opt.glow);
      if (wave) drawSwimming(pg, whiteOf(def), def.w, def.h, wave); else pg.drawImage(whiteOf(def), 0, 0);
    }
    pg.restore();
    return [x, y, def.w * s, def.h * s];
  };

  // Paint of any other kind goes in with the puppets, and is read into characters along with them:
  // `reached` says where it was put (in the grid's own pixels)
  G.brush = pg;
  G.reached = (x0, y0, x1, y1) => { reach.push([(x0 - G.pan) / G.cw * SX, y0 / G.ch * SY, (x1 - G.pan) / G.cw * SX, y1 / G.ch * SY]); };

  // Noting where a puppet about to be painted reaches: its art and margin, as pg has it turned
  function cover(def, more) {
    const t = pg.getTransform(), pad = (def.pad || 0) + more;
    const b = [Infinity, Infinity, -Infinity, -Infinity];
    for (const x of [-pad, def.w + pad]) for (const y of [-pad, def.h + pad]) {
      const px = t.a * x + t.c * y + t.e, py = t.b * x + t.d * y + t.f;
      b[0] = Math.min(b[0], px); b[1] = Math.min(b[1], py);
      b[2] = Math.max(b[2], px); b[3] = Math.max(b[3], py);
    }
    reach.push(b);
  }

  // Turning the painted puppets into shaded characters (see shade.js), reading only as far as
  // they reach (and a cell more than the shading's softening does, so it comes out the same).
  // Patches that touch are read as one
  const size = (b) => (b[2] - b[0]) * (b[3] - b[1]);
  const valley = canvas.classList.contains("vale__cast"), vale = valley || canvas.classList.contains("legend__art");
  let depth = 0, lx, ly, radius, scene;
  G.lighting = (d, x, y, r) => {
    depth = Math.max(0, Math.min(1, d));
    lx = x; ly = y; radius = r;
    cast?.lighting(d, x, y, r);
  };
  const behind = () => { back.chars.set(chars); back.inks.set(inks); back.rgb.set(rgb); chars.fill(0); backed = true; };
  G.sample = () => {
    if (cast) {
      cast.sample();
      if (cast.card) return behind();
      // (what was typed where one of them is now is behind it)
      cast.covered((x, y) => { const i = Math.min(G.rows - 1, ((y + 0.5) * cast.ch / G.ch) | 0) * G.cols + Math.min(G.cols - 1, ((x + 0.5) * cast.cw / G.cw) | 0); chars[i] = 32; });
      return;
    }
    scene = valley ? document.documentElement.dataset.vale : opts.scene?.();
    if (card) behind();
    if (!reach.length) return;
    const rx = Math.max(2, Math.round((6 / G.cw) * 2)) + 1, ry = Math.max(1, Math.round((rx - 1) / 2)) + 1;
    let list = [];
    for (const r of reach) {
      let b = [Math.max(0, Math.floor(r[0] / SX) - rx), Math.max(0, Math.floor(r[1] / SY) - ry), Math.min(G.cols, Math.ceil(r[2] / SX) + rx), Math.min(G.rows, Math.ceil(r[3] / SY) + ry)];
      if (b[2] <= b[0] || b[3] <= b[1]) continue;
      for (let i = 0; i < list.length; i++) {
        const o = list[i];
        if (o[0] >= b[2] || b[0] >= o[2] || o[1] >= b[3] || b[1] >= o[3]) continue;
        const both = [Math.min(b[0], o[0]), Math.min(b[1], o[1]), Math.max(b[2], o[2]), Math.max(b[3], o[3])];
        // (on a fine grid two that only just touch are cheaper read apart than with all that's between them)
        const lap = Math.min(b[2], o[2]) - Math.max(b[0], o[0]) > 2 * rx && Math.min(b[3], o[3]) - Math.max(b[1], o[1]) > 2 * ry;
        if (opts.fine && !(vale && lap) && size(both) > (size(b) + size(o)) * 1.1) continue;
        b = both;
        list.splice(i, 1); i = -1;
      }
      list.push(b);
    }
    reach = list.map(([x, y, x1, y1]) => [x, y, x1 - x, y1 - y]);
    if (card) return;
    for (const [x, y, w, h] of reach) shade(pg.getImageData(x * SX, y * SY, w * SX, h * SY).data, w, h, G.cw, G.ch, light, { chars, inks, rgb, mask, fill, depth, scene, flat: opts.flat, lamp: radius > 0 ? [lx, ly, radius] : null }, { ox: x, oy: y, stride: G.cols });
  };

  G.covered = (f) => {
    for (const [x, y, w, h] of reach) for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (fill[(opts.flat ? j * 2 + 1 : j) * G.cols + i] >>> 24 > 200) f(i, j);
  };
  G.sheet = canvas; G.card = card;
  // (a picture of what's behind everyone, laid under them: the pond's, whose letters are another size)
  G.scenery = (pic) => { scenery = pic; };
  if (cast) { G.actor = cast.actor; G.brush = cast.brush; G.reached = cast.reached; }

  function styleFor(i) {
    if (inks[i] !== DIRECT) return palette[inks[i]];
    const key = rgb[i];
    let s = styleCache.get(key);
    if (!s) { s = "#" + key.toString(16).padStart(6, "0"); styleCache.set(key, s); }
    return s;
  }

  // Painting runs of same-colored characters
  G.render = () => {
    const { cols, rows, cw, ch } = G;
    ctx.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
    ctx.clearRect(0, 0, G.W, G.H);
    if (backed && gl.lost) { for (let i = 0; i < chars.length; i++) if (!chars[i]) { chars[i] = back.chars[i]; inks[i] = back.inks[i]; rgb[i] = back.rgb[i]; } backed = false; }
    if (backed) {
      const type = (what, over) => gl.letters(what.chars, cols, what.inks, what.rgb, paletteNum, DIRECT, null, over), lay = (pic) => ctx.drawImage(pic, 0, 0, G.W, G.H);
      gl.clear();
      if (scenery) lay(scenery);
      type(back, chars);
      if (cast) { lay(sheet); cast.render(); lay(cast.sheet); gl.clear(); }
      else gl.cast(paint, reach, { cols, rows, cw, ch, depth, scene, lamp: radius > 0 ? [lx, ly, radius] : null });
      type({ chars, inks, rgb });
      if (G.monochrome) ctx.filter = "grayscale(1)";
      lay(sheet);
      if (G.monochrome) ctx.filter = "none";
      return;
    }
    if (cast) { cast.render(); ctx.drawImage(cast.sheet, 0, 0, G.W, G.H); }
    if (mask) {
      if (reach.length) { tg.putImageData(flat, 0, 0); ctx.imageSmoothingEnabled = false; ctx.drawImage(tile, 0, 0, cols * cw, rows * ch); ctx.imageSmoothingEnabled = true; }
      ctx.font = font;
    }
    if (gl?.draw(chars, cols, inks, rgb, paletteNum, DIRECT, null, mask)) { ctx.drawImage(sheet, 0, 0, G.W, G.H); return; }
    let current = "", bold = false;
    for (let y = 0; y < rows; y++) {
      const base = y * cols;
      let x = 0;
      while (x < cols) {
        if (chars[base + x] === 32) { x++; continue; }
        const style = styleFor(base + x);
        if (mask && bold !== !!mask[base + x]) {
          bold = !!mask[base + x];
          ctx.font = bold ? "800 " + font : font;
        }
        let s = "", end = x;
        while (end < cols) {
          const j = base + end;
          if (mask && !!mask[j] !== bold) break;
          if (chars[j] === 32) {
            if (end + 1 >= cols || chars[j + 1] === 32 || styleFor(j + 1) !== style) break;
          } else if (styleFor(j) !== style) break;
          s += String.fromCharCode(chars[j]);
          end++;
        }
        if (style !== current) { ctx.fillStyle = style; current = style; }
        ctx.fillText(s, x * cw, y * ch);
        x = end;
      }
    }
  };

  return G;
}

// A shiny Pokémon's sparkle, the way it bursts in the games: a star that grows, flashes and
// fades, two ticks a frame. Its middle is bright and its rays warm
export const SHINE = [
  ["+"],
  [" | ", "-+-", " | "],
  ["\\ | /", " \\|/ ", "--*--", " /|\\ ", "/ | \\"],
  [" \\|/ ", "--*--", " /|\\ "],
  [" . ", ".+.", " . "],
  ["."],
];
export function shineAt(put, x, y, frame, bright, warm) {
  const f = SHINE[frame];
  if (!f) return;
  f.forEach((row, i) => {
    for (let j = 0; j < row.length; j++) if (row[j] !== " ") put(x - (row.length >> 1) + j, y - (f.length >> 1) + i, row[j], "*+".includes(row[j]) ? bright : warm);
  });
}
