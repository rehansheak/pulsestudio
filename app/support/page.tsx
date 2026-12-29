import type { Metadata } from "next";
import Contact from "@/components/Contact";
import { APP_NAME } from "@/lib/brand";

export const metadata: Metadata = { title: `Help, ${APP_NAME}` };

const ANSWERS = [
  ["I can't hear anything", "Turn the volume up while a sound is playing, and check that headphones aren't connected in another room. In a web browser, an iPhone's silent switch also mutes the sound."],
  ["My taps come out late, but I'm on the beat", "Bluetooth headphones play sound a moment after the phone sends it. Use the phone's speaker or wired headphones when you tap a beat."],
  ["I'm out of storage. Will I lose my progress?", "If you use Offload App in the iPhone's settings, your progress, your song and your tunes stay on the phone and come back with the app. If you delete the app, they're gone."],
  ["Can I move my tunes to a new phone?", "There's no account, so they don't sync. An iPhone backup restored to the new phone may bring them along. You can also share any tune as a sound file from Tunes."],
  ["Why did a skill fall asleep?", "That's how the app decides when to bring something back. Each time you get it right after a gap, it stays awake longer: a couple of days, then a week, then a few."],
  ["What does it take to finish?", "All 40 lessons, all ten checks, and every skill still there a week later. Then the recital opens: twenty questions at the hardest level, 17 to pass. There's no limit on tries."],
  ["Do I lose anything if I miss a day?", "No. The app counts the days you've played and never takes one away. A skill may fall asleep, and one right answer wakes it."],
  ["Do I have to go in order?", "No, but each lesson leans on the ones before it. Tap a later one and you can open it anyway."],
  ["How do I start over?", "Open You, scroll to Settings and choose “Erase everything.”"],
];

export default function SupportPage() {
  return (
    <main>
      <article className="reading">
        <h1 className="title">Help</h1>
        {ANSWERS.map(([q, a]) => (
          <section key={q}>
            <h2>{q}</h2>
            <p>{a}</p>
          </section>
        ))}
        <h2>Something else</h2>
        <Contact />
      </article>
    </main>
  );
}
