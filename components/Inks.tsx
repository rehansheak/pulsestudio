"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { restoreKept } from "@/lib/keep";
import { nextLesson } from "@/lib/course";
import { rereadLearner, useLearner } from "@/lib/learner";
import { rereadExtras } from "@/lib/kept";
import { SKIES, inksFor } from "@/lib/palette";
import { currentTune, rereadBook, useBook } from "@/lib/tunes";

const TUNE_SCREENS = /^\/(tunes|labs|book)/;

/** Tune screens are printed in the colors of your tune. The rest follow the time of day in the course. */
export default function Inks() {
  const tuneInks = currentTune(useBook())?.inks ?? 0;
  const lessons = useLearner().lessons;
  const onTunes = TUNE_SCREENS.test(usePathname());
  const { ground, ink } = onTunes ? inksFor(tuneInks) : SKIES[nextLesson(lessons).unit]!;
  // On the iPhone, put back anything iOS cleared while the app was closed.
  useEffect(() => void restoreKept().then(() => { rereadBook(); rereadLearner(); rereadExtras(); }), []);
  useEffect(() => {
    const root = document.documentElement.style;
    root.setProperty("--ground", ground);
    root.setProperty("--ink", ink);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", ground);
  }, [ground, ink]);
  return null;
}

/** For a tune shown in its own colors, wherever it is. */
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
