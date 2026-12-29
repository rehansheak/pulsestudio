// The song you write one bar at a time, a bar for each lesson. Finishing a unit adds a player to the band,
// so the song learns whatever you just learned. No browser APIs, so it can be tested.
import { freqOf } from "./bits.ts";
import type { Score } from "./score.ts";
import type { Clip } from "./sound.ts";
import { midiOf } from "./tune.ts";

export interface Bar {
  /** The lesson it was written after. */
  lesson: string;
  /** Four notes, in scale steps from do. */
  notes: number[];
  /** Which rhythm, an index into BAR_RHYTHMS. */
  r: number;
}
export interface Song {
  name: string;
  bars: Bar[];
}
export const NEW_SONG: Song = { name: "", bars: [] };

/** Where the four notes land, in eighths. */
export const BAR_RHYTHMS = [[0, 2, 4, 6], [0, 3, 4, 6], [0, 2, 3, 4], [0, 1, 2, 4], [0, 2, 5, 6]];
/** Who joins after each unit. */
export const BAND = ["the tune", "drums", "a bass", "chords", "a flute", "a key change", "a busier beat", "a second voice", "richer chords", "a big ending"];

const mod = (n: number, m: number) => ((n % m) + m) % m;

/** The chord that holds a bar up best. The first and last bars lean toward home. */
export function chordUnder(notes: number[], place: "first" | "last" | "middle", before?: number): number {
  const lean: Record<number, number> = { 0: 0.3, 3: 0.2, 4: 0.25, 5: 0.15, 1: 0 };
  let best = 0;
  let top = -1;
  for (const c of [0, 3, 4, 5, 1]) {
    const hits = notes.reduce((sum, d, i) => sum + ([0, 2, 4].includes(mod(d - c, 7)) ? (i === 0 ? 1.5 : 1) : 0), 0);
    const score = hits + lean[c]! + (c === 0 && place !== "middle" ? 1.6 : 0) - (c === before ? 0.7 : 0);
    if (score > top) [top, best] = [score, c];
  }
  return best;
}

export const SONG_BPM = 116;

/** The whole song with whoever has joined so far. `units` is how many units are finished, counted in order. */
export function renderSong(bars: Bar[], units: number): Score {
  const eighth = 30 / SONG_BPM;
  const events: Clip["events"] = [];
  const sing: Score["sing"] = [];
  const has = (n: number) => units >= n;
  const play = has(10) && bars.length > 2 ? [...bars, bars[0]!] : bars;
  const lift = Math.floor(play.length * 0.7);
  let root: number | undefined;
  play.forEach((bar, i) => {
    const t = i * 8 * eighth;
    const key = has(6) && play.length >= 8 && i >= lift ? 2 : 0;
    const hz = (d: number) => freqOf(midiOf(d) + key);
    const on = BAR_RHYTHMS[bar.r] ?? BAR_RHYTHMS[0]!;
    bar.notes.forEach((d, k) => {
      const at = t + on[k]! * eighth;
      const len = ((on[k + 1] ?? 8) - on[k]!) * eighth;
      events.push({ at, sound: { kind: "piano", freq: hz(d), dur: len + 0.12, gain: 0.85 } });
      sing.push({ at, end: at + len * 0.92, d });
      if (has(5) && i % 4 >= 2) events.push({ at, sound: { kind: "flute", freq: hz(d > 5 ? d : d + 7), dur: len, gain: 0.22 } });
      if (has(8) && i % 2 === 1) events.push({ at, sound: { kind: "marimba", freq: hz(d + (d >= 2 ? -2 : 2)), dur: len, gain: 0.4 } });
    });
    root = chordUnder(bar.notes, i === 0 ? "first" : i === play.length - 1 ? "last" : "middle", root);
    if (has(4)) [0, 2, 4, ...(has(9) && root !== 0 ? [6] : [])].forEach((n) => [0, 4].forEach((s) => events.push({ at: t + s * eighth, sound: { kind: "piano", freq: hz(root! + n - 7), dur: 4 * eighth, gain: 0.2 } })));
    if (has(3)) [0, 4].forEach((s, k) => {
      const low = midiOf(root! - 14 + (k ? 4 : 0)) + key;
      events.push({ at: t + s * eighth, sound: { kind: "piano", freq: freqOf(low < 36 ? low + 12 : low), dur: 3.6 * eighth, gain: 0.5 } });
    });
    if (has(2)) {
      [0, 4].forEach((s) => events.push({ at: t + s * eighth, sound: { kind: "kick", gain: 0.55 } }));
      [2, 6].forEach((s) => events.push({ at: t + s * eighth, sound: { kind: "snare", gain: 0.3 } }));
      for (let s = 0; s < 8; s += has(7) ? 1 : 2) events.push({ at: t + s * eighth, sound: { kind: "hat", gain: s % 2 ? 0.18 : 0.28 } });
      if (has(7)) events.push({ at: t + 3.5 * eighth, sound: { kind: "kick", gain: 0.35 } });
    }
  });
  let length = play.length * 8 * eighth;
  if (has(10) && play.length) {
    [0, 2, 4, 7].forEach((n) => events.push({ at: length, sound: { kind: "piano", freq: freqOf(midiOf(n) + (play.length >= 8 ? 2 : 0)), dur: 2.4, gain: 0.45 } }));
    events.push({ at: length, sound: { kind: "kick", gain: 0.7 } });
    length += 2;
  }
  events.sort((a, b) => a.at - b.at);
  return { clip: { events, length: length + 0.3 }, sing };
}
