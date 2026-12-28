// Echo Pond's replay, in This Pond's entry: the latest sonar ping from the home page (kept in
// localStorage as "echo"), redrawn as a small ASCII chart. With no ping yet, a labeled example.
// Clicking the chart sends a new ping from there, at a CHINCHOU hidden somewhere new (not saved)
import { sfx } from "./sound.js";

const box = document.querySelector("[data-echo]");
const grid = box.querySelector("pre");
const label = box.querySelector(".echo__label");
const result = box.querySelector("output");
const button = box.querySelector("[data-again]"), fresh = box.querySelector("[data-ping]");
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
const COLS = 48, ROWS = 11;
let timer = 0, sent = null;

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

// One frame of the chart, n ticks after the ping went out
function draw(rec, n) {
  const x0 = rec.left - (rec.w - rec.left) * 0.04, sx = (COLS - 1) / (rec.w - x0);
  const sy = (ROWS - 2) / Math.max(1, rec.floor - rec.top);
  const gx = (x) => Math.round((x - x0) * sx), gy = (y) => 1 + Math.round((y - rec.top) * sy);
  const cells = Array.from({ length: ROWS }, (_, r) => Array.from({ length: COLS }, (_, c) => (r === 0 ? [c % 3 ? "-" : "~", "water"] : [" ", ""])));
  const put = (c, r, ch, kind) => { if (r >= 0 && r < ROWS && c >= 0 && c < COLS) cells[r][c] = [ch, kind]; };

  const rc = gx(rec.rock[0]);
  put(rc - 1, 0, "/", "rock"); put(rc, 0, "^", "rock"); put(rc + 1, 0, "\\", "rock");

  // CHINCHOU's hidden path, up to now
  const upTo = Math.min(rec.path.length - 1, (rec.pre || 0) + Math.floor(n / 3));
  for (let i = 0; i <= upTo; i++) put(gx(rec.path[i][0]), gy(rec.path[i][1]), ".", "path");
  const done = n >= frames(rec);
  const hitNow = rec.hit && n >= rec.hit.n;
  if (!hitNow && !done) put(gx(rec.path[upTo][0]), gy(rec.path[upTo][1]), "o", "path");

  // The ring (it stops where it found CHINCHOU, in the still frame)
  const R = Math.min(n, frames(rec)) * rec.step;
  if (R > 0 && !(done && rec.hit)) {
    for (let a = 0; a < 6.283; a += 0.02) {
      const ca = Math.cos(a), r = gy(rec.o[1] + Math.sin(a) * R / 2);
      if (r < 1) continue;
      put(gx(rec.o[0] + ca * R), r, ca < -0.9 ? "(" : ca > 0.9 ? ")" : "~", "ring");
    }
  }
  if (rec.rockAt != null && n >= rec.rockAt) put(rc, 0, "^", "echo");
  if (hitNow) put(gx(rec.hit.x), gy(rec.hit.y), "*", "hit");
  if (done && rec.near) put(gx(rec.near.x), gy(rec.near.y), "x", "miss");
  put(gx(rec.o[0]), gy(rec.o[1]), "+", "you");

  grid.replaceChildren(...cells.map((row, r) => {
    const line = document.createElement("span");
    let run = null;
    for (const [ch, kind] of row) {
      if (!run || run.dataset.k !== kind) {
        run = document.createElement("span");
        run.dataset.k = kind;
        if (kind) run.className = "echo--" + kind;
        line.append(run);
      }
      run.textContent += ch;
    }
    if (r < ROWS - 1) line.append("\n");
    return line;
  }));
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
  const tile = (rec.w - rec.left) / COLS;
  const again = sent && !rec.hit ? " Try somewhere else." : "";
  const what = rec.hit
    ? `reached CHINCHOU ${secs(rec.hit.n)} s after it went out, and its lures lit up.`
    : `missed. CHINCHOU was about ${Math.max(1, Math.round(rec.near.gap / tile))} tiles past the ring when it faded.`;
  return (rec.example && !sent ? "In this example, the ping " : "Your ping ") + what + rock + again;
}

function show(play) {
  clearInterval(timer);
  const rec = latest();
  label.textContent = sent ? "Your ping" : rec.example ? "Example ping" : `Your latest ping, ${ago(rec.when)}`;
  button.textContent = rec.example && !sent ? "Replay the example" : "Replay my ping";
  const last = frames(rec);
  if (!play || reduce.matches) {
    draw(rec, last);
    // (cleared first, so pressing replay again is read out again)
    result.textContent = "";
    setTimeout(() => { result.textContent = tell(rec); }, play ? 60 : 0);
    return;
  }
  let n = 0;
  result.textContent = "";
  timer = setInterval(() => {
    draw(rec, n);
    if (n++ >= last) { clearInterval(timer); result.textContent = tell(rec); }
  }, 1000 / 12);
}

// Sending one: from where the chart was clicked, or anywhere for the button
function ping(c, r) {
  const x0 = 720 - 720 * 0.04, o = [Math.round(x0 + (c / (COLS - 1)) * (1440 - x0)), Math.round(707 + ((Math.max(1, r) - 1) / (ROWS - 2)) * 88)];
  const drift = Math.random() < 0.5 ? -2.6 : 2.6;
  sent = example(o, 800 + Math.random() * 560, 735 + Math.random() * 45, drift);
  sfx("sonar");
  show(true);
}
grid.addEventListener("click", (e) => {
  const a = grid.firstElementChild.getBoundingClientRect(), z = grid.lastElementChild.getBoundingClientRect();
  const c = ((e.clientX - a.left) / a.width) * COLS, r = ((e.clientY - a.top) / (z.bottom - a.top)) * ROWS;
  ping(Math.max(0, Math.min(COLS - 1, Math.floor(c))), Math.max(1, Math.min(ROWS - 1, Math.floor(r))));
});
fresh.addEventListener("click", () => ping(Math.floor(Math.random() * COLS), 2 + Math.floor(Math.random() * (ROWS - 3))));
button.addEventListener("click", () => show(true));
document.addEventListener("dex:page", (e) => { if (e.detail.chosen && e.target.contains(box)) show(true); });
window.addEventListener("pageshow", () => show(false));
window.addEventListener("storage", (e) => { if (e.key === "echo") show(false); });
show(false);
box.hidden = false;
