// A tune, and everything a lab can do to it. No browser APIs, so all of it is tested.
// The drawing and the sound are both made from render(), so the picture is always what you hear.
import type { LabId } from "./labs.ts";
import type { Clip, Sound } from "./questions.ts";

/** Two bars of eighth notes. */
export const STEPS = 16;
export const BASE_BPM = 108;
/** Lowest and highest notes you can draw, counted in scale steps from home (middle C). */
export const LOW = -2;
export const HIGH = 9;

export interface Theme {
  /** Scale steps from home. null is a rest. */
  notes: (number | null)[];
  /** True where a note is struck. False means the note before it is still ringing. */
  strike: boolean[];
}

export type ModeId = "major" | "minor" | "dorian" | "phrygian" | "lydian" | "mixolydian";
export type Instrument = "piano" | "violin" | "flute" | "marimba";
export type Drums = "none" | "backbeat" | "four" | "offbeat";

/** Each lab writes one part of this. All the parts can be played at once. */
export interface Arrangement {
  touch?: number[];
  bpm?: number;
  ending?: number;
  filled?: number[];
  flip?: boolean;
  mirror?: boolean;
  climb?: number;
  mode?: ModeId;
  chords?: number[];
  voice?: (number | null)[];
  swing?: number;
  drums?: Drums;
  loud?: number[];
  instruments?: [Instrument, Instrument];
  recalled?: number[];
}

export const MODES: { id: ModeId; name: string; steps: number[]; plain: string }[] = [
  { id: "major", name: "Major", steps: [0, 2, 4, 5, 7, 9, 11], plain: "the plain one" },
  { id: "minor", name: "Minor", steps: [0, 2, 3, 5, 7, 8, 10], plain: "3, 6 and 7 drop" },
  { id: "dorian", name: "Dorian", steps: [0, 2, 3, 5, 7, 9, 10], plain: "3 and 7 drop" },
  { id: "phrygian", name: "Phrygian", steps: [0, 1, 3, 5, 7, 8, 10], plain: "2, 3, 6 and 7 drop" },
  { id: "lydian", name: "Lydian", steps: [0, 2, 4, 6, 7, 9, 11], plain: "4th rises" },
  { id: "mixolydian", name: "Mixolydian", steps: [0, 2, 4, 5, 7, 9, 10], plain: "7th drops" },
];

export const CHORD_NAMES = ["C", "Dm", "Em", "F", "G", "Am"];
const LETTERS = ["C", "D", "E", "F", "G", "A", "B"];
const mod = (n: number, m: number) => ((n % m) + m) % m;

export const letter = (degree: number) => LETTERS[mod(degree, 7)]!;
export function midiOf(degree: number, mode: ModeId = "major"): number {
  const steps = MODES.find((m) => m.id === mode)!.steps;
  return 60 + 12 * Math.floor(degree / 7) + steps[mod(degree, 7)]!;
}

/** "Ah vous dirai-je, Maman", the French tune Mozart wrote twelve variations on. */
export const MOZART: Theme = tidy({
  notes: [0, 0, 4, 4, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0, 0],
  strike: [true, true, true, true, true, true, true, false, true, true, true, true, true, true, true, false],
});

/** A note can only keep ringing if the step before it is the same pitch. */
export function tidy(theme: Theme): Theme {
  const notes = Array.from({ length: STEPS }, (_, i) => theme.notes[i] ?? null);
  return {
    notes,
    strike: notes.map((n, i) => n !== null && (i === 0 || notes[i - 1] !== n || theme.strike[i] === true)),
  };
}

export const emptyTheme = (): Theme => ({ notes: Array(STEPS).fill(null), strike: Array(STEPS).fill(false) });

export interface Note {
  step: number;
  len: number;
  degree: number;
}

export function struckNotes(theme: Theme): Note[] {
  const out: Note[] = [];
  theme.notes.forEach((n, i) => {
    if (n === null) return;
    if (theme.strike[i]) out.push({ step: i, len: 1, degree: n });
    else out[out.length - 1]!.len += 1;
  });
  return out;
}

function fromNotes(notes: Note[]): Theme {
  const t = emptyTheme();
  for (const n of notes) {
    for (let i = 0; i < n.len; i++) t.notes[n.step + i] = n.degree;
    t.strike[n.step] = true;
  }
  return t;
}

export function nameOf(theme: Theme): string {
  if (JSON.stringify(theme) === JSON.stringify(MOZART)) return "Twinkle";
  return struckNotes(theme).slice(0, 4).map((n) => letter(n.degree)).join("");
}

/** The changes that alter which notes are played: a new ending, a mirror, what you remembered. */
export function applyMelody(theme: Theme, a: Arrangement): Theme {
  let notes = struckNotes(theme);
  if (!notes.length) return theme;
  if (a.recalled) notes = notes.map((n, i) => ({ ...n, degree: a.recalled![i] ?? n.degree }));
  if (a.ending !== undefined) notes = notes.map((n, i) => (i === notes.length - 1 ? { ...n, degree: a.ending! } : n));
  if (a.flip) {
    const all = notes.map((n) => n.degree);
    const sum = Math.min(...all) + Math.max(...all);
    notes = notes.map((n) => ({ ...n, degree: sum - n.degree }));
  }
  if (a.mirror) notes = notes.map((n) => ({ ...n, step: STEPS - n.step - n.len })).reverse();
  if (a.climb) notes = notes.map((n) => ({ ...n, degree: n.degree + a.climb! }));
  return fromNotes(notes);
}

/** Can the gap after note i be walked? Yes if it skips at least one step of the scale. */
export const isLeap = (notes: Note[], i: number) =>
  !!notes[i + 1] && Math.abs(notes[i + 1]!.degree - notes[i]!.degree) >= 2;

export interface TuneEvent {
  at: number;
  dur: number;
  part: "tune" | "fill" | "chord" | "voice" | "drum" | "click";
  kind: Sound["kind"];
  midi?: number;
  gain: number;
  /** Index into struckNotes() for the tune's own notes. */
  note?: number;
}

export interface Rendered {
  events: TuneEvent[];
  /** Seconds from the first beat to the last, not counting the ring at the end. */
  length: number;
}

export function render(theme: Theme, a: Arrangement = {}, opts: { click?: boolean; hats?: boolean; tuneShift?: number } = {}): Rendered {
  const beat = 60 / (a.bpm ?? BASE_BPM);
  const swing = a.swing ?? 0.5;
  const time = (step: number) => {
    const whole = Math.floor(step);
    const start = Math.floor(whole / 2) * beat + (whole % 2 ? beat * swing : 0);
    const width = beat * (whole % 2 ? 1 - swing : swing);
    return start + (step - whole) * width;
  };
  const mode = a.mode ?? "major";
  const melody = applyMelody(theme, a);
  const notes = struckNotes(melody);
  const events: TuneEvent[] = [];
  const lead = Math.max(0, ...(a.touch ?? []).map((ms) => -ms / 1000));

  notes.forEach((n, i) => {
    const kind = a.instruments?.[n.step < STEPS / 2 ? 0 : 1] ?? "piano";
    const gain = 0.85 * (a.loud ? 0.12 + 0.88 * a.loud[n.step]! : 1);
    const walk = a.filled?.includes(i) && isLeap(notes, i);
    const end = time(n.step + n.len);
    const at = time(n.step) + (a.touch?.[i] ?? 0) / 1000 + (opts.tuneShift ?? 0);
    // Passing notes borrow the second half of the last step before the leap.
    const stop = walk ? time(n.step + n.len - 0.5) : end;
    events.push({ at, dur: Math.max(0.12, stop - at) + 0.12, part: "tune", kind, midi: midiOf(n.degree, mode), gain, note: i });
    if (!walk) return;
    const to = notes[i + 1]!.degree;
    const dir = Math.sign(to - n.degree);
    const between = Array.from({ length: Math.abs(to - n.degree) - 1 }, (_, k) => n.degree + dir * (k + 1));
    // Two at most, the ones nearest the note you land on, so it stays a walk and not a blur.
    const passing = between.slice(-2);
    passing.forEach((degree, k) => {
      const from = stop + ((end - stop) * k) / passing.length;
      events.push({ at: from, dur: (end - stop) / passing.length + 0.08, part: "fill", kind, midi: midiOf(degree, mode), gain: gain * 0.8 });
    });
  });

  a.chords?.forEach((root, quarter) => {
    const at = quarter * 2 * beat;
    [0, 2, 4].forEach((third) =>
      events.push({ at, dur: 2 * beat + 0.05, part: "chord", kind: "piano", midi: midiOf(root + third - (root > 3 ? 14 : 7), mode), gain: 0.34 })
    );
  });
  if (a.voice) {
    for (let i = 0; i < 8; i++) {
      const degree = a.voice[i];
      if (degree === null || degree === undefined || (i > 0 && a.voice[i - 1] === degree)) continue;
      let len = 1;
      while (a.voice[i + len] === degree) len++;
      events.push({ at: i * beat, dur: len * beat + 0.08, part: "voice", kind: "piano", midi: midiOf(degree, mode), gain: 0.6 });
    }
  }
  const drum = (kind: Sound["kind"], step: number, gain: number) =>
    events.push({ at: time(step), dur: 0.4, part: "drum", kind, gain });
  if (a.drums && a.drums !== "none") {
    for (let bar = 0; bar < STEPS; bar += 8) {
      (a.drums === "four" ? [0, 2, 4, 6] : [0, 4]).forEach((s) => drum("kick", bar + s, 0.7));
      (a.drums === "offbeat" ? [1, 3, 5, 7] : [2, 6]).forEach((s) => drum("snare", bar + s, a.drums === "offbeat" ? 0.28 : 0.45));
    }
  }
  if (opts.hats || (a.drums && a.drums !== "none")) for (let s = 0; s < STEPS; s++) drum("hat", s, s % 2 ? 0.22 : 0.32);
  if (opts.click) for (let b = 0; b < 8; b++) events.push({ at: b * beat, dur: 0.1, part: "click", kind: "click", gain: 0.5 });

  if (lead) events.forEach((e) => (e.at += lead));
  events.sort((x, y) => x.at - y.at);
  return { events, length: 8 * beat + lead };
}

export function toClip(r: Rendered): Clip {
  return {
    events: r.events.map((e) => ({
      at: Math.max(0, e.at),
      sound: (e.midi === undefined
        ? { kind: e.kind, gain: e.gain }
        : { kind: e.kind, freq: 440 * 2 ** ((e.midi - 69) / 12), gain: e.gain, dur: e.dur }) as Sound,
    })),
    length: r.length + 0.35,
  };
}

/** Which notes sound during a quarter of the tune, and for how many steps. */
function segment(theme: Theme, quarter: number) {
  return theme.notes.slice(quarter * 4, quarter * 4 + 4);
}

/** Share of a quarter, 0 to 1, where the tune's note is one of the chord's notes. */
export function chordFit(theme: Theme, quarter: number, root: number): number {
  const notes = segment(theme, quarter).filter((n): n is number => n !== null);
  if (!notes.length) return 1;
  const chord = [root, root + 2, root + 4].map((d) => mod(d, 7));
  return notes.filter((n) => chord.includes(mod(n, 7))).length / notes.length;
}

/**
 * Four chords that go with the tune. The best fit wins, but staying on the same chord costs a
 * little, so the harmony moves when another chord fits nearly as well. Ends on C if the tune does.
 */
export function bestChords(theme: Theme): number[] {
  const lean = [0.09, 0, 0, 0.06, 0.07, 0.03];
  const out: number[] = [];
  for (let q = 0; q < 4; q++) {
    const notes = segment(theme, q);
    const strong = notes[0];
    const last = notes.filter((n): n is number => n !== null).at(-1);
    const score = (r: number) =>
      chordFit(theme, q, r) + lean[r]! -
      (r === out[q - 1] ? 0.35 : 0) +
      (strong !== null && strong !== undefined && [0, 2, 4].some((t) => mod(r + t, 7) === mod(strong, 7)) ? 0.2 : 0) +
      (q === 3 && r === 0 && last !== undefined && mod(last, 7) === 0 ? 0.6 : 0);
    out.push([0, 1, 2, 3, 4, 5].reduce((best, r) => (score(r) > score(best) ? r : best), 0));
  }
  return out;
}

/** The chord that shares the least with the tune. */
export function worstChords(theme: Theme): number[] {
  return [0, 1, 2, 3].map((q) => [1, 2, 0, 3, 4, 5].reduce((w, r) => (chordFit(theme, q, r) < chordFit(theme, q, w) ? r : w), 1));
}

/** The tune's note on each beat, holding over rests. */
export function onBeats(theme: Theme): number[] {
  let last = theme.notes.find((n) => n !== null) ?? 0;
  return Array.from({ length: 8 }, (_, b) => (last = theme.notes[b * 2] ?? last));
}

const AGREE = [0, 3, 4, 7, 8, 9];
export const agrees = (a: number, b: number) => AGREE.includes(mod(Math.abs(midiOf(a) - midiOf(b)), 12));

export function countMotion(upper: number[], lower: (number | null)[]) {
  const c = { opposite: 0, together: 0, held: 0 };
  for (let i = 1; i < 8; i++) {
    const u = Math.sign(upper[i]! - upper[i - 1]!);
    const l = Math.sign((lower[i] ?? 0) - (lower[i - 1] ?? 0));
    if (u && l) u === l ? c.together++ : c.opposite++;
    else if (u || l) c.held++;
  }
  return c;
}

export const INTERVAL_NAMES = [
  "same note", "minor 2nd", "major 2nd", "minor 3rd", "major 3rd", "perfect 4th", "tritone",
  "perfect 5th", "minor 6th", "major 6th", "minor 7th", "major 7th", "octave",
];
export function intervalName(semitones: number): string {
  const s = Math.abs(semitones);
  return s <= 12 ? INTERVAL_NAMES[s]! : `octave and a ${INTERVAL_NAMES[s - 12]}`;
}

/** Everything you chose, at once: your tune, then its other shape, over your chords and drums. */
export function renderAll(theme: Theme, kept: Partial<Record<LabId, Arrangement>>): Rendered {
  const { memory: _alone, pattern, ...rest } = kept;
  const all: Arrangement = Object.assign({}, ...Object.values(rest));
  const first = render(theme, all);
  if (!pattern) return first;
  const turned = applyMelody(applyMelody(theme, { ending: all.ending }), pattern);
  const second = render(turned, {
    ...all,
    ending: undefined,
    touch: undefined,
    filled: undefined,
    voice: undefined,
    chords: all.chords && bestChords(turned),
  });
  return join([first, second], 0);
}

function join(parts: Rendered[], gap: number): Rendered {
  let start = 0;
  const events: TuneEvent[] = [];
  parts.forEach((p, i) => {
    events.push(...p.events.map((e) => ({ ...e, at: e.at + start })));
    start += p.length + (i < parts.length - 1 ? gap : 0);
  });
  return { events, length: start };
}

export interface Section {
  id: LabId | "theme" | "all";
  at: number;
  length: number;
}

/** The whole piece: your tune, every variation you kept, then all of them together. */
export function renderPiece(theme: Theme, kept: Partial<Record<LabId, Arrangement>>, order: LabId[]): Rendered & { sections: Section[] } {
  const done = order.filter((id) => kept[id]);
  const parts: { id: Section["id"]; r: Rendered }[] = [
    { id: "theme", r: render(theme) },
    ...done.map((id) => ({ id, r: render(theme, kept[id]) })),
    ...(done.length > 1 ? [{ id: "all" as const, r: renderAll(theme, kept) }] : []),
  ];
  const gap = 0.45;
  let at = 0;
  const sections = parts.map(({ id, r }) => {
    const s = { id, at, length: r.length };
    at += r.length + gap;
    return s;
  });
  return { ...join(parts.map((p) => p.r), gap), sections };
}
