"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { clearLearner } from "@/lib/learner";
import { APP_STORE_ID } from "@/lib/brand";
import { rereadExtras } from "@/lib/kept";
import { feelBeat, isNative, reminderTime, setFeelBeat, setReminder } from "@/lib/native";
import { clearBook } from "@/lib/tunes";

function Switch({ on, onChange, title, children }: { on: boolean; onChange: (on: boolean) => void; title: string; children: ReactNode }) {
  return (
    <button className="choice" role="switch" aria-checked={on} aria-pressed={on} onClick={() => onChange(!on)} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 14, width: "100%" }}>
      <span>{title}<small>{children}</small></span>
      <span aria-hidden>{on ? "On" : "Off"}</span>
    </button>
  );
}

export default function AppSettings({ onCleared }: { onCleared: () => void }) {
  const [native, setNative] = useState(false);
  const [feel, setFeel] = useState(true);
  const [time, setTime] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    setNative(isNative());
    setFeel(feelBeat());
    setTime(reminderTime());
  }, []);

  const change = async (next: string | null) => {
    setNote("");
    try {
      if (await setReminder(next)) setTime(next);
      else setNote("Notifications are off for this app. You can turn them on in the iPhone's Settings.");
    } catch {
      setNote("That didn't save. Try again.");
    }
  };

  return (
    <section style={{ marginTop: 44 }} aria-labelledby="settings-title">
      <h2 id="settings-title" className="head">Settings</h2>
      {native && (
        <div className="choices" style={{ marginTop: 12 }}>
          <Switch on={feel} title="Feel the beat" onChange={(on) => { setFeel(on); setFeelBeat(on); }}>The phone taps your hand on every click.</Switch>
          <Switch on={time !== null} title="Daily reminder" onChange={(on) => void change(on ? "17:00" : null)}>One a day, when you like to practice.</Switch>
          {time !== null && (
            <label className="choice" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              Remind me at
              <input type="time" value={time} onChange={(e) => e.target.value && void change(e.target.value)} style={{ background: "var(--ground)", color: "var(--ink)", font: "inherit", padding: "6px 10px", border: 0 }} />
            </label>
          )}
        </div>
      )}
      {asking ? (
        <div role="alertdialog" aria-label="Erase everything?" style={{ marginTop: 12 }}>
          <p>Erase your progress, your song and every tune you wrote? This can&rsquo;t be undone.</p>
          <div className="row" style={{ marginTop: 12 }}>
            <button className="btn line" onClick={() => { clearBook(); clearLearner(); rereadExtras(); setAsking(false); setNote("Everything was erased."); onCleared(); }}>Erase everything</button>
            <button className="btn" onClick={() => setAsking(false)}>Keep it</button>
          </div>
        </div>
      ) : (
        <button className="text-btn" style={{ marginTop: 6 }} onClick={() => setAsking(true)}>Erase everything</button>
      )}
      {note && <p role="status" className="small-text">{note}</p>}
      <p style={{ display: "flex", gap: 24, marginTop: 4 }}>
        {native && APP_STORE_ID && <a className="text-btn" href={`https://apps.apple.com/app/id${APP_STORE_ID}?action=write-review`}>Rate it</a>}
        {[["/privacy", "Privacy"], ["/support", "Help"], ["/credits", "Credits"]].map(([href, name]) => (
          <Link key={href} href={href!} className="text-btn" style={{ display: "inline-flex", alignItems: "center" }}>{name}</Link>
        ))}
      </p>
    </section>
  );
}
