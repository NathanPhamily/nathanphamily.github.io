// The dive's living water: long currents gliding across, each a pale flat ribbon with a brighter thread
// or two along it, in cells two to a character's height. They ease round whoever's in the way, and trail off behind anybody swimming
const { sin, abs, min, max, floor, ceil, round, exp, PI } = Math;
const GAP = 13; // (rows between one current and the next)
const noise = (n) => { const v = sin(n * 127.1 + 11.7) * 43758.5453; return v - floor(v); };
const smooth = (v) => { v = v < 0 ? 0 : v > 1 ? 1 : v; return v * v * (3 - 2 * v); };
const between = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export function createWater(G, view) {
  const under = document.createElement("canvas"), g = under.getContext("2d");
  under.setAttribute("aria-hidden", "true");
  under.style.cssText = "position:absolute;left:0;top:0;z-index:-1;image-rendering:pixelated;pointer-events:none";
  let size = "", painted = -1e9, was = 0;

  // (a run of cells at one height and one strength is one stroke)
  let run = null;
  const flush = () => { if (run) { g.globalAlpha = run.a; g.fillRect(run.x, run.y, run.n, 1); run = null; } };
  const cell = (x, y, a) => { y = round(y * 2); a = ceil(a * 8) / 8; if (run && run.y === y && run.a === a && run.x + run.n === x) run.n++; else { flush(); run = { x, y, a, n: 1 }; } };
  // How far a line at (x, y) moves over for the bodies near it, or null if one's right there
  function aside(x, y, near) {
    let by = 0;
    for (const o of near) {
      const u = (x - o.x) / (o.rx * 1.9), v = (y - o.y) / o.ry;
      if (abs(u) > 1.6 || abs(v) > 2.6) continue;
      if (((x - o.x) / o.rx) ** 2 + v * v < 1.1) return null;
      by += (v < 0 ? -1 : 1) * min(3, o.ry * 0.5) * exp(-u * u * 2.2 - v * v * 0.5);
    }
    return by;
  }

  // bodies: { x, y, w, h } boxes in canvas pixels by their middles, and dir, the way each is swimming
  // (0 if it isn't)
  return function draw({ row0, floor: N, t, day, bodies }) {
    const C = G.cols, R = G.rows, now = [C, R, G.cw, G.ch].join();
    if (now !== size) {
      size = now; painted = -1e9;
      under.width = C; under.height = (R + 1) * 2;
      under.style.width = C * G.cw + "px"; under.style.height = (R + 1) * G.ch + "px";
      if (!under.isConnected) view.querySelector(":scope > canvas[style]").after(under);
    }
    const around = bodies.map((b) => ({ x: b.x / G.cw, y: b.y / G.ch, rx: (b.w * 0.55) / G.cw + 1, ry: (b.h * 0.55) / G.ch + 0.6, dir: b.dir }));
    // (the painted part is laid down again only as often as it has moved a cell)
    const paint = abs(t - painted) > 0.9 || row0 !== was;
    if (!paint) return;
    painted = t; was = row0; g.globalAlpha = 1; g.clearRect(0, 0, C, (R + 1) * 2);
    const small = C < 90, tone = (d) => {
      const pale = day && d < 0.45;
      return pale ? [[176, 232, 230], [255, 255, 255]] : [between([52, 134, 146], [24, 62, 112], min(1, d / 0.6)), between([176, 238, 234], [104, 172, 222], min(1, d / 0.75))];
    };

    for (let L = floor(row0 / GAP) - 1, end = (row0 + R) / GAP + 1; L < end; L++) {
      const mid = (L + 0.5 + 0.5 * (noise(L) - 0.5)) * GAP, d = mid / N;
      if (d < 0.006 || d > 0.965) continue;
      const base = mid - row0, near = around.filter((o) => abs(base - o.y) < o.ry * 2.6 + 9), [low, high] = tone(d);
      const k1 = 0.032 + 0.014 * noise(L + 5), k2 = 0.075 + 0.02 * noise(L + 9), rise = 1.9 + 1.7 * noise(L + 3);
      const spine = (x) => base + rise * sin(x * k1 - t * 0.021 + L * 2.4) + 0.6 * sin(x * k2 - t * 0.034 + L);
      // Every current has one or two stretches of itself in sight, coming in at the left and off at the right
      const span = C + 90, n = small ? 1 : 2, pace = 0.42 + 0.3 * noise(L + 7);
      for (let s = 0; s < n; s++) {
        const long = (small ? 34 : 52) + 46 * noise(L * 3 + s), run = noise(L * 5 + s) * 0.35 + s / n, x0 = ((t * pace + run * span) % span) - 90 + (90 - long) * 0.5;
        const from = max(0, floor(x0)), to = min(C - 1, floor(x0 + long)), strands = 3 + floor(noise(L * 7 + s) * 2);
        // (the ribbon: rounded off at both ends, its middle a step stronger)
        g.fillStyle = `rgb(${high.map(round).join()})`;
        const soft = day && d < 0.45 ? 0.17 : 0.085;
        for (let x = from; x <= to; x++) {
          const u = (x - x0) / long, h = round(sin(PI * min(1, max(0, u))) ** 0.8 * (strands + 0.6) * 1.4);
          if (h < 1) continue;
          const y = round((spine(x) - h * 0.25) * 2);
          g.globalAlpha = soft; g.fillRect(x, y, 1, h);
          if (h > 4) g.fillRect(x, y + 2, 1, h - 4);
        }
        // (and its threads, each starting and stopping in its own place, bright towards its head)
        g.fillStyle = `rgb(${between(low, high, day && d < 0.45 ? 1 : 0.7).map(round).join()})`;
        for (let j = 0; j < 2; j++) {
          const a = x0 + long * (0.08 + 0.42 * noise(L * 11 + s * 5 + j)), z = x0 + long * (0.6 + 0.3 * noise(L * 13 + s * 3 + j)), off = (j - 0.5) * 1.9;
          for (let x = max(0, floor(a)), e = min(C - 1, floor(z)); x <= e; x++) {
            const u = (x - a) / (z - a), lit = smooth(u * 1.8) * smooth((1 - u) * 7);
            if (lit < 0.12) continue;
            const y = spine(x) + off * (0.35 + 0.65 * sin(PI * min(1, max(0, (x - x0) / long)))), by = near.length ? aside(x, y, near) : 0;
            if (by === null) continue;
            cell(x, y + by, (j ? 0.3 : 0.5) * lit);
          }
          flush();
        }
      }
    }

    // What a swimmer leaves behind it
    for (const o of around) {
      if (!o.dir || o.y < -4 || o.y > R + 4) continue;
      const many = o.ry > 3.5 ? 2 : 1, long = min(24, o.rx * 1.7), [low, high] = tone((row0 + o.y) / N);
      g.fillStyle = `rgb(${between(low, high, 0.8).map(round).join()})`;
      for (let j = 0; j < many; j++) {
        for (let i = 1; i < long; i++) {
          const u = i / long;
          if (noise(floor((i - t * 0.8) / 7) + j * 9) < 0.4) continue;
          const x = round(o.x - o.dir * (o.rx + i + j * 2)), y = o.y + (many > 1 ? (j - 0.5) * o.ry * 0.7 : 0.2) + 0.55 * sin(i * 0.35 + t * 0.4 + j * 2) * u;
          if (x >= 0 && x < C) cell(x, y, (1 - u) * 0.45);
        }
        flush();
      }
    }
    g.globalAlpha = 1;
  };
}
