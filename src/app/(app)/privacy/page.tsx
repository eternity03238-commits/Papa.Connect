import type { Metadata } from "next";
import { Chip } from "@/components/ui";

export const metadata: Metadata = { title: "Datenschutzhinweis" };

/** Technical summary of what is processed. Legal text pending (Projektinhaberin / Datenschutzprüfung). */
export default function PrivacyPage() {
  return (
    <article style={{ display: "grid", gap: 16, maxWidth: "62ch" }}>
      <h1>Datenschutzhinweis</h1>
      <Chip tone="draft">Entwurf, rechtlich noch nicht geprüft</Chip>

      <h2 style={{ fontSize: "var(--fs-20)" }}>Was gespeichert wird</h2>
      <ul>
        <li>Deine E-Mail-Adresse, damit du dich anmelden kannst.</li>
        <li>
          Lernereignisse wie „Lektion geübt“, welche der drei vorgegebenen Reaktionen du gewählt
          hast, „Wiederholung erledigt“ und deine freiwillige Selbsteinschätzung.
        </li>
        <li>Punkte und Wiederholungstermine, die daraus berechnet werden.</li>
        <li>Darstellungseinstellungen und deine Zustimmung zu diesem Hinweis mit Datum.</li>
      </ul>

      <h2 style={{ fontSize: "var(--fs-20)" }}>Was nie gespeichert wird</h2>
      <ul>
        <li>
          Deine eigenen Formulierungen, Reflexionen und Antworten auf Abrufkarten. Sie bleiben im
          jeweiligen Schritt.
        </li>
        <li>Angaben über dein Kind. Es gibt dafür kein Datenfeld.</li>
      </ul>

      <h2 style={{ fontSize: "var(--fs-20)" }}>Wo und für wen</h2>
      <p>
        Die Daten liegen bei Supabase in einem Rechenzentrum in Frankfurt am Main. Nur du siehst
        deinen Lernstand. Andere Personen, auch ein anderer Elternteil, haben keinen Zugriff.
      </p>

      <h2 style={{ fontSize: "var(--fs-20)" }}>Deine Kontrolle</h2>
      <p>
        Unter „Ich“ kannst du dich abmelden und dein Konto mit allen Daten löschen. Zum Löschen
        musst du dich vorher neu anmelden, damit niemand anderes das an einem offenen Gerät tun
        kann.
      </p>
    </article>
  );
}
