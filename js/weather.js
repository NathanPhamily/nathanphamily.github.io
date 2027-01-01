// The real weather in Ann Arbor right now: the temperature and sky as Ann Arbor's airport
// weather station (KARB, from the National Weather Service) last reported them, the depth of
// snow on the ground, and today's and tomorrow's sunrise and sunset, from Open-Meteo. Both are
// free, need no key, and are only asked about Ann Arbor, never the visitor's location. When
// the station's reading is missing or over two hours old, Open-Meteo's stands in. Kept for 20
// minutes in sessionStorage; null if neither can be reached. Open-Meteo's other numbers (cloud,
// rain and snowfall rates, wind, visibility, snow depth, a week of freezing degree-days) ride along
// as `now`. (?weather=snow in the address fakes the sky, ?snow=1 or ?snow=0 the snow on the
// ground, ?wx=rain:1,depth:4 any of the `now` numbers)
import { town, TOWNS } from "./town.js";
const API = (T) => `https://api.open-meteo.com/v1/forecast?latitude=${T.lat}&longitude=${T.lon}&current=temperature_2m,weather_code,snow_depth,cloud_cover,precipitation,rain,showers,snowfall,wind_speed_10m,wind_direction_10m,wind_gusts_10m,visibility,is_day,direct_radiation&temperature_unit=fahrenheit&daily=sunrise,sunset,temperature_2m_mean&timezone=${encodeURIComponent(T.zone)}&timeformat=unixtime&forecast_days=2&past_days=7&wind_speed_unit=mph&precipitation_unit=inch`;
const STATION = (T) => `https://api.weather.gov/stations/${T.station}/observations/latest`;
const KEEP = 5 * 60 * 1000, HOUR = 3600000;
// Deterministic readings for local visual checks. Use the real forecast on hosted pages.
const MOODS = {
  mi: { name: "rain", look: "evening", clock: [18, 10], temp: 49, cloud: 96, rain: .62, wind: 16, gust: 22, dir: 235, vis: 20500, day: false, code: 63, sun: 0 },
  tx: { name: "clear", look: "day", clock: [14, 5], temp: 92, cloud: 8, rain: 0, wind: 7, gust: 10, dir: 165, vis: 52800, day: true, code: 0, sun: 830 },
};
const local = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
const SAMPLES = {
  overcast: { kind: "cloudy", code: 3, cloud: 94, vis: 44000, temp: 58 },
  drizzle: { kind: "rain", code: 53, cloud: 92, rain: .07, temp: 48, vis: 25000 },
  showers: { kind: "rain", code: 81, cloud: 84, rain: .45, wind: 15, gust: 26, dir: 260, temp: 64, vis: 22000 },
  freezing: { kind: "rain", code: 67, cloud: 91, rain: .19, temp: 29, vis: 21500 },
  sleet: { kind: "rain", detail: "sleet", cloud: 91, rain: .08, temp: 30, vis: 17000 },
  snow: { kind: "snow", code: 75, cloud: 86, snow: 2, depth: .5, temp: 27, wind: 12, dir: 340, vis: 11500 },
  fog: { kind: "fog", code: 45, cloud: 92, vis: 3400, temp: 47 },
  rime: { kind: "fog", code: 48, cloud: 96, vis: 4100, temp: 23 },
  storm: { kind: "storm", code: 97, cloud: 99, rain: .85, temp: 62, wind: 24, gust: 39, dir: 235, vis: 14500 },
  hail: { kind: "storm", code: 99, cloud: 99, rain: .58, temp: 57, wind: 19, gust: 31, dir: 280, vis: 19000 },
  wind: { kind: "clear", code: 0, cloud: 24, wind: 26, gust: 42, dir: 315, temp: 62, vis: 50000 },
  night: { kind: "clear", code: 0, look: "night", clock: [22, 25], day: false, cloud: 5, sun: 0, temp: 50, vis: 50000 },
};
const previewQuery = new URLSearchParams(location.search);
const preview = local ? previewQuery.get("mood") : null;
const depthParam = previewQuery.get("snowDepth");
const depthPreview = preview === "snow" && depthParam?.trim() && Number.isFinite(+depthParam)
  ? Math.max(0, Math.min(80, +depthParam)) : null;
export const fixedSnowDepth = depthPreview !== null;
export const reportedSnowInches = wx => Number.isFinite(wx?.snow) ? Math.max(0, wx.snow / .0254)
  : null;
export function weatherMood() {
  if (preview === "preview") {
    const { name: kind, ...sample } = MOODS[town().id];
    return { kind, ...sample };
  }
  if (!Object.hasOwn(SAMPLES, preview)) return null;
  return { look: "day", clock: [13, 10], day: true, ...SAMPLES[preview], ...(fixedSnowDepth && { depth: depthPreview }) };
}

export const KINDS = ["clear", "cloudy", "fog", "rain", "snow", "storm"];

// WMO codes: 0-1 clear, 2-3 cloudy, 45/48 fog, 51-67 and 80-82 rain, 71-77 and 85-86 snow, 95-99 storm
function kindOf(code) {
  if (code <= 1) return "clear";
  if (code <= 3) return "cloudy";
  if (code === 45 || code === 48) return "fog";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if (code >= 95) return "storm";
  return "rain";
}

// Keep a broad kind for existing behavior and a finer condition for the renderer.
function stationWords(props) {
  const seen = props && Array.isArray(props.presentWeather) ? props.presentWeather : [];
  return [props?.textDescription, ...seen.map(w => w?.weather)].filter(Boolean).join(" ").toLowerCase();
}

function stationDetail(s) {
  if (/freezing drizzle/.test(s)) return "freezingDrizzle";
  if (/freezing rain/.test(s)) return "freezingRain";
  if (/ice pellets|sleet|snow pellets|graupel/.test(s)) return "sleet";
  if (/\bhail\b/.test(s)) return "hail";
  if (/drizzle/.test(s)) return "drizzle";
  if (/freezing fog|rime/.test(s)) return "rime";
  if (/snow grains/.test(s)) return "snowGrains";
  if (/rain showers?/.test(s)) return "showers";
  return null;
}

export function stationKind(props) {
  const s = stationWords(props), detail = stationDetail(s);
  if (/thunder/.test(s)) return "storm";
  if (detail === "rime") return "fog";
  if (["freezingDrizzle", "freezingRain", "sleet", "hail"].includes(detail)) return "rain";
  if (/snow|ice crystals/.test(s)) return "snow";
  if (/rain|drizzle|shower/.test(s)) return "rain";
  if (/fog|mist|haze|smoke/.test(s)) return "fog";
  if (/cloud|overcast/.test(s)) return "cloudy";
  if (/clear|fair|sunny/.test(s)) return "clear";
  const deck = !s.trim() && props && Array.isArray(props.cloudLayers) ? props.cloudLayers.map(l => l?.amount) : [];
  if (deck.length) return deck.some(a => /BKN|OVC|VV/.test(a)) ? "cloudy" : "clear";
  return null;
}

function forecastDetail(code, kind) {
  if (kind === "fog" && code === 48) return "rime";
  if (kind === "snow" && code === 77) return "snowGrains";
  if (kind === "storm" && (code === 96 || code === 99)) return "hail";
  if (kind !== "rain") return null;
  if (code === 56 || code === 57) return "freezingDrizzle";
  if (code === 66 || code === 67) return "freezingRain";
  if (code >= 51 && code <= 55) return "drizzle";
  if (code >= 80 && code <= 82) return "showers";
  return null;
}

// A number from the API, converted by the unit it names (table: unit -> factor to the one we keep)
const num = (v) => (typeof v === "number" && isFinite(v) ? v : null);
function conv(v, unit, table, assume) {
  v = num(v);
  if (v === null) return null;
  const f = table[String(unit || assume).toLowerCase()];
  return f === undefined ? v : v * f;
}
const FT = { ft: 1, m: 3.28084, km: 3280.84, mi: 5280 }, METRES = { m: 1, ft: 0.3048, cm: 0.01 };
const INCH = { inch: 1, in: 1, mm: 1 / 25.4, cm: 1 / 2.54 }, MPH = { mph: 1, "km/h": 0.621371, "km_h-1": 0.621371, "m/s": 2.23694, "m_s-1": 2.23694, kn: 1.15078 };
const THICK = 2900; // (feet)
const NEUTRAL = { cloud: 20, rain: 0, snow: 0, wind: 4, dir: 270, gust: 0, vis: 50000, code: 0, temp: 50, depth: 0, sun: 0, day: false, fdd: 0 };

// Open-Meteo's answer as the numbers the pond routes by (inches, mph, feet, degrees F); null without
// a current reading. Anything missing falls back to a neutral value
export function parseNow(d) {
  const c = d && d.current;
  if (!c || typeof c !== "object") return null;
  const u = d.current_units || {}, per = 3600 / (num(c.interval) > 0 ? c.interval : 900);
  const n = (v, def) => (num(v) === null ? def : v);
  const rain = (conv(c.rain, u.rain, INCH, "inch") || 0) + (conv(c.showers, u.showers, INCH, "inch") || 0);
  const depth = conv(c.snow_depth, u.snow_depth, METRES, "m");
  const now = {
    cloud: n(c.cloud_cover, NEUTRAL.cloud),
    rain: rain * per,
    snow: (conv(c.snowfall, u.snowfall, INCH, "cm") || 0) * per,
    wind: conv(c.wind_speed_10m, u.wind_speed_10m, MPH, "mph") ?? NEUTRAL.wind,
    dir: n(c.wind_direction_10m, NEUTRAL.dir),
    gust: conv(c.wind_gusts_10m, u.wind_gusts_10m, MPH, "mph") ?? NEUTRAL.gust,
    vis: conv(c.visibility, u.visibility, FT, "m") ?? NEUTRAL.vis,
    code: n(c.weather_code, NEUTRAL.code),
    temp: n(c.temperature_2m, NEUTRAL.temp),
    depth: depth === null ? NEUTRAL.depth : depth / 0.0254,
    sun: n(c.direct_radiation, NEUTRAL.sun),
    day: c.is_day === 1,
    fdd: 0,
  };
  // freezing degree-days over the 7 days before today (the daily list starts 7 days back)
  const day = d.daily, mean = day && day.temperature_2m_mean;
  if (Array.isArray(mean)) {
    const i = todayIndex(day);
    for (const t of mean.slice(Math.max(0, i - 7), i)) if (num(t) !== null) now.fdd += Math.max(0, 32 - t);
  }
  return now;
}

// Which daily entry is today in Ann Arbor: the one whose sunrise falls on today's date there
function todayIndex(day) {
  const date = (t) => new Date(t).toLocaleDateString("en-CA", { timeZone: town().zone });
  const today = date(Date.now()), rise = Array.isArray(day.sunrise) ? day.sunrise : [];
  const i = rise.findIndex((r) => date(r * 1000) === today);
  return i >= 0 ? i : Math.max(0, rise.length - 2); // (two forecast days: today and tomorrow)
}

// The station sees rain or snow falling at a rate the model may not: bring `now` into line with the
// sky that was settled on
export function settle(now, kind) {
  if (!now) return now;
  now.detail ||= forecastDetail(now.code, kind);
  if (kind === "fog") now.vis = Math.min(now.vis, now.detail === "rime" ? 4200 : 7000);
  if (now.detail === "hail") now.cloud = Math.max(now.cloud, 80);
  if ((kind === "rain" || kind === "storm") && !now.rain) now.rain = 0.02;
  else if (kind === "snow" && !now.snow) now.snow = 0.1;
  else if (kind === "clear" || kind === "cloudy" || kind === "fog") { now.rain = 0; now.snow = 0; }
  // (only what the station sees falling falls: rain or a storm no snow, snow no rain)
  if (kind === "rain" || kind === "storm") now.snow = 0;
  else if (kind === "snow") now.rain = 0;
  // (the station hears thunder the model may not: a storm is a thunderstorm code, for the bolts)
  if (kind === "storm" && !(now.code >= 95)) now.code = 95;
  return now;
}
// A made-up reading (?weather=) gets the sky that goes with it: overcast under rain, snow and
// storms, a deck of cloud when it's cloudy, low cloud and a short view in fog
function skyFor(now, kind) {
  if (["rain", "snow", "storm", "fog"].includes(kind)) now.cloud = 90;
  else if (kind === "cloudy") now.cloud = 75;
  if (kind === "fog") now.vis = THICK;
  return now;
}

// ?wx=rain:1,depth:4 sets those numbers on a copy of `now` (neutral defaults when there is none)
export function fakeNow(now, query) {
  const out = { ...NEUTRAL, ...(now || {}) };
  const ask = new URLSearchParams(query || "").get("wx");
  if (ask) for (const part of ask.split(",")) {
    const [k, v] = part.split(":");
    if (Object.hasOwn(NEUTRAL, k) && v !== undefined && v.trim() !== "" && isFinite(+v)) out[k] = k === "day" ? +v !== 0 : +v;
  }
  return out;
}

// (named for home. While the site is in Austin, js/town.js, it answers for Austin: Camp Mabry, KATT)
let asked = null;
export function annArbor(fresh = false) {
  if (asked && !fresh) return asked;
  const T = town(), mood = weatherMood();
  if (mood) {
    const { kind, look, clock, ...now } = mood;
    return (asked = Promise.resolve({ kind, temp: now.temp ?? NEUTRAL.temp, at: Date.now(),
      source: "Local mood preview", snow: (now.depth || 0) * .0254, now: settle({ ...NEUTRAL, ...now }, kind) }));
  }
  const ask = new URLSearchParams(location.search), fake = ask.get("weather");
  const snow = { 1: 0.05, 0: 0 }[ask.get("snow")];
  const wxAsk = ask.has("wx");
  // The reading with ?wx= and ?snow= laid over it. With no reading at all, only ?wx= makes one
  const faked = (wx) => {
    if (wxAsk) {
      const now = fakeNow(wx && wx.now, location.search);
      wx = { ...(wx || { kind: "clear", temp: now.temp ?? NEUTRAL.temp, at: Date.now() }), now };
      if (ask.get("wx").split(",").some((p) => p.split(":")[0] === "depth")) wx.snow = now.depth * 0.0254;
    }
    return snow === undefined ? wx : { ...(wx || { kind: "clear", temp: 30, at: Date.now() }), snow };
  };
  if (KINDS.includes(fake)) return (asked = Promise.resolve(faked({ kind: fake, temp: fake === "snow" ? 27 : 61, at: Date.now(), now: skyFor(settle(fakeNow(null, ""), fake), fake) })));
  try {
    const kept = JSON.parse(sessionStorage.getItem(T.keep));
    // (a reading kept from before the sun times or `now` were asked for counts as out of date)
    if (!fresh && kept && kept.observed && kept.sun && kept.now && Date.now() - kept.at < KEEP) return (asked = Promise.resolve(faked(kept)));
  } catch { /* storage blocked */ }
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 5000);
  const get = (url) => fetch(url, { cache:"no-store", signal: stop.signal }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  asked = Promise.all([get(API(T)), get(STATION(T))])
    .then(([d, st]) => {
      const c = d && d.current;
      let wx = null;
      if (c && typeof c.weather_code === "number" && Math.abs(Date.now()-c.time*1000)<90*60000) {
        wx = { source:"Open-Meteo estimate", observed:c.time*1000, kind: kindOf(c.weather_code), temp: Math.round(c.temperature_2m), at: Date.now(), snow: conv(c.snow_depth, (d.current_units || {}).snow_depth, METRES, "m"), now: parseNow(d) };
        const day = d.daily;
        // (only today and later: the past days were asked for their temperatures alone)
        if (day && Array.isArray(day.sunrise) && Array.isArray(day.sunset)) wx.sun = day.sunrise.map((r, i) => [r * 1000, day.sunset[i] * 1000]).slice(todayIndex(day));
      }
      // The station's own reading, when it's recent
      const p = st && st.properties;
      if (p && p.temperature && typeof p.temperature.value === "number" && Math.abs(Date.now() - Date.parse(p.timestamp)) < 75 * 60000) {
        const temp = Math.round((p.temperature.value * 9) / 5 + 32), kind = stationKind(p);
        if (wx && kind) { wx.temp = temp; wx.kind = kind; if (wx.now) wx.now.temp = temp; }
        else if (kind) wx = { kind, temp, at: Date.now(), snow: null, now: skyFor({ ...NEUTRAL, temp }, kind) };
        if(wx && kind) {
          wx.observed=Date.parse(p.timestamp);
          wx.source=T.source;
          const words = stationWords(p);
          wx.now.detail = stationDetail(words) || forecastDetail(wx.now.code, kind);
          const wind = conv(p.windSpeed?.value, p.windSpeed?.unitCode?.split(":").pop(), MPH, "km/h");
          const gust = conv(p.windGust?.value, p.windGust?.unitCode?.split(":").pop(), MPH, "km/h");
          if (wind !== null) wx.now.wind = wind;
          if (gust !== null) wx.now.gust = gust;
          if (num(p.windDirection?.value) !== null) wx.now.dir = p.windDirection.value;
          if(kind==='clear')wx.now.cloud=Math.min(20,wx.now.cloud);
          if(kind==='cloudy')wx.now.cloud=Math.max(65,wx.now.cloud);
          if(kind!=='storm')wx.now.code=Math.min(94,wx.now.code);
          // (how far it can see goes with what it sees: the forecast's fog doesn't hang in the station's clear air)
          const far=conv(p.visibility?.value, p.visibility?.unitCode?.split(":").pop(), FT, "m");
          if(far!=null)wx.now.vis=far;
          else if(kind==='clear'||kind==='cloudy')wx.now.vis=NEUTRAL.vis;
        }
      }
      // (the thickest fog still leaves the tower and the woods as shapes)
      if (wx && wx.now) settle(wx.now, wx.kind).vis = Math.max(THICK, wx.now.vis);
      if (wx) try { sessionStorage.setItem(T.keep, JSON.stringify(wx)); } catch { /* storage blocked */ }
      return faked(wx);
    })
    .catch(() => faked(null))
    .finally(() => clearTimeout(timer));
  return asked;
}

// Today's (or, after dark, tomorrow's) sunrise and sunset, as Ann Arbor clock times
export function sunTimes(wx, now = Date.now()) {
  if (!wx || !Array.isArray(wx.sun) || !wx.sun.length) return null;
  const [rise, set] = wx.sun.find(([, s]) => now < s + 0.75 * HOUR) || wx.sun[wx.sun.length - 1];
  const at = (t) => new Date(t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit", timeZone: town().zone });
  return { rise: at(rise), set: at(set) };
}

export const WORDS = { clear: "clear", cloudy: "cloudy", fog: "fog", rain: "rain", snow: "snow", storm: "storms" };

const DETAIL_WORDS = {
  drizzle: "drizzle", freezingDrizzle: "freezing drizzle", freezingRain: "freezing rain",
  showers: "rain showers", sleet: "sleet", rime: "freezing fog", snowGrains: "snow grains", hail: "hail",
};
export function weatherWords(wx) {
  const detail = wx.now?.detail || forecastDetail(wx.now?.code, wx.kind);
  return detail === "hail" && wx.kind === "storm" ? "thunderstorms with hail" : DETAIL_WORDS[detail] || WORDS[wx.kind];
}

// "ann arbor, michigan · 34°F, snow" wherever the page has a [data-weather] spot
export const michiganTime=(at=Date.now())=>new Date(at).toLocaleTimeString('en-US',{timeZone:town().zone,hour:'numeric',minute:'2-digit',...(town().id==='tx'&&{timeZoneName:'short'})}); // (Austin's an hour behind, so it says whose time it is)
let lastCheck=0;
function show(wx) {
  lastCheck=Date.now();
  document.dispatchEvent(new CustomEvent('weatherreading',{detail:wx}));
  const mood = weatherMood(), event = new URLSearchParams(location.search).get("event");
  const snow = document.querySelector("[data-snow-depth]"), inches = reportedSnowInches(wx);
  if (snow) {
    snow.hidden = inches === null || (inches === 0 && wx?.kind !== "snow");
    if (!snow.hidden) {
      const depth = Number(inches.toFixed(1));
      snow.querySelector("strong").textContent = depth + "″";
      snow.title = `${mood ? "Preview" : "Reported"} snow on the ground: ${depth} in`;
      snow.setAttribute("aria-label", snow.title);
    }
  }
  for (const el of document.querySelectorAll("[data-weather]:not(canvas)")) {
    if (mood) { el.textContent = `Preview · ${town().name} · ${wx.temp}°F, ${weatherWords(wx)}`; continue; }
    if (event) { el.textContent = "Weather preview · " + (({flock:"migration",stars:"meteor shower",snow:"snowfall",storm:"thunderstorm"})[event] || "pond"); continue; }
    el.textContent = wx ? `${town().place} · ${wx.temp}°F, ${weatherWords(wx)}` : town().place;
  }
}
// (an answer that comes back after the site has moved is about the wrong town)
const look=(fresh)=>{const T=town();return annArbor(fresh).then((wx)=>{if(T===town())show(wx);});};
look();
document.addEventListener("townchange",()=>{asked=null;look();});
function refresh(){
 if(!document.hidden && Date.now()-lastCheck>=KEEP-1000){
   lastCheck=Date.now();
   look(true);
 }
}
setInterval(refresh,30000);
document.addEventListener('visibilitychange',refresh);
window.addEventListener('pageshow',refresh);
// How warm it is in the other town right now, for comparing the two: its own station, or Open-Meteo's estimate.
// Only ever asked once the site's been to Austin. null when neither answers, or the weather here is made up
const others = {};
export const otherTown = () => TOWNS[town().id === "tx" ? "mi" : "tx"];
export function otherTemp() {
  if (weatherMood() || ["weather", "wx", "snow", "event"].some((k) => new URLSearchParams(location.search).has(k))) return Promise.resolve(null);
  const T = otherTown(), had = others[T.id];
  if (had && Date.now() - had.at < 4 * KEEP) return had.temp;
  const get = (url) => fetch(url, { signal: AbortSignal.timeout?.(5000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const temp = get(STATION(T)).then((d) => {
    const p = d && d.properties, c = p && p.temperature && num(p.temperature.value);
    if (typeof c === "number" && Math.abs(Date.now() - Date.parse(p.timestamp)) < 75 * 60000) return Math.round((c * 9) / 5 + 32);
    return get(API(T)).then((o) => (o && o.current && num(o.current.temperature_2m) !== null ? Math.round(o.current.temperature_2m) : null));
  }).then((v) => { if (v === null) delete others[T.id]; return v; });
  others[T.id] = { at: Date.now(), temp };
  return temp;
}
// "41° warmer than Ann Arbor"
export const against = (here, there) => (here === there ? `the same as ${otherTown().name}` : `${Math.abs(here - there)}° ${here > there ? "warmer" : "colder"} than ${otherTown().name}`);

// The hour and minute there, for the hands on Burton Tower
const hands={};
export const townTime=()=>weatherMood()?.clock ?? (hands[town().zone]??=new Intl.DateTimeFormat('en-US',{timeZone:town().zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'})).format(new Date()).split(':').map(Number);
