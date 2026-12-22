// The dive's living water. Up in the light, thin nets of it shift across; at every depth currents
// wind along, part round each Pokémon and the pointer, and ripple behind whoever's swimming
const { sin, cos, abs, min, max, floor: down, sqrt, exp } = Math;
const TAU = Math.PI * 2;
const GAP = 3.4; // (rows between one current and the next)

export function createWater(G) {
  let cols = 0, turn = 0, last = 0, look = "", sinB, cosB, slopeB, patch, table, Y, rim, wake;
  const waves = (f) => [Float64Array.from({ length: cols }, (_, x) => sin(x * f)), Float64Array.from({ length: cols }, (_, x) => cos(x * f))];
  function size() {
    cols = G.cols;
    [sinB, cosB, slopeB, patch, Y, rim, wake] = Array.from({ length: 7 }, () => new Float64Array(cols));
    table = Object.fromEntries([0.1, 0.021, 0.028, 0.071, 0.03, 0.11].map((f) => [f, waves(f)]));
  }
  // What each part last typed, by its row in the whole dive. They drift slowly, so they take turns
  // being worked out afresh, and are typed again as they were in between
  const layer = () => ({ x: new Int16Array(4096), y: new Float64Array(4096), c: [], n: new Int32Array(4096), len: 0, row0: 0 });
  const net = layer(), run = layer();
  let to = net;
  const type = (x, y, c, n) => {
    if (to.len === to.x.length) for (const [key, Kind] of [["x", Int16Array], ["y", Float64Array], ["n", Int32Array]]) { const more = new Kind(to.len * 2); more.set(to[key]); to[key] = more; }
    const i = to.len++;
    to.x[i] = x; to.y[i] = y; to.c[i] = c; to.n[i] = n;
  };
  const show = (l, row0) => { const by = l.row0 - row0; for (let i = 0; i < l.len; i++) G.putRgb(l.x[i], l.y[i] + by, l.c[i], l.n[i]); };
  const mix = (a, b, t) => ((a[0] + (b[0] - a[0]) * t) << 16) | ((a[1] + (b[1] - a[1]) * t) << 8) | (a[2] + (b[2] - a[2]) * t);
  const between = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

  // Nets of light: where two slow waves cancel out, drawn along the line they cancel on
  function nets(row0, floor, t, day) {
    const end = min(G.rows + 3, floor * 0.5 - row0);
    if (end <= 0) return;
    for (let x = 0; x < cols; x++) {
      const w = x * 0.052 - t * 0.022, b = 1.7 * sin(w);
      sinB[x] = sin(b); cosB[x] = cos(b); slopeB[x] = 0.0884 * cos(w); patch[x] = sin(x * 0.017 - t * 0.01);
    }
    const [s1, c1] = table[0.1], [s2, c2] = table[0.021];
    for (let y = -3; y < end; y++) {
      const wy = row0 + y, d = wy / floor, deep = 1 - d / 0.5;
      if (wy < 2 || deep < 0.02) continue;
      const pale = day && d < 0.45, line = pale ? [240, 255, 252] : between([150, 226, 224], [66, 128, 176], min(1, d / 0.6)), low = pale ? [120, 200, 206] : between([40, 122, 130], [24, 58, 104], min(1, d / 0.5));
      const v = wy * 0.13 + t * 0.028, a = 1.5 * sin(v) + t * 0.018, sa = sin(a), ca = cos(a), p = wy * 0.25 - t * 0.02, sp = sin(p), cp = cos(p), q = wy * 0.05 + t * 0.02, sq = sin(q), cq = cos(q);
      const up = 0.195 * cos(v), gate = -0.9 - sin(wy * 0.05 + t * 0.013), most = (0.03 + 0.13 * deep) * 1.5, near = 0.35 + 0.65 * deep;
      for (let x = 0; x < cols; x++) {
        const f = s1[x] * ca + c1[x] * sa + sp * cosB[x] + cp * sinB[x], h = abs(f);
        if (h > most || patch[x] < gate) continue;
        const wide = 0.03 + 0.13 * deep * (0.6 + 0.4 * (s2[x] * cq + c2[x] * sq));
        if (h >= wide * 1.5) continue;
        const e = c1[x] * ca - s1[x] * sa, g = cp * cosB[x] - sp * sinB[x], gx = 0.1 * e + g * slopeB[x], gy = e * up + 0.25 * g, lean = abs(gx) / (abs(gy) + 1e-6);
        type(x, y, lean < 0.18 ? (h < wide ? "~" : "-") : lean > 1.1 ? "|" : gx * gy > 0 ? "/" : "\\", mix(low, line, (h < wide ? 0.4 + 0.6 * (1 - h / wide) : 0.12) * near));
      }
    }
  }

  // Currents: lines that move over for whatever is in their way
  function currents(row0, floor, t, day, around) {
    const [sa, ca] = table[0.028], [sb, cb] = table[0.071], [sc, cc] = table[0.03], [sd, cd] = table[0.11];
    for (let L = down(row0 / GAP) - 6, end = (row0 + G.rows) / GAP + 6; L < end; L++) {
      const d = (L * GAP) / floor;
      if (d < 0.004 || d > 0.985) continue;
      const base = L * GAP - row0, near = around.filter((b) => abs(base - b.y) < b.ry * 2.6 + 3);
      if (!near.length && (base < -4 || base > G.rows + 4)) continue;
      const way = L % 2 ? 1 : -1, pale = day && d < 0.45, line = pale ? [244, 255, 253] : between([160, 232, 230], [86, 160, 214], min(1, d / 0.7)), low = pale ? [140, 212, 216] : between([34, 116, 126], [20, 50, 96], min(1, d / 0.5));
      const a = t * 0.012 + L * 0.9, as = 1.5 * sin(a), ac = 1.5 * cos(a), b = L * 2.1 - t * 0.02, bs = 0.6 * sin(b), bc = 0.6 * cos(b);
      for (let x = 0; x < cols; x++) { Y[x] = base + sa[x] * ac + ca[x] * as + sb[x] * bc + cb[x] * bs; rim[x] = wake[x] = 0; }
      for (const o of near) for (let x = max(0, down(o.x - o.rx * 5)), to = min(cols - 1, o.x + o.rx * 5); x <= to; x++) {
        const u = (x - o.x) / o.rx, v = (Y[x] - o.y) / o.ry, high = abs(v), side = v < 0 ? -1 : 1, back = -u * o.dir;
        if (high > 2.6) continue;
        if (back > 0.6 && high < 1.1) { const w = (1 - (back - 0.6) / 4.4) * (1 - high / 1.1); if (w > wake[x]) wake[x] = w; Y[x] += sin(x * 0.3 * o.dir + t * 0.45 + side) * w * 1.7; }
        if (abs(u) > 2.6) continue;
        const g = 1.12 * exp(-u * u * 0.62), v2 = v * v, g2 = g * g, far = sqrt(sqrt(v2 * v2 + g2 * g2));
        Y[x] += side * (far - high) * o.ry;
        const r = g * max(0, 1 - (far - g) / 0.9);
        if (r > rim[x]) rim[x] = r;
      }
      const c = L * 2.7 - way * t * 0.05, cs = sin(c), cn = cos(c), e = L * 1.3 - t * 0.06, es = 0.4 * sin(e), en = 0.4 * cos(e), least = 0.72 + (1 - min(1, d / 0.3)) * 0.2;
      for (let x = 0; x < cols; x++) {
        const bright = sc[x] * cn + cc[x] * cs + sd[x] * en + cd[x] * es, lit = bright + (rim[x] + wake[x]) * 1.9;
        if (lit < least) continue;
        const step = x ? Y[x] - Y[x - 1] : 0, ch = step > 0.34 ? "\\" : step < -0.34 ? "/" : lit > 1.7 ? "~" : "-", col = mix(low, line, min(1, 0.16 + max(0, bright - 0.6) * 0.2 + rim[x] * 0.75 + wake[x] * 0.7)), s = step < 0 ? -1 : 1;
        for (let q = min(3, down(abs(step))); q >= 0; q--) type(x, Y[x] - s * q, ch, col);
      }
    }
  }

  // bodies: { x, y, w, h } boxes in canvas pixels by their middles, and dir, the way each is swimming
  // (0 if it isn't)
  return function draw({ row0, floor, t, day, bodies }) {
    if (cols !== G.cols) size();
    const around = bodies.map((b) => ({ x: b.x / G.cw, y: b.y / G.ch, rx: (b.w * 0.56) / G.cw + 1, ry: (b.h * 0.56) / G.ch + 1, dir: b.dir }));
    t %= TAU * 1e5;
    const now = performance.now(), key = [cols, G.rows, day, floor].join(), fresh = key !== look || now - last > 90;
    look = key; last = now; turn++;
    if (fresh || turn % 3 === 1 || abs(row0 - net.row0) > 2) { to = net; net.len = 0; net.row0 = row0; nets(row0, floor, t, day); }
    if (fresh || turn % 3 === 0 || abs(row0 - run.row0) > 2) { to = run; run.len = 0; run.row0 = row0; currents(row0, floor, t, day, around); }
    show(net, row0); show(run, row0);
  };
}
