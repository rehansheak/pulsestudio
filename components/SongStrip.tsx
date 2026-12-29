"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { NOTE_INKS } from "@/lib/palette";
import { BAR_RHYTHMS, type Bar } from "@/lib/song";

/** The song you're growing, one house for every note. It scrolls along as it plays. */
export default function SongStrip({ bars, on, ghost, tall }: { bars: Bar[]; on: number | null; ghost?: boolean; tall?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const total = bars.length + (ghost ? 1 : 0);
  useEffect(() => {
    const el = box.current!;
    if (on === null) el.scrollLeft = el.scrollWidth;
    else el.scrollTo({ left: ((Math.floor(on / 4) + 0.5) / total) * el.scrollWidth - el.clientWidth / 2, behavior: "smooth" });
    // Follow the bar, not every note.
  }, [on === null ? null : Math.floor(on / 4), total]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div ref={box} className={`strip${tall ? " tall" : ""}`} role="img" aria-label={`Your song, ${bars.length} ${bars.length === 1 ? "bar" : "bars"} long`}>
      <div style={{ width: `max(100%, ${total * (tall ? 116 : 84)}px)` }}>
        {bars.flatMap((bar, b) => bar.notes.map((d, i) => {
          const r = BAR_RHYTHMS[bar.r] ?? BAR_RHYTHMS[0]!;
          const len = (r[i + 1] ?? 8) - r[i]!;
          return (
            <span
              key={`${b}-${i}`} className={on === b * 4 + i ? "on" : ""}
              style={{ left: `${((b * 8 + r[i]!) / (total * 8)) * 100}%`, width: `calc(${(len / (total * 8)) * 100}% - 2px)`, height: `${32 + d * 8.4}%`, "--c": NOTE_INKS[d % 7] } as CSSProperties}
            >
              {len > 1 && <span className="peek"><i /><i /></span>}
            </span>
          );
        }))}
        {ghost && <em style={{ left: `${(bars.length / total) * 100}%`, width: `calc(${100 / total}% - 2px)` }} />}
      </div>
    </div>
  );
}
