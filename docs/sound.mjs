// 유리병 장면의 소리. 녹음 파일 없이 그때그때 만든다. 교실을 생각해 처음에는 꺼 둔다.
const KEY = 'rolling-sound';
let context = null, noise = null;
export const soundOn = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
export function setSound(on) { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* 저장을 막으면 이번에만 바뀌지 않는다. */ } if (on) { ready(); play('tap'); } }
function ready() {
  context ??= new AudioContext(); if (context.state === 'suspended') void context.resume();
  if (!noise) { noise = context.createBuffer(1, context.sampleRate, context.sampleRate); const data = noise.getChannelData(0); for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1; }
}
/** 처음엔 조용하고 peak 까지 커졌다 length 초 뒤에 사라지는 소리 길. */
function path(at, peak, length, rise, from) {
  const gain = context.createGain(); gain.gain.setValueAtTime(.0001, at); gain.gain.exponentialRampToValueAtTime(peak, at + rise); gain.gain.exponentialRampToValueAtTime(.0001, at + length);
  from.connect(gain); gain.connect(context.destination);
}
function hiss(at, length, peak, type, frequency, q = .7, rise = .008) {
  const source = context.createBufferSource(), filter = context.createBiquadFilter(); source.buffer = noise; filter.type = type; filter.frequency.value = frequency; filter.Q.value = q;
  source.connect(filter); path(at, peak, length, rise, filter); source.start(at, Math.random() * .6, length + .05);
}
function tone(at, length, peak, from, to, type = 'sine') {
  const source = context.createOscillator(), soft = context.createBiquadFilter(); source.type = type; soft.type = 'bandpass'; soft.frequency.value = (from + to) / 2; soft.Q.value = type === 'sine' ? .3 : 3;
  source.frequency.setValueAtTime(from, at); source.frequency.exponentialRampToValueAtTime(to, at + length); source.connect(soft); path(at, peak, length, .006, soft); source.start(at); source.stop(at + length + .05);
}
const SOUNDS = {
  squeak(t) { const base = 420 + Math.random() * 260; tone(t, .085, .05, base, base * 1.35, 'sawtooth'); hiss(t, .07, .03, 'bandpass', 1900, 4); },
  pop(t) { tone(t, .13, .55, 520, 95); hiss(t, .035, .35, 'bandpass', 1300, 1.2, .002); tone(t + .02, .3, .12, 180, 140); hiss(t + .98, .05, .16, 'lowpass', 520); hiss(t + 1.4, .04, .08, 'lowpass', 480); },
  rustle(t) { for (let i = 0; i < 4; i += 1) hiss(t + Math.random() * .12, .03 + Math.random() * .05, .05, 'highpass', 2600 + Math.random() * 1800); },
  unwrap(t) { for (let i = 0; i < 16; i += 1) hiss(t + Math.random() * .75, .04 + Math.random() * .09, .07 * (1 - i / 22), 'highpass', 1700 + Math.random() * 2600); hiss(t, .5, .05, 'bandpass', 900, .6, .12); },
  flutter(t) { for (let i = 0; i < 4; i += 1) hiss(t + i * .085, .07, .05 - i * .009, 'bandpass', 900 + i * 130, .9, .02); },
  paper(t) { for (let i = 0; i < 6; i += 1) hiss(t + Math.random() * .2, .03 + Math.random() * .05, .035, 'highpass', 2400 + Math.random() * 2200); hiss(t + .22, .05, .07, 'lowpass', 700); },
  twinkle(t) { const note = [1568, 1760, 2093, 2349, 2637][Math.floor(Math.random() * 5)]; tone(t, .7, .045, note, note * .998); tone(t + .07, .5, .02, note * 1.5, note * 1.498); },
  sky(t) { [1047, 1319, 1568, 2093, 2637].forEach((note, i) => tone(t + i * .09, .9, .05, note, note * .998)); hiss(t, .9, .03, 'bandpass', 1500, .5, .3); },
  tap(t) { tone(t, .5, .1, 1980, 1960); tone(t, .32, .05, 3170, 3150); },
};
export function play(kind) { if (!soundOn()) return; try { ready(); SOUNDS[kind](context.currentTime); } catch { /* 소리가 안 나도 화면은 그대로 간다. */ } }
