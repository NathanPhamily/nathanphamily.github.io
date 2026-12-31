// The secret: say "texas" and the site packs up and moves to the University of Texas at Austin, tower, oaks, weather
// and all; say "michigan" and it comes home. Saying it is typing it anywhere on a page (not in a box), the hidden
// commands in the pond terminal (texas, michigan, or listen to say it out loud), five quick taps on the pond's tower
// for phones, or a link ending in ?texas. The scene's in js/evolve-town.js, the two towns in js/town.js. It lasts for
// the visit, always says it's only visiting, and there's a way home on the page.
// And for one friend, a link ending in ?ut: it's in Austin already and doesn't say a word about it. Then it evolves
// back in front of them: after 45 seconds, or as soon as they open Projects, Contact or the résumé, or type "michigan"
import { town, prank, moveTo, catchUp } from "./town.js";

const root = document.documentElement, $ = (s) => document.querySelector(s);
const WORDS = { texas: "tx", hookem: "tx", michigan: "mi", goblue: "mi" }, LONGEST = 8;
const page = location.pathname.replace(/\/$/, "/index.html").split("/").pop().replace(".html", "");

/* ---------- What the pages say ---------- */
// [where, what it says in Austin, and what it says there while it's keeping quiet]. Only the place changes: the
// projects, the résumé, the teams and the ways to get in touch are the real ones and stay put
const TEXT = [
  [".affiliation", 'The University of Texas at Austin <i aria-hidden="true">·</i> <span>Class of ’28</span>'],
  ["#tour .scene:first-child .scene__txt > p:last-child", "I study computer engineering at Michigan. The pond is having a phase.", "I study computer engineering at Texas. Here’s what I’ve been making."],
  [".card__info > div:first-child dd", "The University of Texas at Austin (just visiting)", "The University of Texas at Austin"],
  [".letter__to", "The University of Texas at Austin<br>Austin, Texas"],
  [".postmark__town", "AUSTIN"],
  [".cmd__ask [data-town-name]", "Austin"],
  // (what This Pond says about itself, on Projects)
  [".hood li:nth-child(2)", "<b>Real sky</b> The sun and moon are worked out for Austin, minute by minute."],
  ["[data-tour] li:nth-child(1) span", "The UT Tower, the live oaks and a pond where Pokémon meet, fish and play. It can follow the real time of day in Austin."],
  ["[data-tour] li:nth-child(2) span", "When it’s raining in Austin, it can rain here too. So can fog and storms. Snow is a big ask."],
];
const TITLES = {
  index: ["Nathan Pham · Howdy from Austin", "Nathan Pham · Computer Engineering Portfolio | Texas Engineering"],
  contact: ["Contact Nathan Pham · Howdy from Austin", "Contact Nathan Pham · Texas Engineering"],
};
const was = new Map(), title = document.title, icon = $('link[rel="icon"]'), leaf = icon?.getAttribute("href");
const swap = (el, key, v) => { if (!was.has(el)) was.set(el, {}); const had = was.get(el); if (!(key in had)) had[key] = key === "html" ? el.innerHTML : el.getAttribute(key); const to = v ?? had[key]; if (key === "html") { if (el.innerHTML !== to) el.innerHTML = to; } else if (to !== null) el.setAttribute(key, to); };
function words() {
  const tx = town().id === "tx";
  for (const [where, html, quiet] of TEXT) for (const el of document.querySelectorAll(where)) if (tx || was.has(el)) swap(el, "html", tx ? (prank() && quiet) || html : null);
  // (the pictures of the pond with its tower in them)
  for (const [where, key] of [["img[src*='pond/campus']", "src"], ["video[poster*='pond/campus']", "poster"], ["video[data-src*='pond/campus']", "data-src"]])
    for (const el of document.querySelectorAll(where)) if (tx || was.has(el)) { const from = el.getAttribute(key); swap(el, key, tx ? from.replace(/campus(-tx)?\./, "campus-tx.") : null); }
  document.title = tx ? TITLES[page]?.[+prank()] || title : title;
  if (icon) icon.setAttribute("href", tx ? leaf.replace("favicon", "favicon-tx") : leaf);
  import("./cast.js").then((c) => c.coatWooper?.()).catch(() => {});
  const says = tx && !prank();
  let home = $(".townhome");
  if (says && !home) {
    const [by, how] = page === "projects" ? [$(".nav"), "after"] : page === "contact" ? [$(".cmd .cmd__ask"), "after"] : page === "index" ? [$(".affiliation"), "after"] : [$("#main"), "prepend"];
    home = document.createElement("button"); home.type = "button"; home.className = "townhome";
    home.innerHTML = "Just visiting! I really go to Michigan. <u>Go home</u>";
    home.addEventListener("click", () => convert("mi"));
    by?.[how](home);
  } else if (!says) home?.remove();
  campusLine(tx);
}
// One real thing happening at UT, under the name on Home. Nothing at all if the calendar doesn't answer
let line = 0;
async function campusLine(tx) {
  const me = ++line;
  if (!tx || page !== "index") { $(".campus")?.remove(); return; }
  const e = await import("./events.js").then((m) => m.campus()).catch(() => null);
  if (me !== line || !e || $(".campus")) return;
  const p = document.createElement("p"), a = document.createElement(e.href ? "a" : "span"), when = document.createElement("b");
  p.className = "campus"; when.textContent = `${e.when} at UT`; a.textContent = e.title; a.title = [e.title, e.where].filter(Boolean).join(", ");
  if (e.href) Object.assign(a, { href: e.href, target: "_blank", rel: "noopener" });
  p.append(when, " ", a); $(".workline")?.after(p);
}
document.addEventListener("townchange", words);
if (town().id === "tx") words();

/* ---------- Going ---------- */
let going = false;
export async function convert(id, more = {}) {
  if (going || id === town().id) return false;
  going = true;
  const from = town().id;
  if (prank()) more = { ending: "Got you. I still go to Michigan.", ...more };
  try {
    const { play } = await import("./evolve-town.js");
    return await play(from, id, () => moveTo(id), more);
  } catch { moveTo(id); return true; } // (the scene didn't arrive: go anyway)
  finally { going = false; if (prank()) arm(20); }
}

/* ---------- Saying it ---------- */
let typed = "";
document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1 || e.target.closest?.("input, textarea, select, [contenteditable]")) return;
  typed = (typed + e.key.toLowerCase()).slice(-LONGEST);
  for (const w in WORDS) if (typed.endsWith(w)) { typed = ""; convert(WORDS[w]); }
});
document.addEventListener("town-go", (e) => convert(e.detail)); // (the terminal, and the taps on the tower: js/pond.js)

// Out loud. Only when it's asked for, for one go: the browser asks for the microphone, and it's the browser (for
// Chrome, Google; for Safari, Apple) that turns it into words. Resolves with what to say about it
export function listen() {
  const Ears = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Ears) return Promise.resolve("listen: this browser can't. Type texas or michigan instead");
  return new Promise((done) => {
    const ear = new Ears(); let heard = "";
    ear.lang = "en-US"; ear.interimResults = true; ear.continuous = false;
    const stop = setTimeout(() => ear.stop(), 9000);
    ear.onresult = (e) => {
      heard = [...e.results].map((r) => r[0].transcript).join(" ").toLowerCase();
      const id = /texas|austin|longhorn/.test(heard) ? "tx" : /michigan|ann arbor|go blue/.test(heard) ? "mi" : null;
      if (id) { ear.onresult = null; ear.stop(); done({ id }); }
    };
    ear.onerror = (e) => done(e.error === "not-allowed" ? "listen: no microphone. Type texas or michigan instead" : "listen: didn't catch that");
    ear.onend = () => { clearTimeout(stop); done(heard ? `listen: heard “${heard}”. Say Texas, or Michigan` : "listen: didn't hear anything"); };
    try { ear.start(); } catch { done("listen: couldn't start"); }
  });
}

/* ---------- Sent by a friend ---------- */
// (the page is arriving, or on its way to another one)
const moving = () => document.prerendering || root.classList.contains("way-in") || root.classList.contains("tide-in") || root.dataset.still !== undefined && !!window.scenes?.on?.() || !!window.scenes?.on?.();
const settled = (more, then, left = 200) => { const when = () => ((moving() || more()) && left-- > 0 ? setTimeout(when, 100) : then()); when(); };

// ?ut: how long they've had to believe it, counted only while they're looking, and kept through a refresh
const BELIEVE = 45;
let count = 0;
function arm(sec) {
  clearInterval(count);
  let had = 0; try { had = +sessionStorage.getItem("prank-had") || 0; } catch { /* storage blocked */ }
  if (sec !== undefined) had = BELIEVE - sec;
  count = setInterval(() => {
    if (!prank()) return clearInterval(count);
    if (document.hidden || document.prerendering || going) return;
    had++; try { sessionStorage.setItem("prank-had", had); } catch { /* storage blocked */ }
    if (had < BELIEVE || moving()) return;
    clearInterval(count); convert("mi");
  }, 1000);
}
function quietly() {
  if (!prank()) return;
  // (on Projects or Contact: long enough to see that it's all still Texas)
  if (page === "projects" || page === "contact") settled(() => false, () => setTimeout(() => prank() && convert("mi"), 1100));
  else arm();
  // The song, at their first tap or key: until then the browser won't let it
  const first = (e) => {
    if (e.type === "keydown" && ["Shift", "Control", "Alt", "Meta", "Tab"].includes(e.key)) return;
    for (const t of ["pointerup", "keydown"]) removeEventListener(t, first, true);
    if (!prank() || going || e.target.closest?.("[data-sound]")) return;
    let sung = false; try { sung = !!sessionStorage.getItem("prank-sung"); sessionStorage.setItem("prank-sung", "1"); } catch { /* storage blocked */ }
    if (!sung) Promise.all([import("./sound.js"), import("./songs.js")]).then(([s, m]) => { s.borrow(); m.sing("eyes"); }).catch(() => {});
  };
  for (const t of ["pointerup", "keydown"]) addEventListener(t, first, { capture: true, passive: true });
}
// The résumé says Michigan at the top, so the scene comes first and has the way to it at the end
addEventListener("click", (e) => {
  const a = prank() && !going && e.target.closest?.('a[href$="nathan-pham-resume.pdf"]');
  if (!a) return;
  e.preventDefault(); e.stopImmediatePropagation();
  document.querySelector("#links:popover-open")?.hidePopover();
  convert("mi", { link: { href: a.href, text: "Résumé ↗", newTab: true } });
}, true);

const ask = new URLSearchParams(location.search), wants = ["texas", "ut", "town"].filter((k) => ask.has(k));
if (wants.length) {
  // (off the address, so a refresh doesn't do it again)
  for (const k of wants) ask.delete(k);
  history.replaceState(history.state, "", location.pathname + (ask.size ? "?" + ask : "") + location.hash);
}
if (wants.includes("ut")) try { sessionStorage.removeItem("prank-had"); sessionStorage.removeItem("prank-sung"); } catch { /* storage blocked */ }
if (wants.includes("texas") && town().id !== "tx") {
  // (as soon as there's a pond to do it to, and instead of the pond's own opening)
  settled(() => !!$(".hero") && root.dataset.met === undefined, () => { convert("tx"); setTimeout(() => $(".greet button")?.click(), 900); });
}
if (document.prerendering) document.addEventListener("prerenderingchange", () => { catchUp(); quietly(); }, { once: true }); else quietly();
addEventListener("pageshow", (e) => { if (e.persisted) { catchUp(); if (prank()) arm(); } });
