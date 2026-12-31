// The speaker button and everything behind it. The sounds themselves are made in js/foley.js. Off until the speaker
// button turns them on; that choice is kept in localStorage ("sound"), and nothing else is
import { foley, outdoors } from "./foley.js";

let ac = null, out = null, noise = null, kit = null;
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
    // (nothing ever jumps out: however much goes off at once, it leans on this first)
    const calm = ac.createDynamicsCompressor();
    calm.threshold.value = -16; calm.ratio.value = 5; calm.attack.value = 0.004; calm.release.value = 0.22;
    const back = ac.createGain(); back.gain.value = 0.5;
    out.connect(calm).connect(back).connect(ac.destination);
    effects = ac.createGain(); habitat = ac.createGain(); filter = ac.createBiquadFilter();
    effects.gain.value = levels.effects;
    habitat.gain.value = levels.habitat;
    filter.frequency.value = cutoff();
    effects.connect(filter).connect(out);
    habitat.connect(out);
    room = ac.createGain(); room.gain.value = depth ? 0.5 : 0.22;
    effects.connect(room).connect(outdoors(ac)).connect(filter);
    kit = foley(ac, effects);
    kit.tune();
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

// A few have their real cry (PokeAPI/cries); if it can't load, the one made here plays instead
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
  const target = to;
  cryBuf[key].then((buf) => {
    const s = ac.createBufferSource(), g = ac.createGain();
    s.buffer = buf; g.gain.value = 2;
    s.connect(g).connect(target); s.start();
    cryUntil[key] = ac.currentTime + buf.duration * 0.8;
  }, () => { cryFailed[key] = true; kit.CRIES[key](); });
  return true;
}

// (the same sound at most every `gap` milliseconds, so a downpour of splashes stays a patter)
const GAP = { power:260,unpower:200,rustle:190,cursor:60,drip:120, button:90,trail:110,stamp:350, text: 55, splash: 140, bubble: 90, lift: 90, burst: 70, crackle: 260, cry: 250, pop: 80 };

// (nothing until a click or key press has started the sound; until then ac is null)
export function sfx(name, arg, pan = 0, pace = 1) {
  if(!cues && ['button','confirm','select','back','toggle','flip','paper','stamp','trail','cursor'].includes(name))return;
  if (!on || !ac || document.hidden || !kit.SOUNDS[name]) return;
  const now = performance.now();
  if (now - (last[name] || 0) < (GAP[name] || 0)) return;
  last[name] = now;
  if (pan && Number.isFinite(pan) && ac.createStereoPanner) {
    to = ac.createStereoPanner();
    to.pan.value = Math.max(-1, Math.min(1, pan)) * .72;
    to.connect(effects);
  } else to = effects;
  kit.through(to);
  try { if (name !== "cry" || !realCry(arg)) kit.play(name, arg, pace); } finally { kit.through(); }
  if (air && levels.effects && !["cursor","trail","select","toggle"].includes(name)) {
    const gain = air.gain.gain, t = ac.currentTime;
    gain.cancelScheduledValues(t);
    gain.setTargetAtTime(.48, t, .035);
    gain.setTargetAtTime(1, t + .23, .26);
  }
}

// A few notes ahead of time, for the band in the cave: [high, when, long, what plays it, how loud]
export function music(notes) {
  if (!on || !ac || document.hidden) return;
  for (const [f, at, long, who, vol] of notes) kit[who](f, at, long, vol);
}

let air, habitat, effects, filter, room, to, depth = 0, mountains = false;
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
  room.gain.setTargetAtTime(depth ? .5 : .22, t, .18);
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
      kit.through(gain);
      if (depth) kit.drops(0, .5, 4, 320, 620, .08);
      else if (night) for (let i=0;i<3;i++) kit.chirp(i*.13, .1, [4000,4150,4050], .035, 44);
      else if (mountains) { kit.chirp(0, .16, [2240,3200,2900], .06); kit.chirp(.2, .12, [2900,2500], .05); }
      else kit.wind(0, .9, 700, 380, .2);
      kit.through();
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
