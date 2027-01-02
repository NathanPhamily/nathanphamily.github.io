// The pond terminal: press / (or the >_ button in the nav) for a little shell over the site.
// Tab completes, up and down go through earlier commands. Anything that acts on the pond goes
// to pond.js as a "pond:cmd" event, which answers in e.detail.reply
import { annArbor, otherTemp, WORDS } from "./weather.js";
import { town } from "./town.js";
import { setSound, soundOn } from "./sound.js";
import { onStage } from "./bits.js?v=1260";

const opener = document.querySelectorAll("[data-term-open]");
const onHome = !!document.querySelector("[data-textbox]");
const LINKS = {
  resume: "assets/nathan-pham-resume.pdf",
  github: "https://github.com/NathanPhamily",
  linkedin: "https://www.linkedin.com/in/nathan-pham-517514344/",
};

const box = document.createElement("dialog");
box.className = "card term";
box.setAttribute("aria-labelledby", "term-title");
box.innerHTML = `
  <header class="card__head"><h2 id="term-title">Pond terminal</h2><span>type help</span></header>
  <div class="term__out" role="log" aria-live="polite"></div>
  <form class="term__line">
    <label class="term__prompt" for="term-in">nathan@pond:~$</label>
    <input id="term-in" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="send">
  </form>`;
document.body.append(box);
const out = box.querySelector(".term__out"), form = box.querySelector("form"), input = box.querySelector("input");

function print(text, kind = "") {
  for (const line of [].concat(text)) {
    const p = document.createElement("p");
    if (kind) p.className = "term__" + kind;
    p.textContent = line;
    out.append(p);
  }
  out.scrollTop = out.scrollHeight;
}
// Asking the pond to do something; null when there's no pond on this page
function pond(cmd, arg) {
  if (!onHome) return null;
  const detail = { cmd, arg, reply: null };
  document.dispatchEvent(new CustomEvent("pond:cmd", { detail }));
  return detail.reply;
}
const offHome = "The pond is on Home. (try: open home)";

// The projects, read from the Projects page itself
let projects = null;
function getProjects() {
  if (projects) return Promise.resolve(projects);
  const from = document.querySelector(".projects") ? Promise.resolve(document) : fetch("projects.html").then((r) => r.text()).then((t) => new DOMParser().parseFromString(t, "text/html"));
  return from.then((doc) => (projects = [...doc.querySelectorAll(".project[id]:not(.project--soon)")].map((li) => {
    const h = doc.querySelector(`#front-${li.id} h2, #${li.id} h2`), org = h.querySelector(".project__org");
    return { id: li.id, name: h.firstChild.textContent.trim(), org: org ? org.textContent.trim() : "" };
  }))).catch(() => (projects = []));
}
getProjects();

// (the championship: js/bowl.js, fetched only when it's asked for)
const bowl = () => import("./bowl.js");
if (onHome && new URLSearchParams(location.search).has("bowl")) bowl().then((m) => m.arrive());
const leaveFor = (id) => { if (town().id === id) return id === "tx" ? "you're already in Texas. It's bigger than it looks" : "you're already home. Go Blue!"; box.close(); document.dispatchEvent(new CustomEvent("town-go", { detail: id })); return ""; };
const go = (url) => setTimeout(() => { location.href = url; }, 250);
const COMMANDS = {
  help: { about: "list the commands", run: () => Object.entries(COMMANDS).filter(([, c]) => c.about).map(([n, c]) => `${n.padEnd(8)} ${c.about}`) },
  ls: { about: "list the projects", run: () => getProjects().then((list) => list.length ? list.map((p) => `${p.id.padEnd(14)} ${p.name}${p.org ? " · " + p.org : ""}`) : "ls: couldn't read the projects") },
  open: {
    about: "open a project, a page or a link", args: () => ["home", "projects", ...Object.keys(LINKS), ...(projects || []).map((p) => p.id)],
    run: ([what]) => {
      if (!what) return "usage: open <project|home|projects|resume|github|linkedin>";
      if (what === "home") { go("index.html"); return "opening home..."; }
      if (what === "projects") { go("projects.html"); return "opening projects..."; }
      if (LINKS[what]) { window.open(LINKS[what], "_blank", "noopener"); return `opening ${what} in a new tab...`; }
      return getProjects().then((list) => {
        const p = list.find((p) => p.id === what || p.name.toLowerCase() === what);
        if (!p) return `open: no such project: ${what} (try ls)`;
        go(`projects.html#${p.id}`);
        return `opening ${p.name}...`;
      });
    },
  },
  cat: { about: "show a file (try: cat resume)", args: () => ["resume", "card"], run: ([f]) => f === "resume" ? COMMANDS.open.run(["resume"]) : f === "card" ? COMMANDS.whoami.run() : `cat: ${f || "?"}: no such file` },
  whoami: {
    about: "who runs this pond",
    run: () => {
      const dl = document.querySelector("[data-card] .card__info");
      if (!dl) return "Nathan Pham · Computer Engineering · University of Michigan";
      return [...dl.querySelectorAll("div")].map((d) => `${d.querySelector("dt").textContent.toLowerCase().padEnd(8)} ${d.querySelector("dd").textContent}`);
    },
  },
  weather: { get about() { return `the weather in ${town().name} right now`; }, run: () => annArbor().then((wx) => wx ? `${town().place}: ${wx.temp}°F, ${WORDS[wx.kind]}` : "weather: couldn't reach the forecast") },
  dex: { about: "the pond's POKéDEX", run: () => pond("dex") || offHome },
  poke: { about: "poke one of them", args: () => ["wooper", "quagsire", "lapras", "swablu", "wingull", "altaria"], run: ([who]) => pond("poke", who) || offHome },
  summon: { about: "call a legend (lugia, articuno or suicune)", args: () => ["lugia", "articuno", "suicune"], run: ([who]) => pond("summon", who) || offHome },
  ...(onHome ? { pokegear: { about: "open PokéGear", run: () => {
    box.close();
    document.dispatchEvent(new Event("pond:gear"));
    return "";
  } } } : {}),
  shiny: { about: "turn everyone shiny (or back)", run: () => pond("shiny") || offHome },
  rain: { about: "start a shower", run: () => pond("rain") || offHome },
  arrival: { about: "replay WOOPER's entrance", run: () => { const r = pond("arrival"); if (r && !r.startsWith("arrival:")) box.close(); return r || offHome; } },
  ping: { about: "send a sonar ping across the pond", run: () => { const r = pond("ping"); if (r && r.startsWith("ping sent")) box.close(); return r || offHome; } },
  time: { about: "the time of day and the season", run: () => pond("time") || new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) },
  sound: {
    about: "sound on or off", args: () => ["on", "off"],
    run: ([v]) => { setSound(v ? v === "on" : !soundOn()); return `sound ${soundOn() ? "on" : "off"}`; },
  },
  theme: {
    get about() { return `day, dusk, or ${town().slug} (follows the sun there)`; }, args: () => ["day", "dusk", town().slug],
    run: ([v]) => {
      const want = { day: "light", dusk: "dark", "ann-arbor": "auto", austin: "auto", auto: "auto" }[v];
      if (v && !want) return `theme: try day, dusk or ${town().slug}`;
      const root = document.documentElement, btn = document.querySelector("[data-theme-toggle]");
      if (!want) btn.click();
      else for (let i = 0; i < 3 && root.dataset.mode !== want; i++) btn.click();
      const now = root.dataset.theme === "light" ? "day" : "dusk";
      return `theme: ${root.dataset.mode === "auto" ? `${town().name} time (${now} there right now)` : now}`;
    },
  },
  dive: { about: "dive down to the projects", run: () => { const d = document.querySelector("[data-dive]"); if (!d) return "dive: you're already under the water"; box.close(); d.click(); return ""; } },
  history: { about: "earlier commands", run: () => hist.map((h, i) => `${String(i + 1).padStart(3)}  ${h}`) },
  clear: { about: "clear the screen", run: () => { out.textContent = ""; return ""; } },
  exit: { about: "close the terminal", run: () => { box.close(); return ""; } },
  touchdown: { run: () => { if (!onHome) { go("index.html?bowl"); return "The game's at the pond. Heading over..."; } box.close(); bowl().then((m) => m.play()); return ""; } },
  echo: { run: (a) => a.join(" ") },
  // (the secret, js/austin.js: no `about`, so help and Tab don't give it away)
  texas: { run: () => leaveFor("tx") },
  michigan: { run: () => leaveFor("mi") },
  fireworks: { run: () => { if (town().id !== "tx") return "fireworks: command not found"; box.close(); document.dispatchEvent(new Event("tower-show")); return ""; } },
  listen: {
    run: async () => {
      const { listen } = await import("./austin.js");
      print("listening... say Texas, or Michigan. (your browser does the listening; nothing's kept here)", "dim");
      const r = await listen();
      return r.id ? leaveFor(r.id) : r;
    },
  },
  // A year in each, from NOAA's 1991-2020 normals for Camp Mabry and Ann Arbor, and right now from the stations
  compare: {
    run: async () => {
      const [wx, there] = await Promise.all([annArbor(), otherTemp()]), tx = town().id === "tx", here = wx ? wx.temp : null;
      const deg = (v) => (v == null ? "?" : `${v}°F`), row = (a, b, c) => a.padEnd(17) + String(b).padStart(9) + String(c).padStart(11);
      return [row("", "Austin", "Ann Arbor"), row("right now", deg(tx ? here : there), deg(tx ? there : here)), row("January high", "63°F", "32°F"), row("August high", "98°F", "82°F"), row("freezing nights", 12, 130), row("100°F days", 29, 0), row("snow a year", "0.2 in", "61.4 in"), "", "Austin has a winter. It was in February 2021."];
    },
  },
  sudo: { run: () => "nathan is not in the sudoers file. This incident will be reported to PROFESSOR OAK." },
  rm: { run: () => "rm: WOOPER is sitting on it. It won't budge." },
  pwd: { run: () => (onHome ? "/home/nathan/pond" : "/home/nathan/pond/deep") },
};

let hist = [];
try { hist = JSON.parse(sessionStorage.getItem("termhist")) || []; } catch { /* storage blocked */ }
let back = hist.length;

async function run(line) {
  print(`$ ${line}`, "cmd");
  const [name, ...args] = line.trim().split(/\s+/);
  if (!name) return;
  hist = hist.filter((h) => h !== line).concat(line).slice(-50);
  back = hist.length;
  try { sessionStorage.setItem("termhist", JSON.stringify(hist)); } catch { /* storage blocked */ }
  const c = COMMANDS[name.toLowerCase()];
  if (!c) { print(`${name}: command not found (try help)`, "err"); return; }
  const said = await c.run(args.map((a) => a.toLowerCase()));
  if (said) print(said);
}

// Tab: finishing the command or its argument; several matches get listed
function complete() {
  const v = input.value, parts = v.split(/\s+/);
  const pool = parts.length === 1 ? Object.keys(COMMANDS).filter((n) => COMMANDS[n].about) : (COMMANDS[parts[0].toLowerCase()]?.args?.() || []);
  const word = parts[parts.length - 1].toLowerCase(), hits = pool.filter((p) => p.startsWith(word));
  if (hits.length === 1) { parts[parts.length - 1] = hits[0]; input.value = parts.join(" ") + " "; }
  else if (hits.length > 1) {
    let common = word;
    while (hits.every((h) => h.startsWith(hits[0].slice(0, common.length + 1))) && common.length < hits[0].length) common = hits[0].slice(0, common.length + 1);
    if (common !== word) { parts[parts.length - 1] = common; input.value = parts.join(" "); }
    else { print(`$ ${v}`, "cmd"); print(hits.join("  ")); }
  }
}

form.addEventListener("submit", (e) => { e.preventDefault(); const v = input.value; input.value = ""; run(v); });
input.addEventListener("input", () => { if (onHome && /^touch/i.test(input.value)) bowl().then((m) => m.ready()); });
input.addEventListener("keydown", (e) => {
  e.stopPropagation(); // (keeps the pond's secret code from hearing the arrow keys)
  if (e.key === "Tab") { e.preventDefault(); complete(); }
  else if (e.key === "ArrowUp" && back > 0) { e.preventDefault(); input.value = hist[--back]; }
  else if (e.key === "ArrowDown") { e.preventDefault(); back = Math.min(hist.length, back + 1); input.value = hist[back] || ""; }
});
box.addEventListener("click", (e) => {
  const r = box.getBoundingClientRect();
  if (e.target === box && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) stage.shut();
  else if (!getSelection().toString()) input.focus();
});

const stage = onStage(box, "term", () => {
  box.showModal();
  if (!out.childElementCount) print(["Welcome to the pond terminal.", "Type help to see what it can do."], "dim");
  input.focus();
}, { from: () => [...opener].find((b) => b.offsetWidth) || document.querySelector(".nav"), sounds: ["screen", "screenoff"] }).listen();
const open = () => stage.open();
for (const b of opener) b.addEventListener("click", open);
document.addEventListener("keydown", (e) => {
  const t = e.target;
  if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || document.querySelector("dialog[open]")) return;
  if (t.closest && t.closest("input, textarea, select, [contenteditable]")) return;
  e.preventDefault();
  open();
});
