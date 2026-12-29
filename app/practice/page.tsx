"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Note from "@/components/lesson/Note";
import Player, { type Tally } from "@/components/lesson/Player";
import { stopAllAudio } from "@/lib/audio";
import { type Step, nextLesson } from "@/lib/course";
import { localDay } from "@/lib/days";
import { changeLearner, useLearner } from "@/lib/learner";
import { daysLeft, isSleepy, lookedAfter, practiceRound, sleepy } from "@/lib/mastery";
import { SKILLS, type SkillId } from "@/lib/skills";

const inDays = (n: number) => (n <= 1 ? "awake until tomorrow" : `awake for ${n} more days`);

export default function PracticePage() {
  const router = useRouter();
  const learner = useLearner();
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
          <h1 className="title" style={{ marginTop: 26 }}>Nothing to practise yet</h1>
          <p className="say" style={{ margin: "12px 0 18px" }}>Finish a lesson and what you learned will turn up here right before you&rsquo;d forget it.</p>
          <button className="btn" onClick={() => router.push("/")}>Go to the first lesson</button>
        </div>
      </main>
    );
  }

  const begin = () => setSteps(practiceRound(learner, today).map((skill) => ({ do: "ask", skill })));
  const right = tally?.filter((t) => t.right).length ?? 0;
  return (
    <main className="sheet" style={{ paddingBottom: "calc(var(--nav) + env(safe-area-inset-bottom) + 28px)" }}>
      <div className="sky">
        <h1 className="title" style={{ marginTop: 26 }}>
          {tally ? `${right} of ${tally.length}` : due.length ? `${due.length} fell asleep` : "All awake"}
        </h1>
        <p className="say" style={{ margin: "12px 0 18px" }}>
          {tally
            ? due.length ? "Some are still drowsy. Another round will do it." : "Everyone's up. The ones you got right will stay awake longer this time."
            : due.length ? "Skills nod off when you leave them alone. Waking one up just as it drops off is what makes it stick." : "Nothing's due today. A mixed round still helps, and it starts with your shakiest."}
        </p>
        <button className="btn wide" onClick={begin}>{due.length > 1 ? "Wake them up" : due.length ? "Wake it up" : "Mixed round"}</button>
      </div>
      <ul className="beds">
        {order.map((s, i) => {
          const k = learner.known[s]!;
          const asleep = isSleepy(k, today);
          return (
            <li key={s}>
              <Note d={i % 7} height={54 + k.box * 6} mood={asleep ? "asleep" : "still"} delay={i * 310} />
              <span><strong>{SKILLS[s].name}</strong>{asleep ? "asleep" : inDays(daysLeft(k, today))}</span>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
