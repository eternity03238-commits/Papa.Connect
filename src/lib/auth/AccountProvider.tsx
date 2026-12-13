"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { accountsEnabled, createSupabaseSyncApi, getSupabase } from "@/lib/supabase/client";
import { useLearning } from "@/lib/progress/LearningProvider";
import { createSyncedIds, syncNow, type SyncedIds } from "@/lib/sync/syncer";

export const PRIVACY_NOTICE_VERSION = "2026-12-draft-1";
const PENDING_CONSENT_KEY = "papa-connect:pending-consent";

type Status = "disabled" | "loading" | "signed_out" | "signed_in";
type SyncState = "idle" | "syncing" | "offline" | "error";

interface AccountContextValue {
  status: Status;
  email: string | null;
  sync: { state: SyncState; lastSyncedAt: string | null; message: string | null };
  sendMagicLink: (
    email: string,
    acceptedPrivacy: boolean,
  ) => Promise<{ ok: true } | { ok: false; message: string }>;
  verifyCode: (
    email: string,
    code: string,
  ) => Promise<{ ok: true } | { ok: false; message: string }>;
  syncNow: () => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<"deleted" | "reauth" | "error">;
}

const AccountContext = createContext<AccountContextValue | null>(null);

function safeStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Plain-language messages; errors say what happened and what to do. */
function authMessage(err: { message?: string; status?: number; code?: string } | null): string {
  if (!err) return "Das hat nicht geklappt. Bitte versuche es noch einmal.";
  if (err.status === 429 || err.code === "over_email_send_rate_limit")
    return "Es wurden gerade zu viele Anmeldelinks angefordert. Bitte warte ein paar Minuten.";
  if (err.code === "otp_expired") return "Der Code ist abgelaufen. Fordere einen neuen Link an.";
  if (err.code === "email_address_invalid")
    return "Diese E-Mail-Adresse wird nicht angenommen. Prüfe die Schreibweise.";
  return "Das hat nicht geklappt. Prüfe deine Verbindung und versuche es noch einmal.";
}

export function AccountProvider({ children }: { children: ReactNode }) {
  const { repository } = useLearning();
  const [status, setStatus] = useState<Status>(accountsEnabled ? "loading" : "disabled");
  const [email, setEmail] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [sync, setSync] = useState<AccountContextValue["sync"]>({
    state: "idle",
    lastSyncedAt: null,
    message: null,
  });
  const running = useRef<Promise<void> | null>(null);
  const again = useRef(false);
  const syncedRef = useRef<SyncedIds | null>(null);
  const runSyncRef = useRef<((pull: boolean) => Promise<void>) | null>(null);

  // --- session ---------------------------------------------------------------
  useEffect(() => {
    const sb = getSupabase();
    if (!sb) return;
    let active = true;
    sb.auth.getSession().then(({ data }) => {
      if (!active) return;
      const u = data.session?.user ?? null;
      setUserId(u?.id ?? null);
      setEmail(u?.email ?? null);
      setStatus(u ? "signed_in" : "signed_out");
    });
    const { data: sub } = sb.auth.onAuthStateChange((_event, session) => {
      const u = session?.user ?? null;
      setUserId(u?.id ?? null);
      setEmail(u?.email ?? null);
      setStatus(u ? "signed_in" : "signed_out");
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  // --- sync --------------------------------------------------------------------
  const runSync = useCallback(
    async (pull: boolean) => {
      const sb = getSupabase();
      if (!sb || !userId) return;
      if (running.current) {
        again.current = true;
        return running.current;
      }
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        setSync((s) => ({
          ...s,
          state: "offline",
          message: "Offline. Dein Fortschritt wird später gesichert.",
        }));
        return;
      }
      syncedRef.current ??= createSyncedIds(safeStorage(), userId);
      setSync((s) => ({ ...s, state: "syncing", message: null }));
      running.current = (async () => {
        try {
          const r = await syncNow(repository, createSupabaseSyncApi(sb), syncedRef.current!, {
            pull,
          });
          setSync({
            state: "idle",
            lastSyncedAt: new Date().toISOString(),
            message: r.rejected.length
              ? `${r.rejected.length} Eintrag konnte nicht gesichert werden und bleibt nur auf diesem Gerät.`
              : null,
          });
        } catch {
          setSync((s) => ({
            ...s,
            state: "error",
            message: "Sichern fehlgeschlagen. Neuer Versuch folgt automatisch.",
          }));
        } finally {
          running.current = null;
          if (again.current) {
            again.current = false;
            void runSyncRef.current?.(false);
          }
        }
      })();
      return running.current;
    },
    [repository, userId],
  );
  useEffect(() => {
    runSyncRef.current = runSync;
  }, [runSync]);

  // first sync after sign-in: pull + push (carries over preview progress), record consent
  useEffect(() => {
    if (status !== "signed_in" || !userId) return;
    syncedRef.current = createSyncedIds(safeStorage(), userId);
    queueMicrotask(() => void runSync(true));
    const sb = getSupabase();
    const storage = safeStorage();
    if (sb && storage?.getItem(PENDING_CONSENT_KEY)) {
      void sb
        .from("consents")
        .upsert(
          { user_id: userId, type: "privacy_notice", version: PRIVACY_NOTICE_VERSION },
          { onConflict: "user_id,type,version", ignoreDuplicates: true },
        )
        .then(({ error }) => {
          if (!error) storage.removeItem(PENDING_CONSENT_KEY);
        });
    }
  }, [status, userId, runSync]);

  // push after local changes (debounced), when back online and when the app returns to view
  useEffect(() => {
    if (status !== "signed_in") return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribe = repository.subscribe(() => {
      clearTimeout(timer);
      timer = setTimeout(() => void runSync(false), 1200);
    });
    const onOnline = () => void runSync(false);
    const onVisible = () => {
      if (document.visibilityState === "visible") void runSync(true);
    };
    window.addEventListener("online", onOnline);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(timer);
      unsubscribe();
      window.removeEventListener("online", onOnline);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [status, repository, runSync]);

  // --- actions -------------------------------------------------------------------
  const sendMagicLink = useCallback<AccountContextValue["sendMagicLink"]>(
    async (address, acceptedPrivacy) => {
      const sb = getSupabase();
      if (!sb)
        return { ok: false, message: "Konten sind in dieser Vorschau noch nicht aktiviert." };
      if (!acceptedPrivacy)
        return { ok: false, message: "Bitte bestätige zuerst den Datenschutzhinweis." };
      safeStorage()?.setItem(PENDING_CONSENT_KEY, "1");
      const { error } = await sb.auth.signInWithOtp({
        email: address,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          shouldCreateUser: true,
        },
      });
      return error ? { ok: false, message: authMessage(error) } : { ok: true };
    },
    [],
  );

  const verifyCode = useCallback<AccountContextValue["verifyCode"]>(async (address, code) => {
    const sb = getSupabase();
    if (!sb) return { ok: false, message: "Konten sind in dieser Vorschau noch nicht aktiviert." };
    const { error } = await sb.auth.verifyOtp({
      email: address,
      token: code.trim(),
      type: "email",
    });
    return error ? { ok: false, message: authMessage(error) } : { ok: true };
  }, []);

  const clearDevice = useCallback(
    (sb: SupabaseClient | null) => {
      syncedRef.current?.clear();
      syncedRef.current = null;
      repository.clear(); // shared devices: nothing stays behind after signing out
      return sb;
    },
    [repository],
  );

  const signOut = useCallback(async () => {
    const sb = getSupabase();
    if (!sb) return;
    try {
      await runSync(false); // last chance to save unsynced progress
    } catch {
      /* sign out anyway */
    }
    await sb.auth.signOut({ scope: "local" });
    clearDevice(sb);
  }, [runSync, clearDevice]);

  const deleteAccount = useCallback<AccountContextValue["deleteAccount"]>(async () => {
    const sb = getSupabase();
    if (!sb) return "error";
    const { error } = await sb.rpc("delete_my_account");
    if (error) return error.code === "42501" ? "reauth" : "error";
    await sb.auth.signOut({ scope: "local" });
    clearDevice(sb);
    return "deleted";
  }, [clearDevice]);

  const value = useMemo<AccountContextValue>(
    () => ({
      status,
      email,
      sync,
      sendMagicLink,
      verifyCode,
      syncNow: () => runSync(true),
      signOut,
      deleteAccount,
    }),
    [status, email, sync, sendMagicLink, verifyCode, runSync, signOut, deleteAccount],
  );
  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount(): AccountContextValue {
  const ctx = useContext(AccountContext);
  if (!ctx) throw new Error("useAccount must be used inside <AccountProvider>");
  return ctx;
}
