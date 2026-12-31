// Something to do in each of the two skies. Over the pond there's a small cloud that you can rub until it's
// WOOPER, and that drifts apart again after a while. Up at the summit somebody's hiding in the stars: join up
// the big ones and they light up, jump out and run off across the sky. It's one of the six out of the cave each time
import { FUSIONS } from "./fusions.js";
import { loadCast, luck } from "./cast.js";
import { SHAPES, puffed } from "./puffs.js";
import { mix, hs } from "./flora.js?v=1254";
import { sfx } from "./sound.js";

const { sin, cos, abs, min, max, round, floor, ceil, hypot, random, PI } = Math, TAU = PI * 2;
const cl = (t) => (t < 0 ? 0 : t > 1 ? 1 : t), seg = (t, a, b) => cl((t - a) / (b - a)), soft = (t) => { t = cl(t); return t * t * (3 - 2 * t); }, lerp = (a, b, k) => a + (b - a) * k;
const AWAY = new Set(["migration", "meteors", "fireball", "comet"]); // (what's on that doesn't get in the way)

// pad: where it's all pointed at. sign(): the name of the place, to keep clear of. draw(): once, if nothing's moving
export function createSkyPlay(sky, flock, events, A, fx, say, { pad, sign, still, draw }) {
  const canvas = document.createElement("canvas"), key = Object.assign(document.createElement("button"), { type: "button", className: "heights__key" }); canvas.className = "heights__play";
  sky.hang(canvas); pad.after(key);
  let shown = 0, t = 0;
  const place = (x, y, w, h) => { key.style.transform = `translate(${round(x - w / 2)}px,${round(y - h / 2)}px)`; key.style.width = round(w) + "px"; key.style.height = round(h) + "px"; };
  // Out of sight while something bigger's going on up there, unless you're in the middle of it
  const veil = (busy) => { const want = events.on && !AWAY.has(events.on) && !busy ? 0 : 1; if (want !== shown) { shown = want; canvas.style.opacity = want; key.hidden = !want; if (!want) flock.avoid(null); } return !!want; };
  const it = sky.night ? stars() : heap();
  key.addEventListener("click", () => it.press());

  // A press that belongs to one of these isn't a press on the sky as well, or a swipe to somewhere else
  let mine = false, used = false;
  const at = (e) => { const r = pad.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  pad.addEventListener("pointerdown", (e) => { if (!e.isPrimary || e.button) return; used = mine = shown && it.down(...at(e), e.pointerType !== "mouse"); if (mine) { try { pad.setPointerCapture(e.pointerId); } catch { /* gone already */ } } });
  pad.addEventListener("pointermove", (e) => { if (!e.isPrimary || !shown) return; const over = it.move(...at(e), mine, e.pointerType !== "mouse"); pad.style.cursor = over ? it.cursor : ""; });
  for (const n of ["pointerup", "pointercancel"]) pad.addEventListener(n, () => { mine = false; it.up?.(); });
  pad.addEventListener("pointerleave", () => { if (!mine) it.move(-999, -999, false); });
  for (const n of ["touchstart", "touchend"]) pad.addEventListener(n, (e) => { if (used) e.stopPropagation(); });

  /* ---------- Somebody in the stars ---------- */
  function stars() {
    const g = canvas.getContext("2d"), order = FUSIONS.map((f) => [random(), f]).sort((a, b) => a[0] - b[0]).map((v) => v[1]);
    let P = null, n = 0, found = 0, wait = 0, ready = false, over = -1, last = -1, tip = null, told = false, rest = 60, runner = null, stirred = 0;
    loadCast(order.map((f) => f.def)).then(() => { ready = true; next(); }).catch(() => {});
    const show = (def, w, h) => { const c = document.createElement("canvas"), q = c.getContext("2d", { willReadFrequently: true }); c.width = w; c.height = h; q.scale(w / def.w, h / def.h); def.draw(q, { t: 0, happy: 0, walk: null, work: 0, visible: 1 }); return q.getImageData(0, 0, w, h).data; };
    // Whoever it is, as stars along their outline, somewhere that's only sky
    function next() {
      if (!ready || !A.W) return; const f = order[n % 6], [cw, ch] = sky.cell, cell = ch / 2, H = A.H * (sky.slim ? 0.19 : 0.27), h = min(H, A.W * 0.46 * f.def.h / f.def.w), w = h * f.def.w / f.def.h, S = sign(), o = sky.orb, was = P?.f === f ? P.lit : null;
      const free = (x, y) => { const L = x - w / 2 - 22, R = x + w / 2 + 22, T = y - h / 2 - 20, B = y + h / 2 + 16; if (L < 8 || R > A.W - 8 || T < 66) return -999; let low = A.H; for (let q = L; q <= R; q += 24) low = min(low, sky.crest(q)); const board = min(max(S[0] - R, L - S[0] - S[2]) > max(S[1] - B, T - S[1] - S[3]) ? max(S[0] - R, L - S[0] - S[2]) : max(S[1] - B, T - S[1] - S[3]), 30), orb = hypot(x - sky.X(o.u), y - o.v * A.H) - o.r * A.H * 1.6 - max(w, h) / 2; const p = flock.spot(), wing = A.H * 0.15, mate = max(abs(x - p.x) - w / 2 - wing * 1.2, abs(y - p.y) - h / 2 - wing); return min(board, low - B, orb, 30) + min(0, mate) * 0.6; };
      let best = [-1e9, A.W / 2, A.H * 0.4]; for (let i = 0; i < 160; i++) { const x = A.W * (0.1 + 0.8 * random()), y = A.H * (0.16 + 0.42 * random()), k = free(x, y) + (P ? min(20, hypot(x - P.x, y - P.y) / 12) : 0) + random() * 4; if (k > best[0]) best = [k, x, y]; }
      const [, x, y] = P?.f === f && free(P.x, P.y) > 0 ? [0, P.x, P.y] : best, D = show(f.def, round(w), round(h)), on = (a, b) => a >= 0 && b >= 0 && a < round(w) && b < round(h) && D[(floor(b) * round(w) + floor(a)) * 4 + 3] > 90;
      let pts = []; for (let i = 0; i < 14; i++) { const q = i / 14 * TAU - PI / 2; let r = max(w, h); while (r > 4 && !on(w / 2 + cos(q) * r, h / 2 + sin(q) * r)) r--; pts.push([cos(q) * r, sin(q) * r]); }
      pts = pts.filter((p, i) => { const q = pts[(i + 1) % pts.length]; return hypot(p[0] - q[0], p[1] - q[1]) > h * 0.13; });
      const m = 8 * cell, cols = ceil((w + m * 2) / cw), rows = ceil((h + m * 2) / cell), body = []; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = (i + 0.5) * cw - m, b = (j + 0.5) * cell - m; if (on(a, b)) { const q = (floor(b) * round(w) + floor(a)) * 4; body.push(i, j, round((D[q] * 0.3 + D[q + 1] * 0.59 + D[q + 2] * 0.11) / 255 * 4) / 4); } }
      P = { f, x, y, w, h, m, cols, rows, body, pts, lit: was?.length === pts.length ? was : pts.map(() => false), glow: 0, done: 0 }; last = over = -1; tip = null;
      canvas.width = cols; canvas.height = rows; canvas.style.width = cols * cw + "px"; canvas.style.height = rows * cell + "px"; canvas.style.transform = `translate3d(${round((x - w / 2 - m) / cw) * cw}px,${round((y - h / 2 - m) / cell) * cell}px,0)`;
      place(x, y, w + 30, h + 30); name(); paint(); flock.avoid([x, y, w + 30, h + 30]);
    }
    const name = () => { const k = P.lit.filter(Boolean).length; key.setAttribute("aria-label", `Join up the big stars, ${k} of ${P.pts.length}`); };
    function paint() {
      if (!P) return; const { cols, rows, pts, lit, m, w, h } = P, [cw, ch] = sky.cell, cell = ch / 2, asp = cell / cw, k = lit.filter(Boolean).length / lit.length, C = ([x, y]) => [round((x + w / 2 + m) / cw), round((y + h / 2 + m) / cell)];
      g.clearRect(0, 0, cols, rows);
      // (more of them shows the more you've joined: their face and all, in starlight)
      if (k) { const a = 0.06 + 0.34 * k * k + P.glow * 0.5, tones = [0, 1, 2, 3, 4].map((v) => `rgb(${mix(mix([22, 44, 92], [176, 214, 255], v / 4), [255, 255, 255], P.glow * v / 5).map(round).join(" ")} / ${a.toFixed(2)})`); for (let i = 0; i < P.body.length; i += 3) { g.fillStyle = tones[P.body[i + 2] * 4]; g.fillRect(P.body[i], P.body[i + 1], 1, 1); } }
      const line = ([x0, y0], [x1, y1], c, dash) => { g.fillStyle = c; const L = max(abs(x1 - x0), abs(y1 - y0)); for (let s = 0; s <= L; s++) if (!dash || s % 6 < 3) g.fillRect(round(x0 + (x1 - x0) * s / L), round(y0 + (y1 - y0) * s / L), 1, 1); };
      pts.forEach((p, i) => { const j = (i + 1) % pts.length; if (lit[i] && lit[j]) line(C(p), C(pts[j]), P.glow > 0.4 ? "#ffffff" : "#a9d2ff"); });
      if (last >= 0 && tip && k < 1) line(C(pts[last]), C([max(-w / 2 - m, min(w / 2 + m, tip[0])), max(-h / 2 - m, min(h / 2 + m, tip[1]))]), "#6f94c8", true);
      const near = hint();
      pts.forEach((p, i) => {
        const [x, y] = C(p), beat = 0.5 + 0.5 * sin(t * 0.26 + i * 1.7), big = i === over ? 3 : lit[i] ? 2 : i === near ? 2 + (beat > 0.4) : 2, c = lit[i] ? "#ffffff" : i === near || i === over ? "#ffe9a0" : "#cfe2ff";
        g.fillStyle = lit[i] ? "rgb(150 200 255 / 0.4)" : "rgb(150 190 255 / 0.22)"; for (let v = -big; v <= big; v++) { const s = round((big - abs(v) * 0.8) * asp); g.fillRect(x - s, y + v, s * 2 + 1, 1); }
        g.fillStyle = c; g.fillRect(x - round(big * asp), y, round(big * asp) * 2 + 1, 1); g.fillRect(x, y - big, 1, big * 2 + 1); g.fillRect(x - 1, y - 1, 3, 3);
      });
    }
    // (the one to go for: the next along from the last)
    const hint = () => { const i = P.lit.findIndex((v, j) => !v && (P.lit[(j + 1) % P.lit.length] || P.lit[(j + P.lit.length - 1) % P.lit.length])); return i < 0 ? 0 : i; };
    const hit = (x, y, r = 24) => { if (!P || P.done || runner) return -1; let b = -1, d = r; P.pts.forEach((p, i) => { const q = hypot(P.x + p[0] - x, P.y + p[1] - y); if (q < d) { d = q; b = i; } }); return b; };
    function light(i) {
      last = i; if (P.lit[i]) return; P.lit[i] = true; told = true; stirred = 160; const k = P.lit.filter(Boolean).length, p = P.pts[i]; sfx("note", 392 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31][min(13, k - 1)] / 12));
      if (!still()) fx.spray(5, (j, q, r) => ({ x: P.x + p[0], y: P.y + p[1], vx: cos(q * TAU) * (1 + r * 1.6), vy: sin(q * TAU) * (1 + r * 1.6), drag: 0.88, ch: j % 2 ? "+" : "*", c: j % 2 ? "#ffe9a0" : "#ffffff", size: 10 + r * 7, life: 8 + r * 6 }));
      name(); if (k === P.lit.length) awake(); else paint();
    }
    function awake() {
      P.done = 0.01; tip = null; found++; const who = P.f.name.toUpperCase(), all = found % 6 === 0; sfx("evolved");
      say(all ? `${who} jumped out of the stars! That's all six of them.` : `${who} jumped out of the stars! ${found % 6} of 6 found.`);
      if (still()) { runner = { p: 0, d: 1, x: P.x, y: P.y, f: P.f, h: P.h }; canvas.style.visibility = "hidden"; draw(); setTimeout(() => { runner = null; canvas.style.visibility = ""; n++; next(); draw(); }, 2600); return; }
      if (all) for (let i = 0; i < 9; i++) setTimeout(() => { if (canvas.isConnected) sky.shoot(A.W * random(), A.H * (0.06 + random() * 0.3)); }, 500 + i * 240);
    }
    function advance(dt) {
      t += dt; if (!P) return; if (stirred > 0) stirred -= dt;
      if (stirred > 0 || P.done) events.aside([0, P.y / A.H, max(P.w, P.h) * 0.56 / A.H], dt, P.x);
      if (P.done && !runner) { P.done += dt; P.glow = min(1, P.done / 9); if (P.done > 14) { runner = { p: 0, d: P.x > A.W / 2 ? -1 : 1, x: P.x, y: P.y, f: P.f, h: P.h }; canvas.style.visibility = "hidden"; sfx("cry", "wooper"); fx.spray(26, (i, q, r) => ({ x: P.x + cos(q * TAU) * P.w * 0.4, y: P.y + sin(q * TAU) * P.h * 0.4, vx: cos(q * TAU) * (2 + r * 4), vy: sin(q * TAU) * (2 + r * 4), drag: 0.9, ch: "*+"[i % 2], c: ["#ffffff", "#ffe9a0", "#a9d2ff"][i % 3], size: 13 + r * 12, life: 14 + r * 12 })); } }
      if (runner) {
        const R = runner; R.p += dt; const q = R.p; if (q > 9) { const v = min(1, (q - 9) / 12) * A.W * 0.021; R.x += R.d * v * dt; if (random() < 0.8) fx.add({ x: R.x - R.d * R.h * 0.4, y: R.y + R.h * (0.1 + random() * 0.35), vx: -R.d * random() * 2, vy: 0.3, ch: random() < 0.5 ? "*" : "+", c: ["#ffffff", "#ffe9a0", "#a9d2ff"][floor(random() * 3)], size: 10 + random() * 9, life: 22 }); sky.streak(R.x - R.d * R.h * 0.3, R.y + R.h * 0.46, R.h * 0.05); }
        if (R.x < -R.h * 1.4 || R.x > A.W + R.h * 1.4) { runner = null; P.done = 0; n++; wait = 50; }
      }
    }
    function step() {
      if (!P) return; if (wait && !--wait) { next(); canvas.style.visibility = ""; }
      const open = veil(stirred > 0 || P.done); if (open) flock.avoid(wait || runner ? null : [P.x, P.y, P.w + 30, P.h + 30]); if (!told && open && !events.on && --rest <= 0) { told = true; say("Somebody's hiding in the big stars. Click one, then the next!"); }
      if (!wait && !runner) paint();
    }
    // Out in front of everybody, hopping along with nothing under it
    function front() {
      if (!runner) return; const R = runner, q = R.p, def = R.f.def, hop = q < 9 ? sin(q / 9 * PI) * 0.5 : abs(sin((q - 9) * 0.42)) * 0.26, k = R.h / def.h, land = q > 9 ? 0.08 * (1 - abs(sin((q - 9) * 0.42))) : 0;
      A.actor(def, R.x - def.w * k / 2, R.y - R.h / 2 - hop * R.h, k, { t, happy: 1, walk: q > 9 ? q * 0.84 : null, work: 0, visible: 1, mood: "happy" }, { flip: R.d > 0, rot: q < 9 ? 0 : R.d * 0.1, sx: 1 + land, sy: 1 - land });
    }
    return {
      cursor: "crosshair", advance, step, front, size: next,
      down(x, y, touch) { const i = hit(x, y, touch ? 34 : 24); if (i < 0) return false; tip = null; light(i); return true; },
      move(x, y, held, touch) { if (!P || P.done || runner) return false; const i = hit(x, y, touch ? 34 : held ? 28 : 24), was = over; over = i; if (last >= 0) tip = i >= 0 || abs(x - P.x) < P.w && abs(y - P.y) < P.h ? [x - P.x, y - P.y] : null; if (held && i >= 0) light(i); else if (was !== i) paint(); return i >= 0; },
      press() { if (P && !P.done && !runner) light(hint()); },
      get state() { return { P, found, runner: !!runner, wait }; },
    };
  }

  /* ---------- A cloud to rub into shape ---------- */
  function heap() {
    const W = SHAPES.WOOPER, FLAT = W.heaps.map((_, i) => { const k = ((i * 0.618) % 1) * 2 - 1, up = Math.sqrt(1 - k * k); return [k * 0.6, 0.14 - up * (0.06 + 0.2 * hs(i, 3)), 0.09 + 0.13 * up * (0.6 + 0.6 * hs(i, 5))]; });
    let tall = 0, x = null, y = 0, rub = 0, m = 0, stage = "", n = 0, rest = 0, w = 0, h = 0, from = null, told = false, tell = 110, wob = 0, shiny = false, done = 0, art = null;
    const pal = () => (shiny ? sky.pal.map((c, i) => mix(c, [[196, 120, 164], [238, 160, 192], [255, 200, 218], [255, 236, 242]][i], 0.72)) : sky.air.cover > 0.2 ? sky.pal.map((c, i) => mix(c, [255, 252, 246], (sky.dark ? 0.16 : 0.2) + i * 0.1)) : sky.pal);
    function shape() {
      const k = soft(m), q = stage === "apart" ? soft(n / 60) : 0, up = stage === "wooper" ? 0.03 * sin(n * 0.5) : 0, blink = stage === "wooper" && n % 34 < 3;
      const heaps = W.heaps.map(([a, b, r], i) => { const [c, d, e] = FLAT[i], gill = i < 16 ? up * (a < 0 ? 1 : -1) * (abs(a) - 0.4) * 5 : 0; return [lerp(c, a, k) * (1 + q * (0.35 + 0.5 * hs(i, 8))) + q * 0.1, lerp(d, b, k) * (1 + q * 0.3) + gill + q * (hs(i, 9) - 0.5) * 0.3, max(0.004, lerp(e, r, k) * (1 - q * (0.55 + 0.5 * hs(i, 7)))), r]; });
      const c = puffed(sky, tall, { wide: 1.9, heaps, foot: lerp(0.22, 0.7, k), pal: pal(), eyes: k > 0.86 && q < 0.2 && !blink ? W.eyes : [], smile: k > 0.9 && q < 0.25 ? W.smile : null });
      canvas.width = c.width; canvas.height = c.height; canvas.style.width = c.style.width; canvas.style.height = c.style.height; canvas.getContext("2d").drawImage(c, 0, 0); w = parseFloat(c.style.width); h = parseFloat(c.style.height); art = c;
    }
    function put() { const s = 1 + wob * 0.05 * sin(t * 2.4), u = 1 - wob * 0.05 * sin(t * 2.4); canvas.style.transform = `translate3d(${(x - w / 2).toFixed(1)}px,${(y - h / 2 + sin(t * 0.05) * 4).toFixed(1)}px,0) scale(${s.toFixed(3)},${u.toFixed(3)})`; place(x, y, from * 1.6, from * 0.9); }
    function size() { const S = sign(), was = A.W; tall = 2 * round(max(64, min(A.H * (sky.slim ? 0.17 : 0.25), (A.H * 0.94 - S[1] - S[3] - 14) / 1.1)) / sky.cell[1]); const px = tall * sky.cell[1] / 2; y = max(A.H * 0.4, S[1] + S[3] + px * 0.56 + 14); if (x == null) x = was * (sky.slim ? 0.5 : 0.3); x = min(x, A.W * 0.9); from = px; shape(); put(); name(); }
    const name = () => key.setAttribute("aria-label", stage === "wooper" ? "A cloud, in the shape of WOOPER" : "Rub the small cloud into a new shape");
    const inside = (a, b, g = 1.1) => stage !== "gone" && x != null && ((a - x) / (from * 0.78 * g)) ** 2 + ((b - y) / (from * 0.42 * g)) ** 2 < 1;
    // (bits of it, off round the edge)
    const rim = (k) => { for (; k--;) { const q = random() * TAU; flock.puffs(x + cos(q) * from * 0.85, y + sin(q) * from * 0.5, 1, from * 0.2); } };
    function rubbed(k, a, b) {
      if (stage === "wooper") { wob = 1; if (rest <= 0) { rest = 14; sfx("cry", "wooper"); n = 0; fx.spray(4, (i, q, r) => ({ x: x + (q - 0.5) * from, y: y - from * 0.4, vy: -1.4 - r, vx: (q - 0.5) * 2, sway: r * 6, prop: "heart", wide: from * (0.09 + r * 0.05), c: "#ff9ec2", life: 20, grow: 1 })); } return; }
      if (stage) return; rub += k; wob = min(1, wob + k * 2.5); if (rest <= 0) { rest = 3; sfx("pop"); if (!still()) rim(1); }
      if (rub >= 1) { stage = "turning"; n = 0; done++; shiny = luck.all || random() < 1 / 12; sfx("hatch"); if (still()) { m = 1; stage = "wooper"; shape(); put(); draw(); told2(); setTimeout(() => { m = 0; rub = 0; stage = ""; shiny = false; shape(); put(); name(); }, 9000); } }
    }
    const told2 = () => { say(shiny ? "It's a shiny WOOPER!" : done % 3 === 2 ? "WOOPER again! It looks pleased." : "The cloud turned into WOOPER!"); if (shiny) sfx("shiny"); name(); };
    function advance(dt) {
      if (x == null) return; t += dt; rest -= dt; wob = max(0, wob - 0.09 * dt); if (!stage) { rub = max(0, rub - 0.004 * dt); x += (sky.air.push < 0 ? -1 : 1) * A.W * 0.0006 * dt * (rub > 0.05 ? 0.1 : 1); if (x > A.W + w * 0.6 || x < -w * 0.6) x = x > 0 ? -w * 0.55 : A.W + w * 0.55; }
      put();
    }
    // (redrawn a dozen times a second, and only while it's changing)
    function step() {
      if (x == null) return; const open = veil(rub > 0.05 || (stage && stage !== "gone")); if (open) flock.avoid(stage === "gone" || x < 0 || x > A.W ? null : [x, y, from * 1.55, from * 0.86]);
      // (a glint now and then, so that you can tell which one)
      if (open && !stage && !done && x > 0 && x < A.W && ++n % 40 === 0) fx.spray(3, (i, q, r) => ({ x: x + (q - 0.5) * from * 1.1, y: y - from * (0.1 + r * 0.25), vy: -0.3, ch: "+", c: "#fff3b0", size: 13 + r * 8, life: 12 })); if (!told && open && !events.on && x > 0 && x < A.W && --tell <= 0) { told = true; say("Try rubbing that small cloud."); }
      if (!stage) { const k = min(0.4, rub * 0.4); if (abs(k - m) > 0.02 || (!k && m)) { m = k; shape(); } return; } n++;
      if (stage === "turning") { m = 0.4 + 0.6 * n / 14; if (n % 4 === 0) rim(2); if (n >= 14) { m = 1; stage = "wooper"; n = 0; told2(); } shape(); }
      else if (stage === "wooper") { shape(); if (n > 110) { stage = "apart"; n = 0; } }
      else if (stage === "apart") { shape(); if (n > 60) { stage = "gone"; n = 0; canvas.style.visibility = "hidden"; } }
      else if (n > 90) { stage = ""; m = rub = 0; shiny = false; canvas.style.visibility = ""; x = sky.air.push < 0 ? A.W + w * 0.55 : -w * 0.55; shape(); name(); }
    }
    let px = null;
    return {
      cursor: "grab", advance, step, size, front() {},
      down(a, b) { if (!inside(a, b)) return false; px = [a, b]; rubbed(0.16, a, b); return true; },
      // (a mouse only has to go back and forth over it; a finger has to be on it)
      move(a, b, held, touch) { const on = inside(a, b, held ? 1.4 : 1.1); if (on && px && (held || !touch)) rubbed(hypot(a - px[0], b - px[1]) / (from * (held ? 3.4 : 4.6)), a, b); px = on ? [a, b] : null; return on; },
      press() { rubbed(0.34, x, y); }, get state() { return { x, y, from, stage, rub, m, shiny }; },
    };
  }

  return {
    size: () => it.size(), advance(dt) { it.advance(dt); }, step() { it.step(); }, front() { it.front(); },
    // whether a click was for one of these
    click() { const u = used; used = false; return u; },
    get state() { return it.state; }, it,
  };
}
