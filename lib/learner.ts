"use client";

// What this person knows, saved on the phone. The rules are in mastery.ts.
import { useSyncExternalStore } from "react";
import { readKept, writeKept } from "./keep";
import { type Learner, NEW_LEARNER } from "./mastery";

const KEY = "pulsestudio-learner";
const listeners = new Set<() => void>();
let raw: string | null | undefined;
let learner: Learner = NEW_LEARNER;

export function readLearner(): Learner {
  const text = readKept(KEY);
  if (text === raw) return learner;
  raw = text;
  try {
    learner = { ...NEW_LEARNER, ...(text ? (JSON.parse(text) as Learner) : null) };
  } catch {
    learner = NEW_LEARNER;
  }
  return learner;
}

export function changeLearner(fn: (l: Learner) => Learner) {
  learner = fn(readLearner());
  raw = JSON.stringify(learner);
  writeKept(KEY, raw);
  listeners.forEach((l) => l());
}

export function clearLearner() {
  writeKept(KEY, null);
  // Scores from the first version of the app.
  writeKept("music-lab-progress", null);
  writeKept("pulsestudio-song", null);
  writeKept("pulsestudio-five", null);
  listeners.forEach((l) => l());
}

export const rereadLearner = () => listeners.forEach((l) => l());

export const useLearner = () =>
  useSyncExternalStore((l) => (listeners.add(l), () => void listeners.delete(l)), readLearner, () => NEW_LEARNER);
