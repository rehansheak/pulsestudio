export type Sound =
  | { kind: "piano" | "violin" | "flute" | "marimba"; freq: number; gain?: number; dur?: number }
  | { kind: "kick" | "snare" | "hat" | "click"; gain?: number };

export interface Clip {
  events: { at: number; sound: Sound }[];
  /** Seconds, including the tail before the next clip. */
  length: number;
}
