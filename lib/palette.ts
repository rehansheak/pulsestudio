// Two inks for each tune, like a two-colour print. White is saved for one job:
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
