// MICHILLION's "Try one" page: one question from the real game, with its answers and points. The
// answer runs the game's own squirrel up State Street, as far as it's rare. (Nothing is saved or
// sent anywhere)
import { sfx } from "./sound.js";

const form = document.querySelector("[data-trivia]");
const input = form.querySelector("input"), canvas = form.querySelector("canvas"), said = form.querySelector(".trivia__said");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const TIERS = [
  ["Buckeye", 10, "Even Ohio got that one."], ["Campus Tour", 15, "They point it out on the tour."],
  ["Freshman", 30, "You’ve been here a semester."], ["Senior", 60, "You actually know this place."],
  ["Leaders and Best", 85, "Almost nobody says that."], ["One in a Michillion", 100, "The one 100-point answer."],
];
// (each line's answers score that tier; "|" is another way of saying the same one)
const ANSWERS = [
  "deer|white tailed deer,squirrel|fox squirrel,raccoon,bear|black bear",
  "wolf|gray wolf|wolves,coyote,moose,rabbit|cottontail,fox|red fox,skunk,chipmunk",
  "beaver,opossum|possum,elk,turkey|wild turkey,goose|canada goose|geese,bald eagle|eagle,groundhog|woodchuck,turtle,frog,duck",
  "porcupine,otter|river otter,muskrat,bat,owl,hawk,bobcat,snake,robin,heron,trout,badger,mouse|mice,mole",
  "mink,weasel,fisher,marten,loon,swan,snapping turtle,salamander,sandhill crane|crane,snowshoe hare|hare,shrew,vole,flying squirrel,osprey,sturgeon,pheasant,lynx,cougar,massasauga|massasauga rattlesnake",
  "wolverine",
].map((line) => line.split(",").map((a) => a.split("|")));

const plain = (s) => s.toLowerCase().normalize("NFD").replace(/[^a-z ]+/g, " ").replace(/\s+/g, " ").trim().replace(/^(an?|the) /, "");
function find(text) {
  const t = plain(text), forms = [t, t.replace(/s$/, ""), t.replace(/es$/, "")];
  const look = (same) => { for (const [tier, row] of ANSWERS.entries()) for (const names of row) if (names.some(same)) return { tier, name: names[0] }; return null; };
  // (then again a letter or two out, or two swapped, for a long enough word)
  const sorted = (w) => [...w].sort().join("");
  return look((n) => forms.includes(n)) || look((n) => n.length > 4 && forms.some((f) => apart(f, n) <= (n.length > 8 || sorted(f) === sorted(n) ? 2 : 1)));
}
// How many letters have to change to turn one word into the other
function apart(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) row = row.reduce((next, up, j) => { next.push(j ? Math.min(up + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1])) : i); return next; }, []);
  return row[b.length];
}

/* ---------- The street, a dot at a time ---------- */
// (in dots: where the picture starts, how much of it shows, the pavement, where 0 points stands and how far a point is)
const TOP = 8, TALL = 192, GROUND = 169, FROM = 190, STEP = 6, WIDE = 1040, SCORES = TIERS.map(([, p]) => p);
const FRAMES = { stand: [0, 5, 5], blink: [5, 1, 8], ready: [6, 4, 14], run: [10, 8, 18], skid: [18, 3, 12], cheer: [21, 6, 9], sad: [27, 4, 5], wave: [31, 4, 7], think: [35, 4, 4], swish: [39, 5, 9] };
const HOP = [0, 0, 0, 2, 0, 0, 0, 2], PAPER = ["#ffcb05", "#5fe0ff", "#ff85b8", "#7dff9a", "#fff6dc"];
const g = canvas.getContext("2d");
const load = (name) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `assets/michillion-${name}.webp`; });
let art = null, on = false, raf = 0, wide = 0, clock = 0;
let who = { at: 0, move: "stand", since: 0, to: 0, points: null }, camera = null, bits = [], next = 3;
const snow = Array.from({ length: 46 }, (_, i) => ({ x: (i * 97) % 520, y: (i * 53) % TALL, v: 7 + (i % 5) * 3 }));

function size() {
  const w = canvas.parentNode.clientWidth, dpr = devicePixelRatio || 1;
  if (!w) return;
  const s = Math.max(1, Math.round((w < 560 ? 1.5 : 2) * dpr)) / dpr; // (whole pixels to a dot, so every dot is the same size)
  wide = Math.ceil(w / s);
  canvas.width = wide; canvas.height = TALL;
  canvas.style.width = wide * s + "px"; canvas.style.height = TALL * s + "px";
  camera = null;
}
const move = (name) => { who.move = name; who.since = clock; };
const sprite = (n, x, y) => g.drawImage(art.squirrel, n * 60, 0, 60, 54, x - 31, y - 51, 60, 54);

function draw() {
  if (!art || !wide) return;
  const spot = FROM + who.at * STEP, aim = Math.max(0, Math.min(WIDE - wide, spot - wide * (wide < 300 ? 0.5 : 0.43)));
  camera = camera === null || calm.matches ? aim : camera + (aim - camera) * 0.16;
  const cam = Math.round(camera), x = Math.round(spot) - cam, [first, many, fps] = FRAMES[who.move];
  const frame = Math.floor((clock - who.since) * fps), n = first + (["ready", "skid"].includes(who.move) ? Math.min(many - 1, frame) : frame % many);
  g.imageSmoothingEnabled = false;
  g.drawImage(art.street, cam, TOP, wide, TALL, 0, 0, wide, TALL);
  // The scores painted on the road, lit once they're passed
  SCORES.forEach((p, i) => {
    const at = FROM + p * STEP - cam, lit = who.points !== null && who.at >= p - 0.01;
    if (at < -20 || at > wide + 20) return;
    g.fillStyle = lit ? "#ffd34d" : "#e9e0ff"; g.fillRect(at - 1, GROUND + 1, 2, 6);
    g.drawImage(art.squirrel, (i * 2 + +lit) * 30, 55, 30, 13, at - 15, GROUND + 9, 30, 13);
  });
  // The squirrel, and its reflection on the wet road
  const up = who.move === "run" ? HOP[frame % 8] : who.move === "cheer" ? [0, 3, 6, 6, 3, 0][frame % 6] : 0;
  g.save(); g.globalAlpha = 0.22; g.beginPath(); g.rect(0, GROUND + 7, wide, TALL); g.clip(); g.translate(0, 2 * GROUND + 8); g.scale(1, -1); sprite(n, x, GROUND - up); g.restore();
  g.fillStyle = "rgba(5,3,20,.45)"; g.fillRect(x - 13, GROUND, 24, 2);
  sprite(n, x, GROUND + 1 - up);
  // (its points, counting up over its head)
  if (who.points && (who.move === "run" || who.move === "skid")) { const text = "+" + Math.round(who.at); [...text].forEach((c, i) => g.drawImage(art.squirrel, (c === "+" ? 10 : +c) * 12, 68, 12, 12, Math.round(x - text.length * 5 + i * 10), GROUND - 66, 12, 12)); }
  for (const b of bits) { g.globalAlpha = Math.min(1, b.life * 2); g.fillStyle = b.ink; g.fillRect(Math.round(b.x - cam), Math.round(b.y), b.w, b.h); }
  g.globalAlpha = 0.75; g.fillStyle = "#eef3ff";
  for (const f of snow) g.fillRect(Math.round((((f.x + Math.sin(clock * 0.7 + f.v) * 5 - cam * 0.6) % 520) + 520) % 520), Math.round(f.y), 1, 1);
  g.globalAlpha = 1;
}

function tick(dt) {
  clock += dt;
  for (const f of snow) f.y = (f.y + f.v * dt) % TALL;
  for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += b.fall * dt; b.vx *= 1 - dt * 1.4; b.life -= dt; }
  bits = bits.filter((b) => b.life > 0 && b.y < TALL);
  const t = clock - who.since;
  if (who.move === "ready" && t > 0.28) move("run");
  else if (who.move === "run") {
    const was = who.at, k = Math.min(1, t / who.time);
    who.at = who.to * (k < 0.8 ? k * 1.09 : 0.872 + 0.128 * (1 - (1 - (k - 0.8) / 0.2) ** 2));
    if (SCORES.some((p) => was < p && who.at >= p && p < who.to)) sfx("cursor");
    if (Math.random() < dt * 22) bits.push({ x: FROM + who.at * STEP - 12, y: GROUND - 1, vx: -18, vy: -14, fall: 50, life: 0.4, w: 2, h: 1, ink: "#cfc6e8" });
    if (k === 1) move("skid");
  } else if (who.move === "skid" && t > 0.25) arrive();
  else if (["wave", "swish", "blink"].includes(who.move) && t > FRAMES[who.move][1] / FRAMES[who.move][2] * (who.move === "wave" ? 3 : 1)) move("stand");
  else if (who.move === "think" && t > 2.5) move("stand");
  else if (who.move === "stand" && clock > next) { move(["blink", "swish", "blink", "wave"][Math.floor(Math.random() * 4)]); next = clock + 2 + Math.random() * 3; }
}
function wake() {
  if (raf || !on || !art) return;
  let last = 0;
  const loop = (now) => {
    raf = 0;
    if (!on || document.hidden || calm.matches) return;
    if (now - last >= 15) { tick(Math.min(0.05, last ? (now - last) / 1000 : 0)); last = now; draw(); }
    raf = requestAnimationFrame(loop);
  };
  if (calm.matches) draw(); else raf = requestAnimationFrame(loop);
}

/* ---------- Answering ---------- */
let answer = null;
const line = (cls, text) => Object.assign(document.createElement("p"), { className: cls, textContent: text });
function tell(...lines) { said.replaceChildren(...lines); said.classList.toggle("is-up", lines.length > 0); }

// The end of a run: what it scored, and a little confetti for a good one
function arrive() {
  const { hit, name } = answer, [tier, points, words] = TIERS[hit.tier];
  who.at = points;
  move(points > 10 ? "cheer" : "stand");
  tell(line("trivia__points", "+" + points), line("trivia__tier", `${name}: ${tier}`), line("", words + (points < 100 ? " Can you find a rarer one?" : "")));
  sfx(points === 100 ? "caught" : "stamp");
  if (!calm.matches && points > 10) for (let i = 0; i < points * 1.4; i++) bits.push({ x: FROM + points * STEP + (Math.random() - 0.5) * 60, y: GROUND - 40, vx: (Math.random() - 0.5) * 190, vy: -60 - Math.random() * 130, fall: 170, life: 1.6 + Math.random(), w: 1 + (i % 3), h: 2, ink: PAPER[i % 5] });
}
form.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!input.value.trim()) { tell(line("trivia__tier", "Type an animal first.")); input.focus(); return; }
  const hit = find(input.value);
  answer = { hit, name: hit && hit.name[0].toUpperCase() + hit.name.slice(1) };
  form.dataset.tier = hit ? hit.tier : "none";
  who.at = 0; who.to = who.points = hit ? TIERS[hit.tier][1] : 0; who.time = 0.7 + who.to * 0.026;
  bits = [];
  input.select();
  if (!hit) {
    move("sad");
    tell(line("trivia__tier", "No points"), line("", "That one isn’t in this sample. Try another animal."));
    sfx("button");
  } else if (calm.matches || !art) arrive();
  else { tell(); move("ready"); sfx("button"); }
  if (calm.matches) draw(); else wake();
});
input.addEventListener("input", () => { if (["stand", "swish", "wave", "blink"].includes(who.move)) move("think"); });
for (const b of form.querySelectorAll("[data-try]")) b.addEventListener("click", () => { input.value = b.textContent; form.requestSubmit(); });

document.addEventListener("dex:page", (e) => {
  on = e.target.contains(form);
  if (!on) return;
  size();
  Promise.all([art || load("street"), art || load("squirrel")]).then(([street, squirrel]) => { art ||= { street, squirrel }; draw(); wake(); }, () => {});
});
document.addEventListener("visibilitychange", wake);
addEventListener("resize", () => { if (on) { size(); draw(); } });
form.hidden = false;
