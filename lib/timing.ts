// Pure timing helpers. No browser APIs, so they can be unit tested.
// All times are in seconds on the Web Audio clock.

/** How far a tap can be from a note and still count as that note. */
export const TAP_WINDOW = 0.19;

/**
 * Give each note the nearest tap, closest pairs first, so one tap never counts twice.
 * Returns how early (negative) or late each note was in milliseconds, or null if it got no tap.
 */
export function matchTaps(notes: number[], taps: number[], window = TAP_WINDOW): (number | null)[] {
  const pairs = notes
    .flatMap((at, n) => taps.map((tap, t) => ({ n, t, off: tap - at })))
    .filter((p) => Math.abs(p.off) <= window)
    .sort((a, b) => Math.abs(a.off) - Math.abs(b.off));
  const out: (number | null)[] = notes.map(() => null);
  const used = new Set<number>();
  for (const { n, t, off } of pairs) {
    if (out[n] !== null || used.has(t)) continue;
    out[n] = off * 1000;
    used.add(t);
  }
  return out;
}
