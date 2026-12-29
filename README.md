# PulseStudio

Draw a tune with your finger. Then learn music theory by changing it.

Live site: [https://pulsestudio-pi.vercel.app](https://pulsestudio-pi.vercel.app)

Most theory apps teach with their own examples. Here the example is a two-bar tune you made. Each of the twelve
labs changes one thing about it, tells you what that did to *your* notes, tests whether you can hear it, and
keeps your version. After twelve you have a set of variations that plays from start to end.

Twelve because of Mozart, who wrote twelve variations on "Ah vous dirai-je, Maman". It's the tune on the app icon.

## The screens

- **Today:** your tune, the next lab, a new rule to write by each day, and now and then a tune from weeks ago.
- **Labs:** Beat, Speed, Ending, Leaps, Mood, Chords, Second voice, Swing, Loudness, Instruments, Shapes, By heart.
- **Book:** every tune you've written. Play the whole piece, or share it as a sound file.
- **Ear:** a listening test that isn't about your tune, so you can see whether the labs carry over.

## How it's drawn

A tune is a skyline. Height is pitch in half steps, width is time. The picture and the sound both come from
`render()` in `lib/tune.ts`, so what you see is what you hear. Each tune gets two colours. White means one thing
everywhere: this is what you changed.

## Run it

```bash
npm install
npm run dev
npm test          # the theory, the questions, the timing and the colours
npm run build
```

Next.js with static export, TypeScript, and the Web Audio API playing recorded instruments. The iPhone app is a
Capacitor project in `ios/`. See [RELEASE_IOS.md](./RELEASE_IOS.md) for getting it onto the App Store.

| File | What it does |
|---|---|
| `lib/tune.ts` | Tunes, the twelve kinds of change, chords, voices, and turning it all into sound |
| `lib/explain.ts` | The sentences that say what your choice did |
| `lib/ear.ts` | Listening questions made from your own tune |
| `lib/daily.ts` | The daily rules, and how each one is checked |
| `lib/keep.ts` | Saving that survives a full iPhone |

## Limits

- Tunes are two bars of eighth notes in 4/4, written in C.
- Violin and flute come from two or three recorded notes shifted in pitch, so they sound less natural far from A.
- Loudness changes volume only. One recording per piano note can't show how a harder strike changes the tone.
- Bluetooth headphones add a delay the app can't measure, so use the speaker for the Beat lab.
- No accounts and no syncing. It doesn't listen through the microphone.

Sounds are credited in [CREDITS.md](./CREDITS.md). Changes are in [CHANGELOG.md](./CHANGELOG.md).
