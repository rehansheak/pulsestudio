"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import AddBar from "./AddBar";
import Cast from "./Cast";
import { type Tally, skyStyle } from "./Player";
import { useScore } from "./useScore";
import SongStrip from "@/components/SongStrip";
import { CHECK_PASS, COURSE, type Lesson, RECITAL_PASS, nextLesson, unitOf } from "@/lib/course";
import { localDay } from "@/lib/days";
import { useSong } from "@/lib/kept";
import { useLearner } from "@/lib/learner";
import { daysLeft } from "@/lib/mastery";
import { isNative, reminderTime, setReminder } from "@/lib/native";
import { Build } from "@/lib/score";
import { shareClip } from "@/lib/share";
import { BAND, renderSong } from "@/lib/song";
import { SKILLS } from "@/lib/skills";

const CHEER = new Build().line([0, 2, 4], 0.16).note(7, 0.4).chord(0, 1.1).done();
const SIGH = new Build().line([4, 2], 0.25).note(1, 0.8).done();

function Sheet({ sky, title, happy, tally, children }: { sky: number; title: string; happy: boolean; tally: Tally[]; children: ReactNode }) {
  const { play, singing } = useScore();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    void play(happy ? CHEER : SIGH);
    const t = setTimeout(() => setReady(true), 50);
    return () => clearTimeout(t);
  }, [play, happy]);
  const right = tally.filter((t) => t.right).length;
  return (
    <main className="play inked" style={skyStyle(sky)}>
      <div className="playbody finish">
        <h1 className="title">{title}</h1>
        <div className="stage"><Cast notes={[0, 1, 2, 3, 4, 5, 6, 7]} singing={singing} mood={() => (happy ? "happy" : "still")} burst={ready && happy ? 7 : null} /></div>
        <div className="drawer still">
          <div className="tries" role="img" aria-label={`${right} of ${tally.length} right`}>
            {tally.map((t, i) => <i key={i} className={t.right ? "yes" : ""} />)}
          </div>
          {children}
        </div>
      </div>
    </main>
  );
}

/** On the first day only, ask when a nudge would help. The same time every day is what builds a habit. */
function Nudge() {
  const [state, setState] = useState<"ask" | "set" | "no">("ask");
  if (!isNative() || reminderTime()) return null;
  if (state !== "ask") return <p className="why">{state === "set" ? "Done. One nudge a day, and you can turn it off in You." : "No problem. You can turn it on later in You."}</p>;
  const pick = (time: string) => void setReminder(time).then((ok) => setState(ok ? "set" : "no"), () => setState("no"));
  return (
    <>
      <p className="why" style={{ marginTop: 12 }}>Want a nudge tomorrow? Pick something you already do.</p>
      <div className="row" style={{ marginTop: 10 }}>
        {[["Breakfast", "07:40"], ["After school", "16:10"], ["Before bed", "20:40"]].map(([name, time]) => <button key={name} className="btn line slim" onClick={() => pick(time!)}>{name}</button>)}
      </div>
    </>
  );
}

/** What just changed about you, in plain words and real numbers. */
export default function Finish({ lesson, tally, onNext, onCheck, onClose }: { lesson: Lesson; tally: Tally[]; onNext: (l: Lesson) => void; onCheck: (unit: number) => void; onClose: () => void }) {
  const learner = useLearner();
  const song = useSong();
  const [writing, setWriting] = useState(false);
  const right = tally.filter((t) => t.right).length;
  const good = tally.length > 0 && right / tally.length >= 0.6;
  const unit = unitOf(lesson.id);
  const u = COURSE.indexOf(unit);
  const ready = unit.lessons.every((l) => learner.lessons[l.id]) && !learner.checks[u];
  const next = nextLesson(learner.lessons);
  const known = learner.known[lesson.skill];
  const wait = known ? daysLeft(known, localDay()) : 1;
  const wrote = song.bars.some((b) => b.lesson === lesson.id);
  const first = Object.keys(learner.lessons).length === 1;
  if (writing) return <AddBar lesson={lesson} onDone={() => setWriting(false)} />;

  const can = SKILLS[lesson.skill].can;
  const title = lesson.id === "mix" ? "Halfway there." : lesson.id === "last" ? "That's every lesson." : good ? `You can ${can}.` : `You're starting to ${can}.`;
  return (
    <Sheet sky={u} title={title} happy={good} tally={tally}>
      <p className="why">
        {right} of {tally.length} right first time. {wait <= 1 ? "It'll come back in Practice tomorrow." : `It'll come back in Practice in ${wait} days, right before you'd lose it.`}
      </p>
      {wrote && first && <Nudge />}
      {!wrote ? (
        <button className="btn wide" onClick={() => setWriting(true)}>{song.bars.length ? "Add a bar to your song" : "Start your song"}</button>
      ) : ready ? (
        <button className="btn wide" onClick={() => onCheck(u)}>Take the {unit.name} check</button>
      ) : !next.finished ? (
        <button className="btn wide" onClick={() => onNext(next.lesson)}>Next: {next.lesson.name}</button>
      ) : null}
      <button className="btn line wide" onClick={onClose}>Done for now</button>
    </Sheet>
  );
}

/** Eight of ten with no help, and somebody new joins your song. */
export function CheckDone({ unit: u, tally, onAgain, onClose, onNext }: { unit: number; tally: Tally[]; onAgain: () => void; onClose: () => void; onNext: (l: Lesson) => void }) {
  const learner = useLearner();
  const song = useSong();
  const player = useScore();
  const right = tally.filter((t) => t.right).length;
  const passed = right >= CHECK_PASS;
  const missed = [...new Set(tally.filter((t) => !t.right).map((t) => SKILLS[t.skill].name))];
  const next = nextLesson(learner.lessons);
  const joined = BAND[Object.keys(learner.checks).length];
  return (
    <Sheet sky={u} title={passed ? `${COURSE[u]!.name}: passed.` : `${right} of 10. You need ${CHECK_PASS}.`} happy={passed} tally={tally}>
      {passed ? (
        <>
          <p className="why">{right} of 10 with no help.{song.bars.length > 0 && joined ? ` Your song just got ${joined}. Listen.` : ""}</p>
          {song.bars.length > 0 && joined && (
            <button className="btn line wide" disabled={player.playing} onClick={() => void player.play(renderSong(song.bars.slice(-8), Object.keys(learner.checks).length + 1))}>{player.playing ? "Playing" : "Hear your song now"}</button>
          )}
          {!next.finished && <button className="btn wide" onClick={() => { player.stop(); onNext(next.lesson); }}>Next: {next.lesson.name}</button>}
        </>
      ) : (
        <>
          <p className="why">Look at {missed.join(", ")} again. The next check asks new questions, and there&rsquo;s no limit on tries.</p>
          <button className="btn wide" onClick={onAgain}>Try again</button>
        </>
      )}
      <button className="btn line wide" onClick={onClose}>Done for now</button>
    </Sheet>
  );
}

/** The end of the course. The cast performs the song you wrote. */
export function RecitalDone({ tally, onAgain, onClose }: { tally: Tally[]; onAgain: () => void; onClose: () => void }) {
  const router = useRouter();
  const song = useSong();
  const player = useScore();
  const right = tally.filter((t) => t.right).length;
  const passed = right >= RECITAL_PASS;
  if (!passed) {
    return (
      <Sheet sky={9} title={`${right} of 20. You need ${RECITAL_PASS}.`} happy={false} tally={tally}>
        <p className="why">So close to the end. Wake up {[...new Set(tally.filter((t) => !t.right).map((t) => SKILLS[t.skill].name))].slice(0, 4).join(", ")} in Practice, then come back.</p>
        <button className="btn wide" onClick={onAgain}>Try again</button>
        <button className="btn line wide" onClick={onClose}>Done for now</button>
      </Sheet>
    );
  }
  const score = renderSong(song.bars, 10);
  return (
    <main className="play inked" style={skyStyle(9)}>
      <div className="playbody finish">
        <h1 className="title">You did it. Now they&rsquo;ll play yours.</h1>
        <div className="stage">
          <SongStrip bars={song.bars} tall on={player.singing ? player.singing.k : null} />
          <Cast notes={[0, 1, 2, 3, 4, 5, 6, 7]} singing={player.singing} mood={() => (player.playing ? "still" : "happy")} burst={player.playing ? null : 7} />
        </div>
        <div className="drawer still">
          <p className="why">{right} of 20 at the hardest level, and every skill held for at least a week. {song.bars.length} bars, all written by you.</p>
          <div className="row">
            <button className="btn" disabled={!song.bars.length || player.playing} onClick={() => void player.play(score)}>{player.playing ? "Playing" : "Play my song"}</button>
            <button className="btn line" disabled={!song.bars.length} onClick={() => void shareClip(song.name || "My song", score.clip)}>Share it</button>
          </div>
          <button className="btn line wide" onClick={() => { player.stop(); router.push("/tunes"); }}>Write something new</button>
        </div>
      </div>
    </main>
  );
}
