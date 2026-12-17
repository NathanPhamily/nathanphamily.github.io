// The Huron River at Ann Arbor, from the USGS gauge there (04174500): its flow right now,
// against the usual range for the date (the middle half of over a century of records).
// Both addresses and all the reading live here, so a move to USGS's newer service touches
// only this file. (?river=high, low or normal in the address fakes it)
const SITE = "04174500";
const NOW_URL = `https://waterservices.usgs.gov/nwis/iv/?format=json&sites=${SITE}&parameterCd=00060`;
const STAT_URL = `https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=${SITE}&statReportType=daily&statTypeCd=p25,p50,p75&parameterCd=00060`;
const HOUR = 3600000;

// Above the usual range is high, below it low
export function riverState(flow, p25, p75) {
  return flow > p75 ? "high" : flow < p25 ? "low" : "normal";
}

// The usual range for a month and day, from the tab-separated table: its columns found by
// their names, its # notes and its column-format line skipped
export function parseStats(rdb, month, day) {
  const lines = String(rdb || "").split(/\r?\n/).filter((l) => l.trim() && !l.startsWith("#") && !/^\d+[sndt](\t|$)/.test(l));
  if (lines.length < 2) return null;
  const head = lines[0].split("\t");
  const [m, d, a, b, c] = ["month_nu", "day_nu", "p25_va", "p50_va", "p75_va"].map((n) => head.indexOf(n));
  if ([m, d, a, b, c].some((i) => i < 0)) return null;
  for (const line of lines.slice(1)) {
    const f = line.split("\t");
    if (Number(f[m]) !== month || Number(f[d]) !== day) continue;
    const v = [f[a], f[b], f[c]].map((s) => (s && s.trim() ? Number(s) : NaN));
    return v.every(Number.isFinite) ? { p25: v[0], p50: v[1], p75: v[2] } : null;
  }
  return null;
}

// Today's month and day in Ann Arbor
function today() {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/Detroit", month: "numeric", day: "numeric" }).formatToParts(new Date());
  return ["month", "day"].map((t) => Number(parts.find((p) => p.type === t).value));
}

// { state, flow, at } or null: if either answer is missing or the reading is over 6 hours old.
// Kept for an hour this visit, and asked once per page
let asked = null;
export function huron() {
  return (asked ||= look());
}
async function look() {
  const fake = new URLSearchParams(location.search).get("river");
  if (["high", "low", "normal"].includes(fake)) return { state: fake, flow: null, at: Date.now() };
  try {
    const kept = JSON.parse(sessionStorage.getItem("huron"));
    if (kept && kept.river && Date.now() - kept.got < HOUR) return kept.river;
  } catch { /* storage blocked */ }
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 5000);
  const get = (url, as) => fetch(url, { signal: stop.signal }).then((r) => (r.ok ? r[as]() : null)).catch(() => null);
  const [now, stats] = await Promise.all([get(NOW_URL, "json"), get(STAT_URL, "text")]);
  clearTimeout(timer);
  const river = read(now, stats);
  if (river) try { sessionStorage.setItem("huron", JSON.stringify({ got: Date.now(), river })); } catch { /* storage blocked */ }
  return river;
}
function read(now, stats) {
  try {
    const values = now.value.timeSeries[0].values[0].value, last = values[values.length - 1];
    const flow = Number(last.value), at = Date.parse(last.dateTime);
    // (the gauge writes -999999 when it has no reading)
    if (!Number.isFinite(flow) || flow < 0 || !(Date.now() - at <= 6 * HOUR)) return null;
    const usual = parseStats(stats, ...today());
    return usual ? { state: riverState(flow, usual.p25, usual.p75), flow, at } : null;
  } catch { return null; }
}
