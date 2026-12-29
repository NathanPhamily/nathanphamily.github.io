// A way of its own to each page: the Projects log shuts and opens like a Pokédex, Contact rings out
// from the button like a phone,
// and each project has one to match (a board's traces, a comparator's bits, the pond's own characters).
// (To the pond it's the water: see js/tide.js.) It covers the page, the next one opens, and it clears.
// (Not a module, and in the head: it has to be there with the next page's first frame.)
(() => {
const root = document.documentElement;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const COVER_MS = 260, CLEAR_MS = 340;
const hash = (x, y) => { let h = Math.imul(x + 7, 374761393) ^ Math.imul(y + 13, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const wave = (v) => 0.5 + 0.5 * Math.sin(v);

// Each: `cover` and `clear` say when (0 to 1) a cell is reached, `cell` what is in it ([character, ink], or null)
const WAYS = {
  dex: () => ({
    cover: (c) => 1 - Math.abs(c.v - 0.5) * 2,
    clear: (c) => Math.abs(c.v - 0.5) * 2,
    cell: (c) => {
      const d = c.y - Math.floor(c.rows / 2), mid = c.x - Math.floor(c.cols / 2);
      if (Math.abs(mid) < 5 && Math.abs(d) < 3) { const s = [" .-----. ", "/  ___  \\", "|  |_|  |", "\\       /", " '-----' "][d + 2][mid + 4]; return s && s !== " " ? [s, Math.abs(mid) < 3 && Math.abs(d) < 2 ? "gold" : "white"] : null; }
      if (d === 0) return ["=", "white"];
      if (Math.abs(d) === 1) return ["-", "red"];
      return c.y % 3 === 0 && hash(c.x >> 3, c.y) < 0.55 ? ["-", "red"] : hash(c.x, c.y) < 0.03 ? [":", "line"] : null;
    },
  }),
  ring: (o) => {
    const far = (c) => Math.hypot((c.u - o[0]) * c.ratio, c.v - o[1]) / Math.max(...[[0, 0], [1, 0], [0, 1], [1, 1]].map(([u, v]) => Math.hypot((u - o[0]) * c.ratio, v - o[1])));
    return {
      cover: far, clear: far,
      cell: (c) => {
        const d = far(c) * 9, dx = (c.u - o[0]) * c.ratio, dy = c.v - o[1];
        if (d % 1 > 0.24) return hash(c.x, c.y) < 0.012 ? ["+", "line"] : null;
        return [Math.abs(dy) > Math.abs(dx) * 1.6 ? (dy < 0 ? "^" : "~") : dx < 0 ? "(" : ")", Math.floor(d) % 2 ? "foam" : "gold"];
      },
    };
  },
  trace: () => {
    // (bands of tracks, laid from either side in turn, stepping up or down at 45 degrees)
    const lay = (c) => { const b = Math.floor(c.y / 4), from = b % 2 ? 1 - c.u : c.u; return from * 0.66 + hash(b, 3) * 0.34; };
    return {
      cover: lay, clear: lay,
      cell: (c) => {
        const b = Math.floor(c.y / 4), row = c.y % 4, jog = 8 + Math.floor(hash(b, 1) * (c.cols - 24)), at = c.x < jog ? 0 : c.x < jog + 3 ? c.x - jog : 3, pad = (c.x + b * 7) % 23;
        if (row === (at === 3 ? 2 : at)) return at && at < 3 ? ["\\", "gold"] : [pad === 0 ? "O" : pad === 1 || pad === 22 ? "-" : "=", pad === 0 ? "white" : "gold"];
        return hash(c.x, c.y) < 0.03 ? ["o", "leaf"] : null;
      },
    };
  },
  bits: () => {
    const fall = (c) => c.v * 0.6 + hash(c.x, 1) * 0.4;
    return { cover: fall, clear: fall, cell: (c) => (hash(c.x, 2) < 0.55 && hash(c.x, c.y) < 0.8 ? [hash(c.y, c.x) < 0.5 ? "0" : "1", hash(c.x, c.y >> 2) < 0.2 ? "gold" : "leaf"] : null) };
  },
  pond: () => {
    const mist = (c) => 0.55 * hash(c.x, c.y) + 0.45 * wave(c.u * 4 + c.v * 5);
    return { cover: mist, clear: mist, cell: (c) => { const n = wave(c.x * 0.09 + c.y * 0.05) * 0.6 + wave(c.y * 0.31 - c.x * 0.04) * 0.4; return [" .:-=+*#%"[Math.min(8, Math.floor(n * 9))], n > 0.72 ? "foam" : n > 0.4 ? "water" : "line"]; } };
  },
};

// Laying one over the page (or taking it off). A cell is painted once, as it's reached, with a bright edge going ahead
function play(name, o, covering, done) {
  const canvas = document.createElement("canvas"), W = innerWidth, H = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
  canvas.className = "way"; canvas.setAttribute("aria-hidden", "true");
  root.append(canvas);
  // (over an open dialog or menu too)
  if (canvas.showPopover) { canvas.popover = "manual"; canvas.showPopover(); }
  canvas.width = W * dpr; canvas.height = H * dpr;
  const g = canvas.getContext("2d"), css = getComputedStyle(root), inks = {}, ink = (n) => (inks[n] ||= css.getPropertyValue(n === "bg" ? "--bg" : "--ink-" + n).trim());
  g.scale(dpr, dpr);
  const fs = W < 760 ? 12 : 15, cw = fs * 0.6, ch = fs * 1.25, cols = Math.ceil(W / cw), rows = Math.ceil(H / ch), way = WAYS[name](o);
  g.font = `700 ${fs}px "JetBrains Mono", ui-monospace, monospace`; g.textBaseline = "top";
  const cells = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const c = { x, y, cols, rows, u: (x + 0.5) / cols, v: (y + 0.5) / rows, ratio: W / H };
    c.at = way[covering ? "cover" : "clear"](c); c.is = way.cell(c); cells.push(c);
  }
  cells.sort((a, b) => a.at - b.at);
  const paint = (c, edge) => {
    const x = Math.floor(c.x * cw), y = Math.floor(c.y * ch);
    g.fillStyle = ink("bg"); g.fillRect(x, y, Math.ceil(cw) + 1, Math.ceil(ch) + 1);
    if (edge ? c.is || hash(c.x, c.y) < 0.35 : c.is) { g.fillStyle = ink(edge ? "feature" : c.is[1]); g.fillText(c.is ? c.is[0] : ":", c.x * cw, c.y * ch); }
  };
  const lift = (c) => { const x = Math.floor(c.x * cw), y = Math.floor(c.y * ch); g.clearRect(x, y, Math.ceil(cw) + 1, Math.ceil(ch) + 1); };
  if (!covering) for (const c of cells) paint(c);
  let t0 = 0, near = 0, far = 0;
  const frame = (now) => {
    t0 ||= now;
    const p = Math.min(1, (now - t0) / (covering ? COVER_MS : CLEAR_MS)), e = p * 1.12;
    while (near < cells.length && cells[near].at <= e) paint(cells[near++], true);
    while (far < cells.length && cells[far].at <= e - 0.1) { covering ? paint(cells[far]) : lift(cells[far]); far++; }
    if (p < 1) requestAnimationFrame(frame); else done(canvas);
  };
  requestAnimationFrame(frame);
  return canvas;
}

const TO = { "#caleb": "bits", "#thermistordaq": "trace", "#this-pond": "pond" };
const file = (u) => u.pathname.replace(/\/$/, "/index.html").replace(/\.html$/, "").split("/").pop();
function wayTo(u) {
  if (u.origin !== location.origin) return null;
  const page = file(u);
  if (page === "contact") return "ring";
  if (page === "projects" && !u.search) return TO[u.hash.split("/")[0]] || "dex";
  return null;
}

// A painted scene, where there is one and the browser can draw it (js/scene.js): [its name, where it starts, where it ends]
function sceneTo(a, u) {
  if (!window.scenes || u.origin !== location.origin || u.search || u.hash) return null;
  const page = file(u), at = file(location), dry = !root.classList.contains("deep-in") || !!document.querySelector("[data-deep][hidden]");
  if (page === "projects" && (at !== "projects" || !dry)) return ["dex", 0, 1];
  // (back out the way it came. Scrolling up off the page is still the water)
  if (page === "index" && at === "projects" && dry && a.closest(".nav")) return ["dex", 1, 0];
  return null;
}
window.sceneOf = (a) => (a.matches("a[href]") && !a.target && !reduceMotion.matches ? sceneTo(a, new URL(a.href)) : null);

let going = false;
function tidy() {
  going = false;
  window.scenes?.stop();
  root.classList.remove("way-in");
  document.querySelectorAll("canvas.way").forEach((c) => c.remove());
}
function travel(a, u, name, scene) {
  going = true;
  const r = a.getBoundingClientRect(), o = [(r.left + r.width / 2) / innerWidth, (r.top + r.height / 2) / innerHeight].map((v) => Math.max(0, Math.min(1, v)));
  const here = file(u) === file(location) && document.getElementById(u.hash.slice(1).split("/")[0] || "projects");
  let gone = false;
  const go = (canvas) => {
    if (gone) return;
    gone = true;
    if (here) {
      document.querySelector("#links:popover-open")?.hidePopover();
      document.dispatchEvent(new Event("ashore")); // (out of the dive, if that's where it was clicked)
      if (u.hash && u.hash !== location.hash) location.hash = u.hash;
      here.scrollIntoView({ block: "start", behavior: "instant" });
      if (!here.matches("a, button, [tabindex]")) here.setAttribute("tabindex", "-1");
      here.focus({ preventScroll: true });
      if (scene) window.scenes.play(scene[0], window.scenes.cut(scene[0]), scene[2], tidy);
      else { play(name, o, false, tidy); canvas?.remove(); }
      return;
    }
    try { sessionStorage.setItem("way", JSON.stringify(scene || [name, ...o])); } catch { /* storage blocked */ }
    location.href = u.href;
    // (still here seconds later, the connection must have dropped)
    setTimeout(tidy, 8000);
  };
  if (scene && !window.scenes.play(scene[0], scene[1], window.scenes.cut(scene[0]), go)) scene = null;
  if (!scene) play(name || "dex", o, true, go);
  // (a page that's stopped animating, in a busy or hidden tab, still goes where it was told)
  setTimeout(go, (scene ? window.scenes.ms(scene[0]) : COVER_MS) + 600);
}

document.addEventListener("click", (e) => {
  const a = e.target.closest?.("a[href]");
  if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || reduceMotion.matches) return;
  // (the cove's door has a scene of its own, and the water its own pages)
  if (a.target || a.hasAttribute("download")) return;
  const u = new URL(a.href), scene = sceneTo(a, u);
  if (scene) { e.preventDefault(); e.stopPropagation(); if (!going) travel(a, u, "dex", scene); return; }
  if (a.matches("[data-tide], [data-surface], .daydoor, .wreck")) return;
  const same = file(u) === file(location), name = wayTo(u);
  if (!name || (same && !a.closest(".nav, .dive-nav")) || (same && !document.getElementById(u.hash.slice(1).split("/")[0] || "projects"))) return;
  e.preventDefault(); e.stopPropagation();
  if (!going) travel(a, u, name);
}, true);

// Arriving by one: it clears off the page
if (root.classList.contains("way-in")) {
  let from = null;
  try { from = JSON.parse(sessionStorage.getItem("way")); sessionStorage.removeItem("way"); } catch { /* storage blocked */ }
  const clear = () => requestAnimationFrame(() => root.classList.remove("way-in"));
  if (from && window.scenes?.has(from[0]) && from.length === 3 && !reduceMotion.matches && window.scenes.play(from[0], window.scenes.cut(from[0]), from[2] ? 1 : 0, tidy, from[2] ? null : () => document.querySelector("[data-water-row]"))) clear();
  else if (from && Object.hasOwn(WAYS, from[0]) && !reduceMotion.matches) { play(from[0], from.slice(1), false, tidy); clear(); }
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
  const a = document.querySelector(`.nav a[href$="${file(location) === "projects" ? "index" : "projects"}.html"]`);
  if (!a) return;
  try {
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
