// Who lives in the valley beside the pond (js/vale.js draws the place itself): Sawsbuck at the edge
// of the wood, Bibarel and its dam, Oddish in the grass, Jumpluff on the wind and Braviary round
// the peaks. Each has a turn of its own, and an answer when clicked
import { SAWSBUCK, ODDISH, JUMPLUFF, BIBAREL, BRAVIARY, loadCast, stroke } from "./cast.js";
import { sfx } from "./sound.js";

const rnd = (a, b) => a + Math.random() * (b - a), cl = (t) => (t < 0 ? 0 : t > 1 ? 1 : t), any = (l) => l[Math.floor(Math.random() * l.length)];
const COTTON = [[250, 240, 214], [236, 220, 186]], PETALS = [[244, 164, 188], [252, 206, 214], [232, 120, 150]], CHIPS = [[196, 150, 100], [150, 106, 70]], LEAVES = [[96, 160, 84], [150, 190, 96]];

export function createMeadow(V, river) {
  const { G, A } = V;
  let k = 1, phone = false, ready = false;
  const saw = { def: SAWSBUCK, size: 0.38, x: 0, from: 0, to: 0, n: -1, look: 0, want: 0, wait: 90, ear: 0, side: 0, rest: 420 };
  const odd = { def: ODDISH, size: 0.29, x: 0, up: 0, want: 0, wait: 160, dir: -1, step: 0, sway: 0 };
  const bib = { def: BIBAREL, size: 0.42, chew: 0, n: 0, slap: -1, logs: 0, wait: 60 };
  const bra = { def: BRAVIARY, size: 0.36, a: 2.2, flap: 0, amp: 1, ph: 0, dive: -1, flip: false };
  const fluff = [{ def: JUMPLUFF, size: 0.3, x: 0.42, y: 0.4, ph: 0, kick: 0 }, { def: JUMPLUFF, size: 0.18, x: 0.95, y: 0.345, ph: 3, kick: 0 }];
  const all = [bra, fluff[1], fluff[0], saw, odd, bib];
  for (const m of all) { m.box = null; m.blink = 0; }

  // Places: sizes and spots go by the screen's height and by where the river runs in view
  function size() {
    const { S } = V, H = G.H, W = G.W, px = (u) => S.X(u) * G.cw;
    phone = W < 620; k = H / 860;
    const bank = (v, side) => { const [mid, half] = river(v); return px(mid + side * half); };
    if (phone) { saw.size = 0.24; saw.spots = [W * 0.72, W * 0.86]; saw.y = 0.557 * H; bib.x = Math.max(96, bank(0.86, 1) + 86); bib.y = 0.842 * H; bib.size = 0.3; odd.spots = [W * 0.76, W * 0.86]; odd.y = 0.815 * H; }
    else {
      const l = 175, r = Math.max(l + 90, bank(0.6, -1) - 40);
      saw.size = 0.38; saw.spots = [l + (r - l) * 0.16, l + (r - l) * 0.56]; saw.y = 0.607 * H;
      bib.x = Math.max(110, bank(0.735, -1) - 122 * k); bib.y = 0.762 * H; bib.size = 0.42;
      odd.spots = [Math.min(W - 150, px(0.8)), Math.min(W - 60, px(0.9))]; odd.y = 0.672 * H;
    }
    saw.x = saw.from = saw.to = saw.spots[saw.side]; saw.n = -1; odd.x = odd.spots[1];
  }

  const s = (m) => m.size * k, burst = (m, n, colors, marks, o = {}) => {
    const [x, y, w, h] = m.box || [m.x, m.y, 10, 10];
    for (let i = 0; i < n; i++) V.bit({ x: (x + w * rnd(o.x0 ?? 0.1, o.x1 ?? 0.9)) / G.cw, y: (y + h * rnd(o.y0 ?? 0, o.y1 ?? 0.6)) / G.ch, vx: rnd(-0.8, 0.5) * (o.v ?? 1), vy: rnd(-0.5, 0.05) * (o.v ?? 1), g: any(marks), c: any(colors), life: rnd(30, 70) });
  };
  const leap = () => { saw.side = 1 - saw.side; saw.from = saw.x; saw.to = saw.spots[saw.side]; saw.n = 0; saw.rest = rnd(420, 900); };

  function step() {
    for (const m of all) m.blink = m.blink > 0 ? m.blink - 1 : Math.random() < 0.008 ? 3 : 0;
    // Sawsbuck looks about and flicks an ear; now and then it bounds along the edge of the wood
    if (--saw.wait < 0) { saw.want = any([-0.24, -0.08, 0, 0.12]); saw.wait = rnd(50, 160); saw.ear = 1; }
    saw.look += (saw.want - saw.look) * 0.12; saw.ear *= 0.78;
    if (--saw.rest < 0 && saw.n < 0) leap();
    if (saw.n >= 0) { saw.n++; const hops = phone ? 2 : 4, q = cl(saw.n / (hops * 9)); saw.x = saw.from + (saw.to - saw.from) * q; if (saw.n % 9 === 0) burst(saw, 3, LEAVES, "',\"", { y0: 0.9, y1: 1, v: 0.7 }); if (q >= 1) saw.n = -1; }
    // Oddish keeps to the ground with its leaves up, then walks about on its own feet
    if (--odd.wait < 0) { odd.want = 1 - odd.want; odd.wait = odd.want ? rnd(120, 220) : rnd(150, 320); odd.dir = odd.x > (odd.spots[0] + odd.spots[1]) / 2 ? -1 : 1; if (odd.want) dig(); }
    odd.up += (odd.want - odd.up) * 0.2; odd.sway *= 0.86;
    if (odd.want && odd.up > 0.9 && odd.wait > 16) { odd.step += 0.62; odd.x += odd.dir * 0.75 * k; if (odd.x < odd.spots[0]) odd.dir = 1; if (odd.x > odd.spots[1]) odd.dir = -1; }
    // Bibarel gnaws at a log, a bout at a time
    bib.n++; if (--bib.wait < -60) bib.wait = rnd(50, 170);
    bib.chew = bib.wait < 0 && bib.slap < 0 ? Math.abs(Math.sin(bib.n * 1.3)) : bib.chew * 0.6;
    if (bib.wait < 0 && bib.n % 6 === 0 && bib.box) V.bit({ x: (bib.box[0] + bib.box[2] * 0.62) / G.cw, y: (bib.box[1] + bib.box[3] * 0.42) / G.ch, vx: rnd(-0.5, 0.5), vy: 0.16, g: any(",'."), c: any(CHIPS), life: 12 });
    if (bib.slap >= 0 && ++bib.slap > 34) bib.slap = -1;
    if (bib.slap === 14) { sfx("splash", 6); for (let i = 0; i < 3; i++) V.ring((bib.x + (phone ? -1 : 1) * (120 * k + i * 26)) / G.cw, (bib.y - 10 + i * 9) / G.ch); burst(bib, 14, [[214, 236, 244], [150, 190, 214]], "'.*,", { x0: phone ? 0.85 : -0.15, x1: phone ? 1.15 : 0.15, y0: 0.6, y1: 0.95, v: 1.5 }); }
    // Braviary rides the air round the peaks: a few beats, then a long glide
    bra.a += 0.011; bra.amp += ((Math.sin(bra.a * 3.1) > 0.1 || bra.dive >= 0 ? 1 : 0.06) - bra.amp) * 0.12; bra.ph += 0.62; bra.flap = stroke(bra.ph) * bra.amp;
    if (bra.dive >= 0 && ++bra.dive > 74) bra.dive = -1;
    if (bra.dive === 37 && bra.box) { const x = (bra.box[0] + bra.box[2] / 2) / G.cw, y = (bra.box[1] + bra.box[3] + 6) / G.ch; sfx("northwind"); if (V.wet(x, y)) for (let i = 0; i < 2; i++) V.ring(x + i * 6, y); burst(bra, 12, LEAVES.concat(COTTON), "',~-", { y0: 0.9, y1: 1.1, v: 1.8 }); }
    // Jumpluff goes where the wind does
    for (const f of fluff) { f.x -= (0.0007 + 0.0011 * V.gust(f.x * G.cols) + f.kick * 0.004) * (f.size > 0.15 ? 1 : 0.55); f.kick *= 0.95; if (f.x < -0.14) f.x = 1.14; if (Math.random() < 0.012 && f.box) V.bit({ x: (f.box[0] + f.box[2] / 2) / G.cw, y: (f.box[1] + f.box[3] * 0.3) / G.ch, vx: -0.4, vy: 0.03, g: "*", c: COTTON[0], life: 60 }); }
  }
  const dig = () => { burst(odd, 9, [[96, 74, 52], [132, 104, 70], [96, 140, 74]], ",'.*", { y0: 0.75, y1: 1, v: 0.9 }); sfx("rustle"); };

  const shadow = (cx, y, w) => { for (let q = -w; q <= w; q++) for (let r = -1; r <= 1; r++) if ((q / w) ** 2 + (r / 1.5) ** 2 < 1) V.tint(cx / G.cw + q, y / G.ch + r, [10, 20, 22], 0.4); };
  function put(m, x, y, pose, o) { const z = m.z ?? s(m); m.box = [x, y, m.def.w * z, m.def.h * z]; A.actor(m.def, x, y, z, { blink: m.blink > 0, t: V.t, ...pose }, o || {}); }

  // layer 0 stands behind Suicune, layer 1 in front
  function draw(layer) {
    if (!ready) return;
    const { W, H } = G;
    if (!layer) {
      const d = bra.dive < 0 ? 0 : Math.sin((bra.dive / 74) * Math.PI), rx = W * (phone ? 0.3 : 0.27), cx = W * (phone ? 0.52 : 0.6);
      bra.z = s(bra) * (phone ? 0.8 : 1) * (1 + d * 0.5 + Math.sin(bra.a) * 0.12);
      const bx = cx + Math.cos(bra.a) * rx + (V.S.X(phone ? 0.52 : 0.56) * G.cw - cx - Math.cos(bra.a) * rx) * d * 0.8, by = (phone ? 0.2 : 0.225) * H + Math.sin(bra.a) * 0.055 * H + d * d * 0.36 * H;
      put(bra, bx - (bra.def.w * bra.z) / 2, by - (bra.def.h * bra.z) / 2, { flap: bra.flap }, { flip: Math.sin(bra.a) < 0, rot: (d ? Math.cos((bra.dive / 74) * Math.PI) * -0.3 : Math.cos(bra.a) * 0.08) });
      for (const f of [fluff[1], fluff[0]]) { const y = (f.y + Math.sin(V.t * 0.03 + f.ph) * 0.018 - f.kick * 0.1) * H; put(f, f.x * W - (f.def.w * s(f)) / 2, y - (f.def.h * s(f)) / 2, { t: V.t + f.ph * 9 }, { rot: Math.sin(V.t * 0.025 + f.ph) * 0.2 + f.kick * 1.2 }); }
      const hop = saw.n < 0 ? 0 : Math.abs(Math.sin((saw.n / 9) * Math.PI)), z = s(saw), w = saw.def.w * z, right = saw.n >= 0 ? saw.to > saw.from : saw.side === 0;
      shadow(saw.x, saw.y, Math.round((w * 0.4) / G.cw)); // (its art walks to the right as drawn)
      put(saw, saw.x - w / 2, saw.y - saw.def.h * z - hop * 26 * k, { look: saw.look, ear: Math.sin(saw.ear * 9) * saw.ear * 0.5 }, { flip: !right, rot: saw.n < 0 ? 0 : Math.cos((saw.n / 9) * Math.PI * 2) * 0.09 * (right ? -1 : 1) });
      return;
    }
    const z = s(odd), wild = 184 * z, body = 254 * z * odd.up, ow = odd.def.w * z;
    shadow(odd.x - ow * 0.2, odd.y, Math.round((ow * 0.24) / G.cw));
    put(odd, odd.x - ow / 2, odd.y - wild - body, { up: odd.up, step: odd.step, sway: odd.sway + (odd.want && odd.up > 0.9 ? Math.sin(odd.step) * 0.06 : 0) }, { rot: odd.up > 0.9 ? Math.sin(odd.step) * 0.04 : 0 });
    // (only what's above the ground can be clicked)
    odd.box[3] = wild + body;
    const bz = s(bib), bw = bib.def.w * bz, q = bib.slap;
    shadow(bib.x + bw * 0.08, bib.y, Math.round((bw * 0.42) / G.cw));
    put(bib, bib.x - bw / 2, bib.y - bib.def.h * bz, { chew: bib.chew, tail: q >= 0 ? (q < 10 ? (q / 10) * 0.24 : q < 14 ? 0.24 - ((q - 10) / 4) * 0.74 : -0.5 * (1 - (q - 14) / 20)) : Math.sin(V.t * 0.06) * 0.07, tilt: Math.sin(V.t * 0.02) * 0.04 }, { flip: phone });
  }

  // What goes over the drawn Pokémon: Bibarel's logs and the grass round Oddish's foot
  function over() {
    if (!ready) return;
    const { cw, ch } = G, lx = Math.round((bib.x + bib.def.w * s(bib) * (phone ? -0.42 : 0.46)) / cw) - (phone ? 25 : 0), ly = Math.round(bib.y / ch);
    for (let i = 0; i < 3 + bib.logs; i++) {
      const row = i < 3 ? 0 : i < 5 ? 1 : 2, n = i < 3 ? i : i < 5 ? i - 3 : i - 5, x0 = lx + n * 8 + row * 4 - 2, y = ly - row;
      for (let q = 0; q < 8; q++) { const end = q === 7, c = end ? [214, 176, 122] : [[112, 78, 58], [96, 66, 50], [126, 88, 62]][i % 3]; V.tint(x0 + q, y, c, 1); G.putRgb(x0 + q, y, end ? "@" : q === 0 ? "(" : (q + i) % 3 ? "=" : "-", end ? 0x7a5638 : 0x4a3226); }
    }
    const ox = Math.round((odd.x - odd.def.w * s(odd) * 0.22) / cw), oy = Math.round(odd.y / ch);
    if (odd.up < 0.7) for (let q = -5; q <= 5; q++) { V.front(ox + q, oy); V.tint(ox + q, oy, [58, 84, 46], 0.9); G.putRgb(ox + q, oy, "\\|/v"[(q + 8) % 4], 0x9aa85a); if (q % 2) G.putRgb(ox + q, oy - 1, q < 0 ? "\\" : "/", 0x8a9a50); }
  }

  const NAMES = new Map([[saw, "sawsbuck"], [odd, "oddish"], [bib, "bibarel"], [bra, "braviary"], [fluff[0], "jumpluff"], [fluff[1], "jumpluff"]]);
  function greet(m) {
    sfx("cry", NAMES.get(m));
    if (m === saw) { if (saw.n < 0) leap(); burst(saw, 26, PETALS, "*'o,", { y0: -0.05, y1: 0.3, x0: 0.4, x1: 1 }); V.say("SAWSBUCK leapt, and shook its blossoms loose!"); }
    else if (m === odd) { odd.want = 1 - odd.want; odd.wait = odd.want ? 200 : 260; odd.sway = 0.3; dig(); V.say(odd.want ? "ODDISH popped out of the ground!" : "ODDISH hid itself in the grass."); }
    else if (m === bib) { if (bib.slap < 0) bib.slap = 0; bib.logs = Math.min(3, bib.logs + 1); V.say(bib.logs < 3 ? "BIBAREL slapped its tail and added a log to the dam." : "BIBAREL slapped its tail. Its dam is finished!"); }
    else if (m === bra) { if (bra.dive < 0) bra.dive = 0; V.say("BRAVIARY swooped down over the river!"); }
    else { m.kick = 1; burst(m, 22, COTTON, "*o'.", { v: 1.1 }); V.say("JUMPLUFF let its cotton fly on the wind."); }
  }
  // (front to back, a little inside each one's box)
  const at = (x, y) => (ready ? [bib, odd, saw, fluff[0], fluff[1], bra].find(({ box: b }) => b && x > b[0] + b[2] * 0.06 && x < b[0] + b[2] * 0.94 && y > b[1] + b[3] * 0.04 && y < b[1] + b[3]) : null);

  const loaded = loadCast([SAWSBUCK, ODDISH, JUMPLUFF, BIBAREL, BRAVIARY]).then(() => { ready = true; });
  return { boxes: () => [odd.box, bib.box, saw.box], size, step, draw, over, at, greet, loaded, who: { saw, odd, bib, bra, fluff } };
}
