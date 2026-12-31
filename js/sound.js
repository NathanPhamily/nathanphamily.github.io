// Little chiptune sounds, made on the spot with WebAudio (no sound files). Off until the speaker
// button turns them on; that choice is kept in localStorage ("sound"), and nothing else is
let ac = null, out = null, noise = null;
let on = false;
try { on = localStorage.getItem("sound") === "on"; } catch { /* storage blocked */ }
let cues=true;
try { cues=localStorage.getItem('pond-ui-sounds')!=='off' } catch {}
const last = {};
// The secret's songs (js/songs.js) borrow the speaker: on for as long as somebody holds it, quieter than usual, and
// never written down. Turned off while it's lent, it stays off for the rest of the visit
const lent = new Set(), waiting = [];
let saved = on, muted = false;
try { muted = sessionStorage.getItem("prank-mute") === "1"; } catch { /* storage blocked */ }
const loud = () => (!on ? 0 : lent.size && !saved ? 0.1 : 0.16);

function wake() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ac = new AC();
    out = ac.createGain();
    out.gain.value = loud();
    ac.addEventListener("statechange", () => { if (ac.state === "running") waiting.splice(0).forEach((f) => f()); });
    out.connect(ac.destination);
    effects = ac.createGain(); habitat = ac.createGain(); filter = ac.createBiquadFilter();
    effects.gain.value = levels.effects;
    habitat.gain.value = levels.habitat;
    filter.frequency.value = cutoff();
    effects.connect(filter).connect(out);
    habitat.connect(out);
    bus = effects;
    noise = ac.createBuffer(1, 4 * ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (!air) refresh();
  if (ac.state === "suspended") ac.resume();
  return true;
}
// (browsers only let sound start from a click or key press)
for (const type of ["pointerdown", "keydown"]) addEventListener(type, () => { if (on) wake(); }, { capture: true, passive: true });

// One note: a square (or other) wave with a quick attack and a fall, optionally sliding in pitch
function tone(f, at, dur, { type = "square", vol = 0.5, to = null } = {}) {
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(bus);
  o.start(t); o.stop(t + dur + 0.02);
}
// A burst of noise through a filter whose cutoff sweeps from one value to another
function hiss(at, dur, from, to, vol = 0.5, kind = "lowpass") {
  const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noise; s.loop = true;
  f.type = kind;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(bus);
  s.start(t); s.stop(t + dur + 0.02);
}
const run = (notes, step, opt) => notes.forEach((f, i) => f && tone(f, i * step, step * 1.1, opt));

// Each one's cry: a couple of notes in its own register
const CRIES = {
  wooper: () => { tone(520, 0, 0.12, { to: 660 }); tone(660, 0.13, 0.16, { to: 440 }); },
  quag: () => { tone(220, 0, 0.18, { to: 260 }); tone(260, 0.19, 0.26, { to: 180 }); },
  lapras: () => { tone(392, 0, 0.2, { type: "triangle", vol: 0.7 }); tone(523, 0.2, 0.2, { type: "triangle", vol: 0.7 }); tone(659, 0.4, 0.4, { type: "triangle", vol: 0.7, to: 587 }); },
  swablu: () => { tone(1320, 0, 0.06, { to: 1760 }); tone(1568, 0.08, 0.08, { to: 2090 }); },
  gull: () => { tone(880, 0, 0.1, { to: 1250 }); tone(1250, 0.11, 0.14, { to: 820 }); },
  altaria: () => run([659, 784, 988, 784], 0.11, { type: "triangle", vol: 0.6 }),
  articuno: () => { tone(1046, 0, 0.5, { type: "triangle", vol: 0.5, to: 1568 }); tone(1568, 0.45, 0.5, { type: "triangle", vol: 0.4, to: 1318 }); },
  lugia: () => { tone(147, 0, 0.6, { vol: 0.5, to: 220 }); tone(220, 0.55, 0.7, { vol: 0.45, to: 165 }); },
  wishiwashi: () => { tone(1046, 0, 0.07, { to: 1318 }); tone(880, 0.09, 0.1, { to: 1174 }); },
  kyogre: () => { tone(110, 0, 0.7, { type: "triangle", vol: 0.7, to: 82 }); tone(165, 0.6, 0.9, { vol: 0.4, to: 98 }); },
  suicune: () => { tone(784, 0, 0.25, { type: "triangle", vol: 0.55, to: 1174 }); tone(1174, 0.22, 0.4, { type: "triangle", vol: 0.45, to: 988 }); },
  sawsbuck: () => { tone(330, 0, 0.16, { type: "triangle", vol: 0.7, to: 440 }); tone(440, 0.17, 0.3, { type: "triangle", vol: 0.6, to: 349 }); },
  oddish: () => { tone(740, 0, 0.07, { to: 988 }); tone(622, 0.1, 0.07, { to: 831 }); tone(740, 0.2, 0.1, { to: 1108 }); },
  jumpluff: () => run([1174, 1397, 1568], 0.08, { type: "triangle", vol: 0.45 }),
  bibarel: () => { tone(196, 0, 0.12, { to: 247 }); tone(247, 0.14, 0.12, { to: 196 }); tone(220, 0.3, 0.18, { to: 165 }); },
  braviary: () => { tone(1568, 0, 0.16, { vol: 0.6, to: 1175 }); tone(1397, 0.17, 0.42, { vol: 0.5, to: 784 }); },
  togepi: () => run([988, 1318, 1174], 0.08, { type: "triangle", vol: 0.5 }),
  cleffa: () => run([1318, 1568, 1976], 0.07, { type: "triangle", vol: 0.42 }),
  mantine: () => { tone(330, 0, 0.26, { type: "triangle", vol: 0.6, to: 494 }); tone(494, 0.24, 0.3, { type: "triangle", vol: 0.5, to: 370 }); },
  pelipper: () => { tone(660, 0, 0.12, { to: 520 }); tone(520, 0.14, 0.2, { to: 700 }); },
  togekiss: () => run([784, 988, 1175, 1568], 0.1, { type: "triangle", vol: 0.5 }),
  taillow: () => { for (const at of [0, 0.1, 0.24]) tone(1865, at, 0.07, { vol: 0.4, to: 2490 }); },
  starly: () => { tone(1480, 0, 0.09, { vol: 0.4, to: 1976 }); tone(1760, 0.12, 0.14, { vol: 0.4, to: 1320 }); },
  pidove: () => { for (const at of [0, 0.17]) tone(587, at, 0.14, { type: "triangle", vol: 0.55, to: 698 }); },
  talonflame: () => { tone(1397, 0, 0.12, { vol: 0.5, to: 1865 }); tone(1760, 0.12, 0.34, { vol: 0.45, to: 932 }); },
  emolga: () => { tone(1245, 0, 0.06, { vol: 0.4, to: 1865 }); tone(1480, 0.08, 0.06, { vol: 0.4, to: 2093 }); tone(1865, 0.17, 0.09, { vol: 0.35, to: 1568 }); },
  honchkrow: () => { tone(330, 0, 0.16, { type: "sawtooth", vol: 0.35, to: 262 }); tone(294, 0.2, 0.28, { type: "sawtooth", vol: 0.35, to: 208 }); },
  skarmory: () => { tone(1047, 0, 0.3, { vol: 0.4, to: 1976 }); hiss(0.05, 0.3, 6000, 3200, 0.16, "highpass"); },
  dragapult: () => { tone(185, 0, 0.34, { type: "sawtooth", vol: 0.32, to: 311 }); tone(370, 0.28, 0.4, { type: "triangle", vol: 0.5, to: 220 }); },
  noivern: () => { tone(622, 0, 0.18, { type: "sawtooth", vol: 0.3, to: 1245 }); tone(1245, 0.18, 0.4, { type: "sawtooth", vol: 0.26, to: 466 }); },
  minior: () => run([1568, 2093, 1865, 2349], 0.06, { type: "triangle", vol: 0.4 }),
  corviknight: () => { tone(392, 0, 0.2, { type: "sawtooth", vol: 0.34, to: 523 }); tone(440, 0.2, 0.46, { type: "sawtooth", vol: 0.32, to: 196 }); },
  // The fusions: WOOPER's two notes, in the other one's voice
  arcper: () => run([523, 784, 1046, 784], 0.1, { type: "triangle", vol: 0.6 }),
  roper: () => { run([880, 1244, 988], 0.06, { type: "sawtooth", vol: 0.28 }); tone(1244, 0.2, 0.16, { to: 740, vol: 0.4 }); },
  krookoper: () => { tone(294, 0, 0.14, { type: "sawtooth", vol: 0.34, to: 247 }); tone(247, 0.16, 0.24, { type: "sawtooth", vol: 0.34, to: 165 }); },
  wailper: () => { tone(330, 0, 0.26, { type: "triangle", vol: 0.7, to: 392 }); tone(392, 0.24, 0.42, { type: "triangle", vol: 0.7, to: 262 }); },
  goleper: () => { tone(220, 0, 0.1); tone(262, 0.12, 0.1); tone(196, 0.24, 0.26); },
  gooper: () => { tone(392, 0, 0.14, { type: "triangle", vol: 0.6, to: 330 }); tone(330, 0.15, 0.3, { type: "triangle", vol: 0.6, to: 494 }); },
};
// A few have their real cry (PokeAPI/cries); if it can't load, the chiptune one plays instead
const CRY_FILES = { wishiwashi: 746, kyogre: 382, suicune: 245, pelipper: 279 }, cryBuf = {};
const cryFailed = {}, cryUntil = {};
function realCry(key) {
  const id = CRY_FILES[key];
  if (!id || cryFailed[key]) return false;
  // (one cry at a time for each Pokémon, so quick clicks don't pile them up)
  if (ac.currentTime < (cryUntil[key] || 0)) return true;
  cryBuf[key] ||= fetch(new URL(`../assets/cries/${id}.ogg`, import.meta.url))
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
    .then((b) => ac.decodeAudioData(b));
  const target = bus;
  cryBuf[key].then((buf) => {
    const s = ac.createBufferSource(), g = ac.createGain();
    s.buffer = buf; g.gain.value = 2;
    s.connect(g).connect(target); s.start();
    cryUntil[key] = ac.currentTime + buf.duration * 0.8;
  }, () => { cryFailed[key] = true; CRIES[key](); });
  return true;
}

const SOUNDS = {
  button:()=>tone(590,0,.065,{type:'sine',vol:.23,to:790}),
  // (a press: yes, a pick, no thanks, a switch, the card turning, and paper)
  confirm: () => { tone(784, 0, 0.05, { vol: 0.2 }); tone(1175, 0.055, 0.11, { vol: 0.2 }); },
  select: () => tone(988, 0, 0.05, { vol: 0.16, to: 1175 }),
  back: () => { tone(784, 0, 0.05, { vol: 0.17 }); tone(523, 0.055, 0.09, { vol: 0.17 }); },
  toggle: () => { hiss(0, 0.03, 3600, 1600, 0.2); tone(660, 0.02, 0.05, { type: "triangle", vol: 0.35 }); },
  flip: () => { hiss(0, 0.2, 900, 5200, 0.22, "bandpass"); tone(392, 0.03, 0.2, { type: "triangle", vol: 0.32, to: 784 }); tone(1175, 0.28, 0.12, { type: "triangle", vol: 0.28 }); },
  paper: () => { hiss(0, 0.07, 5200, 2600, 0.16, "bandpass"); hiss(0.06, 0.09, 3400, 5600, 0.12, "bandpass"); },
  trail:()=>run([523,784],.065,{type:'triangle',vol:.25}),
  stamp:()=>run([659,830,988,1318],.10,{type:'triangle',vol:.42}),
  text: () => tone(1180, 0, 0.03, { vol: 0.12 }),
  splash: (n = 6) => hiss(0, 0.18 + Math.min(n, 26) * 0.012, 2600, 260, 0.25 + Math.min(n, 26) * 0.012),
  bubble: () => tone(380, 0, 0.09, { type: "sine", vol: 0.5, to: 950 }),
  cry: (key) => realCry(key) || (CRIES[key] || CRIES.wooper)(),
  level: () => run([523, 659, 784, 1046], 0.07),
  shiny: () => { tone(1568, 0, 0.12, { type: "triangle", vol: 0.5 }); tone(2093, 0.1, 0.22, { type: "triangle", vol: 0.45 }); },
  evolving: () => run([392, 523, 392, 659, 392, 784], 0.09, { vol: 0.35 }),
  evolved: () => run([523, 523, 523, 659, 0, 784, 0, 1046, 1046], 0.1),
  mega: () => { hiss(0, 1.6, 400, 4200, 0.3, "bandpass"); run([262, 330, 392, 523, 659, 784, 1046, 1318], 0.19, { type: "triangle", vol: 0.45 }); tone(1568, 1.75, 0.9, { type: "triangle", vol: 0.5, to: 2093 }); tone(131, 1.75, 0.8, { vol: 0.4, to: 65 }); },
  stopped: () => tone(523, 0, 0.35, { to: 196 }),
  bite: () => { tone(988, 0, 0.05); tone(988, 0.08, 0.05); },
  caught: () => run([784, 659, 784, 1046], 0.09),
  surf: () => { hiss(0, 1.4, 500, 3200, 0.35, "bandpass"); hiss(0.9, 1.1, 3000, 300, 0.3); },
  thunder: () => { hiss(0, 0.12, 6000, 900, 0.5, "highpass"); hiss(0.25, 1.8, 420, 60, 0.7); },
  hatch: () => run([659, 784, 1046, 1318], 0.08, { type: "triangle", vol: 0.55 }),
  pop: () => tone(620, 0, 0.06, { vol: 0.3, to: 900 }),
  sonar: () => { tone(1480, 0, 0.16, { type: "sine", vol: 0.45, to: 1240 }); tone(1480, 0.2, 0.28, { type: "sine", vol: 0.15, to: 1240 }); },
  // (the way to the mountains: a knock on the signpost, footsteps through the pines, and there)
  knock: () => { tone(196, 0, 0.07, { type: "triangle", vol: 0.7, to: 120 }); hiss(0, 0.05, 1800, 500, 0.22); tone(247, 0.09, 0.08, { type: "triangle", vol: 0.45, to: 150 }); },
  cursor: () => tone(880, 0, 0.035, { vol: 0.09 }),
  walk: () => { for (let i = 0; i < 6; i++) { const at = 0.1 + i * 0.25; hiss(at, 0.1, 1500 - i % 2 * 400, 260, 0.34); hiss(at + 0.05, 0.09, 5200, 2200, 0.07, "bandpass"); } hiss(0.1, 1.7, 700, 2600, 0.12, "bandpass"); },
  valley: () => [392, 494, 587, 740, 988].forEach((f, i) => tone(f, i * 0.13, 1.5 - i * 0.12, { type: "sine", vol: 0.26 })),
  pondside: () => [587, 494, 392].forEach((f, i) => tone(f, i * 0.12, 0.7, { type: "sine", vol: 0.24 })),
  // (up through the clouds on somebody's back, wings beating, and down again)
  skyup: () => { tone(330, 0.05, 0.1, { to: 660 }); for (let i = 0; i < 5; i++) hiss(0.42 + i * 0.24, 0.17, 420, 1900, 0.3 - i * 0.03, "bandpass"); hiss(0.4, 1.6, 260, 4200, 0.3, "bandpass"); [392, 494, 587, 784, 988, 1175].forEach((f, i) => tone(f, 0.6 + i * 0.2, 0.55, { type: "sine", vol: 0.2 })); },
  // (somebody big coming down fast, and up again with a passenger)
  swoop: () => { hiss(0, 0.8, 500, 4200, 0.34, "bandpass"); tone(1175, 0, 0.7, { type: "triangle", vol: 0.18, to: 330 }); tone(620, 0.78, 0.08, { vol: 0.3, to: 990 }); hiss(0.82, 1.5, 3600, 420, 0.26, "bandpass"); },
  skydown: () => { hiss(0, 1.7, 4200, 300, 0.3, "bandpass"); [1175, 988, 784, 587, 494, 392].forEach((f, i) => tone(f, 0.05 + i * 0.2, 0.5, { type: "sine", vol: 0.18 })); tone(660, 1.95, 0.1, { to: 330 }); },
  hoot: () => { for (const at of [0, .24]) tone(410, at, .19, {type:"sine", vol:.22, to:310}); },
  rustle: () => { hiss(0, 0.14, 3800, 1900, 0.13, "bandpass"); hiss(0.07, 0.12, 5200, 2400, 0.08, "bandpass"); },
  drip: () => { tone(1180, 0, 0.07, { type: "sine", vol: 0.3, to: 1760 }); tone(880, 0.1, 0.09, { type: "sine", vol: 0.16, to: 1320 }); },
  northwind: () => { hiss(0, 2, 500, 3400, 0.26, "bandpass"); [784, 988, 1175, 1480, 1976].forEach((f, i) => tone(f, 0.12 + i * 0.1, 0.9, { type: "sine", vol: 0.22 })); },
  echo: () => tone(990, 0, 0.12, { type: "sine", vol: 0.2, to: 880 }),
  // (a wreck powering up and going out again, swimming into its hologram, and the way back to the water)
  power: () => { tone(55, 0, 0.7, { type: "sawtooth", vol: 0.32, to: 165 }); tone(110, 0.08, 0.75, { type: "triangle", vol: 0.4, to: 330 }); hiss(0, 0.28, 5200, 1800, 0.12, "bandpass"); [988, 1318, 1976].forEach((f, i) => tone(f, 0.36 + i * 0.07, 0.16, { type: "sine", vol: 0.24 })); },
  unpower: () => { tone(330, 0, 0.32, { type: "triangle", vol: 0.24, to: 82 }); tone(988, 0, 0.08, { type: "sine", vol: 0.12, to: 494 }); },
  warp: () => { hiss(0, 0.75, 300, 5200, 0.34, "bandpass"); tone(110, 0, 0.62, { type: "sawtooth", vol: 0.22, to: 880 }); [523, 784, 1046, 1568].forEach((f, i) => tone(f, 0.5 + i * 0.06, 0.34, { type: "triangle", vol: 0.34 })); },
  plunge: () => { hiss(0, 0.3, 3400, 300, 0.42); hiss(0.18, 1.1, 1600, 160, 0.34); for (let i = 0; i < 6; i++) tone(300 + i * 70, 0.34 + i * 0.08, 0.09, { type: "sine", vol: 0.3, to: 700 + i * 110 }); },
  dexopen: () => { hiss(0, 0.42, 420, 3600, 0.4); hiss(0.2, 0.34, 2800, 420, 0.2); hiss(0.27, 0.05, 4200, 1600, 0.34); tone(196, 0.27, 0.22, { type: "triangle", vol: 0.4, to: 392 }); [784, 988, 1318].forEach((f, i) => tone(f, 0.36 + i * 0.06, 0.09, { vol: 0.18 })); hiss(0.48, 0.5, 500, 5600, 0.28, "bandpass"); tone(220, 0.48, 0.5, { type: "triangle", vol: 0.3, to: 880 }); },
  dexshut: () => { hiss(0, 0.45, 5200, 500, 0.26, "bandpass"); tone(880, 0, 0.42, { type: "triangle", vol: 0.28, to: 220 }); hiss(0.46, 0.05, 3000, 900, 0.36); tone(147, 0.46, 0.14, { type: "triangle", vol: 0.45, to: 98 }); },
  // (the scenes between pages: a letter dropping and opening, brakes, a board humming by, the page falling
  // into characters, and a curtain going up; the trainer card out of the water, and the camera going down to it)
  letter: () => { for (let i = 0; i < 4; i++) hiss(i * 0.11, 0.09, 900, 420, 0.3 - i * 0.04, "bandpass"); tone(988, 0.46, 0.34, { type: "sine", vol: 0.2, to: 392 }); hiss(0.78, 0.09, 5200, 2200, 0.24, "bandpass"); hiss(0.9, 0.16, 2600, 6200, 0.2, "bandpass"); [784, 988, 1318].forEach((f, i) => tone(f, 1.02 + i * 0.07, 0.16, { type: "triangle", vol: 0.24 })); },
  brakes: () => { tone(82, 0, 0.5, { type: "sawtooth", vol: 0.24, to: 147 }); hiss(0, 0.5, 300, 1500, 0.24, "bandpass"); tone(1760, 0.46, 0.28, { type: "sawtooth", vol: 0.07, to: 1240 }); hiss(0.46, 0.34, 4800, 2200, 0.24, "bandpass"); tone(98, 0.8, 0.14, { type: "triangle", vol: 0.5, to: 55 }); },
  hum: () => { tone(110, 0, 0.9, { type: "sawtooth", vol: 0.16, to: 220 }); [659, 880, 1175, 1568, 1976].forEach((f, i) => tone(f, 0.1 + i * 0.13, 0.07, { vol: 0.12 })); hiss(0.6, 0.45, 600, 4200, 0.24, "bandpass"); },
  fizz: () => { for (let i = 0; i < 14; i++) tone(520 + ((i * 397) % 1500), i * 0.045, 0.035, { vol: 0.1 }); hiss(0.1, 0.8, 5200, 700, 0.16, "bandpass"); tone(262, 0.62, 0.4, { type: "sine", vol: 0.3, to: 784 }); },
  curtain: () => { hiss(0, 0.4, 500, 2600, 0.24, "bandpass"); [523, 659, 784, 659, 1046].forEach((f, i) => tone(f, 0.34 + i * 0.1, i === 4 ? 0.4 : 0.1, { vol: 0.2 })); tone(1318, 0.74, 0.4, { type: "triangle", vol: 0.2 }); },
  rise: () => { hiss(0, 0.4, 420, 3600, 0.4); hiss(0.2, 0.5, 2800, 300, 0.24); tone(294, 0.12, 0.5, { type: "triangle", vol: 0.32, to: 1175 }); tone(1568, 0.66, 0.24, { type: "triangle", vol: 0.24 }); },
  sink: () => { tone(1175, 0, 0.4, { type: "triangle", vol: 0.24, to: 294 }); hiss(0.36, 0.5, 3400, 260, 0.4); },
  // (up through every colour in the sky: the wind rising, a note for each, and the stars going by)
  climb: () => { hiss(0, 2.4, 260, 5200, 0.3, "bandpass"); [262, 330, 392, 523, 587, 784, 988, 1175].forEach((f, i) => tone(f, 0.2 + i * 0.27, 0.8, { type: "sine", vol: 0.2 })); for (let i = 0; i < 9; i++) tone(1760 + (i * 523) % 1300, 1.7 + i * 0.12, 0.16, { type: "triangle", vol: 0.1 }); hiss(2.35, 0.6, 3800, 300, 0.24, "bandpass"); },
  plunge: () => { hiss(0, 2.1, 5200, 280, 0.32, "bandpass"); [1175, 988, 784, 587, 523, 392, 330].forEach((f, i) => tone(f, 0.12 + i * 0.25, 0.7, { type: "sine", vol: 0.18 })); hiss(1.95, 0.5, 320, 1700, 0.26, "bandpass"); },
  glide: () => { hiss(0, 1.1, 300, 2200, 0.24, "bandpass"); [392, 494, 587, 784].forEach((f, i) => tone(f, 0.16 + i * 0.16, 0.7, { type: "sine", vol: 0.2 })); hiss(1.0, 0.12, 1400, 300, 0.3); },
  screen: () => { tone(70, 0, 0.12, { type: "triangle", vol: 0.5 }); tone(2200, 0.05, 0.3, { type: "sine", vol: 0.1, to: 3400 }); hiss(0.04, 0.18, 6000, 2400, 0.14, "highpass"); },
  screenoff: () => { tone(2600, 0, 0.2, { type: "sine", vol: 0.12, to: 200 }); tone(70, 0.16, 0.1, { type: "triangle", vol: 0.4 }); },
  // (and the small ones: paper into a tray or off into the sky, a stamp, a branch growing, two things joined)
  tray: () => { hiss(0, 0.16, 5200, 1800, 0.2, "bandpass"); tone(196, 0.42, 0.09, { type: "triangle", vol: 0.5, to: 110 }); tone(988, 0.5, 0.05, { vol: 0.14 }); tone(1318, 0.56, 0.1, { vol: 0.14 }); },
  mailoff: () => { hiss(0, 0.09, 5200, 2600, 0.16, "bandpass"); hiss(0.2, 0.4, 900, 5200, 0.26, "bandpass"); tone(523, 0.24, 0.32, { type: "sine", vol: 0.2, to: 1568 }); },
  thump: () => { tone(165, 0.17, 0.09, { type: "triangle", vol: 0.7, to: 82 }); hiss(0.17, 0.06, 1800, 500, 0.26); },
  branch: () => [392, 494, 587, 784, 988].forEach((f, i) => tone(f, i * 0.085, 0.09, { type: "triangle", vol: 0.32 })),
  link: () => { hiss(0, 0.14, 3400, 1600, 0.14, "bandpass"); tone(784, 0.3, 0.05, { vol: 0.2 }); tone(1046, 0.34, 0.18, { type: "triangle", vol: 0.34 }); },
  whale: () => { tone(98, 0, 1.3, { type: "triangle", vol: 0.7, to: 147 }); tone(147, 1.1, 1.6, { type: "triangle", vol: 0.6, to: 104 }); },
};
// (one plain note, as high as it's asked for)
// (the tower's bell striking, js/evolve-town.js: a low one, with the uneven overtones a bell has; and TAUROS trotting)
SOUNDS.bell = () => [[0.5, 0.5, 2.6], [1, 0.42, 2.2], [1.19, 0.26, 1.5], [1.5, 0.16, 1.1], [2, 0.24, 0.9], [2.74, 0.08, 0.5]].forEach(([k, vol, long]) => tone(165 * k, 0, long, { type: "sine", vol }));
// (a firework: up off the roof, the bang a long way off, and the crackle after it)
SOUNDS.lift = (low) => { tone(low ? 98 : 131, 0, 0.12, { type: "sine", vol: 0.42, to: 55 }); if (!low) hiss(0.04, 0.85, 700, 3000, 0.05, "bandpass"); };
SOUNDS.burst = (big = 1) => { tone(92 / big, 0, 0.42, { type: "sine", vol: 0.62, to: 34 }); hiss(0, 0.09, 2600, 700, 0.3); hiss(0.05, 0.7 * big, 620, 90, 0.34); };
SOUNDS.crackle = () => { for (let i = 0; i < 12; i++) hiss(i * 0.055 + (i % 3) * 0.013, 0.02, 6200 - i * 130, 3800, 0.1, "bandpass"); };
SOUNDS.hoof = () => { hiss(0, 0.06, 900, 180, 0.35); hiss(0.1, 0.05, 700, 160, 0.25); };
SOUNDS.note = (f = 523) => { tone(f, 0, 0.5, { type: "triangle", vol: 0.42 }); tone(f * 2, 0, 0.22, { type: "sine", vol: 0.14 }); };
// (the same sound at most every `gap` milliseconds, so a downpour of splashes stays a patter)
const GAP = { power:260,unpower:200,rustle:190,cursor:60,drip:120, button:90,trail:110,stamp:350, text: 55, splash: 140, bubble: 90, lift: 90, burst: 70, crackle: 260, cry: 250, pop: 80 };

// (nothing until a click or key press has started the sound; until then ac is null)
export function sfx(name, arg, pan = 0) {
  if(!cues && ['button','confirm','select','back','toggle','flip','paper','stamp','trail','cursor'].includes(name))return;
  if (!on || !ac || document.hidden || !SOUNDS[name]) return;
  const now = performance.now();
  if (now - (last[name] || 0) < (GAP[name] || 0)) return;
  last[name] = now;
  if (pan && Number.isFinite(pan) && ac.createStereoPanner) {
    bus = ac.createStereoPanner();
    bus.pan.value = Math.max(-1, Math.min(1, pan)) * .72;
    bus.connect(effects);
  }
  try { SOUNDS[name](arg); } finally { bus = effects; }
  if (air && levels.effects && !["cursor","trail","select","toggle"].includes(name)) {
    const gain = air.gain.gain, t = ac.currentTime;
    gain.cancelScheduledValues(t);
    gain.setTargetAtTime(.48, t, .035);
    gain.setTargetAtTime(1, t + .23, .26);
  }
}

// A few notes ahead of time, for the band in the cave: [high, when, long, {type, vol, to}], or with a list for
// how high, a hiss between those two
export function music(notes) {
  if (!on || !ac || document.hidden) return;
  for (const [f, at, long, o = {}] of notes) Array.isArray(f) ? hiss(at, long, f[0], f[1], o.vol, o.type || "highpass") : tone(f, at, long, o);
}

let air, habitat, effects, filter, bus, depth = 0, mountains = false;
const pond = document.querySelector("[data-pond]");
const pause = document.querySelector("[data-pause]");
const levels = { effects: .85, habitat: .65 };
for (const key in levels) {
  try {
    const value = localStorage.getItem("mix-" + key);
    if (value !== null && +value >= 0 && +value <= 1) levels[key] = +value;
  } catch {}
}
export function waterDepth(d) {
  if (d === depth || (d && depth && Math.abs(d - depth) < .01)) return;
  depth = Math.max(0, Math.min(1, d));
  refresh();
}
export function ambience(want) {
  mountains = want;
  refresh();
}
function cutoff() { return depth ? 4500 - 3450 * depth : 20000; }
function refresh() {
  if (!ac) return;
  const t = ac.currentTime;
  filter.frequency.setTargetAtTime(cutoff(), t, .18);
  if (!on || (lent.size && !saved) || document.hidden || !levels.habitat || (!pond && !depth) || pause?.dataset.state === "paused") {
    if (air) {
      clearTimeout(air.timer);
      air.gain.gain.cancelScheduledValues(t);
      air.gain.gain.setTargetAtTime(0, t, .035);
      air.nodes.forEach(node => node.stop(t + .2));
      air = null;
    }
    return;
  }
  if (!air) {
    const gain = ac.createGain();
    gain.gain.value = 0; gain.gain.setTargetAtTime(1, t, .55); gain.connect(habitat);
    air = { gain, nodes: [], layers: [] };
    // Independently breathing shoreline, canopy, rain and deep current.
    for (const [freq, speed, sway] of [[540,.77,.22],[1250,.59,.083],[3800,1,.37],[155,.46,.057]]) {
      const src = ac.createBufferSource(), band = ac.createBiquadFilter(), level = ac.createGain();
      const wave = ac.createOscillator(), amount = ac.createGain(), swell = ac.createGain();
      src.buffer = noise; src.loop = true; src.playbackRate.value = speed;
      band.frequency.value = freq; band.type = freq > 600 ? "bandpass" : "lowpass";
      level.gain.value = 0; wave.frequency.value = sway; amount.gain.value = .38;
      wave.connect(amount).connect(swell.gain);
      src.connect(band).connect(swell).connect(level).connect(gain);
      src.start(t, Math.random()); wave.start();
      air.nodes.push(src, wave); air.layers.push(level.gain);
    }
    const detail = () => {
      const night = (mountains ? document.documentElement.dataset.vale : document.documentElement.dataset.time) === "night";
      bus = gain;
      if (depth) tone(380, 0, .105, {type:"sine",vol:.073,to:670});
      else if (night) {
        for (let i=0;i<3;i++) tone(3950,i*.086,.047,{type:"sine",vol:.046,to:4300});
      } else if (mountains) tone(2240,0,.16,{type:"sine",vol:.067,to:3200});
      else hiss(0,.55,920,320,.23);
      bus = effects;
      air.timer = setTimeout(detail, 9200 + Math.random()*14800);
    };
    air.timer = setTimeout(detail, 2800);
  }
  const wet = /rain|storm|drizzle/.test(pond?.dataset.weather || "");
  const mix = depth ? [.26*(1-depth),0,0,.52+.42*depth] :
    [mountains ? .42 : .28, mountains ? .14 : .069, wet ? .125 : 0, .08];
  air.layers.forEach((layer,i) => layer.setTargetAtTime(mix[i], t, .43));
}
document.addEventListener("visibilitychange", refresh);
for (const node of [pause,pond]) if (node) new MutationObserver(refresh).observe(node,
  {attributes:true,attributeFilter:["data-state","data-weather"]});
export const soundOn = () => on;
export function borrow(who) {
  if (muted) return false;
  lent.add(who);
  const was = on; on = true;
  if (navigator.userActivation?.hasBeenActive !== false) wake();
  if (out) out.gain.value = loud();
  if (!was) { label(); document.dispatchEvent(new Event("soundchange")); }
  return true;
}
export function giveBack(who) {
  if (!lent.delete(who) || lent.size) return;
  const was = on; on = saved && !muted;
  if (out) out.gain.setTargetAtTime(loud(), ac.currentTime, 0.02);
  if (was !== on) { label(); document.dispatchEvent(new Event("soundchange")); }
  refresh();
}
// Where the songs plug in, once the browser lets anything be heard
export const now = () => ({ ac, desk: effects });
export const ready = () => new Promise((r) => { const f = () => r(now()); if (ac && ac.state === "running") f(); else waiting.push(f); });
export const audible = () => on && !!ac && ac.state === "running";
export function setSound(next) {
  if (lent.size || (muted && document.documentElement.dataset.town)) {
    on = !!next; muted = !on;
    try { muted ? sessionStorage.setItem("prank-mute", "1") : sessionStorage.removeItem("prank-mute"); } catch { /* storage blocked */ }
    if (muted) lent.clear();
    if (on) wake();
    if (out) out.gain.value = loud();
    refresh(); label(); document.dispatchEvent(new Event("soundchange"));
    return;
  }
  on = saved = !!next; muted = false;
  try { on ? localStorage.setItem("sound", "on") : localStorage.removeItem("sound"); } catch { /* storage blocked */ }
  if(out)out.gain.value=loud();
  if (on && wake()) sfx("pop");
  refresh();
  label();
  document.dispatchEvent(new Event("soundchange"));
}
function label() {
  for (const b of document.querySelectorAll("[data-sound]")) {
    b.setAttribute("aria-pressed", String(on));
    b.setAttribute("aria-label", on ? "Turn sound off" : "Turn sound on");
  }
}
for (const b of document.querySelectorAll("[data-sound]")) b.addEventListener("click", () => setSound(!on));
label();

const options=document.getElementById('links');
if(options){
 const group=document.createElement('div');
 group.className='menu__sound';
 const button=document.createElement('button');
 button.type='button';
 button.className='cue-toggle';
 const describe=()=>{
  button.setAttribute('aria-pressed',String(cues));
  button.innerHTML='Button sounds <b>'+(cues?'On':'Off')+'</b>';
 };
 button.onclick=()=>{
  cues=!cues;
  try{localStorage.setItem('pond-ui-sounds',cues?'on':'off')}catch{}
  describe();
 };
 describe();
 group.append(button);
 for (const key in levels) {
   const label = document.createElement("label"), slider = document.createElement("input");
   label.className = "mix-control";
   label.textContent = key === "effects" ? "Effects" : "Ambience";
   slider.type = "range"; slider.value = Math.round(levels[key]*100);
   const fill = () => slider.style.setProperty("--at", slider.value + "%");
   fill();
   slider.oninput = () => {
     fill();
     levels[key] = slider.valueAsNumber / 100;
     try { localStorage.setItem("mix-" + key, levels[key]); } catch {}
     if (ac) {
       (key === "effects" ? effects : habitat).gain.setTargetAtTime(levels[key],ac.currentTime,.02);
       refresh();
     }
   };
   label.append(slider); group.append(label);
 }
 options.append(group);
}
