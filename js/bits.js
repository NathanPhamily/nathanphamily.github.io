// The small scenes: what a press sets off when it doesn't go to a page of its own. Painted on the same
// stage as the big ones (js/scene.js), so they're drawn the same way, but round the button that was
// pressed and gone in half a second. js/press.js says which button gets which
import { sfx } from "./sound.js";

const S = window.scenes, TAU = 6.2832, INK = "#17324a", CREAM = "#fff6da";
if (S) {
  const { cl, part, mix, soft, out, into, rnd, box, poly, fade, disc, tunnel, CARDS } = S.kit, hump = (t) => Math.sin(cl(t) * Math.PI);
  // (small things, so in finer characters)
  const alone = { cut: 1, page: null, cell: 5, bold: 0.9 };
  const larger = (sc) => ({ ...sc, paint(g, w, h, T, run, day, at) { sc.paint(g, w, h, T, run, day, { ...at, k: at.k * (innerWidth < 760 ? 1.1 : 1.3) }); } });
  const line = (g, pts, w, ink) => { g.lineCap = g.lineJoin = "round"; g.lineWidth = w; g.strokeStyle = ink; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  // (as much of a path as has been drawn by `t`)
  const some = (pts, t) => { const n = (pts.length - 1) * cl(t), i = Math.floor(n), f = n - i, r = pts.slice(0, i + 1); if (f > 0 && pts[i + 1]) r.push([mix(pts[i][0], pts[i + 1][0], f), mix(pts[i][1], pts[i + 1][1], f)]); return r; };

  /* ---------- Paper ---------- */
  // A sheet, its middle at 0,0, bending as it moves: drawn in rows, each a little across from the last
  const sheets = {};
  document.addEventListener("townchange", () => { for (const k in sheets) delete sheets[k]; });
  function sheet(kind) {
    if (sheets[kind]) return sheets[kind];
    const c = document.createElement("canvas"), g = window.dye(c.getContext("2d")), w = kind === "vcard" ? 120 : 96, h = kind === "vcard" ? 74 : 124; c.width = w * 3; c.height = h * 3; g.scale(3, 3);
    g.fillStyle = INK; g.fillRect(0, 0, w, h); g.fillStyle = fade(g, 0, 0, w, h, ["#fffdf4", "#fff3d2", "#f1dda8"]); g.fillRect(3, 3, w - 6, h - 6);
    if (kind === "vcard") { g.fillStyle = "#2f7fb6"; g.fillRect(3, 3, w - 6, 12); g.fillStyle = "#8fd0e6"; g.fillRect(12, 24, 28, 34); g.fillStyle = INK; disc(g, 26, 37, 7); g.fill(); g.beginPath(); g.ellipse(26, 58, 12, 11, 0, Math.PI, TAU); g.fill(); for (const [y, l] of [[26, 52], [37, 60], [48, 42]]) g.fillRect(48, y, l, 5); }
    else if (kind === "plan") { g.fillStyle = "#123f66"; g.fillRect(3, 3, w - 6, h - 6); g.fillStyle = "#bfe9f2"; g.fillRect(34, 40, 28, 34); g.fillStyle = "#123f66"; g.fillRect(37, 43, 22, 28); for (let i = 0; i < 4; i++) for (const s of [0, 1]) { line(g, s ? [[62, 45 + i * 8], [74, 45 + i * 8], [74, 22 + i * 26], [86, 22 + i * 26]] : [[34, 45 + i * 8], [22, 45 + i * 8], [22, 22 + i * 26], [10, 22 + i * 26]], 2.4, i % 2 ? "#ffd977" : "#8ff0dc"); g.fillStyle = "#fff"; disc(g, s ? 86 : 10, 22 + i * 26, 3.4); g.fill(); } }
    else { g.fillStyle = INK; g.fillRect(12, 13, 46, 8); g.fillStyle = "#2f7fb6"; g.fillRect(12, 25, 72, 3); [34, 44, 54, 70, 80, 90, 104].forEach((y, i) => { g.fillStyle = [0, 3, 6].includes(i) ? "#d8483c" : "#5d7283"; g.fillRect([0, 3, 6].includes(i) ? 12 : 18, y, [30, 62, 52, 38, 64, 48, 26][i], 5); }); }
    return (sheets[kind] = c);
  }
  function paper(g, kind, x, y, w, turn, bend, show = 1) {
    const c = sheet(kind), h = (w * c.height) / c.width, n = 22;
    g.save(); g.translate(x, y); g.rotate(turn);
    for (let i = 0; i < n * show; i++) { const v = i / n, dx = Math.sin(v * 3 + bend.t) * bend.by * w * v; g.drawImage(c, 0, v * c.height, c.width, c.height / n, -w / 2 + dx, -h / 2 + v * h, w, h / n + 0.5); }
    g.restore();
  }
  // Up out of the button, held up to look at, and away through the top corner
  const flown = (kind) => ({ ...alone, ms: 760, warm: () => sheet(kind),
    paint(g, w, h, T, run, day, at) {
      const k = at.k, up = out(part(T, 0, 0.36)), go = into(part(T, 0.52, 1)), size = mix(at.w * 1.2, Math.min(150 * k, w * 0.4), up) * (1 + go * 0.5), hold = Math.max(h * 0.3, Math.min(h * 0.7, at.y)), sx = Math.max(size * 0.6, Math.min(w - size * 0.7, at.x + 40 * k * up)), x = mix(sx, w * 1.15, go), y = mix(mix(at.y, hold, up), -h * 0.35, go);
      if (go > 0) for (let i = 0; i < 5; i++) { const o = (i - 2) * size * 0.2; line(g, [[x - w * 0.12 * hump(go) - o * 0.4, y + h * 0.14 * hump(go) + o], [x - w * 0.2 * hump(go) - o * 0.4, y + h * 0.24 * hump(go) + o]], 1.6, day ? "#5fa3c4" : "#a9e4f2"); }
      paper(g, kind, x, y, size, mix(-0.12, 0.06, up) + go * 0.55, { t: run * 9, by: 0.1 * (1 - up) + 0.16 * go + 0.02 }, part(T, 0, 0.26));
    } });
  // Down into a tray that comes up for it
  const kept = (kind) => ({ ...alone, ms: 820, warm: () => sheet(kind),
    paint(g, w, h, T, run, day, at) {
      const k = at.k, W = 104 * k, below = at.y + at.h + 150 * k < h, x = Math.max(W * 0.75, Math.min(w - W * 0.75, at.x)), ty = below ? at.y + at.h + 104 * k : at.y - at.h - 40 * k, gone = part(T, 0.84, 1), on = out(part(T, 0, 0.22)) * (1 - gone), drop = part(T, 0.14, 0.56), y = mix(at.y - (below ? 0 : 150 * k), ty + 12 * k, into(drop)), knock = hump(part(T, 0.56, 0.74)) * 6 * k;
      g.globalAlpha = on; g.translate(0, (1 - on) * 14 * k + knock);
      const tray = (front) => { const d = 22 * k; if (!front) { g.fillStyle = INK; box(g, x - W / 2 - 3 * k, ty - d * 0.2, W + 6 * k, d * 1.7, 4 * k); g.fill(); g.fillStyle = "#0b1d2d"; g.fillRect(x - W / 2, ty, W, d); return; } poly(g, [[x - W / 2 - 3 * k, ty + d * 0.5], [x - W * 0.24, ty + d * 0.5], [x - W * 0.18, ty + d], [x + W * 0.18, ty + d], [x + W * 0.24, ty + d * 0.5], [x + W / 2 + 3 * k, ty + d * 0.5], [x + W / 2 + 3 * k, ty + d * 2.4], [x - W / 2 - 3 * k, ty + d * 2.4]]); g.fillStyle = fade(g, 0, ty, 0, ty + d * 2.4, ["#5fb4ea", "#2f7fb6", "#1c5480"]); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.4 * k; g.stroke(); };
      tray(false); g.globalAlpha = 1 - gone; g.save(); g.beginPath(); g.rect(0, 0, w, ty + 24 * k); g.clip(); paper(g, kind, x, y - 36 * k, 66 * k, 0, { t: run * 8, by: 0.06 * (1 - drop) }, part(T, 0, 0.14)); g.restore(); g.globalAlpha = on; tray(true);
      const ok = part(T, 0.6, 0.76); if (ok) line(g, some([[x - 11 * k, ty + 39 * k], [x - 3 * k, ty + 46 * k], [x + 13 * k, ty + 31 * k]], ok), 4.6 * k, "#fff6cf");
      g.globalAlpha = 1;
    } });
  // One lifts off another, and a bar of light goes over them
  const copy = { ...alone, ms: 640, warm: () => sheet("sheet"),
    paint(g, w, h, T, run, day, at) {
      const k = at.k, e = out(part(T, 0.18, 0.66)), gone = part(T, 0.8, 1), W = 62 * k, x = Math.min(w - W * 1.5, at.x - 14 * k), y = Math.max(W * 0.8, at.y - at.h - 58 * k);
      g.globalAlpha = part(T, 0, 0.1) * (1 - gone); paper(g, "sheet", x, y, W, 0, { t: 0, by: 0 }); paper(g, "sheet", x + e * 30 * k, y - e * 12 * k, W, e * 0.1, { t: run * 9, by: 0.05 * hump(e) });
      const v = part(T, 0.02, 0.36); if (v > 0 && v < 1) { const bx = x + (v - 0.5) * W * 1.4; g.fillStyle = "rgb(180 255 236 / 0.55)"; g.fillRect(bx - 12 * k, y - W * 0.72, 18 * k, W * 1.44); g.fillStyle = "#fff"; g.fillRect(bx + 4 * k, y - W * 0.76, 3 * k, W * 1.52); }
      g.globalAlpha = 1;
    } };
  // An envelope shuts on it and goes
  const post = { ...alone, ms: 760, warm: () => { S.kit.letter.front(); S.kit.letter.back(); },
    paint(g, w, h, T, run, day, at) {
      const k = at.k, up = out(part(T, 0, 0.24)), shut = part(T, 0.2, 0.42), go = into(part(T, 0.46, 1)), W = 112 * k * up * (1 + go * 0.4), H = W / 1.5, x0 = Math.max(W * 0.6, Math.min(w - W * 0.6, at.x)), y0 = Math.max(H, at.y - at.h - H * 0.62), x = x0 + go * (w * 1.25 - x0) - hump(part(T, 0.42, 0.56)) * 16 * k, y = y0 - go * (y0 + h * 0.1) + Math.sin(go * 9) * 8 * k;
      if (go > 0.02) for (let i = 0; i < 4; i++) line(g, [[x - W * 0.62, y + (i - 1.5) * H * 0.3 + go * 20 * k], [x - W * (0.75 + 0.7 * go), y + (i - 1.5) * H * 0.34 + go * 60 * k]], 3 * k, i % 2 ? "#d8483c" : "#4f9fd0");
      if (W < 2) return; g.save(); g.translate(x, y); g.rotate(-go * 0.3); g.translate(-W / 2, -H / 2);
      const { flapless, flap, seal, back } = S.kit.letter;
      if (shut < 1) { g.fillStyle = "#28557c"; g.fillRect(0, 0, W, H); const way = Math.cos((1 - shut) * Math.PI); if (way < 0) flap(g, W, H, way); g.save(); g.beginPath(); g.rect(0, -H, W, H * 2); g.clip(); g.translate(0, soft(part(T, 0.14, 0.32)) * H * 0.7 - H * 0.62); g.fillStyle = "#fffdf4"; g.fillRect(W * 0.08, 0, W * 0.84, H); g.fillStyle = "#5d7283"; for (let i = 0; i < 3; i++) g.fillRect(W * 0.18, H * (0.16 + i * 0.16), W * [0.5, 0.62, 0.4][i], H * 0.055); g.restore(); flapless(g, W, H); if (way >= 0) flap(g, W, H, way); }
      else g.drawImage(back(), 0, 0, W, H);
      const s = part(T, 0.4, 0.46); if (s) seal(g, W / 2, H * 0.56, W * 0.09 * (2.2 - 1.2 * s));
      g.strokeStyle = INK; g.lineWidth = 1.8 * k; g.strokeRect(0, 0, W, H); g.restore();
    } };
  // A stamp comes down on it
  const stamp = { ...alone, ms: 460,
    paint(g, w, h, T, run, day, at) {
      const k = at.k, hit = 0.42, down = into(part(T, 0, hit)), up = out(part(T, 0.52, 1)), y = at.y - 74 * k + (down - up * 0.7) * 60 * k, x = at.x, a = part(T, 0, 0.14) * (1 - part(T, 0.7, 1)), W = Math.max(30 * k, Math.min(at.w * 0.8, 46 * k));
      if (T > hit) { const v = part(T, hit, 1); g.globalAlpha = 1 - v; g.strokeStyle = "#d8483c"; g.lineWidth = 3.4 * k; for (const r of [1, 1.35]) { g.beginPath(); g.ellipse(x, at.y, (at.w + 6 * k) * (1 + v * 0.25) * r, (at.h + 5 * k) * (1 + v * 0.7) * r, 0, 0, TAU); g.stroke(); } }
      g.globalAlpha = a; g.save(); g.translate(x, y);
      g.fillStyle = INK; box(g, -W - 2 * k, -4 * k, W * 2 + 4 * k, 20 * k, 3 * k); g.fill(); g.fillStyle = fade(g, 0, -2 * k, 0, 14 * k, ["#c98a52", "#8f5a34"]); box(g, -W, -2 * k, W * 2, 12 * k, 2 * k); g.fill(); g.fillStyle = "#d8483c"; g.fillRect(-W + 2 * k, 10 * k, W * 2 - 4 * k, 4 * k);
      g.fillStyle = INK; box(g, -9 * k, -34 * k, 18 * k, 34 * k, 6 * k); g.fill(); g.fillStyle = "#b0713f"; box(g, -6.6 * k, -32 * k, 13 * k, 32 * k, 5 * k); g.fill(); g.fillStyle = "#e6b07c"; g.fillRect(-4 * k, -28 * k, 3 * k, 22 * k); g.fillStyle = INK; disc(g, 0, -36 * k, 13 * k); g.fill(); g.fillStyle = "#c98a52"; disc(g, 0, -37 * k, 10.6 * k); g.fill(); g.fillStyle = "#f2cfa6"; disc(g, -4 * k, -41 * k, 3 * k); g.fill();
      g.restore(); g.globalAlpha = 1;
    } };

  /* ---------- Other places ---------- */
  // GitHub: a history grows up out of the button, branches, and comes back together
  const branch = { ...alone, ms: 780,
    paint(g, w, h, T, run, day, at) {
      const k = at.k, right = at.x < w * 0.7 ? 1 : -1, up = at.y > h * 0.45 ? -1 : 1, U = 34 * k, grow = part(T, 0, 0.72), a = 1 - part(T, 0.86, 1), x = at.x, y0 = at.y + up * (at.h + 4 * k), X = (n) => x + right * n * U * 1.25, Y = (n) => y0 + up * n * U;
      const runs = [["#f9d26d", [[X(0), Y(0)], [X(0), Y(6.4)]], 0, 1, [1, 2, 3.4, 5, 6.2]], ["#6fd08a", [[X(0), Y(1)], [X(1), Y(1.8)], [X(1), Y(4)], [X(0), Y(5)]], 0.16, 0.8, [2.2, 3.2]], ["#6fb8f0", [[X(1), Y(2.2)], [X(2), Y(3)], [X(2), Y(5.2)]], 0.36, 0.94, [3.4, 4.3, 5.2]]];
      g.globalAlpha = a; for (const [, p, s, e] of runs) line(g, some(p, part(grow, s, e)), 11 * k, INK); for (const [ink, p, s, e] of runs) line(g, some(p, part(grow, s, e)), 6 * k, ink);
      runs.forEach(([ink, , s, e, dots], i) => dots.forEach((n) => { const p = cl((grow - mix(s, e, i === 0 ? n / 6.4 : (n - 1) / 4.4)) * 7); if (!p) return; const r = (8 + hump(p) * 6) * k * Math.min(1, p * 2); g.fillStyle = INK; disc(g, X(i), Y(n), r * 1.35); g.fill(); g.fillStyle = ink; disc(g, X(i), Y(n), r); g.fill(); g.fillStyle = CREAM; disc(g, X(i), Y(n), r * 0.45); g.fill(); }));
      g.globalAlpha = 1;
    } };
  // LinkedIn: two people's cards, and a link that closes between them
  const linked = { ...alone, ms: 760,
    paint(g, w, h, T, run, day, at) {
      const k = at.k, come = out(part(T, 0, 0.4)), a = part(T, 0, 0.12) * (1 - part(T, 0.86, 1)), W = 58 * k, H = 72 * k, gap = 62 * k, x = Math.max(gap + W, Math.min(w - gap - W, at.x)), up = at.y > h * 0.4, y = up ? at.y - at.h - 58 * k : at.y + at.h + 58 * k, jolt = hump(part(T, 0.42, 0.62)) * 5 * k;
      g.globalAlpha = a;
      for (const s of [-1, 1]) { const cx = x + s * (gap + (1 - come) * 150 * k - jolt); g.save(); g.translate(cx, y); g.rotate(s * (1 - come) * 0.5); g.fillStyle = INK; box(g, -W / 2 - 3 * k, -H / 2 - 3 * k, W + 6 * k, H + 6 * k, 5 * k); g.fill(); g.fillStyle = fade(g, 0, -H / 2, 0, H / 2, ["#ffffff", "#dcebf2"]); box(g, -W / 2, -H / 2, W, H, 4 * k); g.fill(); g.fillStyle = s < 0 ? "#2f7fb6" : "#e08a3c"; g.fillRect(-W / 2, -H / 2, W, H * 0.24); g.fillStyle = s < 0 ? "#8fd0e6" : "#ffd9a0"; disc(g, 0, -H * 0.1, 11 * k); g.fill(); g.strokeStyle = INK; g.lineWidth = 2 * k; g.stroke(); g.fillStyle = "#5d7283"; g.fillRect(-W * 0.32, H * 0.16, W * 0.64, 5 * k); g.fillRect(-W * 0.22, H * 0.3, W * 0.44, 4 * k); g.restore(); }
      const lk = out(part(T, 0.26, 0.5)), wide = 20 * k; for (const s of [-1, 1]) { const cx = x + s * mix(gap * 0.6, wide * 0.62, lk) - s * 0; g.lineWidth = 11 * k; g.strokeStyle = INK; box(g, cx - wide, y - 10 * k, wide * 2, 20 * k, 10 * k); g.stroke(); g.lineWidth = 6 * k; g.strokeStyle = s < 0 ? "#f9d26d" : "#ffe9a6"; box(g, cx - wide, y - 10 * k, wide * 2, 20 * k, 10 * k); g.stroke(); }
      const f = part(T, 0.44, 0.72); if (f > 0 && f < 1) for (let i = 0; i < 8; i++) { const q = (i / 8) * TAU + 0.4, r = (30 + f * 34) * k; line(g, [[x + Math.cos(q) * r, y + Math.sin(q) * r], [x + Math.cos(q) * (r + 14 * k * (1 - f)), y + Math.sin(q) * (r + 14 * k * (1 - f))]], 3.4 * k, "#f9d26d"); }
      g.globalAlpha = 1;
    } };

  /* ---------- The pond's own answers ---------- */
  // The light changes: one light goes down on the right as the other comes up on the left, all on one big wheel
  const sun = (g, x, y, r, t) => { for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + t, d = r * (i % 2 ? 1.42 : 1.62); poly(g, [[x + Math.cos(a - 0.13) * r * 1.12, y + Math.sin(a - 0.13) * r * 1.12], [x + Math.cos(a) * d, y + Math.sin(a) * d], [x + Math.cos(a + 0.13) * r * 1.12, y + Math.sin(a + 0.13) * r * 1.12]]); g.fillStyle = "#ffd35c"; g.fill(); } g.fillStyle = "#b8641c"; disc(g, x, y, r * 1.04); g.fill(); g.fillStyle = fade(g, x - r, y - r, x + r, y + r, ["#fff6bf", "#ffd75c", "#f79a35"]); disc(g, x, y, r); g.fill(); };
  const moon = (g, x, y, r) => { g.fillStyle = "#5b6f94"; disc(g, x, y, r * 1.05); g.fill(); g.fillStyle = fade(g, x - r, y - r, x + r, y + r, ["#ffffff", "#e6e9f2", "#a9b5cf"]); disc(g, x, y, r); g.fill(); g.fillStyle = "#b9c3da"; for (const [a, b, c] of [[-0.35, -0.2, 0.2], [0.3, 0.25, 0.26], [0.1, -0.5, 0.13], [-0.25, 0.45, 0.15]]) { disc(g, x + a * r, y + b * r, c * r); g.fill(); } };
  const sky = { cut: 0.5, page: null, ms: 1150,
    paint(g, w, h, T, run, day, at) {
      const to = at?.to || "sun", from = at?.was || "moon", veil = hump(T) ** 0.7, turn = soft(part(T, 0.02, 0.98)) * Math.PI, R = Math.min(w * 0.46, h * 0.86), cy = h * 1.02, r = Math.min(w, h) * 0.1, dusk = to === "moon";
      g.globalAlpha = 0.95 * veil; g.fillStyle = fade(g, 0, 0, 0, h, T < 0.5 === dusk ? ["#3d7fb4", "#f0a868", "#f9d38a"] : ["#101f48", "#8b4a7c", "#f08a5c"]); const e = T < 0.5 ? h * (1 - out(part(T, 0, 0.42)) * 1.1) : 0; g.fillRect(0, e, w, h); g.globalAlpha = 1;
      if (T < 0.5) { g.fillStyle = `rgb(255 214 140 / ${0.6 * veil})`; g.fillRect(0, e - 2, w, 3); }
      // stars, on the night side of it
      const dark = dusk ? part(T, 0.35, 0.6) * (1 - part(T, 0.8, 1)) : (1 - part(T, 0.3, 0.6)) * part(T, 0.08, 0.2); for (let i = 0; i < 46 && dark > 0; i++) { const s = 0.5 + 0.5 * Math.sin(run * 12 + i * 2); g.globalAlpha = dark * s; g.fillStyle = "#f2f6ff"; const q = 0.8 + rnd(i, 3); g.fillRect(rnd(i) * w, rnd(i, 1) * h * 0.6, q, q); } g.globalAlpha = 1;
      const spot = (a) => [w / 2 - Math.cos(a) * R * (w > h ? 1.05 : 1), cy - Math.sin(a) * R];
      for (const [kind, a] of [[from, Math.PI * 0.5 + turn * 0.62], [to, -Math.PI * 0.12 + turn * 0.62]]) { const [x, y] = spot(a), gl = g.createRadialGradient(x, y, r * 0.6, x, y, r * 3.4); gl.addColorStop(0, kind === "sun" ? "rgb(255 226 140 / 0.6)" : "rgb(200 216 255 / 0.45)"); gl.addColorStop(1, "rgb(255 226 140 / 0)"); g.globalAlpha = kind === to ? 1 - part(T, 0.84, 1) : part(T, 0, 0.12); g.fillStyle = gl; g.fillRect(x - r * 3.4, y - r * 3.4, r * 6.8, r * 6.8); kind === "sun" ? sun(g, x, y, r, run * 1.5) : moon(g, x, y, r); g.globalAlpha = 1; }
      // hills at the foot of it
      const low = h * (1.02 - 0.14 * veil); for (let j = 0; j < 2; j++) { g.fillStyle = ["#2a3d5e", "#14243c"][j]; g.beginPath(); g.moveTo(0, h + 2); for (let x = 0; x <= w + 6; x += 6) g.lineTo(x, low + h * 0.05 * j + h * 0.035 * (Math.sin(x * 0.02 + j * 2.2) + 0.6 * Math.sin(x * 0.047 + j))); g.lineTo(w + 6, h + 2); g.fill(); }
    } };
  // Sound: rings going out over the water from the speaker, or coming back in to it
  const rings = (inward) => ({ ...alone, ms: inward ? 620 : 900,
    paint(g, w, h, T, run, day, at) {
      const far = Math.max(w * 0.75, h), ink = day ? ["#1f7fa8", "#0f4f78", "#ffffff"] : ["#8fe6f2", "#2f86b0", "#ffffff"];
      for (let i = 0; i < 5; i++) { const t = part(T, i * 0.1, 0.6 + i * 0.1); if (t <= 0 || t >= 1) continue; const e = inward ? 1 - soft(t) : out(t), r = at.w + e * far * (inward ? 0.4 : 1), fa = Math.min(1, (inward ? soft(t) * 1.4 : (1 - t) * 1.6)), lw = (inward ? 7 : 9) * at.k * (1 + e * 1.2);
        g.globalAlpha = fa * hump(Math.min(0.5, t * 3)); for (const [d, c, m] of [[lw * 0.7, ink[1], 1], [0, ink[0], 1], [-lw * 0.4, ink[2], 0.35]]) { g.lineWidth = lw * m; g.strokeStyle = c; g.beginPath(); g.ellipse(at.x, at.y + d, r, r * 0.52, 0, 0, TAU); g.stroke(); } }
      g.globalAlpha = 1;
    } });
  // Held still, or let go
  const still = (go) => ({ ...alone, ms: 520,
    paint(g, w, h, T, run, day, at) {
      const p = at.from || at, k = at.k, e = out(part(T, 0, 0.34)), a = 1 - part(T, 0.55, 1), R = 44 * k * mix(0.4, 1, e) * (1 + part(T, 0.55, 1) * 0.35), x = mix(p.x, at.x, e), y = mix(p.y, at.y, e);
      g.globalAlpha = a; g.fillStyle = "#06192a"; disc(g, x, y + 3 * k, R * 1.12); g.fill(); g.fillStyle = fade(g, 0, y - R, 0, y + R, ["#3f8fb8", "#14405a"]); disc(g, x, y, R); g.fill(); g.strokeStyle = CREAM; g.lineWidth = 3 * k; disc(g, x, y, R * 0.93); g.stroke(); g.fillStyle = CREAM;
      if (go) { poly(g, [[x - R * 0.28, y - R * 0.45], [x + R * 0.5, y], [x - R * 0.28, y + R * 0.45]]); g.fill(); } else for (const s of [-1, 1]) g.fillRect(x + s * R * 0.24 - R * 0.13, y - R * 0.44, R * 0.26, R * 0.88);
      g.globalAlpha = 1;
    } });

  /* ---------- Windows ---------- */
  // The terminal: a dot, a line, a screen
  const term = { ms: 520, cut: 0.72, cell: 5, page: null, fade: (T) => 1 - part(T, 0.76, 1),
    paint(g, w, h, T, run, day, at) {
      const f = at.from || at, go = out(part(T, 0, 0.3)), wide = out(part(T, 0.12, 0.42)), tall = out(part(T, 0.36, 0.7)), x = mix(f.x, at.x, go), y = mix(f.y, at.y, go), W = mix(5 * at.k, at.w, wide), H = mix(3 * at.k, at.h, tall);
      g.fillStyle = "#04121f"; box(g, x - W - 2 * at.k, y - H - 2 * at.k, W * 2 + 4 * at.k, H * 2 + 4 * at.k, 5 * at.k); g.fill(); g.fillStyle = tall < 1 ? fade(g, 0, y - H, 0, y + H, ["#0d3a3a", "#c9ffe9", "#0d3a3a"]) : "#0a2430"; g.fillRect(x - W, y - H, W * 2, H * 2);
      if (tall > 0.1) { g.fillStyle = `rgb(8 30 40 / ${tall})`; g.fillRect(x - W, y - H, W * 2, H * 2); g.fillStyle = "#7ff0b8"; const n = Math.floor(H / (9 * at.k)); for (let i = 0; i < n; i++) { const l = W * (0.3 + rnd(i) * 1.1) * part(T, 0.4 + i * 0.012, 0.56 + i * 0.012); g.globalAlpha = 0.85; g.fillRect(x - W * 0.9, y - H * 0.86 + i * 18 * at.k, l, 5 * at.k); } g.globalAlpha = 1; const s = ((run * 3) % 1) * H * 2; g.fillStyle = "rgb(190 255 230 / 0.25)"; g.fillRect(x - W, y - H + s, W * 2, 8 * at.k); }
    } };
  // Another project on the Pokédex's screen: its card comes up out of the tunnel and fills it
  const slot = { ms: 620, cut: 0.56, cell: 5, page: null, fade: (T) => 1 - part(T, 0.72, 1),
    paint(g, w, h, T, run, day, at) {
      const y0 = Math.max(0, at.y - at.h), y1 = Math.min(h, at.y + at.h), hh = (y1 - y0) / 2, cy = (y0 + y1) / 2, e = part(T, 0, 0.24); if (hh <= 0) return;
      g.save(); box(g, at.x - at.w, cy - hh * out(e), at.w * 2, hh * 2 * out(e)); g.clip();
      tunnel(g, at.x, cy, at.w, hh, 40 + run * 14, 1, 0);
      const z = part(T, 0.14, 0.62), k = Math.min(at.w / 40, hh / 34) * mix(0.05, 1.25, into(z) * 0.6 + z * 0.4), [, , [back, trim], pic] = CARDS[at.which || 0];
      if (z > 0) { g.save(); g.translate(at.x, cy); g.rotate((1 - z) * -0.2); g.scale(k, k); g.fillStyle = "#04101c"; box(g, -38, -31, 82, 68, 4); g.fill(); g.fillStyle = trim; box(g, -40, -34, 80, 68, 4); g.fill(); g.fillStyle = back; box(g, -37, -31, 74, 62, 2); g.fill(); pic(g); g.restore(); }
      g.restore();
    } };
  // The letter out of its box: a folded sheet, up and over to you, and it falls open
  const PAGE = { w: 300, h: 260 };
  function page() {
    if (sheets.page) return sheets.page;
    const c = document.createElement("canvas"), g = window.dye(c.getContext("2d")), { w, h } = PAGE; c.width = w * 2; c.height = h * 2; g.scale(2, 2);
    g.fillStyle = "#fff4d8"; g.fillRect(0, 0, w, h); for (let i = -1; i < 20; i++) { g.fillStyle = i % 2 ? "#c8453b" : "#2b5f97"; poly(g, [[i * 17, 0], [i * 17 + 9, 0], [i * 17 + 7, 5], [i * 17 - 2, 5]]); g.fill(); }
    g.fillStyle = "#17324a"; g.fillRect(18, 20, 92, 9); g.fillStyle = "#8a9aa3"; g.fillRect(18, 36, 70, 4); g.fillRect(18, 44, 58, 4);
    g.strokeStyle = "#2b5f97"; g.lineWidth = 2; disc(g, 222, 38, 17); g.stroke(); disc(g, 222, 38, 11); g.stroke(); g.fillStyle = "#ffe9b0"; g.fillRect(246, 15, 38, 43); g.fillStyle = "#254872"; g.fillRect(249, 18, 32, 37); g.fillStyle = "#ffcf67"; disc(g, 271, 28, 5); g.fill(); g.fillStyle = "#87c1cc"; g.fillRect(249, 42, 32, 6);
    g.fillStyle = "#f0dfb4"; for (const [x, l] of [[18, 38], [60, 56], [120, 84], [208, 62]]) g.fillRect(x, 60, l, 20);
    g.fillStyle = "#a08c50"; g.fillRect(18, 116, 124, 2.4); g.fillRect(158, 116, 124, 2.4); for (let i = 0; i < 4; i++) g.fillRect(18, 148 + i * 18, 264, 2); g.fillStyle = "#14405a"; g.fillRect(18, 220, 92, 24);
    return (sheets.page = c);
  }
  const letter = { ms: 860, cut: 0.82, cell: 5, page: null, warm: page, fade: (T) => 1 - part(T, 0.86, 1),
    paint(g, w, h, T, run, day, at) {
      const f = at.from || at, im = page(), t = part(T, 0, 0.5), e = soft(t), fold = 1 / 3, W = mix(f.w * 1.1, at.w, e) * 2, H = W * (at.h / at.w), x = mix(f.x, at.x, e), y = mix(f.y, at.y, e) - hump(t) * h * 0.1, dim = 0.7 * soft(part(T, 0.1, 0.6));
      if (T < 0.82) { g.fillStyle = `rgb(4 18 31 / ${dim})`; g.fillRect(0, 0, w, h); }
      g.save(); g.translate(x, y); g.rotate((1 - e) * -0.34 + hump(t) * 0.1);
      const flat = 1 - part(T, 0.7, 0.8), row = (i, top, tall, shade) => { g.drawImage(im, 0, (i * im.height) / 3, im.width, im.height / 3, -W / 2, top, W, tall); if (shade) { g.fillStyle = `rgb(90 62 20 / ${shade})`; g.fillRect(-W / 2, top, W, tall); } };
      const third = H * fold, up = Math.cos((1 - out(part(T, 0.36, 0.62))) * Math.PI), down = Math.cos((1 - out(part(T, 0.5, 0.78))) * Math.PI), rim = () => { g.globalAlpha = flat; g.strokeStyle = "#6b5327"; g.lineWidth = 1.6; g.strokeRect(-W / 2, -third / 2, W, third); g.globalAlpha = 1; };
      // (folded over it is the back of the sheet; past the fold, its face)
      row(1, -third / 2, third); rim();
      const leaf = (v, i, s) => { const l = Math.abs(v) * third; if (l < 0.5) return; if (v > 0) row(i, s < 0 ? -third / 2 - l : third / 2, l, 0.3 * (1 - v)); else { g.fillStyle = fade(g, 0, -third / 2, 0, third / 2, ["#f3dfae", "#e4c98e"]); g.fillRect(-W / 2, s < 0 ? -third / 2 : third / 2 - l, W, l); g.strokeStyle = "#8a6c34"; g.lineWidth = 1.4; g.strokeRect(-W / 2, s < 0 ? -third / 2 : third / 2 - l, W, l); } };
      leaf(down, 2, 1); leaf(up, 0, -1);
      g.restore();
    } };
  // The tour's film runs on a frame
  const film = (back) => ({ ...alone, ms: 460,
    paint(g, w, h, T, run, day, at) {
      const e = soft(T), dir = back ? 1 : -1, W = at.w * 2, H = at.h * 2, x0 = at.x - at.w, y0 = at.y - at.h, gap = W * 0.2, x = x0 + (dir < 0 ? mix(W, -gap, e) : mix(-gap, W, e));
      g.save(); box(g, x0, y0, W, H, 5); g.clip(); g.fillStyle = "#050c14"; g.fillRect(x, y0, gap, H); g.fillStyle = "#1c2c3a"; g.fillRect(x + 2, y0, 2, H); g.fillRect(x + gap - 4, y0, 2, H);
      const s = H / 9, m = gap * 0.24; g.fillStyle = "#f3e6bf"; for (let i = -1; i < 10; i++) for (const c of [x + gap * 0.12, x + gap * 0.64]) { box(g, c, y0 + (i + 0.22) * s + ((run * 60) % s) * 0.3, m, s * 0.56, 1.4); g.fill(); }
      g.restore();
    } });

  // Everyone turns shiny: a ring of four-pointed stars bursts out of the button and off across the page. Or goes back in
  const gleam = (back) => ({ ...alone, ms: back ? 520 : 900,
    paint(g, w, h, T, run, day, at) {
      const k = at.k, far = Math.max(w, h) * 0.62, C = ["#ffd45e", "#ff9ec4", "#8fdcf0", "#fffbe6", "#c9a6ff"], t = back ? 1 - T : T;
      const star = (x, y, r, ink) => { g.fillStyle = ink; g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8 - TAU / 4, d = i % 2 ? r * 0.32 : r; g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.closePath(); g.fill(); };
      for (let i = 0; i < 42; i++) { const late = (i % 3) * 0.09, u = cl((t - late) / (1 - 0.18)); if (!u || u >= 1) continue; const a = i * 2.39996, d = out(u) * far * (back ? 0.3 : 0.35 + rnd(i) * 0.75), r = hump(u) * (15 + rnd(i + 60) * 26) * k; if (r > 1) star(at.x + Math.cos(a) * d, at.y + Math.sin(a) * d * 0.72, r, C[i % 5]); }
      if (!back && T < 0.3) star(at.x, at.y, hump(T / 0.3) * 110 * k, "#fffbe6");
    } });
  S.add({ gleamed: gleam(false), dulled: gleam(true), resume: larger(flown("sheet")), plan: larger(flown("plan")), saved: larger(kept("sheet")), vcard: larger(kept("vcard")), copy: larger(copy), post: larger(post), stamp: larger(stamp), branch: larger(branch), linked: larger(linked), sky, ringsOut: rings(false), ringsIn: rings(true), held: still(false), going: still(true), term, letter, slot, filmOn: film(false), filmBack: film(true) });
}

const calm = matchMedia("(prefers-reduced-motion: reduce)");
const spot = (el) => { const { left, top, width, height } = el.getBoundingClientRect(); return { left, top, width, height }; };
// Playing one about something: a control, or a place given. False if it can't be (then it just happens)
export function bit(name, el, more) {
  if (!S?.has(name) || calm.matches || document.hidden) return false;
  return !!S.play(name, 0, 1, S.stop, { ...more, at: { ...(el instanceof Element ? spot(el) : el), ...more?.at } });
}

// A dialog that comes and goes by a scene. `show` opens it, and it's shut by `shut`, however it's asked to
export function onStage(d, name, show, { from, sounds = [], face } = {}) {
  const can = () => S?.has(name) && !calm.matches && !document.hidden;
  let busy = false, asked = null; // (asked: to open or shut, while it was still doing the other. It does, once it's done)
  // (`face`: the part of it the scene draws, if that isn't all of it. Unless it runs past the dialog, on a phone)
  const it = () => { const all = spot(d), one = face && spot(d.querySelector(face)); return one && one.height <= all.height ? one : all; };
  const size = () => { const was = d.style.cssText; d.style.cssText += ";display:block;position:fixed;inset:0;visibility:hidden;transition:none;translate:none;rotate:none"; const r = it(); d.style.cssText = was; return r; };
  const where = () => ({ ...(d.open ? it() : size()), from: from && spot(from()) });
  const over = () => { busy = false; S.stop(); const next = asked; asked = null; if (next) stage[next](); };
  const stage = {
    open() {
      if (busy) { asked = d.open ? null : "open"; return; }
      if (d.open) return;
      d.classList.toggle("by-scene", !!can());
      if (!can()) { show(); return; }
      busy = true;
      if (!S.play(name, 0, 1, over, { at: where(), mid: show })) { busy = false; d.classList.remove("by-scene"); show(); }
      sfx(sounds[0], undefined, 0, S.pace() / 1000);
    },
    shut() {
      if (!d.open) return;
      if (busy) { asked = "shut"; return; }
      if (!can()) { d.classList.remove("by-scene"); d.close(); return; }
      busy = true; d.classList.add("by-scene");
      if (!S.play(name, 1, 0, over, { at: where(), mid: () => d.close() })) { busy = false; d.close(); }
      sfx(sounds[1], undefined, 0, S.pace() / 1000);
    },
    // (Escape, a click beside it, and its own Close all go the same way)
    listen() {
      d.addEventListener("cancel", (e) => { e.preventDefault(); this.shut(); });
      d.addEventListener("submit", (e) => { if (e.target.method === "dialog") { e.preventDefault(); this.shut(); } });
      return this;
    },
  };
  return stage;
}
