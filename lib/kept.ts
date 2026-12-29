"use client";

// Small things saved on the phone that screens watch: the growing song and the daily five.
import { useSyncExternalStore } from "react";
import { NEVER, type Played } from "./five";
import { readKept, writeKept } from "./keep";
import { type Bar, NEW_SONG, type Song } from "./song";

function store<T extends object>(key: string, empty: T) {
  const listeners = new Set<() => void>();
  let raw: string | null | undefined;
  let value = empty;
  const read = (): T => {
    const text = readKept(key);
    if (text === raw) return value;
    raw = text;
    try {
      value = text ? { ...empty, ...(JSON.parse(text) as T) } : empty;
    } catch {
      value = empty;
    }
    return value;
  };
  return {
    read,
    change(fn: (v: T) => T) {
      value = fn(read());
      raw = JSON.stringify(value);
      writeKept(key, raw);
      listeners.forEach((l) => l());
    },
    reread: () => listeners.forEach((l) => l()),
    use: () => useSyncExternalStore((l) => (listeners.add(l), () => void listeners.delete(l)), read, () => empty),
  };
}

const song = store<Song>("pulsestudio-song", NEW_SONG);
const five = store<Played>("pulsestudio-five", NEVER);
export const useSong = song.use;
export const useFive = five.use;
export const rereadExtras = () => (song.reread(), five.reread());

export const addBar = (bar: Bar) => song.change((s) => ({ ...s, bars: [...s.bars.filter((b) => b.lesson !== bar.lesson), bar] }));
export const nameSong = (name: string) => song.change((s) => ({ ...s, name }));
export const guessFive = (day: string, guess: number[]) => five.change((p) => ({ days: { ...p.days, [day]: [...(p.days[day] ?? []), guess] } }));
