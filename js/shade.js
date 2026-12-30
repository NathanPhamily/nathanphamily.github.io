// Turning painted Pokémon into colored characters. Each character cell is sampled as a
// 2x4 block of painted pixels. It gets a flat tint in the art's own color, stepped into a few
// clean shades, and one of only a few characters: 8, x or : by how light it is, a line where the
// outline or a dark stroke of the art runs through it, and nothing at all where it's dark (an eye).
export const SX = 2, SY = 4;
export const DIRECT = 255;
const N = SX * SY, SHADES = 7;
const q = (c) => { const v = Math.round(c / 12) * 12; return v < 0 ? 0 : v > 255 ? 255 : v; };
// (this runs for every cell of every Pokémon on every frame, so what can be looked up is)
const PART = Float64Array.from({ length: 256 }, (_, i) => i / 255), KX = Uint8Array.from({ length: N }, (_, k) => k % SX), KY = Uint8Array.from({ length: N }, (_, k) => (k / SX) | 0);
const pack = (r, g, b) => (q(r) << 16) | (q(g) << 8) | q(b);
const lumOf = (r, g, b) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

const byte = (v) => (v < 0 ? 0 : v > 255 ? 255 : v | 0), abgr = (r, g, b, a) => ((byte(a * 255) << 24) | (byte(b) << 16) | (byte(g) << 8) | byte(r)) >>> 0;

// Glyphs for a line through a cell, by its angle (0 = flat) and height in the cell (0 = top)
function lineGlyph(ang, pos) {
  const a = ((ang % Math.PI) + Math.PI) % Math.PI; // 0..PI
  if (a < 0.42 || a > Math.PI - 0.42) return pos < 0.3 ? "¯" : pos > 0.7 ? "_" : "-";
  if (a > 1.15 && a < Math.PI - 1.15) return "|";
  return a < Math.PI / 2 ? "\\" : "/";
}

export function createShader() {
  let n = 0, cov, cr, cg, cb, lum, seen, blurA, blurL, tmp;
  const sa = new Float32Array(N), sl = new Float32Array(N);
  const sr = new Float32Array(N), sg = new Float32Array(N), sb = new Float32Array(N);

  function ensure(cells) {
    if (cells <= n) return;
    n = cells;
    cov = new Float32Array(n); cr = new Float32Array(n); cg = new Float32Array(n); cb = new Float32Array(n);
    lum = new Float32Array(n); blurA = new Float32Array(n); blurL = new Float32Array(n); seen = new Float32Array(n); tmp = new Float32Array(n);
  }

  function blur(src, out, cols, rows, rx, ry) {
    for (let y = 0; y < rows; y++) {
      let acc = 0;
      const o = y * cols;
      for (let x = -rx; x < cols; x++) {
        if (x + rx < cols) acc += src[o + x + rx];
        if (x - rx - 1 >= 0) acc -= src[o + x - rx - 1];
        if (x >= 0) tmp[o + x] = acc / (rx * 2 + 1);
      }
    }
    for (let x = 0; x < cols; x++) {
      let acc = 0;
      for (let y = -ry; y < rows; y++) {
        if (y + ry < rows) acc += tmp[(y + ry) * cols + x];
        if (y - ry - 1 >= 0) acc -= tmp[(y - ry - 1) * cols + x];
        if (y >= 0) out[y * cols + x] = acc / (ry * 2 + 1);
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
    const px32 = new Uint32Array(data.buffer, data.byteOffset, data.byteLength >> 2);
    for (let k = 0; k < N; k++) at4[k] = (KY[k] * bw + KX[k]) * 4; // (each pixel of a cell from its first)

    // Pass 1: coverage and color of each cell
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        // (most cells have nothing painted in them: a look at their pixels whole says so)
        const p = (y + py) * SY * bw + (x + px) * SX;
        if (!(px32[p] | px32[p + 1] | px32[p + bw] | px32[p + bw + 1] | px32[p + 2 * bw] | px32[p + 2 * bw + 1] | px32[p + 3 * bw] | px32[p + 3 * bw + 1])) { cov[i] = seen[i] = 0; continue; }
        let a = 0, r = 0, g = 0, b = 0;
        for (let k = 0; k < N; k++) {
          const o = p * 4 + at4[k], pa = PART[data[o + 3]];
          a += pa; r += data[o] * pa; g += data[o + 1] * pa; b += data[o + 2] * pa;
        }
        cov[i] = a / N;
        const w = a || 1;
        cr[i] = r / w; cg[i] = g / w; cb[i] = b / w;
        lum[i] = a > 0.1 ? lumOf(cr[i], cg[i], cb[i]) : 0;
        seen[i] = lum[i] * cov[i];
      }
    }

    // A rounded "height" from the silhouette, for a soft light from the upper left
    const R = Math.max(2, Math.round((6 / cw) * 2));
    blur(cov, blurA, cols, rows, R, Math.max(1, Math.round(R / 2)));
    // ...and how light the art is around each cell, so a fold in a white cloud still shows
    blur(seen, blurL, cols, rows, R, Math.max(1, Math.round(R / 2)));

    // Pass 2: a glyph and color for each covered cell
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        const c0 = cov[i];
        if (c0 < 0.14) continue;
        let r = cr[i], g = cg[i], b = cb[i];
        const west = x > 0, east = x < cols - 1, north = y > 0, south = y < rows - 1;
        const nx = (west ? blurA[i - 1] : 0) - (east ? blurA[i + 1] : 0), ny = (north ? blurA[i - cols] : 0) - (south ? blurA[i + cols] : 0);
        const lit = Math.max(0, Math.min(1, 0.6 - (nx * 0.55 + ny * 0.8) * 2.2 + (blurA[i] - 0.75) * 0.35));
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

        // (a faded cell, like a body under the water, is see-through all over, not an edge)
        const soft = amax < 0.75, rim = outside && c0 < 0.78 && !soft;
        if (rim && c0 < 0.42) continue; // (a clean step at the edge, no halo)
        if (out.depth) { r *= 1 - 0.37 * out.depth; g *= 1 - 0.1 * out.depth; b += 12 * out.depth; }
        else if (out.scene === "night" || out.scene === "dusk") { r *= 0.83; b += 16; }
        if (out.lamp) { const [lx, ly, lr] = out.lamp, near = 1 - Math.hypot((x + ox) * cw - lx, (y + oy) * ch - ly) / lr; if (near > 0) { r += 70 * near; g += 62 * near; b += 26 * near; } }
        const grey = (r + g + b) / 3; r = grey + (r - grey) * 1.28; g = grey + (g - grey) * 1.28; b = grey + (b - grey) * 1.28;
        const j = (y + oy) * stride + x + ox, alpha = soft ? c0 * 0.55 : 1;
        out.inks[j] = DIRECT; out.mask[j] = 1;

        // Drawn the way the skies' scenery is: flat stepped colour, two cells to a character's height, an
        // edge round the outside, and only a mark here and there within
        if (out.flat) {
          const Lc = Math.max(0.02, lumOf(r, g, b)), gr = cr[i] || 1, gg = cg[i] || 1, gb = cb[i] || 1, tr = r / gr, tg = g / gg, tb = b / gb, fold = (lum[i] - blurL[i] / Math.max(0.05, blurA[i])) * 0.9, lift = 0.8 + 0.34 * lit;
          let step = 0;
          for (let h = 0; h < 2; h++) {
            let a = 0, u = 0, v = 0, w = 0;
            for (let k = h * 4; k < h * 4 + 4; k++) { const pa = sa[k]; a += pa; u += sr[k] * pa; v += sg[k] * pa; w += sb[k] * pa; }
            const to = (2 * (y + oy) + h) * stride + x + ox;
            if (a < (soft ? 0.4 : 1.7)) { out.fill[to] = 0; continue; }
            u = u / a * tr; v = v / a * tg; w = w / a * tb;
            const l = Math.max(0.02, lumOf(u, v, w)), t = (Math.max(0.35, Math.round((l + fold) * lift * 9))) / 9, f = Math.min(1.7, t / l);
            out.fill[to] = abgr(q(u * f + 5), q(v * f + 5), q(w * f + 7), soft ? a / 4 * 0.55 : 1); step = Math.max(step, t);
          }
          out.chars[j] = 32;
          if (rim) {
            for (let k = 0; k < N; k++) { mx += sa[k] * (KX[k] - 0.5); my += sa[k] * (KY[k] - 1.5) / 1.5; }
            const ex = ((cE - cW) * 0.5 + mx / N) / cw, ey = ((cS - cN) * 0.5 + my / N) / ch;
            out.chars[j] = lineGlyph(Math.atan2(ey, ex) + Math.PI / 2, ey > 0 ? 1 - c0 : c0).charCodeAt(0); out.rgb[j] = pack(r * 0.5, g * 0.5, b * 0.55);
          } else if (step > 0.3 && !soft && (x * 7 + y * 13) % 23 === 0) { out.chars[j] = step > 0.6 ? 39 : 46; const m = 0.82 * step / Lc; out.rgb[j] = pack(r * m, g * m, b * m); }
          continue;
        }

        // Dark strokes in the art (eye rims, mouths): the dark pixels' own line
        let dn = 0, dx = 0, dy = 0;
        const dark = Math.min(0.2, lmax * 0.42);
        for (let k = 0; k < N; k++) if (sl[k] >= 0 && sl[k] < dark) { dn++; dx += KX[k]; dy += KY[k]; }
        if (dn > N - 2 || lmax < 0.12) { out.chars[j] = 32; out.fill[j] = abgr(r * 0.3 + 4, g * 0.3 + 5, b * 0.3 + 10, alpha); continue; }

        const L = Math.max(0.02, lumOf(r, g, b)), fold = lum[i] - blurL[i] / Math.max(0.05, blurA[i]), want = Math.max(L * 0.62, L + fold * 1.3) * (0.74 + 0.4 * lit) * SHADES, shade = (Math.round(want) + (want < 0.5 ? 0.35 : 0)) / SHADES;
        r *= shade / L; g *= shade / L; b *= shade / L;
        let glyph = shade > 0.72 ? "8" : shade > 0.42 ? "x" : ":", up = 1.16;
        if (rim) {
          // Silhouette: where the covered part of the cell sits says which way the edge runs
          for (let k = 0; k < N; k++) { mx += sa[k] * (KX[k] - 0.5); my += sa[k] * (KY[k] - 1.5) / 1.5; }
          const ex = ((cE - cW) * 0.5 + mx / N) / cw, ey = ((cS - cN) * 0.5 + my / N) / ch;
          glyph = lineGlyph(Math.atan2(ey, ex) + Math.PI / 2, ey > 0 ? 1 - c0 : c0);
        } else if (dn > 1 && lmax > 0.3) {
          dx /= dn; dy /= dn;
          let sxx = 0, syy = 0, sxy = 0;
          for (let k = 0; k < N; k++) if (sl[k] >= 0 && sl[k] < dark) { const u = (KX[k] - dx) * cw / SX, v = (KY[k] - dy) * ch / SY; sxx += u * u; syy += v * v; sxy += u * v; }
          glyph = lineGlyph(0.5 * Math.atan2(2 * sxy, sxx - syy), (dy + 0.5) / SY); up = 0.4;
        }
        out.chars[j] = glyph.charCodeAt(0);
        out.rgb[j] = pack(r * up + 10, g * up + 10, b * up + 10);
        out.fill[j] = abgr(r * 0.74, g * 0.74, b * 0.74, alpha);
      }
    }
  };
}
