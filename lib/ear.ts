// Five listening questions for each lab, made from your own tune.
// As in questions.ts, the answer is decided by the sound that is built.
import type { LabId } from "./labs.ts";
import type { Clip } from "./questions.ts";
import {
  type Arrangement, type Instrument, type Rendered, type Theme,
  MOZART, applyMelody, bestChords, intervalName, midiOf, onBeats, render, struckNotes, toClip, worstChords,
} from "./tune.ts";

export interface EarQuestion {
  prompt: string;
  clips: Clip[];
  options: string[];
  correctIndex: number;
  why: string;
}

type Rng = () => number;
const pick = <T,>(list: T[], rng: Rng): T => list[Math.floor(rng() * list.length)]!;
const PAIR = ["First", "Second"];

/** A flat tune can't be turned upside down or harmonised in a way you'd hear, so borrow Mozart's. */
export function testTheme(theme: Theme): Theme {
  const notes = struckNotes(theme);
  const beats = new Set(onBeats(theme));
  return notes.length >= 5 && new Set(notes.map((n) => n.degree)).size >= 3 && beats.size >= 3 ? theme : MOZART;
}

function pair(right: Rendered, wrong: Rendered, rng: Rng) {
  const first = rng() < 0.5;
  return { clips: (first ? [right, wrong] : [wrong, right]).map(toClip), options: PAIR, correctIndex: first ? 0 : 1 };
}

/** Questions get closer together as you go. */
const harder = (list: number[], round: number) => list[Math.min(round, list.length - 1)]!;

const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);

type Maker = (t: Theme, round: number, rng: Rng) => EarQuestion;

const MAKERS: Partial<Record<LabId, Maker>> = {
  rhythm: (t, round, rng) => {
    const ms = harder([130, 110, 95, 80, 70], round);
    return {
      prompt: "In which one does your tune land on the click?",
      ...pair(render(t, { bpm: 92 }, { click: true }), render(t, { bpm: 92 }, { click: true, tuneShift: ms / 1000 }), rng),
      why: `The other one was ${ms} thousandths of a second late.`,
    };
  },
  tempo: (t, round, rng) => {
    const pct = harder([25, 18, 14, 11, 8], round);
    const slow = 84 + Math.floor(rng() * 24);
    const fast = Math.round(slow * (1 + pct / 100));
    const askFast = rng() < 0.5;
    const [right, wrong] = askFast ? [fast, slow] : [slow, fast];
    return {
      prompt: `Which one is ${askFast ? "faster" : "slower"}?`,
      ...pair(render(t, { bpm: right }), render(t, { bpm: wrong }), rng),
      why: `${slow} against ${fast} beats a minute.`,
    };
  },
  pitch: (t, round, rng) => {
    const away = pick(round < 2 ? [1, 6] : [1, 3, 4, 6], rng);
    return {
      prompt: "Which ending comes home?",
      ...pair(render(t, { ending: 0 }), render(t, { ending: away }), rng),
      why: `The other one stopped on step ${away + 1} of the scale.`,
    };
  },
  intervals: (t, _round, rng) => {
    const notes = struckNotes(t);
    const moves = notes.slice(1).map((n, i) => [notes[i]!.degree, n.degree] as const).filter(([a, b]) => a !== b);
    const [from, to] = pick(moves, rng);
    const size = Math.abs(midiOf(to) - midiOf(from));
    // Wrong answers sit on both sides of the right one, so the size alone doesn't give it away.
    const sizes = [size];
    const near = [1, 2, 3, 4, 5, 7, 8, 9, 12].filter((s) => s !== size).sort((a, b) => Math.abs(a - size) - Math.abs(b - size)).slice(0, 5);
    while (sizes.length < 4) sizes.push(near.splice(Math.floor(rng() * near.length), 1)[0]!);
    sizes.sort((a, b) => a - b);
    const freq = (d: number) => 440 * 2 ** ((midiOf(d) - 69) / 12);
    return {
      prompt: "These two notes are next to each other in your tune. How far apart are they?",
      clips: [{ events: [from, to].map((d, i) => ({ at: i * 0.75, sound: { kind: "piano" as const, freq: freq(d), dur: 1 } })), length: 1.9 }],
      options: sizes.map((s) => cap(intervalName(s))),
      correctIndex: sizes.indexOf(size),
      why: `It's a ${intervalName(size)}, ${size} half ${size === 1 ? "step" : "steps"}.`,
    };
  },
  pattern: (t, _round, rng) => {
    const shapes: { name: string; a: Arrangement }[] = [
      { name: "Turned upside down", a: { flip: true } },
      { name: "Played backwards", a: { mirror: true } },
      { name: "Moved up a step", a: { climb: 1 } },
    ];
    const key = (a: Arrangement) => JSON.stringify(applyMelody(t, a));
    // If two shapes come out identical (some tunes are the same backwards), only ask about one.
    const usable = shapes.filter((s, i) => key(s.a) !== key({}) && !shapes.some((o, j) => j < i && key(o.a) === key(s.a)));
    const right = pick(usable, rng);
    return {
      prompt: "First your tune, then a changed one. What happened to it?",
      clips: [render(t), render(t, right.a)].map(toClip),
      options: usable.map((s) => s.name),
      correctIndex: usable.indexOf(right),
      why: right.a.flip ? "Every rise became a fall." : right.a.mirror ? "The last note came first." : "Same shape, one step higher.",
    };
  },
  scales: (t, _round, rng) => {
    const askMinor = rng() < 0.5;
    const major = render(t, { chords: [0, 0, 0, 0] });
    const minor = render(t, { mode: "minor", chords: [0, 0, 0, 0] });
    return {
      prompt: `Which one is ${askMinor ? "minor" : "major"}?`,
      ...pair(askMinor ? minor : major, askMinor ? major : minor, rng),
      why: "The third note of the scale is the one to listen for. It sits a half step lower in minor.",
    };
  },
  harmony: (t, round, rng) => {
    const good = bestChords(t);
    if (round % 2 === 0) {
      return {
        prompt: "In which one do the chords agree with your tune?",
        ...pair(render(t, { chords: good }), render(t, { chords: worstChords(t) }), rng),
        why: "Chords agree when the note you're singing is inside them.",
      };
    }
    const closed = { ending: 0, chords: [...good.slice(0, 3), 0] };
    const open = { ending: 4, chords: [...good.slice(0, 3), 4] };
    return {
      prompt: "Which one sounds finished?",
      ...pair(render(t, closed), render(t, open), rng),
      why: "It ended on C, the home chord. The other one stopped on G, which wants to keep going.",
    };
  },
  creativity: (t, _round, rng) => {
    const top = onBeats(t);
    const together = top.map((d) => d - 9);
    const opposite = top.map((d) => together[0]! + top[0]! - d);
    const askOpposite = rng() < 0.5;
    const [a, b] = askOpposite ? [opposite, together] : [together, opposite];
    return {
      prompt: askOpposite ? "In which one does the low voice go the opposite way?" : "In which one does the low voice follow your tune?",
      ...pair(render(t, { voice: a }), render(t, { voice: b }), rng),
      why: askOpposite ? "When your tune climbed, the low voice fell." : "Both voices climbed and fell together.",
    };
  },
  groove: (t, round, rng) => {
    const swing = harder([0.68, 0.66, 0.64, 0.62, 0.6], round);
    const askSwing = rng() < 0.5;
    const [a, b] = askSwing ? [swing, 0.5] : [0.5, swing];
    return {
      prompt: askSwing ? "Which one swings?" : "Which one is straight?",
      ...pair(render(t, { swing: a }, { hats: true }), render(t, { swing: b }, { hats: true }), rng),
      why: `In the swung one, the first of each pair took ${Math.round(swing * 100)}% of the beat.`,
    };
  },
  dynamics: (t, round, rng) => {
    const depth = harder([0.9, 0.8, 0.7, 0.6, 0.5], round);
    const up = Array.from({ length: 16 }, (_, i) => 1 - depth + (depth * i) / 15);
    const kinds = [
      { name: "It gets louder", loud: up },
      { name: "It gets softer", loud: [...up].reverse() },
      { name: "Louder, then softer", loud: up.map((_, i) => 1 - depth + depth * Math.sin((Math.PI * i) / 15)) },
    ];
    const right = pick(kinds, rng);
    return {
      prompt: "What does the volume do?",
      clips: [toClip(render(t, { loud: right.loud }))],
      options: kinds.map((k) => k.name),
      correctIndex: kinds.indexOf(right),
      why: right === kinds[0] ? "That's a crescendo." : right === kinds[1] ? "That's a diminuendo." : "A crescendo, then a diminuendo.",
    };
  },
  "sound-design": (t, _round, rng) => {
    const all: Instrument[] = ["piano", "violin", "flute", "marimba"];
    const second = pick(all, rng);
    const first = pick(all.filter((i) => i !== second), rng);
    return {
      prompt: "Which instrument plays the second half?",
      clips: [toClip(render(t, { instruments: [first, second] }))],
      options: all.map(cap),
      correctIndex: all.indexOf(second),
      why: `The ${first} started and the ${second} finished.`,
    };
  },
};

/** The By heart lab is a listening test already, so it has no extra questions. */
export const hasEarRound = (lab: LabId) => lab in MAKERS;
export const EAR_ROUNDS = 5;

export function makeEarQuestion(lab: LabId, theme: Theme, round: number, rng: Rng = Math.random): EarQuestion {
  return MAKERS[lab]!(testTheme(theme), round, rng);
}
