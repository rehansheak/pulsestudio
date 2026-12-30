import type { Metadata } from "next";
import { LABS } from "@/lib/labs";
import { APP_NAME } from "@/lib/brand";
import LabPageClient from "./LabPageClient";

export function generateStaticParams() {
  return LABS.map((lab) => ({ labId: lab.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ labId: string }> }): Promise<Metadata> {
  const { labId } = await params;
  const lab = LABS.find((l) => l.id === labId);
  return { title: lab ? `${lab.name}, ${APP_NAME}` : APP_NAME };
}

export default async function LabPage({
  params,
}: {
  params: Promise<{ labId: string }>;
}) {
  const { labId } = await params;
  return <LabPageClient labId={labId} />;
}
