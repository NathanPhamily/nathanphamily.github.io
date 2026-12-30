// What happens up in the two skies now and then. A few things come to both, the rest belong to one of them;
// which come depends on the weather over Ann Arbor (js/air.js). One at a time, a minute or two apart
// (?skyevent=meteors plays that one straight away and keeps on)
import { WOOPER } from "./cast.js";
import { FLYERS } from "./flyers.js";
import { sheet, cloud } from "./heights.js";
import { mix, hs, vn } from "./flora.js?v=1247";
import { sfx } from "./sound.js";

const { sin, cos, abs, min, max, PI, random, floor, ceil, round, hypot, atan2 } = Math, TAU = PI * 2;
const cl = (t) => (t < 0 ? 0 : t > 1 ? 1 : t), seg = (t, a, b) => cl((t - a) / (b - a)), ease = (t) => { t = cl(t); return t * t * (3 - 2 * t); }, hump = (t, a = 0, b = 1) => sin(seg(t, a, b) * PI);
// (up over the first bit, there for the middle, and away over the last)
const stay = (p, a = 0.12, b = 0.86) => ease(seg(p, 0, a)) * (1 - ease(seg(p, b, 1)));
const steps = (k, n) => Math.ceil(cl(k) * n - 0.001) / n;
const BOW = [[255, 122, 122], [255, 188, 104], [255, 242, 132], [138, 226, 146], [122, 190, 255], [190, 152, 255]];

// Which come when. The ones that need a clear view of the sky draw the cloud back first
const DAY = {
  clear: ["fireball", "migration", "eclipse", "rainbow", "shape"], cloudy: ["shafts", "shape", "migration", "rainbow", "eclipse"], fog: ["glory", "migration", "shape"],
  rain: ["rainbow", "shafts", "migration"], snow: ["halo", "migration", "shape"], storm: ["chain", "gust"],
};
const NIGHT = {
  clear: ["meteors", "comet", "constellation", "aurora", "migration", "eclipse"], cloudy: ["corona", "aurora", "meteors", "migration", "constellation"], fog: ["spill", "corona", "migration"],
  rain: ["moonbow", "corona", "migration"], snow: ["pillars", "aurora", "migration", "spindrift"], storm: ["sprites", "spindrift"],
};
const asked = new URLSearchParams(location.search).get("skyevent");

// board(): the name of the place, to keep clear of
export function createSkyEvents(sky, flock, A, fx, say) {
  const night = sky.night, ALL = night ? NIGHT : DAY;
  let on = null, wait = asked ? 12 : 200 + random() * 160, last = "", t = 0;
  const everyone = () => flock.all.filter((m) => m.box && !m.held && !m.leaving);
  // They all look up, and those who were asleep on their feet jump
  function stir(mark = "!") {
    for (const m of everyone()) { m.vsq -= 0.15; fx.add({ x: m.x, y: m.y - m.h * 0.66, vy: -0.5, ch: mark, c: "#fff3b0", size: max(15, min(26, m.h * 0.3)), life: 14 }); }
  }
  const bang = (x, y, s, n = 14, c = ["#ffffff", "#ffe39a", "#ffb35c"]) => fx.spray(n, (i, k, r) => ({ x, y, vx: cos(k * TAU) * (1.6 + r * 2.4), vy: sin(k * TAU) * (1.6 + r * 2.4), drag: 0.9, g: 0.03, ch: "*+."[i % 3], c: c[i % c.length], size: s * (0.6 + r * 0.7), life: 11 + r * 9 }));

  /* ---------- Painted on the sheet of light ---------- */
  // Everything here goes in whole cells and flat steps, like the sky behind it
  const cells = (e, x0, y0, x1, y1, fn) => { for (let y = max(0, floor(y0)); y < min(e.rows, y1); y++) for (let x = max(0, floor(x0)); x < min(e.cols, x1); x++) fn(x, y, y * e.cols + x); };
  // An arch of colour; to: how much of the way round it's got
  function arch(put, e, { u, v, r, wide, to = 1, a, colours = BOW, second = 0 }) {
    const cx = e.X(u) * e.cols, cy = v * e.rows, R = r * e.rows, W = wide * e.rows;
    cells(e, cx - (R + W * 3) * e.asp, cy - R - W * 3, cx + (R + W * 3) * e.asp, min(cy, e.rows * 0.78), (x, y, i) => {
      const p = (x - cx) / e.asp, q = y - cy, d = hypot(p, q), go = (atan2(-q, p) / PI), out = (d - R) / W;
      if (1 - go > to) return;
      if (out > 0 && out < 1) put(i, a * (0.72 + 0.1 * (hs(x, y) > 0.8)), ...colours[min(5, floor((1 - out) * 6))]);
      else if (second && out > 1.75 && out < 2.35) put(i, a * second, ...colours[min(5, floor(((out - 1.75) / 0.6) * 6))]);
      else if (out <= 0 && out > -1.6) put(i, a * 0.1 * steps(1 + out / 1.6, 3), 255, 255, 255);
    });
  }
  // The moon: its seas, the shadow of the world across it (bite 0 to 1), and how red it's gone
  const seas = (p, q) => vn(p * 3 + 5, q * 3) > 0.6;
  function moon(put, e, o, a, bite = 0, red = 0, glow = 1) {
    const cx = e.X(o.u) * e.cols, cy = o.v * e.rows, r = o.r * e.rows, G = 3.2, tint = mix([226, 232, 244], [222, 104, 74], red);
    cells(e, cx - r * G * e.asp, cy - r * G, cx + r * G * e.asp, cy + r * G, (x, y, i) => {
      const p = (x - cx) / e.asp / r, q = (y - cy) / r, d = hypot(p, q);
      if (d < 1) { const c = mix(seas(p, q) ? [196, 198, 204] : [247, 243, 226], seas(p, q) ? [150, 52, 44] : [206, 82, 58], red), k = hypot(p + 2.5 * (1 - bite) - 0.1, q + 0.5 * (1 - bite)) < 1.38 && bite > 0; put(i, a, ...(k && red < 0.5 ? mix(c, [54, 34, 48], 0.78) : c)); }
      else if (d < G) put(i, a * glow * 0.42 * steps(1 - (d - 1) / (G - 1), 5), ...tint);
    });
  }
  // The sun with the moon going across it: cover 0 to 1 and out the other side to 2
  function dark(put, e, o, a, cover, turn) {
    const cx = e.X(o.u) * e.cols, cy = o.v * e.rows, r = o.r * e.rows, off = (cover - 1) * 2.15, full = cl(1 - abs(cover - 1) * 9), G = 1.6 + full * 3.2;
    cells(e, cx - r * G * e.asp, cy - r * G, cx + r * G * e.asp, cy + r * G, (x, y, i) => {
      const p = (x - cx) / e.asp / r, q = (y - cy) / r, d = hypot(p, q), z = hypot(p - off, q + off * 0.3);
      if (z < 1.03 && (d < 1.05 || full > 0.4)) { put(i, a, 14, 18, 40); return; }
      if (d < 1) { put(i, a, 255, 244, 196); return; }
      // (round it when it's all covered: a bright ring, and streamers off it, longest at the sides)
      const g = atan2(q, p), ray = 1.18 + full * (0.55 + 1.5 * vn(g * 3.4 + 9, turn) ** 2 + 0.5 * abs(cos(g)));
      if (d < 1.12 + 0.05 * full) put(i, a, 255, 255, 250);
      else if (d < ray) put(i, a * steps(1 - (d - 1.1) / (ray - 1.1), 5) * 0.86, ...mix([255, 236, 190], [186, 208, 255], cl((d - 1) / 2.4)));
      else if (d < G) put(i, a * 0.24 * steps(1 - (d - 1) / (G - 1), 4), 255, 232, 180);
    });
    // (the last of the light, all at one point)
    const bead = hump(cover, 0.9, 0.985) + hump(cover, 1.015, 1.1); if (bead > 0.05) { const s = cover < 1 ? 1 : -1, bx = cx - s * r * 0.96 * e.asp, by = cy + s * r * 0.28, R = r * 0.9 * bead; cells(e, bx - R * 2.6 * e.asp, by - R * 2.6, bx + R * 2.6 * e.asp, by + R * 2.6, (x, y, i) => { const p = abs(x - bx) / e.asp / R, q = abs(y - by) / R, k = hypot(p, q) < 0.42 ? 1 : p * q < 0.05 && p + q < 2.4 ? 0.9 : 0; if (k) put(i, k, 255, 255, 255); }); }
  }
  // Broad beams down out of a gap in the cloud
  function beams(put, e, a, turn) {
    const warm = sky.air.hour === "evening" ? [255, 206, 150] : sky.air.hour === "night" ? [196, 214, 250] : [255, 246, 204];
    for (const [u, lean, wd, k, ph] of [[0.36, 0.1, 0.034, 0.5, 0], [0.5, 0.02, 0.055, 0.66, 2], [0.66, -0.07, 0.04, 0.56, 4], [0.8, -0.16, 0.026, 0.42, 5]]) {
      const on = a * k * (0.72 + 0.28 * sin(turn * 0.045 + ph)), m0 = u + 0.02 * sin(turn * 0.012 + ph);
      for (let y = 0; y < e.rows * 0.86; y++) { const v = y / e.rows, m = m0 - lean * v, w = wd * (0.5 + v * 1.3); for (let x = max(0, floor(e.X(m - w) * e.cols)); x < min(e.cols, e.X(m + w) * e.cols); x++) put(y * e.cols + x, on * steps(1 - abs((e.U(x) - m) / w), 4) * (1 - v * 0.72), ...warm); }
    }
  }

  /* ---------- One by one ---------- */
  // long: in ticks. line: what the box says. open: how much of the cloud goes; dim: how much of the light. go(p, dt)
  // moves it along, light(put, e, p) paints it behind everything, back(p) and front(p) paint it with the Pokémon
  const bright = () => !["night"].includes(sky.air.hour);
  const E = {
    /* both */
    migration: () => {
      const names = night ? ["Corviknight", "Honchkrow", "Noivern"] : ["Starly", "Taillow", "Pidove", "Togekiss"], free = names.filter((n) => !flock.all.some((m) => m.name === n) && flock.pair?.name !== n), name = free[floor(random() * free.length)] || names[0];
      const def = FLYERS[name], n = A.W < 700 ? 9 : 13, small = def.w * 0.1, H = A.H, W = A.W, tall = H * ({ Starly: 0.075, Taillow: 0.075, Pidove: 0.075, Togekiss: 0.1 }[name] || 0.105);
      const birds = Array.from({ length: n }, (_, i) => { const r = ceil(i / 2), s = i % 2 ? 1 : -1; return { r, s, ph: random() * 6, x: 0, y: 0, ox: 0, oy: 0, vx: 0, vy: 0, rot: 0, k: 1 }; }); void small;
      let p0 = 0; const head = (p) => [W * (-0.12 + 1.42 * p), H * (0.66 - 0.5 * ease(p) + 0.03 * sin(p * 9))], big = (p) => 0.3 + 0.95 * ease(p);
      return {
        long: 210, line: `A flock of ${name.toUpperCase()} is on its way ${night ? "south" : "over"}!`, cry: name.toLowerCase(),
        go(p, dt) {
          p0 = p;
          for (const b of birds) {
            // (each is as big as where it is along the way, so the far end of the V is still small)
            const q = p - b.r * 0.026, [x, y] = head(q), k = big(q), gap = tall * k; b.k = k; b.ph += dt * (0.5 + 0.04 * (b.r % 3));
            b.vx += (-b.ox * 0.02 - b.vx * 0.1) * dt; b.vy += (-b.oy * 0.02 - b.vy * 0.1) * dt; b.ox += b.vx * dt; b.oy += b.vy * dt;
            b.x = x + b.ox; b.y = y + b.s * b.r * gap * 0.5 + gap * 0.06 * sin(t * 0.12 + b.ph) + b.oy; b.rot = -0.14 + max(-0.6, min(0.6, b.vy * 0.03));
          }
        },
        back() { for (const b of birds.slice().sort((a, c) => a.k - c.k)) { const h = tall * b.k, k = h / def.h, w = def.w * k; if (b.x < -w || b.x > W + w) continue; A.actor(def, b.x - w / 2, b.y - h / 2, k, { t: t + b.ph * 9, ph: b.ph, amp: 0.9, flap: sin(b.ph) * 0.9, beat: sin(b.ph * 1.6), fly: 1, phase: t * 0.16, fold: 0, mood: "idle", visible: 1 }, { flip: true, rot: b.rot, mid: 1 }); } },
        // (a click in among them and they burst apart, then find their places again)
        poke(x, y) { const near = birds.filter((b) => hypot(b.x - x, b.y - y) < H * 0.2); if (!near.length) return false; sfx("cry", name.toLowerCase()); say(`${name.toUpperCase()} scattered!`); for (const b of birds) { const dx = b.x - x, dy = b.y - y, d = hypot(dx, dy) || 1, f = H * 0.05 * max(0, 1 - d / (H * 0.55)); b.vx += dx / d * f; b.vy += dy / d * f; if (f > H * 0.02) fx.spray(2, (i, q, r) => ({ x: b.x, y: b.y, vx: (r - 0.5) * 3, vy: 0.4 + r, sway: r * 6, drag: 0.95, prop: "feather", wide: tall * b.k * 0.3, c: night ? "#8b93b8" : "#ffffff", life: 22 })); } return true; },
        get p() { return p0; }, birds,
      };
    },
    eclipse: () => {
      const o = sky.orb, sun = !o.moon; let told = 0;
      return {
        long: 200, at: [o.u, o.v, 0.3], line: sun ? "The sky is going dark..." : "The moon is turning red!", open: 1, dim: (p) => (sun ? 0.8 * ease(seg(p, 0.14, 0.44)) * (1 - ease(seg(p, 0.6, 0.88))) : 0.34 * stay(p, 0.3, 0.8)), shade: sun ? "12 16 46" : "30 8 20",
        go(p) {
          if (sun && !told && p > 0.44) { told = 1; stir(); sfx("sonar"); say("The sun went out!"); } if (sun && told === 1 && p > 0.62) { told = 2; sfx("shiny"); say("And there it is again."); }
          if (!sun && !told && p > 0.45) { told = 1; stir(); sfx("sonar"); }
        },
        light(put, e, p) {
          if (sun) { const c = p < 0.44 ? seg(p, 0.1, 0.44) : p < 0.6 ? 1 : 1 + seg(p, 0.6, 0.94); dark(put, e, o, o.out ? 1 : stay(p, 0.1, 0.92), c, e.n * 0.03); }
          else moon(put, e, o, o.out ? 1 : stay(p, 0.12, 0.9), seg(p, 0.12, 0.42) * (1 - seg(p, 0.66, 0.9)), ease(seg(p, 0.4, 0.5)) * (1 - ease(seg(p, 0.62, 0.72))));
        },
      };
    },
    /* the day sky */
    fireball: () => {
      const from = [A.W * (0.98 + random() * 0.05), A.H * 0.02], to = [A.W * (0.3 + random() * 0.08), A.H * 0.5]; let was = null, broke = 0;
      return {
        long: 90, line: "A fireball! In broad daylight!",
        go(p) {
          const k = seg(p, 0.02, 0.3), s = A.H * (0.012 + 0.016 * k); if (k <= 0) return;
          if (k < 1) {
            const x = from[0] + (to[0] - from[0]) * k, y = from[1] + (to[1] - from[1]) * (k * 0.75 + k * k * 0.25), [a, b] = was || [x, y];
            for (let i = 0; i < 9; i++) { const q = i / 9, X = a + (x - a) * q, Y = b + (y - b) * q; sky.bead(X + (random() - 0.5) * s * 1.6, Y + (random() - 0.5) * s * 1.6, s * (0.7 + random() * 0.7), random() < 0.5 ? [246, 240, 232] : [214, 208, 212], 0.8, 0.985); sky.bead(X, Y, s * 0.9, [255, 206, 120], 0.95, 0.82); }
            sky.bead(x, y, s * 2, [255, 240, 190], 1, 0.6); sky.bead(x, y, s * 1.2, [255, 255, 255], 1, 0.6); was = [x, y];
            if (random() < 0.6) fx.add({ x, y, vx: 1 + random() * 2, vy: random() - 0.8, g: 0.06, ch: "*", c: random() < 0.5 ? "#ffd27a" : "#ff9d52", size: 12, life: 12 });
          } else if (!broke) {
            broke = 1; sfx("evolved"); stir(); bang(...was, 20, 18); for (let i = 0; i < 6; i++) sky.bead(was[0] + (random() - 0.5) * s * 5, was[1] + (random() - 0.5) * s * 4, s * 2.2, [255, 246, 214], 1, 0.86);
            was = Array.from({ length: 5 }, (_, i) => [...was, -A.H * (0.012 + 0.005 * i), A.H * (0.004 + 0.0034 * i)]);
          } else if (p < 0.62) for (const f of was) { f[0] += f[2] * 0.6; f[1] += f[3] * 0.6; f[3] += A.H * 0.0002; const q = 1 - seg(p, 0.3, 0.62); if (q > 0.05) { sky.bead(f[0], f[1], s * 0.6 * q, [255, 232, 170], q, 0.8); sky.bead(f[0], f[1], s * 0.6 * q, [226, 220, 222], 0.6 * q, 0.97); } }
        },
      };
    },
    rainbow: () => {
      let sent = 0; const o = { u: 0.53, v: 0.98, r: 0.72, wide: 0.105 };
      const on = (g) => [sky.X(o.u) + cos(g) * (o.r + o.wide / 2) * A.H, o.v * A.H - sin(g) * (o.r + o.wide / 2) * A.H];
      return {
        long: 230, line: "A rainbow is growing over the clouds!", open: 0.85,
        go(p) {
          if (!sent && p > 0.3) { sent = 1; sfx("shiny"); const who = everyone().filter((m) => m.kind === "fly" && !m.perch && !m.act); who.forEach((m, i) => { const q = on(PI * (0.42 - i * 0.12)); m.to = [min(A.W * 0.9, q[0]), max(q[1], 90 + m.h)]; m.rest = 0; }); }
          // (whoever goes through it comes out sparkling)
          if (p > 0.3 && p < 0.86) for (const m of everyone().concat(flock.pair || [])) { const d = hypot(m.x - sky.X(o.u), m.y - o.v * A.H) / A.H - o.r; if (d > 0 && d < o.wide && hypot(m.vx, m.vy) > m.w * 0.01 && random() < 0.6) { const c = BOW[floor(random() * 6)]; fx.add({ x: m.x + (random() - 0.5) * m.w * 0.8, y: m.y + (random() - 0.5) * m.h * 0.8, vy: 0.4, ch: random() < 0.5 ? "+" : "*", c: "#" + c.map((v) => v.toString(16).padStart(2, "0")).join(""), size: 13, life: 14 }); } }
        },
        light(put, e, p) { arch(put, e, { ...o, to: ease(seg(p, 0.03, 0.3)), a: sky.dark ? 0.72 : 0.94 * (1 - ease(seg(p, 0.86, 1))) , second: 0.3 }); },
      };
    },
    shape: () => {
      const name = random() < 0.6 ? "WOOPER" : "WAILMER", c = puffed(name), secs = 32, y = A.H * 0.15; sky.pass(c, y, secs);
      return { long: secs * 12, line: `That cloud looks just like ${name}!`, open: sky.air.cover > 0.8 ? 0.7 : sky.air.cover > 0.2 ? 0.45 : 0 };
    },
    shafts: () => ({ long: 200, line: "The sun came through a gap in the clouds.", open: 0.7, light: (put, e, p) => beams(put, e, stay(p, 0.16, 0.8), e.n), go(p) { if (random() < 0.3 && p > 0.15 && p < 0.8) fx.add({ x: A.W * (0.25 + random() * 0.6), y: A.H * (0.25 + random() * 0.4), vy: 0.25, sway: random() * 6, ch: random() < 0.4 ? "+" : ".", c: "#fff3b0", size: 11, life: 26 }); } }),
    halo: () => {
      const o = sky.orb, R = 3.5; let told = 0;
      return {
        long: 210, at: [o.u, o.v + 0.05, 0.32], line: "Ice in the air: there are three suns!", open: 0.92, go(p) { if (!told && p > 0.2) { told = 1; sfx("shiny"); } if (random() < 0.4) fx.add({ x: A.W * random(), y: A.H * random() * 0.6, vy: 0.5, vx: 0.3, sway: random() * 6, ch: "+", c: "#ffffff", size: 10 + random() * 5, life: 16 }); },
        light(put, e, p) {
          const a = stay(p, 0.18, 0.84), cx = e.X(o.u) * e.cols, r = o.r * e.rows, cy = (o.v + 0.05) * e.rows, spin = e.n * 0.05;
          cells(e, cx - r * (R + 3) * e.asp, cy - r * (R + 1.6), cx + r * (R + 3) * e.asp, cy + r * (R + 0.6), (x, y, i) => {
            const p = (x - cx) / e.asp / r, q = (y - cy) / r, d = hypot(p, q), ring = (d - R) / 0.5;
            if (d < 0.8) return put(i, a, 255, 252, 232);
            if (d < 1.7) return put(i, a * steps(1 - (d - 0.8) / 0.9, 4) * 0.7, 255, 246, 214);
            // (the two beside it, red toward the sun, each with a tail of light going away)
            const s = abs(p) - R - 0.24, w = hypot(s, q * 0.8); if (w < 0.24) return put(i, a, 255, 255, 246); if (w < 0.8) return put(i, a * (w < 0.5 ? 0.86 : 0.42), ...(s < -0.2 ? [255, 206, 170] : s < 0.2 ? [255, 246, 206] : [222, 240, 255])); if (s > 0 && abs(q) < 0.12 && s < 2.4) return put(i, a * 0.6 * steps(1 - s / 2.4, 4), 255, 255, 255);
            if (ring > 0 && ring < 1) return put(i, a * (0.5 + 0.12 * sin(atan2(q, p) * 14 + spin)), ...(ring < 0.34 ? [255, 190, 160] : ring < 0.67 ? [255, 250, 226] : [200, 226, 255]));
            if (abs(q) < 0.07) return put(i, a * 0.36, 255, 255, 255);
            // (and an upturned smile on top of the ring)
            const top = hypot(p, q + R + 1.62) ; if (top > 1.2 && top < 1.5 && q > -R - 1.2) put(i, a * 0.7, 255, 252, 236);
          });
        },
      };
    },
    glory: () => {
      const P = flock.pair, def = P?.def || WOOPER, M = mask(def, 84);
      return {
        long: 210, line: P ? `${P.name.toUpperCase()}'s shadow is huge on the fog!` : "There's a giant shadow on the fog!", open: 0.45,
        light(put, e, p) {
          const a = stay(p, 0.18, 0.82), Q = flock.pair, cx = (Q ? 0.55 * Q.x / e.cw + 0.14 * e.cols : e.cols * 0.5), cy = (Q ? Q.y / (e.ch / 2) * 0.7 : e.rows * 0.35) + e.rows * 0.08, tall = e.rows * 0.4, k = M.h / tall, wide = M.w / k * e.asp, flip = Q && Q.s > 0;
          cells(e, cx - tall * 1.25 * e.asp, cy - tall * 1.25, cx + tall * 1.25 * e.asp, cy + tall * 1.25, (x, y, i) => {
            const mx = floor((x - cx + wide / 2) / e.asp * k), my = floor((y - cy + tall / 2) * k), d = hypot((x - cx) / e.asp, y - cy) / tall;
            if (my >= 0 && my < M.h && mx >= 0 && mx < M.w && M.on[my * M.w + (flip ? M.w - 1 - mx : mx)]) return put(i, a * 0.62, ...(sky.dark ? [18, 24, 46] : [84, 104, 134]));
            const ring = (d - 0.7) / 0.17; if (ring > 0 && ring < 1) put(i, a * 0.62, ...BOW[5 - min(5, floor(ring * 6))]); else if (ring <= 0) put(i, a * 0.2 * steps(1 - d, 3), 255, 255, 255); else if (ring > 1.7 && ring < 2.5) put(i, a * 0.26, ...BOW[5 - min(5, floor((ring - 1.7) / 0.8 * 6))]);
          });
        },
      };
    },
    // (a storm gets into the clouds everyone's standing on)
    chain: () => {
      let n = 0, bolts = [];
      const spots = () => sky.islands.map((I) => [I.x + I.w / 2, I.y + I.h * 0.32 + I.dy]).sort((a, b) => a[0] - b[0]);
      return {
        long: 130, line: "Lightning is jumping from cloud to cloud!", dim: (p) => 0.34 * stay(p, 0.1, 0.8), shade: "14 18 40",
        go(p, dt) {
          const S = spots(), at = [0.16, 0.3, 0.44, 0.58, 0.72]; for (const b of bolts) b.n += dt; bolts = bolts.filter((b) => b.n < 6);
          if (n < 5 && p > at[n]) { const i = n % max(1, S.length - 1), [a, b] = n % 2 ? [S[i + 1], S[i]] : [S[i], S[i + 1]]; if (a && b) bolts.push({ a, b, n: 0, k: random() * 99 }); n++; sfx("thunder"); if (n === 1 || n === 4) sky.strike(); if (n === 1) stir(); for (const I of sky.islands) I.push(2.4); if (b) bang(...b, 17, 9, ["#ffffff", "#bfe0ff", "#ffe88a"]); }
        },
        front() {
          for (const { a, b, n, k } of bolts) { const seed = floor(n / 1.5) + k, L = hypot(b[0] - a[0], b[1] - a[1]), jag = (q) => [a[0] + (b[0] - a[0]) * q + (vn(q * 11, seed) - 0.5) * L * 0.1 * sin(q * PI), a[1] + (b[1] - a[1]) * q - sin(q * PI) * A.H * 0.16 + (vn(q * 13, seed + 7) - 0.5) * L * 0.26 * sin(q * PI)], fade = 1 - seg(n, 3, 6); fx.jet(jag, 0, 1, () => 13 * fade, "#5f9dff", { a: 0.8 * fade }); fx.jet(jag, 0, 1, () => 5 * fade + 1, "#ffffff", { a: fade }); for (const o of [0.34, 0.62]) { const [x, y] = jag(o); fx.jet((q) => [x + q * L * 0.11 * (o > 0.5 ? 1 : -1) + (vn(q * 6, seed + o) - 0.5) * 22, y + q * A.H * 0.11], 0, 1, (q) => (1 - q) * 6 * fade + 1, "#a9ccff", { a: 0.9 * fade }); } }
        },
      };
    },
    gust: () => blow("The wind is getting up! Hold on!"),
    /* the stars */
    meteors: () => {
      const M = !flock.all.some((m) => m.name === "Minior") && flock.pair?.name !== "Minior" && FLYERS.Minior, way = sky.slim ? 1 : random() < 0.5 ? 1 : -1, S = { x: 0, y: 0, rot: 0, open: 0, on: false }; let said = 0;
      return {
        long: 190, line: "The stars are falling!", open: 0.8, dim: () => 0,
        go(p, dt) {
          const thick = hump(p, -0.05, 0.95); if (random() < 0.42 * dt * thick) { sky.shoot(A.W * (way > 0 ? 0.05 + random() * 1.05 : -0.05 + random() * 1.05), A.H * (random() * 0.62 - 0.02), way, 0.6 + random() * random() * 1.7); if (random() < 0.12) sfx("glide"); }
          if (!M || p < 0.24) return;
          // (one of them slows down, opens up, has a look round, and goes on up again)
          const a = seg(p, 0.24, 0.46), b = seg(p, 0.5, 0.74), c = ease(seg(p, 0.78, 1)), h = A.H * 0.13, X = A.W * (way > 0 ? 0.62 : 0.4), Y = A.H * 0.42, k = 1 - (1 - a) ** 3;
          S.on = true; S.h = h; S.x = X - way * (1 - k) * A.H * 0.95 + way * c * A.W * 0.34; S.y = Y - (1 - k) * A.H * 0.62 + sin(t * 0.13) * h * 0.06 - c * A.H * 0.7; S.rot = way * (1 - k) * 5 + 0.14 * sin(t * 0.1); S.open = hump(b) > 0.2 ? min(1, hump(b) * 1.5) : 0;
          if (a < 0.86) for (let i = 0; i < 4; i++) sky.streak(S.x - way * h * 0.2 * i * 0.5, S.y - h * 0.15 * i * 0.5, h * 0.16, i % 2 ? [255, 214, 140] : [255, 255, 255]); if (c > 0.02) sky.streak(S.x, S.y + h * 0.2, h * 0.1, [190, 214, 255]);
          if (!said && b > 0.12) { said = 1; sfx("cry", "minior"); say("A MINIOR came down with them!"); bang(S.x, S.y, 17, 16, ["#ffffff", "#ff9db8", "#ffe88a", "#9fd0ff"]); stir("*"); }
        },
        front() { if (S.on) { const k = S.h / M.h; A.actor(M, S.x - M.w * k / 2, S.y - S.h / 2, k, { t, ph: t * 0.4, amp: 0.5, open: S.open, phase: t * 0.16, visible: 1, mood: "idle" }, { rot: S.rot, mid: 1, glow: 0.2 }); } },
      };
    },
    aurora: () => { sky.veil(210, 1); sfx("sonar"); return { long: 250, line: "The northern lights!", open: 0.85, off() { sky.veil(0); }, go(p) { if (random() < 0.12) sky.bead(A.W * random(), A.H * random() * 0.3, 2, [220, 255, 240], 0.9, 0.9); void p; } }; },
    comet: () => {
      const at = (p) => [1.02 - 0.72 * p, 0.05 + 0.34 * p + 0.05 * p * p]; let told = 0;
      return {
        long: 250, line: "A comet is coming past!", open: 0.8, dim: () => 0, go(p) { if (!told && p > 0.35) { told = 1; sfx("sonar"); } },
        light(put, e, p) {
          const a = stay(p, 0.08, 0.88), [u, v] = at(p), cx = u * e.cols, cy = v * e.rows, R = e.rows * 0.013;
          // (a wide pale tail that bends, and a thin blue one that doesn't)
          for (const [q0, bend, long, wd, c, k] of [[-0.62, -0.5, 0.66, 0.085, [255, 238, 206], 0.62], [-0.42, 0, 0.8, 0.02, [130, 186, 255], 0.8]]) for (let s = 0; s < 1; s += 0.6 / (long * e.rows)) {
            const q = q0 + bend * s, x = cx + cos(q) * long * s * e.rows * e.asp, y = cy + sin(q) * long * s * e.rows, w = R * 0.9 + wd * s * e.rows, nx = -sin(q), ny = cos(q);
            for (let o = -w; o <= w; o += 0.55) { const X = floor(x + nx * o * e.asp), Y = floor(y + ny * o); if (X < 0 || Y < 0 || X >= e.cols || Y >= e.rows) continue; const g = 1 - abs(o) / w, thin = vn(o / w * 5 + 9, s * 9 - e.n * 0.05); put(Y * e.cols + X, a * k * steps((1 - s) * (0.35 + 0.65 * g) * (0.62 + 0.6 * thin), 6), ...c); }
          }
          cells(e, cx - R * 5 * e.asp, cy - R * 5, cx + R * 5 * e.asp, cy + R * 5, (x, y, i) => { const d = hypot((x - cx) / e.asp, y - cy) / R; if (d < 1.5) put(i, a, 255, 255, 255); else if (d < 5) put(i, a * 0.8 * steps(1 - (d - 1.5) / 3.5, 4), 196, 232, 255); });
        },
      };
    },
    constellation: () => {
      // WOOPER, joined up: the head, the gills either side, the body, the feet and the tail
      const at = [[-0.3, -0.42], [0, -0.52], [0.3, -0.42], [0.42, -0.12], [0.24, 0.12], [-0.24, 0.12], [-0.42, -0.12], [-0.72, -0.4], [-0.86, -0.12], [-0.72, 0.1], [0.72, -0.4], [0.86, -0.12], [0.72, 0.1], [-0.2, 0.5], [0.2, 0.5], [0.62, 0.44], [0.8, 0.2], [-0.16, -0.14], [0.16, -0.14]];
      const to = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0], [6, 7], [6, 8], [6, 9], [3, 10], [3, 11], [3, 12], [5, 13], [13, 14], [14, 4], [14, 15], [15, 16]]; let n = 0, done = 0;
      return {
        long: 230, at: [sky.slim ? 0.5 : 0.8, sky.slim ? 0.34 : 0.3, 0.32], line: "Some of the stars are joining up...", open: 0.8, dim: () => 0,
        go(p) { const k = floor(seg(p, 0.06, 0.44) * 9); if (k > n) { n = k; sfx("select"); } if (!done && p > 0.47) { done = 1; sfx("evolved"); say("It's WOOPER, up in the stars!"); stir("*"); } },
        light(put, e, p) {
          const u = e.f < 0.7 ? 0.5 : 0.8, v = e.f < 0.7 ? 0.34 : 0.3, R = e.rows * (e.f < 0.7 ? 0.13 : 0.19), a = 1 - ease(seg(p, 0.86, 1)), X = (q) => e.X(u) * e.cols + q[0] * R * e.asp, Y = (q) => v * e.rows + q[1] * R, glow = hump(p, 0.44, 0.6);
          to.forEach(([i, j], k) => { const go = seg(p, 0.1 + k * 0.019, 0.15 + k * 0.019); if (!go) return; const [x0, y0, x1, y1] = [X(at[i]), Y(at[i]), X(at[j]), Y(at[j])], L = max(abs(x1 - x0), abs(y1 - y0)); for (let s = 0; s <= L * go; s++) { const x = round(x0 + (x1 - x0) * s / L), y = round(y0 + (y1 - y0) * s / L); if (x >= 0 && y >= 0 && x < e.cols && y < e.rows) put(y * e.cols + x, a * (0.62 + 0.3 * glow), 150, 196, 255); } });
          at.forEach((q, k) => { const on = seg(p, 0.03 + k * 0.019, 0.06 + k * 0.019); if (!on) return; const x = round(X(q)), y = round(Y(q)), big = k > 16 ? 2 : 1, tw = 0.8 + 0.2 * sin(e.n * 0.3 + k * 2); for (let j = -3 * big; j <= 3 * big; j++) for (let i = -3 * big; i <= 3 * big; i++) { const d = abs(i / e.asp) + abs(j), k2 = d < 1.3 * big ? 1 : (i === 0 || j === 0) && d < 3 * big ? 0.7 * tw : d < 2.2 * big ? 0.3 : 0, xx = x + i, yy = y + j; if (k2 && xx >= 0 && yy >= 0 && xx < e.cols && yy < e.rows) put(yy * e.cols + xx, a * k2 * on, 255, 252, 230); } });
        },
      };
    },
    corona: () => {
      const o = { ...sky.orb, r: 0.056, v: 0.28 };
      return {
        long: 220, at: [o.u, o.v, 0.32], line: "There's a ring of colours round the moon.", open: 0.8,
        light(put, e, p) {
          const a = stay(p, 0.16, 0.84), cx = e.X(o.u) * e.cols, cy = o.v * e.rows, r = o.r * e.rows, C = [[255, 248, 226], [255, 238, 196], [240, 196, 138], [190, 128, 108], [118, 128, 176], [122, 172, 160], [176, 160, 116], [150, 104, 104]], G = 4.3 + 0.2 * sin(e.n * 0.05);
          cells(e, cx - r * G * e.asp, cy - r * G, cx + r * G * e.asp, cy + r * G, (x, y, i) => { const p = (x - cx) / e.asp / r, q = (y - cy) / r, d = hypot(p, q) * (0.94 + 0.12 * vn(p * 0.7 + e.n * 0.01, q * 0.7)); if (hypot(p, q) >= 1 && d < G) { const k = max(0, (d - 1) / (G - 1)); put(i, a * (0.62 - 0.46 * k), ...C[min(7, floor(k * 8))]); } });
          moon(put, e, o, a, 0, 0, 0);
        },
      };
    },
    moonbow: () => ({ long: 220, line: "The moon made a rainbow in the rain!", open: 0.75, light(put, e, p) { const a = stay(p, 0.24, 0.84); arch(put, e, { u: 0.44, v: 0.96, r: 0.66, wide: 0.085, to: ease(seg(p, 0.03, 0.3)), a: 0.6 * a, colours: BOW.map((c) => mix(c, [226, 234, 250], 0.5)) }); moon(put, e, { ...sky.orb, u: e.f < 0.7 ? 0.8 : 0.9, v: 0.17, r: 0.045 }, a); }, go(p) { if (p > 0.3 && p < 0.32) sfx("shiny"); } }),
    // (ice hanging in still air, standing the lights below it up on end)
    pillars: () => {
      const C = [[255, 206, 140], [150, 220, 255], [255, 156, 186], [170, 246, 206], [206, 176, 255], [255, 240, 180]], L = Array.from({ length: 13 }, (_, i) => ({ u: (i + 0.5) / 13 + (random() - 0.5) * 0.04, w: 0.0045 + random() * 0.006, tall: 0.28 + random() * 0.36, c: C[i % 6], ph: random() * 6 }));
      return {
        long: 230, line: "Pillars of light are standing on the mountains!", open: 0.85, go(p) { if (p > 0.1 && p < 0.12) sfx("sonar"); if (random() < 0.3) fx.add({ x: A.W * random(), y: A.H * (0.1 + random() * 0.5), vy: 0.35, sway: random() * 6, ch: "+", c: "#e8f4ff", size: 9 + random() * 5, life: 18 }); },
        light(put, e, p) { const a = stay(p, 0.2, 0.84); for (const l of L) { const up = l.tall * ease(seg(p, 0.02, 0.28)) * (0.9 + 0.1 * sin(e.n * 0.06 + l.ph)), foot = min(e.rows, sky.crest(e.X(l.u) * A.W) / (e.ch / 2) + 4), on = a * (0.82 + 0.18 * sin(e.n * 0.11 + l.ph * 2)); cells(e, (e.X(l.u) - l.w) * e.cols, foot - up * e.rows, (e.X(l.u) + l.w) * e.cols + 1, foot, (x, y, i) => { const h = (foot - y) / (up * e.rows), s = abs(x / e.cols - e.X(l.u)) / l.w; if (s > 1.25 - h * 1.2) return; put(i, on * steps((1 - h) * (1.1 - s * 0.55), 6) * 0.95, ...mix([255, 255, 255], l.c, 0.35 + 0.65 * cl(h * 1.4 + s * 0.6))); }); } },
      };
    },
    // Fog that's filled the valley behind comes over the lowest part of the ridge, and pours
    spill: () => {
      const [cw, ch] = sky.cell, h = A.H, pal = sky.pal.map((c) => mix(c, sky.dark ? [150, 164, 200] : [255, 255, 255], 0.34)), a = sky.slim ? 0.86 : 0.47, b = sky.slim ? 0.3 : 0.17, heaps = [0, 1, 2].map((i) => { const S = sheet(ceil(h * 0.4 / cw), 2 * ceil(h * 0.17 / ch), cw, ch); cloud(S, S.cols / 2, S.rows * 0.66, S.cols * 0.36, S.rows * 0.5, 31 + i * 7, pal, sky.ink, 0.9); return S.paint(); }), out = [];
      let n = 0;
      return {
        long: 230, line: "The fog is pouring over the ridge!", open: 0.25, off() { for (const d of out) d.remove(); },
        go(p) {
          if (p < 0.76 && p * 26 > n) {
            // (up from behind, over, and down along the slope, spreading as it goes)
            const c = document.createElement("canvas"), from = heaps[n % 3], w = parseFloat(from.style.width), tall = parseFloat(from.style.height), k = (n * 0.382) % 1, x = A.W * (b + (a - b) * k), y = sky.crest(x), run = A.H * (0.24 + 0.14 * hs(n, 4)), way = sky.crest(x + 30) > sky.crest(x - 30) ? 1 : -1, at = (dx, dy, s) => `translate3d(${(x + dx - w / 2).toFixed(1)}px,${(y + dy - tall / 2).toFixed(1)}px,0) scale(${s})`; if (!n) sfx("glide"); n++;
            c.width = from.width; c.height = from.height; c.style.cssText = `width:${w}px;height:${tall}px`; c.getContext("2d").drawImage(from, 0, 0); sky.lay(c, { transform: [at(-way * run * 0.1, 0, 0.5), at(0, -h * 0.012, 0.75), at(way * run * 0.42, run * 0.4, 1), at(way * run * 0.8, run, 1.15)], opacity: [0, 0.92, 0.85, 0] }, 7.4, () => c.remove()); out.push(c);
          }
        },
      };
    },
    // High over a storm, for a moment at a time: red, and gone
    sprites: () => {
      const at = [0.1, 0.26, 0.4, 0.55, 0.7]; let n = 0, list = [];
      return {
        long: 140, line: "Red lights, high over the storm!", open: 0.85, go(p, dt) { for (const s of list) s.n += dt; list = list.filter((s) => s.n < 13); if (n < 5 && p > at[n]) { n++; const u = 0.24 + random() * 0.6; for (let i = 0; i < 3; i++) list.push({ u: u + (i - 1) * 0.055 + random() * 0.02, v: 0.12 + random() * 0.08, k: 0.7 + random() * 0.5, n: -i * 0.8, s: random() * 99 }); sky.strike(); if (n === 1) stir(); } },
        light(put, e) {
          for (const s of list) { if (s.n < 0) continue; const a = s.n < 1 ? 1 : 1 - seg(s.n, 1, 13), R = e.rows * 0.075 * s.k, cx = e.X(s.u) * e.cols, cy = (s.v + 0.1) * e.rows; cells(e, cx - R * 1.3 * e.asp, cy - R * 1.6, cx + R * 1.3 * e.asp, cy + R * 4.4, (x, y, i) => {
            const p = (x - cx) / e.asp / R, q = (y - cy) / R; if (q < 0) { const d = hypot(p, q * 1.1); if (d < 1) put(i, a * (0.5 + 0.5 * steps(1 - d, 4)), ...mix([255, 214, 214], [240, 62, 92], cl(d * 1.6))); else if (d < 1.3) put(i, a * 0.25, 240, 60, 100); return; }
            // (and what hangs down from it, thinning out)
            const f = abs(((p * 3.2 + 9 + 0.5 * (vn(q * 2.4, s.s + round(p * 3.2)) - 0.5)) % 1) - 0.5) * 2, len = 4.2 * (1 - abs(p) * 0.6) * (0.6 + 0.5 * hs(round(p * 3.2), floor(s.s))); if (abs(p) < 0.95 && q < len && f < 0.42) put(i, a * steps(1 - q / len, 5), ...mix([255, 120, 140], [150, 70, 220], cl(q / len))); }); }
        },
      };
    },
    spindrift: () => blow("The wind is taking the snow off the peaks!"),
  };
  // The wind gets up: clouds race, whoever's flying is blown along, and things go by. Off the summits, it's snow
  function blow(line) {
    const d = sky.air.push < 0 ? -1 : 1, peaks = night ? [0.52, 0.2, 0.8] : [];
    return {
      long: 120, line, off() { sky.haste(1); },
      go(p, dt) {
        const k = stay(p, 0.15, 0.75); sky.haste(1 + 7 * round(k * 4) / 4); if (p < 0.012) { sfx("northwind"); stir(); }
        for (const m of everyone()) if (m.kind !== "sit" && !m.act && !m.perch) { m.vx += d * k * 0.22 * dt; m.rot += d * 0.012 * k * dt; } else if (m.kind === "sit" && random() < 0.06 * k) m.vsq -= 0.06;
        for (let i = 0; i < 2; i++) if (random() < k) { const y = A.H * (0.08 + random() * 0.72), x = d > 0 ? -10 : A.W + 10; fx.add({ x, y, raw: 1, vx: d * A.W * (0.022 + random() * 0.018), vy: (random() - 0.5) * 2, sway: random() * 6, ...bits(random()), life: 46, vr: 0.3 }); }
        for (const u of peaks) if (random() < k * 0.9) { const x = sky.X(u) * 1, y = sky.crest(x); fx.add({ x: x + (random() - 0.5) * A.W * 0.03, y: y + (random() - 0.3) * A.H * 0.02, vx: d * (5 + random() * 6), vy: -0.5 - random() * 0.9, drag: 0.985, ch: "*.-+"[floor(random() * 4)], c: random() < 0.6 ? "#ffffff" : "#c3d4ee", size: 8 + random() * 8, life: 22 + random() * 12 }); }
      },
      front() { const k = stay((on?.n || 0) / 120, 0.15, 0.75); for (const u of peaks) for (let i = 0; i < 3; i++) { const x = sky.X(u), y = sky.crest(x), L = A.W * (0.13 + 0.05 * i) * k; fx.jet((s) => [x + d * L * s, y + A.H * (0.004 - 0.05 * s * (0.4 + i * 0.5)) + sin(s * 7 - t * 0.5 + i * 2) * A.H * 0.012 * s], 0, 1, (s) => A.H * (0.006 + 0.022 * sin(min(1, s * 1.5) * PI * 0.5)) * (1 - s) + 1, i ? "#c9d8f0" : "#f2f7ff", { a: 0.5 * k }); } for (let i = 0; i < 5; i++) { const q = ((t * (0.05 + i * 0.006) + i * 0.37) % 1.5) - 0.25, y = A.H * (0.18 + 0.15 * i), x = (d > 0 ? q : 1 - q) * A.W, L = A.W * 0.2; fx.path((s) => [x - d * L * s, y + sin(s * 5 + i) * A.H * 0.012 - (s < 0.12 ? sin(s / 0.12 * PI) * A.H * 0.03 : 0)], 0, 1, night ? "#b9cbea" : "#ffffff", A.H * 0.008, { a: 0.6 * k }); } },
    };
  }
  let litter = null; const bits = (r) => litter?.(r) || { ch: r < 0.5 ? "*" : "+", c: "#ffffff", size: 9 + r * 9 };

  /* ---------- Outlines, for the cloud and the shadow ---------- */
  function mask(def, tall) {
    const k = tall / def.h, w = ceil(def.w * k), c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true }); c.width = w; c.height = tall; g.scale(k, k);
    def.draw(g, { t: 0, ph: 0.6, amp: 1, flap: 0.5, beat: 0, fly: 1, fold: 0, visible: 1, mood: "idle", phase: 0, wind: 0, swing: 0, look: 0, effort: 0 });
    const D = g.getImageData(0, 0, w, tall).data; return { w, h: tall, on: Uint8Array.from({ length: w * tall }, (_, i) => (D[i * 4 + 3] > 110 ? 1 : 0)) };
  }
  // Somebody, as a cloud: a heap for each part of them, back to front, lit like the rest of the clouds.
  // [across, down, how big] in heights of the whole thing, then the eyes and a smile
  const SHAPES = {
    WOOPER: { wide: 1.6, heaps: [[-0.42, -0.24, 0.07], [0.42, -0.24, 0.07], [-0.55, -0.4, 0.085], [0.55, -0.4, 0.085], [-0.64, -0.22, 0.09], [0.64, -0.22, 0.09], [-0.55, -0.04, 0.085], [0.55, -0.04, 0.085], [0.52, 0.12, 0.085], [0.43, 0.24, 0.1], [0.29, 0.31, 0.11], [-0.13, 0.43, 0.09], [0.13, 0.43, 0.09], [0, 0.24, 0.2], [-0.15, -0.16, 0.25], [0.15, -0.16, 0.25], [0, -0.19, 0.29]], eyes: [[-0.17, -0.2], [0.17, -0.2]], smile: [0, -0.13, 0.1] },
    WAILMER: { wide: 1.9, heaps: [[0.52, 0.02, 0.13], [0.68, -0.1, 0.11], [0.8, -0.24, 0.12], [0.62, -0.28, 0.1], [-0.12, -0.42, 0.06], [-0.24, -0.46, 0.055], [0, -0.46, 0.055], [-0.3, 0.38, 0.1], [0.18, 0.4, 0.1], [0.24, 0.06, 0.32], [-0.36, 0.07, 0.3], [-0.06, 0.04, 0.38]], eyes: [[-0.46, 0], [-0.02, 0]], smile: [-0.24, 0.02, 0.13] },
  };
  function puffed(name) {
    const { wide, heaps, eyes, smile } = SHAPES[name], [cw, ch] = sky.cell, tall = 2 * round(A.H * (sky.slim ? 0.2 : 0.29) / ch), asp = ch / 2 / cw, cols = ceil(tall * wide * asp), rows = 2 * ceil(tall * 0.56), S = sheet(cols, rows, cw, ch), pal = sky.pal, own = new Int8Array(cols * rows).fill(-1), near = 1.5 / tall;
    const lumps = heaps.map(([a, b, r], i) => Array.from({ length: r > 0.15 ? 13 : 7 }, (_, k) => { const q = (k + hs(k, i)) / (r > 0.15 ? 13 : 7) * TAU; return [a + cos(q) * r * 0.86, b + sin(q) * r * 0.86, r * (0.2 + 0.16 * hs(i, k))]; }));
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const p = (x - cols / 2) / asp / tall, q = (y - rows / 2) / tall; for (let i = heaps.length; i--;) { const [a, b, r] = heaps[i]; if (hypot(p - a, q - b) > r * 1.3) continue; if (hypot(p - a, q - b) < r * 0.94 || lumps[i].some(([c, d, e]) => hypot(p - c, q - d) < e)) { own[y * cols + x] = i; break; } } }
    const at = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows ? -1 : own[y * cols + x]);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const i = at(x, y); if (i < 0) continue; const p = (x - cols / 2) / asp / tall, q = (y - rows / 2) / tall, [a, b, r] = heaps[i], k = max(0, min(3, round(4.0 - hypot((p - a) / r * 0.9 + 0.36, (q - b) / r + 0.5) * 1.62)));
      const eye = eyes.some(([c, d]) => hypot(p - c, (q - d) * 0.8) < 0.036), grin = q > smile[1] && abs(hypot(p - smile[0], q - smile[1]) - smile[2]) < near && abs(p - smile[0]) < smile[2] * 0.86, l = at(x - 1, y), up = at(x, y - 1), edge = l < 0 || up < 0 || at(x + 1, y) < 0 || at(x, y + 1) < 0, w = eye || grin ? mix(pal[0], sky.ink, 0.62) : (l >= 0 && l !== i) || (up >= 0 && up !== i) ? pal[max(0, k - 1)] : pal[k];
      S.set(x, y, w, eye || grin || !edge ? " " : l < 0 ? "(" : up < 0 ? "~" : at(x + 1, y) < 0 ? ")" : "_", mix(w, sky.ink, 0.45));
    }
    return S.paint();
  }

  /* ---------- One at a time ---------- */
  // (nobody stands about in front of it: whoever's there moves off to one side)
  function aside([u, v, r], dt) {
    const X = sky.X(u), Y = v * A.H, R = r * A.H;
    for (const m of everyone().concat(flock.pair || [])) {
      if (m.kind === "sit" || m.act || m.held || m.toss || m.perch || m.guided) continue; const far = (x, y) => hypot(x - X, y - Y) - R - max(m.w, m.h) * 0.4;
      if (m.to && far(...m.to) < 0) { m.to = null; m.rest = 20; } if (far(m.x, m.y) > 0) continue;
      const side = X > A.W / 2 ? -1 : 1, down = sky.slim ? 1 : m.y > Y ? 0.5 : 0.08; m.to = null; m.rest = 25; m.vx += side * 0.0011 * A.H * dt * (sky.slim ? 0.2 : 1); m.vy += down * 0.0009 * A.H * dt;
    }
  }
  function begin(name) {
    end(); if (!E[name]) return; const e = E[name](); last = name; on = { name, n: 0, open: 0, ...e, e };
    if (e.light) sky.scene = (put, s) => { if (on?.e === e) e.light(put, s, on.n / e.long); };
    say(e.line); if (e.cry) sfx("cry", e.cry);
  }
  function end() { if (!on) return; on.e.off?.(); on = null; sky.scene = null; sky.dim(0); sky.part(0); wait = asked ? 40 : 900 + random() * 600; }
  return {
    begin, end, names: () => ALL[sky.air.kind] || ALL.clear, all: () => Object.keys(E),
    get on() { return on?.name; },
    advance(dt, now) {
      t = now; if (!on) return; const e = on.e, p = (on.n += dt) / e.long; if (p >= 1) return end();
      e.go?.(p, dt); if (e.at && p < 0.9) aside(e.at, dt);
      // (the stars don't show by day, so for these it goes dark over there first)
      const night2 = night && bright() && e.dim && e.dim() === 0 ? 0.66 * stay(p, 0.08, 0.9) : 0; sky.dim(night2 || e.dim?.(p) || 0, e.shade || "10 16 44"); sky.part((e.open || 0) * stay(p, 0.12, 0.9));
    },
    step() {
      if (on || flock.lively || --wait > 0) return; const list = asked && E[asked] ? [asked] : (ALL[sky.air.kind] || ALL.clear).filter((n) => n !== last);
      begin(list[floor(random() * list.length)]);
    },
    back() { on?.e.back?.(on.n / on.e.long); }, front() { on?.e.front?.(on.n / on.e.long); },
    poke: (x, y) => !!on?.e.poke?.(x, y),
    litter(fn) { litter = fn; },
  };
}
