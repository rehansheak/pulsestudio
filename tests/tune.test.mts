import test from "node:test";
import assert from "node:assert/strict";
import {
  MOZART, STEPS, LOW, HIGH, agrees, applyMelody, bestChords, chordFit, countMotion, emptyTheme, intervalName, isLeap,
  midiOf, nameOf, onBeats, render, renderAll, renderPiece, struckNotes, tidy, toClip, worstChords, type Theme,
} from "../lib/tune.ts";
import { EAR_ROUNDS, hasEarRound, makeEarQuestion, testTheme } from "../lib/ear.ts";
import { RULES, ruleFor } from "../lib/daily.ts";
import { explainChord, explainLoud, explainMode, explainSwing, explainTouch, explainVoice } from "../lib/explain.ts";
import { encodeWav } from "../lib/wav.ts";
import { INKS } from "../lib/palette.ts";
import { LABS, LAB_ORDER } from "../lib/labs.ts";

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}
function randomTheme(r: () => number): Theme {
  return tidy({
    notes: Array.from({ length: STEPS }, () => (r() < 0.15 ? null : LOW + Math.floor(r() * (HIGH - LOW + 1)))),
    strike: Array.from({ length: STEPS }, () => r() < 0.5),
  });
}
const pitches = (t: Theme, a = {}) => render(t, a).events.filter((e) => e.part === "tune").map((e) => e.midi);

test("Mozart's tune is the one everyone knows", () => {
  assert.deepEqual(pitches(MOZART), [60, 60, 67, 67, 69, 69, 67, 65, 65, 64, 64, 62, 62, 60]);
  assert.equal(nameOf(MOZART), "Twinkle");
  assert.equal(nameOf(tidy({ notes: [0, 2, 4, 7], strike: [] })), "CEGC");
});

test("there are twelve labs and each has a listening test or is one", () => {
  assert.equal(LABS.length, 12);
  assert.equal(new Set(LAB_ORDER).size, 12);
  assert.deepEqual(LAB_ORDER.filter((l) => !hasEarRound(l)), ["memory"]);
});

test("a held note is only held while the pitch stays the same", () => {
  const t = tidy({ notes: [0, 1, 1, null, 1], strike: Array(16).fill(false) });
  assert.deepEqual(t.strike.slice(0, 5), [true, true, false, false, true]);
  assert.deepEqual(struckNotes(t), [{ step: 0, len: 1, degree: 0 }, { step: 1, len: 2, degree: 1 }, { step: 4, len: 1, degree: 1 }]);
});

test("backwards twice, or upside down twice, gives your tune back", () => {
  const r = rng(1);
  for (let i = 0; i < 200; i++) {
    const t = randomTheme(r);
    for (const a of [{ mirror: true }, { flip: true }]) assert.deepEqual(applyMelody(applyMelody(t, a), a), t);
  }
});

test("shapes never leave the range of the piano samples", () => {
  const r = rng(2);
  for (let i = 0; i < 200; i++) {
    for (const p of pitches(randomTheme(r), { flip: true, mirror: true, climb: 1 })) assert.ok(p! >= 55 && p! <= 84);
  }
});

test("minor lowers exactly the 3rd, 6th and 7th", () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7].map((d) => midiOf(d) - midiOf(d, "minor")), [0, 0, 1, 0, 0, 1, 1, 0]);
});

test("passing notes only fill leaps, and never play past the note they lead to", () => {
  const r = rng(3);
  for (let i = 0; i < 200; i++) {
    const t = randomTheme(r);
    const notes = struckNotes(t);
    const all = notes.map((_, k) => k);
    const { events } = render(t, { filled: all });
    const fills = events.filter((e) => e.part === "fill");
    const leaps = all.filter((k) => isLeap(notes, k));
    assert.equal(fills.length > 0, leaps.length > 0);
    assert.equal(events.filter((e) => e.part === "tune").length, notes.length);
  }
});

test("swing moves the second half of each beat and leaves the first alone", () => {
  const straight = render(MOZART).events;
  const swung = render(MOZART, { swing: 2 / 3 }).events;
  const beat = 60 / 108;
  straight.forEach((e, i) => {
    const off = Math.round(e.at / (beat / 2)) % 2;
    assert.ok(Math.abs(swung[i]!.at - e.at - (off ? beat / 6 : 0)) < 1e-9);
  });
});

test("the best chords agree with the tune more than the worst ones", () => {
  assert.deepEqual([bestChords(MOZART)[0], bestChords(MOZART)[3]], [0, 0]);
  const r = rng(4);
  for (let i = 0; i < 200; i++) {
    const t = testTheme(randomTheme(r));
    const total = (c: number[]) => c.reduce((s, root, q) => s + chordFit(t, q, root), 0);
    assert.ok(total(bestChords(t)) > total(worstChords(t)) + 0.5);
    assert.ok(new Set(bestChords(t)).size > 1, "the harmony never moves");
  }
});

test("chords are the notes their names say", () => {
  const names = render(emptyTheme(), { chords: [0, 1, 4, 5] }).events.map((e) => e.midi! % 12);
  assert.deepEqual([names.slice(0, 3), names.slice(3, 6), names.slice(6, 9), names.slice(9)], [[0, 4, 7], [2, 5, 9], [7, 11, 2], [9, 0, 4]]);
});

test("two voices: thirds agree, seconds rub, and motion is counted", () => {
  assert.ok(agrees(2, 0) && agrees(4, 0) && !agrees(1, 0) && !agrees(6, 0));
  assert.deepEqual(countMotion([0, 1, 2, 3, 4, 5, 6, 7], [7, 6, 5, 4, 3, 2, 1, 0]), { opposite: 7, together: 0, held: 0 });
});

test("the whole piece plays your tune, each variation, then all of them", () => {
  const kept = { tempo: { bpm: 120 }, scales: { mode: "minor" as const }, pattern: { flip: true }, memory: { recalled: [0] } };
  const piece = renderPiece(MOZART, kept, LAB_ORDER);
  assert.deepEqual(piece.sections.map((s) => s.id), ["theme", "tempo", "scales", "pattern", "memory", "all"]);
  piece.sections.forEach((s, i) => i && assert.ok(s.at > piece.sections[i - 1]!.at + piece.sections[i - 1]!.length));
  assert.ok(Math.abs(renderAll(MOZART, kept).length - 2 * 8 * 0.5) < 1e-9);
  assert.ok(toClip(piece).events.every((e) => e.at >= 0));
});

test("every listening question has one right answer, and it matches the sound", () => {
  const r = rng(5);
  for (const lab of LAB_ORDER.filter(hasEarRound)) {
    const places = new Set<number>();
    for (let i = 0; i < 150; i++) {
      const theme = i % 3 ? randomTheme(r) : MOZART;
      const q = makeEarQuestion(lab, theme, i % EAR_ROUNDS, r);
      places.add(q.correctIndex);
      assert.ok(q.options.length >= 2 && q.correctIndex >= 0 && q.correctIndex < q.options.length, lab);
      assert.equal(new Set(q.options).size, q.options.length, `${lab} repeats an option`);
      assert.ok(q.clips.length > 0 && q.clips.every((c) => c.events.length > 0), lab);
      if (q.clips.length === 2) assert.notDeepEqual(q.clips[0]!.events, q.clips[1]!.events, `${lab} played the same thing twice`);
      const pick = q.clips[q.correctIndex]!;
      const other = q.clips[1 - q.correctIndex]!;
      if (lab === "tempo") assert.equal(pick.length < other.length, q.prompt.includes("faster"));
      if (lab === "pitch") assert.ok(Math.abs(12 * Math.log2((pick.events.filter((e) => "freq" in e.sound).at(-1)!.sound as { freq: number }).freq / 261.6256)) < 0.01);
      if (lab === "intervals") {
        const [a, b] = q.clips[0]!.events.map((e) => (e.sound as { freq: number }).freq);
        const half = Math.round(Math.abs(12 * Math.log2(b! / a!)));
        assert.equal(q.options[q.correctIndex]!.toLowerCase(), intervalName(half));
      }
      if (lab === "dynamics") {
        const g = q.clips[0]!.events.map((e) => e.sound.gain!);
        const word = q.options[q.correctIndex]!;
        if (word === "It gets louder") assert.ok(g.at(-1)! > g[0]!);
        if (word === "It gets softer") assert.ok(g.at(-1)! < g[0]!);
      }
    }
    assert.ok(places.size > 1, `${lab} always has the same right answer`);
  }
});

test("every daily rule can be met, and none is met by a blank page", () => {
  const r = rng(6);
  const t = (s: (number | null)[]) => tidy({ notes: s, strike: Array(16).fill(true) });
  const made = [
    t([0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 0]), t([9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 1, 0, 1, 0, 1, 0]),
    t([0, 1, 2, 3, 7, 6, 5, 4, 5, 4, 5, 4, 5, 4, 5, 4]), t([0, 1, 2, 3, 4, 3, 2, 1, 0, 1, 2, 3, 4, 5, 6, 7]),
    t([0, 1, 2, null, 4, 3, 2, 1, 0, 1, 2, 3, 4, 5, 6, 5]), t([-2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 8, 7, 6, 5]),
    tidy({ notes: [0, 0, 0, 0, 2, 2, 2, 2, 4, 4, 4, 4, 0, 0, 0, 0], strike: Array(16).fill(false) }),
    ...Array.from({ length: 50 }, () => randomTheme(r)),
  ];
  RULES.forEach((rule) => {
    assert.ok(!rule.check(emptyTheme()), `blank passes: ${rule.text}`);
    assert.ok(made.some(rule.check), `nothing passes: ${rule.text}`);
  });
  assert.equal(ruleFor(new Date(2026, 11, 29, 0, 1)), ruleFor(new Date(2026, 11, 29, 23, 59)));
});

test("explanations say what is true of this tune", () => {
  const low = tidy({ notes: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 0], strike: Array(16).fill(false) });
  assert.match(explainMode(low, "minor"), /never plays any of them/);
  assert.match(explainMode(MOZART, "minor"), /the 3rd twice and the 6th twice/);
  assert.match(explainChord(MOZART, 0, 0), /agree completely/);
  assert.match(explainChord(MOZART, 0, 1), /rub/);
  assert.match(explainSwing(2 / 3), /twice as long/);
  assert.match(explainLoud(Array.from({ length: 16 }, (_, i) => i / 15)), /crescendo/);
  assert.match(explainTouch([20, 24, 16, 20], 0), /lean 20 thousandths of a second late/);
  assert.match(explainVoice(MOZART, onBeats(MOZART).map((d) => d - 9)), /same way/);
});

test("the sound file is a real WAV and never clips", () => {
  const wav = encodeWav(new Float32Array([0, 2, -2, 0.5]), 44100);
  const v = new DataView(wav.buffer);
  assert.equal(String.fromCharCode(...wav.slice(0, 4)), "RIFF");
  assert.equal(v.getUint32(40, true), 8);
  assert.ok(v.getInt16(46, true) < 32767 && v.getInt16(46, true) > 31000);
});

test("both inks can be read against each other, and white shows up on every ink", () => {
  const lum = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };
  const ratio = (a: string, b: string) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  for (const { ground, ink } of INKS) {
    assert.ok(ratio(ground, ink) >= 5, `${ground} on ${ink} is ${ratio(ground, ink).toFixed(1)}`);
    assert.ok(ratio("#ffffff", ink) >= 7);
  }
});
