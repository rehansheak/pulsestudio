"use client";

import { useRef, useState, type CSSProperties } from "react";
import Glyph from "./Glyph";
import Skyline, { blockHeight, drawStep } from "./Skyline";
import { usePlayer } from "./usePlayer";
import { playPianoNote } from "@/lib/audio";
import type { Rule } from "@/lib/daily";
import { buzz } from "@/lib/native";
import { NOTE_INKS } from "@/lib/palette";
import { MOZART, STEPS, type Theme, emptyTheme, letter, midiOf, render, struckNotes } from "@/lib/tune";
import { addTune } from "@/lib/tunes";

/** Draw a tune with one finger. It opens the first time you go to Tunes. */
export default function Writer({ rule, onKept, onCancel }: { rule?: Rule; onKept: () => void; onCancel?: () => void }) {
  const [theme, setTheme] = useState<Theme>(emptyTheme);
  const latest = useRef(theme);
  const player = usePlayer();
  const notes = struckNotes(theme);
  const blank = notes.length === 0;
  const enough = notes.length >= 3;

  const set = (t: Theme) => {
    latest.current = t;
    setTheme(t);
  };
  const draw = (step: number, degree: number | null) => {
    if (latest.current.notes[step] === degree) return;
    set(drawStep(latest.current, step, degree));
    if (degree === null) return;
    void playPianoNote(440 * 2 ** ((midiOf(degree) - 69) / 12), 0.35);
    buzz("tap");
  };
  const hear = (t = latest.current) => void player.play(render(t));

  const met = rule?.check(theme);
  const status = blank
    ? "Drag your finger across. High up is a high note."
    : !enough
      ? "Keep going. Three notes at least."
      : rule
        ? met ? rule.met : `Not yet: ${rule.text[0]!.toLowerCase()}${rule.text.slice(1)}`
        : `${notes.length} notes: ${notes.map((n) => letter(n.degree)).join(" ")}. Draw over any part to change it.`;

  return (
    <main className="sheet">
      <div className="sky">
        {onCancel && (
          <button className="icon-btn" onClick={onCancel} aria-label="Back"><Glyph name="back" /></button>
        )}
        <h1 className="title" style={{ marginTop: onCancel ? 0 : 26 }}>{rule ? rule.text : "Draw a tune."}</h1>
      </div>
      <Skyline
        theme={theme}
        height="clamp(260px, calc(100dvh - 318px), 680px)"
        now={player.now}
        onDrawStart={player.stop}
        onDraw={draw}
        onDrawEnd={() => struckNotes(latest.current).length >= 3 && hear()}
        label={blank ? "Empty. Drag across to draw a tune." : `Your tune: ${notes.map((n) => letter(n.degree)).join(" ")}`}
      >
        {/* A ghost hand draws Mozart's tune until you start your own. */}
        {blank && MOZART.notes.map((d, i) => (
          <span key={i} aria-hidden className="ghost" style={{ left: `${(i / STEPS) * 100}%`, height: `${blockHeight(midiOf(d!)) * 100}%`, animationDelay: `${i * 110}ms`, "--c": NOTE_INKS[d! % 7] } as CSSProperties} />
        ))}
      </Skyline>
      <div className="land">
        <div className="in" style={{ paddingTop: 6 }}>
          <p className="say" role="status" style={{ minHeight: 48 }}>{status}</p>
          <div className="row" style={{ marginTop: 14 }}>
            {blank ? (
              <button className="btn line" onClick={() => { set(MOZART); hear(MOZART); }}>Use one you know</button>
            ) : (
              <>
                <button className="btn line" onClick={() => (player.playing ? player.stop() : hear())}>
                  <Glyph name={player.playing ? "stop" : "play"} />{player.playing ? "Stop" : "Hear it"}
                </button>
                <button className="btn line" onClick={() => { player.stop(); set(emptyTheme()); }}>Clear</button>
              </>
            )}
          </div>
          {!blank && (
            <button
              className="btn wide"
              style={{ marginTop: 10 }}
              disabled={!enough}
              onClick={() => { player.stop(); addTune(theme); buzz("right"); onKept(); }}
            >
              Keep this tune
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
