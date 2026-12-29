import { prop } from "./meadow-props.js";
// Moves and dust, over everyone in the valley: characters, and the props (js/meadow-props.js), that fly,
// fall and fade. Each has a dark edge, so it's clear on grass, water and sky alike. All in pixels, and
// in ticks (12 a second)
const TAU = Math.PI * 2, { sin, cos, random, min, max, abs, round, ceil, floor, hypot, atan2 } = Math;
const EDGE = "rgba(9, 18, 30, 0.8)", FONT = `"JetBrains Mono", Consolas, monospace`;

export function createFx() {
  let list = [], big = 1;
  const add = (o) => { if (list.length < 460) list.push({ vx: 0, vy: 0, g: 0, drag: 1, spin: 0, life: 16, size: 12, n: 0, ...o }); };
  // (thrown things: how hard is written for a body's length, and grows with it)
  const fling = (o) => { if (o.raw) return o; const k = 2.1 * big; return { ...o, vx: (o.vx || 0) * k, vy: (o.vy || 0) * k, g: (o.g || 0) * k }; };
  const spray = (n, make) => { for (let i = 0; i < n; i++) add(fling(make(i, i / n, random()))); };
  const now = (o) => add({ life: 0.01, ...o });

  // Every picture is made once, at the size and in the colours it's wanted, and copied from then on
  const made = new Map();
  function print(lines, size, c, c2, lit, dpr, bare) {
    const key = lines.join("\n") + "|" + size + c + c2 + lit + dpr + (bare || "");
    let s = made.get(key);
    if (s) return s;
    if (made.size > 900) made.clear();
    const cw = size * 0.6, lh = lines.length > 1 ? size * 0.98 : size * 1.2, pad = ceil(size * 0.2) + 1, w = max(...lines.map((l) => l.length)) * cw + pad * 2, h = lines.length * lh + pad * 2;
    s = document.createElement("canvas"); s.width = ceil(w * dpr); s.height = ceil(h * dpr); s.w = s.width / dpr; s.h = s.height / dpr;
    const g = s.getContext("2d"); g.scale(dpr, dpr); g.font = `800 ${size}px ${FONT}`; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = max(2, size * 0.24); g.strokeStyle = EDGE;
    for (const pass of bare ? [1] : [0, 1]) lines.forEach((l, y) => { for (let x = 0; x < l.length; x++) if (l[x] !== " ") {
      const X = pad + x * cw, Y = pad + (y + 0.5) * lh;
      if (pass) { g.fillStyle = lit && lit.includes(l[x]) ? c2 : c; g.fillText(l[x], X, Y); } else g.strokeText(l[x], X, Y);
    } });
    made.set(key, s);
    return s;
  }
  const deep = new Map(), ink = (c) => { let d = deep.get(c); if (!d) { const n = parseInt(c.slice(1), 16); deep.set(c, d = `rgb(${[n >> 16, (n >> 8) & 255, n & 255].map((v) => round(v * 0.6)).join()})`); } return d; };
  // The stroke that runs along a slope
  const slope = (dx, dy) => { const q = ((atan2(dy, dx) % Math.PI) + Math.PI) % Math.PI; return q < 0.4 || q > 2.74 ? "-" : q < 1.2 ? "\\" : q < 1.95 ? "|" : "/"; };

  return {
    add, spray, now,
    scale(k) { big = k; }, get big() { return big; }, get count() { return list.length; },
    // a prop so many pixels wide, there for this frame only
    prop(name, x, y, wide, c, o = {}) { if (wide > 3) now({ x, y, prop: name, wide, c, ...o }); },
    // characters set round an ellipse, there for this frame only
    ring(x, y, rx, ry, n, marks, c, size, turn = 0, a = 1) {
      for (let i = 0; i < n; i++) { const q = turn + (i / n) * TAU; now({ x: x + cos(q) * rx, y: y + sin(q) * ry, ch: marks[i % marks.length], c, size, a }); }
    },
    // an outline drawn round an ellipse from a0 to a1, each stroke along the curve
    oval(x, y, rx, ry, a0, a1, c, size, a = 1, o = {}) {
      if (typeof a !== "function" && o.band !== 0) now({ x, y, rx, ry, a0, a1, c, band: size * big * (o.band || 0.55), a, back: o.back });
      const on = typeof a !== "function" && o.band !== 0;
      const long = abs(a1 - a0) * (rx + ry) / 2, n = max(3, round(long / (size * big * 0.86)));
      for (let i = 0; i <= n; i++) { const q = a0 + (a1 - a0) * i / n; now({ x: x + cos(q) * rx, y: y + sin(q) * ry, ch: slope(-sin(q) * rx, cos(q) * ry), c: on ? ink(c) : c, bare: on ? 1 : 0, size: on ? size * 0.74 : size, a: typeof a === "function" ? a(i / n) : a, ...o }); }
    },
    // a line along a path: fn(k) gives where it is. wide: strands to each side; flow: light running along it
    path(fn, k0, k1, c, size, o = {}) {
      const { wide = 0, flow = 0, core = c, a = 1, marks, gap = 0.62, band = 1 } = o, step = size * big * gap;
      let [px, py] = fn(k0), run = 0, long = 0;
      for (let i = 1; i <= 24; i++) { const [x, y] = fn(k0 + (k1 - k0) * i / 24); long += hypot(x - px, y - py); px = x; py = y; }
      const n = max(1, round(long / step)), at = [], m = min(60, max(2, ceil(long / 9)));
      // (a solid core under the characters, so it holds together from a distance)
      if (band) { for (let i = 0; i <= m; i++) at.push(fn(k0 + (k1 - k0) * i / m)); const w = size * big * (wide ? wide * 1.32 + 0.75 : 0.55) * band, bit = typeof a === "function" ? 3 : m; for (let i = 0; i < m; i += bit) now({ x: px, y: py, at: at.slice(i, i + bit + 1), c, band: w, butt: bit < m, a: typeof a === "function" ? a(k0 + (k1 - k0) * min(1, (i + bit / 2) / m)) : a, back: o.back }); }
      for (let i = 0; i <= n; i++) {
        const k = k0 + (k1 - k0) * i / n, [x, y] = fn(k), [u, v] = fn(min(k1, k + 0.01)), [s, t] = fn(max(k0, k - 0.01)), dx = u - s, dy = v - t, d = hypot(dx, dy) || 1; run = i;
        for (let j = -wide; j <= wide; j++) {
          const lit = flow ? ((run + abs(j) * 1.5 - flow) % 5 + 5) % 5 < 1.6 : j === 0;
          now({ x: x - dy / d * j * size * big * 0.66, y: y + dx / d * j * size * big * 0.66, ch: marks ? marks[(run + (j & 1)) % marks.length] : slope(dx, dy), c: lit ? core : band ? ink(c) : c, bare: band ? 1 : 0, size: band && !wide ? size * 0.74 : size, a: typeof a === "function" ? a(k) : a, back: o.back });
        }
      }
    },
    // a sweep of strokes: from angle a0, as far as a1
    arc(x, y, r, a0, a1, c, size, thick = 3, a = 1) {
      const n = max(4, round(abs(a1 - a0) * r / size * 1.2));
      for (let i = 0; i <= n; i++) {
        const k = i / n, q = a0 + (a1 - a0) * k, wide = ceil(thick * 0.6 * sin(k * Math.PI));
        for (let j = 0; j < wide; j++) now({ x: x + cos(q) * (r - j * size * 0.62), y: y + sin(q) * (r - j * size * 0.62), ch: slope(-sin(q), cos(q)), c, size, a: a * (1 - j * 0.22) });
      }
    },
    advance(dt) {
      for (const p of list) {
        p.n += dt; p.vy += p.g * dt; const d = p.drag === 1 ? 1 : Math.pow(p.drag, dt);
        p.vx *= d; p.vy *= d; p.x += p.vx * dt + (p.sway ? sin(p.n * 0.35 + p.sway) * dt * 0.9 : 0); p.y += p.vy * dt; if (p.vr) p.rot = (p.rot || 0) + p.vr * dt;
        if (p.floor != null && p.y > p.floor && p.vy > 0) { p.land?.(p); p.n = p.life; }
      }
      list = list.filter((p) => p.n < p.life);
    },
    draw(g) {
      const dpr = min(2, g.getTransform().a || 1);
      for (const back of [true, false]) {
        // (what goes behind them is slipped in under what's already drawn)
        g.globalCompositeOperation = back ? "destination-over" : "source-over";
        for (const p of list) {
          if (!!p.back !== back) continue;
          if (p.band) {
            if (!(p.a > 0.03) || (p.at && p.at.length < 2)) continue;
            g.beginPath(); if (p.at) p.at.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); else g.ellipse(p.x, p.y, max(0, p.rx), max(0, p.ry), 0, min(p.a0, p.a1), max(p.a0, p.a1));
            g.lineJoin = "round"; g.lineCap = p.at && !p.butt ? "round" : "butt";
            for (const [w, c, a] of back ? [[p.band, p.c, 0.8], [p.band + 3, EDGE, 0.5]] : [[p.band + 3, EDGE, 0.5], [p.band, p.c, 0.8]]) { g.globalAlpha = min(1, p.a) * a; g.lineWidth = w; g.strokeStyle = c; g.stroke(); }
            continue;
          }
          const k = p.n / p.life, size = max(7, round((p.size || 10) * big * 1.3)), sc = (p.sc ?? 1) * (p.grow ? min(1, 0.35 + p.n / 5) : 1);
          const a = (p.a ?? 1) * (p.life < 1 ? 1 : k > 0.6 ? (1 - k) / 0.4 : 1);
          if (a < 0.03 || sc < 0.05) continue;
          const s = p.prop ? prop(p.prop, p.wide, p.c, p.c2 || p.c, dpr) : print(p.art || [p.spin ? p.ch[floor(p.n * p.spin) % p.ch.length] : p.ch], size, p.c, p.c2 || p.c, p.lit || "", dpr, p.bare);
          g.globalAlpha = min(1, a);
          if (p.prop) { const f = sc * p.wide / s.wide; g.save(); g.translate(p.x, p.y); if (p.rot) g.rotate(p.rot); g.scale((p.flip ? -f : f) * (p.sx ?? 1), f); g.drawImage(s, -s.w / 2, -s.h / 2, s.w, s.h); g.restore(); continue; }
          if (p.rot || sc !== 1 || p.flip || p.sx) { g.save(); g.translate(p.x, p.y); if (p.rot) g.rotate(p.rot); g.scale((p.flip ? -sc : sc) * (p.sx ?? 1), sc); g.drawImage(s, -s.w / 2, -s.h / 2, s.w, s.h); g.restore(); }
          else g.drawImage(s, round((p.x - s.w / 2) * dpr) / dpr, round((p.y - s.h / 2) * dpr) / dpr, s.w, s.h);
        }
      }
      g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
      // (what's set for one frame goes once it's drawn)
      list = list.filter((p) => p.life > 0.5);
    },
    clear() { list = []; },
  };
}
