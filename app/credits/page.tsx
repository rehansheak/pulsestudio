import type { Metadata } from "next";
import Link from "next/link";
import { APP_NAME } from "@/lib/brand";

export const metadata: Metadata = { title: `Credits, ${APP_NAME}` };

const SOUND_CREDITS = [
  {
    title: "Piano",
    detail: "University of Iowa Electronic Music Studios, Musical Instrument Samples. A Steinway B grand, recorded by Lawrence Fritts. The studio states the samples may be downloaded and used without restriction. Converted from AIFF to mono MP3 and faded for the browser.",
    href: "https://theremin.music.uiowa.edu/MISpiano.html",
  },
  {
    title: "Woodblock and clave",
    detail: "University of Iowa MIS hand percussion, mf. Same unrestricted-use statement. Converted to MP3.",
    href: "https://theremin.music.uiowa.edu/MIShandpercussion.html",
  },
  {
    title: "Hi-hat",
    detail: "University of Iowa MIS cymbals, hi-hat normal mf. Converted to MP3.",
    href: "https://theremin.music.uiowa.edu/MIScymbals.html",
  },
  {
    title: "Bass drum and snare",
    detail: "Versilian Community Sample Library, by Sam Gossner and Versilian Studios. Released into the public domain with CC0. Trimmed and converted to MP3.",
    href: "https://github.com/sgossner/VCSL",
  },
  {
    title: "Violin, flute, and marimba",
    detail: "University of Iowa MIS. Violin arco, flute with vibrato, and marimba yarn mallets. Converted to MP3 and split into single notes.",
    href: "https://theremin.music.uiowa.edu/mis.html",
  },
];

export default function CreditsPage() {
  return (
    <main>
      <article className="reading">
        <h1 className="title">Credits</h1>
        <p className="head">Made by Rehan Sheak.</p>
        <p>Every sound in the app is a recording of a real instrument.</p>
        {SOUND_CREDITS.map((item) => (
          <section key={item.title}>
            <h2><a href={item.href}>{item.title}</a></h2>
            <p>{item.detail}</p>
          </section>
        ))}
        <h2>Twelve labs</h2>
        <p>
          Mozart wrote twelve variations on &ldquo;Ah vous dirai-je, Maman,&rdquo; an old French song. That&rsquo;s why there are
          twelve labs, and it&rsquo;s the tune you get from &ldquo;Use one you know.&rdquo;
        </p>
        <h2>Lettering</h2>
        <p>Archivo, by Omnibus-Type. The clefs, sharp and flat are from Bravura, by Steinberg. Both use the SIL Open Font License.</p>
        <h2>Code</h2>
        <p>Built with React, Next.js and Capacitor. <Link href="/licenses">Read the licenses</Link>.</p>
        <h2>Thank you</h2>
        <p>
          The lessons, characters and icon were made for {APP_NAME}. The people, schools and companies named here
          didn&rsquo;t make this app and don&rsquo;t sponsor it. Their names and trademarks belong to them.
        </p>
        <p>&copy; 2026 Rehan Sheak</p>
      </article>
    </main>
  );
}
