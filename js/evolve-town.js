// The secret's scene (js/austin.js): one town evolving into the other, the way a Pokémon does. The page irises
// shut on the tower, its outline and the other's trade places faster and faster, and it comes out as the new one:
// the UT Tower lit burnt orange with a 28 in its windows, or Burton Tower back in the snow. B stops it, any other
// key or a click skips it. Drawn as small square cells, blown up. With reduced motion it's one still picture
import { mix } from "./flora.js?v=1253";
import { utTower, burtonTower, handsAt } from "./towers.js";
import { sfx } from "./sound.js";

const { min, max, round, floor, sin, cos, abs, PI, hypot } = Math, cl = (v, a = 0, b = 1) => max(a, min(b, v)), ease = (v) => v * v * (3 - 2 * v);
const at = (t, a, b) => ease(cl((t - a) / (b - a))), hs = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); };
const calm = matchMedia("(prefers-reduced-motion: reduce)");

// Each town's own: its tower, its colours, the sky it comes out under, and what falls when it does
const SIDES = {
  mi: { name: "MICHIGAN", tower: burtonTower, tall: 72, ink: [255, 203, 5], ink2: [70, 120, 200], sky: [[10, 20, 52], [52, 84, 146]], hill: [[92, 112, 150], [168, 190, 216], [226, 236, 248]], bits: [[255, 203, 5], [255, 203, 5], [96, 142, 220]], guest: "wooper", forgot: "BLIZZARD" },
  tx: { name: "TEXAS", tower: utTower, tall: 84, ink: [255, 138, 40], ink2: [255, 244, 226], sky: [[44, 38, 96], [255, 158, 104]], hill: [[92, 66, 104], [72, 78, 58], [104, 112, 58]], bits: [[232, 110, 14], [255, 160, 64], [255, 246, 232]], guest: "tauros", forgot: "HEAT WAVE" },
};
// When things happen, in seconds: the iris is shut, the outline's white, they start trading places, the white
// takes over (the page changes behind it), it's out, and, counted from there, the second line and the end
const SHUT = 0.7, PALE = 1.9, TRADE = 2.4, WHITE = 5.7, OUT = 6.2, MORE = 3.6, END = 6.6;

let playing = false;
export const busy = () => playing;

// from, to: "mi" or "tx". swap() moves the site, called once while nothing of it can be seen. Resolves true
// if it went through, false if it was stopped
export function play(from, to, swap) {
  if (playing) return Promise.resolve(false);
  playing = true;
  const A = SIDES[from], B = SIDES[to], hands = handsAt([10, 10]);
  const box = document.createElement("dialog"); box.className = "evolve"; box.setAttribute("aria-label", `${A.name} is evolving`);
  box.innerHTML = '<canvas aria-hidden="true"></canvas><p class="evolve__line" aria-live="polite"></p><div class="evolve__keys"><button type="button" data-stop>Stop <kbd>B</kbd></button><button type="button" data-skip>Skip</button></div>';
  document.body.append(box);
  const view = box.querySelector("canvas"), vg = view.getContext("2d"), line = box.querySelector("p"), stopKey = box.querySelector("[data-stop]"), skipKey = box.querySelector("[data-skip]");
  const small = document.createElement("canvas"), g = small.getContext("2d");
  const guest = Object.assign(new Image(), { src: new URL(`../assets/pokemon/${B.guest}.png`, import.meta.url).href });
  let W, H, px, img, base, raf = 0, t = 0, last = 0, swapped = false, stopped = null, leaving = null, said = "", cues = new Set(), finish;
  const ended = new Promise((r) => (finish = r));

  function fit() {
    px = max(2, floor(min(innerWidth / 124, innerHeight / 128)));
    W = Math.ceil(innerWidth / px); H = Math.ceil(innerHeight / px);
    small.width = W; small.height = H; view.width = W * px; view.height = H * px; view.style.width = W * px + "px"; view.style.height = H * px + "px";
    vg.imageSmoothingEnabled = false; img = g.createImageData(W, H); base = round(min(H * 0.8, H - 118 / px));
  }
  const put = (x, y, c, k = 1) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 4, d = img.data;
    for (let q = 0; q < 3; q++) d[i + q] = d[i + q] * (1 - k) + c[q] * k;
    d[i + 3] = 255;
  };
  const say = (s) => { if (s !== said) { said = s; line.textContent = s; line.classList.toggle("is-on", !!s); } };
  const once = (name, when, f) => { if (t >= when && !cues.has(name)) { cues.add(name); f(); } };
  function move() { if (swapped) return; swapped = true; stopKey.hidden = true; swap(); }

  // A tower with its foot on the ground, k of its full size, white as far as `pale`
  function stand(side, k, pale, opt = {}) {
    const tall = min(side.tall, base - 5), mid = floor(W / 2), h = round(tall * k), wide = round(32 * k);
    if (h < 2) return;
    for (let y = 0; y < h; y++) for (let x = -wide; x <= wide; x++) {
      const c = side.tower(round(x / k), floor(y / k), tall, { hands, ...opt });
      if (c) put(mid + x, base - h + y, pale ? mix(c.c, [255, 255, 255], pale) : c.c);
    }
  }
  // The dark it evolves in: slow rays from behind it, and motes drawn in towards it
  function dark(k) {
    const cx = W / 2, cy = base - 38, go = cl((t - PALE) / (WHITE - PALE)), ink = mix(A.ink, B.ink, go), two = mix(A.ink2, B.ink2, go);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const dx = x - cx, dy = y - cy, r = hypot(dx, dy), ray = sin(Math.atan2(dy, dx) * 9 + t * 0.7) > 0.25 ? 1 : 0;
      put(x, y, mix([7, 11, 28], ink, floor(cl(0.2 - r / 520) * (0.35 + 0.9 * ray * go) * 24) / 24 * 1.6), k);
    }
    for (let n = 0; n < 70; n++) {
      const life = (t * (0.35 + 0.5 * go) + hs(n)) % 1, r = (1 - life) * max(W, H) * 0.62 + 6, a = hs(n, 3) * 2 * PI + life * 3.4;
      const x = round(cx + cos(a) * r), y = round(cy + sin(a) * r * 0.8), c = n % 3 ? ink : two;
      put(x, y, c, k * go * 1.2 * cl(life * 3)); if (n % 4 === 0) put(x + 1, y, c, k * go * cl(life * 3));
    }
  }
  // Where it comes out: that town at dusk (or a snowy night), with its hills and trees
  function place(side, id, r) {
    const [top, low] = side.sky, tx = id === "tx", mid = W / 2;
    for (let y = 0; y < H; y++) {
      const band = floor(cl(y / base) * 14) / 14, sky = mix(top, low, band * band);
      for (let x = 0; x < W; x++) {
        const far = base - 13 - round(6 * sin(x * 0.045 + 1) + 4 * sin(x * 0.11)), near = base - 1 - round(2 * sin(x * 0.07 + 2));
        let c = y >= near ? side.hill[2] : y >= far ? side.hill[0] : sky;
        if (y >= near) {
          const d = (y - near) / max(1, H - near);
          c = mix(c, [16, 18, 44], tx ? 0.25 + 0.4 * d : 0.12 + 0.35 * d);
          // (bluebonnets, with a paintbrush here and there; or snow, a little uneven)
          if (tx && hs(x, y) < 0.42 * cl(sin(x * 0.13) + 0.5) && y > near + 2) c = hs(y, x) > 0.94 ? [214, 84, 52] : hs(y, x) > 0.78 ? [186, 196, 240] : [66, 80, 186];
          else if (hs(x, y) > 0.86) c = mix(c, tx ? [170, 170, 90] : [255, 255, 255], 0.35);
        } else if (y < far && hs(x, y) > 0.9965 && y < base * 0.6) c = mix(c, [255, 255, 240], 0.7);
        put(x, y, c);
      }
    }
    // (live oaks, wide and low, or firs with snow on them)
    for (let n = 0; n < 9; n++) {
      const s = n % 2 ? 1 : -1, x0 = round(mid + s * (tx ? 40 + n * 13 : 22 + n * 12)), size = 8 + hs(n, 7) * 5;
      if (tx) for (let y = -size * 1.5; y <= 0; y++) for (let x = -size * 1.5; x <= size * 1.5; x++) {
        const e = hypot(x / (size * 1.45), (y + size * 0.85) / (size * 0.62)) + hs(x + n, y) * 0.16;
        if (e < 1) put(round(x0 + x), round(base + y), y < -size && x > -size * 0.6 ? [70, 84, 56] : hs(x, y + n) > 0.7 ? [56, 70, 52] : [40, 52, 46]);
        else if (abs(x) < 1.5 && y > -size * 0.5) put(round(x0 + x), round(base + y), [44, 34, 40]);
      } else for (let y = 0; y < size * 2; y++) for (let x = -size; x <= size; x++) {
        const w = ((y % 6) / 6) * 3 + (y / (size * 2)) * size * 0.62;
        if (abs(x) <= w) put(x0 + round(x), round(base - size * 2 + y), y % 6 < 2 || x < -w + 1.5 ? [214, 226, 244] : [38, 66, 82]);
      }
    }
    if (tx) stand(side, 1, 0, { night: 0.75, glow: at(r, 0.5, 2.1) });
    else stand(side, 1, 0, { night: 0.7 });
    // Out over Austin at dusk, bats from spring to fall, and grackles whatever the month: a ribbon of them,
    // well off to the side, going away. (In Ann Arbor it's snowing instead)
    if (tx) {
      const month = new Date().getMonth() + 1, bats = month >= 4 && month <= 10;
      for (let n = 0; n < 150; n++) {
        const u = r * 0.24 - 0.12 - n * 0.0062 - hs(n) * 0.05; if (u < 0 || u > 1.1) continue;
        const x = round(W * (-0.04 + u * 1.05)), y = round(base * (0.62 - 0.42 * u) + sin(u * 9 + n * 0.02) * 7 + (hs(n, 2) - 0.5) * (5 + 16 * u)), up = sin(r * (bats ? 26 : 17) + n) > 0, c = [24, 18, 38];
        put(x, y, c); put(x - 1, y - (up ? 1 : 0), c); put(x + 1, y - (up ? 1 : 0), c); if (!bats) put(x - 2, y - (up ? 2 : -1) * 0 , c, 0.6);
      }
    } else for (let n = 0; n < 170; n++) { const v = 9 + hs(n, 4) * 12; put(floor((hs(n) * W + sin(r + n) * 3 + r * 4) % W), floor((hs(n, 5) * H + r * v) % H), [246, 250, 255], 0.9); }
    for (let n = 0; n < 90; n++) {
      const go = r - 0.7 - hs(n, 8) * 1.6; if (go < 0) continue;
      const y = floor(go * (13 + hs(n, 9) * 12)) - 2; if (y > H) continue;
      const x = floor(hs(n, 6) * W + sin(go * 3 + n) * 3), c = side.bits[n % 3]; put(x, y, c); if (sin(go * 9 + n) > 0) put(x + 1, y, c); else put(x, y + 1, c);
    }
    g.putImageData(img, 0, 0);
    // Whoever's come to see trots in from the side and stops beside it
    if (guest.complete && guest.naturalWidth) {
      const k = at(r, 1.1, 2.9), size = min(34, W * 0.27), x = -size + k * (mid - (tx ? 34 : 26) - size * 0.2), hop = k < 1 && k > 0 ? abs(sin(r * 11)) * 3 : r > MORE ? abs(sin(r * 6)) * 2 : 0;
      g.imageSmoothingEnabled = true; g.save(); g.translate(round(x), round(base + 9 - size - hop));
      // (they're both drawn looking left)
      if (B.guest === "tauros") { g.translate(size, 0); g.scale(-1, 1); }
      g.drawImage(guest, 0, 0, size, size); g.restore();
    }
  }
  // Everything outside a circle is dark, and the page shows inside it
  function iris(open) {
    vg.clearRect(0, 0, view.width, view.height);
    if (open >= 1) return;
    const far = hypot(W, H) / 2 + 2, r = far * open, cx = W / 2, cy = H / 2;
    vg.fillStyle = "#070b1c";
    for (let y = 0; y < H; y++) { const w = r > abs(y - cy) ? round(Math.sqrt(r * r - (y - cy) ** 2)) : 0; if (!w) vg.fillRect(0, y * px, view.width, px); else { vg.fillRect(0, y * px, (round(cx) - w) * px, px); vg.fillRect((round(cx) + w) * px, y * px, view.width, px); } }
  }
  const show = () => vg.drawImage(small, 0, 0, view.width, view.height);

  function draw() {
    if (leaving) { iris(at(t, leaving, leaving + 0.75)); if (t >= leaving + 0.8) done(); return; }
    if (t < SHUT) { iris(1 - at(t, 0, SHUT - 0.05)); return; }
    if (stopped) {
      dark(1); stand(A, 1, 1 - at(t, stopped, stopped + 0.5)); g.putImageData(img, 0, 0); show();
      if (t > stopped + 2) leave();
      return;
    }
    if (t < OUT) {
      say(t < SHUT + 0.75 ? "What?" : `What? ${A.name} is evolving!`);
      dark(at(t, SHUT, SHUT + 0.4));
      if (t < TRADE) stand(A, 1, at(t, PALE - 0.5, PALE + 0.2));
      else {
        // (one shrinks away as the other grows, faster and faster, though never faster than three times a second)
        const u = min(t, WHITE) - TRADE, turn = u * 0.55 + u * u * 0.33, k = t >= WHITE ? 0 : 0.5 + 0.5 * cl(cos(turn * 2 * PI) * 1.5, -1, 1);
        stand(A, k, 1); stand(B, 1 - k, 1);
      }
      for (let n = 0; n < 5; n++) once(`go${n}`, TRADE + n * 0.68, () => sfx("evolving"));
      const white = at(t, WHITE - 0.35, WHITE);
      if (white) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) put(x, y, [255, 252, 246], white);
      g.putImageData(img, 0, 0); show();
      once("swap", WHITE + 0.1, move);
      return;
    }
    const r = t - OUT;
    place(B, to, r); show();
    if (r < 0.9) { vg.fillStyle = `rgba(255, 252, 246, ${1 - at(r, 0, 0.9)})`; vg.fillRect(0, 0, view.width, view.height); }
    once("won", OUT + 0.7, () => sfx("evolved"));
    for (const n of to === "tx" ? [0.5, 2.2, 3.9] : [1]) once(`bell${n}`, OUT + n, () => sfx("bell"));
    if (B.guest === "tauros") for (let n = 0; n < 6; n++) once(`hoof${n}`, OUT + 1.2 + n * 0.28, () => sfx("hoof"));
    say(r < 0.5 ? "" : r < MORE ? `Congratulations! Your ${A.name} evolved into ${B.name}!` : `${B.name} forgot ${A.forgot}... and learned ${B.forgot}!`);
    if (r > END) leave();
  }
  function leave() { if (leaving) return; say(""); box.classList.add("is-over"); leaving = t; }
  function skip() { if (leaving) return; if (!stopped) move(); leave(); }
  function stop() {
    if (swapped || stopped || leaving) return;
    if (t < SHUT) t = SHUT;
    stopped = t; stopKey.hidden = true; say(`Huh? ${A.name} stopped evolving!`); sfx("stopped");
  }
  function done() {
    cancelAnimationFrame(raf); removeEventListener("resize", fit); removeEventListener("keydown", key, true);
    box.close(); box.remove(); playing = false; finish(!stopped);
  }
  function tick(now) { raf = requestAnimationFrame(tick); t += last ? min(0.05, (now - last) / 1000) : 0; last = now; draw(); }
  // (nothing else on the page hears the keys while it plays)
  function key(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || ["Tab", "Shift"].includes(e.key)) return;
    if (["Enter", " "].includes(e.key) && e.target.closest?.(".evolve__keys")) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.repeat) return;
    if (e.key.toLowerCase() === "b") stop(); else if (t > 0.5) skip(); // (the last of a fast typist's keys isn't a skip)
  }

  fit(); addEventListener("resize", fit); addEventListener("keydown", key, true);
  box.addEventListener("cancel", (e) => { e.preventDefault(); skip(); });
  stopKey.addEventListener("click", (e) => { e.stopPropagation(); stop(); });
  box.addEventListener("click", () => { if (t > 0.5) skip(); });
  box.showModal(); skipKey.focus({ preventScroll: true });
  if (calm.matches) {
    // One still picture of where it's got to, faded in and out by css/austin.css
    stopKey.hidden = true; skipKey.textContent = "Close"; box.classList.add("is-calm");
    const still = () => { place(B, to, 3.2); show(); };
    guest.onload = still; still(); addEventListener("resize", still);
    say(`Congratulations! Your ${A.name} evolved into ${B.name}!`);
    move();
    leave = () => { if (leaving) return; leaving = 1; clearTimeout(timer); removeEventListener("resize", still); box.classList.add("is-over"); setTimeout(done, 300); };
    t = 1; const timer = setTimeout(() => leave(), 5000);
  } else raf = requestAnimationFrame(tick);
  return ended;
}
