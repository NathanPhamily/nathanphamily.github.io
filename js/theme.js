// Three looks for the pond: day, dusk, and Ann Arbor time (day while the sun is up in Ann
// Arbor, dusk after it sets; the visitor's clock until the forecast answers). Ann Arbor time is
// the default; a choice of day or dusk is kept in localStorage ("theme")
import { annArbor, daylight } from "./weather.js";

const root = document.documentElement;
const toggle = document.querySelector("[data-theme-toggle]");
const NEXT = { light: "dark", dark: "auto", auto: "light" };
const NAMES = { light: "day", dark: "dusk", auto: "Ann Arbor time" };

let mode = (() => {
  const asked = new URLSearchParams(location.search).get("theme");
  if (asked === "light" || asked === "dark") return asked;
  try { const saved = localStorage.getItem("theme"); return saved === "light" || saved === "dark" ? saved : "auto"; } catch { return "auto"; }
})();
let sky = null; // (true while the sun's up in Ann Arbor; null until the forecast answers)
const clock = () => { const h = new Date().getHours(); return h >= 7 && h < 19; };

function apply() {
  const light = mode === "auto" ? (sky ?? clock()) : mode === "light";
  root.dataset.mode = mode;
  toggle.setAttribute("aria-label", `Theme: ${NAMES[mode]}${mode === "auto" ? `, ${light ? "day" : "dusk"} right now` : ""}. Switch to ${NAMES[NEXT[mode]]}`);
  const theme = light ? "light" : "dark";
  if (root.dataset.theme === theme) return;
  root.dataset.theme = theme;
  document.dispatchEvent(new Event("themechange"));
}

toggle.addEventListener("click", () => {
  mode = NEXT[mode];
  try { mode === "auto" ? localStorage.removeItem("theme") : localStorage.setItem("theme", mode); } catch {}
  apply();
});

// Checking Ann Arbor's sky when the forecast answers, then every minute
function look() { annArbor().then((wx) => { sky = daylight(wx); apply(); }); }
apply();
look();
setInterval(look, 60 * 1000);
