let ctx = null, on = true;
export function setSound(v) { on = v; if (!v) hush(); }
export function hush() { globalThis.speechSynthesis?.cancel(); }
// read a line aloud in the device's own voice
export function say(text, pitch = 1.3) {
  if (!on || !globalThis.speechSynthesis) return;
  try {
    hush(); // one voice at a time
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-GB'; u.pitch = pitch; u.rate = .95;
    speechSynthesis.speak(u);
  } catch { /* no voice on this device */ }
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
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    if (name === 'dig') tone(180, 0, .12, 'square', .06, 70);
    else if (name === 'place') tone(300, 0, .09, 'triangle', .14, 420);
    else if (name === 'friend') [660, 880, 990].forEach((f, i) => tone(f, i * .09, .15, 'sine', .12));
    else if (name === 'treasure') [520, 660, 780, 1040].forEach((f, i) => tone(f, i * .08, .2, 'triangle', .12));
    else if (name === 'hiss') [0, .2, .4, .6, .8].forEach((at, i) => tone(1500 + i * 200, at, .18, 'sawtooth', .025, 2400 + i * 200));
    else if (name === 'boom') { tone(160, 0, .5, 'sawtooth', .14, 30); tone(90, 0, .6, 'square', .12, 28); tone(700, 0, .12, 'square', .06, 80); }
    else if (name === 'thunder') { tone(110, 0, .9, 'sawtooth', .09, 30); tone(70, .15, 1.2, 'square', .07, 28); tone(55, .5, 1.1, 'sawtooth', .08, 25); }
    else if (name === 'chomp') { tone(240, 0, .1, 'square', .1, 90); tone(200, .12, .14, 'square', .1, 60); }
    else if (name === 'popped') { tone(500, 0, .18, 'square', .09, 60); [700, 900, 1200].forEach((f, i) => tone(f, .1 + i * .07, .14, 'triangle', .1)); }
    else if (name === 'star') [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * .11, .22, 'square', .06));
  } catch { /* no sound on this device */ }
}
