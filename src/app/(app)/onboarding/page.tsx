"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ui } from "@/content/ui";
import { SKILL_LABELS, type SkillDimension } from "@/content/schema";
import { Button, Notice } from "@/components/ui";
import { useLearning } from "@/lib/progress/LearningProvider";
import {
  readPrefs,
  suggestFocus,
  writePrefs,
  type ContactForm,
  type LearningTime,
} from "@/lib/prefs/preferences";
import s from "./onboarding.module.css";

type Step = "goals" | "time" | "contact" | "quiz" | "result";
const ORDER: Step[] = ["goals", "time", "contact", "quiz", "result"];
const o = ui.onboarding;

export default function OnboardingPage() {
  const { ready } = useLearning();
  // prefs live in localStorage: render the form only after hydration to avoid mismatches
  if (!ready) return <div aria-busy="true" />;
  return <Onboarding />;
}

function Onboarding() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("goals");
  const [goals, setGoals] = useState<SkillDimension[]>(() => readPrefs().goals);
  const [time, setTime] = useState<LearningTime | null>(() => readPrefs().learningTime);
  const [contact, setContact] = useState<ContactForm[]>(() => readPrefs().contactForms);
  const [quizIndex, setQuizIndex] = useState(0);
  const [answers, setAnswers] = useState<Partial<Record<SkillDimension, 0 | 1 | 2>>>({});
  const [adopt, setAdopt] = useState<SkillDimension[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    heading.current?.focus({ preventScroll: true });
  }, [step, quizIndex]);

  const index = ORDER.indexOf(step);
  const toggle = <T,>(list: T[], v: T) =>
    list.includes(v) ? list.filter((x) => x !== v) : [...list, v];

  const finish = (extra: SkillDimension[]) => {
    writePrefs({
      goals: [...new Set([...goals, ...extra])],
      learningTime: time,
      contactForms: contact,
      onboardedAt: new Date().toISOString(),
    });
    router.push("/today");
  };

  const question = o.assessment.questions[quizIndex];

  return (
    <div className={s.page}>
      <header className={s.head}>
        <p className={s.progress} aria-hidden>
          {ORDER.slice(0, 4).map((x, i) => (
            <span
              key={x}
              data-done={i < index || undefined}
              data-current={i === index || undefined}
            />
          ))}
        </p>
        <h1 ref={heading} tabIndex={-1}>
          {step === "goals" && o.title}
          {step === "time" && o.learning_time.label}
          {step === "contact" && o.contact_form.label}
          {step === "quiz" && o.assessment.title}
          {step === "result" && "Dein Einstieg"}
        </h1>
        {step === "goals" && <p className="muted">{o.intro}</p>}
      </header>

      {step === "goals" && (
        <fieldset className={s.fieldset}>
          <legend className={s.legend}>{o.goals.label}</legend>
          <div className={s.chips}>
            {o.goals.options.map(([id, label]) => (
              <label key={id} className={s.chip} data-checked={goals.includes(id) || undefined}>
                <input
                  type="checkbox"
                  checked={goals.includes(id)}
                  onChange={() => setGoals((g) => toggle(g, id))}
                />
                {label}
              </label>
            ))}
          </div>
          <div className={s.actions}>
            <Button onClick={() => setStep("time")}>Weiter</Button>
            <Button variant="ghost" onClick={() => router.push("/today")}>
              Später
            </Button>
          </div>
        </fieldset>
      )}

      {step === "time" && (
        <fieldset className={s.fieldset}>
          <legend className="visually-hidden">{o.learning_time.label}</legend>
          <div className={s.chips}>
            {o.learning_time.options.map(([id, label]) => (
              <label key={id} className={s.chip} data-checked={time === id || undefined}>
                <input
                  type="radio"
                  name="time"
                  checked={time === id}
                  onChange={() => setTime(id)}
                />
                {label}
              </label>
            ))}
          </div>
          <div className={s.actions}>
            <Button onClick={() => setStep("contact")}>Weiter</Button>
            <Button variant="ghost" onClick={() => setStep("goals")}>
              Zurück
            </Button>
          </div>
        </fieldset>
      )}

      {step === "contact" && (
        <fieldset className={s.fieldset}>
          <legend className="visually-hidden">{o.contact_form.label}</legend>
          <div className={s.chips}>
            {o.contact_form.options.map(([id, label]) => (
              <label key={id} className={s.chip} data-checked={contact.includes(id) || undefined}>
                <input
                  type="checkbox"
                  checked={contact.includes(id)}
                  onChange={() => setContact((c) => toggle(c, id))}
                />
                {label}
              </label>
            ))}
          </div>
          <Notice>{o.assessment.intro}</Notice>
          <div className={s.actions}>
            <Button onClick={() => setStep("quiz")}>Acht Situationen ansehen</Button>
            <Button variant="secondary" onClick={() => finish([])}>
              Ohne Situationen abschließen
            </Button>
            <Button variant="ghost" onClick={() => setStep("time")}>
              Zurück
            </Button>
          </div>
        </fieldset>
      )}

      {step === "quiz" && question && (
        <fieldset className={s.fieldset} key={question.id}>
          <legend className={s.legend}>
            <span className="muted small">
              Situation {quizIndex + 1} von {o.assessment.questions.length}
            </span>
            <span className={s.scenario}>{question.scenario}</span>
          </legend>
          <div className={s.options}>
            {question.options.map((opt) => (
              <button
                key={opt.text}
                type="button"
                className={s.option}
                onClick={() => {
                  const next = { ...answers, [question.dimension]: opt.score };
                  setAnswers(next);
                  if (quizIndex + 1 < o.assessment.questions.length) setQuizIndex(quizIndex + 1);
                  else {
                    setAdopt(suggestFocus(next).filter((d) => !goals.includes(d)));
                    setStep("result");
                  }
                }}
              >
                {opt.text}
              </button>
            ))}
          </div>
          <div className={s.actions}>
            <Button variant="ghost" onClick={() => finish([])}>
              Abbrechen und ohne Vorschläge abschließen
            </Button>
          </div>
        </fieldset>
      )}

      {step === "result" && (
        <section className={s.fieldset} aria-labelledby="result-title">
          <p id="result-title">{o.assessment.result}</p>
          {suggestFocus(answers).length > 0 ? (
            <fieldset className={s.fieldsetInner}>
              <legend className={s.legend}>Diese Bereiche könnten als Nächstes passen:</legend>
              <div className={s.chips}>
                {suggestFocus(answers).map((d) => (
                  <label
                    key={d}
                    className={s.chip}
                    data-checked={adopt.includes(d) || goals.includes(d) || undefined}
                  >
                    <input
                      type="checkbox"
                      checked={adopt.includes(d) || goals.includes(d)}
                      disabled={goals.includes(d)}
                      onChange={() => setAdopt((a) => toggle(a, d))}
                    />
                    {SKILL_LABELS[d]}
                    {goals.includes(d) ? " (schon gewählt)" : ""}
                  </label>
                ))}
              </div>
            </fieldset>
          ) : (
            <p className="muted">Keine zusätzlichen Vorschläge. Deine gewählten Ziele bleiben.</p>
          )}
          <p className="muted small">
            Deine Antworten auf die Situationen werden nicht gespeichert, nur die Ziele, die du
            übernimmst.
          </p>
          <div className={s.actions}>
            <Button onClick={() => finish(adopt)}>Einstieg speichern</Button>
          </div>
        </section>
      )}
    </div>
  );
}
