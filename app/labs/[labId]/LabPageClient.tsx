"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LabSessionProvider } from "@/components/LabSessionContext";
import { LAB_SCREENS } from "@/components/labs/Labs";
import { type LabId, labById } from "@/lib/labs";
import { currentTune, useBook } from "@/lib/tunes";

export default function LabPageClient({ labId }: { labId: string }) {
  const router = useRouter();
  const tune = currentTune(useBook());
  const lab = labById(labId);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  // Every lab works on your tune, so the tune comes first.
  useEffect(() => {
    if (ready && !tune) router.replace("/");
  }, [ready, tune, router]);
  if (!ready || !lab || !tune) return <main className="sheet" />;

  const Screen = LAB_SCREENS[lab.id];
  return (
    <LabSessionProvider labId={labId as LabId}>
      <Screen key={`${lab.id}-${tune.id}`} lab={lab} tune={tune} />
    </LabSessionProvider>
  );
}
