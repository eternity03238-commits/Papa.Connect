import Link from "next/link";
import { LightPath } from "@/components/ui/LightPath";
import { BrandLogo } from "@/components/brand/Brand";
import { getSummaries } from "@/content/summaries";
import { START_PATH } from "@/content/normalize";
import s from "./landing.module.css";

export default function Landing() {
  const byId = new Map(getSummaries().map((l) => [l.id, l]));
  const steps = START_PATH.map((id, i) => ({ id, title: byId.get(id)?.title ?? "", done: i < 6 }));
  const example = byId.get(62)!;

  return (
    <div className={s.page}>
      <section className={s.hero}>
        <header className={s.brand}>
          <BrandLogo width={168} />
        </header>
        <div className={s.heroBody}>
          <h1 className={s.claim}>Verbindung statt Kontrolle.</h1>
          <p className={s.lede}>
            Fünf Minuten Übung für Erwachsene, deren Kind zwischen zehn und dreizehn ist. Du
            trainierst, was du sagst, wenn es zählt. Dein Kind braucht dafür nichts zu tun.
          </p>
          <div className={s.cta}>
            <Link href="/today" className={s.primary}>
              Ohne Konto ausprobieren
            </Link>
            <a href="#so" className={s.secondary}>
              So funktioniert es
            </a>
          </div>
        </div>
        <div className={s.path}>
          <LightPath
            steps={steps}
            current={6}
            label="Beispiel: der 14-Tage-Startpfad mit sechs erledigten Tagen."
          />
          <p className={s.pathCaption}>14 Tage für mehr Verbindung: ein Pfad, keine Pflicht.</p>
        </div>
      </section>

      <main id="main" className={s.main}>
        <section id="so" className={s.example} aria-labelledby="example-title">
          <h2 id="example-title">Eine Lektion in einem Satz</h2>
          <blockquote className={s.quote}>
            <p>„{example.childLine}“</p>
          </blockquote>
          <p className={s.exampleText}>
            Du wählst eine Reaktion, siehst, was sie bewirken kann, und formulierst sie in deinen
            eigenen Worten. Ein paar Tage später fragt die App noch einmal nach, in einer leicht
            veränderten Situation.
          </p>
        </section>

        <ul className={s.promises}>
          <li>
            <h3>Für dich, nicht über dein Kind</h3>
            <p>
              Gemessen wird nur, was du übst. Keine Bewertung eurer Beziehung, keine Punkte für
              Anrufe.
            </p>
          </li>
          <li>
            <h3>Privat</h3>
            <p>
              Kein Konto mit Kinderdaten. Niemand sonst sieht deinen Lernstand, auch nicht der
              andere Elternteil.
            </p>
          </li>
          <li>
            <h3>Ein Nein ist erlaubt</h3>
            <p>
              Keine Aufgabe verlangt, dass dein Kind reagiert. Wiedergutmachung zählt mehr als
              Perfektion.
            </p>
          </li>
        </ul>

        <p className={s.footnote}>
          Vorschau mit redaktionellem Entwurf, noch nicht fachlich geprüft. Papa Connect ersetzt
          keine Beratung.
        </p>
      </main>
    </div>
  );
}
