"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { Lesson } from "@/content/normalize";
import type { LessonScience } from "@/content/science/load";
import { AhaInsight, MissionPlan, PerspectiveLab, type MissionChoice } from "@/components/science";
import { safety } from "@/content/safety";
import { SKILL_LABELS } from "@/content/schema";
import { Button, Chip, Dialog, DraftChip } from "@/components/ui";
import { LogoMark } from "@/components/ui/LightPath";
import type { SelfAssessment } from "@/lib/engine/events";
import { useLearning } from "@/lib/progress/LearningProvider";
import { detectIdentifiers, IDENTIFIER_LABELS } from "@/lib/privacy";
import { FeedbackPanel, QualityMark } from "./FeedbackPanel";
import s from "./lesson.module.css";

const STEPS = [
  { key: "intro", label: "Einstieg" },
  { key: "choice", label: "Entscheidung" },
  { key: "feedback", label: "Rückmeldung" },
  { key: "free", label: "Eigene Worte" },
  { key: "transfer", label: "Transfer" },
  { key: "mission", label: "Mission" },
] as const;
type StepKey = (typeof STEPS)[number]["key"];

export function LessonFlow({
  lesson,
  worldTitle,
  science,
}: {
  lesson: Lesson;
  worldTitle: string;
  /** optional Science & Connection add-on; without it the lesson runs unchanged */
  science?: LessonScience | null;
}) {
  const sosMoment = lesson.safetyRef
    ? safety.sos.categories.find((c) => c.id === lesson.safetyRef)
    : undefined;
  const router = useRouter();
  const { record } = useLearning();
  const [step, setStep] = useState<StepKey>("intro");
  const [choice, setChoice] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [missionChecked, setMissionChecked] = useState(false);
  const [missionChoice, setMissionChoice] = useState<MissionChoice>(null);
  // Only "Ausprobieren" maps to the existing mission_accepted event; fictional practice and
  // "Später" record nothing (no new event type, S07 sync contract).
  const missionAccepted = science ? missionChoice === "try" : missionChecked;
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const started = useRef(false);
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  const index = STEPS.findIndex((x) => x.key === step);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    record({ type: "lesson_started", lessonId: lesson.id, version: lesson.version });
  }, [lesson.id, lesson.version, record]);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    stepHeading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [step]);

  const go = (k: StepKey) => setStep(k);
  const option = lesson.options.find((o) => o.id === submitted);

  const finish = () => {
    if (finishing) return;
    setFinishing(true);
    record([
      { type: "lesson_completed", lessonId: lesson.id, version: lesson.version },
      ...(missionAccepted ? [{ type: "mission_accepted" as const, lessonId: lesson.id }] : []),
    ]);
    router.push(`/lesson/${lesson.id}/finish`);
  };

  return (
    <div className={s.flow}>
      <header className={s.top}>
        <button
          type="button"
          className={s.close}
          onClick={() => setLeaveOpen(true)}
          aria-label="Lektion verlassen"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
        <ol className={s.steps} aria-label="Fortschritt in der Lektion">
          {STEPS.map((x, i) => (
            <li
              key={x.key}
              className={i < index ? s.stepDone : i === index ? s.stepCurrent : undefined}
              aria-current={i === index ? "step" : undefined}
            >
              <span className="visually-hidden">
                {x.label}
                {i < index ? ", erledigt" : ""}
              </span>
            </li>
          ))}
        </ol>
        <span className={s.stepCount} aria-hidden>
          {index + 1}/{STEPS.length}
        </span>
      </header>

      <main id="main" className={s.main}>
        <div className={s.lessonHead}>
          <p className={s.world}>
            <LogoMark size={18} /> {worldTitle}
          </p>
          <h1 className={s.title}>{lesson.title}</h1>
          <div className={s.chips}>
            {lesson.skillTags.map((t) => (
              <Chip key={t}>{SKILL_LABELS[t]}</Chip>
            ))}
            {lesson.challenge && <Chip tone="accent">Abschlusstraining</Chip>}
            {lesson.status !== "approved" && <DraftChip />}
          </div>
        </div>

        <section key={step} className={s.stage} aria-labelledby="step-title">
          <p className={s.stepLabel}>
            Schritt {index + 1} von {STEPS.length}
          </p>
          <h2 id="step-title" ref={stepHeading} tabIndex={-1} className={s.stepTitle}>
            {STEP_TITLES[step]}
          </h2>

          {step === "intro" && (
            <>
              <Scene context={lesson.scenario.context} line={lesson.scenario.childLine} />
              <p className="muted">
                Welche Reaktion passt zu dieser Situation? Du kannst verschiedene Möglichkeiten
                ausprobieren.
              </p>
              <Actions>
                <Button onClick={() => go("choice")}>Reaktion wählen</Button>
              </Actions>
            </>
          )}

          {step === "choice" && (
            <>
              <Scene line={lesson.scenario.childLine} compact />
              <fieldset className={s.choices}>
                <legend className="visually-hidden">Wie reagierst du?</legend>
                {lesson.options.map((o) => (
                  <label
                    key={o.id}
                    className={s.choice}
                    data-selected={choice === o.id || undefined}
                  >
                    <input
                      type="radio"
                      name="choice"
                      value={o.id}
                      checked={choice === o.id}
                      onChange={() => setChoice(o.id)}
                    />
                    <span className={s.choiceDot} aria-hidden />
                    <span className={s.choiceText}>„{o.text}“</span>
                  </label>
                ))}
              </fieldset>
              <Actions>
                <Button
                  disabledReason={choice ? undefined : "Wähle zuerst eine der drei Reaktionen."}
                  onClick={() => {
                    const o = lesson.options.find((x) => x.id === choice)!;
                    record({
                      type: "choice_submitted",
                      lessonId: lesson.id,
                      optionId: o.id,
                      quality: o.quality,
                    });
                    setSubmitted(o.id);
                    go("feedback");
                  }}
                >
                  Antwort bestätigen
                </Button>
              </Actions>
            </>
          )}

          {step === "feedback" && option && (
            <>
              <FeedbackPanel option={option} objective={lesson.objective} />
              {science && <AhaInsight science={science} />}
              {science && <PerspectiveLab science={science} options={lesson.options} />}
              <details className={s.compare}>
                <summary>Alle drei Reaktionen vergleichen</summary>
                <ul>
                  {lesson.options.map((o) => (
                    <li key={o.id}>
                      <QualityMark quality={o.quality} />
                      <span>„{o.text}“</span>
                    </li>
                  ))}
                </ul>
              </details>
              <Actions>
                <Button onClick={() => go("free")}>Weiter</Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setChoice(null);
                    go("choice");
                  }}
                >
                  Andere Reaktion ausprobieren
                </Button>
              </Actions>
            </>
          )}

          {step === "free" && (
            <PracticeStep
              key="free"
              prompt={lesson.freeTask.prompt}
              situation={<Scene line={lesson.scenario.childLine} compact />}
              reveal={
                <>
                  <h3 className={s.revealTitle}>Eine mögliche Formulierung</h3>
                  {lesson.freeTask.modelAnswers.map((m) => (
                    <p key={m.text} className={s.model}>
                      „{m.text}“
                    </p>
                  ))}
                  <h3 className={s.revealTitle}>Worauf es ankommt</h3>
                  <ul className={s.rubric}>
                    {lesson.freeTask.rubric.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                  <p className="muted small">
                    Deine Worte dürfen anders klingen. Entscheidend ist die Haltung dahinter.
                  </p>
                </>
              }
              onAssess={(a) => {
                record({ type: "free_answer", lessonId: lesson.id, selfAssessment: a });
                go("transfer");
              }}
              onSkip={() => go("transfer")}
            />
          )}

          {step === "transfer" && (
            <PracticeStep
              key="transfer"
              prompt={lesson.transfer.prompt}
              situation={
                <div className={s.situation}>
                  <p className={s.situationLabel}>Neue Situation</p>
                  <p className={s.situationText}>{lesson.transfer.scenario}</p>
                </div>
              }
              reveal={
                <>
                  {lesson.transfer.modelAnswer && (
                    <>
                      <h3 className={s.revealTitle}>Eine mögliche Formulierung</h3>
                      <p className={s.model}>„{lesson.transfer.modelAnswer}“</p>
                    </>
                  )}
                  <h3 className={s.revealTitle}>Woran erkennst du eine hilfreiche Reaktion?</h3>
                  {lesson.sourceFormat === 2 ? (
                    <ul className={s.rubric}>
                      {lesson.freeTask.rubric.map((r) => (
                        <li key={r}>{r}</li>
                      ))}
                    </ul>
                  ) : (
                    <p>{lesson.objective}</p>
                  )}
                </>
              }
              onAssess={(a) => {
                record({ type: "transfer_done", lessonId: lesson.id, selfAssessment: a });
                go("mission");
              }}
              onSkip={() => go("mission")}
            />
          )}

          {step === "mission" && (
            <>
              {science ? (
                <MissionPlan science={science} value={missionChoice} onChange={setMissionChoice} />
              ) : (
                <div className={s.missionCard}>
                  <p className={s.missionLabel}>Mission für die nächsten Tage, freiwillig</p>
                  <p className={s.missionText}>{lesson.mission}</p>
                  <label className={s.toggle}>
                    <input
                      type="checkbox"
                      checked={missionChecked}
                      onChange={(e) => setMissionChecked(e.target.checked)}
                    />
                    <span>Mission übernehmen und später reflektieren</span>
                  </label>
                  <p className={s.missionNote}>
                    Du kannst die Mission auch für dich an einem ausgedachten Beispiel üben. Punkte
                    gibt es für deine Reflexion, nie für einen Kontakt oder die Reaktion deines
                    Kindes.
                  </p>
                </div>
              )}
              <ReflectionField prompt={lesson.reflection} />
              <Actions>
                <Button onClick={finish} loading={finishing}>
                  Lektion abschließen
                </Button>
              </Actions>
            </>
          )}
        </section>
        {sosMoment && (
          <aside className={s.sosMoment} aria-labelledby="sos-moment">
            <h2 id="sos-moment" className={s.sosTitle}>
              Wenn es gerade wirklich passiert: {sosMoment.title}
            </h2>
            <p className={s.sosSay}>„{sosMoment.say}“</p>
            <p className="small">{sosMoment.next}</p>
          </aside>
        )}
        {lesson.sources.length > 0 && (
          <details className={s.sources}>
            <summary>Worauf diese Lektion aufbaut</summary>
            <p className="small muted">
              Allgemeine Empfehlungen, an denen sich die Übung orientiert. Die Szene selbst ist
              erfunden und redaktionell abgeleitet.
            </p>
            <ul>
              {lesson.sources.map((src) => (
                <li key={src.url}>
                  <a href={src.url} rel="noopener noreferrer" target="_blank" className="small">
                    {src.title}
                    <span className="visually-hidden"> (öffnet in neuem Tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          </details>
        )}
        {science && (
          <p className="small">
            <Link href={`/knowledge/${lesson.id}`}>Mehr Wissen zu dieser Lektion</Link>: Aha,
            Perspektivlabor, neue Übungsvariante und Quellen.
          </p>
        )}
        {lesson.critical && (
          <p className={s.helpNote}>
            Beschäftigt dich gerade eine reale Situation? <Link href="/sos">Hilfe und Notruf</Link>
          </p>
        )}
      </main>

      <Dialog
        open={leaveOpen}
        onClose={() => setLeaveOpen(false)}
        title="Lektion verlassen?"
        actions={
          <>
            <Button variant="ghost" onClick={() => setLeaveOpen(false)}>
              Weiter üben
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                record({ type: "lesson_skipped", lessonId: lesson.id });
                router.push("/today");
              }}
            >
              Überspringen
            </Button>
            <Button onClick={() => router.push("/learn")}>Verlassen</Button>
          </>
        }
      >
        <p className="muted">
          Beim nächsten Öffnen beginnt die Lektion von vorn. „Überspringen“ markiert sie als
          übersprungen, nicht als geübt. Du kannst sie jederzeit wieder öffnen.
        </p>
      </Dialog>
    </div>
  );
}

const STEP_TITLES: Record<StepKey, string> = {
  intro: "Die Szene",
  choice: "Wie reagierst du?",
  feedback: "Was deine Reaktion bewirken kann",
  free: "In deinen eigenen Worten",
  transfer: "Gleiche Haltung, neue Lage",
  mission: "Mitnehmen in den Alltag",
};

function Actions({ children }: { children: ReactNode }) {
  return <div className={s.actions}>{children}</div>;
}

function Scene({
  context,
  line,
  compact,
}: {
  context?: string | null;
  line: string;
  compact?: boolean;
}) {
  return (
    <figure className={compact ? `${s.scene} ${s.sceneCompact}` : s.scene}>
      {context && <p className={s.sceneContext}>{context}</p>}
      <blockquote className={s.sceneLine}>
        <p>{line}</p>
      </blockquote>
      <figcaption className={s.sceneCaption}>Fiktive Szene, kein reales Kind</figcaption>
    </figure>
  );
}

function PracticeStep({
  prompt,
  situation,
  reveal,
  onAssess,
  onSkip,
}: {
  prompt: string;
  situation: ReactNode;
  reveal: ReactNode;
  onAssess: (a: SelfAssessment | null) => void;
  onSkip: () => void;
}) {
  const id = useId();
  const [text, setText] = useState("");
  const [revealed, setRevealed] = useState(false);
  const identifiers = detectIdentifiers(text);
  const enough = text.trim().length >= 8;

  return (
    <>
      {situation}
      <label htmlFor={id} className={s.prompt}>
        {prompt}
      </label>
      <textarea
        id={id}
        className={s.textarea}
        rows={4}
        value={text}
        onChange={(e) => setText(e.target.value)}
        readOnly={revealed}
        aria-describedby={`${id}-hint`}
        placeholder="Zum Beispiel so, wie du es am Telefon sagen würdest"
      />
      <p id={`${id}-hint`} className="muted small">
        Bleibt nur in diesem Schritt und wird nicht gespeichert. Bitte keine Namen, Adressen oder
        Kontaktdaten.
      </p>
      {identifiers.length > 0 && (
        <p className={s.warning} role="alert">
          Dein Text enthält vermutlich {identifiers.map((k) => IDENTIFIER_LABELS[k]).join(" und ")}.
          Für die Übung genügt eine allgemeine Beschreibung.
        </p>
      )}
      {!revealed ? (
        <Actions>
          <Button
            disabledReason={
              enough ? undefined : "Schreib zuerst ein paar Worte, dann kannst du vergleichen."
            }
            onClick={() => setRevealed(true)}
          >
            Mit Musterantwort vergleichen
          </Button>
          <Button variant="ghost" onClick={onSkip}>
            Überspringen
          </Button>
        </Actions>
      ) : (
        <>
          <div className={s.reveal}>{reveal}</div>
          <fieldset className={s.assess}>
            <legend>Wie sicher fühlst du dich mit deiner Antwort? (freiwillig)</legend>
            <div className={s.assessButtons}>
              <Button variant="secondary" onClick={() => onAssess("sure")}>
                Das traue ich mir zu
              </Button>
              <Button variant="secondary" onClick={() => onAssess("partly")}>
                Ich möchte weiter üben
              </Button>
              <Button variant="secondary" onClick={() => onAssess("unsure")}>
                Ich bin noch unsicher
              </Button>
            </div>
            <p className={`${s.assessNote} muted small`}>
              Deine Einschätzung dient nur deiner eigenen Orientierung. Sie ist keine Bewertung
              deiner Fähigkeiten.
            </p>
          </fieldset>
          <Actions>
            <Button variant="ghost" onClick={() => onAssess(null)}>
              Ohne Einschätzung weiter
            </Button>
          </Actions>
        </>
      )}
    </>
  );
}

function ReflectionField({ prompt }: { prompt: string }) {
  const id = useId();
  return (
    <div className={s.reflection}>
      <label htmlFor={id} className={s.prompt}>
        {prompt}
      </label>
      <textarea id={id} className={s.textarea} rows={3} aria-describedby={`${id}-hint`} />
      <p id={`${id}-hint`} className="muted small">
        Optional. Nur für dich, wird nicht gespeichert.
      </p>
    </div>
  );
}

export function LessonNotCompleted({ id }: { id: number }) {
  return (
    <p>
      Diese Lektion ist noch nicht abgeschlossen. <Link href={`/lesson/${id}`}>Lektion öffnen</Link>
    </p>
  );
}
