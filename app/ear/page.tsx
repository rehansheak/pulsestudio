"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AppSettings from "@/components/AppSettings";
import EarTest from "@/components/EarTest";
import {
  type AssessmentQuestion, type SkillDomain, type SkillScores,
  DOMAIN_LABELS, getDefaultSkillScores, getISOWeekKey, getScoreDelta, mergeSkillScores,
} from "@/lib/assessment";
import { localDay } from "@/lib/days";
import { labById } from "@/lib/labs";
import { getPretestQuestions, getWeeklyCheckQuestions } from "@/lib/questions";
import { getSessionData, labsForYourEar, needsWeeklyCheck, savePretestResults, saveWeeklyCheckResults } from "@/lib/sessionProgress";
import { currentTune, useBook } from "@/lib/tunes";

const DOMAINS = Object.keys(DOMAIN_LABELS) as SkillDomain[];

export default function EarPage() {
  const router = useRouter();
  const tune = currentTune(useBook());
  const [data, setData] = useState<ReturnType<typeof getSessionData> | null>(null);
  const [questions, setQuestions] = useState<AssessmentQuestion[] | null>(null);
  const [last, setLast] = useState<{ right: number; of: number; delta: Partial<SkillScores> } | null>(null);
  useEffect(() => setData(getSessionData()), []);
  if (!data) return <main className="sheet" />;

  const begin = () => {
    setQuestions(data.pretestComplete ? getWeeklyCheckQuestions(data.skillScores) : getPretestQuestions());
    window.scrollTo(0, 0);
  };
  const finish = (tested: Partial<SkillScores>, right: number) => {
    const before = data.skillScores;
    let after: SkillScores;
    if (data.pretestComplete) {
      after = mergeSkillScores(before, tested, 0.5);
      saveWeeklyCheckResults(after, { weekKey: getISOWeekKey(), date: localDay(), scores: after, delta: getScoreDelta(before, after), totalCorrect: right, totalQuestions: questions!.length });
    } else {
      after = { ...getDefaultSkillScores(), ...tested };
      savePretestResults(after);
    }
    setLast({ right, of: questions!.length, delta: data.pretestComplete ? getScoreDelta(before, after) : {} });
    setQuestions(null);
    setData(getSessionData());
    window.scrollTo(0, 0);
  };

  if (questions) return <EarTest questions={questions} onComplete={finish} onQuit={() => setQuestions(null)} />;

  const tested = data.pretestComplete;
  const weakest = [...DOMAINS].sort((a, b) => data.skillScores[a] - data.skillScores[b])[0]!;
  const due = needsWeeklyCheck(data);

  return (
    <main className="sheet">
      <div className="sky">
        <h1 className="title" style={{ marginTop: 26 }}>{last ? `${last.right} of ${last.of} right` : tested ? "What your ear can do" : "Test your ear"}</h1>
        <p className="say" style={{ marginTop: 12 }}>
          {tested
            ? `${DOMAIN_LABELS[weakest]} has the most room to grow. A few questions can't measure much, so watch which way each one moves over a few weeks.`
            : "Twelve short questions that have nothing to do with your own tune. Take it now and again in a week, and you'll see if the labs are working."}
        </p>
      </div>
      {tested ? (
        <div role="img" aria-label={DOMAINS.map((d) => `${DOMAIN_LABELS[d]} ${data.skillScores[d]} out of 100`).join(", ")} style={{ display: "flex", alignItems: "end", gap: 3, height: 230, width: "100%" }}>
          {DOMAINS.map((d) => (
            <div key={d} style={{ flex: 1, height: `${22 + data.skillScores[d] * 0.76}%`, background: "var(--ink)", color: "var(--ground)", textAlign: "center", paddingTop: 8, transition: "height 400ms" }}>
              <div style={{ fontWeight: 720, fontSize: 21, lineHeight: 1 }}>{data.skillScores[d]}</div>
              <div style={{ fontSize: "clamp(12px, 3.3vw, 15px)", marginTop: 3 }}>{DOMAIN_LABELS[d]}</div>
              {!!last?.delta[d] && <div style={{ fontSize: 14, fontWeight: 700, color: "#fff" }}>{last.delta[d]! > 0 ? "+" : "−"}{Math.abs(last.delta[d]!)}</div>}
            </div>
          ))}
        </div>
      ) : (
        <div aria-hidden style={{ display: "flex", alignItems: "end", gap: 3, height: 90 }}>
          {[40, 62, 50, 78, 58, 70].map((h, i) => <div key={i} style={{ flex: 1, height: `${h}%`, background: "var(--ink)" }} />)}
        </div>
      )}
      <div className="land">
        <div className="in">
          {(!tested || due || !last) && (
            <button className="btn wide" onClick={begin}>{!tested ? "Start, about 4 minutes" : due ? "Take this week's test" : "Take it again"}</button>
          )}
          {tested && tune && (
            <div style={{ marginTop: 26 }}>
              <h2 className="head">Labs that would help</h2>
              <div className="choices" style={{ marginTop: 12 }}>
                {labsForYourEar(data).map((id) => (
                  <button key={id} className="choice" onClick={() => router.push(`/labs/${id}`)}>{labById(id)!.name}<small>{labById(id)!.ask}</small></button>
                ))}
              </div>
            </div>
          )}
          <AppSettings onCleared={() => { setLast(null); setData(getSessionData()); }} />
        </div>
      </div>
    </main>
  );
}
