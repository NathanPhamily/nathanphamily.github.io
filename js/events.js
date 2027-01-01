// What's on at the University of Texas this week, from its own public calendar, for one line on Home while the site's
// in Austin (js/austin.js). Never asked in Ann Arbor. null if it doesn't answer, or has nothing that would fit
const FROM = "https://calendar.utexas.edu/api/2/events?days=7&pp=20", ZONE = "America/Chicago", KEEP = 60 * 60000;
const day = (d) => d.toLocaleDateString("en-US", { timeZone: ZONE });
// "Today, 7 PM", "Friday, 1:30 PM", or only the day when it's on all day
function when(start, all, now) {
  const today = day(start) === day(now), name = today || (all && start < now) ? "Today" : start.toLocaleDateString("en-US", { timeZone: ZONE, weekday: "long" });
  return all ? name : `${name}, ${start.toLocaleTimeString("en-US", { timeZone: ZONE, hour: "numeric", minute: "2-digit" }).replace(":00", "")}`;
}
function fits(e, now) {
  const i = e?.event_instances?.[0]?.event_instance, start = new Date(i?.start), title = String(e?.title || "").replace(/\s+/g, " ").trim();
  // (no deadlines, no games in somebody else's town, nothing that's over, and nothing that came through garbled)
  if (!title || title.length > 60 || /\ufffd|\bappl(y|ications?)\b|deadline|cancell?ed|\bat [A-Z]\w+$/i.test(title) || !e.location_name || e.private || (e.status && e.status !== "live") || isNaN(start)) return null;
  if (!i.all_day && new Date(i.end || +start + 36e5) < now) return null;
  const href = /^https:\/\/calendar\.utexas\.edu\//.test(e.localist_url || "") ? e.localist_url : "";
  return { title, when: when(start, i.all_day, now), where: e.location_name, href, all: !!i.all_day, at: +start };
}
export async function campus() {
  try { const had = JSON.parse(sessionStorage.getItem("ut-event")); if (had && Date.now() - had.asked < KEEP) return had.e; } catch { /* nothing kept */ }
  const r = await fetch(FROM, { signal: AbortSignal.timeout?.(6000) }); if (!r.ok) return null;
  const now = new Date(), list = ((await r.json()).events || []).map((x) => fits(x.event, now)).filter(Boolean);
  // (something with a time still to come is better than an exhibition that's up all month)
  const e = list.filter((x) => !x.all && x.at > now).sort((a, b) => a.at - b.at)[0] || list[0] || null;
  if (e) try { sessionStorage.setItem("ut-event", JSON.stringify({ asked: Date.now(), e })); } catch { /* storage blocked */ }
  return e;
}
