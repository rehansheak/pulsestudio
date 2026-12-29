"use client";

import { useRef, type CSSProperties, type PointerEvent } from "react";
import { BASS, CLEF, FLAT, SHARP } from "./marks";
import type { Score } from "@/lib/score";
import { NOTE_INKS } from "@/lib/palette";
import { letter } from "@/lib/tune";

const color = (d: number) => NOTE_INKS[((d % 7) + 7) % 7]!;

/** One bar. A wide block lasts longer. */
export function Rhythm({ pattern, on, small, grid = 8 }: { pattern: number[]; on?: number | null; small?: boolean; grid?: number }) {
  return (
    <span className={`rhythm${small ? " small" : ""}`} role="img" aria-label={`${pattern.length} notes`}>
      {[0, 1, 2, 3].map((b) => <span key={b} className="beatline" style={{ left: `${b * 25}%` }} />)}
      {pattern.map((s, i) => (
        <span key={s} className={`hit${on === i ? " on" : ""}`} style={{ left: `${(s / grid) * 100}%`, width: `calc(${(((pattern[i + 1] ?? grid) - s) / grid) * 100}% - 4px)` }}>
          {!small && ((pattern[i + 1] ?? grid) - s) / grid > 0.1 && <span className="peek"><i /><i /></span>}
        </span>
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

/** Real rhythm notation on one line. The pattern is in sixteenths. The big one has faces, and the count underneath. */
export function Written({ pattern, on, small }: { pattern: number[]; on?: number | null; small?: boolean }) {
  const len = pattern.map((s, i) => (pattern[i + 1] ?? 16) - s);
  const beatX = (s: number) => (small ? 22 : 26) + (s / 16) * (small ? 292 : 296);
  const x = (i: number) => beatX(pattern[i]!);
  const [floor, roof, high] = small ? [62, 18, 84] : [168, 58, 232];
  // Fast notes stand close together, so everyone slims down a little.
  const rx = small ? 8.4 : Math.min(17, Math.min(...len) * 18.5 * 0.5);
  const ry = rx * 0.7;
  const bar = small ? 6 : 13;
  const stem = (i: number) => x(i) + rx * 0.9;
  const beamed = (i: number, j: number) => i >= 0 && j < pattern.length && len[i]! < 4 && len[j]! < 4 && Math.floor(pattern[i]! / 4) === Math.floor(pattern[j]! / 4);
  return (
    <svg viewBox={`0 0 340 ${high}`} className={`written${small ? " small" : ""}`} role="img" aria-label={`${pattern.length} notes in rhythm notation`}>
      <line x1="4" x2="336" y1={floor} y2={floor} stroke="currentColor" strokeWidth="1.6" opacity="0.45" />
      <path d={`M4 ${floor - 14}V${floor + 14}M336 ${floor - 14}V${floor + 14}`} stroke="currentColor" strokeWidth="2.4" />
      {!small && [0, 1, 2, 3].map((b) => <text key={b} x={beatX(b * 4)} y={floor + 50} textAnchor="middle" fontSize="22" fontWeight="760" fill="currentColor" opacity={on !== null && on !== undefined && Math.floor(pattern[on]! / 4) === b ? 1 : 0.5}>{b + 1}</text>)}
      {pattern.map((s, i) => {
        const l = len[i]!;
        const right = beamed(i, i + 1);
        const left = beamed(i - 1, i);
        // A lone sixteenth beside a longer note gets a short second beam pointing at it.
        const stub = l === 1 && !(right && len[i + 1] === 1) && !(left && len[i - 1] === 1);
        const second = roof + bar * 1.5;
        return (
          <g key={s} className={on === i ? "beat on" : "beat"} style={{ transformOrigin: `${x(i)}px ${floor}px` }}>
            <ellipse cx={x(i)} cy={floor} rx={rx} ry={ry} transform={`rotate(-22 ${x(i)} ${floor})`} fill={l >= 8 ? "none" : "currentColor"} stroke="currentColor" strokeWidth={l >= 8 ? rx / 3 : 0} />
            {!small && l < 8 && [-0.32, 0.36].map((e) => (
              <g key={e}><circle cx={x(i) + e * rx} cy={floor - 1.5} r={rx * 0.31} fill="#fff" /><circle cx={x(i) + e * rx + 0.8} cy={floor - 1} r={rx * 0.15} fill="#14162e" /></g>
            ))}
            {l < 16 && <line x1={stem(i)} x2={stem(i)} y1={floor - ry / 2} y2={roof} stroke="currentColor" strokeWidth={small ? 2.2 : 4} />}
            {[3, 6, 12].includes(l) && <circle cx={x(i) + rx * 1.8} cy={floor - 5} r={small ? 2.6 : 4} fill="currentColor" />}
            {right && <rect x={stem(i) - 1} y={roof} width={stem(i + 1) - stem(i) + 2} height={bar} fill="currentColor" />}
            {right && l === 1 && len[i + 1] === 1 && <rect x={stem(i) - 1} y={second} width={stem(i + 1) - stem(i) + 2} height={bar} fill="currentColor" />}
            {(left || right) && stub && <rect x={left ? stem(i) - rx * 1.2 : stem(i)} y={second} width={rx * 1.2} height={bar} fill="currentColor" />}
            {!left && !right && l < 4 && <path d="M0 0c1 9 11 11 8 25c-1-8-5-11-8-13z" transform={`translate(${stem(i)} ${roof}) scale(${small ? 1 : 2})`} fill="currentColor" />}
          </g>
        );
      })}
    </svg>
  );
}

/** The tune so far, drawn in the sky as it plays: across is time, up is pitch. */
export function Ribbon({ score, heard, part, hidden }: { score: Score | null; heard: number; part: number; hidden?: boolean }) {
  const all = score?.sing ?? [];
  const from = score?.parts?.[part]?.at ?? 0;
  const to = score?.parts?.[part + 1]?.at ?? Infinity;
  const mine = all.map((n, i) => ({ ...n, i })).filter((n) => n.at >= from - 0.01 && n.at < to - 0.01);
  if (!mine.length) return <div className="ribbon" aria-hidden />;
  const start = mine[0]!.at;
  const end = mine[mine.length - 1]!.end;
  const ds = mine.flatMap((n) => [n.d, ...(n.also ?? [])]);
  const [low, high] = [Math.min(...ds), Math.max(...ds)];
  const span = Math.max(4, high - low);
  return (
    <div className={`ribbon${hidden ? " hidden" : ""}`} aria-hidden>
      {mine.flatMap((n) => [n.d, ...(n.also ?? [])].map((d, k) => (hidden && k ? null : (
        <span
          key={`${n.i}-${k}`} className={n.i < heard ? "in" : ""}
          style={{
            left: `${((n.at - start) / (end - start)) * 100}%`, width: `calc(${(Math.min(1, (n.end - n.at) / (end - start))) * 100}% - 2px)`,
            bottom: hidden ? "36%" : `${((d - low) / span) * 78}%`, background: hidden ? undefined : color(d),
          }}
        />
      ))))}
    </div>
  );
}

const WHITE = [0, 2, 4, 5, 7, 9, 11];
/** A real keyboard. Keys take their note's color once you know them. */
export function Keys({ low, high, star = [], wrong, on = [], onTap }: { low: number; high: number; star?: number[]; wrong?: number; on?: number[]; onTap?: (midi: number) => void }) {
  const all = Array.from({ length: high - low + 1 }, (_, i) => low + i);
  const isWhite = (m: number) => WHITE.includes(m % 12);
  const whites = all.filter(isWhite);
  const w = 100 / whites.length;
  const key = (m: number) => {
    const d = WHITE.indexOf(m % 12);
    const cls = `key${isWhite(m) ? "" : " black"}${star.includes(m) ? " star" : ""}${wrong === m ? " wrong" : ""}${on.includes(m) ? " on" : ""}`;
    const left = isWhite(m) ? whites.indexOf(m) * w : (whites.indexOf(m - 1) + 1) * w - w * 0.31;
    const style = { left: `${left}%`, width: `calc(${isWhite(m) ? w : w * 0.62}% - ${isWhite(m) ? 3 : 0}px)`, "--key": NOTE_INKS[d < 0 ? WHITE.indexOf((m - 1) % 12) : d] } as CSSProperties;
    const label = ["C", "C sharp", "D", "E flat", "E", "F", "F sharp", "G", "A flat", "A", "B flat", "B"][m % 12]!;
    const face = (star.includes(m) || wrong === m) && <span className="peek"><i /><i /></span>;
    return onTap ? <button key={m} className={cls} style={style} aria-label={`Key ${m - low + 1}`} onPointerDown={() => onTap(m)} onClick={(e) => e.detail === 0 && onTap(m)}>{face}</button> : <span key={m} className={cls} style={style} aria-label={label}>{face}</span>;
  };
  return <div className="keys">{all.filter(isWhite).map(key)}{all.filter((m) => !isWhite(m)).map(key)}</div>;
}

const GAP = 24;
const W = 340;
const H = 210;
const BOTTOM = 152;
const y = (d: number) => BOTTOM - ((d - 2) * GAP) / 2;
// Where each mark goes, in treble positions. The bass clef writes them two places lower.
const SHARPS = [10, 7, 11, 8, 5, 9, 6];
const FLATS = [6, 9, 5, 8, 4, 7, 3];

/** Five lines. Notes keep the colors they have on stage once you know who they are. */
export function Staff({ notes, on, inked = true, known = notes.length, blocks, onMove, clef, sign = 0, slots, mini }: {
  notes: number[];
  on?: number | null;
  /** Show who each note is. Off while it's still a question. */
  inked?: boolean;
  /** How many notes have been played so far. */
  known?: number;
  /** Start as blocks and shrink to dots. */
  blocks?: boolean;
  onMove?: (d: number) => void;
  clef?: "bass";
  /** Sharps if positive, flats if negative. */
  sign?: number;
  /** Empty places still to be written, counting the notes already there. */
  slots?: number;
  mini?: boolean;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const last = useRef<number | null>(null);
  const total = Math.max(notes.length, slots ?? 0);
  const indent = 104 + Math.abs(sign) * 15;
  const x = (i: number) => (total === 1 ? 205 : (total === 2 ? 150 : indent) + (i * (total === 2 ? 110 : W - 30 - indent)) / Math.max(1, total - 1));
  // The bottom line is E in treble and G in bass, twelve steps apart.
  const at = (d: number) => y(clef === "bass" ? d + 12 : d);
  const drag = (e: PointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    // Aim a little above the finger so the note isn't hidden under it.
    const spot = ((e.clientY - r.top) / r.height) * H - (e.pointerType === "touch" ? 16 : 0);
    const d = Math.max(0, Math.min(10, Math.round(2 + ((BOTTOM - spot) * 2) / GAP)));
    if (d !== last.current) onMove!((last.current = d));
  };
  const marks = (sign > 0 ? SHARPS : FLATS).slice(0, Math.abs(sign));
  return (
    <svg
      ref={svg} viewBox={mini ? `0 34 ${W} 146` : `0 0 ${W} ${H}`} className={`staff${mini ? " mini" : ""}`} role="img" style={{ touchAction: onMove ? "none" : undefined }}
      aria-label={inked && notes.length ? `Notes on a staff: ${notes.map((d) => letter(d)).join(" ")}` : "A staff"}
      onPointerDown={onMove && ((e) => { e.currentTarget.setPointerCapture(e.pointerId); last.current = null; drag(e); })}
      onPointerMove={onMove && ((e) => { if (last.current !== null) drag(e); })}
      onPointerUp={onMove && (() => { last.current = null; })}
      onPointerCancel={onMove && (() => { last.current = null; })}
    >
      {[0, 1, 2, 3, 4].map((i) => <line key={i} x1="6" x2={W - 6} y1={BOTTOM - i * GAP} y2={BOTTOM - i * GAP} stroke="currentColor" strokeWidth="2.5" />)}
      {clef === "bass"
        ? <path d={BASS} transform={`translate(14 ${BOTTOM - 3 * GAP}) scale(${GAP / 40})`} fill="currentColor" />
        : <path d={CLEF} transform={`translate(14 ${BOTTOM - GAP}) scale(${GAP / 40})`} fill="currentColor" />}
      {marks.map((d, i) => <path key={d} className="mark" d={sign > 0 ? SHARP : FLAT} transform={`translate(${88 + i * 17} ${y(d - (clef === "bass" ? 2 : 0))}) scale(${GAP / 40})`} fill="currentColor" />)}
      {Array.from({ length: Math.max(0, total - notes.length) }, (_, i) => <line key={`s${i}`} className={i ? "slotline" : "slotline next"} x1={x(notes.length + i) - 13} x2={x(notes.length + i) + 13} y1={H - 16} y2={H - 16} stroke="currentColor" strokeWidth="6" />)}
      {notes.map((d, i) => {
        const show = inked && i < known;
        const place = clef === "bass" ? d + 12 : d;
        return (
          <g key={i} className={`dot${on === i ? " on" : ""}${onMove ? " held" : ""}`} style={{ transform: `translate(${x(i)}px, ${at(d)}px)`, "--i": i } as CSSProperties}>
            {(place < 1 || place > 11) && <line x1="-24" x2="24" stroke="currentColor" strokeWidth="2.5" />}
            {blocks && <rect className="was" x="-15" y="0" width="30" height={H - at(d)} fill={color(d)} />}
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
