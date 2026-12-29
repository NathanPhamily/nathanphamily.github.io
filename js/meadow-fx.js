// Moves and dust, over everyone in the valley: loose characters that fly, fall and fade.
// All in pixels, and in ticks (12 a second)
const TAU = Math.PI * 2, { sin, cos, random, min, max } = Math;

export function createFx() {
  let list = [], big = 1;
  const add = (o) => { if (list.length < 260) list.push({ vx: 0, vy: 0, g: 0, drag: 1, spin: 0, life: 16, size: 12, n: 0, ...o }); };
  // (thrown things: how hard is written for a body's length, and grows with it)
  const fling = (o) => { if (o.raw) return o; const k = 2.1 * big; return { ...o, vx: (o.vx || 0) * k, vy: (o.vy || 0) * k, g: (o.g || 0) * k }; };
  const spray = (n, make) => { for (let i = 0; i < n; i++) add(fling(make(i, i / n, random()))); };
  return {
    add, spray,
    scale(k) { big = k; },
    // characters set round an ellipse, there for this frame only
    ring(x, y, rx, ry, n, marks, c, size, turn = 0, a = 1) {
      for (let i = 0; i < n; i++) { const q = turn + (i / n) * TAU; add({ x: x + cos(q) * rx, y: y + sin(q) * ry, ch: marks[i % marks.length], c, size, life: 0.01, a }); }
    },
    // a sweep of strokes: from angle a0, as far as a1
    arc(x, y, r, a0, a1, c, size, thick = 3, a = 1) {
      const n = max(4, Math.round(Math.abs(a1 - a0) * r / size * 1.7));
      for (let i = 0; i <= n; i++) {
        const k = i / n, q = a0 + (a1 - a0) * k, wide = Math.ceil(thick * sin(k * Math.PI));
        const t = ((q + Math.PI / 2) % Math.PI + Math.PI) % Math.PI, ch = t < 0.4 || t > 2.74 ? "-" : t < 1.2 ? "\\" : t < 1.95 ? "|" : "/";
        for (let j = 0; j < wide; j++) add({ x: x + cos(q) * (r - j * size * 0.5), y: y + sin(q) * (r - j * size * 0.5), ch, c, size, life: 0.01, a: a * (1 - j * 0.25) });
      }
    },
    advance(dt) {
      for (const p of list) {
        p.n += dt; p.vy += p.g * dt; const d = p.drag === 1 ? 1 : Math.pow(p.drag, dt);
        p.vx *= d; p.vy *= d; p.x += p.vx * dt + (p.sway ? sin(p.n * 0.35 + p.sway) * dt * 0.9 : 0); p.y += p.vy * dt;
        if (p.floor != null && p.y > p.floor && p.vy > 0) { p.land?.(p); p.n = p.life; }
      }
      list = list.filter((p) => p.n < p.life);
    },
    draw(g) {
      g.textAlign = "center"; g.textBaseline = "middle";
      let font = 0;
      for (const p of list) {
        const k = p.n / p.life, size = Math.round(p.size * big * 1.3 * (p.grow ? min(1, 0.35 + p.n / 5) : 1));
        if (size !== font) g.font = `800 ${font = size}px "JetBrains Mono", Consolas, monospace`;
        g.globalAlpha = (p.a ?? 1) * (p.life < 1 ? 1 : k > 0.6 ? (1 - k) / 0.4 : 1);
        g.fillStyle = p.c;
        const ch = p.spin ? p.ch[Math.floor(p.n * p.spin) % p.ch.length] : p.ch;
        g.fillText(ch, p.x, p.y);
      }
      g.globalAlpha = 1;
      // (what's set for one frame goes once it's drawn)
      list = list.filter((p) => p.life > 0.5);
    },
    clear() { list = []; },
  };
}
