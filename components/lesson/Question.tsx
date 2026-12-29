"use client";

import { useEffect, useState } from "react";
import Cast, { Eyes } from "./Cast";
import Note, { type Mood } from "./Note";
import { BeatPad, EchoPad } from "./Pads";
import { Count, Rhythm, Staff } from "./Pictures";
import type { ScorePlayer, Singing } from "./useScore";
import Glyph from "@/components/Glyph";
import { playEvents } from "@/lib/audio";
import { type Score, type Show, hz, nameOfNote } from "@/lib/score";
import { type Question, chordLabel } from "@/lib/skills";
import { letter } from "@/lib/tune";

export type Result = { given: number[]; right: boolean; say: string };

export function Stage({ show, singing, height, onTap }: { show: Show; singing: Singing | null; height: number; onTap?: (d: number) => void }) {
  if (show.as === "rhythm") return <div className="paper"><Rhythm pattern={show.pattern} on={singing?.k ?? null} /></div>;
  if (show.as === "count") return <div className="paper"><Count to={show.to} on={singing ? singing.k % show.to : null} /></div>;
  if (show.as === "staff") return <div className="paper"><Staff notes={show.notes} on={singing?.k ?? null} blocks /></div>;
  return <Cast notes={show.notes} star={show.star} mode={show.mode} singing={singing} height={height} onTap={onTap} slide />;
}

const sound = (d: number, key = 0, len = 0.7, chord = false) => {
  const s = [{ at: 0, sound: { kind: "piano" as const, freq: hz(d, key), dur: len, gain: 0.85 } }];
  if (chord) [-7, -5, -3].forEach((n) => s.push({ at: 0, sound: { kind: "piano" as const, freq: hz(n, key), dur: 1.4, gain: 0.34 } }));
  return playEvents(s, 0.01);
};

/** Everything you can be asked, and the way your hands answer it. */
export default function QuestionView({ q, player, result, height, onAnswer }: { q: Question; player: ScorePlayer; result: Result | null; height: number; onAnswer: (given: number[], said?: { right: boolean; say: string }) => void }) {
  const [picked, setPicked] = useState<number[]>([]);
  const [heard, setHeard] = useState(!q.score.clip.events.length);
  const [poked, setPoked] = useState<Singing | null>(null);
  const [place, setPlace] = useState<number | null>(null);
  const { play, singing, playing } = player;
  const open = !result;

  const listen = () => void play(q.score, () => setHeard(true));
  useEffect(() => {
    if (q.kind === "beat" || q.kind === "echo" || !q.score.clip.events.length) return;
    const t = setTimeout(() => void play(q.score, () => setHeard(true)), 450);
    return () => clearTimeout(t);
  }, [q, play]);

  const poke = (d: number) => {
    setPoked({ d: [d], k: Date.now() });
    setTimeout(() => setPoked((p) => (p?.d[0] === d ? null : p)), 260);
  };
  const lit = singing ?? poked;
  const moodFor = (answers: number[]) => (d: number): Mood => (!result ? "still" : answers.includes(d) ? "happy" : result.given.includes(d) ? "sorry" : "still");

  const again = open && q.score.clip.events.length > 0 && q.kind !== "beat" && q.kind !== "echo" && (
    <button className="btn line listen" onClick={listen} disabled={playing}>
      <Glyph name="play" />{playing ? "Listen" : "Hear it again"}
    </button>
  );

  switch (q.kind) {
    case "pick": {
      const rhythmic = q.options.some((o) => o.rhythm);
      return (
        <>
          <div className="stage">
            {open ? <Eyes count={q.eyes} singing={singing} /> : <Stage show={q.reveal} singing={singing} height={height} />}
          </div>
          <div className="hands">
            {open && again}
            <div className={`picks${rhythmic ? " tall" : ""}${q.options.length === 3 && !rhythmic ? " three" : ""}`}>
              {q.options.map((o, i) => (
                <button
                  key={o.label} disabled={!open || (!heard && !playing)} aria-label={o.label}
                  className={`pick${result ? (i === q.answer ? " right" : result.given[0] === i ? " wrong" : " rest") : ""}`}
                  onClick={() => { player.stop(); onAnswer([i]); }}
                >
                  {o.rhythm ? <Rhythm pattern={o.rhythm} small /> : o.label}
                </button>
              ))}
            </div>
          </div>
        </>
      );
    }
    case "tap": {
      const staff = q.staff !== undefined;
      return (
        <>
          <div className="stage">
            {staff && <Staff notes={[q.staff!]} inked={!open} on={singing ? 0 : null} />}
            <Cast
              notes={q.notes} letters={staff} height={staff ? Math.min(170, height * 0.6) : height} dark={q.dark && open} stuck={open ? q.stuck : undefined}
              singing={q.dark && open ? null : lit} mood={moodFor(q.answers)} burst={result?.right ? result.given[0] : null}
              onTap={(d) => {
                if (!open) return;
                player.stop();
                const ok = q.answers.includes(d);
                poke(d);
                void sound(d, q.key, 1, ok && !q.dark && !staff);
                onAnswer([d]);
              }}
            />
          </div>
          {open && !staff && <div className="hands">{again}</div>}
        </>
      );
    }
    case "build": {
      const up = [q.root, ...picked];
      return (
        <>
          <div className="stage">
            <Cast
              notes={q.notes} height={height} singing={lit} mood={result ? moodFor([q.root, ...q.answers]) : (d) => (up.includes(d) ? "happy" : "still")}
              star={result ? [q.root, ...q.answers] : up} burst={result?.right ? q.answers[1] : null}
              onTap={(d) => {
                if (!open || d === q.root) return;
                player.stop();
                poke(d);
                void sound(d);
                const next = picked.includes(d) ? picked.filter((x) => x !== d) : [...picked, d];
                setPicked(next);
                if (next.length === 2) setTimeout(() => onAnswer(next), 380);
              }}
            />
          </div>
          {open && <div className="hands"><p className="hint">{picked.length ? "One more. Tap it again to put it back." : `${nameOfNote(q.root)[0]!.toUpperCase()}${nameOfNote(q.root).slice(1)} is already up.`}</p></div>}
        </>
      );
    }
    case "beat":
      return <div className="stage full"><BeatPad bpm={q.bpm} answered={!open} onDone={(right, say) => onAnswer([right ? 1 : 0], { right, say })} /></div>;
    case "echo":
      return <div className="stage full"><EchoPad pattern={q.pattern} bpm={q.bpm} answered={!open} on={singing?.k ?? null} onDone={(right, say) => onAnswer([right ? 1 : 0], { right, say })} /></div>;
    case "slots": {
      const line = open ? [0, ...picked] : result!.given;
      const k = singing ? singing.k % 4 : -1;
      return (
        <>
          <div className="stage">
            <div className="slots">
              {q.chords.map((c, i) => (
                <button key={i} className={`slot${k === i ? " on" : ""}${result && line[i] !== c ? " wrong" : ""}`} aria-label={`Chord ${i + 1}: ${line[i] === undefined ? "empty" : chordLabel(line[i]!)}`} disabled={!open || i === 0 || line[i] === undefined} onClick={() => setPicked(picked.slice(0, i - 1))}>
                  {line[i] === undefined ? <span className="blank">{i + 1}</span> : (
                    <><Note d={line[i]!} height={96 + line[i]! * 13} singing={k === i} mood={result ? (line[i] === c ? "happy" : "sorry") : "still"} /><span className="tag">{chordLabel(line[i]!).split(" ")[0]}</span></>
                  )}
                  {result && line[i] !== c && <small>{chordLabel(c).split(" ")[0]}</small>}
                </button>
              ))}
            </div>
          </div>
          {open && (
            <div className="hands">
              {again}
              <div className={`picks${q.choices.length > 2 ? " three" : ""}${q.choices.length > 3 ? " four" : ""}`}>
                {q.choices.map((c) => (
                  <button key={c} className="pick" disabled={picked.length === 3} onClick={() => {
                    const next = [...picked, c];
                    setPicked(next);
                    if (!playing) void playEvents([-7, -5, -3].map((n) => ({ at: 0, sound: { kind: "piano" as const, freq: hz(c + n), dur: 0.7, gain: 0.42 } })), 0.01);
                    if (next.length === 3) setTimeout(() => { player.stop(); onAnswer([0, ...next]); }, 500);
                  }}>{chordLabel(c)}</button>
                ))}
              </div>
            </div>
          )}
        </>
      );
    }
    case "place": {
      const at = result ? q.note : (place ?? 5);
      return (
        <>
          <div className="stage"><Staff notes={result && !result.right ? [result.given[0]!, q.note] : [at]} inked={!open} on={singing ? singing.k : null} onMove={open ? (d) => { player.stop(); setPlace(d); void sound(d, 0, 0.5); } : undefined} /></div>
          {open && <div className="hands"><button className="btn wide" disabled={place === null} onClick={() => onAnswer([place!])}>{place === null ? "Drag the note first" : `That's ${letter(q.note)}`}</button></div>}
        </>
      );
    }
    case "play": {
      const hide = open && playing && !q.staff;
      return (
        <>
          <div className="stage">
            {q.staff && <Staff notes={q.line} inked known={open ? picked.length : q.line.length} on={singing ? singing.k : null} />}
            {!q.staff && (
              <div className="pips" aria-label={`${picked.length} of ${q.line.length} notes played`}>
                {q.line.map((d, i) => <i key={i} className={result ? (result.given[i] === d ? "right" : "wrong") : i < picked.length ? "done" : ""} />)}
              </div>
            )}
            <Cast
              notes={q.notes} letters={q.staff} height={q.staff ? Math.min(170, height * 0.6) : height - 30} dark={hide} singing={hide ? null : lit}
              onTap={(d) => {
                if (!open || hide) return;
                poke(d);
                void sound(d, 0, 0.6);
                const next = [...picked, d];
                setPicked(next);
                if (next.length === q.line.length) setTimeout(() => onAnswer(next), 450);
              }}
            />
          </div>
          {open && (
            <div className="hands">
              <div className="row">
                {again}
                {picked.length > 0 && <button className="btn line" onClick={() => setPicked(picked.slice(0, -1))}>Undo</button>}
              </div>
            </div>
          )}
        </>
      );
    }
  }
}

/** After a wrong answer the two sounds play side by side. */
export const comparisonFor = (q: Question, given: number[]): Score => q.compare?.(given) ?? q.score;
