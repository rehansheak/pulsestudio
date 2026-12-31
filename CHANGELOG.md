# Changelog

## December 31, 2026

- New name: Doremigos, from do-re-mi and amigos. It was PulseStudio. Saved progress carries over.
- New bass drum and snare, from a public-domain library. They also start right on the beat. The old bass drum file began with a fifth of a second of quiet.
- Fixed: the iPhone app loaded no sounds at all. Every push now checks that a simulated iPhone has all of them.
- Today's five gives five tries. What you share is notes and arrows.
- The licenses for the free code and lettering are in the app, under Credits.

## December 29, 2026, third pass

**A course you can finish**
- Twenty more lessons: Keys, Groove, Distance, Color and Make. Forty in all, covering 39 skills.
- Each unit ends in a check: ten questions, no help, eight to pass.
- A skill is yours once it has held for a week and you can do it at the hardest level. When all of them have, the recital opens.
- New kinds of question: find a key on a piano, read bass clef and key signatures, write down what you hear, choose the chords, finish a phrase.

**Things that stay yours**
- A song that gains one bar per lesson and one band member per check. You can name it, play it and share it.
- Today's five, a daily tune to find by ear, with a result you can paste anywhere.
- The app counts days played and never resets it. There is no streak.
- One reminder, offered once after the first lesson and tied to something you already do each day.

**Fuller screens**
- The notes fill the space they stand in, on any size of phone. A sun climbs as the lesson goes on.
- Ten skies, one per unit. Rhythms and written notes have faces.
- Short phones hide the options you didn't pick, so the picture has room.

## December 29, 2026, second pass

**It teaches now**
- A guided course of twenty lessons: Home, Beat, Steps, Chords, Reading. The first launch opens lesson one.
- Every lesson asks before it explains, says why after every answer, and plays your answer beside the right one.
- Questions you miss come back at the end. Skills come back days later in Practice, in a mixed round, just before you'd lose them.
- You shows your first answers next to your latest ones.

**The notes are characters**
- Do, re, mi, fa, sol, la and ti each have a shape and a manner that match what they do. You can poke them, slide along them, and guess who's singing with the lights off.
- You can tap a beat, copy a rhythm, build a chord, put chords in order, drag notes onto a staff, and play a line back.

**Moved and removed**
- The menu is Learn, Practice, Tunes and You. The labs, the book and the daily rule are all in Tunes.
- The separate listening test and its area scores are gone. Practice does that job on what you've learned.
- New icon and launch screen.

## December 29, 2026

**One tune, twelve labs**
- You draw a tune first. Every lab now works on that tune, changes one thing, explains what happened to your own notes, and keeps the result.
- Each lab ends with five listening questions made from your tune. By heart is a memory test already, so it has none.
- The Book holds every tune. A finished one plays as a whole piece and can be shared as a sound file.
- A rule to write by each day, and older tunes that come back later.

**New look**
- The paper, photographs and tape are gone. Your tune is drawn as a skyline in two colours, and white marks what you changed.
- The bottom menu is solid and on every screen: Today, Labs, Book, Ear.
- Levels, marks, seasons and "sound identity" are gone. They measured time spent, not hearing.

**Your work is safe on a full phone**
- iOS can clear a web view's storage when space runs low. Everything is now also saved where iOS leaves it alone, and put back when the app opens.
- What the app has to carry went from 9.7 MB of sounds and pictures to 2.3 MB.

**iPhone project**
- New icon and launch screen. iPhone only and upright for the first version.
- GitHub builds the app on a Mac after every push, and can send it to App Store Connect.

## December 21, 2026, second pass

**The listening test was wrong, so it is new**
- The "minor chord" was a diminished chord. Two questions about chord progressions played the same clips whatever they asked. Several drum questions could be answered from the wording alone.
- Every question is now generated, its answer comes from the sound itself, and the right choice moves around. You must listen before you can answer.
- The tapping question checks steadiness as well as average speed.

**Scores that mean something**
- Lab quizzes counted only right answers, so anyone who kept clicking scored 90 or more. They now count first tries.
- Lab suggestions could put your strongest area first. Fixed.
- A weekly check no longer pulls down areas it did not ask about.
- Open but idle tabs no longer earn practice minutes.
- Streaks follow your own calendar day. They used to roll over at 6 PM Central in winter.

**Labs**
- Dynamics Lab never changed the volume, only the length of the note, and its quiz gave the answer away on screen. Rebuilt around a reference note.
- Pattern Lab plays on the audio clock, reacts to edits and tempo while playing, and stops when you leave. "Four on the floor" now has four kicks.
- Scales Lab quiz froze after one wrong answer. Fixed. "A Minor" started on C, so it is now called C Minor.
- Sound Design Lab draws the real waveform. The old one was a made-up curve.
- Memory Lab shows the right notes after a miss.
- Harmony Lab adds a bass note and stops its loop when you leave.

**Everywhere**
- Works offline after a first visit. The old service worker never saved anything.
- You can zoom the page on a phone. Tips and paper scraps no longer cover titles and buttons, and pale text is darker.
- Profile text describes what was measured and makes no claims about talent.
- Removed five unused files, including one with a made-up streak.

## December 21, 2026

**Rhythm Lab, rebuilt**
- Beats now run on the audio clock instead of a page timer, so they do not drift.
- Taps are compared with the nearest beat. Before, a tap slightly early was marked "off".
- You see how early or late each tap was in milliseconds, plus your average lean and steadiness.
- "Copy a rhythm" now plays a pattern, listens to yours, and scores it. Extra taps count against you.
- The "Eighth Notes" pattern was really sixteenth notes. Fixed.

**Fairness fixes in other labs**
- Interval Lab no longer shows the answer in the height of its bars.
- Pitch Lab's "Find the Note" no longer prints the note you are meant to find.
- Groove quiz: "Shuffle" used to appear only when it was the answer. Wrong options are now random.
- Tempo Lab gives one reward per round, not one per tap.
- The pretest needs your tempo within 10% to count as correct. It used to accept 30%.

**Everywhere you tap**
- Taps register on press instead of release.
- Clicks and grooves stop when you leave the page.

**Under the hood**
- `lib/timing.ts` holds the scoring rules with unit tests. Run `npm test`.
