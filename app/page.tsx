"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Finish from "@/components/lesson/Finish";
import Note from "@/components/lesson/Note";
import Player, { type Tally, skyStyle } from "@/components/lesson/Player";
import { stopAllAudio } from "@/lib/audio";
import { COURSE, LESSONS, type Lesson, nextLesson, unitOf } from "@/lib/course";
import { localDay } from "@/lib/days";
import { restoreKept } from "@/lib/keep";
import { changeLearner, readLearner, useLearner } from "@/lib/learner";
import { isSleepy, lookedAfter, sleepy } from "@/lib/mastery";
import type { SkillId } from "@/lib/skills";
import { readBook } from "@/lib/tunes";

const CLIMB = [92, 122, 152, 182];

export default function LearnPage() {
  const router = useRouter();
  const learner = useLearner();
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState<Lesson | null>(null);
  const [tally, setTally] = useState<Tally[] | null>(null);
  const [early, setEarly] = useState<Lesson | null>(null);
  const spot = useRef<HTMLElement>(null);
  const showing = ready && !open;

  // Open on the unit you're in, not back at the top.
  useEffect(() => {
    if (showing) window.scrollTo(0, spot.current?.offsetTop ?? 0);
  }, [showing]);

  useEffect(() => {
    void restoreKept().then(() => {
      // The very first time, there's no menu. You land in lesson one.
      if (!Object.keys(readLearner().known).length && !readBook().tunes.length) setOpen(LESSONS[0]!);
      setReady(true);
    });
  }, []);
  if (!ready) return <main className="sheet" />;

  const start = (l: Lesson) => {
    stopAllAudio();
    setTally(null);
    setEarly(null);
    setOpen(l);
  };
  const close = () => {
    stopAllAudio();
    setOpen(null);
    setTally(null);
  };
  if (open && !tally) {
    return (
      <Player
        key={open.id} steps={open.steps} sky={COURSE.indexOf(unitOf(open.id))} onQuit={close}
        onDone={(t) => {
          const today = localDay();
          changeLearner((l) => {
            const seen = [...new Set(t.map((x) => x.skill))] as SkillId[];
            const out = seen.reduce((acc, s) => {
              const own = t.filter((x) => x.skill === s);
              return lookedAfter(acc, s, own.filter((x) => x.right).length / own.length, today);
            }, l);
            return { ...out, lessons: { ...out.lessons, [open.id]: out.lessons[open.id] ?? today } };
          });
          setTally(t);
        }}
      />
    );
  }
  if (open && tally) return <Finish lesson={open} tally={tally} onNext={start} onClose={close} />;

  const today = localDay();
  const next = nextLesson(learner.lessons);
  const due = sleepy(learner, today);
  const done = Object.keys(learner.lessons).length;
  let n = -1;

  return (
    <main className="path">
      {COURSE.map((unit, u) => (
        <section key={unit.name} ref={u === next.unit ? spot : undefined} className={`unit inked${u === next.unit ? " now" : ""}${u === COURSE.length - 1 ? " last" : ""}`} style={skyStyle(u)} aria-labelledby={`unit-${u}`}>
          <div className="wrap">
            {u === next.unit && due.length > 0 && done > 0 && (
              <button className="wake" onClick={() => router.push("/practice")}>
                <Note d={2} height={62} mood="asleep" />
                <span><strong>{due.length === 1 ? "One skill fell asleep" : `${due.length} skills fell asleep`}</strong>Wake {due.length === 1 ? "it" : "them"} up in Practice</span>
              </button>
            )}
            <h1 className="title" id={`unit-${u}`}>{unit.name}</h1>
            <p className="say">{unit.goal}</p>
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
                      {did || here ? <Note d={i === 3 ? 7 : i * 2} height={CLIMB[i]!} mood={asleep ? "asleep" : did ? "happy" : "still"} delay={i * 420} /> : <span className="shut" style={{ height: CLIMB[i]! }} />}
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
          </div>
        </section>
      ))}
    </main>
  );
}
