"use client";

// The book: every tune you've written and every variation you've kept.
import { useSyncExternalStore } from "react";
import type { LabId } from "./labs";
import { readKept, writeKept } from "./keep";
import { type Arrangement, type Theme, nameOf } from "./tune";

export interface Tune {
  id: string;
  name: string;
  /** When it was written, in milliseconds. */
  made: number;
  inks: number;
  theme: Theme;
  kept: Partial<Record<LabId, Arrangement>>;
  /** Best listening score for each lab, out of 5. */
  ear: Partial<Record<LabId, number>>;
}

interface Book {
  current: string | null;
  tunes: Tune[];
}

const KEY = "pulsestudio-tunes";
const EMPTY: Book = { current: null, tunes: [] };
const listeners = new Set<() => void>();
let raw: string | null | undefined;
let book: Book = EMPTY;

function load(): Book {
  const text = readKept(KEY);
  if (text === raw) return book;
  raw = text;
  try {
    const parsed = text ? (JSON.parse(text) as Book) : EMPTY;
    book = Array.isArray(parsed.tunes) ? parsed : EMPTY;
  } catch {
    book = EMPTY;
  }
  return book;
}

function save(next: Book) {
  book = next;
  raw = JSON.stringify(next);
  writeKept(KEY, raw);
  listeners.forEach((l) => l());
}

export const readBook = () => load();
export const rereadBook = () => listeners.forEach((l) => l());

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useBook(): Book {
  return useSyncExternalStore(subscribe, load, () => EMPTY);
}

export const currentTune = (b: Book) => b.tunes.find((t) => t.id === b.current) ?? b.tunes[b.tunes.length - 1] ?? null;
export const keptCount = (t: Tune) => Object.keys(t.kept).length;

export function addTune(theme: Theme): Tune {
  const b = load();
  const inks = b.tunes.length ? b.tunes[b.tunes.length - 1]!.inks + 1 : 0;
  const tune: Tune = { id: `${Date.now()}`, name: nameOf(theme), made: Date.now(), inks, theme, kept: {}, ear: {} };
  save({ current: tune.id, tunes: [...b.tunes, tune] });
  return tune;
}

const change = (id: string, fn: (t: Tune) => Tune) => {
  const b = load();
  save({ ...b, tunes: b.tunes.map((t) => (t.id === id ? fn(t) : t)) });
};

export const keepVariation = (id: string, lab: LabId, a: Arrangement) =>
  change(id, (t) => ({ ...t, kept: { ...t.kept, [lab]: a } }));
export const saveEar = (id: string, lab: LabId, right: number) =>
  change(id, (t) => ({ ...t, ear: { ...t.ear, [lab]: Math.max(right, t.ear[lab] ?? 0) } }));
export const renameTune = (id: string, name: string) => change(id, (t) => ({ ...t, name: name.trim().slice(0, 24) || t.name }));
export const openTune = (id: string) => save({ ...load(), current: id });
export function deleteTune(id: string) {
  const b = load();
  const tunes = b.tunes.filter((t) => t.id !== id);
  save({ tunes, current: b.current === id ? (tunes[tunes.length - 1]?.id ?? null) : b.current });
}
export const clearBook = () => save(EMPTY);

/** What the whole book weighs on the phone. */
export function bookSize(b: Book): string {
  const bytes = JSON.stringify(b).length;
  return bytes < 1024 ? "less than 1 KB" : `${Math.round(bytes / 1024)} KB`;
}
