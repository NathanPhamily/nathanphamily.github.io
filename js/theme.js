// Three looks for the pond: day, dusk, and Ann Arbor time. Ann Arbor time follows the real
// sky there, a morning, day, evening or night look (see timeOfDay in js/sky.js), and is the
// default; a choice of day or dusk is kept in localStorage ("theme")
import { annArbor, weatherMood } from "./weather.js";
import { town } from "./town.js";
import { timeOfDay, moonAt } from "./sky.js";
import { bit } from "./bits.js?v=1259";

const root = document.documentElement;
const toggle = document.querySelector("[data-theme-toggle]");
const NEXT = { light: "dark", dark: "auto", auto: "light" };
const NAMES = { light: "day", dark: "dusk", get auto() { return `${town().name} time`; } };

let mode = (() => {
  if (weatherMood()) return "auto";
  if(new URLSearchParams(location.search).has("event")) return "auto";
  const asked = new URLSearchParams(location.search).get("theme");
  if (asked === "light" || asked === "dark") return asked;
  try { const saved = localStorage.getItem("theme"); return saved === "light" || saved === "dark" ? saved : "auto"; } catch { return "auto"; }
})();
let time = timeOfDay(null); // (from the sun's height until the forecast answers)

// The button's picture in Ann Arbor time: the sky there right now. A sun coming up over the
// horizon, a full sun, a sun going down, or the moon as full as it really is (its lit side
// bounded by the edge on one side and the shadow's curve on the other)
const icon = toggle.querySelector(".icon-time");
const GOLD = `fill="#f2c14e" stroke="currentColor" stroke-width="1.4"`, LINE = `fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"`;
const ART = {
  morning: `<path d="M6.5 17a5.5 5.5 0 0 1 11 0Z" ${GOLD}/><path d="M12 6.5v2M6.2 9.6l1.3 1.3M17.8 9.6l-1.3 1.3M3 17h18M8 20.5h8" ${LINE}/>`,
  day: `<circle cx="12" cy="12" r="4.5" ${GOLD}/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" ${LINE}/>`,
  evening: `<path d="M7.5 15a4.5 4.5 0 0 1 9 0Z" fill="#f0925a" stroke="currentColor" stroke-width="1.4"/><path d="M3 15h18M6 18.5h12M9 21.5h6" ${LINE}/>`,
};
function moonArt({ lit, waxing }) {
  const r = 7, rx = (r * Math.abs(1 - 2 * lit)).toFixed(2);
  const outer = waxing ? 1 : 0, inner = (lit < 0.5) === waxing ? 0 : 1;
  return `<circle cx="12" cy="12" r="${r}" fill="none" stroke="currentColor" stroke-width="1.4"/>` +
    `<path d="M12 ${12 - r}A${r} ${r} 0 0 ${outer} 12 ${12 + r}A${rx} ${r} 0 0 ${inner} 12 ${12 - r}Z" fill="#efe6c8" stroke="currentColor" stroke-width="0.8"/>`;
}
function drawIcon() {
  if (!icon) return;
  const moon = time === "night" ? moonAt() : null, lit = moon && moon.lit.toFixed(2);
  if (icon.dataset.shows === time && (icon.dataset.lit ?? null) === lit) return;
  icon.dataset.shows = time;
  if (moon) icon.dataset.lit = lit; else delete icon.dataset.lit;
  icon.innerHTML = moon ? moonArt(moon) : ART[time];
}

function apply() {
  const auto = mode === "auto";
  root.dataset.mode = mode;
  drawIcon();
  toggle.setAttribute("aria-label", `Theme: ${NAMES[mode]}${auto ? `, ${time} right now` : ""}. Switch to ${NAMES[NEXT[mode]]}`);
  const theme = (auto ? time !== "night" : mode === "light") ? "light" : "dark";
  const now = auto ? time : undefined;
  if (root.dataset.theme === theme && root.dataset.time === now) return;
  root.dataset.theme = theme;
  if (now) root.dataset.time = now; else delete root.dataset.time;
  document.dispatchEvent(new Event("themechange"));
}

toggle.addEventListener("click", () => {
  mode = NEXT[mode];
  try { mode === "auto" ? localStorage.removeItem("theme") : localStorage.setItem("theme", mode); } catch {}
  // (the light it's leaving goes down as the one it's going to comes up, and the page turns over behind them)
  const night = (m) => (m === "auto" ? time === "night" : m === "dark");
  if (!bit("sky", document.documentElement, { mid: apply, at: { to: night(mode) ? "moon" : "sun", was: root.dataset.theme === "light" ? "sun" : "moon" } })) apply();
});

// Checking Ann Arbor's sky when the forecast answers, then every minute
function look() { annArbor().then((wx) => { time = timeOfDay(wx); apply(); }); }
apply();
look();
setInterval(look, 30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)look()});
document.addEventListener('weatherreading',look);
