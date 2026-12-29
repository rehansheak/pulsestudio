// The course, in order. Each lesson opens with a question before anything is explained,
// because people already hear most of this and only need the name for it.
import type { LabId } from "./labs.ts";
import { Build, type Score, type Show, after } from "./score.ts";
import { chords, drumPattern } from "./bits.ts";
import type { SkillId } from "./skills.ts";

export type Step =
  | { do: "meet"; text: string; notes: number[] }
  | { do: "tell"; text: string; show: Show; score?: () => Score }
  | { do: "ask"; skill: SkillId; level?: number; first?: string };

export interface Lesson {
  id: string;
  name: string;
  skill: SkillId;
  steps: Step[];
}
export interface Unit {
  name: string;
  /** What you'll be able to do at the end. */
  goal: string;
  inks: number;
  lessons: Lesson[];
  /** Labs that use the same idea on your own tune. */
  labs: LabId[];
}

const ALL = [0, 1, 2, 3, 4, 5, 6, 7];
const ask = (skill: SkillId, n = 1, level?: number): Step[] => Array.from({ length: n }, () => ({ do: "ask", skill, level }) as Step);
const guess = (skill: SkillId, first: string): Step => ({ do: "ask", skill, level: 1, first });
const tell = (text: string, show: Show, score?: () => Score): Step => ({ do: "tell", text, show, score });
const all: Show = { as: "notes", notes: ALL };
const star = (...s: number[]): Show => ({ as: "notes", notes: ALL, star: s });

export const COURSE: Unit[] = [
  {
    name: "Home", goal: "Hear where a tune is going before it gets there.", inks: 0, labs: ["pitch", "tempo"],
    lessons: [
      {
        id: "home", name: "One note short", skill: "home",
        steps: [
          { do: "meet", text: "These are the notes. Give them a poke.", notes: ALL },
          guess("home", "No clues. Just go with your gut."),
          tell("Every tune has a note where it can stop. Musicians call it do, and it feels like home.", star(0, 7), () => new Build().under(0, 2).line([0, 2, 4, 2]).note(0, 1).done()),
          ...ask("home", 2, 1),
          tell("Home isn't one key on a piano. Start the same tune somewhere else, and home moves with it.", star(0, 7), () =>
            after(...[0, 5].map((k) => new Build(k).under(0, 1.5).line([4, 3, 2, 1], 0.32).under(0, 1).note(0, 0.8).done()))),
          ...ask("home", 3, 2),
        ],
      },
      {
        id: "pull", name: "Leaning", skill: "pull",
        steps: [
          guess("pull", "Listen to the last note. Something's bothering it."),
          tell("Ti sits half a step under home. It leans harder than anyone.", star(6), () => new Build().under(4, 1.4).note(6, 1.2).under(0, 1.2).note(7, 1).done()),
          tell("Re leans too, back down to do.", star(1), () => new Build().under(4, 1.4).note(1, 1.2).under(0, 1.2).note(0, 1).done()),
          ...ask("pull", 2, 1), ...ask("home", 1, 2), ...ask("pull", 1, 1),
          tell("Fa leans on mi. That one's half a step apart as well.", star(3), () => new Build().under(4, 1.4).note(3, 1.2).under(0, 1.2).note(2, 1).done()),
          ...ask("pull", 3, 2),
        ],
      },
      {
        id: "calm", name: "Resting and restless", skill: "calm",
        steps: [
          guess("calm", "Resting means it could stay there all day."),
          tell("Three notes can rest: do, mi and sol. They get along so well that they make a chord.", star(0, 2, 4), () => {
            const b = new Build().line([0, 2, 4], 0.5);
            b.chord(0, 1.2);
            return b.done();
          }),
          ...ask("calm", 3, 1), ...ask("pull", 1, 2),
          tell("Everyone in between is on the way somewhere. That's what makes a tune move.", star(1, 3, 5, 6), () => new Build().under(0, 1).line([1, 0], 0.5).under(0, 1).line([3, 2], 0.5).under(0, 1).line([5, 4], 0.5).under(0, 1).line([6, 7], 0.5).done()),
          ...ask("calm", 3, 2),
        ],
      },
      {
        id: "who3", name: "Lights off", skill: "who3",
        steps: [
          tell("Do, mi, sol. Same family, different feelings. Do is finished, mi is soft, sol is bright.", star(0, 2, 4), () => new Build().under(0, 1.4).note(0, 1.2).under(0, 1.4).note(2, 1.2).under(0, 1.4).note(4, 1.2).done()),
          guess("who3", "The chords tell you where home is. Then one of them sings."),
          ...ask("who3", 2, 1),
          tell("Stuck? Hum down to home and count. One step per note.", star(0, 2, 4), () => new Build().under(0, 2).line([4, 3, 2, 1], 0.45).note(0, 1).done()),
          ...ask("who3", 2, 1), ...ask("calm", 1, 2), ...ask("who3", 2, 2),
        ],
      },
    ],
  },
  {
    name: "Beat", goal: "Keep time on your own, and copy what you hear.", inks: 1, labs: ["rhythm", "groove", "tempo"],
    lessons: [
      {
        id: "pulse", name: "When the drums stop", skill: "pulse",
        steps: [
          guess("pulse", "Tap once for every drum hit."),
          tell("The beat doesn't stop when the drums do. You were carrying it.", { as: "count", to: 4 }, () => drumPattern([0, 2, 4, 6], 96)),
          ...ask("pulse", 2, 1), ...ask("home", 1, 2), ...ask("pulse", 2, 2),
        ],
      },
      {
        id: "echo", name: "Copycat", skill: "echo",
        steps: [
          guess("echo", "One bar for me, one bar for you."),
          tell("The beat is the floor. The rhythm is what you do on top of it.", { as: "rhythm", pattern: [0, 2, 3, 4, 6] }, () => drumPattern([0, 2, 3, 4, 6], 88)),
          ...ask("echo", 2, 1),
          tell("Some beats hold two notes. Say \"one-and-two\" and tap on every word.", { as: "rhythm", pattern: [0, 1, 2, 3, 4, 6] }, () => drumPattern([0, 1, 2, 3, 4, 6], 80)),
          ...ask("echo", 2, 1), ...ask("pulse", 1, 1), ...ask("echo", 2, 2),
        ],
      },
      {
        id: "drawn", name: "Rhythm has a shape", skill: "drawn",
        steps: [
          guess("drawn", "Each picture is one bar, four beats across."),
          tell("One beat is called a quarter note. Cut it in half and you get two eighth notes.", { as: "rhythm", pattern: [0, 2, 4, 5, 6, 7] }, () => drumPattern([0, 2, 4, 5, 6, 7], 84)),
          ...ask("drawn", 3, 1),
          tell("Hold one through two beats and it's a half note.", { as: "rhythm", pattern: [0, 4] }, () => drumPattern([0, 4], 84)),
          ...ask("drawn", 2, 2), ...ask("echo", 1, 1), ...ask("drawn", 1, 2),
        ],
      },
      {
        id: "meter", name: "Threes and fours", skill: "meter",
        steps: [
          guess("meter", "Find the heavy beat. Count until it comes back."),
          tell("Beats come in groups, and the first one is the heaviest. One group is a bar.", { as: "count", to: 4 }, () => {
            const b = new Build();
            for (let i = 0; i < 8; i++) {
              b.put(i % 4 ? "hat" : "kick", i * 0.5, { gain: i % 4 ? 0.4 : 0.9 });
              b.sing.push({ at: i * 0.5, end: i * 0.5 + 0.4, d: i % 4 });
            }
            b.t = 4;
            return b.done();
          }),
          ...ask("meter", 3, 1), ...ask("drawn", 1, 2), ...ask("meter", 2, 2), ...ask("pull", 1, 2), ...ask("meter", 1, 3),
        ],
      },
    ],
  },
  {
    name: "Steps", goal: "Hear how far a tune moves, and play it back.", inks: 2, labs: ["intervals", "scales", "memory"],
    lessons: [
      {
        id: "steps", name: "Big steps, small steps", skill: "steps",
        steps: [
          guess("steps", "A half step is the smallest move there is."),
          tell("Look at the tops. Mi to fa and ti to do are small steps. The rest are big ones.", star(2, 3, 6, 7), () => new Build().line(ALL, 0.38).done()),
          ...ask("steps", 3, 1),
          tell("Whole, whole, half, whole, whole, whole, half. That pattern is a major scale, wherever you start it.", all, () => after(...[0, 3].map((k) => new Build(k).line(ALL, 0.26).done()))),
          ...ask("steps", 2, 2), ...ask("who3", 1, 1), ...ask("steps", 1, 2),
        ],
      },
      {
        id: "leap", name: "Next door or a jump", skill: "leap",
        steps: [
          guess("leap", "Two notes. Neighbors, or not?"),
          tell("The distance between two notes is an interval. Count both ends: do to mi is a 3rd.", star(0, 1, 2), () => new Build().line([0, 1, 2], 0.4).rest(0.2).note(0, 0.5).note(2, 0.8).done()),
          ...ask("leap", 3, 1),
          tell("Do to sol is a 5th. It's the sound of a fanfare.", star(0, 4), () => new Build().note(0, 0.6).note(4, 1).done()),
          ...ask("leap", 2, 2), ...ask("steps", 1, 1), ...ask("leap", 1, 3),
        ],
      },
      {
        id: "mode", name: "One note drops", skill: "mode",
        steps: [
          guess("mode", "Major sounds open. Minor sounds shaded."),
          tell("This is major. Keep your eye on mi.", { as: "notes", notes: [0, 1, 2, 3, 4], star: [2] }, () => new Build().under(0, 2.2).line([0, 1, 2, 1], 0.45).note(0, 0.9).done()),
          tell("Now mi drops half a step. Same tune, and it's minor.", { as: "notes", notes: [0, 1, 2, 3, 4], star: [2], mode: "minor" }, () => new Build(0, "minor").under(0, 2.2).line([0, 1, 2, 1], 0.45).note(0, 0.9).done()),
          ...ask("mode", 3, 1), ...ask("leap", 1, 1), ...ask("mode", 2, 2), ...ask("who3", 1, 2),
        ],
      },
      {
        id: "who7", name: "Everyone, lights off", skill: "who7",
        steps: [
          tell("You know do, mi and sol. Re is the one tipping toward do.", star(0, 1, 2, 4), () => new Build().under(0, 1.2).note(0, 0.8).under(4, 1.2).note(1, 1).under(0, 1.2).note(0, 0.8).done()),
          guess("who7", "Is it resting? Then it's do, mi or sol. If not, it's re."),
          ...ask("who7", 3, 1), ...ask("back", 2, 1),
          tell("Add fa. It leans on mi, and you can hear it wanting to sink.", star(2, 3), () => new Build().under(4, 1.3).note(3, 1.1).under(0, 1.2).note(2, 1).done()),
          ...ask("who7", 2, 2), ...ask("back", 1, 1),
        ],
      },
    ],
  },
  {
    name: "Chords", goal: "Build chords, and hear them leave and come home.", inks: 3, labs: ["harmony", "creativity"],
    lessons: [
      {
        id: "triad", name: "Skip one, take one", skill: "triad",
        steps: [
          tell("You already know this chord. Do, mi, sol: take one, skip one, take one, skip one, take one.", star(0, 2, 4), () => {
            const b = new Build().line([0, 2, 4], 0.45);
            return b.chord(0, 1.1).done();
          }),
          guess("triad", "Same trick, whichever note you start on."),
          ...ask("triad", 2, 1), ...ask("calm", 1, 2),
          tell("Every note in the scale can hold up a chord like this. That's where nearly all chords come from.", all, () => {
            const b = new Build();
            [0, 1, 2, 3, 4, 5].forEach((d) => b.chord(d, 0.5));
            return b.done();
          }),
          ...ask("triad", 3, 2),
        ],
      },
      {
        id: "color", name: "Bright or dark", skill: "color",
        steps: [
          guess("color", "It's the major and minor you know, in a chord."),
          tell("Only the middle note is different. Half a step lower, and the chord turns minor.", { as: "notes", notes: [0, 2, 4], star: [2], mode: "minor" }, () => after(new Build().chord(0, 1.1).done(), new Build(0, "minor").chord(0, 1.3).done())),
          ...ask("color", 3, 1), ...ask("mode", 1, 2), ...ask("color", 3, 2),
        ],
      },
      {
        id: "away", name: "Home and away", skill: "away",
        steps: [
          guess("away", "Remember home? Chords have one too."),
          tell("The chord on do is home. The chord on sol has ti inside it, so the whole chord leans.", star(4, 6), () => new Build().chord(0, 0.9).chord(4, 1.2).chord(0, 1.2).done()),
          ...ask("away", 3, 1),
          tell("The chord on fa is halfway. It has left home, but it isn't in a hurry.", star(3), () => new Build().chord(0, 0.9).chord(3, 1.2).chord(0, 1.2).done()),
          ...ask("away", 3, 2), ...ask("color", 1, 2),
        ],
      },
      {
        id: "loop", name: "Write down the chords", skill: "loop",
        steps: [
          guess("loop", "Only two chords in this one: home and away."),
          tell("Listen to the lowest note. It names the chord.", star(0, 3, 4), () => new Build().chord(0, 0.9).chord(3, 0.9).chord(4, 0.9).chord(0, 1.1).done()),
          ...ask("loop", 2, 1), ...ask("away", 1, 2), ...ask("loop", 2, 2),
          tell("One more: the chord on la. It's minor, so it's home's darker cousin. These four together are pop music.", star(5), () => new Build().chord(0, 0.9).chord(4, 0.9).chord(5, 0.9).chord(3, 1.1).done()),
          ...ask("loop", 2, 3),
        ],
      },
    ],
  },
  {
    name: "Reading", goal: "Read a line of music and play it.", inks: 4, labs: ["dynamics", "sound-design", "pattern"],
    lessons: [
      {
        id: "read", name: "From blocks to dots", skill: "read",
        steps: [
          tell("You've been reading music all along. Tall is high. On paper, each block shrinks to a dot at the same height.", { as: "staff", notes: [0, 1, 2, 3, 4] }, () => new Build().line([0, 1, 2, 3, 4], 0.45).done()),
          guess("read", "Count up from the bottom. Every line and every space is one note."),
          ...ask("read", 3, 1),
          tell("Letters are for paper, because on paper nothing says where home is. When C is home, C is do.", { as: "staff", notes: ALL }, () => new Build().line(ALL, 0.32).done()),
          ...ask("read", 2, 2), ...ask("leap", 1, 2), ...ask("read", 1, 2),
        ],
      },
      {
        id: "place", name: "Put it on paper", skill: "place",
        steps: [
          guess("place", "You'll hear every line and space on the way."),
          tell("The curly sign wraps around the G line. If you get lost, find G and count from there.", { as: "staff", notes: [4] }, () => new Build().note(4, 1.2).done()),
          ...ask("place", 3, 1), ...ask("read", 1, 2), ...ask("place", 2, 2), ...ask("loop", 1, 1),
        ],
      },
      {
        id: "sight", name: "Never heard it before", skill: "sight",
        steps: [
          guess("sight", "Find the first note. After that, just go up or down."),
          tell("Good readers don't name every note. They look at the shape: up one, up one, down two.", { as: "staff", notes: [0, 1, 2, 0] }, () => new Build().line([0, 1, 2], 0.45).note(0, 0.9).done()),
          ...ask("sight", 2, 1), ...ask("back", 1, 2), ...ask("sight", 2, 2),
        ],
      },
      {
        id: "mix", name: "Halfway", skill: "sight",
        steps: [
          tell("Halfway. Nothing new in here, only everything you've learned so far, in no order at all.", all, () => new Build().line(ALL, 0.22).done()),
          ...(["home", "sight", "echo", "who7", "loop", "mode", "place", "back", "color", "sight"] as SkillId[]).flatMap((s) => ask(s, 1, 2)),
        ],
      },
    ],
  },
  {
    name: "Keys", goal: "Find any note, in any key, in either clef.", inks: 5, labs: ["scales", "pitch"],
    lessons: [
      {
        id: "black", name: "The black keys", skill: "black",
        steps: [
          tell("Same notes, laid on their side. White keys are the letters. The black keys sit in twos and threes, so you never get lost.", { as: "keys", low: 60, high: 76, star: [60, 72] }, () => new Build().line(ALL, 0.3).done()),
          guess("black", "C is always just left of the two black keys."),
          ...ask("black", 2, 1),
          tell("Sharp means half a step up. Flat means half a step down. So F sharp and G flat are the same key with two names.", { as: "keys", low: 60, high: 76, star: [66] }, () => {
            const b = new Build();
            [65, 66, 67].forEach((m, i) => b.put("piano", i * 0.6, { freq: 440 * 2 ** ((m - 69) / 12), dur: 0.8, gain: 0.85 }));
            b.t = 2.2;
            return b.done();
          }),
          ...ask("black", 3, 2), ...ask("steps", 1, 2), ...ask("black", 1, 3),
        ],
      },
      {
        id: "signature", name: "Marks at the front", skill: "signature",
        steps: [
          tell("Start the scale on G and one note comes out wrong, unless F goes up half a step. So G major carries one sharp.", { as: "staff", notes: [4, 5, 6, 7, 8, 9], sign: 1 }, () => new Build(-5).line(ALL, 0.3).done()),
          guess("signature", "One sharp is G. One flat is F. None is C."),
          ...ask("signature", 2, 1),
          tell("Sharps: the last one is ti, so home is half a step up. Flats: the second-to-last one is home.", { as: "staff", notes: [], sign: 2 }, () => new Build(2).line(ALL, 0.26).done()),
          ...ask("signature", 3, 2), ...ask("black", 1, 2), ...ask("signature", 1, 3),
        ],
      },
      {
        id: "bass", name: "The low clef", skill: "bass",
        steps: [
          tell("Low notes would need too many extra lines, so they get their own clef. The two dots hug the line where F lives.", { as: "staff", notes: [-4], clef: "bass" }, () => new Build().note(-4, 1.2).done()),
          guess("bass", "Find the line between the dots. That's F. Count from there."),
          ...ask("bass", 3, 1),
          tell("Left hands, bass guitars and deep voices all read this one.", { as: "staff", notes: [-10, -8, -6, -4, -2], clef: "bass" }, () => new Build().line([-10, -8, -6, -4, -2], 0.45).done()),
          ...ask("bass", 2, 2), ...ask("sight", 1, 2), ...ask("bass", 1, 3),
        ],
      },
      {
        id: "moved", name: "Moving house", skill: "moved",
        steps: [
          guess("moved", "Hum where the first one stops. Does the second one stop there too?"),
          tell("Home can move in the middle of a song. When the last chorus suddenly lifts, that's a key change.", star(0, 7), () => after(new Build(0).under(0, 1.4).line([2, 1, 0], 0.45).done(), new Build(2).chord(4, 0.7).under(0, 1.4).line([2, 1, 0], 0.45).done())),
          ...ask("moved", 3, 1), ...ask("away", 1, 2), ...ask("moved", 2, 2), ...ask("signature", 1, 2),
        ],
      },
    ],
  },
  {
    name: "Groove", goal: "Feel it, tap it and read it, even when it's tricky.", inks: 6, labs: ["groove", "rhythm"],
    lessons: [
      {
        id: "sixteen", name: "Four in a beat", skill: "sixteen",
        steps: [
          tell("Cut a beat in four and you get sixteenth notes. Say \"one-ee-and-uh\" and every sound gets a tap.", { as: "rhythm", pattern: [0, 1, 2, 3, 4, 8, 12], grid: 16 }, () => drumPattern([0, 1, 2, 3, 4, 8, 12], 66, 16)),
          guess("sixteen", "One beat is fast. The rest are plain."),
          ...ask("sixteen", 2, 1),
          tell("Long-short-short sounds like a horse. Short-short-long is the same horse backwards.", { as: "rhythm", pattern: [0, 2, 3, 4, 6, 7, 8, 12], grid: 16 }, () => drumPattern([0, 2, 3, 4, 6, 7, 8, 12], 70, 16)),
          ...ask("sixteen", 2, 2), ...ask("echo", 1, 2), ...ask("sixteen", 1, 2),
        ],
      },
      {
        id: "offbeat", name: "In between", skill: "offbeat",
        steps: [
          guess("offbeat", "Tap your foot with the drums and see if the melody meets it."),
          tell("Landing between the beats is called syncopation. Your body fills in the missing beat, so you move.", { as: "rhythm", pattern: [1, 3, 5, 7] }, () => drumPattern([1, 3, 5, 7], 92)),
          ...ask("offbeat", 3, 1), ...ask("pulse", 1, 2),
          tell("Most grooves mix the two. A few notes on the beat, then one that jumps in early.", { as: "rhythm", pattern: [0, 3, 6] }, () => drumPattern([0, 3, 6], 100)),
          ...ask("offbeat", 2, 2), ...ask("echo", 1, 3),
        ],
      },
      {
        id: "six", name: "Rolling along", skill: "six",
        steps: [
          guess("six", "Big beats for your foot, small notes on top."),
          tell("When every beat splits in three, music rolls like a wheel. On paper that's 6/8: two big beats, three small notes in each.", { as: "count", to: 3 }, () => {
            const b = new Build();
            for (let i = 0; i < 6; i++) {
              b.put(i % 3 ? "hat" : "kick", i * 0.28, { gain: i % 3 ? 0.4 : 0.9 });
              b.sing.push({ at: i * 0.28, end: i * 0.28 + 0.24, d: i % 3 });
            }
            b.t = 1.7;
            return after(b.done(), b.done());
          }),
          ...ask("six", 3, 1), ...ask("meter", 1, 2), ...ask("six", 2, 2), ...ask("offbeat", 1, 2),
        ],
      },
      {
        id: "written", name: "What it looks like", skill: "written",
        steps: [
          tell("Filled with a stem is a quarter: one beat. Hollow is a half: two beats. Joined by a bar are eighths: two in one beat.", { as: "written", pattern: [0, 4, 6, 8] }, () => drumPattern([0, 4, 6, 8], 84, 16)),
          guess("written", "Hollow notes last. Joined notes hurry."),
          ...ask("written", 2, 1),
          tell("A dot makes a note half as long again. A dotted quarter lasts a beat and a half, so the next note lands in between.", { as: "written", pattern: [0, 6, 8, 12] }, () => drumPattern([0, 6, 8, 12], 84, 16)),
          ...ask("written", 2, 2), ...ask("sixteen", 1, 1), ...ask("written", 2, 2),
        ],
      },
    ],
  },
  {
    name: "Distance", goal: "Write down a tune just from hearing it.", inks: 7, labs: ["intervals", "memory"],
    lessons: [
      {
        id: "interval", name: "Three to know", skill: "interval",
        steps: [
          guess("interval", "Small, big, or the same note one floor up?"),
          tell("An octave is the same note, higher. A 5th is a fanfare. A major 3rd is the bottom of a happy chord.", { as: "stack", notes: [{ d: 0, midi: 60 }, { d: 2, midi: 64 }, { d: 4, midi: 67 }, { d: 7, midi: 72 }] }, () => new Build().line([0, 2], 0.5).rest(0.25).line([0, 4], 0.5).rest(0.25).line([0, 7], 0.5).done()),
          ...ask("interval", 3, 1), ...ask("who7", 1, 2),
          tell("Add the 4th. It's how \"Here Comes the Bride\" starts. And a 2nd is simply next door.", { as: "stack", notes: [{ d: 0, midi: 60 }, { d: 1, midi: 62 }, { d: 3, midi: 65 }] }, () => new Build().line([0, 3], 0.5).note(3, 0.8).rest(0.25).line([0, 1], 0.5).done()),
          ...ask("interval", 3, 2),
        ],
      },
      {
        id: "gap", name: "Count both ends", skill: "gap",
        steps: [
          guess("gap", "Start counting on the bottom note, not after it."),
          tell("Line to the next line is a 3rd. Chords on paper are 3rds stacked up, so they look like snowmen.", { as: "staff", notes: [0, 2, 4] }, () => new Build().line([0, 2, 4], 0.45).done()),
          ...ask("gap", 3, 1), ...ask("read", 1, 3), ...ask("gap", 2, 2),
          tell("Two 3rds can look the same and sound different. If E to F or B to C is on the way, it's minor.", { as: "staff", notes: [2, 4] }, () => new Build().line([0, 2], 0.5).rest(0.3).line([2, 4], 0.5).done()),
          ...ask("gap", 2, 3),
        ],
      },
      {
        id: "dictate", name: "Write what you hear", skill: "dictate",
        steps: [
          guess("dictate", "Hum it back first. Then ask: up, down, or a jump?"),
          tell("Don't chase every note. Remember the shape and where it lands, then fill in the middle.", { as: "staff", notes: [0, 1, 2, 1] }, () => new Build().line([0, 1, 2, 1], 0.5).done()),
          ...ask("dictate", 2, 1), ...ask("interval", 1, 2), ...ask("dictate", 2, 2), ...ask("back", 1, 3),
        ],
      },
      {
        id: "match", name: "Spot the score", skill: "match",
        steps: [
          guess("match", "Three lines, one tune. Follow it with your eyes."),
          tell("Look for where the lines disagree before it plays. Then you only have to listen to that one spot.", { as: "staff", notes: [0, 1, 4, 2, 1] }, () => new Build().line([0, 1, 4, 2, 1], 0.45).done()),
          ...ask("match", 2, 1), ...ask("dictate", 1, 2), ...ask("match", 2, 2), ...ask("sight", 1, 3),
        ],
      },
    ],
  },
  {
    name: "Color", goal: "Hear what kind of chord it is and how a phrase ends.", inks: 8, labs: ["harmony", "sound-design"],
    lessons: [
      {
        id: "quality", name: "Squeezed", skill: "quality",
        steps: [
          tell("You know major and minor. Drop the top note as well and the chord gets squeezed. That's diminished.", { as: "stack", notes: [{ d: 0, midi: 60 }, { d: 2, midi: 63 }, { d: 4, midi: 66 }] }, () => {
            const b = new Build();
            [[60, 64, 67], [60, 63, 67], [60, 63, 66]].forEach((c, i) => {
              c.forEach((m) => b.put("piano", i * 1.3, { freq: 440 * 2 ** ((m - 69) / 12), dur: 1.3, gain: 0.45 }));
              b.sing.push({ at: i * 1.3, end: i * 1.3 + 1.1, d: 0, also: [2, 4] });
            });
            b.t = 4;
            return b.done();
          }),
          guess("quality", "Can it rest? Then it's major or minor. If it's tense, it's diminished."),
          ...ask("quality", 3, 1), ...ask("color", 1, 3), ...ask("quality", 3, 2),
        ],
      },
      {
        id: "seventh", name: "One more on top", skill: "seventh",
        steps: [
          guess("seventh", "Plain, or is something extra in there?"),
          tell("Skip one, take one, one more time. The new note is the 7th, and the chord starts to ache a little.", { as: "stack", notes: [{ d: 0, midi: 60 }, { d: 2, midi: 64 }, { d: 4, midi: 67 }, { d: 6, midi: 70 }] }, () => new Build(0, "mixolydian").line([0, 2, 4, 6], 0.4).done()),
          ...ask("seventh", 2, 1),
          tell("A low 7th pulls: that's blues. A high 7th floats: that's a slow evening.", { as: "stack", notes: [{ d: 0, midi: 60 }, { d: 2, midi: 64 }, { d: 4, midi: 67 }, { d: 6, midi: 71 }] }, () => {
            const b = new Build();
            [10, 11].forEach((top, i) => [0, 4, 7, top].forEach((x) => b.put("piano", i * 1.7, { freq: 440 * 2 ** ((60 + x - 69) / 12), dur: 1.6, gain: 0.42 })));
            b.t = 3.4;
            return b.done();
          }),
          ...ask("seventh", 3, 2), ...ask("quality", 1, 2), ...ask("triad", 1, 2),
        ],
      },
      {
        id: "bottom", name: "Who's on the bottom", skill: "bottom",
        steps: [
          tell("Same three notes, different order. Whoever's on the bottom changes how steady the chord feels.", { as: "notes", notes: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], star: [2, 4, 7] }, () => new Build().line([0, 2, 4], 0.3).rest(0.4).line([2, 4, 7], 0.3).rest(0.4).line([4, 7, 9], 0.3).done()),
          guess("bottom", "Hum the lowest note. Is it home?"),
          ...ask("bottom", 2, 1), ...ask("who3", 1, 2), ...ask("bottom", 3, 2), ...ask("seventh", 1, 2),
        ],
      },
      {
        id: "cadence", name: "How it ends", skill: "cadence",
        steps: [
          guess("cadence", "Is it finished, or does it want to say more?"),
          tell("Music has punctuation. Away to home is a full stop. Stopping on away is a comma.", star(0, 4), () => after(chords([0, 3, 4, 0], 0, 0.7), chords([0, 5, 3, 4], 0, 0.7))),
          ...ask("cadence", 2, 1), ...ask("loop", 1, 3),
          tell("And sometimes it's walking home and turns into the dark chord instead. That's the surprise.", star(5), () => chords([0, 3, 4, 5], 0, 0.85)),
          ...ask("cadence", 3, 2), ...ask("bottom", 1, 2),
        ],
      },
    ],
  },
  {
    name: "Make", goal: "Write music of your own, and know why it works.", inks: 9, labs: ["creativity", "dynamics", "pattern"],
    lessons: [
      {
        id: "progress", name: "Five chords", skill: "progress",
        steps: [
          guess("progress", "All four chords you know, and the lowest note still gives it away."),
          tell("One more: the chord on re. It leads into away, and away leads home. Jazz runs on that.", star(1, 3, 5), () => chords([0, 1, 4, 0], 0, 0.85)),
          ...ask("progress", 2, 1), ...ask("cadence", 1, 2), ...ask("progress", 2, 2), ...ask("quality", 1, 2),
        ],
      },
      {
        id: "fit", name: "Holding it up", skill: "fit",
        steps: [
          guess("fit", "Which home do these notes come from?"),
          tell("Match the strong notes. If the tune sits on re and ti, away already has them both.", star(4, 6), () => {
            const b = new Build().chord(0, 0.7);
            return b.under(4, 1.7).line([6, 5, 4, 6], 0.45).done(0.4);
          }),
          ...ask("fit", 3, 1), ...ask("dictate", 1, 2), ...ask("fit", 2, 2),
        ],
      },
      {
        id: "compose", name: "Ask and answer", skill: "compose",
        steps: [
          tell("Most tunes come in pairs. The first half asks and stops somewhere restless. The second half answers and gets home.", star(1, 0), () => new Build().line([0, 1, 2], 0.42).note(1, 0.9).line([0, 1, 2], 0.42).under(0, 1.2).note(0, 1).done()),
          guess("compose", "Anything goes, as long as it gets home."),
          ...ask("compose", 2, 2), ...ask("fit", 1, 1),
          tell("Three tricks: start like the question did, save your highest note for one spot, and leap once so it isn't all stairs.", all, () => new Build().line([0, 1, 2], 0.42).note(4, 0.8).line([0, 5, 1], 0.42).note(0, 1).done()),
          ...ask("compose", 2, 3), ...ask("progress", 1, 2),
        ],
      },
      {
        id: "last", name: "Everything", skill: "compose",
        steps: [
          tell("Last lesson. A little of everything, from the first note you ever tapped. After this, the recital.", all, () => new Build().line(ALL, 0.2).chord(0, 1).done()),
          ...(["home", "written", "interval", "bass", "progress", "seventh", "moved", "dictate", "cadence", "compose"] as SkillId[]).flatMap((s) => ask(s, 1, 2)),
        ],
      },
    ],
  },
];

export const LESSONS = COURSE.flatMap((u) => u.lessons);
export const lessonById = (id: string) => LESSONS.find((l) => l.id === id);
export const unitOf = (id: string) => COURSE.find((u) => u.lessons.some((l) => l.id === id))!;

/** Every skill a unit is responsible for. */
export const skillsOf = (u: Unit): SkillId[] => [...new Set(u.lessons.flatMap((l) => (l.id === "who7" ? ["who7", "back"] : l.id === "mix" || l.id === "last" ? [] : [l.skill])) as SkillId[])];

/** Ten questions with no help and no second tries. Eight right and the unit is yours. */
export const CHECK_SIZE = 10;
export const CHECK_PASS = 8;
export function checkFor(u: number): Step[] {
  const mine = skillsOf(COURSE[u]!);
  const older = COURSE.slice(0, u).flatMap(skillsOf);
  const picks = Array.from({ length: u ? 8 : CHECK_SIZE }, (_, i) => mine[i % mine.length]!);
  if (u) picks.push(older[(u * 5) % older.length]!, older[(u * 11 + 3) % older.length]!);
  return picks.flatMap((s) => ask(s, 1, 2));
}

/** Two questions from every unit, at full difficulty. */
export const RECITAL_PASS = 17;
export const recital = (): Step[] =>
  [0, 1].flatMap((half) => COURSE.map((u) => {
    const s = skillsOf(u);
    return { do: "ask", skill: s[Math.floor((half + Math.random()) * (s.length / 2))]!, level: 3 } as Step;
  }));

/** The first lesson not finished yet, or the last one when they all are. */
export function nextLesson(done: Record<string, string>): { lesson: Lesson; unit: number; finished: boolean } {
  const lesson = LESSONS.find((l) => !done[l.id]);
  const l = lesson ?? LESSONS[LESSONS.length - 1]!;
  return { lesson: l, unit: COURSE.indexOf(unitOf(l.id)), finished: !lesson };
}
