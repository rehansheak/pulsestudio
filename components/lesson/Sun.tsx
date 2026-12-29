import type { CSSProperties } from "react";

/** It climbs as you get through the lesson. At night it's the moon, and it's asleep. */
export default function Sun({ at, night }: { at: number; night?: boolean }) {
  return (
    <span className={`sun${night ? " night" : ""}`} aria-hidden style={{ "--up": at } as CSSProperties}>
      <span className="eyes"><i /><i /></span>
      <b />
    </span>
  );
}
