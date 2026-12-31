"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Glyph from "@/components/Glyph";
import Finish, { CheckDone, RecitalDone } from "@/components/lesson/Finish";
import Note from "@/components/lesson/Note";
import Player, { type Tally, skyStyle } from "@/components/lesson/Player";
import Sun from "@/components/lesson/Sun";
import { useScore } from "@/components/lesson/useScore";
import SongStrip from "@/components/SongStrip";
import { stopAllAudio } from "@/lib/audio";
import { CHECK_PASS, COURSE, LESSONS, type Lesson, RECITAL_PASS, type Step, checkFor, nextLesson, recital, skillsOf, unitOf } from "@/lib/course";
import { localDay } from "@/lib/days";
import { TRIES, fiveFor, isDone, numberFor } from "@/lib/five";
import { restoreKept } from "@/lib/keep";
import { useFive, useSong } from "@/lib/kept";
import { changeLearner, readLearner, useLearner } from "@/lib/learner";
import { heldAWeek, isSleepy, lookedAfter, readyForRecital, sleepy } from "@/lib/mastery";
import type { SkillId } from "@/lib/skills";
import { renderSong } from "@/lib/song";
import { readBook } from "@/lib/tunes";

const CLIMB = [104, 138, 172, 206];
const SKILL_COUNT = COURSE.flatMap(skillsOf).length;

type Run = { kind: "lesson"; lesson: Lesson; steps: Step[] } | { kind: "check"; unit: number; steps: Step[] } | { kind: "recital"; steps: Step[] };

export default function LearnPage() {
  const router = useRouter();
  const learner = useLearner();
  const song = useSong();
  const five = useFive();
  const band = useScore();
  const [ready, setReady] = useState(false);
  const [run, setRun] = useState<Run | null>(null);
  const [tally, setTally] = useState<Tally[] | null>(null);
  const [round, setRound] = useState(0);
  const [early, setEarly] = useState<Lesson | null>(null);
  const spot = useRef<HTMLElement>(null);
  const showing = ready && !run;

  // Open on the unit you're in, not back at the top.
  useEffect(() => {
    if (showing) window.scrollTo(0, spot.current?.offsetTop ?? 0);
  }, [showing]);
  useEffect(() => {
    void restoreKept().then(() => {
      // The very first time, there's no menu. You land in lesson one.
      if (!Object.keys(readLearner().known).length && !readBook().tunes.length) setRun({ kind: "lesson", lesson: LESSONS[0]!, steps: LESSONS[0]!.steps });
      setReady(true);
    });
  }, []);
  if (!ready) return <main className="sheet" />;

  const begin = (r: Run) => {
    band.stop();
    stopAllAudio();
    setTally(null);
    setEarly(null);
    setRound((n) => n + 1);
    setRun(r);
  };
  const start = (lesson: Lesson) => begin({ kind: "lesson", lesson, steps: lesson.steps });
  const check = (unit: number) => begin({ kind: "check", unit, steps: checkFor(unit) });
  const perform = () => begin({ kind: "recital", steps: recital() });
  const close = () => {
    stopAllAudio();
    setRun(null);
    setTally(null);
  };
  const today = localDay();

  if (run && !tally) {
    return (
      <Player
        key={round} steps={run.steps} exam={run.kind !== "lesson"} onQuit={close}
        sky={run.kind === "lesson" ? COURSE.indexOf(unitOf(run.lesson.id)) : run.kind === "check" ? run.unit : 9}
        onDone={(t) => {
          const right = t.filter((x) => x.right).length;
          changeLearner((l) => {
            const seen = [...new Set(t.map((x) => x.skill))] as SkillId[];
            const out = seen.reduce((acc, s) => {
              const own = t.filter((x) => x.skill === s);
              return lookedAfter(acc, s, own.filter((x) => x.right).length / own.length, today);
            }, l);
            if (run.kind === "lesson") return { ...out, lessons: { ...out.lessons, [run.lesson.id]: out.lessons[run.lesson.id] ?? today } };
            if (run.kind === "check") return right >= CHECK_PASS ? { ...out, checks: { ...out.checks, [run.unit]: out.checks[run.unit] ?? today } } : out;
            return right >= RECITAL_PASS ? { ...out, recital: out.recital ?? today } : out;
          });
          setTally(t);
        }}
      />
    );
  }
  if (run && tally) {
    if (run.kind === "lesson") return <Finish key={round} lesson={run.lesson} tally={tally} onNext={start} onCheck={check} onClose={close} />;
    if (run.kind === "check") return <CheckDone key={round} unit={run.unit} tally={tally} onAgain={() => check(run.unit)} onNext={start} onClose={close} />;
    return <RecitalDone key={round} tally={tally} onAgain={perform} onClose={close} />;
  }

  const next = nextLesson(learner.lessons);
  const due = sleepy(learner, today);
  const checks = Object.keys(learner.checks).length;
  const held = heldAWeek(learner);
  const done = Object.keys(learner.lessons).length;
  const guesses = five.days[today] ?? [];
  const fiveDone = isDone(guesses, fiveFor(today));
  const open = readyForRecital(learner, COURSE.length, SKILL_COUNT);
  let n = -1;

  return (
    <main className="path">
      {COURSE.map((unit, u) => {
        const all = unit.lessons.every((l) => learner.lessons[l.id]);
        const passed = !!learner.checks[u];
        const now = u === next.unit;
        return (
          <section key={unit.name} ref={now ? spot : undefined} className={`unit inked${now ? " now" : ""}`} style={skyStyle(u)} aria-labelledby={`unit-${u}`}>
            <div className="wrap">
              {now && song.bars.length > 0 && (
                <div className="mysong">
                  <SongStrip bars={song.bars} on={band.singing ? band.singing.k : null} />
                  <button onClick={() => (band.playing ? band.stop() : void band.play(renderSong(song.bars, checks + 1)))}>
                    <Glyph name={band.playing ? "stop" : "play"} />
                    <span><strong>Your song</strong>{song.bars.length} of {LESSONS.length} bars</span>
                  </button>
                </div>
              )}
              {now && done > 0 && (
                <div className="today">
                  <button onClick={() => { band.stop(); router.push("/five"); }}>
                    <strong>Today&rsquo;s five</strong>{fiveDone ? `No. ${numberFor(today)}, done` : guesses.length ? `${TRIES - guesses.length} ${TRIES - guesses.length === 1 ? "try" : "tries"} left` : "One tune, five tries"}
                  </button>
                  <button onClick={() => { band.stop(); router.push("/practice"); }}>
                    <strong>{due.length ? `${due.length} asleep` : "All awake"}</strong>{due.length > 1 ? "Wake them up" : due.length ? "Wake it up" : "Practice anyway"}
                  </button>
                </div>
              )}
              <header>
                <div>
                  <h1 className="title" id={`unit-${u}`}>{unit.name}</h1>
                  <p className="say">{unit.goal}</p>
                </div>
                <Sun at={(u % 5) / 4} night={u % 5 === 4} />
              </header>
              <ol className="climb">
                {unit.lessons.map((l, i) => {
                  n++;
                  const did = !!learner.lessons[l.id];
                  const here = l.id === next.lesson.id && !next.finished;
                  const k = learner.known[l.skill];
                  const asleep = did && !!k && isSleepy(k, today);
                  return (
                    <li key={l.id}>
                      <button
                        className={`rung${did ? " did" : ""}${here ? " here" : ""}`}
                        aria-label={`Lesson ${n + 1}, ${l.name}${did ? (asleep ? ", asleep" : ", done") : here ? ", next" : ""}`}
                        onClick={() => (did || here ? start(l) : setEarly(early?.id === l.id ? null : l))}
                      >
                        {here && <span className="go">Start</span>}
                        <Note d={i === 3 ? 7 : i * 2} height={CLIMB[i]!} mood={did ? (asleep ? "asleep" : "happy") : here ? "still" : "asleep"} delay={i * 420} />
                        <span className="what">{l.name}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
              {early && unit.lessons.includes(early) && (
                <div className="early" role="status">
                  <p>This one comes later. You&rsquo;re up to {next.lesson.name}.</p>
                  <div className="row">
                    <button className="btn line" onClick={() => start(early)}>Open it anyway</button>
                    <button className="btn" onClick={() => start(next.lesson)}>Go in order</button>
                  </div>
                </div>
              )}
              {passed ? <p className="passed">Check passed</p> : all && <button className="btn wide" onClick={() => check(u)}>The {unit.name} check: 10 questions, no help</button>}
            </div>
          </section>
        );
      })}
      <section className="unit inked recital" style={skyStyle(4)} aria-labelledby="recital">
        <div className="wrap">
          <header>
            <div>
              <h1 className="title" id="recital">The recital</h1>
              <p className="say">
                {learner.recital ? "Passed. You can hear it, read it, write it and explain it." : "Twenty questions from everything, at full difficulty. It opens when every check is passed and every skill has held for a week. Then the notes perform your song."}
              </p>
            </div>
          </header>
          <Meter name="Checks passed" at={checks} of={COURSE.length} />
          <Meter name="Skills held for a week" at={held} of={SKILL_COUNT} />
          <button className="btn wide" style={{ marginTop: 18 }} disabled={!open && !learner.recital} onClick={perform}>{learner.recital ? "Play it again" : open ? "Begin" : "Not open yet"}</button>
        </div>
      </section>
    </main>
  );
}

function Meter({ name, at, of }: { name: string; at: number; of: number }) {
  return (
    <div className="gauge">
      <span>{name}</span><span>{at} of {of}</span>
      <div><i style={{ width: `${(at / of) * 100}%` }} /></div>
    </div>
  );
}
