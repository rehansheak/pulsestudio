"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import Note, { type Mood } from "./Note";
import type { Singing } from "./useScore";
import { buzz } from "@/lib/native";
import { NAMES, nameOfNote } from "@/lib/score";
import { type ModeId, letter, midiOf } from "@/lib/tune";

export interface CastProps {
  notes: number[];
  /** Pixels for the tallest note. */
  height?: number;
  singing?: Singing | null;
  mood?: (d: number) => Mood;
  star?: number[];
  stuck?: number;
  dark?: boolean;
  mode?: ModeId;
  letters?: boolean;
  onTap?: (d: number) => void;
  /** Slide a finger along the row and each note sings as you reach it. */
  slide?: boolean;
  /** Bits fly off this one. */
  burst?: number | null;
}

/** The notes standing in a row. A taller note is a higher note, by exact half steps. */
export default function Cast({ notes, height = 250, singing, mood, star, stuck, dark, mode = "major", letters, onTap, slide, burst }: CastProps) {
  const row = useRef<HTMLDivElement>(null);
  const midis = notes.map((d) => midiOf(d, mode));
  const [low, high] = [Math.min(...midis), Math.max(...midis)];
  const base = Math.max(84, height * 0.32);
  const step = Math.min(34, (height - base) / Math.max(1, high - low));
  const at = singing ? notes.indexOf(singing.d[0]!) : -1;

  const slid = useRef<number | null>(null);
  useEffect(() => {
    const end = () => (slid.current = null);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    return () => {
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
  }, []);

  return (
    <div ref={row} className={`cast${dark ? " dark" : ""}`} style={{ height: height + 74, touchAction: slide ? "none" : undefined }}>
      {notes.map((d, i) => {
        const sings = !dark && !!singing?.d.includes(d);
        const inner = (
          <>
            <Note
              d={d} dark={dark} singing={sings} mood={mood?.(d)} stuck={stuck === d} delay={(i * 370) % 2600}
              height={base + (midis[i]! - low) * step}
              look={at < 0 || at === i || dark ? 0 : Math.sign(at - i)}
            />
            <span className={`tag${star && !star.includes(d) ? " faint" : ""}`}>
              {letters ? letter(d) : nameOfNote(d)}
            </span>
            {burst === d && <Bits />}
          </>
        );
        const style = { "--faint": star && !star.includes(d) && !sings ? 1 : 0 } as CSSProperties;
        return onTap ? (
          <button
            key={d} className="spot" style={style} aria-label={letters ? letter(d) : `${nameOfNote(d)}${d > 6 ? ", up high" : ""}`}
            onPointerDown={(e) => {
              if (e.button) return;
              if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
              slid.current = d;
              onTap(d);
              buzz("tap");
            }}
            onPointerEnter={() => {
              if (!slide || slid.current === null || slid.current === d) return;
              slid.current = d;
              onTap(d);
              buzz("tap");
            }}
            onClick={(e) => e.detail === 0 && onTap(d)}
          >
            {inner}
          </button>
        ) : (
          <span key={d} className="spot" style={style}>{inner}</span>
        );
      })}
    </div>
  );
}

/** Square bits thrown off by a right answer. */
export function Bits() {
  return (
    <span className="bits" aria-hidden>
      {Array.from({ length: 12 }, (_, i) => (
        <i key={i} style={{ "--a": `${i * 30 + 10}deg`, "--r": `${58 + ((i * 37) % 48)}px`, "--n": `var(--n${i % NAMES.length})` } as CSSProperties} />
      ))}
    </span>
  );
}

/** Lights off. You can see that someone's there, but not who. */
export function Eyes({ count, singing }: { count: number; singing: Singing | null }) {
  return (
    <div className="cast dark big">
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className="spot">
          <Note d={4} height={190} dark singing={!!singing && singing.k % count === i} delay={i * 600} />
        </span>
      ))}
    </div>
  );
}
