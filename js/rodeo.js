// WOOPER's ride in on TAUROS, close up: where the two of them are at any moment of it, and the painting of them, sharp
// and with characters over them the way the page scenes are (js/scene.js). js/pond.js runs it (startRodeo) and keeps the
// camera, the sounds and what's said; while this is up the pond leaves the two of them out of its own painting.
import { TAUROS } from "./cast.js";

const { sin, cos, abs, min, max, exp, round, PI } = Math, cl = (v) => max(0, min(1, v)), ease = (v) => v * v * (3 - 2 * v), mix = (a, b, k) => a + (b - a) * k;
// (in ticks, 12 to a second: the run, the leap, up on its back legs, and WOOPER home)
export const RIDE = { run: 27, leap: 13, rear: 21, home: 11 };
const SEAT = 214, DIP = 4, SKID = 6; // (how far up TAUROS its back is, in the art; the crouch before the leap; how long it takes to stop)
const DUST = ["#d9bd93", "#c2a075", "#efdcb8"], CLOD = ["#8a6238", "#5f8a3c", "#a87a48"];

// When it all happens, once it's known where: e has home, from, brink, peak, ground, far, s, up, tall, z, ww
export function plan(e) {
  e.a = RIDE.run; e.b = e.a + (e.up ? RIDE.leap : SKID); e.c = e.b + RIDE.rear; e.d = e.c + RIDE.home; e.end = e.d + (e.up ? 7 : 14);
  return e;
}

// t can be anywhere between two ticks. y's are where feet are
export function ridePose(e, t, { waterY, k, wooper }) {
  const w = wooper.w, h = wooper.h, T = { x: 0, y: waterY, s: e.s, rot: 0, face: 1, sx: 1, sy: 1, st: { t, go: 0, step: 0, low: 0, paw: 0, gal: 0, whip: 0, nod: 0 }, ground: waterY };
  const R = { lift: 0, rot: 0, sx: 1, sy: 1, st: { t, hat: 0, lift: 0, tail: 0, headDy: 0, tilt: 0, kick: 0 } };
  const run = (v) => e.from + (e.brink - e.from) * (e.up ? v : 1 - (1 - v) ** 1.7), stride = (x) => (x - e.from) / (e.s * 50);
  t = max(0, t);
  if (t <= e.a) {
    // Flat out along the bank: a bound to a stride, with all four feet off the ground at the top of it
    const v = t / e.a, crouch = e.up ? ease(cl((t - e.a + DIP) / DIP)) : 0, live = 1 - crouch; T.x = run(v);
    const p = stride(T.x), fly = max(0, sin(p)) * live;
    Object.assign(T.st, { go: 1, step: p, gal: 1, low: 0.3 + 0.6 * crouch, whip: 1, nod: sin(p + 0.6) * 0.16 * live });
    T.y -= fly * 30 * k; T.rot = -sin(p + 0.9) * 0.12 * live; T.sy = 1 + (0.09 * sin(p + 0.35)) * live - 0.17 * crouch;
    // (WOOPER's a beat behind it, and comes right up off its back)
    const q = p - 0.75; R.lift = max(0, sin(q)) * 0.26 * live; R.rot = (-0.08 + sin(q + 0.5) * 0.17) * live + 0.12 * crouch; R.sy = 1 + 0.13 * sin(q + 0.6) * live - 0.14 * crouch;
    Object.assign(R.st, { lift: -cos(q) * 0.42 * live + 0.2, tail: sin(q - 0.8) * 0.5 * live, headDy: -sin(q - 0.5) * 11 * live, tilt: sin(q - 0.9) * 0.13 * live, kick: sin(q - 0.6) * 0.4 * live, hat: max(0, sin(q - 0.7)) * 0.24 * live });
  } else if (t <= e.b) {
    const v = (t - e.a) / (e.b - e.a), p = stride(e.brink);
    if (e.up) {
      // The leap: stretched right out, and WOOPER leaves the saddle at the top of it
      const q = 4 * v * (1 - v);
      T.x = mix(e.brink, e.peak, v); T.s = mix(e.s, e.far, v); T.y = mix(waterY, e.ground, v) - q * TAUROS.h * e.s * 0.72; T.ground = null;
      T.rot = mix(-0.4, 0.3, ease(v)); T.sy = 1 + 0.13 * (1 - v) - 0.03 * v; T.sx = 1 + 0.07 * q;
      Object.assign(T.st, { go: 1, step: mix(PI * 0.5, PI * 0.72, v), gal: 1, low: 0.2, whip: 1.5, nod: mix(-0.2, 0.12, v) });
      R.lift = q * 0.42; R.rot = mix(0.22, -0.2, ease(v)); R.sy = 1 + 0.17 * q; Object.assign(R.st, { lift: 0.55 * q, tail: -0.5 * q, headDy: -9 * q, kick: 0.5 * q, hat: 0.45 * q });
    } else {
      T.x = e.brink; T.rot = 0.17 * sin(PI * v); T.sx = 1 + 0.08 * (1 - v); T.sy = 1 - 0.13 * (1 - v); Object.assign(T.st, { go: 0.3 * (1 - v), step: p, low: 0.5 * (1 - v), whip: 1 - v });
      R.rot = 0.36 * sin(PI * v); R.lift = 0.1 * sin(PI * v); Object.assign(R.st, { lift: 0.4 * (1 - v), tail: 0.3 * (1 - v) });
    }
  } else if (t <= e.c) {
    // Down with a squash, up on its back legs and held there, pawing at the air with the hat off
    const n = t - e.b, m = max(0, n - 3.5), u = cl(m / (e.c - e.b - 3.5)), r = ease(cl(m / 3.6)) * (1 - ease(cl((m - 11.5) / 3.5))) * (1 + 0.07 * sin(m * 1.5));
    const land = exp(-n * 0.55) * cos(n * 1.5), back = m > 14.5 ? exp(-(m - 14.5) * 0.8) * sin((m - 14.5) * 1.6) : 0;
    T.x = e.peak; T.s = e.far; T.ground = e.ground; const rear = e.up ? 0.62 : 0.42; T.rot = -rear * r; T.y = e.ground - sin(rear * r) * TAUROS.w * T.s * 0.24; T.sy = 1 - (e.up ? 0.24 : 0.06) * land - 0.1 * back + 0.07 * r;
    Object.assign(T.st, { go: 0.15 + r * 0.7, step: r > 0.02 ? m * 0.85 : 0, whip: 0.4 + r, nod: -0.16 * r + 0.1 * back });
    R.rot = 0.4 * r; R.lift = abs(land) * (e.up ? 0.07 : 0); R.sy = 1 - (e.up ? 0.2 : 0) * exp(-n * 0.5) * cos(n * 1.5 - 0.7) + 0.05 * r;
    Object.assign(R.st, { hat: min(1, sin(PI * min(1, u * 1.04)) * 1.5), lift: 0.34 * r * (1 + sin(t * 1.6)) - 0.3 * land, tail: sin(t * 1.3) * 0.35 * r, tilt: sin(t * 1.3) * 0.08 * r, kick: sin(t * 1.5) * 0.3 * r });
  } else {
    T.x = e.peak; T.s = e.far; T.y = T.ground = e.ground; T.sy = 1 - 0.07 * exp(-(t - e.c) * 0.6) * cos((t - e.c) * 1.4);
    if (!e.up && t > e.c + 4) { const d = (t - e.c - 4) * 16 * k, p = d / (e.s * 50); T.face = -1; T.x -= d; T.y -= max(0, sin(p)) * 14 * k; T.rot = sin(p + 0.9) * 0.07; Object.assign(T.st, { go: 0.8, step: p, gal: 0.6, whip: 0.6 }); }
  }
  T.sx *= 1 / Math.sqrt(T.sy);
  // Where WOOPER is: on its back wherever that's got to, or over and over on the way home
  const size = (e.size * T.s) / e.s, high = SEAT * T.s * T.sy;
  const on = (t0) => ({ x: T.x + sin(T.rot) * high - TAUROS.w * T.s * 0.02, y: T.y - cos(T.rot) * high - R.lift * h, rot: T.rot + R.rot, size });
  if (t <= e.c) Object.assign(R, on());
  else {
    const n = t - e.c, u = cl(n / (e.d - e.c)), x0 = e.peak - TAUROS.w * e.far * 0.02, y0 = e.ground - SEAT * e.far, after = t - e.d;
    R.x = mix(x0, e.home + w / 2, u); R.y = mix(y0, waterY, u) - 4 * h * 0.8 * u * (1 - u); R.size = mix((e.size * e.far) / e.s, 1, u); R.rot = -2 * PI * ease(u) * (e.up ? 1 : -1); R.mid = u < 1;
    R.sy = u < 1 ? 1 + 0.16 * abs(1 - 2 * u) : 1 - 0.26 * exp(-after * 0.6) * cos(after * 1.4); Object.assign(R.st, u < 1 ? { lift: 0.5 * sin(PI * u), tail: 0.5 * sin(PI * u), hat: 0.25 * sin(PI * u) } : { lift: 0.4 * exp(-after * 0.5) * sin(after * 1.3) });
  }
  R.sx = 1 / Math.sqrt(R.sy);
  return { T, R };
}

// Dust that rolls up in puffs, and clods of the bank (at a moment, in ticks)
export const kick = (e, t, x, y, dir, big = 1, clods = 0) => {
  for (let i = 0; i < 3; i++) e.dust.push({ t: t + i * 0.35, x: x - dir * i * 5 * big, y, vx: dir * (2 + Math.random() * 4) * big, vy: -(0.8 + Math.random() * 1.8) * big, r: (8 + Math.random() * 8) * big, life: 7 + Math.random() * 4, c: DUST[i % 3] });
  for (let i = 0; i < clods; i++) e.dust.push({ t, x, y, vx: dir * (2 + Math.random() * 9), vy: -(6 + Math.random() * 8), g: 1.5, r: 2.5 + Math.random() * 3, life: 12, spin: Math.random() * 6, c: CLOD[i % 3] });
};

// The sheet it's painted on, over the pond and under what's written there
export function rideSheet(hero, paintActor) {
  const s = window.scenes?.kit.make(); if (!s) return null;
  const { canvas, g } = s, cell = 6, r = () => innerWidth;
  Object.assign(canvas.style, { position: "absolute", inset: "0 auto auto 0", width: "100vw", height: "100vh", zIndex: "auto" });
  hero.querySelector(".nav").before(canvas);
  return {
    // (view: where the camera is, [across, down, how close]; put: the pond's own measurements, as for ridePose)
    paint(e, t, view, put) {
      s.fit(cell); s.bold(0.9);
      const dpr = min(2, devicePixelRatio || 1), q = (2 * dpr) / round((r() < 760 ? min(5, cell) : cell) * dpr), [tx, ty, z] = view, k = put.k;
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, s.w, s.h);
      g.setTransform(q * z, 0, 0, q * z, q * tx, q * ty);
      const { T, R } = ridePose(e, t, put), wide = TAUROS.w * T.s;
      const shade = (x, y, w, a) => { g.globalAlpha = a; g.fillStyle = "#22301f"; g.beginPath(); g.ellipse(x, y, max(1, w), max(1, w * 0.13), 0, 0, 6.2832); g.fill(); g.globalAlpha = 1; };
      if (T.ground != null) shade(T.x, T.ground + 1 * k, wide * 0.44 * (1 - min(0.4, (T.ground - T.y) / (90 * k))), 0.3);
      if (t > e.c) { const u = cl((t - e.c) / (e.d - e.c)); if (u > 0.55) shade(e.home + put.wooper.w / 2, put.waterY, put.wooper.w * 0.3 * u, 0.28 * (u - 0.55) / 0.45); }
      const bits = (front) => { for (const b of e.dust) {
        const n = t - b.t, u = n / b.life; if (n < 0 || u > 1 || (b.g ? 1 : 0) !== front) continue;
        g.fillStyle = b.c;
        if (b.g) { const y = b.y + (b.vy * n + b.g * n * n / 2) * k; if (y > b.y + 6 * k) continue; g.save(); g.translate(b.x + b.vx * n * k, y); g.rotate(b.spin + n * 0.5); g.fillRect(-b.r * k, -b.r * k, b.r * 2 * k, b.r * 2 * k); g.restore(); }
        else { const go = 1 - (1 - u) ** 2, rr = b.r * k * (0.45 + 0.9 * go) * (1 - u ** 3); g.globalAlpha = 0.92; g.beginPath(); g.arc(b.x + b.vx * go * b.life * 0.5 * k, b.y - rr * 0.6 + b.vy * go * b.life * 0.5 * k, max(0.1, rr), 0, 6.2832); g.fill(); g.globalAlpha = 1; }
      } };
      const him = () => paintActor(TAUROS, T.x - wide / 2, T.y + 13 * T.s - TAUROS.h * T.s, T.s, T.st, { flip: T.face > 0, rot: T.rot, sx: T.sx, sy: T.sy }, g);
      const W = put.def, ws = put.wooper.s * R.size, rider = () => paintActor(W, R.x - W.w * ws / 2, R.y - (W.h - 2) * ws, ws, { ...R.st, walk: null, mood: "" }, { rot: R.rot, mid: R.mid, sx: R.sx, sy: R.sy }, g);
      bits(0); him(); rider(); bits(1);
      s.show();
    },
    end() { canvas.remove(); },
  };
}
