"use client";

import { ButtonLink, ProgressRing } from "@/components/ui";
import { LogoMark } from "@/components/ui/LightPath";
import { progressFor } from "@/lib/engine/progress";
import { useLearning } from "@/lib/progress/LearningProvider";
import { formatRelativeDay } from "@/lib/format";
import s from "./finish.module.css";

const XP_LABELS = {
  lesson: "Lektion geübt",
  free_answer: "Eigene Worte gefunden",
  mission: "Mission reflektiert",
  review: "Wiederholung",
  world: "Welt abgeschlossen",
} as const;

export function FinishView({
  lessonId,
  title,
  mission,
}: {
  lessonId: number;
  title: string;
  mission: string;
}) {
  const { ready, progress, xp, events, now } = useLearning();
  const p = progressFor(progress, lessonId);
  const ORDER = ["lesson", "free_answer", "mission"];
  const lessonXp = xp
    .filter((x) => x.sourceId === lessonId && ORDER.includes(x.type))
    .sort((a, b) => ORDER.indexOf(a.type) - ORDER.indexOf(b.type));
  const gained = lessonXp.reduce((sum, x) => sum + x.points, 0);
  const completions = events.filter(
    (e) => e.type === "lesson_completed" && e.lessonId === lessonId,
  ).length;

  if (!ready) return <main id="main" className={s.page} aria-busy="true" />;

  if (!p.completedAt) {
    return (
      <main id="main" className={s.page}>
        <h1>Noch nicht abgeschlossen</h1>
        <p className="muted">Diese Lektion hast du auf diesem Gerät noch nicht beendet.</p>
        <ButtonLink href={`/lesson/${lessonId}`}>Lektion öffnen</ButtonLink>
      </main>
    );
  }

  return (
    <main id="main" className={s.page}>
      <div className={s.seal}>
        <ProgressRing value={1} max={1} size={132} stroke={5} label="Lektion geübt">
          <span className={s.sealInner}>
            <LogoMark size={44} />
          </span>
        </ProgressRing>
      </div>
      <h1 className={s.title}>Geübt: {title}</h1>
      <p className="muted">
        {completions > 1
          ? "Du hast diese Lektion erneut geübt. Punkte gibt es pro Lektion einmal, das Üben zählt trotzdem."
          : "Du hast eine neue Reaktion ausprobiert. Nimm dir daraus mit, was zu deinem nächsten Gespräch passt."}
      </p>

      <dl className={s.ledger}>
        {lessonXp.map((x) => (
          <div key={x.key} className={s.row}>
            <dt>{XP_LABELS[x.type]}</dt>
            <dd>+{x.points} XP</dd>
          </div>
        ))}
        <div className={`${s.row} ${s.total}`}>
          <dt>Diese Lektion</dt>
          <dd data-testid="lesson-xp">{gained} XP</dd>
        </div>
      </dl>

      <ul className={s.next}>
        {p.review && (
          <li>
            <strong>Abrufkarte {formatRelativeDay(p.review.dueAt, now)}</strong>
            <span className="muted">Kurzes Erinnern nach einer Pause festigt das Gelernte.</span>
          </li>
        )}
        {p.missionAccepted && !p.missionReflected && (
          <li>
            <strong>Deine Mission</strong>
            <span className="muted">
              {mission} Unter „Heute“ kannst du sie später reflektieren.
            </span>
          </li>
        )}
      </ul>

      <div className={s.actions}>
        <ButtonLink href="/today">Zurück zu Heute</ButtonLink>
        <ButtonLink href="/learn" variant="ghost">
          Alle Lektionen
        </ButtonLink>
      </div>
    </main>
  );
}
