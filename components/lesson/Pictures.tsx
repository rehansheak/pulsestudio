"use client";

import { useRef, type CSSProperties, type PointerEvent } from "react";
import { NOTE_INKS } from "@/lib/palette";
import { letter } from "@/lib/tune";

const color = (d: number) => NOTE_INKS[((d % 7) + 7) % 7]!;

/** One bar of eight halves. A wide block lasts longer. */
export function Rhythm({ pattern, on, small }: { pattern: number[]; on?: number | null; small?: boolean }) {
  return (
    <span className={`rhythm${small ? " small" : ""}`} role="img" aria-label={`${pattern.length} notes`}>
      {[0, 1, 2, 3].map((b) => <span key={b} className="beatline" style={{ left: `${b * 25}%` }} />)}
      {pattern.map((s, i) => (
        <span key={s} className={`hit${on === i ? " on" : ""}`} style={{ left: `${(s / 8) * 100}%`, width: `calc(${(((pattern[i + 1] ?? 8) - s) / 8) * 100}% - 4px)` }} />
      ))}
    </span>
  );
}

/** Counting out loud: the first beat of the bar is the heavy one. */
export function Count({ to, on }: { to: number; on: number | null }) {
  return (
    <div className="count">
      {Array.from({ length: to }, (_, i) => <span key={i} className={`${i ? "" : "heavy"}${on === i ? " on" : ""}`}>{i + 1}</span>)}
    </div>
  );
}

// The treble clef is the one from Bravura (SIL Open Font License), drawn so its origin sits on the G line.
const CLEF = "M60.2 -66.4Q60 -67.8 60.2 -68.3Q60.5 -68.8 61.1 -69.4Q74.4 -81.6 82.9 -96.8Q91.2 -112 91.5 -130.4Q91.5 -141 88.8 -150.7Q86.1 -160.3 81.1 -167.7Q79.2 -170.6 76.8 -173Q74.2 -175.5 72.8 -175.7Q71 -175.5 68 -173.1Q65 -170.7 62.4 -168Q53.6 -157.9 50.1 -144.5Q46.6 -131 46.7 -118.2Q46.7 -111.2 47.4 -104.2Q48.2 -97.1 49 -92Q49.3 -90.7 49.1 -89.9Q49 -89.3 47.5 -88.2Q29.4 -74.1 15.2 -56Q0.8 -37.9 0 -13.9Q0 7.7 14.4 23.7Q28.8 39.5 58.2 40.3Q61.1 40.3 64 40Q66.9 39.8 69.3 39.4Q70.6 39 71 39.2Q71.5 39.4 71.7 40.8Q73.3 49.1 74.6 58.1Q75.8 67 76 73Q75.4 90.1 66.9 95Q58.4 100 50.6 99.5Q44.2 99.4 41 97.9Q37.8 96.5 37.8 94.9Q37.8 94.1 38.9 93.4Q40.2 93 42.9 92.2Q46.9 91.2 50.1 87.5Q53.4 84 53.6 77.1Q53.6 70.4 49.6 65.6Q45.6 61 38.2 60.8Q30.1 61 25.6 66.2Q21.1 71.5 21.1 79.2Q20.8 87.7 27.2 96.2Q33.8 104.6 51.5 105.3Q60.5 105.8 71.4 99.5Q82.1 93.1 83 73.3Q82.9 66.1 81.4 56.5Q79.8 46.9 78.4 39Q78.1 37.8 78.6 37.3Q78.9 37 80.5 36.3Q92.8 31.4 100 21.6Q107.2 11.8 107.4 -1.8Q107.2 -17.6 97 -28.8Q86.7 -39.8 68.8 -40.3Q65.8 -40.2 65.1 -40.6Q64.3 -41.1 64.2 -43.2ZM75.2 -150.9Q79.2 -150.9 81.9 -147.7Q84.6 -144.3 84.8 -137.8Q84.3 -124.5 75.7 -113.6Q67 -102.9 57 -94.6Q56.2 -93.8 55.7 -94.1Q55 -94.2 54.9 -95.8Q54.4 -99 54.2 -102.9Q53.9 -106.7 53.9 -110.6Q54.4 -129.4 61 -140.2Q67.5 -150.7 75.2 -150.9ZM57.8 -41.9Q58.2 -39.8 57.8 -39.2Q57.4 -38.7 55.4 -38.1Q44.6 -34.2 38.6 -25.9Q32.3 -17.4 32.2 -7Q32.3 3.8 37.3 11.2Q42.2 18.4 50.6 21.3Q51.5 21.6 52.8 21.9Q53.9 22.2 54.9 22.2Q55.8 22.2 56.3 21.8Q56.8 21.3 56.8 20.5Q56.8 19.7 56 19.2Q55.4 18.7 54.4 18.4Q49.3 16.2 46.1 11.5Q43 6.9 42.9 1.3Q43 -5.6 47.2 -10.6Q51.5 -15.4 58.9 -17.4Q60.8 -17.9 61.3 -17.8Q61.9 -17.4 62.1 -16.2L70.1 31.5Q70.4 32.8 69.9 33.1Q69.6 33.4 67.8 33.8Q65.9 34.1 63.7 34.4Q61.3 34.6 58.9 34.6Q37.6 34.2 25.3 24Q13.1 13.8 12.8 -3.2Q12.5 -10.2 15.2 -19.7Q18.1 -29 27.7 -40.3Q34.9 -48.2 40.6 -53.4Q46.6 -58.6 52.2 -63Q53.3 -64 53.8 -63.8Q54.2 -63.7 54.4 -62.4ZM68.8 -16.5Q68.5 -17.9 68.8 -18.4Q69.1 -18.9 70.6 -18.7Q80.5 -17.6 87.2 -10.6Q93.9 -3.4 94.2 7.4Q94.1 15 90.1 20.8Q86.1 26.7 79.2 30.1Q77.8 30.9 77.3 30.7Q76.8 30.6 76.6 29.1Z";
const GAP = 24;
const W = 340;
const H = 210;
const BOTTOM = 152;
const y = (d: number) => BOTTOM - ((d - 2) * GAP) / 2;

/** Five lines. Notes keep the colours they have on stage once you know who they are. */
export function Staff({ notes, on, inked = true, known = notes.length, blocks, onMove }: {
  notes: number[];
  on?: number | null;
  /** Show who each note is. Off while it's still a question. */
  inked?: boolean;
  /** How many notes have been played so far. */
  known?: number;
  /** Start as blocks and shrink to dots. */
  blocks?: boolean;
  onMove?: (d: number) => void;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const last = useRef<number | null>(null);
  const x = (i: number) => (notes.length === 1 ? 205 : (notes.length === 2 ? 150 : 104) + (i * (notes.length === 2 ? 110 : 206)) / Math.max(1, notes.length - 1));
  const drag = (e: PointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    // Aim a little above the finger so the note isn't hidden under it.
    const at = ((e.clientY - r.top) / r.height) * H - (e.pointerType === "touch" ? 16 : 0);
    const d = Math.max(0, Math.min(10, Math.round(2 + ((BOTTOM - at) * 2) / GAP)));
    if (d !== last.current) onMove!((last.current = d));
  };
  return (
    <svg
      ref={svg} viewBox={`0 0 ${W} ${H}`} className="staff" role="img" style={{ touchAction: onMove ? "none" : undefined }}
      aria-label={inked ? `Notes on a staff: ${notes.map((d) => letter(d)).join(" ")}` : "Notes on a staff"}
      onPointerDown={onMove && ((e) => { e.currentTarget.setPointerCapture(e.pointerId); last.current = null; drag(e); })}
      onPointerMove={onMove && ((e) => { if (last.current !== null) drag(e); })}
      onPointerUp={onMove && (() => { last.current = null; })}
      onPointerCancel={onMove && (() => { last.current = null; })}
    >
      {[0, 1, 2, 3, 4].map((i) => <line key={i} x1="6" x2={W - 6} y1={BOTTOM - i * GAP} y2={BOTTOM - i * GAP} stroke="currentColor" strokeWidth="2.5" />)}
      <path d={CLEF} transform={`translate(14 ${BOTTOM - GAP}) scale(${GAP / 40})`} fill="currentColor" />
      {notes.map((d, i) => {
        const show = inked && i < known;
        return (
          <g key={i} className={`dot${on === i ? " on" : ""}${onMove ? " held" : ""}`} style={{ transform: `translate(${x(i)}px, ${y(d)}px)`, "--i": i } as CSSProperties}>
            {d < 1 && <line x1="-24" x2="24" stroke="currentColor" strokeWidth="2.5" />}
            {blocks && <rect className="was" x="-15" y="0" width="30" height={H - y(d)} fill={color(d)} />}
            <g className="head">
              <ellipse rx="16" ry="11.4" transform="rotate(-16)" fill={show ? color(d) : "currentColor"} />
              {(show || onMove) && (
                <g>
                  <circle cx="-4.5" cy="-1" r="4.4" fill="#fff" /><circle cx="5.5" cy="-2.5" r="4.4" fill="#fff" />
                  <circle cx="-4" cy="-0.6" r="2.1" fill="#14162e" /><circle cx="6" cy="-2.1" r="2.1" fill="#14162e" />
                </g>
              )}
            </g>
          </g>
        );
      })}
    </svg>
  );
}
