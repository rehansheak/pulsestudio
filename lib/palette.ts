// Two inks for each tune, like a two-color print. White is saved for one job:
// marking what you changed.
export const INKS: { ground: string; ink: string }[] = [
  { ground: "#ff9f8c", ink: "#4b0f26" },
  { ground: "#86cdb9", ink: "#3b1440" },
  { ground: "#a9c8f4", ink: "#7a1d10" },
  { ground: "#f7b92e", ink: "#1b2358" },
  { ground: "#d2dc5a", ink: "#143c30" },
  { ground: "#f4803f", ink: "#1f1540" },
  { ground: "#d6bdee", ink: "#17432f" },
  { ground: "#f2a7c3", ink: "#0f3a4a" },
];
export const inksFor = (n: number) => INKS[((n % INKS.length) + INKS.length) % INKS.length]!;

/** Each unit of the course is a time of day. Two days, morning to night. */
export const SKIES: { ground: string; ink: string }[] = [
  { ground: "#bfe4f2", ink: "#1d2455" },
  { ground: "#d9ecb9", ink: "#17382b" },
  { ground: "#ffd0b5", ink: "#4a1734" },
  { ground: "#d9c9f4", ink: "#2c1650" },
  { ground: "#27306f", ink: "#f3ecff" },
  { ground: "#ffc9d8", ink: "#4d1231" },
  { ground: "#a8e4dc", ink: "#0d3a3a" },
  { ground: "#ffb98a", ink: "#40160f" },
  { ground: "#b9cbf8", ink: "#141f56" },
  { ground: "#451f5e", ink: "#ffeaf4" },
];
/** One color for each note, the same order school boomwhackers and handbells use. */
export const NOTE_INKS = ["#e2412e", "#f28a1b", "#ffcb2d", "#2f9a58", "#2a76d9", "#7d4fc9", "#ef6ba6"];
