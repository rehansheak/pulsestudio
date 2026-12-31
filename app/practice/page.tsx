"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Note from "@/components/lesson/Note";
import Player, { type Tally } from "@/components/lesson/Player";
import { stopAllAudio } from "@/lib/audio";
import { type Step, nextLesson } from "@/lib/course";
import { localDay } from "@/lib/days";
import { changeLearner, useLearner } from "@/lib/learner";
import { fiveFor, isDone } from "@/lib/five";
import { useFive } from "@/lib/kept";
import { daysLeft, holdOf, isSleepy, lookedAfter, practiceRound, sleepy } from "@/lib/mastery";
import { SKILLS, type SkillId } from "@/lib/skills";

export default function PracticePage() {
  const router = useRouter();
  const learner = useLearner();
  const five = useFive();
  const [ready, setReady] = useState(false);
  const [steps, setSteps] = useState<Step[] | null>(null);
  const [tally, setTally] = useState<Tally[] | null>(null);
  useEffect(() => setReady(true), []);
  if (!ready) return <main className="sheet" />;

  const today = localDay();
  const due = sleepy(learner, today);
  const known = Object.keys(learner.known) as SkillId[];
  const order = [...due, ...known.filter((s) => !due.includes(s)).sort((a, b) => daysLeft(learner.known[a]!, today) - daysLeft(learner.known[b]!, today))];

  if (steps) {
    return (
      <Player
        steps={steps} sky={nextLesson(learner.lessons).unit} onQuit={() => { stopAllAudio(); setSteps(null); }}
        onDone={(t) => {
          stopAllAudio();
          changeLearner((l) => ([...new Set(t.map((x) => x.skill))] as SkillId[]).reduce((acc, s) => {
            const own = t.filter((x) => x.skill === s);
            return lookedAfter(acc, s, own.filter((x) => x.right).length / own.length, today);
          }, l));
          setTally(t);
          setSteps(null);
          window.scrollTo(0, 0);
        }}
      />
    );
  }
  if (!known.length) {
    return (
      <main className="sheet">
        <div className="sky">
          <h1 className="title" style={{ marginTop: 26 }}>Nothing to practice yet</h1>
          <p className="say" style={{ margin: "12px 0 18px" }}>Finish a lesson and what you learned will turn up here right before you&rsquo;d forget it.</p>
          <button className="btn" onClick={() => router.push("/")}>Go to the first lesson</button>
        </div>
      </main>
    );
  }

  const begin = () => setSteps(practiceRound(learner, today).map((skill) => ({ do: "ask", skill })));
  const right = tally?.filter((t) => t.right).length ?? 0;
  const guesses = five.days[today] ?? [];
  const line = fiveFor(today);
  return (
    <main className="sheet" style={{ paddingBottom: "calc(var(--nav) + env(safe-area-inset-bottom) + 24px)" }}>
      <div className="sky">
        <h1 className="title" style={{ marginTop: 20 }}>
          {tally ? `${right} of ${tally.length}` : due.length ? `${due.length} fell asleep` : "All awake"}
        </h1>
        <p className="say" style={{ margin: "10px 0 16px" }}>
          {tally
            ? due.length ? "Some are still drowsy. Another round will do it." : "Everyone's up. The ones you got right will stay awake longer this time."
            : due.length ? "Skills nod off when you leave them alone. Waking one up just as it drops off is what makes it stick." : "Nothing's due today. A mixed round still helps, and it starts with your shakiest."}
        </p>
        <button className="btn wide" onClick={begin}>{due.length > 1 ? "Wake them up" : due.length ? "Wake it up" : "Mixed round"}</button>
      </div>
      <button className="fivecard" onClick={() => router.push("/five")}>
        <span><strong>Today&rsquo;s five</strong>{isDone(guesses, line) ? "Done. A new tune tomorrow." : "One short tune, five tries, all by ear. Everyone gets the same one."}</span>
        <span className="row">{line.map((d, i) => <Note key={i} d={isDone(guesses, line) ? d : i ? 4 : 0} height={isDone(guesses, line) ? 52 + d * 5 : 62} dark={!isDone(guesses, line) && i > 0} delay={i * 300} />)}</span>
      </button>
      <ul className="dorm">
        {order.map((s) => {
          const k = learner.known[s]!;
          const asleep = isSleepy(k, today);
          const hold = holdOf(k);
          const left = daysLeft(k, today);
          return (
            <li key={s}>
              <Note d={Object.keys(SKILLS).indexOf(s) % 7} height={62 + k.box * 11} mood={asleep ? "asleep" : "still"} delay={(s.length * 410) % 3000} />
              <strong>{SKILLS[s].name}</strong>
              <span>{asleep ? "asleep" : left <= 1 ? "1 day left" : `${left} days left`}</span>
              <span className="pips3" role="img" aria-label={hold}>{[0, 1, 2].map((i) => <i key={i} className={i <= ["learning", "steady", "yours"].indexOf(hold) ? "yes" : ""} />)}</span>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
