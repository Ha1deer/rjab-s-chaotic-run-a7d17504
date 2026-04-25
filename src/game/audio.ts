// Procedural audio using Web Audio API — no external files.
let ctx: AudioContext | null = null;
let muted = false;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    } catch {
      return null;
    }
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

export function setMuted(m: boolean) { muted = m; }
export function unlockAudio() { getCtx(); }

function tone(freq: number, dur: number, type: OscillatorType = "sine", gain = 0.15, slide = 0) {
  if (muted) return;
  const c = getCtx();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, c.currentTime);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), c.currentTime + dur);
  g.gain.setValueAtTime(gain, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
  o.connect(g).connect(c.destination);
  o.start();
  o.stop(c.currentTime + dur);
}

function noise(dur: number, gain = 0.15, freq = 1000) {
  if (muted) return;
  const c = getCtx();
  if (!c) return;
  const buf = c.createBuffer(1, c.sampleRate * dur, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = c.createBufferSource();
  src.buffer = buf;
  const filter = c.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = freq;
  const g = c.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(c.destination);
  src.start();
}

export const sfx = {
  jump: () => tone(420, 0.18, "square", 0.12, 360),
  slide: () => noise(0.25, 0.08, 600),
  coin: () => { tone(880, 0.08, "square", 0.12); setTimeout(() => tone(1320, 0.12, "square", 0.1), 70); },
  hit: () => { noise(0.2, 0.2, 200); tone(140, 0.3, "sawtooth", 0.18, -60); },
  bark: () => {
    tone(280, 0.08, "square", 0.18, -120);
    setTimeout(() => tone(220, 0.1, "square", 0.15, -100), 110);
  },
  whistle: () => tone(1800, 0.3, "sine", 0.1, 400),
  splash: () => noise(0.4, 0.15, 1500),
  meow: () => tone(620, 0.25, "sine", 0.12, 180),
  gameover: () => {
    tone(440, 0.2, "triangle", 0.15);
    setTimeout(() => tone(330, 0.2, "triangle", 0.15), 200);
    setTimeout(() => tone(220, 0.4, "triangle", 0.18, -80), 400);
  },
  click: () => tone(660, 0.05, "square", 0.1),
};
