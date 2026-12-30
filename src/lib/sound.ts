/**
 * All sound is synthesised with Web Audio, so there is nothing to download.
 * Paper is filtered noise, the bat is a short woody knock, and getting out
 * rings the brass gong that ends recess.
 */

type AudioContextClass = typeof AudioContext;

let context: AudioContext | null = null;
let master: GainNode | null = null;
let noise: AudioBuffer | null = null;
let muted = false;

export function setMuted(value: boolean): void {
  muted = value;
  if (master && context) {
    master.gain.setTargetAtTime(value ? 0 : 0.6, context.currentTime, 0.02);
  }
}

/** Must first be reached from a tap or key press, which every caller is. */
function audio(): { ctx: AudioContext; out: GainNode; hiss: AudioBuffer } | null {
  if (muted) return null;
  try {
    if (!context) {
      const Ctor: AudioContextClass | undefined =
        window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioContextClass }).webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();

      const limiter = context.createDynamicsCompressor();
      limiter.threshold.value = -14;
      limiter.ratio.value = 6;
      limiter.connect(context.destination);

      master = context.createGain();
      master.gain.value = 0.6;
      master.connect(limiter);

      noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (context.state === "suspended") void context.resume();
    return master && noise ? { ctx: context, out: master, hiss: noise } : null;
  } catch {
    return null;
  }
}

interface NoiseOptions {
  delay?: number;
  length: number;
  gain: number;
  type?: BiquadFilterType;
  from: number;
  to?: number;
  q?: number;
  attack?: number;
}

function puff({ delay = 0, length, gain, type = "bandpass", from, to = from, q = 0.8, attack = 0.006 }: NoiseOptions) {
  const a = audio();
  if (!a) return;
  const at = a.ctx.currentTime + delay;
  const source = a.ctx.createBufferSource();
  source.buffer = a.hiss;

  const filter = a.ctx.createBiquadFilter();
  filter.type = type;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(from, at);
  filter.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + length);

  const level = a.ctx.createGain();
  level.gain.setValueAtTime(0.0001, at);
  level.gain.exponentialRampToValueAtTime(gain, at + attack);
  level.gain.exponentialRampToValueAtTime(0.0001, at + length);

  source.connect(filter).connect(level).connect(a.out);
  source.start(at, Math.random() * 1.2, length + 0.05);
}

interface ToneOptions {
  delay?: number;
  length: number;
  gain: number;
  from: number;
  to?: number;
  type?: OscillatorType;
}

function tone({ delay = 0, length, gain, from, to = from, type = "sine" }: ToneOptions) {
  const a = audio();
  if (!a) return;
  const at = a.ctx.currentTime + delay;
  const osc = a.ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(from, at);
  if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, at + length);

  const level = a.ctx.createGain();
  level.gain.setValueAtTime(0.0001, at);
  level.gain.exponentialRampToValueAtTime(gain, at + 0.004);
  level.gain.exponentialRampToValueAtTime(0.0001, at + length);

  osc.connect(level).connect(a.out);
  osc.start(at);
  osc.stop(at + length + 0.05);
}

/** The flat brass gong hung outside the headmaster's office. */
function gong(base: number, gain: number, ring: number, delay = 0) {
  const partials: Array<[ratio: number, level: number, decay: number]> = [
    [1, 1, 1],
    [1.51, 0.55, 0.72],
    [2.02, 0.6, 0.6],
    [2.74, 0.34, 0.42],
    [3.76, 0.22, 0.28],
    [5.12, 0.13, 0.16],
  ];
  for (const [ratio, level, decay] of partials) {
    tone({ delay, from: base * ratio, length: ring * decay, gain: gain * level });
  }
}

/** Rising pentatonic scale, one step per run. */
const NOTES = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568];

function chime(step: number, delay = 0, gain = 0.075) {
  const note = NOTES[Math.min(NOTES.length - 1, Math.max(0, step))];
  tone({ delay, from: note, length: 0.42, gain });
  tone({ delay, from: note * 3.01, length: 0.16, gain: gain * 0.28 });
}

function crowd(delay: number, length: number, gain: number) {
  puff({ delay, length, gain, from: 720, to: 1050, q: 0.45, attack: length * 0.28 });
  puff({
    delay: delay + 0.05,
    length: length * 0.8,
    gain: gain * 0.5,
    from: 1700,
    to: 1300,
    q: 0.7,
    attack: length * 0.3,
  });
}

function willow(power: number, delay = 0) {
  tone({ delay, type: "triangle", from: 470 + power * 16, to: 270, length: 0.07, gain: 0.26 });
  tone({ delay, from: 1240, to: 900, length: 0.025, gain: 0.1 });
  puff({ delay, length: 0.022, gain: 0.2, from: 2300, q: 1.1, attack: 0.002 });
}

export const sound = {
  /** A light press on paper or board. */
  tap() {
    tone({ from: 260, to: 170, length: 0.045, gain: 0.12, type: "triangle" });
    puff({ length: 0.018, gain: 0.06, from: 1800, attack: 0.002 });
  },

  /** Both covers clapping together. */
  shut(delay = 0) {
    tone({ delay, from: 128, to: 56, length: 0.13, gain: 0.42 });
    puff({ delay, length: 0.06, gain: 0.28, type: "lowpass", from: 1200, to: 300, attack: 0.002 });
  },

  /** One leaf after another. `starts` are seconds from now. */
  riffle(starts: number[]) {
    puff({ length: 0.26, gain: 0.05, type: "lowpass", from: 700, to: 220, attack: 0.09 });
    starts.forEach((delay, i) => {
      const lift = 0.85 + Math.random() * 0.4;
      puff({ delay, length: 0.085 + Math.random() * 0.04, gain: 0.085, from: 3000 * lift, to: 1500 * lift });
      puff({ delay: delay + 0.05, length: 0.02, gain: 0.05 + i * 0.004, type: "highpass", from: 4200, attack: 0.002 });
    });
  },

  /** The last leaf coming to rest. */
  settle() {
    puff({ length: 0.09, gain: 0.1, from: 1300, to: 600, q: 0.6 });
    tone({ from: 150, to: 90, length: 0.05, gain: 0.08 });
  },

  run(runs: number) {
    willow(runs * 0.5);
    chime(runs - 1, 0.05);
    puff({ delay: 0.26, length: 0.12, gain: 0.022, from: 3300, to: 2700, q: 2.2, attack: 0.02 });
  },

  boundary(runs: number) {
    willow(runs);
    chime(runs - 3, 0.05, 0.06);
    chime(runs - 2, 0.12, 0.06);
    chime(runs - 1, 0.19, 0.085);
    crowd(0.08, runs >= 6 ? 1.5 : 1, runs >= 6 ? 0.075 : 0.045);
  },

  milestone() {
    [0, 0.12, 0.24].forEach((delay) => gong(840, 0.06, 0.9, delay));
    crowd(0.1, 2, 0.085);
  },

  /** Rubber stamp, then the gong. */
  out() {
    tone({ from: 112, to: 34, length: 0.28, gain: 0.7 });
    puff({ length: 0.1, gain: 0.42, type: "lowpass", from: 620, to: 160, attack: 0.002 });
    gong(266, 0.17, 2.6, 0.07);
  },

  tick(progress: number) {
    tone({ from: 900 + progress * 700, length: 0.022, gain: 0.05, type: "triangle" });
  },

  best() {
    [0, 2, 4, 5, 7].forEach((step, i) => chime(step, i * 0.085, 0.08));
    crowd(0.2, 2.2, 0.08);
  },

  stamp() {
    tone({ from: 150, to: 60, length: 0.12, gain: 0.34 });
    puff({ length: 0.05, gain: 0.2, type: "lowpass", from: 900, to: 300, attack: 0.002 });
  },
};
