// Going between the pond and the dive (Projects) through the water: it rises over the
// page in ASCII waves and bubbles, the next page loads, and the water drains off it.
// Scrolling past the bottom of the pond dives in too, and past the top of Projects back up
import { sfx } from "./sound.js";

const root = document.documentElement;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const RISE_MS = 390, DRAIN_MS = 420;
const ease = (p) => (p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2);
let going = false;

function play(rising, done) {
  const c = document.createElement("canvas");
  c.className = "tide";
  c.setAttribute("aria-hidden", "true");
  document.body.append(c);
  const W = innerWidth, H = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
  c.width = W * dpr; c.height = H * dpr;
  const g = c.getContext("2d");
  g.scale(dpr, dpr);
  const css = getComputedStyle(root), ink = (n) => css.getPropertyValue(n).trim();
  const bg = ink("--bg"), water = ink("--ink-water"), foam = ink("--ink-foam");
  const fs = W < 760 ? 12 : 14, cw = fs * 0.6, ch = fs * 1.3;
  const cols = Math.ceil(W / cw), rows = Math.ceil(H / ch);
  g.font = `${fs}px "JetBrains Mono", ui-monospace, monospace`;
  g.textBaseline = "top";
  const bubbles = Array.from({ length: Math.round((cols * rows) / 70) }, () => ({ x: Math.random() * cols, y: Math.random() * rows * 1.4, v: 0.25 + Math.random() * 0.5 }));
  const t0 = performance.now(), dur = rising ? RISE_MS : DRAIN_MS;

  const source = document.querySelector("[data-pond], [data-deep]:not([hidden]) canvas");
  const rect = source?.getBoundingClientRect();
  const depth = g.createLinearGradient(0, 0, 0, H);
  depth.addColorStop(0, "#62eedc");
  depth.addColorStop(.46, "#0d8f9f");
  depth.addColorStop(1, "#082648");
  let last = t0;

  function frame(now) {
    const dt = Math.max(0,Math.min(3,(now-last)*.06));
    last=now;
    const p = Math.min(1, (now - t0) / dur), e = ease(p), t = now / 1000;
    // Where the surface is: from below the bottom up past the top (or back down)
    const surf = H + 2 * ch - (rising ? e : 1 - e) * (H + 5 * ch);
    g.clearRect(0, 0, W, H);
    for (let x = 0; x < cols; x++) {
      const top = surf + Math.sin(x * 0.22 + t * 5) * ch * 0.9 + Math.sin(x * 0.06 - t * 2.4) * ch * 0.8;
      if (top >= H) continue;
      g.fillStyle = bg;
      g.fillRect(x * cw, Math.max(0, top), cw + 1, H);
      g.globalAlpha = .31 * (rising ? e : 1-e);
      g.fillStyle = depth;
      g.fillRect(x*cw,Math.max(0,top),cw+1,H);
      g.globalAlpha = 1;
      g.fillStyle = foam;
      g.fillText((x + Math.floor(t * 8)) % 3 ? "~" : "-", x * cw, top - ch * 0.6);
      g.fillStyle = water;
      for (let y = Math.max(0, Math.ceil(top / ch) + 1); y < rows; y++) {
        const v = Math.sin(x * 0.17 + y * 1.7 + t * 4) + Math.sin(x * 0.047 - y * 2.3 - t * 2) * 0.8;
        if (v > 1.15) g.fillText(v > 1.5 ? "~" : "-", x * cw, y * ch);
      }
    }
    // Refract narrow strips of the outgoing pond just above the descending camera.
    if (source?.width && rect.width && rect.height && surf>-ch && surf<H+ch) {
      g.globalAlpha=.48;
      for(let j=-6;j<=4;j++) {
        const y=surf+j*4, scale=source.height/rect.height;
        if(y<rect.top || y+4>rect.bottom) continue;
        g.drawImage(source,0,(y-rect.top)*scale,source.width,4*scale,
          rect.left+Math.sin(j*.95+t*7)*8,y,rect.width,4);
      }
      g.globalAlpha=1;
    }
    // Bubbles rising through it
    g.fillStyle = foam;
    for (const b of bubbles) {
      b.y -= b.v*dt;
      if (b.y < -1) b.y = rows + Math.random() * 4;
      if (b.y * ch > surf + ch) g.fillText(b.v > 0.6 ? "O" : b.v > 0.4 ? "o" : ".", b.x * cw, b.y * ch);
    }
    if (p < 1) requestAnimationFrame(frame);
    else done(c);
  }
  requestAnimationFrame(frame);
  return c;
}

// Diving in: the water rises, then the next page opens under it
function dive(href) {
  if (going) return;
  going = true;
  if (reduceMotion.matches) { location.href = href; return; }
  document.dispatchEvent(new Event("dive"));
  const to = new URL(href, location.href).href;
  window.nextPage?.ahead(to); // (it's opened out of sight while the water rises, see js/ways.js)
  // The next page opens when the water's up, or shortly after it should have been: a page that's
  // stopped animating (a busy or hidden tab) still goes where it was told
  let gone = false;
  const go = () => {
    if (gone) return;
    gone = true;
    try { sessionStorage.setItem("tide", "1"); } catch { /* storage blocked */ }
    setTimeout(() => { location.href = to; }, window.nextPage?.due(to) || 0);
    // (still here seconds later, the connection must have dropped: the water drains so the page can be used)
    setTimeout(surface, 8000);
  };
  setTimeout(() => play(true, go), 55);
  setTimeout(go, 55 + RISE_MS + 700);
}

// Back into the dive this page came out of: it's still there (see `ashore` in js/deep.js), so the water
// rises, the dive is put back under it where it was left, and it drains off again. No loading
function under() {
  if (going) return;
  going = true;
  let there = false;
  sfx("plunge");
  const back = () => { if (!there) { there = true; document.dispatchEvent(new Event("underwater")); } };
  // (the scroll that brought it here, and what's left of it, isn't carried on into the dive)
  let pushed = performance.now();
  const hold = (e) => { e.preventDefault(); pushed = performance.now(); }, t0 = pushed;
  for (const t of ["wheel", "touchmove"]) window.addEventListener(t, hold, { passive: false });
  const letGo = setInterval(() => {
    const now = performance.now();
    if (now - t0 < 2500 && (now - t0 < RISE_MS + DRAIN_MS || now - pushed < 140)) return;
    clearInterval(letGo);
    for (const t of ["wheel", "touchmove"]) window.removeEventListener(t, hold);
  }, 60);
  if (reduceMotion.matches) { back(); going = false; return; }
  play(true, (c) => { back(); play(false, surface); c.remove(); });
  setTimeout(() => { back(); surface(); }, RISE_MS + DRAIN_MS + 900); // (a page that's stopped animating still gets there)
}
const ashore = () => root.classList.contains("deep-in") && !!document.querySelector("[data-deep][hidden]");

function surface() {
  going = false;
  root.classList.remove("tide-in");
  document.querySelectorAll(".tide").forEach((c) => c.remove());
}

// Arriving through the water: it drains off the page (on Projects, js/deep.js takes over:
// the page opens deep under the water instead)
const drain = () => {
  if (!root.classList.contains("tide-in")) return;
  let arriving = false;
  try { arriving = !!sessionStorage.getItem("tide"); sessionStorage.removeItem("tide"); } catch { /* storage blocked */ }
  if (reduceMotion.matches || (!arriving && root.classList.contains("deep-in"))) root.classList.remove("tide-in");
  else {
    const c = play(false, () => c.remove());
    requestAnimationFrame(() => root.classList.remove("tide-in"));
  }
};
if (document.prerendering) document.addEventListener("prerenderingchange", drain, { once: true }); else drain();
// (coming back with the browser's back button shows the page, not the water)
window.addEventListener("pageshow", (e) => {
  if (e.persisted) surface();
});

document.addEventListener("click", (e) => {
  const a = e.target.closest("[data-surface], [data-tide]");
  if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  if (a.matches("[data-under]") && ashore()) under();
  else dive(a.getAttribute("href"));
});

// Past the end of a page, a firm scroll or a swipe goes through the water: down past the
// bottom of the pond into the dive, up past the top of Projects back to the pond.
// It only counts if it starts at the edge, so a fling that just reaches it doesn't
function edge(link, down) {
  const href = link.getAttribute("href"), leave = () => (!down && ashore() ? under() : dive(href)); // (up from Projects is the dive, if that's the way it was reached)
  const at = () => !document.querySelector("dialog[open]") && !root.dataset.high && (down ? scrollY + innerHeight >= root.scrollHeight - 2 : scrollY <= 2);
  let pull = 0, armed = false, lastWheel = 0, touchY = null, touchT = 0, touchAt = false;
  window.addEventListener("wheel", (e) => {
    const now = performance.now();
    if (now - lastWheel > 400) { pull = 0; armed = at(); }
    lastWheel = now;
    const d = (e.deltaMode ? 30 : 1) * (down ? e.deltaY : -e.deltaY);
    if (d <= 0 || !at()) { pull = 0; armed = false; return; }
    if (armed && !(!down && ashore())) window.nextPage?.ahead(link.href);
    if (armed && (pull += d) > 260) { pull = 0; armed = false; leave(); }
  }, { passive: true });
  // (not a touch that picked up a Pokémon, see js/pond.js)
  window.addEventListener("touchstart", (e) => { if (e.defaultPrevented) { touchY = null; return; } touchY = e.touches[0].clientY; touchT = performance.now(); touchAt = at(); }, { passive: true });
  window.addEventListener("touchend", (e) => {
    if (touchY == null || document.querySelector("dialog[open]")) return;
    const dy = (touchY - e.changedTouches[0].clientY) * (down ? 1 : -1);
    if (dy > 110 && performance.now() - touchT < 700 && touchAt && at()) leave();
    touchY = null;
  }, { passive: true });
}
const toDive = document.querySelector("[data-dive]"), toPond = document.querySelector("[data-surface]");
if (toDive) edge(toDive, true);
// (a swipe down at the top of Projects surfaces instead of reloading the page)
if (toPond) { edge(toPond, false); root.style.overscrollBehaviorY = "none"; }

// Out of the dive, a button leads back to the very spot it was left at. (After a reload the dive isn't on
// the page any more, so it's opened again at that depth)
const back = document.querySelector(".to-water");
if (back) {
  const show = () => {
    let at = null;
    try { at = sessionStorage.getItem("water"); } catch { /* storage blocked */ }
    const out = !root.classList.contains("deep-in") || ashore();
    back.hidden = at == null || !out;
    if (at != null) back.href = `projects.html?dive=combined&depth=${at}`;
  };
  show();
  // (the dive is put away, or brought back, in the same event)
  for (const t of ["ashore", "underwater"]) document.addEventListener(t, () => setTimeout(show));
}
