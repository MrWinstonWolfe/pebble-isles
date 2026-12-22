let ctx = null, on = true;
export function setSound(v) { on = v; }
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
    else if (name === 'star') [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * .11, .22, 'square', .06));
  } catch { /* no sound on this device */ }
}
