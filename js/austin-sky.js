// What's up in the sky over the Forty Acres: hot air balloons, and by season the cranes and monarchs that really do
// pass over
const { sin, cos, abs, min, max, round, floor, random, PI } = Math;

// A hot air balloon, painted once: gores narrowing to the mouth, lit from the right in steps
export function balloon(tones, seed) {
  const W = 46, H = 66, k = 2, c = document.createElement("canvas"), g = c.getContext("2d"); c.width = W * k; c.height = H * k; g.scale(k, k);
  const half = (y) => (y < 23 ? 22 * Math.sqrt(max(0, 1 - ((23 - y) / 23) ** 2)) : 22 * cos(((y - 23) / 27) ** 1.25 * 1.25)), mix = (a, b, q) => a.map((v, i) => round(v + (b[i] - v) * q));
  for (let y = 0; y < 48; y++) { const h = half(y + 0.5); for (let x = -round(h); x < round(h); x++) {
    const a = Math.asin(max(-1, min(1, (x + 0.5) / max(1, h)))) / PI + 0.5, n = floor(a * 7), band = y > 19 && y < 27 && seed === 0, t = band ? tones[2] : tones[n % 2];
    const edge = x === -round(h) || x === round(h) - 1 || y === 0, l = round((x / 22 - y / 60) * 3) / 3; g.fillStyle = `rgb(${edge ? mix(t, [40, 30, 40], 0.55) : l < 0 ? mix(t, [70, 50, 90], min(0.42, -l * 0.42)) : mix(t, [255, 255, 240], min(0.36, l * 0.5))})`; g.fillRect(W / 2 + x, y, 1.05, 1.05);
  } }
  g.fillStyle = "#6a5040"; for (const x of [-6, 5]) for (let i = 0; i < 9; i++) g.fillRect(W / 2 + x * (1 - i * 0.045), 47 + i, 1, 1.05);
  g.fillStyle = "#7a5230"; g.fillRect(W / 2 - 5, 56, 10, 8); g.fillStyle = "#a87846"; g.fillRect(W / 2 - 5, 56, 10, 2); g.fillStyle = "#54361f"; g.fillRect(W / 2 - 5, 62, 10, 2);
  return { w: W, h: H, draw(q, st) { q.drawImage(c, 0, 0, W, H); if (st.burn > 0.4) { q.fillStyle = "#ffd36b"; q.fillRect(W / 2 - 1.4, 46.5, 2.8, 4); q.fillStyle = "#fff6d0"; q.fillRect(W / 2 - 0.7, 48, 1.4, 2.4); } } };
}

export function austinSky({ actor, put }) {
  const up = [[[[191, 87, 0], [250, 246, 234], [250, 246, 234]], 0, 0.41, 0.15, 1.25, 1], [[[51, 63, 72], [248, 151, 31], [248, 151, 31]], 1, 0.6, 0.36, 0.62, 0.55], [[[166, 60, 72], [250, 214, 130], [0, 0, 0]], 1, 0.33, 0.4, 0.44, 0.4]].map(([c, s, u, v, size, near]) => ({ def: balloon(c, s), u, v, size, near, burn: 0 }));
  return {
    draw(L, { W, H, t, still, night, dusk, rain, wind = 0.3 }) {
      const day = !night && !dusk;
      if (day && !rain) for (const b of L.narrow ? up.slice(0, 1) : up) {
        if (!still) b.u += 0.00006 * b.near * (0.6 + wind); if (b.u > 1.06) b.u = -0.08;
        if (b.burn > 0) b.burn--; else if (random() < 0.006) b.burn = 22;
        const s = b.size * L.k * (L.narrow ? 0.62 : 1.18), y = (b.v + 0.012 * sin(t * 0.02 + b.near * 9)) * H * (L.narrow ? 0.9 : 1), x = (L.narrow ? 0.12 + b.u * 0.7 : b.u) * W;
        actor(b.def, x, y, s, { burn: b.burn > 0 && b.burn % 4 > 0 ? 1 : 0 }, { rot: sin(t * 0.03 + b.near * 5) * 0.03, mid: true });
      }
    },
    // What's passing over, in characters: sandhill cranes in winter, monarchs on their way to Mexico in the fall
    passing(L, { cols, tick, season, ink, warm }) {
      if (season === "winter") {
        const n = (tick * 0.11) % (cols * 1.9), y = L.waterRow * (L.narrow ? 0.34 : 0.2); for (let i = 0; i < 13; i++) { const a = (i + 1) >> 1, side = i & 1 ? 1 : -1, x = n - 20 - a * 3.6, yy = y + side * a * 0.95 + sin(tick * 0.03 + a) * 0.3, f = (tick + i * 2) % 10 < 5; put(x, yy, "-", ink); put(x - 1, yy, f ? "v" : "^", ink); put(x - 2, yy, "'", ink); }
      } else if (season === "fall") for (let i = 0; i < (L.narrow ? 7 : 18); i++) {
        const a = sin(i * 91.7) * 43758.5, h = a - floor(a), x = (h * cols * 1.2 + tick * (0.09 + h * 0.07)) % (cols * 1.1), y = L.waterRow * (0.24 + 0.4 * ((i * 0.37) % 1)) + sin(tick * 0.11 + i * 2) * 1.6; put(x, y, (tick + i) % 6 < 3 ? "w" : "v", warm);
      }
    },
  };
}
