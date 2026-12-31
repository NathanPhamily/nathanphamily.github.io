// Going up: somebody with wings swoops down and scoops WOOPER up, or it hops onto a flyer who's out just then,
// and they carry it up through the clouds to the sky above (js/heights.js, js/flock.js), or on from one sky
// to the other, up through every colour there is on the way (js/climb.js). Coming back is the same ride the other way round
import { createGrid } from "./ascii.js";
import { WOOPER, loadCast } from "./cast.js";
import { FLYERS } from "./flyers.js";
import { createFx } from "./meadow-fx.js";
import { createHeights, sheet, cloud } from "./heights.js";
import { airReady, onAir } from "./air.js";
import { createFlock, MOUNTS } from "./flock.js";
import { createClimb } from "./climb.js";
import { meadowControls } from "./meadow-controls.js";
import { createSkyEvents } from "./sky-events.js";
import { createSkyPlay } from "./sky-play.js";
import { mix, hs } from "./flora.js?v=1256";
import { sfx } from "./sound.js";

const { sin, cos, min, max, PI, random, floor, ceil, round, hypot } = Math, TAU = PI * 2;
const cl = (t) => (t < 0 ? 0 : t > 1 ? 1 : t), seg = (t, a, b) => cl((t - a) / (b - a)), ease = (t) => { t = cl(t); return t * t * t * (t * (t * 6 - 15) + 10); }, hump = (t, a, b) => sin(seg(t, a, b) * PI), lerp = (a, b, k) => a + (b - a) * k;
const UP = 2300, OVER = 3300, BACK = 2700, SWOOP = 880, el = (tag, cls) => Object.assign(document.createElement(tag), { className: cls });

// ground(k): who's out on the pond ("day") or in the valley ("night"), with their boxes. hide(k, list): those
// not to draw, while they're away. place(p, k): the ground's to move p of the way down out of view
export function createRise(host, { ground, hide, place, say, arrived, seen, still, rest }) {
  const view = el("div", "heights"), bank = el("div", "heights__bank"), sheetEl = el("canvas", "heights__cast"), near = el("div", "heights__near");
  sheetEl.setAttribute("aria-hidden", "true"); bank.setAttribute("aria-hidden", "true"); near.setAttribute("aria-hidden", "true");
  const climb = createClimb(); climb.rush.setAttribute("aria-hidden", "true"); climb.strip.setAttribute("aria-hidden", "true");
  view.append(bank, sheetEl, near); host.append(view);
  const A = createGrid(sheetEl, ["line"], { gl: true, fine: true, flat: true, fontSize: (w) => (w < 520 ? 4 : w < 900 ? 4.4 : w < 1600 ? 4.8 : 5.6), scene: () => "day" });
  const fx = createFx(), skies = {};
  let kind = "day", at = 0, over = 0, want = 0, mode = "", raf = 0, last = 0, t = 0, owed = 0, shone = 0, ride = null, off = null, ready = null, banks = {}, wasMount = "", sizing = false, again = false, walled = "", walling = null;

  /* ---------- Getting them ready ---------- */
  const size = () => { A.readPalette(); A.resize({ width: host.clientWidth, height: host.clientHeight }); fx.scale(max(0.6, min(1.25, A.H / 900))); };
  function make(k) {
    return ((skies[k] ||= {}).making ||= (async () => {
      const Z = skies[k], g = await ground(k);
      if (!ready) { size(); ready = loadCast([WOOPER, ...Object.values(FLYERS)]); }
      await airReady; const sky = await createHeights(k, rest), fits = A.W + "x" + A.H; await sky.build(A.W, A.H); Z.sky = sky; Z.sky.box.setAttribute("aria-hidden", "true"); view.insertBefore(Z.sky.box, bank);
      Z.flock = createFlock(Z.sky, A, fx, say, { noctowl: g.noctowl, board: () => sign(k) }); await Z.flock.loaded; await ready; await rest();
      Z.events = createSkyEvents(Z.sky, Z.flock, A, fx, say);
      Z.events.litter((r) => { const c = { petals: ["#ffb3cd", "#ffd0e0", "#f78fb3"], leaves: ["#e8823a", "#f0b03c", "#c9492e"] }[Z.sky.air.litter]; return c && { ch: Z.sky.air.litter === "petals" ? "'" : "*", c: c[Math.floor(r * 3)], size: 10 + r * 9 }; });
      Z.flock.size(); await puffs(k); await rest(); await wall();
      // what you point at and press: everyone there, and the sky itself
      Z.hits = el("div", "heights__hits"); Z.pad = el("div", "heights__pad"); Z.hits.append(Z.pad); Z.hits.hidden = true; view.append(Z.hits);
      Z.play = createSkyPlay(Z.sky, Z.flock, Z.events, A, fx, say, { pad: Z.pad, sign: () => sign(k), still, draw: () => { if (!raf && !sizing && at === 1 && !mode) draw(); } }); Z.play.size();
      Z.pad.addEventListener("click", (e) => { const r = Z.pad.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (!Z.play.click(x, y)) poke(k, x, y); });
      Z.controls = meadowControls(Z.pad, Z.flock, A, () => { if (!raf && !sizing) draw(); });
      Z.fits = fits; if (fits !== A.W + "x" + A.H) await resize();
      return Z;
    })());
  }
  // The weather turned, or the hour did: each sky's drawn again behind what's there, whichever you're in first
  let turning = null, turned = false;
  const tone = () => { const Z = skies[kind]; if (Z?.sky) document.documentElement.dataset.skytone = Z.sky.dark ? "dark" : "light"; };
  async function turn() {
    if (turning) { turned = true; return; }
    turning = (async () => {
      do {
        turned = false;
        for (const k of kind === "day" ? ["day", "night"] : ["night", "day"]) {
          const Z = skies[k]; if (!Z?.fits) continue;
          while (mode || sizing || "evolving" in document.documentElement.dataset) await new Promise((r) => setTimeout(r, 300));
          Z.events.end(); await Z.sky.build(A.W, A.H); Z.play.size(); if (k === kind) tone(); await puffs(k); await rest(); if (still() && at === 1 && k === kind && !mode) { scene(); draw(); }
        }
        await wall();
      } while (turned);
    })(); await turning; turning = null;
  }
  onAir(turn);
  // Where the name of the place is, up in the corner
  function sign(k) {
    const e = host.querySelector(".sky__intro--" + k), r = e?.getBoundingClientRect(); if (!r?.width) return A.W < 700 ? [16, 78, 328, 116] : [A.W * 0.05, A.H * 0.1, 330, 132];
    const o = host.getBoundingClientRect(); return [r.left - o.left, r.top - o.top, r.width, r.height];
  }
  // The cloud you go through: a bank that covers where the ground ends and the sky starts, and heaps nearer
  // by, in bigger cells, that go past faster
  const canvas = (w, h, big, draws) => { const cw = 3.9 * big, ch = 8 * big, S = sheet(ceil(w / cw), ceil(h / ch) * 2, cw, ch); draws(S); return S.paint(); };
  async function puffs(k) {
    const { pal: own, ink, dark } = skies[k].sky, pal = dark ? own.map((c) => mix(c, [112, 126, 154], 0.3)) : own, W = A.W, H = A.H, w = max(W * 1.16, 620);
    const some = (pal) => [0.04, 0.9, 0.42].map((u, i) => { const s = H * [0.56, 0.62, 0.5][i], c = canvas(s * 1.5, s * 0.86, 2.3, (S) => cloud(S, S.cols / 2, S.rows * 0.7, S.cols * 0.38, S.rows * 0.52, 7 + i * 9, pal, ink, 0.8)); return { c, u, w: s * 1.5, h: s * 0.86 }; });
    const B = banks[k] = { bank: canvas(w, H * 1.16, 1.5, (S) => {
      for (let y = round(S.rows * 0.3); y < S.rows * 0.7; y++) for (let x = 0; x < S.cols; x++) S.set(x, y, pal[2]);
      const n = max(5, round(w / H * 5)); for (const [v, tall, s] of [[0.36, 0.26, 3], [0.55, 0.28, 31], [0.76, 0.27, 57]]) for (let i = 0; i < n; i++) cloud(S, ((i + 0.5 * hs(i, s)) / (n - 0.5)) * S.cols, (v + 0.035 * hs(i, s + 1)) * S.rows, S.rows * S.asp * (0.17 + 0.07 * hs(i, s + 2)), S.rows * tall * (0.74 + 0.36 * hs(i, s + 4)), i + s, pal, ink, 0.9);
    }), near: some(pal) };
  }
  // (and the long way between the two skies, once there are both)
  function wall() {
    const D = skies.day, N = skies.night; if (!D?.flock || !N?.flock) return Promise.resolve();
    const key = A.W + "x" + A.H + [D.sky.top, N.sky.top].flat().map(round); if (key === walled) return walling; walled = key;
    return (walling = Promise.resolve(walling).then(() => climb.build(A.W, A.H, D.sky.cell, D.sky.top, N.sky.top, rest)));
  }

  /* ---------- Where everything is on the way ---------- */
  const lagOf = (p) => (1 - p) * A.H * 0.55;
  function view1(k, x, y, lag, lagx) { const b = skies[k]?.sky?.box; if (!b) return; b.style.visibility = x == null ? "hidden" : "visible"; if (x == null) return; b.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; b.style.setProperty("--lag", -lag.toFixed(1) + "px"); b.style.setProperty("--lagx", lagx.toFixed(1) + "px"); }
  const outward = (k) => 1 - (1 - k) ** 3, off2 = () => { climb.strip.style.visibility = climb.rush.style.visibility = "hidden"; const b = skies.night?.sky?.box; if (b) b.style.opacity = ""; };
  const set = (box, list) => { if (box.firstChild !== list[0] || box.childNodes.length !== list.length) box.replaceChildren(...list); };
  function scene() {
    const { W, H } = A, other = kind === "day" ? "night" : "day";
    if (mode === "over") {
      const y = climb.lay(over), low = y < H * 1.1, high = seg(over, 0.74, 0.87), settle = 1 - outward(seg(over, 0.74, 1)), night = skies.night.sky.box, B = banks.day, bh = parseFloat(B.bank.style.height);
      view1("day", low ? 0 : null, y, -y * 0.5, 0); view1("night", high > 0 ? 0 : null, 0, -settle * H * 1.5, 0); night.style.opacity = high < 1 ? high.toFixed(3) : "";
      climb.strip.style.visibility = climb.rush.style.visibility = over > 0 && high < 1 ? "visible" : "hidden"; if (over < 1) climb.paint(over, t);
      // (the cloud it comes up out of, over where the one sky ends and the next starts)
      const thick = y > 1 && y < H + bh; set(bank, thick ? [B.bank] : []); set(near, thick ? B.near.slice(0, 2).map((b) => b.c) : []); if (!thick) return;
      B.bank.style.transform = `translate3d(${((W - parseFloat(B.bank.style.width)) / 2).toFixed(1)}px,${(y - bh / 2 - (bh / 2) * (1 - ease(y / (H * 0.6)))).toFixed(1)}px,0)`;
      B.near.slice(0, 2).forEach((b, i) => { b.c.style.transform = `translate3d(${((i ? 1.02 : -0.03) * W - b.w / 2).toFixed(1)}px,${(y * 1.5 - b.h - H * (0.12 + i * 0.3)).toFixed(1)}px,0)`; });
      return;
    }
    const p = ease((at - 0.2) / 0.72), going = at > 0 && at < 1;
    view1(kind, at > 0 ? 0 : null, -(1 - p) * H, lagOf(p), 0); view1(other, null);
    place(p * H, going);
    const B = banks[kind]; if (!B) return;
    set(bank, going ? [B.bank] : []); set(near, going ? B.near.map((b) => b.c) : []);
    if (!going) return;
    B.bank.style.transform = `translate3d(${((W - parseFloat(B.bank.style.width)) / 2).toFixed(1)}px,${(p * H - parseFloat(B.bank.style.height) / 2 + (2 * p - 1) ** 3 * H * 0.64).toFixed(1)}px,0)`;
    B.near.forEach((b, i) => { const q = seg(at, [0.3, 0.4, 0.36][i], [0.72, 0.84, 0.66][i]); b.c.style.transform = `translate3d(${(b.u * W - b.w / 2).toFixed(1)}px,${lerp(-b.h - 20, H + 20, q).toFixed(1)}px,0)`; });
  }
  // The ride itself: the hop on, off the ground, up through it all and to rest
  function carry() {
    const F = skies[kind].flock, P = F.pair; if (!P || !ride) return;
    const { W, H } = A, g = ground(kind, ride.key), w = g.wooper?.box || [W * 0.5, H * 0.7, H * 0.1, H * 0.1], b = ride.away ? null : g.mount?.box || ride.box;
    const from = b ? { x: b[0] + b[2] / 2, y: b[1] + b[3] / 2, h: b[3] } : { x: w[0] + w[2] / 2 + (w[0] > W / 2 ? -1 : 1) * w[2] * 1.3, y: w[1] + w[3] - P.th * 0.36, h: P.th * 0.72 };
    if (ride.swoop) return scoop(P, w);
    const u = seg(at, 0.2, 1), k = ease(u), hop = seg(at, 0.02, 0.17), lean = Math.sign(ride.to.x - from.x) || 1;
    P.x = lerp(from.x, ride.to.x, k); P.y = lerp(from.y, ride.to.y, k) - H * 0.13 * hump(u, 0, 0.55) + H * 0.02 * hump(at, 0.12, 0.22); P.grow = lerp(from.h / P.th, 1, k) * (1 + 0.24 * hump(u, 0.1, 0.8));
    P.dir = P.s = at < 0.2 && b && g.mount ? g.mount.dir || lean : lean; P.rot = -lean * 0.3 * hump(u, 0, 0.75); P.pose = { happy: at > 0.2, amp: 1, sy: 1 - 0.13 * hump(at, 0.12, 0.21) }; F.fit(P);
    P.wg = lerp(w[3] / (0.12 * H * ride.small), 1, ease(seg(at, 0.02, 0.5))); P.alone = hop < 1; P.carry = true;
    if (hop < 1) { const S = F.seat(P), e = hop * hop * (3 - 2 * hop); ride.hop = [{ x: lerp(w[0] + w[2] / 2, S.x, e), y: lerp(w[1] + w[3], S.y, e) - max(w[3] * 1.1, H * 0.07) * sin(hop * PI), q: -lean * 0.4 * sin(hop * PI) }, lerp(0, 1, e) > 0.5 ? P.s > 0 : S.x > w[0]]; } else ride.hop = null;
    // (dust, as it gets off the ground)
    if (at > 0.17 && at < 0.3 && want) fx.spray(2, (i, q, r) => ({ x: P.x + (r - 0.5) * P.w, y: from.y + from.h * 0.45 + place.y, vx: (r - 0.5) * 6, vy: -0.4 - r, drag: 0.9, prop: "puff", wide: P.h * (0.14 + r * 0.14), c: "#f3f8fb", life: 14, grow: 1 }));
  }
  // Down out of the sky on a long curve, under WOOPER and up again without stopping. It's waiting, then it's gone
  function scoop(P, w) {
    const { W, H } = A, d = ride.way, g = 0.12 * H * ride.small, foot = { x: w[0] + w[2] / 2, y: w[1] + w[3] }, dive = ride.dive, u = seg(at, 0, 1), k = ease(u);
    P.carry = true; P.dir = P.s = d; P.grow = lerp(w[3] / g, 1, ease(seg(at, 0.05, 0.6))) * (1 + 0.2 * hump(u, 0.12, 0.8)); P.wg = P.grow; P.fold = 0;
    // (where it has to be for its back to come in just under WOOPER's feet)
    P.x = P.y = 0; P.rot = 0; P.pose = {}; F0(P); const S = skies[kind].flock.seat(P), low = { x: foot.x - S.x, y: foot.y - S.y };
    if (dive < 1) {
      const e = dive * (0.55 + 0.45 * dive), a = { x: foot.x - d * W * 0.52, y: -P.h * 0.8 }, m = { x: foot.x - d * W * 0.2, y: low.y + H * 0.03 }, at2 = (e) => [(1 - e) ** 2 * a.x + 2 * e * (1 - e) * m.x + e * e * low.x, (1 - e) ** 2 * a.y + 2 * e * (1 - e) * m.y + e * e * low.y], [x, y] = at2(e), [x1, y1] = at2(min(1, e + 0.03)), q = Math.atan2(y1 - y, Math.abs(x1 - x) + 1);
      P.x = x; P.y = y; P.rot = d * min(0.75, q * 0.8); P.pose = { amp: dive < 0.75 ? 0.12 : 0.7 }; P.alone = true;
      // (WOOPER sees it coming, and jumps)
      const j = seg(dive, 0.74, 1); ride.hop = [{ x: foot.x, y: foot.y - w[3] * 0.34 * sin(j * PI * 0.5), q: 0 }, d < 0 === false]; if (dive > 0.1 && random() < 0.7) fx.add({ x: x - d * P.w * 0.45, y: y - P.h * 0.1 + (random() - 0.5) * P.h * 0.5, prop: "puff", wide: P.h * (0.06 + random() * 0.08), c: "#f3f8fb", life: 9 });
      return;
    }
    const run = u * (1 - u) ** 4 * W * 0.62; P.x = lerp(low.x, ride.to.x, k) + d * run; P.y = lerp(low.y, ride.to.y, k) + H * 0.05 * hump(u, 0, 0.16) - H * 0.1 * hump(u, 0.08, 0.6);
    P.rot = -d * 0.42 * hump(u, 0, 0.7); P.pose = { happy: 1, amp: 1 }; P.alone = false; ride.hop = null;
    if (!ride.got && want) { ride.got = 1; fx.spray(12, (i, q, r) => ({ x: foot.x + (q - 0.5) * P.w, y: foot.y, vx: (q - 0.5) * 7 + d * 2, vy: -0.6 - r * 1.6, drag: 0.9, g: 0.05, prop: i % 3 ? "puff" : "star", wide: P.h * (0.1 + r * 0.12), c: i % 3 ? "#f3f8fb" : "#ffe88a", c2: "#ffffff", life: 16, grow: 1 })); }
  }
  const F0 = (P) => skies[kind].flock.fit(P);
  place.y = 0;

  function draw(dt = 0) {
    const Z = skies[kind], F = Z?.flock; if (!F) return;
    A.clear(); A.quiet = still();
    if (mode === "over") {
      const D = skies.day.flock, N = skies.night.flock, y = climb.drop(over), settle = 1 - outward(seg(over, 0.74, 1));
      // (who's flying drops in from above; who sits on the ridge comes up with it)
      if (y < A.H * 1.2) D.draw(0, y, "none", 0, y * 0.5); if (over > 0.76) N.draw(0, -settle * A.H * 1.3, "none", 0, (settle * A.H * 0.3 + settle * A.H * 1.3) / 0.2);
      const src = D.pair ? D : N; src.draw(0, 0, true);
    } else if (at < 1) {
      const p = ease((at - 0.2) / 0.72); if (p > 0.12) F.draw(0, -(1 - p) * A.H, "none", 0, -lagOf(p));
      F.draw(0, 0, true); if (ride?.hop) F.rider(...ride.hop);
    } else { Z.events.back(); F.draw(); Z.events.front(); Z.play.front(); }
    if (off) leaving(dt);
    fx.draw(A); A.sample(); A.render();
    if (at === 1 && mode !== "over") Z.controls.sync();
  }
  // Whoever brought WOOPER down somewhere they don't live goes off again
  function leaving(dt) {
    const { flock: F, p } = off; off.n += dt; p.vy = min(-0.4, p.vy - 0.9 * dt); p.vx += p.dir * 0.5 * dt; p.x += p.vx * dt; p.y += p.vy * dt * (A.H / 700); p.rot = -p.dir * 0.3; p.ph += dt * 0.8; p.pose = { amp: 1 };
    F.take(p); p.alone = true; p.carry = false; F.draw(0, 0, true); F.leave();
    if (p.y < -p.h || off.n > 60) { off = null; }
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const moving = mode || off, F = skies[kind]?.flock, gap = moving || F?.lively ? 14 : 31;
    if (now - last < gap) return;
    const ms = min(60, now - last), dt = ms / 1000 * 12; last = now; t += dt;
    if (mode === "up") {
      if (ride?.swoop && (want ? ride.dive < 1 : at === 0)) ride.dive = cl(ride.dive + (want ? 1 : -1) * ms / SWOOP); else at = cl(at + (want ? 1 : -1) * ms / UP); fx.advance(dt); F.advance(dt, t); carry(); scene();
      if (at === (want ? 1 : 0) && (at || !ride?.swoop || !ride.dive)) finish();
    } else if (mode === "over") {
      over = cl(over + (want ? ms / OVER : -ms / BACK)); fx.advance(dt); for (const k of ["day", "night"]) skies[k].flock.advance(dt, t); across(); scene();
      if (over === (want ? 1 : 0)) landed();
    } else if (at === 1) { const { events: E, play: Y } = skies[kind]; fx.advance(dt); F.advance(dt, t); E.advance(dt, t); Y.advance(dt); owed += dt; while (owed >= 1) { owed--; F.step(); E.step(); Y.step(); } }
    else fx.advance(dt);
    if (at > 0) for (const k of mode === "over" ? ["day", "night"] : [kind]) { skies[k].sky.float(t, dt); if (now - shone > 70) skies[k].sky.shine((now - shone > 200 ? 70 : now - shone) / 1000 * 12); }
    if (now - shone > 70) shone = now;
    if (!mode && at === 0 && !off) { stop(); A.clear(); A.render(); view.classList.remove("on"); return; }
    draw(dt);
  }
  const go = () => { if (!raf && !sizing) { last = performance.now(); raf = requestAnimationFrame(frame); } }, stop = () => { cancelAnimationFrame(raf); raf = 0; };
  const run = () => { for (const k of ["day", "night"]) skies[k]?.sky?.run(at > 0 && !still() && !document.hidden && (k === kind || mode === "over")); };

  /* ---------- Up and down ---------- */
  function choose(k, name) {
    const g = ground(k), out = skies[k].flock.all, wooper = g.wooper?.def, list = g.list.filter((m) => MOUNTS[m.name] && m.name !== wasMount && m.box && !out.some((o) => o.name === m.name));
    // (a new face most times, from wherever in the sky it was, and never the last one again)
    if (name ? FLYERS[name] : !list.length || random() < 0.65) {
      const from = Object.keys(FLYERS).filter((n) => n !== wasMount && !out.some((m) => m.name === n)); if (!from.length) from.push("Corviknight"); name ||= from[floor(random() * from.length)]; wasMount = name;
      return { name, def: FLYERS[name], key: "", lv: 40, swoop: true, cry: name.toLowerCase(), wooper };
    }
    const m = (name && list.find((o) => o.name === name)) || list[floor(random() * list.length)]; wasMount = m.name; return { ...m, wooper };
  }
  const opened = () => { for (const k of ["day", "night"]) if (skies[k]?.hits) skies[k].hits.hidden = !(at === 1 && !mode && k === kind); view.inert = at !== 1 || !!mode; };
  const swoop = (who, k, P) => { if (!who.swoop) return {}; const w = ground(k).wooper?.box || [A.W / 2, 0, 0, 0]; return { swoop: true, dive: 0, way: Math.sign(P.x - w[0] - w[2] / 2) || 1 }; };
  async function up(k, how = {}) {
    if (mode === "up" && kind === k) { want = 1; return; }
    const Z = await make(k); if (at > 0) return;
    kind = k; tone(); const who = choose(k), P = Z.flock.welcome(who); P.wooper = who.wooper; P.wild = k;
    Z.flock.all.forEach((m) => { if (m.kind === "sit") m.act = null; }); Z.flock.clear(P);
    view.classList.add("on"); view.dataset.sky = k; off = null; fx.clear();
    hide(k, [who.key, "wooper"]); want = 1;
    if (how.now) { at = 1; P.alone = P.carry = false; scene(); finish(); return; }
    P.th = P.h; ride = { key: who.key, box: who.box, to: { x: P.x, y: P.y }, small: P.h / (P.tall * A.H), ...swoop(who, k, P) }; P.guided = true;
    mode = "up"; run(); Z.sky.haste(3); sfx(who.swoop ? "swoop" : "skyup"); if (who.swoop) sfx("cry", who.cry); opened(); go();
  }
  function down(how = {}) {
    const Z = skies[kind], P = Z.flock.pair; want = 0;
    if (mode === "up") return; Z.events.end(); hide(kind === "day" ? "night" : "day", []); // (come down somewhere else than you went up from: whoever left there is home again)
    if (how.now) { at = 0; hide(kind, []); Z.flock.leave(); scene(); mode = ""; stop(); run(); opened(); view.classList.remove("on"); arrived("ground", kind); return; }
    const g = ground(kind), mate = g.list.find((m) => m.key === P.key);
    P.act = P.held = P.toss = null; P.th = P.tall * A.H * (P.h / (P.tall * A.H * (P.grow || 1))); ride = { key: P.key, away: P.wild !== kind || !P.key, box: mate?.box, to: { x: P.x, y: P.y }, small: P.th / (P.tall * A.H) }; P.guided = true;
    hide(kind, ride.away ? ["wooper"] : [P.key, "wooper"]);
    mode = "up"; run(); Z.sky.haste(3); sfx("skydown"); opened(); go();
  }
  function finish() {
    const Z = skies[kind], P = Z.flock.pair; mode = ""; Z.sky.haste(1);
    if (want) { at = 1; P.guided = P.alone = P.carry = false; P.grow = P.wg = 1; Z.flock.fit(P); P.rot = 0; P.vx = P.vy = 0; ride = null; }
    else { at = 0; const p = Z.flock.leave(); hide(kind, []); if (ride?.away && p) { p.guided = false; p.vx = p.vy = 0; off = { flock: Z.flock, p, n: 0 }; } ride = null; }
    scene(); run(); opened(); if (still()) { if (at) { Z.sky.float(t, 0); Z.sky.shine(0); Z.flock.advance(0, t); draw(); } if (!off) stop(); } else go();
    arrived(at ? "sky" : "ground", kind);
  }

  /* ---------- From one sky to the other ---------- */
  async function cross(k, how = {}) {
    if (mode === "over") { want = k === "night" ? 1 : 0; return; }
    if (k === kind) return;
    await make(k); await wall(); if (at !== 1 || mode) return;
    const a = skies[kind], b = skies[k], P = a.flock.pair; a.events.end(); want = k === "night" ? 1 : 0; P.act = P.held = P.toss = null;
    b.flock.part(P.def); b.flock.all.forEach((m) => { m.act = null; }); b.flock.clear(P);
    if (how.now) { b.flock.take(a.flock.leave()); kind = k; view.dataset.sky = k; finish2(); view.animate({ opacity: [0, 1] }, 260); return; }
    over = want ? 0 : 1; mode = "over"; ride = { a: { x: P.x, y: P.y }, b: b.flock.spot(), start: over, src: a.flock }; P.guided = true;
    run(); a.sky.haste(4); b.sky.haste(4); sfx(want ? "climb" : "plunge"); opened(); view.prepend(climb.strip, climb.rush); go(); view.dataset.sky = "over";
  }
  function across() {
    const P = ride.src.pair, u = Math.abs(over - ride.start), up = ride.start ? -1 : 1, tilt = hump(u, 0.02, 0.86), d = Math.sign(ride.b.x - ride.a.x) || P.dir || 1, mid = { x: A.W * 0.5, y: A.H * (up > 0 ? 0.6 : 0.46) };
    const e1 = ease(seg(u, 0.05, 0.36)), e2 = ease(seg(u, 0.7, 1)); P.x = lerp(lerp(ride.a.x, mid.x, e1), ride.b.x, e2) + sin(t * 0.33) * A.W * 0.012 * tilt; P.y = lerp(lerp(ride.a.y, mid.y, e1), ride.b.y, e2) + up * A.H * 0.05 * hump(u, 0, 0.14) + sin(t * 0.5) * A.H * 0.014 * tilt;
    P.dir = d; P.s += Math.max(-0.16, Math.min(0.16, d - P.s)); P.rot = -d * up * 0.62 * Math.min(1, tilt * 1.5); P.grow = 1 + 0.3 * tilt; P.wg = P.grow; ride.src.fit(P); P.pose = { happy: 1, amp: 1 }; P.carry = false;
    // (cloud shaken off at the start, and stardust after)
    const high = over > 0.55; if (random() < 0.7 && u > 0.08 && u < 0.84) fx.add({ x: P.x - d * P.w * 0.3 + (random() - 0.5) * P.w * 0.4, y: P.y + up * P.h * 0.4, vx: (random() - 0.5) * 2, vy: up * (7 + random() * 5) * (A.H / 760), ...(high ? { ch: random() < 0.5 ? "*" : "+", c: ["#ffffff", "#ffe88a", "#a8d0ff"][floor(random() * 3)], size: P.h * (0.1 + random() * 0.08) } : { prop: "puff", wide: P.h * (0.1 + random() * 0.12), c: over > 0.25 ? "#ffd9b0" : "#f3f8fb", grow: 1 }), life: 13 });
    if (kind !== (over > 0.5 ? "night" : "day")) { kind = over > 0.5 ? "night" : "day"; tone(); seen(kind); }
  }
  function landed() { const src = ride.src, P = src.pair, k = want ? "night" : "day"; kind = k; if (skies[k].flock !== src) skies[k].flock.take(src.leave()); P.guided = false; P.grow = P.wg = 1; skies[k].flock.fit(P); P.vx = P.vy = 0; ride = null; for (const q of ["day", "night"]) skies[q].sky.haste(1); finish2(); }
  function finish2() { mode = ""; off2(); climb.strip.remove(); climb.rush.remove(); tone(); view.dataset.sky = kind; scene(); run(); opened(); if (still()) { stop(); skies[kind].flock.advance(0, t); skies[kind].sky.shine(0); draw(); } else go(); arrived("sky", kind); }

  // A click on the sky itself: a cloud gives, a star falls, and on the blue the wind gets up
  function poke(k, x, y) {
    const { sky, flock, events } = skies[k];
    if (still() || events.poke(x, y)) return;
    if (k === "night") { if (y < sky.crest(x)) { sky.shoot(x, y); sfx("shiny"); } else { fx.spray(6, (i, q, r) => ({ x, y, vx: (q - 0.5) * 3, vy: -1.6 - r, g: 0.22, ch: "#", c: ["#6a6f8c", "#a8aebf", "#474b62"][i % 3], size: 11 + r * 6, life: 18 })); sfx("knock"); } return; }
    const I = sky.islands.slice().reverse().find((o) => o.hit(x, y));
    if (I || y > A.H * 0.84) { I?.push(9); flock.puffs(x, y, 8, A.H * 0.11); sfx("pop"); for (const m of flock.all) if (m.kind === "sit" && sky.islands[m.isle] === I && !m.act && !m.held) m.vsq -= 0.16; return; }
    sfx("glide"); for (let i = 0; i < 26; i++) sky.streak(x + (random() - 0.5) * 60, y + (random() - 0.5) * 26, 5);
    fx.spray(6, (i, q, r) => ({ x, y, vx: 2.4 + r * 3, vy: (q - 0.5) * 1.8, drag: 0.96, sway: i, prop: "puff", wide: A.H * (0.02 + r * 0.02), c: "#ffffff", life: 26, grow: 1 }));
    for (const m of flock.all) if (m.kind === "drift") { const d = hypot(m.x - x, m.y - y); if (d < A.H * 0.5) { m.vx += ((m.x - x) / d) * 5; m.vy += ((m.y - y) / d) * 3; } }
  }

  async function resize() {
    if (!ready) return; if (sizing) { again = true; return; }
    // (nothing moves until it's all the new size, and only one at a time)
    sizing = true; stop();
    do {
      again = false; size();
      for (const k of ["day", "night"]) { const Z = skies[k]; if (!Z?.fits) continue; Z.events.end(); await Z.sky.build(A.W, A.H); Z.flock.size(); Z.play.size(); await puffs(k); Z.fits = A.W + "x" + A.H; }
    } while (again);
    sizing = false;
    wall();
    if (mode) { if (mode === "over") { over = want; ride && landed(); } else { at = want; finish(); } } else if (at) { scene(); run(); draw(); if (!still() && !document.hidden) go(); }
  }
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); else if (at > 0 && !still()) go(); run(); });
  return {
    view, ground, make, up, down, cross, resize,
    pause() { if (still()) { if (!mode) { stop(); run(); if (at) draw(); } } else { run(); if (at > 0) go(); } },
    get high() { return at === 1 && !mode; }, get busy() { return !!mode; }, get kind() { return kind; }, get wants() { return mode === "over" ? "over" : want; }, get at() { return at; },
    // (for the tests: anywhere along the way, held still)
    async hold(k, a, name) { const Z = await make(k); stop(); if (!ride) { kind = k; const w = choose(k, name), P = Z.flock.welcome(w); P.key = w.key; P.wild = k; P.th = P.h; ride = { key: w.key, box: w.box, to: { x: P.x, y: P.y }, small: P.h / (P.tall * A.H), ...swoop(w, k, P) }; P.guided = true; hide(k, [w.key, "wooper"]); view.classList.add("on"); view.dataset.sky = k; } want = 1; mode = "up"; at = max(0, a); if (ride.swoop) ride.dive = a < 0 ? 1 + a : 1; for (let i = 0; i < 14; i++) { t += 0.4; fx.advance(0.4); Z.flock.advance(0.4, t); carry(); Z.sky.shine(0.4); Z.sky.float(t, 0.4); draw(); } scene(); },
    // (the same between the two skies, p of the way up)
    async holdOver(p, name) { for (const k of ["day", "night"]) await make(k); await wall(); stop(); if (mode !== "over") { kind = "day"; at = 1; const D = skies.day.flock, w = choose("day", name), P = D.welcome(w); P.wooper = w.wooper; view.classList.add("on"); D.clear(P); skies.night.flock.part(P.def); skies.night.flock.clear(P); ride = { a: { x: P.x, y: P.y }, b: skies.night.flock.spot(), start: 0, src: D }; P.guided = true; view.prepend(climb.strip, climb.rush); mode = "over"; want = 1; } over = p; fx.clear(); for (let i = 0; i < 16; i++) { t += 0.5; fx.advance(0.5); for (const k of ["day", "night"]) skies[k].flock.advance(0.5, t); across(); } for (const k of ["day", "night"]) { skies[k].sky.shine(0.5); skies[k].sky.float(t, 0.5); } scene(); draw(); },
    skies, get t() { return t; }, step(n) { for (let i = 0; i < n; i++) { t += 1; fx.advance(1); const F = skies[kind].flock; F.advance(1, t); skies[kind].events.advance(1, t); skies[kind].play.advance(1); skies[kind].play.step(); skies[kind].sky.float(t, 1); skies[kind].sky.shine(1); if (i < n - 1) { A.clear(); F.draw(); fx.draw(A); } } draw(); }, freeze() { stop(); },
  };
}
