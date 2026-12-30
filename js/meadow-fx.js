import { prop, tallness } from "./meadow-props.js";
// Moves and dust, over everyone in the valley: beams, ribbons, drops, sparks, and the props
// (js/meadow-props.js), that fly, fall and fade. All of it is painted in with the Pokémon and read into
// characters with them (js/vale.js, `finish`), so it's in the same hand as they are. In pixels, and in
// ticks (12 a second)
const TAU = Math.PI * 2, { sin, cos, random, min, max, abs, round, ceil, floor, hypot, atan2 } = Math;
const FONT = `"JetBrains Mono", Consolas, monospace`;

const tones = new Map(), tone = (c, f, w) => { const k = c + f + w; let d = tones.get(k); if (!d) { const n = parseInt(c.slice(1), 16); tones.set(k, d = `rgb(${[n >> 16, (n >> 8) & 255, n & 255].map((v) => round(v * f * (1 - w) + 255 * w)).join()})`); } return d; };
// The small things: what each mark stands for, r across from the middle
const LEAN = { "-": 0, "=": 0, "_": 0, "\\": 0.96, "|": Math.PI / 2, "/": -0.96 };
const blob = (g, x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); };
const line = (g, pts, w, c) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
function spark(g, r, c, thin) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 8; i++) { const q = i / 8 * TAU, k = i % 2 ? r * thin : r; g.lineTo(cos(q) * k, sin(q) * k); } g.closePath(); g.fill(); }
function small(g, ch, r, c, turn) {
  const lit = tone(c, 1, 0.55);
  g.lineCap = g.lineJoin = "round";
  if (ch in LEAN) { g.rotate(turn ?? LEAN[ch]); line(g, [[-r * 0.72, 0], [r * 0.72, 0]], r * 0.42, c); line(g, [[-r * 0.35, -r * 0.05], [r * 0.5, -r * 0.05]], r * 0.16, lit); return; }
  switch (ch) {
    case ".": blob(g, 0, 0, r * 0.32, r * 0.32, c); break;
    case ",": case "'": case "\"": g.rotate(0.5); blob(g, 0, 0, r * 0.24, r * 0.46, c); blob(g, -r * 0.05, -r * 0.12, r * 0.1, r * 0.18, lit); break;
    case "o": case "O": case "@": case "\u00b0": { const k = r * (ch === "o" ? 0.48 : ch === "O" ? 0.68 : 0.62); blob(g, 0, 0, k, k, c); blob(g, k * 0.12, k * 0.2, k * 0.66, k * 0.6, tone(c, 0.86, 0)); blob(g, -k * 0.3, -k * 0.34, k * 0.3, k * 0.24, "#ffffff"); break; }
    case "*": spark(g, r * 0.95, c, 0.34); spark(g, r * 0.5, "#ffffff", 0.5); break;
    case "+": spark(g, r * 0.7, c, 0.3); blob(g, 0, 0, r * 0.17, r * 0.17, "#ffffff"); break;
    case "~": g.beginPath(); g.moveTo(-r * 0.8, r * 0.15); g.bezierCurveTo(-r * 0.3, -r * 0.6, r * 0.3, r * 0.6, r * 0.8, -r * 0.15); g.lineWidth = r * 0.36; g.strokeStyle = c; g.stroke(); break;
    case "(": case ")": g.rotate(turn ?? 0); g.beginPath(); g.arc(ch === "(" ? r * 0.7 : -r * 0.7, 0, r, ch === "(" ? 2.3 : -0.85, ch === "(" ? 3.99 : 0.85); g.lineWidth = r * 0.4; g.strokeStyle = c; g.stroke(); break;
    case "<": case ">": { const d = ch === "<" ? -1 : 1; line(g, [[-d * r * 0.3, -r * 0.6], [d * r * 0.4, 0], [-d * r * 0.3, r * 0.6]], r * 0.36, c); break; }
    case "#": g.rotate(0.4); g.fillStyle = c; g.fillRect(-r * 0.45, -r * 0.45, r * 0.9, r * 0.9); g.fillStyle = lit; g.fillRect(-r * 0.45, -r * 0.45, r * 0.9, r * 0.3); break;
    default: words(g, ch, r * 2, c);
  }
}
function words(g, s, size, c) { g.font = `800 ${size}px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = size * 0.16; g.strokeStyle = "#1b2637"; g.strokeText(s, 0, 0); g.fillStyle = c; g.fillText(s, 0, 0); }

// (something slipped in under what's painted already has to go in whole, or its own layers come out in reverse)
const stamps = new Map();
function stamp(g, p) {
  const w = Math.round(p.wide / 4) * 4, key = [p.prop, w, p.c, p.c2].join(); let s = stamps.get(key);
  if (!s) { s = document.createElement("canvas"); s.width = s.height = w * 2.6 * max(1, tallness(p.prop) / 1.2); const k = s.getContext("2d"); k.translate(s.width / 2, s.height / 2); k.scale(2, 2); prop(k, p.prop, w, p.c, p.c2 || p.c); if (stamps.size > 40) stamps.clear(); stamps.set(key, s); }
  const z = (s.width / 2) * (p.wide / w); g.drawImage(s, -z / 2, -z / 2, z, z);
}

export function createFx(most = 460) {
  let list = [], big = 1;
  const add = (o) => { if (list.length < most) list.push({ vx: 0, vy: 0, g: 0, drag: 1, spin: 0, life: 16, size: 12, n: 0, ...o }); };
  // (thrown things: how hard is written for a body's length, and grows with it)
  const fling = (o) => { if (o.raw) return o; const k = 2.1 * big; return { ...o, vx: (o.vx || 0) * k, vy: (o.vy || 0) * k, g: (o.g || 0) * k }; };
  const spray = (n, make) => { for (let i = 0; i < n; i++) add(fling(make(i, i / n, random()))); };
  const now = (o) => add({ life: 0.01, ...o });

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
      for (let i = 0; i <= n; i++) { const q = a0 + (a1 - a0) * i / n; now({ x: x + cos(q) * rx, y: y + sin(q) * ry, ch: slope(-sin(q) * rx, cos(q) * ry), q: atan2(cos(q) * ry, -sin(q) * rx), c, bare: on ? 1 : 0, size, a: typeof a === "function" ? a(i / n) : a, ...o }); }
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
          now({ x: x - dy / d * j * size * big * 0.66, y: y + dx / d * j * size * big * 0.66, ch: marks ? marks[(run + (j & 1)) % marks.length] : slope(dx, dy), q: atan2(dy, dx), lit, c: lit ? core : c, bare: band ? 1 : 0, size, a: typeof a === "function" ? a(k) : a, back: o.back });
        }
      }
    },
    // a stream along a path, as wide as `wide(k)` says at each point
    jet(fn, k0, k1, wide, c, o = {}) {
      const pts = [], n = 22; for (let i = 0; i <= n; i++) { const k = k0 + (k1 - k0) * i / n, [x, y] = fn(k), [u, v] = fn(k + 0.01), [s, t] = fn(k - 0.01), d = hypot(u - s, v - t) || 1; pts.push([x, y, (t - v) / d, (u - s) / d, max(0.5, wide(k) / 2)]); }
      now({ x: pts[0][0], y: pts[0][1], jet: pts, c, flat: o.flat, a: o.a ?? 1, back: o.back });
    },
    // (all of it moved up or down, along with what it's in front of)
    shift(dy) { for (const p of list) { p.y += dy; if (p.floor != null) p.floor += dy; } },
    // a sweep: from angle a0, as far as a1, thickest in the middle
    arc(x, y, r, a0, a1, c, size, thick = 3, a = 1) { now({ x, y, r, a0, a1, c, sweep: size * big * thick * 0.34, a }); },
    advance(dt) {
      for (const p of list) {
        p.n += dt; p.vy += p.g * dt; const d = p.drag === 1 ? 1 : Math.pow(p.drag, dt);
        p.vx *= d; p.vy *= d; p.x += p.vx * dt + (p.sway ? sin(p.n * 0.35 + p.sway) * dt * 0.9 : 0); p.y += p.vy * dt; if (p.vr) p.rot = (p.rot || 0) + p.vr * dt;
        if (p.floor != null && p.y > p.floor && p.vy > 0) { p.land?.(p); p.n = p.life; }
      }
      list = list.filter((p) => p.n < p.life);
    },
    // Everything there is, painted in with the Pokémon on the grid A
    draw(A) {
      const g = A.brush, T = 72, spots = new Set(), pan = A.pan || 0;
      const reached = (x0, y0, x1, y1) => { x0 -= pan; x1 -= pan; for (let y = max(0, floor(y0 / T)); y * T < min(A.H, y1); y++) for (let x = max(0, floor(x0 / T)); x * T < min(A.W, x1); x++) spots.add(y * 512 + x); };
      const one = (p, back) => {
        const k = p.n / p.life, a = min(1, (p.a ?? 1) * (p.life < 1 || p.band || p.sweep || p.jet ? 1 : k > 0.6 ? (1 - k) / 0.4 : 1));
        if (!(a > 0.03)) return;
        if (p.band) {
          if (p.at && p.at.length < 2) return;
          const way = new Path2D(), w = p.band;
          if (p.at) { p.at.forEach(([x, y], i) => (i ? way.lineTo(x, y) : way.moveTo(x, y))); const X = p.at.map((v) => v[0]), Y = p.at.map((v) => v[1]); reached(min(...X) - w, min(...Y) - w, max(...X) + w, max(...Y) + w); }
          else { const rx = max(0.1, p.rx), ry = max(0.1, p.ry); way.ellipse(p.x, p.y, rx, ry, 0, min(p.a0, p.a1), max(p.a0, p.a1)); reached(p.x - rx - w, p.y - ry - w, p.x + rx + w, p.y + ry + w); }
          g.lineCap = p.butt ? "butt" : "round"; g.lineJoin = "round"; g.globalAlpha = a;
          // (darker down its sides, lightest along the middle, and a little above it)
          const coats = [[tone(p.c, 0.6, 0), w, 0], [p.c, w * 0.76, -w * 0.05], [tone(p.c, 1, 0.45), w * 0.36, -w * 0.12]];
          for (const [c, wide, up] of back ? coats.reverse() : coats) { g.save(); g.translate(0, up); g.strokeStyle = c; g.lineWidth = max(1, wide); g.stroke(way); g.restore(); }
          return;
        }
        if (p.jet) {
          const P = p.jet, w = max(...P.map((v) => v[4])) + 2, X = P.map((v) => v[0]), Y = P.map((v) => v[1]); reached(min(...X) - w, min(...Y) - w, max(...X) + w, max(...Y) + w);
          g.globalAlpha = a;
          const coats = [[tone(p.c, 0.6, 0), 1, 0], [p.c, 0.78, -0.05], [tone(p.c, 1, 0.5), 0.4, -0.14]];
          for (const [c, f, up] of back ? coats.reverse() : coats) {
            g.fillStyle = c; g.beginPath();
            for (const [x, y, nx, ny, r] of P) g.lineTo(x + nx * r * f, y + ny * r * f + r * up);
            const [ex, ey, nx, ny, r] = P[P.length - 1], q = atan2(ny, nx); if (!p.flat) g.arc(ex, ey + r * up, r * f, q, q - Math.PI, true);
            for (let i = P.length; i--;) { const [x, y, nx, ny, r] = P[i]; g.lineTo(x - nx * r * f, y - ny * r * f + r * up); }
            g.fill();
          }
          return;
        }
        if (p.sweep) {
          const turn = p.a1 - p.a0, n = 16; if (abs(turn) < 0.05) return;
          reached(p.x - p.r * 1.1, p.y - p.r * 1.1, p.x + p.r * 1.1, p.y + p.r * 1.1);
          g.globalAlpha = a;
          for (const [c, w] of [[tone(p.c, 0.62, 0), 1], [p.c, 0.72], [tone(p.c, 1, 0.55), 0.34]]) {
            g.fillStyle = c; g.beginPath();
            for (let i = 0; i <= n; i++) g.lineTo(p.x + cos(p.a0 + turn * i / n) * p.r, p.y + sin(p.a0 + turn * i / n) * p.r);
            for (let i = n; i >= 0; i--) { const r = p.r - p.sweep * w * sin(i / n * Math.PI); g.lineTo(p.x + cos(p.a0 + turn * i / n) * r, p.y + sin(p.a0 + turn * i / n) * r); }
            g.fill();
          }
          return;
        }
        // (what runs along a beam is only the light on it)
        if (p.bare && !p.lit) return;
        const sc = (p.sc ?? 1) * (p.grow ? min(1, 0.35 + p.n / 5) : 1); if (sc < 0.05) return;
        const size = max(7, (p.size || 10) * big * 1.3), wide = p.prop ? p.wide : p.art ? p.art[0].length * size * 0.7 : size, half = max(wide, p.prop ? wide * tallness(p.prop) : size) * sc * (p.prop ? 0.72 : 0.62) + 2;
        reached(p.x - half, p.y - half, p.x + half, p.y + half);
        g.save(); g.globalAlpha = a; g.translate(p.x, p.y); if (p.rot) g.rotate(p.rot); g.scale((p.flip ? -sc : sc) * (p.sx ?? 1), sc);
        if (p.prop && back) stamp(g, p);
        else if (p.prop) prop(g, p.prop, p.wide, p.c, p.c2 || p.c);
        else if (p.art) words(g, p.art[0], size, p.c);
        else if (p.bare) { g.rotate(p.q || 0); g.lineCap = "round"; line(g, [[-size * 0.3, 0], [size * 0.3, 0]], size * 0.2, p.c); }
        else small(g, p.spin ? p.ch[floor(p.n * p.spin) % p.ch.length] : p.ch, size / 2, p.c, p.q);
        g.restore();
      };
      g.save();
      // (what goes behind them is slipped in under what's already painted, the nearest first)
      g.globalCompositeOperation = "destination-over"; for (let i = list.length; i--;) if (list[i].back) one(list[i], true);
      g.globalCompositeOperation = "source-over"; for (const p of list) if (!p.back) one(p, false);
      g.restore();
      // where the paint went, in runs along each row
      for (const q of [...spots].sort((a, b) => a - b)) { if (spots.has(q - 1) && q % 512) continue; let e = q; while (spots.has(e + 1)) e++; const x = q % 512, y = floor(q / 512); A.reached(pan + x * T, y * T, pan + (e % 512 + 1) * T, (y + 1) * T); }
      // (what's set for one frame goes once it's drawn)
      list = list.filter((p) => p.life > 0.5);
    },
    clear() { list = []; },
  };
}
