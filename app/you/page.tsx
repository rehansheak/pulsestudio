"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AppSettings from "@/components/AppSettings";
import { LESSONS } from "@/lib/course";
import { useLearner } from "@/lib/learner";
import { SKILLS, type SkillId } from "@/lib/skills";

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

function Tries({ label, list }: { label: string; list: number[] }) {
  return (
    <span className="then">
      <span>{label}</span>
      <span className="tries" role="img" aria-label={`${sum(list)} of ${list.length}`}>{list.map((r, i) => <i key={i} className={r ? "yes" : ""} />)}</span>
    </span>
  );
}

export default function YouPage() {
  const router = useRouter();
  const learner = useLearner();
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  if (!ready) return <main className="sheet" />;

  const done = LESSONS.filter((l) => learner.lessons[l.id]).length;
  const can = (Object.keys(SKILLS) as SkillId[]).filter((s) => learner.known[s]);
  return (
    <main className="sheet">
      <div className="sky">
        <h1 className="title" style={{ marginTop: 26 }}>{can.length ? "What you can do" : "Nothing here yet"}</h1>
        <p className="say" style={{ marginTop: 12, marginBottom: 6 }}>
          {can.length ? `${done} of 20 lessons. Below are your real answers: the first ones you ever gave, and your latest.` : "Do a lesson and this page will show how your ear has changed."}
        </p>
        {!can.length && <button className="btn" style={{ marginTop: 14 }} onClick={() => router.push("/")}>Start lesson one</button>}
      </div>
      <div className="land">
        <div className="in">
          <ul className="cans">
            {can.map((s) => {
              const k = learner.known[s]!;
              const more = k.last.length > k.first.length;
              return (
                <li key={s}>
                  <strong>{SKILLS[s].can[0]!.toUpperCase() + SKILLS[s].can.slice(1)}</strong>
                  <Tries label={more ? "At first" : "So far"} list={k.first} />
                  {more && <Tries label="Lately" list={k.last} />}
                </li>
              );
            })}
          </ul>
          <AppSettings onCleared={() => router.push("/")} />
        </div>
      </div>
    </main>
  );
}
