"use client";

import { useEffect, useState } from "react";
import Cast, { Eyes } from "./Cast";
import Note, { type Mood } from "./Note";
import { BeatPad, EchoPad } from "./Pads";
import { Count, Keys, Rhythm, Ribbon, Staff, Written } from "./Pictures";
import type { ScorePlayer, Singing } from "./useScore";
import Glyph from "@/components/Glyph";
import { playEvents } from "@/lib/audio";
import { freqOf } from "@/lib/bits";
import { type Score, type Show, Name, hz } from "@/lib/score";
import { type Question, chordLabel } from "@/lib/skills";
import { midiOf } from "@/lib/tune";

export type Result = { given: number[]; right: boolean; say: string };

/** What's on the stage while something plays. The ribbon above it draws the tune as it goes by. */
export function Stage({ show, singing, player, onTap }: { show: Show; singing: Singing | null; player: ScorePlayer; onTap?: (d: number) => void }) {
  const k = singing?.k ?? null;
  switch (show.as) {
    case "rhythm": return <div className="paper"><Rhythm pattern={show.pattern} grid={show.grid} on={k} /></div>;
    case "written": return <div className="paper"><Written pattern={show.pattern} on={k} /></div>;
    case "count": return <div className="paper"><Count to={show.to} on={singing ? singing.k % show.to : null} /></div>;
    case "keys": return <Keys low={show.low} high={show.high} star={show.star} on={(singing?.d ?? []).map((d) => midiOf(d))} onTap={(m) => void playEvents([{ at: 0, sound: { kind: "piano", freq: freqOf(m), dur: 0.7, gain: 0.85 } }], 0.01)} />;
    case "staff": {
      const low = show.clef === "bass";
      return (
        <>
          <Staff notes={show.notes} on={k} blocks={!low && !show.sign} clef={show.clef} sign={show.sign} />
          <Cast notes={low ? [-7, -6, -5, -4, -3, -2, -1] : [0, 1, 2, 3, 4, 5, 6, 7]} letters singing={singing} star={show.notes.length ? show.notes : undefined} onTap={onTap} slide />
        </>
      );
    }
    case "stack": return <><Ribbon score={player.score} heard={player.heard} part={player.part} /><Cast notes={show.notes.map((n) => n.d)} midis={show.notes.map((n) => n.midi)} singing={singing} /></>;
    default: return <><Ribbon score={player.score} heard={player.heard} part={player.part} /><Cast notes={show.notes} star={show.star} mode={show.mode} singing={singing} onTap={onTap} slide /></>;
  }
}

const sound = (d: number, key = 0, len = 0.7, chord = false) => {
  const s = [{ at: 0, sound: { kind: "piano" as const, freq: hz(d, key), dur: len, gain: 0.85 } }];
  if (chord) [-7, -5, -3].forEach((n) => s.push({ at: 0, sound: { kind: "piano" as const, freq: hz(n, key), dur: 1.4, gain: 0.34 } }));
  return playEvents(s, 0.01);
};
/** The notes someone has written so far, as something the ribbon can draw. */
const asScore = (line: number[]): Score => ({ clip: { events: [], length: line.length }, sing: line.map((d, i) => ({ at: i, end: i + 0.95, d })) });

/** Everything you can be asked, and the way your hands answer it. */
export default function QuestionView({ q, player, result, onAnswer }: { q: Question; player: ScorePlayer; result: Result | null; onAnswer: (given: number[], said?: { right: boolean; say: string }) => void }) {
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
  const ribbon = (hidden = false) => <Ribbon score={player.score ?? q.score} heard={player.heard} part={player.part} hidden={hidden} />;

  const again = open && q.score.clip.events.length > 0 && q.kind !== "beat" && q.kind !== "echo" && (
    <button className="btn line listen" onClick={listen} disabled={playing}>
      <Glyph name="play" />{playing ? "Listen" : "Hear it again"}
    </button>
  );
  const undo = picked.length > 0 && <button className="btn line" onClick={() => setPicked(picked.slice(0, -1))}>Undo</button>;

  switch (q.kind) {
    case "pick": {
      const drawn = q.options.some((o) => o.rhythm || o.written || o.staff);
      const n = q.options.length;
      const wide = n === 3 && !q.paper && q.options.some((o) => o.label.length > 11);
      return (
        <>
          <div className={`stage${open && q.eyes ? " night" : ""}`}>
            {open && q.paper ? (
              <><Staff notes={q.paper.notes} sign={q.paper.sign} inked={false} /><Cast notes={[0, 1, 2, 3, 4, 5, 6, 7]} /></>
            ) : open ? (
              <>{ribbon(true)}<Eyes count={q.eyes} singing={singing} /></>
            ) : (
              q.reveal.as === "staff" && drawn
                ? <div className="paper"><Staff notes={q.reveal.notes} sign={q.reveal.sign} on={singing?.k ?? null} /></div>
                : <Stage show={q.reveal} singing={singing} player={player} />
            )}
          </div>
          <div className="hands">
            {open && again}
            <div className={`picks${drawn || wide ? " tall" : n === 3 || n > 4 ? " three" : ""}${drawn ? " drawn" : ""}`}>
              {q.options.map((o, i) => (
                <button
                  key={o.label} disabled={!open || (!heard && !playing)} aria-label={o.label}
                  className={`pick${result ? (i === q.answer ? " right" : result.given[0] === i ? " wrong" : " rest") : ""}`}
                  onClick={() => { player.stop(); onAnswer([i]); }}
                >
                  {o.rhythm ? <Rhythm pattern={o.rhythm} small /> : o.written ? <Written pattern={o.written} small /> : o.staff ? <Staff notes={o.staff} inked={false} mini /> : o.label}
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
          <div className={`stage${q.dark && open ? " night" : ""}`}>
            {staff ? <Staff notes={[q.staff!]} clef={q.clef} inked={!open} on={singing ? 0 : null} /> : ribbon(q.dark && open)}
            <Cast
              notes={q.notes} letters={staff} dark={q.dark && open} stuck={open ? q.stuck : undefined}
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
    case "keys":
      return (
        <div className="stage flush">
          <Keys
            low={q.low} high={q.high} star={result ? q.answers : []} wrong={result && !result.right ? result.given[0] : undefined}
            onTap={(m) => {
              void playEvents([{ at: 0, sound: { kind: "piano", freq: freqOf(m), dur: 0.9, gain: 0.85 } }], 0.01);
              if (open) onAnswer([m]);
            }}
          />
        </div>
      );
    case "build": {
      const up = [q.root, ...picked];
      return (
        <>
          <div className="stage">
            {ribbon()}
            <Cast
              notes={q.notes} singing={lit} mood={result ? moodFor([q.root, ...q.answers]) : (d) => (up.includes(d) ? "happy" : "still")}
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
          {open && <div className="hands"><p className="hint">{picked.length ? "One more. Tap it again to put it back." : `${Name(q.root)} is already up.`}</p></div>}
        </>
      );
    }
    case "compose": {
      const line = [...q.given, ...(result?.given ?? picked)];
      const full = line.length === q.given.length + q.blanks;
      return (
        <>
          <div className="stage">
            <Ribbon score={playing ? player.score : asScore([...line, ...Array(q.given.length + q.blanks - line.length).fill(line[line.length - 1]!)])} heard={playing ? player.heard : line.length} part={playing ? player.part : 0} />
            <Cast
              notes={q.notes} singing={lit}
              onTap={(d) => {
                if (!open || picked.length >= q.blanks) return;
                player.stop();
                poke(d);
                void sound(d, 0, 0.6);
                setPicked([...picked, d]);
              }}
            />
          </div>
          {open && (
            <div className="hands">
              <ul className="rules">
                {q.rules.map((x) => <li key={x.text} className={full && x.ok(line) ? "ok" : ""}>{x.text}</li>)}
              </ul>
              <div className="row">
                {picked.length ? undo : again}
                <button className="btn" disabled={!full} onClick={() => { player.stop(); onAnswer(picked); }}>{full ? "That's my answer" : `${q.blanks - picked.length} to go`}</button>
              </div>
            </div>
          )}
        </>
      );
    }
    case "beat":
      return <div className="stage full"><BeatPad bpm={q.bpm} answered={!open} onDone={(right, say) => onAnswer([right ? 1 : 0], { right, say })} /></div>;
    case "echo":
      return <div className="stage full"><EchoPad pattern={q.pattern} bpm={q.bpm} grid={q.grid} answered={!open} on={singing?.k ?? null} onDone={(right, say) => onAnswer([right ? 1 : 0], { right, say })} /></div>;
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
                    <><Note d={line[i]!} height={`${52 + line[i]! * 7}%`} singing={k === i} mood={result ? (line[i] === c ? "happy" : "sorry") : "still"} /><span className="tag">{chordLabel(line[i]!).split(" ")[0]}</span></>
                  )}
                  {result && line[i] !== c && <small>{chordLabel(c).split(" ")[0]}</small>}
                </button>
              ))}
            </div>
          </div>
          {open && (
            <div className="hands">
              {again}
              <div className={`picks${q.choices.length === 3 || q.choices.length > 4 ? " three" : ""}`}>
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
          <div className="stage"><div className="paper"><Staff notes={result && !result.right ? [result.given[0]!, q.note] : [at]} inked={!open} on={singing ? singing.k : null} onMove={open ? (d) => { player.stop(); setPlace(d); void sound(d, 0, 0.5); } : undefined} /></div></div>
          {open && <div className="hands"><button className="btn wide" disabled={place === null} onClick={() => onAnswer([place!])}>{place === null ? "Drag the note first" : "Put it here"}</button></div>}
        </>
      );
    }
    case "play": {
      const hide = open && playing && !q.staff;
      const shown = result ? result.given : picked;
      return (
        <>
          <div className={`stage${hide ? " night" : ""}`}>
            {q.staff ? (
              <Staff notes={q.write && open ? picked : q.line} slots={q.line.length} inked known={open && !q.write ? picked.length : q.line.length} on={singing && !(q.write && open) ? singing.k % q.line.length : null} />
            ) : open && !hide ? (
              <Ribbon score={asScore([...shown, ...Array(q.line.length - shown.length).fill(0)])} heard={shown.length} part={0} />
            ) : ribbon(hide)}
            {!q.staff && (
              <div className="pips" aria-label={`${picked.length} of ${q.line.length} notes played`}>
                {q.line.map((d, i) => <i key={i} className={result ? (result.given[i] === d ? "right" : "wrong") : i < picked.length ? "done" : ""} />)}
              </div>
            )}
            <Cast
              notes={q.notes} letters={q.staff} dark={hide} singing={hide || (open && playing) ? null : lit}
              onTap={(d) => {
                if (!open || hide || picked.length >= q.line.length) return;
                if (playing) player.stop();
                poke(d);
                void sound(d, 0, 0.6);
                const next = [...picked, d];
                setPicked(next);
                if (next.length === q.line.length) setTimeout(() => onAnswer(next), 450);
              }}
            />
          </div>
          {open && (again || undo) && <div className="hands"><div className="row">{again}{undo}</div></div>}
        </>
      );
    }
  }
}

/** After a wrong answer the two sounds play side by side. */
export const comparisonFor = (q: Question, given: number[]): Score => q.compare?.(given) ?? q.score;

