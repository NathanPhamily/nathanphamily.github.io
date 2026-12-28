// CALEB's "Play it" page: a pencil rolls at the prototype, seen from above, and its braking rule
// decides when to brake. The three sensors take turns, 60 ms apart, as they did on the real one; each
// works out the pencil's speed from its last two readings and votes when a crash is less than the
// limit away; two votes brake. Shown in slow motion
import { createGrid } from "./ascii.js";
import { sfx } from "./sound.js";

const box = document.querySelector("[data-roll]");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const canvas = box.querySelector("canvas"), go = box.querySelector(".roll__go"), say = box.querySelector(".roll__say");
const lights = [...box.querySelectorAll(".roll__state span")], keys = [...box.querySelectorAll("[data-sensor]")];
const inputs = { speed: box.querySelector("[name=speed]"), time: box.querySelector("[name=time]") };
const NAMES = "ABC", MODES = ["working", "blocked", "false alarm"];
const START = 60, GAP = 0.06, SLOW = 4.5; // cm from the sensors, seconds between readings, times slower
const G = createGrid(canvas, ["text", "line", "gold", "red", "leaf", "foam", "cream"], { crisp: true, fontSize: (w) => (w < 420 ? 7.5 : w < 640 ? 9 : 10) });
const modes = [0, 0, 0];
let run = null, raf = 0, on = false;

// Working out a whole roll before it's shown: every reading, and how it ends
function plan(v, T) {
  const reads = [], votes = modes.map((m) => m === 2), seen = [0, 0, 0];
  let brake = null, monitor = votes.some(Boolean) ? 0 : null;
  if (votes.filter(Boolean).length >= 2) brake = { t: 0, d: START, by: votes.slice() };
  for (let n = 0; !brake; n++) {
    const t = n * GAP, i = n % 3, d = START - v * t;
    if (d <= 0) break;
    reads.push({ t, i, d });
    if (modes[i] !== 0) continue;
    monitor ??= t;
    votes[i] = ++seen[i] > 1 && d < v * T;
    if (votes.filter(Boolean).length >= 2) brake = { t, d, by: votes.slice() };
  }
  return { v, T, reads, monitor, brake, end: brake ? brake.t + 0.16 : START / v };
}

const pair = (by) => { const w = by.map((b, i) => b && NAMES[i]).filter(Boolean); return w.length > 2 ? "All three" : w.join(" and "); };
function verdict({ brake, T }) {
  const alarms = modes.filter((m) => m === 2).length, out = modes.filter((m) => m === 1).length;
  if (!brake) return out > 1 ? "Crash! With only one sensor working, two could never agree." : "Crash! It was moving too fast for two sensors to agree in time.";
  if (alarms > 1) return "It braked for nothing. Two false alarms are enough to fool the vote.";
  const saved = out + alarms === 1 ? ` even with sensor ${NAMES[modes.findIndex(Boolean)]} ${out ? "blocked" : "giving a false alarm"}` : "";
  return `Braked with ${Math.round(brake.d)} cm to spare${saved}. ${pair(brake.by)} agreed.`;
}

/* ---------- Drawing ---------- */
const PENCIL = ["^", "#", "#", "#", "#", "#", "@"];
function draw(t = 0) {
  if (!G.W || !G.cols) return;
  G.clear();
  const { INK, cols, rows } = G, small = cols < 70;
  const r = run?.plan, v = +inputs.speed.value, T = +inputs.time.value;
  const base = rows - 4, mid = Math.floor(base / 2), gapY = Math.max(3, Math.floor(base / 4));
  const left = small ? 9 : 17, right = cols - (small ? 7 : 14), px = (d) => Math.round(left + 1 + (d / START) * (right - left - 2));
  // The table: a ruler from the sensors out, and how far off a crash is "too soon" at this speed
  for (let x = left; x <= right; x++) G.put(x, base, "-", INK.line);
  for (let d = 0; d <= START; d += small ? 20 : 10) { G.put(px(d), base, "+", INK.line); G.text(px(d) - (d > 9 ? 1 : 0), base + 1, String(d), INK.line); }
  G.text(px(START) + 2, base + 1, "cm", INK.line);
  if (!small) G.text(right + 4, 0, "ramp", INK.line);
  const lim = Math.min(START, v * T), lx = px(lim);
  for (let y = 0; y < base; y++) if (y % 2 === 0) G.put(lx, y, ":", INK.red);
  if (!small || lim < 40) G.text(Math.min(lx + 2, right - 15), 0, "brake zone", INK.red);
  // The folded paper ramp
  const rw = cols - right - 1;
  for (let y = 1; y < base; y++) for (let x = 0; x < rw; x++) G.put(right + 1 + x, y, x === 0 ? "|" : (x + y) % 4 === 0 ? "/" : y === 1 || y === base - 1 ? "-" : " ", INK.line);
  // CALEB: a breadboard with the Arduino on it, and the three sensors along its edge
  const bw = left - 4;
  for (let y = mid - gapY - 1; y <= mid + gapY + 1; y++) {
    const edge = y === mid - gapY - 1 || y === mid + gapY + 1;
    for (let x = 0; x < bw; x++) G.put(x, y, edge ? "=" : x === 0 || x === bw - 1 ? "|" : (x + y) % 2 ? ":" : " ", edge || x === 0 || x === bw - 1 ? INK.text : INK.line);
  }
  if (!small) { G.row(2, mid - 1, " .-----. ", INK.leaf); G.row(2, mid, " |MEGA | ", INK.leaf); G.row(2, mid + 1, " '-----' ", INK.leaf); }
  const d = r ? Math.max(0, START - v * Math.min(t, r.brake ? r.brake.t : t) - (r.brake && t > r.brake.t ? Math.min(r.brake.d - 0.4, 3) * (1 - (1 - Math.min(1, (t - r.brake.t) / 0.16)) ** 2) : 0)) : START;
  const pen = Math.max(left + 1, px(d));
  modes.forEach((m, i) => {
    const y = mid + (i - 1) * gapY, voted = m === 2 || (r && r.reads.some((k) => k.i === i && k.t <= t && k.t >= GAP * 3 && k.d < v * r.T) && m === 0);
    G.text(bw, y, "[oo", m === 1 ? INK.line : voted ? INK.gold : INK.foam);
    G.put(bw + 3, y, m === 1 ? "X" : ")", m === 1 ? INK.red : voted ? INK.gold : INK.foam);
    G.put(bw + 1, y - 1, NAMES[i], voted ? INK.gold : INK.text);
    // (its last ping, on the way out and back)
    const k = r && m !== 1 && r.reads.filter((q) => q.i === i && q.t <= t).pop();
    if (!k || t - k.t > GAP * 1.6) return;
    const u = (t - k.t) / (GAP * 1.6), far = pen - left - 1, at = u < 0.5 ? u * 2 : 2 - u * 2;
    for (let j = 0; j < 3; j++) { const x = Math.round(left + at * far) - (u < 0.5 ? j * 2 : -j * 2); if (x > left - 1 && x < pen) G.put(x, y, u < 0.5 ? ")" : "(", INK.foam); }
  });
  // The pencil, rolling
  const h = Math.min(base - 1, gapY * 2 + 3), top = mid - (h >> 1), turned = Math.floor(d / 1.3) % 3;
  for (let j = 0; j < h; j++) {
    const c = j === 0 ? PENCIL[0] : j === h - 1 ? "@" : "|#|"[turned], ink = j === 0 ? INK.cream : j === h - 1 ? INK.red : INK.gold;
    G.put(pen, top + j, c, ink); if (j && j < h - 1) G.put(pen + 1, top + j, "#||"[turned], ink); else if (j) G.put(pen + 1, top + j, "@", ink);
  }
  const over = r && t >= r.end;
  if (over && !r.brake) for (const [x, y, c] of [[1, -2, "*"], [3, -1, "+"], [2, 1, "*"], [4, 2, "."], [3, 0, "BONK!"]]) G.text(pen + x + 1, mid + y, c, INK.red);
  G.render();
  const state = !r ? 0 : r.brake && t >= r.brake.t ? 2 : r.monitor != null && t >= r.monitor ? 1 : 0;
  lights.forEach((s, i) => s.classList.toggle("is-on", i === state));
}

/* ---------- Rolling ---------- */
function finish() {
  cancelAnimationFrame(raf); raf = 0;
  draw(run.plan.end + 0.01);
  say.textContent = verdict(run.plan);
  go.textContent = "Roll it again";
  run.done = true;
}
function roll() {
  cancelAnimationFrame(raf);
  run = { plan: plan(+inputs.speed.value, +inputs.time.value), from: 0, heard: 0 };
  say.textContent = "";
  if (calm.matches) { finish(); return; }
  const loop = (now) => {
    if (!on) { finish(); return; }
    run.from ||= now;
    const t = (now - run.from) / 1000 / SLOW, { plan: p } = run;
    while (run.heard < p.reads.length && p.reads[run.heard].t <= t) { if (run.heard++ % 3 === 0) sfx("echo"); }
    if (p.brake && t >= p.brake.t && !run.told) { run.told = true; sfx("stopped"); }
    if (t >= p.end) { if (!p.brake) sfx("knock"); finish(); return; }
    draw(t);
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
}

// Back at the top of the ramp, whenever something about it changes
function reset() {
  cancelAnimationFrame(raf); raf = 0; run = null;
  box.querySelector("[data-show=speed]").textContent = inputs.speed.value + " cm/s";
  box.querySelector("[data-show=time]").textContent = (+inputs.time.value).toFixed(2) + " s away";
  inputs.speed.setAttribute("aria-valuetext", inputs.speed.value + " centimeters per second");
  inputs.time.setAttribute("aria-valuetext", (+inputs.time.value).toFixed(2) + " seconds away");
  keys.forEach((b, i) => { b.dataset.mode = modes[i]; b.replaceChildren("Sensor " + NAMES[i], Object.assign(document.createElement("small"), { textContent: MODES[modes[i]] })); });
  say.textContent = "";
  go.textContent = "Roll the pencil";
  draw();
}
go.addEventListener("click", roll);
for (const input of Object.values(inputs)) input.addEventListener("input", reset);
keys.forEach((b, i) => b.addEventListener("click", () => { modes[i] = (modes[i] + 1) % 3; reset(); }));

const size = () => { G.readPalette(); G.resize(); if (run?.done) draw(run.plan.end + 0.01); else if (!raf) draw(); };
document.addEventListener("dex:page", (e) => {
  on = e.target.contains(box);
  if (!on) return;
  size();
  if (e.detail.chosen && !raf) roll();
});
addEventListener("resize", () => { if (on) size(); });
document.addEventListener("themechange", () => { if (on) size(); });
box.hidden = false;
reset();
document.fonts.load(`10px "JetBrains Mono"`).then(() => { if (on) size(); }, () => {});
