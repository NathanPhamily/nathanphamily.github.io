// Which town the site is in: Ann Arbor, or, once somebody's found the secret (js/austin.js), Austin.
// Only for the visit: it's kept in sessionStorage, so a new tab always opens in Ann Arbor.
// (?town=tx in the address starts there, ?town=mi goes home, and ?ut starts there without saying so)
export const TOWNS = {
  mi: { id: "mi", name: "Ann Arbor", place: "ann arbor, michigan", slug: "ann-arbor", zone: "America/Detroit", lat: 42.28, lon: -83.74, station: "KARB", source: "Ann Arbor airport", keep: "weather" },
  tx: { id: "tx", name: "Austin", place: "austin, texas", slug: "austin", zone: "America/Chicago", lat: 30.286, lon: -97.739, station: "KATT", source: "Camp Mabry", keep: "weather-tx" },
};
const root = document.documentElement, ask = new URLSearchParams(location.search), asked = ask.get("town");
let at = "mi", sly = false;
const read = () => { try { return sessionStorage.getItem("town") === "tx" ? [ "tx", !!sessionStorage.getItem("prank") ] : ["mi", false]; } catch { return [at, sly]; } };
[at, sly] = read();
if (TOWNS[asked]) { at = asked; sly = false; keep(); }
if (ask.has("ut")) { at = "tx"; sly = true; keep(); }
mark();

function mark() { root.dataset.town = at; if (sly) root.dataset.prank = ""; else delete root.dataset.prank; }
function keep() {
  try {
    if (at === "tx") sessionStorage.setItem("town", "tx"); else sessionStorage.removeItem("town");
    if (sly) sessionStorage.setItem("prank", "1"); else sessionStorage.removeItem("prank");
  } catch { /* storage blocked: only for this page */ }
}
const tell = () => document.dispatchEvent(new CustomEvent("townchange", { detail: town() }));
export const town = () => TOWNS[at];
// (in Austin, and not saying it's a joke yet)
export const prank = () => sly;
// Everything that depends on the place listens for "townchange" and looks again
export function moveTo(id) {
  if (!TOWNS[id] || id === at) return;
  at = id; sly = false; keep(); mark(); tell();
}
// A page that was put away (the back button) or got ready ahead of time may have missed a move
export function catchUp() {
  const [a, s] = read();
  if (a === at && s === sly) return;
  const moved = a !== at;
  at = a; sly = s; mark(); if (moved) tell();
}
