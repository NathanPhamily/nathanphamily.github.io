// CALEB's "Play it" page: a pencil rolls at the prototype, seen from above, and its braking rule
// decides when to brake. The three sensors take turns, 60 ms apart, as they did on the real one; each
// works out the pencil's speed from its last two readings and votes when a crash is less than the
// limit away; two votes brake. Shown in slow motion
import { sfx } from "./sound.js";

const box = document.querySelector("[data-roll]");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const canvas = box.querySelector("canvas"), go = box.querySelector(".roll__go"), say = box.querySelector(".roll__say");
const lights = [...box.querySelectorAll(".roll__state span")], keys = [...box.querySelectorAll("[data-sensor]")];
const inputs = { speed: box.querySelector("[name=speed]"), time: box.querySelector("[name=time]") };
const NAMES = "ABC", MODES = ["working", "blocked", "false alarm"];
const START = 60, GAP = 0.06, SLOW = 4.5; // cm from the sensors, seconds between readings, times slower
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

/* ---------- Drawing: the bench from above, on a cutting mat, everything at its real size on a wide screen ---------- */
const MONO = '"JetBrains Mono", ui-monospace, monospace', VOTE = "#ffd478", LINES = ["#f2b632", "#e4572e", "#3fa7d6", "#59cd90", "#f4f1e8", "#b07cd8"];
let W = 0, H = 0, L = 0, R = 0, mid = 0, gap = 0, cm = 1, lead = 13, small = false, back = null;
const px = (d) => L + d * cm;
function slab(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
const shadow = (c, color, blur, x = 0, y = 0) => { c.shadowColor = color; c.shadowBlur = blur * g.dpr; c.shadowOffsetX = x * g.dpr; c.shadowOffsetY = y * g.dpr; };
const g = Object.assign(canvas.getContext("2d"), { dpr: 1 });

function size() {
  const r = canvas.getBoundingClientRect();
  if (!r.width) return;
  g.dpr = Math.min(devicePixelRatio || 1, 2);
  W = r.width; H = r.height; small = W < 560;
  canvas.width = Math.round(W * g.dpr); canvas.height = Math.round(H * g.dpr);
  L = small ? 74 : 226; R = W - (small ? 62 : 176); cm = (R - L) / START;
  mid = (H - 26) / 2 + 4; gap = small ? 50 : 60;
  lead = (W - R - (small ? 26 : 44)) / cm;
  back = document.createElement("canvas"); back.width = canvas.width; back.height = canvas.height;
  bench(back.getContext("2d"));
}

// What never moves: the mat and its ruler, the paper ramp, the boards and their wires
function bench(c) {
  c.scale(g.dpr, g.dpr);
  const mat = c.createLinearGradient(0, 0, W, H);
  mat.addColorStop(0, "#17595a"); mat.addColorStop(1, "#0e4046");
  c.fillStyle = mat; c.fillRect(0, 0, W, H);
  c.lineWidth = 1;
  const every = small ? 5 : 1;
  for (let d = -40; d < 90; d += every) { const x = Math.round(px(d)) + 0.5; c.strokeStyle = `rgba(214,255,240,${d % 10 ? (d % 5 ? 0.045 : 0.1) : 0.2})`; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
  for (let k = -30; k < 30; k += every) { const y = Math.round(mid + k * cm) + 0.5; c.strokeStyle = `rgba(214,255,240,${k % 10 ? (k % 5 ? 0.045 : 0.1) : 0.2})`; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  // (the ruler, in centimeters from the sensors)
  c.fillStyle = "rgba(6,32,36,.62)"; c.fillRect(0, H - 24, W, 24);
  c.font = `600 12px ${MONO}`; c.textAlign = "center"; c.textBaseline = "middle";
  for (let d = 0; d <= START; d += small ? 5 : 1) { c.fillStyle = "#d9fff2"; c.fillRect(Math.round(px(d)), H - 24, 1, d % 10 ? (d % 5 ? 3 : 5) : 7); }
  for (let d = 0; d <= START; d += small ? 20 : 10) c.fillText(d + (d === START ? " cm" : ""), px(d), H - 9);

  // The folded paper ramp the pencil rolls down
  const rh = Math.min(H - 44, small ? 186 : 216), top = mid - rh / 2, end = W - (small ? 8 : 18);
  c.save(); shadow(c, "rgba(0,20,24,.55)", 14, 3, 6);
  c.fillStyle = "#f3efe4"; c.beginPath(); c.moveTo(R, top + 5); c.lineTo(end, top); c.lineTo(end - 3, top + rh); c.lineTo(R + 2, top + rh - 4); c.closePath(); c.fill(); c.restore();
  c.save(); c.clip();
  const slope = c.createLinearGradient(R, 0, end, 0);
  slope.addColorStop(0, "#cfc8b8"); slope.addColorStop(0.1, "#e2dccd"); slope.addColorStop(0.72, "#fbf8f0"); slope.addColorStop(0.74, "#d8d1c1"); slope.addColorStop(1, "#bdb5a4");
  c.fillStyle = slope; c.fillRect(R - 4, top, end - R + 8, rh);
  c.strokeStyle = "rgba(120,108,88,.28)"; c.beginPath(); c.moveTo(R, mid - rh * 0.17); c.lineTo(end, mid - rh * 0.19); c.moveTo(R, mid + rh * 0.2); c.lineTo(end, mid + rh * 0.18); c.stroke();
  c.restore();

  // The breadboards, with their holes and power rails
  const bh = gap * 2 + 64, by = mid - bh / 2, bx = small ? 8 : 16, bw = L - bx - 40;
  c.save(); shadow(c, "rgba(0,20,24,.55)", 12, 3, 6); slab(c, bx, by, bw, bh, 5, "#f1ede2"); c.restore();
  c.fillStyle = "#c8c2b2";
  for (let y = by + 9; y < by + bh - 5; y += 7) for (let x = bx + 8; x < bx + bw - 4; x += 7) c.fillRect(x, y, 2.4, 2.4);
  for (const [x, k] of [[bx + 3.5, "#d9483b"], [bx + bw - 4.5, "#3b78c9"]]) { c.fillStyle = k; c.fillRect(x, by + 6, 1.4, bh - 12); }
  if (small) return;
  // The Arduino Mega, and the chips the vote runs on
  c.save(); shadow(c, "rgba(0,10,20,.5)", 8, 2, 4); slab(c, bx + 14, mid - 74, 70, 148, 5, "#0d7f8c"); c.restore();
  slab(c, bx + 34, mid - 82, 26, 24, 2, "#c9ced4"); slab(c, bx + 37, mid - 79, 20, 18, 1, "#a4abb3");
  c.fillStyle = "#10262c"; c.fillRect(bx + 18, mid - 48, 6, 112); c.fillRect(bx + 74, mid - 48, 6, 112);
  c.fillStyle = "#c9a94f"; for (let y = mid - 45; y < mid + 62; y += 6) { c.fillRect(bx + 20, y, 2, 2); c.fillRect(bx + 76, y, 2, 2); }
  slab(c, bx + 36, mid - 14, 26, 26, 2, "#15191f"); c.fillStyle = "#3c444e"; c.fillRect(bx + 39, mid - 11, 3, 3);
  c.fillStyle = "#dffaff"; c.font = `700 12px ${MONO}`; c.fillText("MEGA", bx + 49, mid + 34);
  for (const y of [-52, -4, 44]) {
    c.fillStyle = "#aab0b8"; for (let k = 0; k < 7; k++) { c.fillRect(bx + 101, mid + y - 17 + k * 6, 3, 2.4); c.fillRect(bx + 124, mid + y - 17 + k * 6, 3, 2.4); }
    slab(c, bx + 104, mid + y - 20, 20, 44, 2, "#1b2028"); c.fillStyle = "#565f6b"; c.beginPath(); c.arc(bx + 114, mid + y - 15, 2, 0, 7); c.fill();
  }
  // Jumper wires, from each sensor to the Mega and from the Mega to the chips
  c.lineWidth = 2.6; c.lineCap = "round"; shadow(c, "rgba(0,0,0,.35)", 3, 1, 2);
  const wire = (x0, y0, x1, y1, sag, k) => { c.strokeStyle = LINES[k % LINES.length]; c.beginPath(); c.moveTo(x0, y0); c.bezierCurveTo(x0 - sag, y0 + sag * 0.5, x1 + sag, y1 - sag * 0.6, x1, y1); c.stroke(); };
  for (let i = 0; i < 3; i++) { const y = mid + (i - 1) * gap; wire(L - 24, y - 8, bx + 78, mid - 40 + i * 32, 26, i * 2); wire(L - 24, y + 8, bx + 126, mid - 58 + i * 48, 14, i * 2 + 1); }
  wire(bx + 100, mid - 40, bx + 78, mid + 52, 10, 3); wire(bx + 100, mid + 54, bx + 78, mid - 20, 12, 5);
  shadow(c, "transparent", 0);
}

// One HC-SR04 from above: a blue board and its two silver cans, facing the pencil
function sensor(i, voted, t) {
  const y = mid + (i - 1) * gap, m = modes[i], hot = voted && m !== 1;
  g.save(); shadow(g, "rgba(0,20,24,.6)", 6, 2, 4); slab(g, L - 26, y - 24, 9, 48, 2, "#2264bd"); g.restore();
  for (const s of [-12, 12]) {
    const can = g.createLinearGradient(0, y + s - 9, 0, y + s + 9);
    can.addColorStop(0, "#8d97a2"); can.addColorStop(0.35, "#f4f7fa"); can.addColorStop(1, "#77818c");
    slab(g, L - 17, y + s - 9, 16, 18, 2, can); slab(g, L - 4, y + s - 8, 4, 16, 1, "#39414b");
  }
  // (its light: amber when it votes to brake)
  g.save(); if (hot) shadow(g, VOTE, 14); g.fillStyle = m === 1 ? "#59636d" : hot ? VOTE : "#7fd8ff"; g.beginPath(); g.arc(L - 38, y, 10, 0, 7); g.fill(); g.restore();
  g.fillStyle = "#0c2630"; g.font = `700 13px ${MONO}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(NAMES[i], L - 38, y + 0.5);
  if (m === 1) { // (blocked: tape over both cans)
    g.save(); g.translate(L - 6, y); g.rotate(0.06); shadow(g, "rgba(0,0,0,.4)", 4, 1, 2); slab(g, -9, -27, 17, 54, 1, "#22262d"); g.restore();
    g.strokeStyle = "#ff8a76"; g.lineWidth = 2.6; g.lineCap = "round"; g.beginPath(); g.moveTo(L - 11, y - 5); g.lineTo(L - 1, y + 5); g.moveTo(L - 1, y - 5); g.lineTo(L - 11, y + 5); g.stroke();
  }
  if (m === 2) { // (a false alarm: it sees something that isn't there)
    g.strokeStyle = VOTE; g.lineWidth = 2; for (let k = 0; k < 3; k++) { g.globalAlpha = 0.9 - k * 0.25; g.beginPath(); g.arc(L - 4, y, 13 + k * 7 + (calm.matches ? 0 : (t * 26) % 7), -0.6, 0.6); g.stroke(); } g.globalAlpha = 1;
  }
}

// The pencil from above: a six-sided barrel, so its faces turn past as it rolls
function pencil(x, d, len, blur) {
  const r = small ? 6.5 : 8.5, top = mid - len / 2, turn = (d * cm) / r;
  if (blur) for (let k = 1; k < 5; k++) { g.globalAlpha = 0.13 - k * 0.025; slab(g, x - r + k * blur, top + 14, r * 2, len - 30, 3, "#ffd76a"); } g.globalAlpha = 1;
  g.save(); shadow(g, "rgba(0,18,22,.6)", 9, 5, 5); slab(g, x - r, top + 18, r * 2, len - 26, 3, "#d99a1c"); g.restore();
  for (let k = 0; k < 6; k++) {
    const a = turn + (k * Math.PI) / 3, b = a + Math.PI / 3, m = (a + b) / 2;
    if (Math.sin(m) < -0.2) continue;
    const x0 = Math.max(-r, Math.min(r, -Math.cos(a) * r)), x1 = Math.max(-r, Math.min(r, -Math.cos(b) * r)), light = 0.55 + 0.45 * Math.max(0, Math.sin(m - 0.5));
    g.fillStyle = `rgb(${255 * light | 0},${190 * light | 0},${56 * light | 0})`; g.fillRect(x + Math.min(x0, x1), top + 20, Math.abs(x1 - x0) + 0.3, len - 44);
    if (k === 0 && Math.abs(x1 - x0) > 3) { g.fillStyle = "#1c5a3a"; g.fillRect(x + (x0 + x1) / 2 - 1, top + len * 0.46, 2, len * 0.24); }
  }
  // (sharpened end, then the band and the eraser)
  g.fillStyle = "#eac79a"; g.beginPath(); g.moveTo(x - r, top + 21); g.lineTo(x - 2, top + 5); g.lineTo(x + 2, top + 5); g.lineTo(x + r, top + 21); g.closePath(); g.fill();
  g.fillStyle = "#2b2f36"; g.beginPath(); g.moveTo(x - 2.6, top + 7); g.lineTo(x, top); g.lineTo(x + 2.6, top + 7); g.closePath(); g.fill();
  slab(g, x - r, top + len - 26, r * 2, 12, 1, "#b9c2cb"); g.fillStyle = "#87919c"; g.fillRect(x - r, top + len - 23, r * 2, 1.6); g.fillRect(x - r, top + len - 19, r * 2, 1.6);
  slab(g, x - r, top + len - 14, r * 2, 13, 4, "#ee8f97");
}

function pill(text, x, y, fill, ink, align = "center") {
  g.font = `700 13px ${MONO}`; const w = g.measureText(text).width + 18, at = align === "left" ? x : align === "right" ? x - w : x - w / 2;
  slab(g, at, y - 13, w, 26, 6, fill); g.fillStyle = ink; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, at + w / 2, y + 0.5);
  return w;
}

function draw(t = null) {
  if (!W) return;
  const r = run?.plan, v = +inputs.speed.value, T = +inputs.time.value, idle = !r || t === null, now = idle ? 0 : t;
  const braked = !idle && r.brake && now >= r.brake.t, over = !idle && now >= r.end;
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(back, 0, 0); g.setTransform(g.dpr, 0, 0, g.dpr, 0, 0);
  // Where a crash is less than the limit away, at this speed
  const lim = Math.min(START, v * T), edge = px(lim), zone = g.createLinearGradient(L, 0, edge, 0);
  zone.addColorStop(0, `rgba(255,98,72,${braked ? 0.95 : 0.62})`); zone.addColorStop(1, `rgba(255,98,72,${braked ? 0.5 : 0.24})`);
  g.save(); g.beginPath(); g.rect(L, 0, edge - L, H - 24); g.clip(); g.strokeStyle = zone; g.lineWidth = 5; g.beginPath();
  for (let x = L - H; x < edge; x += 17) { g.moveTo(x, H - 24); g.lineTo(x + H - 24, 0); } g.stroke(); g.restore();
  g.strokeStyle = "#ff9c88"; g.lineWidth = 2; g.setLineDash([7, 6]); g.beginPath(); g.moveTo(edge, 0); g.lineTo(edge, H - 24); g.stroke(); g.setLineDash([]);
  // The pencil's distance: down the ramp, across the mat, then stopping short
  let d;
  if (idle) d = START + lead;
  else if (now < 0) { const k = now / r.lead; d = START + lead * k * k; }
  else d = Math.max(0, START - v * Math.min(now, r.brake ? r.brake.t : now) - (r.brake && now > r.brake.t ? Math.min(r.brake.d - 0.4, 3) * (1 - (1 - Math.min(1, (now - r.brake.t) / 0.16)) ** 2) : 0));
  const len = Math.min(H - 52, small ? 140 : Math.max(118, 17.5 * cm)), rad = small ? 6.5 : 8.5, pen = Math.max(L + rad, px(d) + (idle || now < 0 ? 0 : rad * Math.min(1, now * 8)));
  // The pings: out from the sensor, then the echo back
  if (!idle) for (let i = 0; i < 3; i++) {
    const k = modes[i] !== 1 && r.reads.filter((q) => q.i === i && q.t <= now).pop();
    if (!k || now - k.t > GAP * 1.6) continue;
    const u = (now - k.t) / (GAP * 1.6), y = mid + (i - 1) * gap, far = pen - rad - L, out = u < 0.5, reach = (out ? u * 2 : (u - 0.5) * 2) * far;
    g.lineWidth = 2.6; g.lineCap = "round"; g.strokeStyle = out ? "#a8ecff" : VOTE;
    for (let j = 0; j < 4; j++) { const q = reach - j * 9; if (q < 5 || q > far) continue; g.globalAlpha = 0.95 - j * 0.22; const a = Math.min(0.55, 16 / Math.max(q, 20) + 0.08); g.beginPath(); if (out) g.arc(L, y, q, -a, a); else g.arc(pen - rad, y, q, Math.PI - a, Math.PI + a); g.stroke(); }
    g.globalAlpha = 1;
  }
  const votes = modes.map((m, i) => m === 2 || (!idle && m === 0 && r.reads.some((k) => k.i === i && k.t <= now && k.t >= GAP * 3 && k.d < v * r.T)));
  if (over && r.brake) { // (how much room was left)
    const y = mid + gap / 2, a = L + 5, b = pen - rad - 5;
    if (b - a > 26) { g.strokeStyle = "#fff"; g.lineWidth = 2; g.beginPath(); g.moveTo(a, y); g.lineTo(b, y); for (const [x, s] of [[a, 1], [b, -1]]) { g.moveTo(x + 6 * s, y - 5); g.lineTo(x, y); g.lineTo(x + 6 * s, y + 5); } g.stroke(); }
    if (b - a > 84) pill(Math.round(r.brake.d) + " cm", (a + b) / 2, y, "#fff", "#10333a");
  }
  pencil(pen, d, len, !idle && !braked && !over ? Math.min(7, v / 16) : 0);
  modes.forEach((m, i) => sensor(i, votes[i], performance.now() / 1000));
  if (over && !r.brake) { // (it got through)
    g.save(); g.translate(pen + 4, mid); g.fillStyle = "#ffd34d"; g.beginPath(); for (let k = 0; k < 20; k++) { const q = k % 2 ? 15 : 36 + (k % 3) * 5, a = (k / 20) * Math.PI * 2; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); shadow(g, "rgba(0,0,0,.4)", 8, 2, 3); g.fill(); g.restore();
    pill("Crash!", pen + 46, mid, "#b3332a", "#fff", "left");
  }
  // What it knows about the pencil right now
  if (!idle && !over && now > GAP * 3 && !(small && d > 34)) { const left = d < 34 || small, x = pen + (left ? 1 : -1) * (rad + 12); pill(`${Math.round(d)} cm · ${(d / v).toFixed(2)} s`, x, 24, "#fff", "#10333a", left ? "left" : "right"); }
  else if (edge - L > 96) pill("Brake zone", edge - 8, 24, "rgba(120,24,16,.92)", "#fff", "right");
  if (braked) { g.strokeStyle = "#ff5640"; g.lineWidth = 6; g.globalAlpha = over ? 0.75 : 1; g.strokeRect(3, 3, W - 6, H - 6); g.globalAlpha = 1; pill("BRAKE", small ? L + 6 : L - 20, small ? H - 42 : 20, "#ff5640", "#2a0803", small ? "left" : "right"); }
  const state = idle ? 0 : braked ? 2 : r.monitor != null && now >= r.monitor ? 1 : 0;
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
  run.plan.lead = -(2 * lead) / run.plan.v; // (from a standstill at the top of the ramp)
  say.textContent = "";
  if (calm.matches) { finish(); return; }
  const loop = (now) => {
    if (!on) { finish(); return; }
    run.from ||= now;
    const { plan: p } = run, t = (now - run.from) / 1000 / SLOW + p.lead;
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

const show = () => { size(); if (run?.done) draw(run.plan.end + 0.01); else if (!raf) draw(); };
document.addEventListener("dex:page", (e) => {
  on = e.target.contains(box);
  if (!on) return;
  show();
  if (e.detail.chosen && !raf) roll();
});
addEventListener("resize", () => { if (on) show(); });
box.hidden = false;
reset();
document.fonts.load(`700 13px "JetBrains Mono"`).then(() => { if (on) show(); }, () => {});
