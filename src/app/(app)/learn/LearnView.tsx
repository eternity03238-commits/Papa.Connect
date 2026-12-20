"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { LessonSummary } from "@/content/summaries";
import { ProgressRing } from "@/components/ui";
import { progressFor, type LessonStatus } from "@/lib/engine/progress";
import { useLearning } from "@/lib/progress/LearningProvider";
import { asset } from "@/lib/asset";
import s from "./learn.module.css";

const STATUS_LABEL: Record<LessonStatus, string> = {
  unseen: "Neu",
  in_progress: "Begonnen",
  practiced: "Geübt",
  review_due: "Wiederholung fällig",
  consolidated: "Gefestigt",
  skipped: "Übersprungen",
};
const DONE: LessonStatus[] = ["practiced", "review_due", "consolidated"];

type WorldView = {
  id: number;
  title: string;
  description: string | null;
  learningPromise: string | null;
  badge: { name: string; criterion: string } | null;
};

const pad = (n: number) => String(n).padStart(2, "0");

export function LearnView({ lessons, worlds }: { lessons: LessonSummary[]; worlds: WorldView[] }) {
  const { progress } = useLearning();
  const [query, setQuery] = useState("");
  const [openWorld, setOpenWorld] = useState<number | null>(null);

  const q = query.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      q ? lessons.filter((l) => `${l.title} ${l.objective}`.toLowerCase().includes(q)) : lessons,
    [lessons, q],
  );

  return (
    <div className={s.page}>
      <header className={s.head}>
        <h1>Lernen</h1>
        <p className="muted">
          Zehn Welten mit je zehn kurzen Lektionen. Alles ist offen, du wählst die Reihenfolge.{" "}
          <Link href="/knowledge">Wissen und Quellen</Link>
        </p>
        <label className={s.search}>
          <span className="visually-hidden">Lektionen durchsuchen</span>
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden
          >
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
          </svg>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Thema suchen, z. B. Noten"
          />
        </label>
      </header>

      {q ? (
        <section aria-live="polite" aria-label="Suchergebnisse">
          <p className="muted small">{filtered.length} Treffer</p>
          <LessonList lessons={filtered} progress={progress} />
        </section>
      ) : (
        <ol className={s.worlds}>
          {worlds.map((w) => {
            const inWorld = lessons.filter((l) => l.world === w.id);
            const done = inWorld.filter((l) =>
              DONE.includes(progressFor(progress, l.id).status),
            ).length;
            const open = openWorld === w.id;
            return (
              <li key={w.id} className={s.world} data-open={open || undefined}>
                <button
                  type="button"
                  className={s.worldHead}
                  aria-expanded={open}
                  aria-controls={`world-${w.id}`}
                  onClick={() => setOpenWorld(open ? null : w.id)}
                >
                  <ProgressRing
                    value={done}
                    max={10}
                    size={44}
                    stroke={4}
                    label={`${done} von 10 Lektionen geübt`}
                  >
                    {w.id}
                  </ProgressRing>
                  <span className={s.worldText}>
                    <span className={s.worldTitle}>{w.title}</span>
                    {w.description && <span className={s.worldDesc}>{w.description}</span>}
                    <span className="muted small">{done} von 10 geübt</span>
                  </span>
                  <svg
                    className={s.chevron}
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden
                  >
                    <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                {open && (
                  <div id={`world-${w.id}`} className={s.worldBody}>
                    {/* decorative: the world title is right above */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      className={s.banner}
                      src={asset(`/worlds/world-${pad(w.id)}@800.webp`)}
                      srcSet={`${asset(`/worlds/world-${pad(w.id)}@800.webp`)} 800w, ${asset(`/worlds/world-${pad(w.id)}.webp`)} 1600w`}
                      sizes="(min-width: 760px) 640px, 100vw"
                      width={800}
                      height={450}
                      alt=""
                      loading="lazy"
                      decoding="async"
                    />
                    {w.badge && (
                      <div className={s.badge} data-earned={done === 10 || undefined}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={asset(`/badges/world-${pad(w.id)}.svg`)}
                          width={56}
                          height={56}
                          alt=""
                        />
                        <p>
                          <strong>
                            Abzeichen „{w.badge.name}“{done === 10 ? ": erreicht" : ""}
                          </strong>
                          <span className="muted small">{w.badge.criterion}</span>
                        </p>
                      </div>
                    )}
                    {w.learningPromise && (
                      <p className={s.promise}>
                        <strong>Was du hier übst</strong> {w.learningPromise}
                      </p>
                    )}
                    <LessonList lessons={inWorld} progress={progress} />
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

function LessonList({
  lessons,
  progress,
}: {
  lessons: LessonSummary[];
  progress: ReturnType<typeof useLearning>["progress"];
}) {
  return (
    <ul className={s.lessons}>
      {lessons.map((l) => {
        const status = progressFor(progress, l.id).status;
        return (
          <li key={l.id}>
            <Link href={`/lesson/${l.id}`} className={s.lesson} data-status={status}>
              <span className={s.node} aria-hidden />
              <span className={s.lessonText}>
                <span className={s.lessonTitle}>{l.title}</span>
                <span className="muted small">
                  {STATUS_LABEL[status]}
                  {l.critical ? ", wichtiges Thema" : ""}
                  {l.challenge ? ", Abschlusstraining" : ""}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
