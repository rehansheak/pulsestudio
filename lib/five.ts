// Today's five: one short tune, the same for everybody, found by ear in five tries.
// No browser APIs, so it can be tested.
import { daysBetween } from "./days.ts";

export const TRIES = 5;
export const LENGTH = 5;
/** The day before puzzle number 1. */
const START = "2026-12-28";
export const numberFor = (day: string) => Math.max(1, daysBetween(START, day));

function seeded(seed: number) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Starts on do, never repeats a note back to back, turns at least once, and never leaps more than a 5th. */
export function fiveFor(day: string): number[] {
  const n = numberFor(day);
  return draw(n, draw(n - 1));
}
function draw(n: number, not: number[] = []): number[] {
  const r = seeded(n);
  for (;;) {
    const line = [0];
    while (line.length < LENGTH) {
      const last = line[line.length - 1]!;
      const near = [0, 1, 2, 3, 4, 5, 6, 7].filter((d) => d !== last && Math.abs(d - last) <= 4);
      line.push(near[Math.floor(r() * near.length)]!);
    }
    const ways = line.slice(1).map((d, i) => Math.sign(d - line[i]!));
    const leaps = line.slice(1).filter((d, i) => Math.abs(d - line[i]!) > 2).length;
    if (new Set(ways).size > 1 && new Set(line).size >= 3 && leaps <= 2 && line.join() !== not.join()) return line;
  }
}

export type Mark = "hit" | "near" | "far";
export const markOf = (guess: number, real: number): Mark => (guess === real ? "hit" : Math.abs(guess - real) === 1 ? "near" : "far");
export const solved = (guess: number[], line: number[]) => guess.length === line.length && guess.every((d, i) => d === line[i]);

export interface Played {
  /** By day. */
  days: Record<string, number[][]>;
}
export const NEVER: Played = { days: {} };
export const isDone = (guesses: number[][], line: number[]) => guesses.length >= TRIES || guesses.some((g) => solved(g, line));

/** What you paste to a friend: a note where you had it, an arrow where the tune was higher or lower. It never names a note. */
export function shareText(day: string, guesses: number[][], link: string): string {
  const line = fiveFor(day);
  const won = guesses.findIndex((g) => solved(g, line));
  const rows = guesses.map((g) => g.slice(1).map((d, i) => (d === line[i + 1] ? "🎵" : d < line[i + 1]! ? "⬆️" : "⬇️")).join(" "));
  return `Doremigos, tune ${numberFor(day)}. ${won < 0 ? "It got away from me." : `Found it by ear on try ${won + 1}.`}\n${rows.join("\n")}\n${link}`;
}
/** Days played, ever. It only goes up. */
export const daysPlayed = (p: Played) => Object.keys(p.days).length;
