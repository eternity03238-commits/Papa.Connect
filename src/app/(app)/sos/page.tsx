import type { Metadata } from "next";
import { Chip } from "@/components/ui";
import { safety } from "@/content/safety";
import s from "./sos.module.css";

export const metadata: Metadata = { title: "Hilfe und Notruf" };

const EMERGENCY = ["medical", "police"];
const verified = new Intl.DateTimeFormat("de-DE", {
  day: "numeric",
  month: "long",
  year: "numeric",
}).format(new Date(`${safety.verified_on}T12:00:00Z`));

/** Static page: works without login, AI, consent and (with the PWA) offline. */
export default function SosPage() {
  const emergency = safety.contacts.filter((c) => EMERGENCY.includes(c.id));
  const counselling = safety.contacts.filter((c) => !EMERGENCY.includes(c.id));

  return (
    <div className={s.page}>
      <header className={s.head}>
        <h1>Hilfe und Notruf</h1>
        <p className="muted">{safety.disclaimer}</p>
      </header>

      <section className={s.emergency} aria-labelledby="emergency">
        <h2 id="emergency" className={s.h2}>
          Bei akuter Gefahr
        </h2>
        <div className={s.callRow}>
          {emergency.map((c) => (
            <a key={c.id} href={`tel:${c.tel}`} className={s.call}>
              <span className={s.callNumber}>{c.number}</span>
              <span className={s.callTitle}>{c.title}</span>
            </a>
          ))}
        </div>
        <p className={s.emergencyNote}>
          Nicht auf die App warten. Die App ruft nicht selbst an und meldet nichts.
        </p>
      </section>

      <section aria-labelledby="counselling" className={s.section}>
        <h2 id="counselling" className={s.h2}>
          Beratung, anonym und kostenfrei
        </h2>
        <ul className={s.contacts}>
          {counselling.map((c) => (
            <li key={c.id} className={s.contact}>
              <h3 className={s.contactTitle}>{c.title}</h3>
              <p className="small">{c.use}</p>
              <p className="muted small">{c.hours}</p>
              <p className={s.contactActions}>
                {c.tel && (
                  <a href={`tel:${c.tel}`} className={s.tel}>
                    {c.number} anrufen
                  </a>
                )}
                <a href={c.url} rel="noopener noreferrer" target="_blank" className="small">
                  Website
                  <span className="visually-hidden"> von {c.title} (öffnet in neuem Tab)</span>
                </a>
              </p>
            </li>
          ))}
        </ul>
        <p className="muted small">{safety.implementation.country_fallback}</p>
      </section>

      <section aria-labelledby="moments" className={s.section}>
        <h2 id="moments" className={s.h2}>
          {safety.sos.title}
        </h2>
        <p className="muted">{safety.sos.intro}</p>
        <div className={s.moments}>
          {safety.sos.categories.map((c) => (
            <details
              key={c.id}
              className={s.moment}
              data-safety={c.id === "safety" || c.id === "anger" || undefined}
            >
              <summary>{c.title}</summary>
              <dl>
                <dt>Ein Satz für jetzt</dt>
                <dd className={s.say}>„{c.say}“</dd>
                <dt>Nächster Schritt</dt>
                <dd>{c.next}</dd>
                <dt>Lieber vermeiden</dt>
                <dd>{c.avoid}</dd>
              </dl>
            </details>
          ))}
        </div>
      </section>

      <p className={s.meta}>
        <Chip tone="draft">
          {safety.review_status === "approved"
            ? "Fachlich geprüft"
            : "Fachliche Prüfung ausstehend"}
        </Chip>
        <span className="muted small">
          Rufnummern und Zeiten geprüft am {verified}. Erreichbarkeiten können sich ändern.
        </span>
      </p>
    </div>
  );
}
