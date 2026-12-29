"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getPlaybackGeneration, heardTime, playEvents, stopAllAudio } from "@/lib/audio";
import type { Score } from "@/lib/score";

export interface Singing {
  /** Which notes are sounding. */
  d: number[];
  /** How many notes have started since the beginning, counting from 0. */
  k: number;
}

/** Plays a score and says who is singing right now, read from the audio clock. */
export function useScore() {
  const [playing, setPlaying] = useState(false);
  const [singing, setSinging] = useState<Singing | null>(null);
  const [part, setPart] = useState(0);
  const [score, setScore] = useState<Score | null>(null);
  /** How many notes have been heard so far this time through. */
  const [heard, setHeard] = useState(0);
  const frame = useRef(0);

  const stop = useCallback(() => {
    cancelAnimationFrame(frame.current);
    stopAllAudio();
    setPlaying(false);
    setSinging(null);
  }, []);
  useEffect(() => stop, [stop]);

  const play = useCallback(async (s: Score, then?: () => void) => {
    stop();
    if (!s.clip.events.length) return then?.();
    setPlaying(true);
    setPart(0);
    setScore(s);
    setHeard(0);
    const start = await playEvents(s.clip.events);
    if (start === null) return;
    const generation = getPlaybackGeneration();
    let last = -1;
    const tick = () => {
      const t = heardTime() - start;
      if (generation !== getPlaybackGeneration()) return;
      if (t > s.clip.length) {
        setPlaying(false);
        setSinging(null);
        then?.();
        return;
      }
      const k = s.sing.findIndex((n) => t >= n.at && t < n.end);
      if (k !== last) {
        last = k;
        if (k >= 0) setHeard(k + 1);
        setSinging(k < 0 ? null : { d: [s.sing[k]!.d, ...(s.sing[k]!.also ?? [])], k });
      }
      if (s.parts) setPart(s.parts.reduce((p, x, i) => (t >= x.at - 0.05 ? i : p), 0));
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }, [stop]);

  return { play, stop, playing, singing, part, score, heard };
}
export type ScorePlayer = ReturnType<typeof useScore>;
