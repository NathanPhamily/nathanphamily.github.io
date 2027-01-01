// Austin's colours for everything the page's furniture paints on a canvas. While html[data-town] is "tx", golds, navies
// and letter creams go through one ramp each on their way to the brush; at home nothing is touched. The ramps are the
// --dye-* lists in css/austin.css, dark to light, so a scheme is only ever changed there.
//   dye(ctx)          the same context, its fillStyle, strokeStyle, shadowColor and gradients dyed
//   dye(ctx, "gold")  golds only, for pictures with water or sky in them; "holo" does the cyan of a hologram too; "" none
//   dyed(colour)      one colour: a CSS colour, or [r, g, b]
// (Not a module, and in the head before js/scene.js: the page-change scenes paint before any module runs)
(() => {
const root = document.documentElement, KEYS = ["fillStyle", "strokeStyle", "shadowColor"];
const own = Object.fromEntries(KEYS.map((k) => [k, Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, k)]));
let ramps = null, seen = new Map();
const forget = () => { ramps = null; seen = new Map(); };
const read = (c) => {
  if (c[0] === "#") { let h = c.slice(1); if (h.length < 5) h = [...h].map((x) => x + x).join(""); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).concat(h.length > 6 ? parseInt(h.slice(6, 8), 16) / 255 : 1); }
  const n = /^rgb/.test(c) && c.match(/[\d.]+%?/g); return n && n.length > 2 ? n.map((v) => (v.endsWith("%") ? parseFloat(v) / 100 : +v)) : null;
};
function ready() {
  if (ramps) return ramps;
  const css = getComputedStyle(root), list = (n) => (css.getPropertyValue("--dye-" + n).match(/#[0-9a-f]{6}/gi) || []).map(read), r = { gold: list("gold"), navy: list("navy"), paper: list("paper"), glow: list("glow") };
  return Object.values(r).every((l) => l.length) ? (ramps = r) : null; // (its stylesheet isn't in yet)
}
// Golds step from tone to tone, so flat cells stay flat; the greys slide. STOPS is how light each tone of a ramp stands for
const STOPS = { gold: [0, 0.36, 0.56, 0.72, 0.93], navy: [0.03, 0.12, 0.2, 0.32, 0.45], paper: [0.2, 0.55, 0.82, 0.96], glow: [0, 0.68, 0.9] };
const step = (name, l) => { const at = STOPS[name]; let i = 0; while (at[i + 1] <= l) i++; return ramps[name][i]; };
const slide = (name, l) => { const at = STOPS[name], r = ramps[name]; if (l <= at[0]) return r[0]; for (let i = 1; i < at.length; i++) if (l <= at[i]) { const k = (l - at[i - 1]) / (at[i] - at[i - 1]); return r[i].map((v, j) => Math.round(r[i - 1][j] + (v - r[i - 1][j]) * k)); } return r[r.length - 1]; };
function turn([r, g, b], mode) {
  const hi = Math.max(r, g, b) / 255, lo = Math.min(r, g, b) / 255, c = hi - lo, l = (hi + lo) / 2; if (c < 0.05) return null;
  const s = c / (1 - Math.abs(2 * l - 1)), h = 60 * (hi * 255 === r ? ((g - b) / 255 / c + 6) % 6 : hi * 255 === g ? (b - r) / 255 / c + 2 : (r - g) / 255 / c + 4);
  if (h > 36 && h < 61) return c > 0.42 ? step("gold", l) : mode !== "gold" && l > 0.3 ? slide("paper", l) : null;
  if (mode === "gold") return null;
  if (h > 194 && h < 240 && s > 0.25 && l < 0.45) return slide("navy", l);
  if (mode === "holo" && h > 176 && h < 215 && s > 0.35) return l < 0.45 ? slide("navy", l) : step("glow", l);
  return null;
}
function dyed(colour, mode = "all") {
  if (root.dataset.town !== "tx" || !mode || !colour) return colour;
  if (Array.isArray(colour)) return ready() && turn(colour, mode)?.slice(0, 3) || colour;
  if (typeof colour !== "string") return colour;
  const key = mode + colour; if (seen.has(key)) return seen.get(key);
  if (!ready()) return colour;
  const c = read(colour), t = c && turn(c, mode), hex = (v) => Math.round(v).toString(16).padStart(2, "0"), a = c && (c[3] ?? 1);
  const out = !t ? colour : a >= 1 || colour[0] === "#" ? "#" + t.slice(0, 3).map(hex).join("") + (a < 1 ? hex(a * 255) : "") : `rgb(${t[0]} ${t[1]} ${t[2]} / ${a})`;
  if (seen.size > 4000) seen.clear(); // (an alpha worked out frame by frame is a new colour every time)
  seen.set(key, out); return out;
}
function dye(ctx, mode = "all") {
  if (!ctx) return ctx;
  const was = "dyeing" in ctx; ctx.dyeing = mode; if (was) return ctx;
  for (const k of KEYS) Object.defineProperty(ctx, k, { configurable: true, get() { return own[k].get.call(this); }, set(v) { own[k].set.call(this, dyed(v, this.dyeing)); } });
  for (const k of ["createLinearGradient", "createRadialGradient"]) ctx[k] = (...at) => { const f = CanvasRenderingContext2D.prototype[k].apply(ctx, at), add = f.addColorStop; f.addColorStop = (o, c) => add.call(f, o, dyed(c, ctx.dyeing)); return f; };
  return ctx;
}
document.addEventListener("townchange", forget, true); document.addEventListener("themechange", forget, true);
Object.assign(window, { dye, dyed });
})();
