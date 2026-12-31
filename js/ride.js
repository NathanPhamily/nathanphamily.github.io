// The pond tour: a minute's ride round everything. In close on WOOPER, over to the river, up to the stars,
// across to the clouds, down into the water, past the four projects and into the cave. It goes by the site's own
// ways of getting about (js/side.js, js/tide.js, js/deep.js, js/door.js), so what you see is the real thing.
// It moves on by itself, and Back, Next, Pause and the arrow keys work throughout; a scroll pauses it. The dive is
// another page, so where it's got to goes along in the address (?tour=5). With reduced motion it waits for Next
import { sfx } from "./sound.js";
import { WOOPER, loadCast } from "./cast.js";
import { town, prank } from "./town.js";

const root = document.documentElement, calm = matchMedia("(prefers-reduced-motion: reduce)"), hero = document.querySelector(".hero"), deep = document.querySelector("[data-deep]"), opener = document.querySelector("[data-ride]");
const { min, max, round, floor, sin, abs, PI } = Math, cl = (v, a = 0, b = 1) => max(a, min(b, v)), ease = (v) => v * v * (3 - 2 * v), lerp = (a, b, k) => a + (b - a) * k;
const send = (type, detail) => document.dispatchEvent(new CustomEvent(type, { detail }));

/* ---------- The way round ---------- */
// ms: how long it has, getting there included (a minute in all, with the page change). at: where it is, over the water [x, y] or
// under it, which stop of the dive
const STOPS = [
  { mark: "pond", ink: "#8fdcf0", ms: 5600, at: [0, 0], name: "Hi, I’m Nathan", get line() { return `I study computer engineering at ${prank() ? "Texas" : town().id === "tx" ? "Michigan, whatever this pond says" : "Michigan"}. My favorite Pokémon is Wooper, and this is Wooper’s pond.`; } },
  { mark: "peaks", ink: "#ffc78f", ms: 5900, at: [1, 0], get name() { return town().id === "tx" ? "Enchanted Rock" : "Huron Bend"; }, get line() { return `${town().id === "tx" ? "Next door to the pond" : "The river next door to the pond"}. The sky here follows the real weather in ${town().name}.`; }, show: "valley" },
  { mark: "star", ink: "#ffe27a", ms: 7000, at: [1, 1], get name() { return town().id === "tx" ? "McDonald Observatory" : "Observatory Hill"; }, get line() { return town().id === "tx" ? "UT’s telescopes, way out in West Texas. Keep an eye on those stars." : "Straight up from the river. Keep an eye on those stars."; }, show: "stars" },
  { mark: "cloud", ink: "#d6ecff", ms: 6200, at: [0, 1], get name() { return town().id === "tx" ? "Over Austin" : "Bell Tower Heights"; }, line: "Away from the computer I like swimming and soccer. I’ve refereed over 700 youth matches.", show: "clouds" },
  { mark: "drop", ink: "#7fd6f5", ms: 3900, at: [0, 0], name: "Hold your breath!", line: "Back down, and straight into the water.", leaves: true },
  { mark: "drop", ink: "#7fe6d8", ms: 3300, stop: 0, name: "Under the pond", line: "Four of my projects sank down here. Let’s go find them." },
  { mark: "gem", ink: "#ffd45e", ms: 4600, stop: 1, name: "This Pond", line: "The site you’re on, typed out in characters and drawn live in your browser." },
  { mark: "gem", ink: "#ffd45e", ms: 4600, stop: 2, name: "MICHILLION", line: "My unofficial daily trivia game about U-M. The rarer your answer, the more it scores." },
  { mark: "gem", ink: "#ffd45e", ms: 4600, stop: 3, name: "CALEB", line: "My team’s braking prototype. I designed the vote that keeps one bad sensor from slamming the brakes." },
  { mark: "gem", ink: "#ffd45e", ms: 4600, stop: 4, name: "ThermistorDAQ", line: "A circuit board I laid out for Michigan Supermileage. It reads a temperature sensor." },
  { mark: "door", ink: "#8fe8ff", ms: 7400, stop: 5, name: "Fusion cave", line: "Six Woopers live behind this door, each one mixed with another Pokémon.", cave: true },
];
const ALL = STOPS.reduce((n, s) => n + s.ms, 0), before = (i) => STOPS.slice(0, i).reduce((n, s) => n + s.ms, 0), DIVE = STOPS.findIndex((s) => s.stop === 0);

/* ---------- The box: where it is, the trail with WOOPER walking along it, and the keys ---------- */
const MARKS = {
  pond: ["..www..", ".wwwww.", "wwowwww", ".wwwww."], peaks: ["wwww...", "..wwww.", ".wwww..", "wwww..."], star: ["...w...", ".wwwww.", "..www..", ".w...w."], cloud: ["..ww...", ".wwwww.", "wwwwwww", "......."],
  drop: ["...w...", "..www..", ".wwwww.", "..www.."], gem: ["..www..", ".wwwww.", "..www..", "...w..."], door: [".wwwww.", "ww...ww", "ww.o.ww", "ww.o.ww"],
};
const svg = (rows) => `<svg viewBox="0 0 7 4" aria-hidden="true">${rows.map((r, y) => [...r].map((c, x) => (c === "." ? "" : `<path${c === "o" ? ' class="o"' : ""} d="M${x} ${y}h1v1h-1z"/>`)).join("")).join("")}</svg>`;
const KEYS = { back: "M6 1h2v10H6zM4 3h2v6H4zM2 5h2v2H2z", next: "M4 1h2v10H4zM6 3h2v6H6zM8 5h2v2H8z", pause: "M2 1h3v10H2zM7 1h3v10H7z", play: "M3 1h2v10H3zM5 2h2v8H5zM7 4h2v4H7z" };
const key = (k, name) => `<button type="button" data-ride-${k} aria-label="${name}"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="${KEYS[k]}"/></svg></button>`;

let box = null, words, name, typed, rest, said, walker, trail, i = -1, n = 0, held = false, raf = 0, last = 0, typing = 0, shown = false, over = false, far = 0, step = 0;

function make() {
  box = document.createElement("section"); box.className = "ride"; box.setAttribute("aria-label", "Pond tour");
  box.innerHTML = `<div class="ride__words"><p class="ride__name" aria-hidden="true"></p><p class="ride__line" aria-hidden="true"><span></span><s></s></p><p class="sr-only" aria-live="polite"></p></div>
    <div class="ride__trail" aria-hidden="true"><i class="ride__done"></i><ol>${STOPS.filter((s) => !s.leaves).map((s) => `<li style="--at:${(((before(STOPS.indexOf(s)) + s.ms * 0.5) / ALL) * 100).toFixed(2)}%;--ink:${s.ink}">${svg(MARKS[s.mark])}</li>`).join("")}</ol><canvas></canvas></div>
    <div class="ride__keys">${key("back", "Previous stop")}${key("pause", "Pause the tour")}${key("next", "Next stop")}<button type="button" class="ride__end" data-ride-end>End tour</button></div>`;
  const q = (s) => box.querySelector(s); words = q(".ride__words"); name = q(".ride__name"); typed = q(".ride__line span"); rest = q(".ride__line s"); said = q(".sr-only"); trail = q(".ride__trail"); walker = q("canvas");
  q("[data-ride-back]").onclick = () => go(i - 1, true); q("[data-ride-next]").onclick = () => go(i + 1, true); q("[data-ride-pause]").onclick = () => hold(!held); q("[data-ride-end]").onclick = () => leave();
  document.body.append(box);
  loadCast([WOOPER].filter((d) => !d.base)).then(face, () => {});
  if (calm.matches) q("[data-ride-pause]").hidden = true;
}
// WOOPER, as small as it reads
function face() {
  if (!WOOPER.base || !walker) return;
  const h = 42, d = min(3, max(2, devicePixelRatio || 1)), up = WOOPER.up || 0, k = h / (WOOPER.h + up), side = WOOPER.side || 0, w = round((WOOPER.w + side * 2) * k); walker.width = w * d; walker.height = h * d; walker.style.width = w + "px"; walker.style.height = h + "px";
  const g = walker.getContext("2d"); g.imageSmoothingQuality = "high"; g.scale(k * d, k * d); g.translate(side, up); WOOPER.draw(g, { t: 0, blink: false });
}
document.addEventListener("shinychange", face); document.addEventListener("coatchange", face);

function tell(s) {
  clearInterval(typing); name.textContent = s.name; box.style.setProperty("--ink", town().id === "tx" ? "#f8971f" : s.ink); said.textContent = `${s.name}. ${s.line}`;
  let k = calm.matches ? s.line.length : 0; const put = () => { typed.textContent = s.line.slice(0, k); rest.textContent = s.line.slice(k); }; put();
  words.classList.remove("is-new"); void words.offsetWidth; words.classList.add("is-new");
  if (k < s.line.length) typing = setInterval(() => { k += 2; put(); if (k % 4 === 0) sfx("text"); if (k >= s.line.length) clearInterval(typing); }, 30);
}
function hold(on) {
  held = on; const b = box.querySelector("[data-ride-pause]"); b.setAttribute("aria-label", on ? "Go on with the tour" : "Pause the tour"); b.querySelector("path").setAttribute("d", KEYS[on ? "play" : "pause"]); box.classList.toggle("is-held", on);
}
function pace(dt) {
  const s = STOPS[i], u = over ? 1 : (before(i) + min(n, s.ms)) / ALL, was = far; far += (u - far) * (1 - Math.exp(-dt / 180)); if (abs(u - far) < 0.0004) far = u;
  const w = trail.clientWidth, dx = abs(far - was) * w; step += min(dx * 0.32, 0.5); const hop = dx > 0.01 ? abs(sin(step)) * 5 : 0;
  walker.style.transform = `translate(${(far * w - walker.clientWidth / 2).toFixed(1)}px, ${(-hop).toFixed(1)}px) scaleX(${far < was - 1e-5 ? 1 : -1})`; trail.style.setProperty("--far", far.toFixed(4));
  [...trail.querySelectorAll("li")].forEach((li) => li.classList.toggle("is-on", far * 100 >= parseFloat(li.style.getPropertyValue("--at")) - 1.2));
}

/* ---------- In close on WOOPER, and out again ---------- */
const lens = [...(hero?.querySelectorAll(":scope > :is(canvas, .clouds, .pond-gloom)") || [])]; let view = 0, aim = null;
// (a phone held sideways has no room to go closer: it only moves up, clear of the strip)
function close(k) {
  if (!hero || !lens.length) return;
  if (k <= 0.001) { if (view) { for (const el of lens) el.style.transformOrigin = el.style.translate = el.style.scale = ""; delete root.dataset.close; } view = 0; aim = null; return; }
  const d = { list: [] }; send("riders", d); const b = d.wooper?.box; if (!aim && !b) return;
  const W = hero.clientWidth, H = hero.clientHeight; if (b) { const t = { x: b[0] + b[2] / 2, y: b[1] + b[3] / 2, h: b[3] }; aim = aim ? { x: lerp(aim.x, t.x, 0.06), y: lerp(aim.y, t.y, 0.06), h: aim.h } : t; }
  const low = innerHeight < 500 ? box?.offsetHeight || 0 : 0, z = low ? 1 : lerp(1, max(1.3, min(2.4, (0.44 * H) / aim.h)), k), x = lerp(W / 2, aim.x, k), y = lerp(H * 0.45, aim.y, k);
  view = z; root.dataset.close = "";
  for (const el of lens) { el.style.transformOrigin = "0 0"; el.style.translate = `${cl(W / 2 - x * z, W - W * z, 0).toFixed(1)}px ${(low ? min(0, (innerHeight - low + 72) / 2 - aim.y) * k : cl(H * 0.42 - y * z, H - H * z, 0)).toFixed(1)}px`; el.style.scale = z.toFixed(4); }
}
const zoomAt = (t) => (t < 1000 ? ease(cl(t / 1000)) : 1 - ease(cl((t - 3300) / 1900)));

/* ---------- From one to the next ---------- */
// (an address with the stop in it, for the other page)
const to = (page, k) => { const u = new URL(page, location.href); u.searchParams.set("tour", k + (held ? "-" : "")); return u.href; };
const above = (s) => !!s.at, here = (s) => above(s) === !!hero;
let leaving = false;
function dive(k) {
  if (leaving) return; leaving = true;
  const a = document.querySelector("[data-dive]"), href = to("projects.html?dive=combined", k); if (!a || calm.matches) { location.href = href; return; }
  const was = a.getAttribute("href"); a.href = href; a.click(); a.setAttribute("href", was);
}
function there(s) {
  if (s.at) { const [x, y] = s.at; return y ? root.dataset.high === "sky" && root.dataset.loft === (x ? "night" : "day") : !root.dataset.high && root.dataset.side === (x ? "vale" : "pond"); }
  return s.cave ? !!document.querySelector(".cave[data-ready]") : !root.classList.contains("tide-in") && swam;
}
let swam = false, tries = 0;
function travel(s) {
  if (s.at) return send("tour-go", { x: !!s.at[0], y: !!s.at[1] });
  swam = false; swim(s, i === DIVE ? 0 : 1700);
}
function swim(s, ms) {
  const mine = i, d = { stop: s.stop, ms: calm.matches ? 0 : ms, ready: false, done: () => { if (mine !== i || !box) return; swam = true; if (s.cave) send("tour-door"); } };
  send("tour-swim", d); if (!d.ready && ++tries < 100) setTimeout(() => { if (mine === i && box) swim(s, ms); }, 80);
}
function go(k, asked) {
  if (!box || leaving || k < 0) return;
  if (over && k < STOPS.length) { over = false; box.classList.remove("is-over"); box.querySelector(".ride__bye")?.remove(); }
  if (k >= STOPS.length) return finish();
  // (going back over the one that's only the way down)
  if (asked && STOPS[k].leaves && k < i) k--;
  const s = STOPS[k], cave = document.querySelector(".cave"); if (asked) sfx("trail");
  if (!here(s)) { if (above(s)) { leaving = true; location.href = to("index.html", k); } else { i = k; n = 0; dive(k); } return; }
  if (cave && !s.cave) { document.body.append(box); send("tour-out"); }
  i = k; n = 0; tries = 0; shown = false; close(0); tell(s); travel(s);
  box.querySelector("[data-ride-back]").disabled = k === 0;
}
function frame(now) {
  raf = requestAnimationFrame(frame); const dt = last ? min(60, now - last) : 0; last = now; if (!box || i < 0) return;
  const s = STOPS[i]; if (!over && !held && !document.hidden) n += dt; pace(dt);
  if (over || leaving) return;
  if (i === 0 && !calm.matches) close(there(s) ? zoomAt(n) : 0);
  if (!there(s)) return;
  if (!shown) { shown = true; if (s.show) send("tour-show", s.show); if (s.leaves) return dive(DIVE); }
  if (n >= s.ms && !held && !calm.matches) go(i + 1);
}

/* ---------- Starting, and the end of it ---------- */
export function start(k = 0, wait = false) {
  if (box) return;
  const p = document.querySelector("[data-pond]") && document.querySelector("[data-pause][data-state=paused]"); if (p && !calm.matches) p.click();
  root.dataset.touring = ""; const keys = opener?.matches(":focus-visible"); make(); box.classList.toggle("is-going", k > 0); hold(wait); far = before(k) / ALL; last = 0; raf = requestAnimationFrame(frame);
  if (!hero) scrollTo({ top: 0, behavior: "instant" });
  go(cl(k, 0, STOPS.length - 1)); box.querySelector(calm.matches ? "[data-ride-next]" : "[data-ride-pause]").focus({ preventScroll: true, focusVisible: !!keys });
}
function finish() {
  if (over) return; over = true; clearInterval(typing); hold(false); sfx("evolved"); tell({ ink: "#ffd45e", name: "That’s the whole pond!", line: "Thanks for coming along. Stay and play, or come say hi." }); box.classList.add("is-over");
  const bye = document.createElement("div"); bye.className = "ride__bye"; bye.innerHTML = `<button type="button" class="key key--gold">Stay here</button><button type="button" class="key" data-ride-dex>See my projects</button><a class="key" href="contact.html">Write to me</a>`;
  bye.firstChild.onclick = () => leave();
  // (they're on this page, so it's out of the cave and then the way there from the water)
  bye.querySelector("[data-ride-dex]").onclick = () => { leave(); send("tour-out"); setTimeout(() => { const a = document.querySelector(".dive-nav a[href='projects.html']"); a ? a.click() : (location.href = "projects.html"); }, calm.matches ? 0 : 420); };
  box.append(bye); bye.firstChild.focus({ preventScroll: true, focusVisible: false });
}
function leave() {
  if (!box) return; const b = box; box = null; cancelAnimationFrame(raf); clearInterval(typing); close(0); send("tour-stop"); delete root.dataset.touring; i = -1; over = false; sfx("back");
  b.classList.add("is-out"); setTimeout(() => b.remove(), calm.matches ? 0 : 240);
  (document.querySelector(".cave [data-cave-out]") || (root.dataset.side === "pond" && !root.dataset.high && opener) || document.querySelector(".side--back:not([inert])"))?.focus({ preventScroll: true });
}

// (the cave's over everything else, so it's told from in there)
document.addEventListener("cave", () => { if (!box) return; const c = document.querySelector(".cave"); const had = box.contains(document.activeElement) || !document.activeElement || document.activeElement === document.body || !!c?.contains(document.activeElement); (c || document.body).append(box); if (had) requestAnimationFrame(() => box?.querySelector("[data-ride-pause]")?.focus({ preventScroll: true, focusVisible: false })); if (!c && i >= 0 && STOPS[i].cave) leave(); });
addEventListener("keydown", (e) => {
  if (!box || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.("input, textarea, select") || document.querySelector("dialog[open]:not(.cave), :popover-open")) return;
  const act = { ArrowRight: () => !over && go(i + 1, true), ArrowLeft: () => go(over ? STOPS.length - 1 : i - 1, true), Escape: leave, ArrowUp: () => {}, ArrowDown: () => {} }[e.key];
  if (act) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) act(); }
}, true);
// (over the water a scroll would dive in; under it, it's a look round, and the tour waits)
addEventListener("wheel", (e) => { if (!box || e.ctrlKey || document.querySelector("dialog[open]:not(.cave)")) return; if (hero || over) { e.preventDefault(); e.stopPropagation(); } else if (!held && !document.querySelector(".cave")) { send("tour-still"); hold(true); } }, { passive: false, capture: true });

opener?.addEventListener("click", () => start());
const asked = new URLSearchParams(location.search).get("tour");
if (asked !== null && (hero || deep)) {
  const begin = () => {
    const u = new URL(location.href); u.searchParams.delete("tour"); history.replaceState(history.state, "", u);
    const k = parseInt(asked) || 0, wait = asked.endsWith("-");
    // (after the opening, if that's playing)
    let left = 60;
    const when = () => ((hero && root.dataset.met === undefined && left-- > 0) || root.dataset.greet !== undefined || root.classList.contains("way-in") ? setTimeout(when, 120) : here(STOPS[cl(k, 0, STOPS.length - 1)]) ? start(k, wait) : 0); setTimeout(when, hero ? 260 : 0);
  };
  if (document.prerendering) document.addEventListener("prerenderingchange", begin, { once: true }); else begin();
}
