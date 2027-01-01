// CALEB's scroll story: one pencil rolls at the sensors as the page goes by. Along the bottom it's seen from
// above, on a ruler; over that, the photo of the build moves to the part that's working, and light runs down
// its own wires. With no JavaScript it's the photo and a plain list. With reduced motion each step is a still
const story = document.querySelector("[data-story]");
const calm = matchMedia("(prefers-reduced-motion: reduce)");

// What each step lights up, as four corners on the photo (1600 by 1200), clockwise from the top left
const WHOLE = [[0, 0], [1600, 0], [1600, 1200], [0, 1200]];
const SHAPES = [
  [[1228, 240], [1322, 252], [1482, 642], [1386, 730]], // the three sensors
  [[750, 240], [1000, 228], [1085, 640], [778, 660]], // the Arduino in its holder
  [[795, 292], [980, 292], [1028, 582], [808, 588]], // the board itself
  [[352, 190], [756, 234], [756, 746], [170, 684]], // both boards of logic chips
  [[376, 392], [462, 398], [448, 548], [372, 540]], // the three lights
];
// Wires, followed by eye on the photo: sensors to Arduino, Arduino to chips, chips to lights
const IN = [
  [[1158, 335], [1162, 300], [1148, 273], [1118, 260], [1080, 264], [1045, 282], [1018, 308], [1000, 335], [993, 365]],
  [[1172, 362], [1175, 330], [1160, 306], [1130, 298], [1095, 302], [1050, 322], [1020, 350], [1003, 378], [994, 398]],
  [[1149, 470], [1157, 405], [1152, 370], [1135, 342], [1095, 330], [1060, 342], [1020, 378], [995, 430], [980, 490], [976, 550]],
];
const VOTES = [
  [[970, 318], [955, 290], [925, 270], [880, 268], [820, 276], [770, 296], [730, 325], [703, 354]],
  [[972, 326], [950, 296], [915, 280], [870, 277], [820, 283], [770, 298], [735, 313], [712, 335]],
  [[874, 450], [872, 395], [850, 330], [822, 262], [780, 208], [735, 192], [690, 205], [650, 245], [625, 300], [626, 380], [624, 428]],
];
const ANSWER = [[608, 262], [590, 236], [555, 218], [510, 209], [460, 218], [430, 245]];
const SPEED = 77.5, LIMIT = 0.5, FAR = 60; // cm a second, seconds, cm of ruler
const ROLL = [63, 51, 41, 33, 31.2, 31.2]; // how far off the pencil is when each step starts
const MOVE = 0.45; // (the first part of a step moves there, the rest holds)
const MAIZE = "#ffd45e", SKY = "#9fe0ff", RED = "#ff4a3d", MONO = '"JetBrains Mono", ui-monospace, monospace';

const mix = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t), clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
// A smooth line through the points, as 49 even-ish steps
const smooth = (p) => Array.from({ length: 49 }, (_, i) => {
  const u = (i / 48) * (p.length - 1), n = Math.min(p.length - 2, Math.floor(u)), t = u - n, at = (k) => p[clamp(k, 0, p.length - 1)];
  return [0, 1].map((j) => { const [a, b, c, d] = [at(n - 1)[j], at(n)[j], at(n + 1)[j], at(n + 2)[j]]; return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3); });
});
const wiresIn = IN.map(smooth), wiresVote = VOTES.map(smooth), wireOut = smooth(ANSWER);

if (story) {
  const pin = story.querySelector(".story__pin"), pane = story.querySelector(".story__pic"), photo = pane.querySelector("img"), tag = pane.querySelector(".story__tag");
  const steps = [...story.querySelectorAll(".story__steps li")], N = steps.length;
  const make = (tagName, cls) => Object.assign(document.createElement(tagName), { className: cls });
  const canvas = make("canvas", "story__light"), g = canvas.getContext("2d"), strip = make("canvas", "story__track"), s = strip.getContext("2d");
  for (const c of [canvas, strip]) c.setAttribute("aria-hidden", "true");
  photo.after(canvas);

  // The five names, each a button that goes to its step
  const nav = make("div", "story__nav");
  nav.setAttribute("role", "group"); nav.setAttribute("aria-label", "Steps");
  const names = steps.map((li, n) => {
    const b = make("button", "");
    b.type = "button"; b.textContent = li.querySelector(".story__step").textContent;
    b.addEventListener("click", () => scrollTo({ top: placeOf(n), behavior: calm.matches ? "auto" : "smooth" }));
    return b;
  });
  nav.append(...names);
  pane.after(strip, nav);
  story.classList.add("is-live");

  let on = -1, want = 0, at = 0, last = 0, frame = 0, seen = false, w = 0, h = 0, sw = 0, sh = 0, dpr = 1, wide = true;
  const run = () => story.offsetHeight - pin.offsetHeight;
  const stop = () => parseFloat(getComputedStyle(pin).top) || 0;
  const placeOf = (n) => story.getBoundingClientRect().top + scrollY - stop() + (run() * (n + 0.75)) / N;

  function measure() {
    story.style.setProperty("--full", document.documentElement.clientWidth + "px");
    const title = story.closest(".project")?.querySelector(".entry__name"); // (the words line up with the project's name)
    story.style.setProperty("--edge", (title?.offsetWidth ? title : story.parentElement).getBoundingClientRect().left + "px");
    w = pane.clientWidth; h = pane.clientHeight; sw = strip.clientWidth; sh = strip.clientHeight; dpr = Math.min(devicePixelRatio || 1, 2);
    if (!w) return;
    wide = pane.offsetWidth > 720;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    strip.width = Math.round(sw * dpr); strip.height = Math.round(sh * dpr);
    read(); at = want; wake();
  }
  function read() {
    want = clamp(((stop() - story.getBoundingClientRect().top) / Math.max(1, run())) * N, 0, N - 0.001);
    const n = Math.floor(want);
    if (n === on) return;
    on = n;
    steps.forEach((li, k) => li.classList.toggle("is-on", k === n));
    names.forEach((b, k) => { if (k === n) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current"); });
    tag.textContent = steps[n].dataset.part;
  }

  /* ---------- The photo ---------- */
  // Where the camera goes for a shape: its middle, and a size that fits it beside (or above) the words
  const viewOf = (q) => {
    const xs = q.map((p) => p[0]), ys = q.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const room = wide ? w * 0.6 : w, least = Math.max(h / 1200, (wide ? w * 0.72 : w) / 1600);
    return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: Math.max(least, Math.min(room / ((x1 - x0) * 1.3), (h - 60) / ((y1 - y0) * 1.16), 1.5)) };
  };
  const shotAt = (u) => {
    const n = Math.floor(u), to = SHAPES[n], k = calm.matches ? 1 : ease(clamp((u - n) / MOVE, 0, 1)), from = n ? SHAPES[n - 1] : WHOLE, a = viewOf(from), b = viewOf(to);
    return { q: to.map((p, i) => [mix(from[i][0], p[0], k), mix(from[i][1], p[1], k)]), x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), z: a.z * (b.z / a.z) ** k * (calm.matches ? 1 : 1 + 0.035 * (u - n)) };
  };
  // How much of step n's own effect is showing
  const shown = (n, u) => ease(clamp((u - n - 0.2) / 0.25, 0, 1)) * (n === N - 1 ? 1 : 1 - ease(clamp((u - n - 1) / 0.18, 0, 1)));
  const shape = (c, q) => { c.beginPath(); q.forEach((p) => c.lineTo(...p)); c.closePath(); };

  // Light running down a wire
  const flow = (line, t, color, alpha) => {
    g.lineCap = "round"; g.strokeStyle = color;
    g.globalAlpha = alpha * 0.28; g.lineWidth = 6; g.beginPath(); line.forEach((p) => g.lineTo(...p)); g.stroke();
    for (let c = 0; c < 2; c++) {
      const head = ((t + c * 0.5) % 1) * (line.length + 14);
      for (let k = 0; k < 14; k++) {
        const i = Math.floor(head) - k;
        if (i < 1 || i >= line.length) continue;
        g.globalAlpha = alpha * (1 - k / 14); g.lineWidth = 6.5 - k * 0.3; g.beginPath(); g.moveTo(...line[i - 1]); g.lineTo(...line[i]); g.stroke();
      }
      const tip = line[Math.floor(head)];
      if (tip) { g.globalAlpha = alpha; g.fillStyle = "#fffdf2"; g.beginPath(); g.arc(tip[0], tip[1], 4.6, 0, 7); g.fill(); }
    }
  };
  const PARTS = [
    // Pings leave the sensors in turn, and come back
    (t, k) => [[1316, 318], [1368, 452], [1426, 598]].forEach(([x, y], i) => {
      const p = (t * 0.4 + i / 3) % 1, out = p < 0.5, far = out ? p * 2 : 2 - p * 2;
      g.lineCap = "round"; g.strokeStyle = out ? SKY : MAIZE;
      for (let j = 0; j < 3; j++) { const r = 24 + far * 190 + (out ? -j : j) * 20; if (r < 22) continue; g.globalAlpha = k * (1 - j * 0.3) * (1 - far * 0.35) * Math.min(1, p * 10, (1 - p) * 10); g.lineWidth = 6 - j; g.beginPath(); g.arc(x, y, r, -0.56, 0.2); g.stroke(); }
    }),
    (t, k) => wiresIn.forEach((l, i) => flow(l, t * 0.3 + i * 0.21, SKY, k)),
    () => {},
    // Two say yes and one doesn't, and one answer goes on to the next board
    (t, k) => { flow(wiresVote[2], t * 0.24 + 0.3, "#c9d6e4", k * 0.45); flow(wiresVote[0], t * 0.3, MAIZE, k); flow(wiresVote[1], t * 0.3 + 0.2, MAIZE, k); flow(wireOut, t * 0.3 + 0.45, MAIZE, k); },
    // The red light comes on, and lights up the board around it
    (t, k) => {
      const beat = calm.matches ? 1 : 0.84 + 0.16 * Math.sin(t * 3.4);
      g.save(); g.globalCompositeOperation = "screen";
      for (const [r, a] of [[230, 0.3], [74, 0.9], [24, 1]]) { const c = g.createRadialGradient(415, 433, 0, 415, 433, r); c.addColorStop(0, r < 30 ? "#ffe9e2" : RED); c.addColorStop(1, "rgb(255 50 36 / 0)"); g.globalAlpha = k * beat * a; g.fillStyle = c; g.fillRect(415 - r, 433 - r, r * 2, r * 2); }
      g.restore();
    },
  ];

  function light(t) {
    const v = shotAt(at), z = v.z, cx = wide ? w * 0.69 : w / 2;
    // (beside the words the photo may start part way across: it fades out there)
    const x = clamp(cx - v.x * z, w - 1600 * z, wide ? w * 0.3 : 0), y = clamp(h / 2 + 20 - v.y * z, h - 1200 * z, 0);
    photo.style.transform = `translate(${x}px, ${y}px) scale(${z})`;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, canvas.width, canvas.height);
    const dark = calm.matches ? 1 : ease(clamp(at / 0.35, 0, 1)), n = Math.floor(at);
    g.globalAlpha = dark; g.fillStyle = "rgb(7 18 34 / .76)"; g.fillRect(0, 0, canvas.width, canvas.height);
    g.setTransform(dpr * z, 0, 0, dpr * z, x * dpr, y * dpr);
    g.globalAlpha = 1; g.lineJoin = "round";
    g.globalCompositeOperation = "destination-out"; g.shadowColor = "#000"; g.shadowBlur = 34 * dpr; g.fillStyle = "#000";
    shape(g, v.q); g.fill(); g.shadowBlur = 0; g.fill();
    g.globalCompositeOperation = "source-over";
    PARTS.forEach((part, i) => { const k = calm.matches ? +(i === n) : shown(i, at); if (k > 0.01) part(t, k); });
    // Its outline. On Predict it goes round as the time left: 0.4 of the 0.5 seconds allowed
    const time = calm.matches ? +(n === 2) : shown(2, at), red = calm.matches ? +(n === 4) : shown(4, at);
    shape(g, v.q); g.lineWidth = 3.5 / z; g.strokeStyle = red > 0.5 ? "#ff8a7a" : MAIZE; g.globalAlpha = dark * mix(1, 0.3, time); g.stroke();
    if (time > 0.01) {
      const q = v.q, around = q.reduce((sum, p, i) => sum + Math.hypot(p[0] - q[(i + 1) % 4][0], p[1] - q[(i + 1) % 4][1]), 0);
      const part = calm.matches ? 0.8 : 0.8 * ease(clamp((at - 2.3) / 0.4, 0, 1));
      g.globalAlpha = time; g.lineWidth = 8 / z; g.lineCap = "butt"; g.setLineDash([around * part, around]); shape(g, q); g.stroke(); g.setLineDash([]);
    }
    g.globalAlpha = 1;
    // Its name sits on its top edge
    const top = Math.min(...v.q.map((p) => p[1])) * z + y, left = v.q[0][0] * z + x;
    tag.style.transform = `translate(${clamp(left, wide ? w * 0.4 : 10, w - tag.offsetWidth - 12)}px, ${clamp(top - tag.offsetHeight - 12, 10, h - 60)}px)`;
    tag.style.opacity = dark;
  }

  /* ---------- The pencil, from above ---------- */
  const slab = (x, y, bw, bh, r, fill) => { s.fillStyle = fill; s.beginPath(); s.roundRect(x, y, bw, bh, r); s.fill(); };
  const say = (text, x, y, fill, ink, align = "center") => {
    s.font = `700 ${wide ? 15 : 13}px ${MONO}`; s.textBaseline = "middle"; s.textAlign = "center";
    const b = s.measureText(text).width + 18, l = align === "left" ? x : align === "right" ? x - b : x - b / 2;
    slab(l, y - 14, b, 28, 5, fill); s.fillStyle = ink; s.fillText(text, l + b / 2, y + 1);
  };
  function pencil(x, d, len, cm, alpha = 1) {
    const r = wide ? 9 : 7, top = (sh - 20 - len) / 2, turn = (d * cm) / r;
    s.save(); s.globalAlpha = alpha;
    slab(x - r + 5, top + 16, r * 2, len - 18, 4, "rgb(0 14 20 / .4)");
    for (let k = 0; k < 6; k++) {
      const a = turn + (k * Math.PI) / 3, m = a + Math.PI / 6;
      if (Math.sin(m) < -0.5) continue;
      const x0 = -Math.cos(a) * r, x1 = -Math.cos(a + Math.PI / 3) * r, lit = 0.6 + 0.4 * Math.max(0, Math.sin(m - 0.5));
      if (x1 <= x0) continue;
      s.fillStyle = `rgb(${(255 * lit) | 0},${(196 * lit) | 0},${(60 * lit) | 0})`; s.fillRect(x + x0, top + 16, x1 - x0 + 0.4, len - 34);
    }
    s.fillStyle = "#eac79a"; s.beginPath(); s.moveTo(x - r, top + 17); s.lineTo(x - 2, top + 4); s.lineTo(x + 2, top + 4); s.lineTo(x + r, top + 17); s.fill();
    s.fillStyle = "#2b2f36"; s.beginPath(); s.moveTo(x - 2.8, top + 6); s.lineTo(x, top - 1); s.lineTo(x + 2.8, top + 6); s.fill();
    slab(x - r, top + len - 19, r * 2, 9, 1, "#b9c2cb"); slab(x - r, top + len - 11, r * 2, 11, 4, "#ee8f97");
    s.restore();
  }
  const between = (x0, x1, y, color) => { // (an arrow at each end)
    if (x1 - x0 < 16) return;
    s.strokeStyle = color; s.lineWidth = 2; s.lineCap = "round"; s.beginPath(); s.moveTo(x0, y); s.lineTo(x1, y);
    for (const [x, q] of [[x0, 1], [x1, -1]]) { s.moveTo(x + 6 * q, y - 5); s.lineTo(x, y); s.lineTo(x + 6 * q, y + 5); }
    s.stroke();
  };
  function track(t) {
    const n = Math.floor(at), L = wide ? clamp(sw * 0.07, 64, 110) : 46, R = sw - (wide ? 90 : 26), cm = (R - L) / FAR, floor = sh - 20, mid = floor / 2, r = wide ? 9 : 7;
    const d = calm.matches ? mix(ROLL[n], ROLL[n + 1], 0.75) : mix(ROLL[n], ROLL[n + 1], n === 2 ? Math.min(1, (at - n) * 2.2) : at - n), x = L + d * cm + r, stopped = calm.matches ? n === 4 : at >= 4.1;
    s.setTransform(dpr, 0, 0, dpr, 0, 0);
    const mat = s.createLinearGradient(0, 0, sw, 0); mat.addColorStop(0, "#175658"); mat.addColorStop(1, "#0e3d44");
    s.fillStyle = mat; s.fillRect(0, 0, sw, sh);
    // (the ruler, in centimeters from the sensors)
    s.fillStyle = "rgb(4 26 30 / .6)"; s.fillRect(0, floor, sw, 20);
    s.font = `600 12px ${MONO}`; s.textAlign = "center"; s.textBaseline = "middle";
    for (let c = 0; c <= FAR; c += wide ? 1 : 5) { const px = Math.round(L + c * cm); s.fillStyle = c % 10 ? "rgb(214 255 240 / .07)" : "rgb(214 255 240 / .22)"; s.fillRect(px, 0, 1, floor); if (c % (wide ? 10 : 20) === 0) { s.fillStyle = "#d9fff2"; s.fillText(c + (c === FAR ? " cm" : ""), px, floor + 11); } }
    // Where a crash is less than half a second away, at the pencils' average speed
    const edge = L + SPEED * LIMIT * cm;
    s.save(); s.beginPath(); s.rect(L, 0, edge - L, floor); s.clip(); s.strokeStyle = `rgb(255 104 78 / ${stopped ? 0.42 : 0.17})`; s.lineWidth = 5; s.beginPath();
    for (let q = L - floor; q < edge; q += 17) { s.moveTo(q, floor); s.lineTo(q + floor, 0); } s.stroke(); s.restore();
    s.strokeStyle = "#ff9c88"; s.lineWidth = 2; s.setLineDash([7, 6]); s.beginPath(); s.moveTo(edge, 0); s.lineTo(edge, floor); s.stroke(); s.setLineDash([]);
    const len = floor - 10, gap = Math.min(33, floor / 3.1);
    // The pings, one sensor at a time
    if (!stopped) for (let i = 0; i < 3; i++) {
      const p = (t * 0.8 + i / 3) % 1, out = p < 0.5, far = x - r - L - 6, reach = (out ? p * 2 : 2 - p * 2) * far, y = mid + (i - 1) * gap;
      s.lineWidth = 2.6; s.lineCap = "round"; s.strokeStyle = out ? "#a8ecff" : "#ffd478";
      for (let j = 0; j < 4; j++) { const q = reach + (out ? -j : j) * 8; if (q < 6 || q > far) continue; s.globalAlpha = 0.9 - j * 0.22; const a = Math.min(0.55, 11 / Math.max(q, 18)); s.beginPath(); s.arc(L + 4, y, q, -a, a); s.stroke(); }
      s.globalAlpha = 1;
    }
    // Each step's own measurement
    if (n === 1) { const was = x + SPEED * 0.18 * cm; pencil(was, d + SPEED * 0.18, len, cm, 0.38); between(x + r + 4, was - r - 4, mid, "#fff"); if (wide) say("Δd", (x + was) / 2, mid, "#fff", "#10333a"); }
    if (n === 2 || n === 3) { between(L + 10, x - r - 6, mid, "#fff"); say((d / SPEED).toFixed(1) + " s", (L + x) / 2, mid, "#fff", "#10333a"); }
    if (stopped) { between(L + 10, x - r - 6, mid, "#fff"); say("31 cm", (L + x) / 2, mid, "#fff", "#10333a"); }
    pencil(x, d, len, cm);
    if (!stopped && n !== 1) { const room = x + r + 84 < sw; say(Math.round(d) + " cm", room ? x + r + 10 : x - r - 10, mid, "#10262c", "#fff", room ? "left" : "right"); }
    if (stopped) say(wide ? "Red light on" : "Red light", x + r + 12, mid, RED, "#260704", "left");
    // The sensors. A and B vote to brake; C gets it wrong
    const voting = calm.matches ? n >= 3 : at >= 3.3;
    for (let i = 0; i < 3; i++) {
      const y = mid + (i - 1) * gap, yes = voting && i < 2, cans = Math.min(8, gap * 0.23);
      slab(L - 18, y - gap * 0.44, 7, gap * 0.88, 2, "#2f76d2");
      for (const q of [-1, 1]) { const can = s.createLinearGradient(0, y + q * gap * 0.22 - cans, 0, y + q * gap * 0.22 + cans); can.addColorStop(0, "#8d97a2"); can.addColorStop(0.35, "#f4f7fa"); can.addColorStop(1, "#77818c"); slab(L - 11, y + q * gap * 0.22 - cans * 0.85, 12, cans * 1.7, 2, can); }
      if (yes) { s.globalAlpha = 0.3; s.fillStyle = MAIZE; s.beginPath(); s.arc(L - 33, y, 15, 0, 7); s.fill(); s.globalAlpha = 1; }
      s.fillStyle = yes ? MAIZE : voting ? "#5f7480" : "#7fd8ff"; s.beginPath(); s.arc(L - 33, y, Math.min(10.5, gap * 0.44), 0, 7); s.fill();
      s.fillStyle = voting && !yes ? "#fff" : "#0c2630"; s.font = `700 13px ${MONO}`; s.textAlign = "center"; s.textBaseline = "middle"; s.fillText("ABC"[i], L - 33, y + 1);
    }
    if (stopped) { s.strokeStyle = RED; s.lineWidth = 6; s.strokeRect(3, 3, sw - 6, sh - 6); }
  }

  function tick(now) {
    frame = 0;
    if (!seen || !w) return;
    const dt = Math.min(50, now - last || 16), t = calm.matches ? 1.9 : now / 1000; last = now;
    at = calm.matches ? want : at + (want - at) * (1 - Math.exp(-dt / 90)); // (a wheel's steps are smoothed out)
    light(t); track(t);
    names.forEach((b, n) => b.style.setProperty("--done", calm.matches ? +(n <= on) : clamp(at - n, 0, 1).toFixed(3)));
    if (!calm.matches && !document.hidden) frame = requestAnimationFrame(tick);
  }
  const wake = () => { if (!frame && seen) frame = requestAnimationFrame(tick); };

  addEventListener("scroll", () => { if (seen) { read(); wake(); } }, { passive: true });
  document.addEventListener("visibilitychange", wake);
  calm.addEventListener("change", wake);
  new ResizeObserver(measure).observe(pane);
  new ResizeObserver(() => { if (story.style.getPropertyValue("--full") !== document.documentElement.clientWidth + "px") measure(); }).observe(document.documentElement);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { read(); wake(); } }, { rootMargin: "120px" }).observe(story);
  document.fonts?.ready.then(wake);
  measure();
}
