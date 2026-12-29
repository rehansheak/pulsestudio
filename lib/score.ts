// Small pieces of music for lessons, plus who sings when, so the notes on screen move with the sound.
import type { Clip, Sound } from "./sound.ts";
import { type ModeId, midiOf } from "./tune.ts";

export interface Score {
  clip: Clip;
  /** Which note is singing, from when to when, in seconds. */
  sing: { at: number; end: number; d: number; also?: number[] }[];
  /** For two sounds side by side: what each one is, and when it starts. */
  parts?: { at: number; label: string }[];
}
/** What to put on the stage while it plays. */
export type Show =
  | { as: "notes"; notes: number[]; star?: number[]; mode?: "minor" }
  | { as: "stack"; notes: { d: number; midi: number }[] }
  | { as: "keys"; low: number; high: number; star: number[] }
  | { as: "written"; pattern: number[] }
  | { as: "rhythm"; pattern: number[]; grid?: number }
  | { as: "staff"; notes: number[]; clef?: "bass"; sign?: number }
  | { as: "count"; to: number };
type Kind = "piano" | "marimba" | "flute";

export const NAMES = ["do", "re", "mi", "fa", "sol", "la", "ti"];
const mod = (n: number, m: number) => ((n % m) + m) % m;
export const nameOfNote = (d: number) => NAMES[mod(d, 7)]!;
export const Name = (d: number) => nameOfNote(d)[0]!.toUpperCase() + nameOfNote(d).slice(1);
export const isHome = (d: number) => mod(d, 7) === 0;

const freq = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
export const hz = (d: number, key = 0, mode: ModeId = "major") => freq(midiOf(d, mode) + key);

export class Build {
  events: Clip["events"] = [];
  sing: Score["sing"] = [];
  t = 0;
  key: number;
  mode: ModeId;
  kind: Kind;
  constructor(key = 0, mode: ModeId = "major", kind: Kind = "piano") {
    this.key = key;
    this.mode = mode;
    this.kind = kind;
  }
  put(kind: Sound["kind"], at: number, extra: { freq?: number; dur?: number; gain?: number } = {}) {
    this.events.push({ at, sound: { kind, ...extra } as Sound });
    return this;
  }
  /** One note, sung by its character. */
  note(d: number, len = 0.5, gain = 0.85) {
    this.put(this.kind, this.t, { freq: hz(d, this.key, this.mode), dur: len + 0.15, gain });
    this.sing.push({ at: this.t, end: this.t + len * 0.92, d });
    this.t += len;
    return this;
  }
  line(ds: number[], len = 0.42) {
    ds.forEach((d) => this.note(d, len));
    return this;
  }
  /** A chord under whatever comes next. It takes no time of its own. */
  under(root: number, len = 1.6, gain = 0.3) {
    [0, 2, 4].forEach((n) => this.put("piano", this.t, { freq: hz(root + n - 7, this.key, this.mode), dur: len, gain }));
    return this;
  }
  chord(root: number, len = 0.8, gain = 0.42) {
    this.under(root, len + 0.1, gain);
    const low = midiOf(root - 14, this.mode) + this.key;
    this.put("piano", this.t, { freq: freq(low < 36 ? low + 12 : low), dur: len + 0.1, gain: 0.5 });
    this.sing.push({ at: this.t, end: this.t + len * 0.9, d: root, also: [root + 2, root + 4] });
    this.t += len;
    return this;
  }
  rest(len: number) {
    this.t += len;
    return this;
  }
  /** Home, away, home: enough for an ear to know where it is. */
  settle() {
    return this.chord(0, 0.5).chord(3, 0.5).chord(4, 0.5).chord(0, 0.85).rest(0.25);
  }
  done(tail = 0.25): Score {
    return { clip: { events: this.events, length: this.t + tail }, sing: this.sing };
  }
}

export function after(...scores: Score[]): Score {
  let t = 0;
  const out: Score = { clip: { events: [], length: 0 }, sing: [] };
  for (const s of scores) {
    out.clip.events.push(...s.clip.events.map((e) => ({ ...e, at: e.at + t })));
    out.sing.push(...s.sing.map((n) => ({ ...n, at: n.at + t, end: n.end + t })));
    t += s.clip.length + 0.25;
  }
  out.clip.length = t;
  return out;
}

/** Two sounds back to back, each with its name on it. */
export function versus(...pairs: [string, Score][]): Score {
  const out = after(...pairs.map((p) => p[1]));
  let at = 0;
  out.parts = pairs.map(([label, s]) => {
    const part = { at, label };
    at += s.clip.length + 0.25;
    return part;
  });
  return out;
}
