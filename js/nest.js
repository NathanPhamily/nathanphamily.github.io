// The babies' home, in the dome on the seabed. Each project has one: its egg waits here until it's
// clicked (or until it hatches in the Pokédex), and from then on it lives here, visit after visit.
// Clicking a baby makes it hop, wave and say something. js/deep.js tells it where the seabed is
import { PICHU, TOGEPI, AZURILL, loadCast, roll } from "./cast.js";
import { createGrid } from "./ascii.js";
import { sfx } from "./sound.js";

const KEY = "seabed-babies", SIZE = 130, FOOT = 116;
const SPOTS = { caleb: ["#e8604a", "#4aa3dc"], thermistordaq: ["#f0b83a", "#6a4a34"], "this-pond": ["#38a6e0", "#7fd2f0"], michillion: ["#f08aa8", "#8a5a48"] };
const HOME = [
  { id: "caleb", name: "TOGEPI", def: TOGEPI },
  { id: "thermistordaq", name: "PICHU", def: PICHU },
  { id: "this-pond", name: "AZURILL", def: AZURILL },
];
const HAPPY = { TOGEPI: "TOGEPI is happy to see you!", PICHU: "PICHU let off a tiny spark!", AZURILL: "AZURILL bounced on its tail!" };
const CRACK = 8, OPEN = 17, { sin, cos, PI } = Math;

// Who's hatched: kept here, and read from where earlier versions of the site kept it
function remembered() {
  const has = new Set(), read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  for (const k of [KEY, "hatched"]) { const v = read(k); if (Array.isArray(v)) for (const id of v) has.add(id); }
  const care = read("lantern-cove-care-v1")?.tasks || {};
  for (const h of HOME) if (care[h.name.toLowerCase()]?.length) has.add(h.id);
  return has;
}

function egg(g, st) {
  const { e, id } = st, spots = SPOTS[id], rock = st.rock ?? (e < 0 ? sin(st.t * 0.9) * (st.t % 60 < 9 ? 0.09 : 0) : sin(e * 1.7) * (0.08 + e * 0.012));
  g.save(); g.translate(65, FOOT); g.rotate(rock); g.translate(-65, -FOOT);
  const shell = (fill, grow = 0) => { g.beginPath(); g.moveTo(65, 30 - grow); g.bezierCurveTo(92 + grow, 30 - grow, 108 + grow, 72, 104 + grow, 92); g.bezierCurveTo(100, FOOT + 6 + grow, 30, FOOT + 6 + grow, 26 - grow, 92); g.bezierCurveTo(22 - grow, 72, 38 - grow, 30 - grow, 65, 30 - grow); g.closePath(); g.fillStyle = fill; g.fill(); };
  shell("#6b5a4e", 4); shell("#f4e6c4");
  g.save(); g.clip();
  g.fillStyle = "#d9c094"; g.beginPath(); g.ellipse(82, 104, 52, 30, -0.3, 0, PI * 2); g.fill();
  g.fillStyle = "#fffaea"; g.beginPath(); g.ellipse(48, 56, 11, 18, 0.35, 0, PI * 2); g.fill();
  [[72, 50, 9], [92, 74, 11], [52, 84, 12], [32, 74, 8], [76, 104, 9]].forEach(([x, y, r], i) => { g.fillStyle = spots[i % 2]; g.beginPath(); g.ellipse(x, y, r, r * 0.9, 0, 0, PI * 2); g.fill(); });
  if (e >= CRACK) {
    const n = Math.min(9, 2 + e - CRACK);
    g.beginPath(); for (let i = 0; i <= n; i++) g.lineTo(20 + i * 10, 76 + (i % 2 ? -7 : 5)); g.strokeStyle = "#4a3a34"; g.lineWidth = 5; g.stroke();
  }
  g.restore(); g.restore();
}

// (the egg as something a grid can draw, standing on its foot: here, and in the Pokédex's list)
export const EGG = { w: SIZE, h: SIZE, foot: FOOT, parts: [1], pad: 20, draw: egg };

export function createNest(view, G, { calm, say }) {
  const has = remembered(), deck = view.querySelector(".wrecks");
  const babies = HOME.filter((h) => document.getElementById(h.id)).map((h, i) => {
    const canvas = document.createElement("canvas"), key = document.createElement("button");
    deck.append(canvas);
    key.type = "button"; key.className = "nest"; key.hidden = true;
    const line = document.querySelector(`[data-hatchling="${h.name.toLowerCase()}"] .hatchling__say`)?.textContent.trim() || HAPPY[h.name];
    const b = { ...h, i, canvas, key, line, egg: !has.has(h.id), e: -1, hop: -1, wave: 0, bits: [], turn: 0, painted: -1, g: createGrid(canvas, ["line"], { letters: true, fontSize: () => (G.W < 760 ? 3 : 4) }) };
    key.addEventListener("click", () => tap(b));
    view.append(key); label(b);
    return b;
  });
  const talk = document.createElement("p");
  talk.className = "nest__say"; talk.setAttribute("role", "status"); talk.hidden = true;
  view.append(talk);
  let redraw = () => {}, speaker = null;
  function label(b) { b.key.setAttribute("aria-label", b.egg ? `Hatch the ${document.querySelector(`#front-${b.id} h2, #${b.id} h2`).firstChild.textContent.trim()} egg` : `Say hi to ${b.name}`); }
  function speak(b, line, ms = 3600) {
    speaker = b; talk.textContent = line; talk.hidden = false;
    clearTimeout(speak.t); speak.t = setTimeout(() => { talk.hidden = true; speaker = null; }, ms);
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify([...has])); } catch { /* storage blocked */ } }
  function born(b, loud) {
    if (!b.egg) return;
    b.egg = false; b.e = -1; b.hop = 0; b.wave = 26;
    has.add(b.id); save(); label(b);
    if (!loud) return;
    sfx("hatch"); speak(b, `Oh? ${b.name} hatched!`);
    if (!calm()) for (let i = 0; i < 16; i++) { const a = -PI * (0.05 + 0.9 * Math.random()); b.bits.push({ x: 0, y: -4, vx: cos(a) * (0.5 + Math.random()), vy: sin(a) * (0.5 + Math.random() * 0.5), c: "^'*/\\+"[i % 6], ink: [0xfff1cf, 0xffd66e, 0xffffff][i % 3], n: 12 + (i % 7) }); }
    document.dispatchEvent(new CustomEvent("hatched", { detail: { id: b.id, from: "nest" } }));
  }
  function tap(b) {
    if (b.egg) { if (calm()) { born(b, true); redraw(); } else if (b.e < 0) { b.e = 0; sfx("pop"); speak(b, "The egg is rocking...", 2200); } return; }
    b.turn++; b.hop = 0; b.wave = 26; b.spin = b.turn % 3 === 0 ? 12 : 0;
    sfx("pop"); speak(b, b.turn % 2 ? b.line : HAPPY[b.name]);
    if (!calm()) for (let i = 0; i < 5; i++) b.bits.push({ x: (i - 2) * 1.6, y: -7, vx: (i - 2) * 0.13, vy: -0.35 - (i % 2) * 0.15, c: "♥", ink: i % 2 ? 0xff9db4 : 0xffd0dc, n: 14, float: true });
    if (calm()) redraw();
  }
  // (one that hatched in the Pokédex has moved in by the time you're back)
  document.addEventListener("hatched", (e) => { if (e.detail.from !== "nest") { const b = babies.find((o) => o.id === e.detail.id); if (b) born(b); } });

  let row = 0;
  function layout(H) {
    const small = G.W < 760, cx = Math.round(G.cols * 0.36), r = Math.min(38, G.cols * 0.215), px = small ? 50 : Math.min(92, Math.max(66, G.W * 0.062));
    row = Math.round(H / G.ch) - 5;
    for (const b of babies) {
      b.s = px / SIZE; b.px = px; b.x = (cx + r * (small ? [-0.66, 0, 0.66] : [-0.68, -0.36, 0.5])[b.i]) * G.cw;
      Object.assign(b.canvas.style, { width: px * 1.4 + "px", height: px * 1.6 + "px", left: b.x - px * 0.7 + "px" });
      b.g.readPalette(); b.g.resize(); b.painted = -1;
      Object.assign(b.key.style, { width: Math.max(44, px * 0.9) + "px", height: Math.max(44, px) + "px" });
    }
  }
  const HOP = [0, 0.1, 0.2, 0.27, 0.3, 0.27, 0.2, 0.1, 0, 0.05, 0.08, 0.05, 0];
  function step() {
    for (const b of babies) {
      if (b.e >= 0 && ++b.e > OPEN) born(b, true);
      if (b.hop >= 0 && ++b.hop >= HOP.length) b.hop = -1;
      if (b.wave > 0) b.wave--;
      if (b.spin > 0) b.spin--;
      if (!b.egg && b.hop < 0 && Math.random() < 0.006) b.hop = 0;
      for (const p of b.bits) { p.x += p.vx; p.y += p.vy; if (!p.float) p.vy += 0.07; p.n--; }
      b.bits = b.bits.filter((p) => p.n > 0);
    }
  }
  function draw(top, tick) {
    const y = (row - Math.round(top / G.ch)) * G.ch + G.ch * 0.8, near = y < G.H + 40;
    for (const b of babies) {
      const live = near && (b.egg || b.def.base);
      b.canvas.style.visibility = live ? "" : "hidden";
      if (b.key.hidden === (y < G.H + 6)) b.key.hidden = !b.key.hidden;
      if (!live) continue;
      const w = b.px * 1.4, h = b.px * 1.6;
      b.canvas.style.transform = `translateY(${Math.round(y - h + b.px * 0.08)}px)`;
      b.key.style.transform = `translate(${Math.round(b.x - b.key.offsetWidth / 2)}px, ${Math.round(y - b.key.offsetHeight + 2)}px)`;
      if (b.painted === tick && !calm()) continue;
      b.painted = tick;
      const { g } = b, floor = h - b.px * 0.08;
      g.clear();
      if (b.egg) g.actor(EGG, w / 2 - b.px / 2, floor - FOOT * b.s, b.s, { t: tick + b.i * 21, e: b.e, id: b.id }, {});
      else {
        const d = b.def, s = (b.px * 0.92) / Math.max(d.w, d.h), up = HOP[Math.max(0, b.hop)] * b.px, sq = b.hop === 8 ? 0.9 : 1 + sin((tick + b.i * 9) * 0.16) * 0.016;
        g.actor(d, w / 2 - (d.w * s) / 2, floor - d.h * s - up, s, { t: tick + b.i * 13, blink: (tick + b.i * 17) % 53 < 2, wave: b.wave > 0, startle: b.hop >= 0 && b.hop < 4 }, { sy: sq, sx: 2 - sq, rot: b.spin ? (1 - b.spin / 12) * PI * 2 : 0, mid: !!b.spin, flip: b.i !== 2 });
      }
      g.sample(); g.render();
    }
    if (speaker && near) { const w = talk.offsetWidth; talk.style.transform = `translate(${Math.round(Math.max(10, Math.min(G.W - w - 10, speaker.x - w / 2)))}px, ${Math.round(y - speaker.px * 1.45 - talk.offsetHeight)}px)`; }
    talk.style.visibility = near ? "" : "hidden";
  }
  function front(top) {
    const y = row - Math.round(top / G.ch);
    for (const b of babies) for (const p of b.bits) G.putRgb(b.x / G.cw + p.x, y + p.y, p.c, p.ink);
  }
  loadCast(babies.map((b) => b.def).filter((d) => !d.base)).then(() => { for (const b of babies) roll(b.def); redraw(); });
  return { layout, step, draw, front, set redraw(f) { redraw = f; } };
}
