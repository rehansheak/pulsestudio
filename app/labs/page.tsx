"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Skyline from "@/components/Skyline";
import { LABS } from "@/lib/labs";
import { currentTune, keptCount, useBook } from "@/lib/tunes";

export default function LabsPage() {
  const router = useRouter();
  const tune = currentTune(useBook());
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  useEffect(() => {
    if (ready && !tune) router.replace("/tunes");
  }, [ready, tune, router]);
  if (!ready || !tune) return <main className="sheet" />;

  return (
    <main className="sheet" style={{ paddingBottom: "calc(var(--nav) + env(safe-area-inset-bottom))" }}>
      <div className="sky">
        <h1 className="title" style={{ marginTop: 26 }}>Twelve ways to change one tune</h1>
        <p className="say" style={{ marginTop: 12, marginBottom: 14 }}>
          {keptCount(tune) ? "The dark ones are yours. Go back into any of them and change your mind." : "Each lab changes one thing about it. You keep the version you like, and it teaches you why it works."}
        </p>
      </div>
      <ol style={{ listStyle: "none" }}>
        {LABS.map((lab) => {
          const kept = tune.kept[lab.id];
          const ear = tune.ear[lab.id];
          return (
            <li key={lab.id}>
              <Link
                href={`/labs/${lab.id}`}
                style={{
                  display: "block",
                  borderTop: `2px solid var(${kept ? "--on-ink-line" : "--ink"})`,
                  background: kept ? "var(--ink)" : undefined,
                  color: kept ? "var(--ground)" : undefined,
                }}
              >
                <span style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 116px", gap: 14, maxWidth: 640, margin: "0 auto", padding: "0 var(--side)", minHeight: 92 }}>
                  <span style={{ padding: "14px 0 12px" }}>
                    <span className="title small" style={{ display: "block", fontSize: "clamp(27px, 7.6vw, 36px)" }}>{lab.name}</span>
                    <span className="small-text" style={{ display: "block", marginTop: 4 }}>
                      {kept ? (ear === undefined ? `Kept. That's ${lab.term}.` : `Kept. Your ear got ${ear} of 5.`) : lab.ask}
                    </span>
                  </span>
                  <span style={{ alignSelf: "end", ...(kept ? { "--ink": "var(--ground)" } as React.CSSProperties : { opacity: 0.32 }) }}>
                    <Skyline theme={tune.theme} arrangement={kept} height={72} label="" />
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </main>
  );
}
