import test from "node:test";
import assert from "node:assert/strict";
import { CHECK_SIZE, COURSE, LESSONS, checkFor, recital, skillsOf } from "../lib/course.ts";
import { GAPS, NEW_LEARNER, answered, daysLeft, heldAWeek, holdOf, lookedAfter, practiceRound, readyForRecital, sleepy, yours, type Learner } from "../lib/mastery.ts";
import { SKILLS, isRight, judgeBeat, judgeEcho, makeQuestion, type Question, type SkillId } from "../lib/skills.ts";
import { daysBetween, localDay } from "../lib/days.ts";
import { LABS } from "../lib/labs.ts";
import { midiOf } from "../lib/tune.ts";

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}
const IDS = Object.keys(SKILLS) as SkillId[];
const each = (fn: (q: Question, level: number) => void, skills = IDS) => {
  for (const s of skills) for (const level of [1, 2, 3]) for (let i = 0; i < 80; i++) fn(makeQuestion(s, level, rng(i * 7919 + level)), level);
};
const midi = (freq: number) => Math.round(69 + 12 * Math.log2(freq / 440));
const pitched = (q: Question) => q.score.clip.events.filter((e) => "freq" in e.sound).map((e) => ({ at: e.at, m: midi((e.sound as { freq: number }).freq) }));

const answerOf = (q: Question): number[] =>
  q.kind === "pick" ? [q.answer] : q.kind === "tap" || q.kind === "keys" ? [q.answers[0]!] : q.kind === "build" ? q.answers : q.kind === "slots" ? q.chords : q.kind === "place" ? [q.note] : q.kind === "play" ? q.line : q.kind === "compose" ? answerFor(q) : [1];
/** Try every four-note answer until one keeps all the rules. */
function answerFor(q: Extract<Question, { kind: "compose" }>): number[] {
  for (let n = 0; n < 4096; n++) {
    const line = [n % 8, (n >> 3) % 8, (n >> 6) % 8, n >> 9];
    if (isRight(q, line)) return line;
  }
  return [];
}
const wrongOf = (q: Question): number[] =>
  q.kind === "pick" ? [q.answer === 0 ? 1 : 0]
    : q.kind === "keys" ? [q.low + 1 === q.answers[0] ? q.low + 3 : q.low + 1]
    : q.kind === "compose" ? [1, 1, 1, 1]
    : q.kind === "tap" ? [q.notes.find((n) => !q.answers.includes(n))!]
      : q.kind === "build" ? [q.root + 1, q.root + 3]
        : q.kind === "slots" ? [q.chords[0]!, ...q.chords.slice(1).map((c) => q.choices.find((x) => x !== c)!)]
          : q.kind === "place" ? [q.note === 0 ? 1 : 0]
            : q.kind === "play" ? [q.line[0]!, ...q.line.slice(1).map((d) => q.notes.find((n) => n !== d)!)] : [0];

test("every question has a right answer that is on the screen, and a wrong one", () => {
  each((q) => {
    assert.ok(isRight(q, answerOf(q)), q.skill);
    assert.ok(!isRight(q, wrongOf(q)), `${q.skill} takes a wrong answer`);
    if (q.kind === "tap") assert.ok(q.answers.some((a) => q.notes.includes(a)));
    if (q.kind === "play") assert.ok(q.line.every((d) => q.notes.includes(d)), q.skill);
    if (q.kind === "build") assert.ok(q.answers.every((d) => q.notes.includes(d)));
  });
});

test("every answer, right or wrong, gets a sentence that explains, and a wrong one gets something to hear", () => {
  each((q) => {
    if (q.kind === "beat" || q.kind === "echo") return;
    const wrong = q.say(wrongOf(q), false);
    assert.ok(q.say(answerOf(q), true).length > 10, q.skill);
    assert.ok(wrong.length > 25 && !/undefined|NaN/.test(wrong), `${q.skill}: ${wrong}`);
    assert.ok(q.compare!(wrongOf(q)).clip.events.length > 0, q.skill);
  });
});

test("sounds stay inside the piano we recorded and finish in good time", () => {
  each((q) => {
    for (const n of pitched(q)) assert.ok(n.m >= 36 && n.m <= 85, `${q.skill} plays ${n.m}`);
    assert.ok(q.score.clip.length < 13, `${q.skill} lasts ${q.score.clip.length}`);
  });
});

test("the key matches the sound", () => {
  each((q) => {
    const notes = pitched(q);
    if (q.skill === "steps") assert.equal(Math.abs(notes[1]!.m - notes[0]!.m), q.kind === "pick" && q.answer === 0 ? 1 : 2);
    if (q.skill === "leap") {
      const [a, b] = q.score.sing.map((s) => s.d);
      assert.equal(Math.abs(a! - b!) > 1, q.kind === "pick" && q.answer === 1);
    }
    if (q.skill === "color") {
      const last = [...new Set(notes.slice(-3).map((n) => n.m))].sort((a, b) => a - b);
      assert.equal(last[1]! - last[0]!, q.kind === "pick" && q.answer === 1 ? 3 : 4);
      assert.equal(last[2]! - last[0]!, 7);
    }
    if (q.kind === "pick" && q.skill === "drawn") {
      assert.deepEqual(q.options[q.answer]!.rhythm!.length, q.score.sing.length);
      assert.equal(new Set(q.options.map((o) => o.rhythm!.join())).size, 3);
    }
    if (q.kind === "tap" && q.dark) assert.equal(q.score.sing.at(-1)!.d, q.answers[0]);
    if (q.kind === "pick" && q.skill === "calm") assert.equal([0, 2, 4].includes(q.score.sing.at(-1)!.d), q.answer === 0);
  });
});

test("side by side sounds are labelled in order, and the labels are true", () => {
  each((q) => {
    if (!q.compare) return;
    const c = q.compare(wrongOf(q));
    if (!c.parts) return;
    assert.equal(c.parts.length, 2);
    assert.ok(c.parts[1]!.at > c.parts[0]!.at && c.parts[1]!.at < c.clip.length, q.skill);
    if (q.skill === "steps" || q.skill === "color" || q.skill === "mode") assert.equal(c.parts[0]!.label, q.kind === "pick" ? q.options[q.answer]!.label : "");
  });
});

test("a tune that stops short really does stop next door to home", () => {
  each((q) => {
    if (q.kind !== "tap") return;
    const last = q.score.sing.at(-1)!.d;
    assert.ok([1, 6].includes(last));
  }, ["home"]);
});

test("a chord built by the rule is a triad", () => {
  each((q) => {
    if (q.kind !== "build") return;
    const gap = midiOf(q.answers[1]!) - midiOf(q.root);
    assert.equal(gap, 7);
  }, ["triad"]);
});

test("lessons only ask about things already taught, and mix in earlier ones", () => {
  const taught = new Set<SkillId>();
  let mixed = 0;
  for (const l of LESSONS) {
    taught.add(l.skill);
    if (l.id === "who7") taught.add("back");
    for (const s of l.steps) if (s.do === "ask") {
      assert.ok(taught.has(s.skill), `${l.id} asks ${s.skill} too soon`);
      if (s.skill !== l.skill) mixed++;
    }
    const asks = l.steps.filter((s) => s.do === "ask").length;
    assert.ok(asks >= 5, `${l.id} only asks ${asks}`);
    assert.ok(asks > l.steps.filter((s) => s.do === "tell").length, `${l.id} talks more than it asks`);
    assert.ok(l.steps.every((s) => s.do !== "tell" || s.text.length < 160), l.id);
  }
  assert.equal(LESSONS.length, 40);
  assert.equal(new Set(LESSONS.map((l) => l.id)).size, 40);
  assert.ok(mixed >= 20);
  assert.equal(taught.size, IDS.length);
  for (const u of COURSE) for (const lab of u.labs) assert.ok(LABS.some((x) => x.id === lab), lab);
});

test("lesson sounds all build", () => {
  for (const l of LESSONS) for (const s of l.steps) if (s.do === "tell") {
    const { clip } = s.score!();
    assert.ok(clip.events.length && clip.length < 12, `${l.id} ${clip.length}`);
  }
});

test("questions get harder with a run of right answers and easier after two misses", () => {
  let l: Learner = NEW_LEARNER;
  for (let i = 0; i < 4; i++) l = answered(l, "home", true, "2026-01-01");
  assert.equal(l.known.home!.level, 2);
  l = answered(answered(l, "home", false, "2026-01-01"), "home", false, "2026-01-01");
  assert.equal(l.known.home!.level, 1);
  assert.deepEqual(l.known.home!.first, [1, 1, 1, 1]);
});

test("a skill falls asleep, and the gap grows only when it held after a real wait", () => {
  let l = lookedAfter(NEW_LEARNER, "home", 1, "2026-01-01");
  assert.equal(daysLeft(l.known.home!, "2026-01-01"), 2);
  l = lookedAfter(l, "home", 1, "2026-01-01");
  assert.equal(l.known.home!.box, 1, "cramming the same day doesn't count");
  assert.deepEqual(sleepy(l, "2026-01-02"), []);
  assert.deepEqual(sleepy(l, "2026-01-03"), ["home"]);
  l = lookedAfter(l, "home", 1, "2026-01-03");
  assert.equal(daysLeft(l.known.home!, "2026-01-03"), 7);
  assert.equal(lookedAfter(l, "home", 0.5, "2026-01-10").known.home!.box, 2, "one slip holds it where it is");
  l = lookedAfter(l, "home", 0.3, "2026-01-10");
  assert.equal(daysLeft(l.known.home!, "2026-01-10"), GAPS[1]);
});

test("practice brings sleepy skills first and never the same one twice running", () => {
  let l: Learner = NEW_LEARNER;
  (["home", "pull", "calm", "who3"] as SkillId[]).forEach((s, i) => (l = lookedAfter(answered(l, s, true, `2026-01-0${i + 1}`), s, 1, `2026-01-0${i + 1}`)));
  const round = practiceRound(l, "2026-01-04");
  assert.equal(round[0], "home");
  assert.ok(round.length >= 8);
  round.forEach((s, i) => assert.notEqual(s, round[i + 1]));
  assert.deepEqual(practiceRound(NEW_LEARNER, "2026-01-01"), []);
});

test("days follow the local calendar", () => {
  assert.equal(localDay(new Date(2026, 11, 21, 23, 30)), "2026-12-21");
  assert.equal(daysBetween("2026-03-07", "2026-03-09"), 2);
});

test("a steady lag is the phone, not the person", () => {
  assert.ok(judgeBeat(Array(12).fill(140), 90, 4).right);
  assert.ok(!judgeBeat([0, 0, 0, 0, 0, 0, 0, 0, -60, -120, -180, -230], 90, 4).right);
  assert.match(judgeBeat([0, 0, 0, 0, 0, 0, 0, 0, -90, -130, -160, -180], 90, 4).say, /sped up/);
  assert.match(judgeBeat([0, null, null, null, 0, null, null, null, 0, 0, null, null], 90, 4).say, /went by/);
  assert.ok(judgeEcho([0, 2, 4, 6], [70, 90, 60, 80], 0).right);
  assert.match(judgeEcho([0, 2, 3, 6], [0, 0, null, 0], 0).say, /and" after beat 2/);
  assert.ok(!judgeEcho([0, 2, 4, 6], [0, 0, 0, 0], 2).right);
});

test("every skill belongs to exactly one unit, and checks cover the unit", () => {
  const all = COURSE.flatMap(skillsOf);
  assert.equal(all.length, IDS.length);
  assert.equal(new Set(all).size, IDS.length);
  COURSE.forEach((u, i) => {
    const asked = checkFor(i).map((s) => (s.do === "ask" ? s.skill : "home"));
    assert.equal(asked.length, CHECK_SIZE);
    for (const k of skillsOf(u)) assert.ok(asked.includes(k), `${u.name} check skips ${k}`);
  });
  const last = recital();
  assert.equal(last.length, 20);
  COURSE.forEach((u) => assert.equal(last.filter((s) => s.do === "ask" && skillsOf(u).includes(s.skill)).length, 2));
});

test("the second half's keys match their sounds", () => {
  each((q) => {
    const notes = pitched(q);
    const low = (from: number) => [...new Set(notes.slice(from).map((n) => n.m))].sort((a, b) => a - b);
    if (q.kind === "pick" && q.skill === "quality") {
      const c = low(-3);
      assert.deepEqual([c[1]! - c[0]!, c[2]! - c[0]!], { Major: [4, 7], Minor: [3, 7], Diminished: [3, 6], Augmented: [4, 8] }[q.options[q.answer]!.label]);
    }
    if (q.kind === "pick" && q.skill === "interval") assert.equal({ 2: "Major 2nd", 3: "Minor 3rd", 4: "Major 3rd", 5: "Perfect 4th", 7: "Perfect 5th", 9: "Major 6th", 12: "Octave" }[Math.abs(notes[1]!.m - notes[0]!.m)], q.options[q.answer]!.label);
    if (q.kind === "pick" && q.skill === "bottom") {
      const root = Math.min(...notes.slice(0, 3).map((n) => n.m));
      assert.equal(((Math.min(...notes.slice(-3).map((n) => n.m)) - root) % 12), { Do: 0, Mi: 4, Sol: 7 }[q.options[q.answer]!.label.split(" ")[0]!]);
    }
    if (q.kind === "keys") assert.ok(q.answers.every((m) => m >= q.low && m <= q.high));
    if (q.kind === "pick" && (q.skill === "match" || q.skill === "written")) assert.equal(new Set(q.options.map((o) => (o.staff ?? o.written)!.join())).size, 3);
    if (q.kind === "pick" && q.skill === "match") assert.deepEqual(q.score.sing.map((x) => x.d), q.options[q.answer]!.staff);
    if (q.kind === "pick" && q.skill === "moved") {
      const homes = q.score.sing.filter((x) => !x.also).map((x) => x.at);
      assert.ok(homes.length >= 8);
    }
    if (q.kind === "play" && q.write) assert.deepEqual(q.score.sing.map((x) => x.d), q.line);
    if (q.kind === "compose") assert.ok(answerFor(q).length === 4, "no answer keeps every rule");
  });
});

test("key signatures name the right key", () => {
  const TI = { G: "F", D: "C", A: "G", E: "D" };
  for (let i = 0; i < 200; i++) {
    const q = makeQuestion("signature", 3, rng(i * 31));
    if (q.kind !== "pick") continue;
    const n = q.paper!.sign!;
    const name = q.options[q.answer]!.label.replace(" major", "");
    // Sharps go F C G D, flats go B E A D.
    if (n > 0) assert.equal(TI[name as keyof typeof TI], "FCGD"[n - 1]);
    if (n < -1) assert.equal(name, `${"BEAD"[-n - 2]} flat`);
    if (n === -1) assert.equal(name, "F");
  }
});

test("a skill is only yours after a week away, at the hardest level", () => {
  let l: Learner = NEW_LEARNER;
  for (let i = 0; i < 12; i++) l = answered(l, "home", true, "2026-01-01");
  l = lookedAfter(l, "home", 1, "2026-01-01");
  assert.equal(l.known.home!.level, 3);
  assert.equal(holdOf(l.known.home!), "learning", "a perfect day isn't mastery");
  l = lookedAfter(l, "home", 1, "2026-01-03");
  assert.equal(holdOf(l.known.home!), "steady");
  l = lookedAfter(l, "home", 1, "2026-01-10");
  assert.deepEqual(yours(l), ["home"]);
  assert.equal(heldAWeek(l), 1);
  assert.ok(!readyForRecital(l, 10, 39));
  assert.ok(readyForRecital({ ...l, checks: { 0: "x" } }, 1, 1));
});

/** Somebody who gets p of their questions right and practices every day it's due. */
function student(p: number, seed: number) {
  const r = rng(seed);
  let l: Learner = NEW_LEARNER;
  const day = (n: number) => new Date(Date.UTC(2026, 0, 1 + n)).toISOString().slice(0, 10);
  for (let n = 0; n < 400; n++) {
    const today = day(n);
    const run = (skills: SkillId[]) => {
      const by: Record<string, number[]> = {};
      for (const s of skills) {
        const ok = r() < p;
        l = answered(l, s, ok, today);
        (by[s] ??= []).push(ok ? 1 : 0);
      }
      for (const [s, a] of Object.entries(by)) l = lookedAfter(l, s as SkillId, a.reduce((x, y) => x + y, 0) / a.length, today);
    };
    if (n < 40) run(LESSONS[n]!.steps.flatMap((s) => (s.do === "ask" ? [s.skill] : [])));
    for (let k = 0; k < 3 && sleepy(l, today).length; k++) run(practiceRound(l, today));
    if (n >= 40 && heldAWeek(l) >= IDS.length) return n + 1;
  }
  return Infinity;
}
test("a lesson a day gets a good student to the recital in about two months, and guessing never does", () => {
  const good = [1, 2, 3, 4, 5].map((s) => student(0.88, s));
  console.log("# days to the recital at 88% right:", good.join(", "));
  assert.ok(good.every((d) => d >= 45 && d <= 90), good.join());
  assert.ok([1, 2, 3].every((s) => student(0.4, s) === Infinity));
});
