// Going from page to page: each has a scene of its own (js/scene.js, js/scenes.js). Projects is WOOPER's
// dive off the bank, Contact a letter PELIPPER drops off, and each project something from it. The page being
// left plays the first half, the one it opens the rest, and going back plays it the other way.
// (To the pond it's the water: see js/tide.js.)
// (Not a module, and in the head: it has to be there with the next page's first frame.)
(() => {
const root = document.documentElement;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const TO = { "#caleb": "caleb", "#thermistordaq": "board", "#this-pond": "chars", "#michillion": "quiz" };
const file = (u) => u.pathname.replace(/\/$/, "/index.html").replace(/\.html$/, "").split("/").pop();

// A painted scene, where there is one and the browser can draw it (js/scene.js): [its name, where it starts, where it ends]
function sceneTo(a, u) {
  if (!window.scenes || u.origin !== location.origin || u.search) return null;
  const page = file(u), at = file(location), dry = !root.classList.contains("deep-in") || !!document.querySelector("[data-deep][hidden]");
  if (page === "contact") return at === "contact" ? null : ["mail", 0, 1];
  if (page === "projects") {
    // (on Projects itself, only the menus' links go anywhere: the rest are places on the page)
    if (at === "projects" && dry && !(u.hash && a.closest(".nav, dialog, .entry__next, .upnext"))) return null;
    if (at === "projects" && !a.closest(".nav, .dive-nav, dialog, .entry__next, .upnext")) return null;
    return [TO[u.hash.split("/")[0]] || "leap", 0, 1];
  }
  // (back out the way it came. Scrolling up off the page is still the water)
  if (page === "index" && a.closest(".nav")) return at === "contact" ? ["mail", 1, 0] : at === "projects" && dry ? ["leap", 1, 0] : null;
  return null;
}
window.sceneOf = (a) => (a.matches("a[href]") && !a.target && !reduceMotion.matches ? sceneTo(a, new URL(a.href)) : null);

// A scrollbar coming or going makes the page wider or narrower without the window changing size: everything
// that draws itself to fit is told
let wide = 0;
new ResizeObserver(([e]) => { const w = e.contentRect.width; if (wide && Math.abs(w - wide) > 0.6) dispatchEvent(new Event("resize")); wide = w; }).observe(root);
// (not in the middle of a scene, though: it only borrows the scrollbar's room, and everything would stop to
// draw itself again. If the page did end up another size, they're told once it's over)
const size = () => [root, document.querySelector("[data-pond]"), document.querySelector(".hero")].map((el) => (el ? `${el.clientWidth},${el.clientHeight}` : "")).join();
let due = 0, before = "";
addEventListener("resize", (e) => {
  if (e.isTrusted || !window.scenes?.on()) return;
  e.stopImmediatePropagation();
  if (due) return;
  const later = () => { if (window.scenes.on()) { due = setTimeout(later, 90); return; } due = 0; if (size() !== before) dispatchEvent(new Event("resize")); };
  due = setTimeout(later, 90);
}, true);

let going = false, hurry = false;
const long = () => (hurry ? 1 : window.scenes.pace());
function tidy() {
  going = false;
  window.scenes?.stop();
  root.classList.remove("way-in");
  // (arrive() marks the rest with an empty value: "" is still a rest, and the pond stays frozen until it's gone)
  if ("still" in root.dataset) { delete root.dataset.still; document.dispatchEvent(new CustomEvent("pond-rest", { detail: false })); }
  document.querySelectorAll("canvas.way").forEach((c) => c.remove());
}
const rect = (el) => { const { left, top, width, height } = el.getBoundingClientRect(); return { left, top, width, height }; };
function travel(a, u, [name, from, to]) {
  const cut = window.scenes.cut(name), at = rect(a);
  const here = file(u) === file(location) && document.getElementById(u.hash.slice(1).split("/")[0] || "projects");
  let gone = false;
  if (!here) { ahead(u.href); document.dispatchEvent(new CustomEvent("pond-rest", { detail: true })); } // (it gets ready while the scene plays, and the pond holds still for it)
  const go = () => {
    if (gone) return;
    gone = true;
    if (here) {
      document.querySelector("#links:popover-open")?.hidePopover();
      document.dispatchEvent(new Event("ashore")); // (out of the dive, if that's where it was clicked)
      if (u.hash && u.hash !== location.hash) location.hash = u.hash;
      here.scrollIntoView({ block: "start", behavior: "instant" });
      if (!here.matches("a, button, [tabindex]")) here.setAttribute("tabindex", "-1");
      here.focus({ preventScroll: true });
      if (!window.scenes.play(name, cut, to, tidy, { at, long: long() })) tidy();
      return;
    }
    try { sessionStorage.setItem("way", JSON.stringify([name, from, to, at, long()])); } catch { /* storage blocked */ }
    // (covered now: if the page behind isn't quite ready yet, it's given a moment more)
    const leave = () => {
      location.href = u.href;
      // (still here seconds later, the connection must have dropped)
      setTimeout(() => { tidy(); document.dispatchEvent(new CustomEvent("pond-rest", { detail: false })); }, 8000);
    };
    setTimeout(leave, needs(u.href));
  };
  before = size();
  going = true; hurry = false;
  if (!window.scenes.play(name, from, cut, go, { at })) { location.href = u.href; going = false; return; }
  // (a page that's stopped animating, in a busy or hidden tab, still goes where it was told)
  setTimeout(go, window.scenes.FULL + 300);
}

// Home goes back to whichever of the four scenes you left (js/side.js), as it was
function homeward() {
  if (file(location) === "index") return;
  let scene = ""; try { scene = sessionStorage.getItem("scene") || ""; } catch { /* storage blocked */ }
  if (/^#(mountains|sky|stars)$/.test(scene)) for (const a of document.querySelectorAll('.nav__pages a[href="index.html"]')) a.href = "index.html" + scene;
}
addEventListener("DOMContentLoaded", homeward); document.addEventListener("prerenderingchange", homeward);

document.addEventListener("click", (e) => {
  const a = e.target.closest?.("a[href]");
  if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  // (the cove's door has a scene of its own)
  if (a.target || a.hasAttribute("download") || a.matches("[data-under], .daydoor, .wreck")) return;
  const scene = window.sceneOf(a);
  if (!scene) return;
  e.preventDefault(); e.stopPropagation();
  if (!going) travel(a, new URL(a.href), scene);
}, true);

// Arriving by one: it clears off the page. (A page got ready ahead of time stays covered until it's
// really gone to)
const ready = document.prerendering;
const arrive = (tries = 0) => {
  let from = null, tide = null;
  try { from = JSON.parse(sessionStorage.getItem("way")); sessionStorage.removeItem("way"); tide = sessionStorage.getItem("tide"); } catch { /* storage blocked */ }
  // (a page got ready ahead of time can be here a moment before the last one's note is)
  if (!from && !tide && ready && tries < 6) { requestAnimationFrame(() => arrive(tries + 1)); return; }
  const [name, , to, at, long] = from || [];
  // (the pond's drawn, but only starts moving once it's all in view)
  if (name && !tide) { root.dataset.still = ""; document.dispatchEvent(new CustomEvent("pond-rest", { detail: true })); }
  if (tide) { root.classList.add("tide-in"); root.classList.remove("way-in"); return; }
  // (it waits, covered, until the page has loaded and settled, so none of it is missed)
  let calm = 0, was = 0;
  const wait = () => {
    const now = performance.now(), quick = was && now - was < 26; was = now;
    calm = quick ? calm + 1 : 0;
    return document.readyState !== "loading" && calm > 2 && (to !== 0 || file(location) !== "index" || !!document.querySelector("[data-water-row]"));
  };
  before = size();
  if (name && window.scenes?.has(name) && !reduceMotion.matches && window.scenes.play(name, window.scenes.cut(name), to, tidy, { at, long, here: wait })) requestAnimationFrame(() => root.classList.remove("way-in"));
  else tidy();
};
if (document.prerendering) {
  root.classList.add("way-in");
  document.addEventListener("prerenderingchange", () => arrive(), { once: true });
  // (its scripts have run by then. "load" itself only comes once it's gone to)
  addEventListener("DOMContentLoaded", () => {
    const at = file(location);
    window.scenes?.near(at === "contact" ? "mail" : at === "projects" ? TO[location.hash.split("/")[0]] || "leap" : "leap", at === "index");
  });
} else if (root.classList.contains("way-in")) arrive();
// (coming back with the browser's back button shows the page)
addEventListener("pageshow", (e) => { if (e.persisted) tidy(); });
// A press while one is playing skips to its end, the next page's half of it too
addEventListener("pointerdown", () => { if (window.scenes?.on()) { hurry = true; window.scenes.skip(); } }, true);
addEventListener("load", () => (window.requestIdleCallback || setTimeout)(() => { if (!reduceMotion.matches) window.scenes?.warm(); }));
// A page is fetched as soon as its link is pointed at, so it's there by the time it's covered. Where the
// browser can, it's opened out of sight too, with everything loaded and drawn, and only swapped in at the click
const asked = new Set();
const ask = (href) => { if (!asked.has(href)) { asked.add(href); document.head.append(Object.assign(document.createElement("link"), { rel: "prefetch", href })); } };
const canOpen = !!HTMLScriptElement.supports?.("speculationrules") && !navigator.connection?.saveData;
let made = null;
// (how much longer it needs, near enough: a page can't say so itself until it's been gone to)
const needs = (href) => (made?.href === href ? Math.min(600, Math.max(0, 900 - (performance.now() - made.at))) : 0);
const drop = () => { made?.rule.remove(); made = null; };
function ahead(href) {
  if (!canOpen || document.prerendering) { ask(href.split("#")[0]); return; }
  if (made?.href === href) return;
  drop();
  const rule = Object.assign(document.createElement("script"), { type: "speculationrules", textContent: JSON.stringify({ prerender: [{ urls: [href], eagerness: "immediate" }] }) });
  document.head.append(rule);
  made = { href, rule, at: performance.now() };
}
window.nextPage = { ahead, due: needs };
// (one page at a time, and none that was opened before something was changed on this one)
document.addEventListener("click", (e) => { if (!going && e.target.closest?.("button")) drop(); });
document.addEventListener("keydown", (e) => { if (!going && e.key.length === 1) drop(); });
document.addEventListener("townchange", drop);
// (and the page a scene opens onto, with its styles and scripts, once this one has settled: it arrives mid-scene)
addEventListener("load", () => setTimeout(() => (window.requestIdleCallback || setTimeout)(async () => {
  if (reduceMotion.matches || navigator.connection?.saveData) return;
  for (const next of ["index", "projects", "contact"]) try {
    const a = document.querySelector(`.nav a[href$="${next}.html"]`);
    if (!a || next === file(location)) continue;
    const page = new DOMParser().parseFromString(await (await fetch(a.href)).text(), "text/html");
    for (const el of page.querySelectorAll('link[rel="stylesheet"], script[src]')) ask(new URL(el.getAttribute("href") || el.getAttribute("src"), a.href).href);
  } catch { /* offline: it loads when it's opened */ }
}), 1500));
let rest = 0;
const point = (e) => {
  const a = e.target.closest?.("a[href]");
  clearTimeout(rest);
  if (going || !a || a.target || a.hasAttribute("download") || a.origin !== location.origin) return;
  const href = a.href.split("#")[0];
  if (href === location.href.split("#")[0]) return;
  const scene = window.sceneOf(a);
  const wet = a.matches("[data-tide], [data-surface]") && !a.matches("[data-under]") && !root.classList.contains("deep-in");
  if (!scene && !wet) { ask(href); return; }
  if (scene) window.scenes.near(scene[0], scene[2] < scene[1]);
  // (a pointer only passing over a link doesn't open it)
  if (e.type === "pointerover") rest = setTimeout(() => ahead(a.href), 40); else ahead(a.href);
};
for (const t of ["pointerover", "pointerdown", "focusin"]) document.addEventListener(t, point, { passive: true });
})();
