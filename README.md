# PulseStudio

Learn how music works by ear, from the first note to reading a line you've never heard.

Live site: [https://pulsestudio-pi.vercel.app](https://pulsestudio-pi.vercel.app)

The seven notes are characters, and each one acts out what it does. Do has a roof because it's home. Ti strains
toward do. Mi just rests. You learn who they are by hearing where they want to go.

## The screens

- **Learn:** twenty lessons in five units: Home, Beat, Steps, Chords, Reading. The first launch opens lesson one, with no menu.
- **Practice:** skills fall asleep when you leave them alone. A short mixed round wakes up the ones that are due.
- **Tunes:** draw a tune with your finger and change it in twelve labs. Every version is kept and can be shared as sound.
- **You:** your first four answers for each skill next to your latest eight.

## How it teaches

Each choice below comes from research on learning, or on learning music. The studies support the method. They
aren't about this app, which nobody has tested yet.

| What the app does | Why |
|---|---|
| Asks before it explains | Trying a problem first helped in a review of 53 studies ([Sinha & Kapur 2021](https://doi.org/10.3102/00346543211019105)). It went the other way for young children |
| Says why after every answer, and plays yours beside the real one | Feedback that explains did about twice as well as right or wrong alone across 435 studies ([Wisniewski 2020](https://doi.org/10.3389/fpsyg.2019.03087)) |
| Teaches notes by their pull toward home | Students do better at hearing notes in a key than as bare distances, and need both ([Lake 1993](https://doi.org/10.71156/2994-7073.1054)) |
| Mixes earlier skills into every lesson | Mixed interval practice matched or beat blocks for beginners, who felt it was worse ([Wong 2020](https://doi.org/10.1177/0305735620922595)) |
| Brings each skill back after 2, 7, 16, 35 and 80 days | Three weeks later, music students recalled 30 to 34 correct notes of a melody after spread-out lessons, and 19 after back-to-back ones ([Katz & Wiseheart 2025](https://doi.org/10.1177/03057356251401906)) |
| Gets harder after four right in a row, easier after two misses | Models learn fastest near 85% right ([Wilson 2019](https://doi.org/10.1038/s41467-019-12552-4)). That was computer simulation, so it's a rough guide |

No points, streaks or lives. The score is whether you can hear it.

## Run it

```bash
npm install
npm run dev
npm test          # the course, the questions, the review schedule, the theory and the timing
npm run build
```

Next.js with static export, TypeScript, and the Web Audio API playing recorded instruments. The iPhone app is a
Capacitor project in `ios/`. See [RELEASE_IOS.md](./RELEASE_IOS.md) for getting it onto the App Store.

| File | What it does |
|---|---|
| `lib/course.ts` | The twenty lessons, in order, as plain data |
| `lib/skills.ts` | Makes every question. The answer always comes from the sound it built |
| `lib/mastery.ts` | Levels, and when each skill should come back |
| `components/lesson/` | The note characters, the stage, and the lesson player |
| `lib/tune.ts` | Tunes, the twelve kinds of change, chords, voices, and turning it all into sound |
| `lib/explain.ts` | The sentences that say what your choice did |
| `lib/ear.ts` | Listening questions in the labs, made from your own tune |
| `lib/daily.ts` | The daily rules, and how each one is checked |
| `lib/keep.ts` | Saving that survives a full iPhone |

## Limits

- The course covers major and minor, common chords, simple rhythm and the treble clef. No bass clef, key signatures or sixteenth notes yet.
- It hasn't been tried with learners, so there's no evidence yet that it works better than anything else.
- Tunes are two bars of eighth notes in 4/4, written in C.
- Violin and flute come from two or three recorded notes shifted in pitch, so they sound less natural far from A.
- Loudness changes volume only. One recording per piano note can't show how a harder strike changes the tone.
- Bluetooth headphones add a delay the app can't measure, so use the speaker when you tap.
- No accounts and no syncing. It doesn't listen through the microphone.

Sounds are credited in [CREDITS.md](./CREDITS.md). Changes are in [CHANGELOG.md](./CHANGELOG.md).
