// Twelve labs, in the order they build on each other. Each changes one thing about your tune.

export type LabId =
  | "rhythm"
  | "pitch"
  | "sound-design"
  | "pattern"
  | "harmony"
  | "creativity"
  | "tempo"
  | "intervals"
  | "dynamics"
  | "memory"
  | "scales"
  | "groove";

export interface Lab {
  id: LabId;
  name: string;
  /** The question the lab answers. */
  ask: string;
  /** What a textbook calls it. */
  term: string;
}

export const LABS: Lab[] = [
  { id: "rhythm", name: "Beat", ask: "Where do your notes land?", term: "rhythm" },
  { id: "tempo", name: "Speed", ask: "How fast should it go?", term: "tempo" },
  { id: "pitch", name: "Ending", ask: "Where does it want to stop?", term: "the home note" },
  { id: "intervals", name: "Leaps", ask: "How far does it jump?", term: "intervals" },
  { id: "scales", name: "Mood", ask: "What if a few notes dropped?", term: "modes" },
  { id: "harmony", name: "Chords", ask: "What fits underneath?", term: "harmony" },
  { id: "creativity", name: "Second voice", ask: "Who's singing along?", term: "counterpoint" },
  { id: "groove", name: "Swing", ask: "Does it have to be even?", term: "groove" },
  { id: "dynamics", name: "Loudness", ask: "Where does it breathe?", term: "dynamics" },
  { id: "sound-design", name: "Instruments", ask: "Who's playing it?", term: "timbre" },
  { id: "pattern", name: "Shapes", ask: "What if it turned upside down?", term: "motif" },
  { id: "memory", name: "By heart", ask: "How much of it stuck?", term: "memory" },
];

export const LAB_ORDER = LABS.map((l) => l.id);
export const labById = (id: string) => LABS.find((l) => l.id === id);
