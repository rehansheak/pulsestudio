"use client";

// The twelve labs. Each one owns a single part of the arrangement and nothing else,
// so what you hear change is the thing the lab is about.
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from "react";
import Frame from "./Frame";
import Glyph from "@/components/Glyph";
import { useLabActivity } from "@/components/LabSessionContext";
import Skyline from "@/components/Skyline";
import { usePlayer } from "@/components/usePlayer";
import { heardTime, loadClicks, playPianoNote, scheduleClick, stopAllAudio } from "@/lib/audio";
import {
  explainChord, explainEnding, explainInstrument, explainLeap, explainLoud, explainMode, explainShape, explainSwing, explainTouch, explainVoice, recallScore, tempoWord,
} from "@/lib/explain";
import type { Lab, LabId } from "@/lib/labs";
import { buzz } from "@/lib/native";
import { recordLabQuizScore } from "@/lib/sessionProgress";
import { tapProps } from "@/lib/tapProps";
import { matchTaps } from "@/lib/timing";
import {
  type Arrangement, type Drums, type Instrument, type ModeId, BASE_BPM, CHORD_NAMES, HIGH, LOW, MODES, STEPS,
  bestChords, chordFit, isLeap, letter, midiOf, onBeats, render, struckNotes,
} from "@/lib/tune";
import type { Tune } from "@/lib/tunes";

interface Props {
  lab: Lab;
  tune: Tune;
}

const HEIGHT = "clamp(150px, 25dvh, 300px)";
const freq = (degree: number) => 440 * 2 ** ((midiOf(degree) - 69) / 12);

/** Before and after, side by side. Hearing the difference is the lesson. */
function useCompare(tune: Tune, a: Arrangement) {
  const player = usePlayer();
  const active = useLabActivity();
  const playNew = useCallback((next: Arrangement = a) => {
    active?.(1);
    void player.play(render(tune.theme, next), "new");
  }, [a, active, player.play, tune.theme]);
  const buttons = (
    <div className="row" style={{ marginTop: 10 }}>
      <button className="btn line" onClick={() => (player.playing === "old" ? player.stop() : void player.play(render(tune.theme), "old"))}>
        <Glyph name={player.playing === "old" ? "stop" : "play"} />Before
      </button>
      <button className="btn line" onClick={() => (player.playing === "new" ? player.stop() : playNew())}>
        <Glyph name={player.playing === "new" ? "stop" : "play"} />After
      </button>
    </div>
  );
  return { ...player, playNew, buttons };
}

type Player = ReturnType<typeof useCompare>;

function Picture({ tune, a, player, children, ...rest }: { tune: Tune; a: Arrangement; player: Player; children?: ReactNode } & Partial<React.ComponentProps<typeof Skyline>>) {
  const old = player.playing === "old";
  return (
    <Skyline theme={tune.theme} arrangement={old ? {} : a} height={HEIGHT} now={player.now} label={`${tune.name}, ${old ? "as you wrote it" : "changed"}`} {...rest}>
      {children}
    </Skyline>
  );
}

function Choices<T extends string | number>({ value, options, onPick, columns = 2 }: { value: T; options: { id: T; name: string; note?: string }[]; onPick: (id: T) => void; columns?: number }) {
  return (
    <div className="choices" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {options.map((o) => (
        <button key={o.id} className="choice" aria-pressed={value === o.id} onClick={() => { buzz("tap"); onPick(o.id); }}>
          {o.name}{o.note && <small>{o.note}</small>}
        </button>
      ))}
    </div>
  );
}

function BeatLab({ lab, tune }: Props) {
  const notes = struckNotes(tune.theme);
  const [touch, setTouch] = useState<number[] | null>(tune.kept.rhythm?.touch ?? null);
  const [missed, setMissed] = useState(0);
  const [phase, setPhase] = useState<"idle" | "count" | "tap">("idle");
  const [count, setCount] = useState(0);
  const a = useMemo(() => (touch ? { touch } : {}), [touch]);
  const player = useCompare(tune, a);
  const active = useLabActivity();
  const taps = useRef<number[]>([]);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const run = useRef(0);

  const halt = useCallback(() => {
    run.current += 1;
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  }, []);
  useEffect(() => () => { halt(); stopAllAudio(); }, [halt]);

  const start = async () => {
    player.stop();
    halt();
    const mine = run.current;
    taps.current = [];
    setPhase("count");
    setCount(0);
    const ctx = await loadClicks();
    if (mine !== run.current) return;
    const beat = 60 / BASE_BPM;
    const from = ctx.currentTime + 0.3;
    for (let i = 0; i < 12; i++) scheduleClick(from + i * beat, i % 4 ? "woodblock" : "clave", i < 4 ? 0.8 : 0.35);
    const first = from + 4 * beat;
    timer.current = setInterval(() => {
      const t = heardTime();
      setCount(Math.max(0, Math.floor((t - from) / beat) + 1));
      if (t > first - 0.2) setPhase("tap");
      if (t < first + 8 * beat + 0.2) return;
      halt();
      setPhase("idle");
      const times = render(tune.theme).events.filter((e) => e.part === "tune").map((e) => first + e.at);
      const out = matchTaps(times, taps.current);
      setMissed(out.filter((o) => o === null).length);
      setTouch(out.map((o) => Math.round(o ?? 0)));
    }, 20);
  };
  const tap = () => {
    if (phase === "idle") return void start();
    taps.current.push(heardTime());
    active?.(1);
  };

  const good = !!touch && missed <= notes.length / 2;
  return (
    <Frame
      lab={lab} tune={tune} arrangement={a} canKeep={good && phase === "idle"} onLeave={() => { halt(); player.stop(); }}
      note={
        phase !== "idle"
          ? "The click is the beat. Your notes are the rhythm. Tap once for every note."
          : touch
            ? `${explainTouch(touch, missed)}${good ? " The picture is stretched six times so you can see it." : ""}`
            : `The beat is steady, like footsteps. The rhythm is where your ${notes.length} notes fall on it. Tap them yourself and the tune will play back in your timing.`
      }
      picture={<Picture tune={tune} a={a} player={player} zoomTouch={6} />}
    >
      <button className="btn wide" style={{ minHeight: 116, fontSize: 24 }} {...tapProps(tap)}>
        {phase === "idle" ? (touch ? "Tap it again" : "Tap it in") : phase === "count" ? (count < 1 ? "Ready" : `${count}`) : "Tap every note"}
      </button>
      {touch && phase === "idle" && player.buttons}
    </Frame>
  );
}

function SpeedLab({ lab, tune }: Props) {
  const [bpm, setBpm] = useState(tune.kept.tempo?.bpm ?? BASE_BPM);
  const a = { bpm };
  const player = useCompare(tune, a);
  const shown = player.playing === "old" ? BASE_BPM : bpm;
  // The picture always covers the same number of seconds, so a faster tune fits in more times.
  const width = BASE_BPM / shown;
  return (
    <Frame
      lab={lab} tune={tune} arrangement={a} onLeave={player.stop} canKeep={bpm !== BASE_BPM}
      note={`${bpm} beats a minute. ${tempoWord(bpm)}. ${bpm === BASE_BPM ? "That's the speed you wrote it at. Drag to change it." : bpm < 80 ? "Slow down enough and every note has to earn its place." : bpm > 140 ? "Now you hear the shape of the tune more than the notes." : "Same notes. It says something different."}`}
      picture={
        <div style={{ display: "flex", overflow: "hidden" }}>
          {Array.from({ length: Math.ceil(1 / width) }, (_, i) => (
            <div key={i} style={{ flex: `0 0 ${width * 100}%` }}>
              <Skyline theme={tune.theme} height={HEIGHT} marked={[]} now={i === 0 && player.now !== null ? player.now * (shown / BASE_BPM) : null} label={i ? "" : `${tune.name} at ${shown} beats a minute`} />
            </div>
          ))}
        </div>
      }
    >
      <input type="range" min={44} max={196} step={2} value={bpm} aria-label="Beats a minute" onChange={(e) => { player.stop(); setBpm(Number(e.target.value)); }} onPointerUp={() => player.playNew()} />
      {player.buttons}
    </Frame>
  );
}

function EndingLab({ lab, tune }: Props) {
  const notes = struckNotes(tune.theme);
  const own = notes[notes.length - 1]!.degree;
  const [ending, setEnding] = useState(tune.kept.pitch?.ending ?? own);
  const a = useMemo(() => ({ ending }), [ending]);
  const player = useCompare(tune, a);
  // Offer the octave of each note that sits closest to where the tune already is.
  const before = notes[notes.length - 2]?.degree ?? 0;
  const near = (step: number) => [step - 7, step, step + 7].filter((d) => d >= LOW && d <= HIGH).reduce((x, d) => (Math.abs(d - before) < Math.abs(x - before) ? d : x));
  const mod = ((ending % 7) + 7) % 7;
  return (
    <Frame
      lab={lab} tune={tune} arrangement={a} onLeave={player.stop}
      note={`${letter(ending)}. ${explainEnding(ending)}`}
      picture={<Picture tune={tune} a={a} player={player} marked={player.playing === "old" ? [] : [notes.length - 1]} />}
    >
      <div className="choices" style={{ gridTemplateColumns: "repeat(7, minmax(0, 1fr))" }}>
        {[0, 1, 2, 3, 4, 5, 6].map((step) => (
          <button
            key={step} className="choice" aria-pressed={mod === step} style={{ textAlign: "center", padding: "8px 0", fontSize: 20 }}
            onClick={() => { const next = step === ((own % 7) + 7) % 7 ? own : near(step); setEnding(next); player.playNew({ ending: next }); }}
          >
            {letter(step)}{step === 0 && <small>home</small>}
          </button>
        ))}
      </div>
      {player.buttons}
    </Frame>
  );
}

function LeapsLab({ lab, tune }: Props) {
  const notes = struckNotes(tune.theme);
  const leaps = notes.map((_, i) => i).filter((i) => isLeap(notes, i));
  const [filled, setFilled] = useState<number[]>(tune.kept.intervals?.filled ?? []);
  const [at, setAt] = useState<number | null>(null);
  const a = useMemo(() => ({ filled }), [filled]);
  const player = useCompare(tune, a);
  const tap = (n: number) => {
    const i = Math.min(n, notes.length - 2);
    if (i < 0) return;
    player.stop();
    void playPianoNote(freq(notes[i]!.degree), 0.5);
    setTimeout(() => void playPianoNote(freq(notes[i + 1]!.degree), 0.6), 420);
    if (at === i && isLeap(notes, i)) setFilled((f) => (f.includes(i) ? f.filter((x) => x !== i) : [...f, i]));
    setAt(i);
    buzz("tap");
  };
  return (
    <Frame
      lab={lab} tune={tune} arrangement={a} onLeave={player.stop} canKeep={filled.length > 0 || leaps.length === 0}
      note={
        at !== null ? explainLeap(tune.theme, at, filled.includes(at))
          : leaps.length ? `Your tune leaps ${leaps.length === 1 ? "once" : `${leaps.length} times`}. Tap a note to hear how far it is to the next one.`
          : "Your tune never leaps. It walks everywhere, one step at a time, so there's nothing to fill. Tap a note to hear the steps."
      }
      picture={<Picture tune={tune} a={a} player={player} onTapNote={tap} />}
    >
      <div className="row">
        <button className="btn line" disabled={!leaps.length} onClick={() => { const all = filled.length === leaps.length ? [] : leaps; setFilled(all); setAt(null); player.playNew({ filled: all }); }}>
          {filled.length === leaps.length && leaps.length ? "Leap again" : "Walk every leap"}
        </button>
      </div>
      {player.buttons}
    </Frame>
  );
}

function MoodLab({ lab, tune }: Props) {
  const [mode, setMode] = useState<ModeId>(tune.kept.scales?.mode ?? "major");
  const a = useMemo(() => ({ mode }), [mode]);
  const player = useCompare(tune, a);
  return (
    <Frame
      lab={lab} tune={tune} arrangement={a} onLeave={player.stop} canKeep={mode !== "major"} note={explainMode(tune.theme, mode)}
      picture={<Picture tune={tune} a={a} player={player} />}
    >
      <Choices value={mode} options={MODES.map((m) => ({ id: m.id, name: m.name, note: m.plain }))} onPick={(id) => { setMode(id); player.playNew({ mode: id }); }} />
      {player.buttons}
    </Frame>
  );
}

function ChordsLab({ lab, tune }: Props) {
  const [chords, setChords] = useState<number[]>(tune.kept.harmony?.chords ?? [0, 0, 0, 0]);
  const [last, setLast] = useState<[number, number] | null>(null);
  const a = useMemo(() => ({ chords }), [chords]);
  const player = useCompare(tune, a);
  const set = (q: number, root: number) => {
    const next = chords.map((c, i) => (i === q ? root : c));
    setChords(next);
    setLast([q, root]);
    buzz("tap");
    // Hear just that chord against the notes above it.
    const { events } = render(tune.theme, { chords: next });
    const from = (q * 2 * 60) / BASE_BPM;
    const to = from + (2 * 60) / BASE_BPM;
    void player.play({ events: events.filter((e) => e.at >= from - 0.01 && e.at < to - 0.01).map((e) => ({ ...e, at: Math.max(0, e.at - from) })), length: to - from }, "part");
  };
  return (
    <Frame
      lab={lab} tune={tune} arrangement={a} onLeave={player.stop}
      note={last ? explainChord(tune.theme, last[0], last[1]) : "Four spots, six chords. The fuller the block, the more of your tune is already inside that chord. Try a full one, then an empty one."}
      picture={<Picture tune={tune} a={{}} player={player} now={player.playing === "part" ? null : player.now} />}
    >
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 3, margin: "0 calc(-1 * min(var(--side), 100vw))", padding: "0 3px" }}>
        {[0, 1, 2, 3].map((q) => (
          <div key={q} className="choices" role="group" aria-label={`Chord ${q + 1} of 4`}>
            {CHORD_NAMES.map((name, root) => {
              const fit = chordFit(tune.theme, q, root);
              return (
                <button
                  key={name} className="choice" aria-pressed={chords[q] === root} aria-label={`${name}, ${Math.round(fit * 100)}% of the notes fit`} onClick={() => set(q, root)}
                  style={{ position: "relative", overflow: "hidden", minHeight: 46, fontSize: 19, textAlign: "center" }}
                >
                  <span aria-hidden style={{ position: "absolute", inset: `${(1 - fit) * 100}% 0 0`, background: chords[q] === root ? "transparent" : "color-mix(in srgb, var(--ground) 26%, transparent)" }} />
                  <span style={{ position: "relative" }}>{name}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <button className="text-btn" style={{ marginTop: 4 }} onClick={() => { const best = bestChords(tune.theme); setChords(best); setLast(null); player.playNew({ chords: best }); }}>
        Show me four that fit
      </button>
      {player.buttons}
    </Frame>
  );
}

/** Drag across the skyline and get back a column and a height. */
function useDrag(columns: number, onMove: (column: number, y: number) => void, onEnd: () => void) {
  const down = useRef(false);
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    onMove(Math.max(0, Math.min(columns - 1, Math.floor(((e.clientX - r.left) / r.width) * columns))), Math.max(0, Math.min(1, 1 - (e.clientY - r.top) / r.height)));
  };
  return {
    style: { position: "absolute", inset: 0, touchAction: "none", cursor: "crosshair" } as React.CSSProperties,
    onPointerDown: (e: PointerEvent<HTMLDivElement>) => { down.current = true; e.currentTarget.setPointerCapture(e.pointerId); move(e); },
    onPointerMove: (e: PointerEvent<HTMLDivElement>) => { if (down.current) move(e); },
    onPointerUp: () => { down.current = false; onEnd(); },
    onPointerCancel: () => { down.current = false; onEnd(); },
  };
}

const VOICE_LOW = -9;
function SecondVoiceLab({ lab, tune }: Props) {
  const top = onBeats(tune.theme);
  const [voice, setVoice] = useState<(number | null)[]>(tune.kept.creativity?.voice ?? Array(8).fill(-7));
  const latest = useRef(voice);
  latest.current = voice;
  const a = useMemo(() => ({ voice }), [voice]);
  const player = useCompare(tune, a);
  const set = (v: number[]) => { setVoice(v); player.playNew({ voice: v }); };
  const drag = useDrag(8, (beat, y) => {
    const midi = 41 + ((y - 0.14) / 0.8) * 40;
    let best = VOICE_LOW;
    for (let d = VOICE_LOW; d <= 1; d++) if (Math.abs(midiOf(d) - midi) < Math.abs(midiOf(best) - midi)) best = d;
    if (latest.current[beat] === best) return;
    const next = latest.current.map((v, i) => (i === beat ? best : v));
    latest.current = next;
    setVoice(next);
    void playPianoNote(freq(best), 0.4);
    void playPianoNote(freq(top[beat]!), 0.4);
    buzz("tap");
  }, () => player.playNew({ voice: latest.current }));
  return (
    <Frame
      lab={lab} tune={tune} arrangement={a} onLeave={player.stop} note={explainVoice(tune.theme, voice)}
      picture={
        <Picture tune={tune} a={player.playing === "old" ? { voice: Array(8).fill(null) } : a} player={{ ...player, playing: "new" }}>
          <div {...drag} aria-hidden />
        </Picture>
      }
    >
      <p className="say quiet small-text">Drag the white line. The gap between it and your tune is the interval you hear.</p>
      <div className="choices" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))", marginTop: 10 }}>
        <button className="choice" onClick={() => set(Array(8).fill(-7))}>Stay still</button>
        <button className="choice" onClick={() => set(top.map((d) => d - 9))}>Follow</button>
        <button className="choice" onClick={() => set(top.map((d) => Math.max(VOICE_LOW, Math.min(1, -7 + top[0]! - d + 3))))}>Go opposite</button>
      </div>
      {player.buttons}
    </Frame>
  );
}

function SwingLab({ lab, tune }: Props) {
  const [swing, setSwing] = useState(tune.kept.groove?.swing ?? 0.5);
  const [drums, setDrums] = useState<Drums>(tune.kept.groove?.drums ?? "backbeat");
  const a = useMemo(() => ({ swing, drums }), [swing, drums]);
  const player = useCompare(tune, a);
  return (
    <Frame
      lab={lab} tune={tune} arrangement={a} onLeave={player.stop} note={explainSwing(swing)}
      picture={<Picture tune={tune} a={a} player={player} />}
    >
      <input type="range" min={50} max={70} step={1} value={Math.round(swing * 100)} aria-label="Swing" aria-valuetext={`${Math.round(swing * 100)}% on the first half`} onChange={(e) => { player.stop(); setSwing(Number(e.target.value) / 100); }} onPointerUp={() => player.playNew()} />
      <div style={{ display: "flex", justifyContent: "space-between" }} className="quiet small-text"><span>Even</span><span>Long, short</span></div>
      <div style={{ marginTop: 12 }}>
        <Choices<Drums>
          value={drums} onPick={(id) => { setDrums(id); player.playNew({ swing, drums: id }); }}
          options={[{ id: "backbeat", name: "Backbeat", note: "snare on 2 and 4" }, { id: "four", name: "Four to the floor", note: "kick on every beat" }, { id: "offbeat", name: "Off the beat", note: "snare in the gaps" }, { id: "none", name: "No drums", note: "just the tune" }]}
        />
      </div>
      {player.buttons}
    </Frame>
  );
}

function LoudnessLab({ lab, tune }: Props) {
  const [loud, setLoud] = useState<number[]>(tune.kept.dynamics?.loud ?? Array(STEPS).fill(0.7));
  const latest = useRef(loud);
  latest.current = loud;
  const a = useMemo(() => ({ loud }), [loud]);
  const player = useCompare(tune, a);
  const from = useRef<number | null>(null);
  const drag = useDrag(STEPS, (step, y) => {
    const v = Math.max(0.05, Math.min(1, y));
    const next = [...latest.current];
    const start = from.current ?? step;
    for (let i = Math.min(start, step); i <= Math.max(start, step); i++) next[i] = v;
    from.current = step;
    latest.current = next;
    setLoud(next);
  }, () => { from.current = null; player.playNew({ loud: latest.current }); });
  const shapes: { name: string; f: (i: number) => number }[] = [
    { name: "Grow", f: (i) => 0.12 + (0.88 * i) / 15 }, { name: "Fade", f: (i) => 1 - (0.88 * i) / 15 }, { name: "Swell", f: (i) => 0.15 + 0.85 * Math.sin((Math.PI * i) / 15) },
  ];
  const flat = Math.max(...loud) - Math.min(...loud) < 0.12;
  const points = loud.map((v, i) => `${i} ${100 - v * 96} L ${i + 1} ${100 - v * 96}`).join(" L ");
  return (
    <Frame
      lab={lab} tune={tune} arrangement={a} onLeave={player.stop} canKeep={!flat} note={explainLoud(loud)}
      picture={
        <Picture tune={tune} a={{}} player={player}>
          {player.playing !== "old" && (
            <svg viewBox="0 0 16 100" preserveAspectRatio="none" aria-hidden style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
              <path d={`M ${points}`} fill="none" stroke="var(--ink)" strokeWidth={14} vectorEffect="non-scaling-stroke" />
              <path d={`M ${points}`} fill="none" stroke="#fff" strokeWidth={6} vectorEffect="non-scaling-stroke" />
            </svg>
          )}
          <div {...drag} aria-hidden />
        </Picture>
      }
    >
      <div className="choices" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
        {shapes.map((s) => (
          <button key={s.name} className="choice" onClick={() => { const next = Array.from({ length: STEPS }, (_, i) => s.f(i)); setLoud(next); player.playNew({ loud: next }); }}>{s.name}</button>
        ))}
      </div>
      {player.buttons}
    </Frame>
  );
}

const PLAYERS: { id: Instrument; name: string }[] = [{ id: "piano", name: "Piano" }, { id: "violin", name: "Violin" }, { id: "flute", name: "Flute" }, { id: "marimba", name: "Marimba" }];
function InstrumentsLab({ lab, tune }: Props) {
  const [pair, setPair] = useState<[Instrument, Instrument]>(tune.kept["sound-design"]?.instruments ?? ["piano", "piano"]);
  const [last, setLast] = useState<Instrument | null>(null);
  const a = useMemo(() => ({ instruments: pair }), [pair]);
  const player = useCompare(tune, a);
  const pick = (half: 0 | 1, id: Instrument) => {
    const next: [Instrument, Instrument] = half ? [pair[0], id] : [id, pair[1]];
    setPair(next);
    setLast(id);
    player.playNew({ instruments: next });
  };
  const notes = struckNotes(tune.theme);
  const marked = notes.flatMap((n, i) => (pair[n.step < 8 ? 0 : 1] === "piano" ? [] : [i]));
  return (
    <Frame
      lab={lab} tune={tune} arrangement={a} onLeave={player.stop} canKeep={pair.some((p) => p !== "piano")}
      note={last ? explainInstrument(last) : "The same note on two instruments has the same pitch. What's different is how it starts, how it fades, and the quiet extra pitches on top."}
      picture={<Picture tune={tune} a={a} player={player} marked={player.playing === "old" ? [] : marked} />}
    >
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 3 }}>
        {([0, 1] as const).map((half) => (
          <div key={half}>
            <p className="small-text quiet" style={{ marginBottom: 6 }}>{half ? "Second half" : "First half"}</p>
            <Choices value={pair[half]} columns={1} options={PLAYERS} onPick={(id) => pick(half, id)} />
          </div>
        ))}
      </div>
      {player.buttons}
    </Frame>
  );
}

function ShapesLab({ lab, tune }: Props) {
  const [a, setA] = useState<Arrangement>(tune.kept.pattern ?? {});
  const player = useCompare(tune, a);
  const toggle = (key: "flip" | "mirror" | "climb") => {
    const next = { ...a, [key]: a[key] ? undefined : key === "climb" ? 1 : true };
    setA(next);
    player.playNew(next);
  };
  return (
    <Frame
      lab={lab} tune={tune} arrangement={a} onLeave={player.stop} canKeep={!!(a.flip || a.mirror || a.climb)} note={explainShape(a)}
      picture={<Picture tune={tune} a={a} player={player} />}
    >
      <div className="choices">
        {([["flip", "Upside down", "what went up comes down"], ["mirror", "Backwards", "last note first"], ["climb", "Up a step", "same shape, starting higher"]] as const).map(([key, name, note]) => (
          <button key={key} className="choice" aria-pressed={!!a[key]} onClick={() => { buzz("tap"); toggle(key); }}>{name}<small>{note}</small></button>
        ))}
      </div>
      {player.buttons}
    </Frame>
  );
}

function ByHeartLab({ lab, tune }: Props) {
  const notes = struckNotes(tune.theme);
  const kept = tune.kept.memory?.recalled;
  const [played, setPlayed] = useState<number[]>(kept ?? []);
  const [phase, setPhase] = useState<"idle" | "listen" | "play" | "done">(kept ? "done" : "idle");
  const active = useLabActivity();
  const done = phase === "done";
  const a = useMemo(() => (done ? { recalled: played } : {}), [done, played]);
  const player = useCompare(tune, a);
  const used = notes.map((n) => n.degree);
  const lo = Math.max(LOW, Math.min(...used) - (Math.max(...used) - Math.min(...used) < 4 ? 1 : 0));
  const hi = Math.max(lo + 4, Math.max(...used));
  const keys = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  const right = recallScore(tune.theme, played);

  useEffect(() => {
    if (phase !== "listen" || player.playing) return;
    const t = setTimeout(() => setPhase((p) => (p === "listen" ? "play" : p)), 150);
    return () => clearTimeout(t);
  }, [phase, player.playing]);

  const start = () => {
    setPlayed([]);
    setPhase("listen");
    void player.play(render(tune.theme), "old");
  };
  const press = (d: number) => {
    void playPianoNote(freq(d), 0.6);
    active?.(1);
    if (phase !== "play") return;
    const next = [...played, d];
    setPlayed(next);
    if (next.length < notes.length) return;
    setPhase("done");
    recordLabQuizScore("memory", (100 * recallScore(tune.theme, next)) / notes.length);
    buzz(recallScore(tune.theme, next) === notes.length ? "right" : "tap");
  };
  const marked = done && player.playing !== "old" ? notes.flatMap((n, i) => (played[i] === n.degree ? [] : [i])) : [];
  return (
    <Frame
      lab={lab} tune={tune} arrangement={a} onLeave={player.stop} canKeep={done}
      note={
        phase === "idle" ? "You'll hear it once more, then the picture goes away. Play back what you remember. The app keeps whatever you play, mistakes and all."
          : phase === "listen" ? "Listen."
          : phase === "play" ? `It starts on ${letter(notes[0]!.degree)}. Note ${played.length + 1} of ${notes.length}. Don't worry about the rhythm.`
          : right === notes.length ? "Every note. That tune lives in your head now, so you couldn't delete it if you tried."
          : `${right} of ${notes.length} notes survived. The white ones are new. Folk songs change exactly like this, one memory at a time.`
      }
      picture={<Skyline theme={tune.theme} arrangement={player.playing === "old" ? {} : a} marked={marked} height={HEIGHT} now={phase === "play" ? null : player.now} hidden={phase === "play" || phase === "listen"} label={phase === "play" ? "Hidden while you play from memory" : tune.name} />}
    >
      {phase === "play" ? (
        <div className="choices" style={{ gridTemplateColumns: `repeat(${keys.length}, minmax(0, 1fr))`, alignItems: "end" }}>
          {keys.map((d) => (
            <button key={d} className="choice" style={{ height: 74 + ((d - lo) / Math.max(1, hi - lo)) * 70, padding: "0 0 10px", display: "flex", alignItems: "end", justifyContent: "center", fontSize: 18, background: "var(--ground)", color: "var(--ink)" }} {...tapProps(() => press(d))}>
              {letter(d)}
            </button>
          ))}
        </div>
      ) : (
        <button className="btn wide" onClick={start} disabled={phase === "listen"}>{done ? "Try again" : phase === "listen" ? "Listening" : "Play it once, then hide it"}</button>
      )}
      {done && player.buttons}
    </Frame>
  );
}

export const LAB_SCREENS: Record<LabId, (p: Props) => ReactNode> = {
  rhythm: BeatLab,
  tempo: SpeedLab,
  pitch: EndingLab,
  intervals: LeapsLab,
  scales: MoodLab,
  harmony: ChordsLab,
  creativity: SecondVoiceLab,
  groove: SwingLab,
  dynamics: LoudnessLab,
  "sound-design": InstrumentsLab,
  pattern: ShapesLab,
  memory: ByHeartLab,
};
