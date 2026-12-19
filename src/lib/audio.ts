/** Âm thanh tổng hợp bằng Web Audio API – không cần file mp3. */
let ctx: AudioContext | null = null;
let muted = false;

function ac(): AudioContext | null {
  if (muted) return null;
  if (!ctx) {
    const C: typeof AudioContext | undefined =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freq: number, dur: number, type: OscillatorType = 'square', vol = 0.12, delay = 0, slideTo?: number) {
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur: number, vol = 0.1, freq = 1200, delay = 0) {
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  const g = c.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(c.destination);
  src.start(t0);
}

let lastTurbo = 0;
let lastSlip = 0;

export const sfx = {
  unlock() {
    ac();
  },
  setMuted(m: boolean) {
    muted = m;
  },
  beep() {
    tone(660, 0.18, 'square', 0.14);
  },
  /** Còi xuất phát */
  go() {
    tone(440, 0.9, 'sawtooth', 0.16);
    tone(554, 0.9, 'sawtooth', 0.13);
    tone(880, 0.9, 'square', 0.06);
  },
  turbo() {
    const now = performance.now();
    if (now - lastTurbo < 350) return;
    lastTurbo = now;
    noise(0.5, 0.12, 1800);
    tone(200, 0.45, 'sawtooth', 0.06, 0, 900);
  },
  slip() {
    const now = performance.now();
    if (now - lastSlip < 350) return;
    lastSlip = now;
    tone(700, 0.4, 'triangle', 0.14, 0, 120);
    tone(300, 0.25, 'square', 0.08, 0.38, 90);
  },
  overtake() {
    tone(520, 0.08, 'square', 0.08);
    tone(780, 0.1, 'square', 0.08, 0.08);
  },
  finish() {
    tone(988, 0.12, 'square', 0.1);
    tone(1318, 0.18, 'square', 0.1, 0.1);
  },
  fanfare() {
    const notes = [523, 659, 784, 1047, 784, 1047, 1319];
    notes.forEach((n, i) => tone(n, i === notes.length - 1 ? 0.9 : 0.18, 'square', 0.12, i * 0.16));
    noise(0.8, 0.12, 3000, 0.1);
  },
};
