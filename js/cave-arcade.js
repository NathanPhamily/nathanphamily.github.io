// The two machines in the cave's arcade (js/cave-fun.js), to play yourself as any of the six: Crystal Hop (jump
// what's coming) and Berry Catch (half a minute of it). Nothing's kept but the best score, till the page goes
const { sin, max, min, abs, floor, random, PI } = Math, W = 320, H = 200, best = [0, 0], INK = "#131a33";
const NAMES = ["Crystal Hop", "Berry Catch"], HOW = ["Space, or tap, to jump", "Left and right arrows, or slide your finger"], TINTS = ["#8fe0ff", "#ff9ab8", "#c99bff"], FRUIT = ["#ffd45e", "#ff6a5e", "#6fd07f", "#a97be8", "#5f9cf0"];
let last = 1;

export function arcade(i, C) {
  const el = document.createElement("section"); el.className = "cave__game"; el.setAttribute("aria-label", NAMES[i]); el.dataset.game = i;
  el.innerHTML = `<header><h3>${NAMES[i]}</h3><p><span data-score>0</span> <small>Best <b>${best[i]}</b></small></p><button type="button" class="cave__x" aria-label="Stop playing">✕</button></header>
    <button type="button" class="cave__screen" aria-label="${NAMES[i]}. ${HOW[i]}"><canvas width="${W * 2}" height="${H * 2}" aria-hidden="true"></canvas></button>
    <div class="cave__who-plays" role="group" aria-label="Play as">${C.list.map((m, n) => `<button type="button" data-as="${n}" aria-label="Play as ${m.name}" aria-pressed="${n === last}" title="${m.name}"></button>`).join("")}</div><p class="cave__how">${HOW[i]}</p>`;
  C.box.append(el); const q = (s) => el.querySelector(s), canvas = q("canvas"), g = canvas.getContext("2d"), screen = q(".cave__screen"), score = q("[data-score]"); g.scale(2, 2); g.imageSmoothingEnabled = false;
  C.list.forEach((m, n) => m.def.base && q(`[data-as="${n}"]`).append(C.face(m)));
  let raf = 0, then = 0, me = C.list[last], S, on = "ready", ended = 0; const keys = new Set();
  const fresh = () => { S = { t: 0, n: 0, x: i ? W / 2 : 62, y: 0, vy: 0, dir: -1, things: [], next: 40, left: 30, dizzy: 0, to: null, pops: [] }; score.textContent = 0; };
  const point = (n = 1) => { S.n += n; score.textContent = S.n; C.sfx("note", [523, 587, 659, 784, 880][S.n % 5]); C.cheer(false); };
  function over() { on = "over"; ended = performance.now(); const top = S.n > best[i]; if (top) { best[i] = S.n; q("small b").textContent = S.n; } C.sfx(top ? "caught" : "stopped"); if (top) C.cheer(true); C.over(S.n, top); }
  function press() { if (on === "play") { if (!i && S.y === 0) { S.vy = 6.3; C.sfx("pop"); } return; } if (on === "over" && performance.now() - ended < 500) return; fresh(); on = "play"; C.sfx("select"); if (!i) { S.vy = 6.3; } }
  const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, ball = (x, y, r, c) => { g.fillStyle = INK; g.beginPath(); g.arc(x, y, r + 1.6, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = "#ffffff"; g.fillRect(x - r * 0.5, y - r * 0.55, r * 0.45, r * 0.4); };
  const words = (s, y, size, c = "#fff") => { g.font = `800 ${size}px "JetBrains Mono", monospace`; g.textAlign = "center"; g.lineWidth = 4; g.lineJoin = "round"; g.strokeStyle = INK; g.strokeText(s, W / 2, y); g.fillStyle = c; g.fillText(s, W / 2, y); };
  const poly = (pts, c) => { g.beginPath(); pts.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fillStyle = c; g.strokeStyle = INK; g.lineWidth = 3; g.lineJoin = "round"; g.stroke(); g.fill(); };
  const FLOOR = 168;
  function step(k) {
    S.t += k; S.dizzy = max(0, S.dizzy - k); S.next -= k; for (const p of S.pops) p.n += k; S.pops = S.pops.filter((p) => p.n < 16);
    if (!i) {
      const v = min(5.4, 2.7 + S.n * 0.09); S.vy -= 0.36 * k; S.y = max(0, S.y + S.vy * k); if (S.y === 0) S.vy = max(0, S.vy);
      if (S.next <= 0) { S.things.push({ x: W + 14, h: 20 + random() * 14, two: S.n > 6 && random() < 0.35, c: floor(random() * 3) }); S.next = (74 + random() * 46) / (v / 2.7); }
      for (const o of S.things) { o.x -= v * k; if (!o.got && o.x < S.x - 24) { o.got = true; point(); } if (abs(o.x + (o.two ? 7 : 0) - S.x) < (o.two ? 24 : 17) && S.y < o.h - 5) return over(); } S.things = S.things.filter((o) => o.x > -40);
    } else {
      S.left -= k / 60; const go = (keys.has("ArrowRight") ? 1 : 0) - (keys.has("ArrowLeft") ? 1 : 0), was = S.x; if (!S.dizzy) { if (go) S.x += go * 3.7 * k; else if (S.to != null) S.x += max(-4.6 * k, min(4.6 * k, S.to - S.x)); } S.x = max(22, min(W - 22, S.x)); if (abs(S.x - was) > 0.2) { S.dir = S.x > was ? -1 : 1; S.walk = (S.walk || 0) + k; }
      if (S.next <= 0) { S.things.push({ x: 18 + random() * (W - 36), y: -10, v: 1.5 + random() * 0.9 + S.t * 0.0006, rock: random() < 0.2, c: FRUIT[floor(random() * 5)] }); S.next = max(17, 38 - S.t * 0.012); }
      for (const o of S.things) { o.y += o.v * k; if (!o.gone && o.y > FLOOR - 50 && o.y < FLOOR - 4 && abs(o.x - S.x) < 24) { o.gone = true; S.pops.push({ x: o.x, y: o.y, n: 0, c: o.rock ? "#c5d6e8" : o.c }); if (o.rock) { S.dizzy = 40; C.sfx("knock"); } else point(); } } S.things = S.things.filter((o) => !o.gone && o.y < FLOOR + 4); if (S.left <= 0) over();
    }
  }
  function draw() {
    const t = S.t, far = i ? 0 : t * 0.6; box(0, 0, W, H, i ? "#143a5e" : "#24164a"); box(0, 0, W, 70, i ? "#0e2b4a" : "#1a0f38");
    for (let n = 0; n < 5; n++) { const x = ((n * 83 - far) % 415 + 415) % 415 - 48; poly([[x - 40, FLOOR], [x - 8, FLOOR - 58 - (n % 3) * 16], [x + 14, FLOOR - 40], [x + 46, FLOOR]], i ? "#1d5079" : "#3a2468"); } for (let n = 0; n < 12; n++) box((n * 71) % W, (n * 37) % 90 + 6, 2, 2, "#ffffff66");
    box(0, FLOOR, W, H - FLOOR, i ? "#c89a5c" : "#2c4674"); box(0, FLOOR, W, 6, i ? "#f0d59a" : "#8ad69a"); for (let n = 0; n < 9; n++) box(((n * 41 - (i ? 0 : t * 2.7)) % 369 + 369) % 369 - 20, FLOOR + 13 + (n % 3) * 6, 14, 3, i ? "#b0824a" : "#3b5a8c");
    for (const o of S.things) if (i) { if (o.rock) poly([[o.x - 9, o.y + 6], [o.x - 6, o.y - 7], [o.x + 5, o.y - 8], [o.x + 10, o.y + 5]], "#8fa3c4"); else { ball(o.x, o.y, 7, o.c); box(o.x - 1, o.y - 11, 3, 5, "#57b07c"); } } else for (const d of o.two ? [0, 15] : [0]) { const h = d ? o.h * 0.75 : o.h, x = o.x + d; poly([[x - 7, FLOOR + 2], [x - 8, FLOOR - h * 0.6], [x, FLOOR - h], [x + 7, FLOOR - h * 0.55], [x + 7, FLOOR + 2]], TINTS[o.c]); box(x - 4, FLOOR - h * 0.6, 3, h * 0.5, "#ffffff99"); }
    const d = me.def, art = d.coat || (d.shiny && d.shinyBase) || d.base, h = 50, w = d.w * h / d.h, hop = on !== "play" ? abs(sin(performance.now() / 300)) * 3 : i ? abs(sin((S.walk || 0) * 0.3)) * 4 : S.y === 0 ? abs(sin(t * 0.3)) * 3 : 0;
    g.fillStyle = "#0008"; g.beginPath(); g.ellipse(S.x, FLOOR + 3, 18 - S.y * 0.08, 4, 0, 0, 7); g.fill(); g.save(); g.translate(S.x, FLOOR + 4 - S.y - hop); g.scale(S.dir, 1); if (S.dizzy) g.rotate(0.25 * sin(S.dizzy * 0.6)); if (on === "over" && !i) g.rotate(-0.5); if (art) g.drawImage(art, 0, 0, d.w, d.h, -w / 2, -h, w, h); g.restore();
    for (const p of S.pops) for (let n = 0; n < 6; n++) { const a = n / 6 * PI * 2, r = 6 + p.n * 1.4; box(p.x + Math.cos(a) * r - 1.5, p.y + sin(a) * r - 1.5, 3, 3, p.c); }
    if (i && on === "play") { box(10, 10, 100, 7, INK); box(11, 11, 98 * max(0, S.left) / 30, 5, S.left < 6 ? "#ff8a7a" : "#ffd45e"); }
    if (on !== "play") { words(on === "ready" ? NAMES[i] : i ? "Time's up!" : "Bonk!", 62, 25, "#ffd45e"); words(on === "ready" ? "Press to start" : `You got ${S.n}. Press to go again`, 88, 13); }
  }
  function frame(now) { raf = requestAnimationFrame(frame); const k = min(3, (now - (then || now)) / 16.67); then = now; if (on === "play") step(k); draw(); }
  const at = (e) => { const r = canvas.getBoundingClientRect(); return (e.clientX - r.left) / r.width * W; };
  screen.addEventListener("pointerdown", (e) => { if (on === "play" && i) { S.to = at(e); screen.setPointerCapture(e.pointerId); } else { press(); if (i) S.to = at(e); } }); screen.addEventListener("pointermove", (e) => { if (i) S.to = at(e); });
  el.addEventListener("keydown", (e) => { if (e.key === "Escape") return; if (e.key.startsWith("Arrow")) { keys.add(e.key); S.to = null; e.preventDefault(); if (!i && e.key === "ArrowUp") press(); } else if ((e.key === " " || e.key === "Enter") && e.target === screen) { e.preventDefault(); if (!e.repeat) press(); } });
  el.addEventListener("keyup", (e) => { keys.delete(e.key); if (e.key === " " && e.target === screen) e.preventDefault(); });
  q(".cave__who-plays").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; last = +b.dataset.as; me = C.list[last]; for (const o of b.parentElement.children) o.setAttribute("aria-pressed", o === b); C.sfx("select"); screen.focus({ preventScroll: true }); });
  function quit() { cancelAnimationFrame(raf); el.remove(); C.sfx("back"); C.done(); }
  q(".cave__x").onclick = quit; fresh(); raf = requestAnimationFrame(frame); screen.focus({ preventScroll: true });
  return { i, quit, state: () => ({ on, n: S.n, x: S.x, things: S.things.length }), press };
}
