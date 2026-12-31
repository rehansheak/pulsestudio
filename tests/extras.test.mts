import test from "node:test";
import assert from "node:assert/strict";
import { TRIES, daysPlayed, fiveFor, isDone, markOf, numberFor, shareText, solved } from "../lib/five.ts";
import { BAND, BAR_RHYTHMS, type Bar, chordUnder, renderSong } from "../lib/song.ts";
import { COURSE } from "../lib/course.ts";

const day = (n: number) => new Date(Date.UTC(2026, 11, 29 + n)).toISOString().slice(0, 10);

test("today's five is the same for everyone, different each day, and a real tune", () => {
  const seen = new Set<string>();
  for (let n = 0; n < 730; n++) {
    const line = fiveFor(day(n));
    assert.deepEqual(line, fiveFor(day(n)));
    assert.equal(line.length, 5);
    assert.equal(line[0], 0);
    line.forEach((d, i) => {
      assert.ok(d >= 0 && d <= 7);
      if (i) assert.ok(d !== line[i - 1] && Math.abs(d - line[i - 1]!) <= 4);
    });
    if (n && n % 1 === 0) assert.notDeepEqual(line, fiveFor(day(n - 1)));
    seen.add(line.join());
  }
  assert.ok(seen.size > 300, `only ${seen.size} tunes in two years`);
  assert.equal(numberFor("2026-12-29"), 1);
  assert.equal(numberFor("2027-01-01"), 4);
});

test("marks say hit, next door, or further, and the share text never gives the tune away", () => {
  assert.deepEqual([markOf(3, 3), markOf(4, 3), markOf(2, 3), markOf(6, 3)], ["hit", "near", "near", "far"]);
  const line = fiveFor("2027-01-01");
  const miss = [0, ...line.slice(1).map((d) => (d ? d - 1 : 1))];
  const text = shareText("2027-01-01", [miss, line], "https://example.test");
  assert.match(text, /^Doremigos, tune 4\. Found it by ear on try 2\.\n([⬆⬇]️ ){3}[⬆⬇]️\n🎵 🎵 🎵 🎵\nhttps/u);
  assert.ok(solved(line, line) && isDone([line], line) && !isDone([miss], line));
  assert.ok(isDone(Array(TRIES).fill(miss), line));
  assert.match(shareText("2027-01-01", Array(TRIES).fill(miss), "x"), /It got away from me/);
  assert.equal(daysPlayed({ days: { a: [], b: [] } }), 2);
});

const bars = (n: number): Bar[] => Array.from({ length: n }, (_, i) => ({ lesson: `l${i}`, notes: [i % 8, (i * 3) % 8, (i * 5) % 8, (i + 2) % 8], r: i % BAR_RHYTHMS.length }));

test("the song grows a bar at a time and every finished unit adds someone to the band", () => {
  assert.equal(BAND.length, COURSE.length);
  assert.ok(BAR_RHYTHMS.every((r) => r.length === 4));
  const song = bars(40);
  let before = 0;
  for (let u = 1; u <= 10; u++) {
    const s = renderSong(song, u);
    const size = u === 6 ? before + 1 : s.clip.events.length;
    assert.ok(size > before, `unit ${u} added nothing`);
    if (u !== 6) before = s.clip.events.length;
  }
  assert.notDeepEqual(renderSong(song, 5).clip.events, renderSong(song, 6).clip.events);
  const { clip, sing } = renderSong(song, 10);
  assert.ok(clip.length > 60 && clip.length < 110, `${clip.length}`);
  assert.equal(sing.length, 41 * 4);
  for (const e of clip.events) {
    assert.ok(e.at >= 0 && e.at < clip.length);
    if ("freq" in e.sound) {
      const m = 69 + 12 * Math.log2(e.sound.freq / 440);
      assert.ok(m > 35 && m < 87, `${e.sound.kind} ${m}`);
    }
  }
  assert.equal(renderSong([], 3).clip.events.length, 0);
});

test("the chord under a bar fits it, and the song starts and ends at home when it can", () => {
  assert.equal(chordUnder([0, 2, 4, 0], "first"), 0);
  assert.equal(chordUnder([4, 6, 1, 4], "middle"), 4);
  assert.equal(chordUnder([3, 5, 0, 3], "middle"), 3);
  assert.equal(chordUnder([4, 2, 1, 0], "last"), 0);
});
