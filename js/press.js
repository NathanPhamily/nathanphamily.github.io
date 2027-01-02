// What pressing something does, on every page. A link to another page plays its scene (js/ways.js); most
// other buttons set off a small one of their own (js/bits.js), chosen by what the button does; and what's
// left is pressed in, with a line of characters running through it like light over a plate. Nothing ever
// comes loose from a button. With reduced motion a press only dims for a moment
import { sfx } from "./sound.js";
import { bit } from "./bits.js?v=1260";

const calm = matchMedia("(prefers-reduced-motion: reduce)"), root = document.documentElement;
const pressed = (el) => el.getAttribute("aria-pressed") === "true";
const box = (el) => { const { left, top, width, height } = el.getBoundingClientRect(); return { left, top, width, height }; };
// (what a pause button stops: the pond, or the clip or the tour it's on)
const stage = (el) => el.closest(".clip, dialog") || document.querySelector("[data-pond]") || el;
const pausing = (el) => (/play|resume/i.test(el.getAttribute("aria-label") || el.textContent) || pressed(el) ? "going" : "held");

// [which buttons, the small scene, the sound (null: it has one already), and how long to wait before
// following the link, for one that leads out of the page]
const AWAY = 460;
const RULES = [
  // (PELIPPER fetches the résumé on Home, flies the letter off on Contact, and the treasure opens itself)
  [".treasure, #compose [type=submit]", null, null],
  ["a[data-pelipper]", (el) => (root.dataset.pelipper ? null : "resume"), null, AWAY],
  ["[data-theme-toggle], [data-term-open], [data-flip], [data-card-open], .tour-open, .badge, [data-tour-next], [data-bars] button, .dexlist__tab", null, null],
  // (the letter comes out of its box, and goes back in it)
  ["[data-letter], [data-shut]", null, null],
  // (the pond tour sets off at once, and everyone turning shiny is something to see)
  ["[data-ride], .ride__keys button, .ride__bye button", null, null],
  ["[data-shiny]", (el) => (pressed(el) ? "dulled" : "gleamed"), "shiny"],
  ["[data-sound]", (el) => (pressed(el) ? "ringsIn" : "ringsOut"), null],
  [".cue-toggle", (el) => (pressed(el) ? "ringsIn" : "ringsOut"), "toggle"],
  ["[data-pause], .clip__pause, #toggle, [data-tour-play], [data-night]", pausing, "toggle"],
  ["[data-copy]", "copy", "paper"],
  [".vcf", "vcard", "tray"],
  ["[download]", "saved", "tray"],
  ["[data-topic]", "stamp", "thump"],
  ["[href^='mailto:']", "post", "mailoff", 560],
  ["[href*='github.com']", "branch", "branch", AWAY + 80],
  ["[href*='linkedin.com']", "linked", "link", AWAY + 40],
  ["[href$='.pdf']", "resume", "mailoff", AWAY],
  ["[href*='schematic']", "plan", "mailoff", AWAY],
  ["[data-close], .tour__x, .tcard__foot [type=submit], .card__foot button, .term header button", null, "back"],
  ["[data-talk-toggle], .fold", null, "toggle"],
  [".entry__tab, .entry__go button", null, "paper"],
  ["[data-sonar], [data-ping], [data-dive], .hero__dive, .to-water, [data-surface], [data-tide], .board__layers button, [data-spot], [data-chip], .roll button, .sensor-vote button, .echo button, #links a, .menuKey, .cmd__list button", null, "select"],
  [".key, .prize, .daydoor, .trivia button", null, "confirm"],
];
// (these answer a press themselves)
const OWN = ".wreck, .side, .mail";
const ruleOf = (el) => RULES.find(([sel]) => el.matches(sel)) || [];
export const pressOf = (el) => { const [, art] = ruleOf(el); return typeof art === "function" ? art(el) : art; };

// The sound of each scene, going and coming back
const HEARD = { leap: ["leap", "climbout"], mail: ["letter", "mailoff"], caleb: ["brakes"], board: ["hum"], chars: ["fizz"], quiz: ["curtain"] };

// Pressed in, and lit across
function press(el, plain) {
  const big = el.getBoundingClientRect().width > 300;
  el.animate([{ scale: big ? "0.988" : "0.94" }, { scale: big ? "1.004" : "1.03", offset: 0.6 }, { scale: "1" }], { duration: 240, easing: "ease-out" });
  if (!plain) return;
  const { left, top, width, height } = el.getBoundingClientRect(), s = document.createElement("span"), css = getComputedStyle(el);
  if (width < 24 || el.matches(".icon-btn, .dock__box, .letter__shut, .treasure")) return;
  s.className = "gleam"; s.setAttribute("aria-hidden", "true");
  Object.assign(s.style, { left: left + "px", top: top + "px", width: width + "px", height: height + "px", color: css.color, borderRadius: css.borderRadius });
  s.textContent = "/·:/·'/·:/·./·:/·'".repeat(Math.ceil((width * height) / 900) + 1);
  document.body.append(s);
  // (over an open dialog or menu too)
  if (s.showPopover) { s.popover = "manual"; s.showPopover(); }
  s.animate([{ maskPosition: "130% 0" }, { maskPosition: "-30% 0" }], { duration: 380, easing: "ease-out" }).finished.then(() => s.remove(), () => s.remove());
}

let following = null;
// Native clicks include the keyboard's
document.addEventListener("click", (event) => {
  const el = event.target.closest?.("button:enabled, a[href], summary");
  if (!el || el.matches(OWN) || el === following) return;
  const scene = window.sceneOf?.(el), [, , sound = "button", wait] = ruleOf(el), art = scene ? null : pressOf(el);
  const heard = scene ? HEARD[scene[0]]?.[scene[2] ? 0 : 1] : sound;
  if (heard) sfx(heard, undefined, 0, scene ? window.scenes.pace() / 1000 : 1); // (as long as its scene is)
  if (!event.isTrusted) return;
  if (calm.matches) { el.animate([{ opacity: 0.8 }, {}], { duration: 180 }); return; }
  if (!el.getBoundingClientRect().width) return;
  press(el, !scene && !art);
  const over = art === "held" || art === "going" ? { at: { ...seen(box(stage(el))), from: box(el) } } : undefined;
  if (!art || !bit(art, el, over)) return;
  // A link out of the page opens once its scene has been seen, still as part of the click
  if (!wait || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault(); event.stopPropagation();
  setTimeout(() => { following = el; el.click(); following = null; }, wait);
}, true);
// (the part of something that's on the screen)
function seen(r) { const t = Math.max(0, r.top), b = Math.min(innerHeight, r.top + r.height); return b > t ? { ...r, top: t, height: b - t } : r; }
