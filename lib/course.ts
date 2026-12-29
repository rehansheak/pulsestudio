// The course, in order. Each lesson opens with a question before anything is explained,
// because people already hear most of this and only need the name for it.
import type { LabId } from "./labs.ts";
import { Build, type Score, type Show, after } from "./score.ts";
import { type SkillId, drumPattern } from "./skills.ts";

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
          guess("leap", "Two notes. Neighbours, or not?"),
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
        id: "mix", name: "All of it", skill: "sight",
        steps: [
          tell("Last one. Nothing new in here, only everything you've learned, in no order at all.", all, () => new Build().line(ALL, 0.22).done()),
          ...(["home", "sight", "echo", "who7", "loop", "mode", "place", "back", "color", "sight"] as SkillId[]).flatMap((s) => ask(s, 1, 2)),
        ],
      },
    ],
  },
];

export const LESSONS = COURSE.flatMap((u) => u.lessons);
export const lessonById = (id: string) => LESSONS.find((l) => l.id === id);
export const unitOf = (id: string) => COURSE.find((u) => u.lessons.some((l) => l.id === id))!;


/** The first lesson not finished yet, or the last one when they all are. */
export function nextLesson(done: Record<string, string>): { lesson: Lesson; unit: number; finished: boolean } {
  const lesson = LESSONS.find((l) => !done[l.id]);
  const l = lesson ?? LESSONS[LESSONS.length - 1]!;
  return { lesson: l, unit: COURSE.indexOf(unitOf(l.id)), finished: !lesson };
}
