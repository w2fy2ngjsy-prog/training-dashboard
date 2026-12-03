// Timer sounds, synthesised with Web Audio (no files, works offline).
import { getDB } from "./store";

/** Settings → Sounds; each defaults to on. */
export const soundOn = (k: "stretch" | "rest" | "flash") => getDB().settings.sounds?.[k] !== false;

let ctx: AudioContext | null = null;
let out: AudioNode | null = null;

/**
 * iOS 17+ (Safari 16.4+): the "playback" audio session plays through the
 * silent switch. Note it can pause music playing from other apps.
 */
function setPlaybackSession() {
  try {
    const s = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (s && s.type !== "playback") s.type = "playback";
  } catch { /* not supported */ }
}

function audio(): AudioContext | null {
  try {
    if (!ctx) {
      setPlaybackSession();
      ctx = new AudioContext();
      // Gentle limiter so stacked partials never clip.
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -10; comp.ratio.value = 4;
      const master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(comp).connect(ctx.destination);
      out = master;
    }
    // "interrupted" (iOS) and "suspended" both need a resume.
    if (ctx.state !== "running") ctx.resume().catch(() => {});
    return ctx;
  } catch { return null; }
}

function tone(c: AudioContext, freq: number, at: number, dur: number, vol: number, type: OscillatorType = "sine") {
  const o = c.createOscillator(), g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(vol, at + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(out!);
  o.start(at);
  o.stop(at + dur + 0.05);
}

/** Soft bell: fundamental plus quieter, faster-fading overtones. */
function bell(c: AudioContext, freq: number, at: number, dur = 1.4, vol = 0.32) {
  tone(c, freq, at, dur, vol);
  tone(c, freq * 2, at, dur * 0.55, vol * 0.3);
  tone(c, freq * 3, at, dur * 0.3, vol * 0.1);
}

export type Sound = "tick" | "ding" | "complete" | "restOver";

const SOUNDS: Record<Sound, (c: AudioContext, t: number) => void> = {
  /** 3-2-1 count-in: short, soft wood-block click. */
  tick: (c, t) => { tone(c, 1760, t, 0.07, 0.22, "triangle"); tone(c, 880, t, 0.05, 0.1); },
  /** End of a stretch hold: one warm bell. */
  ding: (c, t) => bell(c, 1046.5, t),
  /** Whole routine finished: rising C major arpeggio. */
  complete: (c, t) => {
    [523.25, 659.25, 783.99].forEach((f, i) => bell(c, f, t + i * 0.13, 0.9, 0.26));
    bell(c, 1046.5, t + 0.39, 2, 0.34);
  },
  /** Gym rest over: brighter double "ba-ding", clearly unlike the stretch bell. */
  restOver: (c, t) => {
    for (const [dt, f] of [[0, 880], [0.14, 1318.5], [0.42, 880], [0.56, 1318.5]] as const) {
      tone(c, f, t + dt, 0.45, 0.3, "triangle");
      tone(c, f * 2, t + dt, 0.2, 0.08);
    }
  },
};

export function play(s: Sound) {
  const c = audio();
  if (!c || !out) return;
  try { SOUNDS[s](c, c.currentTime + 0.02); } catch { /* audio unavailable */ }
}

/** Call from a tap handler so later sounds (fired from timers) are allowed on iOS. */
export function unlockAudio() {
  setPlaybackSession();
  const c = audio();
  if (!c || !out) return;
  try {
    const o = c.createOscillator(), g = c.createGain();
    g.gain.value = 0;
    o.connect(g).connect(out);
    o.start(); o.stop(c.currentTime + 0.01);
  } catch { /* audio unavailable */ }
}
