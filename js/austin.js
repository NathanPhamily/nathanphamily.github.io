// The secret: say "texas" and the site packs up and moves to the University of Texas at Austin, tower, oaks, weather
// and all; say "michigan" and it comes home. Saying it is typing it anywhere on a page (not in a box), the hidden
// commands in the pond terminal (texas, michigan, or listen to say it out loud), five quick taps on the pond's tower
// for phones, or a link ending in ?texas for sending to a friend. The scene's in js/evolve-town.js, the two towns in
// js/town.js. It lasts for the visit, always says it's only visiting, and there's a way home on the page
import { town, moveTo } from "./town.js";

const root = document.documentElement, $ = (s) => document.querySelector(s);
const WORDS = { texas: "tx", hookem: "tx", michigan: "mi", goblue: "mi" }, LONGEST = 8;

/* ---------- What the pages say ---------- */
// [where, what it says in Austin]. Only the place changes: the projects, the résumé, the teams and the ways to get in
// touch are the real ones and stay put
const TEXT = [
  [".affiliation", 'The University of Texas at Austin <i aria-hidden="true">·</i> <span>Class of ’28</span>'],
  ["#tour .scene:first-child .scene__txt > p:last-child", "I study computer engineering at Michigan. Please don’t tell them about this."],
  [".card__info > div:first-child dd", "The University of Texas at Austin (just visiting)"],
  [".letter__to", "The University of Texas at Austin<br>Austin, Texas"],
  [".postmark__town", "AUSTIN"],
  ["#main .cmd__ask:has([data-clock]) [data-town-name]", "Austin"],
];
const was = new Map();
let title = document.title;
function words() {
  const tx = town().id === "tx";
  for (const [where, html] of TEXT) for (const el of document.querySelectorAll(where)) {
    if (!was.has(el)) was.set(el, el.innerHTML);
    el.innerHTML = tx ? html : was.get(el);
  }
  document.title = tx ? "Nathan Pham · Howdy from Austin" : title;
  let home = $(".townhome");
  const by = $(".affiliation") || $("[data-pokegear], main .cmd__ask");
  if (tx && !home && by) {
    home = document.createElement("button"); home.type = "button"; home.className = "townhome";
    home.innerHTML = "Just visiting! I really go to Michigan. <u>Go home</u>";
    home.title = "Or type “michigan”"; home.addEventListener("click", () => convert("mi"));
    by.after(home);
  } else if (!tx) home?.remove();
}
document.addEventListener("townchange", words);
words();

/* ---------- Going ---------- */
let going = false;
export async function convert(id) {
  if (going || id === town().id) return false;
  going = true;
  const from = town().id;
  try {
    const { play } = await import("./evolve-town.js");
    return await play(from, id, () => moveTo(id));
  } catch { moveTo(id); return true; } // (the scene didn't arrive: go anyway)
  finally { going = false; }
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
// ?texas plays it once the page has settled, and comes off the address so a refresh doesn't do it again
const ask = new URLSearchParams(location.search);
if (ask.has("texas")) {
  ask.delete("texas");
  history.replaceState(history.state, "", location.pathname + (ask.size ? "?" + ask : "") + location.hash);
  let left = 200;
  const when = () => ((root.dataset.greet !== undefined || root.dataset.still !== undefined || root.classList.contains("way-in") || (($(".hero") && root.dataset.met === undefined))) && left-- > 0 ? setTimeout(when, 120) : setTimeout(() => convert("tx"), 1400));
  when();
}
