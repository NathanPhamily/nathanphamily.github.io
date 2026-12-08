// The real weather in Ann Arbor right now, and today's and tomorrow's sunrise and sunset there,
// from Open-Meteo (free, no key). The request only carries Ann Arbor's coordinates, never the
// visitor's location. Kept for 20 minutes in
// sessionStorage; null if it can't be reached. (?weather=snow in the address fakes one)
const API = "https://api.open-meteo.com/v1/forecast?latitude=42.28&longitude=-83.74&current=temperature_2m,weather_code&temperature_unit=fahrenheit&daily=sunrise,sunset&timezone=America%2FDetroit&timeformat=unixtime&forecast_days=2";
const KEEP = 20 * 60 * 1000;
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

let asked = null;
export function annArbor(fresh = false) {
  if (asked && !fresh) return asked;
  const fake = new URLSearchParams(location.search).get("weather");
  if (KINDS.includes(fake)) return (asked = Promise.resolve({ kind: fake, temp: fake === "snow" ? 27 : 61, at: Date.now() }));
  try {
    const kept = JSON.parse(sessionStorage.getItem("weather"));
    // (a reading kept from before the sun times were asked for counts as out of date)
    if (!fresh && kept && kept.sun && Date.now() - kept.at < KEEP) return (asked = Promise.resolve(kept));
  } catch { /* storage blocked */ }
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 5000);
  asked = fetch(API, { signal: stop.signal })
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => {
      const c = d && d.current;
      if (!c || typeof c.weather_code !== "number") return null;
      const wx = { kind: kindOf(c.weather_code), temp: Math.round(c.temperature_2m), at: Date.now() };
      const day = d.daily;
      if (day && Array.isArray(day.sunrise) && Array.isArray(day.sunset)) wx.sun = day.sunrise.map((r, i) => [r * 1000, day.sunset[i] * 1000]);
      try { sessionStorage.setItem("weather", JSON.stringify(wx)); } catch { /* storage blocked */ }
      return wx;
    })
    .catch(() => null)
    .finally(() => clearTimeout(timer));
  return asked;
}

// The pond's time of day from Ann Arbor's sky: dawn from 45 minutes before sunrise to an hour
// after, dusk from an hour before sunset to 45 minutes after, day between, night otherwise.
// null without sun times (the forecast couldn't be reached, or ?weather= faked one)
const HOUR = 3600000;
export function sunPhase(wx, now = Date.now()) {
  if (!wx || !Array.isArray(wx.sun) || !wx.sun.length) return null;
  for (const [rise, set] of wx.sun) {
    if (now >= rise - 0.75 * HOUR && now < rise + HOUR) return "dawn";
    if (now >= rise + HOUR && now < set - HOUR) return "day";
    if (now >= set - HOUR && now < set + 0.75 * HOUR) return "dusk";
  }
  return "night";
}
// Whether the sun is up in Ann Arbor right now (null without sun times, or if they're out of date)
export function daylight(wx, now = Date.now()) {
  if (!wx || !Array.isArray(wx.sun) || !wx.sun.length) return null;
  if (now < wx.sun[0][0] - 24 * HOUR || now > wx.sun[wx.sun.length - 1][1] + 12 * HOUR) return null;
  return wx.sun.some(([rise, set]) => now >= rise && now < set);
}
// Today's (or, after dark, tomorrow's) sunrise and sunset, as Ann Arbor clock times
export function sunTimes(wx, now = Date.now()) {
  if (!wx || !Array.isArray(wx.sun) || !wx.sun.length) return null;
  const [rise, set] = wx.sun.find(([, s]) => now < s + 0.75 * HOUR) || wx.sun[wx.sun.length - 1];
  const at = (t) => new Date(t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit", timeZone: "America/Detroit" });
  return { rise: at(rise), set: at(set) };
}

export const WORDS = { clear: "clear", cloudy: "cloudy", fog: "fog", rain: "rain", snow: "snow", storm: "storms" };

// "ann arbor, michigan · 34°F, snow" wherever the page has a [data-weather] spot
function show(wx) {
  for (const el of document.querySelectorAll("[data-weather]")) {
    el.textContent = wx ? `ann arbor, michigan · ${wx.temp}°F, ${WORDS[wx.kind]}` : "ann arbor, michigan";
  }
}
annArbor().then(show);
setInterval(() => annArbor(true).then((wx) => wx && show(wx)), KEEP);
