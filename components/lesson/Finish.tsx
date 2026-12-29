"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Cast from "./Cast";
import { type Tally, skyStyle } from "./Player";
import { useScore } from "./useScore";
import { COURSE, type Lesson, nextLesson, unitOf } from "@/lib/course";
import { localDay } from "@/lib/days";
import { labById } from "@/lib/labs";
import { useLearner } from "@/lib/learner";
import { daysLeft } from "@/lib/mastery";
import { Build } from "@/lib/score";
import { SKILLS } from "@/lib/skills";

const CHEER = new Build().line([0, 2, 4], 0.16).note(7, 0.4).chord(0, 1.1).done();

/** What just changed about you, in plain words and real numbers. */
export default function Finish({ lesson, tally, onNext, onClose }: { lesson: Lesson; tally: Tally[]; onNext: (l: Lesson) => void; onClose: () => void }) {
  const router = useRouter();
  const learner = useLearner();
  const { play, singing } = useScore();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    void play(CHEER);
    const t = setTimeout(() => setReady(true), 50);
    return () => clearTimeout(t);
  }, [play]);

  const mine = tally.filter((t) => t.skill === lesson.skill);
  const right = tally.filter((t) => t.right).length;
  const good = tally.length > 0 && right / tally.length >= 0.6;
  const unit = unitOf(lesson.id);
  const unitDone = unit.lessons.every((l) => learner.lessons[l.id]);
  const next = nextLesson(learner.lessons);
  const known = learner.known[lesson.skill];
  const wait = known ? daysLeft(known, localDay()) : 1;

  return (
    <main className="play inked" style={skyStyle(COURSE.indexOf(unit))}>
      <div className="playbody finish">
        <h1 className="title">{good ? `You can ${SKILLS[lesson.skill].can}.` : `You're starting to ${SKILLS[lesson.skill].can}.`}</h1>
        <div className="stage"><Cast notes={[0, 1, 2, 3, 4, 5, 6, 7]} height={190} singing={singing} mood={() => "happy"} burst={ready ? 7 : null} /></div>
        <div className="drawer still">
          <div className="tries" role="img" aria-label={`${right} of ${tally.length} right first time`}>
            {tally.map((t, i) => <i key={i} className={t.right ? "yes" : ""} style={{ animationDelay: `${300 + i * 70}ms` }} />)}
          </div>
          <p className="why">
            {right} of {tally.length} right first time{mine.length && !mine[0]!.right && good ? ", and you missed the very first one" : ""}.{" "}
            {wait <= 1 ? "It'll come back in Practice tomorrow." : `It'll come back in Practice in ${wait} days, right before you'd lose it.`}
          </p>
          {unitDone && !next.finished && next.unit !== COURSE.indexOf(unit) && (
            <p className="why" style={{ marginTop: 10 }}>
              That&rsquo;s all of {unit.name}. Use it on a tune of your own in{" "}
              <button className="inline" onClick={() => router.push("/tunes")}>{unit.labs.map((id) => labById(id)!.name).join(", ")}</button>.
            </p>
          )}
          {next.finished ? (
            <button className="btn wide" onClick={() => router.push("/tunes")}>That&rsquo;s the whole course. Go write something.</button>
          ) : (
            <button className="btn wide" onClick={() => onNext(next.lesson)}>Next: {next.lesson.name}</button>
          )}
          <button className="btn line wide" onClick={onClose}>Done for now</button>
        </div>
      </div>
    </main>
  );
}
