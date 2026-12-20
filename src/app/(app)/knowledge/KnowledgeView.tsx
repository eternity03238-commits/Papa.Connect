"use client";

import Link from "next/link";
import { useId, useMemo, useState } from "react";
import { SKILL_DIMENSIONS, SKILL_LABELS, type SkillDimension } from "@/content/schema";
import { STUDY_DESIGN_LABELS, type StudyDesign } from "@/content/science/schema";
import { Chip } from "@/components/ui";
import { ReviewChip, SafeText, SCIENCE_NOTE } from "@/components/science";
import type { KnowledgeLesson, KnowledgeSource } from "./data";
import s from "./knowledge.module.css";

type Tab = "lessons" | "sources";

/**
 * S10 Evidence library ("Wissen"). Filters and search run locally; nothing is sent or
 * stored. No score, no ranking of sources.
 */
export function KnowledgeView({
  lessons,
  sources,
  worlds,
}: {
  lessons: KnowledgeLesson[];
  sources: KnowledgeSource[];
  worlds: { id: number; title: string }[];
}) {
  const [tab, setTab] = useState<Tab>("lessons");
  const [topic, setTopic] = useState<SkillDimension | "">("");
  const [design, setDesign] = useState<StudyDesign | "">("");
  const [query, setQuery] = useState("");
  const ids = { topic: useId(), design: useId(), query: useId() };

  const q = query.trim().toLowerCase();
  const shownLessons = useMemo(
    () =>
      lessons.filter(
        (l) =>
          (!topic || l.skillTags.includes(topic)) &&
          (!q || `${l.title} ${l.aha}`.toLowerCase().includes(q)),
      ),
    [lessons, topic, q],
  );
  const shownSources = useMemo(
    () =>
      sources.filter(
        (src) =>
          (!topic || src.topics.includes(topic)) &&
          (!design || src.design === design) &&
          (!q || `${src.citation} ${src.finding} ${src.population}`.toLowerCase().includes(q)),
      ),
    [sources, topic, design, q],
  );
  const designs = [...new Set(sources.map((x) => x.design))];

  return (
    <div className={s.page}>
      <header className={s.intro}>
        <h1>Wissen</h1>
        <p className="muted">
          Aha-Momente, Perspektivlabor und Übungsvarianten zu allen Lektionen, dazu die Quellen mit
          ihren Grenzen.
        </p>
        <p className="small muted">
          {SCIENCE_NOTE} <ReviewChip />
        </p>
      </header>

      <div className={s.tabs} role="group" aria-label="Ansicht">
        <button type="button" aria-pressed={tab === "lessons"} onClick={() => setTab("lessons")}>
          Lektionen ({lessons.length})
        </button>
        <button type="button" aria-pressed={tab === "sources"} onClick={() => setTab("sources")}>
          Quellen ({sources.length})
        </button>
      </div>

      <div className={s.filters}>
        <label htmlFor={ids.query}>
          <span>Suchen</span>
          <input
            id={ids.query}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Stichwort"
          />
        </label>
        <label htmlFor={ids.topic}>
          <span>Thema</span>
          <select
            id={ids.topic}
            value={topic}
            onChange={(e) => setTopic(e.target.value as SkillDimension | "")}
          >
            <option value="">Alle Themen</option>
            {SKILL_DIMENSIONS.map((d) => (
              <option key={d} value={d}>
                {SKILL_LABELS[d]}
              </option>
            ))}
          </select>
        </label>
        {tab === "sources" && (
          <label htmlFor={ids.design}>
            <span>Studientyp</span>
            <select
              id={ids.design}
              value={design}
              onChange={(e) => setDesign(e.target.value as StudyDesign | "")}
            >
              <option value="">Alle Studientypen</option>
              {designs.map((d) => (
                <option key={d} value={d}>
                  {STUDY_DESIGN_LABELS[d]}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      <p className="small muted" role="status">
        {tab === "lessons"
          ? `${shownLessons.length} von ${lessons.length} Lektionen`
          : `${shownSources.length} von ${sources.length} Quellen`}
        . Die Suche läuft nur auf diesem Gerät.
      </p>

      {tab === "lessons" ? (
        <ul className={s.grid}>
          {shownLessons.map((l) => (
            <li key={l.id} className={s.item}>
              <p className={s.meta}>
                {worlds[l.world - 1]?.title} · Lektion {l.id}
              </p>
              <h2 className={s.itemTitle}>
                <Link href={`/knowledge/${l.id}`}>{l.title}</Link>
              </h2>
              <p>
                <SafeText>{l.aha}</SafeText>
              </p>
              <p className={s.chips}>
                {l.skillTags.map((t) => (
                  <Chip key={t}>{SKILL_LABELS[t]}</Chip>
                ))}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <ul className={s.grid}>
          {shownSources.map((src) => (
            <li key={src.id} className={s.item}>
              <p className={s.meta}>
                {src.designLabel} · {src.population}
              </p>
              <h2 className={s.itemTitle}>
                <Link href={`/knowledge/source/${src.id}`}>{src.citation}</Link>
              </h2>
              <p>{src.finding}</p>
              <p className="small">
                <strong>Grenze:</strong> {src.limits}
              </p>
              <p className="small muted">Zugeordnet zu {src.lessonIds.length} Lektionen</p>
            </li>
          ))}
        </ul>
      )}
      {(tab === "lessons" ? shownLessons : shownSources).length === 0 && (
        <p className="muted">Nichts gefunden. Ändere Suche oder Filter.</p>
      )}
    </div>
  );
}
