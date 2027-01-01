// What the championship sounds like (js/bowl.js): a real crowd, whistle, drumline, hits and fireworks (assets/bowl, made
// with ElevenLabs), and the winner's own song, played by a brass band that's made on the spot. Works on any audio clock,
// so a check can write the whole game to a file
import { foley, outdoors } from "./foley.js";

const { min, max, sin, pow, floor, random } = Math;
const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = (n) => STEP[n[0]] + (n[1] === "b" ? -1 : n[1] === "#" ? 1 : 0) + 12 * (+n.at(-1) + 1), hz = (m) => 440 * pow(2, (m - 69) / 12);

/* ---------- The recordings ---------- */
// (how much each is turned up, so they're all about as loud as each other)
const LOUD = { roar: 1.3, crowd: 3.2, whistle: 3, lights: 2.2, thud: 1.2, boom: 4.5, crack: 1.1, drums: 1.7, gasp: 7, catch: 3.6, step: 4, throw: 1.7 };
export const tape = {};
let coming = null;
export const load = () => coming ||= (async () => {
  const room = new OfflineAudioContext(1, 1, 44100), got = tape;
  await Promise.all(Object.keys(LOUD).map(async (n) => { try { const r = await fetch(new URL(`../assets/bowl/${n}.mp3`, import.meta.url)); if (r.ok) got[n] = await room.decodeAudioData(await r.arrayBuffer()); } catch { /* that one stays quiet */ } }));
  if (!got.crowd) coming = null; // (none of it came: it can be asked for again)
  return got;
})();

/* ---------- The winner's song ---------- */
// The same two tunes as the rest of the site, both out of copyright in the US: "The Victors", Louis Elbel, 1898 (its last
// strain), and "The Eyes of Texas", to the tune of "Levee Song", 1894. beat: in seconds. tune: each note, and for how many
// beats. bass: two notes to a bar of four. chord: what the band plays under each bar. end: the last chord of all
const SONGS = {
  mi: { beat: 0.2, tune: "C5 4 Ab4 2 Bb4 2 C5 2 Ab4 2 Bb4 2 C5 2 Db5 4 Bb4 2 C5 2 Db5 2 Bb4 2 C5 2 Db5 2 Eb5 4 F5 3.5 C5 .5 C5 2 Db5 2 Ab4 2 Bb4 2 C5 2 Eb5 2 C5 3 Bb4 1 Ab4 4",
    bass: "Ab2 Eb3 Ab2 Eb2 Ab2 Eb3 Eb2 Ab2 Bb2 Eb2 G2 Eb2 Bb2 Eb2 Eb2 G2 Ab2 Gb2 F2 C3 Bb2 F2 Db3 E2 Eb2 C3 Eb2 Bb2 Ab2 Ab2",
    chord: "AbCEb AbCEb AbCEb EbGBb EbGBbDb EbGBb EbGBbDb EbGBb AbCEb FAC BbDbF DbFAb AbCEb EbGBbDb AbCEb", end: "Ab2 Ab3 Eb4 Ab4 C5 Ab5" },
  tx: { beat: 0.35, tune: "G4 1.5 D4 .5 G4 .75 D4 .25 G4 .75 A4 .25 B4 2 G4 2 C5 1.5 C5 .5 G4 1 A4 1 B4 2 - 2 G4 1.5 D4 .5 G4 .75 D4 .25 G4 .75 A4 .25 B4 2 G4 1.5 G4 .5 A4 1.5 A4 .5 A4 1 B4 1 A4 4",
    bass: "G2 D3 G2 D3 C3 G2 G2 D3 G2 D3 G2 E3 A2 E3 D3 D2", chord: "GBD GBD CEG GBD GBD GBD AC#E DF#AC", end: "G2 G3 D4 G4 B4 G5" },
};
// (a cornet, a trombone, a tuba and a piccolo: how strong each overtone is, how bright they open, where they ring)
const VOICE = { cornet: [[1, 0.9, 0.8, 0.62, 0.48, 0.34, 0.24, 0.16, 0.1, 0.06], 6.5, 1250], bone: [[1, 0.95, 0.75, 0.5, 0.34, 0.2, 0.12, 0.07], 6, 560], tuba: [[1, 0.7, 0.42, 0.22, 0.1, 0.05], 4.5, 240], pic: [[1, 0.22, 0.06], 4, 2400] };
function band(ac, to, k, tape, who, t0, mine = () => true) {
  const S = SONGS[who], beat = S.beat, waves = {}, seats = {};
  const seat = (kind, pan) => seats[kind + pan] ||= (() => { const horn = ac.createBiquadFilter(), side = ac.createStereoPanner(); horn.type = "peaking"; horn.frequency.value = VOICE[kind][2]; horn.gain.value = 5; horn.Q.value = 0.8; side.pan.value = pan; horn.connect(side).connect(to); return horn; })();
  // One of them, playing one note: two or three players, never quite together or quite in tune
  function blow(kind, m, at, long, vol, players = 2, pan = 0) {
    const [h, open] = VOICE[kind], f = hz(m), wave = waves[kind] ||= ac.createPeriodicWave(new Float32Array(h.length + 1), new Float32Array([0, ...h]));
    const lid = ac.createBiquadFilter(), t = t0 + at;
    lid.frequency.setValueAtTime(f * 1.3, t); lid.frequency.linearRampToValueAtTime(f * open, t + 0.045); lid.frequency.setTargetAtTime(f * open * 0.6, t + 0.07, 0.14); lid.connect(seat(kind, pan));
    for (let i = 0; i < players; i++) {
      const o = ac.createOscillator(), g = ac.createGain(), s = t + random() * 0.014, e = max(s + 0.07, t + long); o.setPeriodicWave(wave); o.frequency.value = f;
      const off = (i - (players - 1) / 2) * 9 + (random() - 0.5) * 5; o.detune.setValueAtTime(off - 45, s); o.detune.linearRampToValueAtTime(off, s + 0.035);
      if (long > 0.45 && kind !== "tuba") for (let q = 0.22; q < long - 0.05; q += 0.09) o.detune.linearRampToValueAtTime(off + sin(q * 34 + i) * 9, s + q);
      g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(vol / players, s + 0.022); g.gain.setTargetAtTime((vol / players) * 0.72, s + 0.03, 0.07); g.gain.setTargetAtTime(0, e - 0.03, 0.022);
      o.connect(g).connect(lid); o.start(s); o.stop(e + 0.14);
    }
  }
  const drum = (at, vol, rate = 1) => { if (!tape.drums) { k.snare(0, at, 0.1, vol * 0.4); return; } const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = tape.drums; s.playbackRate.value = rate; g.gain.setValueAtTime(vol * LOUD.drums, t0 + at); g.gain.setTargetAtTime(0, t0 + at + 0.11, 0.03); s.connect(g).connect(to); s.start(t0 + at, 0.055, 0.26); };
  const high = ac.sampleRate * 0.4, crash = (at, vol) => { k.tap(at, min(high, 7000), 0.05, vol); k.grains(at, 1.3, 46, min(high * 0.5, 5200), min(high, 12500), vol * 0.3, 0.03); k.wash(at, 1.2, min(high, 9000), min(high * 0.5, 4200), vol * 0.22); };
  const big = (at, vol) => k.thud(58, at, vol, 0.24);
  const words = S.tune.split(" "), chords = S.chord.split(" ").map((c) => c.match(/[A-G][b#]?/g).map((n) => midi(n + "4") % 12)), play = [];
  let at = 0; for (let i = 0; i < words.length; i += 2) { if (words[i] !== "-" && mine(at)) play.push([midi(words[i]), at, +words[i + 1]]); at += +words[i + 1]; }
  const under = (m, chord, skip = 2) => { let n = m - skip; while (!chord.includes(((n % 12) + 12) % 12)) n--; return n; };
  for (const [m, b, n] of play) {
    const chord = chords[min(chords.length - 1, floor(b / 4))], long = n * beat * (n > 1 ? 0.93 : 0.84), s = b * beat, two = under(m, chord), three = under(two, chord, 1);
    blow("cornet", m, s, long, 0.42, 3, -0.15); blow("cornet", two, s, long, 0.22, 2, 0.25); blow("bone", three, s, long, 0.2, 2, 0.1); if (n >= 1) blow("pic", m + 12, s, long, 0.05, 1, 0.35);
  }
  S.bass.split(" ").forEach((n, i) => {
    const b = i * 2, chord = chords[min(chords.length - 1, floor(b / 4))], m = midi(n); if (b >= at || !mine(b)) return;
    blow("tuba", m, b * beat, beat * 1.25, 0.46, 2); big(b * beat, i % 2 ? 0.34 : 0.5);
    for (const q of [56, 61]) blow("bone", under(q, chord, 0), (b + 1) * beat, beat * 0.5, 0.11, 1, -0.3);
    drum((b + 1) * beat, 0.3); if (i % 4 === 3) { drum((b + 1.5) * beat, 0.2, 1.06); drum((b + 1.75) * beat, 0.24, 1.06); } if (i % 8 === 0) crash(b * beat, 0.3);
  });
  // (and one last chord, all of them, with everything hit at once)
  const last = at * beat; if (!mine(at)) return last + 2;
  for (const q of [-0.5, -0.25]) drum(last + q * beat * (beat < 0.3 ? 2 : 1), 0.34, 1.05);
  S.end.split(" ").forEach((n, i, all) => blow(i === 0 ? "tuba" : i < 3 ? "bone" : i === all.length - 1 ? "pic" : "cornet", midi(n), last, 1.25, [0.5, 0.26, 0.24, 0.34, 0.34, 0.06][i], i === all.length - 1 ? 1 : 3, (i - 2.5) * 0.1));
  big(last, 0.8); drum(last, 0.5); crash(last, 0.5);
  return last + 2;
}

// (written out ahead of time, off to the side: a whole band starting up in the middle of the game would hold it up.
// Two bars at a go, added together: most of a band is only waiting its turn, and waiting is work too)
const written = {};
export const record = (who, tape) => written[who] ||= (async () => {
  const R = 44100, beat = SONGS[who].beat, GO = 8, gos = Math.ceil((who === "mi" ? 61 : 33) / GO), sum = new AudioBuffer({ numberOfChannels: 2, length: R * 15, sampleRate: R });
  for (let i = 0; i < gos; i++) {
    const from = i * GO * beat, ac = new OfflineAudioContext(2, Math.ceil(R * (GO * beat + 2.6)), R), all = ac.createGain(), far = ac.createGain(), echo = ac.createDelay(1), back = ac.createGain();
    all.gain.value = 0.34; far.gain.value = 0.2; echo.delayTime.value = 0.17; back.gain.value = 0.13; all.connect(ac.destination); all.connect(far).connect(outdoors(ac)).connect(ac.destination); all.connect(echo).connect(back).connect(ac.destination);
    band(ac, all, later(foley(ac, all), from), tape, who, 0.3 - from, (b) => b >= i * GO && b < (i + 1) * GO);
    const got = await ac.startRendering(), start = floor(from * R);
    for (const c of [0, 1]) { const a = sum.getChannelData(c), b = got.getChannelData(c); for (let n = 0, m = min(b.length, a.length - start); n < m; n++) a[start + n] += b[n]; }
  }
  return sum;
})().catch(() => null);
// (the drums count from when the song began)
const later = (k, from) => ({ ...k, thud: (f, at, ...a) => k.thud(f, at - from + 0.3, ...a), tap: (at, ...a) => k.tap(at - from + 0.3, ...a), grains: (at, ...a) => k.grains(at - from + 0.3, ...a), wash: (at, ...a) => k.wash(at - from + 0.3, ...a), snare: (f, at, ...a) => k.snare(f, at - from + 0.3, ...a) });

/* ---------- The whole game ---------- */
// tune: the winner's song, when record() has written it. cues: what's heard when. Time goes by in to(t)
export function mix(ac, dest, tape, tune, cues) {
  const all = ac.createGain(), press = ac.createDynamicsCompressor(), takes = ac.createGain(), desk = ac.createGain(), made = ac.createGain(), echo = ac.createDelay(1), back = ac.createGain(), far = ac.createGain();
  press.threshold.value = -12; press.ratio.value = 8; press.attack.value = 0.004; press.release.value = 0.2; made.gain.value = 0.34; takes.gain.value = 0.42; echo.delayTime.value = 0.17; back.gain.value = 0.13; far.gain.value = 0.2;
  desk.connect(made); const out = outdoors(ac); made.connect(all); made.connect(far).connect(out).connect(all); made.connect(echo).connect(back).connect(all); takes.connect(all); const safe = ac.createGain(); safe.gain.value = 0.88; all.connect(press).connect(safe).connect(dest);
  const k = foley(ac, desk);
  // One of the recordings: from `from` seconds into it, faster or slower, left or right
  const play = (n, vol = 1, { at = 0, rate = 1, from = 0, long = 0, pan = 0 } = {}) => {
    if (!tape[n]) return; const s = ac.createBufferSource(), g = ac.createGain(), side = ac.createStereoPanner(), t = ac.currentTime + at;
    s.buffer = tape[n]; s.playbackRate.value = rate; g.gain.value = vol * LOUD[n]; side.pan.value = pan; if (long) g.gain.setTargetAtTime(0, t + long, 0.05);
    s.connect(g).connect(side).connect(takes); s.start(t, max(0, from));
  };
  // The crowd, always there: as loud as the moment is, and muffled when it holds its breath
  const level = ac.createGain(), hush = ac.createBiquadFilter(); hush.frequency.value = 9000; level.gain.value = 0; hush.connect(level).connect(takes);
  let sat = false; const sit = () => { if (sat || !tape.crowd) return; sat = true; const s = ac.createBufferSource(); s.buffer = tape.crowd; s.loop = true; s.connect(hush); s.start(ac.currentTime, 3.5); };
  const crowd = (vol, over = 0.5, bright = 9000) => { sit(); const t = ac.currentTime; level.gain.cancelScheduledValues(t); level.gain.setTargetAtTime(vol * LOUD.crowd, t, over / 3); hush.frequency.setTargetAtTime(bright, t, over / 3); };
  let sung = false; const song = () => { if (sung) return; sung = true; tune?.then((b) => { if (!b || ac.state === "closed") return; const s = ac.createBufferSource(); s.buffer = b; s.connect(all); s.start(0, 0.28); }); };
  const list = cues({ k, play, crowd, song }).sort((a, b) => a[0] - b[0]);
  let last = 0;
  return {
    all,
    // (everything between the last frame and this one. Turned on partway: the crowd as it would be by now, and the song)
    to(t, late = false) {
      if (late) { const c = list.findLast((q) => q[2] && q[0] <= t); c?.[1](); if (t > 14.9 && t < 60) song(); }
      else if (t > last && t - last < 0.6) for (const q of list) if (q[0] > last && q[0] <= t) q[1]();
      last = t;
    },
  };
}
