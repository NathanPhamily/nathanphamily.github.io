// The secret's scene (js/austin.js): one town evolving into the other, the way a Pokémon does. The page irises
// shut, the old town's tower turns white and trades places with the new one's faster and faster, and it comes out as
// the new one: the UT Tower lighting up burnt orange with a 28 in its windows, or Burton Tower back in the snow.
// B stops it, any other key or a click skips it. It runs on the real clock, so a slow machine draws fewer pictures
// of it and is done at the same moment. With reduced motion it's one still picture.
//
// THE REVEAL is the one part to swap for another: everything from the page being covered to the new town standing
// there. js/evolve-reveal.js has the one in use, and play(from, to, swap, { reveal }) takes any other. The clock,
// the lines, the keys, the sounds and the ending are in here and stay the same. A reveal is a function given S:
//   S.g, S.W, S.H    the scene's canvas, in cells (about 230 x 145, or 130 x 280 on a phone): paint every one, every time
//   S.mid, S.base    the column the towers stand on, and the row of the ground
//   S.A, S.B         the old town and the new: { ink, ink2, dark, tower, white }, the last two canvases of the tower as
//                    it stands and white all over, with its foot along the bottom
//   S.town(r)        paints the new town as it is r seconds after it came out, its tower lighting up included
//   S.T              when things happen, in seconds since play(): shut (the page is covered), pale (the tower starts to
//                    turn white), trade (the first swap), white, out, land (from here on it's S.town). T.out moves
//                    later on a machine that needs longer to change the page: read it each time, never copy it
// and gives back { jobs, draw(t), stopped(s, t) }:
//   jobs             (or none) functions to get it ready, each short enough to fit between two frames
//   draw(t)          the whole picture at t, from T.shut to T.land. From T.white to T.out it has to be one flat, still
//                    white, for that's when the page behind is changed. No more than three swaps, or flashes, a second
//   stopped(s, t)    the same, s seconds after B: the old tower popping back to normal
import { at, css, tower, shrink, board } from "./evolve-art.js?v=1257";
import { texas, michigan } from "./evolve-places.js?v=1257";
import { glow } from "./evolve-reveal.js?v=1257";
import { hide, hooked } from "./coats.js";
import { hat, horns } from "./hat.js";
import * as sound from "./sound.js";

const { min, max, round, floor, ceil, hypot, sqrt } = Math;
const { sfx } = sound;
const calm = matchMedia("(prefers-reduced-motion: reduce)"), root = document.documentElement;
const url = (to) => new URL(to, import.meta.url).href;

// Each town's own: its colours, and how it's lit when it's the one about to go
const SIDES = {
  mi: { id: "mi", name: "MICHIGAN", place: michigan, ink: [255, 203, 5], ink2: [120, 164, 236], dark: [7, 12, 30], how: { night: 0.2 }, guest: "wooper", move: "BLIZZARD", song: "victors", flip: true },
  tx: { id: "tx", name: "TEXAS", place: texas, ink: [226, 106, 10], ink2: [255, 255, 255], dark: [26, 32, 38], how: { night: 0.75, glow: 1 }, guest: "tauros", move: "HEAT\u00a0WAVE", song: "eyes", flip: true },
};
const TOTAL = 11.9, OPEN = 0.5, READ = 1.35, TYPE = 58; // (all of it, the page irising open, how long a line stays once it's typed, letters a second)

// Ready as soon as this file is: its look, whoever's coming to see, and the songs, if there are any
const look = document.querySelector('link[href*="evolve.css"]') || document.head.appendChild(Object.assign(document.createElement("link"), { rel: "stylesheet", href: url("../css/evolve.css?v=1257") }));
const dressed = look.sheet ? Promise.resolve() : new Promise((r) => { look.addEventListener("load", r); look.addEventListener("error", r); });
// (TAUROS in its burnt orange, as it is on the pond)
const dye = (c, hide_ = hide) => { const g = c.getContext("2d"), d = g.getImageData(0, 0, c.width, c.height), p = d.data; for (let i = 0; i < p.length; i += 4) if (p[i + 3]) [p[i], p[i + 1], p[i + 2]] = hide_(p[i], p[i + 1], p[i + 2]); g.putImageData(d, 0, 0); };
const guests = Object.fromEntries(Object.values(SIDES).map((s) => { const img = Object.assign(new Image(), { src: url(`../assets/pokemon/${s.guest}.png`) }); img.decode?.().catch(() => {}); return [s.guest, img]; }));
// (and WOOPER on its back, dressed for Austin: the horns behind, the hat in front)
const rider = guests.wooper;
function mounted(wide) {
  const c = board(475, 475), g = c.getContext("2d"), body = board(475, 475), b = body.getContext("2d");
  b.drawImage(rider, 0, 0); dye(body, hooked);
  g.translate(18, 60); g.scale(0.92, 0.92);
  for (const p of [horns(), null, hat()]) if (p) g.drawImage(p.canvas, p.bx + 22, p.by + 47); else g.drawImage(body, 0, 0);
  return shrink(c, wide, false);
}
let songs = null;
import("./songs.js").then((m) => (songs = m), () => {});
// (whatever they do, or can't, the scene goes on)
const song = (what, ...a) => { try { Promise.resolve(songs?.[what]?.(...a)).catch(() => {}); } catch { /* no song, then */ } };

let playing = false;
export const busy = () => playing;

const ICON = '<svg class="icon-speaker" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg><svg class="icon-mute" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/></svg>';

// Everything that depends on the size of the window: the canvas, the still pictures and what moves on them
function stage(A0, B0, T, when, reveal) {
  const px = max(2, floor(min(innerWidth / 124, innerHeight / 128))), W = ceil(innerWidth / px), H = ceil(innerHeight / px), c = board(W, H), g = c.getContext("2d");
  c.style.width = W * px + "px"; c.style.height = H * px + "px"; c.setAttribute("aria-hidden", "true");
  const base = round(min(H * 0.8, H - 124 / px)), high = min(H > W * 1.3 ? 112 : 84, base - 8), S = { g, W, H, px, base, high, mid: floor(W / 2), T, when, A: { ...A0 }, B: { ...B0 }, guestWide: round(min(46, W * 0.28)) * (B0.guest === "wooper" ? 0.84 : 1) | 0 };
  const place = B0.place(S), jobs = [() => { S.A.tower = tower(A0.id, high, A0.how); }, () => { S.A.white = tower(A0.id, high, { white: true }); }, () => { S.B.white = tower(B0.id, high, { white: true }); }, () => { S.B.tower = tower(B0.id, high, B0.how); }];
  let guest = null;
  const who = () => { const img = guests[B0.guest]; if (!guest && img.complete && img.naturalWidth) try { guest = shrink(img, S.guestWide, B0.flip); if (B0.guest === "tauros") { dye(guest); if (rider.complete && rider.naturalWidth) guest.rider = mounted(round(S.guestWide * 0.62)); } } catch { /* it couldn't be read: nobody comes, then */ } return guest; };
  S.town = (r) => { const t = r + T.out; place.draw(r, t - when.learn, t - when.last, who()); };
  const show = reveal(S);
  jobs.push(...(show.jobs || []), ...place.jobs, who);
  return {
    ...S, c, show, jobs,
    // As many jobs as fit in this many milliseconds (or all of them)
    work(ms = Infinity) { const t0 = performance.now(); while (jobs.length && performance.now() - t0 < ms) jobs.shift()(); return !jobs.length; },
    // A round hole with the page in it, with a rim
    hole(k, ink) {
      const cx = W / 2, cy = H / 2, r = k * (hypot(cx, cy) + 4), half = (r, y) => (r > Math.abs(y + 0.5 - cy) ? round(sqrt(r * r - (y + 0.5 - cy) ** 2)) : 0);
      if (r > 1) { g.fillStyle = ink; for (let y = 0; y < H; y++) { const w = half(r + 3, y); if (w) g.fillRect(round(cx) - w, y, w * 2, 1); } }
      for (let y = 0; y < H; y++) { const w = half(r, y); if (w) g.clearRect(round(cx) - w, y, w * 2, 1); }
    },
  };
}

// from, to: "mi" or "tx". swap() moves the site, called once while nothing of it can be seen. ending: one more line
// before it closes, said even if it's skipped. link: { href, text, newTab }, beside that line, which then waits for it.
// Resolves true if it went through, false if it was stopped
export function play(from, to, swap, { ending = "", link = null, reveal = glow } = {}) {
  if (playing) return Promise.resolve(false);
  playing = true;
  const A = SIDES[from], B = SIDES[to], start = performance.now(), more = ending ? 0 : 0.9;
  const T = { shut: 0.5, pale: 1.35, trade: 1.8, white: 4.1 + more, out: 4.55 + more, land: 6 + more }, when = { move: 99, learn: 99, last: 99 };
  const box = document.createElement("dialog"); box.className = "evolve"; box.dataset.side = from; box.setAttribute("aria-label", `${A.name} is evolving`); box.tabIndex = -1;
  // (dressed enough to start with, in case its stylesheet is still on its way)
  box.style.cssText = "position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;overflow:hidden;background:none";
  box.innerHTML = `<div class="evolve__keys" hidden><button type="button" data-stop>Stop <kbd>B</kbd></button><button type="button" data-skip>Skip</button><button type="button" data-sound>${ICON}</button></div><div class="evolve__box" hidden><p aria-hidden="true"><span></span><i></i></p><b class="evolve__more" aria-hidden="true">▼</b></div><p class="evolve__said" aria-live="polite"></p>`;
  const $ = (s) => box.querySelector(s), keys = $(".evolve__keys"), stopKey = $("[data-stop]"), skipKey = $("[data-skip]"), soundKey = $("[data-sound]"), talk = $(".evolve__box"), typed = $("span"), rest = $("i"), arrow = $(".evolve__more"), said = $(".evolve__said");
  let now = null, next = null, sized = 0, raf = 0, t = 0, away = 0, hid = document.hidden ? start : 0, seen = 0, drew = -1;
  let swapped = false, swappedAt = 0, steady = 0, settled = false, stopped = null, skipped = null, closing = null, waking = 0, closeAt = TOTAL - OPEN, covered = false, finish, script = [], line = null, blip = 0;
  const cues = new Set(), ended = new Promise((r) => (finish = r));
  const once = (name, when, f) => { if (t >= when && !cues.has(name)) { cues.add(name); f(); } };
  const cover = (on) => { if (on === covered) return; covered = on; if (on) root.dataset.evolving = ""; else delete root.dataset.evolving; };

  /* ---------- The lines, typed out ---------- */
  // Each one is typed in one go or two: [when it starts, how many letters are there when it's done, letters a second]
  const add = (text, ...runs) => { const l = { text, at: runs[0][0], runs, done: 0 }; let had = 0; for (const r of runs) { l.done = r[0] + (r[1] - had) / r[2]; had = r[1]; } script.push(l); return l; };
  function speak() {
    let l = null; for (const s of script) if (t >= s.at) l = s;
    if (!l) return;
    if (l !== line) { line = l; l.shown = -1; talk.hidden = false; said.textContent = l.text; if (l.last) offer(); }
    let n = 0, had = 0; for (const [a, upto, rate] of l.runs) { if (t >= a) n = min(upto, had + floor((t - a) * rate) + 1); had = upto; }
    if (n === l.shown) return;
    l.shown = n; typed.textContent = l.text.slice(0, n); rest.textContent = l.text.slice(n); arrow.hidden = n < l.text.length;
    if (t - blip > 0.075 && !calm.matches) { blip = t; sfx("text"); }
  }
  // The ones about the new town, once it's out: shared over what's left, so each stays long enough to be read
  function plan() {
    const old = `${B.name} forgot ${A.move}...`, lines = [`Congratulations! Your ${A.name} evolved into ${B.name}!`, `${old} and learned ${B.move}!`]; if (ending) lines.push(ending);
    const from = T.out + 0.3, room = (link ? 11.4 : closeAt) - from, letters = lines.join("").length, pause = 0.25, need = pause + lines.length * READ, rate = max(TYPE, letters / max(0.6, room - need)), spare = max(0, (room - need - letters / rate) / lines.length);
    let s = from;
    lines.forEach((text, i) => {
      const l = i === 1 ? add(text, [s, old.length, rate], [s + old.length / rate + pause, text.length, rate]) : add(text, [s, text.length, rate]);
      if (i === 1) { when.move = s; when.learn = l.done; }
      if (i === 2) { l.last = true; when.last = s; }
      s = l.done + READ + spare;
    });
    if (!ending) when.last = when.learn + 1.5;
    if (link) closeAt = (when.last < 99 ? when.last : s) + 8;
  }
  function offer() {
    if (!link || $(".evolve__link")) return;
    const a = Object.assign(document.createElement("a"), { className: "evolve__link", href: link.href, textContent: link.text }); if (link.newTab) { a.target = "_blank"; a.rel = "noopener"; }
    talk.append(a);
  }

  /* ---------- What there is to see ---------- */
  const clear = () => now.g.clearRect(0, 0, now.W, now.H);
  const dark = () => { now.g.fillStyle = css(A.dark); now.g.fillRect(0, 0, now.W, now.H); };
  function picture() {
    if (stopped !== null) now.show.stopped(t - stopped, t);
    else if (skipped !== null) { T.out = 0; when.move = when.learn = -9; when.last = skipped - 9; now.B && town(7 + t - skipped); }
    else if (t < T.land) now.show.draw(t);
    else now.town(t - T.out);
  }
  const town = (r) => { const was = T.out; T.out = t - r; now.town(r); T.out = was; };
  // (what's painted, put into the same characters as every other scene: js/scene.js)
  const print = window.scenes?.kit.make();
  function draw() {
    compose();
    if (!print || print.lost()) { now.c.style.visibility = ""; return; }
    if (!print.canvas.isConnected) { print.canvas.className = "evolve__print"; now.c.after(print.canvas); }
    now.c.style.visibility = "hidden"; print.fit(now.px); print.bold(0.85);
    const { g } = print, k = 2 * now.px * print.w / (2 * innerWidth); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.clearRect(0, 0, print.w, print.h); g.drawImage(now.c, 0, 0, now.W * k, now.H * k); print.show();
  }
  function compose() {
    if (t < T.shut && skipped === null) { clear(); dark(); now.hole(1 - at(t, 0, T.shut - 0.03), css(A.ink)); return; }
    picture();
    if (closing !== null) now.hole(at(t, closing, closing + OPEN), css(stopped !== null ? A.ink : B.ink)); else if (!waking) cover(true);
  }
  // The page is changed behind a picture that's been up for a frame already
  function move() { if (swapped) return; swapped = true; stopKey.hidden = true; keys.contains(document.activeElement) || box.focus({ preventScroll: true }); try { swap(); } finally { swappedAt = clock(); steady = 0; } }
  const clock = () => (performance.now() - start - away) / 1000;

  function tick() {
    raf = requestAnimationFrame(tick);
    if (document.hidden) return;
    const was = t; t = clock(); steady = t - was < 0.034 ? steady + 1 : 0;
    // (a window that's changed size is painted again beside the old picture, which stretches until it's ready)
    if (sized && performance.now() - sized > 140) { sized = 0; next = stage(A, B, T, when, reveal); }
    if (next && next.work(6)) { next.show.swaps = now.show.swaps; now.c.replaceWith(next.c); now = next; next = null; }
    if (!now.work(t < T.shut ? 4 : 6) && (t >= T.shut || skipped !== null)) now.work(t > T.pale || skipped !== null ? Infinity : 12);
    // The white is up: change the page, and wait in the white until it has caught its breath
    if (!swapped && stopped === null && (drew >= T.white || (skipped !== null && drew >= skipped))) move();
    if (swapped && !settled && (steady > 2 || t > swappedAt + 0.9)) settled = true;
    if (skipped === null && stopped === null && t >= T.white) {
      if (!settled) { const late = max(0, t + 0.02 - T.out); T.out += late; T.land += late; }
      else if (t >= T.out) once("out", T.out, () => { if (covered) root.dataset.evolving = "still"; box.dataset.side = to; plan(); song("sing", to === "mi" ? B.song : ""); });
    }
    cue(); draw(); drew = t; speak();
    if (closing !== null) { if (t >= closing + OPEN) done(); return; }
    // (the page is let go a moment before it's seen, so it has something new to show)
    if (!waking && t >= closeAt - (skipped !== null || stopped !== null ? 0 : 0.3) && (swapped || stopped !== null) && (settled || stopped !== null)) { waking = 1; cover(false); }
    else if (waking && ++waking > 3 && t >= closeAt) { closing = t; talk.hidden = keys.hidden = true; }
  }
  function cue() {
    if (stopped !== null || skipped !== null) return;
    if (t < T.white) for (const [n, s] of (now.show.swaps || []).entries()) once(`go${n}`, s, () => sfx("evolving"));
    // (going home, Texas's tune is still going when it starts, and runs down as the towers trade places)
    if (from === "tx") { once("tune", T.shut, () => songs?.playing() || song("sing", A.song, { from: 8 })); once("down", T.trade, () => { song("windDown", max(1.2, T.white - T.trade - 0.4)); label(); }); }
    if (!cues.has("out")) return;
    once("heard", T.out + 0.6, label);
    if (!songs) once("won", T.out + 0.5, () => sfx("evolved"));
    if (to === "tx") {
      once("sing", T.out + 0.35, () => song("sing", B.song)); once("bell", T.out + 1.65, () => sfx("bell"));
      for (let n = 0; n < 5; n++) once(`hoof${n}`, T.out + 1.4 + n * 0.27, () => sfx("hoof"));
    }
    if (when.learn < 99) once("learn", when.learn, () => sfx(to === "tx" ? "power" : "gust"));
  }

  /* ---------- Leaving early ---------- */
  function leave() { if (waking) return; closeAt = min(closeAt, t); if (!skipped && stopped === null) skipped ??= null; }
  function skip() {
    if (waking || closing !== null) return;
    song("hush");
    if (stopped !== null || skipped !== null || (line?.last && settled)) { closeAt = t; return; }
    skipped = t; T.land = 0; script = [];
    if (ending) { const l = add(ending, [t, ending.length, 400]); l.last = true; closeAt = t + (link ? 8 : 2.1); } else { closeAt = t; talk.hidden = true; if (link) { closeAt = t + 8; talk.hidden = false; typed.textContent = rest.textContent = ""; offer(); } }
    box.dataset.side = to; stopKey.hidden = true; if (swapped) settled = true;
  }
  function stop() {
    if (swapped || stopped !== null || skipped !== null || waking) return;
    if (t < T.shut || t >= T.white - 0.3) return t >= T.shut ? skip() : undefined;
    song("hush"); stopped = t; stopKey.hidden = true; script = []; const l = add(`Huh? ${A.name} stopped evolving!`, [t + 0.1, 99, TYPE]); l.runs[0][1] = l.text.length; closeAt = l.runs[0][0] + l.text.length / TYPE + READ + 0.2; sfx("stopped");
  }
  // Nothing of it stays: not the box, not the keys, not a page that thinks it's covered
  function done() {
    if (!playing) return;
    cancelAnimationFrame(raf); clearTimeout(still); clearTimeout(gone);
    for (const [on, type, f, how] of heard) on.removeEventListener(type, f, how);
    sound.giveBack("scene"); cover(false); box.close(); box.remove(); playing = false; finish(stopped === null);
  }
  // Only Skip and Esc skip it. Any other key or click (the Enter after the word, a click to look closer) just
  // hurries the end along, once it has changed
  const opened = performance.now(), meant = () => swapped && performance.now() - opened > 2500;
  function key(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || ["Tab", "Shift"].includes(e.key)) return;
    if (["Enter", " "].includes(e.key) && e.target.closest?.(".evolve__keys, .evolve__link")) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.repeat) return;
    if (e.key.toLowerCase() === "b" && !calm.matches) stop(); else if (e.key === "Escape" || meant()) (still ? shut : skip)();
  }
  const heard = [];
  const hear = (on, type, f, how) => { on.addEventListener(type, f, how); heard.push([on, type, f, how]); };
  let still = 0, gone = 0, shut = () => {};

  hear(window, "keydown", key, true);
  hear(window, "resize", () => { sized = performance.now(); });
  hear(document, "visibilitychange", () => { if (document.hidden) { hid = performance.now(); song("hush"); } else if (hid) { away += performance.now() - hid; hid = 0; } });
  // (leaving the page in the middle: it's not there when you come back)
  hear(window, "pagehide", () => { song("hush"); if (skipped !== null || cues.has("out")) move(); done(); });
  // The link is a real one. Going somewhere in this tab, the scene gets out of the way of it
  hear(window, "click", (e) => { if (!e.target.closest?.(".evolve__link")) return; song("hush"); if (link.newTab || e.ctrlKey || e.metaKey || e.shiftKey) { closeAt = t; if (still) shut(); } else setTimeout(done); }, true);
  hear(box, "cancel", (e) => { e.preventDefault(); (still ? shut : skip)(); });
  hear(box, "click", (e) => {
    e.stopPropagation();
    if (e.target.closest("[data-stop]")) stop(); else if (e.target.closest("[data-sound]")) mute(); else if (!e.target.closest(".evolve__link") && (e.target.closest("[data-skip]") || meant())) (still ? shut : skip)();
  });
  const heardNow = () => (sound.audible ? sound.audible() : sound.soundOn());
  const label = () => { const on = heardNow(); soundKey.setAttribute("aria-pressed", String(on)); soundKey.setAttribute("aria-label", on ? "Turn sound off" : "Turn sound on"); };
  let pressed = null; // (as it looked when they reached for it: the press itself is what lets the sound start)
  hear(box, "pointerdown", () => { pressed = soundKey.getAttribute("aria-pressed") === "true"; }, true);
  function mute() { const was = pressed ?? heardNow(); pressed = null; if (was) song("hush"); sound.setSound(!was); if (!was) sound.borrow("scene"); label(); }
  hear(document, "soundchange", () => label());

  now = stage(A, B, T, when, reveal);
  sound.borrow("scene");
  box.prepend(now.c); document.body.append(box); label();
  dressed.then(() => { keys.hidden = false; });
  box.showModal(); box.focus({ preventScroll: true });
  if (calm.matches) {
    // One still picture of where it's got to
    stopKey.hidden = true; skipKey.textContent = "Close"; box.classList.add("is-calm"); box.dataset.side = to; now.work(); t = 99; T.out = 0;
    const paint = () => { when.learn = when.last = 999; now.town(4.6); }; paint();
    guests[B.guest].decode?.().then(paint, () => {});
    hear(window, "resize", () => { const old = now; now = stage(A, B, T, when, reveal); now.work(); paint(); old.c.replaceWith(now.c); });
    const tell = (text, last) => { script = []; add(text, [0, text.length, 1e4]).last = last; speak(); };
    dressed.then(() => tell(`Congratulations! Your ${A.name} evolved into ${B.name}!`));
    // (the page is changed once the picture has faded in over it)
    gone = setTimeout(() => { cover(true); swapped || (swapped = true, swap()); gone = 0; }, 340);
    shut = () => { if (box.classList.contains("is-over")) return; clearTimeout(still); clearTimeout(gone); if (!swapped) { cover(true); swapped = true; swap(); } if (ending && !line?.last) { tell(ending, true); still = setTimeout(() => shut(), link ? 8000 : 2000); return; } box.classList.add("is-over"); cover(false); still = setTimeout(done, 300); };
    still = setTimeout(shut, ending ? 2600 : 5000);
  } else {
    const what = "What?", whole = `${what} ${A.name} is evolving!`;
    add(whole, [T.shut + 0.02, what.length, TYPE], [T.pale - 0.15, whole.length, TYPE]);
    raf = requestAnimationFrame(tick);
  }
  return ended;
}
