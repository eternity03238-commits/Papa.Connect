"use client";

import { Button, Dialog } from "@/components/ui";
import { useAccount } from "@/lib/auth/AccountProvider";

/** C08: preview progress is only carried into an account after an explicit choice. */
export function ImportDialog() {
  const { importPrompt, resolveImport } = useAccount();
  return (
    <Dialog
      open={Boolean(importPrompt)}
      onClose={() => {
        /* a choice is required; Escape keeps the dialog's question open next time */
      }}
      title="Bisherigen Lernstand übernehmen?"
      actions={
        <>
          <Button variant="secondary" onClick={() => resolveImport("discard")}>
            Ohne bisherigen Lernstand beginnen
          </Button>
          <Button onClick={() => resolveImport("import")}>In mein Konto übernehmen</Button>
        </>
      }
    >
      <p>
        In diesem Browser gibt es{" "}
        {importPrompt?.count === 1 ? "einen Lerneintrag" : `${importPrompt?.count} Lerneinträge`}{" "}
        aus der Nutzung ohne Konto.
      </p>
      <p className="muted">
        Übernimm sie nur, wenn sie von dir stammen. Auf einem gemeinsam genutzten Gerät können sie
        von einer anderen Person sein. Wenn du ohne beginnst, werden sie aus diesem Browser
        gelöscht.
      </p>
    </Dialog>
  );
}
