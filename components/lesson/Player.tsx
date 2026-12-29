"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Cast from "./Cast";
import QuestionView, { type Result, Stage, comparisonFor } from "./Question";
import { type Singing, useScore } from "./useScore";
import Glyph from "@/components/Glyph";
import { playPianoNote } from "@/lib/audio";
import type { Step } from "@/lib/course";
import { localDay } from "@/lib/days";
import { changeLearner, readLearner } from "@/lib/learner";
import { answered } from "@/lib/mastery";
import { buzz } from "@/lib/native";
import { SKIES } from "@/lib/palette";
import { hz } from "@/lib/score";
import { type Question, type SkillId, isRight, makeQuestion } from "@/lib/skills";

const YES = ["Yes.", "That's it.", "Right."];
const NO = ["Not that one.", "Close.", "Not this time."];
/** Missed questions come back at the end, but only so many. */
const MOST_REPEATS = 4;

export interface Tally {
  skill: SkillId;
  right: boolean;
}
type Queued = Step & { again?: boolean };

export const skyStyle = (n: number) => ({ "--ground": SKIES[n]!.ground, "--ink": SKIES[n]!.ink }) as CSSProperties;

/** Follow the plan, but ease off after two misses in a row and push after a run of right answers. */
function levelFor(step: Extract<Step, { do: "ask" }>): number {
  const k = readLearner().known[step.skill];
  if (!step.level) return k?.level ?? 1;
  const lift = !k ? 0 : k.run <= -2 ? -1 : k.run >= 3 && k.level > step.level ? 1 : 0;
  return Math.max(1, Math.min(3, step.level + lift));
}

const shape = (q: Question) => JSON.stringify([q.prompt, q.score.clip.events.map((e) => [e.at, "freq" in e.sound ? Math.round(e.sound.freq) : 0]), "answers" in q ? q.answers : "answer" in q ? q.answer : 0, "note" in q ? q.note : 0, "line" in q ? q.line : 0]);

function MeetStep({ step, height, onNext }: { step: Extract<Step, { do: "meet" }>; height: number; onNext: () => void }) {
  const [met, setMet] = useState<number[]>([]);
  const [now, setNow] = useState<Singing | null>(null);
  return (
    <>
      <h1 className="ask">{step.text}</h1>
      <div className="stage">
        <Cast
          notes={step.notes} height={height} singing={now} slide
          onTap={(d) => {
            void playPianoNote(hz(d), 0.6);
            setNow({ d: [d], k: Date.now() });
            setMet((m) => (m.includes(d) ? m : [...m, d]));
          }}
        />
      </div>
      <div className="hands">
        <button className="btn wide" disabled={met.length < 3} onClick={onNext}>{met.length < 3 ? ["Tap a note", "Tap another", "One more"][met.length] : "Let's go"}</button>
      </div>
    </>
  );
}

function TellStep({ step, height, onNext }: { step: Extract<Step, { do: "tell" }>; height: number; onNext: () => void }) {
  const player = useScore();
  const [poked, setPoked] = useState<Singing | null>(null);
  const { play } = player;
  const score = useMemo(() => step.score?.(), [step]);
  useEffect(() => {
    if (!score) return;
    const t = setTimeout(() => void play(score), 500);
    return () => clearTimeout(t);
  }, [score, play]);
  return (
    <>
      <h1 className="ask tell">{step.text}</h1>
      <div className="stage">
        <Stage
          show={step.show} singing={player.singing ?? poked} height={height}
          onTap={(d) => {
            player.stop();
            void playPianoNote(hz(d, 0, step.show.as === "notes" && step.show.mode ? "minor" : "major"), 0.6);
            setPoked({ d: [d], k: Date.now() });
          }}
        />
      </div>
      <div className="hands">
        <div className="row">
          {score && <button className="btn line" disabled={player.playing} onClick={() => void play(score)}><Glyph name="play" />{player.playing ? "Listen" : "Again"}</button>}
          <button className="btn" onClick={() => { player.stop(); onNext(); }}>Got it</button>
        </div>
      </div>
    </>
  );
}

function AskStep({ step, height, avoid, onAnswer, onNext }: { step: Queued & { do: "ask" }; height: number; avoid: Set<string>; onAnswer: (right: boolean) => void; onNext: () => void }) {
  const player = useScore();
  const [q] = useState(() => {
    const level = levelFor(step);
    let made = makeQuestion(step.skill, level);
    for (let i = 0; i < 12 && avoid.has(shape(made)); i++) made = makeQuestion(step.skill, level);
    avoid.add(shape(made));
    return made;
  });
  const [result, setResult] = useState<Result | null>(null);
  const [word] = useState(() => Math.floor(Math.random() * 12));
  const drawer = useRef<HTMLDivElement>(null);
  const { play } = player;
  const compare = useMemo(() => (result ? (result.right && !["beat", "echo"].includes(q.kind) && !(q.kind === "place" || (q.kind === "tap" && q.staff !== undefined)) ? q.score : comparisonFor(q, result.given)) : null), [q, result]);

  const answer = (given: number[], said?: { right: boolean; say: string }) => {
    if (result) return;
    const right = said ? said.right : isRight(q, given);
    setResult({ given, right, say: said ? said.say : q.say(given, right) });
    buzz(right ? "right" : "wrong");
    onAnswer(right);
  };
  // Hearing the difference is the lesson, so a miss plays both without being asked.
  useEffect(() => {
    if (!result || !compare || !compare.clip.events.length) return;
    const quiet = result.right && !(q.kind === "pick");
    if (quiet) return;
    const t = setTimeout(() => void play(compare), result.right ? 350 : 1100);
    return () => clearTimeout(t);
  }, [result, compare, play, q]);
  useEffect(() => {
    if (result) drawer.current?.focus({ preventScroll: true });
  }, [result]);

  const label = result && player.playing ? compare?.parts?.[player.part]?.label : undefined;
  return (
    <>
      <h1 className="ask">{q.prompt}{step.first && !result && <span>{step.first}</span>}{step.again && !result && <span>You missed one like this. Have another go.</span>}</h1>
      <QuestionView q={q} player={player} result={result} height={result ? Math.min(height, Math.max(170, height * 0.68)) : height} onAnswer={answer} />
      {result && (
        <div className="drawer" ref={drawer} tabIndex={-1} role="status">
          <p className="verdict">{(result.right ? YES : NO)[word % (result.right ? YES.length : NO.length)]}{label && <em>{label}</em>}</p>
          <p className="why">{result.say}</p>
          <div className="row">
            {!!compare?.clip.events.length && q.kind !== "beat" && (
              <button className="btn line" disabled={player.playing} onClick={() => void play(compare)}><Glyph name="play" />{player.playing ? "Listen" : compare.parts ? "Hear both" : "Hear it"}</button>
            )}
            <button className="btn" onClick={() => { player.stop(); onNext(); }}>Next</button>
          </div>
        </div>
      )}
    </>
  );
}

/** A run of steps, one thing on the screen at a time. */
export default function Player({ steps, sky, onDone, onQuit }: { steps: Step[]; sky: number; onDone: (tally: Tally[]) => void; onQuit: () => void }) {
  const [queue, setQueue] = useState<Queued[]>(steps);
  const [i, setI] = useState(0);
  const tally = useRef<Tally[]>([]);
  const seen = useRef(new Set<string>());
  const [height, setHeight] = useState(250);
  const [leaving, setLeaving] = useState(false);
  const step = queue[i]!;

  useEffect(() => {
    const fit = () => setHeight(Math.max(150, Math.min(440, window.innerHeight * 0.47)));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  const next = () => {
    if (i + 1 >= queue.length) return onDone(tally.current);
    setI(i + 1);
  };
  const onAnswer = (right: boolean) => {
    const s = step as Queued & { do: "ask" };
    // Only first tries count. A second go at the end is for learning, not for the score.
    if (!s.again) {
      tally.current.push({ skill: s.skill, right });
      changeLearner((l) => answered(l, s.skill, right, localDay()));
    }
    if (!right && queue.filter((x) => x.again).length < MOST_REPEATS) setQueue([...queue, { do: "ask", skill: s.skill, level: Math.max(1, (s.level ?? 2) - (s.again ? 1 : 0)), again: true }]);
  };

  return (
    <main className="play inked" style={skyStyle(sky)}>
      <header className="playbar">
        <button className="icon-btn" aria-label="Leave" onClick={() => (i > 0 ? setLeaving(true) : onQuit())}><Glyph name="close" /></button>
        <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={queue.length} aria-valuenow={i}>
          <span style={{ width: `${((i + 0.15) / queue.length) * 100}%` }} />
        </div>
      </header>
      <div className="playbody" key={i}>
        {step.do === "meet" && <MeetStep step={step} height={height} onNext={next} />}
        {step.do === "tell" && <TellStep step={step} height={height} onNext={next} />}
        {step.do === "ask" && <AskStep step={step} height={height} avoid={seen.current} onAnswer={onAnswer} onNext={next} />}
      </div>
      {leaving && (
        <div className="drawer over" role="alertdialog" aria-label="Leave the lesson?">
          <p className="verdict">Leave now?</p>
          <p className="why">What you&rsquo;ve answered is saved, but this lesson starts over next time.</p>
          <div className="row">
            <button className="btn line" onClick={onQuit}>Leave</button>
            <button className="btn" onClick={() => setLeaving(false)}>Stay</button>
          </div>
        </div>
      )}
    </main>
  );
}
