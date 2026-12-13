"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase/client";

/**
 * Magic-link landing page. The browser client exchanges the PKCE code from the URL
 * during initialisation; getSession() waits for that and tells us the outcome.
 */
export default function AuthCallback() {
  const router = useRouter();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    void (async () => {
      const sb = getSupabase();
      const params = new URLSearchParams(
        window.location.search + window.location.hash.replace(/^#/, "&"),
      );
      if (!sb || params.get("error")) {
        setFailed(true);
        return;
      }
      const { data } = await sb.auth.getSession();
      if (data.session) router.replace("/today");
      else setFailed(true);
    })();
  }, [router]);

  return (
    <main
      id="main"
      style={{ maxWidth: 520, margin: "0 auto", padding: "48px 16px", display: "grid", gap: 16 }}
    >
      {failed ? (
        <>
          <h1>Anmeldung nicht abgeschlossen</h1>
          <p>
            Der Link ist abgelaufen, wurde schon benutzt oder in einem anderen Browser geöffnet als
            dem, in dem du ihn angefordert hast. Fordere einen neuen Link an und öffne ihn auf
            demselben Gerät.
          </p>
          <p>
            <Link href="/login">Neuen Link anfordern</Link>
          </p>
        </>
      ) : (
        <h1 aria-busy="true">Du wirst angemeldet …</h1>
      )}
    </main>
  );
}
