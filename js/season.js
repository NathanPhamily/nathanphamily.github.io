// The pond's season: a picked one for this visit, then ?season=fall, then the calendar
// (winter Dec-Feb, spring Mar-May, summer Jun-Aug, fall Sep-Nov)
import { town } from "./town.js";

export const SEASONS = ["winter", "spring", "summer", "fall"];
const KEY = "season";

export function seasonNow() {
  const asked = new URLSearchParams(location.search).get("season");
  if (SEASONS.includes(asked)) return asked;
  try {
    const saved = sessionStorage.getItem(KEY);
    if (SEASONS.includes(saved)) return saved;
  } catch { /* storage blocked */ }
  const month = Number(new Intl.DateTimeFormat("en-US", { month: "numeric", timeZone: town().zone }).format(new Date()));
  return SEASONS[Math.floor((month % 12) / 3)];
}

export function pickSeason(name) {
  if (!SEASONS.includes(name)) return seasonNow();
  try { sessionStorage.setItem(KEY, name); } catch { /* storage blocked */ }
  document.documentElement.dataset.season = name;
  const url = new URL(location.href);
  url.searchParams.set("season", name);
  history.replaceState(history.state, "", url);
  document.dispatchEvent(new CustomEvent("seasonchange", { detail: name }));
  return name;
}

export function markSeason() {
  document.documentElement.dataset.season = seasonNow();
}

export function bindSeasonControl(root = document) {
  const box = root.querySelector("[data-season-pick]");
  if (!box) return;
  const paint = () => {
    const now = seasonNow();
    for (const b of box.querySelectorAll("[data-season]")) b.setAttribute("aria-pressed", String(b.dataset.season === now));
  };
  box.addEventListener("click", (e) => {
    const b = e.target.closest("[data-season]");
    if (b) pickSeason(b.dataset.season);
  });
  document.addEventListener("seasonchange", paint);
  paint();
}
