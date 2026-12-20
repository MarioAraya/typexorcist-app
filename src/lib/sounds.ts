/**
 * Synthesized keyboard sounds (Web Audio, no asset files — works offline).
 *
 * A single shared AudioContext is reused for every sound: creating one per
 * keystroke leaked multiple GB on fast typing (see commit 167b435).
 */

export type SoundPackId = "typewriter" | "clicky" | "thock" | "linear" | "bubble" | "minimal";
export type KeySoundSetting = SoundPackId | "off";
export type KeyKind = "key" | "space" | "enter";

export const SOUND_PACKS: { id: SoundPackId; label: string; hint: string }[] = [
  { id: "typewriter", label: "Máquina de escribir", hint: "Golpe metálico, campanita en Enter" },
  { id: "clicky", label: "Mecánico clicky", hint: "Switch azul, doble clic agudo" },
  { id: "thock", label: "Thock", hint: "Grave y profundo, teclado custom" },
  { id: "linear", label: "Lineal suave", hint: "Switch rojo, discreto" },
  { id: "bubble", label: "Burbuja", hint: "Pop juguetón" },
  { id: "minimal", label: "Minimal", hint: "Tick corto y limpio" },
];

let ctx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;

function getCtx(): AudioContext | null {
  try {
    if (typeof AudioContext === "undefined") return null;
    if (!ctx || ctx.state === "closed") {
      ctx = new AudioContext();
      noiseBuffer = null;
    }
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

/** 0.5s of white noise, generated once per context and sliced by each voice. */
function getNoise(c: AudioContext): AudioBuffer {
  if (!noiseBuffer) {
    const len = Math.floor(c.sampleRate * 0.5);
    noiseBuffer = c.createBuffer(1, len, c.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  }
  return noiseBuffer;
}

const rand = (min: number, max: number) => min + Math.random() * (max - min);

interface NoiseOpts {
  at?: number;
  dur: number;
  gain: number;
  type: BiquadFilterType;
  freq: number;
  q?: number;
}

function noise(c: AudioContext, out: AudioNode, o: NoiseOpts) {
  const t = c.currentTime + (o.at ?? 0);
  const src = c.createBufferSource();
  src.buffer = getNoise(c);
  const filter = c.createBiquadFilter();
  filter.type = o.type;
  filter.frequency.value = o.freq;
  filter.Q.value = o.q ?? 1;
  const g = c.createGain();
  g.gain.setValueAtTime(o.gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
  src.connect(filter).connect(g).connect(out);
  src.start(t, Math.random() * 0.4);
  src.stop(t + o.dur + 0.01);
}

interface ToneOpts {
  at?: number;
  dur: number;
  gain: number;
  type: OscillatorType;
  freq: number;
  freqEnd?: number;
  attack?: number;
}

function tone(c: AudioContext, out: AudioNode, o: ToneOpts) {
  const t = c.currentTime + (o.at ?? 0);
  const osc = c.createOscillator();
  osc.type = o.type;
  osc.frequency.setValueAtTime(o.freq, t);
  if (o.freqEnd) osc.frequency.exponentialRampToValueAtTime(o.freqEnd, t + o.dur);
  const g = c.createGain();
  const attack = o.attack ?? 0.002;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(o.gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
  osc.connect(g).connect(out);
  osc.start(t);
  osc.stop(t + o.dur + 0.01);
}

type Voice = (c: AudioContext, out: AudioNode, kind: KeyKind, p: number) => void;

const PACKS: Record<SoundPackId, Voice> = {
  typewriter(c, out, kind, p) {
    if (kind === "enter") {
      noise(c, out, { dur: 0.12, gain: 0.35, type: "bandpass", freq: 1400 * p, q: 0.8 });
      tone(c, out, { at: 0.05, dur: 0.9, gain: 0.18, type: "sine", freq: 2093 });
      tone(c, out, { at: 0.05, dur: 0.6, gain: 0.06, type: "sine", freq: 4186 });
      return;
    }
    const space = kind === "space";
    noise(c, out, { dur: space ? 0.07 : 0.045, gain: 0.5, type: "bandpass", freq: (space ? 1300 : 2700) * p, q: 1.2 });
    tone(c, out, { dur: 0.04, gain: 0.22, type: "square", freq: (space ? 110 : 170) * p, freqEnd: 70 });
  },
  clicky(c, out, kind, p) {
    const base = kind === "key" ? 1 : 0.7;
    noise(c, out, { dur: 0.012, gain: 0.55, type: "highpass", freq: 4200 * p * base, q: 0.7 });
    noise(c, out, { at: 0.028, dur: 0.018, gain: 0.3, type: "bandpass", freq: 3000 * p * base, q: 2 });
    tone(c, out, { dur: 0.015, gain: 0.08, type: "triangle", freq: 1900 * p * base });
    if (kind !== "key") tone(c, out, { at: 0.02, dur: 0.05, gain: 0.12, type: "sine", freq: 180 * p, freqEnd: 90 });
  },
  thock(c, out, kind, p) {
    const deep = kind === "key" ? 1 : 0.7;
    noise(c, out, { dur: 0.06, gain: 0.45, type: "lowpass", freq: 900 * p * deep, q: 1.5 });
    tone(c, out, { dur: 0.09, gain: 0.45, type: "sine", freq: 130 * p * deep, freqEnd: 65 });
    tone(c, out, { dur: 0.03, gain: 0.08, type: "triangle", freq: 600 * p * deep });
  },
  linear(c, out, kind, p) {
    const deep = kind === "key" ? 1 : 0.75;
    noise(c, out, { dur: 0.035, gain: 0.22, type: "lowpass", freq: 1700 * p * deep, q: 0.9 });
    tone(c, out, { dur: 0.045, gain: 0.14, type: "sine", freq: 320 * p * deep, freqEnd: 180 });
  },
  bubble(c, out, kind, p) {
    const f = kind === "key" ? 520 : kind === "space" ? 360 : 260;
    tone(c, out, { dur: 0.07, gain: 0.3, type: "sine", freq: f * p, freqEnd: f * 2.1 * p, attack: 0.004 });
  },
  minimal(c, out, kind, p) {
    const f = kind === "key" ? 1500 : kind === "space" ? 1000 : 750;
    tone(c, out, { dur: 0.022, gain: 0.18, type: "sine", freq: f * p });
  },
};

/** volume: 0–100 */
export function playKeySound(pack: SoundPackId, kind: KeyKind, volume: number): void {
  const c = getCtx();
  if (!c || volume <= 0) return;
  try {
    const master = c.createGain();
    master.gain.value = (volume / 100) * rand(0.85, 1);
    master.connect(c.destination);
    PACKS[pack](c, master, kind, rand(0.93, 1.07));
  } catch {
    // Audio unavailable — ignore
  }
}

/** Short, soft "bonk" for a wrong key. */
export function playErrorSound(volume: number): void {
  const c = getCtx();
  if (!c || volume <= 0) return;
  try {
    const master = c.createGain();
    master.gain.value = volume / 100;
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 900;
    lp.connect(master).connect(c.destination);
    tone(c, lp, { dur: 0.16, gain: 0.35, type: "triangle", freq: 230, freqEnd: 115 });
    tone(c, lp, { at: 0.01, dur: 0.12, gain: 0.12, type: "square", freq: 117, freqEnd: 80 });
  } catch {
    // Audio unavailable — ignore
  }
}

export function keyKindFor(char: string): KeyKind {
  if (char === " ") return "space";
  if (char === "\n") return "enter";
  return "key";
}
