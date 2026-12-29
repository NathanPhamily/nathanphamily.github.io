// What pressing something does, on every page: characters off the control itself, a different set for
// each kind of button, and a sound to go with it. One small canvas a press, gone in half a second.
// With reduced motion a press only dims for a moment. (The sinking and lighting up: css/buttons.css)
import { sfx } from "./sound.js";

const calm = matchMedia("(prefers-reduced-motion: reduce)"), root = document.documentElement;
const CW = 8, CH = 13, REACH = 74;
const GOLD = "#f9d26d", CREAM = "#fff8e7", FOAM = "#a9e4f2", BLUE = "#5fb4ea", RED = "#f0806a", LEAF = "#9be07e";
const DAY = { [GOLD]: "#9a6200", [CREAM]: "#17324a", [FOAM]: "#1f6f94", [BLUE]: "#1c5f9c", [RED]: "#b03323", [LEAF]: "#2f7a22" };
const out = (u) => 1 - (1 - u) ** 3, rnd = (i, k = 0) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

// Each is drawn round the middle of the control: put(x, y, character, colour, how solid). w and h are
// half the control's size, px and py where it was pressed
const ART = {
  // a plate: blocks knocked off its edge, all the way round
  plate(put, u, w, h) {
    const d = 5 + out(u) * 20, X = w + d, Y = h + d, nx = Math.max(3, Math.round(w / 9)), ny = Math.max(1, Math.round(h / 13)), c = u < 0.3 ? "#" : u < 0.6 ? "+" : "·", on = 1 - u * u;
    for (let i = 0; i <= nx; i++) for (const s of [-1, 1]) put((i / nx * 2 - 1) * X, s * Y, c, i % 3 ? GOLD : CREAM, on);
    for (let i = 1; i <= ny; i++) for (const s of [-1, 1]) put(s * X, (i / (ny + 1) * 2 - 1) * Y, c, i % 2 ? GOLD : CREAM, on);
  },
  // a menu line: its cursor runs through to the far end
  menu(put, u, w) {
    for (let i = 0; i < 4; i++) { const v = out(Math.max(0, u * 1.35 - i * 0.1)); if (v > 0 && v < 1) put(-w + 14 + v * (2 * w - 8) - i * 9, 0, ">", i ? GOLD : CREAM, (1 - v) * 1.6 - i * 0.18); }
    for (const [x, y] of [[0, -9], [7, 0], [0, 9]]) if (u > 0.45) put(w + 6 + x + (u - 0.45) * 22, y, "-/\\"[y ? (y < 0 ? 1 : 2) : 0], GOLD, 2 - u * 2);
  },
  // a link: sparks along its line
  link(put, u, w, h) {
    const n = Math.min(9, 3 + Math.round(w / 16));
    for (let i = 0; i < n; i++) put(-w + ((i + 0.5) / n) * 2 * w, h * 0.7 + 4 + out(u) * (8 + rnd(i) * 14), "'.·"[i % 3], i % 2 ? GOLD : BLUE, 1 - u);
  },
  splash(put, u, w, h) {
    for (let i = 0; i < 15; i++) {
      const v = (i / 14 - 0.5) * 2, sp = 0.55 + rnd(i) * 0.45;
      put(v * (w * 0.5 + 46 * out(u)), -h * 0.4 - sp * 74 * u + 92 * u * u, u < 0.35 ? "o" : u < 0.7 ? "°" : "'", i % 3 ? FOAM : BLUE, 1.5 - u * 1.5);
    }
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) put(s * (w * 0.4 + 12 + out(u) * 34 + i * 8), h * 0.6 + 6, "~", BLUE, 1 - u);
  },
  bubbles(put, u, w, h) {
    for (let i = 0; i < 11; i++) { const v = u * 1.5 - rnd(i, 2) * 0.5; if (v > 0 && v < 1) put((rnd(i) - 0.5) * (w * 1.5 + 14) + Math.sin(v * 7 + i) * 4, h * 0.4 - v * 62, v < 0.35 ? "." : v < 0.75 ? "o" : "O", i % 3 ? FOAM : BLUE, 1.3 - v * 1.2); }
  },
  sonar(put, u) {
    for (let r = 0; r < 3; r++) { const v = u * 1.5 - r * 0.24; if (v <= 0 || v >= 1) continue; const R = 12 + out(v) * 52, n = Math.round(R / 2.6); for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; put(Math.cos(a) * R, Math.sin(a) * R, "·", r ? BLUE : FOAM, 1 - v); } }
  },
  rays(put, u) {
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283, c = Math.cos(a), s = Math.sin(a); for (let k = 0; k < 3; k++) { const R = 17 + out(u) * 14 + k * 8; put(c * R, s * R, "-\\|/"[i % 4], k ? GOLD : CREAM, 1.2 - u - k * 0.22); } }
  },
  stars(put, u) {
    for (let i = 0; i < 9; i++) { const a = i * 2.4, R = 16 + rnd(i) * 30, on = Math.sin(Math.min(1, Math.max(0, u * 1.6 - rnd(i, 3) * 0.6)) * Math.PI); put(Math.cos(a) * R, Math.sin(a) * R, on > 0.8 ? "*" : on > 0.4 ? "+" : "·", i % 3 ? CREAM : GOLD, on); }
  },
  waves(put, u, w) {
    for (let r = 0; r < 3; r++) { const on = Math.sin(Math.min(1, Math.max(0, u * 1.7 - r * 0.25)) * Math.PI); for (let y = -r - 1; y <= r + 1; y++) for (const s of [-1, 1]) put(s * (w + 4 + r * 10 - Math.abs(y) * 2.6), y * 9, y === 0 ? "|" : (y < 0) === (s > 0) ? "\\" : "/", r % 2 ? GOLD : BLUE, on); }
  },
  hush(put, u, w) {
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) put(s * (w + 26 - out(u) * 22 + i * 8), 0, s > 0 ? "<" : ">", RED, 1 - u);
  },
  talk(put, u, w, h) {
    for (let i = 0; i < 3; i++) put((i - 1) * 11, -h - 10 - Math.max(0, Math.sin(u * 7 - i * 0.8)) * 7, "o", i === 1 ? GOLD : CREAM, 1.4 - u * 1.3);
  },
  type(put, u, w, h) {
    ">_open".split("").forEach((c, i) => { if (u * 9 > i) put((i - 2.5) * CW, h + 12, c, i < 2 ? LEAF : CREAM, 1.7 - u * 1.6); });
  },
  drop(put, u, w, h) {
    for (let i = 0; i < 9; i++) { const v = u * 1.4 - rnd(i, 5) * 0.4; if (v > 0 && v < 1) put((i / 8 - 0.5) * 2 * w * 0.8, -h * 0.4 + v * (h + 48), v < 0.55 ? "|" : "v", i % 2 ? GOLD : CREAM, 1.3 - v * 1.2); }
    for (let i = -3; i <= 3; i++) put(i * CW, h + 40, "_", BLUE, 1 - u);
  },
  close(put, u) {
    for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283, R = (1 - out(u)) * 46 + 4; put(Math.cos(a) * R, Math.sin(a) * R, u < 0.5 ? "+" : "·", i % 2 ? RED : CREAM, 1 - u * 0.8); }
  },
  copy(put, u, w, h) {
    const d = out(u) * 15, rows = ["+----+", "| -- |", "| -- |", "+----+"];
    rows.forEach((r, j) => [...r].forEach((c, i) => { if (c !== " ") put((i - 2.5) * CW + d, -h - 40 + j * 11 - d * 0.5, c, i === 0 || i === 5 || j % 3 === 0 ? CREAM : GOLD, 1.5 - u * 1.5); }));
  },
  star(put, u) {
    for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283 + 0.3, R = 18 + out(u) * (i % 2 ? 34 : 20); put(Math.cos(a) * R, Math.sin(a) * R, u < 0.4 ? "*" : u < 0.7 ? "+" : ".", i % 2 ? GOLD : CREAM, 1 - u * u); }
  },
  mail(put, u, w, h) {
    const x = out(u) * 46, y = -h - 22 - Math.sin(u * 3) * 16;
    ["+-----+", "|\\   /|", "| \\_/ |", "+-----+"].forEach((r, j) => [...r].forEach((c, i) => { if (c !== " ") put(x + (i - 3) * CW, y + (j - 1.5) * 10, c, j % 3 ? CREAM : i % 2 ? RED : BLUE, 1.6 - u * 1.6); }));
    for (let i = 0; i < 4; i++) put(x - 40 - i * 9, y + 6 - i * 2, "-", GOLD, 0.9 - u - i * 0.1);
  },
  pages(put, u, w, h) {
    for (let i = 0; i < 5; i++) { const v = out(Math.max(0, Math.min(1, u * 1.4 - i * 0.07))), x = (i - 2) * (14 + v * 9), y = h + 6 + v * 18 - Math.abs(i - 2) * 3 * v; put(x - 5, y, "[", GOLD, 1.4 - u * 1.4); put(x, y, "=", CREAM, 1.4 - u * 1.4); put(x + 5, y, "]", GOLD, 1.4 - u * 1.4); }
  },
  trace(put, u, w, h) {
    for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, x0 = (Math.floor(i / 2) - 1) * w * 0.6, n = Math.floor(out(u) * 7); for (let k = 0; k <= n; k++) put(x0 + (k > 2 ? (k - 2) * CW * (x0 < 0 ? -1 : 1) : 0), s * (h + 5 + Math.min(k, 2) * 9), k === n ? "o" : k < 2 ? "|" : k === 2 ? "+" : "-", k === n ? GOLD : LEAF, 1.4 - u * 1.4); }
  },
  alarm(put, u, w, h) {
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) put(s * (w + 8 + i * 11), 0, "!", i % 2 ? GOLD : RED, Math.sin(Math.min(1, Math.max(0, u * 1.5 - i * 0.16)) * Math.PI));
  },
  // a card or a picture: a frame that draws itself out from the corners
  frame(put, u, w, h) {
    const d = 4 + out(u) * 9, n = 2 + Math.floor(out(u) * 4);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (let k = 0; k <= n; k++) { put(sx * (w + d - k * CW), sy * (h + d), k ? "-" : "+", GOLD, 1.4 - u * 1.4); if (k && k < 4) put(sx * (w + d), sy * (h + d - k * 11), "|", GOLD, 1.4 - u * 1.4); }
  },
};

// Which art and which sound (null: it has one already)
const RULES = [
  ["[data-pelipper], .delivery", "mail", null],
  [".treasure", "star", null],
  ["[data-theme-toggle]", () => (root.dataset.theme === "light" ? "rays" : "stars"), "toggle"],
  ["[data-sound]", (el) => (el.getAttribute("aria-pressed") === "true" ? "hush" : "waves"), null],
  [".cue-toggle", (el) => (el.getAttribute("aria-pressed") === "true" ? "hush" : "waves"), "toggle"],
  ["[data-talk-toggle]", "talk", "toggle"],
  ["[data-pause], #toggle, [data-tour-play], [data-night]", "waves", "toggle"],
  ["[data-term-open]", "type", "select"],
  ["[data-copy]", "copy", "paper"],
  ["[download]", "drop", "paper"],
  [".badge", "star", null],
  ["[data-flip]", "plate", null],
  ["[data-close], .tour__x, .tcard__foot [type=submit], .card__foot button, .term header button", "close", "back"],
  ["#compose [type=submit]", "plate", "confirm"],
  ["[data-topic], [data-try]", "star", "select"],
  ["[data-tour-next], [data-bars] button", "link", null],
  ["[data-sonar], [data-ping]", "sonar", "select"],
  ["[data-dive], .hero__dive, .to-water, [data-surface], [href*='dive=combined']", "splash", "select"],
  [".cove-link, .nest, .dive-nav a", "bubbles", "select"],
  [".cmd__list :is(a, button)", "menu", "confirm"],
  ["#links a, #links button", "menu", "select"],
  [".board__layers button, [data-spot], [data-open=explore]", "trace", "select"],
  [".roll button, [data-open=play], .sensor-vote button", "alarm", "select"],
  ["[href^='mailto:'], [href*='contact.html']", "mail", "paper"],
  [".tcard__party a, .quick-work a, .post__links a", "frame", "paper"],
  [".dexlist__tab, .entry__tab, .entry__step, [href*='projects.html']", "pages", "paper"],
  [".key, .menuKey, .entry__go button, .prize, .daydoor, .trivia button", "plate", "confirm"],
];
// (these answer a press themselves)
const OWN = ".wreck, .side, .mail";
export function pressOf(el) {
  const rule = RULES.find(([sel]) => el.matches(sel));
  if (!rule) return [el.matches("a, .echo button") ? "link" : "plate", "button"];
  return [typeof rule[1] === "function" ? rule[1](el) : rule[1], rule[2]];
}

function play(name, box, paper) {
  const canvas = document.createElement("canvas"), W = box.width + REACH * 2, H = box.height + REACH * 2, dpr = Math.min(2, devicePixelRatio || 1);
  canvas.className = "press"; canvas.setAttribute("aria-hidden", "true");
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  Object.assign(canvas.style, { left: box.left - REACH + "px", top: box.top - REACH + "px", width: W + "px", height: H + "px" });
  document.body.append(canvas);
  // (over an open dialog or menu too)
  if (canvas.showPopover) { canvas.popover = "manual"; canvas.showPopover(); }
  const g = canvas.getContext("2d"), day = paper || root.dataset.theme === "light" && !document.querySelector("dialog[open]:not(.card)") && !root.classList.contains("deep-in");
  g.scale(dpr, dpr);
  g.font = `700 13px "JetBrains Mono", ui-monospace, monospace`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 3.5;
  const put = (x, y, c, ink, solid = 1) => {
    if (solid <= 0.04) return;
    x = Math.round(W / 2 + x); y = Math.round(H / 2 + y);
    g.globalAlpha = Math.min(1, solid);
    g.strokeStyle = day ? "#fffaf0" : "#071725"; g.strokeText(c, x, y);
    g.fillStyle = day ? DAY[ink] : ink; g.fillText(c, x, y);
  };
  const long = ["mail", "copy", "type", "splash", "drop", "talk"].includes(name) ? 620 : 460, t0 = performance.now();
  const frame = (now) => {
    const u = Math.min(1, Math.max(0, (now - t0) / long));
    g.clearRect(0, 0, W, H);
    ART[name](put, u, box.width / 2, box.height / 2);
    if (u < 1) requestAnimationFrame(frame); else canvas.remove();
  };
  requestAnimationFrame(frame);
  setTimeout(() => canvas.remove(), long + 900); // (a tab that's stopped drawing)
}

// Native clicks include the keyboard's
document.addEventListener("click", (event) => {
  const el = event.target.closest?.("button:enabled, a[href], summary");
  if (!el || el.matches(OWN)) return;
  // (one with a scene of its own has nothing loose come off it: see js/scene.js)
  const scene = window.sceneOf?.(el), [art, sound] = pressOf(el);
  if (scene) sfx(scene[2] ? "dexopen" : "dexshut");
  else if (sound) sfx(sound);
  if (!event.isTrusted) return;
  if (calm.matches) { el.animate([{ opacity: 0.8 }, {}], { duration: 180 }); return; }
  const box = el.getBoundingClientRect(), big = box.width > 300;
  if (!box.width) return;
  if (art === "menu") el.animate([{ opacity: 1 }, { opacity: 0.25 }, { opacity: 1 }, { opacity: 0.25 }, { opacity: 1 }], { duration: 260, easing: "steps(4)" });
  else el.animate([{ scale: big ? "0.985" : "0.93" }, { scale: big ? "1.004" : "1.05", offset: 0.55 }, { scale: "1" }], { duration: 260, easing: "ease-out" });
  if (!scene) play(art, box, !!el.closest(".letter"));
}, true);
