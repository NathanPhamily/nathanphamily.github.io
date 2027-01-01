// What the pond sounds like: a harp, a thumb piano, wood, glass, wind, and water that drips like water. Every sound is
// still made on the spot (no recordings, but for four real cries), and lands on the same beat as what's on screen.
// Works on any audio clock, so a check can write one to a file: foley(ac, where).play("splash", 8)
const { PI, min, max, pow, random, cos, floor, round } = Math;
const VOWEL = { u: [330, 900, 2250], o: [500, 950, 2450], a: [780, 1300, 2600], e: [500, 1850, 2550], i: [310, 2250, 3000] };

// (each one's volume, measured so that nothing's lost and nothing makes you jump: 1 where it isn't here)
const LEVEL = {
  button: 1.27, confirm: 0.73, select: 0.83, back: 0.8, toggle: 1.1, cursor: 1.49, text: 1.22, paper: 0.9, trail: 0.87,
  stamp: 0.69, note: 0.8, bubble: 0.85, drip: 1.3, pop: 0.92, surf: 0.59, rise: 0.66, sink: 0.86, whale: 0.51,
  sonar: 0.45, echo: 0.74, shiny: 0.85, evolving: 0.76, evolved: 0.87, mega: 0.82, hatch: 1.17, bite: 1.5,
  thunder: 1.21, rustle: 1.12, hoot: 0.54, knock: 0.63, walk: 1.25, hoof: 0.69, thump: 0.74, valley: 0.52,
  pondside: 1.09, swoop: 0.84, climb: 0.56, plunge: 0.91, warp: 0.55, curtain: 1.12, brakes: 0.8, hum: 0.74, fizz: 0.9,
  screen: 1.6, screenoff: 2.1, power: 0.71, unpower: 0.63, leap: 0.7, climbout: 0.85, branch: 0.89, link: 0.8,
  bell: 0.48, burst: 1.66, crackle: 1.83, wooper: 0.47, quag: 0.51, lapras: 0.58, gull: 0.39, altaria: 0.66,
  articuno: 0.74, lugia: 0.36, wishiwashi: 1.74, kyogre: 0.48, suicune: 0.7, sawsbuck: 0.47, oddish: 0.55,
  jumpluff: 1.74, bibarel: 0.7, braviary: 0.43, togepi: 0.54, cleffa: 0.86, mantine: 0.55, pelipper: 0.85,
  togekiss: 0.87, taillow: 1.49, pidove: 0.68, talonflame: 0.47, emolga: 0.58, honchkrow: 0.72, skarmory: 0.46,
  dragapult: 0.54, noivern: 0.5, minior: 1.39, corviknight: 0.62, arcper: 0.46, roper: 0.48, krookoper: 0.67,
  wailper: 0.48, goleper: 0.64, gooper: 0.65,
};

export function foley(ac, desk) {
  const sr = ac.sampleRate, strings = new Map();
  let bus = desk;
  // Pink noise: softer than white, the way wind and surf are
  const noise = ac.createBuffer(1, 3 * sr, sr);
  { const d = noise.getChannelData(0); let a = 0, b = 0, c = 0; for (let i = 0; i < d.length; i++) { const w = random() * 2 - 1; a = 0.99765 * a + w * 0.099; b = 0.963 * b + w * 0.2965; c = 0.57 * c + w * 1.0527; d[i] = (a + b + c + w * 0.1848) * 0.28; } }
  const near = (f, by = 0.012) => f * (1 + (random() - 0.5) * by);
  // (up in `attack`, then dying away to nothing by `long`)
  function fade(t, vol, long, attack = 0.002, to = bus) { const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.setTargetAtTime(0, t + attack, max(0.004, (long - attack) / 5)); g.connect(to); return g; }
  // (up and down again like a breath, fullest `peak` of the way through)
  function swell(t, vol, long, peak = 0.4, to = bus) { const g = ac.createGain(), c = new Float32Array(33); for (let i = 0; i < 33; i++) { const k = i / 32, v = k < peak ? k / peak : (1 - k) / (1 - peak); c[i] = vol * (0.5 - 0.5 * cos(PI * v)); } g.gain.setValueCurveAtTime(c, t, long); g.connect(to); return g; }
  // (through each of these in turn, with no corners)
  function curve(param, t, long, stops, k = 1) { const n = stops.length - 1, c = new Float32Array(n * 10 + 1); for (let i = 0; i < c.length; i++) { const j = min(n - 1, floor(i / 10)), u = 0.5 - 0.5 * cos(PI * (i / 10 - j)); c[i] = (stops[j] + (stops[j + 1] - stops[j]) * u) * k; } param.setValueCurveAtTime(c, t, long); }
  function osc(f, t, long, type = "sine") { const o = ac.createOscillator(); if (typeof type === "string") o.type = type; else o.setPeriodicWave(type); o.frequency.value = f; o.start(t); o.stop(t + long); return o; }
  const wave = (...h) => ac.createPeriodicWave(new Float32Array(h.length + 1), new Float32Array([0, ...h]));
  const REED = wave(1, 0.24, 0.1, 0.04), BRASS = wave(1, 0.72, 0.5, 0.3, 0.17, 0.09, 0.05);
  function band(type, f, q) { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }
  function blow(t, long) { const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; s.start(t, random() * 2); s.stop(t + long); return s; }

  /* ---------- What there is to play ---------- */
  let pace = 1; // (how drawn out: a scene's first time is twice as long)
  const at0 = (at) => ac.currentTime + 0.004 + at * pace;
  const ring = (f, at, long, vol, attack) => { const t = at0(at); osc(f, t, long * 1.1).connect(fade(t, vol, long, attack)); };
  const slide = (f, to, at, long, vol, type = "sine", attack = 0.01) => { const t = at0(at), o = osc(f, t, long * 1.1, type); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + long); o.connect(fade(t, vol, long * 1.2, attack)); };
  const tap = (at, f, long, vol, q = 1.2) => { const t = at0(at); blow(t, long * 1.3).connect(band("bandpass", f, q)).connect(fade(t, vol * 2.4, long, 0.001)); };
  const K = {
    // a stick on wood, a thumb piano, a struck glass
    wood(f, at, long = 0.4, vol = 0.4) { f = near(f, 0.006); ring(f, at, long, vol); ring(f * 3.93, at, long * 0.3, vol * 0.24); ring(f * 9.2, at, 0.05, vol * 0.07); tap(at, 1700, 0.018, vol * 0.3); },
    tine(f, at, long = 0.6, vol = 0.4) { f = near(f, 0.004); ring(f, at, long, vol, 0.003); ring(f * 2, at, long * 0.5, vol * 0.14); ring(f * 5.42, at, 0.11, vol * 0.1); tap(at, 2600, 0.012, vol * 0.18); },
    glass(f, at, long = 1, vol = 0.3) { ring(f, at, long, vol * 0.75, 0.004); ring(f * 1.004, at, long * 0.9, vol * 0.3, 0.004); ring(f * 2.76, at, long * 0.4, vol * 0.13); ring(f * 5.4, at, long * 0.16, vol * 0.05); },
    // a plucked string, worked out once for each note and kept
    string(f) {
      const key = round(f * 2);
      if (!strings.has(key)) {
        const p = sr / f - 0.5, N = floor(p), fr = p - N, c = (1 - fr) / (1 + fr), len = floor(sr * 1.6), b = ac.createBuffer(1, len, sr), d = b.getChannelData(0), line = new Float32Array(N), loss = pow(0.001, 1 / (f * 1.9));
        let v = 0, top = 0; for (let i = 0; i < N; i++) { v += (random() * 2 - 1 - v) * 0.45; line[i] = v; }
        const lean = line.reduce((a, b) => a + b, 0) / N; for (let i = 0; i < N; i++) line[i] -= lean;
        let last = 0, ax = 0, ay = 0;
        for (let i = 0; i < len; i++) { const j = i % N, x = line[j], y = (x + last) * 0.5 * loss; last = x; ay = c * (y - ay) + ax; ax = y; line[j] = ay; d[i] = x; top = max(top, x < 0 ? -x : x); }
        for (let i = 0; i < len; i++) d[i] *= (1 / top) * min(1, (len - i) / 2000);
        strings.set(key, b);
      }
      return strings.get(key);
    },
    // (strung ahead of time, one whenever there's a moment, and none during the game)
    tune() { const left = [262, 330, 392, 494, 523, 587, 659, 784, 830, 988, 1046, 1175, 1318, 1568, 740], later = window.requestIdleCallback || ((f) => setTimeout(f, 60)); const next = () => { if ("bowl" in document.documentElement.dataset) setTimeout(next, 500); else if (left.length) { K.string(left.shift()); later(next); } }; later(next); },
    harp(f, at, long = 1.2, vol = 0.4) {
      const t = at0(at), s = ac.createBufferSource(); s.buffer = K.string(f); s.start(t); s.stop(t + min(1.6, long * 1.2)); s.connect(fade(t, vol * 0.95, long * 1.8, 0.001)); ring(f, at, long * 0.7, vol * 0.3, 0.004);
    },
    // held ones: a soft chord, a horn, a flute, and a plucked bass
    pad(f, at, long, vol = 0.2, to = f) { const t = at0(at), low = band("lowpass", max(f, to) * 2.6, 0.4), g = swell(t, vol, long, 0.35); for (const d of [-6, 6]) { const o = osc(f, t, long, "triangle"); o.detune.value = d; if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + long * 0.9); o.connect(low); } low.connect(g); },
    horn(f, at, long, vol = 0.3) { const t = at0(at), low = band("lowpass", f * 1.3, 0.6), g = ac.createGain(); low.frequency.setTargetAtTime(f * 4.2, t, 0.03); low.frequency.setTargetAtTime(f * 2, t + 0.1, 0.12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.028); g.gain.setTargetAtTime(vol * 0.7, t + 0.06, 0.1); g.gain.setTargetAtTime(0, t + long * 0.85, 0.045); for (const d of [-4, 5]) { const o = osc(f, t, long + 0.25, BRASS); o.detune.value = d; o.connect(low); } low.connect(g).connect(bus); },
    flute(f, at, long, vol = 0.3) { K.sing(at, max(0.12, long), [f * 0.985, f, f], vol, { shake: 5 }); },
    bass(f, at, long, vol = 0.5) { const t = at0(at), low = band("lowpass", f * 5, 0.8); low.frequency.setTargetAtTime(f * 1.6, t, 0.07); osc(f, t, long + 0.1, "triangle").connect(low); low.connect(fade(t, vol, long * 1.5, 0.006)); },
    // drums
    thud(f, at, vol = 0.6, long = 0.22) { const t = at0(at), o = osc(f, t, long * 1.2); o.frequency.setValueAtTime(f * 2.6, t); o.frequency.setTargetAtTime(f, t, 0.018); o.connect(fade(t, vol, long, 0.002)); tap(at, 420, 0.03, vol * 0.35, 0.7); },
    kick(f, at, long, vol) { K.thud(50, at, vol * 0.8, 0.26); },
    snare(f, at, long, vol) { tap(at, 2400, 0.13, vol * 0.5, 0.5); ring(188, at, 0.1, vol * 0.4); },
    hat(f, at, long, vol) { tap(at, 8200, 0.035, vol * 0.7, 0.8); },
    tap,
    // wind (or a wave, or cloth): a breath of noise that slides from one pitch to another
    wind(at, long, from, to, vol = 0.4, q = 0.9, peak = 0.4) { const t = at0(at), b = band("bandpass", from, q); b.frequency.setValueAtTime(from, t); b.frequency.exponentialRampToValueAtTime(to, t + long); blow(t, long).connect(b).connect(swell(t, vol * 1.7, long, peak)); },
    wash(at, long, from, to, vol = 0.4) { const t = at0(at), b = band("lowpass", from, 0.3); b.frequency.setValueAtTime(from, t); b.frequency.exponentialRampToValueAtTime(to, t + long * 0.8); blow(t, long * 1.1).connect(b).connect(fade(t, vol * 1.5, long, 0.012)); },
    // lots of little things at once: leaves, paper, gravel, sparks
    grains(at, long, n, low, high, vol = 0.2, size = 0.014) { for (let i = 0; i < n; i++) tap(at + long * (i + random() * 0.9) / n, low + (high - low) * random(), size * (0.6 + random()), vol * (0.35 + 0.65 * random()), 2); },
    // a drop: what you hear is the bubble it traps, ringing higher as it shrinks
    drop(f, at, vol = 0.35, long = 0.08, up = 1.7) { const t = at0(at), o = osc(f, t, long * 1.2); f = near(f, 0.08); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * up, t + long); o.connect(fade(t, vol, long, 0.003)); },
    drops(at, long, n, low, high, vol = 0.2) { for (let i = 0; i < n; i++) K.drop(low + (high - low) * random(), at + long * pow((i + random()) / n, 1.3), vol * (1 - 0.6 * i / n) * (0.5 + random() * 0.5), 0.035 + random() * 0.05, 1.3 + random() * 0.7); },
    /* Voices. call: a throat and a mouth, saying vowels. sing: smooth, for the big gentle ones. chirp: a bird */
    call(at, long, pitch, say, { size = 1.4, vol = 0.4, breath = 0.05, rough = 0, shake = 6 } = {}) {
      const t = at0(at), by = near(1, 0.03), g = swell(t, vol * 1.9, long, 0.24), throat = ac.createGain(), stops = [...(say.length > 1 ? say : say + say)];
      const o = osc(200, t, long, "sawtooth"), body = osc(200, t, long), low = ac.createGain(), puff = ac.createGain(), sway = osc(shake, t, long), deep = ac.createGain();
      curve(o.frequency, t, long, pitch, by); curve(body.frequency, t, long, pitch, by);
      deep.gain.value = 16; sway.connect(deep); deep.connect(o.detune); deep.connect(body.detune);
      if (rough) { const r = osc(rough, t, long), much = ac.createGain(); much.gain.value = 0.5; throat.gain.value = 0.6; r.connect(much).connect(throat.gain); }
      o.connect(throat); low.gain.value = 0.3; body.connect(low).connect(g); puff.gain.value = breath * 8; blow(t, long).connect(puff).connect(throat);
      [[1, 5], [0.6, 8], [0.22, 9]].forEach(([much, q], i) => { const f = band("bandpass", 500, q), k = ac.createGain(); curve(f.frequency, t, long, stops.map((v) => max(VOWEL[v][i] * size, i ? 0 : max(...pitch) * 0.9))); k.gain.value = much; throat.connect(f).connect(k).connect(g); });
    },
    sing(at, long, pitch, vol = 0.35, { shake = 5, breath = 0.02 } = {}) { const t = at0(at), o = osc(pitch[0], t, long, REED), g = swell(t, vol, long, 0.25), sway = osc(shake, t, long), deep = ac.createGain(); curve(o.frequency, t, long, pitch); deep.gain.setValueAtTime(0, t); deep.gain.linearRampToValueAtTime(14, t + long * 0.6); sway.connect(deep).connect(o.detune); o.connect(g); if (breath) K.wind(at, long, pitch[0] * 2, pitch.at(-1) * 2, breath, 3); },
    chirp(at, long, pitch, vol = 0.25, trill = 0) { const t = at0(at), g = swell(t, vol, long, 0.2); for (const [k, much] of [[1, 1], [2, 0.12]]) { const o = osc(pitch[0] * k, t, long), h = ac.createGain(); curve(o.frequency, t, long, pitch, k); h.gain.value = much; if (trill) { const r = osc(trill, t, long), d = ac.createGain(); d.gain.value = 130; r.connect(d).connect(o.detune); } o.connect(h).connect(g); } },
  };
  const { wood, tine, glass, harp, pad, horn, thud, wind, wash, grains, drop, drops, call, sing, chirp } = K;
  const run = (what, notes, step, long, vol, from = 0) => notes.forEach((f, i) => what(f, from + i * step, long, vol));
  const wing = (at, vol) => { wind(at, 0.2, 260, 900, vol, 0.7, 0.45); };

  /* ---------- Everybody's cry ---------- */
  const CRIES = {
    wooper() { call(0, 0.2, [330, 500, 470], "uuo", { size: 1.55, vol: 0.42 }); call(0.17, 0.3, [470, 560, 400], "oae", { size: 1.55, vol: 0.46 }); },
    quag() { call(0, 0.3, [180, 215, 200], "uo", { size: 0.95, vol: 0.5 }); call(0.27, 0.5, [205, 230, 150], "oau", { size: 0.95, vol: 0.5 }); },
    lapras() { sing(0, 0.8, [392, 523, 659, 587], 0.34); sing(0.45, 0.8, [494, 659, 587], 0.16); },
    swablu() { chirp(0, 0.09, [1500, 2100, 1900], 0.2); chirp(0.1, 0.14, [1800, 2500, 2100], 0.2, 28); },
    gull() { call(0, 0.17, [820, 1120, 1000], "ea", { size: 1.5, vol: 0.32, breath: 0.1 }); call(0.17, 0.3, [1100, 1180, 760], "eao", { size: 1.5, vol: 0.32, breath: 0.1 }); },
    altaria() { sing(0, 0.62, [659, 784, 988, 784], 0.3, { shake: 7 }); },
    articuno() { sing(0, 1, [1046, 1568, 1480, 1318], 0.22, { shake: 7, breath: 0.08 }); glass(2093, 0.4, 0.9, 0.07); },
    lugia() { sing(0, 1.35, [147, 226, 240, 165], 0.42, { breath: 0.06 }); call(0.1, 1.2, [147, 226, 240, 165], "uoau", { size: 0.7, vol: 0.18 }); },
    wishiwashi() { drops(0, 0.16, 4, 900, 1500, 0.24); chirp(0.1, 0.12, [980, 1300, 1150], 0.14); },
    kyogre() { sing(0, 1.6, [82, 118, 165, 98], 0.55, { shake: 3 }); call(0.05, 1.5, [82, 118, 165, 98], "uou", { size: 0.55, vol: 0.32, rough: 24 }); },
    suicune() { sing(0, 0.72, [784, 1174, 1108, 988], 0.26, { shake: 7 }); wind(0, 0.9, 1800, 4200, 0.08, 2); },
    sawsbuck() { call(0, 0.5, [300, 420, 430, 330], "oeau", { size: 0.95, vol: 0.4 }); },
    oddish() { call(0, 0.1, [700, 900], "oi", { size: 1.9, vol: 0.28 }); call(0.1, 0.1, [620, 820], "oi", { size: 1.9, vol: 0.28 }); call(0.2, 0.18, [760, 1000, 820], "ie", { size: 1.9, vol: 0.3 }); },
    jumpluff() { run(glass, [1174, 1397, 1568], 0.08, 0.35, 0.14); wind(0, 0.4, 2400, 4800, 0.08); },
    bibarel() { call(0, 0.15, [190, 240], "ie", { size: 1.05, vol: 0.4 }); call(0.14, 0.15, [240, 200], "ie", { size: 1.05, vol: 0.4 }); call(0.3, 0.24, [225, 165], "oa", { size: 1.05, vol: 0.42 }); },
    braviary() { call(0, 0.62, [1500, 1420, 1300, 800], "iiea", { size: 1.35, vol: 0.34, breath: 0.14, rough: 38 }); },
    togepi() { call(0, 0.12, [880, 1100], "oe", { size: 2, vol: 0.26 }); call(0.12, 0.2, [1050, 1250, 980], "ei", { size: 2, vol: 0.28 }); },
    cleffa() { call(0, 0.1, [1150, 1350], "ei", { size: 2, vol: 0.22 }); glass(1976, 0.12, 0.4, 0.12); },
    mantine() { sing(0, 0.62, [330, 494, 480, 370], 0.36); },
    pelipper() { call(0, 0.15, [620, 520], "ea", { size: 1.2, vol: 0.32, rough: 45 }); call(0.15, 0.24, [540, 700, 560], "ae", { size: 1.2, vol: 0.32, rough: 45 }); },
    togekiss() { sing(0, 0.6, [784, 988, 1175, 1568], 0.22, { shake: 7 }); glass(1568, 0.36, 0.6, 0.1); },
    taillow() { for (const at of [0, 0.1, 0.24]) chirp(at, 0.09, [1900, 2700, 2300], 0.16); },
    starly() { chirp(0, 0.1, [1500, 2100, 2000], 0.18); chirp(0.12, 0.2, [1900, 1750, 1300], 0.18, 32); },
    pidove() { for (const at of [0, 0.2]) call(at, 0.19, [500, 600, 560], "uou", { size: 1.05, vol: 0.32, rough: 26 }); },
    talonflame() { call(0, 0.5, [1350, 1750, 1650, 950], "ieea", { size: 1.4, vol: 0.32, breath: 0.12, rough: 30 }); },
    emolga() { call(0, 0.08, [1250, 1500], "ei", { size: 2, vol: 0.24 }); call(0.08, 0.17, [1400, 1650, 1450], "eie", { size: 2, vol: 0.26 }); grains(0.05, 0.16, 6, 4000, 7500, 0.08, 0.008); },
    honchkrow() { call(0, 0.2, [320, 300, 260], "ao", { size: 1.05, vol: 0.42, rough: 62, breath: 0.12 }); call(0.22, 0.3, [310, 290, 215], "ao", { size: 1.05, vol: 0.42, rough: 58, breath: 0.12 }); },
    skarmory() { call(0, 0.4, [1050, 1650, 1500], "eii", { size: 1.3, vol: 0.26, breath: 0.16 }); glass(2480, 0.02, 0.5, 0.08); },
    dragapult() { call(0, 0.7, [180, 300, 340, 215], "uoau", { size: 0.85, vol: 0.42, breath: 0.14 }); },
    noivern() { call(0, 0.56, [620, 1200, 1100, 480], "eiau", { size: 1, vol: 0.34, rough: 48, breath: 0.1 }); },
    minior() { run(glass, [1568, 2093, 1865, 2349], 0.06, 0.5, 0.13); },
    corviknight() { call(0, 0.62, [360, 490, 430, 200], "oaau", { size: 0.85, vol: 0.44, rough: 52, breath: 0.12 }); },
    // The fusions: WOOPER's two notes, in the other one's voice
    arcper() { CRIES.wooper(); run(harp, [523, 784, 1046, 784], 0.1, 0.6, 0.2); },
    roper() { call(0, 0.17, [880, 1180, 1000], "ue", { size: 1.6, vol: 0.32 }); call(0.17, 0.24, [1150, 1000, 760], "ea", { size: 1.6, vol: 0.32 }); grains(0, 0.26, 9, 4200, 7800, 0.1, 0.008); },
    krookoper() { call(0, 0.17, [285, 245], "ua", { size: 1.05, vol: 0.42, rough: 44 }); call(0.17, 0.3, [255, 165], "ao", { size: 1.05, vol: 0.44, rough: 40 }); },
    wailper() { sing(0, 0.7, [330, 400, 392, 262], 0.42); call(0, 0.7, [330, 400, 392, 262], "uoou", { size: 0.95, vol: 0.16 }); },
    goleper() { call(0, 0.13, [205, 220], "uo", { size: 0.85, vol: 0.4, rough: 34 }); call(0.13, 0.13, [255, 262], "oa", { size: 0.85, vol: 0.4, rough: 34 }); call(0.26, 0.32, [210, 180], "ou", { size: 0.85, vol: 0.42, rough: 30 }); },
    gooper() { call(0, 0.18, [400, 330], "ou", { size: 1.35, vol: 0.38 }); call(0.17, 0.34, [320, 500, 480], "uou", { size: 1.35, vol: 0.4 }); drop(420, 0.44, 0.2, 0.1); },
  };

  /* ---------- Everything else ---------- */
  const S = {
    // (a press, yes, a pick, no thanks, a switch, the card turning, and paper)
    button() { drop(560, 0, 0.26, 0.06, 1.4); tap(0, 1500, 0.014, 0.12); },
    confirm() { tine(784, 0, 0.3, 0.2); tine(1175, 0.065, 0.45, 0.2); },
    select() { tine(988, 0, 0.22, 0.15); },
    back() { wood(659, 0, 0.18, 0.2); wood(494, 0.065, 0.24, 0.2); },
    toggle() { tap(0, 2600, 0.012, 0.3); tap(0.032, 1500, 0.016, 0.26); wood(587, 0.03, 0.14, 0.14); },
    cursor() { tap(0, 1900, 0.012, 0.09); ring(880, 0, 0.05, 0.04); },
    text() { wood(near(520, 0.09), 0, 0.07, 0.09); },
    flip() { wind(0, 0.24, 700, 4200, 0.26, 1.1, 0.7); tap(0.22, 2400, 0.02, 0.24); grains(0.02, 0.16, 5, 2500, 5500, 0.08); glass(1175, 0.27, 0.7, 0.14); },
    paper() { grains(0, 0.17, 13, 2200, 6500, 0.16, 0.012); wind(0, 0.17, 3000, 5000, 0.12, 0.8); },
    trail() { harp(523, 0, 0.6, 0.18); harp(784, 0.065, 0.8, 0.18); },
    stamp() { thud(110, 0, 0.42, 0.16); tap(0, 900, 0.03, 0.3); run(harp, [659, 830, 988, 1318], 0.1, 0.9, 0.24, 0.05); },
    note(f = 523) { harp(f, 0, 1.1, 0.34); glass(f * 2, 0, 0.5, 0.07); },
    // (water)
    splash(n = 6) { n = min(n, 26); const k = n / 26; wash(0, 0.16 + k * 0.4, 1500 + 900 * k, 300, 0.14 + k * 0.26); wind(0.02, 0.2 + k * 0.4, 3600, 2200, 0.05 + 0.13 * k, 0.6, 0.15); if (n > 9) thud(78, 0, 0.12 + k * 0.4, 0.2); drops(0.04, 0.16 + k * 0.5, 3 + round(k * 9), 460, 1500, 0.17); },
    bubble() { drop(380, 0, 0.36, 0.1, 2); drop(620, 0.07, 0.16, 0.06, 1.8); },
    drip() { drop(980, 0, 0.26, 0.07, 1.5); drop(740, 0.11, 0.15, 0.08, 1.6); drop(1240, 0.27, 0.06, 0.05); },
    pop() { drop(430, 0, 0.36, 0.075, 2.1); tap(0, 1300, 0.012, 0.14); },
    surf() { wash(0, 0.4, 700, 400, 0.12); wind(0, 1.5, 420, 1900, 0.42, 0.5, 0.62); wash(0.95, 1.25, 2600, 260, 0.36); drops(1.05, 1, 10, 420, 1500, 0.12); },
    rise() { S.splash(20); pad(294, 0.1, 0.62, 0.2, 784); run(harp, [587, 784, 1175], 0.09, 0.9, 0.22, 0.36); glass(1568, 0.66, 0.8, 0.12); },
    sink() { run(harp, [1175, 784, 587, 392], 0.08, 0.6, 0.18); wind(0, 0.42, 2400, 700, 0.14); wash(0.36, 0.7, 2000, 240, 0.36); thud(70, 0.36, 0.36, 0.24); drops(0.44, 0.5, 9, 380, 1100, 0.17); },
    whale() { sing(0, 1.5, [98, 150, 172, 147], 0.5, { shake: 3 }); sing(1.05, 1.9, [147, 130, 165, 104], 0.44, { shake: 3 }); call(0.1, 2.7, [98, 160, 150, 165, 104], "uouu", { size: 0.5, vol: 0.16 }); },
    sonar() { for (const [at, vol] of [[0, 0.3], [0.32, 0.1], [0.64, 0.035]]) { slide(1320, 1270, at, 0.55, vol, "sine", 0.006); } ring(660, 0, 0.3, 0.07); },
    echo() { glass(990, 0, 0.7, 0.15); },
    // (good news)
    level() { run(harp, [523, 659, 784, 1046], 0.07, 1, 0.3); glass(1568, 0.28, 0.9, 0.15); },
    shiny() { glass(1568, 0, 0.7, 0.24); glass(2093, 0.1, 0.9, 0.22); glass(2637, 0.2, 1, 0.11); grains(0.08, 0.5, 9, 6000, 9500, 0.045, 0.02); },
    evolving() { pad(196, 0, 0.75, 0.2, 294); run(harp, [392, 523, 392, 659, 392, 784], 0.09, 0.6, 0.25); wind(0, 0.7, 800, 3000, 0.1, 1, 0.8); },
    evolved() { for (const [f, at, long] of [[523, 0, 0.09], [523, 0.1, 0.09], [523, 0.2, 0.09], [659, 0.3, 0.18], [784, 0.5, 0.18], [1046, 0.7, 0.6]]) { horn(f, at, long, 0.17); harp(f, at, 0.7, 0.2); } for (const f of [523, 659, 784]) pad(f, 0.7, 1, 0.09); glass(2093, 0.7, 1.2, 0.13); thud(65, 0.7, 0.4, 0.35); },
    mega() { wind(0, 1.8, 300, 3400, 0.3, 0.8, 0.92); pad(131, 0, 1.8, 0.24, 262); run(harp, [262, 330, 392, 523, 659, 784, 1046, 1318], 0.19, 1, 0.26); thud(48, 1.75, 0.7, 0.7); for (const f of [262, 392, 523, 659]) { horn(f, 1.75, 0.9, 0.1); pad(f * 2, 1.75, 1.3, 0.06); } glass(1568, 1.75, 1.5, 0.2); glass(2093, 1.85, 1.6, 0.16); grains(1.8, 0.9, 16, 5500, 9500, 0.05, 0.02); },
    caught() { run(harp, [784, 659, 784, 1046], 0.09, 0.9, 0.3); glass(2093, 0.27, 0.8, 0.12); },
    hatch() { grains(0, 0.1, 6, 1800, 3600, 0.24, 0.01); run(harp, [659, 784, 1046, 1318], 0.08, 1, 0.27, 0.03); glass(1976, 0.3, 0.9, 0.11); },
    stopped() { run(wood, [440, 349, 262], 0.115, 0.32, 0.28); },
    bite() { for (const at of [0, 0.1]) { grains(at, 0.05, 6, 900, 3200, 0.3, 0.012); thud(170, at, 0.2, 0.06); } },
    // (weather and the woods)
    thunder() { grains(0, 0.14, 12, 1400, 5200, 0.42, 0.02); wash(0, 0.4, 5200, 300, 0.4); for (const [at, long, vol] of [[0.1, 1.1, 0.5], [0.55, 1.2, 0.36], [1.1, 1.3, 0.24]]) { wash(at, long, 260, 60, vol * 1.5); slide(58, 34, at, long * 0.8, vol * 0.6); } },
    northwind() { wind(0, 2.1, 460, 1500, 0.34, 1.1, 0.45); wind(0.2, 1.8, 1100, 2300, 0.12, 9, 0.5); run(glass, [784, 988, 1175, 1480, 1976], 0.1, 1.3, 0.12, 0.12); },
    gust() { wind(0, 1.1, 340, 1300, 0.38, 0.9, 0.4); grains(0.15, 0.7, 18, 2600, 6000, 0.09); },
    rustle() { grains(0, 0.24, 20, 2400, 6800, 0.15, 0.013); wind(0, 0.26, 2600, 4200, 0.09, 0.7); },
    hoot() { for (const at of [0, 0.24]) { sing(at, 0.22, [390, 425, 330], 0.26, { breath: 0.05 }); } },
    knock() { for (const [at, k] of [[0, 1], [0.13, 0.66]]) { thud(150, at, 0.5 * k, 0.12); wood(262, at, 0.12, 0.3 * k); tap(at, 1100, 0.02, 0.34 * k); } },
    walk() { for (let i = 0; i < 6; i++) { const at = 0.1 + i * 0.25; thud(82, at, 0.2, 0.09); grains(at, 0.12, 8, 1500 + (i % 2) * 500, 4600, 0.15, 0.014); } wind(0.1, 1.8, 600, 1500, 0.12, 0.8); },
    hoof() { for (const [at, f, vol] of [[0, 390, 0.32], [0.1, 310, 0.24]]) { wood(f, at, 0.08, vol); thud(105, at, vol, 0.09); } },
    thump() { thud(88, 0.17, 0.6, 0.18); tap(0.17, 700, 0.03, 0.22); },
    // (from place to place)
    valley() { run(harp, [392, 494, 587, 740, 988], 0.13, 1.5, 0.28); pad(196, 0, 1.7, 0.14); pad(294, 0.2, 1.6, 0.1); },
    pondside() { run(harp, [587, 494, 392], 0.12, 1.2, 0.27); pad(196, 0, 1.1, 0.12); drop(700, 0.4, 0.12); },
    skyup() { chirp(0.04, 0.12, [620, 900], 0.14); for (let i = 0; i < 5; i++) wing(0.42 + i * 0.24, 0.42 - i * 0.045); wind(0.4, 1.8, 300, 2400, 0.24, 0.7, 0.6); run(harp, [392, 494, 587, 784, 988, 1175], 0.2, 1.2, 0.2, 0.6); },
    skydown() { wind(0, 1.8, 2400, 300, 0.3, 0.7, 0.3); run(harp, [1175, 988, 784, 587, 494, 392], 0.2, 1.1, 0.19, 0.05); thud(88, 1.95, 0.4, 0.16); grains(1.95, 0.14, 8, 1800, 4600, 0.12); },
    swoop() { wind(0, 0.9, 380, 2600, 0.4, 1, 0.8); wing(0.76, 0.4); drop(480, 0.78, 0.2, 0.08); wind(0.84, 1.5, 2400, 360, 0.26, 0.8, 0.2); },
    climb() { wind(0, 2.6, 240, 2800, 0.3, 0.7, 0.75); pad(131, 0, 2.6, 0.18, 196); run(harp, [262, 330, 392, 523, 587, 784, 988, 1175], 0.27, 1.4, 0.22, 0.2); for (let i = 0; i < 9; i++) glass(1760 + (i * 523) % 1300, 1.7 + i * 0.12, 0.6, 0.06); wind(2.35, 0.7, 2400, 340, 0.16, 0.8, 0.2); },
    plunge() { wind(0, 2.2, 2800, 260, 0.32, 0.7, 0.35); run(harp, [1175, 988, 784, 587, 523, 392, 330], 0.25, 1.2, 0.2, 0.12); wash(1.95, 0.8, 1500, 220, 0.34); drops(2, 0.6, 9, 360, 1000, 0.16); },
    glide() { wind(0, 1.2, 300, 1600, 0.26, 0.8, 0.5); run(harp, [392, 494, 587, 784], 0.16, 1.1, 0.23, 0.16); thud(80, 1, 0.24, 0.12); },
    warp() { wind(0, 0.85, 260, 3400, 0.34, 1.2, 0.85); pad(110, 0, 0.8, 0.26, 440); run(glass, [523, 784, 1046, 1568], 0.06, 0.9, 0.18, 0.5); },
    curtain() { wind(0, 0.46, 420, 1500, 0.3, 0.7, 0.5); grains(0, 0.4, 8, 900, 2200, 0.09); run(harp, [523, 659, 784, 659, 1046], 0.1, 1, 0.23, 0.34); glass(1318, 0.74, 1, 0.13); },
    letter() { for (let i = 0; i < 4; i++) { tap(i * 0.11, 700, 0.05, 0.36 - i * 0.05, 2); ring(620, i * 0.11, 0.07, 0.09 - i * 0.015); } wind(0.46, 0.36, 2600, 700, 0.18, 1, 0.3); thud(150, 0.78, 0.3, 0.1); grains(0.8, 0.28, 16, 2200, 6400, 0.16, 0.012); run(tine, [784, 988, 1318], 0.07, 0.7, 0.18, 1.02); },
    brakes() { pad(82, 0, 0.7, 0.34, 124); wind(0, 0.6, 280, 900, 0.26, 0.8, 0.6); wind(0.46, 0.4, 2300, 1500, 0.13, 7, 0.25); wind(0.5, 0.5, 4200, 2600, 0.14, 0.7, 0.2); thud(62, 0.8, 0.5, 0.2); },
    hum() { pad(110, 0, 1.1, 0.26, 196); run(tine, [659, 880, 1175, 1568, 1976], 0.13, 0.4, 0.13, 0.1); wind(0.5, 0.65, 500, 2600, 0.24, 0.9, 0.5); },
    fizz() { grains(0, 0.85, 34, 2400, 7600, 0.12, 0.01); drops(0, 0.7, 9, 520, 1700, 0.12); pad(262, 0.55, 0.6, 0.2, 523); },
    // (machines: the terminal's screen, the Pokédex, and a wreck powering up and down)
    screen() { thud(66, 0, 0.42, 0.14); tap(0, 1700, 0.014, 0.2); pad(440, 0.03, 0.4, 0.07, 880); grains(0.04, 0.22, 12, 4200, 8000, 0.06, 0.008); glass(1318, 0.16, 0.5, 0.09); },
    screenoff() { slide(1200, 160, 0, 0.2, 0.12); thud(62, 0.16, 0.36, 0.13); tap(0.16, 1500, 0.014, 0.16); },
    power() { pad(55, 0, 1, 0.42, 165); pad(110, 0.05, 1, 0.24, 330); grains(0, 0.3, 8, 3000, 7000, 0.12, 0.008); run(glass, [988, 1318, 1976], 0.07, 0.8, 0.17, 0.36); },
    unpower() { pad(330, 0, 0.42, 0.22, 82); tap(0, 1500, 0.014, 0.18); thud(58, 0.26, 0.26, 0.16); },
    // (WOOPER's dive to Projects: little feet, a boing, a breath held, and in. Then back out the same way)
    leap() { for (let i = 0; i < 5; i++) { drop(330 + (i % 2) * 80, 0.03 + i * 0.038, 0.24, 0.05, 1.5); thud(110, 0.03 + i * 0.038, 0.16, 0.06); } drop(170, 0.29, 0.6, 0.24, 3.4); wind(0.3, 0.26, 500, 2600, 0.26, 1.1, 0.4); run(harp, [523, 659, 784], 0.05, 0.6, 0.16, 0.31); thud(58, 0.52, 0.9, 0.3); wash(0.52, 0.5, 2300, 260, 0.42); drops(0.56, 0.5, 14, 380, 1500, 0.2); pad(147, 0.56, 0.8, 0.2, 98); },
    climbout() { drops(0, 0.4, 12, 420, 1700, 0.2); wind(0, 0.44, 300, 1500, 0.24, 0.9, 0.7); pad(98, 0, 0.5, 0.18, 196); wash(0.46, 0.4, 2400, 400, 0.32); run(harp, [784, 988, 1318], 0.05, 0.7, 0.18, 0.48); thud(84, 0.7, 0.5, 0.14); for (let i = 0; i < 4; i++) drop(330 + (i % 2) * 80, 0.78 + i * 0.05, 0.2, 0.05, 1.5); },
    // (and the small ones: paper into a tray or off into the sky, a branch growing, two things joined)
    tray() { grains(0, 0.17, 12, 2400, 6000, 0.16, 0.012); wind(0, 0.18, 3600, 1800, 0.13, 0.8, 0.2); thud(130, 0.42, 0.34, 0.1); tine(988, 0.5, 0.4, 0.15); tine(1318, 0.56, 0.5, 0.15); },
    mailoff() { grains(0, 0.1, 7, 2600, 6000, 0.15, 0.012); wind(0.18, 0.5, 700, 3200, 0.3, 1, 0.55); run(harp, [523, 784, 1046, 1568], 0.06, 0.8, 0.18, 0.26); },
    branch() { run(wood, [392, 494, 587, 784, 988], 0.085, 0.4, 0.26); },
    link() { tap(0, 2000, 0.02, 0.2); tine(784, 0.3, 0.4, 0.2); harp(1046, 0.34, 0.9, 0.24); glass(2093, 0.36, 0.7, 0.07); },
    // (the tower's bell: a low one, with the uneven overtones a bell has)
    bell() { tap(0, 1500, 0.03, 0.2); for (const [k, vol, long] of [[0.5, 0.42, 3.4], [0.502, 0.12, 3.2], [1, 0.38, 2.8], [1.003, 0.1, 2.6], [1.19, 0.24, 1.9], [1.5, 0.14, 1.4], [2, 0.22, 1.1], [2.74, 0.09, 0.7], [4.1, 0.05, 0.35]]) ring(165 * k, 0, long * 1.4, vol, 0.004); },
    // (a firework: up off the roof, the bang a long way off, and the crackle after it)
    lift(low) { thud(low ? 52 : 64, 0, 0.4, 0.2); wash(0, 0.16, 900, 260, 0.16); if (!low) wind(0.05, 0.95, 900, 2300, 0.07, 6, 0.3); },
    burst(big = 1) { thud(42 / big, 0, 0.7, 0.55 * big); wash(0, 0.14, 2200, 500, 0.3); wash(0.04, 1.1 * big, 480, 80, 0.44); wash(0.34, 0.9 * big, 260, 70, 0.16); },
    crackle() { grains(0, 0.75, 26, 2800, 7600, 0.17, 0.011); },
    cry(who) { (CRIES[who] || CRIES.wooper)(); },
  };
  return { ...K, SOUNDS: S, CRIES, noise, through: (node) => { bus = node || desk; }, play(name, arg, slow = 1) {
    const k = LEVEL[name === "cry" ? CRIES[arg] ? arg : "wooper" : name] || 1, was = bus, g = ac.createGain();
    g.gain.value = k; g.connect(was); bus = g;
    pace = slow;
    try { S[name](arg); } finally { bus = was; pace = 1; }
  } };
}
// The room it's all in: a short soft echo off the trees, a different one in each ear
export function outdoors(ac, long = 1.5) {
  const b = ac.createBuffer(2, floor(long * ac.sampleRate), ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0, v = 0; i < d.length; i++) { const k = i / d.length; v += (random() * 2 - 1 - v) * (0.62 - 0.5 * k); d[i] = v * pow(1 - k, 3.2) * min(1, i / 500); } }
  const r = ac.createConvolver(); r.buffer = b; return r;
}
