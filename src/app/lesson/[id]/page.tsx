import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLesson, getLessonScience, loadContent } from "@/content/load";
import { LessonFlow } from "@/components/lesson/LessonFlow";

export function generateStaticParams() {
  return loadContent().lessons.map((l) => ({ id: String(l.id) }));
}
export const dynamicParams = false;

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lesson = getLesson(Number((await params).id));
  return { title: lesson?.title ?? "Lektion" };
}

export default async function LessonPage({ params }: Props) {
  const lesson = getLesson(Number((await params).id));
  if (!lesson) notFound();
  const world = loadContent().worlds[lesson.world - 1]!;
  return (
    <LessonFlow
      lesson={lesson}
      worldTitle={world.title}
      science={getLessonScience(lesson.id) ?? null}
    />
  );
}
