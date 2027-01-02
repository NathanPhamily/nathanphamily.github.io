import { createGrid } from "./ascii.js";

const root = document.querySelector("[data-lily-log]");
const water = root.querySelector("ol");
const note = root.querySelector("[role=status]");
const api = "https://api.github.com";
const cacheKey = "pond-lily-activity-v1";
const day = 86_400_000;
const week = 7 * day;
const quiet = "The pond’s quiet right now.";
const dateLabel = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

function monday(now) {
  const date = new Date(now);
  date.setUTCHours(0, 0, 0, 0);
  return +date - ((date.getUTCDay() + 6) % 7) * day;
}

async function github(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(9000) });
  if (!response.ok) throw new Error("GitHub activity unavailable");
  return response;
}

async function commitCount({ payload, repo }) {
  if (Number.isSafeInteger(payload.size) && payload.size >= 0) return payload.size;
  if (!/^[a-f0-9]{40}$/i.test(payload.before) || !/^[a-f0-9]{40}$/i.test(payload.head)) return null;
  if (/^0+$/.test(payload.head)) return 0;
  if (/^0+$/.test(payload.before) || !/^[\w.-]+\/[\w.-]+$/.test(repo?.name)) return null;
  const response = await github(`${api}/repos/${repo.name}/compare/${payload.before}...${payload.head}?per_page=1`);
  const comparison = await response.json();
  return Number.isSafeInteger(comparison.total_commits) && comparison.total_commits >= 0 ? comparison.total_commits : null;
}

async function loadWeeks(start, now) {
  try {
    const saved = JSON.parse(localStorage.getItem(cacheKey));
    if (saved?.start === start && now >= saved.at && now - saved.at < 3_600_000 && saved.weeks?.length === 12) return saved.weeks;
  } catch { /* Storage is optional. */ }

  const events = [];
  let capped = false;
  for (let page = 1; page <= 3; page++) {
    const response = await github(`${api}/users/NathanPhamily/events/public?per_page=100&page=${page}`);
    const batch = await response.json();
    if (!Array.isArray(batch)) throw new Error("Invalid activity feed");
    events.push(...batch);
    capped = batch.length === 100 && (!response.headers.has("link") || /rel="next"/.test(response.headers.get("link")));
    if (!capped || batch.some(event => Date.parse(event.created_at) < start)) break;
  }

  // GitHub currently retains 30 days, or fewer if the event feed reaches its cap.
  const earliest = Math.max(now - 30 * day, capped || events.length >= 300
    ? Math.min(...events.map(event => Date.parse(event.created_at))) : -Infinity);
  const weeks = Array.from({ length: 12 }, (_, i) => {
    const from = start + i * week;
    return { count: 0, available: from + week > earliest, partial: from < earliest };
  });
  const pushes = [...new Map(events.filter(event => event.type === "PushEvent" && event.payload &&
    Date.parse(event.created_at) >= Math.max(start, earliest) && Date.parse(event.created_at) <= now)
    .map(event => [event.id, event])).values()];

  // Cap comparison requests to leave room in GitHub's shared unauthenticated limit.
  const toCompare = pushes.filter(event => !Number.isSafeInteger(event.payload.size));
  const allowed = new Set(toCompare.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)).slice(0, 42));
  for (let i = 0; i < pushes.length; i += 6) {
    await Promise.all(pushes.slice(i, i + 6).map(async event => {
      const bin = weeks[Math.floor((Date.parse(event.created_at) - start) / week)];
      if (!bin) return;
      let count = null;
      if (Number.isSafeInteger(event.payload.size) || allowed.has(event)) {
        try { count = await commitCount(event); } catch { /* Mark this week incomplete. */ }
      }
      if (count === null) bin.partial = true;
      else bin.count += count;
    }));
  }

  try { localStorage.setItem(cacheKey, JSON.stringify({ start, at: Date.now(), weeks })); } catch { /* Storage is optional. */ }
  return weeks;
}

const pads = Array.from({ length: 12 }, (_, i) => {
  const button = document.createElement("button");
  button.type = "button";
  button.setAttribute("aria-pressed", "false");
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  const label = document.createElement("span");
  label.setAttribute("aria-hidden", "true");
  button.append(canvas, label);
  const item = document.createElement("li");
  item.append(button);
  water.append(item);
  const grid = createGrid(canvas, ["rock", "line", "reed", "grass", "leaf", "water", "foam", "pink", "cream"], { fontSize: () => 7 });
  grid.resize({ width: 100, height: 70 });
  for (const event of ["pointerenter", "focus", "click"]) button.addEventListener(event, () => {
    if (event === "click") water.querySelector('[aria-pressed="true"]')?.setAttribute("aria-pressed", "false");
    if (event === "click") button.setAttribute("aria-pressed", "true");
    note.textContent = button.getAttribute("aria-label");
  });
  return { button, label, grid, i };
});

function paint(start, weeks, message) {
  const max = Math.max(1, ...weeks.map(bin => bin.count));
  for (const { button, label, grid, i } of pads) {
    const { count, available, partial } = weeks[i];
    const from = start + i * week;
    const range = `${dateLabel.format(from)}–${dateLabel.format(from + 6 * day)} UTC`;
    label.textContent = dateLabel.format(from);
    const commits = `${count} ${count === 1 ? "commit" : "commits"}`;
    const detail = !available ? message || "Outside the available GitHub history."
      : partial ? (count ? `At least ${commits}. This week has incomplete data.` : "This week has incomplete data.")
      : `${commits}.`;
    button.setAttribute("aria-label", `${range}. ${detail}`);
    const strength = available ? Math.sqrt(count / max) : 0;
    const radius = 6 + Math.round(strength * 4);
    const active = available && count > 0;
    const light = active ? "leaf" : "line";
    const middle = active ? "grass" : "rock";
    const shadow = active ? "reed" : "rock";
    const cx = Math.floor(grid.cols / 2), cy = 5 + i % 2;
    grid.readPalette();
    grid.clear();

    // Three broad bands seen from above, with an open wedge on the right.
    for (let row = -2; row <= 2; row++) {
      const left = -radius + (Math.abs(row) === 2 ? 3 : Math.abs(row));
      const right = radius - (Math.abs(row) === 2 ? 3 : Math.abs(row) === 1 ? 1 : 5);
      for (let col = left; col <= right; col++) {
        const rim = col === left || col === right || row === -2;
        let glyph = row < 0 ? "+" : row > 0 ? "#" : "=";
        let ink = row === 2 ? shadow : row < 0 || rim ? light : middle;
        if (rim && col === left) glyph = row < 0 ? "/" : row > 0 ? "\\" : "(";
        else if (rim && col === right) glyph = row < 0 ? "\\" : row > 0 ? "/" : "<";
        else if (row === -2) glyph = "-";
        else if (row === 0 && col === 0) glyph = "*";
        else if (row === 1 && Math.abs(col) === 2) { glyph = col < 0 ? "/" : "\\"; ink = light; }
        grid.put(cx + col, cy + row, glyph, grid.INK[ink]);
      }
    }

    const ripple = (x, y, marks, ink) => {
      for (let k = 0; k < marks.length; k++) grid.put(cx + x + k, cy + y, marks[k], grid.INK[ink]);
    };
    ripple(-radius - 2, 2, ".~", "water");
    ripple(radius + 1, 0, "~.", "water");
    ripple(-radius, 3, "~", "foam");
    ripple(-radius + 1, 3, "~--", "water");
    ripple(2, 3, "--~~.", "water");
    if (cy === 5) ripple(-4, 4, ".~~.", "water");
    if (active && strength === 1) {
      ripple(-3, -4, "\\|/", "pink");
      ripple(-4, -3, "-(*)-", "cream");
      ripple(-3, -2, "/|\\", "pink");
    }
    grid.render();
  }
}

const observer = new IntersectionObserver(entries => {
  if (!entries.some(entry => entry.isIntersecting)) return;
  observer.disconnect();
  const now = Date.now(), start = monday(now) - 11 * week;
  const calm = Array.from({ length: 12 }, () => ({ count: 0, available: false, partial: false }));
  paint(start, calm, "Looking for ripples…");
  async function showActivity() {
    let weeks, message;
    try {
      weeks = await loadWeeks(start, now);
      message = "Explore a pad for its week and commit count.";
    } catch {
      weeks = calm;
      message = quiet;
    }
    paint(start, weeks, message === quiet ? quiet : "");
    note.textContent = message;
    new MutationObserver(() => paint(start, weeks, message === quiet ? quiet : ""))
      .observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  }
  void showActivity();
});
observer.observe(root);
