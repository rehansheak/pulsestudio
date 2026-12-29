"use client";

import { memo, useEffect, useRef, type CSSProperties } from "react";
import { NOTE_INKS } from "@/lib/palette";

export type Mood = "still" | "happy" | "sorry" | "asleep";

// The top of each note is what it does. Do has a roof, because it's home.
// Re and fa slope down toward the note they lean on. Mi is round and sol is level, because they rest.
// La drifts. Ti strains up toward home.
const TOPS = [
  "M0 24V19L50 0L100 19V24Z",
  "M0 24V21L100 2V24Z",
  "M0 24C0 7 20 0 50 0S100 7 100 24Z",
  "M0 24V22C46 21 58 1 100 1V24Z",
  "M0 24V3H100V24Z",
  "M0 24V10C18 -3 34 -3 50 9S84 21 100 8V24Z",
  "M0 24V23C62 22 92 12 100 0V24Z",
];
const still = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

interface Props {
  d: number;
  /** Pixels, or a share of the space it stands in. */
  height: number | string;
  singing?: boolean;
  mood?: Mood;
  /** Where to look: -1 is left, 1 is right. */
  look?: number;
  /** Lights off: only the eyes show. */
  dark?: boolean;
  /** Straining to get somewhere. */
  stuck?: boolean;
  delay?: number;
}

/** One of the seven notes. It squashes and stretches when it sings and when it's poked. */
function Note({ d, height, singing, mood = "still", look = 0, dark, stuck, delay = 0 }: Props) {
  const body = useRef<HTMLSpanElement>(null);
  const who = ((d % 7) + 7) % 7;
  useEffect(() => {
    if (!singing || still()) return;
    body.current?.animate(
      [
        { transform: "scale(1.08, 0.86)", offset: 0 },
        { transform: "scale(0.9, 1.13)", offset: 0.28 },
        { transform: "scale(1.05, 0.96)", offset: 0.52 },
        { transform: "scale(0.98, 1.02)", offset: 0.76 },
        { transform: "scale(1, 1)", offset: 1 },
      ],
      { duration: 420, easing: "ease-out" }
    );
  }, [singing]);
  return (
    <span
      ref={body}
      aria-hidden
      className={`note n${who} ${mood}${singing ? " singing" : ""}${dark ? " dark" : ""}${stuck ? " stuck" : ""}`}
      style={{ height, "--note": NOTE_INKS[who], "--look": look, "--wait": `${delay}ms` } as CSSProperties}
    >
      <span className="idle">
        <svg className="top" viewBox="0 0 100 24" preserveAspectRatio="none"><path d={TOPS[who]} /></svg>
        <span className="body" />
        <span className="face">
          <span className="eyes"><i /><i /></span>
          <b />
        </span>
      </span>
    </span>
  );
}
export default memo(Note);
