import type { Metadata } from "next";
import Contact from "@/components/Contact";
import { APP_NAME } from "@/lib/brand";

export const metadata: Metadata = { title: `Privacy, ${APP_NAME}` };

export default function PrivacyPage() {
  return (
    <main>
      <article className="reading">
        <h1 className="title">Privacy</h1>
        <p>Last changed December 29, 2026.</p>
        <p className="head">{APP_NAME} doesn&rsquo;t collect anything about you.</p>
        <p>
          There are no accounts, ads, trackers or analytics. The app never asks for your name, your location or your
          microphone.
        </p>
        <h2>What stays on your device</h2>
        <p>
          Your progress, answers, song, tunes and settings are saved on your own phone or in your own browser so the app
          can pick up where you left off. They aren&rsquo;t sent to us or to anyone else.
        </p>
        <p>
          To erase them, open You, scroll to Settings and choose &ldquo;Erase everything.&rdquo; Deleting the app also
          removes them. If you back up your phone, your backup may include them. When you share a tune, the sound file
          goes only where you send it.
        </p>
        <h2>Reminders</h2>
        <p>
          The iPhone app can remind you once a day. It&rsquo;s off until you turn it on. The reminder is set on
          your phone and doesn&rsquo;t go through a server.
        </p>
        <h2>The website</h2>
        <p>
          The web version is hosted by Vercel, which handles your internet address to deliver the pages, as every web
          host does. The iPhone app carries everything inside it and works with no connection.
        </p>
        <h2>Children</h2>
        <p>Because nothing is collected from anyone, nothing is collected from children.</p>
        <h2>Questions</h2>
        <Contact />
      </article>
    </main>
  );
}
