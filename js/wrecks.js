// The projects, sunk in the dive: a bubble with a pond in it at the Fan Reef, a car under the Sunken
// Arch, a theater front in the Kelp Forest and a circuit board by the Glow Vents (drawn in js/wreck-art.js). Each has its name on a tag, and
// swimming up to one (or pointing, tabbing or tapping) powers it up to shine a hologram of the project;
// click that and you swim into it and come out at its entry in the Pokédex. js/deep.js tells it where the water is
import { framed } from "./signs.js";
import { ART, SENSORS } from "./wreck-art.js";
import { show } from "./holo-art.js";
import { seats } from "./reef.js?v=1259";
import { createGrid } from "./ascii.js";
import { WOOPER, loadCast } from "./cast.js";
import { sfx } from "./sound.js";

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
const noise = (i) => { const v = Math.sin(i * 127.1) * 43758.5; return v - Math.floor(v); };
const PAD = 44, TOUCH = matchMedia("(hover: none)");
// line: what it does; tags: what it's made with; made, extra: what its hologram is drawn from
const INFO = {
  "this-pond": { line: "A pond typed out in characters, drawn live in your browser", tags: ["Canvas", "JavaScript"] },
  caleb: { line: "Hears something closing in too fast and calls the brakes", tags: ["Arduino", "Digital logic", "Sensors"], src: "assets/caleb-photo.webp" },
  michillion: { line: "A daily U-M trivia game where rare answers go farther", tags: ["Canvas", "Live now"], src: "assets/michillion-home.webp", made: "assets/michillion-street.webp", dye: 0.55, extra: "assets/michillion-squirrel.webp" },
  thermistordaq: { line: "Reads a temperature sensor and sends it over the CAN bus", tags: ["Altium", "PCB design", "STM32"], src: "assets/thermistordaq-top.webp", made: "assets/thermistordaq-top.webp", dye: 1 },
};

export function createWrecks(view, G, { calm, light, leave }) {
  const deck = document.createElement("div");
  deck.className = "wrecks"; deck.setAttribute("aria-hidden", "true");
  view.querySelector(":scope > canvas[style]").after(deck); // (over the scenery, under everybody)
  const list = Object.entries(ART).map(([id, art]) => {
    const li = document.getElementById(id), h2 = document.querySelector(`#front-${id} h2, #${id} h2`), canvas = document.createElement("canvas"), link = document.createElement("a");
    const name = h2.firstChild.textContent.trim(), no = li.querySelector(".project__no").textContent.trim();
    deck.append(canvas);
    link.className = "wreck"; link.href = `projects.html#${id}`; link.hidden = true; link.dataset.wreck = id;
    link.setAttribute("aria-label", `${name}: ${INFO[id].line}. Open this project`);
    link.innerHTML = `<span class="wreck__tag"><small>${no}</small><b>${name}</b><em>Open</em></span>`; link.firstChild.prepend(framed(id));
    view.append(link);
    const w = { id, art, canvas, ctx: canvas.getContext("2d"), link, name, no, ...INFO[id], g: createGrid(canvas, ["line"], { letters: true, flat: true, fontSize: () => (G.W < 760 ? 3.4 : 4) }), box: null, on: false, at: -1e9, p: 0, painted: -1e9, shown: -1 };
    w.def = { w: art.w, h: art.h, parts: [1], pad: 30, draw(g, st) { art.draw(g, st); if (st.p < 1) { const a = (light() ? 0.26 : 0.36) * (1 - st.p); g.globalCompositeOperation = "source-atop"; g.fillStyle = `rgba(${light() ? "28, 84, 128" : "12, 40, 80"}, ${a})`; g.fillRect(-60, -60, art.w + 120, art.h + 120); } } };
    link.addEventListener("focus", () => { if (link.matches(":focus-visible")) power(w); });
    link.addEventListener("blur", () => { if (!keep(w)) off(w); });
    link.addEventListener("click", (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); if (!w.on) power(w); open(w); });
    return w;
  });

  /* ---------- The hologram: the project at work (js/holo-art.js), over a card with its name ---------- */
  const beam = document.createElement("canvas"), holo = document.createElement("div");
  beam.className = "holo-beam"; holo.className = "holo"; holo.hidden = beam.hidden = true;
  for (const e of [beam, holo]) e.setAttribute("aria-hidden", "true");
  holo.innerHTML = '<canvas></canvas><div class="holo__text"><p><small></small><b></b></p><span></span><ul></ul><em></em></div>';
  view.append(beam, holo);
  const pic = holo.firstChild, pg = pic.getContext("2d"), bg = beam.getContext("2d");
  let on = null, hold = 0, going = false;
  const pictures = {};
  function picture(w) {
    if (!w.src) {
      // (the pond has no photo: it's the pond itself, close up)
      const c = pictures[w.id] ||= Object.assign(document.createElement("canvas"), { width: 500, height: 332 }), g = c.getContext("2d");
      g.setTransform(2, 0, 0, 2, -170, -190); w.art.draw(g, { t: tick(), p: 1, pond: WOOPER });
      return c;
    }
    const img = pictures[w.id] ||= Object.assign(new Image(), { decoding: "async", src: w.src });
    return img.complete && img.naturalWidth ? img : null;
  }
  const size = (i) => [i.naturalWidth || i.width, i.naturalHeight || i.height];
  // (as much of the picture as fills the frame)
  const cover = (g, img, x, y, w, h) => { const [iw, ih] = size(img), s = Math.max(w / iw, h / ih); g.drawImage(img, (iw - w / s) / 2, (ih - h / s) / 2, w / s, h / s, x, y, w, h); };
  // What it's made of, dyed the colour of its light once
  const dyed = {};
  function dye(src, much) {
    const img = pictures[src] ||= Object.assign(new Image(), { decoding: "async", src });
    if (dyed[src] || !img.complete || !img.naturalWidth) return dyed[src] || null;
    const c = dyed[src] = Object.assign(document.createElement("canvas"), { width: img.naturalWidth, height: img.naturalHeight }), g = c.getContext("2d");
    g.drawImage(img, 0, 0);
    if (much) { g.globalAlpha = much; g.globalCompositeOperation = "color"; g.fillStyle = "#36a4f0"; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = "soft-light"; g.fillStyle = "#7fd0ff"; g.fillRect(0, 0, c.width, c.height); }
    return c;
  }
  const kit = (w) => ({ img: w.made && dye(w.made, w.dye), extra: w.extra && dye(w.extra, 0), live: () => picture(w) });
  const tick = () => (calm() ? 30 : performance.now() / 83);

  // One frame of it, drawn aside and then thrown up a strip at a time
  const film = document.createElement("canvas"), fg = film.getContext("2d");
  function shoot(w, W, H, now) {
    if (film.width !== W || film.height !== H) { film.width = W; film.height = H; }
    const z = W / 500;
    fg.setTransform(z, 0, 0, z, 0, 0); fg.globalAlpha = 1;
    show[w.id](fg, 500, H / z, calm() ? 3 : Math.max(0, now - w.at) / 1000, kit(w));
  }
  function scan(g, w, W, H, now, wild = 1) {
    if (now - w.shot > 40 || !(w.shot > 0)) { w.shot = now; shoot(w, W, H, now); }
    const still = calm(), beat = Math.floor(now / 90);
    if (still || wild < 2) g.drawImage(film, 0, 0);
    else for (let y = 0; y < H; y += 6) {
      // (strips of it slip sideways while it's finding its focus)
      const slip = noise(beat + Math.floor(y / 18) * 7) > 1 - 0.05 * wild ? (noise(beat * 3 + y) - 0.5) * 26 * wild : 0;
      g.drawImage(film, 0, y, W, Math.min(6, H - y), slip, y, W, Math.min(6, H - y));
    }
    g.fillStyle = "rgba(2, 22, 40, .17)";
    for (let y = still ? 0 : Math.floor(now / 60) % 4; y < H; y += 4) g.fillRect(0, y, W, 1.4);
    if (still) return;
    const band = ((now / 2600) % 1.5) * H;
    const s = g.createLinearGradient(0, band - H * 0.2, 0, band); s.addColorStop(0, "rgba(150, 246, 255, 0)"); s.addColorStop(1, "rgba(190, 252, 255, .16)");
    g.fillStyle = s; g.fillRect(0, band - H * 0.2, W, H * 0.2);
  }

  // Being in front of you is enough to light one: how far it is from the middle of where you'd look at it
  const reach = (w) => (w.box ? Math.abs(w.box[1] + w.h * 0.5 - G.H * 0.67) / G.H : 1);
  const keep = (w) => { if (!w.on || reach(w) > 0.3) return false; w.auto = true; return true; };
  function nearest(now) {
    for (const w of list) if (reach(w) > 0.36) { w.hushed = false; if (w.on && w.auto) off(w); }
    if (on || going) return;
    const w = list.filter((o) => o.seen && !o.hushed && reach(o) < 0.27).sort((a, b) => reach(a) - reach(b))[0];
    // (not one you're only rushing past)
    if (w !== next) { next = w; nextAt = now; }
    if (w && (calm() || now - nextAt > 220)) { power(w); w.auto = true; }
  }
  let next = null, nextAt = 0;

  function power(w) {
    clearTimeout(hold); hold = 0;
    if (!w || w.on || going || !w.box) return;
    if (on) off(on, true);
    on = w; w.on = true; w.auto = false; w.link.classList.add("is-lit"); w.at = performance.now(); w.painted = -1e9;
    const [small, name, line, open] = holo.querySelectorAll("small, b, span, em");
    small.textContent = w.no; name.textContent = w.name; line.textContent = w.line; open.textContent = "Open project";
    holo.querySelector("ul").replaceChildren(...w.tags.map((t) => Object.assign(document.createElement("li"), { textContent: t })));
    w.shot = 0;
    holo.hidden = beam.hidden = false; holo.classList.remove("is-on"); void holo.offsetWidth; holo.classList.add("is-on");
    picture(w);
    sfx("power");
    if (calm()) redraw();
  }
  function off(w, quiet) {
    if (!w || !w.on || going) return;
    w.on = false; w.link.classList.remove("is-lit"); w.at = performance.now(); w.painted = -1e9;
    if (on === w) { on = null; holo.hidden = beam.hidden = true; }
    if (!quiet) sfx("unpower");
    if (calm()) redraw();
  }
  let redraw = () => {};
  // Pointing at it, at its beam or at the hologram keeps it lit; it goes out a moment after you leave
  const later = () => { if (!hold && on && document.activeElement !== on.link) hold = setTimeout(() => { hold = 0; if (on && !keep(on)) off(on); }, 420); };
  const at = (p) => list.find((w) => w.box && w.seen && inside(w, p));
  function inside(w, p) { const z = w.z, [x, y, a, b] = w.art.body; return p.x >= w.box[0] + x * z && p.x <= w.box[0] + (x + a) * z && p.y >= w.box[1] + y * z && p.y <= w.box[1] + (y + b) * z; }
  function point(p) {
    if (TOUCH.matches) return null;
    const w = p && at(p);
    if (w) { clearTimeout(hold); hold = 0; power(w); }
    else if (on) { if (p && p.y > card.y && p.y < card.fy && Math.abs(p.x - card.fx) < card.w / 2) { clearTimeout(hold); hold = 0; } else later(); }
    return w;
  }
  // A click, or a tap: the first tap shows the hologram and the next one opens it
  function press(w, touch) { if (!w) { if (on && touch) { on.hushed = true; off(on); } return; } if (touch && !w.on) power(w); else { power(w); open(w); } }
  holo.addEventListener("pointerenter", () => { clearTimeout(hold); hold = 0; });
  holo.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") later(); });
  holo.addEventListener("click", () => on && open(on));

  /* ---------- Where they are, and drawing them ---------- */
  function layout(H) {
    const small = G.W < 760, spots = seats(G.cols, H / G.ch, small, G.cw), scale = small ? clamp(G.W / 390, 0.85, 1.4) * 0.68 : clamp(Math.min(G.W / 1370, G.H / 760), 0.74, 1.3);
    for (const w of list) {
      const s = spots[w.id];
      w.z = (w.art.wide * scale) / w.art.w; w.row = s.y;
      w.w = w.art.w * w.z; w.h = w.art.h * w.z; w.x = clamp(s.x * G.cw - w.w / 2, 4, G.W - w.w - 4);
      Object.assign(w.canvas.style, { width: w.w + PAD * 2 + "px", height: w.h + PAD + 8 + "px", left: w.x - PAD + "px" });
      w.g.readPalette(); w.g.resize(); w.painted = -1e9; w.shown = -1;
      // (the water's own marks are left out where it stands, or they'd be typed across it)
      const c = document.createElement("canvas"), C = c.width = Math.ceil(w.w / G.cw) + 1, R = c.height = Math.ceil(w.h / G.ch) + 1, g = c.getContext("2d", { willReadFrequently: true });
      g.scale(w.z / G.cw, w.z / G.ch); w.art.draw(g, { t: 0, p: 0 });
      const d = g.getImageData(0, 0, C, R).data, col = Math.round(w.x / G.cw);
      w.cells = []; for (let i = 0; i < C * R; i++) if (d[i * 4 + 3] > 110) w.cells.push([col + (i % C), Math.floor(i / C) - Math.round(w.h / G.ch)]);
    }
  }
  function paint(w, p, t) {
    const { g, ctx, z } = w;
    g.clear();
    g.actor(w.def, PAD, PAD, z, { t, p, pond: WOOPER });
    g.sample(); g.render();
    if (p < 0.03) return;
    ctx.globalCompositeOperation = "lighter";
    for (const [x, y, r, c] of w.art.lamps) {
      const X = PAD + x * z, Y = PAD + y * z, q = Math.min(r * z, PAD + Math.min(x, w.art.w - x) * z), a = 0.42 * p * (light() ? 0.7 : 1), s = ctx.createRadialGradient(X, Y, 0, X, Y, q);
      s.addColorStop(0, `rgba(${c}, ${a})`); s.addColorStop(1, `rgba(${c}, 0)`);
      ctx.fillStyle = s; ctx.fillRect(X - q, Y - q, q * 2, q * 2);
    }
    ctx.globalCompositeOperation = "source-over";
  }
  // How lit it is: it stutters on, and fades off
  function charge(w, now) {
    const e = now - w.at;
    if (calm()) return w.on ? 1 : 0;
    return w.on ? (e < 420 ? [0.15, 0.8, 0.1, 0.95, 0.35, 1][Math.floor(e / 70)] : 1) : clamp(1 - e / 260);
  }
  const card = { x: 0, y: 0, w: 0, h: 0, fx: 0, fy: 0 };
  function place(w) {
    const small = G.W < 760, W = Math.min(G.W - 28, small ? 264 : clamp(G.W * 0.25, 310, 410)), ph = Math.round(W * (G.H < 700 ? 0.5 : 0.62));
    if (holo.offsetWidth !== Math.round(W) || pic.clientHeight !== ph) { holo.style.width = Math.round(W) + "px"; pic.style.height = ph + "px"; pic.width = Math.round(W * 1.5); pic.height = Math.round(ph * 1.5); }
    const h = holo.offsetHeight, fx = w.box[0] + w.art.from[0] * w.z, fy = w.box[1] + w.art.from[1] * w.z, right = G.W - (small ? 40 : 90);
    let x = clamp(fx - W / 2, 14, right - W), y = fy - 46 - h, roof = G.W <= 1000 ? 134 : 92;
    // (no room above it: beside it, or as high as it goes)
    if (y < roof) { const r = w.box[0] + w.w + 26, l = w.box[0] - W - 26; if (r + W < right) { x = r; y = clamp(fy - h * 0.62, 92, G.H - h - 70); } else if (l > 14) { x = l; y = clamp(fy - h * 0.62, 92, G.H - h - 70); } else y = roof; }
    // (it floats)
    if (!calm()) y += Math.sin(performance.now() / 700) * 3;
    Object.assign(card, { x, y, w: W, h, fx, fy });
    holo.style.transform = `translate(${Math.round(x)}px, ${y.toFixed(1)}px)`;
  }
  function shineBeam(now, p) {
    const { x, y, w, h, fx, fy } = card, side = fx < x || fx > x + w, bx = Math.floor(Math.min(x, fx) - 6), by = Math.floor(Math.min(y, fy) - 6), W = Math.ceil(Math.max(x + w, fx) + 6 - bx), H = Math.ceil(Math.max(y + h, fy) + 6 - by);
    if (beam.width !== W || beam.height !== H) { beam.width = W; beam.height = H; beam.style.width = W + "px"; beam.style.height = H + "px"; }
    beam.style.transform = `translate(${bx}px, ${by}px)`;
    bg.setTransform(1, 0, 0, 1, -bx, -by); bg.clearRect(bx, by, W, H);
    const flick = calm() ? 1 : 0.8 + 0.2 * noise(Math.floor(now / 60));
    const a = side ? [fx < x ? x : x + w, y + 8] : [x + 6, y + h], b = side ? [fx < x ? x : x + w, y + h - 8] : [x + w - 6, y + h];
    const s = bg.createLinearGradient(fx, fy, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    s.addColorStop(0, `rgba(170, 250, 255, ${0.72 * p * flick})`); s.addColorStop(1, `rgba(70, 206, 240, ${0.14 * p * flick})`);
    bg.fillStyle = s; bg.beginPath(); bg.moveTo(fx - 5, fy); bg.lineTo(...a); bg.lineTo(...b); bg.lineTo(fx + 5, fy); bg.fill();
    if (calm()) return;
    bg.font = '700 11px "JetBrains Mono", monospace'; bg.fillStyle = `rgba(214, 253, 255, ${0.85 * p})`;
    for (let i = 0; i < 12; i++) { const u = (noise(i) + now / 1700) % 1, v = noise(i + 40), ex = a[0] + (b[0] - a[0]) * v, ey = a[1] + (b[1] - a[1]) * v; bg.fillText("+.:'"[i % 4], fx + (ex - fx) * u - 3, fy + (ey - fy) * u); }
  }

  function draw(top, H) {
    const now = performance.now(), base = Math.round(top / G.ch);
    for (const w of list) {
      const y = (w.row - base) * G.ch - w.h;
      w.seen = y < G.H + 20 && y + w.h > -20 && WOOPER.base;
      w.box = [w.x, y, w.w, w.h];
      // (in reach of the Tab key while it's in view)
      const near = w.seen && y > -w.h * 0.4 && y + w.h * 0.6 < G.H;
      if (w.near !== near) { w.near = near; w.link.tabIndex = near ? 0 : -1; }
      // (and its name tag from as soon as there's room for it over the text box)
      const named = w.seen && y + w.art.body[1] * w.z < G.H - 104 && y + w.h > (G.H < 500 ? 184 : G.W <= 1000 ? 124 : 74);
      if (w.link.hidden === named) w.link.hidden = !named;
      if (named) { const [x, v, a, b] = w.art.body.map((n) => n * w.z); Object.assign(w.link.style, { width: a + "px", height: b + "px", transform: `translate(${Math.round(w.x + x)}px, ${Math.round(y + v)}px)` }); }
      w.link.classList.toggle("is-low", y < (G.W <= 1000 ? 226 : 172)); // (its tag hangs under it rather than behind the bar)
      w.canvas.style.visibility = w.seen ? "" : "hidden";
      if (!near && w.on) off(w);
      if (!w.seen) continue;
      w.canvas.style.transform = `translateY(${Math.round(y - PAD)}px)`;
      const p = w.p = charge(w, now);
      if (p !== w.shown || !calm() && now - w.painted > (w.on ? 83 : 420)) { w.shown = p; w.painted = now; paint(w, p, tick()); }
    }
    nearest(now);
    if (on && !going) { place(on); shineBeam(now, on.p); const s = pic.width / pic.clientWidth; pg.setTransform(1, 0, 0, 1, 0, 0); scan(pg, on, pic.width, pic.height, now, now - on.at < 500 ? 9 : s); }
  }
  // Nothing's typed where one stands
  function clear(top) { const base = Math.round(top / G.ch); for (const w of list) if (w.seen) for (const [x, y] of w.cells) G.put(x, w.row + y - base, " ", 0); }

  // What comes off them, in characters: a call every few seconds while they sleep, and more once they're lit
  function front(now = performance.now()) {
    if (calm()) return;
    for (const w of list) {
      if (!w.seen || !w.box) continue;
      const z = w.z, X = (x) => (w.box[0] + x * z) / G.cw, Y = (y) => (w.box[1] + y * z) / G.ch, asp = G.cw / G.ch;
      if (w.p < 0.2) {
        const u = ((now + w.art.w * 9) % 4200) / 1300, r = u * 78 * Math.max(0.7, z * 1.6) / G.cw;
        if (u < 1) for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2; if (i % 13 < 13 - u * 9) G.putRgb(X(w.art.from[0]) + Math.cos(a) * r, Y(w.art.from[1]) + Math.sin(a) * r * asp, u < 0.4 ? "+" : ".", light() && w.id === "this-pond" ? 0x0d5a78 : 0xffe08a); }
        continue;
      }
      if (w.id === "caleb") SENSORS.forEach(([x, y, s], n) => {
        // Sonar, going out ahead of each sensor
        for (let k = 0; k < 3; k++) {
          const u = (now / 1500 + k / 3 + n * 0.13) % 1, r = (24 + u * 190) * z * s, m = Math.round(r / 7);
          for (let i = -m; i <= m; i++) { const a = Math.PI + (n === 2 ? 0.35 : 0.02) + (i / m) * 0.55; G.putRgb(X(x - 20) + (Math.cos(a) * r) / G.cw, Y(y) + (Math.sin(a) * r) / G.ch, Math.abs(i) > m * 0.7 ? (i < 0 ? "`" : ",") : "(", u < 0.45 ? 0xd8fffb : u < 0.75 ? 0x7feaf0 : 0x3fa9c4); }
        }
      });
      else if (w.id === "this-pond") for (let i = 0; i < 22; i++) {
        const u = (noise(i) + now / 3600) % 1, a = noise(i + 9) * Math.PI * 2, r = (150 + 74 * u) * z;
        G.putRgb(X(210) + (Math.cos(a) * r) / G.cw, Y(178) + (Math.sin(a) * r) / G.ch - u * 3, u < 0.3 ? "*" : u < 0.65 ? "+" : ".", i % 3 ? (light() ? 0x0c6a80 : 0x9ffcf0) : 0xffe9a0);
      }
      else if (w.id === "michillion") for (let i = 0; i < 20; i++) {
        // Glints, rising off the bulbs
        const u = (noise(i) + now / 2600) % 1, n = Math.floor(noise(i) + now / 2600);
        G.putRgb(X(40 + noise(n * 20 + i) * 500) + Math.sin(u * 5 + i), Y(200 - noise(i + n * 7) * 90) - u * 9, u < 0.35 ? "*" : u < 0.7 ? "+" : ".", i % 3 ? 0xffe27a : 0x9cc4ff);
      }
      else for (let i = 0; i < 16; i++) {
        // Sparks, off the corner that broke
        const n = Math.floor(now / 620 + i / 16), u = (now / 620 + i / 16) % 1, a = -0.9 + noise(n * 16 + i) * 1.9, r = u * (26 + 50 * noise(n + i * 5)) * z * 2;
        G.putRgb(X(408) + (Math.cos(a) * r) / G.cw, Y(214) + (Math.sin(a) * r) / G.ch + u * u * 6, u < 0.3 ? "*" : u < 0.6 ? "+" : "'", u < 0.4 ? 0xfff6c8 : 0xffb95c);
      }
    }
  }
  // Holes in the dark, where they shine
  const lights = () => list.filter((w) => w.seen).map((w) => ({ x: w.box[0] + w.w / 2, y: w.box[1] + w.h / 2, r: w.w * (0.72 + 0.4 * w.p), p: 0.62 + 0.38 * w.p }));

  /* ---------- Swimming in: the hologram grows round you, and lands on the project's own picture ---------- */
  function open(w) {
    if (going) return;
    going = true; clearTimeout(hold); hold = 0;
    const finish = () => { going = false; off(w, true); };
    if (calm()) { leave(w.id); finish(); return; }
    place(w);
    const r0 = pic.getBoundingClientRect(), c = document.createElement("canvas"), W = innerWidth, H = innerHeight, d = Math.min(1.5, devicePixelRatio || 1), g = c.getContext("2d");
    c.className = "holo-swim"; c.setAttribute("aria-hidden", "true"); c.width = W * d; c.height = H * d;
    document.body.append(c);
    sfx("warp");
    const real = picture(w), IN = 620, OUT = 760, t0 = performance.now();
    const block = (e) => e.preventDefault(); for (const t of ["wheel", "touchmove"]) addEventListener(t, block, { passive: false });
    const done = () => { for (const t of ["wheel", "touchmove"]) removeEventListener(t, block); c.remove(); };
    let landed = false;
    const land = () => { if (landed) return; landed = true; leave(w.id); finish(); sfx("splash", 22); };
    const lerp = (a, b, u) => a + (b - a) * u;
    // (the part of it that fits the frame it has to land in, contained or covering)
    const goal = () => { const el = document.querySelector(`#front-${w.id} .front__pic`), r = el?.getBoundingClientRect(); return r && r.width ? r : { left: W * 0.5, top: H * 0.4, width: 0, height: 0 }; };
    const frame = (now) => {
      const e = now - t0, out = e > IN;
      g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
      if (!out) {
        const u = ease(e / IN) ** 1.5, x = lerp(r0.left, 0, u), y = lerp(r0.top, 0, u), a = lerp(r0.width, W, u), b = lerp(r0.height, H, u);
        g.fillStyle = `rgba(3, 26, 48, ${0.75 * u})`; g.fillRect(0, 0, W, H);
        g.save(); g.beginPath(); g.rect(x, y, a, b); g.clip(); g.translate(x, y);
        const s = 1 + u * 0.35; g.translate(a / 2, b / 2); g.scale(s, s); g.translate(-a / 2, -b / 2);
        const src = film; if (src.width) cover(g, src, 0, 0, a, b);
        g.restore(); lines(g, x, y, a, b, now, 0.4); rush(g, W, H, e, u);
        g.strokeStyle = "#9df6ff"; g.lineWidth = 3; g.strokeRect(x, y, a, b);
        const flash = clamp((u - 0.72) / 0.28); if (flash) { g.fillStyle = `rgba(206, 253, 255, ${flash * 0.9})`; g.fillRect(0, 0, W, H); }
      } else {
        land();
        const u = (e - IN) / OUT, k = ease(u / 0.72), r = goal(), x = lerp(0, r.left, k), y = lerp(0, r.top, k), a = lerp(W, r.width, k), b = lerp(H, r.height, k), gone = clamp((u - 0.78) / 0.22);
        g.globalAlpha = 1 - ease(u / 0.6); g.fillStyle = "#062b4a"; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
        g.globalAlpha = 1 - gone;
        if (a > 1) {
          g.save(); g.beginPath(); g.rect(x, y, a, b); g.clip();
          const src = film; if (src.width) cover(g, src, x, y, a, b);
          if (real) { g.globalAlpha = (1 - gone) * clamp(u / 0.7); cover(g, real, x, y, a, b); }
          g.restore(); lines(g, x, y, a, b, now, 0.35 * (1 - clamp(u / 0.7)));
          g.strokeStyle = `rgba(157, 246, 255, ${1 - clamp(u / 0.8)})`; g.lineWidth = 3; g.strokeRect(x, y, a, b);
        }
        g.globalAlpha = 1 - clamp(u / 0.7); rush(g, W, H, e, 1 - k); g.globalAlpha = 1;
        const flash = clamp(1 - u / 0.22); if (flash) { g.fillStyle = `rgba(206, 253, 255, ${flash * 0.9})`; g.fillRect(0, 0, W, H); }
        if (u >= 1) { done(); return; }
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    setTimeout(() => { land(); done(); }, IN + OUT + 1600); // (a page that's stopped animating still gets there)
  }
  const lines = (g, x, y, w, h, now, a) => { if (a <= 0) return; g.fillStyle = `rgba(2, 24, 44, ${a})`; for (let j = Math.floor(now / 40) % 5; j < h; j += 5) g.fillRect(x, y + j, w, 2); };
  // Bubbles and streaks, going past on every side
  function rush(g, W, H, e, u) {
    g.font = '700 16px "JetBrains Mono", monospace'; g.textAlign = "center";
    for (let i = 0; i < 130; i++) {
      const f = (noise(i) + (e / 760) * (0.5 + noise(i + 60))) % 1, a = noise(i + 20) * Math.PI * 2, r = f * f * Math.hypot(W, H) * 0.62;
      if (f < 0.16) continue;
      g.fillStyle = i % 3 ? `rgba(190, 248, 255, ${u * f})` : `rgba(255, 255, 255, ${u * f})`;
      g.fillText("oO.°"[i % 4], W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r);
    }
    g.textAlign = "start";
  }

  const ready = loadCast([WOOPER].filter((d) => !d.base));
  return {
    list, layout, draw, wake: (id) => { const w = list.find((o) => o.id === id); if (w) w.hushed = false; }, clear, front, lights, at, point, press, power, off, ready,
    get on() { return on; },
    set redraw(f) { redraw = f; },
    // How far down the middle of the view has to be to look at one, with room for its hologram over it
    stop: (id, H) => { const w = list.find((o) => o.id === id); return w?.row ? (w.row * G.ch - w.h * 0.5 - G.H * 0.17) / H : null; },
    card: () => (on && !holo.hidden && card.w ? [card.x, card.y, card.w, card.h] : null),
    bodies: () => list.filter((w) => w.seen).map((w) => { const [x, y, a, b] = w.art.body.map((n) => n * w.z); return [w, [w.box[0] + x, w.box[1] + y, a, b]]; }),
  };
}
