"use client";

import { useState, useSyncExternalStore } from "react";
import { Button, Dialog, useToast } from "@/components/ui";
import {
  applyTheme,
  readThemePreference,
  subscribeTheme,
  type ThemePreference,
} from "@/lib/theme/theme";
import { useLearning } from "@/lib/progress/LearningProvider";
import s from "./settings.module.css";

const THEMES: { value: ThemePreference; label: string }[] = [
  { value: "system", label: "Wie das Gerät" },
  { value: "light", label: "Hell" },
  { value: "dark", label: "Dunkel" },
];

export default function SettingsPage() {
  const { events, xpTotal, reset } = useLearning();
  const toast = useToast();
  const theme = useSyncExternalStore<ThemePreference>(
    subscribeTheme,
    readThemePreference,
    () => "system",
  );
  const [confirm, setConfirm] = useState(false);

  return (
    <div className={s.page}>
      <h1>Ich</h1>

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
          {events.length} Einträge, {xpTotal} XP). Deine freien Antworten und Reflexionen werden
          nicht gespeichert.
        </p>
        <p className="muted">
          Diese Vorschau hat noch kein Konto. Alles liegt nur in diesem Browser. Auf einem geteilten
          Gerät lösche die Daten nach dem Üben.
        </p>
        <div>
          <Button variant="secondary" onClick={() => setConfirm(true)}>
            Lernstand auf diesem Gerät löschen
          </Button>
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
      </section>

      <Dialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Lernstand löschen?"
        actions={
          <>
            <Button variant="ghost" onClick={() => setConfirm(false)}>
              Abbrechen
            </Button>
            <Button
              onClick={() => {
                reset();
                setConfirm(false);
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
    </div>
  );
}
