import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { loadContent } from "@/content/load";
import { ReviewChip, SCIENCE_NOTE } from "@/components/science";
import { getKnowledge } from "../../data";
import s from "../../knowledge.module.css";

export function generateStaticParams() {
  return loadContent().science.sources.map((src) => ({ id: src.id }));
}
export const dynamicParams = false;

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = (await params).id;
  const src = loadContent().science.sources.find((x) => x.id === id);
  return { title: src ? `Quelle: ${src.citation}` : "Quelle" };
}

export default async function SourcePage({ params }: Props) {
  const id = (await params).id;
  const { sources, lessons } = getKnowledge();
  const src = sources.find((x) => x.id === id);
  if (!src) notFound();
  const linked = lessons.filter((l) => src.lessonIds.includes(l.id));

  return (
    <article className={s.page}>
      <p>
        <Link href="/knowledge">← Wissen</Link>
      </p>
      <header className={s.intro}>
        <p className={s.meta}>{src.designLabel}</p>
        <h1>{src.citation}</h1>
        <p>
          <ReviewChip />
        </p>
      </header>
      <dl className={s.dl}>
        <dt>Studientyp</dt>
        <dd>{src.designLabel}</dd>
        <dt>Untersuchte Gruppe</dt>
        <dd>{src.population}</dd>
        <dt>Ergebnis (Zusammenfassung)</dt>
        <dd>{src.finding}</dd>
        <dt>Grenze</dt>
        <dd>{src.limits}</dd>
      </dl>
      <p>
        <a href={src.url} target="_blank" rel="noopener noreferrer">
          Originalquelle öffnen<span className="visually-hidden"> (öffnet in neuem Tab)</span>
        </a>
      </p>
      <p className="small muted">
        Ohne Verbindung bleibt diese Zusammenfassung lesbar; der externe Link braucht Internet.
        Geprüft wurden Bibliografie und Forschungszusammenfassung, nicht der Volltext.{" "}
        {SCIENCE_NOTE}
      </p>
      <section className={s.section} aria-labelledby="linked">
        <h2 id="linked" className={s.h2}>
          Zugeordnete Lektionen ({linked.length})
        </h2>
        <ul className={s.linkList}>
          {linked.map((l) => (
            <li key={l.id}>
              <Link href={`/knowledge/${l.id}`}>{l.title}</Link>
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}
