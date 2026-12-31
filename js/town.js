// Which town the site is in: Ann Arbor, or, once somebody's found the secret (js/austin.js), Austin.
// Only for the visit: it's kept in sessionStorage, so a new tab always opens in Ann Arbor.
// (?town=tx in the address starts there, ?town=mi goes home)
export const TOWNS = {
  mi: { id: "mi", name: "Ann Arbor", place: "ann arbor, michigan", slug: "ann-arbor", zone: "America/Detroit", lat: 42.28, lon: -83.74, station: "KARB", source: "Ann Arbor airport", keep: "weather" },
  tx: { id: "tx", name: "Austin", place: "austin, texas", slug: "austin", zone: "America/Chicago", lat: 30.286, lon: -97.739, station: "KATT", source: "Camp Mabry", keep: "weather-tx" },
};
const asked = new URLSearchParams(location.search).get("town");
let at = "mi";
try { at = sessionStorage.getItem("town") === "tx" ? "tx" : "mi"; } catch { /* storage blocked */ }
if (TOWNS[asked]) { at = asked; keep(); }
document.documentElement.dataset.town = at;

function keep() { try { at === "tx" ? sessionStorage.setItem("town", "tx") : sessionStorage.removeItem("town"); } catch { /* storage blocked */ } }
export const town = () => TOWNS[at];
// Everything that depends on the place listens for "townchange" and looks again
export function moveTo(id) {
  if (!TOWNS[id] || id === at) return;
  at = id; keep();
  document.documentElement.dataset.town = at;
  document.dispatchEvent(new CustomEvent("townchange", { detail: town() }));
}
