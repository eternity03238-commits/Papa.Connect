"use client";

import Link from "next/link";
import { useId, useMemo, useState } from "react";
import type { LessonSummary } from "@/content/summaries";
import { Button, ButtonLink, EmptyState, ProgressRing, useToast } from "@/components/ui";
import { MAX_REVIEWS_PER_SESSION } from "@/lib/engine/planner";
import { progressFor } from "@/lib/engine/progress";
import { reviewCardFor } from "@/lib/engine/variation";
import { XP } from "@/lib/engine/xp";
import { useLearning } from "@/lib/progress/LearningProvider";
import { ui } from "@/content/ui";
import s from "./review.module.css";

export function ReviewSession({ lessons }: { lessons: LessonSummary[] }) {
  const { ready } = useLearning();
  if (!ready) return <div aria-busy="true" />;
  return <Session lessons={lessons} />;
}

function Session({ lessons }: { lessons: LessonSummary[] }) {
  const { progress, now, record } = useLearning();
  const toast = useToast();
  const byId = useMemo(() => new Map(lessons.map((l) => [l.id, l])), [lessons]);

  // Freeze the queue when the session opens so grading does not reshuffle it.
  const [queue] = useState<number[]>(() =>
    [...progress.values()]
      .filter((p) => p.review && p.review.dueAt <= now)
      .sort((a, b) => a.review!.dueAt.localeCompare(b.review!.dueAt) || a.lessonId - b.lessonId)
      .slice(0, MAX_REVIEWS_PER_SESSION)
      .map((p) => p.lessonId),
  );
  const [position, setPosition] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const answerId = useId();

  const practiced = [...progress.values()]
    .filter((p) => p.completedAt)
    .map((p) => byId.get(p.lessonId)!)
    .filter(Boolean);

  if (!queue.length || position >= queue.length) {
    const finished = queue.length > 0;
    return (
      <div className={s.page}>
        <h1>{finished ? "Wiederholung geschafft" : "Wiederholen"}</h1>
        <EmptyState
          art={finished ? "today-done" : "review-empty"}
          title={finished ? "Für heute ist alles abgerufen." : ui.empty.review_empty.title}
          action={
            <ButtonLink href={finished ? "/today" : "/learn"} variant="secondary">
              {finished ? "Zu Heute" : ui.empty.review_empty.action}
            </ButtonLink>
          }
        >
          {finished
            ? "Die nächsten Karten kommen in größeren Abständen wieder. So bleibt das Gelernte länger verfügbar."
            : ui.empty.review_empty.body}
        </EmptyState>
        {practiced.length > 0 && (
          <section className={s.voluntary} aria-labelledby="voluntary">
            <h2 id="voluntary" className={s.h2}>
              Freiwillig trainieren
            </h2>
            <p className="muted">Ohne Punkte, einfach zum Auffrischen.</p>
            <ul>
              {practiced.slice(0, 5).map((l) => (
                <li key={l.id}>
                  <Link href={`/lesson/${l.id}`}>{l.title}</Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    );
  }

  const lesson = byId.get(queue[position]!)!;
  const p = progressFor(progress, lesson.id);
  // S07: deterministic rotation through the three recall cards and the new practice variant.
  const card = reviewCardFor(p.review?.cycle ?? 0, lesson.recall.length, Boolean(lesson.variant));
  const variant = card.kind === "variant" ? lesson.variant : null;
  const recall = card.kind === "recall" ? lesson.recall[card.index]! : null;

  const grade = (g: "sure" | "unsure" | "skipped") => {
    if (p.review)
      record({ type: "review_graded", lessonId: lesson.id, grade: g, cycle: p.review.cycle });
    if (g !== "skipped")
      toast({ text: g === "sure" ? "Abgerufen" : "Kommt morgen wieder", xp: XP.review });
    setRevealed(false);
    setPosition((x) => x + 1);
  };

  return (
    <div className={s.page}>
      <div className={s.head}>
        <h1>Wiederholen</h1>
        <ProgressRing
          value={position}
          max={queue.length}
          size={48}
          label={`Karte ${position + 1} von ${queue.length}`}
        >
          {position + 1}/{queue.length}
        </ProgressRing>
      </div>

      <article key={lesson.id} className={s.card} aria-labelledby={`card-${lesson.id}`}>
        <p className={s.from}>Aus „{lesson.title}“</p>
        {variant ? (
          <>
            <p className={s.from}>Neue Variante</p>
            <h2 id={`card-${lesson.id}`} className={s.situation}>
              <label htmlFor={answerId}>{variant.prompt}</label>
            </h2>
          </>
        ) : lesson.recallStandalone ? (
          <h2 id={`card-${lesson.id}`} className={s.situation}>
            <label htmlFor={answerId}>{recall!.prompt}</label>
          </h2>
        ) : (
          <>
            <h2 id={`card-${lesson.id}`} className={s.situation}>
              {lesson.transferScenario}
            </h2>
            <label htmlFor={answerId} className={s.prompt}>
              {recall!.prompt}
            </label>
          </>
        )}
        <textarea
          id={answerId}
          className={s.textarea}
          rows={3}
          placeholder="Erst selbst erinnern, dann aufdecken"
        />
        <p className="muted small">Wird nicht gespeichert.</p>

        {!revealed ? (
          <div className={s.actions}>
            <Button onClick={() => setRevealed(true)}>
              {variant ? "Beispiel ansehen" : "Aufdecken"}
            </Button>
            <Button variant="ghost" onClick={() => grade("skipped")}>
              Überspringen
            </Button>
          </div>
        ) : (
          <>
            <div className={s.answer}>
              {variant ? (
                <>
                  <p className={s.answerLabel}>Ein mögliches Beispiel</p>
                  <p className={s.answerQuote}>„{variant.modelAnswer}“</p>
                  <p className="muted small">Deine Worte dürfen anders klingen.</p>
                </>
              ) : recall!.answer ? (
                <>
                  <p className={s.answerLabel}>Eine mögliche Antwort</p>
                  <p className={s.answerText}>{recall!.answer}</p>
                </>
              ) : (
                <>
                  <p className={s.answerLabel}>Die Regel</p>
                  <p>{lesson.objective}</p>
                  <p className={s.answerLabel}>Zum Beispiel</p>
                  <p className={s.answerQuote}>„{lesson.helpfulAnswer}“</p>
                </>
              )}
            </div>
            <fieldset className={s.grade}>
              <legend>Hattest du es parat?</legend>
              <div className={s.actions}>
                <Button variant="secondary" onClick={() => grade("sure")}>
                  Ja, sicher
                </Button>
                <Button variant="secondary" onClick={() => grade("unsure")}>
                  Eher nicht
                </Button>
              </div>
            </fieldset>
          </>
        )}
      </article>
    </div>
  );
}
