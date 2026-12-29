"use client";

import { useState } from "react";
import Cast from "./Cast";
import { skyStyle } from "./Player";
import { type Singing, useScore } from "./useScore";
import Glyph from "@/components/Glyph";
import SongStrip from "@/components/SongStrip";
import { playPianoNote } from "@/lib/audio";
import { COURSE, type Lesson, unitOf } from "@/lib/course";
import { addBar, useSong } from "@/lib/kept";
import { useLearner } from "@/lib/learner";
import { buzz } from "@/lib/native";
import { hz } from "@/lib/score";
import { BAR_RHYTHMS, type Bar, renderSong } from "@/lib/song";

/** Four notes after every lesson. By the end it's a whole song. */
export default function AddBar({ lesson, onDone }: { lesson: Lesson; onDone: () => void }) {
  const song = useSong();
  const band = Object.keys(useLearner().checks).length + 1;
  const [notes, setNotes] = useState<number[]>([]);
  const [r, setR] = useState(0);
  const [poked, setPoked] = useState<Singing | null>(null);
  const player = useScore();
  const before = song.bars.filter((b) => b.lesson !== lesson.id);
  const mine: Bar = { lesson: lesson.id, notes, r };
  const full = notes.length === 4;
  // Hear the new bar with the three before it, so it has something to follow.
  const lately = before.slice(-3);
  const hear = (bar = mine) => void player.play(renderSong([...lately, bar], band));

  return (
    <main className="play inked" style={skyStyle(COURSE.indexOf(unitOf(lesson.id)))}>
      <div className="playbody">
        <h1 className="ask" style={{ paddingTop: 22 }}>
          {before.length ? `Bar ${before.length + 1} of your song.` : "Now start a song."}
          <span className="nudge">{before.length ? "Any four notes. You know what each one does now." : "Tap any four notes. You'll add a bar after every lesson, and by the end it's a whole song."}</span>
        </h1>
        <div className="stage">
          <SongStrip bars={notes.length ? [...lately, mine] : lately} ghost={!notes.length} tall on={player.singing ? player.singing.k : null} />
          <Cast
            notes={[0, 1, 2, 3, 4, 5, 6, 7]} singing={player.singing ?? poked}
            onTap={(d) => {
              if (player.playing) player.stop();
              const next = full ? [d] : [...notes, d];
              setNotes(next);
              setPoked({ d: [d], k: Date.now() });
              setTimeout(() => setPoked(null), 260);
              void playPianoNote(hz(d), 0.6);
              if (next.length === 4) setTimeout(() => hear({ ...mine, notes: next }), 500);
            }}
          />
        </div>
        <div className="hands">
          <div className="row">
            <button className="btn line" disabled={!full} onClick={() => { const n = (r + 1) % BAR_RHYTHMS.length; setR(n); hear({ ...mine, r: n }); }}>Change the rhythm</button>
            <button className="btn line" style={{ flex: "none" }} aria-label="Hear it" disabled={!full || player.playing} onClick={() => hear()}><Glyph name="play" /></button>
          </div>
          <button className="btn wide" style={{ marginTop: 10 }} disabled={!full} onClick={() => { player.stop(); addBar(mine); buzz("right"); onDone(); }}>
            {full ? "Keep this bar" : `${4 - notes.length} ${notes.length === 3 ? "note" : "notes"} to go`}
          </button>
        </div>
      </div>
    </main>
  );
}
