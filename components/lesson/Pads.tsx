"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Note from "./Note";
import { Rhythm } from "./Pictures";
import { getPlaybackGeneration, heardTime, playEvents, stopAllAudio } from "@/lib/audio";
import { judgeBeat, judgeEcho } from "@/lib/skills";
import type { Clip } from "@/lib/sound";
import { tapProps } from "@/lib/tapProps";
import { matchTaps } from "@/lib/timing";

type Done = (right: boolean, say: string) => void;

/** Runs a clip and calls back every frame with the time, so taps and pictures share the audio clock. */
function useClock() {
  const start = useRef<number | null>(null);
  const [t, setT] = useState<number | null>(null);
  const frame = useRef(0);
  const run = useCallback(async (clip: Clip, end: () => void) => {
    stopAllAudio();
    cancelAnimationFrame(frame.current);
    start.current = await playEvents(clip.events, 0.25);
    if (start.current === null) return;
    const generation = getPlaybackGeneration();
    const tick = () => {
      if (generation !== getPlaybackGeneration()) {
        start.current = null;
        return setT(null);
      }
      const now = heardTime() - start.current!;
      if (now > clip.length) {
        start.current = null;
        setT(null);
        return end();
      }
      setT(now);
      frame.current = requestAnimationFrame(tick);
    };
    tick();
  }, []);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  const now = () => (start.current === null ? null : heardTime() - start.current);
  return { t, run, now };
}

/** Early to the left, late to the right, right under the finger that just tapped. */
function Meter({ marks }: { marks: number[] }) {
  const typical = marks.length > 2 ? [...marks].sort((a, b) => a - b)[Math.floor(marks.length / 2)]! : 0;
  return (
    <div className="meter" aria-hidden>
      <span>early</span>
      <div>
        <em />
        {marks.slice(-8).map((m, i, all) => (
          <i key={marks.length - all.length + i} style={{ left: `${50 + Math.max(-48, Math.min(48, (m - typical) / 3.4))}%`, opacity: (i + 1) / all.length }} className={i === all.length - 1 ? "last" : ""} />
        ))}
      </div>
      <span>late</span>
    </div>
  );
}

export function BeatPad({ bpm, answered, onDone }: { bpm: number; answered: boolean; onDone: Done }) {
  const beat = 60 / bpm;
  const withDrums = 8;
  const alone = 8;
  const total = withDrums + alone;
  const clock = useClock();
  const taps = useRef<number[]>([]);
  const [marks, setMarks] = useState<number[]>([]);
  const [hits, setHits] = useState(0);
  const running = clock.t !== null;
  const at = running ? Math.floor(clock.t! / beat + 0.08) : -1;

  const go = () => {
    taps.current = [];
    setMarks([]);
    const events: Clip["events"] = [];
    for (let i = 0; i < withDrums; i++) {
      events.push({ at: i * beat, sound: { kind: i % 4 === 0 ? "kick" : i % 4 === 2 ? "snare" : "hat" } });
      events.push({ at: (i + 0.5) * beat, sound: { kind: "hat", gain: 0.25 } });
    }
    void clock.run({ events, length: total * beat + 0.1 }, () => {
      // The first two beats are for finding it.
      const beats = Array.from({ length: total - 2 }, (_, i) => (i + 2) * beat);
      const { right, say } = judgeBeat(matchTaps(beats, taps.current, beat * 0.45), bpm, alone);
      onDone(right, say);
    });
  };
  const tap = () => {
    const now = clock.now();
    if (now === null) return void (answered || go());
    taps.current.push(now);
    setHits((n) => n + 1);
    setMarks((m) => [...m, (now - Math.round(now / beat) * beat) * 1000]);
  };
  const quiet = at >= withDrums;
  return (
    <button className={`pad${quiet ? " quiet" : ""}`} aria-label={running ? "Tap the beat" : "Start"} {...tapProps(tap)}>
      <span className="padword">{!running ? (answered ? "" : "Tap to start") : quiet ? "Keep going" : at < 2 ? "Find the beat" : "Tap along"}</span>
      <span className="drummer">
        <Note d={0} height={210} singing={running && !quiet && clock.t! % beat < beat * 0.5} mood={quiet ? "asleep" : "still"} />
        <span className="you"><Note key={hits} d={4} height={165} singing={hits > 0} /></span>
      </span>
      <span className="beats" aria-hidden>
        {Array.from({ length: total }, (_, i) => <i key={i} className={`${i <= at ? "past" : ""}${i >= withDrums ? " alone" : ""}`} />)}
      </span>
      <Meter marks={marks} />
    </button>
  );
}

export function EchoPad({ pattern, bpm, grid = 8, answered, on, onDone }: { pattern: number[]; bpm: number; grid?: number; answered: boolean; on: number | null; onDone: Done }) {
  const beat = 60 / bpm;
  const bar = 4 * beat;
  const slot = bar / grid;
  const clock = useClock();
  const taps = useRef<number[]>([]);
  const [mine, setMine] = useState<number[]>([]);
  const turn = clock.t === null ? null : Math.floor((clock.t + 0.12) / bar);
  const inBar = clock.t === null ? 0 : ((clock.t % bar) / bar) * 100;

  const go = () => {
    taps.current = [];
    setMine([]);
    const events: Clip["events"] = [];
    // One bar to count in, one to listen, one for you.
    for (let i = 0; i < 12; i++) events.push({ at: i * beat, sound: { kind: "hat", gain: i < 4 ? 0.6 : 0.32 } });
    pattern.forEach((s) => events.push({ at: bar + s * slot, sound: { kind: "marimba", freq: 392, dur: 0.4, gain: 0.95 } }));
    void clock.run({ events, length: 3 * bar + 0.15 }, () => {
      const offsets = matchTaps(pattern.map((s) => 2 * bar + s * slot), taps.current, Math.min(0.22, slot * 0.9));
      const { right, say } = judgeEcho(pattern, offsets, taps.current.length - offsets.filter((o) => o !== null).length, grid);
      onDone(right, say);
    });
  };
  const tap = () => {
    const now = clock.now();
    if (now === null) return void (answered || go());
    if (now < 2 * bar - 0.22) return;
    taps.current.push(now);
    setMine((m) => [...m, Math.max(0, ((now - 2 * bar) / bar) * 100)]);
  };
  const word = turn === null ? (answered ? "" : "Tap to start") : turn === 0 ? `Ready, ${["one", "two", "three", "four"][Math.min(3, Math.floor(clock.t! / beat))]}` : turn === 1 ? "Listen" : "You";
  return (
    <button className={`pad${turn === 2 ? " yours" : ""}`} aria-label={turn === null ? "Start" : "Tap the rhythm"} {...tapProps(tap)}>
      <span className="padword">{word}</span>
      <span className="drummer">
        <Note d={0} height={210} singing={turn === 1 && pattern.some((s) => clock.t! - bar >= s * slot && clock.t! - bar < s * slot + 0.12)} look={turn === 2 ? 1 : 0} />
        <span className="you"><Note key={mine.length} d={4} height={165} singing={mine.length > 0} look={turn === 1 ? -1 : 0} /></span>
      </span>
      <span className="track" aria-hidden>
        {turn !== null && turn > 0 && <em style={{ left: `${inBar}%` }} />}
        {mine.map((p, i) => <i key={i} style={{ left: `${Math.min(98, p)}%` }} />)}
        {answered && <Rhythm pattern={pattern} on={on} grid={grid} />}
      </span>
    </button>
  );
}
