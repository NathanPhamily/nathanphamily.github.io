// Little chiptune sounds, made on the spot with WebAudio (no sound files). Off until the speaker
// button turns them on; that choice is kept in localStorage ("sound"), and nothing else is
let ac = null, out = null, noise = null;
let on = false;
try { on = localStorage.getItem("sound") === "on"; } catch { /* storage blocked */ }
let cues=true;
try { cues=localStorage.getItem('pond-ui-sounds')!=='off' } catch {}
const last = {};

function wake() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ac = new AC();
    out = ac.createGain();
    out.gain.value = 0.16;
    out.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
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
  o.connect(g).connect(out);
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
  s.connect(f).connect(g).connect(out);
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
  pelipper: () => { tone(660, 0, 0.12, { to: 520 }); tone(520, 0.14, 0.2, { to: 700 }); },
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
  cryBuf[key].then((buf) => {
    const s = ac.createBufferSource(), g = ac.createGain();
    s.buffer = buf; g.gain.value = 2;
    s.connect(g).connect(out); s.start();
    cryUntil[key] = ac.currentTime + buf.duration * 0.8;
  }, () => { cryFailed[key] = true; CRIES[key](); });
  return true;
}

const SOUNDS = {
  button:()=>tone(590,0,.065,{type:'sine',vol:.23,to:790}),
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
  echo: () => tone(990, 0, 0.12, { type: "sine", vol: 0.2, to: 880 }),
  whale: () => { tone(98, 0, 1.3, { type: "triangle", vol: 0.7, to: 147 }); tone(147, 1.1, 1.6, { type: "triangle", vol: 0.6, to: 104 }); },
};
// (the same sound at most every `gap` milliseconds, so a downpour of splashes stays a patter)
const GAP = { button:90,trail:110,stamp:350, text: 55, splash: 140, bubble: 90, cry: 250, pop: 80 };

// (nothing until a click or key press has started the sound; until then ac is null)
export function sfx(name, arg) {
  if(!cues && ['button','stamp','trail'].includes(name))return;
  if (!on || !ac || document.hidden || !SOUNDS[name]) return;
  const now = performance.now();
  if (now - (last[name] || 0) < (GAP[name] || 0)) return;
  last[name] = now;
  SOUNDS[name](arg);
}
export const soundOn = () => on;
export function setSound(next) {
  on = !!next;
  try { on ? localStorage.setItem("sound", "on") : localStorage.removeItem("sound"); } catch { /* storage blocked */ }
  if(out)out.gain.value=on ? .16 : 0;
  if (on && wake()) sfx("pop");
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
 const button=document.createElement('button');
 button.type='button';
 button.className='cue-toggle';
 const describe=()=>{
  button.setAttribute('aria-pressed',String(cues));
  button.textContent='Button sounds · '+(cues?'On':'Off');
 };
 button.onclick=()=>{
  cues=!cues;
  try{localStorage.setItem('pond-ui-sounds',cues?'on':'off')}catch{}
  describe();
 };
 describe();
 options.append(button);
}
