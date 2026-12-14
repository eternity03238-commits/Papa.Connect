"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { Button, Notice } from "@/components/ui";
import { useAccount } from "@/lib/auth/AccountProvider";
import s from "./login.module.css";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function LoginPage() {
  const router = useRouter();
  const { status, sendMagicLink, verifyCode } = useAccount();
  const [email, setEmail] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const emailId = useId();
  const codeId = useId();
  const errorId = useId();

  useEffect(() => {
    if (status === "signed_in") router.replace("/today");
  }, [status, router]);

  if (status === "disabled") {
    return (
      <div className={s.page}>
        <h1>Anmelden</h1>
        <Notice>
          In dieser Vorschau sind Konten noch nicht aktiviert. Dein Fortschritt bleibt in diesem
          Browser.
        </Notice>
        <Link href="/today">Zu Heute</Link>
      </div>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!EMAIL.test(email.trim())) {
      setError("Bitte gib eine gültige E-Mail-Adresse ein, z. B. name@beispiel.de.");
      return;
    }
    if (!accepted) {
      setError("Bitte bestätige den Datenschutzhinweis.");
      return;
    }
    setBusy(true);
    const r = await sendMagicLink(email.trim(), accepted);
    setBusy(false);
    if (r.ok) setSent(true);
    else setError(r.message);
  };

  const submitCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!/^\d{6,8}$/.test(code.trim())) {
      setError("Der Code besteht aus 6 bis 8 Ziffern.");
      return;
    }
    setBusy(true);
    const r = await verifyCode(email.trim(), code);
    setBusy(false);
    if (!r.ok) setError(r.message);
  };

  return (
    <div className={s.page}>
      <h1>{sent ? "Prüfe dein Postfach" : "Anmelden"}</h1>

      {!sent ? (
        <form
          className={s.form}
          onSubmit={submit}
          noValidate
          aria-describedby={error ? errorId : undefined}
        >
          <p className="muted">
            Mit einem Konto kannst du deinen Lernstand sichern und auf deinen Geräten weiterüben.
            Sobald eine Internetverbindung besteht, gleicht die App die gespeicherten Lernereignisse
            ab. Ein Passwort brauchst du nicht, du bekommst einen Anmeldelink per E-Mail.
          </p>
          <label htmlFor={emailId} className={s.label}>
            E-Mail-Adresse
          </label>
          <input
            id={emailId}
            className={s.input}
            type="email"
            autoComplete="email"
            inputMode="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(error && !EMAIL.test(email.trim())) || undefined}
            required
          />
          <label className={s.check}>
            <input
              type="checkbox"
              checked={accepted}
              onChange={(e) => setAccepted(e.target.checked)}
            />
            <span>
              Ich habe den <Link href="/privacy">Datenschutzhinweis</Link> gelesen. Darin steht,
              welche Kontodaten und Lernereignisse gespeichert werden. Eigene Formulierungen werden
              in diesem Lernmodus nicht gespeichert.
            </span>
          </label>
          {error && (
            <p id={errorId} className={s.error} role="alert">
              {error}
            </p>
          )}
          <Button type="submit" loading={busy} block>
            Anmeldelink senden
          </Button>
          <p className="muted small">
            Ohne Konto kannst du weiter üben. Dein Fortschritt bleibt dann nur in diesem Browser.
            Beim ersten Anmelden fragen wir, ob du ihn in dein Konto übernehmen möchtest.
          </p>
        </form>
      ) : (
        <form className={s.form} onSubmit={submitCode} noValidate>
          <p>
            Wenn der Versand möglich war, findest du einen Anmeldelink im Postfach von{" "}
            <strong>{email}</strong>. Öffne den Link in diesem Browser, möglichst auf demselben
            Gerät.
          </p>
          <p className="muted small">
            Keine E-Mail erhalten? Prüfe den Spam-Ordner und die Adresse. Du kannst einen neuen Link
            anfordern, sobald der Versand wieder möglich ist. Verwende den Link möglichst zeitnah.
          </p>
          <label htmlFor={codeId} className={s.label}>
            Anmeldecode aus der E-Mail (falls vorhanden)
          </label>
          <input
            id={codeId}
            className={s.input}
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          {error && (
            <p className={s.error} role="alert">
              {error}
            </p>
          )}
          <Button type="submit" variant="secondary" loading={busy}>
            Mit Code anmelden
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setSent(false);
              setCode("");
              setError(null);
            }}
          >
            Andere E-Mail-Adresse verwenden
          </Button>
        </form>
      )}
    </div>
  );
}
