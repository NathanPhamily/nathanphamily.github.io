import { tintLayer } from "./colour.js";
// A small ASCII stage: puppets from cast.js are painted at a few pixels per character,
// then sampled into shaded characters the same way the pond does it
import { SX, SY, DIRECT, createShader } from "./shade.js";

export function createGrid(canvas, inkNames, opts = {}) {
  const ctx = canvas.getContext("2d");
  const paint = document.createElement("canvas");
  const pg = paint.getContext("2d", { willReadFrequently: true });
  const INK = Object.fromEntries(inkNames.map((n, i) => [n, i]));
  const styleCache = new Map();
  let palette = [], light = false;
  const shade = createShader(), tint = opts.crisp ? null : tintLayer();
  let chars, inks, rgb, mask, font;
  const G = { INK, W: 0, H: 0, cols: 0, rows: 0, cw: 0, ch: 0 };

  // Reading theme colors from CSS custom properties
  G.readPalette = () => {
    const css = getComputedStyle(document.documentElement);
    palette = inkNames.map((n) => css.getPropertyValue("--ink-" + n).trim() || "#ccc");
    light = document.documentElement.dataset.theme === "light";
    styleCache.clear();
  };

  // Sizing the canvas and character grid to its box
  G.resize = () => {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    G.W = rect.width; G.H = rect.height; G.dpr = dpr;
    canvas.width = Math.round(G.W * dpr);
    canvas.height = Math.round(G.H * dpr);
    const fontSize = opts.fontSize ? opts.fontSize(G.W) : G.W < 520 ? 5 : G.W < 900 ? 5.5 : G.W < 1600 ? 6.5 : 7;
    ctx.font = `${fontSize}px "JetBrains Mono", ui-monospace, monospace`;
    font = ctx.font;
    ctx.textBaseline = "top";
    // (no ligatures: in this font ">=" would join into one sign and break the art)
    if ("textRendering" in ctx) ctx.textRendering = "optimizeSpeed";
    G.cw = ctx.measureText("M").width;
    G.ch = Math.round(fontSize * 1.2);
    G.cols = Math.ceil(G.W / G.cw);
    G.rows = Math.ceil(G.H / G.ch);
    const n = G.cols * G.rows;
    if (opts.crisp) mask = new Uint8Array(n);
    chars = new Uint16Array(n); inks = new Uint8Array(n); rgb = new Uint32Array(n);
    paint.width = G.cols * SX;
    paint.height = G.rows * SY;
  };

  G.clear = () => {
    chars.fill(32);
    mask?.fill(0);
    pg.setTransform(1, 0, 0, 1, 0, 0);
    pg.clearRect(0, 0, paint.width, paint.height);
    pg.setTransform(SX / G.cw, 0, 0, SY / G.ch, 0, 0);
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
  // What's in a cell now: its character code and its color as a 0xRRGGBB number, and
  // whether a puppet was sampled into it (null off the grid)
  G.peek = (x, y) => {
    if (x < 0 || y < 0 || x >= G.cols || y >= G.rows) return null;
    const i = y * G.cols + x, ink = inks[i];
    return { c: chars[i], n: ink === DIRECT ? rgb[i] : parseInt((palette[ink] || "#cccccc").slice(1, 7), 16) || 0xcccccc, direct: ink === DIRECT };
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

  // Painting one puppet: turned, squashed at the feet, flipped
  G.actor = (def, x, y, s, st, opt = {}) => {
    pg.save();
    pg.translate(x, y);
    if (opt.rot) {
      pg.translate((def.w * s) / 2, def.h * s);
      pg.rotate(opt.rot);
      pg.translate((-def.w * s) / 2, -def.h * s);
    }
    if (opt.sx || opt.sy) {
      pg.translate((def.w * s) / 2, def.h * s);
      pg.scale(opt.sx || 1, opt.sy || 1);
      pg.translate((-def.w * s) / 2, -def.h * s);
    }
    pg.scale(opt.flip ? -s : s, s);
    if (opt.flip) pg.translate(-def.w, 0);
    def.draw(pg, st);
    pg.restore();
    return [x, y, def.w * s, def.h * s];
  };

  // Turning the painted puppets into shaded characters (see shade.js)
  G.sample = () => {
    const data = pg.getImageData(0, 0, paint.width, paint.height).data;
    shade(data, G.cols, G.rows, G.cw, G.ch, light, { chars, inks, rgb, mask, tint: tint?.begin(G.cols,G.rows) });
  };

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
    // Keep the original colours under the pond's heavier character texture.
    if (mask) {
      ctx.drawImage(paint, 0, 0, cols * cw, rows * ch);
      ctx.font = font;
    } else tint.draw(ctx,cols*cw,rows*ch);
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
