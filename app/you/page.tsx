"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AppSettings from "@/components/AppSettings";
import Glyph from "@/components/Glyph";
import { useScore } from "@/components/lesson/useScore";
import SongStrip from "@/components/SongStrip";
import { COURSE, LESSONS, skillsOf } from "@/lib/course";
import { daysPlayed } from "@/lib/five";
import { nameSong, useFive, useSong } from "@/lib/kept";
import { useLearner } from "@/lib/learner";
import { holdOf, yours } from "@/lib/mastery";
import { NOTE_INKS } from "@/lib/palette";
import { shareClip } from "@/lib/share";
import { BAND, renderSong } from "@/lib/song";
import { SKILLS, type SkillId } from "@/lib/skills";
import { useBook } from "@/lib/tunes";

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const TOTAL = Object.keys(SKILLS).length;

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
  const song = useSong();
  const five = useFive();
  const tunes = useBook().tunes.length;
  const player = useScore();
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState<SkillId | null>(null);
  useEffect(() => setReady(true), []);
  if (!ready) return <main className="sheet" />;

  const done = LESSONS.filter((l) => learner.lessons[l.id]).length;
  const known = (Object.keys(SKILLS) as SkillId[]).filter((s) => learner.known[s]);
  const mine = yours(learner).length;
  const checks = Object.keys(learner.checks).length;
  const band = BAND.slice(0, checks + 1);
  const k = open ? learner.known[open] : undefined;

  if (!known.length) {
    return (
      <main className="sheet">
        <div className="sky">
          <h1 className="title" style={{ marginTop: 26 }}>Nothing here yet</h1>
          <p className="say" style={{ margin: "12px 0 16px" }}>Do a lesson and this page will show how your ear has changed.</p>
          <button className="btn" onClick={() => router.push("/")}>Start lesson one</button>
        </div>
        <div className="land" style={{ marginTop: 24 }}><div className="in"><AppSettings onCleared={() => router.push("/")} /></div></div>
      </main>
    );
  }
  return (
    <main className="sheet">
      <div className="sky">
        <h1 className="title" style={{ marginTop: 20 }}>{mine ? `${mine} of ${TOTAL} are yours` : "What you can do"}</h1>
        <p className="say" style={{ marginTop: 10 }}>A skill is yours when it held for a week and you can do it at the hardest level. Tap any block.</p>
      </div>
      <div className="map">
        {COURSE.map((u, i) => (
          <div key={u.name} className="mapunit">
            <div className="towers">
              {skillsOf(u).map((s) => {
                const known = learner.known[s];
                const hold = known ? holdOf(known) : null;
                return (
                  <button
                    key={s} aria-label={`${SKILLS[s].name}, ${hold ?? "not started"}`} aria-pressed={open === s} disabled={!known}
                    className={hold ?? "none"} style={{ "--c": NOTE_INKS[Object.keys(SKILLS).indexOf(s) % 7] } as React.CSSProperties} onClick={() => setOpen(open === s ? null : s)}
                  >
                    {hold === "yours" && <span className="peek"><i /><i /></span>}
                  </button>
                );
              })}
            </div>
            <span className={learner.checks[i] ? "won" : ""}>{u.name}</span>
          </div>
        ))}
      </div>
      <div className="land">
        <div className="in">
          {open && k ? (
            <div className="looking">
              <h2 className="head">{SKILLS[open].can[0]!.toUpperCase() + SKILLS[open].can.slice(1)}</h2>
              <Tries label={k.last.length > k.first.length ? "At first" : "So far"} list={k.first} />
              {k.last.length > k.first.length && <Tries label="Lately" list={k.last} />}
              <p style={{ marginTop: 10 }}>{holdOf(k) === "yours" ? "This one's yours." : !k.held ? "It needs to hold for a week. Wake it up in Practice when it falls asleep." : k.level < 3 ? "It held. Now get four in a row at the hardest level." : "It held. Get your recent answers up and it's yours."}</p>
            </div>
          ) : (
            <p>{done} of {LESSONS.length} lessons, {checks} of {COURSE.length} checks{daysPlayed(five) ? `, ${daysPlayed(five)} ${daysPlayed(five) === 1 ? "day" : "days"} of Today's five` : ""}{learner.recital ? ", and the recital" : ""}.</p>
          )}

          {song.bars.length > 0 && (
            <section style={{ marginTop: 30 }}>
              <label className="songname">
                <span className="sr">Name your song</span>
                <input value={song.name} maxLength={28} placeholder="Name your song" onChange={(e) => nameSong(e.target.value)} />
              </label>
              <SongStrip bars={song.bars} on={player.singing ? player.singing.k : null} />
              <p style={{ marginTop: 10 }}>{song.bars.length} of {LESSONS.length} bars, played by {band.length > 1 ? `${band.slice(0, -1).join(", ")} and ${band[band.length - 1]}` : "the tune alone"}.{checks < COURSE.length ? " Every check you pass adds someone." : " That's everybody."}</p>
              <div className="row" style={{ marginTop: 12 }}>
                <button className="btn" onClick={() => (player.playing ? player.stop() : void player.play(renderSong(song.bars, checks + 1)))}><Glyph name={player.playing ? "stop" : "play"} />{player.playing ? "Stop" : "Play"}</button>
                <button className="btn line" onClick={() => void shareClip(song.name || "My song", renderSong(song.bars, checks + 1).clip)}>Share the sound</button>
              </div>
            </section>
          )}
          <p className="small-text" style={{ marginTop: 26 }}>
            All of this lives only on this phone: {known.length} {known.length === 1 ? "skill" : "skills"}{song.bars.length ? `, a song with ${song.bars.length} ${song.bars.length === 1 ? "bar" : "bars"}` : ""}{tunes ? ` and ${tunes} ${tunes === 1 ? "tune" : "tunes"}` : ""}. Short on space? Offload App in the iPhone's settings frees the room and keeps all of it. Deleting the app deletes it too.
          </p>
          <AppSettings onCleared={() => router.push("/")} />
        </div>
      </div>
    </main>
  );
}
