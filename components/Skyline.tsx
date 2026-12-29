"use client";

import { useMemo, useRef, type PointerEvent, type ReactNode } from "react";
import { type Arrangement, type Theme, HIGH, LOW, STEPS, applyMelody, midiOf, render, struckNotes, tidy } from "@/lib/tune";

// Heights go by half steps, so the two small steps in a major scale really look smaller.
const FLOOR = 0.14;
const TOP = 81;
/** How tall a note is drawn, as a share of the picture. */
export const blockHeight = (midi: number, bottom = 54) => FLOOR + (1 - FLOOR - 0.06) * ((midi - bottom) / (TOP - bottom));

interface Props {
  theme: Theme;
  arrangement?: Arrangement;
  height: number | string;
  /** Seconds into the tune, or null when it isn't playing. */
  now?: number | null;
  /** Called as a finger draws. degree is null at the very bottom, which is a rest. */
  onDraw?: (step: number, degree: number | null) => void;
  onDrawStart?: () => void;
  onDrawEnd?: () => void;
  onTapNote?: (note: number) => void;
  /** Make early and late notes easier to see. */
  zoomTouch?: number;
  /** Notes to mark as changed when the arrangement alone doesn't say. */
  marked?: number[];
  hidden?: boolean;
  label: string;
  children?: ReactNode;
}

export default function Skyline({
  theme, arrangement: a = {}, height, now = null, onDraw, onDrawStart, onDrawEnd, onTapNote, zoomTouch = 1, marked, hidden, label, children,
}: Props) {
  const box = useRef<HTMLDivElement>(null);
  const last = useRef<{ step: number; degree: number | null } | null>(null);
  const bottom = a.voice ? 41 : 54;
  const h = (midi: number) => blockHeight(midi, bottom);

  const blocks = useMemo(() => {
    const shown = a.touch ? { ...a, touch: a.touch.map((ms) => ms * zoomTouch) } : a;
    const { events, length } = render(theme, shown);
    const plain = render(theme).events.filter((e) => e.part === "tune");
    const tune = events.filter((e) => e.part === "tune" || e.part === "fill");
    const turned = a.mirror ? struckNotes(applyMelody(theme, a)) : null;
    return {
      length,
      list: tune.map((e, i) => {
        const next = tune[i + 1];
        // Blocks touch when notes follow on. A rest leaves the floor showing.
        const end = Math.min(length, next ? Math.min(next.at, e.at + e.dur) : e.at + e.dur - 0.12);
        const was = e.note === undefined ? undefined : plain[e.note];
        const moved = !!a.touch && Math.abs(a.touch[e.note ?? 0] ?? 0) > 12;
        const late = (a.swing ?? 0.5) > 0.51 && !!was && Math.round(was.at / (30 / 108)) % 2 === 1;
        return {
          at: e.at, end, midi: e.midi!, note: e.note,
          changed: marked ? marked.includes(e.note ?? -1) : e.part === "fill" || moved || late || (turned
            ? e.note !== undefined && theme.notes[turned[e.note]!.step] !== turned[e.note]!.degree
            : !!was && was.midi !== e.midi),
        };
      }),
    };
  }, [theme, a, zoomTouch, marked]);

  const draw = (e: PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    const step = Math.max(0, Math.min(STEPS - 1, Math.floor(((e.clientX - r.left) / r.width) * STEPS)));
    const y = 1 - (e.clientY - r.top) / r.height;
    let degree: number | null = null;
    if (y > FLOOR * 0.75) {
      let best = Infinity;
      for (let d = LOW; d <= HIGH; d++) {
        const gap = Math.abs(h(midiOf(d)) - y);
        if (gap < best) [best, degree] = [gap, d];
      }
    }
    // A fast finger skips steps, so fill the ones in between.
    const from = last.current;
    if (from && Math.abs(step - from.step) > 1 && degree !== null && from.degree !== null) {
      const n = step - from.step;
      for (let k = Math.sign(n); Math.abs(k) < Math.abs(n); k += Math.sign(n)) onDraw!(from.step + k, Math.round(from.degree + ((degree - from.degree) * k) / n));
    }
    if (!from || from.step !== step || from.degree !== degree) onDraw!(step, degree);
    last.current = { step, degree };
  };

  const pct = (n: number) => `${n * 100}%`;
  return (
    <div
      ref={box}
      className={`skyline${onDraw ? " draw" : ""}`}
      style={{ height }}
      role="img"
      aria-label={label}
      onPointerDown={onDraw && ((e) => { e.currentTarget.setPointerCapture(e.pointerId); last.current = null; onDrawStart?.(); draw(e); })}
      onPointerMove={onDraw && ((e) => { if (e.buttons || e.pointerType === "touch") if (last.current) draw(e); })}
      onPointerUp={onDraw && (() => { last.current = null; onDrawEnd?.(); })}
      onPointerCancel={onDraw && (() => { last.current = null; onDrawEnd?.(); })}
    >
      <div className="floor" style={{ height: pct(FLOOR) }} />
      {!hidden && blocks.list.map((b, i) => {
        const on = now !== null && now >= b.at && now < b.end;
        const gap = blocks.list[i + 1] && blocks.list[i + 1]!.at - b.end < 0.01 ? 2 : 0;
        return (
          <div
            key={i}
            className={`block${b.changed ? " changed" : ""}${on ? " on" : ""}`}
            onPointerDown={onTapNote && b.note !== undefined ? () => onTapNote(b.note!) : undefined}
            style={{ left: pct(b.at / blocks.length), width: `calc(${pct((b.end - b.at) / blocks.length)} - ${gap}px)`, height: pct(h(b.midi)) }}
          >
            {label && <span className="peek" aria-hidden><i /><i /></span>}
          </div>
        );
      })}
      {!hidden && a.voice?.map((d, i) => d === null || d === undefined ? null : (
        <div key={`v${i}`} className="low" style={{ left: pct(i / 8), width: a.voice![i + 1] === d ? pct(1 / 8 + 0.001) : `calc(${pct(1 / 8)} - 2px)`, height: pct(h(midiOf(d))) }} />
      ))}
      {children}
    </div>
  );
}

/** Put one drawn step into a tune. */
export function drawStep(theme: Theme, step: number, degree: number | null): Theme {
  const notes = [...theme.notes];
  const strike = [...theme.strike];
  notes[step] = degree;
  strike[step] = false;
  if (step + 1 < STEPS) strike[step + 1] = strike[step + 1]! && notes[step + 1] !== degree;
  return tidy({ notes, strike });
}
