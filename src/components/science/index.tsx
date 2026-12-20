"use client";

import Link from "next/link";
import { Fragment, useId, useState, type ReactNode } from "react";
import type { Lesson } from "@/content/normalize";
import type { LessonScience } from "@/content/science/load";
import { Button, Chip } from "@/components/ui";
import { detectIdentifiers, IDENTIFIER_LABELS } from "@/lib/privacy";
import s from "./science.module.css";

/** Editorial status, visible wherever science content appears (S01/S02 item 9). */
export function ReviewChip() {
  return <Chip tone="draft">Fachprüfung offen</Chip>;
}

export const SCIENCE_NOTE =
  "Wissenschaftlicher Hintergrund; redaktionell abgeleitet, Fachprüfung offen. Die Quellen sind Orientierung, kein Beleg dafür, dass diese Übung wirkt.";

/**
 * Renders editorial text. The internal code "C04" (safety catalogue) must never reach users
 * as jargon: it becomes a link to the help page.
 */
export function SafeText({ children }: { children: string }) {
  const parts = children.split(/C04(?:-Hilfeweg)?/);
  if (parts.length === 1) return <>{children}</>;
  return (
    <>
      {parts.map((p, i) => (
        <Fragment key={i}>
          {p}
          {i < parts.length - 1 && <Link href="/sos">Hilfeweg (Hilfe und Notruf)</Link>}
        </Fragment>
      ))}
    </>
  );
}

function Spark() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden
    >
      <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

/* ------------------------------------------------------------- sources */

export function SourceList({ sources }: { sources: LessonScience["sources"] }) {
  return (
    <ul className={s.sourceList}>
      {sources.map((src) => (
        <li key={src.id} className={s.source}>
          <p className={s.sourceCitation}>{src.citation}</p>
          <p className={s.sourceMeta}>
            <span>{src.designLabel}</span>
            <span>{src.population}</span>
          </p>
          <p className={s.relation}>{src.relationLabel}</p>
          <dl className={s.dl}>
            <dt>Ergebnis</dt>
            <dd>{src.finding}</dd>
            <dt>Grenze</dt>
            <dd>{src.limits}</dd>
          </dl>
          <p className="small">
            <a href={src.url} target="_blank" rel="noopener noreferrer">
              Zur Quelle
              <span className="visually-hidden"> {src.citation} (öffnet in neuem Tab)</span>
            </a>{" "}
            · <Link href={`/knowledge/source/${src.id}`}>Mehr zur Quelle</Link>
          </p>
        </li>
      ))}
    </ul>
  );
}

/* --------------------------------------------------------- aha + theory */

/** S02–S06 item 3: optional teaser after the feedback, exactly one expand button. */
export function AhaInsight({ science }: { science: LessonScience }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <section className={s.card} aria-labelledby={`${id}-h`}>
      <h3 id={`${id}-h`} className={s.kicker}>
        <Spark /> Aha-Moment
      </h3>
      <button
        type="button"
        className={s.expand}
        aria-expanded={open}
        aria-controls={open ? `${id}-body` : undefined}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? "Aha-Moment ausblenden" : "Aha-Moment ansehen"}
      </button>
      {open && (
        <div id={`${id}-body`} className={s.accordionBody}>
          <p className={s.ahaText}>
            <SafeText>{science.aha}</SafeText>
          </p>
          <details className={s.accordion}>
            <summary>Warum könnte das helfen?</summary>
            <div className={s.accordionBody}>
              <p>
                <SafeText>{science.theory}</SafeText>
              </p>
              <h4 className="small">Worauf stützt sich das?</h4>
              <SourceList sources={science.sources} />
              <p className={s.note}>{SCIENCE_NOTE}</p>
            </div>
          </details>
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------ perspective lab */

type Option = Lesson["options"][number];

function LabColumn({
  option,
  tone,
  title,
}: {
  option: Option;
  tone: "helpful" | "unhelpful";
  title: string;
}) {
  return (
    <div className={s.labCol} data-tone={tone}>
      <p className={s.labHead}>{title}</p>
      <p className={s.labQuote}>„{option.text}“</p>
      {option.intent && (
        <>
          <p className={s.labLabel}>Mögliche Absicht</p>
          <p>{option.intent}</p>
        </>
      )}
      {option.mayLandAs && (
        <>
          <p className={s.labLabel}>So könnte es ankommen</p>
          <p>{option.mayLandAs}</p>
        </>
      )}
    </div>
  );
}

/**
 * S02–S06 item 4 / S10 "Perspective": the unhelpful and the helpful reaction of the
 * current v2 lesson side by side (stacked on mobile). Intent first, then possible effect –
 * never the child's thoughts. Without intent/effect data the lab is not rendered.
 */
export function PerspectiveLab({
  science,
  options,
  defaultOpen,
  action,
}: {
  science: LessonScience;
  options: Option[];
  defaultOpen?: boolean;
  action?: ReactNode;
}) {
  const unhelpful = options.find((o) => o.id === science.perspective.unhelpfulOptionId);
  const helpful = options.find((o) => o.id === science.perspective.helpfulOptionId);
  if (!unhelpful || !helpful) return null;
  const body = (
    <div className={s.accordionBody}>
      <div className={s.labGrid}>
        <LabColumn option={unhelpful} tone="unhelpful" title="Was belasten kann" />
        <LabColumn option={helpful} tone="helpful" title="Was helfen kann" />
      </div>
      <p className={s.note}>Mögliche Wirkungen, keine Vorhersage. Jedes Kind reagiert anders.</p>
      {action}
    </div>
  );
  return (
    <section className={`${s.card} ${s.lab}`} aria-label="Perspektivlabor">
      {defaultOpen ? (
        body
      ) : (
        <details className={s.accordion}>
          <summary>Perspektivlabor: zwei Reaktionen nebeneinander</summary>
          {body}
        </details>
      )}
    </section>
  );
}

/* --------------------------------------------------------------- mission */

/** The card already says "Wenn …"; avoid "Wenn … Wenn eine Note …". */
export function cueBody(cue: string): string {
  const m = /^Wenn\s+(.*)$/s.exec(cue.trim());
  return m ? m[1]! : cue;
}

export type MissionChoice = "try" | "fictional" | "later" | null;

/** S02–S06 item 6: "Wenn …" / "Dann …"; simulation-only lessons never offer a real attempt. */
export function MissionPlan({
  science,
  value,
  onChange,
  readOnly,
}: {
  science: LessonScience;
  value?: MissionChoice;
  onChange?: (v: MissionChoice) => void;
  readOnly?: boolean;
}) {
  const name = useId();
  const { simulationOnly } = science.mission;
  const choices: { v: Exclude<MissionChoice, null>; label: string }[] = [
    ...(simulationOnly ? [] : [{ v: "try" as const, label: "Ausprobieren" }]),
    { v: "fictional", label: "Fiktiv üben" },
    { v: "later", label: "Später" },
  ];
  return (
    <div className={s.mission}>
      <p className={s.kicker}>Wenn-dann-Mission, freiwillig</p>
      <div className={s.ifThen}>
        <div className={s.ifThenCard}>
          <p className={s.ifThenLabel}>Wenn …</p>
          <p className={s.ifThenText}>
            <SafeText>{cueBody(science.mission.cue)}</SafeText>
          </p>
        </div>
        <div className={s.ifThenCard}>
          <p className={s.ifThenLabel}>Dann …</p>
          <p className={s.ifThenText}>
            <SafeText>{science.mission.action}</SafeText>
          </p>
        </div>
      </div>
      {simulationOnly && (
        <p className={s.safety}>
          Diese Mission übst du nur in der Vorstellung. Bitte keine reale Situation herbeiführen.
          Wenn ein Kind wirklich in Gefahr ist, gilt zuerst:{" "}
          <Link href="/sos">Hilfe und Notruf</Link>.
        </p>
      )}
      {!readOnly && onChange && (
        <fieldset className={s.modes}>
          <legend>Wie möchtest du damit umgehen?</legend>
          {choices.map((c) => (
            <label key={c.v} className={s.mode}>
              <input
                type="radio"
                name={name}
                value={c.v}
                checked={value === c.v}
                onChange={() => onChange(c.v)}
              />
              <span>{c.label}</span>
            </label>
          ))}
        </fieldset>
      )}
      {value === "fictional" && (
        <p className={s.note}>
          Stell dir die Wenn-Situation mit einem ausgedachten Kind vor und sag den Dann-Satz einmal
          halblaut. Das reicht als Übung.
        </p>
      )}
      <p className={s.note}>
        Kein Anrufziel, keine Reaktion des Kindes nötig. Punkte gibt es nur für deine spätere
        Reflexion, nie für einen Kontakt.
      </p>
    </div>
  );
}

/* ------------------------------------------------------- practice variant */

/**
 * S02–S06 item 5 / S10 "Practice": prompt, optional own answer (RAM only), the example is
 * hidden until a try or a deliberate skip, then a voluntary self comparison that is never
 * stored. Short answers are fine; nothing is diagnosed or scored.
 */
export function VariantPractice({
  prompt,
  modelAnswer,
  onDone,
}: {
  prompt: string;
  modelAnswer: string;
  onDone?: () => void;
}) {
  const id = useId();
  const [text, setText] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [compared, setCompared] = useState<string | null>(null);
  const identifiers = detectIdentifiers(text);
  return (
    <div className={s.accordionBody}>
      <label htmlFor={id} className={s.prompt}>
        <SafeText>{prompt}</SafeText>
      </label>
      <textarea
        id={id}
        className={s.textarea}
        rows={3}
        value={text}
        onChange={(e) => setText(e.target.value)}
        aria-describedby={`${id}-hint`}
        placeholder="Freiwillig: in eigenen Worten, gern kurz"
      />
      <p id={`${id}-hint`} className={s.note}>
        Bleibt nur auf dieser Seite und wird nicht gespeichert. Bitte keine Namen oder Kontaktdaten.
      </p>
      {identifiers.length > 0 && (
        <p className={s.warning} role="alert">
          Dein Text enthält vermutlich {identifiers.map((k) => IDENTIFIER_LABELS[k]).join(" und ")}.
          Für die Übung genügt eine allgemeine Beschreibung.
        </p>
      )}
      {!revealed ? (
        <div className={s.actions}>
          <Button variant="secondary" onClick={() => setRevealed(true)}>
            Beispiel ansehen
          </Button>
          {onDone && (
            <Button variant="ghost" onClick={onDone}>
              Weiter ohne Antwort
            </Button>
          )}
        </div>
      ) : (
        <>
          <p className={s.labLabel}>Ein mögliches Beispiel</p>
          <p className={s.model}>„{modelAnswer}“</p>
          <p className={s.note}>
            Deine Worte dürfen anders klingen. Eine kurze Antwort ist genauso gültig.
          </p>
          <fieldset className={s.modes}>
            <legend>Wie nah ist deine Idee daran? (freiwillig, wird nicht gespeichert)</legend>
            <div className={s.actions}>
              {[
                ["sure", "Sicher"],
                ["partly", "Teilweise"],
                ["unsure", "Unsicher"],
              ].map(([k, label]) => (
                <Button
                  key={k}
                  variant={compared === k ? "primary" : "secondary"}
                  aria-pressed={compared === k}
                  onClick={() => setCompared(k!)}
                >
                  {label}
                </Button>
              ))}
            </div>
          </fieldset>
          {compared && (
            <p className={s.note} role="status">
              Danke. Das bleibt nur bei dir und zählt nicht als Bewertung.
            </p>
          )}
        </>
      )}
    </div>
  );
}

/** Voluntary reflection held in component state only (S02–S06 item 7). */
export function RamReflection({ prompt }: { prompt: string }) {
  const id = useId();
  return (
    <div className={s.accordionBody}>
      <label htmlFor={id} className={s.prompt}>
        <SafeText>{prompt}</SafeText>
      </label>
      <textarea id={id} className={s.textarea} rows={3} aria-describedby={`${id}-hint`} />
      <p id={`${id}-hint`} className={s.note}>
        Optional. Nur für dich, verschwindet beim Verlassen der Seite.
      </p>
    </div>
  );
}
