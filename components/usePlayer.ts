"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getPlaybackGeneration, heardTime, playEvents, stopAllAudio } from "@/lib/audio";
import { type Rendered, toClip } from "@/lib/tune";

/** Plays a rendered tune and says how far in it is, read from the audio clock. */
export function usePlayer() {
  const [playing, setPlaying] = useState<string | null>(null);
  const [now, setNow] = useState<number | null>(null);
  const frame = useRef(0);

  const stop = useCallback(() => {
    cancelAnimationFrame(frame.current);
    stopAllAudio();
    setPlaying(null);
    setNow(null);
  }, []);

  useEffect(() => stop, [stop]);

  const play = useCallback(
    async (r: Rendered, id = "tune") => {
      stop();
      if (!r.events.length) return;
      setPlaying(id);
      const start = await playEvents(toClip(r).events);
      if (start === null) return;
      const generation = getPlaybackGeneration();
      const tick = () => {
        const t = heardTime() - start;
        // Something else stopped the sound, or it reached the end.
        if (generation !== getPlaybackGeneration() || t > r.length + 0.15) {
          setPlaying((p) => (p === id ? null : p));
          setNow(null);
          return;
        }
        setNow(t);
        frame.current = requestAnimationFrame(tick);
      };
      tick();
    },
    [stop]
  );

  return { play, stop, playing, now };
}
