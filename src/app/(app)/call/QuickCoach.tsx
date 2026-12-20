"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { QuickCard } from "@/content/science/schema";
import { Button, ButtonLink, EmptyState } from "@/components/ui";
import { ReviewChip, SafeText } from "@/components/science";
import s from "./quick.module.css";

const MAX = 3;

const COPY = {
  before: {
    title: "Vor einem Gespräch",
    intro:
      "Wähle eine bis drei Karten. Etwa 90 Sekunden, nur zur Orientierung, kein Countdown. Du musst danach nicht anrufen.",
    done: "Du hast dir Zeit für die Vorbereitung genommen.",
    other: { href: "/call/after", label: "Nach einem Gespräch reflektieren" },
  },
  after: {
    title: "Nach einem Gespräch",
    intro:
      "Wähle eine bis drei Karten, etwa 30 Sekunden je Karte. Es geht um deinen eigenen Anteil, nicht darum, wie dein Kind reagiert hat. Auch kein Gespräch ist in Ordnung.",
    done: "Du hast dir Zeit zum Nachdenken genommen. Es zählt dein eigener Anteil, nicht wie das Gespräch lief.",
    other: { href: "/call", label: "Ein Gespräch vorbereiten" },
  },
} as const;

/**
 * S09 Quick Coach. Static and offline, nothing persisted: selection, check marks and
 * progress live in component state only. No XP, no events, no contact access, no reminder.
 */
export function QuickCoach({ phase, cards }: { phase: "before" | "after"; cards: QuickCard[] }) {
  const copy = COPY[phase];
  const [selected, setSelected] = useState<string[]>([]);
  const [run, setRun] = useState<QuickCard[] | null>(null);
  const [index, setIndex] = useState(0);
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const heading = useRef<HTMLHeadingElement>(null);
  const done = run !== null && index >= run.length;

  useEffect(() => {
    if (run) heading.current?.focus({ preventScroll: true });
  }, [run, index]);

  const toggle = (id: string) =>
    setSelected((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  if (!cards.length)
    return (
      <div className={s.page}>
        <h1>{copy.title}</h1>
        <EmptyState art="error" title="Gerade keine Karten verfügbar.">
          Du kannst trotzdem eine Lektion üben.
        </EmptyState>
      </div>
    );

  const exits = (
    <p className={s.exits}>
      <Link href="/today">Nicht jetzt</Link>
      <Link href="/learn">Üben ohne Anruf</Link>
    </p>
  );

  if (done)
    return (
      <div className={s.page}>
        <h1 ref={heading} tabIndex={-1}>
          {copy.title}
        </h1>
        <EmptyState
          art="today-done"
          title={copy.done}
          action={
            <ButtonLink href="/today" variant="secondary">
              Zu Heute
            </ButtonLink>
          }
        >
          Keine Punkte, keine Wertung. Nichts davon wird gespeichert.
        </EmptyState>
        <p>
          <Link href={copy.other.href}>{copy.other.label}</Link>
        </p>
      </div>
    );

  if (run) {
    const card = run[index]!;
    return (
      <div className={s.page}>
        <p className={s.step}>
          Karte {index + 1} von {run.length}
        </p>
        <article className={s.card} aria-labelledby="quick-card">
          <h1 id="quick-card" ref={heading} tabIndex={-1} className={s.cardTitle}>
            {card.title}
          </h1>
          <div className={s.block}>
            <p className={s.label}>Kurz prüfen</p>
            <label className={s.check}>
              <input
                type="checkbox"
                checked={Boolean(checked[card.id])}
                onChange={(e) => setChecked((c) => ({ ...c, [card.id]: e.target.checked }))}
              />
              <span>{card.check}</span>
            </label>
          </div>
          <div className={s.block}>
            <p className={s.label}>Nächster Schritt</p>
            <p>
              <SafeText>{card.next}</SafeText>
            </p>
          </div>
          <div className={s.block}>
            <p className={s.label}>
              {phase === "before" ? "Ein möglicher Satz" : "Ein Satz für später"}
            </p>
            <p className={s.say}>„{card.say}“</p>
          </div>
          <div className={s.actions}>
            <Button onClick={() => setIndex((i) => i + 1)}>
              {index + 1 < run.length ? "Weiter" : "Fertig"}
            </Button>
            {index + 1 < run.length && (
              <Button variant="ghost" onClick={() => setIndex((i) => i + 1)}>
                Überspringen
              </Button>
            )}
            <Button variant="ghost" onClick={() => setIndex(run.length)}>
              Beenden
            </Button>
          </div>
        </article>
        {exits}
        <p className="small muted">
          Gibt es Streit, Angst oder eine Gefahr? <Link href="/sos">Hilfe und Notruf</Link>
        </p>
      </div>
    );
  }

  const tooMany = selected.length > MAX;
  return (
    <div className={s.page}>
      <header className={s.intro}>
        <h1>{copy.title}</h1>
        <p className="muted">{copy.intro}</p>
        <p>
          <ReviewChip />
        </p>
      </header>
      <fieldset className={s.pick}>
        <legend>Welche Karten möchtest du nutzen?</legend>
        {cards.map((c) => (
          <label key={c.id} className={s.option}>
            <input
              type="checkbox"
              checked={selected.includes(c.id)}
              onChange={() => toggle(c.id)}
            />
            <span>
              <strong>{c.title}</strong>
              <span className="muted small"> · {c.check}</span>
            </span>
          </label>
        ))}
      </fieldset>
      {tooMany && (
        <p className={s.hint} role="status">
          Höchstens drei Karten, damit es kurz bleibt.
        </p>
      )}
      <div className={s.actions}>
        <Button
          disabledReason={
            selected.length === 0
              ? "Wähle mindestens eine Karte."
              : tooMany
                ? "Wähle höchstens drei Karten."
                : undefined
          }
          onClick={() => {
            setRun(cards.filter((c) => selected.includes(c.id)));
            setIndex(0);
          }}
        >
          Karten ansehen
        </Button>
      </div>
      {exits}
      <p className="small muted">
        Keine Anruffunktion, kein Zugriff auf Kontakte, keine Benachrichtigung an andere.{" "}
        <Link href={copy.other.href}>{copy.other.label}</Link>
      </p>
      <p className="small muted">
        Gibt es Streit, Angst oder eine Gefahr? <Link href="/sos">Hilfe und Notruf</Link>
      </p>
    </div>
  );
}
