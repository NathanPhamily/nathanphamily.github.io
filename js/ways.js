// Going from page to page: each has a scene of its own (js/scene.js, js/scenes.js). Projects is a Pokédex
// that opens, Contact a letter PELIPPER drops off, and each project something from it. The page being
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
    if (at === "projects" && dry && !(u.hash && a.closest(".nav, dialog"))) return null;
    if (at === "projects" && !a.closest(".nav, .dive-nav, dialog")) return null;
    return [TO[u.hash.split("/")[0]] || "dex", 0, 1];
  }
  // (back out the way it came. Scrolling up off the page is still the water)
  if (page === "index" && !u.hash && a.closest(".nav")) return at === "contact" ? ["mail", 1, 0] : at === "projects" && dry ? ["dex", 1, 0] : null;
  return null;
}
window.sceneOf = (a) => (a.matches("a[href]") && !a.target && !reduceMotion.matches ? sceneTo(a, new URL(a.href)) : null);

// A scrollbar coming or going makes the page wider or narrower without the window changing size: everything
// that draws itself to fit is told
let wide = 0;
new ResizeObserver(([e]) => { const w = e.contentRect.width; if (wide && Math.abs(w - wide) > 0.6) dispatchEvent(new Event("resize")); wide = w; }).observe(root);

let going = false;
function tidy() {
  going = false;
  window.scenes?.stop();
  root.classList.remove("way-in");
  document.querySelectorAll("canvas.way").forEach((c) => c.remove());
}
const rect = (el) => { const { left, top, width, height } = el.getBoundingClientRect(); return { left, top, width, height }; };
function travel(a, u, [name, from, to]) {
  const cut = window.scenes.cut(name), at = rect(a);
  const here = file(u) === file(location) && document.getElementById(u.hash.slice(1).split("/")[0] || "projects");
  let gone = false;
  if (!here) ask(u.href.split("#")[0]); // (it can be on its way while the scene plays)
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
      if (!window.scenes.play(name, cut, to, tidy, { at })) tidy();
      return;
    }
    try { sessionStorage.setItem("way", JSON.stringify([name, from, to, at])); } catch { /* storage blocked */ }
    location.href = u.href;
    // (still here seconds later, the connection must have dropped)
    setTimeout(tidy, 8000);
  };
  going = true;
  if (!window.scenes.play(name, from, cut, go, { at })) { location.href = u.href; going = false; return; }
  // (a page that's stopped animating, in a busy or hidden tab, still goes where it was told)
  setTimeout(go, window.scenes.ms(name) + 300);
}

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

// Arriving by one: it clears off the page
if (root.classList.contains("way-in")) {
  let from = null;
  try { from = JSON.parse(sessionStorage.getItem("way")); sessionStorage.removeItem("way"); } catch { /* storage blocked */ }
  const [name, , to, at] = from || [];
  // (the pond is given a moment to draw itself before it's shown)
  const wait = to === 0 && file(location) === "index" ? () => document.querySelector("[data-water-row]") : null;
  if (name && window.scenes?.has(name) && !reduceMotion.matches && window.scenes.play(name, window.scenes.cut(name), to, tidy, { at, here: wait })) requestAnimationFrame(() => root.classList.remove("way-in"));
  else tidy();
}
// (coming back with the browser's back button shows the page)
addEventListener("pageshow", (e) => { if (e.persisted) tidy(); });
// A press while one is playing skips to its end
addEventListener("pointerdown", () => window.scenes?.skip(), true);
addEventListener("load", () => (window.requestIdleCallback || setTimeout)(() => { if (!reduceMotion.matches) window.scenes?.warm(); }));
// A page is fetched as soon as its link is pointed at, so it's there by the time it's covered
const asked = new Set();
const ask = (href) => { if (!asked.has(href)) { asked.add(href); document.head.append(Object.assign(document.createElement("link"), { rel: "prefetch", href })); } };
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
document.addEventListener("pointerover", (e) => {
  const a = e.target.closest?.("a[href]");
  if (!a || a.target || a.hasAttribute("download") || a.origin !== location.origin) return;
  const href = a.href.split("#")[0];
  if (href !== location.href.split("#")[0]) ask(href);
}, { passive: true });
})();
