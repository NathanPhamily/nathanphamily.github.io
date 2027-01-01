// Something to do in the sky over the bell tower: a small cloud that you can rub until it's WOOPER, and that drifts
// apart again after a while
import { luck } from "./cast.js";
import { SHAPES, puffed } from "./puffs.js";
import { mix, hs } from "./flora.js?v=1259";
import { sfx } from "./sound.js";

const { sin, cos, abs, min, max, round, hypot, random, PI } = Math, TAU = PI * 2;
const cl = (t) => (t < 0 ? 0 : t > 1 ? 1 : t), soft = (t) => { t = cl(t); return t * t * (3 - 2 * t); }, lerp = (a, b, k) => a + (b - a) * k;
const AWAY = new Set(["migration", "meteors", "fireball", "comet"]); // (what's on that doesn't get in the way)

// pad: where it's all pointed at. sign(): the name of the place, to keep clear of. draw(): once, if nothing's moving
export function createSkyPlay(sky, flock, events, A, fx, say, { pad, sign, still, draw }) {
  if (sky.night) return { size() {}, advance() {}, step() {}, front() {}, click: () => false, state: null }; // (the stars are only to look at)
  const canvas = document.createElement("canvas"), key = Object.assign(document.createElement("button"), { type: "button", className: "heights__key" }); canvas.className = "heights__play";
  sky.hang(canvas); pad.after(key);
  let shown = 0, t = 0;
  const place = (x, y, w, h) => { key.style.transform = `translate(${round(x - w / 2)}px,${round(y - h / 2)}px)`; key.style.width = round(w) + "px"; key.style.height = round(h) + "px"; };
  // Out of sight while something bigger's going on up there, unless you're in the middle of it
  const veil = (busy) => { const want = events.on && !AWAY.has(events.on) && !busy ? 0 : 1; if (want !== shown) { shown = want; canvas.style.opacity = want; key.hidden = !want; if (!want) flock.avoid(null); } return !!want; };
  const it = heap();
  key.addEventListener("click", () => it.press());

  // A press that belongs to one of these isn't a press on the sky as well, or a swipe to somewhere else
  let mine = false, used = false;
  const at = (e) => { const r = pad.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  pad.addEventListener("pointerdown", (e) => { if (!e.isPrimary || e.button) return; used = mine = shown && it.down(...at(e), e.pointerType !== "mouse"); if (mine) { try { pad.setPointerCapture(e.pointerId); } catch { /* gone already */ } } });
  pad.addEventListener("pointermove", (e) => { if (!e.isPrimary || !shown) return; const over = it.move(...at(e), mine, e.pointerType !== "mouse"); pad.style.cursor = over ? it.cursor : ""; });
  for (const n of ["pointerup", "pointercancel"]) pad.addEventListener(n, () => { mine = false; it.up?.(); });
  pad.addEventListener("pointerleave", () => { if (!mine) it.move(-999, -999, false); });
  for (const n of ["touchstart", "touchend"]) pad.addEventListener(n, (e) => { if (used) e.stopPropagation(); });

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
