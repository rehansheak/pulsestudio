"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Cast from "@/components/lesson/Cast";
import Note from "@/components/lesson/Note";
import { type Singing, useScore } from "@/components/lesson/useScore";
import Glyph from "@/components/Glyph";
import { playPianoNote, stopAllAudio } from "@/lib/audio";
import { SITE } from "@/lib/brand";
import { localDay } from "@/lib/days";
import { LENGTH, TRIES, daysPlayed, fiveFor, isDone, markOf, numberFor, shareText, solved } from "@/lib/five";
import { guessFive, useFive } from "@/lib/kept";
import { buzz } from "@/lib/native";
import { Build, hz, nameOfNote } from "@/lib/score";
import { shareWords } from "@/lib/share";

export default function FivePage() {
  const router = useRouter();
  const five = useFive();
  const { play, stop, playing, singing } = useScore();
  const [day, setDay] = useState<string | null>(null);
  const [row, setRow] = useState<number[]>([0]);
  const [poked, setPoked] = useState<Singing | null>(null);
  const [said, setSaid] = useState("");
  useEffect(() => setDay(localDay()), []);
  if (!day) return <main className="sheet" />;

  const line = fiveFor(day);
  const guesses = five.days[day] ?? [];
  const over = isDone(guesses, line);
  const won = guesses.findIndex((g) => solved(g, line));
  const played = daysPlayed(five);
  const tune = (ds: number[]) => new Build().line(ds.slice(0, -1), 0.5).note(ds[ds.length - 1]!, 0.9).done();
  const submit = () => {
    guessFive(day, row);
    const ok = solved(row, line);
    buzz(ok ? "right" : "wrong");
    void play(tune(row));
    setRow([0]);
  };

  return (
    <main className="play inked five" style={{ "--ground": "#a8e4dc", "--ink": "#0d3a3a" } as React.CSSProperties}>
      <header className="playbar">
        <button className="icon-btn" aria-label="Close" onClick={() => { stopAllAudio(); router.push("/"); }}><Glyph name="close" /></button>
        <h1>Today&rsquo;s five</h1>
        <span>No. {numberFor(day)}</span>
      </header>
      <div className="playbody">
        <div className="tries-grid" role="table" aria-label="Your tries">
          {Array.from({ length: TRIES }, (_, r) => {
            const g = guesses[r];
            const live = !g && !over && r === guesses.length;
            return (
              <div key={r} role="row" className={g ? "sent" : live ? "live" : ""}>
                {Array.from({ length: LENGTH }, (_, i) => {
                  const d = g?.[i] ?? (live ? row[i] : undefined);
                  const mark = g ? markOf(d!, line[i]!) : null;
                  const way = mark && mark !== "hit" ? (line[i]! > d! ? "up" : "down") : "";
                  return (
                    <span key={i} role="cell" className={`cell ${mark ?? ""}`} aria-label={d === undefined ? "empty" : `${nameOfNote(d)}${mark ? `, ${mark === "hit" ? "right" : `${mark === "near" ? "one step" : "more than a step"} too ${way === "up" ? "low" : "high"}`}` : ""}`}>
                      {d !== undefined && <Note d={d} height="100%" mood={mark === "hit" ? "happy" : "still"} singing={live && i === row.length - 1 && i > 0} />}
                      {way && <b className={way} />}
                    </span>
                  );
                })}
              </div>
            );
          })}
        </div>
        {over ? (
          <div className="stage"><Cast notes={[0, 1, 2, 3, 4, 5, 6, 7]} star={[...new Set(line)]} singing={singing} mood={won >= 0 && !playing ? (d) => (line.includes(d) ? "happy" : "still") : undefined} /></div>
        ) : (
          <div className="stage">
            <Cast
              notes={[0, 1, 2, 3, 4, 5, 6, 7]} singing={poked}
              onTap={(d) => {
                if (row.length >= LENGTH) return;
                if (playing) stop();
                setRow([...row, d]);
                setPoked({ d: [d], k: Date.now() });
                setTimeout(() => setPoked(null), 240);
                void playPianoNote(hz(d), 0.6);
              }}
            />
          </div>
        )}
        <div className="hands">
          {over ? (
            <>
              <p className="hint" style={{ textAlign: "left" }}>
                {won >= 0 ? `Got it in ${won + 1}. ` : "Not today. "}It was {line.map(nameOfNote).join(", ")}. A new one tomorrow.{played > 1 ? ` You've played ${played} days.` : ""}
              </p>
              <div className="row" style={{ marginTop: 12 }}>
                <button className="btn line" disabled={playing} onClick={() => void play(tune(line))}><Glyph name="play" />Hear it</button>
                <button className="btn" onClick={() => void shareWords(shareText(day, guesses, `${SITE}/five`)).then((x) => setSaid(x === "copied" ? "Copied" : ""))}>{said || "Share"}</button>
              </div>
            </>
          ) : (
            <>
              <p className="hint" style={{ textAlign: "left" }}>
                {guesses.length ? "Solid is right. An arrow means go that way, and a pale one is only a step off." : "Listen, then find all five. The first is always do."}
              </p>
              <div className="row" style={{ marginTop: 10 }}>
                <button className="btn line" disabled={playing} onClick={() => void play(tune(line))}><Glyph name="play" />{playing ? "Listen" : "Hear"}</button>
                {row.length > 1 && <button className="btn line" onClick={() => setRow(row.slice(0, -1))}>Undo</button>}
                <button className="btn" disabled={row.length < LENGTH} onClick={submit}>Check</button>
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
