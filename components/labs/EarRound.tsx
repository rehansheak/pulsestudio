"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useLabActivity } from "@/components/LabSessionContext";
import { getPlaybackGeneration, playEvents, stopAllAudio, waitForAudio } from "@/lib/audio";
import { EAR_ROUNDS, makeEarQuestion } from "@/lib/ear";
import type { Lab } from "@/lib/labs";
import { buzz } from "@/lib/native";
import { recordLabQuizScore } from "@/lib/sessionProgress";
import { type Tune, saveEar } from "@/lib/tunes";

/** Five questions on what you just did, made from your own tune. The skyline goes flat so only your ears can help. */
export default function EarRound({ lab, tune, top, onDone }: { lab: Lab; tune: Tune; top: ReactNode; onDone: (right: number) => void }) {
  const active = useLabActivity();
  const [round, setRound] = useState(0);
  const [question, setQuestion] = useState(() => makeEarQuestion(lab.id, tune.theme, 0));
  const [playing, setPlaying] = useState<number | null>(null);
  const [heard, setHeard] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const right = useRef(0);

  const listen = useCallback(async (only?: number) => {
    stopAllAudio();
    const generation = getPlaybackGeneration();
    for (let i = only ?? 0; i < (only === undefined ? question.clips.length : only + 1); i++) {
      setPlaying(i);
      await playEvents(question.clips[i]!.events);
      await waitForAudio((question.clips[i]!.length + 0.35) * 1000);
      if (generation !== getPlaybackGeneration()) return;
    }
    setPlaying(null);
    setHeard(true);
  }, [question]);

  // The first tap that opened this page counts as permission to play, so start on its own.
  useEffect(() => {
    const t = setTimeout(() => void listen(), 500);
    return () => {
      clearTimeout(t);
      stopAllAudio();
    };
  }, [listen]);

  const answer = (i: number) => {
    if (picked !== null || !heard) return;
    stopAllAudio();
    setPlaying(null);
    setPicked(i);
    active?.(2);
    const ok = i === question.correctIndex;
    if (ok) right.current += 1;
    buzz(ok ? "right" : "wrong");
  };
  const next = () => {
    if (round + 1 === EAR_ROUNDS) {
      saveEar(tune.id, lab.id, right.current);
      recordLabQuizScore(lab.id, (100 * right.current) / EAR_ROUNDS);
      onDone(right.current);
      return;
    }
    setRound(round + 1);
    setQuestion(makeEarQuestion(lab.id, tune.theme, round + 1));
    setHeard(false);
    setPicked(null);
  };

  const two = question.clips.length === 2;
  return (
    <main className="sheet">
      <div className="sky" style={{ minHeight: "38dvh" }}>
        {top}
        <h1 className="title small">{question.prompt}</h1>
        <p style={{ marginTop: 12 }}>
          {playing !== null ? (two ? `Playing the ${playing ? "second" : "first"}` : "Listen") : picked === null ? "Same tune, no picture this time." : ""}
        </p>
      </div>
      <div aria-hidden style={{ display: "flex", gap: 3, padding: "0 var(--side)", maxWidth: 640, width: "100%", margin: "0 auto" }}>
        {Array.from({ length: EAR_ROUNDS }, (_, i) => (
          <span key={i} style={{ flex: 1, height: i <= round ? 22 : 8, alignSelf: "end", background: "var(--ink)", transition: "height 200ms" }} />
        ))}
      </div>
      <div className="land">
        <div className="in">
          <div className="choices">
            {question.options.map((o, i) => {
              const isRight = picked !== null && i === question.correctIndex;
              return (
                <button
                  key={o}
                  className="choice"
                  aria-pressed={picked !== null ? isRight : two && playing === i}
                  disabled={!heard && picked === null}
                  onClick={() => answer(i)}
                  style={{ minHeight: 64, opacity: (picked !== null && !isRight && picked !== i) || (!heard && !(two && playing === i)) ? 0.55 : 1 }}
                >
                  {o}
                  {picked !== null && (isRight || picked === i) && <small>{isRight ? (picked === i ? "You heard it" : "It was this one") : "You picked this"}</small>}
                </button>
              );
            })}
          </div>
          {picked === null ? (
            <button className="btn wide line" style={{ marginTop: 14 }} disabled={playing !== null} onClick={() => void listen()}>{heard ? "Play again" : "Listen first"}</button>
          ) : (
            <>
              <p className="say" role="status" style={{ marginTop: 16 }}>{question.why}</p>
              <div className="row" style={{ marginTop: 14 }}>
                <button className="btn line" disabled={playing !== null} onClick={() => void listen()}>{two ? "Hear both again" : "Hear it again"}</button>
                <button className="btn" onClick={next}>{round + 1 === EAR_ROUNDS ? "Finish" : "Next"}</button>
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
