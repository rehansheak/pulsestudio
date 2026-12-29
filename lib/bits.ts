// Small helpers every question maker shares.
import { Build, type Score, type Show } from "./score.ts";

export type Rng = () => number;
export const pick = <T,>(a: readonly T[], r: Rng): T => a[Math.floor(r() * a.length)]!;
export const shuffle = <T,>(a: readonly T[], r: Rng): T[] => {
  const out = [...a];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
};
export const SCALE = [0, 1, 2, 3, 4, 5, 6, 7];
export const scale = (...star: number[]): Show => ({ as: "notes", notes: SCALE, star });
export const KEYS = [-5, -3, -2, 2, 3, 5];
export const keyFor = (level: number, r: Rng) => (level < 2 ? 0 : pick(KEYS, r));
export const freqOf = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
export const SILENCE: Score = { clip: { events: [], length: 0 }, sing: [] };

/** One bar of four beats. The pattern says which slots are struck, out of `grid`. */
export function drumPattern(pattern: number[], bpm: number, grid = 8): Score {
  const b = new Build();
  const slot = 240 / bpm / grid;
  for (let beat = 0; beat < 4; beat++) b.put("hat", (beat * 60) / bpm, { gain: 0.3 });
  pattern.forEach((s, i) => {
    b.put("marimba", s * slot, { freq: 392, dur: 0.4, gain: 0.95 });
    b.sing.push({ at: s * slot, end: (pattern[i + 1] ?? grid) * slot - 0.04, d: i });
  });
  b.t = 240 / bpm;
  return b.done(0.1);
}
/** "beat 2", or where it falls inside the beat. */
export function beatName(step: number, grid = 8): string {
  const per = grid / 4;
  const beat = Math.floor(step / per) + 1;
  const part = step % per;
  if (!part) return `beat ${beat}`;
  if (part === per / 2) return `the "and" after beat ${beat}`;
  return part < per / 2 ? `just after beat ${beat}` : `just before beat ${beat === 4 ? "one of the next bar" : beat + 1}`;
}

const CHORD: Record<number, string> = { 0: "Home (I)", 1: "Lead-in (ii)", 3: "Out (IV)", 4: "Away (V)", 5: "Dark (vi)" };
export const chordLabel = (r: number) => CHORD[r]!;
export const chords = (roots: number[], key = 0, len = 0.85) => {
  const b = new Build(key);
  roots.forEach((r) => b.chord(r, len));
  return b.done();
};
