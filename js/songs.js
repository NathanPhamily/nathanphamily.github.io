// The two tunes in the secret (js/austin.js), for a small brass band: no words, no recordings, only notes and a little noise.
// Both are out of copyright in the US, and written out here from the old pages themselves:
//   eyes     "The Eyes of Texas" goes to the tune of "Levee Song", from its chorus in Carmina Princetonia, 1894
//   victors  "The Victors", Louis Elbel, 1898: the last strain of the band's solo cornet part, 1899
// The bass and the drum under them are this site's own. js/sound.js lends them the speaker and takes it back
import * as sound from "./sound.js";

const { pow, min, max, sqrt } = Math;
const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const pitch = (n) => 440 * pow(2, (STEP[n[0]] + (n[1] === "b" ? -1 : n[1] === "#" ? 1 : 0) + 12 * (+n.at(-1) + 1) - 69) / 12);

// beat: a quarter note, in seconds. tune: each note and how many of those it lasts, "-" for a rest. bass: a bar each, its two notes
const SONGS = {
  eyes: { beat: 0.35, tune: "G4 1.5 D4 .5 G4 .75 D4 .25 G4 .75 A4 .25 | B4 2 G4 2 | C5 1.5 C5 .5 G4 1 A4 1 | B4 2 - 2 | G4 1.5 D4 .5 G4 .75 D4 .25 G4 .75 A4 .25 | B4 2 G4 1.5 G4 .5 | A4 1.5 A4 .5 A4 1 B4 1 | A4 3",
    bass: "G2 D3 G2 D3 C3 G2 G2 D3 G2 D3 G2 E3 A2 E3 D3 D2", chord: "GBD GBD CEG GBD GBD GBD ACE DFA" },
  victors: { beat: 0.2, tune: "C5 4 | Ab4 2 Bb4 2 | C5 2 Ab4 2 | Bb4 2 C5 2 | Db5 4 | Bb4 2 C5 2 | Db5 2 Bb4 2 | C5 2 Db5 2 | Eb5 4 | F5 3.5 C5 .5 | C5 2 Db5 2 | Ab4 2 Bb4 2 | C5 2 Eb5 2 | C5 3 Bb4 1 | Ab4 3",
    bass: "Ab2 Eb3 Ab2 Eb2 Ab2 Eb3 Eb2 Ab2 Bb2 Eb2 G2 Eb2 Bb2 Eb2 Eb2 G2 Ab2 Gb2 F2 C3 Bb2 F2 Db3 E2 Eb2 C3 Eb2 Bb2 Ab2 Ab2" },
};
// [how high, from which beat, for how many, whose voice]
function score(name) {
  const S = SONGS[name], list = []; let at = 0;
  const words = S.tune.replace(/\|/g, "").trim().split(/\s+/);
  for (let i = 0; i < words.length; i += 2) { const long = +words[i + 1]; if (words[i] !== "-") list.push([pitch(words[i]), at, long, "lead"]); at += long; }
  S.bass.split(" ").forEach((n, i) => { if (i * 2 < at) { list.push([pitch(n), i * 2, 0.9, "bass"]); list.push([0, i * 2 + 1, 0.3, "snare"]); list.push([pitch(n) * 2, i * 2 + 1, 0.45, "off"]); } });
  return { list: list.sort((a, b) => a[1] - b[1]), long: at, beat: S.beat };
}
// (how loud, how bright, and how strong each overtone is: a cornet, a tuba and a horn)
const VOICE = { lead: [0.4, 6, [1, 0.8, 0.62, 0.42, 0.28, 0.16, 0.1, 0.05]], bass: [0.66, 5, [1, 0.6, 0.34, 0.16, 0.07]], off: [0.13, 4, [1, 0.5, 0.26, 0.1]] };
const waves = new WeakMap();
function reed(ac, who) {
  if (!waves.has(ac)) waves.set(ac, {});
  const kept = waves.get(ac), h = VOICE[who][2];
  return kept[who] ||= ac.createPeriodicWave(new Float32Array(h.length + 1), new Float32Array([0, ...h]));
}

// Writes a song out onto any audio clock (a real one, or one that only makes a file): from beat `from`, starting
// at `t0`. down: it slows, sinks and stops dead in the middle of a note that many seconds later
const hisses = new WeakMap();
function hissing(ac) {
  if (!hisses.has(ac)) { const b = ac.createBuffer(1, ac.sampleRate * 0.2, ac.sampleRate), d = b.getChannelData(0); for (let i = 0, v = 0; i < d.length; i++) { if (i % 6 === 0) v = Math.random() * 2 - 1; d[i] = v; } hisses.set(ac, b); }
  return hisses.get(ac);
}
export function lay(ac, to, name, t0, { from = 0, down = 0 } = {}) {
  const { list, long, beat } = score(name), nodes = [], K = 0.42;
  // How fast it's going s seconds in (1, or running down), and when it gets to a beat
  const pace = (s) => (down ? max(0.05, 1 - (2 * K * s) / down) : 1);
  const when = (b) => { const s = (b - from) * beat; if (!down) return s; const r = 1 - (4 * K * s) / down; return r < 0 ? Infinity : ((1 - sqrt(r)) * down) / (2 * K); };
  for (const [f, b, n, who] of list) {
    if (b + n <= from + 0.05) continue;
    const s = max(0, when(b)), e = down ? min(down, when(b + n * 0.92)) : when(b + n * 0.92); if (s >= (down || Infinity)) break;
    const g = ac.createGain(), t = t0 + s, end = t0 + e; g.connect(to);
    let o;
    if (who === "snare") { o = ac.createBufferSource(); o.buffer = hissing(ac); g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.09); }
    else {
      const [vol] = VOICE[who]; o = ac.createOscillator(); o.setPeriodicWave(reed(ac, who));
      // (sinking as it slows, like a tape)
      if (down) { const c = new Float32Array(12); for (let i = 0; i < 12; i++) c[i] = f * pow(pace(s + ((e - s) * i) / 11), 0.8); o.frequency.setValueCurveAtTime(c, t, max(0.02, e - s)); } else o.frequency.value = f;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.022); g.gain.linearRampToValueAtTime(vol * (who === "lead" ? 0.62 : 0.4), t + min(e - s, 0.16) * 0.95);
      if (e - s > 0.2) g.gain.setValueAtTime(vol * (who === "lead" ? 0.62 : 0.4), end - 0.03);
      g.gain.linearRampToValueAtTime(0, end + 0.005);
    }
    if (who === "snare") o.connect(g);
    else { const lid = ac.createBiquadFilter(); lid.frequency.setValueAtTime(f * 1.4, t); lid.frequency.setTargetAtTime(f * VOICE[who][1], t, 0.025); lid.frequency.setTargetAtTime(f * VOICE[who][1] * 0.55, t + 0.1, 0.16); o.connect(lid).connect(g); }
    o.start(t); o.stop(who === "snare" ? t + 0.1 : end + 0.02); nodes.push(o);
  }
  return { nodes, long: down || (long - from) * beat };
}

/* ---------- Out loud ---------- */
let turn = 0, on = null, over = 0;
function start(me, name, opt, ac, desk) {
  const gain = ac.createGain(); gain.connect(desk);
  const t0 = ac.currentTime + 0.03, { nodes, long } = lay(ac, gain, name, t0, opt);
  on = { me, name, gain, nodes, t0, ac, from: opt.from || 0, down: opt.down };
  clearTimeout(over); over = setTimeout(() => { if (on?.me === me) { on = null; sound.giveBack("song"); } }, (long + 0.15) * 1000);
}
// It starts when the browser lets it: at once, or at their first tap, from where it would have got to by then
export async function sing(name, { from = 0 } = {}) {
  if (!SONGS[name]) return;
  hush(); const me = turn, asked = performance.now();
  if (!sound.borrow("song")) return;
  const { ac, desk } = await sound.ready();
  if (me !== turn) return;
  const { long, beat } = score(name), at = from + (performance.now() - asked > 150 ? (performance.now() - asked) / 1000 / beat : 0);
  if (at > long - 4 || document.hidden) { sound.giveBack("song"); return; }
  start(me, name, { from: at }, ac, desk);
}
export const playing = () => !!on;
export function hush() {
  turn++; clearTimeout(over);
  if (on) { const { gain, nodes, ac } = on, t = ac.currentTime; gain.gain.setValueAtTime(gain.gain.value, t); gain.gain.linearRampToValueAtTime(0, t + 0.02); for (const n of nodes) try { n.stop(t + 0.03); } catch { /* done already */ } on = null; }
  sound.giveBack("song");
}
// The batteries going: whatever's playing slows down and dies mid-note
export function windDown(long = 1.7) {
  if (!on || on.down) return;
  const { name, ac, t0, from } = on, at = from + max(0, ac.currentTime - t0) / SONGS[name].beat, { desk } = sound.now();
  hush(); if (sound.borrow("song")) start(turn, name, { from: at, down: long }, ac, desk);
}
document.addEventListener("soundchange", () => { if (on && !sound.soundOn()) hush(); });
addEventListener("pagehide", hush);
document.addEventListener("visibilitychange", () => { if (document.hidden) hush(); });
