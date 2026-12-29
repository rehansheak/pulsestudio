// The second half of the course: keys, groove, distance, color and writing your own.
import { SCALE, SILENCE, type Rng, chordLabel, chords, drumPattern, freqOf, keyFor, pick, scale, shuffle } from "./bits.ts";
import { Build, Name, type Score, type Show, after, nameOfNote, versus } from "./score.ts";
import type { Maker, SkillId } from "./skills.ts";
import { INTERVAL_NAMES, letter, midiOf } from "./tune.ts";

type Id = Exclude<SkillId, "home" | "pull" | "calm" | "who3" | "pulse" | "echo" | "drawn" | "meter" | "steps" | "leap" | "mode" | "who7" | "back" | "triad" | "color" | "away" | "loop" | "read" | "place" | "sight">;

const NATURAL: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const one = (midi: number, len = 0.9): Score => {
  const b = new Build();
  b.put("piano", 0, { freq: freqOf(midi), dur: len, gain: 0.85 });
  b.t = len;
  return b.done(0.1);
};

/** Major keys by how many sharps (positive) or flats (negative) they have. */
export const KEY_OF: Record<number, { name: string; shift: number }> = {
  0: { name: "C", shift: 0 }, 1: { name: "G", shift: -5 }, 2: { name: "D", shift: 2 }, 3: { name: "A", shift: -3 }, 4: { name: "E", shift: 4 },
  [-1]: { name: "F", shift: 5 }, [-2]: { name: "B flat", shift: -2 }, [-3]: { name: "E flat", shift: 3 }, [-4]: { name: "A flat", shift: -4 },
};
const count = (n: number) => ["no", "one", "two", "three", "four"][n]!;

const SIXTEENTHS = [
  [[0, 4, 8, 9, 10, 11, 12], [0, 1, 2, 3, 4, 8, 12], [0, 4, 5, 6, 7, 8, 12]],
  [[0, 2, 3, 4, 8, 12], [0, 4, 6, 7, 8, 12], [0, 4, 8, 10, 11, 12], [0, 1, 2, 4, 8, 12]],
  [[0, 3, 4, 8, 12], [0, 3, 4, 7, 8, 12], [0, 4, 8, 11, 12], [0, 2, 3, 4, 6, 7, 8, 12]],
];
/** In sixteenths, so quarter notes are 4 long. */
export const WRITTEN = [
  [[0, 4, 8, 12], [0, 8], [0, 4, 8], [0, 8, 12], [0, 4, 6, 8, 12], [0, 4, 8, 10, 12], [0, 2, 4, 6, 8, 12]],
  [[0, 6, 8, 12], [0, 4, 8, 14], [0, 6, 8, 14], [0, 12], [0, 4, 8, 10, 12, 14], [0, 2, 4, 8, 12]],
  [[0, 1, 2, 3, 4, 8, 12], [0, 2, 3, 4, 8, 12], [0, 3, 4, 8, 12], [0, 4, 6, 7, 8, 12], [0, 4, 8, 9, 10, 12]],
];
const LENGTH: Record<number, string> = { 1: "a sixteenth", 2: "an eighth", 3: "a dotted eighth", 4: "a quarter", 6: "a dotted quarter", 8: "a half", 12: "a dotted half", 16: "a whole" };

const HOOK: Record<number, string> = {
  2: "It's the first step of any major scale.", 3: "It's the sound of a playground taunt.", 4: "It's the bottom of a major chord.",
  5: "It's how \"Here Comes the Bride\" starts.", 7: "It's a trumpet fanfare.", 9: "It's the first jump in \"My Bonnie.\"", 12: "Same note, one floor up.",
};
const DEGREE: Record<number, number> = { 2: 1, 3: 2, 4: 2, 5: 3, 7: 4, 9: 5, 12: 7 };
const cap = (t: string) => t[0]!.toUpperCase() + t.slice(1);

function interval(size: number, base: number, down: boolean): Score {
  const b = new Build();
  const pair = [{ d: 0, m: base }, { d: DEGREE[size]!, m: base + size }];
  (down ? pair.reverse() : pair).forEach((n, i) => {
    b.put("piano", i * 0.65, { freq: freqOf(n.m), dur: 0.95, gain: 0.85 });
    b.sing.push({ at: i * 0.65, end: i * 0.65 + 0.58, d: n.d });
  });
  b.t = 1.55;
  return b.done();
}

/** A chord from half steps, broken up first when it should be easy. */
function stack(shape: number[], base: number, broken: boolean): Score {
  const b = new Build();
  const d = shape.map((_, i) => i * 2);
  if (broken) shape.forEach((x, i) => {
    b.put("piano", i * 0.26, { freq: freqOf(base + x), dur: 0.5, gain: 0.7 });
    b.sing.push({ at: i * 0.26, end: i * 0.26 + 0.22, d: d[i]! });
  });
  const at = broken ? shape.length * 0.26 + 0.1 : 0;
  shape.forEach((x) => b.put("piano", at, { freq: freqOf(base + x), dur: 1.6, gain: 0.46 }));
  b.sing.push({ at, end: at + 1.3, d: 0, also: d.slice(1) });
  b.t = at + 1.45;
  return b.done();
}
const seen = (shape: number[]): Show => ({ as: "stack", notes: shape.map((x, i) => ({ d: i * 2, midi: 60 + x })) });

const QUALITY = [
  { label: "Major", shape: [0, 4, 7], why: "Bright and settled. The big gap is at the bottom." },
  { label: "Minor", shape: [0, 3, 7], why: "Shaded but still settled. The middle note sits half a step lower." },
  { label: "Diminished", shape: [0, 3, 6], why: "Squeezed. The middle and the top both dropped, and it can't rest." },
  { label: "Augmented", shape: [0, 4, 8], why: "Stretched. The top note went half a step too high, like a dream sequence." },
];
const SEVENTH = [
  { label: "Dominant 7", shape: [0, 4, 7, 10], why: "Major with a low 7th on top. It wants to go home, and blues is built on it." },
  { label: "Major 7", shape: [0, 4, 7, 11], why: "Major with a high 7th on top. Warm, hazy, in no hurry." },
  { label: "Minor 7", shape: [0, 3, 7, 10], why: "Minor with a low 7th on top. Soft and cool. Soul music lives here." },
];
const CADENCES = [
  { label: "Full stop", line: [0, 3, 4, 0], why: "Away, then home. A period at the end of a sentence. Books call it an authentic cadence." },
  { label: "Comma", line: [0, 5, 3, 4], why: "It stopped on away, so you know there's more coming. Books call it a half cadence." },
  { label: "Surprise", line: [0, 3, 4, 5], why: "It was heading home and turned into the dark chord. Books call it a deceptive cadence." },
  { label: "Amen", line: [0, 5, 3, 0], why: "Out, then home, with no pull. It's the amen at the end of a hymn. Books call it a plagal cadence." },
];

function bassHint(d: number): string {
  return ({
    [-12]: "E is one line below the staff.", [-11]: "F sits just under the bottom line.", [-10]: "G is on the bottom line.", [-9]: "A is in the lowest space.", [-8]: "B is on the second line.",
    [-7]: "C is in the second space.", [-6]: "D is on the middle line.", [-5]: "E is in the third space.", [-4]: "F is on the line between the two dots.",
    [-3]: "G is in the top space.", [-2]: "A is on the top line.", [-1]: "B sits on top of the staff.", 0: "Middle C is on its own line above.",
  } as Record<number, string>)[d] ?? "";
}

/** A short tune that mostly walks and starts on do. */
function walk(length: number, top: number, jump: number, r: Rng): number[] {
  const line = [0];
  while (line.length < length) {
    const last = line[line.length - 1]!;
    line.push(pick(Array.from({ length: top + 1 }, (_, d) => d).filter((d) => d !== last && Math.abs(d - last) <= jump), r));
  }
  return line;
}
const tune = (line: number[], len = 0.55, key = 0) => new Build(key).line(line, len).done();

const leaps = (line: number[]) => line.filter((d, i) => i > 0 && Math.abs(d - line[i - 1]!) >= 2).length;

export const ADVANCED: Record<Id, Maker> = {
  black(level, r) {
    const naturals = Object.keys(NATURAL);
    const [name, half] = level < 2 && r() < 0.5
      ? [pick(naturals, r), 0]
      : r() < (level < 2 ? 1 : 0.5) ? [pick(["C", "D", "F", "G", "A"], r), 1] : [pick(["D", "E", "G", "A", "B"], r), -1];
    const midi = 60 + NATURAL[name]! + half;
    const full = `${name}${half > 0 ? " sharp" : half < 0 ? " flat" : ""}`;
    const where = half > 0 ? `Sharp means half a step up, so it's the black key just right of ${name}.` : half < 0 ? `Flat means half a step down, so it's the black key just left of ${name}.`
      : `${({ C: "C is just left of the two black keys.", D: "D is between the two black keys.", E: "E is just right of the two black keys.", F: "F is just left of the three black keys.", G: "G is inside the three, on the left.", A: "A is inside the three, on the right.", B: "B is just right of the three black keys." } as Record<string, string>)[name]}`;
    const answers = [midi, midi + 12].filter((m) => m <= 76);
    return {
      skill: "black", kind: "keys", low: 60, high: 76, answers,
      prompt: `Find ${full}.`, score: SILENCE,
      say: (g, ok) => (ok ? `${full}. ${where}` : where),
      compare: (g) => after(one(g[0]!, 0.7), one(midi, 1.1)),
    };
  },
  signature(level, r) {
    const pool = level < 2 ? [0, 1, -1] : level < 3 ? [0, 1, 2, -1, -2] : [1, 2, 3, 4, -1, -2, -3, -4];
    const n = pick(pool, r);
    const options = shuffle([n, ...shuffle(pool.filter((x) => x !== n), r).slice(0, 2)], r);
    const key = KEY_OF[n]!;
    return {
      skill: "signature", kind: "pick", options: options.map((x) => ({ label: `${KEY_OF[x]!.name} major` })), answer: options.indexOf(n), eyes: 0,
      paper: { notes: [], sign: n }, reveal: { as: "staff", notes: [], sign: n },
      prompt: "Which key is this? Look at the marks after the clef.", score: SILENCE,
      say: () =>
        n === 0 ? "No sharps and no flats: C major. All the white keys."
          : n > 0 ? `${cap(count(n))} ${n === 1 ? "sharp" : "sharps"}: ${key.name} major. The last sharp is always ti, so go up half a step to find do.`
            : n === -1 ? "One flat: F major. This is the one flat key you learn by heart." : `${cap(count(-n))} flats: ${key.name} major. The second-to-last flat is do.`,
      compare: () => new Build(key.shift).line(SCALE, 0.26).done(),
    };
  },
  bass(level, r) {
    const notes = level < 2 ? [-7, -6, -5, -4, -3] : level < 3 ? [-10, -9, -8, -7, -6, -5, -4, -3] : [-7, -6, -5, -4, -3, -2, -1, 0];
    const d = pick(notes, r);
    return {
      skill: "bass", kind: "tap", key: 0, notes, answers: [d], staff: d, clef: "bass",
      prompt: "Bass clef. Who is this?", score: SILENCE,
      say: (g, ok) => (ok ? `${letter(d)}. ${bassHint(d)}` : `You tapped ${letter(g[0]!)}. This one is ${letter(d)}. ${bassHint(d)}`),
      compare: (g) => new Build().note(g[0]!, 0.7).rest(0.2).note(d, 1).done(),
    };
  },
  moved(level, r) {
    const same = r() < 0.5;
    const key = pick([-3, -1, 0, 2], r);
    const shift = same ? 0 : pick(level < 2 ? [2, 5] : level < 3 ? [2, 5, 7, -2] : [7, -5, 1], r);
    const phrase = (k: number, ds: number[]) => {
      const b = new Build(k).chord(4, 0.55).chord(0, 0.55);
      ds.forEach((d, i) => {
        if (i === 0) b.under(0, 1.3);
        if (i === ds.length - 2) b.under(4, 0.5);
        if (i === ds.length - 1) b.under(0, 1);
        b.note(d, i === ds.length - 1 ? 0.8 : 0.36);
      });
      return b.done(0.1);
    };
    const tunes = shuffle([[4, 3, 2, 1, 0], [0, 2, 4, 1, 0], [2, 1, 0, 1, 0], [0, 1, 2, 1, 0]], r);
    const second = (s: number) => phrase(key + s, tunes[1]!);
    const other = same ? 5 : 0;
    return {
      skill: "moved", kind: "pick", options: [{ label: "Same home" }, { label: "New home" }], answer: same ? 0 : 1, eyes: 2, reveal: scale(0),
      prompt: "Two phrases. Do they share a home, or did it move?",
      score: after(phrase(key, tunes[0]!), second(shift)),
      say: () => (same ? "Same home both times. Hum the last note of each and they match." : `New home. Everything moved ${shift > 0 ? "up" : "down"} ${Math.abs(shift) === 1 ? "half a step" : `${Math.abs(shift)} half steps`}. Songs do this to lift the last chorus.`),
      compare: () => versus([same ? "Same home" : "New home", after(phrase(key, [2, 1, 0]), phrase(key + shift, [2, 1, 0]))], [same ? "New home" : "Same home", after(phrase(key, [2, 1, 0]), phrase(key + other, [2, 1, 0]))]),
    };
  },
  sixteen(level, r) {
    const pattern = pick(SIXTEENTHS[level - 1]!, r);
    const bpm = pick([66, 72, 76], r);
    return { skill: "sixteen", kind: "echo", pattern, bpm, grid: 16, prompt: "Listen once. Some of these are fast.", score: drumPattern(pattern, bpm, 16), say: () => "" };
  },
  offbeat(level, r) {
    const off = r() < 0.5;
    const ON = [[0, 2, 4, 6], [0, 2, 4], [0, 4, 6], [2, 4, 6]];
    const OFF = level < 2 ? [[1, 3, 5, 7]] : level < 3 ? [[1, 3, 5, 7], [0, 3, 5], [1, 3, 6]] : [[0, 3, 6], [0, 3, 5, 6], [0, 2, 3, 5]];
    const mine = pick(off ? OFF : level < 2 ? ON.slice(0, 1) : ON, r);
    const bpm = level < 3 ? 92 : 112;
    const play = (p: number[]) => {
      const b = new Build();
      const eighth = 30 / bpm;
      for (let bar = 0; bar < 2; bar++) {
        for (let beat = 0; beat < 4; beat++) b.put(beat % 2 ? "snare" : "kick", (bar * 8 + beat * 2) * eighth, { gain: beat % 2 ? 0.3 : 0.7 });
        p.forEach((s, i) => {
          const at = (bar * 8 + s) * eighth;
          b.put("marimba", at, { freq: 523, dur: 0.3, gain: 0.95 });
          b.sing.push({ at, end: at + eighth * 0.8, d: i });
        });
      }
      b.t = 16 * eighth;
      return b.done(0.1);
    };
    return {
      skill: "offbeat", kind: "pick", options: [{ label: "On the beat" }, { label: "Off the beat" }], answer: off ? 1 : 0, eyes: 1, reveal: { as: "rhythm", pattern: mine },
      prompt: "The drums keep the beat. Does the melody land with them, or in between?",
      score: play(mine),
      say: () => (off ? "Off the beat. The notes land where nobody's stepping, and that's what makes you want to move. It's called syncopation." : "On the beat. Every note lands with a drum, like marching."),
      compare: () => versus([off ? "Off the beat" : "On the beat", play(mine)], [off ? "On the beat" : "Off the beat", play(off ? [0, 2, 4, 6] : [1, 3, 5, 7])]),
    };
  },
  six(level, r) {
    const three = r() < 0.5;
    const key = keyFor(level, r);
    const play = (n: number) => {
      const b = new Build(key);
      const beat = level < 3 ? 0.78 : 0.6;
      for (let i = 0; i < 6; i++) {
        const root = [0, 0, 3, 3, 4, 0][i]!;
        if (level < 3) b.put("kick", i * beat, { gain: 0.75 });
        const shape = n === 3 ? [0, 2, 4] : [0, 4];
        shape.forEach((c, k) => {
          const at = (i + k / n) * beat;
          b.put("piano", at, { freq: freqOf(midiOf(root + c - (root > 2 ? 7 : 0)) + key), dur: beat / n + 0.1, gain: k ? 0.5 : 0.85 });
          b.sing.push({ at, end: at + (beat / n) * 0.85, d: k });
        });
      }
      b.t = 6 * beat;
      return b.done();
    };
    return {
      skill: "six", kind: "pick", options: [{ label: "Two" }, { label: "Three" }], answer: three ? 1 : 0, eyes: 1, reveal: { as: "count", to: three ? 3 : 2 },
      prompt: "Tap your foot on the big beats. How many small notes fit in each one?",
      score: play(three ? 3 : 2),
      say: () => (three ? "Three. ONE-and-a TWO-and-a, rolling along like a jig. On paper it's often 6/8." : "Two. ONE-and TWO-and, straight ahead. On paper it's often 2/4 or 4/4."),
      compare: () => versus([three ? "Three" : "Two", play(three ? 3 : 2)], [three ? "Two" : "Three", play(three ? 2 : 3)]),
    };
  },
  written(level, r) {
    const all = shuffle(level < 3 ? WRITTEN[level - 1]! : [...WRITTEN[1]!.slice(0, 3), ...WRITTEN[2]!], r).slice(0, 3);
    const answer = Math.floor(r() * 3);
    const bpm = level < 3 ? 92 : 76;
    const lengths = all[answer]!.map((s, i) => (all[answer]![i + 1] ?? 16) - s);
    return {
      skill: "written", kind: "pick", answer, eyes: 1, options: all.map((written, i) => ({ label: `Line ${i + 1}`, written })), reveal: { as: "written", pattern: all[answer]! },
      prompt: "Which line did you hear?",
      score: drumPattern(all[answer]!, bpm, 16),
      say: (g, ok) => {
        if (ok) return `It starts with ${LENGTH[lengths[0]!]} note. You read real notation.`;
        const mine = all[g[0]!]!;
        const first = Array.from({ length: 16 }, (_, i) => i).find((s) => mine.includes(s) !== all[answer]!.includes(s))!;
        const beat = Math.floor(first / 4) + 1;
        return `They split in beat ${beat}. Yours ${mine.includes(first) ? "has a note there that wasn't played" : "is missing a note there"}. Hear yours, then the real one.`;
      },
      compare: (g) => versus(["Yours", drumPattern(all[g[0]!]!, bpm, 16)], ["What played", drumPattern(all[answer]!, bpm, 16)]),
    };
  },
  interval(level, r) {
    const pool = level < 2 ? [4, 7, 12] : level < 3 ? [2, 4, 5, 7] : [3, 4, 5, 7, 9, 12];
    const size = pick(pool, r);
    const base = pick([57, 59, 60, 62, 64], r);
    const down = level > 2 && r() < 0.4;
    const label = (s: number) => cap(INTERVAL_NAMES[s]!);
    return {
      skill: "interval", kind: "pick", options: pool.map((s) => ({ label: label(s) })), answer: pool.indexOf(size), eyes: 2,
      reveal: { as: "stack", notes: [0, size].map((x) => ({ d: x ? DEGREE[size]! : 0, midi: 60 + x })) },
      prompt: "How far apart are they?",
      score: interval(size, base, down),
      say: (g, ok) => `${label(size)}. ${HOOK[size]}${ok ? "" : ` You picked ${INTERVAL_NAMES[pool[g[0]!]!]}, which is ${pool[g[0]!]! > size ? "wider" : "narrower"}.`}`,
      compare: (g) => versus([label(pool[g[0]!]!), interval(pool[g[0]!]!, base, down)], [label(size), interval(size, base, down)]),
    };
  },
  gap(level, r) {
    if (level < 3) {
      const pool = level < 2 ? [1, 2, 4] : [2, 3, 4, 5, 7];
      const size = pick(pool, r);
      const low = pick([0, 1, 2, 3].filter((d) => d + size <= 9), r);
      const name = (s: number) => (s === 7 ? "Octave" : ["", "2nd", "3rd", "4th", "5th", "6th"][s]!);
      const options = level < 2 ? pool : shuffle([size, ...shuffle(pool.filter((x) => x !== size), r).slice(0, 2)], r).sort((a, b) => a - b);
      const count = Array.from({ length: size + 1 }, (_, i) => letter(low + i)).join(", ");
      return {
        skill: "gap", kind: "pick", options: options.map((s) => ({ label: name(s) })), answer: options.indexOf(size), eyes: 0,
        paper: { notes: [low, low + size] }, reveal: { as: "staff", notes: [low, low + size] },
        prompt: "What's the interval? Count both ends.", score: SILENCE,
        say: () => `${count}. That's ${size + 1}, so it's ${size === 7 ? "an octave" : `a ${name(size)}`}.${size % 2 ? "" : " Line to line or space to space is always an odd number."}`,
        compare: () => new Build().note(low, 0.6).note(low + size, 1).done(),
      };
    }
    const low = pick([0, 1, 2, 3, 4, 5], r);
    const half = midiOf(low + 2) - midiOf(low);
    const small = ["E and F", "B and C"].filter((_, i) => (i ? low <= 6 && low + 2 >= 7 : low <= 2 && low + 2 >= 3))[0];
    return {
      skill: "gap", kind: "pick", options: [{ label: "Major 3rd" }, { label: "Minor 3rd" }], answer: half === 4 ? 0 : 1, eyes: 0,
      paper: { notes: [low, low + 2] }, reveal: { as: "staff", notes: [low, low + 2] },
      prompt: "It's a 3rd. Major or minor? Look for the small steps.", score: SILENCE,
      say: () => (half === 4 ? `Major. ${letter(low)} to ${letter(low + 2)} is four half steps, with no small step on the way.` : `Minor. The small step between ${small} is on the way, so it's only three half steps.`),
      compare: () => new Build().note(low, 0.6).note(low + 2, 1).done(),
    };
  },
  dictate(level, r) {
    const line = walk(level + 3, level < 2 ? 4 : level < 3 ? 5 : 7, level < 2 ? 1 : level < 3 ? 2 : 4, r);
    return {
      skill: "dictate", kind: "play", line, notes: level < 2 ? [0, 1, 2, 3, 4] : level < 3 ? [0, 1, 2, 3, 4, 5] : SCALE, staff: true, write: true,
      prompt: `Write down what you hear. ${line.length} notes, starting on C.`,
      score: tune(line, 0.62),
      say: (g, ok) => {
        if (ok) return `${line.map(letter).join(" ")}. You wrote that down from hearing it.`;
        const i = line.findIndex((d, k) => g[k] !== d);
        if (!i) return "It starts on C. Hear yours, then the real one.";
        const by = line[i]! - line[i - 1]!;
        return `Look at note ${i + 1}. The tune ${by > 0 ? "goes up" : "goes down"} ${Math.abs(by) === 1 ? "one step" : `${Math.abs(by)} steps`} there, to ${letter(line[i]!)}. Hear yours, then the real one.`;
      },
      compare: (g) => versus(["Yours", tune(g, 0.5)], ["The tune", tune(line, 0.5)]),
    };
  },
  match(level, r) {
    const line = walk(level + 3, level < 3 ? 5 : 7, level < 2 ? 2 : 3, r);
    const twist = (avoid: string[]) => {
      for (;;) {
        const i = 1 + Math.floor(r() * (line.length - 1));
        const to = line[i]! + pick(level < 2 ? [2, -2, 3] : [1, -1, 2, -2], r);
        const out = line.map((d, k) => (k === i ? to : d));
        if (to >= 0 && to <= 8 && !avoid.includes(out.join())) return out;
      }
    };
    const a = twist([line.join()]);
    const b = twist([line.join(), a.join()]);
    const all = shuffle([line, a, b], r);
    const answer = all.indexOf(line);
    return {
      skill: "match", kind: "pick", options: all.map((staff, i) => ({ label: `Line ${i + 1}`, staff })), answer, eyes: 1, reveal: { as: "staff", notes: line },
      prompt: "Which one is playing?",
      score: tune(line, 0.5),
      say: (g, ok) => {
        if (ok) return "You followed the shape. That's how good readers do it.";
        const mine = all[g[0]!]!;
        const i = mine.findIndex((d, k) => d !== line[k]);
        return `They're the same until note ${i + 1}. Yours says ${letter(mine[i]!)} and the tune went to ${letter(line[i]!)}. Hear yours, then the real one.`;
      },
      compare: (g) => versus(["Yours", tune(all[g[0]!]!, 0.45)], ["What played", tune(line, 0.45)]),
    };
  },
  quality(level, r) {
    const pool = level < 3 ? QUALITY.slice(0, 3) : QUALITY;
    const answer = Math.floor(r() * pool.length);
    const base = level < 2 ? 60 : pick([55, 57, 60, 62, 64], r);
    const mine = pool[answer]!;
    return {
      skill: "quality", kind: "pick", options: pool.map((q) => ({ label: q.label })), answer, eyes: 3, reveal: seen(mine.shape),
      prompt: "Which kind of chord is it?",
      score: stack(mine.shape, base, level < 3),
      say: (g, ok) => `${mine.label}. ${mine.why}${ok ? "" : ` Hear ${pool[g[0]!]!.label.toLowerCase()}, then this one.`}`,
      compare: (g) => versus([pool[g[0]!]!.label, stack(pool[g[0]!]!.shape, base, true)], [mine.label, stack(mine.shape, base, true)]),
    };
  },
  seventh(level, r) {
    const base = level < 2 ? 60 : pick([55, 57, 60, 62], r);
    if (level < 2) {
      const four = r() < 0.5;
      const three = [0, 4, 7];
      return {
        skill: "seventh", kind: "pick", options: [{ label: "Three notes" }, { label: "Four notes" }], answer: four ? 1 : 0, eyes: 1, reveal: seen(four ? SEVENTH[0]!.shape : three),
        prompt: "How many notes are in this chord?",
        score: stack(four ? pick(SEVENTH, r).shape : three, base, false),
        say: () => (four ? "Four. Someone stacked one more note on top, called the 7th. It adds a little ache." : "Three. A plain chord, clean and open."),
        compare: () => versus(["Three notes", stack(three, base, true)], ["Four notes", stack(SEVENTH[0]!.shape, base, true)]),
      };
    }
    const pool = level < 3 ? SEVENTH.slice(0, 2) : SEVENTH;
    const answer = Math.floor(r() * pool.length);
    const mine = pool[answer]!;
    return {
      skill: "seventh", kind: "pick", options: pool.map((q) => ({ label: q.label })), answer, eyes: 4, reveal: seen(mine.shape),
      prompt: "Which seventh chord is it?",
      score: stack(mine.shape, base, true),
      say: () => `${mine.label}. ${mine.why}`,
      compare: (g) => versus([pool[g[0]!]!.label, stack(pool[g[0]!]!.shape, base, true)], [mine.label, stack(mine.shape, base, true)]),
    };
  },
  bottom(level, r) {
    const pool = level < 2 ? [0, 2] : [0, 1, 2];
    const at = pick(pool, r);
    const base = level < 2 ? 60 : pick([55, 57, 60, 62], r);
    const play = (inv: number, broken: boolean) => {
      const b = new Build();
      const notes = [0, 1, 2].map((i) => [0, 4, 7][(i + inv) % 3]! + (i + inv > 2 ? 12 : 0));
      const names = [0, 1, 2].map((i) => [0, 2, 4][(i + inv) % 3]! + (i + inv > 2 ? 7 : 0));
      // Three from the piano, so the ear knows where home is first.
      [0, 4, 7].forEach((x) => b.put("piano", 0, { freq: freqOf(base + x - 12), dur: 0.7, gain: 0.35 }));
      const start = 0.95;
      if (broken) notes.forEach((x, i) => {
        b.put("piano", start + i * 0.3, { freq: freqOf(base + x), dur: 0.5, gain: 0.75 });
        b.sing.push({ at: start + i * 0.3, end: start + i * 0.3 + 0.26, d: names[i]! });
      });
      const t = start + (broken ? 1.05 : 0);
      notes.forEach((x, i) => b.put("piano", t, { freq: freqOf(base + x), dur: 1.5, gain: i ? 0.42 : 0.62 }));
      b.sing.push({ at: t, end: t + 1.2, d: names[0]!, also: names.slice(1) });
      b.t = t + 1.3;
      return b.done();
    };
    const who = (i: number) => Name([0, 2, 4][i]!);
    return {
      skill: "bottom", kind: "pick", options: pool.map((i) => ({ label: `${who(i)} on the bottom` })), answer: pool.indexOf(at), eyes: 3,
      reveal: { as: "notes", notes: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], star: [0, 1, 2].map((i) => [0, 2, 4][(i + at) % 3]! + (i + at > 2 ? 7 : 0)) },
      prompt: "First a plain chord, then the same one reshuffled. Who's on the bottom?",
      score: play(at, level < 3),
      say: () => (at === 0 ? "Do. The chord is standing on its own feet. Books call it root position." : at === 1 ? "Mi. Do jumped up to the top, so it feels lighter. Books call it first inversion." : "Sol. It's balanced on one foot and wants to move. Books call it second inversion."),
      compare: (g) => versus([`${who(pool[g[0]!]!)} on the bottom`, play(pool[g[0]!]!, true)], [`${who(at)} on the bottom`, play(at, true)]),
    };
  },
  cadence(level, r) {
    const pool = CADENCES.slice(0, level + 1);
    const answer = Math.floor(r() * pool.length);
    const mine = pool[answer]!;
    const key = keyFor(level, r);
    return {
      skill: "cadence", kind: "pick", options: pool.map((c) => ({ label: c.label })), answer, eyes: 4, reveal: scale(mine.line[3]!),
      prompt: "How does this phrase end?",
      score: chords(mine.line, key, 0.8),
      say: () => mine.why,
      compare: (g) => versus([pool[g[0]!]!.label, chords(pool[g[0]!]!.line.slice(1), key, 0.8)], [mine.label, chords(mine.line.slice(1), key, 0.8)]),
    };
  },
  progress(level, r) {
    const choices = level < 2 ? [0, 3, 4, 5] : level < 3 ? [0, 1, 4, 5] : [0, 1, 3, 4, 5];
    let line: number[];
    do line = [0, pick(choices, r), pick(choices, r), pick(choices, r)];
    while (new Set(line).size < 3 || line.some((c, i) => i > 0 && c === line[i - 1]));
    return {
      skill: "progress", kind: "slots", chords: line, choices,
      prompt: "Write down the chords. The first one is home.",
      score: chords(line, 0, 1),
      say: (g, ok) => {
        if (ok) return `${line.map((c) => chordLabel(c).split(" ")[0]).join(", ")}. You could play along with this on any piano.`;
        const i = line.findIndex((c, k) => g[k] !== c);
        return `Chord ${i + 1} is ${chordLabel(line[i]!)}. Follow the lowest note. Hear your order, then the real one.`;
      },
      compare: (g) => versus(["Yours", chords(g, 0, 0.8)], ["What played", chords(line, 0, 0.8)]),
    };
  },
  fit(level, r) {
    const pool = level < 3 ? [0, 3, 4] : [0, 1, 3, 4, 5];
    const root = pick(pool, r);
    const has = (c: number, d: number) => [0, 2, 4].includes((((d - c) % 7) + 7) % 7);
    let line: number[];
    // Keep going until one chord clearly holds the tune up better than the rest.
    do line = [pick([root, root + 2, root + 4], r), pick([-1, 0, 1, 2], r) + root + 2, pick([root, root + 2, root + 4], r), pick([root, root + 2, root + 4], r)].map((d) => (d > 8 ? d - 7 : d));
    while (pool.some((c) => c !== root && line.filter((d) => has(c, d)).length >= line.filter((d) => has(root, d)).length) || new Set(line).size < 3);
    const options = level < 3 ? pool : [root, ...shuffle(pool.filter((c) => c !== root), r).slice(0, 2)].sort((a, b) => a - b);
    const key = keyFor(level, r);
    const over = (c: number) => {
      const b = new Build(key).chord(0, 0.6).rest(0.1);
      b.under(c, 1.9, 0.42);
      return b.line(line, 0.45).done(0.4);
    };
    const bare = new Build(key).settle().line(line, 0.45).done(0.2);
    return {
      skill: "fit", kind: "pick", options: options.map((c) => ({ label: chordLabel(c) })), answer: options.indexOf(root), eyes: 1, reveal: scale(root, root + 2, ...(root + 4 < 8 ? [root + 4] : [root - 3])),
      prompt: "Here's a bit of tune with nothing under it. Which chord would hold it up?",
      score: bare,
      say: (_g, ok) => `The tune plays ${[...new Set(line)].map(nameOfNote).join(", ")}, and most of those live in ${chordLabel(root)}.${ok ? "" : " Hear yours rub, then hear it fit."}`,
      compare: (g) => versus([chordLabel(options[g[0]!]!), over(options[g[0]!]!)], [chordLabel(root), over(root)]),
    };
  },
  compose(level, r) {
    const given = pick([[0, 1, 2, 4], [2, 1, 2, 4], [0, 2, 3, 1], [4, 5, 4, 1], [0, 0, 4, 4], [2, 3, 4, 1]], r);
    const home = { text: "End on do", ok: (l: number[]) => l.length === 8 && l[7]! % 7 === 0 };
    const extra = [
      { text: "Start the way the question did", ok: (l: number[]) => l[4] === given[0] },
      { text: "Leap at least once", ok: (l: number[]) => leaps(l.slice(3)) >= 1 },
      { text: "Touch your highest note only once", ok: (l: number[]) => l.length === 8 && l.slice(4).filter((d) => d === Math.max(...l.slice(4))).length === 1 },
    ];
    const rules = [home, ...shuffle(extra, r).slice(0, level - 1)];
    const say = (l: number[]) => new Build().line(l.slice(0, 3), 0.42).note(l[3]!, 0.75).line(l.slice(4, 7), 0.42).under(0, 1.2).note(l[7]!, 1).done();
    const sample = [[given[0]!, 4, 1, 0], [given[0]!, 2, 1, 0], [given[0]!, 5, 1, 0], [given[0]!, 4, 2, 0], [given[0]!, 6, 1, 7]].find((x) => rules.every((q) => q.ok([...given, ...x]))) ?? [given[0]!, 4, 1, 0];
    return {
      skill: "compose", kind: "compose", given, blanks: 4, notes: SCALE, rules,
      prompt: "The first half asks a question. Write the answer.",
      score: new Build().line(given.slice(0, 3), 0.42).note(given[3]!, 0.9).done(),
      say: (g, ok) => {
        if (ok) return `It asks on ${nameOfNote(given[3]!)} and answers on do. Those eight notes never existed until you wrote them.`;
        const broke = rules.find((x) => !x.ok([...given, ...g]))!;
        return `One thing's missing: ${broke.text[0]!.toLowerCase()}${broke.text.slice(1)}. Hear yours, then one that does it.`;
      },
      compare: (g) => versus(["Yours", say([...given, ...g])], ["One that works", say([...given, ...sample])]),
    };
  },
};

