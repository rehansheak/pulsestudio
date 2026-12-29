// One small rule a day. A rule makes starting easier than a blank screen does,
// and each one is a real idea about how tunes work.
import { type Theme, midiOf, struckNotes } from "./tune.ts";

export interface Rule {
  text: string;
  /** Shown once the rule is met. */
  met: string;
  check: (t: Theme) => boolean;
}

const degrees = (t: Theme) => struckNotes(t).map((n) => n.degree);
const jumps = (t: Theme) => degrees(t).slice(1).map((d, i) => Math.abs(d - degrees(t)[i]!));
const at = <T,>(a: T[], i: number) => a[i < 0 ? a.length + i : i];

export const RULES: Rule[] = [
  { text: "Use only three different notes.", met: "Three notes. Plenty of famous tunes have managed on that.", check: (t) => new Set(degrees(t)).size === 3 },
  { text: "Start high and end low.", met: "It falls. Lullabies tend to.", check: (t) => at(degrees(t), 0)! - at(degrees(t), -1)! >= 4 },
  { text: "One big jump. Everything else moves by step.", met: "One jump, so that's the part people will remember.", check: (t) => jumps(t).filter((j) => j >= 3).length === 1 && jumps(t).every((j) => j >= 3 || j <= 1) },
  { text: "Leave some silence in it.", met: "The gap is part of the tune now.", check: (t) => degrees(t).length > 0 && t.notes.slice(0, 15).some((n) => n === null) },
  { text: "Make the second half the same as the first, apart from the ending.", met: "Same start, new ending. That's how a verse works.", check: (t) => degrees(t).length > 0 && t.notes.slice(0, 5).every((n, i) => n === t.notes[i + 8]) && t.notes.slice(0, 8).join() !== t.notes.slice(8).join() },
  { text: "Never play the same note twice in a row.", met: "It never sits still.", check: (t) => jumps(t).length > 3 && jumps(t).every((j) => j > 0) },
  { text: "Put your highest note near the end.", met: "Saving the top note gives the tune somewhere to go.", check: (t) => { const d = degrees(t); return d.length > 3 && d.indexOf(Math.max(...d)) >= d.length * 0.6; } },
  { text: "Move by step only. No jumps.", met: "All steps. Easy to sing.", check: (t) => jumps(t).length > 3 && jumps(t).every((j) => j <= 1) },
  { text: "Hold one note for a whole second.", met: "A long note makes the short ones sound busier.", check: (t) => struckNotes(t).some((n) => n.len >= 4) },
  { text: "End on the note you started on.", met: "There and back.", check: (t) => degrees(t).length > 3 && at(degrees(t), 0) === at(degrees(t), -1) },
  { text: "Write a question. Don't end on C.", met: "It hangs there, waiting.", check: (t) => degrees(t).length > 3 && at(degrees(t), -1)! % 7 !== 0 },
  { text: "Stay inside five notes next to each other.", met: "Five notes, one hand on a piano.", check: (t) => { const d = degrees(t); return d.length > 3 && Math.max(...d) - Math.min(...d) <= 4; } },
  { text: "Go from the bottom of the screen to the top.", met: "That's more than an octave in two bars.", check: (t) => { const d = degrees(t).map((x) => midiOf(x)); return d.length > 1 && Math.max(...d) - Math.min(...d) >= 15; } },
  { text: "Write it in eight notes or fewer.", met: "Short enough to remember by tomorrow.", check: (t) => degrees(t).length > 1 && degrees(t).length <= 8 },
];

/** The same rule all day, in your own time zone. */
export function ruleFor(date = new Date()): Rule {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  return RULES[day % RULES.length]!;
}
