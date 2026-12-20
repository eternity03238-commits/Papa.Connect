"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { START_PATH } from "@/content/normalize";
import type { LessonSummary } from "@/content/summaries";
import { SKILL_LABELS } from "@/content/schema";
import { Button, ButtonLink, Dialog, EmptyState, Notice, useToast } from "@/components/ui";
import { LightPath } from "@/components/ui/LightPath";
import { planSession } from "@/lib/engine/planner";
import { recentDifficultDimensions } from "@/lib/engine/variation";
import { progressFor } from "@/lib/engine/progress";
import { XP } from "@/lib/engine/xp";
import { useLearning } from "@/lib/progress/LearningProvider";
import { useAccount } from "@/lib/auth/AccountProvider";
import { usePreferences } from "@/lib/prefs/usePreferences";
import type { LearningTime } from "@/lib/prefs/preferences";
import { ui } from "@/content/ui";
import { formatRelativeDay } from "@/lib/format";
import s from "./today.module.css";

function timeLine(t: LearningTime | null): string {
  if (t === "3")
    return "Für heute reichen drei Minuten: eine Wiederholung oder der erste Schritt einer Lektion.";
  if (t === "10")
    return "Du hast etwa zehn Minuten: eine Lektion und deine fälligen Wiederholungen.";
  return "Eine Lektion dauert etwa fünf Minuten. Heute ist kein Muss.";
}

function greeting(ready: boolean) {
  if (!ready) return "Hallo.";
  const h = new Date().getHours();
  if (h < 5) return "Gute Nacht.";
  if (h < 11) return "Guten Morgen.";
  if (h < 18) return "Guten Tag.";
  return "Guten Abend.";
}

export function TodayView({
  lessons,
  worlds,
}: {
  lessons: LessonSummary[];
  worlds: { id: number; title: string }[];
}) {
  const { progress, now, ready, events, record } = useLearning();
  const toast = useToast();
  const account = useAccount();
  const prefs = usePreferences();
  const byId = useMemo(() => new Map(lessons.map((l) => [l.id, l])), [lessons]);
  const [showAlternatives, setShowAlternatives] = useState(false);
  const [missionFor, setMissionFor] = useState<number | null>(null);

  const recent = useMemo(
    () =>
      events
        .filter((e) => e.type === "lesson_completed")
        .map((e) => e.lessonId)
        .reverse(),
    [events],
  );
  const followUp = useMemo(
    () =>
      recentDifficultDimensions(events, (id) => {
        const l = byId.get(id);
        return l && !l.skillTagsDerived ? l.skillTags : undefined;
      }),
    [events, byId],
  );
  const plan = useMemo(
    () =>
      planSession({
        lessons,
        progress,
        now,
        goals: prefs.goals,
        startPath: START_PATH,
        recentLessonIds: recent,
        followUp,
      }),
    [lessons, progress, now, recent, prefs.goals, followUp],
  );

  const pathSteps = START_PATH.map((id) => ({
    id,
    title: byId.get(id)?.title ?? "",
    done: ["practiced", "review_due", "consolidated"].includes(progressFor(progress, id).status),
  }));
  const doneCount = pathSteps.filter((p) => p.done).length;
  const currentIndex =
    plan.reason === "start_path" ? START_PATH.indexOf(plan.next!) : START_PATH.length - 1;
  const next = plan.next !== null ? byId.get(plan.next) : undefined;

  const upcoming = [...progress.values()]
    .filter((p) => p.review && p.review.dueAt > now)
    .sort((a, b) => a.review!.dueAt.localeCompare(b.review!.dueAt))[0];
  const openMissions = [...progress.values()].filter(
    (p) => p.missionAccepted && !p.missionReflected,
  );

  return (
    <div className={s.page}>
      <header className={s.intro}>
        <h1>{greeting(ready)}</h1>
        <p className="muted">{timeLine(prefs.learningTime)}</p>
      </header>

      {ready && !prefs.onboardedAt && (
        <aside className={s.onboard} aria-labelledby="onboard-title">
          <div>
            <h2 id="onboard-title" className={s.onboardTitle}>
              Einstieg anpassen
            </h2>
            <p className="muted small">
              Wähle, woran du arbeiten möchtest. Dauert etwa eine Minute und ist freiwillig.
            </p>
          </div>
          <ButtonLink href="/onboarding" variant="secondary">
            Ziele wählen
          </ButtonLink>
        </aside>
      )}

      {!next && ready && (
        <EmptyState
          art="today-done"
          title={ui.empty.today_done.title}
          action={
            <ButtonLink href="/learn" variant="secondary">
              {ui.empty.today_done.action}
            </ButtonLink>
          }
        >
          {ui.empty.today_done.body}
        </EmptyState>
      )}

      {next && (
        <section className={s.hero} aria-labelledby="next-title">
          <div className={s.heroTop}>
            <p className={s.heroKicker}>
              {plan.reason === "start_path"
                ? `14 Tage für mehr Verbindung, Tag ${currentIndex + 1}`
                : `Vorschlag aus „${worlds[next.world - 1]?.title}“`}
            </p>
            {plan.reason === "start_path" && (
              <p className={s.heroCount} aria-hidden>
                {doneCount}/14
              </p>
            )}
          </div>
          {plan.reason === "start_path" && (
            <LightPath
              steps={pathSteps}
              current={currentIndex}
              label={`Startpfad: ${doneCount} von 14 Tagen erledigt.`}
            />
          )}
          <h2 id="next-title" className={s.heroTitle}>
            {next.title}
          </h2>
          <p className={s.heroObjective}>{next.objective}</p>
          {plan.reason === "priority" && plan.followUp === next.id && (
            <p className={s.heroKicker}>
              Vorschlag, weil deine letzte Übung schwierig war. Du kannst jederzeit wechseln.
            </p>
          )}
          <div className={s.heroActions}>
            <ButtonLink href={`/lesson/${next.id}`} variant="onNight">
              Lektion starten
            </ButtonLink>
            {plan.alternatives.length > 0 && (
              <button
                type="button"
                className={s.heroSwitch}
                aria-expanded={showAlternatives}
                aria-controls="alternatives"
                onClick={() => setShowAlternatives((v) => !v)}
              >
                Lieber etwas anderes
              </button>
            )}
          </div>
          {showAlternatives && (
            <ul id="alternatives" className={s.alternatives}>
              {plan.alternatives.map((id) => {
                const l = byId.get(id)!;
                return (
                  <li key={id}>
                    <Link href={`/lesson/${id}`}>
                      <span>{l.title}</span>
                      <span className={s.altMeta}>
                        {id === plan.followUp
                          ? `Passt zu deiner letzten Übung: ${SKILL_LABELS[l.skillTags.find((t) => followUp?.dimensions.includes(t)) ?? l.skillTags[0]!]}`
                          : SKILL_LABELS[l.skillTags[0]!]}
                      </span>
                    </Link>
                  </li>
                );
              })}
              <li>
                <Link href="/learn">
                  <span>Alle Lektionen ansehen</span>
                </Link>
              </li>
            </ul>
          )}
        </section>
      )}

      <section className={s.block} aria-labelledby="reviews-title">
        <h2 id="reviews-title" className={s.blockTitle}>
          Wiederholen
        </h2>
        {plan.reviews.length ? (
          <div className={s.reviewTeaser}>
            <p>
              {plan.reviews.length === 1
                ? "Eine Abrufkarte ist fällig."
                : `${plan.reviews.length} Abrufkarten sind fällig.`}{" "}
              <span className="muted">Kurz erinnern festigt mehr als erneut lesen.</span>
            </p>
            <ul className={s.reviewList}>
              {plan.reviews.map((id) => (
                <li key={id}>{byId.get(id)?.title}</li>
              ))}
            </ul>
            <ButtonLink href="/review">Wiederholung starten</ButtonLink>
          </div>
        ) : (
          <p className="muted">
            {upcoming
              ? `Nichts fällig. Nächste Abrufkarte ${formatRelativeDay(upcoming.review!.dueAt, now)}.`
              : "Nach deiner ersten Lektion erscheinen hier kurze Abrufkarten, zeitlich verteilt."}
          </p>
        )}
      </section>

      <section className={s.block} aria-labelledby="quick-title">
        <h2 id="quick-title" className={s.blockTitle}>
          Gespräch vorbereiten
        </h2>
        <p className="muted">
          Kurze Karten für vor oder nach einem Gespräch. Freiwillig, ohne Punkte, nichts wird
          gespeichert. Heute lieber nur üben? Auch gut.
        </p>
        <ul className={s.quickLinks}>
          <li>
            <Link href="/call">Vor einem Gespräch</Link>
          </li>
          <li>
            <Link href="/call/after">Danach reflektieren</Link>
          </li>
        </ul>
      </section>

      {openMissions.length > 0 && (
        <section className={s.block} aria-labelledby="missions-title">
          <h2 id="missions-title" className={s.blockTitle}>
            Deine Missionen
          </h2>
          <ul className={s.missions}>
            {openMissions.map((m) => (
              <li key={m.lessonId} className={s.mission}>
                <div>
                  <p className={s.missionText}>{byId.get(m.lessonId)?.title}</p>
                  <p className="muted small">Ausprobiert oder nicht: beides ist in Ordnung.</p>
                </div>
                <Button variant="secondary" onClick={() => setMissionFor(m.lessonId)}>
                  Reflektieren
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {account.status === "signed_in" ? (
        <Notice>
          Dein Fortschritt ist in deinem Konto gesichert. <Link href="/settings">Konto</Link>
        </Notice>
      ) : account.status === "signed_out" ? (
        <Notice icon="device">
          Dein Fortschritt bleibt bisher nur in diesem Browser.{" "}
          <Link href="/login">Anmelden und sichern</Link>
        </Notice>
      ) : (
        <Notice icon="device">
          Dein Fortschritt bleibt in diesem Browser auf diesem Gerät.{" "}
          <Link href="/settings">Daten verwalten</Link>
        </Notice>
      )}

      <MissionDialog
        lesson={missionFor !== null ? byId.get(missionFor) : undefined}
        onClose={() => setMissionFor(null)}
        onDone={(id) => {
          record({ type: "mission_reflected", lessonId: id });
          setMissionFor(null);
          toast({ text: "Mission reflektiert", xp: XP.mission });
        }}
      />
    </div>
  );
}

function MissionDialog({
  lesson,
  onClose,
  onDone,
}: {
  lesson?: LessonSummary;
  onClose: () => void;
  onDone: (id: number) => void;
}) {
  const [text, setText] = useState("");
  return (
    <Dialog
      open={Boolean(lesson)}
      onClose={onClose}
      title="Mission reflektieren"
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Später
          </Button>
          <Button onClick={() => lesson && onDone(lesson.id)}>Reflexion abschließen</Button>
        </>
      }
    >
      <p className="muted">{lesson?.title}</p>
      <label className={s.field}>
        <span>Was hast du ausprobiert, und was hast du dabei an dir selbst bemerkt?</span>
        <textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <p className="muted small">
        Dein Text wird nicht gespeichert. Es zählt nur, dass du reflektiert hast, nicht wie das
        Gespräch lief.
      </p>
    </Dialog>
  );
}
