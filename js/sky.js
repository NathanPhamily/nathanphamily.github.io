// Ann Arbor's sky, worked out on the visitor's computer: where the sun and moon are and how
// full the moon is (low-precision almanac formulas, good to a degree or so). The only thing
// fetched is NOAA's space-weather reading, for the northern lights. Both pages use it.
// (?sun=-5 sets the sun's height in degrees, ?moon=14 the moon's age in days and puts it up,
// ?aurora=7 fakes the Kp index)
import { annArbor, weatherMood } from "./weather.js";
import { town } from "./town.js";

const RAD = Math.PI / 180, DAY = 864e5;
const J2000 = Date.UTC(2000, 0, 1, 12);
const SYNODIC = 29.530588853, NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
const ask = new URLSearchParams(location.search);
const num = (k) => (ask.has(k) && ask.get(k) !== "" && isFinite(+ask.get(k)) ? +ask.get(k) : null);
const wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Height above the horizon and bearing (0 = due south, negative toward the east) of
// something at right ascension ra and declination dec, in degrees
function place(ra, dec, d) {
  const ha = wrap(280.46061837 + 360.98564736629 * d + town().lon - ra) * RAD, la = town().lat * RAD, de = dec * RAD;
  const alt = Math.asin(Math.sin(la) * Math.sin(de) + Math.cos(la) * Math.cos(de) * Math.cos(ha)) / RAD;
  const az = Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(la) - Math.tan(de) * Math.cos(la)) / RAD;
  return { alt, az };
}
function equatorial(lon, lat, d) {
  const e = (23.439 - 0.00000036 * d) * RAD, l = lon * RAD, b = lat * RAD;
  const ra = Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l)) / RAD;
  const dec = Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l)) / RAD;
  return [ra, dec];
}

const TIMES = { dawn: 2, morning: 2, day: 40, dusk: 0, evening: 0, night: -30 };
const ASKED = { dawn: "morning", morning: "morning", day: "day", dusk: "evening", evening: "evening", night: "night" };
export function sunAt(now = Date.now()) {
  // (az: east of south is negative, so a faked morning is a morning sun and a faked evening an evening one)
  const mood = weatherMood();
  if (mood) return { alt: TIMES[mood.look], az: mood.look === "evening" ? 90 : 25 };
  if (num("sun") != null) return { alt: num("sun"), az: num("sun") < 15 && new Date(now).getHours() < 12 ? -90 : 90 };
  if (TIMES[ask.get("time")] != null) return { alt: TIMES[ask.get("time")], az: ASKED[ask.get("time")] === "morning" ? -90 : 90 };
  const d = (now - J2000) / DAY, g = (357.529 + 0.98560028 * d) * RAD, q = 280.459 + 0.98564736 * d;
  return place(...equatorial(q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g), 0, d), d);
}

// The time of day in Ann Arbor, the one clock the theme, the pond and the button all go by:
// night once the sun is 6° below the horizon (the end of twilight), morning until two hours
// after sunrise, evening from two hours before sunset, day between. wx is annArbor()'s answer
// or null; without its sunrise and sunset, the sun's height alone decides (low and rising is
// morning, low and setting is evening). (?time=morning in the address picks one)
const HOUR = 3600000;
export function timeOfDay(wx, now = Date.now()) {
  if (weatherMood()) return weatherMood().look;
  if (ASKED[ask.get("time")]) return ASKED[ask.get("time")];
  const alt = sunAt(now).alt;
  if (alt < -6) return "night";
  const pair = wx && Array.isArray(wx.sun) ? wx.sun.find(([rise, set]) => now >= rise - 6 * HOUR && now < set + 6 * HOUR) : null;
  if (pair) return now < pair[0] + 2 * HOUR ? "morning" : now >= pair[1] - 2 * HOUR ? "evening" : "day";
  if (alt < 15) return sunAt(now + 600000).alt > alt ? "morning" : "evening";
  return "day";
}

const NAMES = ["new moon", "waxing crescent", "first quarter", "waxing gibbous", "full moon", "waning gibbous", "last quarter", "waning crescent"];
// The moon: where it is, its age in days since new, how much of it is lit, and its name
export function moonAt(now = Date.now()) {
  const d = (now - J2000) / DAY;
  const age = num("moon") != null ? ((num("moon") % SYNODIC) + SYNODIC) % SYNODIC : ((((now - NEW_MOON) / DAY) % SYNODIC) + SYNODIC) % SYNODIC;
  const M = (134.963 + 13.064993 * d) * RAD, F = (93.272 + 13.22935 * d) * RAD;
  const pos = num("moon") != null ? { alt: 32, az: 2 } : place(...equatorial(218.316 + 13.176396 * d + 6.289 * Math.sin(M), 5.128 * Math.sin(F), d), d);
  const lit = (1 - Math.cos((2 * Math.PI * age) / SYNODIC)) / 2;
  return { ...pos, age, lit, waxing: age < SYNODIC / 2, name: NAMES[Math.round((age / SYNODIC) * 8) % 8] };
}

// The moon as characters, r rows tall from its middle (and twice as wide, since a character
// cell is about twice as tall as it is wide): [dx, dy, char, brightness 0-1] for each cell.
// The lit side follows its age, the dark side keeps a faint rim, and a few seas mottle it
const SEAS = [[-0.32, -0.28, 0.24], [0.12, -0.38, 0.2], [0.28, 0.12, 0.22], [-0.12, 0.34, 0.16]];
const RAMP = ".:-=+*%@";
// (the same at one spot of its face, u and v from -1 to 1: 0 in its dark part, less than 1 in a sea)
export function moonLight(u, v, age) {
  const s = Math.sqrt(Math.max(0, 1 - v * v)), edge = Math.cos((2 * Math.PI * age) / SYNODIC) * s;
  if (!(age < SYNODIC / 2 ? u > edge : u < -edge)) return 0;
  return SEAS.some(([x, y, k]) => (u - x) ** 2 + (v - y) ** 2 < k * k) ? 0.86 : 1;
}
export function moonCells(r, age) {
  const th = (2 * Math.PI * age) / SYNODIC, out = [];
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -2 * r - 1; dx <= 2 * r + 1; dx++) {
      const u = (dx + 0.5 * Math.sign(dx)) / (2 * r + 0.5), v = dy / (r + 0.35), rr = u * u + v * v;
      if (rr > 1) continue;
      const s = Math.sqrt(1 - v * v);
      const on = age < SYNODIC / 2 ? u > Math.cos(th) * s : u < -Math.cos(th) * s;
      if (!on) { if (rr > 0.62) out.push([dx, dy, ".", 0]); continue; }
      let b = 0.55 + 0.45 * Math.sqrt(1 - rr);
      for (const [x, y, k] of SEAS) if ((u - x) ** 2 + (v - y) ** 2 < k * k) b *= 0.74;
      out.push([dx, dy, RAMP[Math.min(RAMP.length - 1, Math.floor(b * RAMP.length))], b]);
    }
  }
  return out;
}

// The sun as characters, the same shape as moonCells: a disc twice as wide as tall, brightest
// in the middle, with short rays around it once it's two rows or more
const SUN_RAMP = "+*%@";
export function sunCells(r) {
  const out = [];
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -2 * r - 1; dx <= 2 * r + 1; dx++) {
      const u = (dx + 0.5 * Math.sign(dx)) / (2 * r + 0.5), v = dy / (r + 0.35), rr = u * u + v * v;
      if (rr > 1) continue;
      const b = 0.7 + 0.3 * Math.sqrt(1 - rr);
      out.push([dx, dy, SUN_RAMP[Math.min(SUN_RAMP.length - 1, Math.floor(((b - 0.7) / 0.3) * SUN_RAMP.length))], b]);
    }
  }
  if (r >= 2) {
    const w = 2 * r + 2, h = r + 1;
    for (const [dx, dy, g] of [[0, -h, "|"], [0, h, "|"], [-w - 1, 0, "-"], [w + 1, 0, "-"], [-w + 1, -h, "\\"], [w - 1, -h, "/"], [-w + 1, h, "/"], [w - 1, h, "\\"]]) out.push([dx, dy, g, 0.6]);
  }
  return out;
}

// The northern lights: curtains of rays hanging above the horizon, a bright green hem along
// the bottom that ripples, fading up into violet; taller the stronger the storm. Calls
// put(x, y, char, [r, g, b], how bright 0-1)
export function aurora(put, cols, horizon, tall, t, strength) {
  const lift = Math.max(2, Math.round(tall * 0.22));
  for (let x = 0; x < cols; x++) {
    const v = Math.sin(x * 0.045 + t * 0.011) + Math.sin(x * 0.13 - t * 0.023) * 0.6 + Math.sin(x * 0.31 + t * 0.05) * 0.25;
    // (rays, with dark gaps between them that drift along the curtain)
    const ray = Math.sin(x * 0.8 + Math.sin(x * 0.11 + t * 0.02) * 3);
    if (v < 0.2 || ray < -0.25) continue;
    const a = Math.min(1, (v - 0.2) / 0.9) * (0.45 + 0.55 * strength) * (0.6 + 0.4 * ray);
    const hem = horizon - lift - Math.round((Math.sin(x * 0.07 + t * 0.017) * 0.5 + 0.5) * lift);
    const height = Math.round(tall * (0.3 + 0.7 * Math.min(1, v / 1.5)));
    for (let k = 0; k <= height; k++) {
      const up = k / Math.max(1, height), b = a * (1 - up) ** 1.4;
      if (b < 0.06) break;
      const c = [Math.round(70 + 110 * up), Math.round(230 - 130 * up), Math.round(150 + 80 * up)];
      put(x, hem - k, k === 0 ? "~" : b > 0.5 ? "|" : up < 0.55 ? ":" : up < 0.8 ? "'" : ".", c, b);
    }
  }
}

// How strong the geomagnetic storm is right now (Kp 0-9), from NOAA's Space Weather
// Prediction Center; kept for 15 minutes in sessionStorage, null if it can't be reached
const KP_API = "https://services.swpc.noaa.gov/json/planetary_k_index_1m.json", KP_KEEP = 15 * 60 * 1000;
let kpAsked = null;
export function spaceWeather() {
  if (num("aurora") != null) return Promise.resolve({ kp: num("aurora") });
  if (kpAsked) return kpAsked;
  try {
    const kept = JSON.parse(sessionStorage.getItem("kp"));
    if (kept && Date.now() - kept.at < KP_KEEP) return (kpAsked = Promise.resolve(kept));
  } catch { /* storage blocked */ }
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 6000);
  kpAsked = fetch(KP_API, { signal: stop.signal })
    .then((r) => (r.ok ? r.json() : null))
    .then((rows) => {
      if (!Array.isArray(rows) || !rows.length) return null;
      // (the strongest reading of the last half hour, so it doesn't flicker on and off)
      const kp = Math.max(...rows.slice(-30).map((r) => +r.estimated_kp || 0));
      const out = { kp, at: Date.now() };
      try { sessionStorage.setItem("kp", JSON.stringify(out)); } catch { /* storage blocked */ }
      return out;
    })
    .catch(() => null)
    .finally(() => { clearTimeout(timer); setTimeout(() => { kpAsked = null; }, KP_KEEP); });
  return kpAsked;
}
// Whether the lights could be seen over Ann Arbor at Kp k (about 6 and up, low on the
// horizon; higher and brighter as it climbs), as a strength 0-1
export const auroraStrength = (k) => (k == null || k < 6 ? 0 : Math.min(1, 0.35 + (k - 6) * 0.22));

/* ---------- The sky's color, fading through the day ---------- */
// How much of each light is in the sky with the sun this high (degrees): day, golden hour
// (low sun, either side of the horizon), blue hour (just after sunset, before sunrise), night
export function lightOf(alt) {
  return {
    day: smooth(4, 14, alt),
    gold: smooth(-5, 0, alt) * (1 - smooth(2, 10, alt)),
    blue: smooth(-11, -6, alt) * (1 - smooth(-4, -1, alt)),
    night: 1 - smooth(-14, -8, alt),
  };
}
// [top of the sky, horizon] for each light, as [r, g, b, alpha] over the page color
const TINTS = {
  dark: {
    day: [[96, 150, 170, 0.1], [140, 190, 180, 0.08]],
    gold: [[70, 72, 130, 0.16], [240, 138, 75, 0.24]],
    blue: [[44, 70, 150, 0.26], [100, 112, 190, 0.2]],
    night: [[30, 44, 92, 0.14], [40, 60, 80, 0.06]],
  },
  light: {
    day: [[110, 165, 215, 0.2], [200, 225, 220, 0.12]],
    gold: [[190, 160, 205, 0.2], [244, 150, 92, 0.3]],
    blue: [[92, 110, 185, 0.26], [150, 140, 200, 0.2]],
    night: [[60, 72, 120, 0.22], [90, 100, 130, 0.12]],
  },
};
function mix(w, pick) {
  let a = 0, r = 0, g = 0, b = 0, sum = 0;
  for (const k in w) sum += w[k];
  for (const k in w) {
    const [cr, cg, cb, ca] = pick[k], f = (w[k] / (sum || 1)) * ca;
    a += f; r += cr * f; g += cg * f; b += cb * f;
  }
  return a ? `rgb(${Math.round(r / a)} ${Math.round(g / a)} ${Math.round(b / a)} / ${a.toFixed(3)})` : "transparent";
}
// The sky as a CSS gradient in --sky on the page (clouds and rain wash it out)
let weather = null;
function paint() {
  const root = document.documentElement, alt = sunAt().alt, w = lightOf(alt);
  const tint = TINTS[root.dataset.theme === "light" ? "light" : "dark"];
  const dull = weather && ["cloudy", "fog", "rain", "snow", "storm"].includes(weather.kind) ? 0.45 : 1;
  for (const k in w) w[k] *= 1;
  const top = mix(w, Object.fromEntries(Object.entries(tint).map(([k, [t]]) => [k, [...t.slice(0, 3), t[3] * dull]])));
  const low = mix(w, Object.fromEntries(Object.entries(tint).map(([k, [, h]]) => [k, [...h.slice(0, 3), h[3] * dull]])));
  root.style.setProperty("--sky", `linear-gradient(to bottom, ${top}, ${low} 72%, transparent 90%)`);
  root.dataset.sky = w.day > 0.5 ? "day" : w.gold > 0.4 ? "gold" : w.blue > 0.4 ? "blue" : "night";
}
paint();
annArbor().then((wx) => { weather = wx; paint(); });
setInterval(() => { annArbor().then((wx) => { weather = wx; paint(); }); }, 60 * 1000);
document.addEventListener("themechange", paint);
document.addEventListener("weatherreading", (e) => { weather = e.detail; paint(); });
