// What each hologram shows (js/wrecks.js): the project doing its job, in light. show[id](g, W, H, s, kit)
// draws one frame, s seconds after it came on. Everything's laid out on a stage 500 wide
const { PI, sin, cos, abs, min, max, floor, hypot } = Math, TAU = PI * 2;
const clamp = (v, a = 0, b = 1) => max(a, min(b, v)), ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
const MONO = '"JetBrains Mono", monospace';
const line = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); };
// A line of light: a wide soft one under a thin bright one
function glow(g, c, w = 2.5, a = 1) { g.lineJoin = g.lineCap = "round"; g.strokeStyle = c; g.globalAlpha = 0.22 * a; g.lineWidth = w * 4; g.stroke(); g.globalAlpha = a; g.lineWidth = w; g.stroke(); g.globalAlpha = 1; }
const text = (g, s, x, y, size, c, align = "left") => { g.font = `700 ${size}px ${MONO}`; g.textAlign = align; g.fillStyle = c; g.fillText(s, x, y); g.textAlign = "left"; };

// The stage: dark water, and a floor of light going away from you
function stage(g, W, H, s, sky = 0.52) {
  const b = g.createLinearGradient(0, 0, 0, H); b.addColorStop(0, "#04203a"); b.addColorStop(sky, "#0a4266"); b.addColorStop(sky, "#07304f"); b.addColorStop(1, "#0c5a80");
  g.fillStyle = b; g.fillRect(0, 0, W, H);
  g.strokeStyle = "#4fc9ef"; g.lineWidth = 1.2;
  const y0 = H * sky;
  for (let i = -9; i <= 9; i++) { g.globalAlpha = 0.34; line(g, [[W / 2 + i * 22, y0], [W / 2 + i * 92, H]]); g.stroke(); }
  for (let i = 0; i < 6; i++) { const u = ((i + s * 0.35) % 6) / 6; g.globalAlpha = 0.1 + 0.4 * u; line(g, [[0, y0 + (H - y0) * u * u], [W, y0 + (H - y0) * u * u]]); g.stroke(); }
  g.globalAlpha = 1;
}

/* ---------- CALEB: something closes in, the sensors hear it, and two out of three call the brakes ---------- */
const CAR = [[0, 62], [4, 44], [38, 34], [66, 8], [128, 8], [158, 34], [192, 40], [198, 62]], GLASS = [[[46, 34], [70, 14], [94, 14], [94, 34]], [[101, 34], [101, 14], [125, 14], [146, 34]]];
function auto(g, x, y, z, c, spin, flip) {
  g.save(); g.translate(x, y); g.scale(flip ? -z : z, z);
  line(g, [...CAR, [CAR[0][0], 62]]); g.fillStyle = "rgba(12, 74, 112, .85)"; g.fill(); glow(g, c, 2.4);
  for (const p of GLASS) { line(g, [...p, p[0]]); g.fillStyle = "rgba(150, 238, 255, .22)"; g.fill(); glow(g, c, 1.6, 0.8); }
  for (const wx of [40, 156]) { g.beginPath(); g.arc(wx, 62, 16, 0, TAU); g.fillStyle = "#06304e"; g.fill(); glow(g, c, 2.4); for (let i = 0; i < 3; i++) { const a = spin + (i * TAU) / 3; line(g, [[wx, 62], [wx + cos(a) * 11, 62 + sin(a) * 11]]); glow(g, c, 1.6, 0.8); } }
  g.restore();
}
function caleb(g, W, H, s) {
  stage(g, W, H, s, 0.6);
  const loop = s % 5.2, near = ease(loop / 2.5), stop = loop > 2.5, gone = clamp((loop - 4.7) / 0.5), road = H * 0.8;
  const x = 18, Z = 1.22, nose = x + 198 * Z, gap = 226 - 178 * near, wall = nose + gap;
  g.globalAlpha = 1 - gone;
  g.strokeStyle = "#7fe3ff"; g.lineWidth = 2; line(g, [[0, road + 20], [W, road + 20]]); g.stroke();
  // (what's coming: the back of another car)
  auto(g, wall, road - 62 * Z, Z, stop ? "#ff9d84" : "#ffd98a", -near * 9, false);
  // Sound going out and coming back, quicker the closer it gets
  for (let i = 0; i < 4; i++) {
    const u = (s * (0.8 + near) + i / 4) % 1, back = u > 0.5, d = (back ? 2 - u * 2 : u * 2) * gap;
    if (stop && loop > 2.9) break;
    g.beginPath(); const r = 10 + 34 * (d / 226); if (back) g.arc(nose + d + r, road - 28, r, PI - 0.8, PI + 0.8); else g.arc(nose + d - r, road - 28, r, -0.8, 0.8);
    glow(g, back ? "#ffe08a" : "#8ff4ff", 2.6, 0.9);
  }
  auto(g, x, road - 62 * Z, Z, "#a8f4ff", min(near, 1) * 7, false);
  if (stop) { const a = 0.6 + 0.4 * sin(s * 16), b = g.createRadialGradient(x, road - 14, 0, x, road - 14, 60); b.addColorStop(0, `rgba(255, 92, 80, ${a})`); b.addColorStop(1, "rgba(255, 92, 80, 0)"); g.fillStyle = b; g.fillRect(x - 60, road - 74, 120, 120); }
  // The vote
  const votes = [loop > 1.7, loop > 2.5, loop > 3.05];
  text(g, "SENSORS", 24, 38, 15, "#a9e9fb");
  votes.forEach((on, i) => { g.beginPath(); g.rect(24 + i * 34, 50, 26, 18); g.fillStyle = on ? "#ffd45e" : "#0c4a70"; g.fill(); g.strokeStyle = on ? "#fff0b8" : "#58bfe0"; g.lineWidth = 2; g.stroke(); });
  if (stop) { const w = 132, k = 1 + 0.25 * (1 - ease((loop - 2.5) / 0.25)); g.save(); g.translate(W - 24 - w / 2, 52); g.scale(k, k); g.fillStyle = "#ff6a5c"; g.fillRect(-w / 2, -21, w, 42); text(g, "BRAKE", 0, 9, 26, "#2b0710", "center"); g.restore(); }
  else text(g, "Listening" + ".".repeat(1 + floor(s * 3) % 3), W - 24, 60, 18, "#c6f5ff", "right");
  g.globalAlpha = 1;
}

/* ---------- ThermistorDAQ: the real copper, turning, with readings running through it and out along the bus ---------- */
const WAYS = [[[90, 545], [150, 545], [215, 470], [280, 470]], [[330, 440], [440, 330], [520, 260]], [[340, 500], [420, 560], [560, 560], [700, 430]], [[90, 175], [90, 260], [205, 265]], [[590, 480], [660, 480]], [[300, 540], [220, 600], [180, 600]]];
const along = (pts, u) => { const L = pts.slice(1).map((b, i) => hypot(b[0] - pts[i][0], b[1] - pts[i][1])); let d = L.reduce((a, b) => a + b, 0) * u; for (let i = 0; i < L.length; i++) { if (d <= L[i]) { const f = d / L[i]; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f]; } d -= L[i]; } return pts.at(-1); };
function thermistordaq(g, W, H, s, { img }) {
  stage(g, W, H, s, 0.66);
  if (!img) return;
  // (turned about its upright middle, a strip at a time, so its near side really is bigger)
  const turn = 0.62 * sin(s * 0.8), n = 60, size = 214, cx = W / 2, cy = H * 0.41 + 4 * sin(s * 1.4), far = 620, B = [0, 100, 760, 560];
  const at = (u, v) => { const X = (u - 0.5) * size * 1.36, z = X * sin(turn), k = far / (far + z); return [cx + X * cos(turn) * k, cy + (v - 0.5) * size * k]; };
  const under = 0.075;
  g.beginPath(); [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([u, v], i) => { const [x, y] = at(u, v); i ? g.lineTo(x, y + 9) : g.moveTo(x, y + 9); }); g.closePath(); g.fillStyle = "#0b6a86"; g.fill();
  for (let i = 0; i < n; i++) { const [x0, y0] = at(i / n, 0), [x1, y1] = at((i + 1) / n, 1); g.drawImage(img, B[0] + (B[2] * i) / n, B[1], B[2] / n, B[3], x0, y0, x1 - x0 + 0.8, y1 - y0); }
  line(g, [at(0, 0), at(1, 0), at(1, 1), at(0, 1), at(0, 0)]); glow(g, "#a5f3ff", 2.2);
  WAYS.forEach((w, i) => { for (let q = 0; q < 6; q++) { const u = (s * 0.42 + i * 0.29) % 1 - q * 0.022; if (u < 0) continue; const [x, y] = along(w, u), [a, b] = at(x / 760, (y - B[1]) / B[3]); g.beginPath(); g.arc(a, b, 5.5 - q * 0.7, 0, TAU); g.fillStyle = q ? `rgba(255, 224, 120, ${0.6 - q * 0.1})` : "#fffbe2"; g.fill(); } });
  // The reading, going out as highs and lows
  const y = H - 36, bits = "1101001011100101101000110110", sh = s * 60, w = 17;
  g.beginPath(); for (let i = 0; i <= 28; i++) { const b = bits[(i + floor(sh / w)) % 28] === "1", x = 118 + i * w - (sh % w); if (x > W + 10) break; const up = y + (b ? -9 : 9); i ? g.lineTo(max(118, x), g.last) : g.moveTo(118, up); g.lineTo(max(118, x), up); g.last = up; g.lineTo(max(118, x + w), up); }
  glow(g, "#ffd45e", 2.6);
  text(g, "CAN BUS", 24, y + 6, 17, "#c6f5ff");
}

/* ---------- MICHILLION: a rare answer, and the squirrel's off down State Street ---------- */
const SAID = [["Mink", 85, "Almost nobody says that"], ["Deer", 10, "Everybody says that"], ["Wolverine", 100, "As rare as it gets"]];
function michillion(g, W, H, s, { img, extra }) {
  g.fillStyle = "#04203a"; g.fillRect(0, 0, W, H);
  const loop = s % 4.6, n = floor(s / 4.6) % 3, [word, points, why] = SAID[n], run = ease((loop - 1.5) / 0.4) * (1 - ease((loop - 3.6) / 0.5)), top = 92, tall = H - top, z = tall / 220;
  // (how far down the street it is, so that it only ever runs forwards)
  const whole = SAID.reduce((a, b) => a + b[1], 0), before = floor(s / 13.8) * whole + SAID.slice(0, n).reduce((a, b) => a + b[1], 0), far = (before + points * ease((loop - 1.5) / 2.4)) * 2.4;
  if (img) for (let x = -((far * z) % (1040 * z)); x < W; x += 1040 * z) g.drawImage(img, x, top, 1040 * z, tall);
  const y = H - tall * 0.14;
  if (extra) { const f = run > 0.3 ? 10 + floor(s * 14) % 5 : floor(s * 5) % 6, k = 2.1; g.imageSmoothingEnabled = false; g.drawImage(extra, f * 60, 0, 60, 54, W * 0.32 - 30 * k, y - 51 * k - (run > 0.3 ? 3 * abs(sin(s * 14)) : 0), 60 * k, 54 * k); g.imageSmoothingEnabled = true; }
  if (run > 0.3) for (let i = 0; i < 6; i++) { const x = W * 0.32 - 70 - ((s * 420 + i * 61) % 120); line(g, [[x, y - 14 - i * 13], [x - 34, y - 14 - i * 13]]); glow(g, "#a5f3ff", 2, 0.7); }
  // The question over it, and what you said
  g.fillStyle = "#1746b0"; g.fillRect(0, 0, W, top); g.fillStyle = "#ffd45e"; g.fillRect(0, top - 4, W, 4);
  text(g, "Name a wild animal", 24, 40, 24, "#ffffff"); text(g, "that lives in Michigan", 24, 70, 24, "#ffffff");
  const typed = word.slice(0, floor(clamp((loop - 0.3) / 0.9) * word.length + 0.01)), bw = 214, bx = W - bw - 20, by = top + 22;
  g.fillStyle = "#04203aee"; g.fillRect(bx, by, bw, 74); g.strokeStyle = "#8ff4ff"; g.lineWidth = 2; g.strokeRect(bx, by, bw, 74);
  text(g, typed + (loop < 1.4 && floor(s * 4) % 2 ? "_" : ""), bx + 14, by + 34, 24, "#ffffff");
  if (loop > 1.5) { text(g, why, bx + 14, by + 60, 13.2, "#c6f5ff"); const k = 1 + 0.6 * (1 - ease((loop - 1.5) / 0.25)); g.save(); g.translate(bx + bw - 14, by + 122); g.scale(k, k); g.textAlign = "right"; g.lineWidth = 6; g.strokeStyle = "#04203a"; g.font = `800 38px ${MONO}`; g.strokeText("+" + points, 0, 0); g.fillStyle = points > 50 ? "#ffd45e" : "#d5e8f4"; g.fillText("+" + points, 0, 0); g.restore(); }
}

/* ---------- This Pond: paint, turning into typed characters and back as a line sweeps over it ---------- */
const RAMP = " .,:;+*ox#%@";
const sheet = (w, h, how) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d", how)]; };
// (which character goes where is worked out once a sweep, while none of them show, as reading the picture back
// every frame held everything up. Their colours are the picture's own as it moves, laid through them)
function pond(g, W, H, s, { live }) {
  const src = live(); if (!src) return;
  g.drawImage(src, 0, 0, W, H);
  const C = 84, R = floor((C * H) / W * 0.56), cw = W / C, ch = H / R, turn = floor(s / 7), u = (s % 7) / 7, x = W * (u < 0.36 ? ease(u / 0.3) : u < 0.5 ? 1 : u < 0.86 ? 1 - ease((u - 0.5) / 0.3) : 0), edge = floor(x / cw);
  let m = pond.m; if (!m || m.R !== R || m.H !== H) m = pond.m = { R, H, turn: -1, small: sheet(C, R), type: sheet(W * 2, Math.ceil(H * 2)), ink: sheet(W * 2, Math.ceil(H * 2)) };
  const [small, sg] = m.small, [type, tg] = m.type, [ink, ig] = m.ink;
  if (m.turn !== turn) {
    m.turn = turn;
    const [read, k] = sheet(C, R, { willReadFrequently: true }); k.drawImage(src, 0, 0, C, R);
    const d = k.getImageData(0, 0, C, R).data;
    tg.setTransform(2, 0, 0, 2, 0, 0); tg.clearRect(0, 0, W, H); tg.font = `800 ${ch * 1.02}px ${MONO}`; tg.textBaseline = "top"; tg.fillStyle = "#fff";
    for (let r = 0; r < R; r++) for (let q = 0; q < C; q++) { const i = (r * C + q) * 4, l = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255; tg.fillText(RAMP[min(11, 1 + floor(l * 11))], q * cw, r * ch); }
  }
  if (edge > 0) {
    sg.drawImage(src, 0, 0, C, R);
    ig.globalCompositeOperation = "copy"; ig.drawImage(type, 0, 0); ig.globalCompositeOperation = "source-in"; ig.imageSmoothingEnabled = false; ig.drawImage(small, 0, 0, ink.width, ink.height);
    ig.globalCompositeOperation = "source-atop"; ig.fillStyle = "#ffffff2e"; ig.fillRect(0, 0, ink.width, ink.height);
    g.fillStyle = "#04203a"; g.fillRect(0, 0, x, H);
    g.save(); g.beginPath(); g.rect(0, 0, edge * cw, H); g.clip();
    g.imageSmoothingEnabled = false; g.globalAlpha = 0.42; g.drawImage(small, 0, 0, W, H); g.imageSmoothingEnabled = true; g.globalAlpha = 1; g.drawImage(ink, 0, 0, W, H); g.restore();
  }
  if (x > 2 && x < W - 2) { line(g, [[x, 0], [x, H]]); glow(g, "#fff3bd", 3); }
}

export const show = { caleb, thermistordaq, michillion, "this-pond": pond };
