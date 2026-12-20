"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { Button, ButtonLink, Dialog, useToast } from "@/components/ui";
import { useAccount } from "@/lib/auth/AccountProvider";
import { CodeSyncPanel } from "@/components/codesync/CodeSyncPanel";
import { useCodeSync } from "@/lib/codesync/CodeSyncProvider";
import { ui } from "@/content/ui";
import { useLearning } from "@/lib/progress/LearningProvider";
import { formatRelativeDay } from "@/lib/format";
import {
  applyTheme,
  readThemePreference,
  subscribeTheme,
  type ThemePreference,
} from "@/lib/theme/theme";
import s from "./settings.module.css";
import { Compass } from "@/components/compass/Compass";
import type { LessonSummary } from "@/content/summaries";

const THEMES: { value: ThemePreference; label: string }[] = [
  { value: "system", label: "Wie das Gerät" },
  { value: "light", label: "Hell" },
  { value: "dark", label: "Dunkel" },
];

function syncLabel(sync: ReturnType<typeof useAccount>["sync"]): string {
  if (sync.state === "syncing") return "Wird gesichert …";
  if (sync.message) return sync.message;
  if (sync.lastSyncedAt) {
    const t = new Intl.DateTimeFormat("de-DE", { hour: "2-digit", minute: "2-digit" }).format(
      new Date(sync.lastSyncedAt),
    );
    return `Gesichert ${formatRelativeDay(sync.lastSyncedAt, new Date().toISOString())} um ${t} Uhr.`;
  }
  return "Noch nicht gesichert.";
}

export function SettingsView({ lessons }: { lessons: LessonSummary[] }) {
  const router = useRouter();
  const { events, xpTotal, reset } = useLearning();
  const account = useAccount();
  const codeSync = useCodeSync();
  const toast = useToast();
  const theme = useSyncExternalStore<ThemePreference>(
    subscribeTheme,
    readThemePreference,
    () => "system",
  );
  const [confirmLocal, setConfirmLocal] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [deleteState, setDeleteState] = useState<"idle" | "busy" | "reauth" | "error">("idle");
  const signedIn = account.status === "signed_in";

  return (
    <div className={s.page}>
      <h1>Ich</h1>

      <Compass lessons={lessons} />

      <section className={s.section} aria-labelledby="knowledge">
        <h2 id="knowledge" className={s.h2}>
          Wissen
        </h2>
        <p className="muted">
          Aha-Momente, Perspektivlabor, Übungsvarianten und die Quellen mit ihren Grenzen.
        </p>
        <p>
          <Link href="/knowledge">Wissen öffnen</Link>
        </p>
      </section>

      {codeSync.enabled && (
        <section className={s.section} aria-labelledby="devices">
          <h2 id="devices" className={s.h2}>
            Lernstand auf mehreren Geräten
          </h2>
          <CodeSyncPanel />
        </section>
      )}

      {!(codeSync.enabled && account.status === "disabled") && (
        <section className={s.section} aria-labelledby="account">
          <h2 id="account" className={s.h2}>
            Konto
          </h2>
          {account.status === "disabled" && (
            <p className="muted">
              Diese Vorschau hat noch keine Konten. Alles liegt nur in diesem Browser. Auf einem
              geteilten Gerät lösche die Daten nach dem Üben.
            </p>
          )}
          {account.status === "loading" && <p className="muted">Wird geladen …</p>}
          {account.status === "signed_out" && (
            <>
              <p>
                Ohne Konto bleibt dein Fortschritt nur in diesem Browser. Mit Konto ist er gesichert
                und auf allen Geräten da.
              </p>
              <div>
                <ButtonLink href="/login">Anmelden</ButtonLink>
              </div>
            </>
          )}
          {signedIn && (
            <>
              <p>
                Angemeldet als <strong>{account.email}</strong>
              </p>
              <p className="muted" role="status" data-testid="sync-status">
                {syncLabel(account.sync)}
              </p>
              <div className={s.row}>
                <Button variant="secondary" onClick={() => void account.syncNow()}>
                  Jetzt sichern
                </Button>
                <Button
                  variant="secondary"
                  onClick={async () => {
                    const r = await account.signOut();
                    if (r === "pending") {
                      setConfirmLogout(true);
                      return;
                    }
                    toast({ text: "Abgemeldet. Auf diesem Gerät ist nichts mehr gespeichert." });
                    router.push("/today");
                  }}
                >
                  Abmelden
                </Button>
              </div>
            </>
          )}
        </section>
      )}

      <section className={s.section} aria-labelledby="goals">
        <h2 id="goals" className={s.h2}>
          Ziele und Lernzeit
        </h2>
        <p className="muted">
          Deine Ziele beeinflussen nur, welche Lektion „Heute“ vorschlägt. Alles bleibt offen.
        </p>
        <div>
          <ButtonLink href="/onboarding" variant="secondary">
            Einstieg anpassen
          </ButtonLink>
        </div>
      </section>

      <section className={s.section} aria-labelledby="appearance">
        <h2 id="appearance" className={s.h2}>
          Darstellung
        </h2>
        <fieldset className={s.segmented}>
          <legend className="visually-hidden">Farbschema</legend>
          {THEMES.map((t) => (
            <label key={t.value} data-checked={theme === t.value || undefined}>
              <input
                type="radio"
                name="theme"
                value={t.value}
                checked={theme === t.value}
                onChange={() => applyTheme(t.value)}
              />
              {t.label}
            </label>
          ))}
        </fieldset>
      </section>

      <section className={s.section} aria-labelledby="data">
        <h2 id="data" className={s.h2}>
          Deine Daten
        </h2>
        <p>
          Gespeichert sind nur Lernereignisse wie „Lektion geübt“ oder „Wiederholung erledigt“ (
          {events.length} Einträge, {xpTotal} XP). Deine freien Antworten und Reflexionen werden in
          diesem Lernmodus nicht gespeichert. <Link href="/privacy">Datenschutzhinweis</Link>
        </p>
        <div>
          {signedIn ? (
            <Button
              variant="secondary"
              onClick={() => {
                setDeleteState("idle");
                setConfirmDelete(true);
              }}
            >
              Konto und alle Daten löschen
            </Button>
          ) : (
            <Button variant="secondary" onClick={() => setConfirmLocal(true)}>
              Lernstand auf diesem Gerät löschen
            </Button>
          )}
        </div>
      </section>

      <section className={s.section} aria-labelledby="about">
        <h2 id="about" className={s.h2}>
          Über diese Vorschau
        </h2>
        <p className="muted">
          Die Lerninhalte sind ein redaktioneller Entwurf und noch nicht von einer pädagogischen
          Fachperson geprüft. Papa Connect ersetzt keine Beratung. Bei akuter Gefahr wähle 112 oder
          110.
        </p>
        <p>
          <Link href="/#wissen">Ziel, Anleitung und woher das Wissen kommt</Link>
        </p>
      </section>

      <Dialog
        open={confirmLogout}
        onClose={() => setConfirmLogout(false)}
        title="Trotzdem abmelden?"
        actions={
          <>
            <Button variant="ghost" onClick={() => setConfirmLogout(false)}>
              Angemeldet bleiben
            </Button>
            <Button
              onClick={async () => {
                await account.signOut({ force: true });
                setConfirmLogout(false);
                toast({ text: "Abgemeldet. Auf diesem Gerät ist nichts mehr gespeichert." });
                router.push("/today");
              }}
            >
              Trotzdem abmelden
            </Button>
          </>
        }
      >
        <p role="alert">
          {ui.offline.logout_warning} Betroffen: {account.pendingCount()}{" "}
          {account.pendingCount() === 1 ? "Eintrag" : "Einträge"}.
        </p>
        <p className="muted">
          Bleib angemeldet, bis du wieder online bist, dann wird alles abgeglichen.
        </p>
      </Dialog>

      <Dialog
        open={confirmLocal}
        onClose={() => setConfirmLocal(false)}
        title="Lernstand löschen?"
        actions={
          <>
            <Button variant="ghost" onClick={() => setConfirmLocal(false)}>
              Abbrechen
            </Button>
            <Button
              onClick={() => {
                reset();
                setConfirmLocal(false);
                toast({ text: "Lernstand gelöscht" });
              }}
            >
              Endgültig löschen
            </Button>
          </>
        }
      >
        <p>
          Fortschritt, Wiederholungen und XP auf diesem Gerät werden entfernt. Das lässt sich nicht
          rückgängig machen.
        </p>
      </Dialog>

      <Dialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Konto löschen?"
        actions={
          deleteState === "reauth" ? (
            <>
              <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
                Abbrechen
              </Button>
              <Button
                onClick={async () => {
                  await account.signOut();
                  router.push("/login");
                }}
              >
                Neu anmelden
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
                Abbrechen
              </Button>
              <Button
                loading={deleteState === "busy"}
                onClick={async () => {
                  setDeleteState("busy");
                  const r = await account.deleteAccount();
                  if (r === "deleted") {
                    setConfirmDelete(false);
                    toast({ text: "Konto und alle Daten gelöscht" });
                    router.push("/");
                  } else {
                    setDeleteState(r);
                  }
                }}
              >
                Endgültig löschen
              </Button>
            </>
          )
        }
      >
        {deleteState === "reauth" ? (
          <p role="alert">
            Zum Schutz deiner Daten musst du dich zum Löschen kurz neu anmelden. Danach kannst du
            das Konto 15 Minuten lang löschen.
          </p>
        ) : deleteState === "error" ? (
          <p role="alert">
            Das Löschen hat nicht geklappt. Prüfe deine Verbindung und versuche es noch einmal.
          </p>
        ) : (
          <p>
            Damit löst du die Löschung deines Kontos und der zugehörigen Lerndaten aus:
            Lernereignisse, Wiederholungen und Punkte. Das lässt sich nicht rückgängig machen.
          </p>
        )}
      </Dialog>
    </div>
  );
}
