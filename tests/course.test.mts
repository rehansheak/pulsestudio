import test from "node:test";
import assert from "node:assert/strict";
import { COURSE, LESSONS } from "../lib/course.ts";
import { GAPS, NEW_LEARNER, answered, daysLeft, lookedAfter, practiceRound, sleepy, type Learner } from "../lib/mastery.ts";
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
  q.kind === "pick" ? [q.answer] : q.kind === "tap" ? [q.answers[0]!] : q.kind === "build" ? q.answers : q.kind === "slots" ? q.chords : q.kind === "place" ? [q.note] : q.kind === "play" ? q.line : [1];
const wrongOf = (q: Question): number[] =>
  q.kind === "pick" ? [q.answer === 0 ? 1 : 0]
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
  assert.equal(LESSONS.length, 20);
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
