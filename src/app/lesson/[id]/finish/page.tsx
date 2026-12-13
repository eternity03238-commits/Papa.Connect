import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLesson, loadContent } from "@/content/load";
import { FinishView } from "@/components/lesson/FinishView";

export function generateStaticParams() {
  return loadContent().lessons.map((l) => ({ id: String(l.id) }));
}
export const dynamicParams = false;
export const metadata: Metadata = { title: "Lektion abgeschlossen" };

export default async function FinishPage({ params }: { params: Promise<{ id: string }> }) {
  const lesson = getLesson(Number((await params).id));
  if (!lesson) notFound();
  return <FinishView lessonId={lesson.id} title={lesson.title} mission={lesson.mission} />;
}
