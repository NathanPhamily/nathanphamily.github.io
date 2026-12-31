// One way for a town to turn into the other: white outlines trading places in front of slow rays, then a white that
// spreads from the tower and clears. (What a reveal is given, and has to do, is at the top of js/evolve-town.js)
import { at, cl, hs, css, pack } from "./evolve-art.js?v=1256";
import { disc } from "./evolve-places.js?v=1256";
import { mix } from "./flora.js?v=1256";

const { min, max, round, floor, sin, cos, PI, hypot, atan2, pow } = Math;
const WHITE = [255, 252, 246], EVERY = 0.36; // (never less between two swaps than this, in seconds: under three a second)

export function glow(S) {
  const { g, W, H, mid, base, T, A, B } = S, n = W * H, eye = base - 38, reach = hypot(W / 2, max(eye, H - eye));
  // For every cell, once: how far round it is, how far out, and which ring of light it's in
  const round_ = new Uint16Array(n), far = new Uint8Array(n), ring = new Uint8Array(n), frame = g.createImageData(W, H), out = new Uint32Array(frame.data.buffer), ink = new Uint32Array(32);
  const field = (y0, y1) => () => { for (let y = y0; y < y1; y++) for (let x = 0; x < W; x++) { const i = y * W + x, dx = x + 0.5 - mid, dy = y + 0.5 - eye, d = hypot(dx, dy); round_[i] = floor((atan2(dy, dx) / (2 * PI) + 1) * 1024) & 1023; far[i] = min(255, d); ring[i] = min(7, floor((d / reach) * 9)); } };
  // When they trade places: quicker and quicker, and always ending on the new one
  const swaps = []; { const room = T.white - 0.3 - T.trade, gaps = []; let sum = 0; for (let k = 0; ; k++) { const gap = max(EVERY, 0.62 - k * 0.09); if (sum + gap > room) break; gaps.push(gap); sum += gap; } if (gaps.length % 2) sum -= gaps.pop(); const more = (room - sum) / max(1, gaps.length); let t = T.trade; swaps.push(t); for (const gap of gaps) swaps.push((t += gap + more)); }

  function rays(t, go) {
    const dark = mix(A.dark, B.dark, go), hue = mix(A.ink, B.ink, go), k = 0.4 + 0.6 * at(t, T.trade - 0.4, T.white);
    for (let i = 0; i < 8; i++) { const v = (1 - i / 8) * 0.3 * k; ink[i] = pack(mix(dark, hue, v * 0.42)); ink[i + 8] = pack(mix(dark, hue, v + 0.05 * k)); ink[i + 16] = pack(mix(dark, hue, v * 0.9 + 0.12 * k)); }
    let last = -9; for (const s of swaps) if (s <= t) last = s;
    const r0 = (t - last) * 150, r1 = r0 + 4, turn = floor(t * 34);
    for (let i = 0; i < n; i++) { const d = far[i]; out[i] = ink[(d >= r0 && d < r1 ? 16 : (((round_[i] + turn) * 10) & 1023) < 470 ? 8 : 0) | ring[i]]; }
    g.putImageData(frame, 0, 0);
    // Motes drawn in to it
    if (t > T.trade - 0.3) for (let m = 0; m < 44; m++) {
      const life = (t * 0.62 + hs(m)) % 1, d = (1 - life) * reach * 0.8 + 6, a = hs(m, 3) * 2 * PI + life * 2.6;
      g.fillStyle = css(m % 3 ? hue : mix(A.ink2, B.ink2, go)); g.fillRect(round(mid + cos(a) * d), round(eye + sin(a) * d * 0.85), m % 3 ? 2 : 3, m % 3 ? 2 : 1);
    }
  }
  // A tower with its foot on the ground, so much of its width and height
  const stand = (img, kx = 1, ky = 1) => { const w = max(1, round(img.width * kx)), h = max(1, round(img.height * ky)); g.drawImage(img, 0, 0, img.width, img.height, mid - (img.width >> 1) + round((img.width - w) / 2), base + 1 - h, w, h); };
  const spring = (k) => 1 + 2.4 * pow(k - 1, 3) + 1.4 * pow(k - 1, 2);

  return {
    jobs: [0, 1, 2, 3].map((q) => field(floor((H * q) / 4), floor((H * (q + 1)) / 4))),
    swaps,
    draw(t) {
      if (t >= T.white) { // (from here to T.out it's one flat white, and still)
        if (t >= T.out) S.town(t - T.out);
        g.fillStyle = css(WHITE, t < T.out ? 1 : 1 - at(t, T.out, T.out + 0.55)); g.fillRect(0, 0, W, H); return;
      }
      rays(t, at(t, T.trade, T.white));
      if (t < T.trade) {
        const k = cl((t - T.shut) / 0.28); stand(A.tower, 2 - spring(k), spring(k));
        g.globalAlpha = floor(at(t, T.pale, T.trade - 0.1) * 6) / 6; if (g.globalAlpha) stand(A.white); g.globalAlpha = 1;
      } else {
        let i = swaps.length - 1; while (i > 0 && swaps[i] > t) i--;
        const [was, now] = i % 2 ? [B.white, A.white] : [A.white, B.white], k = (t - swaps[i]) / 0.2;
        if (k < 0.34) stand(was, 1 + k * 0.5, 1 - k * 2.2); else { const v = spring(min(1, (k - 0.34) / 0.66)); stand(now, 2 - v, max(0.25, v)); }
      }
      const k = at(t, T.white - 0.3, T.white); if (k) disc(g, mid, eye, k * (reach + 3), css(WHITE));
    },
    // Stopped with B: whichever outline it was on, it's the old tower again, and its colours come back
    stopped(s, t) {
      rays(T.shut + s * 0.3, 0); const k = cl(s / 0.3), v = spring(k); stand(A.tower, 2 - v, max(0.3, v));
      g.globalAlpha = floor((1 - at(s, 0.12, 0.6)) * 6) / 6; if (g.globalAlpha) stand(A.white, 2 - v, max(0.3, v)); g.globalAlpha = 1;
    },
  };
}
