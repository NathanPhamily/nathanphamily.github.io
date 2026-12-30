// Turning painted Pokémon into colored characters. Each character cell is sampled as a
// 2x4 block of painted pixels: the block's coverage picks an edge glyph that sits where
// the outline really runs, dark strokes in the art become line glyphs, and everything
// else gets a glyph by the art's own brightness, drawn in the art's own color.
export const SX = 2, SY = 4;
export const DIRECT = 255;
// A short ramp of glyphs, thinnest to thickest: fewer kinds of glyph read calmer
const RAMP = " .:-+*#@";
const N = SX * SY;
const q = (c) => { const v = Math.round(c / 12) * 12; return v < 0 ? 0 : v > 255 ? 255 : v; };
// (this runs for every cell of every Pokémon on every frame, so what can be looked up is)
const PART = Float64Array.from({ length: 256 }, (_, i) => i / 255), KX = Uint8Array.from({ length: N }, (_, k) => k % SX), KY = Uint8Array.from({ length: N }, (_, k) => (k / SX) | 0);
const pack = (r, g, b) => (q(r) << 16) | (q(g) << 8) | q(b);
const lumOf = (r, g, b) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

// Where a character's ink sits in its cell, in the same 2x4 blocks the paint is read in: a cell of the
// art gets the one shaped most like it, so an eye or a claw is drawn with the characters' own shapes.
// (Each block's brightness goes down to one of four steps, so every pattern there can be is looked up
// once and remembered.)
const SET = " .,:;-=+*~^'\"/\\|_()<>[]{}!?icvxzoesnuTLJYVXOUCDPbdqpAH8#%&$0QWM@";
let shapes = null;
const best = new Uint8Array(65536);
function measure() {
  const w = 20, h = 40, c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d", { willReadFrequently: true }); g.font = '800 33px "JetBrains Mono", ui-monospace, Consolas, monospace'; g.textBaseline = "top"; g.fillStyle = "#fff";
  let top = 0;
  shapes = [...SET].map((ch) => {
    g.clearRect(0, 0, w, h); g.fillText(ch, 0, 0);
    const d = g.getImageData(0, 0, w, h).data, v = new Float32Array(N);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) v[((y / 10) | 0) * SX + ((x / 10) | 0)] += d[(y * w + x) * 4 + 3] / 25500;
    return v;
  });
  for (const s of shapes) for (const v of s) top = Math.max(top, v);
  for (const s of shapes) for (let k = 0; k < N; k++) s[k] /= top * 0.82;
}
function shaped(key) {
  if (best[key]) return best[key];
  if (!shapes) measure();
  let at = 0, least = 1e9;
  for (let i = 1; i < shapes.length; i++) {
    let d = 0;
    for (let k = 0; k < N; k++) { const e = ((key >> (k * 2)) & 3) / 3 - shapes[i][k]; d += e * e; }
    if (d < least) { least = d; at = i; }
  }
  return (best[key] = SET.charCodeAt(at));
}
document.fonts?.load?.('800 33px "JetBrains Mono"').then(() => { shapes = null; best.fill(0); }, () => {});
const byte = (v) => (v < 0 ? 0 : v > 255 ? 255 : v | 0), abgr = (r, g, b, a) => ((byte(a * 255) << 24) | (byte(b) << 16) | (byte(g) << 8) | byte(r)) >>> 0;

// Glyphs for a line through a cell, by its angle (0 = flat) and height in the cell (0 = top)
function lineGlyph(ang, pos) {
  const a = ((ang % Math.PI) + Math.PI) % Math.PI; // 0..PI
  if (a < 0.42 || a > Math.PI - 0.42) return pos < 0.3 ? "¯" : pos > 0.7 ? "_" : "-";
  if (a > 1.15 && a < Math.PI - 1.15) return "|";
  return a < Math.PI / 2 ? "\\" : "/";
}

export function createShader() {
  let n = 0, cov, cr, cg, cb, lum, blurA, tmp;
  const sa = new Float32Array(N), sl = new Float32Array(N);
  const sr = new Float32Array(N), sg = new Float32Array(N), sb = new Float32Array(N);

  function ensure(cells) {
    if (cells <= n) return;
    n = cells;
    cov = new Float32Array(n); cr = new Float32Array(n); cg = new Float32Array(n); cb = new Float32Array(n);
    lum = new Float32Array(n); blurA = new Float32Array(n); tmp = new Float32Array(n);
  }

  function blur(cols, rows, rx, ry) {
    for (let y = 0; y < rows; y++) {
      let acc = 0;
      const o = y * cols;
      for (let x = -rx; x < cols; x++) {
        if (x + rx < cols) acc += cov[o + x + rx];
        if (x - rx - 1 >= 0) acc -= cov[o + x - rx - 1];
        if (x >= 0) tmp[o + x] = acc / (rx * 2 + 1);
      }
    }
    for (let x = 0; x < cols; x++) {
      let acc = 0;
      for (let y = -ry; y < rows; y++) {
        if (y + ry < rows) acc += tmp[(y + ry) * cols + x];
        if (y - ry - 1 >= 0) acc -= tmp[(y - ry - 1) * cols + x];
        if (y >= 0) blurA[y * cols + x] = acc / (ry * 2 + 1);
      }
    }
  }

  // data: RGBA pixels painted at SX x SY per cell; out: { chars, inks, rgb } to write into.
  // It can shade just a patch of the grid: at.ox/at.oy is where the patch sits in the grid
  // (at.stride its width), at.dx/at.dy where it sits in the pixels (at.dataCols their width)
  const at4 = new Int32Array(N);
  return function shade(data, cols, rows, cw, ch, light, out, at = {}) {
    const { ox = 0, oy = 0, stride = cols, dx: px = 0, dy: py = 0, dataCols = cols } = at;
    ensure(cols * rows);
    const bw = dataCols * SX;
    const top = RAMP.length - 1;
    const px32 = new Uint32Array(data.buffer, data.byteOffset, data.byteLength >> 2);
    for (let k = 0; k < N; k++) at4[k] = (KY[k] * bw + KX[k]) * 4; // (each pixel of a cell from its first)

    // Pass 1: coverage and color of each cell
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        // (most cells have nothing painted in them: a look at their pixels whole says so)
        const p = (y + py) * SY * bw + (x + px) * SX;
        if (!(px32[p] | px32[p + 1] | px32[p + bw] | px32[p + bw + 1] | px32[p + 2 * bw] | px32[p + 2 * bw + 1] | px32[p + 3 * bw] | px32[p + 3 * bw + 1])) { cov[i] = 0; continue; }
        let a = 0, r = 0, g = 0, b = 0;
        for (let k = 0; k < N; k++) {
          const o = p * 4 + at4[k], pa = PART[data[o + 3]];
          a += pa; r += data[o] * pa; g += data[o + 1] * pa; b += data[o + 2] * pa;
        }
        cov[i] = a / N;
        const w = a || 1;
        cr[i] = r / w; cg[i] = g / w; cb[i] = b / w;
        lum[i] = a > 0.1 ? lumOf(cr[i], cg[i], cb[i]) : 0;
      }
    }

    // A rounded "height" from the silhouette, for a soft light from the upper left
    const R = Math.max(2, Math.round((6 / cw) * 2));
    blur(cols, rows, R, Math.max(1, Math.round(R / 2)));

    // Pass 2: a glyph and color for each covered cell
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        const c0 = cov[i];
        if (c0 < 0.14) continue;
        let r = cr[i], g = cg[i], b = cb[i];
        const L = lum[i], tint = out.tint;
        if (tint) {
          const a = 4 * ((y + oy) * stride + x + ox);
          const m = (r + g + b) / 3;
          tint[a] = m + (r - m) * 1.7;
          tint[a + 1] = m + (g - m) * 1.7;
          tint[a + 2] = m + (b - m) * 1.7;
          tint[a + 3] = c0 * (light ? 108 : 76);
        }
        const west = x > 0, east = x < cols - 1, north = y > 0, south = y < rows - 1;
        const nx = (west ? blurA[i - 1] : 0) - (east ? blurA[i + 1] : 0), ny = (north ? blurA[i - cols] : 0) - (south ? blurA[i + cols] : 0);
        const lit = Math.max(0, Math.min(1, 0.6 - (nx * 0.55 + ny * 0.8) * 2.2 + (blurA[i] - 0.75) * 0.35));
        let glyph, f, stroke = false;

        // Reading the cell's 2x4 pixels again for its shape
        let mx = 0, my = 0, lmax = 0, amax = 0;
        const p4 = ((y + py) * SY * bw + (x + px) * SX) * 4;
        for (let k = 0; k < N; k++) {
          const o = p4 + at4[k];
          sa[k] = PART[data[o + 3]];
          sr[k] = data[o]; sg[k] = data[o + 1]; sb[k] = data[o + 2];
          sl[k] = sa[k] > 0.4 ? lumOf(sr[k], sg[k], sb[k]) : -1;
          if (sl[k] > lmax) lmax = sl[k];
          if (sa[k] > amax) amax = sa[k];
        }
        const cE = east ? cov[i + 1] : 0, cW = west ? cov[i - 1] : 0, cS = south ? cov[i + cols] : 0, cN = north ? cov[i - cols] : 0, outside = cE < 0.1 || cW < 0.1 || cS < 0.1 || cN < 0.1;

        if (out.fill) {
          // Characters do the drawing: how dense they are is the light and shade, and all there is
          // behind them is one flat deep tint of the colour per cell
          const soft = amax < 0.75, rim = outside && c0 < 0.78 && !soft;
          if (rim && c0 < 0.32) continue; // (a clean step at the edge, no halo)
          let low = 1; for (let k = 0; k < N; k++) if (sl[k] >= 0 && sl[k] < low) low = sl[k];
          const line = low < 0.2 && lmax > 0.42; // (an eye, a mouth, a line of the drawing)
          if (out.depth) { r *= 1 - 0.37 * out.depth; g *= 1 - 0.1 * out.depth; b += 12 * out.depth; }
          else if (out.scene === "night" || out.scene === "dusk") { r *= 0.83; b += 16; }
          if (out.lamp) { const [lx, ly, lr] = out.lamp, near = 1 - Math.hypot((x + ox) * cw - lx, (y + oy) * ch - ly) / lr; if (near > 0) { r += 70 * near; g += 62 * near; b += 26 * near; } }
          const grey = (r + g + b) / 3; r = grey + (r - grey) * 1.28; g = grey + (g - grey) * 1.28; b = grey + (b - grey) * 1.28;
          let m = 0, key = 0;
          for (let k = 0; k < N; k++) { const v = sl[k] < 0 ? 0 : sa[k] * (0.2 + 0.8 * sl[k]) * (0.62 + 0.5 * lit); sl[k] = v; if (v > m) m = v; }
          for (let k = 0; k < N; k++) { const v = m ? m * (sl[k] / m) ** 1.6 : 0; key |= Math.min(3, Math.round(v * 3.3)) << (k * 2); }
          const j = (y + oy) * stride + x + ox, up = rim ? 1.3 : 1.12 + 0.2 * lit, on = line ? 0.2 : rim ? 0.32 : 0.46;
          out.chars[j] = key ? shaped(key) : 32;
          out.inks[j] = DIRECT; out.mask[j] = 1;
          out.rgb[j] = pack(r * up + 16, g * up + 16, b * up + 16);
          out.fill[j] = abgr(r * on, g * on, b * on, soft ? c0 * 0.55 : 1);
          continue;
        }

        // (a faded cell, like a body under the water, is see-through all over, not an edge)
        if (c0 < 0.78 && outside && amax > 0.7) {
          // Silhouette: where the covered part of the cell sits says which way the edge runs
          for (let k = 0; k < N; k++) { mx += sa[k] * (KX[k] - 0.5); my += sa[k] * (KY[k] - 1.5) / 1.5; }
          const gx = (cE - cW) * 0.5 + mx / N, gy = (cS - cN) * 0.5 + my / N;
          // The edge runs across the direction the cover grows in (scaled to pixels)
          const px = gx / cw, py = gy / ch;
          const ang = Math.atan2(py, px) + Math.PI / 2;
          // Where along the cell a flat edge sits: filled from the bottom puts it low, and so on
          const pos = py > 0 ? 1 - c0 : c0;
          glyph = lineGlyph(ang, pos);
          if (glyph === "|") glyph = px > 0 ? "(" : ")";
          f = light ? 0.55 : 0.95;
        } else {
          // Dark strokes in the art (eye rims, mouths): the dark pixels' own line
          let dn = 0, dx = 0, dy = 0;
          const dark = Math.min(0.18, lmax * 0.4);
          for (let k = 0; k < N; k++) if (sl[k] >= 0 && sl[k] < dark) { dn++; dx += KX[k]; dy += KY[k]; }
          if (dn >= 2 && dn <= N - 2 && lmax > 0.3) {
            stroke = true;
            dx /= dn; dy /= dn;
            let sxx = 0, syy = 0, sxy = 0;
            for (let k = 0; k < N; k++) {
              if (!(sl[k] >= 0 && sl[k] < dark)) continue;
              const ex = (KX[k] - dx) * cw / SX, ey = (KY[k] - dy) * ch / SY;
              sxx += ex * ex; syy += ey * ey; sxy += ex * ey;
            }
            const ang = 0.5 * Math.atan2(2 * sxy, sxx - syy);
            glyph = lineGlyph(ang, (dy + 0.5) / SY);
            // Drawn in a deep shade of the color around it
            let lr = 0, lg = 0, lb = 0, ln = 0;
            for (let k = 0; k < N; k++) if (sl[k] >= dark) { lr += sr[k]; lg += sg[k]; lb += sb[k]; ln++; }
            if (ln) { r = lr / ln; g = lg / ln; b = lb / ln; }
            f = light ? 0.38 : 0.5;
          } else if (dn > N - 2 && !light) {
            // A dark patch (pupils, deep shadow) stays open, so it reads as dark
            glyph = L < 0.08 ? " " : ".";
            f = 0.8;
          } else {
            // Body: density from the art's brightness, nudged by the light
            // (dark colors still get a solid glyph: their color already says they're dark)
            const v = light ? 0.62 + 0.38 * Math.pow(1 - L, 0.8) : (0.22 + 0.78 * L) * (0.9 + 0.2 * lit);
            const lvl = Math.max(1, Math.min(top, Math.round(c0 * Math.min(1, v * 1.05) * top)));
            glyph = RAMP[lvl];
            f = light ? 0.5 + 0.12 * lit : 0.82 + 0.3 * lit;
          }
        }
        if (glyph === " ") {
          continue;
        }
        if (tint) {
          const low = Math.min(r,g,b), high = Math.max(r,g,b), m = (r+g+b)/3;
          const sat = 1 + Math.min(1.18, (high-low)/42);
          const scale = light ? Math.min(1, 112 / Math.max(1, L * 255)) : Math.min(2.2, 260 / Math.max(1,high));
          const lift = light ? 0 : Math.max(0, 71 - m * scale);
          const k = light ? 0.78 + lit * 0.12 : 0.98 + lit * 0.11;
          r = (m + (r-m)*sat)*scale*k + lift;
          g = (m + (g-m)*sat)*scale*k + lift;
          b = (m + (b-m)*sat)*scale*k + lift;
          f = f <= 0.5 ? (light ? 0.44 : 0.74) : 1;
        } else if (light) {
          // Richer and darker, so it reads on paper
          const m = (r + g + b) / 3;
          r = m + (r - m) * 1.25; g = m + (g - m) * 1.25; b = m + (b - m) * 1.25;
        } else {
          const m = (r + g + b) / 3;
          r = m + (r - m) * 1.08; g = m + (g - m) * 1.08; b = m + (b - m) * 1.08;
        }
        const j = (y + oy) * stride + x + ox;
        out.chars[j] = glyph.charCodeAt(0);
        out.inks[j] = DIRECT;
        out.rgb[j] = pack(r * f, g * f, b * f);
      }
    }
  };
}
