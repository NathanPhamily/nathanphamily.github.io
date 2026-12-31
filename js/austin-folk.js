// Who's out on campus with TAUROS while the site's in Austin, and what's up in the sky over them: SAWSBUCK on the
// South Mall's lawn, two ODDISH on the walk, PICHU and TOGEPI at play, BIBAREL under the big oak, JUMPLUFF and
// BRAVIARY overhead, and hot air balloons; by season, the cranes and monarchs that really do pass over
import { SAWSBUCK, ODDISH, JUMPLUFF, BIBAREL, BRAVIARY, PICHU, TOGEPI, AZURILL, CLEFFA, loadCast } from "./cast.js";
const { sin, cos, abs, min, max, round, floor, random, PI, hypot } = Math;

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

export function austinFolk({ actor, put, emote }) {
  // (tall: how high they stand up close, in pixels at a laptop's size. face: which way their picture looks)
  const one = (name, def, tall, face, more) => ({ name, def, tall, face, box: null, blink: 0, hop: 0, ph: random() * 9, ...more });
  const buck = one("SAWSBUCK", SAWSBUCK, 104, 1, { k: 0.4, x: -0.6, to: -0.6, rest: 90, look: 0 }), beaver = one("BIBAREL", BIBAREL, 74, 1), oddish = [one("ODDISH", ODDISH, 60, -1, { k: 0.86, way: -1, side: 1 }), one("ODDISH", ODDISH, 52, -1, { k: 0.72, way: -1, side: 1 })];
  const pichu = one("PICHU", PICHU, 62, -1), togepi = one("TOGEPI", TOGEPI, 54, 1), azurill = one("AZURILL", AZURILL, 56, -1), cleffa = one("CLEFFA", CLEFFA, 56, 1), eagle = one("BRAVIARY", BRAVIARY, 100, -1, { x: 0.62, y: 0.12, way: -1 });
  const puffs = [[0.36, 0.3, 62], [0.5, 0.42, 46], [0.67, 0.2, 40]].map(([x, y, tall], i) => one("JUMPLUFF", JUMPLUFF, tall, -1, { x, y, ph: i * 2.1 }));
  const all = [buck, beaver, ...oddish, pichu, togepi, azurill, cleffa, eagle, ...puffs];
  const up = [[[[191, 87, 0], [250, 246, 234], [250, 246, 234]], 0, 0.41, 0.15, 1.25, 1], [[[51, 63, 72], [248, 151, 31], [248, 151, 31]], 1, 0.6, 0.36, 0.62, 0.55], [[[166, 60, 72], [250, 214, 130], [0, 0, 0]], 1, 0.33, 0.4, 0.44, 0.4]].map(([c, s, u, v, size, near]) => ({ def: balloon(c, s), u, v, size, near, burn: 0 }));
  let still = false, ready = false, asked = false;
  // Somebody with their feet on `foot`, s times their usual size
  function stand(o, L, x, foot, k, st, { way = o.face, rot = 0, lift = 0 } = {}) {
    if (o.blink > 0) o.blink--; else if (random() < 0.012) o.blink = 2;
    if (o.hop > 0) o.hop--;
    const s = o.tall * k * L.k / o.def.h, up = sin((o.hop / 14) * PI) * 26 * k * L.k;
    o.box = actor(o.def, x - o.def.w * s / 2, foot - o.def.h * s * 0.97 - up - lift, s, { blink: o.blink > 0, ...st }, { flip: way !== o.face, rot });
  }
  function sky(L, W, H, t, wind, day, rain) {
    if (day && !rain) for (const b of L.narrow ? up.slice(0, 1) : up) {
      if (!still) b.u += 0.00006 * b.near * (0.6 + wind); if (b.u > 1.06) b.u = -0.08;
      if (b.burn > 0) b.burn--; else if (random() < 0.006) b.burn = 22;
      const s = b.size * L.k * (L.narrow ? 0.62 : 1.18), y = (b.v + 0.012 * sin(t * 0.02 + b.near * 9)) * H * (L.narrow ? 0.9 : 1), x = (L.narrow ? 0.12 + b.u * 0.7 : b.u) * W;
      actor(b.def, x, y, s, { burn: b.burn > 0 && b.burn % 4 > 0 ? 1 : 0 }, { rot: sin(t * 0.03 + b.near * 5) * 0.03, mid: true });
    }
    if (!ready || rain) return;
    // (JUMPLUFF goes where the wind goes, turning as it bobs)
    for (const p of L.narrow ? puffs.slice(1, 2) : puffs) { if (!still) p.x += 0.00022 * (0.5 + wind); if (p.x > 1.05) p.x = 0.26; stand(p, L, p.x * W, (p.y + 0.028 * sin(t * 0.03 + p.ph)) * H, L.narrow ? 0.7 : 1, { t }, { rot: 0.14 * sin(t * 0.024 + p.ph) }); }
    if (!L.narrow && day) { if (!still) eagle.x += eagle.way * 0.00075; if (eagle.x < 0.3) eagle.way = 1; if (eagle.x > 0.72) eagle.way = -1; const beat = sin(t * 0.017) > 0.35 ? sin(t * 0.62) : 0.18 + 0.12 * sin(t * 0.07); stand(eagle, L, eagle.x * W, (0.25 + 0.03 * sin(t * 0.021)) * H, 1, { t, flap: beat }, { way: eagle.way }); }
  }
  return {
    // G: the hill (js/austin-land.js): top(x) is how high it stands there. M: the Mall
    draw(L, { W, H, cw, ch, t, still: held, night, dusk, rain, wind = 0.3, G, M }) {
      still = held; for (const o of all) o.box = null;
      sky(L, W, H, t, wind, !night && !dusk, rain);
      if (!ready) { if (!asked) { asked = true; loadCast(all.map((o) => o.def).filter((d, i, a) => !d.base && a.indexOf(d) === i)).then(() => (ready = true)); } return; }
      if (M) {
        // a spot on the Mall: k of the way down it, u across from its middle (1 is the edge of the lawn), smaller the further off
        const at = (k, u, off = 0) => [(M.x + 0.5 + u * (M.a + (M.b - M.a) * k ** 1.25) + off) * cw, (M.top + (M.foot - M.top) * k) * ch / 2, 0.5 + 0.5 * k];
        const z = L.narrow ? 0.62 : 1;
        if (!still) { if (buck.rest > 0) buck.rest--; else { const d = buck.to - buck.x; buck.way = d > 0 ? 1 : -1; buck.x += max(-0.009, min(0.009, d)); if (abs(d) < 0.01) { buck.rest = 120 + random() * 200; buck.to = buck.x > 0 ? -0.62 : 0.62; } } }
        const going = buck.rest <= 0 || still, [bx, by, bs] = at(buck.k, buck.x); buck.look += ((going ? 0 : sin(t * 0.013) > 0 ? 0.3 : -0.06) - buck.look) * 0.08;
        stand(buck, L, bx, by, bs * z, { t, look: buck.look, ear: sin(t * 0.31) > 0.9 ? 0.3 : 0 }, { way: buck.way || 1, lift: going ? abs(sin(t * 0.4)) * 3 * L.k : 0, rot: going ? sin(t * 0.4) * 0.02 : 0 });
        if (!L.narrow) for (const o of oddish.slice().sort((a, b) => a.k - b.k)) {
          if (!still) o.k += o.way * 0.0012; if (o.k > 0.95) o.way = -1; if (o.k < 0.3) o.way = 1;
          const [x, y, s] = at(o.k, o.side, 5 + 3 * o.k); stand(o, L, x, y, s, { t, up: 1, step: t * 0.55 + o.ph }, { way: o.side * o.way, rot: sin(t * 0.55 + o.ph) * 0.06 });
        }
      }
      if (L.narrow) return;
      const chew = sin(t * 0.011) > 0.2 ? abs(sin(t * 0.7)) : 0; stand(beaver, L, W * 0.862, L.waterY - 1, 1, { t, chew, tail: sin(t * 0.13) * 0.09 }, { way: -1 });
      if (!G) return;
      // round the foot of the hill: AZURILL bouncing on its tail, and PICHU and TOGEPI (CLEFFA comes out at night) after each other
      const wide = G.x1 - G.x0, ax = G.x0 + wide * 0.02; stand(azurill, L, ax, L.waterY - 2, 1, { t }, { way: 1, lift: abs(sin(t * 0.17)) * 11 * L.k, rot: sin(t * 0.17) * 0.05 });
      const run = sin(t * 0.021), px = G.x0 + wide * 0.955 + run * 16 * L.k, moving = abs(cos(t * 0.021)) > 0.35, w = moving && !still ? t * 0.8 : null, dir = cos(t * 0.021) > 0 ? 1 : -1, pal = night ? cleffa : togepi;
      stand(pal, L, px + 52 * L.k, L.waterY - 3, 1, { t, walk: w, wave: !moving }, { way: moving ? dir : -1, rot: night && !moving ? sin(t * 0.3) * 0.12 : 0 });
      stand(pichu, L, px, L.waterY - 1, 1, { t, walk: w, wave: !moving && !night, startle: 0 }, { way: moving ? dir : 1 });
      if (!still && !moving && random() < 0.012) emote(random() < 0.5 ? pichu : pal, "\u266a", 14);
    },
    // whoever's at p, who hops when they're poked
    at(p) { const o = all.find((o) => o.box && p.x > o.box[0] && p.x < o.box[0] + o.box[2] && p.y > o.box[1] && p.y < o.box[1] + o.box[3]); if (o) o.hop = 14; return o && o.name; },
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
