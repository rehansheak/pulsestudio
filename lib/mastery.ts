// What you know, how well, and when it should come back. No browser APIs, so it can be tested.
import { daysBetween } from "./days.ts";
import type { SkillId } from "./skills.ts";

export interface Known {
  /** 1 to 3. Questions get harder as this goes up. */
  level: number;
  /** Right answers in a row, or wrong ones if negative. */
  run: number;
  /** How many times it has come back after a gap and held. */
  box: number;
  /** The day it was last looked after. */
  day: string;
  /** Your first four answers ever, to compare with later. */
  first: number[];
  /** Your latest answers, newest last. */
  last: number[];
}
export interface Learner {
  known: Partial<Record<SkillId, Known>>;
  lessons: Record<string, string>;
}
export const NEW_LEARNER: Learner = { known: {}, lessons: {} };

/** Days until a skill gets sleepy, longer each time it holds. */
export const GAPS = [1, 2, 7, 16, 35, 80];

const fresh = (day: string): Known => ({ level: 1, run: 0, box: 1, day, first: [], last: [] });

/** Count one first try. Second goes at the same question don't count. */
export function answered(l: Learner, skill: SkillId, right: boolean, day: string): Learner {
  const k = l.known[skill] ?? fresh(day);
  let run = right ? Math.max(0, k.run) + 1 : Math.min(0, k.run) - 1;
  let level = k.level;
  if (run >= 4 && level < 3) [level, run] = [level + 1, 0];
  if (run <= -2 && level > 1) [level, run] = [level - 1, 0];
  const next: Known = {
    ...k, level, run,
    first: k.first.length < 4 ? [...k.first, right ? 1 : 0] : k.first,
    last: [...k.last, right ? 1 : 0].slice(-8),
  };
  return { ...l, known: { ...l.known, [skill]: next } };
}

export const daysLeft = (k: Known, today: string) => GAPS[k.box]! - daysBetween(k.day, today);
export const isSleepy = (k: Known, today: string) => daysLeft(k, today) <= 0;

/** Finish a lesson or a practice round. Coming back on time and doing well makes the next gap longer. */
export function lookedAfter(l: Learner, skill: SkillId, share: number, day: string): Learner {
  const k = l.known[skill] ?? fresh(day);
  const due = isSleepy(k, day);
  const box = share < 0.6 ? Math.max(0, k.box - 1) : due ? Math.min(GAPS.length - 1, k.box + 1) : k.box;
  return { ...l, known: { ...l.known, [skill]: { ...k, box, day } } };
}

export const sleepy = (l: Learner, today: string) =>
  (Object.entries(l.known) as [SkillId, Known][]).filter(([, k]) => isSleepy(k, today)).sort((a, b) => daysLeft(a[1], today) - daysLeft(b[1], today)).map(([s]) => s);

const share = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);

/** A mixed round: sleepy skills first, then the shakiest, and never the same one twice in a row. */
export function practiceRound(l: Learner, today: string, size = 10): SkillId[] {
  const due = sleepy(l, today);
  const rest = (Object.keys(l.known) as SkillId[]).filter((s) => !due.includes(s)).sort((a, b) => share(l.known[a]!.last) - share(l.known[b]!.last));
  const chosen = [...due, ...rest].slice(0, 5);
  if (!chosen.length) return [];
  return Array.from({ length: Math.max(chosen.length, Math.min(size, chosen.length * 3)) }, (_, i) => chosen[i % chosen.length]!);
}
