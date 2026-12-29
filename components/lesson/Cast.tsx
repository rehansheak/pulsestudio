"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Note, { type Mood } from "./Note";
import type { Singing } from "./useScore";
import { buzz } from "@/lib/native";
import { NAMES, nameOfNote } from "@/lib/score";
import { type ModeId, letter, midiOf } from "@/lib/tune";

export interface CastProps {
  notes: number[];
  /** Exact pitches, when they aren't all in the scale. */
  midis?: number[];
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

/** The notes standing in a row, filling whatever room there is. A taller note is a higher note, by exact half steps. */
export default function Cast({ notes, midis: exact, singing, mood, star, stuck, dark, mode = "major", letters, onTap, slide, burst }: CastProps) {
  const row = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(320);
  useEffect(() => {
    const el = row.current!;
    const fit = () => setRoom(el.clientHeight);
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  const midis = exact ?? notes.map((d) => midiOf(d, mode));
  const [low, high] = [Math.min(...midis), Math.max(...midis)];
  // Leave space under for the names and above for jumping.
  const height = Math.max(110, Math.min(560, room - 34 - 26));
  const base = Math.max(78, height * 0.36);
  const step = Math.min(46, (height - base) / Math.max(1, high - low));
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
    <div ref={row} className={`cast${dark ? " dark" : ""}`} style={{ touchAction: slide ? "none" : undefined }}>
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
              {exact && midis[i]! < midiOf(d) ? "low " : ""}{letters ? letter(d) : nameOfNote(d)}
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
