"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Glyph from "@/components/Glyph";
import { inkStyle } from "@/components/Inks";
import Skyline from "@/components/Skyline";
import TuneName from "@/components/TuneName";
import { usePlayer } from "@/components/usePlayer";
import Writer from "@/components/Writer";
import { ruleFor } from "@/lib/daily";
import { daysBetween, localDay } from "@/lib/days";
import { LABS, LAB_ORDER } from "@/lib/labs";
import { render, renderAll } from "@/lib/tune";
import { type Tune, currentTune, keptCount, openTune, useBook } from "@/lib/tunes";

const age = (t: Tune) => daysBetween(localDay(new Date(t.made)), localDay());

/** An older tune to bring back. It changes each day and is never the one already on screen. */
function fromTheBook(tunes: Tune[], current: Tune): Tune | null {
  const old = tunes.filter((t) => t.id !== current.id && age(t) >= 3);
  return old.length ? old[Math.floor(Date.now() / 86400000) % old.length]! : null;
}

export default function TunesPage() {
  const router = useRouter();
  const book = useBook();
  const [ready, setReady] = useState(false);
  const [writing, setWriting] = useState(false);
  const player = usePlayer();
  useEffect(() => setReady(true), []);
  if (!ready) return <main className="sheet" />;

  const tune = currentTune(book);
  if (!tune) return <Writer onKept={() => window.scrollTo(0, 0)} />;
  const rule = ruleFor();
  if (writing) return <Writer rule={rule} onKept={() => { setWriting(false); window.scrollTo(0, 0); }} onCancel={() => setWriting(false)} />;

  const count = keptCount(tune);
  const next = LABS.find((l) => !tune.kept[l.id]);
  const all = count > 1;
  const newest = book.tunes[book.tunes.length - 1]!;
  const wroteToday = age(newest) === 0;
  const old = fromTheBook(book.tunes, tune);
  const on = player.playing;

  return (
    <main className="sheet">
      <div className="sky">
        <h1 className="title" style={{ marginTop: 26 }}><TuneName name={tune.name} theme={tune.theme} /></h1>
        <p style={{ marginTop: 10 }}>
          {count === 0 ? "Your tune. Now find out what it can do." : count === 12 ? "All twelve variations. The piece is finished." : `${count} of 12 variations kept.`}
        </p>
      </div>
      <Skyline theme={tune.theme} height="clamp(200px, 36dvh, 400px)" now={on === "tune" ? player.now : null} label={`${tune.name}, drawn`} />
      <div className="land">
        <div className="in" style={{ paddingTop: 6 }}>
          <div className="row">
            <button className="btn line" onClick={() => (on === "tune" ? player.stop() : void player.play(render(tune.theme), "tune"))}>
              <Glyph name={on === "tune" ? "stop" : "play"} />{on === "tune" ? "Stop" : "Your tune"}
            </button>
            {all && (
              <button className="btn line" onClick={() => (on === "all" ? player.stop() : void player.play(renderAll(tune.theme, tune.kept), "all"))}>
                <Glyph name={on === "all" ? "stop" : "play"} />{on === "all" ? "Stop" : "All together"}
              </button>
            )}
          </div>

          {next ? (
            <button className="btn wide" style={{ marginTop: 10, minHeight: 84, justifyContent: "space-between", textAlign: "left" }} onClick={() => router.push(`/labs/${next.id}`)}>
              <span>
                <span className="head" style={{ display: "block" }}>{next.name}</span>
                <span style={{ fontWeight: 480 }}>{next.ask}</span>
              </span>
              <span style={{ fontWeight: 480, whiteSpace: "nowrap" }}>Lab {LAB_ORDER.indexOf(next.id) + 1}</span>
            </button>
          ) : (
            <button className="btn wide" style={{ marginTop: 10 }} onClick={() => router.push("/book")}>Play or share the whole piece</button>
          )}

          <div style={{ display: "flex", gap: 24, marginTop: 12 }}>
            <button className="text-btn" onClick={() => { player.stop(); router.push("/labs"); }}>All twelve labs</button>
            <button className="text-btn" onClick={() => { player.stop(); router.push("/book"); }}>{book.tunes.length === 1 ? "Your book" : `All ${book.tunes.length} tunes`}</button>
          </div>

          <section style={{ marginTop: 32 }}>
            <h2 className="head">Today&rsquo;s rule</h2>
            <p className="say" style={{ marginTop: 6 }}>{rule.text}</p>
            <button className="btn line" style={{ marginTop: 14 }} onClick={() => { player.stop(); setWriting(true); window.scrollTo(0, 0); }}>{wroteToday ? "Write another tune" : "Write a tune"}</button>
          </section>

          {old && (
            <section style={{ marginTop: 40 }}>
              <h2 className="head">You wrote this {age(old)} days ago</h2>
              <button
                aria-label={`Play ${old.name}`}
                style={{ ...inkStyle(old.inks), display: "block", width: "100%", marginTop: 12, paddingTop: 10, textAlign: "left" }}
                onClick={() => (on === "old" ? player.stop() : void player.play(render(old.theme), "old"))}
              >
                <span className="title small" style={{ padding: "0 14px", display: "block" }}><TuneName name={old.name} theme={old.theme} /></span>
                <Skyline theme={old.theme} height={96} now={on === "old" ? player.now : null} label="" />
              </button>
              <button className="text-btn" style={{ marginTop: 6 }} onClick={() => { player.stop(); openTune(old.id); window.scrollTo(0, 0); }}>Work on this one again</button>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
