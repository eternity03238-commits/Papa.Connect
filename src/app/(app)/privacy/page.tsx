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

      <h2 style={{ fontSize: "var(--fs-20)" }}>Was die aktuelle LernApp nicht speichert</h2>
      <ul>
        <li>
          Deine selbst formulierten Übungsantworten und Reflexionen werden in diesem Lernmodus nicht
          dauerhaft gespeichert oder an den Server übertragen. Sie bleiben während der Bearbeitung
          im jeweiligen Schritt.
        </li>
        <li>
          Es gibt kein Kinderprofil und keine vorgesehenen Felder für persönliche Angaben über dein
          Kind. Bitte gib solche Angaben auch nicht in freie Übungstexte ein.
        </li>
      </ul>

      <h2 style={{ fontSize: "var(--fs-20)" }}>Wo und für wen</h2>
      <p>
        Die Lerndaten werden in der für die App konfigurierten Supabase-Region Frankfurt am Main
        gespeichert. Dein Lernstand ist für andere Nutzerkonten nicht sichtbar, auch nicht für
        andere Elternteile. Informationen zur technischen Verarbeitung durch Dienstleister und
        berechtigte Administration werden in der rechtlich geprüften Datenschutzerklärung ergänzt.
      </p>

      <h2 style={{ fontSize: "var(--fs-20)" }}>Ohne Konto</h2>
      <p>
        Ohne Konto bleibt dein Lernstand nur in diesem Browser und wird nicht übertragen. Beim
        Abmelden wird der Lernstand auf dem Gerät gelöscht. Ist dann noch etwas nicht abgeglichen,
        warnt die App vorher.
      </p>

      <h2 style={{ fontSize: "var(--fs-20)" }}>Deine Kontrolle</h2>
      <p>
        Unter „Ich“ kannst du dich abmelden und die Löschung deines Kontos und der zugehörigen
        Lerndaten auslösen. Zum Löschen musst du dich vorher neu anmelden, damit niemand anderes das
        an einem offenen Gerät tun kann.
      </p>
    </article>
  );
}
