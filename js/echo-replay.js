// Echo Pond's replay, in This Pond's entry: the latest sonar ping from the home page (kept in
// localStorage as "echo"), shown again underwater. With no ping yet, a labeled example.
// Clicking the water sends a new ping from there, at a CHINCHOU hidden somewhere new (not saved)
import { sfx } from "./sound.js";
import { CHINCHOU, loadCast } from "./cast.js";

const box = document.querySelector("[data-echo]");
const canvas = box.querySelector("canvas"), g = canvas.getContext("2d");
const label = box.querySelector(".echo__label");
const result = box.querySelector("output");
const button = box.querySelector("[data-again]"), fresh = box.querySelector("[data-ping]");
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
const DOT = 2; // (two pixels to a dot)
let raf = 0, sent = null, on = false, W = 0, H = 0, back = null, shown = { rec: null, n: 0 };

// The rings spread twice as wide as they are deep, as on the pond
const reach = (o, x, y) => Math.hypot(x - o[0], (y - o[1]) * 2);

// A made-up ping in the same shape as a real one, worked out by the pond's own rule
function example(o = [930, 772], x = 1230, y = 760, drift = -2.6) {
  const rec = { example: true, w: 1440, top: 707, floor: 795, left: 720, o, rock: [936, 707], step: 10.8, max: 245, body: [60, 50], pre: 12, path: [], hit: null, near: null, rockAt: null };
  const at = (n) => [x + n * drift, y + Math.sin(n * 0.06) * 4];
  for (let n = -36; n < 0; n += 3) rec.path.push(at(n).map(Math.round));
  for (let n = 1; n * rec.step <= rec.max + rec.step; n++) {
    const R = n * rec.step, c = at(n);
    if (n % 3 === 0) rec.path.push(c.map(Math.round));
    if (rec.rockAt == null && reach(rec.o, ...rec.rock) <= R) rec.rockAt = n;
    if (!rec.hit && reach(rec.o, ...c) - rec.body[0] * 0.45 <= R) rec.hit = { n, x: Math.round(c[0]), y: Math.round(c[1]), R: Math.round(R) };
    if (R >= rec.max) {
      if (!rec.hit) rec.near = { x: Math.round(c[0]), y: Math.round(c[1]), gap: Math.round(reach(rec.o, ...c) - rec.body[0] * 0.45 - R) };
      break;
    }
  }
  return rec;
}

function latest() {
  if (sent) return sent;
  try {
    const rec = JSON.parse(localStorage.getItem("echo"));
    if (rec && rec.v === 1 && Array.isArray(rec.path) && rec.o) return rec;
  } catch { /* storage blocked */ }
  return example();
}

const frames = (rec) => Math.ceil(rec.max / rec.step);

/* ---------- The water ---------- */
// Where the ping's own measurements fall in the picture: its rings are round here, unless the pond
// was too deep to fit that way
function place(rec) {
  const x0 = rec.left - (rec.w - rec.left) * 0.04, sx = W / (rec.w - x0), top = H * 0.2;
  const sy = Math.min(2 * sx, (H * 0.94 - top) / Math.max(1, rec.floor - rec.top));
  return { x: (v) => (v - x0) * sx, y: (v) => top + (v - rec.top) * sy, sx, sy, top, x0 };
}
function size() {
  const w = canvas.clientWidth;
  if (!w) return;
  W = Math.round(w / DOT); H = Math.round(canvas.clientHeight / DOT);
  canvas.width = W; canvas.height = H;
  back = document.createElement("canvas"); back.width = W; back.height = H;
  const c = back.getContext("2d"), top = Math.round(H * 0.2), fill = (color, x, y, dx, dy) => { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), Math.round(dx), Math.round(dy)); };
  const fade = (y0, y1, ...stops) => { const k = c.createLinearGradient(0, y0, 0, y1); stops.forEach((v, i) => k.addColorStop(i / (stops.length - 1), v)); return k; };
  // Dusk over the hills
  fill(fade(0, top, "#6d6fb0", "#f0a987", "#ffd9a0"), 0, 0, W, top);
  for (const [h, color, a, b] of [[0.62, "#8a6a9c", 37, 90], [0.36, "#4d4a7c", 23, 61]]) for (let x = 0; x < W; x += 2) { const up = Math.round(top * h * (0.55 + 0.3 * Math.sin(x / a + a) + 0.2 * Math.sin(x / b))); fill(color, x, top - up, 2, up); }
  // The water, darker with depth, and light coming down through it
  fill(fade(top, H, "#2c8fb0", "#17608f", "#0c3466", "#081f45"), 0, top, W, H - top);
  for (let i = 0; i < 7; i++) { const x = ((i * 0.151 + 0.04) % 1) * W, w = 8 + (i % 3) * 7; c.fillStyle = fade(top, top + (H - top) * 0.8, "rgba(190,240,255,.17)", "rgba(190,240,255,0)"); c.beginPath(); c.moveTo(x, top); c.lineTo(x + w, top); c.lineTo(x + w - 26, H); c.lineTo(x - 44, H); c.fill(); }
  // The bottom: far rocks, sand, weed and a few stones
  for (const [h, color, a, b] of [[0.3, "#0f3a68", 31, 13], [0.16, "#0b2b54", 19, 47]]) for (let x = 0; x < W; x += 2) { const up = Math.round(H * h * (0.45 + 0.28 * Math.sin(x / a + b) + 0.22 * Math.sin(x / b + a))); if (up > 0) fill(color, x, H - up, 2, up); }
  for (let x = 0; x < W; x += 2) { const up = 9 + Math.round(3 * Math.sin(x / 27) + 2 * Math.sin(x / 11)); fill("#4b6a78", x, H - up, 2, up); fill("#6f8f92", x, H - up, 2, 1); if ((x * 7) % 11 < 2) fill("#3a5667", x, H - up + 4, 2, 1); }
  for (let i = 0; i * 37 < W; i++) { const x = i * 37 + ((i * 53) % 19); if (i % 3 === 1) { fill("#5d6d80", x, H - 15, 13, 6); fill("#8091a0", x + 1, H - 16, 9, 2); } }
}

// One moment of the ping, n ticks after it went out
function draw(rec, n, t = 0) {
  shown = { rec, n };
  if (!W) return;
  const P = place(rec), last = frames(rec), done = n >= last, hitNow = rec.hit && n >= rec.hit.n, ox = P.x(rec.o[0]), oy = P.y(rec.o[1]);
  g.globalAlpha = 1; g.drawImage(back, 0, 0);
  // Weed swaying on the bottom, and the light on the surface
  for (let i = 0; i * 23 < W; i++) {
    if (i % 4 === 2) continue;
    const x = i * 23 + ((i * 31) % 17), tall = 9 + ((i * 7) % 15);
    g.fillStyle = i % 2 ? "#2f8f76" : "#1f6e6c";
    for (let k = 0; k < tall; k++) g.fillRect(Math.round(x + Math.sin(t * 1.3 + i + k * 0.24) * k * 0.16), H - 8 - k, 2, 1);
  }
  const wave = (x) => Math.round(P.top + Math.sin(x / 15 + t * 1.7) * 1.2);
  for (let x = 0; x < W; x += 2) { g.fillStyle = "#c9f3ff"; g.fillRect(x, wave(x), 2, 1); if (Math.sin(x / 6 - t) > 0.4) { g.fillStyle = "rgba(200,243,255,.4)"; g.fillRect(x, wave(x) + 3, 2, 1); } }
  const rock = P.x(rec.rock[0]), lit = rec.rockAt != null && n >= rec.rockAt ? Math.max(0, 1 - (n - rec.rockAt) / 7) : 0;
  [[-13, 3, 26, 9], [-10, -3, 20, 7], [-6, -8, 13, 6]].forEach(([x, y, w, h], i) => { g.fillStyle = ["#46546c", "#66758c", "#8b99ab"][i]; g.fillRect(Math.round(rock + x), Math.round(P.top + y), w, h); });
  g.save(); g.beginPath(); g.rect(0, P.top, W, H); g.clip();
  const ring = (x, y, r, color, w, a) => { if (r <= 0 || a <= 0) return; g.globalAlpha = a; g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.ellipse(x, y, r * P.sx, (r / 2) * P.sy, 0, 0, 7); g.stroke(); };
  // The ring going out (left where it found CHINCHOU, once it's over), and what comes back
  const R = (done && rec.hit ? rec.hit.n : Math.min(n, last)) * rec.step, fading = done && !rec.hit ? 0.3 : 1 - 0.45 * (R / rec.max);
  if (n > 0) for (let k = 0; k < 3; k++) ring(ox, oy, R - k * 13, k ? "#8fe3ff" : "#e6fbff", k ? 1.5 : 2.5, fading * (1 - k * 0.36));
  if (lit) ring(rock, P.top, (1 - lit) * 60, "#ffe2a8", 2, lit);
  if (hitNow && !done) ring(P.x(rec.hit.x), P.y(rec.hit.y), (n - rec.hit.n) * rec.step, "#ffd34d", 2, Math.max(0, 1 - (n - rec.hit.n) / 9));
  g.restore();
  // CHINCHOU, only bubbles until it's found
  const upTo = Math.min(rec.path.length - 1, (rec.pre || 0) + Math.floor(n / 3)), found = hitNow || (done && rec.near);
  for (let i = Math.max(0, found ? 0 : upTo - 9); i <= upTo; i++) { const [x, y] = rec.path[i]; g.globalAlpha = 0.35 + 0.4 * (i / upTo); g.fillStyle = "#c9f3ff"; const s = 1 + (i % 3 === 0); g.fillRect(Math.round(P.x(x)), Math.round(P.y(y) - 4 - (i % 4)), s, s); }
  if (found) {
    const at = hitNow ? rec.hit : rec.near, x = P.x(at.x), y = Math.min(H - 20, Math.max(P.top + 16, P.y(at.y))) + Math.sin(t * 2) * 1.5, away = rec.path[rec.path.length - 1][0] > rec.path[0][0];
    if (hitNow) { const glow = g.createRadialGradient(x, y, 2, x, y, 46); glow.addColorStop(0, "rgba(255,226,130,.75)"); glow.addColorStop(1, "rgba(255,226,130,0)"); g.globalAlpha = 0.75 + 0.25 * Math.sin(t * 5); g.fillStyle = glow; g.fillRect(x - 46, y - 46, 92, 92); }
    if (CHINCHOU.base) { const k = 36 / CHINCHOU.w; g.save(); g.globalAlpha = hitNow ? 1 : 0.55; g.translate(x, y); g.scale(away ? -k : k, k); g.translate(-CHINCHOU.w / 2, -CHINCHOU.h / 2); g.imageSmoothingQuality = "high"; CHINCHOU.draw(g, { t: t * 12 }); g.restore(); }
  }
  // (and where the ping went out from)
  g.globalAlpha = 1; g.fillStyle = "#0b2148"; g.fillRect(Math.round(ox) - 4, Math.round(oy) - 4, 8, 8); g.fillStyle = "#ffd34d"; g.fillRect(Math.round(ox) - 3, Math.round(oy) - 3, 6, 6); g.fillStyle = "#fff"; g.fillRect(Math.round(ox) - 1, Math.round(oy) - 1, 2, 2);
}

function ago(when) {
  const m = Math.round((Date.now() - when) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hr ago`;
  const d = Math.round(h / 24);
  return d === 1 ? "yesterday" : `${d} days ago`;
}

function tell(rec) {
  const secs = (n) => (n / 12).toFixed(1);
  const rock = rec.rockAt != null ? ` The rock echoed at ${secs(rec.rockAt)} s.` : "";
  const again = sent && !rec.hit ? " Try somewhere else." : "";
  const what = rec.hit
    ? `reached CHINCHOU ${secs(rec.hit.n)} s after it went out, and its lures lit up.`
    : `missed. CHINCHOU was ${rec.near.gap < (rec.w - rec.left) / 12 ? "just" : "well"} past the ring when it faded.`;
  return (rec.example && !sent ? "In this example, the ping " : "Your ping ") + what + rock + again;
}

// It plays through once at the pond's own speed, 12 ticks a second, then the water keeps moving
let from = 0, told = true;
function run() {
  if (raf || !on || document.hidden || reduce.matches) return;
  let before = 0;
  const loop = (now) => {
    raf = 0;
    if (!on || document.hidden || reduce.matches) return;
    raf = requestAnimationFrame(loop);
    if (now - before < 30) return;
    before = now; from ||= now;
    const rec = shown.rec, last = frames(rec), n = told ? last : ((now - from) / 1000) * 12;
    if (!told && n >= last) { told = true; result.textContent = tell(rec); }
    draw(rec, Math.min(n, last), now / 1000);
  };
  raf = requestAnimationFrame(loop);
}
function show(play) {
  const rec = latest(), last = frames(rec);
  label.textContent = sent ? "Your ping" : rec.example ? "Example ping" : `Your latest ping, ${ago(rec.when)}`;
  button.textContent = rec.example && !sent ? "Replay the example" : "Replay my ping";
  // (cleared first, so pressing replay again is read out again)
  result.textContent = "";
  told = !play || reduce.matches;
  if (told) setTimeout(() => { if (told) result.textContent = tell(rec); }, play ? 60 : 0);
  from = 0;
  draw(rec, told ? last : 0);
  run();
}

// Sending one: from where the water was clicked, or anywhere for the button
function ping(x, y) {
  const drift = Math.random() < 0.5 ? -2.6 : 2.6;
  sent = example([Math.round(x), Math.round(y)], 800 + Math.random() * 560, 735 + Math.random() * 45, drift);
  sfx("sonar");
  show(true);
}
canvas.addEventListener("click", (e) => {
  const r = canvas.getBoundingClientRect(), P = place(example());
  ping(P.x0 + (((e.clientX - r.left) / r.width) * W) / P.sx, Math.max(712, Math.min(795, 707 + (((e.clientY - r.top) / r.height) * H - P.top) / P.sy)));
});
fresh.addEventListener("click", () => ping(720 + Math.random() * 690, 720 + Math.random() * 65));
button.addEventListener("click", () => show(true));
document.addEventListener("dex:page", (e) => {
  on = e.target.contains(box);
  if (!on) return;
  size();
  (CHINCHOU.base ? Promise.resolve() : loadCast([CHINCHOU])).catch(() => {}).then(() => { if (on && !raf) draw(shown.rec, shown.n); });
  show(e.detail.chosen);
});
document.addEventListener("visibilitychange", run);
window.addEventListener("resize", () => { if (on) { size(); draw(shown.rec, shown.n); } });
window.addEventListener("storage", (e) => { if (e.key === "echo") show(false); });
show(false);
box.hidden = false;
