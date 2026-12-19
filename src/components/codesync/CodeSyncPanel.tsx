"use client";

import { useId, useState } from "react";
import { Button, Dialog, Notice, useToast } from "@/components/ui";
import { useCodeSync, type CodeSyncState } from "@/lib/codesync/CodeSyncProvider";
import s from "./codesync.module.css";

function stateText(st: CodeSyncState): string {
  switch (st.kind) {
    case "syncing":
      return "Wird abgeglichen …";
    case "ok": {
      const min = Math.round((Date.now() - st.at) / 60000);
      return min < 1 ? "Abgeglichen: gerade eben" : `Abgeglichen vor ${min} Min.`;
    }
    case "offline":
      return "Gerade keine Verbindung. Dein Lernstand ist auf diesem Gerät sicher und wird später abgeglichen.";
    case "error":
      return "Abgleich hat nicht geklappt. Dein Lernstand ist auf diesem Gerät sicher. Versuch es später noch einmal.";
    default:
      return "";
  }
}

async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** Settings section: create, join, share or leave a Zugangscode. */
export function CodeSyncPanel() {
  const sync = useCodeSync();
  const toast = useToast();
  const inputId = useId();
  const [input, setInput] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);

  if (!sync.enabled) return null;

  if (sync.code) {
    const link = sync.inviteLink();
    return (
      <div className={s.panel} data-testid="code-panel">
        <p>
          Dein Lernstand ist mit diesem Zugangscode verbunden. Wer den Code oder den Link hat, sieht
          und ergänzt denselben Lernstand. Behandle ihn wie einen Schlüssel.
        </p>
        <div className={s.code} aria-label="Zugangscode">
          {sync.code}
        </div>
        <p className="muted small" role="status" data-testid="code-sync-status">
          <span className={s.dot} data-state={sync.state.kind} aria-hidden />
          {stateText(sync.state) || "Verbunden"}
        </p>
        <div className={s.row}>
          {typeof navigator !== "undefined" && "share" in navigator && (
            <Button
              onClick={() =>
                void navigator
                  .share({
                    title: "Papa Connect",
                    text: "Mein Lernstand in Papa Connect",
                    url: link,
                  })
                  .catch(() => undefined)
              }
            >
              Link teilen
            </Button>
          )}
          <Button
            variant="secondary"
            onClick={async () =>
              toast({
                text: (await copy(link))
                  ? "Link kopiert."
                  : "Kopieren nicht möglich. Bitte den Code abschreiben.",
              })
            }
          >
            Link kopieren
          </Button>
          <Button variant="secondary" onClick={() => void sync.syncNow()}>
            Jetzt abgleichen
          </Button>
          <Button variant="secondary" onClick={() => setConfirmLeave(true)}>
            Trennen
          </Button>
        </div>
        <Dialog
          open={confirmLeave}
          onClose={() => setConfirmLeave(false)}
          title="Dieses Gerät trennen?"
          actions={
            <>
              <Button variant="secondary" onClick={() => setConfirmLeave(false)}>
                Abbrechen
              </Button>
              <Button
                onClick={() => {
                  sync.leave();
                  setConfirmLeave(false);
                  toast({ text: "Getrennt. Der Lernstand bleibt auf diesem Gerät." });
                }}
              >
                Trennen
              </Button>
            </>
          }
        >
          <p>
            Der Lernstand bleibt auf diesem Gerät, wird aber nicht mehr abgeglichen. Mit dem Code
            kannst du dich jederzeit wieder verbinden. Notiere ihn dir vorher.
          </p>
        </Dialog>
      </div>
    );
  }

  return (
    <div className={s.panel} data-testid="code-panel">
      <p>
        Ohne Konto bleibt dein Lernstand nur in diesem Browser. Mit einem Zugangscode ist er
        gesichert und auf jedem Gerät da, auf dem du den Code eingibst. Gespeichert werden nur
        Lernschritte, keine Antworten, Namen oder E-Mail-Adressen.
      </p>
      <div>
        <Button
          loading={busy}
          onClick={async () => {
            setBusy(true);
            setMsg(null);
            try {
              await sync.create();
              toast({ text: "Zugangscode erstellt. Dein Lernstand wird jetzt gesichert." });
            } catch {
              setMsg("Gerade keine Verbindung. Versuch es gleich noch einmal.");
            } finally {
              setBusy(false);
            }
          }}
        >
          Zugangscode erstellen
        </Button>
      </div>
      <label htmlFor={inputId} className={s.label}>
        Oder vorhandenen Code eingeben
      </label>
      <input
        id={inputId}
        className={s.input}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder="PAPA-XXXX-XXXX-XXXX-XXXX"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        aria-invalid={msg ? true : undefined}
      />
      <div>
        <Button
          variant="secondary"
          loading={busy}
          disabledReason={!input.trim() ? "Erst einen Code eingeben." : undefined}
          onClick={async () => {
            setBusy(true);
            const r = await sync.join(input);
            setBusy(false);
            if (r === "ok") {
              setInput("");
              setMsg(null);
              toast({ text: "Verbunden. Der Lernstand wird zusammengeführt." });
            } else
              setMsg(
                r === "invalid"
                  ? "Das ist kein gültiger Code. Er sieht so aus: PAPA-XXXX-XXXX-XXXX-XXXX."
                  : r === "unknown"
                    ? "Diesen Code gibt es nicht. Prüfe die Schreibweise."
                    : "Gerade keine Verbindung. Versuch es gleich noch einmal.",
              );
          }}
        >
          Verbinden
        </Button>
      </div>
      {msg && <Notice>{msg}</Notice>}
    </div>
  );
}

/** Shown on any page after opening an invitation link (#zugang=…). */
export function CodeInviteDialog() {
  const sync = useCodeSync();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!sync.enabled) return null;
  return (
    <Dialog
      open={Boolean(sync.invitation)}
      onClose={() => sync.dismissInvitation()}
      title="Lernstand verbinden?"
      actions={
        <>
          <Button variant="secondary" onClick={() => sync.dismissInvitation()}>
            Nicht jetzt
          </Button>
          <Button
            loading={busy}
            onClick={async () => {
              if (!sync.invitation) return;
              setBusy(true);
              const r = await sync.join(sync.invitation);
              setBusy(false);
              if (r === "ok") toast({ text: "Verbunden. Der Lernstand wird zusammengeführt." });
              else
                setError(
                  r === "offline"
                    ? "Gerade keine Verbindung. Öffne den Link später noch einmal."
                    : "Dieser Link ist nicht mehr gültig.",
                );
            }}
          >
            Verbinden
          </Button>
        </>
      }
    >
      <p>
        Mit diesem Link teilst du einen Lernstand. Was auf diesem Gerät schon geübt wurde, kommt
        dazu, nichts geht verloren.
      </p>
      {sync.code && sync.code !== sync.invitation && (
        <p className="muted small">
          Dieses Gerät ist bereits mit einem anderen Code verbunden. Es wechselt zum neuen.
        </p>
      )}
      {error && <Notice>{error}</Notice>}
    </Dialog>
  );
}
