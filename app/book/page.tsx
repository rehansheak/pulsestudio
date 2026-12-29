"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Glyph from "@/components/Glyph";
import { inkStyle } from "@/components/Inks";
import Skyline from "@/components/Skyline";
import TuneName from "@/components/TuneName";
import { usePlayer } from "@/components/usePlayer";
import { LAB_ORDER, labById } from "@/lib/labs";
import { sharePiece } from "@/lib/share";
import { type Section, renderPiece } from "@/lib/tune";
import { type Tune, bookSize, deleteTune, keptCount, openTune, renameTune, useBook } from "@/lib/tunes";

const day = (ms: number) => new Date(ms).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
const titleOf = (id: Section["id"]) => (id === "theme" ? "Your tune" : id === "all" ? "Everything at once" : labById(id)!.name);
const clock = (s: number) => (s < 60 ? `${s} seconds` : `${Math.floor(s / 60)} min ${s % 60} s`);

function Piece({ tune, onBack }: { tune: Tune; onBack: () => void }) {
  const router = useRouter();
  const player = usePlayer();
  const piece = useMemo(() => renderPiece(tune.theme, tune.kept, LAB_ORDER), [tune]);
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState(tune.name);
  const [asking, setAsking] = useState(false);
  const [sharing, setSharing] = useState<"" | "busy" | "Done." | "It wasn't shared.">("");
  const [solo, setSolo] = useState<Section["id"]>("theme");

  const whole = player.playing === "piece";
  const section = whole && player.now !== null ? [...piece.sections].reverse().find((s) => player.now! >= s.at - 0.05) : undefined;
  const at: Section["id"] = section?.id ?? (player.playing && !whole ? solo : "theme");
  const shown = at === "theme" || at === "all" ? {} : (tune.kept[at] ?? {});
  const count = keptCount(tune);

  const playOne = (s: Section) => {
    if (player.playing === s.id) return player.stop();
    setSolo(s.id);
    const events = piece.events.filter((e) => e.at >= s.at - 0.001 && e.at < s.at + s.length).map((e) => ({ ...e, at: e.at - s.at }));
    void player.play({ events, length: s.length }, s.id);
  };
  const share = async () => {
    player.stop();
    setSharing("busy");
    try {
      setSharing((await sharePiece(tune.name, piece)) ? "Done." : "It wasn't shared.");
    } catch {
      setSharing("It wasn't shared.");
    }
  };
  const rename = () => {
    renameTune(tune.id, name);
    setNaming(false);
  };

  return (
    <main className="sheet" style={inkStyle(tune.inks)}>
      <div className="sky">
        <button className="icon-btn" onClick={onBack} aria-label="Back to the book"><Glyph name="back" /></button>
        {naming ? (
          <form onSubmit={(e) => { e.preventDefault(); rename(); }}>
            <label className="small-text" htmlFor="tune-name">Name</label>
            <input
              id="tune-name" autoFocus value={name} maxLength={24} onChange={(e) => setName(e.target.value)} onBlur={rename}
              className="title small" style={{ width: "100%", background: "transparent", color: "inherit", border: 0, borderBottom: "3px solid currentColor", outline: "none", borderRadius: 0 }}
            />
          </form>
        ) : (
          <h1 className="title"><TuneName name={tune.name} theme={tune.theme} /></h1>
        )}
        <p style={{ marginTop: 10 }} role="status">
          {player.playing ? titleOf(at) : `${day(tune.made)}. ${count ? `${count} of 12 variations, ${clock(Math.round(piece.length))}.` : "No variations yet."}`}
        </p>
      </div>
      <Skyline
        theme={tune.theme} arrangement={shown} height="clamp(180px, 30dvh, 320px)" zoomTouch={at === "rhythm" ? 6 : 1}
        now={player.now === null || at === "all" ? null : whole ? player.now - (section?.at ?? 0) : player.now} label={`${tune.name}: ${titleOf(at)}`}
      />
      <div className="land">
        <div className="in" style={{ paddingTop: 6 }}>
          <button className="btn wide" onClick={() => (whole ? player.stop() : void player.play(piece, "piece"))}>
            <Glyph name={whole ? "stop" : "play"} />{whole ? "Stop" : "Play it all"}
          </button>
          <div className="row" style={{ marginTop: 10 }}>
            <button className="btn line" disabled={sharing === "busy"} onClick={() => void share()}>{sharing === "busy" ? "Making the file" : "Share the sound"}</button>
            <button className="btn line" onClick={() => { player.stop(); openTune(tune.id); router.push("/labs"); }}>Work on it</button>
          </div>
          {sharing && sharing !== "busy" && <p role="status" className="small-text" style={{ marginTop: 8 }}>{sharing}</p>}

          <div className="choices" style={{ marginTop: 28 }}>
            {piece.sections.map((s) => (
              <button key={s.id} className="choice" aria-pressed={!!player.playing && at === s.id} onClick={() => playOne(s)}>{titleOf(s.id)}</button>
            ))}
          </div>

          <div style={{ display: "flex", gap: 24, marginTop: 24 }}>
            <button className="text-btn" onClick={() => { setName(tune.name); setNaming(true); window.scrollTo(0, 0); }}>Rename</button>
            <button className="text-btn" onClick={() => setAsking(true)}>Delete</button>
          </div>
          {asking && (
            <div role="alertdialog" aria-label="Delete this tune?" style={{ marginTop: 8 }}>
              <p>Delete {tune.name} and every variation on it? There&rsquo;s no other copy.</p>
              <div className="row" style={{ marginTop: 12 }}>
                <button className="btn line" onClick={() => { player.stop(); deleteTune(tune.id); onBack(); }}>Delete it</button>
                <button className="btn" onClick={() => setAsking(false)}>Keep it</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

export default function BookPage() {
  const router = useRouter();
  const book = useBook();
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => setReady(true), []);
  if (!ready) return <main className="sheet" />;

  const tune = book.tunes.find((t) => t.id === open);
  if (tune) return <Piece key={tune.id} tune={tune} onBack={() => { setOpen(null); window.scrollTo(0, 0); }} />;
  const shelf = [...book.tunes].reverse();

  return (
    <main className="sheet" style={{ paddingBottom: "calc(var(--nav) + env(safe-area-inset-bottom) + 28px)" }}>
      <div className="sky">
        <h1 className="title" style={{ marginTop: 26 }}>{shelf.length === 1 ? "Your first tune" : shelf.length ? `${shelf.length} tunes` : "Empty so far"}</h1>
        <p className="say" style={{ marginTop: 12 }}>
          {shelf.length ? `You made all of this, and it isn't anywhere else. The whole book takes up ${bookSize(book)}.` : "Every tune you draw is kept here, with everything you do to it."}
        </p>
        {!shelf.length && <button className="btn" style={{ marginTop: 16 }} onClick={() => router.push("/tunes")}>Draw one</button>}
      </div>
      {!!shelf.length && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(150px, 44vw), 1fr))", gap: 3, width: "100%", maxWidth: 900, margin: "10px auto 0" }}>
          {shelf.map((t) => (
            <button key={t.id} onClick={() => { setOpen(t.id); window.scrollTo(0, 0); }} aria-label={`Open ${t.name}, ${keptCount(t)} of 12 variations`} style={{ ...inkStyle(t.inks), display: "flex", flexDirection: "column", justifyContent: "space-between", aspectRatio: "4 / 5", paddingTop: 14, textAlign: "left" }}>
              <span style={{ padding: "0 14px" }}>
                <span className="title small" style={{ display: "block", overflowWrap: "anywhere" }}><TuneName name={t.name} theme={t.theme} /></span>
                <span className="small-text" style={{ display: "block", marginTop: 6 }}>{day(t.made)}</span>
              </span>
              <span style={{ display: "block", width: "100%" }}>
                <Skyline theme={t.theme} height={90} label="" />
                <span className="small-text" style={{ display: "block", background: "var(--ink)", color: "var(--ground)", padding: "0 14px 12px" }}>{keptCount(t)} of 12</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </main>
  );
}
