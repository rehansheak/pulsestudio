"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import EarRound from "./EarRound";
import Glyph from "@/components/Glyph";
import { hasEarRound } from "@/lib/ear";
import { type Lab, LABS, LAB_ORDER } from "@/lib/labs";
import { buzz } from "@/lib/native";
import type { Arrangement } from "@/lib/tune";
import { type Tune, keepVariation, keptCount } from "@/lib/tunes";

/** Every lab is the same three moves: change it, keep it, then hear it with your eyes off the screen. */
export default function Frame({
  lab, tune, picture, children, note, arrangement, canKeep = true, onLeave,
}: {
  lab: Lab;
  tune: Tune;
  picture: ReactNode;
  children: ReactNode;
  /** What your choice did, in words. */
  note: string;
  arrangement: Arrangement;
  canKeep?: boolean;
  onLeave: () => void;
}) {
  const router = useRouter();
  const [phase, setPhase] = useState<"make" | "test" | "done">("make");
  const [score, setScore] = useState<number | null>(null);
  const next = LABS.find((l) => l.id !== lab.id && !tune.kept[l.id]);

  const go = (path: string) => {
    onLeave();
    router.push(path);
  };
  const keep = () => {
    onLeave();
    keepVariation(tune.id, lab.id, arrangement);
    buzz("right");
    setPhase(hasEarRound(lab.id) ? "test" : "done");
    window.scrollTo(0, 0);
  };

  const top = (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", minHeight: 44 }}>
      <button className="icon-btn" onClick={() => (phase === "make" ? go("/labs") : setPhase("make"))} aria-label={phase === "make" ? "Back to labs" : `Back to ${lab.name}`}>
        <Glyph name="back" />
      </button>
      <span>{LAB_ORDER.indexOf(lab.id) + 1} of 12</span>
    </div>
  );

  if (phase === "test") {
    return <EarRound key={lab.id} lab={lab} tune={tune} top={top} onDone={(right) => { setScore(right); setPhase("done"); window.scrollTo(0, 0); }} />;
  }

  if (phase === "done") {
    const count = keptCount(tune);
    return (
      <main className="sheet">
        <div className="sky">
          {top}
          <h1 className="title">{score === null ? "That one's yours now." : score === 5 ? "All five." : `${score} of 5 by ear.`}</h1>
          <p className="say" style={{ marginTop: 12 }}>
            {score === null || score >= 4
              ? `It's in your book. A textbook would call this ${lab.term}.`
              : `It's in your book either way. Come back to it another day and your ear will catch up.`}
          </p>
        </div>
        {picture}
        <div className="land">
          <div className="in">
            <p className="say">{count === 12 ? "That was the last one. You've written a full set of variations, and it plays from start to end." : `${count} of 12 variations kept.`}</p>
            {next ? (
              <button className="btn wide" style={{ marginTop: 14, justifyContent: "space-between" }} onClick={() => go(`/labs/${next.id}`)}>
                <span>Next: {next.name}</span><span style={{ fontWeight: 460 }}>Lab {LAB_ORDER.indexOf(next.id) + 1}</span>
              </button>
            ) : (
              <button className="btn wide" style={{ marginTop: 14 }} onClick={() => go("/book")}>Hear the whole piece</button>
            )}
            <button className="btn wide line" style={{ marginTop: 10 }} onClick={() => go("/tunes")}>Done for now</button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="sheet">
      <div className="sky">
        {top}
        <h1 className="title">{lab.name}</h1>
        <p style={{ marginTop: 8 }}>{lab.ask}</p>
      </div>
      {picture}
      <div className="land">
        <div className="in" style={{ paddingTop: 12 }}>
          <p className="say" role="status" style={{ minHeight: 72 }}>{note}</p>
          <div style={{ marginTop: 14 }}>{children}</div>
          <button className="btn wide" style={{ marginTop: 14 }} disabled={!canKeep} onClick={keep}>
            {tune.kept[lab.id] ? "Keep this instead" : "Keep this version"}
          </button>
        </div>
      </div>
    </main>
  );
}
