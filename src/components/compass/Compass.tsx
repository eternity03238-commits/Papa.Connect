"use client";

import Link from "next/link";
import { useMemo } from "react";
import type { LessonSummary } from "@/content/summaries";
import type { SkillDimension } from "@/content/schema";
import { deriveCompass, type CompassLevel } from "@/lib/engine/compass";
import { progressFor } from "@/lib/engine/progress";
import { useLearning } from "@/lib/progress/LearningProvider";
import s from "./compass.module.css";

/** Short axis labels from D02, clockwise from the top. */
const AXIS_LABEL: Record<SkillDimension, string> = {
  development_autonomy: "Eigenständigkeit",
  listening: "Zuhören",
  conversation: "Gespräche",
  contact: "Kontakt",
  emotional_safety: "Gefühle",
  strengths: "Stärken",
  learning_support: "Lernbegleitung",
  conflict_patchwork: "Konflikte & Patchwork",
};

const LEVEL_LABEL: Record<CompassLevel, string> = {
  no_evidence: "Noch nicht genügend Übungsbeispiele",
  first: "Erste Übung",
  practicing: "In Übung",
  repeated: "Wiederholt gezeigt",
};
const RING: Record<Exclude<CompassLevel, "no_evidence">, number> = {
  first: 1,
  practicing: 2,
  repeated: 3,
};

const SIZE = 280;
const C = SIZE / 2;
const R = [0, 42, 78, 114];

function point(i: number, ring: number) {
  const a = -Math.PI / 2 + (i * 2 * Math.PI) / 8;
  return { x: C + Math.cos(a) * R[ring]!, y: C + Math.sin(a) * R[ring]! };
}

function Marker({ level, x, y }: { level: CompassLevel; x: number; y: number }) {
  if (level === "first") return <circle cx={x} cy={y} r={6} className={s.markHollow} />;
  if (level === "practicing") return <circle cx={x} cy={y} r={7} className={s.markFilled} />;
  if (level === "repeated")
    return (
      <path
        d={`M${x} ${y - 10} L${x + 10} ${y} L${x} ${y + 10} L${x - 10} ${y}Z`}
        className={s.markStrong}
      />
    );
  return null;
}

export function Compass({ lessons }: { lessons: LessonSummary[] }) {
  const { events, progress, ready } = useLearning();
  const axes = useMemo(() => deriveCompass(events, lessons, progress), [events, lessons, progress]);

  const nextLesson = (d: SkillDimension) => {
    const candidates = lessons.filter((l) => !l.skillTagsDerived && l.skillTags.includes(d));
    return (
      candidates.find((l) => progressFor(progress, l.id).status === "review_due") ??
      candidates.find((l) =>
        ["unseen", "skipped", "in_progress"].includes(progressFor(progress, l.id).status),
      ) ??
      candidates[0]
    );
  };

  return (
    <section className={s.compass} aria-labelledby="compass-title">
      <header>
        <h2 id="compass-title" className={s.title}>
          Dein Übungskompass
        </h2>
        <p className="muted">
          Was du bisher im Training gezeigt hast. Keine Bewertung deiner Beziehung.
        </p>
      </header>

      <div className={s.layout}>
        <svg className={s.svg} viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden focusable="false">
          {[1, 2, 3].map((ring) => (
            <circle key={ring} cx={C} cy={C} r={R[ring]} className={s.ring} />
          ))}
          {axes.map((a, i) => {
            const end = point(i, 3);
            const label = point(i, 3);
            const lx = C + (label.x - C) * 1.17;
            const ly = C + (label.y - C) * 1.17;
            return (
              <g key={a.dimension}>
                <line x1={C} y1={C} x2={end.x} y2={end.y} className={s.axis} />
                <text
                  x={lx}
                  y={ly}
                  className={s.num}
                  textAnchor="middle"
                  dominantBaseline="central"
                >
                  {i + 1}
                </text>
              </g>
            );
          })}
          {ready &&
            axes.map((a, i) =>
              a.level === "no_evidence" ? null : (
                <g key={a.dimension} className={s.markerIn}>
                  <Marker level={a.level} {...point(i, RING[a.level])} />
                </g>
              ),
            )}
        </svg>

        <ol className={s.list}>
          {axes.map((a, i) => {
            const lesson = nextLesson(a.dimension);
            return (
              <li key={a.dimension} className={s.row} data-level={a.level}>
                <span className={s.rowNum} aria-hidden>
                  {i + 1}
                </span>
                <span className={s.rowBody}>
                  <span className={s.rowTitle}>{AXIS_LABEL[a.dimension]}</span>
                  <span className={s.rowStatus}>
                    <span className={s.legendShape} data-level={a.level} aria-hidden />
                    {ready ? LEVEL_LABEL[a.level] : "…"}
                    {a.contexts > 0 && (
                      <span className="muted">
                        {" "}
                        · {a.contexts} {a.contexts === 1 ? "Übungssituation" : "Übungssituationen"}
                      </span>
                    )}
                  </span>
                  {a.reviewDue && <span className={s.due}>Wiederholung empfohlen</span>}
                  {lesson && (
                    <Link href={`/lesson/${lesson.id}`} className={s.next}>
                      {a.level === "no_evidence" ? "Erste Übung" : "Weiter üben"}: {lesson.title}
                    </Link>
                  )}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
      <p className="muted small">
        Gezählt wird nur deine erste Wahl in Lektionen mit fachlich zugeordneten Kompetenzen.
        Punkte, Selbsteinschätzungen und das bloße Abschließen zählen nicht. Wiederholt gezeigt
        heißt: in mindestens zwei verschiedenen Situationen an verschiedenen Tagen.
      </p>
    </section>
  );
}
