import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLesson, getLessonScience, loadContent } from "@/content/load";
import { SKILL_LABELS } from "@/content/schema";
import { Chip } from "@/components/ui";
import {
  MissionPlan,
  PerspectiveLab,
  RamReflection,
  ReviewChip,
  SafeText,
  SCIENCE_NOTE,
  SourceList,
  VariantPractice,
} from "@/components/science";
import s from "../knowledge.module.css";

export function generateStaticParams() {
  return [...loadContent().science.byLesson.keys()].map((id) => ({ id: String(id) }));
}
export const dynamicParams = false;

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lesson = getLesson(Number((await params).id));
  return { title: lesson ? `Wissen: ${lesson.title}` : "Wissen" };
}

/** All 100 add-ons reachable from the library (S02–S06 item 8), no lesson attempt required. */
export default async function KnowledgeLessonPage({ params }: Props) {
  const id = Number((await params).id);
  const lesson = getLesson(id);
  const science = getLessonScience(id);
  if (!lesson || !science) notFound();
  const world = loadContent().worlds[lesson.world - 1]!;

  return (
    <article className={s.page}>
      <p>
        <Link href="/knowledge">← Wissen</Link>
      </p>
      <header className={s.intro}>
        <p className={s.meta}>
          {world.title} · Lektion {lesson.id}
        </p>
        <h1>{lesson.title}</h1>
        <p className={s.chips}>
          {lesson.skillTags.map((t) => (
            <Chip key={t}>{SKILL_LABELS[t]}</Chip>
          ))}
          <ReviewChip />
        </p>
      </header>

      <section className={s.section} aria-labelledby="aha">
        <h2 id="aha" className={s.h2}>
          Aha-Moment
        </h2>
        <p className={s.aha}>
          <SafeText>{science.aha}</SafeText>
        </p>
        <h3 className={s.h3}>Warum könnte das helfen?</h3>
        <p>
          <SafeText>{science.theory}</SafeText>
        </p>
      </section>

      <section className={s.section} aria-labelledby="perspective">
        <h2 id="perspective" className={s.h2}>
          Perspektivlabor
        </h2>
        <p className="muted small">
          Die Szene: „{lesson.scenario.childLine}“ (fiktiv, kein reales Kind)
        </p>
        <PerspectiveLab
          science={science}
          options={lesson.options}
          defaultOpen
          action={
            <p>
              <Link href={`/lesson/${lesson.id}`}>In der Lektion eine Reaktion ausprobieren</Link>
            </p>
          }
        />
      </section>

      <section className={s.section} aria-labelledby="variant">
        <h2 id="variant" className={s.h2}>
          Neue Übungsvariante
        </h2>
        <VariantPractice
          prompt={science.variant.prompt}
          modelAnswer={science.variant.modelAnswer}
        />
      </section>

      <section className={s.section} aria-labelledby="mission">
        <h2 id="mission" className={s.h2}>
          Mitnehmen in den Alltag
        </h2>
        <MissionPlan science={science} readOnly />
        <p className="small muted">
          Übernehmen kannst du die Mission am Ende der{" "}
          <Link href={`/lesson/${lesson.id}`}>Lektion</Link>.
        </p>
      </section>

      <section className={s.section} aria-labelledby="reflection">
        <h2 id="reflection" className={s.h2}>
          Reflexion
        </h2>
        <RamReflection prompt={science.reflection} />
      </section>

      <section className={s.section} aria-labelledby="sources">
        <h2 id="sources" className={s.h2}>
          Worauf stützt sich das?
        </h2>
        <SourceList sources={science.sources} />
        <p className="small muted">{SCIENCE_NOTE}</p>
      </section>
    </article>
  );
}
