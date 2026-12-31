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

// The sky in a station reading: what it saw falling or hanging in the air if anything, otherwise
// its description ("Mostly Cloudy"). null when neither says
export function stationKind(props) {
  const seen = props && Array.isArray(props.presentWeather) ? props.presentWeather : [];
  const s = (seen.length ? seen.map((w) => `${(w && w.weather) || ""} ${(w && w.rawString) || ""}`).join(" ") : (props && props.textDescription) || "").toLowerCase();
  if (/thunder/.test(s)) return "storm";
  if (/snow|sleet|ice|graupel/.test(s)) return "snow";
  if (/rain|drizzle|shower/.test(s)) return "rain";
  if (/fog|mist|haze/.test(s)) return "fog";
  if (/cloud|overcast/.test(s)) return "cloudy";
  if (/clear|fair|sunny/.test(s)) return "clear";
  // (Camp Mabry often leaves the words out, but it does say what cloud there is)
  const deck = !s.trim() && props && Array.isArray(props.cloudLayers) ? props.cloudLayers.map((l) => l && l.amount) : [];
  if (deck.length) return deck.some((a) => /BKN|OVC|VV/.test(a)) ? "cloudy" : "clear";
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
const FT = { ft: 1, m: 3.28084, km: 3280.84 }, METRES = { m: 1, ft: 0.3048, cm: 0.01 };
const INCH = { inch: 1, in: 1, mm: 1 / 25.4, cm: 1 / 2.54 }, MPH = { mph: 1, "km/h": 0.621371, "m/s": 2.23694, kn: 1.15078 };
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
  const T = town();
  const ask = new URLSearchParams(location.search), fake = ask.get("weather");
  const snow = { 1: 0.05, 0: 0 }[ask.get("snow")];
  const wxAsk = ask.has("wx");
  // The reading with ?wx= and ?snow= laid over it. With no reading at all, only ?wx= makes one
  const faked = (wx) => {
    if (wxAsk) {
      const now = fakeNow(wx && wx.now, location.search);
      wx = { ...(wx || { kind: "clear", temp: now.temp, at: Date.now() }), now };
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
          if(kind==='clear')wx.now.cloud=Math.min(20,wx.now.cloud);
          if(kind==='cloudy')wx.now.cloud=Math.max(65,wx.now.cloud);
          if(kind!=='storm')wx.now.code=Math.min(94,wx.now.code);
          // (how far it can see goes with what it sees: the forecast's fog doesn't hang in the station's clear air)
          const far=p.visibility && num(p.visibility.value);
          if(far!=null)wx.now.vis=far*FT.m;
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

// "ann arbor, michigan · 34°F, snow" wherever the page has a [data-weather] spot
export const michiganTime=(at=Date.now())=>new Date(at).toLocaleTimeString('en-US',{timeZone:town().zone,hour:'numeric',minute:'2-digit',...(town().id==='tx'&&{timeZoneName:'short'})}); // (Austin's an hour behind, so it says whose time it is)
let lastCheck=0;
function show(wx) {
  lastCheck=Date.now();
  document.dispatchEvent(new CustomEvent('weatherreading',{detail:wx}));
  const preview = new URLSearchParams(location.search).get("event");
  for (const el of document.querySelectorAll("[data-weather]")) {
    if (preview) { el.textContent = "Weather preview · " + (({flock:"migration",stars:"meteor shower",snow:"snowfall",storm:"thunderstorm"})[preview] || "pond"); continue; }
    el.textContent = wx ? `${town().place} · ${wx.temp}°F, ${WORDS[wx.kind]}` : town().place;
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
  if (["weather", "wx", "snow", "event"].some((k) => new URLSearchParams(location.search).has(k))) return Promise.resolve(null);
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
export const townTime=()=>(hands[town().zone]??=new Intl.DateTimeFormat('en-US',{timeZone:town().zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'})).format(new Date()).split(':').map(Number);
