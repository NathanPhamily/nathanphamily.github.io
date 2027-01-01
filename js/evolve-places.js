// The two places the evolution comes out in, alive: Austin at dusk with its tower lighting up and TAUROS trotting in,
// Ann Arbor in the snow with WOOPER. Each one hands over its painting jobs and then draws itself for a moment r,
// in seconds since the white cleared, m since the new move was learned, e since the last line (both below 0 until then)
import { at, cl, hs, css, tower, halo, texasSky, texasLand, michiganSky, michiganLand, REACH } from "./evolve-art.js?v=1259";

const { min, max, round, floor, sin, cos, abs, PI, hypot, sqrt } = Math;
// (stepped shapes, straight onto the scene)
export function disc(g, x0, y0, r, c, flat = 1) { g.fillStyle = c; for (let y = -floor(r * flat); y <= r * flat; y++) { const w = round(sqrt(max(0, r * r - (y / flat) ** 2))); g.fillRect(x0 - w, y0 + y, w * 2, 1); } }
const shade = (g, x, y, w, c) => { g.fillStyle = c; g.fillRect(round(x - w * 0.42), y - 1, round(w * 0.84), 1); g.fillRect(round(x - w / 2), y, w, 2); g.fillRect(round(x - w * 0.42), y + 2, round(w * 0.84), 1); };
const puff = (g, x, y, k, c) => { if (k <= 0 || k >= 1) return; const r = 1 + round(2.4 * sin(k * PI)); g.fillStyle = c; g.fillRect(round(x) - r, round(y) - r + 1, r * 2, r * 2 - 2); g.fillRect(round(x) - r + 1, round(y) - r, r * 2 - 2, r * 2); };
// Four-pointed sparks flying out from the middle of the new tower as the white clears
function sparks(g, S, r, inks) {
  for (let n = 0; n < 18; n++) {
    const k = (r - 0.1 - hs(n, 2) * 0.3) / 0.95; if (k <= 0 || k >= 1) continue;
    const a = (n / 18) * 2 * PI + hs(n) * 0.3, go = 12 + (1 - (1 - k) ** 2) * (40 + 26 * hs(n, 5)), x = round(S.mid + cos(a) * go), y = round(S.base - S.high * 0.55 + sin(a) * go * 0.8), w = k < 0.55 ? 2 : 1;
    g.fillStyle = inks[n % inks.length]; g.fillRect(x - w, y, w * 2 + 1, 1); g.fillRect(x, y - w, 1, w * 2 + 1);
  }
}

export function texas(S) {
  const { g, W, H, mid, base, high } = S, L = {}, w = REACH.tx, sunX = mid + round(min(58, W * 0.39)), stand = max(round(S.guestWide / 2) + 1, mid - w - 4 - round(S.guestWide / 2));
  const LIT = [0.35, 1.65]; // (its lights climb from the ground up in this long)
  return {
    LIT,
    jobs: [() => { L.sky = texasSky(S); }, () => { L.land = texasLand(S); }, () => { L.off = tower("tx", high, { night: 0.75 }); }, () => { L.on = tower("tx", high, { night: 0.75, glow: 1 }); }, () => { L.near = halo("tx", high, 2, [255, 176, 84]); }, () => { L.far = halo("tx", high, 6, [232, 110, 30]); }],
    draw(r, m, e, guest) {
      g.drawImage(L.sky, 0, 0);
      // The sun going down, which HEAT WAVE brings right back up
      const up = m > 0 ? at(m, 0, 0.5) : 0, R = 13 + round(9 * up), sy = base - 13 - round(15 * up);
      if (up) for (let n = 0; n < 12; n++) { const a = (n / 12) * 2 * PI + m * 0.35, d = R + 5, x = sunX + cos(a) * d, y = sy + sin(a) * d; g.fillStyle = "#ffd98c"; for (let i = 0; i < 5 * up; i++) g.fillRect(round(x + cos(a) * i * 1.4) - 1, round(y + sin(a) * i * 1.4) - 1, 2, 2); }
      disc(g, sunX, sy, R + 2, "#ffb65c"); disc(g, sunX, sy, R, "#ffe39a");
      // Grackles on their way to the trees, at a distance
      g.fillStyle = "#2c1f3e";
      for (let n = 0; n < 11; n++) {
        const x = round(mid - 34 - r * 7 - hs(n, 12) * 46), y = round(base * 0.36 + (hs(n, 13) - 0.5) * 20 - r * 1.1 + sin(r * 2 + n) * 1.4), flap = sin(r * 13 + n * 2) > 0 ? -1 : 1;
        g.fillRect(x - 1, y, 3, 1); g.fillRect(x - 3, y + flap, 2, 1); g.fillRect(x + 2, y + flap, 2, 1);
      }
      const wavy = m > 0 ? at(m, 0.1, 0.6) : 0;
      // (the air shivers over the ground when it's hot: those rows are laid a cell to one side, then the other)
      const rows = (img, x, y) => {
        const low = base - 30 - y, h = img.height; if (!wavy) { g.drawImage(img, x, y); return; }
        const top = max(0, low); if (top > 0) g.drawImage(img, 0, 0, img.width, top, x, y, img.width, top);
        for (let v = top; v < min(h, low + 31); v += 2) { const n = min(2, h - v); g.drawImage(img, 0, v, img.width, n, x + round(1.25 * wavy * sin(v * 0.42 + r * 9)), y + v, img.width, n); }
        if (low + 31 < h) g.drawImage(img, 0, low + 31, img.width, h - low - 31, x, y + low + 31, img.width, h - low - 31);
      };
      rows(L.land, 0, 0);
      const lit = round(high * cl((r - LIT[0]) / (LIT[1] - LIT[0]))), y0 = base - high + 1, x0 = mid - w;
      if (lit) for (const [img, by, a] of [[L.far, 6, 0.3], [L.near, 2, 0.55]]) { const h = lit < high ? lit : img.height, y = img.height - h; g.globalAlpha = a; g.drawImage(img, 0, y, img.width, h, x0 - by, y0 - by + y, img.width, h); g.globalAlpha = 1; }
      if (lit < high) rows(L.off, x0, y0);
      if (lit && lit < high) { const y = high - lit; g.drawImage(L.on, 0, y, L.on.width, lit, x0, y0 + y, L.on.width, lit); } else if (lit) rows(L.on, x0, y0);
      sparks(g, S, r, ["#ffb45e", "#ffffff", "#ff8a28"]);
      // Paper, once the lights are at the top
      for (let n = 0; n < 44; n++) {
        const go = r - LIT[1] - hs(n, 8) * 1.7; if (go < 0) continue;
        const y = floor(go * (15 + hs(n, 9) * 11)) - 3; if (y > base + 8) continue;
        const x = floor(hs(n, 6) * W + sin(go * 2.6 + n) * 4), turn = sin(go * 8 + n) > 0;
        g.fillStyle = ["#e8731a", "#ffffff", "#ffa246"][n % 3]; g.fillRect(x, y, turn ? 3 : 1, turn ? 1 : 2);
      }
      // TAUROS trots in with WOOPER on its back, pulls up short, and jumps at the heat
      if (guest) {
        const k = cl((r - 1.35) / 1.5), x = round(-guest.width + (1 - (1 - k) ** 1.6) * (stand + guest.width)), foot = base + 7;
        const hop = k > 0 && k < 1 ? abs(sin(r * 12)) * 3 : m > 0.1 && m < 0.55 ? sin(((m - 0.1) / 0.45) * PI) * 7 : e > 0.1 && e < 0.5 ? sin(((e - 0.1) / 0.4) * PI) * 5 : 0;
        if (k > 0) { shade(g, x, foot - 1, round(guest.width * 0.72), "rgba(40, 46, 44, .5)"); g.drawImage(guest, x - round(guest.width / 2), round(foot - guest.height + 1 - hop));
          const up = guest.rider; if (up) g.drawImage(up, x - round(up.width * 0.54), round(foot - guest.height * 0.6 - up.height - hop - (hop ? abs(sin(r * 12 - 0.6)) * 1.6 : 0))); }
        for (let n = 0; n < 4; n++) puff(g, stand + guest.width * 0.3 + n * 4 + (r - 2.6) * 7, foot - 2 - n % 2 * 2, (r - 2.55 - n * 0.07) / 0.6, "#dcb58c");
        // The last flake of BLIZZARD comes down on its nose, and doesn't make it
        const nose = x + round(guest.width * 0.3), fall = (r - S.when.move + 0.05) / max(0.4, S.when.learn - S.when.move), fy = foot - guest.height * 0.98, melt = m - 0.02;
        if (S.when.move < 90 && fall > 0 && melt < 0) { const y = round(-8 + cl(fall) * (fy + 4)), fx = nose + round(3 * sin(fall * 7)); g.fillStyle = "#f4f8ff"; for (const [a, b, c, d] of [[-3, 0, 7, 1], [0, -3, 1, 7], [-2, -2, 1, 1], [2, -2, 1, 1], [-2, 2, 1, 1], [2, 2, 1, 1]]) g.fillRect(fx + a, y + b, c, d); }
        if (melt > 0) for (let n = 0; n < 4; n++) puff(g, nose + (n - 1.5) * 4 + sin(melt * 6 + n) * 1.5, fy - 4 - melt * (10 + n * 3), melt / (0.75 + n * 0.08), "#fff4e6");
      }
    },
  };
}

export function michigan(S) {
  const { g, W, H, mid, base, high } = S, L = {}, w = REACH.mi, stand = max(round(S.guestWide / 2) + 1, mid - w - 7 - round(S.guestWide / 2));
  return {
    jobs: [() => { L.sky = michiganSky(S); }, () => { L.land = michiganLand(S); }, () => { L.on = tower("mi", high, { night: 0.42, snow: true }); }, () => { L.near = halo("mi", high, 2, [255, 214, 120]); }],
    draw(r, m, e, guest) {
      g.drawImage(L.sky, 0, 0); g.drawImage(L.land, 0, 0);
      const x0 = mid - w, y0 = base - high + 1;
      g.globalAlpha = 0.34; g.drawImage(L.near, x0 - 2, y0 - 2); g.globalAlpha = 1; g.drawImage(L.on, x0, y0);
      sparks(g, S, r, ["#ffcb05", "#ffffff", "#8fb8ff"]);
      if (guest) {
        // WOOPER waddles in, and BLIZZARD buries it up to the eyes. It comes out for the last line
        const k = cl((r - 0.9) / 1.6), x = round(-guest.width + k * (stand + guest.width)), foot = base + 8, wide = guest.width;
        const out = e > 0.35 ? e - 0.35 : -1, deep = out >= 0 ? 0.2 : m > 0.15 ? 0.2 + 0.48 * at(m, 0.15, 1.15) : 0;
        const hop = k > 0 && k < 1 ? abs(sin(r * 9)) * 2.4 : out >= 0 && out < 0.5 ? sin((out / 0.5) * PI) * 13 : m < 0 && r > 3 ? max(0, sin(r * 5)) * 1.6 : 0, lean = k > 0 && k < 1 && sin(r * 9) > 0 ? 1 : 0;
        if (k > 0) {
          if (!deep || out >= 0) shade(g, x, foot - 1, round(wide * 0.5), "#b4c6e4");
          g.drawImage(guest, x - round(wide / 2) + lean, round(foot - guest.height + 1 - hop));
          if (deep) {
            const h = round(guest.height * deep), half = wide * 0.62;
            for (let y = 0; y < h + 2; y++) { const k = y / (h + 1), v = round(half * (0.24 + 0.76 * sqrt(k)) + sin(y * 0.9) * 0.8); g.fillStyle = y < 2 ? "#ffffff" : y < h * 0.62 ? "#eef4ff" : "#d6e2f6"; g.fillRect(x - v, foot - h + y, v * 2, 1); }
          }
          if (out >= 0) for (let n = 0; n < 16; n++) { const a = -PI * (0.12 + (0.76 * n) / 15), v = 34 + hs(n, 4) * 26, px = x + cos(a) * v * out, py = foot - 14 + sin(a) * v * out + 74 * out * out; if (py < foot + 3) { g.fillStyle = "#ffffff"; g.fillRect(round(px), round(py), n % 3 ? 2 : 3, 2); } }
        }
      }
      // The snow: straight down, until it learns how
      const wild = m > 0 ? m * m * 60 / (m + 0.6) : 0, many = m > 0 ? 90 + round(150 * at(m, 0, 0.7)) : 90, long = m > 0.1 ? 1 + round(4 * at(m, 0.1, 0.6)) : 0;
      g.fillStyle = "#f8fbff";
      for (let n = 0; n < many; n++) {
        const far = n % 3 === 0, v = (far ? 9 : 14) + hs(n, 4) * 9, x = (hs(n) * W + sin(r * 0.9 + n) * 3 + r * 3 + wild * (1.5 + hs(n, 7))) % (W + 12) - 6, y = (hs(n, 5) * H + r * v + wild * 0.42) % H, q = far ? 1 : 2;
        g.fillRect(floor(x), floor(y), q + long, long && !far ? 1 : q);
      }
    },
  };
}
