import assert from "node:assert/strict";
import { test } from "node:test";
import { matchTaps } from "../lib/timing.ts";

const round = (a: (number | null)[]) => a.map((x) => (x === null ? null : Math.round(x)));

test("early taps are negative, late taps are positive, and neither is favoured", () => {
  assert.deepEqual(round(matchTaps([10, 10.5, 11], [9.98, 10.52, 11])), [-20, 20, 0]);
});

test("one tap cannot count for two notes", () => {
  assert.deepEqual(round(matchTaps([1, 1.1], [1.04])), [40, null]);
});

test("a tap goes to the note it is closest to, even if another note comes first", () => {
  assert.deepEqual(round(matchTaps([1, 1.28], [1.05, 1.2])), [50, -80]);
});

test("silence and far away taps count for nothing", () => {
  assert.deepEqual(matchTaps([1, 2], []), [null, null]);
  assert.deepEqual(matchTaps([1, 2], [1.5]), [null, null]);
});
