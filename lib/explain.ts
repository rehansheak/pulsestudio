// What a choice did to this tune, in plain words. Every sentence is worked out from the notes.
import {
  type Arrangement, type Instrument, type ModeId, type Theme,
  CHORD_NAMES, MODES, agrees, chordFit, countMotion, intervalName, isLeap, letter, midiOf, onBeats, struckNotes,
} from "./tune.ts";

const mod7 = (n: number) => ((n % 7) + 7) % 7;
const ORDINAL = ["home note", "2nd", "3rd", "4th", "5th", "6th", "7th"];
export const list = (items: string[]) =>
  items.length < 2 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
const times = (n: number) => (["never", "once", "twice", "three times", "four times", "five times", "six times"][n] ?? `${n} times`);

export function explainEnding(degree: number): string {
  return [
    "This is home. The tune sounds finished, and nothing is left to wait for.",
    "One step above home. It leans down so hard you can nearly hear the next note.",
    "Soft landing. It rests here, but it doesn't close the door.",
    "This one wants to sink to the note below it.",
    "The 5th. Steady but open, like a question you'd answer with the next line.",
    "Unsettled. It usually falls to the 5th.",
    "Half a step below home, the closest you can get without arriving. This one pulls the hardest.",
  ][mod7(degree)]!;
}

export function explainLeap(theme: Theme, i: number, filled: boolean): string {
  const notes = struckNotes(theme);
  const [a, b] = [notes[i], notes[i + 1]];
  if (!a || !b) return "";
  const half = Math.abs(midiOf(b.degree) - midiOf(a.degree));
  const name = intervalName(half);
  const from = `${letter(a.degree)} to ${letter(b.degree)}`;
  if (half === 0) return `${from} is the same note again.`;
  const size = `${from} is a ${name}, ${half} half ${half === 1 ? "step" : "steps"}.`;
  if (!isLeap(notes, i)) return `${size} They're neighbours in the scale, so there's nothing in between to fill.`;
  return filled ? `${size} The white notes walk you across it. They're called passing notes.` : `${size} That's a leap. Tap it again to walk across instead.`;
}

export function explainShape(a: Arrangement): string {
  const does = [a.flip && "every rise is a fall", a.mirror && "the last note comes first", a.climb && "everything sits one step higher"].filter(Boolean) as string[];
  if (!does.length) return "Pick a shape. You can use more than one.";
  const real = a.flip && a.mirror ? " Musicians call that a retrograde inversion." : a.flip ? " Musicians call it an inversion." : a.mirror ? " Musicians call it a retrograde." : " Musicians call it a sequence.";
  const said = list(does);
  return `${said[0]!.toUpperCase()}${said.slice(1)}. It's still your tune, and that's how a short idea lasts a whole piece.${real}`;
}

export function explainMode(theme: Theme, id: ModeId): string {
  const mode = MODES.find((m) => m.id === id)!;
  if (id === "major") return "This is how you wrote it. Every other mood moves some of these notes by half a step.";
  const major = MODES[0]!.steps;
  const moved = mode.steps.flatMap((s, d) => (s === major[d] ? [] : [d]));
  const used = moved.map((d) => ({ d, n: struckNotes(theme).filter((x) => mod7(x.degree) === d).length })).filter((x) => x.n);
  const verb = id === "lydian" ? "raises" : "lowers";
  const what = `${mode.name} ${verb} the ${list(moved.map((d) => ORDINAL[d]!))}`;
  if (!used.length) return `${what}. Your tune never plays ${moved.length === 1 ? "it" : "any of them"}, so it sounds exactly the same.`;
  const hits = list(used.map((u) => `the ${ORDINAL[u.d]} ${times(u.n)}`));
  return `${what}. Your tune plays ${hits}, so ${used.reduce((s, u) => s + u.n, 0) === 1 ? "that's the note" : "those are the notes"} that changed. They're the white ones.`;
}

export function explainChord(theme: Theme, quarter: number, root: number): string {
  const name = CHORD_NAMES[root]!;
  const notes = [...new Set(theme.notes.slice(quarter * 4, quarter * 4 + 4).filter((n): n is number => n !== null).map(mod7))];
  if (!notes.length) return `Nothing is playing there, so ${name} can't clash with anything.`;
  const inside = [0, 2, 4].map((t) => mod7(root + t));
  const yes = notes.filter((n) => inside.includes(n)).map(letter);
  const made = `${name} is ${list(inside.map(letter))}.`;
  const fit = chordFit(theme, quarter, root);
  if (fit === 1) return `${made} Your tune is only using notes from it here, so they agree completely.`;
  if (fit === 0) return `${made} Your tune isn't on any of them here, so you'll hear it rub.`;
  return `${made} It shares ${list(yes)} with your tune here. The other ${notes.length - yes.length === 1 ? "note passes" : "notes pass"} through.`;
}

export function explainVoice(theme: Theme, voice: (number | null)[]): string {
  const top = onBeats(theme);
  const good = top.filter((d, i) => voice[i] !== null && voice[i] !== undefined && agrees(d, voice[i]!)).length;
  const m = countMotion(top, voice);
  const rub = 8 - good;
  const first = rub === 0 ? "The two voices agree on every beat." : `The voices agree on ${good} of 8 beats and rub on the other${rub === 1 ? "" : "s"}.`;
  const second =
    m.opposite > m.together
      ? "They mostly move opposite ways, which is what makes them sound like two people."
      : m.together > m.opposite
        ? "They mostly move the same way, so the low one sounds like a shadow of the high one."
        : "Try sending the low voice down when your tune goes up.";
  return `${first} ${second}`;
}

export function explainSwing(swing: number): string {
  const p = Math.round(swing * 100);
  if (p <= 51) return "Straight. Both halves of the beat are the same length.";
  const ratio = swing / (1 - swing);
  if (Math.abs(ratio - 2) < 0.07) return "The first half lasts twice as long as the second. That's the classic shuffle.";
  return `The first half of each beat takes ${p}%, so the second arrives late and leans into the next one.`;
}

export function explainLoud(loud: number[]): string {
  const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
  const [a, b, c] = [mean(loud.slice(0, 5)), mean(loud.slice(5, 11)), mean(loud.slice(11))];
  const peak = loud.indexOf(Math.max(...loud));
  if (Math.max(...loud) - Math.min(...loud) < 0.12) return "One volume all the way through. Drag your finger across the tune to shape it.";
  if (b > a + 0.08 && b > c + 0.08) return `It swells and fades, with the top at note ${peak + 1} of 16. Singers do this without thinking.`;
  if (c > a + 0.08) return "It grows. The word for that is crescendo, and it makes the ending feel bigger than it is.";
  if (a > c + 0.08) return "It fades. The word is diminuendo, and it lets the tune walk away.";
  return "It dips and comes back. The quiet part makes people lean in.";
}

const TIMBRE: Record<Instrument, string> = {
  piano: "A hammer hits a string, so each note starts sharp and then dies away.",
  violin: "A bow keeps feeding the string, so the note doesn't have to die away.",
  flute: "Mostly one pure pitch with very little on top, so it sounds round.",
  marimba: "A soft mallet on wood. The note is over almost as soon as it starts.",
};
export const explainInstrument = (i: Instrument) => TIMBRE[i];

export function tempoWord(bpm: number): string {
  return bpm < 60 ? "Largo, broad" : bpm < 76 ? "Adagio, slow" : bpm < 108 ? "Andante, walking" : bpm < 120 ? "Moderato, medium" : bpm < 156 ? "Allegro, quick" : "Vivace, lively";
}

export function explainTouch(offsets: number[], missed: number): string {
  if (missed > offsets.length / 2) return "Most of the notes didn't get a tap. Tap once for every note, not once for every beat.";
  const mean = offsets.reduce((a, b) => a + b, 0) / offsets.length;
  const spread = Math.sqrt(offsets.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, offsets.length - 1));
  const lean = Math.abs(mean) < 10 ? "You sit right on the beat" : `You lean ${Math.round(Math.abs(mean))} thousandths of a second ${mean < 0 ? "early" : "late"}`;
  return `${lean}, and your notes wander by about ${Math.round(spread)}${Math.abs(mean) < 10 ? " thousandths of a second" : ""}.${missed ? ` ${missed === 1 ? "One note" : `${missed} notes`} had no tap.` : ""} No two people get the same picture.`;
}

/** How many of the tune's notes a memory got right. */
export function recallScore(theme: Theme, recalled: number[]): number {
  return struckNotes(theme).filter((n, i) => recalled[i] === n.degree).length;
}
