let ctx = null, on = true;
export function setSound(v) { on = v; if (!v) hush(); }

// recorded lines, played the same way as every other sound so that any device can
const clips = new Map();
let speaking = null, turn = 0;
export function hush() { turn++; speaking?.stop(); speaking = null; }
export async function say(url) {
  if (!on) return;
  hush(); // one voice at a time
  const mine = turn;
  try {
    wake();
    if (!clips.has(url)) clips.set(url, fetch(url).then(r => { if (!r.ok) throw new Error(url); return r.arrayBuffer(); }).then(d => ctx.decodeAudioData(d)));
    const buffer = await clips.get(url);
    if (mine !== turn) return;
    speaking = ctx.createBufferSource();
    speaking.buffer = buffer;
    speaking.connect(ctx.destination);
    speaking.start();
  } catch { clips.delete(url); }
}
function wake() {
  ctx ||= new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
}

// one throaty or squeaky note: a buzz shaped by a mouth (the filter), sliding in pitch and wobbling
function note(at, len, from, to, mouth, { wobble = 0, rate = 0, vol = .3, type = 'sawtooth' } = {}) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.linearRampToValueAtTime(to, t + len);
  f.type = 'bandpass'; f.frequency.value = mouth; f.Q.value = 2.5;
  g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.06, len / 4));
  g.gain.setValueAtTime(vol, t + len * .7); g.gain.exponentialRampToValueAtTime(.001, t + len);
  if (wobble) {
    const l = ctx.createOscillator(), depth = ctx.createGain();
    l.frequency.value = rate; depth.gain.value = wobble;
    l.connect(depth).connect(o.frequency); l.start(t); l.stop(t + len);
  }
  o.connect(f).connect(g).connect(ctx.destination); o.start(t); o.stop(t + len);
}
export const CALLS = {
  'Baby turtle': () => [0, .16].forEach(at => note(at, .12, 640, 900, 1500, { vol: .35 })),
  Cow: () => { note(0, .35, 115, 140, 320, { vol: .5 }); note(.3, .8, 140, 95, 520, { vol: .5 }); },
  Sheep: () => note(0, .9, 330, 290, 900, { wobble: 30, rate: 9 }),
  Goat: () => { note(0, .25, 430, 470, 1300, { wobble: 45, rate: 14 }); note(.28, .55, 470, 380, 1200, { wobble: 50, rate: 14 }); },
  Chicken: () => { [0, .16, .32].forEach(at => note(at, .09, 620, 480, 1500)); note(.5, .3, 650, 900, 1800); },
  Rooster: () => [[0, .14, 500, 650], [.17, .14, 650, 700], [.34, .2, 850, 900], [.56, .75, 1000, 620]].forEach(([at, len, a, b]) => note(at, len, a, b, 1700, { wobble: 15, rate: 20 })),
  Piglet: () => [0, .22, .46].forEach((at, i) => note(at, .15, 210 + i * 30, 110, 700, { wobble: 60, rate: 45, vol: .45, type: 'square' })),
  Horse: () => note(0, 1, 900, 280, 1300, { wobble: 120, rate: 13 }),
  Donkey: () => [0, .75].forEach(at => { note(at, .3, 420, 700, 1100, { wobble: 20, rate: 30 }); note(at + .32, .4, 260, 150, 600, { wobble: 30, rate: 30, vol: .45 }); }),
  Duck: () => [0, .24, .48].forEach(at => note(at, .17, 390, 250, 1100, { wobble: 30, rate: 60, type: 'square' })),
  Goose: () => [0, .4].forEach(at => note(at, .32, 340, 420, 950, { wobble: 25, rate: 35, vol: .45, type: 'square' })),
  Turkey: () => [0, .09, .18, .27, .36, .45, .54].forEach((at, i) => note(at, .07, 700 - i * 40, 420, 1200)),
  Puppy: () => [0, .28].forEach(at => note(at, .16, 520, 260, 900, { vol: .45, type: 'square' })),
  Kitten: () => { note(0, .25, 600, 900, 1700); note(.23, .45, 900, 520, 1200); },
  Bunny: () => [0, .12].forEach(at => note(at, .08, 1200, 1600, 1600, { type: 'triangle' })),
};
// false when the creature has no call of its own
export function cry(name) {
  if (!CALLS[name]) return false;
  if (on) try { wake(); CALLS[name](); } catch { /* no sound on this device */ }
  return true;
}
function tone(freq, at, len, type = 'square', vol = .06, to = freq) {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len);
}
export function play(name) {
  if (!on) return;
  try {
    wake();
    if (name === 'dig') tone(180, 0, .12, 'square', .06, 70);
    else if (name === 'place') tone(300, 0, .09, 'triangle', .14, 420);
    else if (name === 'friend') [660, 880, 990].forEach((f, i) => tone(f, i * .09, .15, 'sine', .12));
    else if (name === 'treasure') [520, 660, 780, 1040].forEach((f, i) => tone(f, i * .08, .2, 'triangle', .12));
    else if (name === 'hiss') [0, .2, .4, .6, .8].forEach((at, i) => tone(1500 + i * 200, at, .18, 'sawtooth', .025, 2400 + i * 200));
    else if (name === 'boom') { tone(160, 0, .5, 'sawtooth', .14, 30); tone(90, 0, .6, 'square', .12, 28); tone(700, 0, .12, 'square', .06, 80); }
    else if (name === 'thunder') { tone(110, 0, .9, 'sawtooth', .09, 30); tone(70, .15, 1.2, 'square', .07, 28); tone(55, .5, 1.1, 'sawtooth', .08, 25); }
    else if (name === 'firework') { tone(400, 0, .25, 'sine', .03, 1400); [900, 1300, 700, 1100].forEach((f, i) => tone(f, .28 + i * .03, .2, 'square', .018, f / 3)); }
    else if (name === 'chomp') { tone(240, 0, .1, 'square', .1, 90); tone(200, .12, .14, 'square', .1, 60); }
    else if (name === 'popped') { tone(500, 0, .18, 'square', .09, 60); [700, 900, 1200].forEach((f, i) => tone(f, .1 + i * .07, .14, 'triangle', .1)); }
    else if (name === 'star') [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * .11, .22, 'square', .06));
  } catch { /* no sound on this device */ }
}
