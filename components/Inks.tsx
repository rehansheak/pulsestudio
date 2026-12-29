"use client";

import { useEffect } from "react";
import { restoreKept } from "@/lib/keep";
import { inksFor } from "@/lib/palette";
import { currentTune, rereadBook, useBook } from "@/lib/tunes";

/** The whole app is printed in the colours of the tune you're working on. */
export default function Inks() {
  const n = currentTune(useBook())?.inks ?? 0;
  // On the iPhone, put back anything iOS cleared while the app was closed.
  useEffect(() => void restoreKept().then(rereadBook), []);
  useEffect(() => {
    const { ground, ink } = inksFor(n);
    const root = document.documentElement.style;
    root.setProperty("--ground", ground);
    root.setProperty("--ink", ink);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", ground);
  }, [n]);
  return null;
}

/** For a tune shown in its own colours, wherever it is. */
export function inkStyle(n: number) {
  const { ground, ink } = inksFor(n);
  return {
    "--ground": ground,
    "--ink": ink,
    "--ink-soft": `color-mix(in srgb, ${ink} 82%, ${ground})`,
    "--on-ink-soft": `color-mix(in srgb, ${ground} 80%, ${ink})`,
    "--on-ink": ground,
    background: ground,
    color: ink,
  } as React.CSSProperties;
}
