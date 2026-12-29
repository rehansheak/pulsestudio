// Everything the course can ask. The right answer always comes from the sound that was built.
import { ADVANCED } from "./advanced.ts";
import { KEYS, SCALE, type Rng, beatName, chordLabel, chords, drumPattern, keyFor, pick, scale, shuffle } from "./bits.ts";
import { Build, Name, type Score, type Show, after, nameOfNote, versus } from "./score.ts";
import { INTERVAL_NAMES, letter, midiOf } from "./tune.ts";

export type SkillId =
  | "home" | "pull" | "calm" | "who3"
  | "pulse" | "echo" | "drawn" | "meter"
  | "steps" | "leap" | "mode" | "who7" | "back"
  | "triad" | "color" | "away" | "loop"
  | "read" | "place" | "sight"
  | "black" | "signature" | "bass" | "moved"
  | "sixteen" | "offbeat" | "six" | "written"
  | "interval" | "gap" | "dictate" | "match"
  | "quality" | "seventh" | "bottom" | "cadence"
  | "progress" | "fit" | "compose";

export const SKILLS: Record<SkillId, { name: string; can: string }> = {
  home: { name: "Home", can: "hear when a tune gets home" },
  pull: { name: "Pull", can: "feel where a note wants to go" },
  calm: { name: "Resting notes", can: "tell a resting note from a restless one" },
  who3: { name: "Do, mi or sol", can: "name do, mi and sol by ear" },
  pulse: { name: "The beat", can: "keep a beat when the drums stop" },
  echo: { name: "Echo", can: "copy a rhythm after one listen" },
  drawn: { name: "Rhythm pictures", can: "match a rhythm to its picture" },
  meter: { name: "Threes and fours", can: "hear whether music counts in 3 or 4" },
  steps: { name: "Half and whole steps", can: "tell a half step from a whole step" },
  leap: { name: "Step or leap", can: "hear when a tune jumps" },
  mode: { name: "Major or minor", can: "hear major turn to minor" },
  who7: { name: "Any note", can: "name notes of the scale by ear" },
  back: { name: "Play it back", can: "play a short tune back by ear" },
  triad: { name: "Building chords", can: "build a chord on any note" },
  color: { name: "Bright or dark", can: "tell a major chord from a minor one" },
  away: { name: "Home and away", can: "hear a chord leave home" },
  loop: { name: "Chord order", can: "write down chords by ear" },
  read: { name: "Reading notes", can: "read a note on the staff" },
  place: { name: "Writing notes", can: "write a note on the staff" },
  sight: { name: "Reading a line", can: "play a line you've never heard" },
  black: { name: "Sharps and flats", can: "find any note on a piano" },
  signature: { name: "Key signatures", can: "name a key from its sharps or flats" },
  bass: { name: "Bass clef", can: "read the bass clef" },
  moved: { name: "Changing key", can: "hear a song move to a new home" },
  sixteen: { name: "Fast notes", can: "tap back sixteenth notes" },
  offbeat: { name: "Off the beat", can: "hear a rhythm land between the beats" },
  six: { name: "Twos and threes", can: "hear whether beats split in two or three" },
  written: { name: "Written rhythm", can: "read real rhythm notation" },
  interval: { name: "Intervals", can: "name the distance between two notes by ear" },
  gap: { name: "Intervals on paper", can: "name an interval on the staff" },
  dictate: { name: "Dictation", can: "write down a tune you hear" },
  match: { name: "Spot the score", can: "match a tune to its sheet music" },
  quality: { name: "Four kinds of chord", can: "tell major, minor, diminished and augmented apart" },
  seventh: { name: "Seventh chords", can: "hear the fourth note in a chord" },
  bottom: { name: "Inversions", can: "hear which note is on the bottom of a chord" },
  cadence: { name: "Cadences", can: "hear how a phrase ends" },
  progress: { name: "Five chords", can: "write down five different chords by ear" },
  fit: { name: "Choosing chords", can: "pick the chord that holds up a tune" },
  compose: { name: "Writing", can: "write an answer to a musical question" },
};

export interface Option {
  label: string;
  rhythm?: number[];
  /** Real notation, in sixteenths. */
  written?: number[];
  staff?: number[];
}
/** Something printed on the stage while you decide. */
export interface Paper {
  notes: number[];
  /** Sharps if positive, flats if negative. */
  sign?: number;
}
interface Base {
  skill: SkillId;
  prompt: string;
  score: Score;
  /** What to say once they've answered. It has to teach something, right or wrong. */
  say: (given: number[], right: boolean) => string;
  /** Played after a wrong answer: what they chose, then what it was. */
  compare?: (given: number[]) => Score;
}
export type Question = Base & (
  | { kind: "pick"; options: Option[]; answer: number; eyes: number; reveal: Show; paper?: Paper }
  | { kind: "tap"; notes: number[]; answers: number[]; key: number; dark?: boolean; staff?: number; stuck?: number; clef?: "bass" }
  | { kind: "keys"; low: number; high: number; answers: number[] }
  | { kind: "compose"; given: number[]; blanks: number; notes: number[]; rules: { text: string; ok: (line: number[]) => boolean }[] }
  | { kind: "build"; notes: number[]; root: number; answers: number[] }
  | { kind: "beat"; bpm: number }
  | { kind: "echo"; pattern: number[]; bpm: number; grid?: number }
  | { kind: "slots"; chords: number[]; choices: number[] }
  | { kind: "place"; note: number }
  | { kind: "play"; line: number[]; notes: number[]; staff: boolean; write?: boolean }
);

/** Tunes that stop right before home. */
export const UNFINISHED = [
  [2, 2, 3, 4, 4, 3, 2, 1], [4, 3, 2, 1], [0, 2, 4, 3, 2, 1], [0, 4, 5, 4, 3, 2, 1],
  [4, 5, 6], [2, 4, 5, 6], [7, 5, 4, 2, 1], [0, 1, 2, 4, 2, 1],
];
/** Where each restless note goes when you let it. */
export const GOES_TO: Record<number, number[]> = { 1: [0, 2], 3: [2], 5: [4], 6: [7, 0] };
const TOWARD: Record<number, number[]> = { 1: [4, 3, 2, 1], 3: [0, 2, 4, 3], 5: [2, 3, 4, 5], 6: [4, 5, 6] };

function homePhrase(ds: number[], key: number, chords: boolean, end?: number): Score {
  const b = new Build(key);
  ds.forEach((d, i) => {
    if (chords && i === 0) b.under(0, 0.42 * ds.length);
    if (chords && i === ds.length - 1) b.under(4, 0.9);
    b.note(d, i === ds.length - 1 ? 0.7 : 0.42);
  });
  if (end !== undefined) b.under(0, 1.1).note(end, 1);
  return b.done(end === undefined ? 0.1 : 0.2);
}

export const FEELS = [
  "Do is home. Nothing left to wait for.",
  "Re sits one step above home and tips back down.",
  "Mi rests, softly.",
  "Fa leans on mi, half a step below it.",
  "Sol stands on its own, bright and steady.",
  "La drifts, and usually settles on sol.",
  "Ti is half a step from home, and it can't stand it.",
];
const feel = (d: number) => FEELS[((d % 7) + 7) % 7]!;

const RHYTHMS = [
  // Which eighth notes of the bar are struck.
  [[0, 2, 4, 6], [0, 2, 3, 4, 6], [0, 1, 2, 4, 6], [0, 2, 4, 5, 6], [0, 1, 2, 3, 4, 6], [0, 2, 4, 6, 7], [0, 1, 2, 4, 5, 6]],
  [[0, 2, 6], [0, 4, 6], [0, 2, 3, 6], [0, 1, 4, 6], [0, 2, 4, 5], [0, 4, 5, 6, 7], [0, 1, 2, 6]],
  [[0, 3, 4, 6], [0, 3, 6], [0, 2, 3, 5, 6], [0, 1, 3, 4, 6], [0, 3, 5, 6], [0, 2, 5, 6]],
];
export type Maker = (level: number, r: Rng) => Question;
const MAKERS: Record<SkillId, Maker> = {
  ...ADVANCED,
  home(level, r) {
    const key = keyFor(level, r);
    const ds = pick(level < 2 ? UNFINISHED.slice(0, 4) : UNFINISHED, r);
    const near = ds[ds.length - 1]! > 3 ? 7 : 0;
    return {
      skill: "home", kind: "tap", key, notes: SCALE, answers: [0, 7],
      prompt: "It stops one note early. Tap the note that finishes it.",
      score: homePhrase(ds, key, level < 3),
      say: (g, ok) => (ok ? "That's home. The tune can stop now." : `You picked ${nameOfNote(g[0]!)}. ${feel(g[0]!)} Hear that ending, then do.`),
      compare: (g) => versus(["Yours", homePhrase(ds.slice(-3), key, true, g[0]!)], ["Home", homePhrase(ds.slice(-3), key, true, near)]),
    };
  },
  pull(level, r) {
    const key = keyFor(level, r);
    const from = pick(level < 2 ? [6, 1] : level < 3 ? [6, 1, 3] : [6, 1, 3, 5], r);
    const line = (end?: number) => {
      const b = new Build(key);
      b.under(0, 1.2).line(TOWARD[from]!.slice(0, -1)).under(from === 5 ? 3 : 4, 1.1).note(from, 1);
      if (end !== undefined) b.under(0, 1.1).note(end, 0.9);
      return b.done(0.1);
    };
    const to = GOES_TO[from]!;
    return {
      skill: "pull", kind: "tap", key, notes: SCALE, answers: to, stuck: from,
      prompt: `It stopped on ${nameOfNote(from)}. Where does ${nameOfNote(from)} want to go?`,
      score: line(),
      say: (g, ok) =>
        ok
          ? from === 1 && g[0] === 2 ? "Re can climb to mi, and mi rests too. Most tunes let it drop to do." : `${feel(from)} You let it go.`
          : `${Name(g[0]!)} doesn't let it settle. ${feel(from)} Hear both.`,
      compare: (g) => versus(["Yours", line(g[0]!)], ["Let go", line(to[0]!)]),
    };
  },
  calm(level, r) {
    const key = keyFor(level, r);
    const d = pick(r() < 0.5 ? [0, 2, 4] : level < 3 ? [1, 3, 6] : [1, 3, 5, 6], r);
    const rests = [0, 2, 4].includes(d);
    const play = (n: number) => new Build(key).settle().note(n, 1.3);
    return {
      skill: "calm", kind: "pick", options: [{ label: "Resting" }, { label: "Restless" }], answer: rests ? 0 : 1, eyes: 1, reveal: scale(d),
      prompt: "After the chords, one note sings. Is it resting or restless?",
      score: play(d).done(),
      say: () => `That was ${nameOfNote(d)}. ${feel(d)}`,
      compare: () => {
        const b = new Build(key).under(0, 1.6).note(d, 1.3);
        if (!rests) b.under(0, 1.2).note(GOES_TO[d]![0]!, 1);
        return b.done();
      },
    };
  },
  who3(level, r) {
    return who("who3", level < 2 ? [0, 2, 4] : [0, 2, 4, 7], level, r);
  },
  who7(level, r) {
    return who("who7", level < 2 ? [0, 1, 2, 4] : level < 3 ? [0, 1, 2, 3, 4] : SCALE, level, r);
  },
  pulse(level, r) {
    const bpm = level < 2 ? pick([88, 96, 104], r) : level < 3 ? pick([76, 112, 120], r) : pick([66, 72, 132], r);
    return {
      skill: "pulse", kind: "beat", bpm,
      prompt: "Tap along. When the drums stop, keep going.",
      score: new Build().done(), say: () => "",
    };
  },
  echo(level, r) {
    const pattern = pick(RHYTHMS[level - 1]!, r);
    const bpm = pick([84, 92, 100], r);
    return { skill: "echo", kind: "echo", pattern, bpm, prompt: "Listen once. Then tap it back.", score: drumPattern(pattern, bpm), say: () => "" };
  },
  drawn(level, r) {
    const all = shuffle(level < 3 ? RHYTHMS[level - 1]! : [...RHYTHMS[1]!, ...RHYTHMS[2]!], r).slice(0, 3);
    const answer = Math.floor(r() * 3);
    const bpm = 92;
    return {
      skill: "drawn", kind: "pick", answer, eyes: 1, reveal: { as: "rhythm", pattern: all[answer]! }, options: all.map((rhythm, i) => ({ label: `Picture ${i + 1}`, rhythm })),
      prompt: "Which picture did you hear? Wider means longer.",
      score: drumPattern(all[answer]!, bpm),
      say: (g, ok) => {
        if (ok) return `${all[answer]!.length} notes, and the long ones are wide.`;
        const mine = all[g[0]!]!;
        const first = [0, 1, 2, 3, 4, 5, 6, 7].find((s) => mine.includes(s) !== all[answer]!.includes(s))!;
        return `They split at ${beatName(first)}. Yours ${mine.includes(first) ? "has" : "doesn't have"} a note there. Hear yours, then the real one.`;
      },
      compare: (g) => versus(["Yours", drumPattern(all[g[0]!]!, bpm)], ["What played", drumPattern(all[answer]!, bpm)]),
    };
  },
  meter(level, r) {
    const n = pick([3, 4], r);
    const play = (m: number) => {
      const b = new Build(level < 2 ? 0 : pick(KEYS, r));
      const beat = level < 3 ? 0.5 : 0.36;
      const bars = m === 3 ? 4 : 3;
      for (let bar = 0; bar < bars; bar++) {
        const root = [0, 3, 4, 0][bar]!;
        for (let i = 0; i < m; i++) {
          const at = (bar * m + i) * beat;
          if (i === 0) {
            if (level < 2) b.put("kick", at, { gain: 0.8 });
            const low = midiOf(root - 14) + b.key;
            b.put("piano", at, { freq: 440 * 2 ** (((low < 36 ? low + 12 : low) - 69) / 12), dur: beat, gain: 0.85 });
          } else [0, 2, 4].forEach((c) => b.put("piano", at, { freq: 440 * 2 ** ((midiOf(root + c - 7) + b.key - 69) / 12), dur: beat * 0.7, gain: 0.24 }));
          b.sing.push({ at, end: at + beat * 0.8, d: i });
        }
      }
      b.t = bars * m * beat;
      return b.done();
    };
    return {
      skill: "meter", kind: "pick", options: [{ label: "Threes" }, { label: "Fours" }], answer: n - 3, eyes: 1, reveal: { as: "count", to: n },
      prompt: "Count from one heavy beat to the next. Threes or fours?",
      score: play(n),
      say: () => (n === 3 ? "ONE two three, ONE two three. A waltz does this." : "ONE two three four. Most songs on the radio do this."),
      compare: () => play(n),
    };
  },
  steps(level, r) {
    const half = r() < 0.5;
    const low = half ? pick([2, 6], r) : pick(level < 2 ? [0, 1, 4] : [0, 1, 3, 4, 5], r);
    const key = pick([-4, -2, 0, 1, 3], r);
    const up = level < 3 || r() < 0.5;
    const base = midiOf(low) + key;
    const play = (size: number) => {
      const b = new Build();
      const pair = up ? [base, base + size] : [base + size, base];
      pair.forEach((m, i) => {
        b.put("piano", i * 0.7, { freq: 440 * 2 ** ((m - 69) / 12), dur: 0.9, gain: 0.85 });
        b.sing.push({ at: i * 0.7, end: i * 0.7 + 0.6, d: m === base ? low : low + 1 });
      });
      b.t = 1.6;
      return b.done();
    };
    const names: [string, string] = half ? ["Half step", "Whole step"] : ["Whole step", "Half step"];
    return {
      skill: "steps", kind: "pick", options: [{ label: "Half step" }, { label: "Whole step" }], answer: half ? 0 : 1, eyes: 2, reveal: scale(low, low + 1),
      prompt: "Half step or whole step?",
      score: play(half ? 1 : 2),
      say: (_g, ok) =>
        half ? `Half step. The two notes nearly touch, like a shark coming.${ok ? "" : " Hear it, then a whole step."}`
          : `Whole step. There's room for one more note in between.${ok ? "" : " Hear it, then a half step."}`,
      compare: () => versus([names[0], play(half ? 1 : 2)], [names[1], play(half ? 2 : 1)]),
    };
  },
  leap(level, r) {
    const isLeap = r() < 0.5;
    const from = pick([0, 1, 2, 3, 4], r);
    const size = isLeap ? pick(level < 2 ? [4, 5] : level < 3 ? [3, 4] : [2, 3], r) : 1;
    const down = level > 1 && r() < 0.5;
    const pair = down ? [from + size, from] : [from, from + size];
    const half = Math.abs(midiOf(pair[1]!) - midiOf(pair[0]!));
    const b = new Build().note(pair[0]!, 0.6).note(pair[1]!, 1);
    return {
      skill: "leap", kind: "pick", options: [{ label: "Step" }, { label: "Leap" }], answer: isLeap ? 1 : 0, eyes: 2, reveal: scale(...pair),
      prompt: "Next door, or did it jump?",
      score: b.done(),
      say: () =>
        isLeap ? `${Name(pair[0]!)} to ${nameOfNote(pair[1]!)}. It jumped over ${size - 1} ${size === 2 ? "note" : "notes"}. The full name is a ${INTERVAL_NAMES[half]}.`
          : `${Name(pair[0]!)} to ${nameOfNote(pair[1]!)}, right next door. The full name is a ${INTERVAL_NAMES[half]}.`,
      compare: () => {
        const walk = new Build();
        const dir = Math.sign(pair[1]! - pair[0]!);
        for (let d = pair[0]!; d !== pair[1]! + dir; d += dir) walk.note(d, 0.4);
        return versus(["What played", new Build().note(pair[0]!, 0.6).note(pair[1]!, 0.9).done()], ["Every note on the way", walk.done()]);
      },
    };
  },
  mode(level, r) {
    const minor = r() < 0.5;
    const key = keyFor(level, r);
    const ds = pick([[0, 1, 2, 1, 0], [4, 3, 2, 1, 0], [0, 2, 4, 2, 0], [0, 1, 2, 3, 2, 1, 0]], r);
    const play = (m: "major" | "minor") => new Build(key, m).under(0, 2).line(ds.slice(0, -1), level < 3 ? 0.45 : 0.32).note(ds[ds.length - 1]!, 0.9).done();
    return {
      skill: "mode", kind: "pick", options: [{ label: "Major" }, { label: "Minor" }], answer: minor ? 1 : 0, eyes: 1,
      reveal: { as: "notes", notes: [0, 1, 2, 3, 4], star: [2], mode: minor ? "minor" : undefined },
      prompt: "Major or minor?",
      score: play(minor ? "minor" : "major"),
      say: (_g, ok) =>
        `${minor ? "Minor. Mi dropped half a step, and the whole tune got darker." : "Major. Mi is standing at full height."}${ok ? "" : " Hear it, then the other one."}`,
      compare: () => versus([minor ? "Minor" : "Major", play(minor ? "minor" : "major")], [minor ? "Major" : "Minor", play(minor ? "major" : "minor")]),
    };
  },
  back(level, r) {
    const length = level + 2;
    const pool = level < 2 ? [0, 1, 2] : level < 3 ? [0, 1, 2, 3, 4] : [0, 1, 2, 3, 4, 5];
    const line = [0];
    while (line.length < length) {
      const last = line[line.length - 1]!;
      line.push(pick(pool.filter((d) => d !== last && Math.abs(d - last) <= (level < 2 ? 1 : 2)), r));
    }
    return {
      skill: "back", kind: "play", line, notes: level < 2 ? [0, 1, 2] : [0, 1, 2, 3, 4, 5].slice(0, level + 3), staff: false,
      prompt: "Listen, then play it back. It starts on do.",
      score: new Build().line(line, 0.55).done(),
      say: (g, ok) => {
        if (ok) return `${line.map(nameOfNote).join(", ")}. By ear.`;
        const i = line.findIndex((d, k) => g[k] !== d);
        if (!i) return `It starts on do, and you started on ${nameOfNote(g[0]!)}. Hear yours, then the real one.`;
        const [was, now] = [line[i]!, line[i - 1]!];
        return `Note ${i + 1} is where it went. The tune ${was > now ? "went up" : "went down"} to ${nameOfNote(was)}. Hear yours, then the real one.`;
      },
      compare: (g) => versus(["Yours", new Build().line(g, 0.5).done()], ["The tune", new Build().line(line, 0.5).done()]),
    };
  },
  triad(level, r) {
    const root = pick(level < 2 ? [0, 3, 4] : [0, 1, 2, 3, 4, 5], r);
    const answers = [root + 2, root + 4];
    const play = (ds: number[]) => {
      const b = new Build();
      ds.forEach((d) => b.note(d, 0.28));
      ds.forEach((d) => b.put("piano", b.t, { freq: 440 * 2 ** ((midiOf(d) - 69) / 12), dur: 1.2, gain: 0.5 }));
      b.sing.push({ at: b.t, end: b.t + 1, d: ds[0]!, also: ds.slice(1) });
      b.t += 1.1;
      return b.done();
    };
    return {
      skill: "triad", kind: "build", root, answers, notes: Array.from({ length: 10 }, (_, i) => i),
      prompt: `Build a chord on ${nameOfNote(root)}. Tap two more notes.`,
      score: new Build().note(root, 0.6).done(),
      say: (_g, ok) => (ok ? `${Name(root)}, ${nameOfNote(answers[0]!)}, ${nameOfNote(answers[1]!)}. Skip one, take one, skip one, take one.` : `Start on ${nameOfNote(root)}, skip one, take ${nameOfNote(answers[0]!)}, skip one, take ${nameOfNote(answers[1]!)}. Hear yours, then that.`),
      compare: (g) => versus(["Yours", play([root, ...g].sort((a, b) => a - b))], ["The chord", play([root, ...answers])]),
    };
  },
  color(level, r) {
    const minor = r() < 0.5;
    const low = level < 2 ? 0 : pick([-5, -3, -1, 2, 4], r);
    const play = (m: boolean) => {
      const b = new Build();
      const ms = [60, m ? 63 : 64, 67].map((x) => x + low);
      const f = (x: number) => 440 * 2 ** ((x - 69) / 12);
      if (level < 3) ms.forEach((x, i) => b.put("piano", i * 0.28, { freq: f(x), dur: 0.5, gain: 0.7 }));
      const at = level < 3 ? 0.95 : 0;
      ms.forEach((x) => b.put("piano", at, { freq: f(x), dur: 1.4, gain: 0.5 }));
      if (level < 3) [0, 2, 4].forEach((d, i) => b.sing.push({ at: i * 0.28, end: i * 0.28 + 0.24, d }));
      b.sing.push({ at, end: at + 1.1, d: 0, also: [2, 4] });
      b.t = at + 1.3;
      return b.done();
    };
    return {
      skill: "color", kind: "pick", options: [{ label: "Major" }, { label: "Minor" }], answer: minor ? 1 : 0, eyes: 3,
      reveal: { as: "notes", notes: [0, 2, 4], star: [2], mode: minor ? "minor" : undefined },
      prompt: "Is this chord major or minor?",
      score: play(minor),
      say: (_g, ok) => `${minor ? "Minor. The middle note sits half a step lower." : "Major. The middle note sits high."}${ok ? "" : " Hear it, then the other one. Only the middle moves."}`,
      compare: () => versus([minor ? "Minor" : "Major", play(minor)], [minor ? "Major" : "Minor", play(!minor)]),
    };
  },
  away(level, r) {
    const key = keyFor(level, r);
    if (level < 2) {
      const homeEnd = r() < 0.5;
      const start = pick([[0, 3, 4], [0, 4, 3], [0, 3, 0]], r);
      return {
        skill: "away", kind: "pick", options: [{ label: "Home" }, { label: "Away" }], answer: homeEnd ? 0 : 1, eyes: 4, reveal: scale(homeEnd ? 0 : 4),
        prompt: "Four chords. Did the last one land at home, or is it still away?",
        score: chords([...start, homeEnd ? 0 : 4], key),
        say: () => (homeEnd ? "Home. That's the chord built on do." : "Away. That's the chord built on sol. It has ti inside it, and ti wants to go home."),
        compare: () => (homeEnd ? chords([4, 0], key) : versus(["Left hanging", chords([0, 4], key)], ["Let go", chords([4, 0], key)])),
      };
    }
    const root = pick([0, 3, 4], r);
    return {
      skill: "away", kind: "pick", options: [0, 3, 4].map((c) => ({ label: chordLabel(c) })), answer: [0, 3, 4].indexOf(root), eyes: 1, reveal: scale(root),
      prompt: "After the pause, one chord. Which one is it?",
      score: after(new Build(key).settle().done(), chords([root], key, 1.3)),
      say: () => (root === 0 ? "Home. It doesn't ask for anything." : root === 3 ? "Out. Built on fa. It has left the house, but it isn't in a hurry." : "Away. Built on sol, with ti inside it. It pulls."),
      compare: (g) => versus(["Yours", chords([0, [0, 3, 4][g[0]!]!, 0], key)], ["What played", chords([0, root, 0], key)]),
    };
  },
  loop(level, r) {
    const choices = level < 2 ? [0, 4] : level < 3 ? [0, 3, 4] : [0, 3, 4, 5];
    let line: number[];
    do line = [0, pick(choices, r), pick(choices, r), pick(choices, r)];
    while (new Set(line).size < 2 || line.some((c, i) => i > 1 && c === line[i - 1] && c === line[i - 2]));
    return {
      skill: "loop", kind: "slots", chords: line, choices,
      prompt: "Four chords. Put them in order. The first one is home.",
      score: chords(line, 0, 1),
      say: (g, ok) => {
        if (ok) return level < 3 ? "You just wrote down chords by ear." : "You just wrote down chords by ear. Loops of these four chords run through a huge number of pop songs.";
        const i = line.findIndex((c, k) => g[k] !== c);
        return `Chord ${i + 1} is ${chordLabel(line[i]!)}. Hear your order, then the real one.`;
      },
      compare: (g) => versus(["Yours", chords(g, 0, 0.8)], ["What played", chords(line, 0, 0.8)]),
    };
  },
  read(level, r) {
    const d = pick(level < 2 ? [0, 1, 2, 3, 4] : level < 3 ? SCALE : [2, 3, 4, 5, 6, 7, 8, 9], r);
    const notes = level < 2 ? [0, 1, 2, 3, 4] : level < 3 ? SCALE : [2, 3, 4, 5, 6, 7, 8, 9];
    return {
      skill: "read", kind: "tap", key: 0, notes, answers: [d], staff: d,
      prompt: "Who is this on the staff?",
      score: { clip: { events: [], length: 0 }, sing: [] },
      say: (g, ok) => (ok ? `${letter(d)}, which is ${nameOfNote(d)} when C is home. ${staffHint(d)}` : `You tapped ${letter(g[0]!)}. This one is ${letter(d)}. ${staffHint(d)}`),
      compare: (g) => new Build().note(g[0]!, 0.7).rest(0.2).note(d, 1).done(),
    };
  },
  place(level, r) {
    const d = pick(level < 2 ? [0, 1, 2, 3, 4] : level < 3 ? SCALE : [1, 3, 5, 6, 7, 8, 9], r);
    return {
      skill: "place", kind: "place", note: d,
      prompt: `Put ${letter(d)} on the staff. Drag the note.`,
      score: new Build().note(d, 0.9).done(),
      say: (g, ok) => (ok ? staffHint(d) : `That's ${letter(g[0]!)}, ${Math.abs(g[0]! - d)} ${Math.abs(g[0]! - d) === 1 ? "place" : "places"} too ${g[0]! > d ? "high" : "low"}. ${staffHint(d)}`),
      compare: (g) => new Build().note(g[0]!, 0.7).rest(0.2).note(d, 1).done(),
    };
  },
  sight(level, r) {
    const line = [pick(level < 2 ? [0, 2] : [0, 2, 4], r)];
    while (line.length < level + 2) {
      const last = line[line.length - 1]!;
      line.push(pick([0, 1, 2, 3, 4, ...(level > 2 ? [5, 6, 7] : [])].filter((d) => d !== last && Math.abs(d - last) <= level), r));
    }
    return {
      skill: "sight", kind: "play", line, notes: level > 2 ? SCALE : [0, 1, 2, 3, 4], staff: true,
      prompt: "Nobody's going to play it for you. Read it and play it.",
      score: { clip: { events: [], length: 0 }, sing: [] },
      say: (g, ok) => {
        if (ok) return "You played music you'd never heard.";
        const i = line.findIndex((d, k) => g[k] !== d);
        return `Note ${i + 1} is ${letter(line[i]!)}. ${i ? `It's ${Math.abs(line[i]! - line[i - 1]!)} ${Math.abs(line[i]! - line[i - 1]!) === 1 ? "place" : "places"} ${line[i]! > line[i - 1]! ? "above" : "below"} the one before.` : staffHint(line[i]!)}`;
      },
      compare: () => new Build().line(line, 0.5).done(),
    };
  },
};

function staffHint(d: number): string {
  return [
    "C hangs under the staff on its own little line.", "D sits just under the bottom line.", "E is on the bottom line.", "F is in the lowest space.",
    "G is on the second line, the one the curly clef wraps around.", "A is in the second space.", "B is on the middle line.",
    "This C is in the third space.", "D is on the fourth line.", "E is in the top space.",
  ][d] ?? "";
}

function who(skill: "who3" | "who7", notes: number[], level: number, r: Rng): Question {
  const key = keyFor(level, r);
  const d = pick(notes, r);
  const kind = level < 3 || skill === "who7" ? "piano" : "marimba";
  const sung = (n: number) => new Build(key, "major", kind).settle().note(n, 1.2).done();
  return {
    skill, kind: "tap", key, notes, answers: [d], dark: true,
    prompt: "The lights are off. Who's singing?",
    score: sung(d),
    say: (g, ok) => (ok ? feel(d) : `You picked ${nameOfNote(g[0]!)}, but it was ${nameOfNote(d)}. ${feel(d)} Hear them both walk home.`),
    compare: (g) => {
      const walk = (n: number) => {
        const b = new Build(key, "major", kind).under(0, 2);
        const end = n > 4 ? 7 : 0;
        for (let x = n; x !== end; x += Math.sign(end - n)) b.note(x, 0.45);
        return b.note(end, 0.8).done();
      };
      return versus([Name(g[0]!), walk(g[0]!)], [Name(d), walk(d)]);
    },
  };
}

export const makeQuestion = (skill: SkillId, level: number, rng: Rng = Math.random): Question =>
  MAKERS[skill](Math.max(1, Math.min(3, level)), rng);

export function isRight(q: Question, given: number[]): boolean {
  switch (q.kind) {
    case "pick": return given[0] === q.answer;
    case "tap":
    case "keys": return q.answers.includes(given[0]!);
    case "compose": return given.length === q.blanks && q.rules.every((x) => x.ok([...q.given, ...given]));
    case "build": return q.answers.length === given.length && q.answers.every((a) => given.includes(a));
    case "slots": return q.chords.every((c, i) => given[i] === c);
    case "place": return given[0] === q.note;
    case "play": return q.line.length === given.length && q.line.every((d, i) => given[i] === d);
    default: return given[0] === 1;
  }
}

const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const middle = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)]!;

/**
 * Judge taps against a beat. A steady lag is the phone or the headphones, so it's taken out first.
 * offsets are milliseconds late, or null for a beat with no tap. The last `alone` beats had no drums.
 */
export function judgeBeat(offsets: (number | null)[], bpm: number, alone: number): { right: boolean; say: string } {
  const hit = offsets.filter((o): o is number => o !== null);
  if (hit.length < offsets.length * 0.6) return { right: false, say: "A lot of beats went by without a tap. Tap once for every drum hit, like walking." };
  const lag = middle(hit);
  const off = offsets.map((o) => (o === null ? null : o - lag));
  const near = off.filter((o) => o !== null && Math.abs(o) < 85).length / offsets.length;
  const end = off.slice(-alone).filter((o): o is number => o !== null);
  const drift = end.length > 1 ? end[end.length - 1]! - mean(off.slice(0, -alone).filter((o): o is number => o !== null)) : 0;
  if (near >= 0.75 && Math.abs(drift) < 130) return { right: true, say: `Steady at ${bpm} beats a minute, even with the drums gone. That beat is in you, not the phone.` };
  if (drift < -90) return { right: false, say: "You sped up when the drums stopped. Nearly everyone does. Let the silence be as long as the sound." };
  if (drift > 90) return { right: false, say: "You slowed down when the drums stopped. Keep a foot or your head moving through the quiet part." };
  return { right: false, say: "The taps were uneven. Move your whole hand like a drumstick and let it bounce." };
}

export function judgeEcho(pattern: number[], offsets: (number | null)[], extra: number, grid = 8): { right: boolean; say: string } {
  const near = grid > 8 ? 95 : 125;
  const hit = offsets.filter((o): o is number => o !== null);
  const lag = hit.length ? Math.max(-120, Math.min(120, middle(hit))) : 0;
  const missed = offsets.findIndex((o) => o === null || Math.abs(o - lag) > near);
  if (missed >= 0) return { right: false, say: `You missed the one on ${beatName(pattern[missed]!, grid)}. Watch the picture while it plays again.` };
  if (extra > 0) return { right: false, say: `You had the notes, plus ${extra} extra. The long notes need room.` };
  return { right: true, say: `${pattern.length} notes, one listen.` };
}

export { chordLabel, drumPattern };
