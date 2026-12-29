"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Glyph from "./Glyph";
import { getPlaybackGeneration, playClickSound, playEvents, playPianoNote, stopAllAudio, waitForAudio } from "@/lib/audio";
import { type AssessmentQuestion, type SkillScores, computeScoresFromAnswers } from "@/lib/assessment";
import { buzz } from "@/lib/native";
import { tapProps } from "@/lib/tapProps";

const NOTES = [
  { label: "C", freq: 261.63 }, { label: "D", freq: 293.66 }, { label: "E", freq: 329.63 },
  { label: "F", freq: 349.23 }, { label: "G", freq: 392 }, { label: "A", freq: 440 },
];

type Answers = Record<string, { correct: boolean }>;

/** General listening questions, not about your own tune. They show whether the labs carry over. */
export default function EarTest({ questions, onComplete, onQuit }: { questions: AssessmentQuestion[]; onComplete: (scores: Partial<SkillScores>, right: number) => void; onQuit: () => void }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [playing, setPlaying] = useState<number | null>(null);
  const [heard, setHeard] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const [taps, setTaps] = useState<number[]>([]);
  const [entered, setEntered] = useState<number[]>([]);
  const [result, setResult] = useState<{ correct: boolean; text: string } | null>(null);
  const settled = useRef(false);
  useEffect(() => stopAllAudio, []);

  const q = questions[step]!;
  const bpm = (q.meta as { bpm?: number } | undefined)?.bpm ?? 0;
  const melody = (q.meta as { notes?: number[] } | undefined)?.notes ?? [];

  const listen = useCallback(async () => {
    stopAllAudio();
    const generation = getPlaybackGeneration();
    setEntered([]);
    setTaps([]);
    const clips =
      q.type === "clips" ? q.clips!
        : q.type === "memory-sequence" ? [{ events: melody.map((n, i) => ({ at: i * 0.6, sound: { kind: "piano" as const, freq: NOTES[n]!.freq, dur: 0.6 } })), length: melody.length * 0.6 }]
        : [{ events: Array.from({ length: 6 }, (_, i) => ({ at: (i * 60) / bpm, sound: { kind: "click" as const } })), length: 360 / bpm - 0.45 }];
    for (let i = 0; i < clips.length; i++) {
      setPlaying(i);
      await playEvents(clips[i]!.events);
      await waitForAudio((clips[i]!.length + 0.45) * 1000);
      if (generation !== getPlaybackGeneration()) return;
    }
    setPlaying(null);
    setHeard(true);
  }, [q, bpm, melody]);

  const settle = (correct: boolean, text: string) => {
    if (settled.current) return;
    settled.current = true;
    buzz(correct ? "right" : "wrong");
    setAnswers((a) => ({ ...a, [q.id]: { correct } }));
    setResult({ correct, text });
  };
  const choose = (i: number) => {
    if (!heard || settled.current) return;
    stopAllAudio();
    setPlaying(null);
    setPicked(i);
    settle(i === q.correctIndex, i === q.correctIndex ? "Yes." : `It was ${q.options![q.correctIndex!]!.toLowerCase()}.`);
  };
  const tap = () => {
    if (!heard || settled.current) return;
    const all = [...taps, performance.now()];
    setTaps(all);
    void playClickSound(700, 0.05);
    if (all.length < 8) return;
    // Judge the pulse and its steadiness. An average alone would pass uneven taps.
    const target = 60000 / bpm;
    const gaps = all.slice(1).map((t, i) => t - all[i]!);
    const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
    const drift = Math.abs(mean - target) / target;
    const wobble = Math.sqrt(gaps.reduce((a, g) => a + (g - mean) ** 2, 0) / (gaps.length - 1)) / target;
    settle(drift < 0.08 && wobble < 0.12, drift >= 0.08 ? `You were ${mean < target ? "faster" : "slower"} than the beat.` : wobble >= 0.12 ? "Right speed, but the gaps were uneven." : "Steady, and at the right speed.");
  };
  const enter = (i: number) => {
    if (!heard || playing !== null || settled.current) return;
    void playPianoNote(NOTES[i]!.freq, 0.3);
    const next = [...entered, i];
    setEntered(next);
    if (next.length === melody.length) {
      const ok = next.every((n, k) => n === melody[k]);
      settle(ok, ok ? "Every note." : `It was ${melody.map((n) => NOTES[n]!.label).join(" ")}.`);
    }
  };
  const next = () => {
    if (step + 1 === questions.length) {
      const r = computeScoresFromAnswers(questions, answers);
      return onComplete(r.scores, r.totalCorrect);
    }
    settled.current = false;
    setStep(step + 1);
    setHeard(false);
    setPicked(null);
    setTaps([]);
    setEntered([]);
    setResult(null);
  };

  const many = (q.clips?.length ?? 1) > 1;
  return (
    <main className="sheet">
      <div className="sky" style={{ minHeight: "34dvh" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <button className="icon-btn" onClick={onQuit} aria-label="Leave the test"><Glyph name="back" /></button>
          <span>{step + 1} of {questions.length}</span>
        </div>
        <h1 className="title small">{q.prompt}</h1>
        {q.type === "memory-sequence" && <p style={{ marginTop: 10 }}>It starts on {NOTES[melody[0]!]!.label}. {entered.length} of {melody.length} played.</p>}
      </div>
      <div className="land">
        <div className="in">
          <button className="btn wide line" disabled={playing !== null || !!result} onClick={() => void listen()}>
            {playing !== null ? (many ? `Clip ${playing + 1} of ${q.clips!.length}` : "Listen") : heard ? "Play again" : "Play"}
          </button>
          <div style={{ marginTop: 14, opacity: heard ? 1 : 0.5 }}>
            {q.type === "clips" && (
              <div className="choices">
                {q.options!.map((o, i) => (
                  <button key={o} className="choice" style={{ minHeight: 60 }} aria-pressed={result ? i === q.correctIndex : playing === i && many} onClick={() => choose(i)}>
                    {o}{result && picked === i && i !== q.correctIndex && <small>You picked this</small>}
                  </button>
                ))}
              </div>
            )}
            {q.type === "rhythm-tap" && <button className="btn wide" style={{ minHeight: 130, fontSize: 24 }} {...tapProps(tap)}>{heard ? `Tap ${Math.min(8, taps.length + 1)} of 8` : "Listen first"}</button>}
            {q.type === "memory-sequence" && (
              <div className="choices" style={{ gridTemplateColumns: "repeat(6, minmax(0, 1fr))", alignItems: "end" }}>
                {NOTES.map((n, i) => (
                  <button key={n.label} className="choice" style={{ height: 80 + i * 12, display: "flex", alignItems: "end", justifyContent: "center", background: "var(--ground)", color: "var(--ink)", fontSize: 19 }} {...tapProps(() => enter(i))}>{n.label}</button>
                ))}
              </div>
            )}
          </div>
          {result && (
            <>
              <p role="status" style={{ marginTop: 16 }}>{result.text}</p>
              <button className="btn wide" style={{ marginTop: 12 }} onClick={next}>{step + 1 === questions.length ? "See how it went" : "Next"}</button>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
