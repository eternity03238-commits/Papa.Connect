import Link from "next/link";
import { LightPath } from "@/components/ui/LightPath";
import { BrandLogo } from "@/components/brand/Brand";
import { getSummaries, getWorlds } from "@/content/summaries";
import { START_PATH } from "@/content/normalize";
import { asset } from "@/lib/asset";
import s from "./landing.module.css";

/** Lesson steps as the learner meets them (titles match LessonFlow). */
const STEPS = [
  {
    title: "Die Szene",
    time: "30 Sek.",
    text: "Ein Kind sagt etwas, das dich fordert. Kurz, alltagsnah, erfunden.",
  },
  { title: "Wie reagierst du?", time: "45 Sek.", text: "Du wählst aus drei möglichen Antworten." },
  {
    title: "Was deine Reaktion bewirken kann",
    time: "45 Sek.",
    text: "Du siehst, wie die Antwort ankommen könnte und warum. Eine andere Wahl kannst du jederzeit ausprobieren.",
  },
  {
    title: "In deinen eigenen Worten",
    time: "1 Min.",
    text: "Du formulierst selbst und vergleichst mit einer Musterantwort. Dein Text wird nicht gespeichert.",
  },
  {
    title: "Gleiche Haltung, neue Lage",
    time: "45 Sek.",
    text: "Dasselbe Prinzip in einer anderen Situation.",
  },
  {
    title: "Mitnehmen in den Alltag",
    time: "30 Sek.",
    text: "Eine kleine Mission für die nächsten Tage. Freiwillig.",
  },
];

const DAILY = [
  {
    term: "Heute",
    text: "Zeigt, was jetzt dran ist: höchstens drei Wiederholungen und eine neue Lektion. Am Anfang führt dich der Startpfad „14 Tage für mehr Verbindung“.",
  },
  {
    term: "Wiederholen",
    text: "Gelerntes kommt in wachsenden Abständen zurück (nach 1, 3, 7, 14 und 30 Tagen), jedes Mal leicht verändert. So erinnerst du es leichter und kannst es in neuen Situationen ausprobieren.",
  },
  {
    term: "Lernen",
    text: "Alle hundert Lektionen, sortiert nach zehn Welten. Du kannst jederzeit springen. Schwierige Themen sind nie gesperrt.",
  },
  {
    term: "Ich",
    text: "Der Übungskompass zeigt, welche Fähigkeiten du schon geübt hast. Er bewertet nur deine Übungen, nie eure Beziehung. Hier erstellst du auch einen Zugangscode, um auf mehreren Geräten zu lernen.",
  },
  {
    term: "Hilfe",
    text: "Oben auf jeder Seite: Notrufnummern, Beratungstelefone und erste Sätze für schwierige Momente.",
  },
];

const SOURCES = [
  {
    href: "https://www.unicef.org/eca/11-tips-communicating-your-teen",
    label: "UNICEF: 11 tips for communicating with your teen",
  },
  {
    href: "https://www.cdc.gov/parenting-teens/tips-coaching-emotions/",
    label: "CDC: Tips for Coaching Teens to Recognize and Manage Emotions",
  },
  {
    href: "https://www.cdc.gov/parenting-teens/tips-encouraging-independence/",
    label: "CDC: Tips for Encouraging Independence",
  },
  {
    href: "https://www.cdc.gov/parenting-teens/tips-praising-teens/index.html",
    label: "CDC: Tips for Praising Your Teen",
  },
  {
    href: "https://doi.org/10.3389/feduc.2021.581216",
    label:
      "Donoghue & Hattie (2021): A Meta-Analysis of Ten Learning Techniques. Frontiers in Education",
  },
  {
    href: "https://www.nature.com/articles/s44159-022-00089-1",
    label:
      "Carpenter, Pan & Butler (2022): The science of effective learning with spacing and retrieval practice. Nature Reviews Psychology",
  },
];

export default function Welcome() {
  const byId = new Map(getSummaries().map((l) => [l.id, l]));
  const worlds = getWorlds();
  const steps = START_PATH.map((id, i) => ({ id, title: byId.get(id)?.title ?? "", done: i < 6 }));
  const example = byId.get(62)!;

  return (
    <main id="main" className={s.page}>
      <section className={s.hero}>
        <header className={s.brand}>
          <BrandLogo width={168} />
          <Link href="/sos" className={s.heroHelp}>
            Hilfe und Notruf
          </Link>
        </header>
        <div className={s.heroBody}>
          <p className={s.welcome}>Willkommen bei Papa Connect</p>
          <h1 className={s.claim}>Verbindung statt Kontrolle.</h1>
          <p className={s.lede}>
            Etwa fünf Minuten Übung am Tag für Väter und andere Bezugspersonen von Kindern zwischen
            zehn und dreizehn. Du übst, in herausfordernden Gesprächen zugewandt und klar zu
            reagieren. Dein Kind muss dafür nichts tun.
          </p>
          <div className={s.cta}>
            <Link href="/today" className={s.primary}>
              Loslegen
            </Link>
            <a href="#so" className={s.secondary}>
              So funktioniert es
            </a>
          </div>
          <p className={s.draft}>
            Erprobungsfassung: Die fachliche Prüfung der Inhalte steht noch aus.{" "}
            <a href="#wissen">Mehr dazu</a>
          </p>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className={s.heroArt}
          src={asset("/illustrations/hero.svg")}
          alt=""
          width={1200}
          height={900}
        />
        <div className={s.path}>
          <LightPath
            steps={steps}
            current={6}
            label="Beispiel: der 14-Tage-Startpfad mit sechs erledigten Tagen."
          />
          <p className={s.pathCaption}>
            Beispiel: der Startpfad „14 Tage für mehr Verbindung“. Ein Pfad, keine Pflicht.
          </p>
        </div>
      </section>

      <section className={s.band} aria-labelledby="ziel">
        <div className={s.split}>
          <h2 id="ziel" className={s.statement}>
            Zwischen zehn und dreizehn verändert sich, wie Kinder Nähe und Eigenständigkeit leben.
          </h2>
          <div className={s.prose}>
            <p>
              Manche Antworten werden kürzer, Kinder möchten mehr selbst entscheiden, Gespräche
              verändern sich. Das kann zur Entwicklung gehören, und nicht jede Veränderung hat
              dieselbe Ursache. Hilfreich ist, neugierig zu bleiben und die eigenen Reaktionen
              anzupassen.
            </p>
            <p>
              Papa Connect hilft dir, in solchen Momenten Worte zu finden, die Nähe möglich machen:
              zuhören statt sofort beraten, nachfragen statt verhören, Grenzen setzen, ohne die
              Beziehung aufs Spiel zu setzen, und reparieren, wenn etwas schiefgegangen ist.
            </p>
            <p className={s.forWhom}>
              <strong>Für wen:</strong> Väter und Mütter, Bonuseltern, Großeltern und alle anderen
              Bezugspersonen. Auch und gerade, wenn ihr nicht im selben Haushalt lebt.
            </p>
          </div>
        </div>
      </section>

      <section id="so" className={`${s.band} ${s.sunken}`} aria-labelledby="lesson-title">
        <h2 id="lesson-title" className={s.h2}>
          So läuft eine Lektion
        </h2>
        <div className={s.lessonGrid}>
          <figure className={s.exampleCard}>
            <figcaption className={s.exampleLabel}>Beispiel aus Lektion 62</figcaption>
            <blockquote className={s.quote}>
              <p>„{example.childLine}“</p>
            </blockquote>
            <p className={s.exampleQuestion}>Was sagst du jetzt?</p>
          </figure>
          <ol className={s.steps}>
            {STEPS.map((st) => (
              <li key={st.title}>
                <div className={s.stepHead}>
                  <h3>{st.title}</h3>
                  <span className={s.time}>{st.time}</span>
                </div>
                <p>{st.text}</p>
              </li>
            ))}
          </ol>
        </div>
        <p className={s.note}>
          Zusammen etwa fünf Minuten. Es gibt keinen Timer und kein Zu-langsam.
        </p>
      </section>

      <section className={s.band} aria-labelledby="nutzung">
        <h2 id="nutzung" className={s.h2}>
          Dein Alltag mit der App
        </h2>
        <dl className={s.daily}>
          {DAILY.map((d) => (
            <div key={d.term}>
              <dt>{d.term}</dt>
              <dd>{d.text}</dd>
            </div>
          ))}
        </dl>
        <p className={s.note}>
          Tipp: Öffne die Seite auf dem Handy und wähle im Browser „Zum Home-Bildschirm“. Dann
          startet Papa Connect wie eine App.
        </p>
      </section>

      <section className={`${s.band} ${s.sunken}`} aria-labelledby="welten">
        <h2 id="welten" className={s.h2}>
          Zehn Welten, hundert Lektionen
        </h2>
        <ol className={s.worlds}>
          {worlds.map((w) => (
            <li key={w.id}>
              <span className={s.worldNo} aria-hidden>
                {w.id}
              </span>
              <div>
                <h3>{w.title}</h3>
                {w.description && <p>{w.description}</p>}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section id="wissen" className={s.knowledge} aria-labelledby="wissen-title">
        <div className={s.knowledgeInner}>
          <h2 id="wissen-title" className={s.statement}>
            Woher das Wissen kommt
          </h2>
          <p className={s.knowledgeLede}>
            Papa Connect erfindet keine eigene Erziehungslehre. Die App verbindet bekannte
            Empfehlungen zur Kommunikation mit Jugendlichen mit Lernmethoden, die gut erforscht
            sind.
          </p>
          <div className={s.knowledgeGrid}>
            <section aria-labelledby="k-was">
              <h3 id="k-was">Was du übst</h3>
              <p>
                Die Übungen orientieren sich an allgemeinen Empfehlungen von UNICEF und der
                US-Gesundheitsbehörde CDC zur Kommunikation mit Jugendlichen: Interesse zeigen,
                offene Fragen stellen, Gehörtes in eigenen Worten wiedergeben, Gefühle anerkennen,
                konkret loben, Selbstständigkeit unterstützen und erreichbar bleiben, ohne ein
                Gespräch zu erzwingen. Die konkreten Szenen und Rückmeldungen sind redaktionelle
                Ableitungen daraus, keine geprüfte Erziehungsintervention. Jede Lektion nennt unten,
                auf welche Empfehlungen sie sich stützt.
              </p>
            </section>
            <section aria-labelledby="k-wie">
              <h3 id="k-wie">Wie du übst</h3>
              <p>
                Lernforschung zeigt, dass verteiltes Üben und aktives Abrufen das Behalten
                unterstützen. In einer Meta-Analyse zu zehn Lerntechniken hatten beide die größten
                Effekte. Deshalb greift die App Inhalte zeitversetzt und in veränderten Übungen
                wieder auf. Ob gerade diese App Gespräche im Alltag verbessert, ist noch nicht
                untersucht.
              </p>
            </section>
            <section aria-labelledby="k-wer">
              <h3 id="k-wer">Wer die Inhalte geschrieben hat</h3>
              <p>
                Situationen, Antworten und Rückmeldungen sind redaktionell erarbeitet, mit
                Unterstützung von KI-Werkzeugen, und gegen feste Regeln geprüft: keine Beschämung,
                kein Ausfragen, keine Geheimhaltungsversprechen bei Gefahr. Die Prüfung durch eine
                Fachperson aus Entwicklungspsychologie oder Erziehungsberatung steht noch aus. Bis
                dahin sind alle Lektionen als Entwurf gekennzeichnet.
              </p>
            </section>
            <section aria-labelledby="k-grenzen">
              <h3 id="k-grenzen">Was die Übungen nicht können</h3>
              <p>
                Die Kinder in den Lektionen sind erfunden. Keine Formulierung garantiert eine
                bestimmte Reaktion, und echte Gespräche verlaufen anders als Übungen. Papa Connect
                ersetzt keine individuelle Beratung oder Behandlung. Bei anhaltenden Schwierigkeiten
                kann eine Erziehungs- oder Familienberatung helfen. Bei akuter Gefahr geht
                Sicherheit vor Übung: <Link href="/sos">Hilfe und Notruf</Link>.
              </p>
            </section>
          </div>
          <div className={s.sources}>
            <h3>Quellen</h3>
            <ul>
              {SOURCES.map((src) => (
                <li key={src.href}>
                  <a href={src.href} rel="noopener noreferrer" target="_blank">
                    {src.label}
                    <span className="visually-hidden"> (öffnet in neuem Tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className={s.band} aria-labelledby="versprechen">
        <h2 id="versprechen" className={s.h2}>
          Worauf du dich verlassen kannst
        </h2>
        <ul className={s.promises}>
          <li>
            <h3>Für dich, nicht über dein Kind</h3>
            <p>
              Gemessen wird nur, was du übst. Keine Bewertung eurer Beziehung, keine Punkte für
              Anrufe, keine Ranglisten.
            </p>
          </li>
          <li>
            <h3>Privat</h3>
            <p>
              Du brauchst kein Konto. Deine eigenen Formulierungen werden nicht gespeichert. Gib
              trotzdem keine Namen, Kontaktdaten oder anderen Angaben ein, an denen man dein Kind
              erkennen könnte. Ein Zugangscode gleicht nur Lernschritte ab.{" "}
              <Link href="/privacy">Datenschutz</Link>
            </p>
          </li>
          <li>
            <h3>Ein Nein ist erlaubt</h3>
            <p>
              Keine Aufgabe verlangt, dass dein Kind mitmacht. Wiedergutmachung zählt mehr als
              Perfektion.
            </p>
          </li>
        </ul>
      </section>

      <section className={s.closing} aria-labelledby="start">
        <h2 id="start" className={s.statement}>
          Fang mit fünf Minuten an.
        </h2>
        <div className={s.cta}>
          <Link href="/today" className={s.primary}>
            Erste Lektion starten
          </Link>
          <Link href="/sos" className={s.secondary}>
            Hilfe und Notruf
          </Link>
        </div>
      </section>
    </main>
  );
}
