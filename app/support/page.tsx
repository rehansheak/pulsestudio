import type { Metadata } from "next";
import Contact from "@/components/Contact";
import { APP_NAME } from "@/lib/brand";

export const metadata: Metadata = { title: `Help, ${APP_NAME}` };

const ANSWERS = [
  ["I can't hear anything", "Turn the volume up while a sound is playing, and check that headphones aren't connected in another room. In a web browser, an iPhone's silent switch also mutes the sound."],
  ["My taps come out late, but I'm on the beat", "Bluetooth headphones play sound a moment after the phone sends it. Use the phone's speaker or wired headphones for the Beat lab."],
  ["I'm out of storage. Will I lose my tunes?", "If you use Offload App in the iPhone's settings, your tunes stay on the phone and come back with the app. If you delete the app, they're gone. A tune takes up about as much room as a few text messages."],
  ["Can I move my tunes to a new phone?", "There's no account, so they don't sync. An iPhone backup restored to the new phone may bring them along. You can also share any tune as a sound file from the Book."],
  ["How do I start over?", "Open Ear, scroll to Settings and choose “Erase everything.”"],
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
